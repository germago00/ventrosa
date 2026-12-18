import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox} from './geometry-kit.js';

const accessDigest='55d909165e0d90fb99380888566279e78a8a1c0bba276bce0739b4299aa74dcd';
const levels=[0,2.52,5.04], ceiling=7.06;
const half=3.78,frontWall=-.13,rearWall=-6.66;

export function createCal5Interior(scene,env,{move,toggle,notify,story,buyHouse}){
 const house=env.structures.find(building=>building.id===922955);
 let edge;
 for(let index=0;index<house.ring.length;index++){
  const [ax,az]=house.ring[index],[bx,bz]=house.ring[(index+1)%house.ring.length],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
  let nx=-dz/len,nz=dx/len;
  const mx=(ax+bx)/2,mz=(az+bz)/2;
  if((mx-house.x)*nx+(mz-house.z)*nz<0){nx=-nx;nz=-nz;}
  const score=nx*house.reference.front[0]+nz*house.reference.front[1];
  if(!edge||score>edge.score)edge={mx,mz,nx,nz,len,score};
 }
 const angle=Math.atan2(edge.nx,edge.nz),co=Math.cos(angle),si=Math.sin(angle),origin=new THREE.Vector3(edge.mx,house.base,edge.mz);
 const point=(x,y,z)=>({x:origin.x+co*x+si*z,y:origin.y+y,z:origin.z-si*x+co*z});
 const local=(x,z)=>[(x-origin.x)*co-(z-origin.z)*si,(x-origin.x)*si+(z-origin.z)*co];
 const doorX=-edge.len*.25;
 const windows=[4.20,6.25].flatMap((y,index)=>[-doorX,doorX].map(x=>({x,y,width:index?.44:.51,height:index?.32:.85})));
 const root=dynamicObject(new THREE.Group(),'Casa la Cal 5 · interior provisional');
 root.position.copy(origin);root.rotation.y=angle;root.visible=false;scene.add(root);
 const parts=[],solids=[],handles=new Set(),boxes=[];
 const tint={plaster:0xe9dfca,wood:0x9d784f,trim:0x5e4936,stone:0xb4a38c,rail:0x493d32};
 function box(x,y,z,w,h,d,color,solid=true,rx=0){
  if(w<=0||h<=0||d<=0)return;
  parts.push(partBox([x,y,z],[w,h,d],color,[rx,0,0]));
  if(solid){const pos=point(x,y,z),rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,angle,0,'YXZ'));
   boxes.push({pos,rotation,w,h,d});
  }
 }
 function slab(y,x1,x2,z1,z2,color){
  if(x2>x1&&z2>z1)box((x1+x2)/2,y-.085,(z1+z2)/2,x2-x1,.17,z2-z1,color);
 }
 const lane=[-2.57,2.57],width=1.27,zFront=-1.52,zRear=-5.19;
 slab(0,-half,half,rearWall,frontWall,tint.stone);
 slab(ceiling,-half,half,rearWall,frontWall,tint.plaster);
 for(let floor=1;floor<levels.length;floor++){
  const y=levels[floor],x=lane[floor-1],left=x-width/2-.05,right=x+width/2+.05;
  slab(y,-half,left,rearWall,frontWall,tint.wood);slab(y,right,half,rearWall,frontWall,tint.wood);
  slab(y,left,right,rearWall,zRear-.04,tint.wood);slab(y,left,right,zFront+.04,frontWall,tint.wood);
  const guard=x-Math.sign(x)*(.5*width+.10);
  for(let z=zRear+.13;z<zFront;z+=.31)box(guard,y+.48,z,.033,.96,.04,tint.rail,false);
  box(guard,y+.94,(zRear+zFront)/2,.075,.075,zFront-zRear,tint.rail);
  box(guard,y+.47,(zRear+zFront)/2,.07,.87,zFront-zRear,tint.rail,true);
 }
 for(let flight=0;flight<2;flight++){
  const start=flight?zRear:zFront,end=flight?zFront:zRear,x=lane[flight],rise=levels[flight+1]-levels[flight],run=end-start,steps=15;
  for(let index=0;index<steps;index++){
   const y=levels[flight]+rise*(index+1)/steps,z=start+run*(index+.5)/steps;
   box(x,y-.10,z,width,.20,Math.abs(run)/steps+.013,tint.wood,false);
   if(index%2===0)box(x-Math.sign(x)*width*.45,y+.42,z,.04,.84,.04,tint.rail,false);
  }
  const rotation=Math.atan2(-rise,Math.abs(run))*Math.sign(run);
  const centerY=(levels[flight]+levels[flight+1])/2;
  box(x,centerY-.045,(start+end)/2,width,.10,Math.hypot(run,rise),tint.trim,true,rotation);
  box(x-Math.sign(x)*width*.45,centerY+.89,(start+end)/2,.064,.064,Math.hypot(run,rise),tint.rail,false,rotation);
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
   box(doorX,1.08,-.226,1.77,2.16,.045,0x765435,false);
   for(let plank=-4;plank<=4;plank++)box(doorX+plank*.177,1.08,-.255,.021,2.07,.022,tint.trim,false);
   box(doorX-.65,1.03,-.28,.12,.06,.06,0x38302a,false);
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
 const outside=point(doorX,0,1.02),entry=point(doorX,0,-.93);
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
  for(const {pos,rotation,w,h,d} of boxes){const c=env.world.createCollider(env.RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(pos.x,pos.y,pos.z).setRotation(rotation));solids.push(c);handles.add(c.handle);}
  move({...entry,heading:angle+Math.PI});notify('Casa la Cal 5 · Dos escaleras, tres plantas. E junto a la puerta para salir.');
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
  near=!inside&&!vehicle&&Math.hypot(player.x-outside.x,player.z-outside.z)<1.50&&Math.abs(player.y-outside.y)<1.4;
  exitNear=inside&&Math.hypot(x-doorX,z-frontWall)<1.6&&Math.abs(player.y-origin.y)<.8;
  hint.hidden=!active||!(near||exitNear);
  const profile=story&&near?story.state():null;
  hint.textContent=inside?'E · Salir a la plaza':profile&&!profile.ownsHouse?(profile.served===5?'E · Comprar Casa la Cal 5':'E · Casa la Cal 5'):'E · Entrar en Casa la Cal 5';
 }
 function ground(x,z,y){
  if(!inside)return null;
  const [xx,zz]=local(x,z);
  for(let flight=1;flight>=0;flight--){
   const min=levels[flight],max=levels[flight+1];
   if(Math.abs(xx-lane[flight])>width/2||zz<zRear||zz>zFront)continue;
   const f=(zz-zFront)/(zRear-zFront),height=min+(max-min)*(flight?1-f:f);
   if(Math.abs(height-(y-origin.y))<.65)return origin.y+height;
  }
  return origin.y+(levels[2]<=y-origin.y+.28?levels[2]:levels[1]<=y-origin.y+.28?levels[1]:0);
 }
 return{inside:()=>inside,insideDialog:()=>dialog.open,interact,update,leave,applyCuts,ground,allowsCollider:collider=>handles.has(collider.handle),savePoint:()=>inside?{...outside,yaw:angle-Math.PI,heading:angle,distance:5.8}:null,outside};
}
