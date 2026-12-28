import {createTouchControls} from './touch-controls.js';
import {createTerraceVisitor} from './terrace-visitor.js';
import {createMaestroRoom,MAESTRO_POI} from './maestro.js';
import {createSeasonDetails} from './seasons.js';
import {createPhotoMode} from './photo-mode.js';
import {PLAZA_SHOTS,PLAZA_LIGHT} from './plaza-demo.js';
import {createLandmarkLight} from './landmark-light.js';
import {createBuildingCatalog} from './building-catalog.js';
import {createMultiplayer} from './multiplayer.js';
import {createNiva} from './niva.js';
import {createBaker} from './baker.js';
import {createStory,STORY_START,SANTIAGO,STORY_BIKE,AXE_PICKUP,RAQUEL,ALVARO,RIFLE_PICKUP,STORY_NIVA,WAITRESS,MUS_RIVAL,TOWN_HALL,TOWN_HALL_APPROACH} from './story.js';
import {createStoryProgress,storyAlias,STORY_TREES} from './story-progress.mjs';
import {canPracticeMissions,createMissionMenu,missionPractice,missionSpawn} from './mission-practice.js';
import {CUTTABLE_TREES} from './game-data.js';
import {createNivaCamera} from './niva-camera.js';
import {createStoryFinale} from './story-finale.js';
import {POOL_ENTRANCE,POOL_COUNTER,STORY_ENTRANCE_LENGTH,VILLAGE_SIGN_DISTANCE,villageEntryPoint} from './game-data.js';
import {createPoolBarStage} from './pool-bar-stage.js';
import {createVillageDrone,DRONE_PAD} from './village-drone.js';
import {createJavier} from './javier.js';
import {createCal5Interior} from './cal5-interior.js';
import {preloadVillageMaterials} from './village-materials.js';
import {createBicycleTracks} from './bicycle-tracks.js';
import {createWinterVegetation} from './winter-vegetation.js';
import {createWinterOutfit} from './winter-outfit.js';
import {createBarInterior} from './bar-interior.js';
import {createSnowFootprints} from './snow-footprints.js';
import {PARKED_PICKUPS} from './parked-pickups.js';
import {createSheep} from './sheep.js';
import {createBarDog} from './bar-dog.js';
import {loadAnimalModels} from './animal-models.js';
import {loadSession,storeSession,validPosition} from './session-save.js';
import {createSupplies} from './supplies.js';
import {createVillagers} from './villagers.js';
import {createWeatherFinish} from './weather-finish.js';
import {createAmbience} from './ambience.js';
import {createContactShade,createDistanceDetails} from './visual-finish.js';
import {createEnvironment} from './environment.js';
import {createEnvironmentUI} from './environment-ui.js';
import {CHURCH_PATH,CHURCH_GREEN,CHURCH_WALL_PATH} from './street-surfaces.js';
import {createBicycle} from './bicycle.js';
import {REVIEW_VIEWS} from './review-views.js';
import {VALLE_DESTINATIONS} from './valle-survey.js';
import {STREET_DESTINATIONS} from './street-survey.js';
let reviewView=new URLSearchParams(location.search).has('qa')?REVIEW_VIEWS[new URLSearchParams(location.search).get('review')]:null;
import {engineBridge} from './engine-bridge.js';
import * as THREE from 'three';

import { makeWorld } from './world.js';

import { createActivities } from './activities.js';
import { advanceGait,createAvatar } from './avatar.js';
import { loadVisitorModels } from './avatar-realistic.js';
import {playerAppearance} from './player-appearance.js';

const $=id=>document.getElementById(id),canvas=$('view');
const plazaPreview=document.body.hasAttribute('data-plaza-demo');
let improvedPlaza=true,plazaComparison,story,finale,poolBar,drone,javier;
let poolPrompt,storySpeaker=null;
const storyURL=new URL(location.href),storyId=storyAlias(storyURL.searchParams.get('historia'));
const practice=!plazaPreview&&!storyURL.searchParams.has('review')?missionPractice(storyId,storyURL.searchParams.get('mision')):null;
const storyStorage={getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)};
const progress=!plazaPreview&&storyId?createStoryProgress(storyId,practice?.storage??storyStorage):null;
const storyForm=$('story-start'),aliasInput=$('story-alias');
function modeURL(alias){
 const url=new URL(location.href);
 url.searchParams.delete('mision');
 if(alias)url.searchParams.set('historia',alias);else url.searchParams.delete('historia');
 return url;
}
if(storyForm){
 storyForm.hidden=plazaPreview||!!new URLSearchParams(location.search).get('review');
 aliasInput.value=storyId;
 if(progress){$('welcome').querySelector('h2').textContent='Llegar a Ventrosa';$('welcome').querySelector('.welcome-card > p').textContent=progress.stage()==='arrival'?'Tu primer día en el pueblo. Sigue la carretera hasta Santiago.':'Continúa la historia de '+storyId+'.';$('welcome').querySelector('.welcome-card > .small-note').hidden=true;}
 function launchMission(alias,id){
  if(!missionPractice(alias,id))return;
  const url=modeURL(alias);
  url.searchParams.set('mision',id);
  if(url.href===location.href)location.reload();else location.assign(url);
 }
 const menu=createMissionMenu({before:storyForm.nextElementSibling,id:'mission-start',selected:practice?.id,launch:id=>launchMission(storyAlias(aliasInput.value),id)});
 const pauseMenu=createMissionMenu({before:$('mode-menu'),id:'mission-pause',selected:practice?.id,launch:id=>launchMission(storyId,id)});
 pauseMenu.hidden=storyForm.hidden||!canPracticeMissions(storyId);
 if(practice){
  $('welcome').querySelector('h2').textContent=practice.label;
  $('welcome').querySelector('.welcome-card > p').textContent='Prueba independiente de tu partida guardada.';
  const play=document.createElement('button');
  play.type='button';play.className='primary';play.id='play-practice';play.disabled=true;play.textContent='Entrar en la misión';
  play.onclick=start;
  $('enter').before(play);
  const saved=document.createElement('button');
  saved.type='button';saved.className='secondary';saved.textContent='Volver a mi partida guardada';
  saved.onclick=()=>location.assign(modeURL(storyId));
  $('mode-menu').before(saved);
 }
 function showProfile(){
  const alias=storyAlias(aliasInput.value);
  menu.hidden=storyForm.hidden||!canPracticeMissions(alias);
  storyForm.querySelector('button').textContent=practice?'Abrir mi partida guardada':progress&&alias===storyId?'Entrar en Historia':'Jugar Historia';
  $('story-profile').textContent=alias?'Historia guardada en este navegador · '+createStoryProgress(alias,storyStorage).state().percent+' %':'Cada alias guarda su propia partida en este navegador.';
 }
 aliasInput.addEventListener('input',showProfile);showProfile();
 storyForm.addEventListener('submit',e=>{
  e.preventDefault();
  const alias=storyAlias(aliasInput.value);
  if(!alias)return;
  if(progress&&!practice&&alias===storyId)start();else location.href=modeURL(alias);
 });
 $('mode-menu').onclick=()=>{saveSession();location.href=modeURL('');};
}


let renderer,scene,camera,env,avatar,body,collider,controller,activities,avatarRig,bike,bikeHUD,environment,environmentUI;
let seasonDetails,maestro,terraceVisitor;
let environmentWasRunning=false,contactShade,ambience,weatherFinish,landmarkLight,villagers,supplies,suppliesWasRunning=false,lastSessionSave=0,guideWasRunning=false,sheep,barDog,detailPlants=[],distanceDetails,snowFootprints,bicycleTracks,winterVegetation,winterOutfit,barInterior,barWasRunning=false,photoMode,photoWasRunning=false;

let running=false,ready=false,yaw=-.28,pitch=.28,distance=5.8,velocityY=0,walkPhase=0,accumulator=0,totalWalk=0;
let buildingCatalog;
let multiplayer,niva,sharedNiva,cars,baker,nivaCamera,networkSpeed=0,nivaRequested=false,cal5;
const avatarPreference='ventrosa.avatar.v32';
let visitorLook='man';
function visitorModel(){return visitorLook+(plazaPreview&&!improvedPlaza?'-original':'');}
try{if(localStorage.getItem(avatarPreference)==='woman')visitorLook='woman';}catch{}
function selectVisitor(look){
 visitorLook=look==='woman'?'woman':'man';
 try{localStorage.setItem(avatarPreference,visitorLook);}catch{}
 avatarRig?.setAppearance(visitorModel());
 for(const button of document.querySelectorAll('[data-visitor]'))button.setAttribute('aria-pressed',String(button.dataset.visitor===visitorLook));
}
for(const id of ['enter','resume']){
 const section=document.createElement('div');section.className='visitor-choice';section.setAttribute('role','group');section.setAttribute('aria-label','Elegir personaje');
 section.innerHTML='<span>Personaje</span><button type="button" data-visitor="man">Hombre</button><button type="button" data-visitor="woman">Mujer</button>';
 for(const button of section.querySelectorAll('button'))button.onclick=()=>selectVisitor(button.dataset.visitor);
 $(id).before(section);
}
selectVisitor(visitorLook);

let grounded=false,quality=plazaPreview||reviewView?'alta':'auto',lastZone='',lastMap=0,fps=60,started=false,dragging=false,mouseHeld=false;
try{
 const saved=localStorage.getItem('ventrosa.graphicQuality');
 if(!plazaPreview&&!reviewView&&['auto','alta','baja'].includes(saved))quality=saved;
}catch{}

let frameBudgetTotal=0,frameBudgetCount=0,detailVegetationEnabled=true;
let graphicsLevel=1,lastShadow=0,lastMusFrame=null,lastIdleFrame=0;
const touch=createTouchControls(canvas,{
 enabled:()=>ready&&started&&running,
 look:lookAround,
 action:()=>interact(true),
 aim:()=>toggleScope(),
 primary:()=>aimShot(),
 pause:()=>pause(),
});
const qualityLabels={auto:'Calidad automática',alta:'Calidad alta',baja:'Modo fluido'};

function pixelLimit(mus=false){
 const budget=touch
  ? mus?280000:quality==='alta'?760000:quality==='baja'?180000:350000
  : mus?900000:quality==='alta'?2500000:quality==='baja'?900000:1600000;
 const {clientWidth:width,clientHeight:height}=canvas;
 return Math.min(devicePixelRatio,quality==='alta'?1.5:1,Math.sqrt(budget/(width*height)));
}
function updateQualityLabel(){
 $('quality').textContent=qualityLabels[quality];
 $('quality').setAttribute('aria-label',qualityLabels[quality]+'. Cambiar calidad gráfica');
}
function resetFrameBudget(){frameBudgetTotal=frameBudgetCount=0;}
function tuneGraphics(rawDt){
 if(!running||rawDt<.004)return;
 if(rawDt<1){
  frameSamples[sampleIndex++%frameSamples.length]=rawDt*1000;
  sampleCount=Math.min(sampleCount+1,frameSamples.length);
 }
 if(quality!=='auto')return;
 frameBudgetTotal+=Math.min(.25,rawDt);
 if(++frameBudgetCount<16&&frameBudgetTotal<.9)return;
 const ms=frameBudgetTotal/frameBudgetCount*1000;
 const next=ms>30?Math.max(.5,graphicsLevel-.14):ms<17.5?Math.min(1,graphicsLevel+.04):graphicsLevel;
 if(next!==graphicsLevel){
  graphicsLevel=next;
  renderer.setPixelRatio(pixelLimit()*graphicsLevel);
 }
 resetFrameBudget();
}
function updateShadows(time,mus){
 const enabled=!mus&&(quality==='alta'||!touch&&quality==='auto'&&graphicsLevel>.64);
 renderer.shadowMap.enabled=enabled;
 const interval=quality==='alta'?60:125;
 if(enabled&&time-lastShadow>=interval){
  renderer.shadowMap.needsUpdate=true;
  lastShadow=time;
 }
}

