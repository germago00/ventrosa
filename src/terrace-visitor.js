import * as THREE from 'three';
import {createAvatar} from './avatar.js';
import {NPC_CAST,npcAvatar} from './npc-cast.js';
import {createTerraceTables} from './terrace-tables.js';

export function createTerraceVisitor(scene,env){
 const tables=createTerraceTables(scene,env);
 const plan=env.mapData.interactions.terraceVisit;
 const rig=createAvatar(npcAvatar(NPC_CAST.terrace,{ground:env.ground}));
 const actor=rig.root;
 actor.name='Vecino que entra y sale del bar';
 actor.visible=false;scene.add(actor);
 const sit={blend:0,hip:.87,footHeight:.11,footForward:.38,lean:.065,handRest:'lap'};
 const route=plan.route.map(([x,y,z])=>new THREE.Vector3(x,y-.04,z));
 const chair=route.at(-1),door=route[0],distance=route.slice(1).map((b,i)=>b.distanceTo(route[i]));
 const total=distance.reduce((sum,n)=>sum+n,0),pace=.78,walkTime=total/pace;
 let elapsed=4,heading=plan.heading,lastPhase='inside';
 const look=(dir)=>Math.atan2(dir.x,dir.z);
 const sample=new THREE.Vector3(),direction=new THREE.Vector3();
 function walk(r,reverse){
  let d=THREE.MathUtils.clamp(r,0,1)*total,i=0;
  while(i<distance.length-1&&d>distance[i])d-=distance[i++];
  sample.copy(route[i]).lerp(route[i+1],d/(distance[i]||1));
  direction.subVectors(route[i+1],route[i]);if(reverse)direction.negate();
  return look(direction);
 }
 function update(dt,player,{active,weather,indoors,onCup,viewer=player}){
  tables.update(dt,viewer,{active,indoors});
  const visible=!indoors&&weather.night<.65&&weather.rain<.5&&weather.snowCover<.45&&Math.hypot(viewer.x-chair.x,viewer.z-chair.z)<33;
  if(!visible){actor.visible=false;return;}
  if(active)elapsed+=dt;
  const time=elapsed%(20+walkTime*2),phase=time<4?'inside':time<4+walkTime?'out':time<18+walkTime?'seat':time<18+walkTime*2?'back':'inside';
  actor.visible=phase!=='inside';
  if(!actor.visible){actor.position.copy(door);lastPhase=phase;return;}
  let target=plan.heading,speed=0;
  sit.blend=0;
  if(phase==='out'||phase==='back'){
   const fraction=phase==='out'?(time-4)/walkTime:1-(time-18-walkTime)/walkTime;
   target=walk(fraction,phase==='back');
   actor.position.copy(sample);
   speed=pace;
  }else{
   const seated=time-(4+walkTime),blend=THREE.MathUtils.smoothstep(seated,0,1.05)*THREE.MathUtils.smoothstep(14-seated,0,1.05);
   actor.position.copy(chair);sit.blend=blend;
   if(lastPhase==='out')onCup?.(chair);
  }
  const difference=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
  heading+=difference*Math.min(1,dt*7);actor.rotation.y=heading;
  const face=Math.atan2(player.x-actor.position.x,player.z-actor.position.z)-heading;
  const near=actor.position.distanceTo(player)<3.8;
  rig.update(active?dt:0,speed,undefined,{mode:sit.blend>.006?'sit':'walk',seat:sit.blend>.006?sit:undefined,
   headYaw:near?THREE.MathUtils.clamp(Math.atan2(Math.sin(face),Math.cos(face)),-.50,.50):0,
   greeting:near&&phase==='seat'&&time-4-walkTime<2.1,grounded:true});
  lastPhase=phase;
 }
 return{update,state:()=>({visible:actor.visible,phase:lastPhase,x:actor.position.x,z:actor.position.z,sitting:sit.blend>.95})};
}
