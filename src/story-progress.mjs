export const STORY_TREES=['monte-1','monte-2','monte-3'];
export function storyAlias(value){
 return String(value??'').normalize('NFC').trim().replace(/\s+/g,' ').slice(0,32);
}

export function createStoryProgress(alias,storage){
 const key='ventrosa.historia.v1:'+alias.toLocaleLowerCase('es');
 let saved;
 try{saved=JSON.parse(storage.getItem(key));}catch{}
 const stages=['arrival','axe','trees','return','clock-offer','clock','raquel','sheep','sheep-return','bike','bar-offer','rifle','hunt','bar-return','mus','complete'];
 const priorStage=saved?.stage==='complete'&&saved.mission===1?'clock-offer':
  saved?.stage==='complete'&&saved.mission===3?'bike':saved?.stage;
 let stage=stages.includes(priorStage)?priorStage:'arrival';
 const shorn=new Set(Array.isArray(saved?.shorn)?saved.shorn.filter(id=>Number.isInteger(id)&&id>=1&&id<=6):[]);
 const logs=new Set(STORY_TREES.filter(id=>Array.isArray(saved?.logs)&&saved.logs.includes(id)));
 const pieces=new Set(Array.isArray(saved?.pieces)?saved.pieces.filter(id=>Number.isInteger(id)&&id>=0).slice(0,2):[]);
 let boughtBike=!!saved?.boughtBike;
 let forest=saved?.forest,position=saved?.position,bicycle=saved?.bicycle,niva=saved?.niva;
 const phase=()=>stages.indexOf(stage);
 const clockFixed=()=>phase()>=6,barOpen=()=>phase()>=14,hasRifle=()=>phase()>=12,hasNiva=()=>stage==='complete';
 function state(){
  const index=phase(),mission=index<4?1:index<6?2:index<10?3:index<14?4:5;
  const percent=({arrival:0,axe:4,trees:8+logs.size*3,return:18,'clock-offer':20,clock:30,raquel:40,sheep:44+shorn.size*2,'sheep-return':58,bike:60,'bar-offer':63,rifle:68,hunt:72+pieces.size*6,'bar-return':86,mus:90,complete:100})[stage];
  return {alias,mission,stage,percent,euros:index>=4&&!boughtBike?50:0,boughtBike,logs:[...logs],shorn:[...shorn],pieces:[...pieces],forest,position,bicycle,niva};
 }
 function save(){try{storage.setItem(key,JSON.stringify(state()));return true;}catch{return false;}}
 function advance(event){
  if(event==='buy-bike'){
   if(!clockFixed()||boughtBike)return false;
   boughtBike=true;if(stage==='bike')stage='bar-offer';save();return true;
  }
  const next=({arrival:{meet:'axe'},axe:{pickup:'trees'},return:{deliver:'clock-offer'},'clock-offer':{offer:'clock'},clock:{repair:'raquel'},raquel:{accept:'sheep'},'sheep-return':{report:boughtBike?'bar-offer':'bike'},'bar-offer':{'accept-hunt':'rifle'},rifle:{'pickup-rifle':'hunt'},'bar-return':{'deliver-game':'mus'},mus:{'win-mus':'complete'}})[stage]?.[event];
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
 return {state,stage:()=>stage,advance,record,shear,collectGame,clockFixed,barOpen,hasRifle,hasNiva,hasBike:()=>boughtBike,
  saveAt(point,bike=bicycle,car=niva){position=point;bicycle=bike;niva=car;return save();},hasAxe:()=>phase()>=2,
  canCut:target=>phase()>=4||stage==='trees'&&STORY_TREES.includes(target.id)};
}
