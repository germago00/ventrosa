import {MathUtils,ShapeUtils,Vector2} from 'three';
import {revillaEdges} from './revilla.js';
import {subtractConvex} from './rio.js';

const terraceBounds={left:-3.1,right:9,back:0,front:5.4};
// The old plaza datum was a terrain sample. The paved floor sits below it.
const floorDrop=.25,stepHeight=.34,terraceTread=.52;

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
 const levels=[],stairTops=[],stairFaces=[];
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
 // Open the existing retaining edge at two wide approaches, keeping the
 // street on its original level and the plaza floor continuous.
 const accesses=[{point:[-59.1,92.55],width:3.8},{point:[-71.0,98.3],width:3.4}];
 for(const [a,b] of outlineSegments){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const access=accesses.find(({point,width})=>{
   const t=((point[0]-a[0])*dx+(point[1]-a[1])*dz)/(length*length);
   const p=segmentPoint(a,b,t),margin=width/2/length;
   return t>margin&&t<1-margin&&Math.hypot(p[0]-point[0],p[1]-point[1])<.9;
  });
  if(!access||installed.has(access)){perimeter.push([a,b]);continue;}
  installed.add(access);
  const t=((access.point[0]-a[0])*dx+(access.point[1]-a[1])*dz)/(length*length);
  const margin=access.width/2/length,A=segmentPoint(a,b,t-margin),B=segmentPoint(a,b,t+margin);
  perimeter.push([a,A],[B,b]);
  const outward=[dz/length,-dx/length],tread=.44;
  const at=(p,run)=>p.map((n,i)=>n+outward[i]*run);
  const outer=Math.max(streetHeight(...A),streetHeight(...B),streetHeight(...at(A,1.3)),streetHeight(...at(B,1.3)));
  const count=Math.max(2,Math.ceil((outer-floor)/.17));
  const run=tread*(count-1),join=run+.6;
  const streetA=streetHeight(...at(A,join)),streetB=streetHeight(...at(B,join));
  const rise=Math.max(.08,(Math.min(streetA,streetB)-floor)/count);
  function deck(from,to,startY,endLeft,endRight){
   const corners=[[A,from,startY],[B,from,startY],[B,to,endRight],[A,to,endLeft]]
    .map(([p,d,y])=>{const [x,z]=at(p,d);return[x,y,z];});
   const ring=ccw(corners.map(([x,,z])=>[x,z]));
   cuts.push(ring);stairTops.push(corners);
   const height=(x,z)=>{
    const rx=x-A[0],rz=z-A[1],u=MathUtils.clamp((rx*dx+rz*dz)/length/access.width,0,1);
    const v=MathUtils.clamp((rx*outward[0]+rz*outward[1]-from)/(to-from),0,1);
    return startY+(endLeft-startY)*v+(endRight-endLeft)*Math.min(u,v);
   };
   levels.push({ring,height});
   for(const [p,q] of [[corners[0],corners[3]],[corners[1],corners[2]]])
    stairFaces.push([p,q,streetHeight(p[0],p[2]),streetHeight(q[0],q[2])]);
  }
  for(let i=0;i<count-1;i++){
   const from=i*tread,to=from+tread,y=floor+(i+1)*rise;
   deck(from,to,y,y,y);
   const [x,z]=at(A,from),[X,Z]=at(B,from);
   stairFaces.push([[x,y,z],[X,y,Z],y-rise,y-rise]);
  }
  const last=floor+count*rise,[x,z]=at(A,run),[X,Z]=at(B,run);
  stairFaces.push([[x,last,z],[X,last,Z],last-rise,last-rise]);
  deck(run,join,last,streetA,streetB);
 }
 function height(x,z){
  if(terrace){
   const [u,v]=terrace.local(x,z);
   if(u>=left&&u<=right&&v>=back&&v<=front)return terrace.level(v);
  }
  for(const level of levels)if(contains(level.ring,x,z))return level.height(x,z);
  return insideLower(x,z)?floor:null;
 }
 return{height,lower,cuts,terrace,floor,perimeter,stairTops,stairFaces};
}
