import {createMayorTour} from './mayor-tour.js';
import {mayorLabel,createMayorDialog,GUIDE_TOPICS} from './mayor-guide.js';
import * as THREE from 'three';
import {createAvatar} from './avatar.js';
import {NPC_CAST,npcAvatar} from './npc-cast.js';
import {createRocketResident} from './rocketbox.js';
import {createVillageNavigation} from './village-navigation.js';
import {SHEEPFOLD_ID,sheepfoldFront} from './sheepfold.js';
function tintResidentClothes(model,materialName,color){
 // Preserve the animated Rocketbox mesh and its baked cloth detail.
 model.traverse(object=>{
  if(!object.isMesh||!Array.isArray(object.material)&&object.material?.name!==materialName)return;
  const recolor=material=>{
   if(material.name!==materialName)return material;
   const outfit=material.clone();
   outfit.color.setHex(color);
   outfit.roughness=.93;
   return outfit;
  };
  object.material=Array.isArray(object.material)?object.material.map(recolor):recolor(object.material);
 });
}

// Non-blocking ambient residents; Domingo and his role are supplied by the user.
export function createVillagers(scene,env,notify,options={}){
 const tour=createMayorTour(env,notify,GUIDE_TOPICS),guide=createMayorDialog(options.onGuide,tour),entrance=env.safePoint(env.mapData.pois.find(p=>p.id==='ref/puente-entrada'));
 const heightCache=new Map(),cachedGround=(x,z)=>{const xx=Math.round(x*12),zz=Math.round(z*12),key=xx+','+zz;if(!heightCache.has(key)){if(heightCache.size>4096)heightCache.clear();heightCache.set(key,env.ground(xx/12,zz/12));}return heightCache.get(key);};
 const sheepfold=env.structures.find(building=>building.id===SHEEPFOLD_ID);
 let raquelAtFold;
 if(!options.story&&sheepfold){
  const front=sheepfoldFront(sheepfold);
  for(const [u,offset] of [[.28,4.6],[.40,4.6],[.23,4.2]]){
   const x=front.a[0]+front.dx*u+front.nx*offset,z=front.a[1]+front.dz*u+front.nz*offset;
   if(env.blocked(x,z,.4))continue;
   raquelAtFold={name:'Raquel',cast:'raquel',heading:front.angle+Math.PI,route:[[x,z]],
    greeting:'Buenas. Estoy echándoles un ojo a las ovejas. Si te acercas despacio, no se asustan.'};
   break;
  }
 }
 const specs=[
  ...(options.story?[{name:'Santiago',cast:'santiago',heading:2.1,route:[[options.story.start.x,options.story.start.z]],story:true}]:[{name:'Domingo',cast:'domingo',guide:true,heading:.8,route:[[entrance.x,entrance.z]]}]),
  ...(options.story?[
   {name:'Álvaro',cast:'alvaro',heading:options.alvaro.heading,route:[[options.alvaro.x,options.alvaro.z]],story:true},
   {name:'Raquel',cast:'raquel',heading:1.55,route:[[options.raquel.x,options.raquel.z]],story:true},
  ]:raquelAtFold?[raquelAtFold]:[]),
  {name:'Vecino del banco',cast:'bench',sit:true,heading:Math.PI,route:[[-76,88]]},
  {name:'Vecina de la terraza',cast:'neighbour',heading:1.55,route:[[-61,91],[-64,94]]},
  {name:'Paseante',cast:'walker',heading:2.4,route:[[-74,101],[-76,95],[-74,90]]},
  {name:'Paseante de Ando',cast:'ando',heading:2.6,route:[[-71.75,45.78],[-73.2,48.5]],greeting:'Voy a dar una vuelta por Ando.'},
  {name:'Vecino de Llano',cast:'llano',heading:.8,route:[[120.28,-103.47],[121.5,-101.8]],greeting:'¡Buenas! Hoy da gusto pasear.'},
  {name:'Paseante de la piscina',cast:'swimmer',heading:1.55,route:[[161.3,19.9],[165,19.4]],greeting:'Voy hacia la piscina.'},
  {name:'Vecino',cast:'plaza',heading:3.2,route:[[-68,96],[-64,99],[-60,96]]},
 ];
 const actors=specs.map((s,i)=>{
  const fallback=createAvatar(npcAvatar(NPC_CAST[s.cast],{ground:cachedGround}));
  const rocket={domingo:'bench',bench:'llano',walker:'walker',ando:'ando',llano:'llano',swimmer:'pool'}[s.cast];
  const clothes=s.cast==='domingo'?['m004_body',0xcaaa81]:s.cast==='bench'?['m012_body',0x789794]:null;
  const rig=rocket?createRocketResident(rocket,fallback,clothes?model=>tintResidentClothes(model,...clothes):undefined):fallback;
  const root=rig.root;
  root.name=s.name;
  const route=s.route.filter(([x,z])=>!env.blocked(x,z,.4));
  if(!route.length){const [x,z]=s.route[0],point=env.safePoint({x,z});route.push([point.x,point.z]);}
  const [x,z]=route[0];
  root.position.set(x,env.ground(x,z),z);
  root.rotation.y=s.heading;
  if(s.sit)root.position.z-=.12;
  if(!s.sit)rig.update(0,0,undefined,{mode:'walk',grounded:true});
  if(s.guide){
   root.add(mayorLabel());
   env.mapData.pois.push({id:'ref/santiago',name:'Domingo · alcalde y guía',x,z,y:root.position.y});
  }
  scene.add(root);
  return {...s,rig,route,index:route.length>1?1:0,wait:2+i,greet:0,poseTime:.11,speed:0,headYaw:0};
 });
 const benchPose={blend:1,hip:.94,footHeight:.10,footForward:.43,lean:.06};
 const santiago=options.story?actors[0]:null;
 let relocation=[],relocated=false;
 function relocateSantiago(animate){
  if(!santiago||relocated)return;
  relocated=true;
  const root=santiago.rig.root,dest=options.story.destination;
  if(animate){
   const [start,...rest]=options.story.approach;
   const route=createVillageNavigation(env).path(root.position,start);
   if(route.length)relocation=[...route,...rest];
  }
  if(!relocation.length)root.position.set(dest.x,env.ground(dest.x,dest.z),dest.z);
 }
 function walkToTownHall(dt){
  const root=santiago.rig.root,point=relocation[0],dx=point.x-root.position.x,dz=point.z-root.position.z,distance=Math.hypot(dx,dz);
  const step=Math.min(distance,dt*1.55);
  if(distance>.001){
   const x=root.position.x+dx/distance*step,z=root.position.z+dz/distance*step;
   root.position.set(x,env.ground(x,z),z);
   const desired=Math.atan2(dx,dz),turn=desired-santiago.heading;
   santiago.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*6);
  }
  if(distance-step<.015)relocation.shift();
  return 1.55;
 }
 if(options.story?.livesAtTownHall)relocateSantiago(false);
 if(!options.story)tour.attach(actors[0],env.mapData.pois.find(p=>p.id==='ref/santiago'));
 const button=document.createElement('button');button.id='villager-hint';button.hidden=true;button.style.cssText='position:fixed;left:18px;bottom:250px;z-index:8;padding:9px 14px;border:1px solid #7d927a;border-radius:7px;background:#f6f1df;color:#2d4c3b';document.body.append(button);let closest=null;button.onclick=()=>{if(closest)greet(closest);};
 function greet(a){if(a.guide){a.greet=2;guide.open();return;}a.greet=3.2;a.wait=4;notify(a.name+': '+(a.greeting||['¡Buenas! Disfruta del paseo.','Qué tranquilo está hoy el pueblo.','Por la fuente puedes seguir hacia el monte.','Si subes al reloj, merece la pena pararse a mirar.'][Math.max(0,actors.indexOf(a)-1)%4]));}
 function update(dt,p,{active=true,night=0,bike=false,indoors=false,speaker,viewer=p}={}){
  closest=null;for(const a of actors){a.speed=a===santiago&&active&&relocation.length?walkToTownHall(dt):0;if(a.guide)tour.tick(active?dt:0,p,indoors);const root=a.rig.root,d=Math.hypot(root.position.x-viewer.x,root.position.z-viewer.z);root.visible=!indoors&&d<70&&(a.guide||a.story||night<.8);if(!root.visible)continue;const tick=active?dt:0;a.greet=Math.max(0,a.greet-tick);a.wait-=tick;
   if(!a.guide&&!a.sit&&a.route.length>1&&a.wait<=0&&a.greet===0){const target=a.route[a.index],dx=target[0]-root.position.x,dz=target[1]-root.position.z,L=Math.hypot(dx,dz);if(L<.18){a.index=(a.index+1)%a.route.length;a.wait=3+actors.indexOf(a);}else{const step=Math.min(L,tick*.65),nx=root.position.x+dx/L*step,nz=root.position.z+dz/L*step;if(!env.blocked(nx,nz,.35)){root.position.set(nx,env.ground(nx,nz),nz);const desired=Math.atan2(dx,dz),turn=THREE.MathUtils.euclideanModulo(desired-a.heading+Math.PI,Math.PI*2)-Math.PI;a.heading+=turn*Math.min(1,tick*5);a.speed=.65;}else{a.index=(a.index+1)%a.route.length;a.wait=3;}}}
   const toward=Math.atan2(p.x-root.position.x,p.z-root.position.z),turn=Math.atan2(Math.sin(toward-a.heading),Math.cos(toward-a.heading));
   if(a.greet&&!a.sit)a.heading+=turn*Math.min(1,tick*4);
   const target=d<3.6&&a.speed<.15?THREE.MathUtils.clamp(turn,-.50,.50):0;
   a.headYaw=THREE.MathUtils.lerp(a.headYaw,target,1-Math.exp(-tick*3));
   root.rotation.y=a.heading;
   const talking=speaker===a.name||a.greet>0&&a.greet<1.8;
   a.poseTime+=talking?dt:tick;
   if(d<20||a.poseTime>.105){
    a.rig.update(a.poseTime,a.speed,undefined,{mode:a.sit?'sit':'walk',seat:a.sit?benchPose:undefined,greeting:a.greet>1.8,grounded:true,headYaw:a.headYaw,talking});
    a.poseTime=0;
   }
   if(!a.story&&d<2.4&&active&&!bike&&(!closest||d<Math.hypot(closest.rig.root.position.x-p.x,closest.rig.root.position.z-p.z)))closest=a;
  }button.hidden=!closest;button.textContent=closest?(closest.guide?'E · Hablar con Domingo':'E · Saludar a '+closest.name):'';
 }
 return{tour,relocateSantiago,santiagoPosition:()=>santiago?.rig.root.position,approachPoint(){const a=actors[0],p=a.rig.root.position;for(const offset of [Math.PI/2,-Math.PI/2,Math.PI]){const x=p.x+Math.sin(a.heading+offset)*1.4,z=p.z+Math.cos(a.heading+offset)*1.4,y=env.ground(x,z);if(!env.blocked(x,z,.4)&&Math.abs(y-p.y)<.5)return{x,y,z};}return null;},isGuideOpen:guide.isOpen,closeGuide:guide.close,update,interact:()=>{if(!closest)return false;greet(closest);return true;},state:()=>actors.map(a=>({name:a.name,x:a.rig.root.position.x,z:a.rig.root.position.z,sitting:!!a.sit,realistic:a.rig.state().realistic}))};
}
