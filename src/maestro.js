import {layApron} from './access-surfaces.js';
import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox,partCylinder} from './geometry-kit.js';

export const MAESTRO_ID=923435;
export const MAESTRO_POI='ref/casa-del-maestro';
const TITLE='Casa del Maestro';
const ENTRY_RISE=.57;

export function maestroFront(house){
 const [b,,,a]=house.ring;
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
 const point=(u,y,v=.06)=>[a[0]+dx*u+nx*v,y,a[1]+dz*u+nz*v];
 return{length,angle:Math.atan2(nx,nz),point};
}

export function paintMaestro(house,eave,{box,beam,plane,quad,materials,makeMat,world,RAPIER,counts},ground){
 if(house.id!==MAESTRO_ID)return false;
 const {point:p,angle:a,length}=maestroFront(house);
 const place=(u,y,w,h,d,key,col,v=.14)=>box(key,...p(u,y,v),w,h,d,col,a);
 const paint=(name,lines,background,fill)=>{
  const c=document.createElement('canvas');c.width=512;c.height=192;
  const q=c.getContext('2d');q.fillStyle=background;q.fillRect(0,0,512,192);
  q.textAlign='center';q.textBaseline='middle';q.fillStyle=fill;
  for(let i=0;i<lines.length;i++){q.font=(i?'38px':'bold 46px')+' Georgia';q.fillText(lines[i],256,lines.length===1?98:67+i*57,484);}
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
  materials[name]=makeMat({map:texture});
 };
 paint('maestroInscription',['Año de 1866','Familia Valenciaga'],'#c2af91','#3d382f');
 paint('maestroSign',[TITLE,'Frontón 2'],'#e6dfc9','#364742');
 const upper=house.base+ENTRY_RISE;
 const door=(u,base,w)=>{
  place(u,base+1.06,w,2.13,.09,'carpentry',0x534031,.090);
  for(const s of [-1,1])place(u+s*(w/2+.11)/length,base+1.11,.22,2.26,.19,'ashlar',0xd1bb97);
  place(u,base+2.22,w+.45,.25,.19,'ashlar',0xcaba98);
  for(let x=-w/2+.075;x<w/2;x+=.115)place(u+x/length,base+1.06,.023,2.07,.022,'plain',0x3c413b,.202);
  for(const y of [.35,1.51])place(u,base+y,w,.038,.028,'plain',0x373c37,.202);
 };
 const groundAt=(u,d)=>{const [x,,z]=p(u,0,d);return ground(x,z);};
 const u=.24,v=.84,lower=groundAt(v,.61)+.11;
 door(u,upper,1.02);door(v,lower,1.10);
 plane('maestroInscription',...p(u,upper+2.47,.19),1.41,.32,a);
 plane('maestroSign',...p(.72,lower+1.72,.10),.63,.37,a);
 const frame=(u,y,w,h)=>{
  place(u,y,w+.28,h+.28,.08,'ashlar',0xceba99,.080);
  place(u,y,w,h,.03,'carpentry',0x69513d,.135);
  plane('window',...p(u,y,.157),w*.73,h*.78,a,0xdedbc9);
  place(u,y-h/2-.14,w+.30,.065,.22,'ashlar',0xb7aa8d,.15);
 };
 frame(.52,upper+1.49,.46,.74);frame(.76,upper+1.56,.40,.73);frame(.70,lower+.86,.35,.55);
 for(let i=0;i<house.ring.length;i++){
  const first=house.ring[i],next=house.ring[(i+1)%house.ring.length];
  const trim=(y)=>beam([first[0],y,first[1]],[next[0],y,next[1]],.12,.28,0xc7b99b,'ashlar');
  trim(eave-.12);trim(eave-.23);
  beam([first[0],eave+.025,first[1]],[next[0],eave+.025,next[1]],.086,.16,0x55574e);
 }
 const route=[[-.20,2.35],[.015,2.28],[.24,1.68],[.24,.20]];
 const positions=route.map(([u,d])=>p(u,0,d));
 const distances=positions.reduce((values,pos,i)=>i?[...values,values.at(-1)+Math.hypot(pos[0]-positions[i-1][0],pos[2]-positions[i-1][2])]:[0],[]);
 const first=groundAt(...route[0])+.07;
 const nodes=positions.map(([x,,z],i)=>[x,THREE.MathUtils.lerp(first,upper,distances[i]/distances.at(-1)),z]);
 for(let i=1;i<nodes.length;i++){
  const q0=new THREE.Vector3(...nodes[i-1]),q1=new THREE.Vector3(...nodes[i]),s=q1.clone().sub(q0),normal=new THREE.Vector3(-s.z,0,s.x).normalize();
  const corner=(point,sign,dy=0)=>point.clone().addScaledVector(normal,sign*.515).add(new THREE.Vector3(0,dy,0)).toArray();
  const points=[corner(q0,-1),corner(q1,-1),corner(q1,1),corner(q0,1)];
  quad('ashlar',...points,0xaaaa9a);
  world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(points.flat()),new Uint32Array([0,1,2,0,2,3])));
  for(const side of [-1,1]){
   const start=corner(q0,side),end=corner(q1,side),postY=.83;
   quad('fieldstone',[start[0],ground(start[0],start[2])-.10,start[2]],[end[0],ground(end[0],end[2])-.10,end[2]],end,start,0xb6ab92);
   const a=[start[0],start[1],start[2]],b=[end[0],end[1],end[2]],c=[end[0],end[1]+.88,end[2]],d=[start[0],start[1]+.88,start[2]];
   world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array([...a,...b,...c,...d]),new Uint32Array([0,1,2,0,2,3])));
   for(const y of [.10,.83])beam(corner(q0,side,y),corner(q1,side,y),.038,.036,0x424a44);
   const posts=Math.ceil(s.length()/.155);
   for(let j=0;j<posts;j++){const v=q0.clone().lerp(q1,j/posts);beam(corner(v,side,.04),corner(v,side,postY),.025,.025,0x40473f);}
  }
 }
 const [entryX,,entryZ]=p(v,0,.15);
 const entry=layApron({quad,beam,world,RAPIER},[entryX,entryZ],1.33,1.53,a,lower,ground);
 counts.maestroExterior={entry,year:1866,doorways:2,windows:3,rampGrade:(upper-first)/distances.at(-1)};
 return true;
}

