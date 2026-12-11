import {solidFence} from './fence-collision.js';
// The OSM centreline is unchanged. Only the urban cross-section is reconstructed.
// Depth/width are visual estimates from photographs and the user's correction,
// not a survey. The original MDT remains the datum for buildings and bridges.
export const RIVER_BED_LOWERING=.88; // Visual estimate for the playable reach.
const lerp=(a,b,t)=>a+(b-a)*t;
function clip(poly,a,b,sign){
 const out=[],d=p=>((b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]))*sign;
 for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],dp=d(p),dq=d(q);if(dp>=0)out.push(p);if(dp*dq<0){const t=dp/(dp-dq);out.push(p.map((v,j)=>lerp(v,q[j],t)));}}
 return out;
}
function bounds(points){
 let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
 for(const p of points){
  const x=p[0],z=p[p.length-1];
  minX=Math.min(minX,x);minZ=Math.min(minZ,z);
  maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);
 }
 return [minX,minZ,maxX,maxZ];
}
const clipBounds=new WeakMap();
const overlaps=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
function baryY(x,z,a,b,c){
 const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-10)return null;
 const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;
 return u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001?u*a[1]+v*b[1]+(1-u-v)*c[1]:null;
}
export function subtractConvex(triangle,ring){
 let ringBounds=clipBounds.get(ring);
 if(!ringBounds){ringBounds=bounds(ring);clipBounds.set(ring,ringBounds);}
 if(!overlaps(bounds(triangle),ringBounds))return null;
 let rest=triangle;const outside=[];
 for(let i=0;i<ring.length&&rest.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],part=clip(rest,a,b,-1);for(let j=1;j<part.length-1;j++)outside.push([part[0],part[j],part[j+1]]);rest=clip(rest,a,b,1);}
 return outside;
}
export function makeRiverState(baseGround,mapData){
 const source=mapData.water[0];
 const withinArea=([x,z])=>x>-425&&x<480&&z>-500&&z<395;
 const first=source.points.findIndex(withinArea),last=source.points.findLastIndex(withinArea);
 const path=source.points.slice(Math.max(0,first-1),last+2).reverse(),dense=[],distances=[];let distance=0;
 for(let i=0;i<path.length-1;i++){
  const a=path[i],b=path[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/2);
  for(let j=0;j<n;j++){dense.push([lerp(a[0],b[0],j/n),lerp(a[1],b[1],j/n)]);distances.push(distance+L*j/n);}distance+=L;
 }
 dense.push(path.at(-1));distances.push(distance);
 const halfWidth=4.1,offsets=[-1,-.91,-.72,-.35,.35,.72,.91,1],rows=[],cuts=[],panels=[],water=[],highWater=[],garden=[];
 for(let i=0;i<dense.length;i++){
  const a=dense[Math.max(0,i-1)],b=dense[Math.min(dense.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L,p=dense[i];
  // Smoothly return to untouched terrain at both ends of this local intervention.
  const fade=Math.min(1,distances[i]/15,(distance-distances[i])/15),levelGround=baseGround(...p);
  const g=Math.max(0,Math.min(1,(p[1]-95)/15,(183-p[1])/20));
  garden.push(g);
  const depth=RIVER_BED_LOWERING*fade,bed=levelGround-depth,bankDatum=levelGround-1.6*fade;
  const row=offsets.map((v,k)=>{
   const x=p[0]+nx*halfWidth*v,z=p[1]+nz*halfWidth*v,original=baseGround(x,z);
   const y=k===0||k===7?original:k===1||k===6?lerp(original,bankDatum+.75,fade*.24):k===2||k===5?lerp(original,bed+.38,fade):lerp(original,bed,fade);
   return[x,y,z];
  });rows.push(row);
  const narrowWidth=.37,w=lerp(source.width/2,narrowWidth*(.89+.11*Math.sin(distances[i]*.63)),fade),level=lerp(levelGround+.13,bed+.065,fade);
  const shift=Math.sin(distances[i]*.38)*.17*fade;
  const waterEdge=(half,level)=>[shift-half,shift+half].map(d=>[p[0]+nx*d,level,p[1]+nz*d]);
  water.push(waterEdge(w,level));
  highWater.push(waterEdge(w+(.47+.11*Math.sin(distances[i]*.42))*fade,level+.105*fade));
 }
 for(let i=0;i<rows.length-1;i++){
  const a=rows[i],b=rows[i+1],ring=[a[0],b[0],b.at(-1),a.at(-1)].map(p=>[p[0],p[2]]);
  const area=ring.reduce((s,p,k)=>{const q=ring[(k+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1];},0);if(area<0)ring.reverse();
  cuts.push({ring,bounds:bounds(ring)});
  for(let k=0;k<offsets.length-1;k++)panels.push({points:[a[k],b[k],b[k+1],a[k+1]],bounds:bounds([a[k],b[k],b[k+1],a[k+1]]),stone:k===5&&garden[i]>.30,index:i,band:k,garden:garden[i]>.20});
 }
 const bbox=bounds(rows.flat()),size=10,cutBins=new Map(),panelBins=new Map();
 function index(map,item){
  const [x0,z0,x1,z1]=item.bounds;
  for(let x=Math.floor(x0/size);x<=Math.floor(x1/size);x++)for(let z=Math.floor(z0/size);z<=Math.floor(z1/size);z++){
   const key=x+','+z;if(!map.has(key))map.set(key,[]);map.get(key).push(item);
  }
 }
 for(const cut of cuts)index(cutBins,cut);
 for(const panel of panels)index(panelBins,panel);
 function cutTerrainTriangle(triangle){
  const bb=bounds(triangle);if(!overlaps(bb,bbox))return null;
  const candidates=new Set();
  for(let x=Math.floor(bb[0]/size);x<=Math.floor(bb[2]/size);x++)for(let z=Math.floor(bb[1]/size);z<=Math.floor(bb[3]/size);z++){
   for(const c of cutBins.get(x+','+z)??[])if(overlaps(c.bounds,bb))candidates.add(c);
  }
  if(!candidates.size)return null;
  let fragments=[triangle];
  for(const c of candidates){const next=[];for(const part of fragments){let rest=part;for(let i=0;i<c.ring.length&&rest.length;i++){const a=c.ring[i],b=c.ring[(i+1)%c.ring.length],out=clip(rest,a,b,-1);for(let k=1;k<out.length-1;k++)next.push([out[0],out[k],out[k+1]]);rest=clip(rest,a,b,1);}}fragments=next;}
  return fragments;
 }
 function height(x,z){
  if(x<bbox[0]||x>bbox[2]||z<bbox[1]||z>bbox[3])return null;
  for(const q of panelBins.get(Math.floor(x/size)+','+Math.floor(z/size))??[]){if(x<q.bounds[0]||x>q.bounds[2]||z<q.bounds[1]||z>q.bounds[3])continue;const[a,b,c,d]=q.points,y=baryY(x,z,a,b,c)??baryY(x,z,a,c,d);if(y!==null)return y;}
  return null;
 }
 function inChannel(x,z){
  const panels=panelBins.get(Math.floor(x/size)+','+Math.floor(z/size))??[];
  return panels.some(panel=>{
   if(panel.band!==3)return false;
   const [a,b]=water[panel.index],[c,d]=water[panel.index+1];
   const t=Math.max(0,Math.min(1,((x-a[0])*(c[0]-a[0])+(z-a[2])*(c[2]-a[2]))/((c[0]-a[0])**2+(c[2]-a[2])**2||1)));
   return Math.hypot(x-lerp((a[0]+b[0])/2,(c[0]+d[0])/2,t),z-lerp((a[2]+b[2])/2,(c[2]+d[2])/2,t))<1.6;
  });
 }
 // Old river surface must be removed from the carved area, including transitions.
 const replaces=(x,z)=>height(x,z)!==null;
 return{panels,water,highWater,rows,distances,inChannel,cuts,bbox,garden,depthEstimate:RIVER_BED_LOWERING,halfWidth,length:distance,cutTerrainTriangle,height,replaces,ground:(x,z)=>height(x,z)??baseGround(x,z)};
}

export function createRiverFurniture(h,river,bridges,baseGround){
 const {box,beam,world,RAPIER,counts}=h;
 const crossing=(x,z)=>bridges.some(b=>{const dx=b.b[0]-b.a[0],dz=b.b[1]-b.a[1],l=Math.hypot(dx,dz),t=((x-b.a[0])*dx+(z-b.a[1])*dz)/(l*l);return t>-.45&&t<1.45&&Math.abs((x-b.a[0])*dz-(z-b.a[1])*dx)/l<b.width/2+1.1;});
 function build(){
  let barriers=0;
  // The photographed riverside timber rails are confined to the urban reach.
  // Leave both bridge approaches open; no pre-existing object is repositioned.
  for(let i=0;i<river.rows.length-1;i++)for(const side of [0,7]){
   const a=river.rows[i][side],b=river.rows[i+1][side],x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
   const byGarden=river.garden[i]>.26;
   if(x<-136||x> -31||z<89||z>180||crossing(x,z))continue;
   const ya=baseGround(a[0],a[2])+.04,yb=baseGround(b[0],b[2])+.04;
   solidFence(world,RAPIER,[a[0],ya,a[2]],[b[0],yb,b[2]],-.08,.98);barriers++;
   box('carpentry',a[0],ya+.48,a[2],.12,.96,.12,byGarden?0x61745e:0x8c846b);
   for(const hh of [.45,.96])beam([a[0],ya+hh,a[2]],[b[0],yb+hh,b[2]],.085,.085,byGarden?0x72816a:0x979178,'carpentry');
  }
  counts.riverRailColliders=barriers;
 }
 return{build};
}