const frameSamples=new Float32Array(360);let sampleIndex=0,sampleCount=0;
const keys=new Set(),pointer=new THREE.Vector2(),clock=new THREE.Clock();

const focus=new THREE.Vector3(),ideal=new THREE.Vector3(),desiredCamera=new THREE.Vector3();

const limbs=[],playerRadius=.28,playerCenter=.84;

const defaultDestinations=[['La Revilla','way/985862469'],['Domingo · alcalde y guía','ref/santiago'],['El bar','ref/bar'],['Puerta del bar · entrar con E','ref/bar-door'],['Bicicleta','ref/bicycle'],['Pickup · Casa la Cal 3','ref/pickup-cal3'],['Pickup · frente al bar','ref/pickup-bar'],['Fuente de los Tres Caños','node/3000204113'],['El asador','ref/asador'],['Casa la Cal 7 · vallado','ref/casalacal7'],['Revilla 23','ref/revilla23'],['El frontón','way/377106185'],['Parque de Calle Ando','ref/parque-ando'],['Puente de entrada','ref/puente-entrada'],['Ermita del Cristo','way/985862470'],['Puente bajo los árboles','ref/puente-arboles'],['Plaza del Ayuntamiento','way/985862472'],['Casa del Maestro',MAESTRO_POI],['La iglesia','way/377106186'],['Redil de ovejas','ref/sheepfold'],['Cementerio · Camino Campellar','ref/cementerio'],['El reloj','way/447732010'],['Camino al reloj · arco','ref/clock-path'],['Huertos de Llano','ref/llano-gardens'],['Subida desde Placita','ref/church-approach'],['Verja del jardín · hacia el Ayuntamiento','ref/church-wall'],['Cortar leña · junto a la fuente','ref/wood'],['Salida al monte · caza','ref/hunting'],['Leña del camino al bar','ref/wood-entry'],['Árboles para talar','ref/forest'],['Monte · tala','ref/monte-leña'],['Bar de la piscina','ref/poolbar'],['Piscina municipal','way/985862473'],['Leñero · guardar y recoger','ref/wood-store']];

function status(text){$('loading-text').textContent=text;}

async function loadData(){

 if(window.VENTROSA_DATA)return window.VENTROSA_DATA;

 const [terrain,buildings,osm]=await Promise.all(['terrain','buildings','osm'].map(async n=>{const r=await fetch(`./assets/${n}.json`);if(!r.ok)throw new Error(`No se pudo cargar ${n}: ${r.status}`);return r.json();}));

 return {terrain,buildings,osm,ortho:'./assets/ortofoto.jpg'};

}

function playerGround(x,z){return maestro?.ground(x,z)??cal5?.ground(x,z,avatar?.position.y)??barInterior?.ground(x,z)??env.ground(x,z);}
function roomCollider(){return maestro?.inside()?maestro.allowsCollider:cal5?.inside()?cal5.allowsCollider:barInterior?.inside()?barInterior.allowsCollider:undefined;}
function makeAvatar(){avatarRig=createAvatar({ground:playerGround,look:visitorModel(),realistic:true,profileForLook:playerAppearance});return avatarRig.root;}

function preparePlazaPreview(){
 const elements=[];
 const additions=scene.children.filter(mesh=>/^Ventrosa · demo(?:Cobble|Ashlar|Wood)(?:\||$)/.test(mesh.name));
 function setMode(value){
  improvedPlaza=value;
  for(const mesh of additions){mesh.userData.comparisonEnabled=value;mesh.visible=value;}
  avatarRig.setAppearance(visitorModel());
  for(const button of elements){
   button.textContent=value?'Acabado V36 · B':'Relieve reducido · A';
   button.setAttribute('aria-pressed',String(value));
  }
 }
 function toggle(){setMode(!improvedPlaza);}
 function bind(button){elements.push(button);button.onclick=toggle;setMode(improvedPlaza);}
 function visit(index){
  const spot=PLAZA_SHOTS[index];
  if(!running)return;
  if(niva.driving()||bike.riding()||barInterior.inside()||cal5.inside())teleport('ref/cal5-interior');
  const [x,z]=spot.spawn;
  movePlayer({x,y:env.ground(x,z),z});
  const angle=Math.atan2(spot.target[0]-x,spot.target[2]-z);
  yaw=angle-Math.PI;pitch=.12;distance=4.4;avatar.rotation.y=angle;
  updateCamera(1,true);environment.set(PLAZA_LIGHT);
  photoMode.open(false,spot.id);
 }
 const panel=document.createElement('aside');panel.id='plaza-demo-bar';panel.hidden=true;
 panel.innerHTML='<strong>VT-922955 · Plaza de la fuente</strong><button type="button" class="demo-ab"></button><button type="button" data-plaza="0">Plaza</button><button type="button" data-plaza="1">Casa la Cal 5</button><small>K cambia el acabado · P modo foto</small>';
 document.body.append(panel);
 bind(panel.querySelector('.demo-ab'));
 for(const button of panel.querySelectorAll('[data-plaza]'))button.onclick=()=>visit(Number(button.dataset.plaza));
 return{bind,toggle,visit,show(){panel.hidden=false;}};
}

