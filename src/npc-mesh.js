import {Box3,BufferAttribute,BufferGeometry,Color,MathUtils,Vector3} from 'three';
import {MAKEHUMAN_TARGETS,TARGET_STEP} from './makehuman-targets.js';

const templates=new WeakMap();
const variants=new WeakMap();
const facePositions=new WeakMap();
const decoded=new WeakMap();
const faceMaterials=new Set(['Skin','Skin details','Eyes','Eyebrows','Eyelashes','Hair']);

export function npcHeadBounds(model){
 if(templates.has(model))return templates.get(model);
 const bounds=new Box3();
 const point=new Vector3();
 model.traverse(mesh=>{
  if(!mesh.isMesh||mesh.material.name!=='Hair')return;
  const {index,attributes:{position}}=mesh.geometry;
  for(let i=0;i<(index?.count??position.count);i++){
   point.fromBufferAttribute(position,index?index.getX(i):i);
   bounds.expandByPoint(point);
  }
 });
 templates.set(model,bounds);
 return bounds;
}

function withAttribute(source,name,attribute){
 const result=new BufferGeometry();
 result.setIndex(source.index);
 for(const [key,value] of Object.entries(source.attributes))result.setAttribute(key,value);
 result.setAttribute(name,attribute);
 return result;
}

function decodeField(encoded,length){
 const bytes=atob(encoded),result=new Int8Array(length);
 let out=0;
 for(let i=0;i<bytes.length;){
  const command=bytes.charCodeAt(i++),count=(command&127)+1;
  if(command&128)out+=count;
  else for(let j=0;j<count;j++)result[out++]=bytes.charCodeAt(i++);
 }
 return result;
}

export function npcTargetFit(look){return MAKEHUMAN_TARGETS[look];}

function shirtDetail(profile,x,y,z){
 const amount=profile.shirtPattern;
 if(amount==='checks')return ((Math.cos(x*56)>.25?1:0)+(Math.cos(y*56)>.25?1:0))*.20;
 if(amount==='bands')return Math.cos(y*43)>.15?.55:0;
 if(amount==='cardigan')return Math.abs(x)<.029&&z>.065?.83:0;
 if(amount==='bib')return Math.abs(x)<.155&&z>.085&&y<1.38?.80:0;
 return 0;
}

function garmentDetail(garment,x,y,z,waist,head){
 const lateral=Math.abs(x);
 const torso=(y-waist)/(head-waist);
 const front=z>.025;
 const collar=front&&torso>.79&&lateral<.072;
 const side=MathUtils.smoothstep(lateral,.14,.23);
 switch(garment){
  case 'apron':return front&&lateral<.17&&torso<.65?.94:0;
  case 'waistcoat':return (1-side)*(front&&lateral<.039&&torso>.52?.15:.85);
  case 'overshirt':return front&&lateral>.054?.52:0;
  case 'sweatshirt':return collar||torso<.15?.75:0;
  case 'jacket':return collar?.25:front&&lateral<.043?.11:.75;
  case 'cardigan':return front&&lateral>.044?.81:.12;
  case 'contrast':return Math.max(side,torso>.6?.38:0);
  default:return 0;
 }
}

