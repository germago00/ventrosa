import * as THREE from 'three';
import {surfaceTexture} from './surface-materials.js';
import {groundPatch} from './ground-patch.js';
import {WEATHER_VISUAL} from './weather-finish.js';

const X=174.1,Z=1.2,ANGLE=.28,C=Math.cos(ANGLE),S=Math.sin(ANGLE);
const WEST=4,EAST=8.1;
export const POOL_LEVEL=18.58;
export function poolXZ(u,v){return [X+u*C+v*S,Z-u*S+v*C];}
export const POOL_CUT=[[-WEST,-EAST],[WEST,-EAST],[WEST,EAST],[-WEST,EAST]].map(([u,v])=>poolXZ(u,v));
export function poolGround(original,x,z){
 const dx=x-X,dz=z-Z,u=Math.abs(dx*C-dz*S),v=Math.abs(dx*S+dz*C);
 const fade=THREE.MathUtils.smoothstep(Math.max(u-5.22,v-9.16),0,3.8);
 return THREE.MathUtils.lerp(POOL_LEVEL,original(x,z),fade);
}

export function paintPoolBasin({box,beam,tri,quad,materials,makeMat,world,RAPIER,meshInto,counts},ground){
 const p=(u,v,h=0)=>{const [x,z]=poolXZ(u,v);return [x,POOL_LEVEL+h,z];};
 const floor=-.56,water=-.105,stone=0xd9d3bb;
 materials.poolTile=makeMat({map:surfaceTexture('poolTile'),roughness:.65});
 const mat=makeMat({color:0x9bd5d2,roughness:.22,transparent:true,opacity:.66,depthWrite:false,forceSinglePass:true});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.poolTime=WEATHER_VISUAL.time;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 poolUV;').replace('#include <begin_vertex>','#include <begin_vertex>\npoolUV=uv;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float poolTime;varying vec2 poolUV;')
   .replace('#include <color_fragment>','#include <color_fragment>\nfloat rip=sin(poolUV.x*33.+poolUV.y*16.+poolTime)*sin(poolUV.y*36.-poolTime*.85+cos(poolUV.x*17.));\ndiffuseColor.rgb+=vec3(.11,.18,.16)*smoothstep(.76,1.,rip);');
 };
 mat.customProgramCacheKey=()=> 'ventrosa-municipal-pool';
 materials.poolWater=mat;
 const rect=(u,v,uu,vv,y,key,tint,repeat=1)=>quad(key,p(u,v,y),p(uu,v,y),p(uu,vv,y),p(u,vv,y),tint,[[0,0],[repeat,0],[repeat,repeat],[0,repeat]]);
 rect(-WEST,-EAST,WEST,EAST,floor,'poolTile',0xa3c8cb,7.2);
 rect(-WEST,-EAST,WEST,EAST,water,'poolWater',0xb6e2de);
 for(const side of [-1,1]){
  const u=side*WEST,v=side*EAST;
  quad('poolTile',p(u,-EAST,floor),p(u,EAST,floor),p(u,EAST,.012),p(u,-EAST,.012),0xb6d2d3,[[0,0],[10,0],[10,.55],[0,.55]]);
  quad('poolTile',p(-WEST,v,floor),p(WEST,v,floor),p(WEST,v,.012),p(-WEST,v,.012),0xb4ccd0,[[0,0],[5,0],[5,.55],[0,.55]]);
  rect(side>0?WEST:-5.22,-9.16,side>0?5.22:-WEST,9.16,.038,'broomConcrete',stone,4);
  rect(-WEST,side>0?EAST:-9.16,WEST,side>0?9.16:-EAST,.038,'broomConcrete',stone,3);
  box('ashlar',...p(side*4.22,0,.030),.45,.09,16.75,stone,ANGLE);
  box('ashlar',...p(0,side*8.33,.030),8.65,.09,.46,stone,ANGLE);
  for(let i=0;i<34;i++){
   const k=-8.05+i*.48;
   beam(p(side*4.52,k,.044),p(side*4.68,k,.044),.015,.022,0x676f67);
  }
  solidLadder(-3.51,side*5.96);
 }
 function solidLadder(u,v){
  for(const z of [v-.23,v+.23]){
   beam(p(u-.54,z,.04),p(u-.25,z,.58),.045,.045,0xc0c5ba);
   beam(p(u-.25,z,.58),p(u+.04,z,.53),.046,.046,0xd3d9ce);
   beam(p(u+.04,z,.53),p(u+.15,z,-.48),.043,.044,0xb7c0ba);
  }
  for(const y of [-.40,-.22,-.04,.14])beam(p(u+.14,v-.23,y),p(u+.14,v+.23,y),.045,.070,0xb2c0bc);
 }
 // The shallow end is visible from above. Its treads also let players walk out.
 const treads=[{from:6.48,to:7.02,height:-.41},{from:7.02,to:7.56,height:-.25},{from:7.56,to:EAST,height:-.09}];
 for(const {from,to,height} of treads){
  box('poolTile',...p(0,(from+to)/2,(floor+height)/2),WEST*2,height-floor,to-from,0xb7d2ce,ANGLE,true);
  rect(-WEST,from+.018,WEST,from+.049,height+.002,'poolTile',0x789894,5);
 }
 const top=p(0,0,floor-.13);
 world.createCollider(RAPIER.ColliderDesc.cuboid(WEST,.13,EAST).setTranslation(...top).setRotation({x:0,y:Math.sin(ANGLE/2),z:0,w:Math.cos(ANGLE/2)}));
 for(const side of [-1,1]){
  world.createCollider(RAPIER.ColliderDesc.cuboid(.07,.27,EAST).setTranslation(...p(side*WEST,0,-.27)).setRotation({x:0,y:Math.sin(ANGLE/2),z:0,w:Math.cos(ANGLE/2)}));
  world.createCollider(RAPIER.ColliderDesc.cuboid(WEST,.27,.07).setTranslation(...p(0,side*EAST,-.27)).setRotation({x:0,y:Math.sin(ANGLE/2),z:0,w:Math.cos(ANGLE/2)}));
 }
 const path=[[160.8,7.2],[165.2,5.6],[170.7,4.2],[169.9,6.6],[162.4,10.6]];
 for(const face of groundPatch(path,ground,.078))tri('broomConcrete',...face,0xc6c0ad,face.map(([x,,z])=>[x*.5,z*.5]));
 for(const [x,z] of [[167.8,-7.2],[170.1,10.6]]){
  const y=ground(x,z);
  box('broomConcrete',x,y+.025,z,.84,.065,.88,0xc0bda9);
  beam([x,y+.05,z],[x,y+1.91,z],.05,.05,0xb6c1b6);
  beam([x,y+1.91,z],[x+.26,y+1.99,z],.043,.043,0xbaC2b5);
  meshInto('plain',new THREE.CylinderGeometry(.104,.095,.044,10),x+.25,y+1.965,z,0xb4bcb4);
 }
 for(const [x,z,rot,c] of [[182.7,-2.3,.57,0xbb744e],[183.2,2.4,-.17,0xe2c887],[187.7,4,.65,0xacbcb1]]){
  const y=ground(x,z)+.078,c0=Math.cos(rot),s0=Math.sin(rot);
  box('plain',x,y,z,1.41,.016,.68,c,rot);
  for(const u of [-.53,.54])box('plain',x+c0*u,y+.010,z-s0*u,.047,.015,.68,0xddd4bc,rot);
 }
 counts.poolBasin={ladders:2,showers:2,treads:treads.length,entry:true,floorY:POOL_LEVEL+floor,waterY:POOL_LEVEL+water};
}
