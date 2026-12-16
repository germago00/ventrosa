import {createAvatar} from './avatar.js';
import {dynamicObject} from './geometry-kit.js';
import {POOL_ORDERS} from './story-progress.mjs';

const approach={x:158.5,z:-6.8};
const counter={x:160.5,z:-5.55};
const looks=['woman','man','neighbour','host','woman'];

export function createPoolCustomers(scene,env){
 let rig,current=null,walk=1;
 function show(index){
  if(index===null){if(rig)rig.root.visible=false;current=null;return;}
  if(!rig){
   rig=createAvatar({ground:env.ground,look:looks[index],realistic:true,skinTint:0xc4916b,outfitTint:0x53756b});
   scene.add(dynamicObject(rig.root,'Clientes del bar de la piscina'));
  }else rig.setAppearance(looks[index],false);
  current=index;walk=0;rig.root.name=POOL_ORDERS[index].customer;rig.root.visible=true;update(0);
 }
 function update(dt){
  if(current===null)return;
  walk=Math.min(1,walk+dt/2.2);
  const x=approach.x+(counter.x-approach.x)*walk,z=approach.z+(counter.z-approach.z)*walk;
  rig.root.position.set(x,env.ground(x,z),z);
  rig.root.rotation.y=Math.atan2(counter.x-approach.x,counter.z-approach.z);
  rig.update(dt,walk<1?1.07:0,undefined,{mode:'walk',grounded:true});
 }
 return {show,update};
}
