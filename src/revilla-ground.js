import {MathUtils,ShapeUtils,Vector2} from 'three';
import {projectSegment} from './street-surfaces.js';
import {revillaEdges} from './revilla.js';
import {subtractConvex} from './rio.js';

const terraceBounds={left:-3.1,right:9,back:0,front:5.4};
const stepHeight=.17;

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

export function makeRevillaGround(plaza,structures,original){
 const ring=ccw(plaza.ring),bar=structures.find(house=>house.reference?.type==='bar-red');
 const edge=bar&&revillaEdges(bar,structures)[0],floor=plaza.height+.04;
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
 const levelRings=landing?[ring,landing]:[ring],boundsPoints=levelRings.flat();
 const minX=Math.min(...boundsPoints.map(p=>p[0]))-2.6,maxX=Math.max(...boundsPoints.map(p=>p[0]))+2.6;
 const minZ=Math.min(...boundsPoints.map(p=>p[1]))-2.6,maxZ=Math.max(...boundsPoints.map(p=>p[1]))+2.6;
 function surrounding(x,z){
  const base=original(x,z);
  if(x<minX||x>maxX||z<minZ||z>maxZ)return base;
  if(levelRings.some(polygon=>contains(polygon,x,z)))return floor;
  let distance=Infinity;
  for(const polygon of levelRings){
   for(let i=0;i<polygon.length;i++){
    distance=Math.min(distance,projectSegment(x,z,polygon[i],polygon[(i+1)%polygon.length]).d);
   }
  }
  return MathUtils.lerp(floor,base,MathUtils.smoothstep(distance,.04,2.4));
 }
 function height(x,z){
  if(terrace){
   const [u,v]=terrace.local(x,z);
   if(u>=left&&u<=right&&v>=back&&v<=front)return terrace.level(v);
  }
  return levelRings.some(polygon=>contains(polygon,x,z))?floor:null;
 }
 return{height,surrounding,lower,cuts,terrace,floor};
}