async function boot(){

 try{

  if(!window.WebGL2RenderingContext)throw new Error('Este navegador no ofrece WebGL 2. Prueba una versión reciente de Chrome, Edge o Firefox.');

  renderer=new THREE.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance'});renderer.setPixelRatio(pixelLimit());renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;

  scene=new THREE.Scene();scene.background=new THREE.Color(0xc2d7dc);scene.fog=new THREE.FogExp2(0xcbd7d0,.0019);camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.08,1900);

  const skyLight=new THREE.HemisphereLight(0xe1edee,0xa89f7b,1.9);
  skyLight.layers.enable(1);scene.add(skyLight);

  const sun=new THREE.DirectionalLight(0xfff1d3,2.5);sun.position.set(-85,135,65);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:310});sun.shadow.bias=-.00035;sun.shadow.normalBias=.05;scene.add(sun,sun.target);scene.userData.sun=sun;

  status('Leyendo los mapas, el relieve y los materiales…');
  const data=await loadData();
  const ortho=new THREE.TextureLoader().loadAsync(data.ortho);
  const animalModels=loadAnimalModels(data.animals);
  await Promise.all([preloadVillageMaterials(data.materials24),loadVisitorModels(visitorLook),ortho]);

  status('Construyendo las calles y los edificios…');await new Promise(r=>setTimeout(r,30));env=await makeWorld(scene,data.terrain,data.buildings,data.osm,ortho,true);
  await animalModels;

  barInterior=createBarInterior(scene,env,{story:progress,onChallenge:()=>story.challenge(),onTrade:()=>story.trade(),waitressName:WAITRESS,rivalName:MUS_RIVAL,notify:toast,musNetwork:{active:()=>!!multiplayer?.active(),send:(type,data)=>multiplayer?.mus(type,data)},appearance:()=>({look:visitorLook,winter:winterOutfit?.wearingWinter()}),toggle:open=>{if(open){barWasRunning=running;running=false;keys.clear();document.exitPointerLock?.();}else{running=barWasRunning&&started;if(running)canvas.focus();}},move:q=>{activities?.cancel();activities?.equip('walk');keys.clear();velocityY=0;cameraClose=false;avatarRig.setFade(false);body.setTranslation({x:q.x,y:q.y+playerCenter+.09,z:q.z},true);body.setNextKinematicTranslation({x:q.x,y:q.y+playerCenter+.09,z:q.z});yaw=q.cameraYaw??q.heading-Math.PI;avatar.rotation.y=q.heading;pitch=.16;distance=q.distance||2.55;env.world.step();syncAvatar();avatarRig.resetTransition();avatarRig.update(0,0,0,barInterior.pose()||{mode:'walk',grounded:true});updateCamera(1,true);}});
  winterVegetation=createWinterVegetation(scene);distanceDetails=createDistanceDetails(scene);
  sheep=createSheep(scene,env);barDog=createBarDog(scene,env);scene.traverse(o=>{if(o.userData.detailVegetation)detailPlants.push(o);});
  avatar=makeAvatar();scene.add(avatar);contactShade=createContactShade(scene);

  body=env.world.createRigidBody(env.RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0,50,0));

  collider=env.world.createCollider(env.RAPIER.ColliderDesc.capsule(.56,playerRadius),body);

  controller=env.world.createCharacterController(.025);controller.enableAutostep(.43,.20,false);controller.enableSnapToGround(.6);controller.setMaxSlopeClimbAngle(58*Math.PI/180);controller.setMinSlopeSlideAngle(62*Math.PI/180);

  activities=createActivities(scene,avatarRig,env,camera,collider,toast,{previewFire:new URLSearchParams(location.search).has('qa')&&new URLSearchParams(location.search).get('fire')==='1',playShot:()=>ambience?.shot(),story:progress,onMode:mode=>{clearScope();if(mode==='hunt')pitch=.12;},onGoto:id=>{teleport(id);started=running=true;$('welcome').hidden=$('pause').hidden=$('map-panel').hidden=true;canvas.focus();}});

  terraceVisitor=createTerraceVisitor(scene,env);
  ambience=createAmbience(env,window.VENTROSA_DATA?.sheepBleat,collider);
  environment=createEnvironment(scene,renderer,env);seasonDetails=createSeasonDetails(scene,env);snowFootprints=createSnowFootprints(scene,env);weatherFinish=createWeatherFinish(scene,env);landmarkLight=createLandmarkLight(scene,env);barInterior.patchGlow();bicycleTracks=createBicycleTracks(scene,env);
  let calWasRunning=false;
  cal5=createCal5Interior(scene,env,{story:progress,buyHouse:enter=>finale.buy(enter,toast),notify:toast,toggle:open=>{
   if(open){calWasRunning=running;running=false;keys.clear();dragging=mouseHeld=false;document.exitPointerLock?.();}
   else{running=calWasRunning&&started;keys.clear();if(running)canvas.focus();}
  },move:point=>{
   activities.cancel();activities.equip('walk');keys.clear();movePlayer(point);yaw=point.heading-Math.PI;avatar.rotation.y=point.heading;pitch=.12;distance=cal5.inside()?2.45:5.8;avatarRig.resetTransition();updateCamera(1,true);
  }});
  cal5.applyCuts();
  maestro=createMaestroRoom(scene,env,(point,inside)=>{
   clearScope();activities.cancel();activities.equip('walk');keys.clear();movePlayer(point);
   yaw=point.heading-Math.PI;pitch=.12;distance=inside?2.45:5.8;
   avatar.rotation.y=point.heading;avatarRig.resetTransition();updateCamera(1,true);
  });
  const query=new URLSearchParams(location.search);if(query.has('qa')){const preview={};if(query.has('hour'))preview.hour=Number(query.get('hour'));if(query.has('weather'))preview.weather=query.get('weather');if(Object.keys(preview).length)environment.set(preview);}
  environmentUI=createEnvironmentUI(environment,{open:()=>{environmentWasRunning=running;running=false;keys.clear();document.exitPointerLock?.();},close:()=>{running=environmentWasRunning&&started&&!reviewView;if(running)canvas.focus();}});
  winterOutfit=createWinterOutfit(scene,avatarRig,toast);
  bike=createBicycle(scene,env);if(progress&&!bike.restore(progress.state().bicycle))bike.restore(STORY_BIKE);bikeHUD=document.createElement('button');bikeHUD.id='bicycle-hud';bikeHUD.hidden=true;bikeHUD.addEventListener('click',()=>interact());document.body.append(bikeHUD);
  niva=sharedNiva=createNiva(scene,env,collider);
  cars=[sharedNiva,...PARKED_PICKUPS.map(spec=>createNiva(scene,env,collider,spec))];
  if(progress){sharedNiva.hide();const poiIndex=env.mapData.pois.findIndex(p=>p.id==='ref/niva');if(poiIndex>=0)env.mapData.pois.splice(poiIndex,1);}
  nivaCamera=createNivaCamera(env,camera,collider);
  villagers=createVillagers(scene,env,toast,{story:progress?{start:SANTIAGO,destination:TOWN_HALL,approach:TOWN_HALL_APPROACH,livesAtTownHall:progress.clockFixed()}:null,raquel:RAQUEL,alvaro:ALVARO,onGuide:open=>{if(open){guideWasRunning=running;running=false;keys.clear();document.exitPointerLock?.();}else{running=guideWasRunning&&started;if(running)canvas.focus();}}});
  supplies=createSupplies(scene,env,bike,{story:!!progress,inventory:activities.inventory,context:supplyContext,recipe:activities.recipe,notify:toast,toggle:open=>{if(open){suppliesWasRunning=running;running=false;keys.clear();document.exitPointerLock?.();}else{running=suppliesWasRunning&&started;if(running)canvas.focus();}}});
  const photoShadow=scene.getObjectByName('player-contact-shadow');
  if(plazaPreview)plazaComparison=preparePlazaPreview();
  photoMode=createPhotoMode({camera,renderer,scene,env,archiveImages:data.archiveImages,photos:data.referencePhotos25,bundled:!document.body.hasAttribute('data-public-build'),comparison:plazaComparison,
   canOpen:()=>started&&!maestro.inside()&&!cal5.insideDialog()&&!buildingCatalog?.isOpen()&&!multiplayer?.isOpen()&&!barInterior.isDialogOpen()&&!barInterior.musOpen()&&!environmentUI.isOpen()&&!supplies.isOpen()&&!villagers.isGuideOpen()&&$('map-panel').hidden&&$('credits').hidden,
   onOpen:()=>{photoWasRunning=running;running=false;keys.clear();mouseHeld=dragging=false;ambience.update(0,avatar.position,{active:false});document.exitPointerLock?.();},
   showAvatar:visible=>{avatar.visible=visible&&!niva.driving();if(photoShadow)photoShadow.visible=avatar.visible;},
   onClose:()=>{avatar.visible=!niva.driving();if(photoShadow)photoShadow.visible=avatar.visible;keys.clear();running=photoWasRunning&&started;updateCamera(1,true);if(running)canvas.focus();}});
  const catalogButton=document.createElement('button');catalogButton.className='pill';catalogButton.type='button';catalogButton.textContent='Edificios';catalogButton.title='Fichas de edificios (I)';catalogButton.setAttribute('aria-haspopup','dialog');$('map-button').before(catalogButton);
  let catalogWasRunning=false;
  const openCatalog=()=>{
   if(!buildingCatalog)buildingCatalog=createBuildingCatalog({env,button:catalogButton,position:()=>body.translation(),
    canOpen:()=>started&&!photoMode.active()&&!barInterior.isDialogOpen()&&!barInterior.musOpen()&&!environmentUI.isOpen()&&!supplies.isOpen()&&!villagers.isGuideOpen()&&$('credits').hidden,
    onOpen:()=>{catalogWasRunning=running;running=false;keys.clear();dragging=mouseHeld=false;activities.cancel();document.exitPointerLock?.();},
    onClose:()=>{keys.clear();running=catalogWasRunning&&started;if(running)canvas.focus();}});
   buildingCatalog.open();
  };
  catalogButton.onclick=openCatalog;catalogButton.id='building-catalog-button';
  const roomButton=document.createElement('button');roomButton.id='room-button';roomButton.className='pill';roomButton.textContent='Multijugador';roomButton.setAttribute('aria-haspopup','dialog');$('map-button').before(roomButton);
  let roomWasRunning=false;
  multiplayer=createMultiplayer({scene,button:roomButton,notify:toast,
   canOpen:()=>!progress&&started&&!niva.driving()&&!photoMode.active()&&!barInterior.isDialogOpen()&&!barInterior.musOpen()&&!environmentUI.isOpen()&&!supplies.isOpen()&&!villagers.isGuideOpen()&&$('credits').hidden,
   onOpen:()=>{roomWasRunning=running;running=false;keys.clear();dragging=mouseHeld=false;activities.cancel();document.exitPointerLock?.();},
   onClose:()=>{keys.clear();running=roomWasRunning&&started;if(running)canvas.focus();},
   onCar:(car,id)=>{sharedNiva.readRoom(car,id);if(car.driver===id&&nivaRequested){nivaRequested=false;sharedNiva.update(1);const p=body.translation();if(niva.driving()||bike.riding()||barInterior.inside()||cal5.inside()||maestro.inside()||!sharedNiva.near({x:p.x,y:p.y-playerCenter,z:p.z}))multiplayer.release(car);else enterNiva(sharedNiva);}},
   onMus:data=>barInterior.musReceive(data),onMusError:message=>barInterior.musError(message),
   onDisconnect:()=>{barInterior.musDisconnect();nivaRequested=false;if(niva.driving()&&!leaveNiva(true))teleport('way/985862469');else if(!progress)sharedNiva.finish();},
   localState:()=>{
    if(!started)return null;
    const indoors=maestro?.savePoint(),heading=indoors?.heading??avatar.rotation.y,{x,y,z}=indoors??avatar.position;
    return{x,y,z,heading:Math.atan2(Math.sin(heading),Math.cos(heading)),speed:running&&!indoors?networkSpeed:0,look:visitorLook,winter:winterOutfit.wearingWinter(),mode:bike.riding()?'bike':barInterior.pose()?'sit':'walk',phase:THREE.MathUtils.euclideanModulo(bike.riding()?bike.pose().pedalPhase:walkPhase,2*Math.PI),car:sharedNiva.driving()?sharedNiva.state():undefined};
   }});
  defaultDestinations.splice(5,0,[progress?'Lada Niva · plaza del bar':'Lada Niva · Casa la Cal 5','ref/niva']);
  defaultDestinations.splice(6,0,['Casa la Cal 5 · entrada','ref/cal5-interior']);
  defaultDestinations.splice(9,0,...VALLE_DESTINATIONS.map(({name,id})=>[name,id]));
  defaultDestinations.push(...STREET_DESTINATIONS.map(({name,id})=>[name,id]));
  const toggleStory=open=>{
   document.body.classList.toggle('story-overlay',open);
   running=!open&&started;keys.clear();touch?.reset();dragging=mouseHeld=false;clearScope();activities.cancel();
   if(open)document.exitPointerLock?.();else canvas.focus();
  };
  baker=createBaker(scene,env,{giveBread:activities.giveBread,notify:toast,toggle:toggleStory});
  if(!plazaPreview){
   poolBar=createPoolBarStage(scene,env);
   finale=createStoryFinale(progress,toggleStory,poolBar);
   if(!progress){
    poolPrompt=document.createElement('button');
    poolPrompt.id='pool-service-action';poolPrompt.type='button';poolPrompt.hidden=true;
    poolPrompt.textContent='E · Atender la barra';
    poolPrompt.onclick=()=>{if(running&&nearPool(avatar.position))finale.pool();};
    document.body.append(poolPrompt);
   }
   javier=createJavier(scene,env,progress,barInterior.door);
   drone=createVillageDrone(scene,env,progress,{notify:toast,toggle:toggleStory,playerCollider:collider,searchTarget:javier.searchTarget,resetInput:()=>{
    keys.clear();touch?.reset();dragging=mouseHeld=false;clearScope();
    activities.cancel();activities.equip('walk');accumulator=0;
   }});
   const destinations=[['ref/story-pool','Bar de la piscina · mostrador',POOL_COUNTER]];
   if(progress){
    destinations.push(['ref/drone-seller','Vendedor del dron · parque de Ando',env.mapData.interactions?.droneSeller]);
    env.mapData.pois.push({id:'ref/story-javier',name:'Chino · plaza del bar',...javier.position});
   }else destinations.push(['ref/drone','Dron · iglesia',DRONE_PAD]);
   for(const [id,name,point] of destinations){
    if(!point)continue;
    env.mapData.pois.push({id,name,...point,y:env.ground(point.x,point.z)});
    defaultDestinations.push([name,id]);
   }
  }
  if(progress){
   for(const [id,name,point]of [['ref/santiago','Santiago · entrada',SANTIAGO],['ref/story-axe','Hacha · frontón',AXE_PICKUP],['ref/story-raquel','Raquel · plaza de Casa la Cal',RAQUEL],['ref/story-alvaro','Álvaro · pickup blanca',ALVARO],['ref/story-rifle','Rifle · lavadero',RIFLE_PICKUP],['ref/story-waitress','Lucía · puerta del bar',barInterior.waitressPoint],['ref/story-pool-entry','Entrada de la piscina',POOL_ENTRANCE],...CUTTABLE_TREES.filter(t=>STORY_TREES.includes(t.id)).map((t,i)=>['ref/story-'+t.id,'Árbol del encargo '+(i+1),t])])env.mapData.pois.push({id,name,x:point.x,z:point.z,y:env.ground(point.x,point.z)});
   env.storyClockStopped=!progress.clockFixed();
   const rifle=activities.models.gun.clone();rifle.name='Rifle del lavadero';rifle.userData.gameplayDynamic=true;rifle.rotation.set(0,RIFLE_PICKUP.heading,.12);
   rifle.position.set(RIFLE_PICKUP.x,env.ground(RIFLE_PICKUP.x,RIFLE_PICKUP.z)+.28,RIFLE_PICKUP.z);rifle.visible=false;scene.add(rifle);
   if(progress.hasNiva())unlockStoryNiva(progress.state().niva);
   story=createStory(scene,env,progress,{notify:toast,equip:activities.equip,restoreForest:activities.restoreForest,sheep,rifle,bike,finale,javier,santiagoPosition:villagers.santiagoPosition,waitress:barInterior.waitressPoint,barInterior,onWin:()=>unlockStoryNiva(),clock:scene.userData.clockTower,repairClock:()=>{env.storyClockStopped=false;scene.userData.clockTower?.setHour(environment.state().hour);villagers.relocateSantiago(true);},toggle:toggleStory,onSpeaker:speaker=>{storySpeaker=speaker;}});
   roomButton.hidden=true;
  }
  makeDestinations();if(progress){restoreStory();$('resume').textContent=practice?'Continuar la prueba':'Continuar Historia';}else teleport('way/985862469');
  if(plazaPreview){
   const [x,z]=PLAZA_SHOTS[0].spawn;movePlayer({x,y:env.ground(x,z),z});
   yaw=Math.atan2(-22.7,-16.3);pitch=.11;distance=4.6;avatar.rotation.y=yaw+Math.PI;
   updateCamera(1,true);environment.set(PLAZA_LIGHT);
   $('welcome').querySelector('h2').textContent='La plaza, de cerca.';
   $('welcome').querySelector('.welcome-card > p').textContent='Compara la plaza de la fuente y Casa la Cal 5 con las mismas posiciones, cámara y luz. K cambia entre la vista original y la mejorada.';
   $('welcome').querySelector('.small-note').textContent='Maqueta jugable para navegador. Pulsa Plaza o Casa la Cal 5 para abrir un encuadre fijo.';
  }
  else if(!query.has('qa')&&!progress)restoreSession();supplies.setSaveHandler(saveSession);

  ready=true;$('loading').hidden=true;$('enter').disabled=false;$('enter').textContent=plazaPreview?'Entrar al pueblo':'Modo Paseo';$('map-subtitle').textContent='Calles y edificios sobre cartografía real';

  if(practice)$('play-practice').disabled=false;
  if(reviewView){if(reviewView.hour!==undefined)environment.set({hour:reviewView.hour,weather:reviewView.weather||'clear',cycle:false});teleport(reviewView.spawn);started=true;running=false;$('welcome').hidden=true;document.body.classList.add('review-capture');setupReviewUI();}

  updateQualityLabel();resize();renderer.setAnimationLoop(frame);

  if(new URLSearchParams(location.search).has('qa'))window.__ventrosa={state:qaState,teleport,engine:()=>engineBridge(scene,env),activities:()=>activities.state(),avatar:()=>avatarRig.state(),step:(x,z,seconds)=>{for(let i=0;i<seconds*60;i++)physics(1/60,{x,z});updateCamera(1,true);return qaState();},destinations:()=>defaultDestinations.map(([name,id])=>({name,id,point:env.safePoint(env.mapData.pois.find(p=>p.id===id))})),start:()=>{started=true;running=true;$('welcome').hidden=true;},map:()=>env.mapData,buildings:()=>env.structures,inspect:(position,target,capture=false)=>{if(position){camera.position.set(...position);camera.lookAt(...target);}const visible=avatar.visible;if(barInterior?.musOpen())avatar.visible=false;renderer.render(scene,camera);avatar.visible=visible;renderer.getContext().finish();return capture?canvas.toDataURL('image/jpeg',.9):qaState();}};
 if(window.__ventrosa)Object.assign(window.__ventrosa,{inspectNiva:sharedNiva.inspect,auditRoads:sharedNiva.audit,car:sharedNiva.state,testDrive:sharedNiva.testLeg,vehicles:()=>cars.map(c=>({id:c.id,...c.state()})),baker:baker.state,residents:()=>villagers.state(),terrace:terraceVisitor.state,animals:()=>({sheep:sheep.state(),dog:barDog.state(),wildlife:activities.state().animals}),churchGate:env.churchGate?.state,gardenGate:env.churchGardenGate?.state,setWeather:environment.set,musPoint:barInterior.musPoint,musStatus:barInterior.musStatus,qaPosition:(x,z)=>{
  const y=env.ground(x,z);movePlayer({x,y,z});return {x,y,z};
 },collisionProbe:(from,to)=>{
  const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2],d=Math.hypot(dx,dy,dz);
  const ray=new env.RAPIER.Ray({x:from[0],y:from[1],z:from[2]},{x:dx/d,y:dy/d,z:dz/d});
  const hit=env.world.castRay(ray,d,true,undefined,undefined,collider);
  return hit?{distance:hit.timeOfImpact,shape:hit.collider.shapeType(),terrain:env.terrainColliders.has(hit.collider.handle)}:null;
 }});

 }catch(e){console.error(e);$('loading').hidden=true;$('error').hidden=false;$('error-detail').textContent=e.message;$('enter').disabled=true;}

}

