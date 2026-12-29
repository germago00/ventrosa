export function showCal5Plan(items,initial,key,floors=[]){
 if(document.getElementById('cal5-editor'))return;
 items=new Map(items);
 const changes=structuredClone(initial),dialog=document.createElement('dialog');
 dialog.id='cal5-editor';
 dialog.style.cssText='width:min(920px,94vw);max-height:92vh;padding:18px;border:1px solid #9fa48c;border-radius:12px;background:#faf6eb;color:#254437';
 dialog.innerHTML='<h2 style="margin:0 0 8px">Plano · Casa la Cal 5</h2><p>Arrastra una pieza. Suelta las puertas de la primera planta sobre la pared de destino. Arrastra el borde azul para ajustar el fondo. El gris oscuro indica los huecos del suelo. Guarda para cargar el plano en el juego local.</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px"><select aria-label="Planta"><option value="1">Primera planta</option><option value="0">Planta baja</option><option value="2">Segunda planta</option></select><button data-act="turn">Girar 90°</button><label>Ángulo (°) <input data-angle type="number" step="1" style="width:5em"></label><label>Largo (m) <input data-length type="number" min=".35" max="25" step=".05" style="width:5em"></label><label>Ancho (m) <input data-width type="number" min=".08" max="25" step=".05" style="width:5em"></label><button data-act="add">Añadir pared</button><button data-act="remove">Quitar pared</button><button data-act="import">Importar JSON</button><input data-file type="file" accept=".json,application/json" hidden><button data-act="export">Exportar JSON</button><button data-act="reset">Restaurar pieza</button><button data-act="restore">Recuperar paredes quitadas</button><button data-act="save">Guardar y probar</button><button data-act="close">Cerrar</button></div><canvas aria-label="Plano editable" width="860" height="500" style="display:block;width:100%;height:auto;background:#ede9db;touch-action:none"></canvas><p role="status">Selecciona una pieza. Verde: puerta · Gris: pared · Marrón: mueble.</p>';
 document.body.append(dialog);
 const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d'),status=dialog.querySelector('[role=status]'),floor=dialog.querySelector('select');
 const lengthInput=dialog.querySelector('[data-length]'),turn=dialog.querySelector('[data-act=turn]');
 const angleInput=dialog.querySelector('[data-angle]'),fileInput=dialog.querySelector('[data-file]');
 const widthInput=dialog.querySelector('[data-width]'),remove=dialog.querySelector('[data-act=remove]');
 let selected=null,drag=null,rects=[],scale=1,ox=0,oz=0;
 const isDoorWall=wall=>/^p1-pared-\d+$/.test(wall.id)||(wall.id.startsWith('nueva-')&&wall.y>=2.84&&wall.y<5.48);
 function wallPose(wall){
  const edit=changes[wall.id]??{},angle=edit.rotation??wall.rotation;
  const alongX=wall.w>=wall.d,c=Math.cos(angle),s=Math.sin(angle);
  return {x:wall.x+(edit.dx??wall.dx),z:wall.z+(edit.dz??wall.dz),
   ux:alongX?c:s,uz:alongX?-s:c,angle:angle+(alongX?0:Math.PI/2),
   length:edit.length??wall.length??Math.max(wall.w,wall.d)};
 }
 function doorPose(door){
  const edit=changes[door.id],wall=items.get(edit?.host??door.bounds.host);
  if(!wall)return {x:door.x,z:door.z,angle:door.rotation};
  const {x,z,ux,uz,angle}=wallPose(wall);
  const offset=edit?.offset??door.bounds.offset;
  return {x:x+ux*offset,z:z+uz*offset,angle};
 }
 function draw(){
  turn.disabled=!selected||['Puerta','Escalera'].includes(selected.label);
  angleInput.disabled=turn.disabled;
  angleInput.value=turn.disabled?'':Math.round((changes[selected.id]?.rotation??selected.rotation??0)*180/Math.PI);
  lengthInput.disabled=!selected||!['Pared','Escalera'].includes(selected.label);
  widthInput.disabled=lengthInput.disabled;
  remove.disabled=selected?.label!=='Pared';
  widthInput.value=widthInput.disabled?'':changes[selected.id]?.width??selected.width??Math.min(selected.w,selected.d).toFixed(2);
  lengthInput.value=lengthInput.disabled?'':changes[selected.id]?.length??selected.length??Math.max(selected.w,selected.d).toFixed(2);
  const list=[...items.values()].filter(item=>!changes[item.id]?.removed&&Number(floor.value)===(item.y<2.84?0:item.y<5.48?1:2));
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const edge=items.get('borde-fondo-p1');
  const slabs=floors.filter(s=>s.floor===Number(floor.value)).map(s=>({
   ...s,z1:edge&&s.floor===1&&Math.abs(s.z1-edge.z-edge.dz)<.001
    ?edge.z+(changes[edge.id]?.dz??edge.dz):s.z1
  }));
  if(!list.length&&!slabs.length){ctx.fillStyle='#254437';ctx.fillText('No hay piezas editables en esta planta.',24,28);rects=[];return;}
  const minX=Math.min(...list.map(o=>o.x-o.w/2),...slabs.map(s=>s.x1))-1,maxX=Math.max(...list.map(o=>o.x+o.w/2),...slabs.map(s=>s.x2))+1;
  const minZ=Math.min(...list.map(o=>o.z-o.d/2),...slabs.map(s=>s.z1))-1,maxZ=Math.max(...list.map(o=>o.z+o.d/2),...slabs.map(s=>s.z2))+1;
  scale=Math.min(canvas.width/(maxX-minX),canvas.height/(maxZ-minZ));
  ox=(canvas.width-(maxX+minX)*scale)/2;oz=(canvas.height-(maxZ+minZ)*scale)/2;
  ctx.fillStyle='#9c998b';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#ede9db';
  for(const s of slabs)ctx.fillRect(ox+s.x1*scale,oz+s.z1*scale,(s.x2-s.x1)*scale,(s.z2-s.z1)*scale);
  rects=list.sort((a,b)=>Number(a.label==='Puerta')-Number(b.label==='Puerta')).map(o=>{
   const edit=changes[o.id]??{},dx=edit.dx??o.dx,dz=edit.dz??o.dz,pose=o.axis==='transfer'?((o===selected&&drag?.preview)||doorPose(o)):null,rotation=pose?.angle??edit.rotation??o.rotation;
   const length=edit.length??o.length;
   const width=edit.width??o.width;
   const alongX=o.label==='Escalera'?o.id==='p1-escalera':o.w>=o.d;
   const w=Math.max(7,((alongX?length:width)??o.w)*scale);
   const h=Math.max(7,((alongX?width:length)??o.d)*scale);
   const x=ox+(pose?.x??o.x+dx)*scale,z=oz+(pose?.z??o.z+dz)*scale;
   ctx.save();ctx.translate(x,z);ctx.rotate(-rotation);
   ctx.fillStyle=o===selected?'#c16b38':o===edge?'#4b7295':o.label==='Puerta'?'#478269':o.label==='Escalera'?'#4b7295':o.label==='Pared'?'#60635b':'#aa8b64';
   ctx.fillRect(-w/2,-h/2,w,h);ctx.strokeStyle='#faf6eb';ctx.strokeRect(-w/2,-h/2,w,h);ctx.restore();
   return {o,x,z,w,h,rotation};
  });
  const plazaZ=oz+maxZ*scale-7;ctx.fillStyle='#254437';ctx.font='13px sans-serif';ctx.fillText('↓ Fachada hacia la plaza',12,Math.min(canvas.height-7,plazaZ));
 }
 function pointer(e){
  const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];
 }
 canvas.onpointerdown=e=>{
  const [x,z]=pointer(e);
  selected=rects.findLast(r=>{
   const dx=x-r.x,dz=z-r.z,c=Math.cos(r.rotation),s=Math.sin(r.rotation);
   return Math.abs(dx*c-dz*s)<=r.w/2&&Math.abs(dx*s+dz*c)<=r.h/2;
  })?.o??null;
  if(selected){
   drag={x,z,scale,dx:changes[selected.id]?.dx??selected.dx,dz:changes[selected.id]?.dz??selected.dz};
   canvas.setPointerCapture(e.pointerId);
   status.textContent=selected.label+' · arrastra para mover';
  }
  draw();
 };
 canvas.onpointermove=e=>{
  if(!drag||!selected||selected.axis==='fixed')return;
  const [x,z]=pointer(e),snap=n=>Math.max(-25,Math.min(25,Math.round(n*20)/20));
  if(selected.axis==='transfer'){
   drag.preview={x:(x-ox)/scale,z:(z-oz)/scale,angle:doorPose(selected).angle};
   draw();return;
  }
  let dx=selected.axis==='z'?0:snap(drag.dx+(x-drag.x)/drag.scale);
  let dz=selected.axis==='x'?0:snap(drag.dz+(z-drag.z)/drag.scale);
  if(Array.isArray(selected.bounds)){
   const [min,max]=selected.bounds;
   if(selected.axis==='x')dx=Math.max(min,Math.min(max,dx));else dz=Math.max(min,Math.min(max,dz));
  }
  changes[selected.id]={...changes[selected.id],dx,dz};status.textContent=selected.label+' · X '+dx.toFixed(2)+' m · Z '+dz.toFixed(2)+' m';draw();
 };
 canvas.onpointerup=()=>{
  if(selected?.axis==='transfer'&&drag?.preview){
   const {x,z}=drag.preview;
   let closest=null;
   for(const wall of items.values()){
    if(!isDoorWall(wall)||changes[wall.id]?.removed)continue;
    const pose=wallPose(wall),dx=x-pose.x,dz=z-pose.z;
    const offset=Math.round((dx*pose.ux+dz*pose.uz)*20)/20;
    const distance=Math.abs(dx*pose.uz-dz*pose.ux);
    if(Math.abs(offset)>(pose.length-selected.w)/2-.055||distance>.65||distance>=(closest?.distance??Infinity))continue;
    const overlap=[...items.values()].some(door=>{
     if(door===selected||door.axis!=='transfer')return false;
     const edit=changes[door.id];
     return (edit?.host??door.bounds.host)===wall.id&&
      Math.abs((edit?.offset??door.bounds.offset)-offset)<(door.w+selected.w)/2+.11;
    });
    if(!overlap)closest={id:wall.id,offset,distance};
   }
   if(closest)changes[selected.id]={host:closest.id,offset:closest.offset};
   status.textContent=closest?'Puerta colocada. El hueco anterior se cierra al guardar.':'Suelta la puerta sobre un muro con espacio suficiente.';
  }
  drag=null;draw();
 };
 canvas.onpointercancel=()=>{drag=null;draw();};
 floor.onchange=()=>{selected=null;draw();};
 dialog.querySelector('[data-act=reset]').onclick=()=>{if(selected){
   changes[selected.id]=selected.axis==='transfer'?{host:selected.bounds.home,offset:selected.bounds.homeOffset}:
    {...changes[selected.id],dx:0,dz:0,rotation:0,length:null,width:null,removed:false};
   draw();
  }};
 dialog.querySelector('[data-act=restore]').onclick=()=>{for(const edit of Object.values(changes))if(edit?.removed)edit.removed=false;draw();};
 turn.onclick=()=>{
  if(turn.disabled)return;
  const edit=changes[selected.id]??{};
  changes[selected.id]={...edit,rotation:((edit.rotation??selected.rotation)+Math.PI/2)%(2*Math.PI)};
  draw();
 };
 angleInput.onchange=()=>{
  const number=Number(angleInput.value);
  if(angleInput.disabled||!angleInput.value||!Number.isFinite(number))return;
  changes[selected.id]={...changes[selected.id],rotation:(number%360)*Math.PI/180};
  draw();
 };
 lengthInput.onchange=()=>{
  if(lengthInput.disabled||!lengthInput.value)return;
  changes[selected.id]={...changes[selected.id],length:Math.max(.35,Math.min(25,Number(lengthInput.value)))};
  draw();
 };
 widthInput.onchange=()=>{
  if(widthInput.disabled||!widthInput.value)return;
  changes[selected.id]={...changes[selected.id],width:Number(widthInput.value)};
  draw();
 };
 remove.onclick=()=>{
  if(remove.disabled)return;
  changes[selected.id]={...changes[selected.id],removed:true};
  selected=null;draw();
 };
 dialog.querySelector('[data-act=add]').onclick=()=>{
  const id='nueva-'+crypto.randomUUID(),level=Number(floor.value),x=(canvas.width/2-ox)/scale,z=(canvas.height/2-oz)/scale;
  changes[id]={added:true,floor:level,x,z,length:2,width:.12};
  selected={id,label:'Pared',x,z,w:2,d:.12,y:[1.1,3.94,6.58][level],dx:0,dz:0,rotation:0};
  items.set(id,selected);draw();
 };
 dialog.querySelector('[data-act=import]').onclick=()=>fileInput.click();
 fileInput.onchange=async()=>{
  const [file]=fileInput.files;
  if(!file)return;
  try{
   if(file.size>500000)throw new Error('size');
   const data=JSON.parse(await file.text());
   if(data?.house!=='Casa la Cal 5'||data.schema!==1||!data.edits||typeof data.edits!=='object'||Array.isArray(data.edits))throw new Error('format');
   const pending=Object.create(null);
   for(const [id,edit] of Object.entries(data.edits)){
    if(!edit||typeof edit!=='object'||Array.isArray(edit)||!/^[a-z0-9.-]{1,80}$/i.test(id))continue;
    if(!items.has(id)&&!id.startsWith('nueva-'))continue;
    const valid={};
    for(const field of ['dx','dz','rotation','length','width'])if(Number.isFinite(edit[field]))valid[field]=edit[field];
    if(items.get(id)?.axis==='transfer'&&typeof edit.host==='string'&&/^(p1-pared-\d+|nueva-[a-z0-9.-]+)$/.test(edit.host)&&Number.isFinite(edit.offset)){
     valid.host=edit.host;valid.offset=edit.offset;
    }
    if(edit.removed===true)valid.removed=true;
    if(id.startsWith('nueva-')){
     if(edit.added!==true||![0,1,2].includes(edit.floor)||![edit.x,edit.z].every(n=>Number.isFinite(n)&&Math.abs(n)<50))continue;
     Object.assign(valid,{added:true,floor:edit.floor,x:edit.x,z:edit.z});
    }
    pending[id]=valid;
   }
   for(const id of Object.keys(changes))delete changes[id];
   for(const id of items.keys())if(id.startsWith('nueva-'))items.delete(id);
   for(const id of items.keys())changes[id]={dx:0,dz:0,rotation:0};
   Object.assign(changes,pending);
   for(const [id,wall] of Object.entries(pending)){
    if(!wall.added)continue;
    items.set(id,{id,label:'Pared',x:wall.x,z:wall.z,y:[1.1,3.94,6.58][wall.floor],w:2,d:.12,dx:0,dz:0,rotation:0});
   }
   selected=null;drag=null;draw();status.textContent='Plano importado. Puedes editarlo o pulsar Guardar y probar.';
  }catch{status.textContent='El archivo no es un plano JSON válido de Casa la Cal 5.';}
  finally{fileInput.value='';}
 };
 dialog.querySelector('[data-act=export]').onclick=()=>{
  const path=URL.createObjectURL(new Blob([JSON.stringify({house:'Casa la Cal 5',schema:1,edits:changes},null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=path;link.download='casa-la-cal-5-plano.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(path),1000);
 };
 dialog.querySelector('[data-act=close]').onclick=()=>dialog.close();
 dialog.querySelector('[data-act=save]').onclick=()=>{
  try{localStorage.setItem(key,JSON.stringify(changes));}catch{status.textContent='El navegador no pudo guardar el plano.';return;}
  const url=new URL(location.href);url.searchParams.delete('editor-cal5');location.href=url;
 };
 dialog.onclose=()=>dialog.remove();
 dialog.showModal();draw();
}
