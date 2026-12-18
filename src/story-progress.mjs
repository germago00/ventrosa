import {loadProvisions} from './provisions.js';
import {POOL_ORDERS,poolOrderError} from './pool-menu.mjs';

export const STORY_TREES=['monte-1','monte-2','monte-3'];
export const POOL_REWARD=8000;
export const HOUSE_PRICE=8000;
export const DRONE_PRICE=300;
const sales={raw:{size:1,price:50},cooked:{size:1,price:100},wood:{size:5,price:100}};
export function storyAlias(value){
 return String(value??'').normalize('NFC').trim().replace(/\s+/g,' ').slice(0,32);
}

export function createStoryProgress(alias,storage){
 const key='ventrosa.historia.v1:'+alias.toLocaleLowerCase('es');
 let saved;
 try{saved=JSON.parse(storage.getItem(key));}catch{}
 const stages=['arrival','axe','trees','return','clock-offer','clock','raquel','sheep','sheep-return','bar-offer','rifle','hunt','bar-return','dog-offer','dog-search','dog-return','dog-reunited','javier-to-bar','mus','complete'];
 const priorStage=saved?.stage==='complete'&&saved.mission===1?'clock-offer':
  saved?.stage==='complete'&&saved.mission===3?'bar-offer':saved?.stage;
 let stage=priorStage==='bike'?'bar-offer':priorStage==='mus'&&saved.mission===5?'dog-offer':
  stages.includes(priorStage)?priorStage:'arrival';
 const shorn=new Set(Array.isArray(saved?.shorn)?saved.shorn.filter(id=>Number.isInteger(id)&&id>=1&&id<=6):[]);
 const logs=new Set(STORY_TREES.filter(id=>Array.isArray(saved?.logs)&&saved.logs.includes(id)));
 const pieces=new Set(Array.isArray(saved?.pieces)?saved.pieces.filter(id=>Number.isInteger(id)&&id>=0).slice(0,2):[]);
 let boughtBike=!!saved?.boughtBike;
 const supplies=loadProvisions(saved?.supplies);
 let earnings=Number.isSafeInteger(saved?.earnings)&&saved.earnings>=0?saved.earnings:0;
 let poolAccepted=!!saved?.poolAccepted,served=Math.max(0,Math.min(5,Math.trunc(saved?.served)||0));
 let ownsHouse=!!saved?.ownsHouse,creditsSeen=!!saved?.creditsSeen,ownsDrone=!!saved?.ownsDrone;
 let forest=saved?.forest,position=saved?.position,bicycle=saved?.bicycle,niva=saved?.niva;
 const phase=()=>stages.indexOf(stage);
 const atLeast=name=>phase()>=stages.indexOf(name);
 const clockFixed=()=>atLeast('raquel'),barOpen=()=>atLeast('dog-offer'),hasRifle=()=>atLeast('hunt'),hasNiva=()=>stage==='complete';
 const canSell=kind=>kind==='wood'?clockFixed():Object.hasOwn(sales,kind)&&atLeast('rifle');
 function state(){
  const index=phase(),mission=atLeast('mus')?6:atLeast('dog-offer')?5:atLeast('bar-offer')?4:clockFixed()?3:index>=4?2:1;
  const percent=({arrival:0,axe:4,trees:8+logs.size*3,return:18,'clock-offer':20,clock:30,raquel:40,sheep:44+shorn.size*2,'sheep-return':58,'bar-offer':63,rifle:68,hunt:72+pieces.size*5,'bar-return':83,'dog-offer':86,'dog-search':88,'dog-return':91,'dog-reunited':93,'javier-to-bar':95,mus:96,complete:100})[stage];
  const euros=(index>=4&&!boughtBike?50:0)+earnings;
  return {alias,mission,stage,percent,euros,earnings,boughtBike,logs:[...logs],shorn:[...shorn],pieces:[...pieces],forest,position,bicycle,niva,supplies,poolAccepted,served,ownsHouse,ownsDrone,creditsSeen};
 }
 function save(){try{storage.setItem(key,JSON.stringify(state()));return true;}catch{return false;}}
 function advance(event){
  if(event==='buy-bike'){
   if(!clockFixed()||boughtBike)return false;
   boughtBike=true;save();return true;
  }
  const next=({arrival:{meet:'axe'},axe:{pickup:'trees'},return:{deliver:'clock-offer'},'clock-offer':{offer:'clock'},clock:{repair:'raquel'},raquel:{accept:'sheep'},'sheep-return':{report:'bar-offer'},'bar-offer':{'accept-hunt':'rifle'},rifle:{'pickup-rifle':'hunt'},'bar-return':{'deliver-game':'dog-offer'},'dog-offer':{'accept-search':'dog-search'},'dog-search':{'find-dog':'dog-return'},'dog-return':{'dog-arrived':'dog-reunited'},'dog-reunited':{'talk-javier':'javier-to-bar'},'javier-to-bar':{'javier-arrived':'mus'},mus:{'win-mus':'complete'}})[stage]?.[event];
  if(!next)return false;
  stage=next;save();return true;
 }
 function record(id,result,snapshot){
  if(phase()>=4){forest=snapshot;save();return false;}
  if(stage!=='trees'||!STORY_TREES.includes(id))return false;
  forest=snapshot;
  if(result.kind==='collect-tree')logs.add(id);
  if(logs.size===STORY_TREES.length)stage='return';
  save();
  return true;
 }
 function shear(id){
  if(stage!=='sheep'||!Number.isInteger(id)||id<1||id>6||shorn.has(id))return false;
  shorn.add(id);if(shorn.size===6)stage='sheep-return';save();return true;
 }
 function collectGame(id){
  if(stage!=='hunt'||!Number.isInteger(id)||id<0||pieces.has(id))return false;
  pieces.add(id);if(pieces.size===2)stage='bar-return';save();return true;
 }
 function sell(kind){
  if(!canSell(kind))return 0;
  const {size,price}=sales[kind],quantity=Math.floor(supplies[kind]/size);
  if(!quantity)return 0;
  const paid=quantity*price;supplies[kind]-=quantity*size;earnings+=paid;save();return paid;
 }
 function acceptPool(){
  if(!hasNiva()||poolAccepted)return false;
  poolAccepted=true;save();return true;
 }
 function servePool(ingredients,method,glass){
  if(!poolAccepted||served>=POOL_ORDERS.length)return null;
  if(poolOrderError(POOL_ORDERS[served],ingredients,method,glass))return null;
  served++;
  const reward=served===POOL_ORDERS.length?POOL_REWARD:0;
  earnings+=reward;save();return {served,reward};
 }
 function buyHouse(){
  if(ownsHouse||served<POOL_ORDERS.length||earnings<HOUSE_PRICE)return false;
  earnings-=HOUSE_PRICE;ownsHouse=true;save();return true;
 }
 function buyDrone(){
  if(ownsDrone||earnings<DRONE_PRICE)return false;
  earnings-=DRONE_PRICE;ownsDrone=true;save();return true;
 }
 return {state,stage:()=>stage,advance,record,shear,collectGame,clockFixed,barOpen,musOpen:()=>atLeast('mus'),hasRifle,hasNiva,hasBike:()=>boughtBike,hasDrone:()=>ownsDrone,buyDrone,
  supplies,save,canSell,sell,acceptPool,servePool,buyHouse,hasSaw:hasNiva,markCreditsSeen(){creditsSeen=true;save();},
  saveAt(point,bike=bicycle,car=niva){position=point;bicycle=bike;niva=car;return save();},hasAxe:()=>phase()>=2,
  canCut:target=>phase()>=4||stage==='trees'&&STORY_TREES.includes(target.id)};
}
