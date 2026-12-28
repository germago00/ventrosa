import * as THREE from 'three';
import {mergeParts,partBox as box,partCylinder as cylinder,dynamicObject} from './geometry-kit.js';
export const BIKE_HOME={x:-8.5,z:137.3,heading:-.355,address:'Casa la Cal 5'};
const clamp=THREE.MathUtils.clamp;
const wheelRadius=.364,crankRadius=.17,crankHeight=.43,crankZ=-.04;
export function bicycleMotion(state,dt,input,env){
 if(dt<=0)return {x:0,z:0,turn:0,speed:state.speed};
 const drive=clamp(input.forward||0,-1,1),steer=-clamp(input.steer||0,-1,1),limit=input.fast?8.4:6.4;
 const target=input.braking?0:drive>0?limit:drive<0?(state.speed>.15?0:-1.5):0;
 const acceleration=input.braking||drive<0&&state.speed>0?7:drive?3.4:2.1;
 state.speed+=clamp(target-state.speed,-acceleration*dt,acceleration*dt);
 const turn=steer*Math.min(1.25,Math.abs(state.speed)*.42)*Math.sign(state.speed||1)*dt;
 state.heading+=turn;state.steerVisual=THREE.MathUtils.lerp(state.steerVisual||0,steer,1-Math.exp(-dt*8));state.lean=THREE.MathUtils.lerp(state.lean||0,-steer*Math.min(1,Math.abs(state.speed)/6)*.11,1-Math.exp(-dt*7));
 const dx=Math.sin(state.heading)*state.speed*dt,dz=Math.cos(state.heading)*state.speed*dt;
 const grade=env.ground(state.x+dx,state.z+dz)-env.ground(state.x,state.z);
 const obstruction=env.blocked(state.x+dx+Math.sin(state.heading)*.72*Math.sign(state.speed||1),state.z+dz+Math.cos(state.heading)*.72*Math.sign(state.speed||1),.25);
 if(obstruction||Math.abs(grade)>.30){state.speed=0;return {x:0,z:0,turn,speed:0};}
 return{x:dx,z:dz,turn,speed:state.speed};
}
export function createBicycle(scene,env){
 const state={...BIKE_HOME,y:env.ground(BIKE_HOME.x,BIKE_HOME.z),speed:0,riding:false,phase:0,pitch:0},root=dynamicObject(new THREE.Group(),'bicycle');scene.add(root);
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.18}),parts=[];
 const pipe=(a,b,r,color=0x526b63)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);return{g:new THREE.CylinderGeometry(r,r,d.length(),8),p:A.add(B).multiplyScalar(.5).toArray(),r:new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())).toArray().slice(0,3),c:color};};
 const rear=[0,wheelRadius,-.76],bottom=[0,crankHeight,crankZ],seat=[0,.95,-.20],head=[0,.95,.49];
 for(const[a,b]of [[rear,bottom],[rear,seat],[bottom,seat],[seat,head],[bottom,head]])parts.push(pipe(a,b,.027));
 const steering=new THREE.Group();
 steering.position.set(0,.95,.50);
 root.add(steering);
 const fork=new THREE.Mesh(mergeParts([-1,1].map(side=>pipe(
  [side*.055,wheelRadius-.95,.26],[side*.055,-.02,0],.023,0x9b9d91))),material);
 fork.castShadow=true;steering.add(fork);
 for(const side of [-1,1])parts.push(pipe([side*.055,wheelRadius,-.76],[side*.055,.94,-.20],.017));
 parts.push(pipe([0,.92,-.2],[0,1.015,-.22],.022,0xa7a89b),box([0,1.03,-.24],[.25,.065,.30],0x41483e));
 const handlebars=new THREE.Group();handlebars.position.set(0,.17,.03);handlebars.add(new THREE.Mesh(mergeParts([pipe([0,-.17,-.03],[0,0,.03],.022,0xb1b0a1),pipe([-.29,0,.03],[.29,0,.03],.023,0x939b8f),pipe([-.29,0,.03],[-.29,0,.15],.027,0x333c35),pipe([.29,0,.03],[.29,0,.15],.027,0x333c35)]),material));steering.add(handlebars);
 parts.push(box([0,.97,-.43],[.14,.10,.04],0xb64e36),box([0,1.03,.59],[.085,.065,.055],0xe0dab9),pipe([.06,.4,-.06],[.18,.02,-.23],.012,0x5a6356));
 const mesh=new THREE.Mesh(mergeParts(parts),material);mesh.name='bicycle-frame';mesh.castShadow=true;root.add(mesh);
 const wheels=[];for(const z of [-.76,.76]){
  const wparts=[{g:new THREE.TorusGeometry(.33,.034,6,32),r:[0,Math.PI/2,0],c:0x333b35},{g:new THREE.TorusGeometry(.292,.012,4,32),r:[0,Math.PI/2,0],c:0xb9b7a7},{g:new THREE.CylinderGeometry(.04,.04,.15,8),r:[0,0,Math.PI/2],c:0x8d9688}];
  for(let j=0;j<16;j++){const a=j*Math.PI/8;wparts.push(pipe([0,0,0],[0,Math.sin(a)*.29,Math.cos(a)*.29],.0035,0xb3b5a7));}
  const w=new THREE.Mesh(mergeParts(wparts),material);w.castShadow=true;
  if(z>0){w.position.set(0,wheelRadius-.95,.26);steering.add(w);}
  else{w.position.set(0,wheelRadius,z);root.add(w);}
  wheels.push(w);
 }
 const crank=new THREE.Group();crank.position.set(0,crankHeight,crankZ);root.add(crank);
 crank.add(new THREE.Mesh(mergeParts([-1,1].map(side=>pipe(
  [side*.10,0,0],[side*.10,0,side*crankRadius],.018,0x9fa595))),material));
 const pedals=[-1,1].map(side=>{
  const pedal=new THREE.Mesh(new THREE.BoxGeometry(.15,.035,.10),
   new THREE.MeshStandardMaterial({color:0x474f43,roughness:.8}));
  root.add(pedal);return {side,pedal};
 });
 let parkedCollider=null,visualY=state.y;
 function collider(){if(parkedCollider){env.world.removeCollider(parkedCollider,true);parkedCollider=null;}if(!state.riding)parkedCollider=env.world.createCollider(env.RAPIER.ColliderDesc.cuboid(.22,.46,.93).setTranslation(state.x,state.y+.48,state.z).setRotation({x:0,y:Math.sin(state.heading/2),z:0,w:Math.cos(state.heading/2)}));}
 const poi={id:'ref/bicycle',name:'Bicicleta · Casa la Cal 5',x:state.x,z:state.z,y:state.y};env.mapData.pois.push(poi);
 function near(p){return !state.riding&&Math.hypot(p.x-state.x,p.z-state.z)<2.3&&Math.abs(p.y-state.y)<1.6;}
 function mount(p){if(!near(p))return null;state.riding=true;state.speed=0;state.lean=state.steerVisual=0;collider();return{x:state.x,y:state.y,z:state.z,heading:state.heading};}
 function dismount(p){if(!state.riding)return null;for(const sign of [1,-1]){const x=p.x+Math.cos(state.heading)*.86*sign,z=p.z-Math.sin(state.heading)*.86*sign,y=env.ground(x,z);if(env.blocked(x,z,.40)||Math.abs(y-p.y)>.55)continue;park(p);return{x,y,z};}return null;}
 function park(p){state.riding=false;state.speed=0;state.lean=state.steerVisual=0;state.x=p.x;state.z=p.z;state.y=env.ground(p.x,p.z);collider();}
 function drive(dt,input,p){state.x=p.x;state.z=p.z;return bicycleMotion(state,dt,input,env);}
 function update(dt,p,on,moved=0){
  if(state.riding){state.x=p.x;state.z=p.z;state.y=p.y;if(on){state.phase+=moved/wheelRadius;if(Math.abs(state.speed)>.2&&Math.abs(moved)<Math.abs(state.speed)*dt*.15)state.speed=0;}}
  state.pitch=THREE.MathUtils.clamp(-Math.atan2(env.ground(state.x+Math.sin(state.heading)*.76,state.z+Math.cos(state.heading)*.76)-env.ground(state.x-Math.sin(state.heading)*.76,state.z-Math.cos(state.heading)*.76),1.52),-.45,.45);
  visualY=!state.riding||!dt||Math.abs(state.y-visualY)>.75
   ?state.y:THREE.MathUtils.lerp(visualY,state.y,1-Math.exp(-dt*20));
  root.position.set(state.x,visualY,state.z);root.rotation.order='YXZ';root.rotation.set(state.pitch,state.heading,state.riding?(state.lean||0):.10);
  wheels.forEach(w=>w.rotation.x=state.phase);
  steering.rotation.y=(state.steerVisual||0)*.32;
  crank.rotation.x=state.phase*.45;
  for(const {side,pedal} of pedals)pedal.position.set(
   side*.15,crankHeight-side*crankRadius*Math.sin(crank.rotation.x),crankZ+side*crankRadius*Math.cos(crank.rotation.x));
  poi.x=state.x;poi.z=state.z;poi.y=state.y;poi.heading=state.heading;
 }
 function restore(s){if(!s||!Number.isFinite(s.x)||!Number.isFinite(s.z)||s.x<-325||s.x>425||s.z<-425||s.z>325||env.blocked(s.x,s.z,.3))return false;state.x=s.x;state.z=s.z;state.y=env.ground(s.x,s.z);state.heading=Number.isFinite(s.heading)?s.heading:BIKE_HOME.heading;state.riding=false;state.speed=0;state.phase=Number.isFinite(s.phase)?s.phase:0;state.lean=state.steerVisual=0;collider();update(0,{x:state.x,y:state.y,z:state.z},false);return true;}
 collider();update(0,{x:state.x,y:state.y,z:state.z},false);
 return{restore,near,mount,dismount,park,drive,update,root,riding:()=>state.riding,heading:()=>state.heading,pose:()=>({mode:'bike',bikePitch:state.pitch,bikeLean:state.lean||0,pedalPhase:state.phase*.45,grips:Object.fromEntries([['right',-.29],['left',.29]].map(([name,x])=>{const a=steering.rotation.y,z=.14;return[name,[x*Math.cos(a)+z*Math.sin(a),1.12,.50-x*Math.sin(a)+z*Math.cos(a)]];}))}),state:()=>({...state})};
}