function setupReviewUI(){
 const ui=document.createElement('aside');ui.id='review-toolbar';ui.innerHTML='<label>Vista de revisión <select id="review-view"></select></label> <button id="review-save">Guardar imagen</button><output id="review-stats"></output>';document.body.append(ui);
 const select=ui.querySelector('select');for(const key of Object.keys(REVIEW_VIEWS)){const option=document.createElement('option');option.value=key;option.textContent=key;select.append(option);}select.value=new URLSearchParams(location.search).get('review');select.addEventListener('change',()=>{reviewView=REVIEW_VIEWS[select.value];if(reviewView.hour!==undefined)environment.set({hour:reviewView.hour,weather:reviewView.weather||'clear',cycle:false});teleport(reviewView.spawn);});
 ui.querySelector('button').addEventListener('click',async()=>{renderer.render(scene,camera);try{const reply=await fetch('http://127.0.0.1:8768/capture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'28-'+select.value,image:canvas.toDataURL('image/png'),state:qaState()})});if(!reply.ok)throw Error('capture service');ui.querySelector('button').textContent='Imagen guardada';}catch{const link=document.createElement('a');link.download='ventrosa-28-'+select.value+'.png';link.href=canvas.toDataURL('image/png');link.click();}});

 const output=ui.querySelector('output');setInterval(()=>{output.textContent=renderer.info.render.triangles+' triángulos · '+renderer.info.render.calls+' dibujos · '+Math.round(fps)+' FPS';},1000);
}

function frameTiming(){const a=Array.from(frameSamples.slice(0,sampleCount)).sort((a,b)=>a-b);return{samples:a.length,meanMs:a.length?a.reduce((s,v)=>s+v,0)/a.length:null,p95Ms:a.length?a[Math.min(a.length-1,Math.floor(a.length*.95))]:null};}
function qaState(){if(!body)return {ready:false};const p=body.translation();return {ready,started,running,position:{x:p.x,y:p.y-playerCenter,z:p.z},ground:env.ground(p.x,p.z),grounded,camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,fov:camera.fov,scoped:scopeActive},stats:env.stats,fps:Math.round(fps),pixelRatio:renderer.getPixelRatio(),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,zone:lastZone,blocked:env.blocked(p.x,p.z,0),bicycle:bike?.state(),avatar:avatarRig?.state(),frameTiming:frameTiming(),environment:environment?.state(),fire:activities?.state()?.fire};}

function teleport(id){
 drone?.stop();
 clearScope();
 maestro?.leave(false);
 cal5?.leave(false);
 barInterior?.leave(false);
 if(niva?.driving()){if(niva===sharedNiva)multiplayer?.release(niva.state());niva.finish();avatar.visible=true;}
 if(bike?.riding()){const old=body.translation();bike.park({x:old.x,y:old.y-playerCenter,z:old.z});}

 const p=env.mapData.pois.find(p=>p.id===id)||env.mapData.pois.find(p=>p.id==='way/985862469');let s=id==='ref/bar-door'?{x:p.x,y:env.ground(p.x,p.z),z:p.z}:id==='ref/santiago'?villagers?.approachPoint()||env.safePoint(p):env.safePoint(p);
 if(id===MAESTRO_POI)s=env.safePoint(p);
 const vehicle=cars?.find(car=>car.id===id);if(vehicle)s=vehicle.exit()||s;
 if(id==='ref/cal5-interior')s=cal5.outside;

 body.setTranslation({x:s.x,y:s.y+playerCenter+.12,z:s.z},true);body.setNextKinematicTranslation({x:s.x,y:s.y+playerCenter+.12,z:s.z});velocityY=0;keys.clear();

 // Look towards the landmark while staying on a verified street axis.

 if(Math.hypot(p.x-s.x,p.z-s.z)>2)yaw=Math.atan2(-(p.x-s.x),-(p.z-s.z));else yaw=-.28;

 if(id==='way/985862469')yaw=-.25;
 if(id===MAESTRO_POI)yaw=p.heading;
 if(id==='ref/hunting')yaw=Math.PI;
 const churchRoute=id==='ref/church-approach'?CHURCH_PATH:id==='ref/church-wall'?CHURCH_WALL_PATH:null;
 if(churchRoute)yaw=Math.atan2(churchRoute[0][0]-churchRoute[1][0],churchRoute[0][1]-churchRoute[1][1]);
 if(VALLE_DESTINATIONS.some(v=>v.id===id))yaw=p.yaw;

 avatar.rotation.y=yaw+Math.PI;pitch=.23;distance=5.8;env.world.step();syncAvatar();avatarRig?.resetTransition();avatarRig?.update(0,0,0,activities?.pose());updateCamera(1,true);drawMap();

 activities?.update(0,{x:s.x,y:s.y,z:s.z},running&&started);

 $('map-panel').hidden=true;if(started)toast(p.name);return s;

}

function restoreStory(){
 const {position:stored,stage}=progress.state();
 const checkpoint=practice?.anchor?missionSpawn(env,practice.anchor):null;
 const start=checkpoint??(stage==='arrival'?villageEntryPoint(env.mapData,VILLAGE_SIGN_DISTANCE+STORY_ENTRANCE_LENGTH,1.25)??STORY_START:STORY_START);
 const p=validPosition(stored)&&!env.blocked(stored.x,stored.z,.35)?stored:start;
 movePlayer({x:p.x,z:p.z,y:env.ground(p.x,p.z)});
 avatar.rotation.y=p===start?start.heading:STORY_START.heading;yaw=avatar.rotation.y-Math.PI;pitch=.23;distance=5.8;updateCamera(1,true);
}
function bikeSavePoint(p){
 const heading=bike.heading();
 for(const side of [-1,1]){
  const x=p.x+Math.cos(heading)*.86*side,z=p.z-Math.sin(heading)*.86*side,y=env.ground(x,z);
  if(!env.blocked(x,z,.4)&&Math.abs(y-(p.y-playerCenter))<.55)return{x,y,z};
 }
 return STORY_START;
}
function saveSession(showMessage=false){if(progress){if(!ready||!started)return false;const p=body.translation(),point=maestro?.savePoint()??cal5?.savePoint()??barInterior?.savePoint()??(niva.driving()?niva.exit()??STORY_START:bike.riding()?bikeSavePoint(p):p),ok=progress.saveAt({x:point.x,y:point.y,z:point.z},progress.hasBike()?bike.state():undefined,progress.hasNiva()?sharedNiva.state():undefined);if(showMessage)toast(ok?'Historia guardada.':'No se pudo guardar en este navegador.');return ok;}if(!ready||!started||plazaPreview||reviewView||new URLSearchParams(location.search).has('qa')||niva?.driving())return false;environment?.persist();const p=body.translation(),out=maestro?.savePoint()??cal5?.savePoint()??barInterior?.savePoint(),ok=storeSession({player:{x:out?.x??p.x,y:out?.y??p.y-playerCenter,z:out?.z??p.z,yaw:out?.yaw??yaw,pitch,distance:out?.distance??distance,heading:out?.heading??avatar.rotation.y,riding:bike.riding()},bicycle:bike.state(),world:activities.worldSnapshot()});if(showMessage)toast(ok?'Paseo guardado en este navegador.':'No se ha podido guardar en este navegador.');return ok;}
function restoreSession(){const s=loadSession();if(!s)return;activities.restoreWorld(s.world,{savedAt:s.savedAt,player:s.player});bike.restore(s.bicycle);let p=s.player;if(!validPosition(p)||env.blocked(p.x,p.z,.36))return;let x=p.x,z=p.z,base=env.ground(x,z),y=Number.isFinite(p.y)?Math.max(base,Math.min(base+.7,p.y)):base;if(p.riding){const on=bike.mount({x,y,z});if(on){x=on.x;y=on.y;z=on.z;}}body.setTranslation({x,y:y+playerCenter+.07,z},true);body.setNextKinematicTranslation({x,y:y+playerCenter+.07,z});yaw=Number.isFinite(p.yaw)?p.yaw:-.25;pitch=Number.isFinite(p.pitch)?THREE.MathUtils.clamp(p.pitch,-.15,1.1):.23;distance=Number.isFinite(p.distance)?THREE.MathUtils.clamp(p.distance,2.3,11):5.8;avatar.rotation.y=bike.riding()?bike.heading():Number.isFinite(p.heading)?p.heading:yaw+Math.PI;env.world.step();syncAvatar();avatarRig.resetTransition();avatarRig.update(0,0,0,bike.riding()?bike.pose():activities.pose());updateCamera(1,true);toast('Paseo recuperado · R vuelve a la Revilla.');}
addEventListener('pagehide',()=>saveSession());document.addEventListener('visibilitychange',()=>{if(document.hidden)saveSession();});
function supplyContext(){const p=body.translation(),feet={x:p.x,y:p.y-playerCenter,z:p.z};return{nearBike:bike.riding()?Math.abs(bike.state().speed)<.3:bike.near(feet),nearStock:supplies?.nearStock(feet)||false,nearFire:activities.nearFire()};}
function movePlayer(point){
 const translation={x:point.x,y:point.y+playerCenter+.08,z:point.z};
 body.setTranslation(translation,true);body.setNextKinematicTranslation(translation);velocityY=0;env.world.step();syncAvatar();
}
function unlockStoryNiva(saved){
 const point=validPosition(saved)&&Number.isFinite(saved.heading)&&!env.blocked(saved.x,saved.z,.65)?saved:STORY_NIVA;
 sharedNiva.show(point);
 env.mapData.pois.push({id:'ref/niva',name:'Lada Niva · plaza del bar',...sharedNiva.state()});
}
function nearbyCar(feet){
 let closest=null,best=Infinity;
 for(const car of cars){
  if(progress&&(car!==sharedNiva||!progress.hasNiva())||!car.near(feet))continue;
  const {x,z}=car.state(),distance=(x-feet.x)**2+(z-feet.z)**2;
  if(distance<best){closest=car;best=distance;}
 }
 return closest;
}
function enterNiva(car){
 niva=car;
 activities.cancel();activities.equip('walk');keys.clear();mouseHeld=false;
 const point=niva.mount();avatar.visible=false;avatar.rotation.y=point.heading;movePlayer(point);yaw=point.heading+Math.PI;pitch=.34;distance=7.4;
 toast(touch?'Joystick para conducir · Mantén Freno para parar':'W/S avanzar y frenar · A/D girar · Shift reductora · X mirar atrás · E bajar');
}
function leaveNiva(forced=false){
 if(!forced&&Math.abs(niva.state().speed)>1){toast('Frena antes de bajar.');return false;}
 const exit=niva.exit();if(!exit){if(!forced)toast('Deja espacio a un lado para bajar.');return false;}
 multiplayer?.release(niva.state());niva.finish();avatar.visible=true;avatar.rotation.y=exit.heading;movePlayer(exit);
 avatarRig.resetTransition();avatarRig.update(0,0,walkPhase,{mode:'walk',grounded:true});keys.clear();distance=5.8;pitch=.23;return true;
}
function aimShot(){
 if(!started||!running||!activities?.aiming()||niva.driving()||bike.riding()||barInterior.inside()||cal5.inside()||maestro.inside())return;
 updateCamera(0);
 const p=body.translation();
 return activities.shoot({x:p.x,y:p.y-playerCenter,z:p.z},scopeActive);
}
function interact(fromTouch=false){
 if(drone?.flying())return drone.interact();
 if(wantsScope()&&!fromTouch)return aimShot();
 const previousAvatarPosition=avatar?.position.clone(),previousAvatarYaw=avatar?.rotation.y;
 if(!bike)return activities?.action();const p=body.translation(),feet={x:p.x,y:p.y-playerCenter,z:p.z};
 if(niva.driving()){leaveNiva();return;}
 if(!bike.riding()&&!barInterior.inside()&&!cal5.inside()&&!maestro.inside()){
  if(drone?.interact())return;
  if(!progress&&nearPool(feet)&&finale?.pool())return;
 }
 if(progress&&!bike.riding()&&!barInterior.inside()&&!cal5.inside()&&!maestro.inside()&&story.interact())return;
 if(!bike.riding()&&!barInterior.inside()&&!cal5.inside()&&!maestro.inside()&&baker.interact())return;
 if(!bike.riding()&&!barInterior.inside()&&!cal5.inside()&&(maestro.interact(feet)||maestro.inside()))return;
 if(!bike.riding()&&!barInterior.inside()&&!cal5.inside()&&env.churchGates.some(gate=>gate.toggle(feet))){
  activities.cancel();keys.delete('KeyE');
  return;
 }
 if(!bike.riding()&&!barInterior.inside()&&(cal5.interact()||cal5.inside()))return;
 if(!progress&&!bike.riding()&&!barInterior.inside()&&javier?.nearOwner(feet)){toast('Chino · ¡Buenas! Estoy dando una vuelta con el perro.');return;}
 if((!progress||progress.musOpen())&&!bike.riding()&&!barInterior.inside()&&javier?.nearDog(feet)){toast('El perro del Chino mueve la cola.');return;}
 const car=!bike.riding()&&!barInterior.inside()&&!bike.near(feet)&&nearbyCar(feet);
 if(car){
  if(car.driver()){toast('El Niva está ocupado.');return;}
  if(car===sharedNiva&&multiplayer.active()){nivaRequested=multiplayer.take();if(!nivaRequested)toast('Esperando conexión con la sala.');}else enterNiva(car);
  return;
 }
 if(!bike.riding()&&barInterior?.interact())return;
 if(!bike.riding()&&!bike.near(feet)&&villagers?.interact())return;
 if(!bike.riding()&&activities.currentMode()==='walk'&&barDog?.greet(feet)){toast('El perro mueve la cola.');return;}
 if(bike.riding()){
  const off=bike.dismount(feet);if(!off){toast('Busca un rellano más ancho para bajarte.');return;}
  body.setTranslation({x:off.x,y:off.y+playerCenter+.08,z:off.z},true);body.setNextKinematicTranslation({x:off.x,y:off.y+playerCenter+.08,z:off.z});velocityY=0;toast('Bici aparcada aquí. E para volver a montar.');
 }else if((!progress||progress.hasBike())&&bike.near(feet)){
  const on=bike.mount(feet);if(!on)return;activities.cancel();activities.equip('walk');keys.delete('KeyE');body.setTranslation({x:on.x,y:on.y+playerCenter+.08,z:on.z},true);body.setNextKinematicTranslation({x:on.x,y:on.y+playerCenter+.08,z:on.z});yaw=on.heading+Math.PI;avatar.rotation.y=on.heading;velocityY=0;toast(touch?'Bici · Joystick para pedalear y girar · Mantén Freno para parar':'Bici: W pedalear, S frenar, A/D girar, E bajarse.');
 }else return activities.action({allowPrimary:!fromTouch});
 env.world.step();syncAvatar();
 if(bike.riding())avatar.position.y=bike.root.position.y;
 else bike.update(0,avatar.position,false);
 if(previousAvatarPosition)avatarRig?.transition(previousAvatarPosition,bike.riding()?'mount':'dismount',previousAvatarYaw);
 avatarRig?.update(0,0,walkPhase,bike.riding()?bike.pose():activities?.pose());
}

function axisInput(positive,positiveArrow,negative,negativeArrow,touchValue=0){
 const keyboard=Number(keys.has(positive)||keys.has(positiveArrow))-Number(keys.has(negative)||keys.has(negativeArrow));
 return keyboard||touchValue;
}
function nearPool(feet){
 return Math.hypot(feet.x-POOL_COUNTER.x,feet.z-POOL_COUNTER.z)<2.5
  &&Math.abs(feet.y-env.ground(POOL_COUNTER.x,POOL_COUNTER.z))<1.75;
}
function physics(dt,override){

 const old=body.translation();let dx=0,dz=0;
 const feetAtGate={x:old.x,y:old.y-playerCenter,z:old.z};
 const forwardInput=axisInput('KeyW','ArrowUp','KeyS','ArrowDown',touch?.movement.forward);
 const rightInput=axisInput('KeyD','ArrowRight','KeyA','ArrowLeft',touch?.movement.x);
 const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')||touch?.fast();
 const brakeKey=keys.has('Space'),touchBrake=touch?.braking();
 if(touch&&Math.abs(touch.movement.x)+Math.abs(touch.movement.forward)>.12&&barInterior.sitting())barInterior.stand();
 for(const gate of env.churchGates)gate.update(dt,feetAtGate);
 const gate=env.churchGates.find(gate=>gate.near(feetAtGate));
 const gateHint=$('church-gate-hint'),usable=gate&&running&&started&&!bike?.riding()&&!niva?.driving()&&$('map-panel').hidden&&$('credits').hidden;
 gateHint.hidden=!usable;
 if(usable){
  const state=gate.state(),name=gate===env.churchGardenGate?'verja':'cancela';
  const message=state.open?'E \u00b7 Cerrar la '+name:Math.abs(state.angle)>.01?'Cerrando la '+name+'\u2026':'E \u00b7 Abrir la '+name;
  if(gateHint.textContent!==message)gateHint.textContent=message;
 }
 if(niva?.driving()){
  const drivingFeet={x:old.x,y:old.y-playerCenter,z:old.z};cal5.update(drivingFeet,false,true);photoMode?.updateStation(drivingFeet,false);maestro.update(drivingFeet,false);
  const active=running&&started&&$('map-panel').hidden&&$('credits').hidden;
  const low=keys.has('ShiftLeft')||keys.has('ShiftRight');
  let throttle=0;
  if(active){
   throttle=touchBrake?0:brakeKey&&forwardInput<=0?-1:forwardInput;
   const steer=rightInput;
   yaw+=niva.move(dt,throttle,steer,low,touchBrake);
  }
  const point=niva.state();avatar.rotation.y=point.heading;
  body.setNextKinematicTranslation({x:point.x,y:point.y+playerCenter+.08,z:point.z});env.world.step();syncAvatar();
  ambience?.update(dt,point,{active,yaw,weather:env.atmosphere,fire:activities?.fireState(),sound:activities?.audioEnabled(),inside:'car',vehicle:{speed:point.speed,throttle,low}});
  networkSpeed=0;bikeHUD.hidden=!active;bikeHUD.textContent=niva.name+' · '+Math.round(Math.abs(point.speed)*3.6)+' km/h'+(touch?'':' · X mirar atrás · E bajar');return;
 }

 if(override){dx=override.x;dz=override.z;}

 else if(running&&$('map-panel').hidden&&$('credits').hidden){

  const forward=forwardInput,right=rightInput;

  dx=-Math.sin(yaw)*forward+Math.cos(yaw)*right;dz=-Math.cos(yaw)*forward-Math.sin(yaw)*right;

 }

 const manual=Math.hypot(dx,dz);if(manual>.01)activities?.cancel();const auto=running&&started&&manual<.01?activities?.intent():null;if(auto){dx=auto.x;dz=auto.z;}
 let len=Math.hypot(dx,dz);let speed=auto?auto.speed:fast?5.7*(activities?.speedFactor()||1):3.0;

 if(len>1){dx/=len;dz/=len;}

 if(grounded&&velocityY<0)velocityY=-.6;velocityY=Math.max(-24,velocityY-18*dt);

 const translation={x:dx*speed*dt,y:velocityY*dt,z:dz*speed*dt};
 if(bike?.riding()){
  const on=running&&started&&$('map-panel').hidden&&$('credits').hidden,forward=brakeKey&&forwardInput<=0?-1:forwardInput,steer=rightInput,motion=bike.drive(on?dt:0,{forward,steer,fast,braking:touchBrake},{x:old.x,y:old.y-playerCenter,z:old.z});
  translation.x=motion.x;translation.z=motion.z;speed=Math.abs(motion.speed);yaw+=motion.turn;avatar.rotation.y=bike.heading();
 }

 const seatMotion=barInterior.motion(dt,{x:old.x,y:old.y-playerCenter,z:old.z},avatar.rotation.y,running&&started&&$('map-panel').hidden&&$('credits').hidden);
 if(seatMotion){translation.x=seatMotion.x-old.x;translation.z=seatMotion.z-old.z;translation.y=seatMotion.y+playerCenter+.025-old.y;velocityY=0;dx=dz=len=0;speed=0;}
 const nextX=old.x+translation.x,nextZ=old.z+translation.z;

 if(nextX<-325||nextX>425)translation.x=0;if(nextZ<-425||nextZ>325)translation.z=0;

 controller.computeColliderMovement(collider,translation,undefined,undefined,roomCollider());const corrected=controller.computedMovement();

 body.setNextKinematicTranslation({x:old.x+corrected.x,y:old.y+corrected.y,z:old.z+corrected.z});env.world.step();grounded=controller.computedGrounded();

 totalWalk+=Math.hypot(corrected.x,corrected.z);if(totalWalk>12)$('control-hint').classList.add('quiet');

 const p=body.translation();if(!Number.isFinite(p.y)||p.y<playerGround(p.x,p.z)-5){if(progress)restoreStory();else teleport('way/985862469');}
 networkSpeed=Math.min(9,Math.hypot(corrected.x,corrected.z)/dt);

 if(len>.01&&!bike?.riding()){
  const target=Math.atan2(dx,dz),d=THREE.MathUtils.euclideanModulo(target-avatar.rotation.y+Math.PI,Math.PI*2)-Math.PI;
  avatar.rotation.y+=d*Math.min(1,dt*13);
  walkPhase=advanceGait(walkPhase,Math.hypot(corrected.x,corrected.z),networkSpeed);
 }

 const amplitude=len>.01?.60:0;

 if(!bike.riding()){if(activities?.aiming())avatar.rotation.y=yaw+Math.PI;else{const facing=activities?.facing();if(facing!==null&&facing!==undefined)avatar.rotation.y=facing;}}
 if(seatMotion)avatar.rotation.y=seatMotion.heading;
 syncAvatar();avatar.updateMatrixWorld(true);const at=body.translation(),active=running&&started&&$('map-panel').hidden&&$('credits').hidden;activities?.setHeld(active&&(keys.has('KeyE')||mouseHeld||touch?.held()));activities?.setAimPitch(pitch-.12);activities?.setScoped(wantsScope());activities?.update(dt,{x:at.x,y:at.y-playerCenter,z:at.z},active,len>.01?speed:0);
 const feet={x:at.x,y:at.y-playerCenter,z:at.z};story?.update(feet,active&&!bike.riding()&&!cal5.inside()&&!maestro.inside(),barInterior.inside());photoMode?.updateStation(feet,active&&!bike.riding()&&!maestro.inside()&&!barInterior.inside()&&!cal5.inside());maestro.update(feet,active&&!bike.riding()&&!barInterior.inside()&&!cal5.inside());bike?.update(dt,feet,active,corrected.x*Math.sin(bike.heading())+corrected.z*Math.cos(bike.heading()));
 if(bike.riding())avatar.position.y=bike.root.position.y;
 ambience?.update(dt,feet,{active,yaw,weather:env.atmosphere,fire:activities?.fireState(),sound:activities?.audioEnabled(),inside:barInterior.inside()?'bar':cal5.inside()||maestro.inside()?'house':null});
 avatarRig?.update(active?dt:0,bike?.riding()?0:Math.hypot(corrected.x,corrected.z)/Math.max(dt,.001),walkPhase,bike?.riding()?bike.pose():barInterior.pose()||{...activities?.pose(),grounded});
 snowFootprints?.step(dt,avatarRig,{active:active&&!barInterior.inside()&&!cal5.inside()&&!maestro.inside(),grounded,riding:bike.riding(),moved:Math.hypot(corrected.x,corrected.z),snow:env.atmosphere,heading:avatar.rotation.y});
 bicycleTracks?.step(bike,env.atmosphere||{},active,barInterior.inside());
 cal5.update(feet,active,bike.riding());
 if(bikeHUD){const nearNiva=!cal5.inside()&&!barInterior.inside()&&!bike.riding()&&!bike.near(feet)&&nearbyCar(feet);const nearBike=(!progress||progress.hasBike())&&bike.near(feet);bikeHUD.hidden=!active||cal5.inside()||barInterior.inside()||(!bike.riding()&&!nearBike&&!nearNiva);bikeHUD.textContent=nearNiva?(nearNiva.driver()?'Niva ocupado':'E · Conducir '+nearNiva.name):bike.riding()?'Bici · '+Math.round(speed*3.6)+' km/h'+(touch?'':' · W pedalear · S frenar · A/D girar · E bajarse'):'E · Montar en bici';}

}

function syncAvatar(){const p=body.translation();avatar.position.set(p.x,p.y-playerCenter,p.z);}

function cameraLimit(from,to){

 const dir=to.clone().sub(from),length=dir.length();if(length<.01)return to;

 dir.divideScalar(length);const ray=new env.RAPIER.Ray(from,dir);

 const hit=env.world.castRay(ray,length+.12,true,undefined,undefined,collider,undefined,roomCollider());

 const usable=hit?Math.max(cal5?.inside()?.08:.42,hit.timeOfImpact-(cal5?.inside()?.28:.22)):length;

 return from.clone().addScaledVector(dir,Math.min(length,usable));

}

const scopeOverlay=document.createElement('div'),scopeDirection=new THREE.Vector3();
scopeOverlay.id='hunting-scope';scopeOverlay.hidden=true;scopeOverlay.setAttribute('aria-hidden','true');
scopeOverlay.innerHTML='<span class="scope-rim"><i class="scope-line scope-horizontal"></i><i class="scope-line scope-vertical"></i><i class="scope-dot"></i></span>';
document.body.append(scopeOverlay);
let scopeHeld=false,scopeToggled=false,scopeActive=false;
function wantsScope(){
 return Boolean(started&&running&&activities?.aiming()&&(scopeHeld||scopeToggled)&&!bike?.riding()&&!niva?.driving()&&!cal5?.inside()&&!barInterior?.inside());
}
function clearScope(){scopeHeld=false;scopeToggled=false;}
function updateScopeCamera(dt,snap){
 const scoped=wantsScope(),changed=scopeActive!==scoped;scopeActive=scoped;activities?.setScoped(scoped);scopeOverlay.hidden=!scoped||photoMode?.active();
 const fov=scoped?29:62,weight=snap?1:1-Math.exp(-dt*17);
 if(Math.abs(camera.fov-fov)>.025){camera.fov=THREE.MathUtils.lerp(camera.fov,fov,weight);camera.updateProjectionMatrix();}
 return changed;
}

let cameraClose=false;
function updateCamera(dt,snap=false){
 if(barInterior?.musOpen()){barInterior.musCamera(camera);return;}
 const scopeChanged=updateScopeCamera(dt,snap);

 if(niva?.driving()){nivaCamera.update(niva.state(),yaw,pitch,distance,dt,snap,keys.has('KeyX'));return;}
 nivaCamera?.reset();
 if(!body)return;const p=body.translation();focus.set(p.x,(bike?.riding()?bike.root.position.y:p.y-playerCenter)+(barInterior.inside()?barInterior.cameraFocus():1.48),p.z);

 if(activities?.aiming()){

  const a=pitch-.12;
  const dir=scopeDirection.set(-Math.sin(yaw)*Math.cos(a),-Math.sin(a),-Math.cos(yaw)*Math.cos(a));
  if(scopeActive){
   focus.y=p.y-playerCenter+1.62;
   camera.position.copy(focus);
   const kick=activities.cameraKick();
   ideal.copy(dir);ideal.y+=kick;
   camera.lookAt(desiredCamera.copy(focus).add(ideal));
   return;
  }
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  ideal.copy(focus).addScaledVector(dir,-2.85).addScaledVector(right,.80);
  ideal.y=Math.max(ideal.y,playerGround(ideal.x,ideal.z)+.35);
  desiredCamera.copy(cameraLimit(focus,ideal));
  if(snap||scopeChanged)camera.position.copy(desiredCamera);else camera.position.lerp(desiredCamera,1-Math.exp(-dt*16));
  camera.position.copy(cameraLimit(focus,camera.position));camera.lookAt(focus.clone().addScaledVector(dir,25));avatarRig.setFade(false);return;

 }

 if(activities?.working()||activities?.intent()){const a=activities.facing();if(a!==null){const forward=new THREE.Vector3(Math.sin(a),0,Math.cos(a)),right=new THREE.Vector3(-Math.cos(a),0,Math.sin(a));focus.y=p.y-playerCenter+1.13;ideal.copy(focus).addScaledVector(forward,-3.2).addScaledVector(right,2.0);ideal.y+=.95;ideal.y=Math.max(ideal.y,playerGround(ideal.x,ideal.z)+.4);desiredCamera.copy(cameraLimit(focus,ideal));if(snap)camera.position.copy(desiredCamera);else camera.position.lerp(desiredCamera,1-Math.exp(-dt*10));camera.lookAt(focus.clone().addScaledVector(forward,.65));return;}}

 const viewDistance=(cal5.inside()||maestro.inside())?Math.min(2.6,distance):barInterior.inside()?Math.min(3.1,distance)*(1-barInterior.seatBlend()*.08):distance;
 ideal.set(Math.sin(yaw)*Math.cos(pitch)*viewDistance,Math.sin(pitch)*viewDistance,Math.cos(yaw)*Math.cos(pitch)*viewDistance).add(focus);

 if(['wood','saw'].includes(activities?.currentMode())){const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));ideal.addScaledVector(right,.85);}
 ideal.y=Math.max(ideal.y,playerGround(ideal.x,ideal.z)+.35);

 desiredCamera.copy(cameraLimit(focus,ideal));if(snap||scopeChanged)camera.position.copy(desiredCamera);else camera.position.lerp(desiredCamera,1-Math.exp(-dt*(bike?.riding()?7.5:10)));

 camera.position.copy(cameraLimit(focus,camera.position));camera.lookAt(focus);

 cameraClose=!bike?.riding()&&camera.position.distanceTo(focus)<(cameraClose?1.45:1.10);
 avatarRig.setFade(cameraClose);

}

let lastTime=0,lightCounter=0;

function frame(time){
 if(document.hidden)return;
 const rawDt=lastTime?(time-lastTime)/1000:1/60;
 lastTime=time;
 const mus=barInterior.musOpen();
 if(touch){
  const driving=niva.driving(),riding=bike.riding(),indoors=barInterior.inside()||cal5.inside()||maestro.inside();
  const flying=drone?.flying();
  touch.update({visible:started&&running&&!mus&&!reviewView,driving:driving||riding,aiming:!flying&&!driving&&!riding&&!indoors&&activities.aiming(),scope:wantsScope(),actionLabel:flying?'Volver':driving||riding?'Bajar':barInterior.sitting()?'Levantar':'Acción'});
 }
 if(mus){
  // The card game owns its camera and lights. Exterior simulation stays paused.
  const elapsed=lastMusFrame===null?1/30:(time-lastMusFrame)/1000;
  if(elapsed<.031)return;
  if(lastMusFrame===null){
   renderer.setPixelRatio(Math.min(pixelLimit(true),renderer.getPixelRatio()));
   ambience.update(0,avatar.position,{active:false});
  }
  lastMusFrame=time;
  multiplayer.update(time,elapsed);
  barInterior.musAnimate(Math.min(.25,elapsed));
  barInterior.musCamera(camera);
  updateShadows(time,true);
  camera.layers.set(1);
  renderer.render(scene,camera);
  camera.layers.set(0);
  return;
 }
 if(lastMusFrame!==null){
  lastMusFrame=null;lastShadow=-Infinity;resetFrameBudget();
  renderer.setPixelRatio(pixelLimit()*graphicsLevel);
 }

 const photoCamera=photoMode.view();
 const active=running&&started;
 const flying=drone?.flying();
 const idle=!active&&!photoCamera;
 if(idle&&time-lastIdleFrame<(finale?.serving()||storySpeaker||drone?.isDialogOpen()?30:95))return;
 const dt=idle?Math.min(.12,(time-lastIdleFrame)/1000):Math.min(.09,Math.max(.001,rawDt));
 lastIdleFrame=time;
 if(!active){ambience.update(dt,avatar.position,{active:false});story?.update(avatar.position,false);}
 if(storySpeaker===storyId&&!bike.riding()&&!niva.driving()){
  syncAvatar();
  avatarRig.update(dt,0,walkPhase,{...(barInterior.pose()||{mode:'walk',grounded:true}),talking:true});
 }
 if(active)fps=THREE.MathUtils.lerp(fps,1/Math.max(.001,rawDt),.035);
 tuneGraphics(rawDt);
 sharedNiva.update(dt);
 if(!photoCamera){
  if(active&&!flying){
   accumulator+=dt;
   let loops=0;
   while(accumulator>=1/60&&loops++<5){physics(1/60);accumulator-=1/60;}
   accumulator=Math.min(accumulator,1/60);
  }else accumulator=0;
  if(!flying)updateCamera(dt);
 }
 multiplayer.update(time,dt);

 if(active&&time-lastSessionSave>8000){lastSessionSave=time;saveSession();}
 if(time-lastMap>180){lastMap=time;drawMap();updateZone();}

 if(photoMode.active())scopeOverlay.hidden=true;
 if(reviewView){camera.position.set(...reviewView.camera);camera.lookAt(...reviewView.target);}

 const poolView=poolBar?.update(dt,camera.aspect);
 const indoors=barInterior.inside()||cal5.inside()||maestro.inside();
 const onFoot=active&&!indoors&&!bike.riding()&&!niva.driving()&&!photoCamera&&!reviewView;
 if(flying)story?.update(avatar.position,active,true);
 const droneView=drone?.update(dt,avatar.position,onFoot,{
  touch:!!touch,
  heading:avatar.rotation.y,
  forward:axisInput('KeyW','ArrowUp','KeyS','ArrowDown',touch?.movement.forward),
  right:axisInput('KeyD','ArrowRight','KeyA','ArrowLeft',touch?.movement.x),
  vertical:Number(keys.has('Space'))-Number(keys.has('KeyQ')),
  fast:keys.has('ShiftLeft')||keys.has('ShiftRight')||touch?.fast(),
 },camera.aspect);
 if(poolPrompt)poolPrompt.hidden=!(onFoot&&!flying&&nearPool(avatar.position));
 const renderCamera=poolView||droneView||photoCamera||camera;
 const point=droneView||photoCamera?renderCamera.position:body.translation();
 const residentViewer=droneView?point:avatar.position;
 const playerInVehicle=bike.riding()||niva.driving();
 const detailed=quality==='alta'||quality==='auto'&&graphicsLevel>.64;
 distanceDetails.update(dt,renderCamera.position,detailed);
 environment.update(dt,renderCamera,point,active);
 if(flying&&active)ambience.update(dt,point,{yaw:drone.mapYaw(),weather:env.atmosphere,fire:activities.fireState(),sound:activities.audioEnabled()});
 baker.update(env.atmosphere,dt,avatar.position,onFoot&&!flying,residentViewer,active&&Boolean(droneView));
 const weather=env.atmosphere;
 seasonDetails.update(dt,weather,point,active);
 landmarkLight.update(dt,weather,point);
 const plants=detailed&&weather.snowCover<.55;
 if(detailVegetationEnabled!==plants){
  detailVegetationEnabled=plants;
  for(const object of detailPlants)object.visible=plants;
 }
 contactShade.update(avatar.position,playerGround,bike.riding());
 weatherFinish.update(dt,weather,point,active);
 sheep.update(dt,active,point,at=>ambience.bleat(at,point,yaw));
 barDog.update(dt,active&&!barInterior.inside(),avatar.position,residentViewer);
 javier?.update(dt,point,active,storySpeaker);
 $('dog-hint').hidden=!active||flying||indoors||bike.riding()||niva.driving()||activities.currentMode()!=='walk'||!barDog.near(avatar.position);
 bicycleTracks.update(dt,weather,active);
 winterVegetation.update(weather,point,dt);
 winterOutfit.update(dt,weather,active,indoors);
 barInterior.update(dt,avatar.position,active,playerInVehicle||flying,avatar.rotation.y,storySpeaker,residentViewer);
 snowFootprints.update(dt,weather,active);
 terraceVisitor.update(dt,avatar.position,{active,weather,indoors,viewer:residentViewer,onCup:at=>ambience.cup(at,avatar.position,yaw)});
 villagers.update(dt,avatar.position,{active,night:weather.night,bike:playerInVehicle||flying,indoors,speaker:storySpeaker,viewer:residentViewer});
 supplies.update(active&&!flying&&!story?.isOpen()&&!finale?.isOpen());
 updateShadows(time,false);
 if(!photoMode.render()){
  const visible=avatar.visible;
  if(scopeActive||poolView)avatar.visible=false;
  renderer.render(scene,poolView||droneView||camera);
  if(scopeActive||poolView)avatar.visible=visible;
 }
}

function resize(){
 if(!renderer)return;
 renderer.setPixelRatio(barInterior?.musOpen()?Math.min(pixelLimit(true),pixelLimit()*graphicsLevel):pixelLimit()*graphicsLevel);
 renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
 camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix();drawMap();
}

addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{
 lastTime=0;
 resetFrameBudget();
 if(document.hidden){touch?.reset();if(avatar)ambience?.update(0,avatar.position,{active:false});}
});

