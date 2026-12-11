import {createAnimalTracks} from './animal-tracks.js';
import * as THREE from 'three';
import {BOAR_HOMES,DEER_HOMES,HUNT_BOUNDS} from './game-data.js';
import {createAnimalModel} from './animal-models.js';
const RESPAWN_DELAY=105_000;
const COLLECTED_DELAY=50_000;
const RESPAWN_RETRY=4_000;
const SPAWN_CLEARANCE=30;

export function createWildlife(scene,env,playerCollider,forestry,now=Date.now){
 const homes=[...BOAR_HOMES.map(p=>[...p,'boar']),...DEER_HOMES.map(p=>[...p,'deer'])];
 const animals=homes.map(([x,z,kind],id)=>({id,kind,name:kind==='deer'?'Ciervo':'Jabalí',meat:kind==='deer'?3:2,home:{x,z},x,z,y:env.ground(x,z),heading:id*.7,speed:0,state:'wander',fear:0,away:{x:x-4,z:z-5},goal:{x:x+Math.sin(id)*4,z:z+3},down:false,injured:false,collected:false,respawnAt:0,fall:0,decision:0,steerTimer:0,steerGoal:null}));
 for(const a of animals){
  a.rig=createAnimalModel(a.kind,scene,{name:a.name+' '+(a.id+1),size:.89+(a.id%4)*.045,tint:.87+(a.id%3)*.07,phase:(a.id*.181)%1});
 }
 let time=0;
 const tracks=createAnimalTracks(scene,env.ground);
 const waterSpots=env.mapData.water.flatMap(w=>w.points.slice(1).flatMap((p,i)=>{const a=w.points[i],dx=p[0]-a[0],dz=p[1]-a[1],L=Math.hypot(dx,dz)||1,offset=(w.width||3)*.5+.8,n=Math.ceil(L/4),out=[];for(let k=0;k<n;k++){const t=k/n;out.push({x:a[0]+dx*t-dz/L*offset,z:a[1]+dz*t+dx/L*offset});}return out;})).filter(p=>p.x>HUNT_BOUNDS.minX+3&&p.x<HUNT_BOUNDS.maxX-3&&p.z>HUNT_BOUNDS.minZ+3&&p.z<HUNT_BOUNDS.maxZ-3&&!env.blocked(p.x,p.z,.6));
 const bounded=(x,z)=>x>HUNT_BOUNDS.minX+1.8&&x<HUNT_BOUNDS.maxX-1.8&&z>HUNT_BOUNDS.minZ+1.8&&z<HUNT_BOUNDS.maxZ-1.8;
 const clear=(x,z,a)=>bounded(x,z)&&!env.blocked(x,z,1)&&!forestry.blocked(x,z)&&Math.abs(env.ground(x,z)-a.y)<1.5;
 const offsets=[[0,0]];
 for(const radius of [10,20,34,48])for(let i=0;i<8;i++){
  const angle=i*Math.PI/4+radius*.17;
  offsets.push([Math.cos(angle)*radius,Math.sin(angle)*radius]);
 }
 function respawn(animal,player,stamp){
  for(const [dx,dz] of offsets){
   const x=animal.home.x+dx,z=animal.home.z+dz;
   if(!bounded(x,z)||Math.hypot(x-player.x,z-player.z)<SPAWN_CLEARANCE)continue;
   if(env.blocked(x,z,1)||forestry.blocked(x,z)||env.inRiverChannel?.(x,z))continue;
   if(animals.some(other=>other!==animal&&!other.down&&!other.collected&&Math.hypot(other.x-x,other.z-z)<4))continue;
   const y=env.ground(x,z);
   if([[1.1,0],[-1.1,0],[0,1.1],[0,-1.1]].some(([u,v])=>Math.abs(env.ground(x+u,z+v)-y)>.85))continue;
   Object.assign(animal,{x,y,z,heading:Math.atan2(x-player.x,z-player.z),speed:0,state:'wander',behavior:'wander',
    fear:0,away:{x,z},goal:{x:x+2,z:z+1},down:false,injured:false,collected:false,
    respawnAt:0,fall:0,decision:3,steerTimer:0,steerGoal:null});
   return;
  }
  animal.respawnAt=stamp+RESPAWN_RETRY;
 }
 function scare(player,radius=62){for(const a of animals)if(!a.down&&!a.collected&&Math.hypot(a.x-player.x,a.z-player.z)<radius){a.fear=7;a.away={x:player.x,z:player.z};a.state='flee';a.steerTimer=0;}}
 function update(dt,player,speed=0){
  time+=dt;
  const stamp=now();
  for(const a of animals){
   if(a.respawnAt&&stamp>=a.respawnAt)respawn(a,player,stamp);
   if(a.down){a.fall=Math.min(1,a.fall+dt*(a.kind==='deer'?1.5:2.4));a.speed=0;}
   else if(!a.collected){
    const distance=Math.hypot(a.x-player.x,a.z-player.z);if(distance<(a.kind==='deer'?(speed>4?30:22):(speed>4?21:14))){a.fear=5.5;a.away={x:player.x,z:player.z};if(a.state!=='flee')a.steerTimer=0;}else a.fear=Math.max(0,a.fear-dt);
    a.decision-=dt;const reached=Math.hypot(a.goal.x-a.x,a.goal.z-a.z)<1;
    if(a.fear>0||a.injured){a.state=a.injured?'injured':'flee';a.behavior='wander';a.decision=0;}
    else{if(a.decision<=0||(a.behavior==='water'&&reached)){const phase=time*.31+a.id*2.4,choice=((Math.floor(time/9)+a.id*3)%9+9)%9;if(a.behavior==='water'&&reached){a.behavior='drink';a.decision=8;}else if(choice<3){a.behavior=choice===0?'rest':'graze';a.decision=6+a.id*.35;}else if(choice===3&&waterSpots.length){a.behavior='water';a.goal=waterSpots.reduce((best,p)=>Math.hypot(a.x-p.x,a.z-p.z)<Math.hypot(a.x-best.x,a.z-best.z)?p:best,waterSpots[0]);a.decision=100;}else{a.behavior='wander';a.goal={x:a.home.x+Math.sin(phase)*6,z:a.home.z+Math.cos(phase*1.3)*5};a.decision=6+a.id*.2;}}a.state=a.behavior||'wander';}
    const escaping=a.state==='flee'||a.state==='injured',dx=escaping?a.x-a.away.x:a.goal.x-a.x,dz=escaping?a.z-a.away.z:a.goal.z-a.z,desired=Math.atan2(dx,dz);a.steerTimer-=dt;let best=a.steerGoal===null?null:{heading:a.steerGoal};if(a.steerTimer<=0){best=null;
    for(const offset of [0,.5,-.5,.95,-.95,1.55,-1.55,2.1,-2.1,Math.PI]){const heading=desired+offset,x=a.x+Math.sin(heading)*1.8,z=a.z+Math.cos(heading)*1.8;if(!clear(x,z,a))continue;const turn=Math.abs(THREE.MathUtils.euclideanModulo(heading-a.heading+Math.PI,Math.PI*2)-Math.PI),score=-Math.abs(offset)-Math.abs(env.ground(x,z)-a.y)*.65-turn*.10;if(!best||score>best.score)best={heading,score};}a.steerGoal=best?.heading??null;a.steerTimer=.12;}
    if(best){const turn=THREE.MathUtils.euclideanModulo(best.heading-a.heading+Math.PI,Math.PI*2)-Math.PI;a.heading+=THREE.MathUtils.clamp(turn,-dt*4.5,dt*4.5);a.speed=THREE.MathUtils.lerp(a.speed,a.injured?(a.kind==='deer'?1.85:1.38):a.state==='flee'?(a.kind==='deer'?5.4:3.8):['rest','graze','drink'].includes(a.state)?0:(a.kind==='deer'?.68:.52),Math.min(1,dt*4));const nx=a.x+Math.sin(a.heading)*a.speed*dt,nz=a.z+Math.cos(a.heading)*a.speed*dt;if(clear(nx,nz,a)){a.x=nx;a.z=nz;a.y=env.ground(nx,nz);}else{a.speed=0;a.steerTimer=0;}}else a.speed=0;
   }
   const distance=Math.hypot(a.x-player.x,a.z-player.z),root=a.rig.root;
   root.visible=!a.collected&&distance<125;
   if(root.visible){
    root.position.set(a.x,a.y+(a.down&&a.kind==='boar'?.31*a.fall:.025),a.z);
    root.rotation.y=a.heading;
    a.rig.pose(dt,a.state,a.speed,distance,a.fear,a.fall);
   }
  }
  tracks.update(dt,animals);
 }
 const interactionRange=70,ray=new THREE.Ray(),localRay=new THREE.Ray();
 const localOrigin=new THREE.Vector3(),localDirection=new THREE.Vector3(),contact=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0);
 const bodyBounds={
  deer:[new THREE.Box3(new THREE.Vector3(-.25,.78,-.60),new THREE.Vector3(.25,1.35,.61)),new THREE.Box3(new THREE.Vector3(-.15,1.19,.44),new THREE.Vector3(.15,1.75,.84))],
  boar:[new THREE.Box3(new THREE.Vector3(-.24,.27,-.55),new THREE.Vector3(.24,.87,.49)),new THREE.Box3(new THREE.Vector3(-.17,.23,.39),new THREE.Vector3(.17,.61,.77))]
 };
 function obstacle(origin,direction,max){
  return env.world.castRay(new env.RAPIER.Ray(origin,direction),max,true,undefined,undefined,playerCollider,undefined,c=>!c.isSensor());
 }
 function sight(origin,direction,max=interactionRange){
  let best=null,limit=max;ray.set(origin,direction);
  for(const a of animals){
   if(a.down||a.collected||Math.hypot(a.x-origin.x,a.z-origin.z)>limit+1)continue;
   localOrigin.copy(origin).sub(a.rig.root.position).applyAxisAngle(axis,-a.heading).divide(a.rig.root.scale);
   localDirection.copy(direction).applyAxisAngle(axis,-a.heading).divide(a.rig.root.scale);
   localRay.set(localOrigin,localDirection);
   for(const [index,box] of bodyBounds[a.kind].entries()){
    if(!localRay.intersectBox(box,contact))continue;
    const distance=contact.sub(localOrigin).dot(localDirection)/localDirection.lengthSq();
    if(distance<0||distance>=limit)continue;
    best={animal:a,zone:index===1?'head':'body',distance,point:ray.at(distance,new THREE.Vector3())};limit=distance;
   }
  }
  return best&&!obstacle(origin,direction,best.distance)?best:null;
 }
 function shoot(origin,direction,player){
  const hit=sight(origin,direction);
  scare(player);
  if(hit){
   const a=hit.animal;
   a.down=hit.zone==='head'||a.injured;a.injured=!a.down;
   a.state=a.down?'down':'injured';a.fall=0;a.speed=a.down?0:a.speed*.52;
   if(a.down)a.respawnAt=now()+RESPAWN_DELAY+a.id*900;
   a.away={x:player.x,z:player.z};a.fear=9;a.steerTimer=0;
   return hit;
  }
  const blocked=obstacle(origin,direction,interactionRange);
  return{obstacle:!!blocked,point:origin.clone().addScaledVector(direction,blocked?.timeOfImpact??interactionRange)};
 }
 function nearestPiece(p){return animals.find(a=>a.down&&!a.collected&&Math.hypot(a.x-p.x,a.z-p.z)<2.8);}
 function collect(a){
  a.collected=true;
  a.state='collected';
  a.respawnAt=Math.min(a.respawnAt||Infinity,now()+COLLECTED_DELAY+a.id*900);
 }
 function restore(saved,{savedAt,player}={}){
  if(!Array.isArray(saved))return;
  const stamp=now(),reference=Number.isFinite(savedAt)&&savedAt>0?Math.min(stamp,savedAt):stamp;
  for(const a of animals){
   const b=saved.find(s=>s.id===a.id);
   if(!b||!Number.isFinite(b.x)||!Number.isFinite(b.z)||!bounded(b.x,b.z)||env.blocked(b.x,b.z,.6))continue;
   for(const key of ['x','z','heading','fall','decision'])if(Number.isFinite(b[key]))a[key]=b[key];
   a.y=env.ground(a.x,a.z);
   a.collected=!!b.collected;
   a.down=a.collected||!!b.down;
   a.injured=!a.down&&!!b.injured;
   a.behavior='wander';
   a.state=a.collected?'collected':a.down?'down':a.injured?'injured':'wander';
   a.speed=0;
   const remaining=a.collected&&Number.isFinite(b.respawn)?Math.max(0,b.respawn)*1000:a.collected?COLLECTED_DELAY:RESPAWN_DELAY;
   const deadline=Number.isFinite(b.respawnAt)&&b.respawnAt>0?b.respawnAt:reference+remaining+a.id*900;
   a.respawnAt=a.down?Math.min(deadline,stamp+RESPAWN_DELAY+a.id*900):0;
  }
  update(0,Number.isFinite(player?.x)&&Number.isFinite(player?.z)?player:{x:999,z:999});
 }
 update(0,{x:0,z:0});
 return{restore,snapshot:()=>animals.map(({id,x,z,heading,down,injured,collected,respawnAt,fall,decision})=>({id,x,z,heading,down,injured,collected,respawnAt,fall,decision})),animals,update,sight,shoot,scare,nearestPiece,collect,state:()=>animals.map(({id,kind,name,meat,x,y,z,heading,speed,state,fear,down,injured,collected,respawnAt,rig})=>({id,kind,name,meat,x,y,z,heading,speed,state,fear,down,injured,collected,respawnSeconds:Math.max(0,Math.ceil((respawnAt-now())/1000)),animated:rig.modelReady}))};
}
