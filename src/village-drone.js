import * as THREE from 'three';
import {createAvatar} from './avatar.js';
import {NPC_CAST,npcAvatar} from './npc-cast.js';
import {createRocketResident} from './rocketbox.js';
import {dynamicObject,mergeParts,partBox,partCylinder} from './geometry-kit.js';
import {DRONE_PRICE} from './story-progress.mjs';

export const DRONE_PAD={x:65,z:-150};

export function createVillageDrone(scene,env,progress,{notify,resetInput,playerCollider,searchTarget}){
 const base=env.ground(DRONE_PAD.x,DRONE_PAD.z);
 const pad=new THREE.Vector3(DRONE_PAD.x,base+.24,DRONE_PAD.z);
 const root=dynamicObject(new THREE.Group(),'Dron · iglesia');
 root.position.copy(pad);
 scene.add(root);
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65});
 const mesh=(parts,parent)=>{
  const object=new THREE.Mesh(mergeParts(parts),material);
  parent.add(object);
  return object;
 };
 mesh([
  partBox([0,0,0],[.29,.12,.43],0x384750),
  partBox([0,.058,0],[.23,.032,.32],0xc7d2ca),
  partBox([0,-.045,.22],[.095,.075,.08],0x1b2b31),
  partBox([0,.008,0],[.91,.039,.065],0x374852,[0,Math.PI/4,0]),
  partBox([0,.008,0],[.91,.039,.065],0x374852,[0,-Math.PI/4,0]),
 ],root);
 const rotors=[];
 for(const x of [-.32,.32])for(const z of [-.32,.32]){
  mesh([partCylinder([x,.049,z],[.045,.087,.045],0x43545d),
   partBox([x,-.089,z],[.07,.08,.07],0x303f43),
   partBox([x,.027,z],[.064,.022,.064],z>0?0x83dcaa:0xdc794d)],root);
  const rotor=new THREE.Group();
  rotor.position.set(x,.104,z);
  mesh([partBox([0,0,0],[.33,.012,.034],0x222e35)],rotor);
  rotors.push(rotor);
  root.add(rotor);
 }
 const landing=mesh([partBox([pad.x,base+.068,pad.z],[1.22,.13,1.22],0x455b52),
  partBox([pad.x-.20,base+.137,pad.z],[.07,.012,.66],0xdad7af),
  partBox([pad.x+.20,base+.137,pad.z],[.07,.012,.66],0xdad7af),
  partBox([pad.x,base+.137,pad.z],[.40,.012,.07],0xdad7af)],scene);
 dynamicObject(landing,'Plataforma del dron');
 landing.visible=!progress;
 root.visible=!progress;
 const camera=new THREE.PerspectiveCamera(64,1,.08,1100);
 const forward=new THREE.Vector3(),desired=new THREE.Vector3(),velocity=new THREE.Vector3(),step=new THREE.Vector3();
 const aim=new THREE.Vector3(),eye=new THREE.Vector3();
 const bearing=new THREE.Vector3();
 const {Ray}=env.RAPIER;
 let flying=false,yaw=0,pitch=-.12,age=0,near=null;
 const allowed=()=>!progress||progress.hasDrone();

 const ui=document.createElement('aside');
 ui.id='drone-controls';
 ui.hidden=true;
 const message=document.createElement('span');
 const action=document.createElement('button');
 action.type='button';
 ui.append(message,action);
 document.body.append(ui);
 const flightControls=document.createElement('div');
 flightControls.className='drone-height';
 flightControls.hidden=true;
 const held=new Set();
 const guide=document.createElement('div');
 guide.id='drone-dog-guide';guide.hidden=true;guide.setAttribute('aria-label','Dirección del perro');
 document.body.append(guide);
 for(const [label,direction] of [['Subir',1],['Bajar',-1]]){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;
  button.onpointerdown=event=>{
   event.preventDefault();
   button.setPointerCapture(event.pointerId);
   held.add(direction);
  };
  button.onlostpointercapture=()=>held.delete(direction);
  button.onpointerup=()=>held.delete(direction);
  button.onpointercancel=()=>held.delete(direction);
  flightControls.append(button);
 }
 ui.append(flightControls);

 const seller=env.mapData.interactions?.droneSeller;
 let family;
 function updateFamily(feet,dt){
  if(!seller)return;
  const {x,z}=seller;
  const visible=Math.hypot(feet.x-x,feet.z-z)<38;
  if(visible&&!family){
   const adult=createAvatar(npcAvatar(NPC_CAST.father));
   const child=createRocketResident('boy',createAvatar(npcAvatar(NPC_CAST.child,{rocketMotion:true})),undefined,{fallbackScale:.60});
   const friend=createRocketResident('girl',createAvatar(npcAvatar({...NPC_CAST.child,look:'girl',top:0x9b655f},{rocketMotion:true})),undefined,{fallbackScale:.57});
   adult.root.name='Vendedor del dron';
   child.root.name='Niño jugando en Ando';
   friend.root.name='Niña jugando en Ando';
   scene.add(adult.root,child.root,friend.root);
   family={adult,child,friend};
  }
  if(!family)return;
  const {adult,child,friend}=family;
  adult.root.visible=child.root.visible=friend.root.visible=visible;
  if(!visible)return;
  const play=env.mapData.interactions.andoChildren??seller;
  const t=age*1.95,cx=play.x+Math.cos(t)*1.24,cz=play.z+Math.sin(t)*1.24;
  child.root.position.set(cx,env.ground(cx,cz)+.055,cz);
  child.root.rotation.y=Math.atan2(-Math.sin(t),Math.cos(t));
  const other=t-1.42,fx=play.x+Math.cos(other)*1.24,fz=play.z+Math.sin(other)*1.24;
  friend.root.position.set(fx,env.ground(fx,fz)+.035,fz);
  friend.root.rotation.y=Math.atan2(-Math.sin(other),Math.cos(other));
  adult.root.position.set(x,env.ground(x,z)+.055,z);
  adult.root.rotation.y=Math.atan2(cx-x,cz-z);
  child.update(dt,2.37,undefined,{mode:'walk',grounded:true});
  friend.update(dt,2.37,undefined,{mode:'walk',grounded:true});
  adult.update(dt,0,undefined,{mode:'walk',headYaw:Math.sin(t)*.14,greeting:Math.sin(age*1.4)>.98});
 }

 function stop(){
  if(!flying)return;
  flying=false;
  root.visible=!progress;
  held.clear();
  root.position.copy(pad);
  root.rotation.set(0,0,0);
  resetInput();
  ui.hidden=true;
  guide.hidden=true;
 }
 function deploy(feet,heading=0){
  if(flying)return false;
  flying=true;root.visible=true;
  root.position.set(feet.x,feet.y+1.65,feet.z);
  yaw=heading;pitch=-.12;velocity.set(0,0,0);
  resetInput();
  return true;
 }
 function useTool(feet,heading){
  if(!progress)return false;
  if(!allowed()){
   notify('Puedes comprar un dron por '+DRONE_PRICE+' € en el parque infantil, frente al frontón.');
   return true;
  }
  return deploy(feet,heading);
 }
 function interact(){
  if(flying){stop();return true;}
  if(near==='seller'){
   if(progress.buyDrone()){
    notify('Dron comprado por '+DRONE_PRICE+' € · Pulsa 5 o toca «Desplegar dron».');
    near=null;ui.hidden=true;
   }else notify('El dron cuesta '+DRONE_PRICE+' €. Puedes ganar dinero vendiendo leña o caza.');
   return true;
  }
  return near==='pad'&&deploy(pad);
 }

 function update(dt,feet,canInteract,input,aspect){
  age+=dt;
  updateFamily(flying?root.position:feet,dt);
  near=null;
  if(canInteract&&!flying){
   if(!progress&&Math.hypot(feet.x-pad.x,feet.z-pad.z)<2.1&&Math.abs(feet.y-base)<1.6)near='pad';
   else if(progress&&seller&&!allowed()&&Math.hypot(feet.x-seller.x,feet.z-seller.z)<2.6&&Math.abs(feet.y-env.ground(seller.x,seller.z))<1.6)near='seller';
  }
  const portableButton=progress&&allowed()&&input.touch&&!flying&&!near;
  action.onclick=portableButton?()=>useTool(feet,input.heading):interact;
  ui.hidden=!canInteract||!flying&&!near&&!portableButton;
  flightControls.hidden=!flying||!canInteract||!input.touch;
  if(!canInteract)held.clear();
  message.textContent=flying?(input.touch?'Joystick · Arrastra para mirar':'WASD · Espacio sube · Q baja'):
   near==='seller'?'Dron · '+DRONE_PRICE+' €':'';
  action.textContent=flying?'E · Volver al personaje':near==='seller'?'E · Comprar dron':portableButton?'Desplegar dron':'E · Pilotar dron';
  if(!flying)return null;

  const time=canInteract?dt:0;
  const rising=(input.vertical??0)+Number(held.has(1))-Number(held.has(-1));
  forward.set(Math.sin(yaw),0,Math.cos(yaw));
  desired.set(forward.x*input.forward-forward.z*input.right,0,forward.z*input.forward+forward.x*input.right);
  if(desired.lengthSq()>1)desired.normalize();
  desired.multiplyScalar(input.fast?24:12);
  desired.y=THREE.MathUtils.clamp(rising,-1,1)*8;
  velocity.lerp(desired,1-Math.exp(-time*5));
  step.copy(velocity).multiplyScalar(time);
  moveAxis('y');moveAxis('x');moveAxis('z');
  root.rotation.set(-velocity.dot(forward)*.012,yaw,(velocity.x*forward.z-velocity.z*forward.x)*.012,'YXZ');
  rotors.forEach((rotor,i)=>{rotor.rotation.y+=time*(i%2?34:-34);});
  aim.copy(root.position).addScaledVector(forward,9);
  aim.y+=Math.tan(pitch)*9;
  eye.copy(root.position).addScaledVector(forward,-2.5);
  eye.y+=.95-Math.tan(pitch)*1.3;
  step.copy(eye).sub(root.position);
  const distance=step.length();
  const hit=ray(root.position,step.normalize(),distance);
  if(hit)eye.copy(root.position).addScaledVector(step,Math.max(.15,hit.timeOfImpact-.08));
  if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
  camera.position.copy(eye);
  camera.lookAt(aim);
  const target=canInteract&&progress?searchTarget():null;
  guide.hidden=!target;
  if(target){
   bearing.copy(target).sub(root.position);
   const lateral=bearing.x*forward.z-bearing.z*forward.x;
   guide.style.setProperty('--direction',Math.atan2(-lateral,bearing.dot(forward))+'rad');
  }
  return camera;
 }
 function ray(origin,direction,distance){
  return env.world.castRay(new Ray(origin,direction),distance,true,undefined,undefined,playerCollider,undefined,c=>!c.isSensor());
 }
 function moveAxis(axis){
  const travel=step[axis];
  if(Math.abs(travel)<.00001)return;
  const p=root.position;
  const next=p[axis]+travel;
  if(axis==='x'&&(next<-390||next>455)||axis==='z'&&(next<-465||next>390)||axis==='y'&&next>base+145){
   velocity[axis]=0;return;
  }
  if(axis==='y'&&next<env.ground(p.x,p.z)+.48){velocity.y=0;return;}
  const direction={x:0,y:0,z:0};
  direction[axis]=Math.sign(travel);
  const hit=ray(p,direction,Math.abs(travel)+.42);
  if(hit){
   p[axis]+=direction[axis]*Math.max(0,hit.timeOfImpact-.42);
   velocity[axis]=0;
  }else p[axis]=next;
 }
 return {update,interact,useTool,stop,flying:()=>flying,position:()=>root.position,mapYaw:()=>yaw-Math.PI,look(dx,dy){
  yaw-=dx*.0023;
  pitch=THREE.MathUtils.clamp(pitch-dy*.0019,-.85,.70);
 }};
}