function start(){if(!ready)return;ambience?.unlock();started=true;running=true;$('welcome').hidden=true;$('pause').hidden=true;keys.clear();plazaComparison?.show();canvas.focus();if(!finale?.credits()&&!plazaPreview)lockMouse();}

function lockMouse(){if(touch)return;try{const request=canvas.requestPointerLock?.();if(request?.catch)request.catch(()=>{toast('Mantén pulsado el botón del ratón para mirar.');});}catch{toast('Mantén pulsado el botón del ratón para mirar.');}}

function pause(){if(!started||story?.isOpen()||finale?.isOpen())return;touch?.reset();saveSession();running=false;mouseHeld=false;clearScope();activities?.cancel();keys.clear();$('pause').hidden=false;document.exitPointerLock?.();}

$('enter').addEventListener('click',()=>progress?location.assign(modeURL('')):start());$('resume').addEventListener('click',start);$('reset').addEventListener('click',()=>{if(progress)restoreStory();else teleport('way/985862469');start();});

canvas.addEventListener('click',()=>{if(started&&running){if(document.pointerLockElement!==canvas&&!wantsScope())lockMouse();}});

canvas.addEventListener('mousedown',e=>{
 if(touch&&e.sourceCapabilities?.firesTouchEvents)return;
 dragging=true;
 if(!started||!running||drone?.flying()||niva?.driving()||bike?.riding()||barInterior?.inside()||cal5?.inside())return;
 if(e.button===2&&activities.aiming()){scopeHeld=true;scopeToggled=false;updateCamera(0);return;}
 if(e.button===0){
  mouseHeld=true;
  if(activities.aiming())aimShot();else interact();
 }
});
addEventListener('mouseup',e=>{
 if(e.button===2)scopeHeld=false;
 if(e.button===0)mouseHeld=false;
 if(!e.buttons)dragging=false;
});
canvas.addEventListener('pointercancel',()=>{dragging=false;mouseHeld=false;scopeHeld=false;});

