export const STORY_TREES=['monte-1','monte-2','monte-3'];
export function storyAlias(value){
 return String(value??'').normalize('NFC').trim().replace(/\s+/g,' ').slice(0,32);
}

export function createStoryProgress(alias,storage){
 const key='ventrosa.historia.v1:'+alias.toLocaleLowerCase('es');
 let saved;
 try{saved=JSON.parse(storage.getItem(key));}catch{}
 const stages=['arrival','axe','trees','return','clock-offer','clock','raquel','sheep','sheep-return','complete'];
 const priorStage=saved?.stage==='complete'&&saved.mission===1?'clock-offer':saved?.stage;
 let stage=stages.includes(priorStage)?priorStage:'arrival';
 const shorn=new Set(Array.isArray(saved?.shorn)?saved.shorn.filter(id=>Number.isInteger(id)&&id>=1&&id<=6):[]);
 const logs=new Set(STORY_TREES.filter(id=>Array.isArray(saved?.logs)&&saved.logs.includes(id)));
 let forest=saved?.forest,position=saved?.position;
 function state(){
  const phase=stages.indexOf(stage),mission=phase<4?1:phase<6?2:3;
  const percent=({arrival:0,axe:7,trees:14+logs.size*5,return:29,'clock-offer':33,clock:50,raquel:66,sheep:72+shorn.size*4,'sheep-return':96,complete:100})[stage];
  return {alias,mission,stage,percent,euros:phase>=4?50:0,logs:[...logs],shorn:[...shorn],forest,position};
 }
 function save(){try{storage.setItem(key,JSON.stringify(state()));return true;}catch{return false;}}
 function advance(event){
  const next=({arrival:{meet:'axe'},axe:{pickup:'trees'},return:{deliver:'clock-offer'},'clock-offer':{offer:'clock'},clock:{repair:'raquel'},raquel:{accept:'sheep'},'sheep-return':{report:'complete'}})[stage]?.[event];
  if(!next)return false;
  stage=next;save();return true;
 }
 function record(id,result,snapshot){
  if(stages.indexOf(stage)>=4){forest=snapshot;save();return false;}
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
 return {state,advance,record,shear,saveAt(point){position=point;return save();},hasAxe:()=>stages.indexOf(stage)>=2,
  canCut:target=>stages.indexOf(stage)>=4||stage==='trees'&&STORY_TREES.includes(target.id)};
}
