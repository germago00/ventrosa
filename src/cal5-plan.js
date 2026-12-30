import {defaultCal5Edits} from './cal5-default-plan.js';
import {showCal5Plan} from './cal5-plan-ui.js';
export function createCal5Plan(){
 const enabled=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const key='ventrosa.cal5.plano.v8',items=new Map(),floors=[];
 let edits=defaultCal5Edits;
 if(enabled)try{edits=JSON.parse(localStorage.getItem(key))||defaultCal5Edits;}catch{}
 function register(id,label,x,y,z,w,d,axis='both',bounds){
  const saved=edits[id],value=(name)=>Number.isFinite(saved?.[name])?Math.max(-25,Math.min(25,saved[name])):0;
  let dx=axis==='z'?0:value('dx'),dz=axis==='x'?0:value('dz');
  if(Array.isArray(bounds)){if(axis==='x')dx=Math.max(bounds[0],Math.min(bounds[1],dx));else dz=Math.max(bounds[0],Math.min(bounds[1],dz));}
  const rotation=axis==='transfer'?bounds.angle:['Puerta','Escalera'].includes(label)?0:value('rotation');
  if(axis==='transfer'){dx=0;dz=0;}
  const size=name=>Number.isFinite(saved?.[name])?Math.max(.08,Math.min(25,saved[name])):null;
  const length=size('length'),width=size('width'),removed=saved?.removed===true&&label==='Pared';
  if(enabled)items.set(id,{id,label,x,z,w,d,y,axis,bounds,dx,dz,rotation,length,width,removed});
  return [dx,dz,rotation,length,width,removed];
 }
 function open(){
  if(!enabled)return;
  showCal5Plan(items,edits,key,floors);
 }
 return {enabled,register,open,floors,edits,added:Object.entries(edits).filter(([id,o])=>id.startsWith('nueva-')&&o?.added).slice(0,100)};
}
