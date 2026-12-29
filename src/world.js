import {POOL_CUT,poolGround} from './municipal-pool.js';
import {COURT,COURT_RING,COURT_WALK,makeFrontonGround} from './fronton-ground.js';
import {surveyedRoof} from './village-roofs.js';
import {MAESTRO_ID,MAESTRO_POI} from './maestro.js';
import {ERMITA_ID,ERMITA_DESTINATION} from './ermita.js';
import {createFountainFlow} from './fountain-flow.js';
import {addRiverDetails,createRiverWater,finishRiverBed} from './river-visual.js';
import {addAsphaltWear} from './asphalt-wear.js';
import {finishTerrain,finishSurface,foliageMaterial,leafCrownGeometry,addGroundPlants} from './visual-finish.js';
import {cutIndex} from './cut-index.js';
import {makeRevillaGround} from './revilla-ground.js';
import {solidFence} from './fence-collision.js';
import {mergeParts,partBox} from './geometry-kit.js';
import {isLlanoPaving,municipalJoints} from './survey-surfaces.js';
import {makeRuralState,CLOCK_LINK} from './rural-details.js';
import {ROUTE_FACADES} from './route-facades.js';
import {makeStreetSurfaces,CHURCH_WALL_PATH} from './street-surfaces.js';
import {createChurchGate} from './church-gate.js';
import {CEMETERY} from './aerial-details.js';
import {placePlacitaHouses} from './street-houses.js';
import {groundPatch} from './ground-patch.js';
import {VALLE_ROAD,VALLE_DESTINATIONS,valleSections} from './valle-survey.js';
import {isVallePaving,vallePaving} from './valle-paving.js';
import {STREET_DESTINATIONS,surveyedSurface} from './street-survey.js';
import {paintSurveyedStreet} from './street-paving.js';
import {WOOD_SITES,POOL_BAR,CUTTABLE_TREES,BOAR_HOMES,DEER_HOMES} from './game-data.js';
import * as THREE from 'three';

import RAPIER from '@dimforge/rapier3d-compat';

import { createArchitecture, surfaceTexture, surfaceNormal } from './architecture.js';

import { applyRevillaProfiles } from './revilla.js';

import { WOOD_SITE, WOOD_SPAWN, HUNT_SPAWN } from './activities.js';

import { CHURCH_APPROACH } from './iglesia.js';

import { makeAndoState } from './ando.js';

import { makeRiverState, subtractConvex } from './rio.js';

export function sampleGrid(g,x,z){

 let u=(x-g.x0)/g.step,v=(z-g.z0)/g.step;

 u=THREE.MathUtils.clamp(u,0,g.cols-1.001);v=THREE.MathUtils.clamp(v,0,g.rows-1.001);

 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h=g.heights,s=g.cols;

 return (h[j*s+i]*(1-a)+h[j*s+i+1]*a)*(1-b)+(h[(j+1)*s+i]*(1-a)+h[(j+1)*s+i+1]*a)*b;

}

export function inside(x,z,ring){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){

 const a=ring[i],b=ring[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;

}return hit;}

function rand(seed){let s=seed>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}

function texture(kind){

 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),r=rand(kind==='stone'?17:81);

 ctx.fillStyle=kind==='stone'?'#d4c7ad':'#ab6850';ctx.fillRect(0,0,256,256);

 if(kind==='gravel'){

  ctx.fillStyle='#aaa28d';ctx.fillRect(0,0,256,256);

  for(let i=0;i<3700;i++){const x=r()*256,y=r()*256,s=.4+r()*2.7,v=119+r()*90;ctx.fillStyle=`rgb(${v+8},${v+3},${v-10})`;ctx.beginPath();ctx.ellipse(x,y,s,s*.62,r()*3,0,Math.PI*2);ctx.fill();}

 }else if(kind==='stone'){

  for(let row=0;row<9;row++)for(let col=-1;col<7;col++){

   const x=col*46+(row%2)*23,y=row*30,w=39+r()*9,h=23+r()*6,v=142+r()*66;

   ctx.fillStyle=`rgb(${v+18},${v+8},${v-10})`;ctx.fillRect(x+1,y+1,w,h);

   ctx.strokeStyle='rgba(75,67,48,.16)';ctx.strokeRect(x+1,y+1,w,h);

  }

 }else{

  for(let y=0;y<256;y+=16)for(let x=-8;x<256;x+=13){

   const v=110+r()*45;ctx.fillStyle=`rgb(${v+50},${v},${v-20})`;ctx.fillRect(x+(y%32?6:0),y,11,14);

   ctx.fillStyle='rgba(243,199,145,.2)';ctx.fillRect(x+(y%32?6:0),y,3,14);

  }

 }

 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;

}

function batch(){return {pos:[],uv:[],colors:[]};}

function triangle(b,a,c,d,color,uv){for(let i=0;i<3;i++){const p=[a,c,d][i];b.pos.push(...p);b.colors.push(color.r,color.g,color.b);b.uv.push(...(uv?.[i]||[p[0]/3,p[2]/3]));}}

function geometry(b){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.colors,3));g.computeVertexNormals();return g;}

function meshBatch(scene,b,material){if(material.polygonOffset)material.userData.snowKind='street';const mesh=new THREE.Mesh(geometry(b),material);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;}

