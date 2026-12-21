import {createAvatar} from './avatar.js';
import {NPC_CAST,npcAvatar} from './npc-cast.js';
import {dynamicObject} from './geometry-kit.js';

const approach={x:158.5,z:-6.8};
const counter={x:160.5,z:-5.55};
const routeHeading=Math.atan2(counter.x-approach.x,counter.z-approach.z);
const customers={Elena:NPC_CAST.elena,Chino:NPC_CAST.javier,Nuria:NPC_CAST.nuria,Pablo:NPC_CAST.pablo,Clara:NPC_CAST.clara};

export function createPoolCustomers(scene,env){
 let rig,current=null,walk=1,atCounter=0;
 function show(customer){
  if(!customer){if(rig)rig.root.visible=false;current=null;return;}
  const profile=customers[customer]??NPC_CAST.pablo;
  if(!rig){
   rig=createAvatar(npcAvatar(profile,{ground:env.ground}));
   scene.add(dynamicObject(rig.root,'Clientes del bar de la piscina'));
  }else rig.setAppearance(profile.look,false,profile);
  current=customer;walk=0;atCounter=0;rig.root.name=customer;rig.root.visible=true;
  rig.root.rotation.y=routeHeading;
  update(0);
 }
 function update(dt,viewer){
  if(current===null)return;
  walk=Math.min(1,walk+dt/2.2);
  const x=approach.x+(counter.x-approach.x)*walk,z=approach.z+(counter.z-approach.z)*walk;
  rig.root.position.set(x,env.ground(x,z),z);
  const walking=walk<1;
  if(!walking)atCounter+=dt;
  const facing=walking||!viewer?routeHeading:Math.atan2(viewer.x-x,viewer.z-z);
  const heading=rig.root.rotation.y;
  const turn=Math.atan2(Math.sin(facing-heading),Math.cos(facing-heading));
  rig.root.rotation.y=heading+turn*Math.min(1,dt*5);
  rig.update(dt,walking?1.07:0,undefined,{mode:'walk',grounded:true,talking:!walking&&atCounter<2.8,listening:!walking&&atCounter>=2.8});
 }
 return {show,update};
}
