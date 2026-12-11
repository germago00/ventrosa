import * as THREE from 'three';
import {projectSegment,CHURCH_WALL_PATH,CHURCH_PATH} from './street-surfaces.js';
import {solidFence} from './fence-collision.js';
import {groundPatch} from './ground-patch.js';

const LOTS=[
 {from:[29,-64],to:[18,-60],house:924419,door:.48,finish:'stone'},
 {from:[48,-59],to:[57,-65],house:923439,door:.58,finish:'stone'},
 {from:[48,-89],to:[54,-85],house:922942,door:.50,finish:'wood'},
 {from:[-93,124],to:[-106,123],house:923923,door:.55,finish:'wood'}
];
function inside(x,z,ring){
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}
 return hit;
}

export function buildBackLots({quad,tri,beam,box,world,RAPIER,counts},ground,structures,mapData){
 const roads=[...mapData.roads.map(r=>({points:r.points.map(([x,,z])=>[x,z]),width:r.width})),{points:CHURCH_WALL_PATH,width:3.3},{points:CHURCH_PATH,width:3.1}];
 function clear(x,z){
  return !structures.some(h=>Math.hypot(x-h.x,z-h.z)<25&&inside(x,z,h.ring))&&
   !roads.some(r=>r.points.slice(1).some((b,i)=>projectSegment(x,z,r.points[i],b).d<r.width/2+.50));
 }
 let walls=0,gates=0,overhangs=0;
 for(const {from,to,house,door,finish} of LOTS){
  const [x0,z0]=from,[x1,z1]=to,dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L;
  const point=(u,d=0)=>[x0+dx*u+nx*d,z0+dz*u+nz*d];
  const p=(u,d,h=0)=>{const [x,z]=point(u,d);return[x,ground(x,z)+h,z];};
  const angle=Math.atan2(-dz,dx),half=.73/L,opening=[door-half,door+half];
  for(const [a,b] of [[0,opening[0]],[opening[1],1]]){
   const n=Math.ceil((b-a)*L/.79);
   for(let j=0;j<n;j++){
    const u=a+(b-a)*j/n,v=a+(b-a)*(j+1)/n;
    if(![u,(u+v)*.5,v].every(t=>clear(...point(t))))continue;
    const h=(finish==='stone'?.61:.91)+.10*Math.sin(j*1.65),base=p(u,0,-.045),end=p(v,0,-.045);
    for(const d of [-.16,.16])quad('fieldstone',p(u,d,-.07),p(v,d,-.07),p(v,d,h),p(u,d,h),j%3===0?0xc2b59b:0xaba28b);
    beam(p(u,0,h),p(v,0,h),.16,.37,0xb7ae94,'ashlar');
    solidFence(world,RAPIER,base,end,0,h+.075);
    walls++;
   }
  }
  if(opening.every(t=>clear(...point(t)))){
   for(const u of opening)box('ashlar',...p(u,0,.62),.28,1.24,.35,0xb2a58a,angle,true);
   const from=p(opening[0],0),to=p(opening[1],0),y=Math.max(from[1],to[1]);
   const [x,z]=point(door),h=1.02,color=finish==='stone'?0x566350:0x85694e;
   box(finish==='stone'?'plain':'carpentry',x,y+h/2,z,1.14,h,.11,color,angle,true);
   beam(p(opening[0]+.018,.07,.29),p(opening[1]-.018,.07,.89),.055,.052,0x645746,'carpentry');
   gates++;
  }
  if(house===923923||house===922942)continue;
  const shape=[point(.18,.8),point(.58,.8),point(.58,2.4),point(.18,2.4)];
  if(!shape.every(q=>clear(...q)))continue;
  for(const face of groundPatch(shape,ground,.046))tri('stone',...face,0xac9f87);
  const corners=[p(.18,.8,1.98),p(.58,.8,1.98),p(.58,2.4,1.76),p(.18,2.4,1.76)];
  quad('roofTile',...corners,0xa38970);
  for(const [i,[x,y,z]] of corners.entries()){
   const base=ground(x,z),h=y-base;
   box('carpentry',x,base+h/2,z,.13,h,.15,[0x79664c,0x74624b][i%2],angle,true);
  }
  overhangs++;
 }
 counts.backLots={wallSegments:walls,gates,overhangs};
}
