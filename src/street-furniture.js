import {groundPatch} from './ground-patch.js';
import {projectSegment} from './street-surfaces.js';
import {createTreeFinish} from './tree-finish.js';

export function addSurveyedFurniture(h,ground,map,structures){
 const {box,beam,tri,counts}=h;
 const trees=createTreeFinish(h,ground);
 const streetSegments=map.roads.filter(r=>!['path','track','footway'].includes(r.kind))
  .flatMap(r=>r.points.slice(1).map((b,i)=>[[r.points[i][0],r.points[i][2]],[b[0],b[2]],r.width/2]));
 const occupied=(x,z)=>structures.some(s=>Math.hypot(s.x-x,s.z-z)<30&&
  s.ring.reduce((inside,a,i)=>{
   const b=s.ring[(i+1)%s.ring.length];
   return ((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])?!inside:inside;
  },false));
 const free=(x,z,margin=.41)=>!occupied(x,z)&&!streetSegments.some(([a,b,w])=>projectSegment(x,z,a,b).d<w+margin);
 const placed={walls:0,patches:0,trees:0,troughs:0};
 function patch(ring,material,tint){
  for(const [a,b,c] of groundPatch(ring,ground,.051))tri(material,a,c,b,tint,[a,c,b].map(p=>[p[0]/2.3,p[2]/2.3]));
  placed.patches++;
 }
 function wall(a,b,height,cap=true){
  const [dx,dz]=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(dx,dz),n=Math.ceil(l/1.05),angle=Math.atan2(-dz,dx);
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t;
   if(!free(x,z,.58))continue;
   const y=ground(x,z);
   box('fieldstone',x,y+height*.48,z,l/n+.025,height+.085,.39,0xb7aa96,angle,true);
   if(cap)box('ashlar',x,y+height,z,l/n+.025,.087,.45,0xc0b6a3,angle);
   placed.walls++;
  }
 }
 function tree(x,z,r){
  if(!free(x,z,.74))return;
  trees.tree(x,z,4,r,true);
  placed.trees++;
 }
 function basin(x,z,a){
  if(!free(x,z,.8))return;
  const y=ground(x,z),cos=Math.cos(a),sin=Math.sin(a);
  const at=(u,v,d)=>[x+cos*u+sin*d,y+v,z-sin*u+cos*d];
  const local=(u,yy,d,w,hh,depth,mat,tint)=>box(mat,...at(u,yy,d),w,hh,depth,tint,a);
  local(0,.15,0,1.76,.29,.88,'ashlar',0xaf9e83);
  for(const u of [-.80,.80])local(u,.355,0,.15,.41,.88,'ashlar',0xb7a58b);
  for(const d of [-.37,.37])local(0,.355,d,1.54,.41,.15,'ashlar',0xb7a58b);
  local(0,.274,0,1.42,.022,.55,'plain',0x75786a);
  local(0,.79,-.385,.99,.73,.19,'fieldstone',0xc1ab90);
  const top=at(0,1.37,-.36),p=at(-.52,1.15,-.267),q=at(.52,1.15,-.267);
  tri('ashlar',p,q,top,0xc1ab90);
  beam(at(0,.91,-.268),at(0,.88,-.08),.039,.039,0x645b48);
  placed.troughs++;
 }

 // Serna away from the photographed access: boundary positions are approximate.
 wall([-109.2,46],[-111.6,35],.45,false);
 wall([-99.8,53],[-103.7,43],.48,false);
 patch([[-107.2,53.8],[-105.8,52.6],[-104.6,55.25],[-106.2,56.9]],'plazaCobble25',0xa9a58d);

 // Stone terraces on the slope behind Río and the low edge by the paved fork.
 wall([35.7,-53.6],[43.0,-56.6],.56);
 wall([40.8,-58.1],[47.4,-61.1],.78,false);
 patch([[30.9,-51.9],[33.5,-52.7],[35.8,-50.5],[32.5,-49.0]],'plazaCobble25',0xc2b79d);

 // Llano: fan out from the fixed road axis towards the west-facing frontages.
 patch([[120.8,-104.3],[125.2,-98.9],[139.3,-99.3],[136.4,-104.0],[126.6,-108.5]],'setts',0xb5b3a9);
 basin(130.8,-108.3,-1.05);
 tree(129.6,-102.5,1.35);
 tree(130.3,-98.9,1.30);

 // Placita from the east, below the existing three church ramps.
 patch([[147.6,-134.9],[149.6,-137.4],[151.1,-140.1],[150.7,-135.7],[148.3,-132.9]],'grass',0x9ca781);
 wall([147.6,-137.6],[151.4,-142.2],.40,false);

 // Green verge and dry stone on the side opposite the church wall.
 wall([73.2,-181.3],[85.3,-181.5],.53,false);
 patch([[73,-175.5],[82,-174.3],[82,-172.7],[73,-172.7]],'grass',0x9daa76);

 // Broken edges and a shallow runnel on the Fuentevilla corner.
 patch([[184.9,-197],[186,-194.5],[185.5,-192.7],[184,-195.4]],'plazaCobble25',0xb5a991);
 const joint=[[186.4,-194.8],[186.8,-192.8]];
 beam(...joint.map(([x,z])=>[x,ground(x,z)+.065,z]),.028,.07,0x81796a,'ashlar');
 counts.surveyedFurniture=placed;
}
