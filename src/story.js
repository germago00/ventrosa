import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox} from './geometry-kit.js';
import {CUTTABLE_TREES} from './game-data.js';
import {STORY_TREES} from './story-progress.mjs';

export const STORY_START={x:-116,z:55.5,heading:.92};
export const SANTIAGO={x:-95,z:72.4};
export const STORY_BIKE={x:-94.5,z:71.1,heading:.92};
export const RAQUEL={x:-10.9,z:137.4};
export const AXE_PICKUP={x:-20.75,z:-8.85};

export function createStory(scene,env,progress,{toggle,notify,equip,restoreForest,sheep,clock,repairClock}){
 const clockPoint=clock?{x:clock.root[0]-.06,y:clock.root[1]+.22,z:clock.root[2]+clock.width/2+2.1}:null;
 const bar=env.mapData.pois.find(p=>p.id==='ref/bar-door');
 const panel=document.createElement('section');
 panel.className='panel-scrim';panel.id='story-dialog';panel.hidden=true;
 panel.innerHTML='<div class="environment-card" role="dialog" aria-modal="true" aria-labelledby="story-title"><h2 id="story-title"></h2><div id="story-lines"></div><button class="primary" type="button"></button></div>';
 const title=panel.querySelector('h2'),lines=panel.querySelector('#story-lines'),next=panel.querySelector('button');
 lines.setAttribute('aria-live','polite');
 const hud=document.createElement('aside');
 hud.id='story-hud';hud.hidden=true;
 const status=document.createElement('strong'),objective=document.createElement('span'),action=document.createElement('button');
 action.type='button';action.hidden=true;action.title='También puedes pulsar E';hud.append(status,objective,action);document.body.append(panel,hud);
 const axe=dynamicObject(new THREE.Mesh(mergeParts([
  partBox([0,0,0],[.045,.67,.042],0x835533,[0,0,.32]),
  partBox([-.105,.25,0],[.24,.14,.065],0x848786,[0,0,.32]),
 ]),new THREE.MeshStandardMaterial({vertexColors:true})),'Hacha de Santiago');
 axe.position.set(AXE_PICKUP.x,env.ground(AXE_PICKUP.x,AXE_PICKUP.z)+.37,AXE_PICKUP.z);
 axe.castShadow=true;scene.add(axe);axe.visible=false;
 const markers=CUTTABLE_TREES.filter(t=>STORY_TREES.includes(t.id)).map(t=>{
  const marker=dynamicObject(new THREE.Mesh(new THREE.RingGeometry(.48,.62,24),new THREE.MeshBasicMaterial({color:0xe9ba60,side:THREE.DoubleSide})),'Árbol del encargo');
  marker.rotation.x=-Math.PI/2;
  marker.position.set(t.x,env.ground(t.x,t.z)+.075,t.z);
  marker.visible=false;scene.add(marker);
  return {id:t.id,marker};
 });
 restoreForest(progress.state().forest);
 sheep.setShorn(progress.state().shorn);
 let nearby=null,previous='',lastFeet=null;
 function render(){
  const {alias,mission,stage,percent,euros,logs,shorn}=progress.state();
  const text={
   arrival:'Sigue la carretera y habla con Santiago en la entrada.',
   axe:'Recoge el hacha en la entrada del frontón, por la calle Ando.',
   trees:'Sal hacia el monte por Casa la Cal. Corta los tres árboles y recoge sus troncos ('+logs.length+'/3).',
   return:'Lleva la madera a Santiago en la entrada del pueblo.',
   'clock-offer':'Habla con Santiago para el siguiente encargo.',
   clock:'Sube al reloj y pulsa E o Acción junto a la puerta para arreglarlo.',
   raquel:'Busca a Raquel en la plaza de Casa la Cal, junto a la fuente.',
   sheep:'Sube al redil por encima de la iglesia y esquila las ovejas ('+shorn.length+'/6).',
   'sheep-return':'Vuelve a la plaza de Casa la Cal y habla con Raquel.',
   complete:'Has completado las tres misiones disponibles.',
  }[stage];
  if(text!==previous){status.textContent=alias+' · Misión '+mission+' · Historia '+percent+' % · '+euros+' €';objective.textContent=text;previous=text;
   axe.visible=stage==='axe';
   for(const {id,marker} of markers)marker.visible=stage==='trees'&&!logs.includes(id);
  }
 }
 function talk(heading,dialogue,label,finish){
  let index=0;
  title.textContent=heading;
  function showLine(){
   const [speaker,message]=dialogue[index],name=document.createElement('strong'),bubble=document.createElement('p');
   name.textContent=speaker; bubble.textContent=message;
   lines.replaceChildren(name,bubble);
   next.textContent=index===dialogue.length-1?label:'Siguiente';
  }
  showLine();
  next.onclick=()=>{
   if(++index<dialogue.length){showLine();return;}
   panel.hidden=true;finish?.();render();toggle(false);
  };
  panel.hidden=false;toggle(true);next.focus();
 }
 function interact(){
  if(!nearby||!panel.hidden)return false;
  const {stage,alias}=progress.state();
  const advance=event=>{if(progress.advance(event))progress.saveAt(lastFeet);};
  if(typeof nearby==='number'){
   if(progress.shear(nearby)){
    const {shorn}=progress.state();sheep.setShorn(shorn);progress.saveAt(lastFeet);
    notify('Oveja esquilada · '+shorn.length+'/6');render();
   }
  }else if(nearby==='clock'){
   advance('repair');repairClock();
   talk('El reloj vuelve a andar',[[alias,'Estaba atascado. A ver… ahí va el minutero.'],['Santiago · mensaje','Ya se mueve el minutero. Si te quedan piernas, Raquel anda por la plaza de Casa la Cal y necesita una mano.']], 'Buscar a Raquel');
  }else if(nearby==='bar'){
   notify('El bar está cerrado en Historia.');
  }else if(nearby==='raquel'){
   if(stage==='raquel')talk('Seis ovejas y dos manos',[
    ['Raquel','¿Tú eres quien ha arreglado el reloj? Bien. Necesito a alguien que sepa terminar lo que empieza.'],
    [alias,'Depende. ¿Qué hay que terminar?'],
    ['Raquel','De esquilar, en principio yo. Pero tengo seis ovejas en el redil, encima de la iglesia, y hoy me faltan manos. Te dejo las tijeras.'],
    [alias,'¿Y si se mueven?'],
    ['Raquel','Se van a mover. Acércate con calma y ve una por una. Cuando acabes, nos vemos aquí.'],
   ],'Aceptar las tijeras',()=>advance('accept'));
   else if(stage==='sheep-return')talk('La lana, en el saco',[
    ['Raquel','¿Las seis? La pequeña suele dar más trabajo que las otras cinco juntas.'],
    [alias,'Al final me he dejado engañar por la cara de buena.'],
    ['Raquel','Eso nos pasa a todos. Gracias por subir. Si al final compras casa, ya sabes dónde pedir una manta.'],
   ],'Terminar el encargo',()=>advance('report'));
   else talk('Raquel',[['Raquel',stage==='complete'?'Cuando vuelvas a subir a la iglesia, pásate a verlas.':'El redil está justo encima de la iglesia. Las tijeras ya las tienes.']], 'Seguir');
  }else if(nearby==='axe'){
   if(progress.advance('pickup')){progress.saveAt(lastFeet);equip('wood');notify('Hacha recogida. Sigue Casa la Cal hasta el monte.');render();}
  }else if(stage==='arrival'){
   talk('Una casa en Ventrosa',[
    [alias,'Conocí Ventrosa preparando un proyecto para un concurso de la universidad. Empecé mirando un mapa y acabé preguntándome cómo sería vivir aquí. Me gustaría ahorrar y, algún día, comprar una casa en el pueblo.'],
    ['Santiago','Pues encantado. Bienvenido a Ventrosa. Aquí nos alegra que llegue gente con ganas de quedarse, pero esto te lo vas a tener que trabajar. Ventrosa no es para cualquiera. Aquí todo el mundo arrima el hombro.'],
    ['Santiago','Vamos a empezar por algo sencillo. He dejado un hacha junto al frontón. Recógela, sal al monte por Casa la Cal y corta los tres árboles marcados. Cuando caigan, recoge los troncos y tráeme la madera.'],
    [alias,'De acuerdo. Primero el frontón y luego el monte. Nos vemos aquí a la vuelta.'],
   ],'Aceptar el encargo',()=>{if(progress.advance('meet'))progress.saveAt(lastFeet);});
  }else if(stage==='return'){
   talk('El primer jornal',[
    ['Santiago','Tres troncos. Y no has dejado ninguno tirado en el monte. Así da gusto.'],
    [alias,'He tardado más de lo que pensaba, pero ya empiezo a conocer el camino.'],
    ['Santiago','Quédate con el hacha. Y toma, cincuenta euros por el trabajo. Una casa lleva tiempo, pero ya tienes para empezar a pensar en esa bicicleta.'],
   ],'Entregar la madera y cobrar 50 €',()=>{if(progress.advance('deliver'))progress.saveAt(lastFeet);notify('Misión completada · +50 € · Conservas el hacha.');});
  }else if(stage==='clock-offer'){
   talk('Un pueblo fuera de hora',[
    ['Santiago','Oye, antes de que te gastes el jornal. ¿Has mirado el reloj de la peña?'],
    [alias,'Creía que aquí comíais a las doce y cuarto todos los días.'],
    ['Santiago','Eso nos ahorraría mucha discusión. Lleva parado desde ayer. Sube por el camino del arco y mira el mecanismo junto a la puerta.'],
    [alias,'Si vuelve a andar, se acabó la excusa para llegar tarde.'],
    ['Santiago','Ya te buscarás otra.'],
   ],'Subir al reloj',()=>advance('offer'));
  }else{
   const hint=stage==='axe'?'Te he dejado el hacha junto al frontón.':stage==='trees'?'Corta los tres árboles del monte y recoge los troncos.':'Para lo de la bicicleta, vuelve más adelante.';
   talk('Santiago',[['Santiago',hint]],'Seguir');
  }
  return true;
 }
 action.onclick=interact;
 function update(feet,active){
  if(active)lastFeet={x:feet.x,y:feet.y,z:feet.z};
  hud.hidden=!active;render();
  const {stage,shorn}=progress.state();
  const near=point=>point&&Math.hypot(feet.x-point.x,feet.z-point.z)<2.5&&Math.abs(feet.y-(point.y??env.ground(point.x,point.z)))<1.75;
  nearby=null;
  if(active){
   if(stage==='axe'&&near(AXE_PICKUP))nearby='axe';
   else if(stage==='clock'&&near(clockPoint))nearby='clock';
   else if(['raquel','sheep','sheep-return','complete'].includes(stage)&&near(RAQUEL))nearby='raquel';
   else if(stage==='sheep')nearby=sheep.near(feet,shorn);
   if(nearby===null&&near(SANTIAGO))nearby='santiago';
   if(nearby===null&&near(bar))nearby='bar';
  }
  action.hidden=!nearby;
  const label=typeof nearby==='number'?'Esquilar oveja '+nearby:({axe:'Recoger el hacha',clock:'Arreglar el reloj',raquel:'Hablar con Raquel',bar:'Bar cerrado',santiago:stage==='return'?'Entregar la madera':'Hablar con Santiago'})[nearby]??'';
  if(action.textContent!==label)action.textContent=label;
 }
 return {update,interact,next:()=>next.click(),isOpen:()=>!panel.hidden};
}