canvas.addEventListener('contextmenu',e=>e.preventDefault());

function lookAround(x,y){
 if(drone?.flying()){drone.look(x,y);return;}
 const sensitivity=wantsScope()?.43:1;
 yaw-=x*.0023*sensitivity;
 pitch=THREE.MathUtils.clamp(pitch+y*.0019*sensitivity,-.16,.91);
}
function toggleScope(){
 if(!running||!started||!activities?.aiming()||bike.riding()||niva.driving()||barInterior.inside()||cal5.inside()||maestro.inside())return;
 scopeToggled=!scopeToggled;
 updateCamera(0);
}
addEventListener('mousemove',e=>{
 if(running&&!(touch&&e.sourceCapabilities?.firesTouchEvents)&&(document.pointerLockElement===canvas||dragging||wantsScope()))lookAround(e.movementX,e.movementY);
});

canvas.addEventListener('wheel',e=>{if(running){e.preventDefault();distance=THREE.MathUtils.clamp(distance+e.deltaY*.004,2.5,10);}}, {passive:false});

document.addEventListener('pointerlockchange',()=>{if(started&&!document.pointerLockElement&&running&&$('map-panel').hidden&&$('credits').hidden&&!environmentUI?.isOpen())pause();});

addEventListener('keydown',e=>{
 if(drone?.isDialogOpen()){
  if(e.code==='Escape'){e.preventDefault();drone.closeDialog();}
  return;
 }
 if(baker?.isOpen()){
  if(e.code==='Escape'||e.code==='KeyE'&&!e.repeat){e.preventDefault();baker.close();}
  return;
 }
 if(finale?.isOpen()){if(e.code==='Escape'){e.preventDefault();finale.hide();}return;}
 if(story?.isOpen()){
  if(['KeyE','ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();
   if(!e.repeat){if(e.code==='KeyE')story.next();else story.page(e.code==='ArrowLeft'?-1:1);}
  }
  return;
 }
 if(e.target.matches?.('input,textarea,select'))return;
 if(drone?.flying()&&running){
  if(e.code==='Escape'||e.code==='KeyE'){e.preventDefault();drone.stop();return;}
  if(e.code==='KeyM'&&!e.repeat){drone.stop();toggleMap();return;}
  if(e.code==='KeyF'&&!e.repeat){fullscreen();return;}
  if(/^(Key[WASDQ]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/.test(e.code)){
   e.preventDefault();keys.add(e.code);
  }
  return;
 }
 if(buildingCatalog?.isOpen()||multiplayer?.isOpen()||cal5?.insideDialog())return;
 if(plazaComparison&&started&&e.code==='KeyK'&&!e.repeat&&!e.target.matches?.('input,select')){e.preventDefault();plazaComparison.toggle();return;}
 if(photoMode?.handleKey(e))return;
 if(['KeyP','KeyV'].includes(e.code)&&ready&&!e.repeat){e.preventDefault();photoMode.open(e.code==='KeyV');return;}
 if(e.code==='KeyI'&&started&&!e.repeat){e.preventDefault();$('building-catalog-button').click();return;}
 if(barInterior?.musOpen()){if(e.code==='Escape'){e.preventDefault();barInterior.closeMus();}return;}
 if(e.code==='KeyJ'&&running&&started&&!e.repeat&&barInterior?.openMus()){e.preventDefault();return;}
 if(barInterior?.isDialogOpen()){if(e.code==='Escape'||e.code==='KeyE'){e.preventDefault();barInterior.closeDialog();}return;}
 if(e.code==='KeyC'&&started&&running&&!e.repeat&&barInterior?.inside()){e.preventDefault();barInterior.chat();return;}
 if(e.code==='KeyU'&&started&&!e.repeat){e.preventDefault();winterOutfit?.toggle();return;}
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&running&&barInterior?.sitting())barInterior.stand();
 if(villagers?.isGuideOpen()){if(e.code==='Escape'||e.code==='KeyE'){e.preventDefault();villagers.closeGuide();}return;}
 if(supplies?.isOpen()){if(e.code==='Escape'||e.code==='KeyG'){e.preventDefault();supplies.close();}return;}
 if(e.code==='KeyG'&&started&&!e.repeat&&!environmentUI?.isOpen()){e.preventDefault();supplies.toggle();return;}
 if(environmentUI?.isOpen()){if(e.code==='Escape'||e.code==='KeyL'){e.preventDefault();environmentUI.toggle(false);}return;}
 if(e.code==='KeyL'&&ready&&!e.repeat){e.preventDefault();environmentUI.toggle();return;}

 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&started)e.preventDefault();

 if(e.repeat){keys.add(e.code);return;}

 if(e.code==='Escape'){if(!$('credits').hidden){$('credits').hidden=true;return;}if(!$('map-panel').hidden){toggleMap(false);return;}if(running)pause();return;}
 if(cal5?.inside()&&/^(Digit[1-4]|Key[QBT])$/.test(e.code))return;
 if(e.code==='KeyE'&&running&&niva?.driving()){e.preventDefault();leaveNiva();return;}
 if(niva?.driving()&&e.code==='Space'){keys.add(e.code);return;}
 if(niva?.driving()&&(/^(Digit[1-4]|Key[QBT])$/.test(e.code)))return;

 if(e.code==='KeyZ'&&running&&started&&activities?.aiming()){e.preventDefault();toggleScope();return;}
 if(e.code==='Digit5'&&progress&&running&&started&&!bike?.riding()&&!niva?.driving()&&!barInterior?.inside()&&!cal5?.inside()&&!maestro?.inside()){
  e.preventDefault();drone?.useTool(avatar.position,avatar.rotation.y);return;
 }
 if(e.code==='KeyM'&&started){toggleMap();return;}if(e.code==='KeyR'&&ready&&started&&!progress){teleport('way/985862469');return;}

 if(e.code==='KeyH'&&started){activities.toggleHelp();return;}if(e.code==='KeyF'&&started){fullscreen();return;}

 if(started&&running&&$('map-panel').hidden&&$('credits').hidden){if(['KeyQ','KeyB','KeyT'].includes(e.code)){e.preventDefault();activities.recipe(e.code==='KeyQ'?'cook':e.code==='KeyB'?'fuel':'eat');return;}if(['Digit1','Digit2','Digit3','Digit4'].includes(e.code)){if(barInterior.inside()||maestro.inside())return;if(bike?.riding()){toast('E para bajar de la bici y usar herramientas.');return;}activities.equip(e.code==='Digit1'?'walk':e.code==='Digit2'?'wood':e.code==='Digit3'?'hunt':'saw');return;}if(e.code==='KeyE'||e.code==='Space'){e.preventDefault();keys.add(e.code);if(e.code==='Space'&&bike?.riding())return;interact();return;}}

 keys.add(e.code);

});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{touch?.reset();keys.clear();if(!touch&&started&&running)pause();});

