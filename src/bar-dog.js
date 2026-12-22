import {MathUtils} from 'three';
import {createAnimalModel} from './animal-models.js';

export function createBarDog(scene,env){
 const dog=createAnimalModel('dog',scene,{name:'Perro de la Revilla',size:1.04});
 const {RAPIER,world}=env,ray=new RAPIER.Ray({x:0,y:0,z:0},{x:0,y:0,z:1});
 const points=[[-67.8,94.5],[-73.3,96],[-73.8,91.7],[-70.9,91.7],[-64.4,94.4]]
  .filter(([x,z])=>!env.blocked(x,z,.60));
 if(!points.length){
  const {x,z}=env.safePoint(env.mapData.pois.find(p=>p.id==='ref/bar'));
  points.push([x,z]);
 }
 const [x,z]=points[0],root=dog.root;
 root.position.set(x,env.ground(x,z)+.025,z);
 root.rotation.y=1.1;
 let goal=0,wait=2.7,mode='sniff',speed=0,look=0,greet=0;
 function update(dt,active,player,viewer=player){
  const distance=Math.hypot(viewer.x-root.position.x,viewer.z-root.position.z);
  root.visible=distance<80;
  if(!root.visible)return;
  const time=active?dt:0,near=Math.hypot(player.x-root.position.x,player.z-root.position.z)<2.3&&Math.abs(player.y-root.position.y)<2.3;greet=Math.max(0,greet-time);
  let heading=root.rotation.y;
  if(near||greet>0){
   heading=Math.atan2(player.x-root.position.x,player.z-root.position.z);
   look=1.2;
   speed=0;
  }else if(wait>0){wait-=time;speed=0;}
  else{
   const [x,z]=points[goal],dx=x-root.position.x,dz=z-root.position.z,left=Math.hypot(dx,dz);
   if(left<.22){
    goal=(goal+1)%points.length;
    mode=goal%3===0?'rest':'sniff';wait=goal%3===0?8:3.2;speed=0;
   }else{
    mode='walk';heading=Math.atan2(dx,dz);
    const nextSpeed=left>5?1.56:1.02,step=Math.min(left,time*nextSpeed);
    const nx=root.position.x+dx/left*step,nz=root.position.z+dz/left*step,ny=env.ground(nx,nz)+.025;
    ray.origin={x:root.position.x,y:root.position.y+.31,z:root.position.z};ray.dir={x:dx/left,y:0,z:dz/left};
    const obstacle=world.castRay(ray,.58,true,undefined,undefined,undefined,undefined,c=>!c.isSensor()&&!c.parent()&&!env.terrainColliders.has(c.handle));
    if(env.blocked(nx,nz,.48)||Math.abs(root.position.y-ny)>.13||obstacle){
     goal=(goal+1)%points.length;mode='sniff';wait=2.4;speed=0;
    }else{
     speed=nextSpeed;root.position.set(nx,ny,nz);
    }
   }
  }
  look=Math.max(0,look-time);
  const turn=Math.atan2(Math.sin(heading-root.rotation.y),Math.cos(heading-root.rotation.y));
  root.rotation.y+=MathUtils.clamp(turn,-time*4.8,time*4.8);
  dog.pose(time,greet>0?'greet':look?'alert':mode,speed,distance,greet>0?2:look);
 }
 function near(p){return p&&Math.hypot(p.x-root.position.x,p.z-root.position.z)<1.9&&Math.abs(p.y-root.position.y)<1.55;}
 function greetPlayer(p){if(!near(p))return false;greet=3.1;look=2;wait=2.8;return true;}
 return {update,near,greet:greetPlayer,state:()=>({x:root.position.x,z:root.position.z,mode,animated:dog.modelReady,waypoints:points.length})};
}