function reshapeHead(position,profile,bounds,hair,fit){
 let profiles=facePositions.get(position);
 if(!profiles){profiles=new WeakMap();facePositions.set(position,profiles);}
 let shapes=profiles.get(profile);
 if(!shapes){shapes={};profiles.set(profile,shapes);}
 const key=hair?'hair':'face';
 if(shapes[key])return shapes[key];
 const displaced=position.clone();
 if(fit&&position.count===fit.vertexCount&&profile.morphs){
  let data=decoded.get(fit);
  if(!data){
   const bytes=Uint8Array.from(atob(fit.indices),c=>c.charCodeAt(0));
   const view=new DataView(bytes.buffer);
   const indices=Array.from({length:bytes.length/2},(_,i)=>view.getUint16(i*2,true));
   data={indices,fields:new Map()};
   decoded.set(fit,data);
  }
  for(const [name,weight] of Object.entries(profile.morphs)){
   const encoded=fit.fields[name];
   if(!encoded)continue;
   if(!data.fields.has(name))data.fields.set(name,decodeField(encoded,data.indices.length*3));
   const field=data.fields.get(name),factor=weight*TARGET_STEP;
   for(let j=0;j<data.indices.length;j++){
    const vertex=data.indices[j],i=j*3;
    displaced.setXYZ(vertex,displaced.getX(vertex)+field[i]*factor,
     displaced.getY(vertex)+field[i+1]*factor,displaced.getZ(vertex)+field[i+2]*factor);
   }
  }
  if(!hair||!profile.cut||!(profile.winterMaterials||profile.hairDrop)){
   shapes[key]=displaced;
   return displaced;
  }
 }
 const centre=bounds.getCenter(new Vector3());
 const height=bounds.max.y-bounds.min.y;
 const [wide,tall,depth]=fit&&profile.morphs?[1,1,1]:profile.face??[1,1,1];
 const [hairWidth,hairHeight,hairDepth]=(hair&&profile.cut)||[1,1,1];
 for(let i=0;i<position.count;i++){
  const x=displaced.getX(i),y=displaced.getY(i),z=displaced.getZ(i);
  const weight=MathUtils.smoothstep(y,bounds.max.y-height*1.39,bounds.max.y-height*.78);
  const hairWeight=hair?MathUtils.smoothstep(y,centre.y-height*.22,bounds.max.y):0;
  const hairLength=hair?MathUtils.smoothstep(z,bounds.min.z,bounds.max.z):0;
  const lowerCurl=1-MathUtils.smoothstep(y,centre.y-height*.20,bounds.max.y-height*.13);
  const sideCurl=MathUtils.smoothstep(Math.abs(x-centre.x),.035,.085);
  const backCurl=1-MathUtils.smoothstep(z,centre.z,bounds.max.z);
  const hairDrop=hair?(profile.hairDrop??0)*lowerCurl*Math.max(sideCurl,backCurl):0;
  let curlX=0,curlY=0,curlZ=0;
  if(hairDrop&&profile.hairCurl){
   const angle=Math.atan2(x-centre.x,z-centre.z);
   const curlWeight=Math.min(1,hairDrop/.085)*profile.hairCurl;
   const curl=curlWeight*(.006*Math.sin(angle*15+y*98)+.004*Math.sin(angle*23-y*71));
   curlX=Math.sin(angle)*curl;
   curlY=curlWeight*Math.sin(angle*17+y*48)*.018;
   curlZ=Math.cos(angle)*curl;
  }
  displaced.setXYZ(i,
   x*MathUtils.lerp(1,wide,weight)*MathUtils.lerp(1,hairWidth,hairWeight)+curlX,
   y+(y-centre.y)*((tall-1)*weight+(hairHeight-1)*hairWeight)-hairDrop+curlY,
   z+(z-centre.z)*((depth-1)*weight+(hairDepth-1)*hairWeight*(1-.45*hairLength))+curlZ);
 }
 shapes[key]=displaced;
 return displaced;
}

export function dressNpcMesh(mesh,profile,bounds,fit){
 const {material,geometry}=mesh;
 const name=material.name;
 if(name==='Hair'||name==='Eyebrows'){
  const tint=new Color(profile.hair).lerp(new Color(0xffffff),name==='Hair'?.27:.42);
  material.color.copy(tint);
 }else if(name==='Skin'||name==='Skin details'){
  // Keep the detail overlay matched to the underlying skin when both are present.
  material.color.setHex(profile.skin).lerp(new Color(0xffffff),.29);
 }
 const winterTone=profile.winterMaterials?.[name];
 if(winterTone!==undefined){
  material.color.setHex(winterTone).lerp(new Color(0xffffff),.42);
  material.metalness=0;
  material.roughness=.92;
 }
 if(!faceMaterials.has(name)&&!(name==='Outfit'&&profile.top!==undefined))return;
 let byProfile=variants.get(geometry);
 if(!byProfile){byProfile=new WeakMap();variants.set(geometry,byProfile);}
 const existing=byProfile.get(profile);
 if(name==='Outfit'){
  material.vertexColors=true;
  // The baked colours and motifs otherwise dominate the individual garments.
  material.map=null;
  material.color.set(0xffffff);
  material.metalness=0;
  material.roughness=.88;
 }
 if(existing){mesh.geometry=existing;return;}
 const {position}=geometry.attributes;
 if(name==='Outfit'){
  const top=new Color(profile.top).lerp(new Color(0xffffff),.13);
  const trousers=new Color(profile.trousers).lerp(new Color(0xffffff),.16);
  const accent=new Color(profile.shirtAccent??profile.top).lerp(new Color(0xffffff),.12);
  const colour=new Color(),rgb=new Float32Array(position.count*3);
  const waist=bounds.isEmpty()? .85:bounds.max.y*.501;
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
   const shirt=MathUtils.smoothstep(y,waist-.027,waist+.025);
   colour.copy(trousers).lerp(top,shirt);
   if(shirt>.1){
    const panels=garmentDetail(profile.garment,x,y,z,waist,bounds.isEmpty()?1.57:bounds.min.y);
    colour.lerp(accent,shirt*Math.max(panels,shirtDetail(profile,x,y,z)));
   }
   colour.toArray(rgb,i*3);
  }
  mesh.geometry=withAttribute(geometry,'color',new BufferAttribute(rgb,3));
 }else if(!bounds.isEmpty()){
  mesh.geometry=withAttribute(geometry,'position',reshapeHead(position,profile,bounds,name==='Hair',fit));
  if(name==='Hair'&&profile.hairCurl){
   mesh.geometry.deleteAttribute('normal');
   mesh.geometry.computeVertexNormals();
  }
 }
 byProfile.set(profile,mesh.geometry);
}