function toggleMap(force){touch?.reset();const open=force??$('map-panel').hidden;$('map-panel').hidden=!open;keys.clear();running=!open&&started;if(open){document.exitPointerLock?.();drawMap();}else if(started){$('pause').hidden=true;canvas.focus();}}

$('map-button').addEventListener('click',()=>toggleMap());$('minimap-button').addEventListener('click',()=>toggleMap());$('close-map').addEventListener('click',()=>toggleMap(false));

$('quality').addEventListener('click',()=>{
 if(!renderer)return;
 quality=quality==='auto'?'baja':quality==='baja'?'alta':'auto';
 try{localStorage.setItem('ventrosa.graphicQuality',quality);}catch{}
 graphicsLevel=1;
 resetFrameBudget();
 renderer.setPixelRatio(pixelLimit());
 lastShadow=-Infinity;
 updateQualityLabel();
});

if(touch){
 const menu=$('touch-menu'),nav=menu.closest('nav');
 function setTouchMenu(open){
  nav.classList.toggle('touch-menu-open',open);
  menu.setAttribute('aria-expanded',String(open));
 }
 menu.onclick=()=>setTouchMenu(!nav.classList.contains('touch-menu-open'));
 nav.addEventListener('click',event=>{if(event.target.closest('button:not(#touch-menu)'))setTouchMenu(false);});
 canvas.addEventListener('pointerdown',()=>setTouchMenu(false));
 if(!document.documentElement.requestFullscreen)$('fullscreen').hidden=true;
}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>toast('Puedes ampliar la ventana del navegador.'));}

