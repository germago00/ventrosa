import {showCal5Plan} from './cal5-plan-ui.js';
export function createCal5Plan(){
 const enabled=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const key='ventrosa.cal5.plano.v1',items=new Map();
 let edits={};
 if(enabled)try{edits=JSON.parse(localStorage.getItem(key))||{};}catch{}
 function register(id,label,x,y,z,w,d,axis='both',bounds){
  const saved=edits[id],value=(name)=>Number.isFinite(saved?.[name])?Math.max(-25,Math.min(25,saved[name])):0;
  let dx=axis==='z'?0:value('dx'),dz=axis==='x'?0:value('dz');
  if(bounds){if(axis==='x')dx=Math.max(bounds[0],Math.min(bounds[1],dx));else dz=Math.max(bounds[0],Math.min(bounds[1],dz));}
  const rotation=label==='Puerta'||label==='Pared'?0:value('rotation');
  const length=label==='Pared'&&Number.isFinite(saved?.length)?Math.max(.35,Math.min(25,saved.length)):null;
  if(enabled)items.set(id,{id,label,x,z,w,d,y,axis,bounds,dx,dz,rotation,length});
  return [dx,dz,rotation,length];
 }
 function open(){
  if(!enabled)return;
  showCal5Plan(items,edits,key);
 }
 return {enabled,register,open};
}
