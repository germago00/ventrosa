export const STORY_TREES=['monte-1','monte-2','monte-3'];
export function storyAlias(value){
 return String(value??'').normalize('NFC').trim().replace(/\s+/g,' ').slice(0,32);
}

export function createStoryProgress(alias,storage){
 const key='ventrosa.historia.v1:'+alias.toLocaleLowerCase('es');
 let saved;
 try{saved=JSON.parse(storage.getItem(key));}catch{}
 const stages=['arrival','axe','trees','return','complete'];
 let stage=stages.includes(saved?.stage)?saved.stage:'arrival';
 const logs=new Set(STORY_TREES.filter(id=>Array.isArray(saved?.logs)&&saved.logs.includes(id)));
 let forest=saved?.forest,position=saved?.position;
 function state(){
  const percent=stage==='arrival'?0:stage==='axe'?20:stage==='complete'?100:40+logs.size*15;
  return {alias,mission:1,stage,percent,euros:stage==='complete'?50:0,logs:[...logs],forest,position};
 }
 function save(){try{storage.setItem(key,JSON.stringify(state()));return true;}catch{return false;}}
 function advance(event){
  const next=({arrival:{meet:'axe'},axe:{pickup:'trees'},return:{deliver:'complete'}})[stage]?.[event];
  if(!next)return false;
  stage=next;save();return true;
 }
 function record(id,result,snapshot){
  if(stage==='complete'){forest=snapshot;save();return false;}
  if(stage!=='trees'||!STORY_TREES.includes(id))return false;
  forest=snapshot;
  if(result.kind==='collect-tree')logs.add(id);
  if(logs.size===STORY_TREES.length)stage='return';
  save();
  return true;
 }
 return {state,advance,record,saveAt(point){position=point;return save();},hasAxe:()=>['trees','return','complete'].includes(stage),
  canCut:target=>stage==='complete'||stage==='trees'&&STORY_TREES.includes(target.id)};
}
