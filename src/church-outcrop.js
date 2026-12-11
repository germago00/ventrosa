import * as THREE from 'three';
import {fractureRock} from './clock-rock.js';
import {CHURCH_PATH,CHURCH_WALL_PATH,projectSegment} from './street-surfaces.js';

const GROUPS=[
 [105.8,-153.3,1.58,2.64,1.2,.39],[108.1,-153.9,1.82,2.12,1.7,.32],[106.5,-155.7,1.69,2.94,1.3,-.17],
 [109.3,-151.4,1.14,1.66,1.4,.15],[106.8,-149.5,1.10,1.81,1.3,.33],[107.6,-146.7,.95,1.35,1.2,.20],
 [106.3,-157.6,1.45,1.93,1.36,-.24],[108.4,-156.0,1.27,1.43,1.3,.40]
];
export function churchOutcrop({meshInto,counts,materials,world,RAPIER},ground){
 let faces=0;
 const protectedByPath=(x,z,r)=>[CHURCH_PATH,CHURCH_WALL_PATH].some(points=>points.slice(1).some((b,i)=>projectSegment(x,z,points[i],b).d<r+1.40));
 for(const [i,[x,z,w,h,d,yaw]] of GROUPS.entries()){
  if(protectedByPath(x,z,Math.max(w,d)))continue;
  const g=fractureRock(new THREE.IcosahedronGeometry(1,1),i*1.72);
  g.rotateZ(.24+i%3*.13);g.scale(w,h,d);
  const y=ground(x,z)-h*.36;
  meshInto(materials.clockRock?'clockRock':'fieldstone',g,x,y,z,[0x9e9a87,0xb4aa96,0xa7a596,0xad9d80][i%4],yaw);
  // One inset proxy for each rock. Its grassy base is buried in the existing slope.
  world.createCollider(RAPIER.ColliderDesc.cuboid(w*.40,h*.38,d*.43).setTranslation(x,y+h*.17,z).setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}));
  for(let k=0;k<4;k++){
   const a=k*2.39+i,p=x+Math.sin(a)*w*.73,q=z+Math.cos(a)*d*.67;
   if(protectedByPath(p,q,.28))continue;
   const bush=new THREE.IcosahedronGeometry(.46+(k%2)*.22,1);bush.scale(1.05,.55,.91);
   meshInto('plain',bush,p,Math.max(ground(p,q)+.13,y+h*.26),q,[0x6d744e,0x767f55,0x5c6645][k%3],a);
  }
  faces++;
 }
 counts.churchOutcrop=faces;
}
