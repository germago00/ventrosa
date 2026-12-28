import {buildBackLots} from './back-lots.js';
import {finishFronton} from './fronton-detail.js';
import {churchOutcrop} from './church-outcrop.js';
import {createStreetCharacter} from './street-character.js';
import {paintMaestro} from './maestro.js';
import {createErmita} from './ermita.js';
import {solidFence} from './fence-collision.js';
import {addStreetLamps} from './street-lamps.js';
import {COURT} from './fronton-ground.js';
import {createRoofDetails} from './roof-details.js';
import {addVillageMaterials} from './village-materials.js';
import {createExteriorCare} from './exterior-care.js';
import {createFacadeDetails} from './facade-details.js';
import {foliageMaterial,finishSurface} from './visual-finish.js';
import {createClockTower} from './clock-tower.js';
import {createRuralDetails} from './rural-details.js';
import {createSheepfold} from './sheepfold.js';
import {createEntrances} from './entrances.js';
import {createRouteEnvironment} from './route-environment.js';
import {addAerialDetails} from './aerial-details.js';
import {createRouteFacades,ROUTE_FACADES} from './route-facades.js';
import {createPlaces} from './places.js';
import {createValleFacades,VALLE_FACADES} from './valle-facades.js';
import {addSurveyedFurniture} from './street-furniture.js';
import {surfaceTexture,surfaceNormal} from './surface-materials.js';
export {surfaceTexture,surfaceNormal};
import * as THREE from 'three';

import { createAndoFacades,ANDO_FACADES } from './ando-facades.js';

import { createChurch } from './iglesia.js';

import { createRevilla } from './revilla.js';

import { createAndo, BRIDGES } from './ando.js';

import { createRiverFurniture } from './rio.js';



function random(seed){let s=seed>>>0;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296);}

function windowAtlas(){

 const c=document.createElement('canvas');c.width=768;c.height=384;const q=c.getContext('2d');

 for(let k=0;k<3;k++){q.save();q.translate(k*256,0);q.fillStyle=k===1?'#c9b596':'#b4a38b';q.fillRect(21,20,214,342);q.fillStyle='#635e50';q.fillRect(44,43,168,295);q.fillStyle=k===2?'#554b3c':'#263d3d';q.fillRect(52,50,152,278);

  q.fillStyle='#7c8d85';q.fillRect(61,57,60,115);q.fillStyle='#697970';q.fillRect(136,57,59,115);q.fillStyle='#c6c5ad';q.fillRect(64,184,54,130);q.fillRect(140,184,50,130);q.fillStyle=k===1?'#d3c9af':'#6c5a42';q.fillRect(123,48,10,284);q.fillRect(52,172,153,9);

  q.fillStyle='#d4c2a5';q.fillRect(14,340,229,18);q.fillStyle='#7f7868';q.fillRect(14,357,229,7);

  if(k===2){q.fillStyle='#6a6449';q.fillRect(25,45,36,289);q.fillRect(195,45,36,289);q.strokeStyle='#454c39';for(let y=55;y<329;y+=13){q.beginPath();q.moveTo(27,y);q.lineTo(58,y);q.moveTo(198,y);q.lineTo(229,y);q.stroke();}}

  q.strokeStyle='rgba(221,231,223,.20)';q.lineWidth=9;q.beginPath();q.moveTo(64,68);q.lineTo(108,145);q.moveTo(145,60);q.lineTo(185,130);q.stroke();q.strokeStyle='rgba(39,30,22,.18)';q.lineWidth=1;for(let t=0;t<16;t++){const x=23+t*13;q.beginPath();q.moveTo(x,22);q.lineTo(x+2,350);q.stroke();}
  q.restore();

 }

 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;

}

function doorTexture(){

 const c=document.createElement('canvas');c.width=256;c.height=512;const q=c.getContext('2d');q.fillStyle='#bba789';q.fillRect(8,4,240,505);q.fillStyle='#55483a';q.fillRect(37,38,182,456);q.fillStyle='#76634c';q.fillRect(45,47,166,437);q.strokeStyle='#4e4437';q.lineWidth=3;

 for(let x=53;x<210;x+=19){q.beginPath();q.moveTo(x,50);q.lineTo(x,481);q.stroke();}q.fillStyle='#302e26';q.fillRect(117,48,4,433);q.fillRect(45,202,166,7);q.fillRect(45,420,166,7);q.fillStyle='#b5a17a';q.beginPath();q.arc(137,275,5,0,7);q.fill();q.fillStyle='#ddc7a2';q.fillRect(3,494,250,16);

 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;

}

