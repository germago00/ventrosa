import {HOUSE_PRICE,DRONE_PRICE,STORY_TREES,storyAlias} from './story-progress.mjs';
import {POOL_ORDERS} from './pool-menu.mjs';

const shorn=[1,2,3,4,5,6];
const missions=[
 {id:'lena',label:'1. El primer jornal',stage:'arrival'},
 {id:'reloj',label:'2. Un pueblo fuera de hora',stage:'clock-offer',anchor:'ref/santiago',state:{logs:STORY_TREES}},
 {id:'ovejas',label:'3. Seis ovejas y dos manos',stage:'raquel',anchor:'ref/story-raquel',state:{logs:STORY_TREES}},
 {id:'caza',label:'4. Un encargo para el bar',stage:'bar-offer',anchor:'ref/story-waitress',state:{logs:STORY_TREES,shorn}},
 {id:'perro',label:'5. El perro del Chino',stage:'dog-offer',anchor:'ref/story-javier',state:{logs:STORY_TREES,shorn,pieces:[0,1],earnings:DRONE_PRICE}},
 {id:'mus',label:'6. La apuesta del Chino',stage:'mus',anchor:'ref/bar-door',state:{logs:STORY_TREES,shorn,pieces:[0,1]}},
 {id:'piscina',label:'Extra. El bar de la piscina',stage:'complete',anchor:'ref/story-pool-entry',state:{logs:STORY_TREES,shorn,pieces:[0,1],poolAccepted:true,creditsSeen:true}},
 {id:'casa',label:'Extra. Comprar Casa la Cal 5',stage:'complete',anchor:'ref/cal5-interior',state:{logs:STORY_TREES,shorn,pieces:[0,1],poolAccepted:true,served:POOL_ORDERS.length,earnings:HOUSE_PRICE,creditsSeen:true}},
];

export function canPracticeMissions(alias){
 return storyAlias(alias).toLocaleLowerCase('es')==='germago';
}

export function missionPractice(alias,id){
 if(!canPracticeMissions(alias))return null;
 const mission=missions.find(entry=>entry.id===id);
 if(!mission)return null;
 const checkpoint=JSON.stringify({...mission.state,stage:mission.stage});
 return {...mission,storage:{getItem:()=>checkpoint,setItem(){}}};
}

export function createMissionMenu({before,id,launch,selected}){
 const form=document.createElement('form');
 form.className='mission-practice';
 form.hidden=true;
 const label=document.createElement('label'),list=document.createElement('select'),play=document.createElement('button');
 list.id=id;
 label.htmlFor=id;
 label.textContent='Probar una misión';
 play.type='submit';play.textContent='Cargar misión';
 for(const {id,label} of missions)list.add(new Option(label,id));
 if(selected)list.value=selected;
 form.append(label,list,play);
 before.before(form);
 form.onsubmit=event=>{event.preventDefault();launch(list.value);};
 return form;
}

export function missionSpawn(env,anchorId){
 const target=env.mapData.pois.find(p=>p.id===anchorId);
 if(!target)return null;
 if(anchorId==='ref/bar-door'||anchorId==='ref/cal5-interior'){
  return {...target,heading:Number.isFinite(target.heading)?target.heading+Math.PI:Math.PI};
 }
 if(anchorId==='ref/story-pool-entry')return {...target,heading:0};
 const base=env.ground(target.x,target.z);
 for(const [dx,dz] of [[-1.6,.65],[1.6,.65],[0,-1.7],[0,1.7],[-2.2,0],[2.2,0]]){
  const x=target.x+dx,z=target.z+dz,y=env.ground(x,z);
  if(!env.blocked(x,z,.45)&&Math.abs(y-base)<.8)return {x,z,heading:Math.atan2(-dx,-dz)};
 }
 const safe=env.safePoint(target);
 return {...safe,heading:Math.atan2(target.x-safe.x,target.z-safe.z)};
}