export async function makeWorld(scene,terrainData,buildingData,mapData,orthoTexture,plazaPreview=false){

 await RAPIER.init();const world=new RAPIER.World({x:0,y:-18,z:0});world.timestep=1/60;

 const town={...terrainData.town,heights:terrainData.town.heights.slice()},ctx=terrainData.context;

 // Flatten the actual court and blend an approach into the existing terrain.

 const courtY=sampleGrid(town,COURT.x,COURT.z),ca=Math.cos(COURT.angle),sa=Math.sin(COURT.angle);

 for(let j=0;j<town.rows;j++)for(let i=0;i<town.cols;i++){

  const dx=town.x0+i*town.step+28.5,dz=town.z0+j*town.step+15.2,u=dx*ca-dz*sa,v=dx*sa+dz*ca;

  const side=Math.max(0,Math.abs(u)-22.2),across=v>7.7?(v-7.7)/6:Math.max(0,-v-7.7)/1.5;

  const weight=Math.max(0,1-Math.max(side/1.5,across));

  if(weight>0){const ix=j*town.cols+i;town.heights[ix]=THREE.MathUtils.lerp(town.heights[ix],courtY,weight);}

 }

 // Original MDT samples refer to pixel centres, not the outer raster corner.

 const context={...ctx,x0:ctx.x0+2.5,z0:ctx.z0+2.5};

 const anchorTown={...town,heights:town.heights.slice()};
 const baseGround=(x,z)=>x>=town.x0&&x<=town.x0+800&&z>=town.z0&&z<=town.z0+800?sampleGrid(anchorTown,x,z):sampleGrid(context,x,z);

 const andoState=makeAndoState(baseGround),riverState=makeRiverState(andoState.ground,mapData);
 const structures=placePlacitaHouses(applyRevillaProfiles(buildingData.buildings,baseGround),baseGround);
 const revillaPlaza=mapData.plazas.find(p=>p.name==='Plaza de La Revilla'),revillaSquare=revillaPlaza.ring;
 const streetAllowed=(x,z)=>!andoState.contains(x,z)&&!inside(x,z,revillaSquare)&&!inside(x,z,COURT_RING);
 const grading=makeStreetSurfaces(andoState.ground,mapData,structures,streetAllowed);
 const graded=(x,z)=>riverState.replaces(x,z)?riverState.ground(x,z):grading.ground(x,z);
 const frontage=makeFrontonGround(graded,courtY);
 const ruralState=makeRuralState((x,z)=>poolGround(frontage,x,z),mapData);
 const revillaGround=makeRevillaGround(revillaPlaza,structures,ruralState.ground);
 const surfaceGround=(x,z)=>revillaGround.grade(x,z,ruralState.ground(x,z));
 let entranceState=null;
 const ground=(x,z)=>revillaGround.height(x,z)??(entranceState?entranceState.ground(x,z):groundBeforeEntries(x,z));
 const terrainColliders=new Set(),bridgeDecks=[];
 for(let j=0;j<town.rows;j++)for(let i=0;i<town.cols;i++){
  const x=town.x0+i*town.step,z=town.z0+j*town.step;
  if(x>-140&&x<218&&z>-240&&z<184&&!riverState.replaces(x,z))town.heights[j*town.cols+i]=surfaceGround(x,z);
 }
 andoState.anchorGround=andoState.ground;andoState.rural=ruralState;
 // Subdivide both approaches, with shared fine and coarse boundary heights.
 const regions=[[47.5,125,-152.5,-82.5],[-58,12,-36,12],[-85,-43,60,111]];
 function detailDistance(x,z){
  let distance=-Infinity;
  for(const [left,right,top,bottom] of regions)distance=Math.max(distance,Math.min(x-left,right-x,z-top,bottom-z));
  return distance;
 }
 const detailCell=(x,z)=>detailDistance(x,z)>0;
 const triangleY=(a,b,h)=>a+b<=1?h[0]+(h[1]-h[0])*a+(h[2]-h[0])*b:h[3]+(h[2]-h[3])*(1-a)+(h[1]-h[3])*(1-b);
 const detailStep=4,detailSamples=new Map();
 function terrainDetail(i,j){
  const k=j*town.cols+i;if(detailSamples.has(k))return detailSamples.get(k);
  const x=town.x0+i*town.step,z=town.z0+j*town.step,hh=town.heights,n=town.cols;
  const coarse=[hh[k],hh[k+1],hh[k+n],hh[k+n+1]],h=[];
  for(let b=0;b<=detailStep;b++)for(let a=0;a<=detailStep;a++){
   const u=a/detailStep,v=b/detailStep,y=triangleY(u,v,coarse),xx=x+town.step*u,zz=z+town.step*v;
   const d=detailDistance(xx,zz);
   h.push(THREE.MathUtils.lerp(y,surfaceGround(xx,zz),THREE.MathUtils.smoothstep(d,.01,2.5)));
  }
  detailSamples.set(k,h);return h;
 }
 andoState.renderGround=(x,z)=>{
  const u=THREE.MathUtils.clamp((x-town.x0)/town.step,0,town.cols-1.001),v=THREE.MathUtils.clamp((z-town.z0)/town.step,0,town.rows-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*town.cols+i,hh=town.heights,n=town.cols;
  if(!detailCell(town.x0+(i+.5)*town.step,town.z0+(j+.5)*town.step))return triangleY(a,b,[hh[k],hh[k+1],hh[k+n],hh[k+n+1]]);
  const h=terrainDetail(i,j),m=detailStep+1,aa=a*detailStep,bb=b*detailStep,jj=Math.floor(bb),ii=Math.floor(aa),ix=jj*m+ii;
  return triangleY(aa-ii,bb-jj,[h[ix],h[ix+1],h[ix+m],h[ix+m+1]]);
 };

 const groundBeforeEntries=(x,z)=>{
  const inTown=x>=town.x0&&x<=town.x0+800&&z>=town.z0&&z<=town.z0+800;
  if(inTown)return riverState.replaces(x,z)||andoState.contains(x,z)?surfaceGround(x,z):andoState.renderGround(x,z);
  const step=context.step*2,cols=Math.floor((context.cols-1)/2)+1,rows=Math.floor((context.rows-1)/2)+1;
  const u=(x-context.x0)/step,v=(z-context.z0)/step;
  if(u<0||v<0||u>=cols-1||v>=rows-1)return surfaceGround(x,z);
  const i=Math.floor(u),j=Math.floor(v),k=2*j*context.cols+2*i,h=context.heights,stride=context.cols*2;
  return triangleY(u-i,v-j,[h[k],h[k+2],h[k+stride],h[k+stride+2]]);
 };
 andoState.surfaceGround=groundBeforeEntries;
 andoState.revillaGround=revillaGround;
 andoState.entryProtection=(x,z)=>riverState.replaces(x,z)||andoState.contains(x,z)||inside(x,z,COURT_RING)||inside(x,z,POOL_CUT)||revillaGround.height(x,z)!==null;
 andoState.detailCell=detailCell;

 // Compose exact cuts; original terrain outside these three small areas survives.

 const revillaCuts=cutIndex(revillaGround.cuts);
 const surfaceCuts=[...grading.cuts,...ruralState.cuts,...revillaGround.cuts],nearbyCuts=cutIndex(surfaceCuts);
 function cutTerrain(triangle){const park=andoState.cutTerrainTriangle(triangle),parts=park??[triangle],result=[];let changed=park!==null;for(const part of parts){const court=subtractConvex(part,COURT_RING);if(court!==null)changed=true;for(const courtPart of court??[part]){const pool=subtractConvex(courtPart,POOL_CUT);if(pool!==null)changed=true;for(const fragment of pool??[courtPart]){const cut=riverState.cutTerrainTriangle(fragment);if(cut!==null){changed=true;result.push(...cut);}else result.push(fragment);}}}let walked=result;for(const ring of nearbyCuts(triangle)){const next=[];for(const tri of walked){const cut=subtractConvex(tri,ring);if(cut!==null){changed=true;next.push(...cut);}else next.push(tri);}walked=next;}if(entranceState){let fragments=walked;for(const entry of entranceState.candidates(triangle)){if(!entry.cut)continue;const next=[];for(const tri of fragments){const cut=subtractConvex(tri,entry.ring);if(cut!==null){changed=true;next.push(...cut);}else next.push(tri);}fragments=next;}return changed?fragments:null;}return changed?walked:null;}

 for(const p of [{id:'ref/sheepfold',name:'Redil de ovejas',x:54.98,z:-232.48},{id:'ref/wood-entry',name:'Leña del camino al bar',x:WOOD_SITES[1].x,z:WOOD_SITES[1].z},{id:'ref/forest',name:'Árboles para talar',x:CUTTABLE_TREES[0].x,z:CUTTABLE_TREES[0].z},{id:POOL_BAR.id,name:POOL_BAR.name,x:POOL_BAR.x,z:POOL_BAR.z}])if(!mapData.pois.some(v=>v.id===p.id))mapData.pois.push({...p,y:ground(p.x,p.z)});
 if(!mapData.pois.some(p=>p.id==='ref/monte-leña'))mapData.pois.push({id:'ref/monte-leña',name:'Monte · tala',x:-6.85,z:232.7,y:ground(-6.85,232.7)});
 for(const p of [{id:'ref/wood',name:'Leña junto a la fuente',x:WOOD_SITE.x,z:WOOD_SITE.z},{id:'ref/hunting',name:'Camino del monte',x:HUNT_SPAWN.x,z:HUNT_SPAWN.z},{id:'ref/church-approach',name:'Subida de la iglesia',x:CHURCH_APPROACH[0][0],z:CHURCH_APPROACH[0][1]}])if(!mapData.pois.some(v=>v.id===p.id))mapData.pois.push({...p,y:ground(p.x,p.z)});

 for(const p of andoState.navigation)if(!mapData.pois.some(v=>v.id===p.id))mapData.pois.push({...p,y:ground(p.x,p.z)});

 for(const p of [{name:'El bar de la Revilla',id:'ref/bar',x:-55.529,z:83.102},{name:'Asador de Casa la Cal',id:'ref/asador',x:-26.2,z:146.5},{name:'Casa la Cal 7 · vallado',id:'ref/casalacal7',x:-8.8,z:145.22},{name:'Revilla 23',id:'ref/revilla23',x:-25.2,z:103.81}])if(!mapData.pois.some(v=>v.id===p.id))mapData.pois.push({...p,y:ground(p.x,p.z)});

 for(const p of [{id:'ref/clock-path',name:'Camino al reloj · arco de piedra',x:CLOCK_LINK[0][0],z:CLOCK_LINK[0][1]},{id:'ref/llano-gardens',name:'Huertos frente a Llano 3',x:105,z:-73}])if(!mapData.pois.some(v=>v.id===p.id))mapData.pois.push({...p,y:ground(p.x,p.z)});
 for(const p of [...VALLE_DESTINATIONS,...STREET_DESTINATIONS])if(!mapData.pois.some(v=>v.id===p.id))mapData.pois.push({...p,y:ground(p.x,p.z)});
 if(!mapData.pois.some(p=>p.id===CEMETERY.id))mapData.pois.push({...CEMETERY,y:ground(CEMETERY.x,CEMETERY.z)});
 const [churchWallX,churchWallZ]=CHURCH_WALL_PATH[0];
 if(!mapData.pois.some(p=>p.id==='ref/church-wall'))mapData.pois.push({id:'ref/church-wall',name:'Verja del jardín · hacia el Ayuntamiento',x:churchWallX,z:churchWallZ,y:ground(churchWallX,churchWallZ)});
 const ortho=await orthoTexture;ortho.colorSpace=THREE.SRGBColorSpace;ortho.anisotropy=8;

 const earthMat=finishTerrain(new THREE.MeshStandardMaterial({map:ortho,roughness:1,color:0xffffff}));

 const farMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});earthMat.userData.snowKind=farMat.userData.snowKind='terrain';

 let terrainTriangles=0;

 function terrainMesh(g,far=false){

  const p=[],uv=[],colors=[],indices=[],step=far?2:1,cols=Math.floor((g.cols-1)/step)+1,rows=Math.floor((g.rows-1)/step)+1;

  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){

   const x=g.x0+i*g.step*step,z=g.z0+j*g.step*step,y=sampleGrid(g,x,z);

   p.push(x,y,z);uv.push((x-town.x0)/800,1-(z-town.z0)/800);

   const noise=Math.sin(x*.13+Math.cos(z*.08))*Math.sin(z*.11)*.025;

   colors.push(.48+noise,.49+noise,.30+noise);

  }

  const vertex=(x,y,z)=>{const id=p.length/3;p.push(x,y,z);uv.push((x-town.x0)/800,1-(z-town.z0)/800);colors.push(.48,.49,.30);return id;};
  for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){

   const x=g.x0+(i+.5)*g.step*step,z=g.z0+(j+.5)*g.step*step;

   if(far&&x>town.x0+1&&x<town.x0+799&&z>town.z0+1&&z<town.z0+799)continue;

   const a=j*cols+i,b=a+1,c=a+cols,d=c+1;

   const detailed=!far&&detailCell(x,z),triangles=detailed?[]:[[a,c,b],[b,c,d]];
   if(detailed){
    const h=terrainDetail(i,j),n=detailStep+1,start=p.length/3;
    for(let v=0;v<n;v++)for(let u=0;u<n;u++)vertex(g.x0+(i+u/detailStep)*g.step,h[v*n+u],g.z0+(j+v/detailStep)*g.step);
    for(let v=0;v<detailStep;v++)for(let u=0;u<detailStep;u++){
     const a=start+v*n+u,b=a+1,c=a+n,d=c+1;triangles.push([a,c,b],[b,c,d]);
    }
   }
   for(const t of triangles){
    const points=t.map(k=>p.slice(k*3,k*3+3));
    const clipped=far&&!entranceState.candidates(points).length?null:cutTerrain(points);
    if(clipped===null)indices.push(...t);
    else for(const [a,b,c] of clipped){
     const area=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
     if(Math.abs(area)>1e-8)indices.push(vertex(...a),vertex(...b),vertex(...c));
    }
   }

  }

  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geom.setIndex(indices);geom.computeVertexNormals();

  if(!far){
   const normals=geom.attributes.normal;
   for(let i=0;i<normals.count;i++){
    const x=p[i*3],z=p[i*3+2];if(!detailCell(x,z))continue;
    const h=.55,nx=andoState.renderGround(x-h,z)-andoState.renderGround(x+h,z),nz=andoState.renderGround(x,z-h)-andoState.renderGround(x,z+h),length=Math.hypot(nx,h*2,nz);
    normals.setXYZ(i,nx/length,h*2/length,nz/length);
   }
  }

  // Keep the collider whole. Only the renderer needs a set of small bounds.
  const chunks = new Map(), chunkSize = far ? 160 : 60;
  for(let i=0;i<indices.length;i+=3){
   const v=indices[i]*3, key=Math.floor(p[v]/chunkSize)+','+Math.floor(p[v+2]/chunkSize);
   if(!chunks.has(key))chunks.set(key,[]);
   chunks.get(key).push(indices[i],indices[i+1],indices[i+2]);
  }
  const attributes=Object.entries(geom.attributes);
  for(const vertices of chunks.values()){
   const chunk = new THREE.BufferGeometry(), lookup=new Map();
   const localIndices=vertices.map(index=>{
    if(!lookup.has(index))lookup.set(index,lookup.size);
    return lookup.get(index);
   });
   for(const [name,source] of attributes){
    const size=source.itemSize, values=new Float32Array(lookup.size*size);
    for(const [index,local] of lookup){
     for(let k=0;k<size;k++)values[local*size+k]=source.array[index*size+k];
    }
    chunk.setAttribute(name,new THREE.BufferAttribute(values,size));
   }
   chunk.setIndex(localIndices);
   const mesh=new THREE.Mesh(chunk,far?farMat:earthMat);
   mesh.receiveShadow=true;
   scene.add(mesh);
  }
  geom.dispose();

  const groundCollider=world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(p),new Uint32Array(indices)));
  terrainColliders.add(groundCollider.handle);terrainTriangles+=indices.length/3;

 }

 // Terrain is emitted after exact entrance cut-outs have been collected.

 const stoneTex=surfaceTexture('rubble'),tileTex=texture('tile');

 const architecture=createArchitecture(scene,world,RAPIER,ground,structures,mapData,{...andoState,river:riverState,bridgeDecks,plazaPreview});

 const banks=batch(),bed=batch(),retaining=batch(),bedCross=[];

 for(const panel of riverState.panels){
  const [a,b,c,d]=panel.points,bottom=panel.band===3;
  const data=panel.stone?retaining:bottom?bed:banks;
  const color=new THREE.Color(panel.stone?0xaca08a:bottom?0xb8a284:0x9cac75);
  const u=riverState.distances[panel.index],v=riverState.distances[panel.index+1];
  const uv=panel.stone?[[u,a[1]],[v,b[1]],[v,c[1]],[u,d[1]]]:[a,b,c,d].map(([x,,z])=>[x/1.65,z/1.65]);
  triangle(data,a,b,c,color,[uv[0],uv[1],uv[2]]);
  triangle(data,a,c,d,color,[uv[0],uv[2],uv[3]]);
  if(bottom)bedCross.push(0,0,1,0,1,1);
 }

 for(const [data,material] of [
  [banks,new THREE.MeshStandardMaterial({map:texture('gravel'),vertexColors:true,roughness:.95,side:THREE.DoubleSide})],
  [bed,finishRiverBed(new THREE.MeshStandardMaterial({map:texture('gravel'),vertexColors:true,roughness:.84,side:THREE.DoubleSide}))],
  [retaining,new THREE.MeshStandardMaterial({map:stoneTex,vertexColors:true,roughness:1,side:THREE.DoubleSide})]
 ]){

  const mesh=meshBatch(scene,data,material),g=mesh.geometry,vertices=g.attributes.position.array,indices=[];
  if(data===bed)g.setAttribute('riverCross',new THREE.Float32BufferAttribute(bedCross,1));

  for(let i=0;i<vertices.length/3;i+=3){const k=i*3,up=(vertices[k+5]-vertices[k+2])*(vertices[k+6]-vertices[k])-(vertices[k+3]-vertices[k])*(vertices[k+8]-vertices[k+2]);indices.push(...(up>=0?[i,i+1,i+2]:[i,i+2,i+1]));}

  world.createCollider(RAPIER.ColliderDesc.trimesh(vertices,new Uint32Array(indices)));

 }

 const walls=batch(),surveyWalls=batch(),roofs=batch(),metalRoofs=batch(),roads=batch(),asphalt=batch(),concrete=batch(),setts=batch(),cobbles=batch(),drains=batch(),windowTransforms=[],doorTransforms=[];

 const surveyStone=surfaceTexture('villageStone'),surveyMat=new THREE.MeshStandardMaterial({map:surveyStone,normalMap:surfaceNormal(surveyStone),normalScale:new THREE.Vector2(.38,.38),vertexColors:true,roughness:1,side:THREE.DoubleSide});
 const wallMat=new THREE.MeshStandardMaterial({map:stoneTex,normalMap:surfaceNormal(stoneTex),normalScale:new THREE.Vector2(.28,.28),vertexColors:true,roughness:.95,side:THREE.DoubleSide});

 const roofMat=new THREE.MeshStandardMaterial({map:tileTex,vertexColors:true,roughness:.95,side:THREE.DoubleSide});roofMat.userData.snowKind='roof';
 const metalRoofMat=new THREE.MeshStandardMaterial({map:surfaceTexture('corrugatedRoof'),vertexColors:true,roughness:.80,side:THREE.DoubleSide});
 metalRoofMat.userData.snowKind='roof';
 const roofSurvey={hip:0,gable:0,shed:0,metal:0};

 const tmp=new THREE.Object3D();

 function cube(w,h,d,color,x,y,z,collision=false){

  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.9}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);

  if(collision)world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));return m;

 }

 // Gables follow each real footprint. The ridge direction is estimated from its longest side.

 let clockBuilt=false;
 const buildingContact={checked:structures.length,foundations:0};
 function foundationBottom(house){
  let low=house.bottom;
  for(let i=0;i<house.ring.length;i++){
   const a=house.ring[i],b=house.ring[(i+1)%house.ring.length],parts=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.9);
   for(let j=0;j<parts;j++){
    const t=j/parts,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
    low=Math.min(low,groundBeforeEntries(x,z)-.13);
   }
  }
  if(low<house.bottom-.06)buildingContact.foundations++;
  return low;
 }

 for(const house of structures){

  if(house.special==='clock'){architecture.clock(house.x,house.z,Math.max(house.base,ground(house.x,house.z)));clockBuilt=true;continue;}

  if(house.special==='fronton'){architecture.fronton(house);continue;}
  if(house.special==='church'){architecture.church(house);continue;}

  const r=rand(house.id),ring=house.ring,color=house.reference?new THREE.Color(house.reference.type.startsWith('bar-')?0xe2dccb:house.reference.type==='valle-tall'?0xc7b093:0xd2c5ad):new THREE.Color().setHSL(.10+r()*.025,.07+r()*.08,.64+r()*.11),roofColor=new THREE.Color().setHSL(.035+r()*.025,.20,.62+r()*.13);

  const bottom=foundationBottom(house);
  const wallBatch=!house.reference&&!house.photoCalibrated&&!ROUTE_FACADES[house.id]&&house.id!==922940&&!POOL_BAR.buildingIds.includes(house.id)?surveyWalls:walls;
  let longest=0,axis=[1,0];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len>longest){longest=len;axis=[(b[0]-a[0])/len,(b[1]-a[1])/len];}}

  if(house.photoCalibrated){const dx=ring[1][0]-ring[0][0],dz=ring[1][1]-ring[0][1],len=Math.hypot(dx,dz);axis=[dx/len,dz/len];}

  if(house.reference?.address?.startsWith('Casa la Cal')){const f=house.reference.front,len=Math.hypot(...f);axis=[f[1]/len,-f[0]/len];}

  const normal=[-axis[1],axis[0]],vals=ring.map(p=>p[0]*normal[0]+p[1]*normal[1]),lo=Math.min(...vals),hi=Math.max(...vals),middle=(lo+hi)/2;

  const rise=house.noRoof||house.reference?.type==='lavadero'?0:house.special==='fronton'?1.7:Math.min(2.6,(hi-lo)*.28),eave=house.base+house.height;

  const survey=surveyedRoof(house,axis,normal,eave,rise);
  if(survey){roofSurvey[survey.shape]++;if(survey.cover==='metal')roofSurvey.metal++;roofColor.setHex(survey.tint);}
  const roofBatch=survey?.cover==='metal'?metalRoofs:roofs;
  const finishRoofTriangle=pts=>triangle(roofBatch,...pts,roofColor,pts.map(([x,,z])=>[(x*axis[0]+z*axis[1])/2,(x*normal[0]+z*normal[1])/2.3]));
  const roofY=p=>survey?survey.height(p):[ERMITA_ID,MAESTRO_ID].includes(house.id)?eave:eave+rise*Math.max(0,1-Math.abs(p[0]*normal[0]+p[1]*normal[1]-middle)/Math.max(.01,(hi-lo)/2));

  const splitRing=[];

  for(let i=0;i<ring.length;i++){

   const a=ring[i],b=ring[(i+1)%ring.length],va=a[0]*normal[0]+a[1]*normal[1]-middle,vb=b[0]*normal[0]+b[1]*normal[1]-middle;splitRing.push(a);

   if(va*vb<0){const t=va/(va-vb);splitRing.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}

  }

  for(let i=0;i<splitRing.length;i++){

   const a=splitRing[i],b=splitRing[(i+1)%splitRing.length],A=[a[0],bottom,a[1]],B=[b[0],bottom,b[1]],C=[b[0],roofY(b),b[1]],D=[a[0],roofY(a),a[1]],len=Math.hypot(b[0]-a[0],b[1]-a[1]);

   if(house.id===ERMITA_ID&&(a[0]+b[0])*.5>-113)continue;
   if(house.id===922940){world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array([...A,...B,...D,...B,...C,...D]),new Uint32Array([0,1,2,3,4,5])));continue;}
   triangle(wallBatch,A,B,D,color,[[0,0],[len/3,0],[0,(D[1]-bottom)/3]]);triangle(wallBatch,B,C,D,color,[[len/3,0],[len/3,(C[1]-bottom)/3],[0,(D[1]-bottom)/3]]);

  }

  if(survey?.faces){for(const face of survey.faces)finishRoofTriangle(face);}
  else if([ERMITA_ID,MAESTRO_ID].includes(house.id)){
   const apex=[house.x,eave+(house.id===MAESTRO_ID?1.7:1.55),house.z];
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],overshoot=([x,z])=>[x+Math.sign(x-house.x)*.22,eave,z+Math.sign(z-house.z)*.22];
    triangle(roofs,overshoot(a),overshoot(b),apex,new THREE.Color(0xc8b599));
   }
  }else if(house.reference?.type==='lavadero'){

   const apex=[house.x,eave+.85,house.z];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];triangle(roofs,[a[0],eave,a[1]],[b[0],eave,b[1]],apex,roofColor);}

  }else if(!house.noRoof)for(const sign of [-1,1]){

   const clipped=[];

   for(let i=0;i<splitRing.length;i++){const p=splitRing[i];if(sign*(p[0]*normal[0]+p[1]*normal[1]-middle)>=-.0001)clipped.push(p);}

   if(clipped.length>=3){const tris=THREE.ShapeUtils.triangulateShape(clipped.map(p=>new THREE.Vector2(...p)),[]);for(const tri of tris){const pts=tri.map(i=>clipped[i]);if(survey)finishRoofTriangle(pts.map(p=>[p[0],roofY(p)+.06,p[1]]));else triangle(roofs,...pts.map(p=>[p[0],roofY(p)+.06,p[1]]),roofColor);}}

  }

  if(house.special==='church')architecture.church(house);

  else architecture.facade(house,roofY,eave);

 }

 if(!clockBuilt){const p=mapData.pois.find(p=>p.id==='way/447732010');architecture.clock(p.x,p.z,p.y);}

 // The two coloured bar facades share one shallow hipped roof in the references.

 const bar=structures.filter(h=>h.reference?.type.startsWith('bar-'));

 if(bar.length){const points=bar.flatMap(h=>h.ring).map(p=>p.slice()).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lower=[],upper=[];

  for(const p of points){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}for(const p of [...points].reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}const hull=lower.slice(0,-1).concat(upper.slice(0,-1)),eave=bar[0].base+bar[0].height,apex=[hull.reduce((s,p)=>s+p[0],0)/hull.length,eave+1.35,hull.reduce((s,p)=>s+p[1],0)/hull.length];for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length];triangle(roofs,[a[0],eave,a[1]],[b[0],eave,b[1]],apex,new THREE.Color(0xc8b091));}

 }

 const wallsMesh=meshBatch(scene,walls,wallMat),surveyMesh=meshBatch(scene,surveyWalls,surveyMat),roofMesh=meshBatch(scene,roofs,roofMat),metalMesh=meshBatch(scene,metalRoofs,metalRoofMat);

 for(const mesh of [wallsMesh,surveyMesh,roofMesh,metalMesh]){const g=mesh.geometry;world.createCollider(RAPIER.ColliderDesc.trimesh(g.attributes.position.array,new Uint32Array(Array.from({length:g.attributes.position.count},(_,i)=>i))));}

 entranceState=architecture.finishEntries();

 const asphaltSegments=[];
 const pavedBatches=new Map(),valle=mapData.roads.find(road=>road.id===VALLE_ROAD);
 // Paint pavement on the same triangles used for terrain collision, excluding
 // the replaced threshold areas so no road panels can pass through a door.
 function paintStreet(b,points,tint,uv){
  if(points.some(p=>!p.every(Number.isFinite)))return;
  let pieces=[points];
  for(const entry of entranceState.candidates(points)){
   if(!entry.cut)continue;
   pieces=pieces.flatMap(t=>subtractConvex(t,entry.ring)??[t]);
  }
  for(const ring of revillaCuts(points))pieces=pieces.flatMap(t=>subtractConvex(t,ring)??[t]);
  const [a,c,d]=points,den=(c[0]-a[0])*(d[2]-a[2])-(d[0]-a[0])*(c[2]-a[2]);
  if(Math.abs(den)<1e-8)return;
  for(const t of pieces){
   const area=(t[1][0]-t[0][0])*(t[2][2]-t[0][2])-(t[2][0]-t[0][0])*(t[1][2]-t[0][2]);
   if(Math.abs(area)<1e-8)continue;
   const projected=uv&&t.map(([x,,z])=>{
    const f=((x-a[0])*(d[2]-a[2])-(z-a[2])*(d[0]-a[0]))/den;
    const g=((c[0]-a[0])*(z-a[2])-(c[2]-a[2])*(x-a[0]))/den;
    return uv[0].map((v,i)=>v+(uv[1][i]-v)*f+(uv[2][i]-v)*g);
   });
   triangle(b,...t,tint,projected);
  }
 }
 function addPaving(key,points,tint,uv){
  if(!pavedBatches.has(key))pavedBatches.set(key,batch());
  paintStreet(pavedBatches.get(key),points,new THREE.Color(tint),uv);
 }
 if(valle)vallePaving(valle.points,groundBeforeEntries,addPaving,detailCell);
 const cornerPassage=[[-49.32,70.23],[-45.60,67.59],[-42.86,64.78],[-44.01,62.63],[-48.83,65.80],[-51.79,68.04]];
 const cornerYard=new THREE.Color(0xbdb6a4);
 for(const ring of [[cornerPassage[0],cornerPassage[1],cornerPassage[4],cornerPassage[5]],[cornerPassage[1],cornerPassage[2],cornerPassage[3],cornerPassage[4]]]){
  for(const [a,b,c] of groundPatch(ring,groundBeforeEntries,.047,detailCell))paintStreet(setts,[a,c,b],cornerYard);
 }
 const frontonWalk=new THREE.Color(0xc3b9a2);
 for(const points of groundPatch(COURT_WALK,groundBeforeEntries,.034,detailCell)){
  const [a,b,c]=points;paintStreet(concrete,[a,c,b],frontonWalk);
 }
 for(const road of mapData.roads){
  if(!road.points.some(p=>surveyedSurface(road,p[0],p[2])))continue;
  paintSurveyedStreet(road,groundBeforeEntries,(x,z)=>riverState.replaces(x,z),addPaving,detailCell);
 }
 for(const [key,data] of pavedBatches){
  const mesh=meshBatch(scene,data,new THREE.MeshStandardMaterial({map:surfaceTexture(key),vertexColors:true,roughness:.96,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
  mesh.name='Pavimento de las calles · '+key;mesh.castShadow=false;mesh.receiveShadow=true;
 }
 for(const road of mapData.roads){

  const color=new THREE.Color(['path','track','footway'].includes(road.kind)?0xada181:0x5c6261),ps=road.points,sections=valleSections(ps);

  for(let i=0;i<ps.length-1;i++){

   const a=ps[i],b=ps[i+1],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);if(l<.01)continue;

   if(riverState.replaces((a[0]+b[0])/2,(a[2]+b[2])/2))continue;
   if(road.id===VALLE_ROAD&&isVallePaving(a,b))continue;
   if(surveyedSurface(road,(a[0]+b[0])/2,(a[2]+b[2])/2))continue;

   const nx=-dz/l*road.width/2,nz=dx/l*road.width/2;

   const p=[{x:a[0],z:a[2],section:sections[i]},{x:b[0],z:b[2],section:sections[i+1]}].flatMap(({x,z,section})=>[-1,1].map(side=>{
    const tx=section?.nx,tz=section?.nz,n=Math.min(1,1.55/(Math.hypot(tx,tz)||1));
    const xx=x+side*(Number.isFinite(tx)?-tx*n*road.width/2:nx),zz=z+side*(Number.isFinite(tz)?-tz*n*road.width/2:nz);
    return [xx,groundBeforeEntries(xx,zz)+.046,zz];
   }));

   const localLane=(road.name==='Calle Tentetieso'||road.name==='Calle de la Iglesia')&&a[2]<-135,llano=isLlanoPaving(road,a,b),poolWalk=road.id==='way/793422978'&&a[2]>-12,destination=localLane||poolWalk?concrete:llano?setts:['path','track','footway'].includes(road.kind)?roads:asphalt;color.setHex(localLane||poolWalk?0xe2e1d7:llano?0xd8d8ce:['path','track','footway'].includes(road.kind)?0xada181:0x5c6261);if((destination===asphalt||destination===concrete||destination===setts)&&Math.abs(a[0])<320&&a[2]>-420&&a[2]<320){for(const t of groundPatch([p[0],p[2],p[3],p[1]].map(v=>[v[0],v[2]]),groundBeforeEntries,.041,detailCell))paintStreet(destination,[t[0],t[2],t[1]],color,localLane||poolWalk||llano?[t[0],t[2],t[1]].map(v=>[(v[0]*dx+v[2]*dz)/l/3,(-v[0]*dz+v[2]*dx)/l/3]):undefined);}else{triangle(destination,p[0],p[2],p[1],color);triangle(destination,p[1],p[2],p[3],color);}
   if(destination===asphalt)asphaltSegments.push({id:road.id,a,b,width:road.width});
   if(localLane){const c=.40,polygon=[[a[0]-dz/l*c,a[2]+dx/l*c],[a[0]+dz/l*c,a[2]-dx/l*c],[b[0]+dz/l*c,b[2]-dx/l*c],[b[0]-dz/l*c,b[2]+dx/l*c]];for(const t of groundPatch(polygon,groundBeforeEntries,.055,detailCell))paintStreet(cobbles,[t[0],t[2],t[1]],new THREE.Color(0xb9b19b));}
   // Narrow drainage channel at the low edge, cut into the same graded surface.
   if(!localLane&&destination===asphalt&&a[0]>0&&a[0]<100&&a[2]<30&&a[2]>-135){const w=road.width/2,at=(p,d)=>[p[0]-dz/l*d,p[2]+dx/l*d],poly=[at(a,w-.17),at(b,w-.17),at(b,w),at(a,w)];for(const t of groundPatch(poly,groundBeforeEntries,.055,detailCell))paintStreet(drains,[t[0],t[2],t[1]],new THREE.Color(0xa7a292));}


  }

 }

 for(const[data,key]of [[concrete,'broomConcrete'],[setts,'setts'],[cobbles,'cobble'],[drains,'ashlar']])meshBatch(scene,data,new THREE.MeshStandardMaterial({map:surfaceTexture(key),vertexColors:true,roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2})).castShadow=false;
 const streetMesh=meshBatch(scene,roads,new THREE.MeshStandardMaterial({map:stoneTex,vertexColors:true,roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));streetMesh.castShadow=false;
 const asphaltMaterial=finishSurface(new THREE.MeshStandardMaterial({map:surfaceTexture('asphalt'),vertexColors:true,roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}),'asphalt');
 const asphaltMesh=meshBatch(scene,asphalt,asphaltMaterial);asphaltMesh.castShadow=false;asphaltMesh.name='Asfalto · base';
 const asphaltWear=addAsphaltWear(scene,asphalt,asphaltSegments,{plazas:mapData.plazas,structures});

 for(const plaza of mapData.plazas){

  if(plaza.name==='Plaza del Ayuntamiento'){const b=batch();for(const t of groundPatch(plaza.ring,ground,.065))triangle(b,...t,new THREE.Color(0xc8cdcd));for(const t of municipalJoints(plaza.ring,ground))triangle(b,...t,new THREE.Color(0x797a70));meshBatch(scene,b,new THREE.MeshStandardMaterial({map:surfaceTexture('concrete'),vertexColors:true,roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1})).castShadow=false;}else{
  if(plaza!==revillaPlaza)continue;
  const lower=batch(),upper=batch(),risers=batch(),ramps=batch(),curbs=batch(),positions=[],indices=[],vertices=new Map();
  function collide(points){
   for(const p of points){
    const key=p.map(n=>Math.round(n*100000)).join(',');
    if(!vertices.has(key)){vertices.set(key,positions.length/3);positions.push(...p);}
    indices.push(vertices.get(key));
   }
  }
  function surface(batchData,points,color){
   const [a,b,c]=points,up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
   if(Math.abs(up)<1e-8)return;
   const face=up>0?points:[a,c,b];
   triangle(batchData,...face,color);
   collide(face);
  }
  const retainingStone=new THREE.Color(0x958870);
  function faceBetween(a,b,baseA,baseB,batchData=risers){
   const pa=[a[0],baseA,a[2]],pb=[b[0],baseB,b[2]];
   const dA=a[1]-baseA,dB=b[1]-baseB;
   if(Math.abs(dA)+Math.abs(dB)<.001)return;
   if(dA*dB<0){
    const t=dA/(dA-dB),join=a.map((value,i)=>THREE.MathUtils.lerp(value,b[i],t));
    faceBetween(a,join,baseA,join[1],batchData);faceBetween(join,b,join[1],baseB,batchData);
    return;
   }
   for(const points of [[a,pa,b],[b,pa,pb]]){
    const [p,q,r]=points;
    if(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<1e-6||Math.hypot(q[0]-r[0],q[1]-r[1],q[2]-r[2])<1e-6)continue;
    triangle(batchData,...points,retainingStone,points.map(([x,y,z])=>[(x+z)/1.8,y]));
    collide(points);
   }
  }
  function edgeBetween(a,b,base){
   const count=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.22);
   const at=i=>a.map((value,j)=>THREE.MathUtils.lerp(value,b[j],i/count));
   for(let i=0;i<count;i++){
    const p=at(i),q=at(i+1);
    faceBetween(p,q,base(p[0],p[2]),base(q[0],q[2]));
   }
  }
  const concreteTone=new THREE.Color(0xbdb7aa);
  for(const points of revillaGround.lower)surface(lower,points,concreteTone);
  const curbStone=new THREE.Color(0xaca59a),curbWidth=.155;
  for(const [[ax,az],[bx,bz]] of revillaGround.perimeter){
   const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),nx=dz/length,nz=-dx/length;
   const count=Math.ceil(length/.7);
   const at=i=>{
    const x=ax+dx*i/count,z=az+dz*i/count,xx=x+nx*curbWidth,zz=z+nz*curbWidth;
    const street=groundBeforeEntries(xx,zz);
    const y=Math.max(street,revillaGround.floor)+revillaGround.curbHeight;
    return {inner:[x,y,z],outer:[xx,y,zz],street};
   };
   for(let i=0;i<count;i++){
    const a=at(i),b=at(i+1);
    surface(curbs,[a.inner,b.inner,b.outer],curbStone);
    surface(curbs,[a.inner,b.outer,a.outer],curbStone);
    faceBetween(a.inner,b.inner,revillaGround.floor,revillaGround.floor,curbs);
    faceBetween(b.outer,a.outer,b.street,a.street,curbs);
    if(i===0)faceBetween(a.outer,a.inner,a.street,revillaGround.floor,curbs);
    if(i===count-1)faceBetween(b.inner,b.outer,revillaGround.floor,b.street,curbs);
   }
  }
  const paverTone=new THREE.Color(0xbab1a0),railParts=[];
  function railBetween(a,b,width,height){
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
   const horizontal=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx),slope=Math.atan2(dy,horizontal);
   const rotation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion()
    .setFromEuler(new THREE.Euler(0,angle,slope,'YXZ')));
   railParts.push(partBox(a.map((value,i)=>(value+b[i])/2),[Math.hypot(horizontal,dy),height,width],0x383c34,
    [rotation.x,rotation.y,rotation.z]));
  }
  for(const {decks,curbs:rampCurbs,point,outward} of revillaGround.ramps){
   for(const corners of decks){
    for(const face of [[0,1,2],[0,2,3]])surface(ramps,face.map(i=>corners[i]),paverTone);
   }
   for(const {from,to,offset,side,fenced} of rampCurbs){
    const curbAt=distance=>{
     const base=point(distance,offset),adjacent=[base[0]+outward[0]*side*curbWidth,0,base[2]+outward[1]*side*curbWidth];
     adjacent[1]=side<0?revillaGround.floor:groundBeforeEntries(adjacent[0],adjacent[2]);
     const y=Math.max(base[1],adjacent[1])+.065;
     return {base,adjacent,inside:[base[0],y,base[2]],outside:[adjacent[0],y,adjacent[2]]};
    };
    const count=Math.ceil((to-from)/.35);
    const sample=i=>curbAt(THREE.MathUtils.lerp(from,to,i/count));
    for(let i=0;i<count;i++){
     const a=sample(i),b=sample(i+1);
     surface(curbs,[a.inside,b.inside,b.outside],curbStone);
     surface(curbs,[a.inside,b.outside,a.outside],curbStone);
     faceBetween(a.inside,b.inside,a.base[1],b.base[1],curbs);
     faceBetween(b.outside,a.outside,b.adjacent[1],a.adjacent[1],curbs);
     if(i===0)faceBetween(a.outside,a.inside,a.adjacent[1],a.base[1],curbs);
     if(i===count-1)faceBetween(b.inside,b.outside,b.base[1],b.adjacent[1],curbs);
    }
    if(fenced){
     const first=from+.18,last=Math.min(to-.24,first+2.55),height=.87;
     const fenceBase=distance=>{
      const {inside,outside}=curbAt(distance);
      return inside.map((n,i)=>(n+outside[i])/2);
     };
     const a=fenceBase(first),b=fenceBase(last);
     for(const y of [.12,height]){
      railBetween([a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],.025,.032);
     }
     const bars=Math.ceil((last-first)/.13);
     for(let i=0;i<=bars;i++){
      const p=fenceBase(THREE.MathUtils.lerp(first,last,i/bars)),post=i===0||i===bars||i===Math.floor(bars/2);
      const width=post?.049:.016,barHeight=height+(post?.045:.018);
      railParts.push(partBox([p[0],p[1]+barHeight/2,p[2]],[width,barHeight,width],0x383c34));
     }
     solidFence(world,RAPIER,a,b,0,height);
    }
   }
  }
  if(railParts.length){
   const railing=new THREE.Mesh(mergeParts(railParts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72}));
   railing.name='Valla de la rampa · Plaza de La Revilla';
   railing.castShadow=railing.receiveShadow=true;
   scene.add(railing);
  }
  const stone=new THREE.Color(0xbdb6a4);
  for(const corners of revillaGround.stairTops){
   for(const face of [[0,1,2],[0,2,3]])surface(upper,face.map(i=>corners[i]),stone);
  }
  for(const [a,b,left,right] of revillaGround.stairFaces)faceBetween(a,b,left,right);
  if(revillaGround.terrace){
   const {corners,point,bounds:{left,right,front}}=revillaGround.terrace;
   for(const triangle of [[0,1,2],[0,2,3]])surface(upper,triangle.map(i=>corners[i]),stone);
   for(const [[a,b],[c,d]] of [[[left,0],[left,front]],[[right,front],[right,0]],[[right,0],[left,0]]]){
    edgeBetween(point(a,b),point(c,d),groundBeforeEntries);
   }
  }
  for(const [data,key,name] of [[lower,'broomConcrete','Plaza baja'],[upper,'ashlar','Terraza y peldaños'],[risers,'ashlar','Frentes de peldaños'],[ramps,'setts','Rampas laterales'],[curbs,'ashlar','Bordillo bajo']]){
   const material=new THREE.MeshStandardMaterial({map:surfaceTexture(key),vertexColors:true,roughness:1,side:THREE.DoubleSide});
   material.userData.snowKind='street';
   const mesh=meshBatch(scene,data,material);
   mesh.name=name+' · Plaza de La Revilla';mesh.castShadow=false;
  }
  const plazaCollider=world.createCollider(RAPIER.ColliderDesc.trimesh(
   new Float32Array(positions),new Uint32Array(indices),RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES));
  terrainColliders.add(plazaCollider.handle);
  }

 }

 const treePoints=[];const rng=rand(8721),riverBatch=batch(),highFlowOffsets=[],waterTint=new THREE.Color(0xffffff);
 function addWater(a,b,c,d,from,to,high=[a,b,c,d]){
  triangle(riverBatch,a,c,b,waterTint,[[from,0],[to,0],[from,1]]);
  triangle(riverBatch,b,c,d,waterTint,[[from,1],[to,0],[to,1]]);
  const low=[a,b,c,d];for(const k of [0,2,1,1,2,3])highFlowOffsets.push(...high[k].map((n,i)=>n-low[k][i]));
 }

 for(const river of mapData.water){

  const dense=[];

  for(let i=0;i<river.points.length-1;i++){

   const a=river.points[i],b=river.points[i+1],dist=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.ceil(dist/3));

   for(let j=0;j<steps;j++)dense.push([THREE.MathUtils.lerp(a[0],b[0],j/steps),THREE.MathUtils.lerp(a[1],b[1],j/steps)]);

  }

  dense.push(river.points.at(-1));
  let waterDistance=0;
  for(let i=0;i<dense.length-1;i++){

   const a=dense[i],b=dense[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,w=river.width/2,nx=-dz/len*w,nz=dx/len*w;

   const p=[[a[0]+nx,ground(a[0],a[1])+.13,a[1]+nz],[a[0]-nx,ground(a[0],a[1])+.13,a[1]-nz],[b[0]+nx,ground(b[0],b[1])+.13,b[1]+nz],[b[0]-nx,ground(b[0],b[1])+.13,b[1]-nz]];

   if(!riverState.replaces((a[0]+b[0])/2,(a[1]+b[1])/2))addWater(...p,waterDistance,waterDistance+len);
   waterDistance+=len;

   if(i%7===0&&treePoints.length<240){const x=a[0]+(rng()-.5)*15,z=a[1]+(rng()-.5)*15;if(!structures.some(h=>Math.hypot(x-h.x,z-h.z)<25&&inside(x,z,h.ring)))treePoints.push([x,ground(x,z),z,4+rng()*6]);}

  }

 }

 for(let i=0;i<riverState.water.length-1;i++){
  const [a,b]=riverState.water[i],[c,d]=riverState.water[i+1];
  addWater(a,b,c,d,-riverState.distances[i],-riverState.distances[i+1],[...riverState.highWater[i],...riverState.highWater[i+1]]);
 }
 const waterGeometry=geometry(riverBatch);
 waterGeometry.setAttribute('highFlowOffset',new THREE.Float32BufferAttribute(highFlowOffsets,3));
 const waterVisual=createRiverWater(scene,waterGeometry);

 const huntTrees=[],huntRandom=rand(43215),huntHomes=[...BOAR_HOMES,...DEER_HOMES];
 const huntingTracks=mapData.roads.filter(road=>road.points.some(([x,,z])=>x>-92&&x<55&&z>215&&z<326));
 function huntTreeBlocked(x,z,margin=0){
  return huntTrees.some(([tx,,tz,,r])=>(tx-x)**2+(tz-z)**2<(r+margin)**2);
 }
 for(const [hx,hz] of huntHomes){
  for(let i=0;i<8;i++){
   const angle=i*2.39+huntRandom(),distance=4.2+huntRandom()*12;
   const x=hx+Math.cos(angle)*distance,z=hz+Math.sin(angle)*distance;
   if(x<-79||x>39||z<222||z>323||blocked(x,z,1)||huntTreeBlocked(x,z,2.1))continue;
   if(huntHomes.some(([ax,az])=>Math.hypot(ax-x,az-z)<3.05)||CUTTABLE_TREES.some(t=>Math.hypot(t.x-x,t.z-z)<2.1))continue;
   if(huntingTracks.some(road=>road.points.some(([rx,,rz])=>Math.hypot(rx-x,rz-z)<road.width/2+1.6)))continue;
   if(mapData.water.some(water=>water.points.some(([wx,wz])=>Math.hypot(wx-x,wz-z)<3.1)))continue;
   const y=ground(x,z),h=3.0+huntRandom()*4.1,r=.17+huntRandom()*.13;
   if(Math.abs(ground(x+1,z)-y)>.85||Math.abs(ground(x-1,z)-y)>.85)continue;
   huntTrees.push([x,y,z,h,r]);
  }
 }
 const crowns=new THREE.InstancedMesh(leafCrownGeometry(),foliageMaterial(),treePoints.length*2),trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.15,.23,1,5),new THREE.MeshStandardMaterial({color:0x6c6147}),treePoints.length);

 treePoints.forEach(([x,y,z,h,r],i)=>{

  const visible=!andoState.excludeRiverTree(x,z);

  tmp.position.set(x,y+h*.35,z);tmp.scale.set(visible?(r??.20)/.20:0,visible?h*.7:0,visible?(r??.20)/.20:0);tmp.rotation.set(0,0,0);tmp.updateMatrix();trunks.setMatrixAt(i,tmp.matrix);

  for(let k=0;k<2;k++){tmp.position.set(x+(k?1.1:0),y+h*(r?.52:.7)+k*.8,z);tmp.scale.set(visible?h*.33:0,visible?h*(r?.35:.42):0,visible?h*.31:0);tmp.rotation.set(rng(),rng(),rng());tmp.updateMatrix();crowns.setMatrixAt(i*2+k,tmp.matrix);crowns.setColorAt(i*2+k,new THREE.Color().setHSL(.20+rng()*.05,.06,.77+rng()*.15));}

 });crowns.castShadow=true;crowns.name='River leaf canopies18';scene.add(crowns,trunks);
 const groundPlants=addGroundPlants(scene,treePoints,{ground,blocked,mapData});

 // Small contextual objects at public squares. Their design is provisional.

 for(const plaza of mapData.plazas){if(plaza.name.toLowerCase().includes('revilla'))continue;for(let i=0;i<2;i++){const p=plaza.ring[i],x=p[0],z=p[1],y=ground(x,z);cube(1.9,.16,.52,0x786247,x,y+.55,z,true);cube(.15,.5,.45,0x48554c,x-.65,y+.25,z);cube(.15,.5,.45,0x48554c,x+.65,y+.25,z);}}

 function blocked(x,z,margin=.35){return structures.some(h=>h.special!=='fronton'&&Math.hypot(x-h.x,z-h.z)<60&&(inside(x,z,h.ring)||h.ring.some((a,i)=>{const b=h.ring[(i+1)%h.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<margin;})));}

 function safePoint(p){
  if(p.id===MAESTRO_POI)return{x:p.x,y:p.y,z:p.z};
  if(p.id==='way/985862473'){const x=166.8,z=7.6;return{x,z,y:ground(x,z)};}
  if(p.id==='ref/story-pool')return{x:p.x,z:p.z,y:ground(p.x,p.z)};
  if(p.id==='ref/drone'||p.id==='ref/drone-seller'){
   const x=p.x+(p.id==='ref/drone'?1.1:0),z=p.z;
   return{x,z,y:ground(x,z)};
  }
  if(p.id==='way/985862470'){const [x,z]=ERMITA_DESTINATION;return{x,z,y:ground(x,z)};}
  if(p.id===CEMETERY.id||p.id==='ref/church-wall')return {x:p.x,y:ground(p.x,p.z),z:p.z};
  if(p.id==='ref/clock-path'||p.id==='ref/llano-gardens'||p.id==='ref/monte-leña')return{x:p.x,y:ground(p.x,p.z),z:p.z};
  if(p.id==='ref/bicycle'){const heading=p.heading||0;for(const sign of [-1,1]){const x=p.x+Math.cos(heading)*sign*.90,z=p.z-Math.sin(heading)*sign*.90,y=ground(x,z);if(!blocked(x,z,.4)&&Math.abs(y-p.y)<.6)return{x,y,z};}return{x:p.x,y:p.y,z:p.z};}
  const added=p.id==='ref/wood-entry'?WOOD_SITES[1].spawn:p.id==='ref/forest'?{x:-109.8,z:70.2}:p.id===POOL_BAR.id?POOL_BAR.spawn:null;if(added)return{x:added.x,y:ground(added.x,added.z),z:added.z};
  if(p.id==='ref/asador'&&mapData.interactions?.asador){const q=mapData.interactions.asador.approach;return{x:q[0],y:ground(q[0],q[2]),z:q[2]};}

  const special=p.id==='ref/wood'?WOOD_SPAWN:p.id==='ref/hunting'?HUNT_SPAWN:p.id==='ref/church-approach'?{x:CHURCH_APPROACH[0][0],z:CHURCH_APPROACH[0][1]}:null;if(special)return{x:special.x,y:ground(special.x,special.z),z:special.z};

  if(andoState.spawns[p.id]){const s=andoState.spawns[p.id];return {x:s.x,y:ground(s.x,s.z),z:s.z};}

  if(p.id==='ref/casalacal7')return {x:-12.4,y:ground(-12.4,144.5),z:144.5};

  if(p.id==='way/985862469'&&!blocked(p.x,p.z,1))return {x:p.x,y:ground(p.x,p.z),z:p.z};

  const roadPoints=mapData.roads.flatMap(r=>r.points);const candidates=roadPoints.filter(q=>!blocked(q[0],q[2],.9)).sort((a,b)=>Math.hypot(a[0]-p.x,a[2]-p.z)-Math.hypot(b[0]-p.x,b[2]-p.z));const q=candidates[0];return {x:q[0],y:ground(q[0],q[2]),z:q[2]};

 }

 const architectureStats=architecture.flush();
 const fountainVisual=createFountainFlow(scene,mapData.interactions?.fountainJets);
 const riverDetails=addRiverDetails(scene,riverState,ground,blocked,bridgeDecks);
 const churchGate=createChurchGate(scene,world,RAPIER,architecture.churchGateAnchor());
 const churchGardenGate=createChurchGate(scene,world,RAPIER,architecture.churchGardenGateAnchor());
 const churchGates=[churchGate,churchGardenGate].filter(Boolean);
 terrainMesh(town);terrainMesh(context,true);

 world.step();

 const staticCollisionHandles=[];world.forEachCollider(c=>{if(!churchGates.some(gate=>gate.handles.includes(c.handle)))staticCollisionHandles.push(c.handle);});
 return {world,ground,blocked,safePoint,RAPIER,waterVisual,fountainVisual,inRiverChannel:riverState.inChannel,huntTrees:huntTrees.map(([x,,z,height,radius])=>({id:'monte-'+x.toFixed(3)+'-'+z.toFixed(3),x,z,height,radius,forest:true})),churchGate,churchGates,churchGardenGate,staticCollisionHandles,terrainColliders,bridgeDecks,stats:{buildings:structures.length,roads:mapData.roads.length,roofSurvey,terrainTriangles,buildingContact,trees:treePoints.length+huntTrees.length,huntTrees:huntTrees.length,visual18:{groundPlants,terrain:'triplanar detail',leafCanopies:true},streets:grading.report,asphaltWear,entrances:entranceState.report,river:{...riverDetails,length:riverState.length,estimatedBedLowering:riverState.depthEstimate,panels:riverState.panels.length},architecture:architectureStats},mapData,structures};

}

