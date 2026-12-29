import {MathUtils,ShapeUtils,Vector2} from 'three';
import {revillaEdges} from './revilla.js';
import {subtractConvex} from './rio.js';

const terraceBounds={left:-3.1,right:9,back:0,front:5.4};
// The old plaza datum was a terrain sample. The paved floor sits below it.
const floorDrop=.25,stepHeight=.34;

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

export function makeRevillaGround(plaza,structures){
 const ring=ccw(plaza.ring),bar=structures.find(house=>house.reference?.type==='bar-red');
 const edge=bar&&revillaEdges(bar,structures)[0],floor=plaza.height-floorDrop;
 const {left,right,back,front}=terraceBounds;
 const cuts=ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[]).map(t=>ccw(t.map(i=>ring[i])));
 const flat=t=>t.map(([x,z])=>[x,floor,z]);
 let lower=cuts.map(flat),landing;
 let terrace;
 if(edge){
  const {mx,mz,nx,nz}=edge,threshold=bar.base+.065;
  const level=v=>MathUtils.lerp(threshold,floor+stepHeight,MathUtils.clamp(v/front,0,1));
  const point=(u,v,h=0)=>[mx+nz*u+nx*v,level(v)+h,mz-nx*u+nz*v];
  const local=(x,z)=>[nz*(x-mx)-nx*(z-mz),nx*(x-mx)+nz*(z-mz)];
  const corners=[point(left,back),point(right,back),point(right,front),point(left,front)];
  const footprint=ccw(corners.map(([x,,z])=>[x,z]));
  terrace={edge,point,local,level,footprint,corners,bounds:terraceBounds};
  // This landing joins the existing polygon to the full length of the step.
  // Both share the same plane. Clip the overlap before adding its triangles.
  landing=ccw([[left,front],[right,front],[right,10.4],[left,10.4]]
   .map(([u,v])=>{const [x,,z]=point(u,v);return [x,z];}));
  lower=lower.flatMap(t=>subtractConvex(t,footprint)??[t])
   .flatMap(t=>subtractConvex(t,landing)??[t]);
  lower.push(flat([landing[0],landing[1],landing[2]]),flat([landing[0],landing[2],landing[3]]));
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
 const at=(a,b,t)=>[MathUtils.lerp(a[0],b[0],t),MathUtils.lerp(a[1],b[1],t)];
 const perimeter=outline.flatMap(([a,b])=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length<1e-6)return [];
  const edges=terrace?[...outline,...terrace.footprint.map((p,i)=>[p,terrace.footprint[(i+1)%4]])]:outline;
  const splits=[0,1,...edges.flatMap(([c,d])=>crossings(a,b,c,d))].sort((a,b)=>a-b);
  return splits.slice(1).flatMap((t,i)=>{
   const start=splits[i];
   if(t-start<1e-7)return [];
   const [x,z]=at(a,b,(start+t)/2),padding=.002;
   const xx=x+dz/length*padding,zz=z-dx/length*padding;
   if(insideLower(xx,zz)||terrace&&contains(terrace.footprint,xx,zz))return [];
   if(terrace&&contains(terrace.footprint,x-dz/length*padding,z+dx/length*padding))return [];
   return [[at(a,b,start),at(a,b,t)]];
  });
 });
 function height(x,z){
  if(terrace){
   const [u,v]=terrace.local(x,z);
   if(u>=left&&u<=right&&v>=back&&v<=front)return terrace.level(v);
  }
  return insideLower(x,z)?floor:null;
 }
 return{height,lower,cuts,terrace,floor,perimeter};
}
