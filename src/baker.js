import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox} from './geometry-kit.js';
import {buildVehicle} from './vehicle-mesh.js';
import {createAvatar} from './avatar.js';
import {createRocketResident} from './rocketbox.js';

// The delivery follows the existing approach road and Calle del Valle.
const ARRIVAL = 9;
const STOP = 9.5;
const DEPARTURE = 10.5;
const END = 11;

export function createBaker(scene,env,{giveBread,notify,toggle}){
 const points=id=>env.mapData.roads.find(road=>road.id===id).points;
 const approach=points('way/375507090').slice(0,40).reverse();
 const valley=points('way/282279493');
 const ordered=Math.hypot(valley[0][0]-approach.at(-1)[0],valley[0][2]-approach.at(-1)[2])<5?valley:[...valley].reverse();
 const stop=ordered.findIndex(([x,,z])=>x>-77&&z>92);
 const route=[...approach,...ordered.slice(1,stop+1)].map(([x,,z])=>new THREE.Vector3(x,0,z));
 const path=new THREE.CatmullRomCurve3(route);
 const {root,wheels,driverDoor}=buildVehicle({pickup:true,van:true,color:0xdfc79e});
 dynamicObject(root,'Furgoneta del panadero');
 const canvas=document.createElement('canvas');
 canvas.width=256;canvas.height=64;
 const ink=canvas.getContext('2d');
 ink.fillStyle='#703e27';ink.fillRect(0,0,256,64);
 ink.fillStyle='#fff5da';ink.textAlign='center';ink.font='bold 34px sans-serif';ink.fillText('PANADERÍA',128,44);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const signMaterial=new THREE.MeshBasicMaterial({map:texture});
 for(const side of [-1,1]){
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.34,.31),signMaterial);
  sign.position.set(side*.91,1.69,-1.38);sign.rotation.y=side*Math.PI/2;root.add(sign);
 }
 scene.add(root);root.visible=false;
 const apron=new THREE.Mesh(mergeParts([
  partBox([0,1.14,.135],[.25,.25,.033],0xefe9d4),
  partBox([0,.89,.147],[.34,.32,.045],0xe8dec6),
  partBox([0,.93,.174],[.16,.11,.015],0xcaba98),
  partBox([-.085,1.28,.128],[.026,.12,.02],0xf4eedc),
  partBox([.085,1.28,.128],[.026,.12,.02],0xf4eedc),
  partBox([0,.996,.154],[.38,.032,.024],0xd0bfa1),
 ]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));
 const baker=createRocketResident('baker',createAvatar({look:'host',realistic:true,outfitTint:0x9eabba}),
  model=>model.getObjectByName('Bip01_Spine2')?.attach(apron));
 baker.root.name='Panadero';
 apron.castShadow=true;baker.root.add(apron);baker.root.visible=false;scene.add(baker.root);
 const panel=document.createElement('section');
 panel.className='panel-scrim';panel.id='baker-dialog';panel.hidden=true;
 panel.innerHTML='<div class="environment-card" role="dialog" aria-modal="true" aria-labelledby="baker-title"><h2 id="baker-title">El panadero</h2><p></p><button class="primary" type="button">Coger una barra</button><button class="secondary" type="button">Despedirse</button></div>';
 const line=panel.querySelector('p'),bread=panel.querySelector('.primary'),leave=panel.querySelector('.secondary');
 const prompt=document.createElement('button');prompt.id='baker-hint';prompt.type='button';prompt.hidden=true;
 prompt.textContent=document.body.classList.contains('touch-play')?'Hablar con el panadero':'E · Hablar con el panadero';
 document.body.append(panel,prompt);
 let phase='fuera';
 let offered=false,nearby=false,delivery=0,greeting=0,poseTime=0;
 function close(){if(panel.hidden)return;panel.hidden=true;toggle(false);}
 function interact(){
  if(!nearby||!panel.hidden)return false;
  line.textContent=offered?'Que aproveche. Mañana vuelvo a la misma hora.':'¡Buenas! La barra está a un euro con veinte. Toma una, hoy invita la casa.';
  bread.hidden=offered;panel.hidden=false;toggle(true);greeting=2;
  (offered?leave:bread).focus();
  return true;
 }
 bread.onclick=()=>{
  if(offered||!giveBread())return;
  offered=true;notify('Has guardado una barra de pan en la mochila.');close();
 };
 leave.onclick=close;
 prompt.onclick=()=>{if(!prompt.hidden)interact();};
 const point=new THREE.Vector3(),tangent=new THREE.Vector3(),length=path.getLength();
 const doorPoint=new THREE.Vector3(),stand=new THREE.Vector3();
 function update(weather,dt,player,canInteract,viewer=player,observing=false){
  const hour=weather.hour;
  root.visible=hour>=ARRIVAL&&hour<END;
  const previous=phase;
  phase=!root.visible?'fuera':hour<STOP?'llegando':hour<DEPARTURE?'repartiendo':'saliendo';
  if(phase==='llegando'&&previous==='fuera'){offered=false;delivery=0;}
  if(phase==='repartiendo'&&previous!=='repartiendo'){delivery=0;offered=false;}
  if(phase!=='repartiendo'){baker.root.visible=false;nearby=false;prompt.hidden=true;if(driverDoor)driverDoor.rotation.y=0;}
  if(!root.visible)return;
  const fraction=phase==='llegando'?(hour-ARRIVAL)/(STOP-ARRIVAL):phase==='saliendo'?1-(hour-DEPARTURE)/(END-DEPARTURE):1;
  path.getPointAt(fraction,point);path.getTangentAt(fraction,tangent);
  const heading=Math.atan2(tangent.x,tangent.z),sin=Math.sin(heading),cos=Math.cos(heading);
  // Pull up on the plaza side of the road, facing into the village.
  const shoulder=2.1*THREE.MathUtils.smoothstep(fraction,.89,1);
  point.x+=cos*shoulder;point.z-=sin*shoulder;
  const turn=phase==='saliendo'?Math.PI:Math.PI*THREE.MathUtils.smoothstep(hour,DEPARTURE-.12,DEPARTURE);
  const yaw=heading+turn,sy=Math.sin(yaw),cy=Math.cos(yaw);
  const heights=wheels.map(({steering})=>env.ground(point.x+cy*steering.position.x+sy*steering.position.z,point.z-sy*steering.position.x+cy*steering.position.z));
  const [lr,lf,rr,rf]=heights;
  root.position.set(point.x,(lr+lf+rr+rf)/4+.025,point.z);
  root.rotation.set(-Math.atan2((lf+rf-lr-rr)/2,2.92),yaw,Math.atan2((rr+rf-lr-lf)/2,1.88),'YXZ');
  for(const {wheel,radius} of wheels)wheel.rotation.x=(phase==='saliendo'?2-fraction:fraction)*length/radius;
  if(phase!=='repartiendo')return;
  const distance=Math.hypot(viewer.x-point.x,viewer.z-point.z);
  if(canInteract||observing)delivery=Math.min(3,delivery+dt);
  root.updateMatrixWorld(true);
  doorPoint.set(.86,0,.24).applyMatrix4(root.matrixWorld);
  stand.set(2.07,0,.28).applyMatrix4(root.matrixWorld);
  if(env.blocked(stand.x,stand.z,.35))stand.set(1.6,0,1.05).applyMatrix4(root.matrixWorld);
  const step=Math.max(0,Math.min(1,(delivery-.42)/1.32));
  if(driverDoor)driverDoor.rotation.y=-.9*Math.min(1,delivery/.48)*(1-Math.max(0,Math.min(1,(delivery-1.6)/.65)));
  baker.root.position.lerpVectors(doorPoint,stand,step);
  const p=baker.root.position;
  p.y=env.ground(p.x,p.z)+.49*(1-step);
  const approachHeading=yaw+Math.PI/2;
  const facing=step<1||Math.hypot(player.x-p.x,player.z-p.z)>8?approachHeading:Math.atan2(player.x-p.x,player.z-p.z);
  const headTurn=facing-baker.root.rotation.y;
  if(step<1)baker.root.rotation.y=approachHeading;
  else baker.root.rotation.y+=Math.atan2(Math.sin(headTurn),Math.cos(headTurn))*Math.min(1,dt*5);
  baker.root.visible=distance<65&&delivery>.42;
  if(baker.root.visible){
   poseTime+=dt;
   if(distance<18||poseTime>.09){
    baker.update(poseTime,step<1?.96:0,undefined,{mode:'walk',clip:!panel.hidden?'talk':greeting>0?'wave':undefined});
    poseTime=0;
   }
  }
  greeting=Math.max(0,greeting-dt);
  nearby=canInteract&&step>=1&&Math.hypot(player.x-p.x,player.z-p.z)<2.05&&Math.abs(player.y-p.y)<1.50;
  prompt.hidden=!nearby;
 }
 return {update,interact,close,isOpen:()=>!panel.hidden,state:()=>({phase,x:root.position.x,z:root.position.z,visible:root.visible,offered})};
}