export function createArchitecture(scene,world,RAPIER,ground,structures,mapData,andoState){

 const groups=new Map(),unit=new THREE.BoxGeometry(1,1,1).toNonIndexed(),rot=new THREE.Matrix4(),v=new THREE.Vector3();

 const makeMat=(params)=>new THREE.MeshStandardMaterial({roughness:.95,side:THREE.DoubleSide,vertexColors:true,...params});

 const materials={foliage:foliageMaterial(),stone:makeMat({map:surfaceTexture('rubble'),normalMap:surfaceNormal(surfaceTexture('rubble')),normalScale:new THREE.Vector2(.28,.28)}),ashlar:makeMat({map:surfaceTexture('ashlar'),normalMap:surfaceNormal(surfaceTexture('ashlar')),normalScale:new THREE.Vector2(.20,.20)}),fieldstone:makeMat({map:surfaceTexture('fieldstone'),normalMap:surfaceNormal(surfaceTexture('fieldstone')),normalScale:new THREE.Vector2(.62,.62)}),carpentry:makeMat({map:surfaceTexture('carpentry')}),roofTile:makeMat({map:surfaceTexture('roofTile')}),plain:makeMat({}),grass:makeMat({map:surfaceTexture('grass')}),plaster:makeMat({map:surfaceTexture('plaster')}),window:makeMat({map:windowAtlas(),alphaTest:.5,roughness:.38,metalness:.10}),door:makeMat({map:doorTexture(),alphaTest:.5})};

 addVillageMaterials(materials,makeMat);
 for(const key of ['localMortar','localRubble','localLimestone','localClock','stone','ashlar','fieldstone','carpentry','roofTile','plaster','grass'])finishSurface(materials[key],key);
 materials.demoCobble=makeMat({roughness:.89});
 materials.demoAshlar=makeMat({map:materials.ashlar.map,normalMap:materials.ashlar.normalMap,normalScale:new THREE.Vector2(.27,.27)});
 materials.demoWood=makeMat({map:materials.carpentry.map});
 materials.valleBrick=makeMat({map:surfaceTexture('valleBrick')});
 materials.valleMetal=makeMat({map:surfaceTexture('valleMetal'),roughness:.65});
 materials.setts=makeMat({map:surfaceTexture('setts')});
 materials.cobbleBridge=makeMat({map:surfaceTexture('plazaCobble')});
 materials.broomConcrete=makeMat({map:surfaceTexture('broomConcrete')});
 const numberTiles=new Map();
 function numberPlaque(p,a,text){const key='address-'+text;if(!materials[key]){const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d');q.fillStyle='#213f60';q.fillRect(0,0,128,128);q.strokeStyle='#e8e7d7';q.lineWidth=5;q.strokeRect(7,7,114,114);q.fillStyle='#f0eddb';q.font='bold 78px Georgia';q.textAlign='center';q.textBaseline='middle';q.fillText(text,64,68);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;materials[key]=makeMat({map:t});}const co=Math.cos(a)*.11,si=Math.sin(a)*.11;quad(key,[p[0]-co,p[1]-.11,p[2]+si],[p[0]+co,p[1]-.11,p[2]-si],[p[0]+co,p[1]+.11,p[2]-si],[p[0]-co,p[1]+.11,p[2]+si],0xffffff);}
 let detailZone=null;
 function nearOnly(fn){const previous=detailZone;detailZone=currentHouse?[Math.floor(currentHouse.x/75)*75+37.5,Math.floor(currentHouse.z/75)*75+37.5]:null;try{return fn();}finally{detailZone=previous;}}
 const detail=createFacadeDetails({box,quad,numberPlaque,nearOnly});
 const counts={clock:0,church:0,fronton:0,windows:0,balconies:0,chimneys:0};

 scene.userData.litWindows=[];scene.userData.lampPositions=[];
 const lightAt=([x,y,z],settings={})=>scene.userData.lampPositions.push({x,y,z,...settings});
 function lightWindow(p,a,w,hh){if(currentHouse&&currentHouse.id%3!==0&&scene.userData.litWindows.length<100)scene.userData.litWindows.push({x:p[0],y:p[1],z:p[2],a,w:w*.78,h:hh*.73});}
 let referenceBuilder,currentHouse=null;
 const entrances=createEntrances({box,quad,world,RAPIER,counts},andoState.surfaceGround||ground,structures,mapData.roads,andoState.entryProtection);
 const registerEntry=(x,y,z,w,a,id=currentHouse?.id)=>{if(!entrances.openSide(x,z,a))return;entrances.register(x,y,z,w,a,id);const house=structures.find(v=>v.id===id);detail.entry(x,y,z,w,a,id,house?.reference?.address);nearOnly(()=>streetCharacter.portal(house,x,y,z,w,a));};

 const colors=new Map();
 function tri(key,a,b,c,shade,uv){
  // Spatial batches allow the camera and shadow map to cull distant streets.
  const tile=Math.floor(a[0]/100)+','+Math.floor(a[2]/100);
  const group=detailZone?key+'|near|'+detailZone.join(','):key+'|'+tile;
  if(!groups.has(group))groups.set(group,{key,near:detailZone?.slice(),pos:[],uv:[],col:[]});
  const batch=groups.get(group);
  if(!colors.has(shade))colors.set(shade,new THREE.Color(shade));
  const col=colors.get(shade);
  batch.pos.push(...a,...b,...c);
  for(let i=0;i<3;i++){
   const p=i===0?a:i===1?b:c;
   batch.col.push(col.r,col.g,col.b);
   batch.uv.push(uv?uv[i][0]:p[0]/3,uv?uv[i][1]:p[2]/3);
  }
 }

 function quad(key,a,b,c,d,shade,uv=[[0,0],[1,0],[1,1],[0,1]]){tri(key,a,b,d,shade,[uv[0],uv[1],uv[3]]);tri(key,b,c,d,shade,[uv[1],uv[2],uv[3]]);}

 function box(key,x,y,z,w,h,d,shade,angle=0,solid=false){

  const p=unit.attributes.position,u=unit.attributes.uv,pts=[],uv=[];const co=Math.cos(angle),si=Math.sin(angle);

  const repeat=key==='ashlar'||key==='fieldstone'?4:2;

  for(let i=0;i<p.count;i++){const px=p.getX(i)*w,pz=p.getZ(i)*d;pts.push([x+px*co+pz*si,y+p.getY(i)*h,z-px*si+pz*co]);uv.push([u.getX(i)*(w/repeat||1),u.getY(i)*h/repeat]);}

  for(let i=0;i<pts.length;i+=3)tri(key,pts[i],pts[i+1],pts[i+2],shade,uv.slice(i,i+3));

  if(solid)world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setRotation({x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)}));

 }

 function refineOpening(x,y,z,w,hh,a,style={}){if(!currentHouse||(!currentHouse.reference&&!ROUTE_FACADES[currentHouse.id]&&!ANDO_FACADES[currentHouse.id]&&!currentHouse.photoCalibrated&&!VALLE_FACADES[currentHouse.id]))return;nearOnly(()=>detail.opening(x,y,z,w,hh,a,{id:currentHouse.id,...style}));}
 function plane(key,x,y,z,w,h,angle,shade=0xffffff,atlas=0){

  if(key==='door'&&currentHouse){
   const fixed=[922955,922960,918443].includes(currentHouse.id);
   if(!entrances.openSide(x,z,angle))return;
   if(!fixed)y=entrances.doorLevel(x,y-h/2,z,w,angle)+h/2;
   registerEntry(x,y-h/2,z,w,angle);
  }
  if(key==='window'||key==='door')refineOpening(x,y,z,w,h,angle,{kind:key});
  const co=Math.cos(angle),si=Math.sin(angle),a=[x-co*w/2,y-h/2,z+si*w/2],b=[x+co*w/2,y-h/2,z-si*w/2],c=[b[0],y+h/2,b[2]],d=[a[0],y+h/2,a[2]];

  if(key==='window')lightWindow([x+Math.sin(angle)*.004,y,z+Math.cos(angle)*.004],angle,w,h);
  const n=key==='window'?3:1;quad(key,a,b,c,d,shade,[[atlas/n,0],[(atlas+1)/n,0],[(atlas+1)/n,1],[atlas/n,1]]);

 }

 function beam(a,b,width,depth,shade,key='plain'){

  const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),mid=new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(.5),m=new THREE.Matrix4().compose(mid,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize()),new THREE.Vector3(width,dir.length(),depth));const p=unit.attributes.position;

  for(let i=0;i<p.count;i+=3){const ps=[];for(let j=0;j<3;j++)ps.push(v.fromBufferAttribute(p,i+j).applyMatrix4(m).toArray());tri(key,...ps,shade);}

 }

 function meshInto(key,g,x,y,z,shade,rotation=0){const p=g.index?g.toNonIndexed():g,pa=p.attributes.position,ma=new THREE.Matrix4().makeRotationY(rotation);ma.setPosition(x,y,z);for(let i=0;i<pa.count;i+=3){const ps=[];for(let j=0;j<3;j++)ps.push(v.fromBufferAttribute(pa,i+j).applyMatrix4(ma).toArray());tri(key,...ps,shade,key==='foliage'&&p.attributes.uv?[0,1,2].map(j=>[p.attributes.uv.getX(i+j),p.attributes.uv.getY(i+j)]):undefined);}if(p!==g)p.dispose();g.dispose();}

 function roofPrism(x,z,y,l,w,rise,angle,shade){const co=Math.cos(angle),si=Math.sin(angle),p=(a,b,h)=>[x+a*co+b*si,y+h,z-a*si+b*co];quad('plain',p(-l/2,-w/2,0),p(l/2,-w/2,0),p(l/2,0,rise),p(-l/2,0,rise),shade);quad('plain',p(-l/2,0,rise),p(l/2,0,rise),p(l/2,w/2,0),p(-l/2,w/2,0),shade);tri('plain',p(-l/2,-w/2,0),p(-l/2,0,rise),p(-l/2,w/2,0),shade);tri('plain',p(l/2,w/2,0),p(l/2,0,rise),p(l/2,-w/2,0),shade);}

 const ermita=createErmita({box,beam,tri,quad,world,RAPIER,counts,registerEntry,doorLevel:entrances.doorLevel},ground);
 const streetCharacter=createStreetCharacter({quad,box,beam,plane,materials,makeMat,counts,nearOnly},ground,structures,mapData.roads);
 const roofDetails=createRoofDetails({quad,beam,box,counts},structures);
 const exteriorCare=createExteriorCare({quad,beam,box,materials,makeMat,counts},ground,structures);
 const streetPoints=mapData.roads.filter(r=>!['track','path'].includes(r.kind)).flatMap(r=>r.points);

 function facade(house,roofY,eave){
  currentHouse=house;
  streetCharacter.facade(house,eave);
  if(ermita.facade(house,roofY)||paintMaestro(house,eave,{box,beam,plane,quad,materials,makeMat,world,RAPIER,counts},ground))return;
  exteriorCare.facade(house,eave);roofDetails.facade(house,roofY,eave);

  if(sheepfold.facade(house,roofY,eave)||valleFacades.facade(house,roofY,eave)||routeFacades.facade(house,roofY,eave)||referenceBuilder.facade(house,roofY,eave)||andoFacades.facade(house,roofY,eave)||places.facade(house,roofY,eave))return;

  const rng=random(house.id+39),style=Math.floor(rng()*5),ring=house.ring,edges=[];

  for(let i=0;i<ring.length;i++){

   const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<2.6)continue;

   let nx=-dz/len,nz=dx/len;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(pointInside(mx+nx*.1,mz+nz*.1,ring)){nx=-nx;nz=-nz;}

   if(!entrances.openSide(mx,mz,Math.atan2(nx,nz))||structures.some(h=>h!==house&&Math.hypot(h.x-mx,h.z-mz)<45&&pointInside(mx+nx*.7,mz+nz*.7,h.ring)))continue;

   const dist=Math.min(...streetPoints.map(p=>Math.hypot(mx-p[0],mz-p[2]))),angle=Math.atan2(nx,nz);edges.push({a,b,dx,dz,len,nx,nz,mx,mz,angle,dist});

   if(style===1||style===2||style===4){const low=house.base+2.85,shade=style===2?0xe1c9a1:style===4?0xccc5ae:0xe2ddc8;if(low<eave)quad('plaster',[a[0]+nx*.018,low,a[1]+nz*.018],[b[0]+nx*.018,low,b[1]+nz*.018],[b[0]+nx*.018,roofY(b),b[1]+nz*.018],[a[0]+nx*.018,roofY(a),a[1]+nz*.018],shade,[[0,0],[len/3,0],[len/3,house.height/3],[0,house.height/3]]);}

   // A narrow timber fascia gives the roofs an eave rather than a flush wall edge.

   beam([a[0]+nx*.12,eave,a[1]+nz*.12],[b[0]+nx*.12,eave,b[1]+nz*.12],.16,.23,0x5b4a34);

   if(dist>25)continue;

   const count=Math.min(5,Math.max(1,Math.floor(len/3.5))),floors=Math.min(3,house.floors);

   for(let level=0;level<floors;level++)for(let k=0;k<count;k++){

    if(level===0&&k===Math.floor(count/2))continue;

    const t=(k+.5)/count,x=a[0]+dx*t+nx*.045,z=a[1]+dz*t+nz*.045;
    const planned=house.base+1.58+level*2.7;
    const y=entrances.windowLevel(x,planned,z,1.15,1.56,angle,Math.min(eave,planned+1.92));
    if(y===null)continue;

    plane('window',x,y,z,1.15,1.56,angle,0xffffff,(style+k)%3);counts.windows++;

   }

   if(style===4&&floors>=2){for(let k=0;k<=Math.min(4,count);k++){const t=k/Math.min(4,count),x=a[0]+dx*t+nx*.05,z=a[1]+dz*t+nz*.05;beam([x,house.base+2.85,z],[x,eave,z],.14,.12,0x5b4e3b);}for(let level=1;level<floors;level++)beam([a[0]+nx*.05,house.base+level*2.7+.25,a[1]+nz*.05],[b[0]+nx*.05,house.base+level*2.7+.25,b[1]+nz*.05],.15,.12,0x5b4e3b);}

  }

  edges.sort((a,b)=>a.dist-b.dist);const f=edges[0];if(!f)return;

  const threshold=Math.max(house.bottom+.08,ground(f.mx+f.nx*.35,f.mz+f.nz*.35)+.08);
  plane('door',f.mx+f.nx*.05,threshold+1.20,f.mz+f.nz*.05,1.34,2.4,f.angle);

  if(house.floors>=2&&house.id%3===0&&f.dist<20){

   const x=f.mx+f.nx*.4,z=f.mz+f.nz*.4,y=house.base+3.62,co=Math.cos(f.angle),si=Math.sin(f.angle);

   box('plain',x,y-.62,z,1.7,.13,.72,0xb3a48d,f.angle);

   beam([x-co*.82+f.nx*.32,y+.18,z+si*.82+f.nz*.32],[x+co*.82+f.nx*.32,y+.18,z-si*.82+f.nz*.32],.05,.05,0x3a403a);

   for(let k=0;k<7;k++){const t=-.8+k*1.6/6;beam([x+co*t+f.nx*.32,y-.58,z-si*t+f.nz*.32],[x+co*t+f.nx*.32,y+.18,z-si*t+f.nz*.32],.035,.035,0x39413a);}counts.balconies++;

  }

  if(house.id%4===0){const x=house.x,z=house.z,y=roofY([x,z]);box('ashlar',x,y+.45,z,.65,1,.65,0xc6ae92);box('plain',x,y+1.0,z,.83,.12,.83,0x82715b);counts.chimneys++;}

 }

 function clock(x,z,y){currentHouse=null;clockBuilder(x,z,y);}

 function church(house){currentHouse=null;churchBuilder.build(house);}

 function fronton(house){

  counts.fronton++;const origin=[COURT.x,COURT.z],angle=COURT.angle,co=Math.cos(angle),si=Math.sin(angle),L=COURT.halfLength*2,W=COURT.halfWidth*2,y=ground(...origin)+.035;

  // Reverse the playing end along the existing court. Its open street side,
  // geographic footprint and long-wall alignment remain fixed.
  const p=(u,v,h)=>[origin[0]-u*co+v*si,y+h,origin[1]+u*si+v*co];
  counts.frontonFrame={origin,angle,playingEnd:p(-L/2,0,0),openSide:p(0,W/2,0),reversedLongitudinally:true};

  const b=(key,u,v,h,w,hh,d,c,solid=false)=>{const a=p(u,v,h);box(key,a[0],a[1],a[2],w,hh,d,c,angle,solid);};

  // The long green playing wall and end wall; the public side is open.

  b('plain',0,0,-.16,L,.30,W,0x92978b,true);b('plain',0,-W/2,3.35,L,6.7,.30,0x315c42,true);b('plain',-L/2,0,3.35,.30,6.7,W,0x315d43,true);

  b('plain',0,-W/2+.18,5.9,L,.065,.045,0xbca95c);

  for(let i=0;i<10;i++){const u=-L/2+2+i*4.1;const a=p(u,-W/2+.19,.5),b=p(u,-W/2+.19,1.4);beam(a,b,.045,.045,0xd1bb61);}

  for(const v of [-5.8,5.8]){const a=p(-20,v,.025),b=p(20,v,.025);beam(a,b,.055,.035,0xe7e5d1);}

  for(const u of [-20,20])beam(p(u,-5.8,.03),p(u,5.8,.03),.06,.03,0xe7e5d1);

  // Outline follows the existing roof; no change to the fronton's playing direction.
  beam(p(-23,8.2,7.65),p(23,8.2,7.65),.12,.14,0x5f5e4d);
  beam(p(-23,0,9.15),p(23,0,9.15),.11,.11,0x78634a);

  // Two roof levels and visible timber rafters, as in the interior reference.

  quad('plain',p(-23,-8.2,7.3),p(23,-8.2,7.3),p(23,0,8.8),p(-23,0,8.8),0x9c825a);quad('plain',p(-23,0,9.15),p(23,0,9.15),p(23,8.2,7.65),p(-23,8.2,7.65),0x9d855f);quad('plain',p(-23,0,8.8),p(23,0,8.8),p(23,0,9.15),p(-23,0,9.15),0x80735c);
  quad('plain',p(-23,0,8.77),p(23,0,8.77),p(23,-8.2,7.27),p(-23,-8.2,7.27),0x6f5842);
  quad('plain',p(-23,8.2,7.62),p(23,8.2,7.62),p(23,0,9.12),p(-23,0,9.12),0x786752);

  const roofPoints=[p(-23,-8.2,7.3),p(23,-8.2,7.3),p(23,0,8.8),p(-23,0,8.8),p(-23,0,9.15),p(23,0,9.15),p(23,8.2,7.65),p(-23,8.2,7.65)];

  world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(roofPoints.flat()),new Uint32Array([0,1,2,0,2,3,4,5,6,4,6,7])));

  for(let i=0;i<9;i++){

   const u=-L/2+i*L/8;b('plain',u,W/2,3.55,.36,7.1,.38,0xcac8ba,true);

   beam(p(u,-W/2,7.2),p(u,0,8.7),.18,.19,0x9b713c);beam(p(u,0,8.7),p(u,W/2,7.2),.18,.19,0x9b713c);

   beam(p(u,-W/2,7.16),p(u,W/2,7.16),.15,.15,0x98713f);

  }

  // Roof underside is visible from the court; shared geometry avoids individual draw calls.

  for(const v of [-3.8,3.8])beam(p(-L/2,v,8.0),p(L/2,v,8.0),.12,.12,0x8f6938);

  for(const u of [-16,14]){

   // Portable red/white goals and sparse nets, seen in the photographs and video.

   const v=-W/2+.95,back=v-.80,net=0xa8b2a0;

   for(const du of [0,3]){for(let i=0;i<7;i++)b('plain',u+du,v,(i+.5)*.30,.10,.30,.10,i%2?0xeee9d5:0xa94636);beam(p(u+du,v,.08),p(u+du,back,.08),.055,.055,0xd5d9c8);beam(p(u+du,back,.08),p(u+du,back,1.95),.04,.04,0xc0c9b5);beam(p(u+du,v,2.1),p(u+du,back,1.95),.045,.045,0xc0c9b5);}

   for(let i=0;i<10;i++)b('plain',u+(i+.5)*.30,v,2.10,.30,.10,.10,i%2?0xeee9d5:0xa94636);

   const line=(a,c)=>{const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],L=Math.hypot(dx,dy,dz)||1,rr=.006;let nx=-dy/L*rr,ny=dx/L*rr;if(Math.abs(nx)+Math.abs(ny)<.001){nx=rr;ny=0;}quad('plain',[a[0]+nx,a[1]+ny,a[2]],[c[0]+nx,c[1]+ny,c[2]],[c[0]-nx,c[1]-ny,c[2]],[a[0]-nx,a[1]-ny,a[2]],net);};

   for(let du=0;du<=3.001;du+=.20)line(p(u+du,back,.08),p(u+du,back,1.95));

   for(let hh=.15;hh<2;hh+=.20){line(p(u,back,hh),p(u+3,back,hh));for(const du of [0,3])line(p(u+du,v,hh),p(u+du,back,hh*.93));}

  }

  // Static luminaires reuse the existing material batch, without extra light passes.

  for(const u of [-17,-6,6,17])for(const v of [-3.6,3.6]){beam(p(u,v,8.02),p(u,v,7.45),.022,.022,0x505c50);b('plain',u,v,7.40,1.15,.13,.25,0x7b8277);b('plain',u,v,7.325,1.02,.025,.19,0xf7f2d9);}

  for(let i=0;i<10;i++){const u=-L/2+2+i*4.1,v=-W/2+.205;for(let k=0;k<12;k++){const a=k*Math.PI/6,c=(k+1)*Math.PI/6;beam(p(u+.13*Math.cos(a),v,1.60+.13*Math.sin(a)),p(u+.13*Math.cos(c),v,1.60+.13*Math.sin(c)),.022,.022,0xcab651);}}

  // Concrete frame and the timber diagonals seen in the user's walkthrough.

  b('plain',0,W/2,5.05,L+.35,.36,.44,0xd4d0c2);b('plain',0,W/2,7.12,L+.35,.25,.40,0xcac7b9);

  const solidBeam=(a,b,w,d)=>{beam(a,b,w,d,0x92613e);const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),mid=new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(.5),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,dir.length()/2,d/2).setTranslation(...mid.toArray()).setRotation({x:q.x,y:q.y,z:q.z,w:q.w}));};

  for(let i=0;i<8;i++){if(i===3||i===4)continue;const u=-L/2+i*L/8;solidBeam(p(u+.30,W/2-.16,.18),p(u+L/8-.35,W/2-.16,4.90),.20,.24);beam(p(u,W/2+.05,.85),p(u+L/8,W/2+.05,4.80),.016,.016,0x788578);beam(p(u,W/2+.05,4.80),p(u+L/8,W/2+.05,.85),.016,.016,0x788578);}

  // Sparse safety mesh behind the timber: static strips remain in the same batch.

  for(let i=0;i<8;i++){if(i===3||i===4)continue;const a=-L/2+i*L/8,c=a+L/8,v=W/2+.04;solidFence(world,RAPIER,p(a,v,0),p(c,v,0),.55,4.92);for(let hh=1;hh<4.9;hh+=.45)quad('plain',p(a,v,hh),p(c,v,hh),p(c,v,hh+.009),p(a,v,hh+.009),0x75806f);for(let u=a+.4;u<c;u+=.55)quad('plain',p(u,v,.8),p(u+.009,v,.8),p(u+.009,v,4.9),p(u,v,4.9),0x75806f);}

  for(const side of [-1,1])b('stone',side*15.35,W/2+.17,.32,13.5,.64,.35,0xb3a58a,true);

  for(let u=-22.8;u<23;u+=1.15){beam(p(u,-8.2,7.38),p(u,0,8.88),.035,.035,0x9c7f59);beam(p(u,0,9.23),p(u,8.2,7.73),.035,.035,0x9c7f59);}

  for(let i=0;i<3;i++)b('plain',20.35+i*.52,-.8,(i+1)*.16,.52,(i+1)*.32,8.0,0xa7aaa0,true);

  for(const v of [-4.8,3.2]){beam(p(20.1,v,.85),p(21.7,v,1.45),.045,.045,0x586354);for(const u of [20.1,21.7])beam(p(u,v,.05),p(u,v,u>21?1.45:.85),.04,.04,0x586354);}

  finishFronton({p,b,quad,beam,materials,makeMat,lightAt,counts,L,W});

 }

 function flush(){currentHouse=null;streetCharacter.signs();referenceBuilder.streetFurniture();valleFacades.furniture();addSurveyedFurniture({box,beam,tri,quad,meshInto,counts},ground,mapData,structures);andoBuilder.build();riverFurniture.build();places.build();churchOutcrop({meshInto,counts,materials,world,RAPIER},ground);routeEnvironment.build();buildBackLots({quad,tri,beam,box,world,RAPIER,counts},ground,structures,mapData);aerialDetails();ruralDetails.build();addStreetLamps({box,beam,tri,lightAt,counts},ground,mapData,structures,scene.userData.lampPositions,andoState.entryProtection);let triangles=0;for(const [group,b]of groups){if(!b.pos.length)continue;const key=b.key;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.col,3));g.computeVertexNormals();materials[key].userData.snowKind=key==='roofTile'?'roof':key==='foliage'?'foliage':key==='grass'?'terrain':'object';const mesh=new THREE.Mesh(g,materials[key]);mesh.castShadow=!['window','door','fountainDamp','poolWater'].includes(key);mesh.receiveShadow=true;mesh.name='Ventrosa · '+group;if(b.near){g.computeBoundingSphere();mesh.userData.nearFacadeDetail={x:b.near[0],z:b.near[1],radius:150};}scene.add(mesh);triangles+=b.pos.length/9;}unit.dispose();counts.facadeRelief27=detail.counts;return {counts,triangles,batches:groups.size,ando:andoBuilder.report};}

 referenceBuilder=createRevilla({box,plane,lightAt,beam,quad,tri,meshInto,materials,makeMat,world,RAPIER,counts,registerEntry,refineOpening,nearOnly,doorLevel:entrances.doorLevel,windowLevel:entrances.windowLevel,revillaGround:andoState.revillaGround,plazaPreview:andoState.plazaPreview},ground,structures,mapData);

 const andoBuilder=createAndo({box,quad,tri,plane,beam,meshInto,world,RAPIER,counts,materials,makeMat,lightAt},ground,mapData,andoState);

 const riverFurniture=createRiverFurniture({box,beam,world,RAPIER,counts},andoState.river,BRIDGES,andoState.boundaryHeight);

 const routeFacades=createRouteFacades({materials,makeMat,lightWindow,lightAt,box,plane,beam,quad,tri,counts,registerEntry,refineOpening,nearOnly,numberPlaque,doorLevel:entrances.doorLevel,windowLevel:entrances.windowLevel,surfaceGround:andoState.surfaceGround||ground},andoState.anchorGround||ground,structures);

 const andoFacades=createAndoFacades({box,plane,beam,quad,tri,counts,nearOnly,registerEntry,doorLevel:entrances.doorLevel,windowLevel:entrances.windowLevel},ground,structures,mapData);

 const clockBuilder=createClockTower({box,plane,beam,quad,tri,meshInto,materials,makeMat,counts,world,RAPIER},ground,scene);
 const churchBuilder=createChurch({box,plane,beam,quad,tri,meshInto,world,RAPIER,counts,originalGround:andoState.anchorGround||ground,renderGround:andoState.renderGround||ground},ground);

 const routeEnvironment=createRouteEnvironment({box,plane,beam,quad,tri,meshInto,world,RAPIER,counts,lightAt},ground,structures,mapData,andoState.anchorGround||ground);
 const aerialDetails=()=>addAerialDetails({box,beam,quad,tri,counts},ground);

 const sheepfold=createSheepfold({box,plane,beam,quad,tri,counts,world,RAPIER,registerEntry,doorLevel:entrances.doorLevel},ground);
 const ruralDetails=createRuralDetails({box,quad,tri,beam,materials,makeMat,world,RAPIER,counts,plazaPreview:andoState.plazaPreview},ground,structures,mapData,andoState.rural);
 const places=createPlaces({box,plane,quad,tri,beam,meshInto,materials,makeMat,counts,world,RAPIER},ground,structures,mapData);
 const valleFacades=createValleFacades({box,plane,beam,quad,tri,meshInto,nearOnly,registerEntry,counts,world,RAPIER,doorLevel:entrances.doorLevel,windowLevel:entrances.windowLevel,lightAt},ground);
 return {facade,clock,church,fronton,flush,churchGateAnchor:churchBuilder.gateAnchor,churchGardenGateAnchor:churchBuilder.gardenGateAnchor,finishEntries:()=>entrances.build()};

}

function pointInside(x,z,ring){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}

