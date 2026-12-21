import {loadProvisions,useProvision} from './provisions.js';
import * as THREE from 'three';
import {WOOD_SITES,HUNT_SPAWN,inHuntingArea} from './game-data.js';
import {createForestry} from './forestry.js';
import {createWildlife} from './wildlife.js';
import {createFire} from './fire.js';
import {createTools} from './tools.js';
import {createActivityHUD} from './activity-hud.js';
import {dynamicObject} from './geometry-kit.js';
export {HUNT_SPAWN,inHuntingArea};
export const WOOD_SITE=WOOD_SITES[0],WOOD_SPAWN=WOOD_SITES[0].spawn;

export function createActivities(scene,rig,env,camera,playerCollider,notify,options={}){
 const tools=createTools(rig.tools),forest=createForestry(scene,env,{isolated:!!options.story}),wildlife=createWildlife(scene,env,playerCollider,forest),fire=createFire(scene,env.mapData.interactions?.asador);
 if(options.previewFire)fire.addFuel(120);
 const dustPositions=new Float32Array(24);
 const dustGeometry=new THREE.BufferGeometry();dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
 const dust=dynamicObject(new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xc9baa2,size:.055,transparent:true,depthWrite:false})),'impact-dust');
 dust.visible=false;dust.frustumCulled=false;scene.add(dust);
 const impact=new THREE.Vector3(),scatter=Array.from({length:8},(_,i)=>new THREE.Vector3(Math.cos(i*2.39)*(.35+i*.09),.2+(i%3)*.24,Math.sin(i*2.39)*(.35+i*.09)));
 let inventory=options.story?.supplies??loadProvisions();if(!options.story)try{inventory=loadProvisions(JSON.parse(localStorage.getItem('ventrosa.paseo.inventory')||'{}')||{});}catch{}
 let cooking=0,vigor=0;
 let mode='walk',cooldown=0,time=0,work=null,pending=null,held=false,fireT=10,dustT=0,scoped=false,position={x:0,y:0,z:0},active=false,target=null,aimPitch=0,audio=null,sound=true,sawGain=null;
 const hud=createActivityHUD({equip,recipe,sound:()=>{sound=!sound;if(!sound&&sawGain)sawGain.gain.value=0;initAudio();return sound;},hunt:()=>{options.onGoto?.('ref/hunting');equip('hunt');}});
 const save=()=>{if(options.story){options.story.save();return;}try{localStorage.setItem('ventrosa.paseo.inventory',JSON.stringify(inventory));}catch{}};
 function giveBread(){
  if(inventory.bread>=999999)return false;
  inventory.bread++;
  save();
  return true;
 }
 function initAudio(){if(!sound)return;try{if(!audio){audio=new(window.AudioContext||window.webkitAudioContext)();const oscillator=audio.createOscillator(),filter=audio.createBiquadFilter();sawGain=audio.createGain();oscillator.type='sawtooth';oscillator.frequency.value=76;filter.type='lowpass';filter.frequency.value=450;sawGain.gain.value=0;oscillator.connect(filter).connect(sawGain).connect(audio.destination);oscillator.start();}audio.resume().catch(()=>{});}catch{}}
 function fx(kind){initAudio();if(!audio||!sound)return;const duration=kind==='shot'?.15:.10,buffer=audio.createBuffer(1,audio.sampleRate*duration,audio.sampleRate),d=buffer.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/d.length*7);const n=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();n.buffer=buffer;filter.type='lowpass';filter.frequency.value=kind==='shot'?1900:700;gain.gain.value=kind==='shot'?.16:.10;n.connect(filter).connect(gain).connect(audio.destination);n.start();}
 function equip(next){
  if(!['walk','wood','hunt','saw'].includes(next))return;
  const story=options.story;
  if(story&&next!=='walk'&&!(next==='wood'&&story.hasAxe()||next==='hunt'&&story.hasRifle()||next==='saw'&&story.hasSaw()))return;
  mode=next;scoped=false;work=pending=null;options.onMode?.(mode);tools.update(mode,time,null,false,fireT,aimPitch);refresh();
 }
 function addWood(result,target){if(options.story?.canCut(target)&&options.story.record(target.id,result,forest.snapshot())){if(result.kind==='collect-tree')notify('Tronco recogido · '+options.story.state().logs.length+'/3');else if(result.kind==='fall')notify('Espera a que caiga y recoge el tronco con E.');return;}if(result.wood){inventory.wood+=result.wood;save();notify('Leña recogida · '+inventory.wood);}if(result.kind==='fall')notify('El árbol cae. Espera y acércate al tronco para recogerlo.');}
 function beginWork(t){pending=null;work={target:t,type:mode==='saw'?'saw':'axe',time:0,duration:mode==='saw'?2.8:1.03,impact:false,pulse:0};}
 function prepare(t){
  if(t.state==='fallen'){addWood(forest.strike(t,position),t);cooldown=.3;return;}if(t.state==='falling'){notify('Espera a que termine de caer.');return;}
  if(mode!=='saw'&&mode!=='wood')equip('wood');
  const dx=position.x-t.x,dz=position.z-t.z,distance=Math.hypot(dx,dz)||1;
  const clearance=Math.max(1.03,(t.radius??.43)+.65);
  if(distance>clearance+.47||Math.abs(position.y-t.y)>1.35){
   const point={x:t.x+dx/distance*clearance,z:t.z+dz/distance*clearance};
   pending={target:t,point,range:clearance+.47,wait:0};
   notify('Acercándote para cortar. WASD cancela.');
  }else beginWork(t);
 }
 function action({allowPrimary=true}={}){
  if(!active||cooldown>0||pending||work)return{ok:false,reason:'busy-or-paused'};initAudio();const piece=wildlife.nearestPiece(position);
  if(piece){
   wildlife.collect(piece);
   if(options.story?.collectGame(piece.id))notify('Pieza para Lucía · '+options.story.state().pieces.length+'/2');
   else{const portions=options.story?1:piece.meat;inventory.game++;inventory.raw+=portions;save();notify(piece.name+' recogido · +'+portions+' carne');}
   cooldown=.3;return{ok:true,kind:'collect'};
  }
  const near=forest.nearest(position,options.story?.canCut);
  if(near&&(mode==='wood'||mode==='saw')){prepare(near.target);return{ok:true,kind:near.target.kind};}
  if(fire.near(position)){if(!fire.state().on&&fire.state().fuelSeconds===0)return recipe('fuel');const lit=fire.toggle();notify(lit?'Asador encendido. Q cocina · B añade leña.':'Asador apagado.');cooldown=.4;return{ok:true,kind:'fire',on:lit};}
  if(near&&mode!=='hunt'){prepare(near.target);return{ok:true,kind:near.target.kind};}
  if(mode==='hunt'&&allowPrimary)return shoot(position,scoped);
  if(!allowPrimary)return {ok:false,reason:'out-of-range'};
  notify(mode==='saw'||mode==='wood'?'Busca los puntos de leña del mapa.':'Pulsa H para ver los controles.');return{ok:false,reason:'out-of-range'};
 }
 function shoot(feet,throughScope){
  if(mode!=='hunt'||cooldown>0)return {ok:false,reason:'busy'};
  position=feet;
  cooldown=.95;fireT=0;
  if(sound){if(options.playShot)options.playShot();else fx('shot');}
  if(!inHuntingArea(feet.x,feet.z)){
   notify('Para cazar, abre M y elige «Salida al monte».');return {ok:true,kind:'practice'};
  }
  const direction=camera.getWorldDirection(new THREE.Vector3());
  const origin=new THREE.Vector3(feet.x,feet.y+1.62,feet.z);
  if(!throughScope)direction.subVectors(camera.position.clone().addScaledVector(direction,35),origin).normalize();
  const result=wildlife.shoot(origin,direction,feet),hit=result.animal;
  if(result.obstacle&&!hit){impact.copy(result.point);dustT=.33;}
  notify(hit?(hit.down?'Pieza abatida. Acércate y pulsa E.':'El animal está herido y se aleja.'):result.obstacle?'Impacto en el entorno.':'Disparo. Los animales huyen del ruido.');
  return {ok:true,kind:hit?(hit.down?'hit':'injury'):'miss',animalId:hit?.id};
 }
 function recipe(kind,context={}){
  if((!active&&!context.menu)||work||pending||cooking>0)return{ok:false,reason:'busy-or-paused'};
  const result=useProvision(inventory,kind,{near:fire.near(position),lit:fire.state().on,...context});
  if(result.ok){if(kind==='fuel')fire.addFuel(result.seconds);if(kind.startsWith('eat'))vigor=result.seconds;save();}
  notify(result.message);refresh();return result;
 }
 function refresh(){
  const zone=inHuntingArea(position.x,position.z),piece=wildlife.nearestPiece(position),near=forest.nearest(position,options.story?.canCut);let message='';
  const woodEquipped=mode==='wood'||mode==='saw',sawAvailable=!options.story||options.story.hasSaw();
  if(pending)message='Acercándote para cortar · WASD cancela';else if(work)message=work.type==='saw'?'Mantén E o clic · Cortando con motosierra':'Golpe de hacha';else if(piece)message='E · Recoger pieza';else if(fire.near(position)&&!(near&&woodEquipped))message=fire.state().on?'E apaga · B +leña · Q asa carne · Fuego '+fire.state().fuelSeconds+' s':'E enciende · cuesta 1 leña · Q asa carne · B +leña';else if(near&&mode!=='hunt'){const t=near.target;message=t.state==='falling'?'Árbol cayendo':t.state==='fallen'?'E · Recoger tronco · +5 leña':mode==='saw'?'Mantén E o clic · Cortar con motosierra':t.kind==='stump'?'E · Cortar leña · '+t.hits+'/3':'E · Talar árbol · '+(4-t.health)+'/4'+(sawAvailable?' · 4 motosierra':'');}else if(mode==='hunt')message=zone?(scoped?'E o clic · Disparar · Z o botón derecho · Visor':(target?target.animal.name+' · ':'')+'Z o botón derecho · Visor · E dispara'):'M \u2192 Salida al monte \u00b7 Z activa el visor';else if(mode==='wood'||mode==='saw')message=options.story?.stage()==='trees'?'M · Ver los árboles del encargo':'Busca árboles talables en la entrada, la fuente y el monte.';
  hud.update({active,mode,story:!!options.story,axe:options.story?.hasAxe(),rifle:options.story?.hasRifle(),saw:options.story?.hasSaw(),scoped,inventory,target,nearFire:fire.near(position),lit:fire.state().on,vigor:Math.ceil(vigor),prompt:message,progress:work?work.time/work.duration:null});
 }
 function update(dt,p,on,movingSpeed=0){
  position=p;active=on;dt=active?dt:0;time+=dt;vigor=Math.max(0,vigor-dt);cooldown=Math.max(0,cooldown-dt);fireT+=dt;dustT=Math.max(0,dustT-dt);dust.visible=dustT>0;
  if(dust.visible){
   const t=.33-dustT;dust.material.opacity=dustT*2;
   scatter.forEach((v,i)=>{dustPositions[i*3]=impact.x+v.x*t;dustPositions[i*3+1]=impact.y+.035+v.y*t;dustPositions[i*3+2]=impact.z+v.z*t;});
   dustGeometry.attributes.position.needsUpdate=true;
  }
  if(pending){pending.wait+=dt;if(Math.hypot(p.x-pending.target.x,p.z-pending.target.z)<=pending.range&&Math.abs(p.y-pending.target.y)<=1.35)beginWork(pending.target);else if(pending.wait>5){pending=null;notify('Acércate un poco más para cortar.');}}
  if(work){const w=work;if(w.type==='axe'||held){w.time+=dt;if(w.type==='axe'&&!w.impact&&w.time>=.62){w.impact=true;addWood(forest.strike(w.target,p),w.target);fx('chop');}if(w.type==='saw'){w.pulse+=dt;if(w.pulse>=.24){w.pulse=0;const result=forest.strike(w.target,p,.45);addWood(result,w.target);if(['fall','log','collect-tree'].includes(result.kind))w.time=w.duration;}}}if(w.time>=w.duration){work=null;cooldown=.22;}}
  if(mode==='saw'&&held&&!pending&&!work&&cooldown===0){const near=forest.nearest(p,options.story?.canCut);if(near&&near.target.state!=='falling'&&near.target.state!=='fallen')prepare(near.target);}
  if(sawGain)sawGain.gain.setTargetAtTime(sound&&active&&held&&mode==='saw'?.018:0,audio.currentTime,.04);
  tools.update(mode,time,work,held,fireT,aimPitch);forest.update(dt);wildlife.update(dt,p,movingSpeed);fire.update(dt,camera,env.atmosphere);target=active&&mode==='hunt'&&inHuntingArea(p.x,p.z)?wildlife.sight(camera.position,camera.getWorldDirection(new THREE.Vector3())):null;refresh();
 }
 function intent(){if(!pending)return null;const dx=pending.point.x-position.x,dz=pending.point.z-position.z,L=Math.hypot(dx,dz);return L>.12?{x:dx/L,z:dz/L,speed:1.65}:null;}
 function cancel(){pending=work=null;held=false;}
 function facing(){const t=work?.target||pending?.target;return t?Math.atan2(t.x-position.x,t.z-position.z):null;}
 function restoreWorld(s,context){if(!s)return;forest.restore(s.forest);wildlife.restore(s.animals,context);if(s.fire&&Number.isFinite(s.fire.fuelSeconds)&&s.fire.fuelSeconds>0){fire.addFuel(Math.min(86400,s.fire.fuelSeconds));if(!s.fire.on)fire.toggle();}vigor=THREE.MathUtils.clamp(Number(s.vigor)||0,0,3600);if(['walk','wood','hunt','saw'].includes(s.mode))equip(s.mode);}
 equip('walk');update(0,{x:0,y:0,z:0},false);
 return{restoreForest:forest.restore,restoreWorld,worldSnapshot:()=>({forest:forest.snapshot(),animals:wildlife.snapshot(),fire:fire.state(),vigor,mode}),equip,action,shoot,recipe,giveBread,inventory:()=>({...inventory}),nearFire:()=>fire.near(position),audioEnabled:()=>sound,fireState:()=>fire.state(),speedFactor:()=>vigor>0?1.1:1,update,currentMode:()=>mode,pose:tools.pose,intent,cancel,facing,toggleHelp:hud.toggle,setHeld:v=>held=v,setAimPitch:v=>aimPitch=v,setScoped:v=>scoped=v,cameraKick:()=>fireT<.38?.034*Math.sin(fireT*15)*Math.exp(-fireT*10):0,aiming:()=>mode==='hunt',working:()=>!!work,state:()=>({mode,inventory:{...inventory},vigorSeconds:Math.ceil(vigor),chops:forest.sites[0].hits,zone:inHuntingArea(position.x,position.z),animals:wildlife.state(),trees:forest.state(),fire:fire.state(),pending:pending?{target:pending.target.id,point:pending.point}:null,animation:work?{type:work.type,time:work.time,progress:work.time/work.duration}:null,tool:tools.state(),targetId:target?.animal.id??null,shotSeconds:fireT}),models:tools.models};
}
