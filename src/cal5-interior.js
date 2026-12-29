import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox} from './geometry-kit.js';
import {revillaEdges} from './revilla.js';

const accessDigest='55d909165e0d90fb99380888566279e78a8a1c0bba276bce0739b4299aa74dcd';
const levels=[0,2.52,5.04], ceiling=7.06;
const half=3.78,frontWall=-.13,rearWall=-6.66;

export function createCal5Interior(scene,env,{move,toggle,notify,story,buyHouse}){
 const house=env.structures.find(building=>building.id===922955);
 const edge=revillaEdges(house,env.structures)[0];
 const angle=Math.atan2(edge.nx,edge.nz),co=Math.cos(angle),si=Math.sin(angle),origin=new THREE.Vector3(edge.mx,house.base,edge.mz);
 const point=(x,y,z)=>({x:origin.x+co*x+si*z,y:origin.y+y,z:origin.z-si*x+co*z});
 const local=(x,z)=>[(x-origin.x)*co-(z-origin.z)*si,(x-origin.x)*si+(z-origin.z)*co];
 const doorX=edge.len*.25,storeDoorX=-doorX;
 const windows=[4.20,6.25].flatMap((y,index)=>[-doorX,doorX].map(x=>({x,y,width:index?.44:.51,height:index?.32:.85})));
 const root=dynamicObject(new THREE.Group(),'Casa la Cal 5 · interior');
 root.position.copy(origin);root.rotation.y=angle;root.visible=false;scene.add(root);
 const parts=[],solids=[],handles=new Set(),boxes=[];
 const wallRotation={x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)};
 const tint={plaster:0xe9dfca,wood:0x9d784f,trim:0x5e4936,stone:0xb4a38c,rail:0x493d32,brick:0xb49b82};
 function box(x,y,z,w,h,d,color,solid=true){
  if(w<=0||h<=0||d<=0)return;
  parts.push(partBox([x,y,z],[w,h,d],color));
  if(solid){const pos=point(x,y,z);
   boxes.push({pos,w,h,d});
  }
 }
 function slab(y,x1,x2,z1,z2,color){
  if(x2>x1&&z2>z1)box((x1+x2)/2,y-.085,(z1+z2)/2,x2-x1,.17,z2-z1,color);
 }
 const core={left:-.14,right:2.55,back:-5.55,front:-1.95,width:.94};
 const {left,right,back,front,width}=core;
 const landing=[right-width,right,front-width,front];
 const flights=[
  {x1:right-width,x2:right,z1:back+width,z2:front-width,axis:'z',direction:-1,count:5},
  {x1:left+width,x2:right-width,z1:back,z2:back+width,axis:'x',direction:-1,count:2},
  {x1:left,x2:left+width,z1:back+width,z2:front-width,axis:'z',direction:1,count:5},
  {x1:left+width,x2:right-width,z1:front-width,z2:front,axis:'x',direction:1,count:2},
 ];
 const stairSurfaces=[];
 const tread=(y,x1,x2,z1,z2)=>{
  slab(y,x1,x2,z1,z2,tint.wood);
  stairSurfaces.push({x1,x2,z1,z2,y});
 };
 const railHeight=.83;
 const railX=(x1,x2,z,y)=>{
  box((x1+x2)/2,y+railHeight,z,x2-x1,.062,.067,tint.rail);
  for(let x=x1+.07;x<x2;x+=.22)box(x,y+railHeight/2,z,.034,railHeight,.036,tint.rail,false);
 };
 const railZ=(x,z1,z2,y)=>{
  box(x,y+railHeight,(z1+z2)/2,.067,.062,z2-z1,tint.rail);
  for(let z=z1+.07;z<z2;z+=.22)box(x,y+railHeight/2,z,.036,railHeight,.034,tint.rail,false);
 };
 // The ground floor is continuous. Both upper floors open onto the same
 // stairwell and the front landing serves as the start of the next flight.
 slab(0,-half,half,rearWall,frontWall,tint.stone);
 slab(ceiling,-half,half,rearWall,frontWall,tint.plaster);
 for(const y of levels.slice(1)){
  slab(y,-half,left,rearWall,frontWall,tint.wood);
  slab(y,right,half,rearWall,frontWall,tint.wood);
  slab(y,left,right,rearWall,back,tint.wood);
  slab(y,left,right,front,frontWall,tint.wood);
  tread(y,...landing);
  railZ(left,back,front,y);
  railZ(right,back,front-width,y);
  railX(left,right,back,y);
  railX(left,right-width,front,y);
 }
 for(let floor=0;floor<levels.length-1;floor++){
  const rise=(levels[floor+1]-levels[floor])/14;
  let y=levels[floor];
  for(const [index,{x1,x2,z1,z2,axis,direction,count}] of flights.entries()){
   const alongX=axis==='x',min=alongX?x1:z1,max=alongX?x2:z2;
   for(let i=0;i<count;i++){
    const a=THREE.MathUtils.lerp(min,max,(direction>0?i:count-i-1)/count);
    const b=a+(max-min)/count;
    y+=rise;
    if(alongX)tread(y,a,b,z1,z2);else tread(y,x1,x2,a,b);
    // Guard the opening in the middle; its top follows each individual tread.
    if(index===0)railZ(right-width,a,b,y);
    if(index===1)railX(a,b,back+width,y);
    if(index===2)railZ(left+width,a,b,y);
    if(index===3)railX(a,b,front-width,y);
   }
   if(index===0)tread(y,right-width,right,back,back+width);
   if(index===1)tread(y,left,left+width,back,back+width);
   if(index===2)tread(y,left,left+width,front-width,front);
  }
 }
 // The front door opens into the hall. The opening straight ahead leads
 // into the stairs; the passage on its right runs alongside to the wood store.
 const partition=.12,storeJoin=-5.62;
 const wallAlongZ=(x,a,b,h=2.52,color=tint.plaster)=>box(x,h/2,(a+b)/2,partition,h,b-a,color);
 const wallAlongX=(z,a,b,h=2.52,color=tint.plaster)=>box((a+b)/2,h/2,z,b-a,h,partition,color);
 const stairDoorLeft=right-width-.06,stairDoorRight=right;
 wallAlongX(front,left,stairDoorLeft);
 box((stairDoorLeft+stairDoorRight)/2,2.32,front,stairDoorRight-stairDoorLeft,.40,partition,tint.plaster);
 for(const x of [stairDoorLeft+.02,stairDoorRight-.02])box(x,1.05,front,.065,2.10,.19,tint.trim,false);
 box((stairDoorLeft+stairDoorRight)/2,2.08,front,stairDoorRight-stairDoorLeft,.075,.19,tint.trim,false);
 wallAlongZ(left,storeJoin,frontWall,2.52,tint.brick);
 wallAlongZ(right,back,front);
 wallAlongX(back,left,right,2.52,tint.brick);
 // Open connection between the rear wood store and the larger left-hand store.
 box(left,2.29,(rearWall+storeJoin)/2,partition,.46,storeJoin-rearWall,tint.brick);
 const woodDoorRight=half-.085;
 box((right+woodDoorRight)/2,2.34,front,woodDoorRight-right,.36,partition,tint.plaster);
 for(const x of [right+.02,woodDoorRight-.02])box(x,1.05,front,.065,2.10,.19,tint.trim,false);
 box((right+woodDoorRight)/2,2.08,front,woodDoorRight-right,.075,.19,tint.trim,false);
 const logColors=[0x9d7b55,0xa7835a,0x765741];
 for(let row=0;row<3;row++){
  for(let i=0;i<5-row;i++){
   box(.94+i*.18+row*.085,.09+row*.15,rearWall+.23,.16,.15,.38,logColors[(i+row)%3],false);
  }
 }
 box(1.34,.045,rearWall+.22,1.06,.09,.48,tint.trim);
 for(const y of [.24,.92,1.58])box(-3.38,y,-4.88,.56,.065,1.51,tint.wood);
 for(const z of [-5.62,-4.14])box(-3.38,.82,z,.52,1.64,.065,tint.trim);
 for(const [x,z,w,d] of [[-2.71,-5.63,.65,.66],[-2.85,-4.73,.46,.53],[-2.99,-1.17,.63,.54]]){
  box(x,.24,z,w,.48,d,0x977751);
  box(x,.49,z,w+.035,.04,d+.035,0x6e5136,false);
 }
 const height=ceiling+.12,depth=frontWall-rearWall;
 for(const x of [-half,half])box(x,height/2,(frontWall+rearWall)/2,.17,height,depth,tint.plaster);
 box(0,height/2,rearWall,half*2,height,.18,tint.plaster);
 const rows=[[0,3.35],[3.35,5.95],[5.95,ceiling+.12]];
 for(const [index,[low,high]] of rows.entries()){
  const openings=windows.filter(window=>window.y>low&&window.y<high);
  let cursor=-half;
  for(const window of openings){
   const left=window.x-window.width,right=window.x+window.width,bottom=window.y-window.height,top=window.y+window.height;
   const panel=(a,b,c,d)=>box((a+b)/2,(c+d)/2,frontWall,b-a,d-c,.19,tint.plaster);
   panel(cursor,left,low,high);panel(left,right,low,bottom);panel(left,right,top,high);
   box(window.x,bottom-.035,-.08,right-left+.12,.07,.35,tint.wood,false);
   for(const x of [left,window.x,right])box(x,window.y,-.06,.045,2*window.height,.065,tint.trim,false);
   for(const y of [bottom,window.y,top])box(window.x,y,-.06,right-left,.045,.065,tint.trim,false);
   cursor=right;
  }
  box((cursor+half)/2,(low+high)/2,frontWall,half-cursor,high-low,.19,tint.plaster);
  if(index===0){
   for(const [x,width] of [[doorX,1.05],[storeDoorX,1.85]]){
    box(x,1.08,-.234,width,2.16,.045,0x765435,false);
    const planks=Math.ceil(width/.18);
    for(let i=1;i<planks;i++)box(x-width/2+i*width/planks,1.08,-.264,.018,2.07,.022,tint.trim,false);
    box(x-width*.34,1.03,-.292,.12,.06,.06,0x38302a,false);
   }
  }
 }
 const mesh=new THREE.Mesh(mergeParts(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88}));
 mesh.receiveShadow=true;root.add(mesh);
 const light=new THREE.HemisphereLight(0xffe7c7,0x8c7764,.62);root.add(light);
 const enabled={value:0},axisX=new THREE.Vector2(co,-si),axisZ=new THREE.Vector2(si,co),center=new THREE.Vector2(origin.x,origin.z);
 const seen=new Set();
 function applyCuts(){
  scene.traverse(object=>{
   if(!object.isMesh)return;
   for(let parent=object;parent;parent=parent.parent)if(parent.userData.gameplayDynamic)return;
   for(const material of [object.material].flat()){
    if(!material?.isMeshStandardMaterial||seen.has(material))continue;
    seen.add(material);
    const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,renderer){
     previous.call(this,shader,renderer);
     Object.assign(shader.uniforms,{calActive:enabled,calOrigin:{value:center},calRight:{value:axisX},calOut:{value:axisZ},calBase:{value:origin.y}});
     shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 calWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\ncalWorld=(modelMatrix*vec4(position,1.)).xyz;');
     shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 calWorld;\nuniform vec2 calOrigin,calRight,calOut;\nuniform float calActive,calBase;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     if(calActive>.5){
      vec2 calRelative=calWorld.xz-calOrigin;
      float calX=dot(calRelative,calRight),calZ=dot(calRelative,calOut),calY=calWorld.y-calBase;
      if(abs(calX)<3.81&&calZ<-.18&&calZ>-6.7&&calY>-.17&&calY<7.10)discard;
      if(abs(calZ)<.27&&(${windows.map(window=>`(abs(calX-(${window.x.toFixed(5)}))<${(window.width-.025).toFixed(3)}&&abs(calY-${window.y.toFixed(3)})<${(window.height-.025).toFixed(3)})`).join('||')}))discard;
     }`);
    };
    material.customProgramCacheKey=()=>key+'-casa-cal-5';material.needsUpdate=true;
   }
  });
 }
 const outside=point(doorX,0,1.02),entry=point(doorX,0,-.86);
 outside.y=env.ground(outside.x,outside.z);
 env.mapData.pois.push({id:'ref/cal5-interior',name:'Casa la Cal 5 · entrada',...outside,heading:angle});
 let inside=false,near=false,exitNear=false;
 const hint=document.createElement('button');hint.className='cal5-hint';hint.hidden=true;hint.type='button';
 const dialog=document.createElement('dialog');dialog.id='cal5-access';dialog.setAttribute('aria-labelledby','cal5-title');
 dialog.innerHTML='<form><div class="catalog-heading"><h2 id="cal5-title">Casa la Cal 5</h2><button class="close" type="button" aria-label="Cerrar">×</button></div><label>Contraseña de la casa<input type="password" maxlength="64" required autocomplete="off"></label><p role="status"></p><button class="primary" type="submit">Entrar</button></form>';
 document.body.append(hint,dialog);
 const input=dialog.querySelector('input'),status=dialog.querySelector('[role=status]');
 function enter(){
  inside=true;enabled.value=1;root.visible=true;
  for(const {pos,w,h,d} of boxes){const c=env.world.createCollider(env.RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(pos.x,pos.y,pos.z).setRotation(wallRotation));solids.push(c);handles.add(c.handle);}
  move({...entry,heading:angle+Math.PI});notify('Casa la Cal 5 · Escaleras de frente y leñero a la derecha. E en la puerta pequeña para salir.');
 }
 function leave(reposition=true){
  if(!inside)return;
  inside=false;enabled.value=0;root.visible=false;exitNear=false;hint.hidden=true;
  for(const collider of solids.splice(0))env.world.removeCollider(collider,true);handles.clear();
  if(reposition)move({...outside,heading:angle});
 }
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.onclose=()=>{input.value='';status.textContent='';toggle(false);};
 dialog.querySelector('form').onsubmit=async event=>{
  event.preventDefault();
  let digest;
  try{digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input.value));}
  catch{status.textContent='Abre el juego desde localhost o HTTPS para acceder.';return;}
  if(!dialog.open)return;
  if(Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')!==accessDigest){status.textContent='Contraseña incorrecta.';input.select();return;}
  dialog.close();enter();
 };
 function interact(){
  if(inside&&exitNear){leave();return true;}
  if(inside||!near||dialog.open)return false;
  if(story){
   const {ownsHouse,served}=story.state();
   if(ownsHouse)enter();
   else if(served===5)buyHouse(enter);
   else notify('La casa se podrá comprar después del encargo del bar de la piscina.');
   return true;
  }
  toggle(true);dialog.showModal();input.focus();return true;
 }
 hint.onclick=interact;
 function update(player,active,vehicle){
  const [x,z]=local(player.x,player.z);
  near=!inside&&!vehicle&&Math.abs(x-doorX)<.90&&z>0&&z<2.1&&Math.abs(player.y-outside.y)<1.4;
  exitNear=inside&&Math.hypot(x-doorX,z-frontWall)<1.6&&Math.abs(player.y-origin.y)<.8;
  hint.hidden=!active||!(near||exitNear);
  const profile=story&&near?story.state():null;
  hint.textContent=inside?'E · Salir a la plaza':profile&&!profile.ownsHouse?(profile.served===5?'E · Comprar Casa la Cal 5':'E · Casa la Cal 5'):'E · Entrar en Casa la Cal 5';
 }
 function ground(x,z,y){
  if(!inside)return null;
  const [xx,zz]=local(x,z);
  const relative=y-origin.y;
  let nearest=null;
  for(const step of stairSurfaces){
   if(xx<step.x1||xx>step.x2||zz<step.z1||zz>step.z2)continue;
   if(step.y>relative+.28||step.y<relative-.58)continue;
   if(nearest===null||Math.abs(step.y-relative)<Math.abs(nearest-relative))nearest=step.y;
  }
  if(nearest!==null)return origin.y+nearest;
  return origin.y+(levels[2]<=y-origin.y+.28?levels[2]:levels[1]<=y-origin.y+.28?levels[1]:0);
 }
 return{inside:()=>inside,insideDialog:()=>dialog.open,interact,update,leave,applyCuts,ground,allowsCollider:collider=>handles.has(collider.handle),savePoint:()=>inside?{...outside,yaw:angle-Math.PI,heading:angle,distance:5.8}:null,outside};
}