export function createMaestroRoom(scene,env,move){
 const house=env.structures.find(h=>h.id===MAESTRO_ID);
 const {point,angle}=maestroFront(house),[doorX,,doorZ]=point(.84,0,1.05);
 const [upperX,,upperZ]=point(.24,0,.80),upperDoor={x:upperX,y:house.base+ENTRY_RISE,z:upperZ,heading:angle};
 const outside={x:doorX,y:env.ground(doorX,doorZ),z:doorZ,heading:angle};
 env.mapData.pois.push({id:MAESTRO_POI,name:TITLE,...outside});
 const root=dynamicObject(new THREE.Group(),'Casa del Maestro · aula y exposición');
 root.position.set(house.x,house.base+68,house.z);root.visible=false;scene.add(root);
 const wood=0x8b643f,trim=0x594531,plaster=0xe8dfc7,parts=[],boxes=[];
 function box(p,s,c,solid=false,rx=0){
  parts.push(partBox(p,s,c,[rx,0,0]));
  if(solid)boxes.push({p,s,rx});
 }
 const cylinder=(p,s,c)=>parts.push(partCylinder(p,s,c));
 const floor=root.position.y;
 const W=8.65,D=8.0,H=3.18,front=D/2,back=-front;
 box([0,-.10,0],[W,.20,D],0xb68557,true);
 for(let x=-W/2+.13;x<W/2;x+=.25)box([x,.003,0],[.012,.006,D],0x896746);
 for(const x of [-W/2,W/2])box([x,H/2,0],[.14,H,D],plaster,true);
 for(const z of [back,front])box([0,H/2,z],[W,H,.14],plaster,true);
 box([0,H+.05,0],[W,.10,D],0xe9e0ca,true);
 for(const z of [back,front])box([0,.16,z*.979],[W-.14,.30,.055],0x92744e);
 for(const x of [-3.35,3.35])box([x,1.2,back+.12],[.19,2.4,.15],trim);
 box([-1.65,1.75,back+.106],[2.83,1.47,.125],trim);
 box([-1.65,1.75,back+.18],[2.65,1.28,.032],0x36463b);
 box([-1.65,1.07,back+.25],[2.75,.074,.19],wood);
 box([-1.48,1.11,back+.26],[.14,.026,.026],0xd7d6c6);
 const textSign=(lines,w,h,position,background,fill,rotation=0)=>{
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const q=c.getContext('2d');q.fillStyle=background;q.fillRect(0,0,512,256);
  q.textBaseline='middle';q.textAlign='center';q.fillStyle=fill;
  for(let i=0;i<lines.length;i++){q.font=(i?'33px':'bold 52px')+' Georgia';q.fillText(lines[i],256,(i+1)*256/(lines.length+1),476);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));mesh.position.set(...position);mesh.rotation.y=rotation;root.add(mesh);
 };
 textSign(['Ventrosa','Lectura · escritura · cuentas'],2.3,.82,[-1.65,1.76,back+.204],'#36463b','#ddd9c3');
 textSign(['La escuela serrana','Recreación de un aula de época'],1.73,.69,[.79,1.91,back+.085],'#e0ca8e','#3d3b2a');
 textSign(['El ciclo del año','Huerta · lana · trashumancia'],1.77,.72,[2.82,2.40,back+.085],'#b0a96a','#2e3425');
 for(const z of [-1.10,.36,1.82])for(const x of [-2.89,-1.28]){
  box([x,.685,z],[1.15,.095,.46],wood,true,-.10);box([x,.38,z+.52],[1.15,.08,.28],0x916a45,true);
  box([x,.73,z+.71],[1.14,.25,.055],wood);
  for(const offset of [-.46,.46]){
   box([x+offset,.34,z],[.078,.68,.078],trim);
   box([x+offset,.19,z+.52],[.081,.38,.085],trim);
  }
  box([x-.20,.75,z+.04],[.22,.025,.17],0xd6c6a5);cylinder([x+.37,.744,z-.08],[.036,.025,.036],0x373f3d);
 }
 box([-1.5,.76,-2.62],[1.32,.11,.61],wood,true);box([-1.5,.40,-2.62],[1.05,.72,.44],trim,true);
 box([-1.5,.832,-2.66],[.28,.035,.23],0xd7cbb0);
 // Museum objects are grouped on one side, with a clear aisle to the exit.
 box([2.83,.58,-2.05],[1.75,1.16,.85],0xc1aa73,true);
 cylinder([2.40,1.30,-2.05],[.23,.29,.23],0x936b47);
 for(let i=0;i<5;i++)cylinder([2.40,1.21+i*.046,-2.05],[.25+(i%2)*.012,.026,.25],0xc69b61);
 cylinder([3.06,1.26,-2.08],[.14,.20,.14],0xcec4a0);
 box([3.51,.64,.04],[.81,1.28,1.28],0x4c4940,true);
 for(const z of [-.39,.37])box([3.07,.95,z],[.032,.57,.53],0x8c938f);
 cylinder([3.5,1.38,.22],[.20,.18,.20],0x4c4a3e);
 for(const z of [-2.25,1.28]){box([.15,3.06,z],[4.3,.08,.15],trim);for(const x of [-1.3,1.65]){box([x,2.99,z],[.48,.06,.22],0xe6d4ad);const light=new THREE.PointLight(0xffe6bc,7,7,2);light.position.set(x,2.84,z);root.add(light);}}
 box([.65,1.09,front-.087],[1.04,2.18,.08],trim);
 textSign(['Salida'],.58,.22,[.65,2.38,front-.101],'#435e48','#f6ebd0',Math.PI);
 const mesh=new THREE.Mesh(mergeParts(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87}));mesh.receiveShadow=true;root.add(mesh);
 const hint=document.createElement('button');hint.id='maestro-hint';hint.className='pill maestro-hint';hint.hidden=true;hint.onclick=()=>interact(last);document.body.append(hint);
 let inside=false,colliders=[],handles=new Set(),last=null,exitPoint=outside;
 function pointRoom(x,z,heading){return{x:root.position.x+x,y:floor,z:root.position.z+z,heading};}
 const outsideDoor=p=>[outside,upperDoor].find(door=>Math.abs(p.y-door.y)<.82&&Math.hypot(p.x-door.x,p.z-door.z)<1.70);
 function interact(p){
  if(!p)return false;
  const door=inside?pointRoom(.65,front-.40,0):outsideDoor(p);
  if(!door||inside&&Math.hypot(p.x-door.x,p.z-door.z)>1.37)return false;
  if(inside){leave(true);return true;}
  exitPoint=door;inside=true;root.visible=true;document.body.classList.add('maestro-inside');
  for(const {p,s,rx} of boxes){
   const desc=env.RAPIER.ColliderDesc.cuboid(...s.map(n=>n/2)).setTranslation(p[0]+root.position.x,p[1]+floor,p[2]+root.position.z);
   if(rx)desc.setRotation({x:Math.sin(rx/2),y:0,z:0,w:Math.cos(rx/2)});
   const collider=env.world.createCollider(desc);colliders.push(collider);handles.add(collider.handle);
  }
  move(pointRoom(.65,front-1.28,Math.PI),true);return true;
 }
 function leave(reposition=false){
  if(!inside)return;
  inside=false;root.visible=false;hint.hidden=true;document.body.classList.remove('maestro-inside');
  for(const c of colliders)env.world.removeCollider(c,true);colliders=[];handles.clear();
  if(reposition)move(exitPoint,false);
 }
 return{interact,leave,inside:()=>inside,allowsCollider:c=>handles.has(c.handle),
  ground:(x,z)=>inside&&Math.abs(x-root.position.x)<W/2+.25&&Math.abs(z-root.position.z)<D/2+.25?floor:null,
  savePoint:()=>inside?{...outside,yaw:angle-Math.PI,distance:5.8}:null,
  update(p,active){
   last=active?p:null;
   const door=inside?pointRoom(.65,front-.4,0):outsideDoor(p);
   hint.hidden=!active||!door||inside&&Math.hypot(p.x-door.x,p.z-door.z)>1.37;
   if(!hint.hidden)hint.textContent=inside?'E · Salir a la calle':'E · Entrar en la Casa del Maestro';
  }};
}