$('fullscreen').addEventListener('click',fullscreen);

function openCredits(){$('credits').hidden=false;keys.clear();running=false;document.exitPointerLock?.();$('close-credits').focus();}

$('credits-button').addEventListener('click',openCredits);$('close-credits').addEventListener('click',()=>{$('credits').hidden=true;if(started){$('pause').hidden=false;}else running=false;});

let toastTimer;function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3300);}

function makeDestinations(){
 if(progress){$('destinations').hidden=true;$('reset').hidden=true;return;}
 const byName=new Intl.Collator('es',{numeric:true});
 const destinations=defaultDestinations.map(([label,id])=>[touch&&id==='ref/bar-door'?'Puerta del bar':label,id]).sort(([a],[b])=>byName.compare(a,b));
 for(const [name,id] of destinations){
  const b=document.createElement('button');b.className='destination';b.innerHTML=`<span>${name}</span><span aria-hidden="true">↗</span>`;
  b.addEventListener('click',()=>{teleport(id);if(started){running=true;$('pause').hidden=true;lockMouse();}});
  $('destinations').append(b);
 }
}

function updateZone(){const flying=drone?.flying(),p=flying?drone.position():body.translation();const near=env.mapData.pois.filter(p=>!p.name.includes('Lavadero')).sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];

 const d=Math.hypot(p.x-near.x,p.z-near.z);lastZone=d<60?near.name:'Caminos de Ventrosa';$('zone').textContent=lastZone;$('altitude').textContent=`${Math.round(p.y-(flying?0:playerCenter)+960)} m`;$('heading').style.transform=`rotate(${-(flying?drone.mapYaw():yaw)}rad)`;

}

const lastMiniMap=new THREE.Vector3(Infinity,Infinity,Infinity);
function drawMap(){

 if(!env||!body)return;

 const flying=drone?.flying(),p=flying?drone.position():body.translation();
 const mapYaw=flying?drone.mapYaw():yaw;
 for(const [id,big] of [['mini',false],['large-map',true]]){
  if(big&&$('map-panel').hidden)continue;
  if(!big){
   if(Math.abs(p.x-lastMiniMap.x)+Math.abs(p.z-lastMiniMap.z)<.20&&Math.abs(mapYaw-lastMiniMap.y)<.045)continue;
   lastMiniMap.set(p.x,mapYaw,p.z);
  }
  const c=$(id),size=big?720:240;
  if(c.width!==size||c.height!==size)c.width=c.height=size;
  const q=c.getContext('2d'),span=big?620:125,cx=big?35:p.x,cz=big?-10:p.z,scale=size/span;

  const point=(x,z)=>[(x-cx)*scale+size/2,(z-cz)*scale+size/2];q.fillStyle='#ebe6d7';q.fillRect(0,0,size,size);

  q.strokeStyle='#d9d4c4';q.lineWidth=1;for(let i=0;i<size;i+=size/8){q.beginPath();q.moveTo(i,0);q.lineTo(i,size);q.moveTo(0,i);q.lineTo(size,i);q.stroke();}

  for(const w of env.mapData.water){q.beginPath();w.points.forEach(([x,z],i)=>{const v=point(x,z);i?q.lineTo(...v):q.moveTo(...v);});q.lineWidth=Math.max(2,w.width*scale);q.strokeStyle='#94b7ae';q.stroke();}

  for(const r of env.mapData.roads){q.beginPath();r.points.forEach(([x,y,z],i)=>{const v=point(x,z);i?q.lineTo(...v):q.moveTo(...v);});q.lineWidth=Math.max(1.5,r.width*scale);q.strokeStyle='#fffdf5';q.lineCap='round';q.stroke();}

  q.fillStyle='#b5ad99';q.strokeStyle='#a39b89';q.lineWidth=.5;for(const h of env.structures){q.beginPath();h.ring.forEach(([x,z],i)=>{const v=point(x,z);i?q.lineTo(...v):q.moveTo(...v);});q.closePath();q.fill();q.stroke();}

  q.beginPath();CHURCH_GREEN.forEach(([x,z],i)=>{const v=point(x,z);i?q.lineTo(...v):q.moveTo(...v);});q.closePath();q.fillStyle='#a1b58a';q.fill();q.beginPath();CHURCH_PATH.forEach(([x,z],i)=>{const v=point(x,z);i?q.lineTo(...v):q.moveTo(...v);});q.strokeStyle='#8c7756';q.lineWidth=Math.max(2,2.1*scale);q.stroke();q.beginPath();CHURCH_WALL_PATH.forEach(([x,z],i)=>{const v=point(x,z);i?q.lineTo(...v):q.moveTo(...v);});q.stroke();
  if(big&&progress){
   const {stage,logs,poolAccepted,served,ownsHouse}=progress.state();
   const targets={
    axe:['ref/story-axe'],trees:CUTTABLE_TREES.filter(t=>STORY_TREES.includes(t.id)&&!logs.includes(t.id)).map(t=>'ref/story-'+t.id),
    clock:['way/447732010'],sheep:['ref/sheepfold'],raquel:['ref/story-raquel'],'sheep-return':['ref/story-raquel'],
    rifle:['ref/story-rifle'],hunt:['ref/hunting'],'bar-offer':['ref/story-waitress'],'bar-return':['ref/story-waitress'],
    'dog-offer':['ref/story-javier'],'dog-search':[],'dog-return':['ref/story-javier'],'dog-reunited':['ref/story-javier'],
    'javier-to-bar':['ref/bar-door'],mus:['ref/bar-door'],complete:['ref/niva','ref/santiago'],
   };
   const ids=targets[stage]??['ref/santiago'];
   if(stage==='complete'&&poolAccepted)ids.push('ref/story-pool','ref/story-pool-entry');
   if(stage==='complete'&&served===5&&!ownsHouse)ids.push('ref/cal5-interior');
   if(progress.clockFixed()&&!progress.hasBike())ids.push('ref/story-alvaro');
   if(progress.canSell('raw')&&!progress.hasDrone())ids.push('ref/drone-seller');
   q.font='500 14px system-ui';
   for(const po of env.mapData.pois){
    if(!ids.includes(po.id))continue;
    const anchor=po.id==='ref/santiago'?villagers.santiagoPosition()??po:po,[x,y]=point(anchor.x,anchor.z);
    q.fillStyle='#a46e35';q.beginPath();q.arc(x,y,5,0,7);q.fill();
    q.fillStyle='#274d42';q.fillText(po.name,x+7,y);
   }
  }
  if(big&&!progress){q.font='500 14px system-ui';for(const [name,id]of defaultDestinations){const po=env.mapData.pois.find(v=>v.id===id),v=point(po.x,po.z);q.fillStyle='#a46e35';q.beginPath();q.arc(v[0],v[1],4,0,7);q.fill();q.fillStyle='#274d42';q.fillText(name,v[0]+8,v[1]-7);}}

  const pos=point(p.x,p.z);q.save();q.translate(...pos);q.rotate(-mapYaw);q.fillStyle='#204d43';q.strokeStyle='#fffdf0';q.lineWidth=2;q.beginPath();q.moveTo(0,-11);q.lineTo(7,8);q.lineTo(0,4);q.lineTo(-7,8);q.closePath();q.fill();q.stroke();q.restore();

  q.fillStyle='#36534a';q.font=`600 ${big?16:12}px system-ui`;q.fillText('N',size-23,22);q.fillRect(15,size-20,50*scale,2);q.font=`${big?12:10}px system-ui`;q.fillText('50 m',15,size-27);

 }

}

boot();

