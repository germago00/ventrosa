import {MathUtils,ShapeUtils,Vector2} from 'three';
import {revillaEdges} from './revilla.js';
import {subtractConvex} from './rio.js';

const terraceBounds={left:-3.1,right:9,back:0,front:5.4};
// The old plaza datum was a terrain sample. The paved floor sits below it.
const floorDrop=.11,stepHeight=.34,terraceTread=.52,curbHeight=.075;

function ccw(ring){
 const area=ring.reduce((sum,[x,z],i)=>{
  const [nextX,nextZ]=ring[(i+1)%ring.length];return sum+x*nextZ-nextX*z;
 },0);
 return area<0?ring.slice().reverse():ring;
}

function contains(ring,x,z){
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [ax,az]=ring[i],[bx,bz]=ring[j];
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;
 }
 return hit;
}

export function makeRevillaGround(plaza,structures,streetHeight){
 const ring=ccw(plaza.ring),bar=structures.find(house=>house.reference?.type==='bar-red');
 const edge=bar&&revillaEdges(bar,structures)[0],floor=plaza.height-floorDrop;
 const {left,right,back,front}=terraceBounds;
 const levels=[],stairTops=[],stairFaces=[],ramps=[];
 const cuts=ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[]).map(t=>ccw(t.map(i=>ring[i])));
 const flat=t=>t.map(([x,z])=>[x,floor,z]);
 let lower=cuts.map(flat),landing;
 let terrace;
 const segmentPoint=(a,b,t)=>[MathUtils.lerp(a[0],b[0],t),MathUtils.lerp(a[1],b[1],t)];
 if(edge){
  const {mx,mz,nx,nz}=edge,threshold=bar.base+.065;
  const level=v=>MathUtils.lerp(threshold,floor+stepHeight,MathUtils.clamp(v/front,0,1));
  const point=(u,v,h=0)=>[mx+nz*u+nx*v,level(v)+h,mz-nx*u+nz*v];
  const local=(x,z)=>[nz*(x-mx)-nx*(z-mz),nx*(x-mx)+nz*(z-mz)];
  const corners=[point(left,back),point(right,back),point(right,front),point(left,front)];
  const footprint=ccw(corners.map(([x,,z])=>[x,z]));
  terrace={edge,point,local,level,footprint,corners,bounds:terraceBounds};
  const treadLevel=floor+stepHeight/2,end=front+terraceTread;
  const tread=(u,v)=>[mx+nz*u+nx*v,treadLevel,mz-nx*u+nz*v];
  const treadPoints=[tread(left,front),tread(right,front),tread(right,end),tread(left,end)];
  const treadRing=ccw(treadPoints.map(([x,,z])=>[x,z]));
  levels.push({ring:treadRing,height:()=>treadLevel});
  stairTops.push(treadPoints);
  stairFaces.push(
   [point(left,front),point(right,front),treadLevel,treadLevel],
   [tread(left,end),tread(right,end),floor,floor],
   [tread(left,front),tread(left,end),floor,floor],
   [tread(right,front),tread(right,end),floor,floor],
  );
  // This landing joins the existing polygon to the full length of the step.
  // Both share the same plane. Clip the overlap before adding its triangles.
  landing=ccw([[left,front],[right,front],[right,10.4],[left,10.4]]
   .map(([u,v])=>{const [x,,z]=point(u,v);return [x,z];}));
  lower=lower.flatMap(t=>subtractConvex(t,footprint)??[t])
   .flatMap(t=>subtractConvex(t,landing)??[t]);
  lower.push(flat([landing[0],landing[1],landing[2]]),flat([landing[0],landing[2],landing[3]]));
  lower=lower.flatMap(t=>subtractConvex(t,treadRing)??[t]);
  cuts.push(footprint,landing);
 }
 const levelRings=landing?[ring,landing]:[ring];
 const insideLower=(x,z)=>levelRings.some(polygon=>contains(polygon,x,z));
 const outline=levelRings.flatMap(polygon=>polygon.map((a,i)=>[a,polygon[(i+1)%polygon.length]]));
 // Divide the union edges at each crossing. This keeps the stone facing on
 // the perimeter and avoids a second collider along the terrace seam.
 function crossings(a,b,c,d){
  const x=b[0]-a[0],z=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1],den=x*v-z*u;
  if(Math.abs(den)<1e-8)return [];
  const dx=c[0]-a[0],dz=c[1]-a[1],t=(dx*v-dz*u)/den,q=(dx*z-dz*x)/den;
  return t>0&&t<1&&q>=-1e-8&&q<=1+1e-8?[t]:[];
 }

 const outlineSegments=outline.flatMap(([a,b])=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length<1e-6)return [];
  const edges=terrace?[...outline,...terrace.footprint.map((p,i)=>[p,terrace.footprint[(i+1)%4]])]:outline;
  const splits=[0,1,...edges.flatMap(([c,d])=>crossings(a,b,c,d))].sort((a,b)=>a-b);
  return splits.slice(1).flatMap((t,i)=>{
   const start=splits[i];
   if(t-start<1e-7)return [];
   const [x,z]=segmentPoint(a,b,(start+t)/2),padding=.002;
   const xx=x+dz/length*padding,zz=z-dx/length*padding;
   if(insideLower(xx,zz)||terrace&&contains(terrace.footprint,xx,zz))return [];
   if(terrace&&contains(terrace.footprint,x-dz/length*padding,z+dx/length*padding))return [];
   return [[segmentPoint(a,b,start),segmentPoint(a,b,t)]];
  });
 });
 const installed=new Set(),perimeter=[];
 const rampWidth=1.20,landingLength=1.10;
 const accesses=[
  {point:[-73.9,79.18],lowAtStart:true,fenced:true,barEndRise:.24},
  {point:[-60.05,101.57],lowAtStart:false,fenced:false},
 ];
 for(const [a,b] of outlineSegments){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const position=([x,z])=>((x-a[0])*dx+(z-a[1])*dz)/length;
  const access=accesses.find(({point})=>{
   const distance=position(point),p=segmentPoint(a,b,distance/length);
   return length>4.5&&distance>1.3&&distance<length-1.3&&Math.hypot(p[0]-point[0],p[1]-point[1])<.9;
  });
  if(!access||installed.has(access)){perimeter.push([a,b]);continue;}
  installed.add(access);
  const span=Math.min(5,length-.50),start=MathUtils.clamp(position(access.point)-span/2,.25,length-span-.25);
  const low=access.lowAtStart?start:start+span;
  const outward=[dz/length,-dx/length],direction=access.lowAtStart?1:-1;
  const at=(distance,offset)=>{
   const p=segmentPoint(a,b,(low+direction*distance)/length);
   return p.map((n,i)=>n+outward[i]*offset);
  };
  perimeter.push([a,segmentPoint(a,b,start/length)],[segmentPoint(a,b,(start+span)/length),b]);
  const alongSlope=span-landingLength;
  const barEnd=access.barEndRise===undefined?null:floor+access.barEndRise;
  const endInner=barEnd??streetHeight(...at(span,0));
  const endOuter=barEnd??streetHeight(...at(span,rampWidth));
  const point=(distance,offset)=>{
   const [x,z]=at(distance,offset),v=MathUtils.clamp((distance-landingLength)/alongSlope,0,1);
   const u=offset/rampWidth;
   return [x,floor+(endOuter-floor)*v+(endInner-endOuter)*Math.max(0,v-u),z];
  };
  const lowerEnd=[point(0,0),point(0,rampWidth)];
  const turn=[point(landingLength,0),point(landingLength,rampWidth)];
  const upperEnd=[point(span,0),point(span,rampWidth)];
  function deck(from,to){
   const corners=[from[0],from[1],to[1],to[0]],ring=ccw(corners.map(([x,,z])=>[x,z]));
   cuts.push(ring);
   levels.push({ring,height:(x,z)=>{
    const distance=(position([x,z])-low)*direction;
    const offset=(x-a[0])*outward[0]+(z-a[1])*outward[1];
    return point(distance,offset)[1];
   }});
   return corners;
  }
  const decks=[deck(lowerEnd,turn),deck(turn,upperEnd)];
  const curbs=[
   {from:landingLength,to:span,offset:0,side:-1},
   {from:0,to:span,offset:rampWidth,side:1},
  ].map(curb=>({...curb,fenced:access.fenced&&curb.side<0}));
  ramps.push({
   decks,curbs,point,outward,upperEnd,
   join:barEnd===null?null:{height:barEnd,along:[direction*dx/length,direction*dz/length]},
  });
 }
 const raisedJunctions=ramps.filter(ramp=>ramp.join);
 function blendJunction(x,z,y){
  for(const {upperEnd:[inner],outward,join} of raisedJunctions){
   const dx=x-inner[0],dz=z-inner[2];
   const forward=dx*join.along[0]+dz*join.along[1];
   const across=dx*outward[0]+dz*outward[1];
   const side=Math.max(-across,across-rampWidth,0);
   if(forward<-.72||forward>3.20||side>1.10)continue;
   const alongWeight=forward<0?MathUtils.smoothstep(forward,-.72,-.34):
    1-MathUtils.smoothstep(forward,.30,3.20);
   return MathUtils.lerp(y,join.height,alongWeight*(1-MathUtils.smoothstep(side,.10,1.10)));
  }
  return y;
 }
 const borderPoints=perimeter.flat();
 const gradeWidth=1.75,minX=Math.min(...borderPoints.map(([x])=>x))-gradeWidth,
  maxX=Math.max(...borderPoints.map(([x])=>x))+gradeWidth,
  minZ=Math.min(...borderPoints.map(([,z])=>z))-gradeWidth,
  maxZ=Math.max(...borderPoints.map(([,z])=>z))+gradeWidth;
 function grade(x,z,y){
  if(x<minX||x>maxX||z<minZ||z>maxZ)return blendJunction(x,z,y);
  let distance=Infinity;
  for(const [[ax,az],[bx,bz]] of perimeter){
   const dx=bx-ax,dz=bz-az,length2=dx*dx+dz*dz;
   if(length2<1e-8)continue;
   const t=MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/length2,0,1);
   distance=Math.min(distance,Math.hypot(x-ax-dx*t,z-az-dz*t));
  }
  let blend=MathUtils.smoothstep(distance,.2,gradeWidth);
  for(const {upperEnd:[a,b]} of ramps){
   const dx=b[0]-a[0],dz=b[2]-a[2];
   const t=MathUtils.clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz),0,1);
   const fromExit=Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz);
   blend=Math.max(blend,1-MathUtils.smoothstep(fromExit,.68,1.30));
  }
  return blendJunction(x,z,MathUtils.lerp(MathUtils.clamp(y,floor-.13,floor+.14),y,blend));
 }
 function height(x,z){
  if(terrace){
   const [u,v]=terrace.local(x,z);
   if(u>=left&&u<=right&&v>=back&&v<=front)return terrace.level(v);
  }
  for(const level of levels)if(contains(level.ring,x,z))return level.height(x,z);
  return insideLower(x,z)?floor:null;
 }
 return{height,grade,lower,cuts,terrace,floor,perimeter,stairTops,stairFaces,ramps,curbHeight};
}
