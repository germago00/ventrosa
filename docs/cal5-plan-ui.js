export function showCal5Plan(items,initial,key){
 if(document.getElementById('cal5-editor'))return;
 const changes=structuredClone(initial),dialog=document.createElement('dialog');
 dialog.id='cal5-editor';
 dialog.style.cssText='width:min(920px,94vw);max-height:92vh;padding:18px;border:1px solid #9fa48c;border-radius:12px;background:#faf6eb;color:#254437';
 dialog.innerHTML='<h2 style="margin:0 0 8px">Plano · Casa la Cal 5</h2><p>Arrastra una pieza. Las puertas se deslizan por su pared. Guarda para cargar el plano en el juego local.</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px"><select aria-label="Planta"><option value="1">Primera planta</option><option value="0">Planta baja</option><option value="2">Segunda planta</option></select><button data-act="reset">Restaurar pieza</button><button data-act="save">Guardar y probar</button><button data-act="close">Cerrar</button></div><canvas aria-label="Plano editable" width="860" height="500" style="display:block;width:100%;height:auto;background:#ede9db;touch-action:none"></canvas><p role="status">Selecciona una pieza. Verde: puerta · Gris: pared · Marrón: mueble.</p>';
 document.body.append(dialog);
 const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d'),status=dialog.querySelector('[role=status]'),floor=dialog.querySelector('select');
 let selected=null,drag=null,rects=[],scale=1,ox=0,oz=0;
 function draw(){
  const list=[...items.values()].filter(item=>Number(floor.value)===(item.y<2.84?0:item.y<5.48?1:2));
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(!list.length){ctx.fillStyle='#254437';ctx.fillText('No hay piezas editables en esta planta.',24,28);rects=[];return;}
  const minX=Math.min(...list.map(o=>o.x-o.w/2))-1,maxX=Math.max(...list.map(o=>o.x+o.w/2))+1;
  const minZ=Math.min(...list.map(o=>o.z-o.d/2))-1,maxZ=Math.max(...list.map(o=>o.z+o.d/2))+1;
  scale=Math.min(canvas.width/(maxX-minX),canvas.height/(maxZ-minZ));
  ox=(canvas.width-(maxX+minX)*scale)/2;oz=(canvas.height-(maxZ+minZ)*scale)/2;
  rects=list.sort((a,b)=>Number(a.label==='Puerta')-Number(b.label==='Puerta')).map(o=>{
   const dx=changes[o.id]?.dx??o.dx,dz=changes[o.id]?.dz??o.dz,w=Math.max(7,o.w*scale),h=Math.max(7,o.d*scale);
   const x=ox+(o.x+dx)*scale-w/2,z=oz+(o.z+dz)*scale-h/2;
   ctx.fillStyle=o===selected?'#c16b38':o.label==='Puerta'?'#478269':o.label==='Pared'?'#60635b':'#aa8b64';
   ctx.fillRect(x,z,w,h);ctx.strokeStyle='#faf6eb';ctx.strokeRect(x,z,w,h);
   return {o,x,z,w,h};
  });
  const plazaZ=oz+maxZ*scale-7;ctx.fillStyle='#254437';ctx.font='13px sans-serif';ctx.fillText('↓ Fachada hacia la plaza',12,Math.min(canvas.height-7,plazaZ));
 }
 function pointer(e){
  const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];
 }
 canvas.onpointerdown=e=>{
  const [x,z]=pointer(e);
  selected=rects.findLast(r=>x>=r.x&&x<=r.x+r.w&&z>=r.z&&z<=r.z+r.h)?.o??null;
  if(selected){
   drag={x,z,dx:changes[selected.id]?.dx??selected.dx,dz:changes[selected.id]?.dz??selected.dz};
   canvas.setPointerCapture(e.pointerId);
   status.textContent=selected.label+' · arrastra para mover';
  }
  draw();
 };
 canvas.onpointermove=e=>{
  if(!drag||!selected)return;
  const [x,z]=pointer(e),snap=n=>Math.max(-25,Math.min(25,Math.round(n*20)/20));
  let dx=selected.axis==='z'?0:snap(drag.dx+(x-drag.x)/scale);
  let dz=selected.axis==='x'?0:snap(drag.dz+(z-drag.z)/scale);
  if(selected.bounds){
   const [min,max]=selected.bounds;
   if(selected.axis==='x')dx=Math.max(min,Math.min(max,dx));else dz=Math.max(min,Math.min(max,dz));
  }
  changes[selected.id]={dx,dz};status.textContent=selected.label+' · X '+dx.toFixed(2)+' m · Z '+dz.toFixed(2)+' m';draw();
 };
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
 floor.onchange=()=>{selected=null;draw();};
 dialog.querySelector('[data-act=reset]').onclick=()=>{if(selected){changes[selected.id]={dx:0,dz:0};draw();}};
 dialog.querySelector('[data-act=close]').onclick=()=>dialog.close();
 dialog.querySelector('[data-act=save]').onclick=()=>{
  try{localStorage.setItem(key,JSON.stringify(changes));}catch{status.textContent='El navegador no pudo guardar el plano.';return;}
  const url=new URL(location.href);url.searchParams.delete('editor-cal5');location.href=url;
 };
 dialog.onclose=()=>dialog.remove();
 dialog.showModal();draw();
}
