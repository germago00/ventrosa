import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox} from './geometry-kit.js';
import {CUTTABLE_TREES} from './game-data.js';
import {STORY_TREES} from './story-progress.mjs';

export const STORY_START={x:-116,z:55.5,heading:.92};
export const SANTIAGO={x:-95,z:72.4};
export const STORY_BIKE={x:-94.5,z:71.1,heading:.92};
export const AXE_PICKUP={x:-20.75,z:-8.85};

export function createStory(scene,env,progress,{toggle,notify,equip,restoreForest}){
 const panel=document.createElement('section');
 panel.className='panel-scrim';panel.id='story-dialog';panel.hidden=true;
 panel.innerHTML='<div class="environment-card" role="dialog" aria-modal="true" aria-labelledby="story-title"><h2 id="story-title"></h2><div id="story-lines"></div><button class="primary" type="button"></button></div>';
 const title=panel.querySelector('h2'),lines=panel.querySelector('#story-lines'),next=panel.querySelector('button');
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
 let nearby=null,previous='',lastFeet=null;
 function render(){
  const {alias,stage,percent,euros,logs}=progress.state();
  const text={
   arrival:'Sigue la carretera y habla con Santiago en la entrada.',
   axe:'Recoge el hacha en la entrada del frontón, por la calle Ando.',
   trees:'Sal hacia el monte por Casa la Cal. Corta los tres árboles y recoge sus troncos ('+logs.length+'/3).',
   return:'Lleva la madera a Santiago en la entrada del pueblo.',
   complete:'Misión completada. Has ganado 50 €. La bici sigue reservada para más adelante.',
  }[stage];
  if(text!==previous){status.textContent=alias+' · Historia '+percent+' % · '+euros+' €';objective.textContent=text;previous=text;
   axe.visible=stage==='axe';
   for(const {id,marker} of markers)marker.visible=stage==='trees'&&!logs.includes(id);
  }
 }
 function talk(heading,dialogue,label,finish){
  title.textContent=heading;lines.replaceChildren();
  for(const [speaker,message] of dialogue){const p=document.createElement('p'),name=document.createElement('strong');name.textContent=speaker+' ';p.append(name,message);lines.append(p);}
  next.textContent=label;
  next.onclick=()=>{panel.hidden=true;finish?.();render();toggle(false);};
  panel.hidden=false;toggle(true);next.focus();
 }
 function interact(){
  if(!nearby||!panel.hidden)return false;
  const {stage,alias}=progress.state();
  if(nearby==='axe'){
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
  const stage=progress.state().stage;
  const near=point=>Math.hypot(feet.x-point.x,feet.z-point.z)<2.5&&Math.abs(feet.y-env.ground(point.x,point.z))<1.6;
  nearby=active&&stage==='axe'&&near(AXE_PICKUP)?'axe':active&&near(SANTIAGO)?'santiago':null;
  action.hidden=!nearby;
  const label=nearby==='axe'?'Recoger el hacha':stage==='return'?'Entregar la madera':'Hablar con Santiago';
  if(action.textContent!==label)action.textContent=label;
 }
 return {update,interact,isOpen:()=>!panel.hidden};
}
