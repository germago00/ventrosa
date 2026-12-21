import {MathUtils} from 'three';
import {createAnimalModel} from './animal-models.js';
import {createAvatar} from './avatar.js';
import {NPC_CAST,npcAvatar} from './npc-cast.js';
import {dynamicObject} from './geometry-kit.js';
import {createVillageNavigation} from './village-navigation.js';

const JAVIER={x:-62.5,z:100.6};
const LOST_DOG={x:-174,z:-140};
const PATROL=[{x:-65.6,z:99.6},{x:-68.8,z:95.9},{x:-62.5,z:94},{x:-59.8,z:98.1}];
const onGround=(env,p)=>({x:p.x,y:env.ground(p.x,p.z),z:p.z});

export function createJavier(scene,env,progress,door){
 const stage=()=>progress?.stage();
 const rig=createAvatar(npcAvatar(NPC_CAST.javier,{ground:env.ground}));
 const person=dynamicObject(rig.root,'Chino');
 const plaza=onGround(env,env.blocked(JAVIER.x,JAVIER.z,.45)?env.safePoint(JAVIER):JAVIER);
 person.position.copy(plaza);
 person.rotation.y=-2.35;
 scene.add(person);
 const dog=createAnimalModel('dog',scene,{name:'Perro del Chino',size:1.28,coat:'shepherd'});
 const lost=onGround(env,LOST_DOG);
 const patrol=PATROL.filter(p=>!env.blocked(p.x,p.z,.4));
 const dogHome=onGround(env,patrol[0]??plaza);
 const phaseAtLoad=stage();
 const reunited=phaseAtLoad==='dog-reunited'||phaseAtLoad==='javier-to-bar';
 dog.root.position.copy(!progress||progress.musOpen()?dogHome:reunited?plaza:lost);
 const dogPoint=dog.root.position;
 let route=null,walk=null,patrolIndex=0,wait=1.5;

 function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
 function near(a,b){return distance(a,b)<2.4&&Math.abs(a.y-b.y)<1.65;}
 function move(root,target,speed,dt){
  const p=root.position,dx=target.x-p.x,dz=target.z-p.z,left=Math.hypot(dx,dz);
  if(left<.025)return true;
  const t=Math.min(1,dt*speed/left),x=p.x+dx*t,z=p.z+dz*t;
  p.set(x,env.ground(x,z),z);
  const heading=Math.atan2(dx,dz),turn=heading-root.rotation.y;
  root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*8);
  return t===1;
 }
 function routeHome(){
  // The tracks meet Calle Serna, which joins the village entrance and Calle del Valle.
  const points=id=>env.mapData.roads.find(r=>r.id===id)?.points.map(([x,,z])=>({x,z}))??[];
  const track=points('way/386037714').reverse(),slope=points('way/386037712');
  const junction=slope.findIndex(p=>track.length&&distance(p,track.at(-1))<.1);
  const serna=points('way/386037717').filter(p=>p.z>=27.174);
  const entry=points('way/375507090').filter(p=>p.z>=68.333&&p.z<=77.129&&p.x<=-87.966).reverse();
  const valley=points('way/282279493').filter(p=>p.x<=-70&&p.z>=77&&p.z<=100).reverse();
  return [...track,...slope.slice(Math.max(0,junction)),...serna,...entry,...valley,plaza];
 }
 function barRoute(){
  const acrossPlaza=[{x:-65.6,z:97},{x:-67,z:91},{x:-68,z:83},door];
  const crossesBuilding=acrossPlaza.some((end,i)=>{
   const start=acrossPlaza[i-1]??plaza,steps=Math.ceil(distance(start,end)/.5);
   for(let j=1;j<steps;j++){
    const t=j/steps;
    if(env.blocked(MathUtils.lerp(start.x,end.x,t),MathUtils.lerp(start.z,end.z,t),.25))return true;
   }
   return false;
  });
  if(!crossesBuilding)return acrossPlaza;
  const route=createVillageNavigation(env).path(plaza,door);
  return route.length?[...route,door]:acrossPlaza;
 }
 let poseTime=0;
 function update(dt,viewer,active,speaker){
  const phase=stage(),walking=phase==='javier-to-bar',running=phase==='dog-return';
  const ownerOutside=!progress||['dog-offer','dog-search','dog-return','dog-reunited','javier-to-bar'].includes(phase);
  const dogOutside=!progress||running||phase==='dog-search'||phase==='dog-reunited'||walking||progress.musOpen();
  person.visible=ownerOutside&&distance(person.position,viewer)<65;
  dog.root.visible=dogOutside&&distance(dogPoint,viewer)<105;
  if(active&&walking){
   walk??=barRoute();
   if(move(person,walk[0],1.55,dt))walk.shift();
   if(!walk.length){progress.advance('javier-arrived');person.visible=false;}
  }
  if(person.visible){
   const talking=speaker==='Chino';
   poseTime+=active||talking?dt:0;
   if(talking||distance(person.position,viewer)<21||poseTime>.10){
    rig.update(poseTime,walking?1.55:0,undefined,{mode:'walk',grounded:true,talking});
    poseTime=0;
   }
  }
  let speed=0;
  if(active&&running){
   route??=routeHome();
   speed=5.1;
   while(route.length&&distance(route[0],dogPoint)<.12)route.shift();
   if(route.length&&move(dog.root,route[0],speed,dt))route.shift();
   if(!route.length){progress.advance('dog-arrived');speed=0;}
  }else if(active&&dogOutside&&phase!=='dog-search'&&phase!=='dog-reunited'&&patrol.length&&dog.root.visible){
   wait-=dt;
   if(wait<=0){
    speed=1.15;
    if(move(dog.root,patrol[patrolIndex],speed,dt)){patrolIndex=(patrolIndex+1)%patrol.length;wait=2.2;}
   }
  }
  dog.pose(active?dt:0,speed?'walk':phase==='dog-search'?'sniff':'alert',speed,distance(dogPoint,viewer));
 }
 return {
  position:plaza,update,
  nearOwner:feet=>person.visible&&near(person.position,feet),
  nearDog:feet=>dog.root.visible&&near(dogPoint,feet),
  searchTarget:()=>stage()==='dog-search'?dogPoint:null,
 };
}
