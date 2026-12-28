import {barAt,BAR_COUNTER_PARTS,BAR_TABLES,BAR_SEATS,BAR_HOST,BAR_TALK} from './bar-layout.js';
import {createMusStage,musChairs} from './mus-stage.js';
import {createMusTable} from './mus-table.js';
import {finishBar} from './bar-finish.js';
import {createBarSeating} from './bar-seating.js';
import * as THREE from 'three';
import {createAvatar} from './avatar.js';
import {NPC_CAST,npcAvatar} from './npc-cast.js';
import {mergeParts,partBox,partCylinder,dynamicObject} from './geometry-kit.js';
import {surfaceTexture} from './surface-materials.js';
export function createBarInterior(scene,env,{move,toggle,notify,musNetwork,appearance,story,onChallenge,onTrade,waitressName,rivalName}){
 const house=env.structures.find(h=>h.id===922960),ring=house.ring,front=house.reference.front;let edge;
 for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);let nx=-dz/L,nz=dx/L;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(nx*(mx-house.x)+nz*(mz-house.z)<0){nx=-nx;nz=-nz;}const score=nx*front[0]+nz*front[1];if(!edge||score>edge.score)edge={a,b,dx,dz,L,nx,nz,mx,mz,score};}
 const angle=Math.atan2(edge.nx,edge.nz),co=Math.cos(angle),si=Math.sin(angle),floor=house.base+.065,doorX=edge.L*.28,windowX=-edge.L*.25,insideUniform={value:0},origin=new THREE.Vector3(edge.mx,floor,edge.mz),right=new THREE.Vector3(co,0,-si),normal=new THREE.Vector3(si,0,co),windowCentre=origin.clone().addScaledVector(right,windowX).add(new THREE.Vector3(0,1.23,0)),doorCentre=origin.clone().addScaledVector(right,doorX).add(new THREE.Vector3(0,1.13,0));
 const world=(x,y,z)=>({x:origin.x+co*x+si*z,y:floor+y,z:origin.z-si*x+co*z}),local=p=>({x:(p.x-origin.x)*co-(p.z-origin.z)*si,z:(p.x-origin.x)*si+(p.z-origin.z)*co});
 function patch(m){if(!m||m.userData.barWindowCut||!m.isMaterial)return;m.userData.barWindowCut=true;const old=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=function(s,r){old.call(this,s,r);Object.assign(s.uniforms,{insideBar:insideUniform,barWindow:{value:windowCentre},barDoor:{value:doorCentre},barNormal:{value:normal},barRight:{value:right},barRoomOrigin:{value:origin}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 barWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\nbarWorld=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float insideBar;uniform vec3 barWindow,barDoor,barNormal,barRight,barRoomOrigin;varying vec3 barWorld;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 if(insideBar>.5){vec3 a=barWorld-barWindow,b=barWorld-barDoor;bool w=abs(dot(a,barNormal))<.62&&abs(dot(a,barRight))<.48&&abs(a.y)<.87;bool d=abs(dot(b,barNormal))<.62&&abs(dot(b,barRight))<.50&&abs(b.y)<1.10;vec3 room=barWorld-barRoomOrigin;float rx=dot(room,barRight),rz=dot(room,barNormal);bool exteriorInRoom=abs(rx)<3.10&&rz<-.10&&rz>-10.15&&room.y>-1.5&&room.y<2.82;if(w||d||exteriorInRoom)discard;}`);};m.customProgramCacheKey=()=>key+'-bar-room25';}
 const seen=new Set();scene.traverse(o=>{if(!o.isMesh)return;for(let a=o;a;a=a.parent)if(a.userData.gameplayDynamic)return;for(const m of Array.isArray(o.material)?o.material:[o.material])if(!seen.has(m)&&m.isMeshStandardMaterial){seen.add(m);patch(m);}});
 const root=dynamicObject(new THREE.Group(),'Bar de la Revilla · interior recreado');root.position.copy(origin);root.rotation.y=angle;root.visible=false;scene.add(root);const wood=[],stone=[],metal=[],box=(p,s,c,target=wood)=>target.push(partBox(p,s,c)),cylinder=(p,s,c,target=wood)=>target.push(partCylinder(p,s,c));
 box([0,-.09,-5],[6.0,.18,10.05],0xb0a089,stone);box([0,2.80,-5],[6.0,.13,10.05],0xd0c3a9,stone);for(const x of [-2.95,2.95]){box([x,1.38,-5],[.09,2.76,10],0xd5c7ab,stone);box([x,.45,-5],[.11,.90,10],0x72543c);}box([0,1.38,-9.95],[6,2.76,.09],0xcdbb9c,stone);box([0,.45,-9.89],[6,.9,.11],0x74553a);
 for(let z=-.4;z>-9.9;z-=1.6)box([0,2.67,z],[5.9,.15,.15],0x735339);
 for(const part of BAR_COUNTER_PARTS)box(part.p,part.size,part.tone);
 for(let i=0;i<14;i++){const z=-8.6+i*.29,h=.18+(i%4)*.026;cylinder(barAt(2.60,1.39+h/2,z),[.041,h,.041],[0x596749,0x665439,0x4d6653][i%3]);cylinder(barAt(2.60,1.39+h+.04,z),[.016,.08,.016],0x665a3d);}for(const z of [-4.95,-5.25])cylinder(barAt(1.60,1.23,z),[.045,.12,.045],0xd5d2b7,stone);
 const musTable=BAR_TABLES.at(-1),musSeat='rear-table';
 const musStage=createMusStage(root,musTable,appearance),mus=createMusTable(toggle,musNetwork,musStage);
 const felt=new THREE.Mesh(new THREE.BoxGeometry(.91,.018,1.05),new THREE.MeshStandardMaterial({color:0x42604c,roughness:.98}));
 felt.position.set(musTable.x,.813,musTable.z);felt.receiveShadow=true;root.add(felt);
 const extraChairs=musChairs(musTable).slice(1),seatParts=[];
 for(const a of extraChairs){
  const c=Math.cos(a.heading),s=Math.sin(a.heading);
  const piece=(u,y,v,w,h,d,color)=>seatParts.push(partBox([a.x+c*u+s*v,y,a.z-s*u+c*v],[w,h,d],color,[0,a.heading,0]));
  piece(0,.49,0,.43,.09,.43,0x76553b);
  for(const x of [-.16,.16])for(const z of [-.16,.16])piece(x,.23,z,.047,.46,.047,0x4e4435);
  for(const x of [-.18,.18])piece(x,.77,-.17,.045,.53,.052,0x5d4835);
  for(const y of [.76,.94])piece(0,y,-.17,.41,.06,.05,0x76573c);
 }
 const musChairMesh=new THREE.Mesh(mergeParts(seatParts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));musChairMesh.receiveShadow=true;root.add(musChairMesh);

 const chairs=BAR_SEATS,seating=createBarSeating({world,local,floor,angle});
 for(const table of BAR_TABLES){const {x,z}=table;box([x,.75,z],[1.10,.11,1.28],0x72523a);for(const dx of [-.41,.41])for(const dz of [-.47,.47])box([x+dx,.37,z+dz],[.075,.74,.075],0x5b4936);if(table!==musTable)cylinder([x,.84,z],[.12,.07,.12],0xaaa18b,stone);}

 for(let i=0;i<chairs.length;i++){const a=chairs[i],back=i<2;if(back)box([a.x,.49,a.z],[.45,.10,.44],0x76553b);else{cylinder([a.x,.735,a.z],[.235,.09,.235],0x79563e);metal.push({g:new THREE.TorusGeometry(.21,.018,5,16),p:[a.x,.29,a.z],r:[Math.PI/2,0,0],c:0x7c7867});}for(const x of [-.16,.16])for(const z of [-.16,.16])box([a.x+x,(a.top-.10)/2,a.z+z],[.045,a.top-.10,.045],0x4e4435,back?wood:metal);if(back){for(const x of [-.19,.19])box([a.x+x,.78,a.z+.18],[.05,.53,.05],0x5d4835);for(const y of [.76,.94])box([a.x,y,a.z+.18],[.43,.06,.05],0x76573c);}}
 for(const[target,mat]of [[wood,new THREE.MeshStandardMaterial({vertexColors:true,map:surfaceTexture('carpentry'),roughness:.86})],[stone,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95})],[metal,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.20})]]){const mesh=new THREE.Mesh(mergeParts(target),mat);if(mat.map){const a=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal,uv=new Float32Array(a.count*2);for(let i=0;i<a.count;i++){uv[i*2]=Math.abs(n.getX(i))>.7?a.getZ(i)*2:a.getX(i)*2;uv[i*2+1]=Math.abs(n.getY(i))>.7?a.getZ(i)*2:a.getY(i)*2;}mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));}mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}
 const lamps=[];for(const z of [-2.6,-7.0]){const mesh=new THREE.Mesh(new THREE.ConeGeometry(.25,.25,12),new THREE.MeshStandardMaterial({color:0x4d5146,emissive:0x695738,emissiveIntensity:.25}));mesh.position.set(0,2.46,z);root.add(mesh);const light=new THREE.PointLight(0xffd3a1,7,10,1.6);light.position.set(0,2.15,z);root.add(light);lamps.push(light);}root.add(new THREE.AmbientLight(0xe5d5ba,.28));const finish=finishBar(root,{chairs,doorX,windowX,lamps,angle});
 const host=createAvatar(npcAvatar(NPC_CAST.lucia));host.root.name=waitressName;host.root.position.set(BAR_HOST.x,0,BAR_HOST.z);host.root.rotation.y=BAR_HOST.heading;root.add(host.root);
 const waitressPoint=world(doorX+1.1,0,1.3);
 waitressPoint.y=env.ground(waitressPoint.x,waitressPoint.z);
 let outsideHost,rival;
 if(story){
  outsideHost=createAvatar(npcAvatar(NPC_CAST.lucia,{ground:env.ground}));
  outsideHost.root.name=waitressName+' · puerta del bar';outsideHost.root.position.set(waitressPoint.x,waitressPoint.y,waitressPoint.z);outsideHost.root.rotation.y=angle;
  outsideHost.root.visible=false;scene.add(dynamicObject(outsideHost.root,waitressName+' · puerta del bar'));
  const chair=musChairs(musTable)[2];
  rival=createAvatar(npcAvatar(NPC_CAST.javier));
  rival.root.name=rivalName;rival.root.position.set(chair.x,0,chair.z);rival.root.rotation.y=chair.heading;rival.root.visible=false;root.add(rival.root);
 }
 let inside=false,playerPosition={x:0,y:0,z:0},playerHeading=0,hostLook=0,colliders=[],interiorHandles=new Map(),candidate=null,open=false;const outside=world(doorX,0,1.45),entry=world(doorX,0,-1.85);outside.y=Math.max(env.ground(outside.x,outside.z),env.stats.architecture.counts.barApproach?.street[1]??-Infinity);
 env.mapData.pois.push({id:'ref/bar-door',name:'Puerta del bar · entrar con E',...outside,heading:angle});
 root.traverse(object=>object.layers.enable(1));
  function musPoint(){return world(musTable.x-.79,0,musTable.z+.76);}
 function canPlayMus(){
  if(!inside||open||story&&!story.musOpen())return false;
  const p=local(playerPosition);
  return seating.seat()?.id===musSeat||!seating.busy()&&Math.hypot(p.x-musTable.x,p.z-musTable.z)<1.9;
 }
 function openMus(){if(!canPlayMus())return false;if(story?.stage()==='mus')return onChallenge();mus.open();return true;}
 function startChallenge(contract){if(mus.startChallenge(contract))rival.root.visible=false;}
 const touch=document.body.classList.contains('touch-play');
 const hint=document.createElement('button');hint.id='bar-hint';hint.hidden=true;hint.style.cssText='position:fixed;left:18px;bottom:205px;z-index:9;background:#f6f1df;border:1px solid #91a28b;border-radius:8px;padding:10px;color:#2d4a39';hint.onclick=()=>interact();const exit=document.createElement('button');exit.id='bar-exit';exit.textContent='Salir del bar';exit.hidden=true;exit.style.cssText='position:fixed;left:18px;top:187px;z-index:9;padding:10px;border-radius:8px;background:#f6f1df;border:1px solid #91a28b;color:#2d4a39';exit.onclick=()=>leave();const musButton=document.createElement('button');musButton.id='bar-mus';musButton.textContent=touch?'Jugar al mus':'J · Jugar al mus';musButton.hidden=true;musButton.onclick=openMus;document.body.append(hint,exit,musButton);
 const dialog=document.createElement('section');dialog.className='panel-scrim';dialog.hidden=true;dialog.innerHTML='<div class="environment-card"><div class="panel-heading"><h2>Un rato en el bar</h2><button class="close" aria-label="Cerrar conversación del bar">×</button></div><p id="bar-chat">¡Buenas! Puedes quedarte un rato. Puedes sentarte junto a la ventana o continuar el paseo cuando quieras.</p><div class="day-presets"><button data-chat="rest">Un lugar para descansar</button><button data-chat="walk">¿Por dónde sigo el paseo?</button><button data-chat="winter">El pueblo en invierno</button></div><button id="bar-goodbye" class="primary">Hasta luego</button></div>';document.body.append(dialog);
 const text={rest:'Aquí puedes parar un rato y mirar la terraza por la ventana. E sirve para sentarte o levantarte. En los taburetes puedes conversar con C; el ratón permite mirar sin levantarte.',walk:story?'Desde la terraza puedes seguir por la calle hasta la fuente. Desde allí sale el camino del monte.':'Desde la terraza puedes ir al parque y al frontón, acercarte a la fuente o buscar a Domingo para hacer la visita guiada.',winter:'Si has dejado la bici fuera, seguirá donde la aparcaste. Dentro se atenúan el viento y la lluvia; puedes esperar aquí a que cambie el tiempo.'};for(const b of dialog.querySelectorAll('[data-chat]'))b.onclick=()=>dialog.querySelector('#bar-chat').textContent=text[b.dataset.chat];function chat(){if(!inside)return false;const q=local(playerPosition);if(Math.hypot(q.x-BAR_HOST.x,q.z-BAR_HOST.z)>3)return false;if(story?.canSell('raw')&&onTrade())return true;open=true;dialog.hidden=false;toggle(true);dialog.querySelector('.close').focus();return true;}function closeDialog(){if(!open)return;open=false;dialog.hidden=true;toggle(false);}dialog.querySelector('.close').onclick=closeDialog;dialog.querySelector('#bar-goodbye').onclick=closeDialog;
 // Interior queries ignore the outdoor heightfield and the original building shell.
 // Only the seat currently being used is passable during the seating transition.
 const allowsCollider=c=>!inside||(interiorHandles.has(c.handle)&&(!interiorHandles.get(c.handle)||interiorHandles.get(c.handle)!==seating.seat()?.id));
 function makeColliders(){
  const add=(x,y,z,w,h,d,seatId=null,yaw=angle)=>{const p=world(x,y,z),c=env.world.createCollider(env.RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(p.x,p.y,p.z).setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}));colliders.push(c);interiorHandles.set(c.handle,seatId);};
  add(0,-.10,-5,5.98,.20,10);add(0,2.84,-5,6,.12,10);
  for(const x of [-2.95,2.95])add(x,1.38,-5,.09,2.76,10);
  add(0,1.38,-9.95,6,2.76,.09);add(0,1.38,.02,6,2.76,.09);
  for(const part of BAR_COUNTER_PARTS)if(part.solid)add(...part.p,...part.size);
  for(const {x,z} of BAR_TABLES)add(x,.40,z,1.10,.80,1.28);
  for(const a of extraChairs){
   add(a.x,.27,a.z,.42,.54,.42,null,a.heading+angle);
   add(a.x-Math.sin(a.heading)*.17,.77,a.z-Math.cos(a.heading)*.17,.40,.52,.06,null,a.heading+angle);
  }
  for(const a of chairs){add(a.x,a.top/2,a.z,.45,a.top,.44,a.id);if(a.kind==='chair')add(a.x,.79,a.z+.18,.45,.54,.06,a.id);}
 }
 function enter(){inside=true;document.body.classList.add('bar-inside');insideUniform.value=1;root.visible=true;exit.hidden=false;makeColliders();move({...entry,heading:angle+Math.PI,distance:2.55});notify(touch?'Bar de la Revilla · La mesa de mus está al fondo.':'Bar de la Revilla · E para sentarte, conversar o salir.');}
 function leave(reposition=true){if(!inside)return;closeDialog();mus.close();inside=false;document.body.classList.remove('bar-inside');seating.cancel();insideUniform.value=0;root.visible=false;exit.hidden=hint.hidden=musButton.hidden=true;for(const c of colliders)env.world.removeCollider(c,true);colliders=[];interiorHandles.clear();if(reposition)move({...outside,heading:angle,cameraYaw:angle+1.05,distance:5.8});}
 function stand(){seating.stand(playerPosition);}
 function interact(){if(inside&&story?.stage()==='mus'&&openMus())return true;if(inside&&seating.busy()){stand();return true;}if(!candidate)return false;if(candidate==='enter'){enter();return true;}if(candidate==='exit'){leave();return true;}if(candidate==='talk')return chat();if(typeof candidate==='object'){seating.begin(candidate,playerPosition,playerHeading);return true;}return false;}
 function update(dt,p,active,bike,heading=0,speaker=null,viewer=p){
  if(outsideHost){
   const stage=story.stage(),distance=Math.hypot(viewer.x-waitressPoint.x,viewer.z-waitressPoint.z);
   outsideHost.root.visible=!inside&&distance<40&&['bar-offer','rifle','hunt','bar-return'].includes(stage);
   if(outsideHost.root.visible){
    const toward=Math.atan2(p.x-waitressPoint.x,p.z-waitressPoint.z)-angle;
    outsideHost.update(active||speaker===waitressName?dt:0,0,undefined,{mode:'walk',grounded:true,talking:speaker===waitressName,headYaw:Math.hypot(p.x-waitressPoint.x,p.z-waitressPoint.z)<3?THREE.MathUtils.clamp(Math.atan2(Math.sin(toward),Math.cos(toward)),-.5,.5):0});
   }
   rival.root.visible=inside&&stage==='mus'&&!mus.isOpen();
   if(rival.root.visible)rival.update(active||speaker===rivalName?dt:0,0,undefined,{mode:'sit',talking:speaker===rivalName,seat:{blend:1,hip:.67,footHeight:.10,footForward:.32,lean:.12,handRest:'table',handHeight:.87}});
   const label=stage==='mus'?(touch?'':'J · ')+'Hablar con '+rivalName:(touch?'Jugar al mus':'J · Jugar al mus');
   if(musButton.textContent!==label)musButton.textContent=label;
  }
  playerPosition={x:p.x,y:p.y,z:p.z};playerHeading=heading;candidate=null;if(inside){finish.update(env.atmosphere||{});const q=local(p);const look=THREE.MathUtils.euclideanModulo(Math.atan2(q.x-BAR_HOST.x,q.z-BAR_HOST.z)-BAR_HOST.heading+Math.PI,Math.PI*2)-Math.PI;hostLook=THREE.MathUtils.lerp(hostLook,THREE.MathUtils.clamp(look,-.55,.55),1-Math.exp(-(active?dt:0)*4));host.update(active?dt:0,0,0,{mode:'walk',headYaw:hostLook});if(seating.busy())candidate='stand';else if(Math.hypot(q.x-doorX,q.z)<1.9)candidate='exit';else{let d=1.25,chair=null;for(const s of chairs){const distance=Math.hypot(q.x-s.x,q.z-s.z);if(distance<d){d=distance;chair=s;}}candidate=chair&&d<.78?chair:Math.hypot(q.x-BAR_TALK.x,q.z-BAR_TALK.z)<1.15?'talk':chair;}}else if(!bike&&(!story||story.barOpen())&&Math.hypot(p.x-outside.x,p.z-outside.z)<2.0&&Math.abs(p.y-outside.y)<1.4)candidate='enter';musButton.hidden=!active||!canPlayMus();hint.hidden=!active||!candidate||story?.stage()==='mus'&&canPlayMus();hint.textContent=candidate==='enter'?'E · Entrar al bar':candidate==='exit'?'E · Salir a la terraza':candidate==='talk'?(story?.canSell('raw')?'E · Vender caza a Lucía':'E · Conversar en la barra'):seating.busy()?(seating.settled()?(seating.seat()?.kind==='stool'?'E · Levantarte · C · Conversar':'E · Levantarte'):'Acomodándote… · E para levantarte'):'E · Sentarte';if(touch)hint.textContent=hint.textContent.replace(/^E · /,'').replace(/ · [EC] · .*$/,'').replace(/ · E para levantarte$/,'');}
 return{update,interact,stand,leave,chat,musPoint,waitressPoint,door:outside,openMus,startChallenge,closeMus:mus.close,musOpen:mus.isOpen,musReceive:mus.receive,musError:mus.error,musDisconnect:mus.disconnect,musCamera:musStage.camera,musAnimate:musStage.update,musStatus:musStage.status,allowsCollider,inside:()=>inside,sitting:seating.busy,motion:seating.motion,seatPhase:seating.phase,cameraFocus:seating.focus,seatBlend:seating.blend,pose:seating.pose,ground:(x,z)=>inside&&Math.abs(local({x,z}).x)<3.6&&local({x,z}).z<.7&&local({x,z}).z>-10.7?floor:null,savePoint:()=>inside?{...outside,heading:angle,yaw:angle+1.05,distance:5.8}:null,isDialogOpen:()=>open,closeDialog,patchGlow(){scene.traverse(o=>{if(o.name==='Warm windows')patch(o.material);});}};
}
