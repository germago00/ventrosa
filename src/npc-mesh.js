import {Box3,BufferAttribute,BufferGeometry,Color,MathUtils,Vector3} from 'three';

const templates=new WeakMap();
const variants=new WeakMap();
const facePositions=new WeakMap();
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

function reshapeHead(position,profile,bounds,hair){
 let profiles=facePositions.get(position);
 if(!profiles){profiles=new WeakMap();facePositions.set(position,profiles);}
 let shapes=profiles.get(profile);
 if(!shapes){shapes={};profiles.set(profile,shapes);}
 const key=hair?'hair':'face';
 if(shapes[key])return shapes[key];
 const centre=bounds.getCenter(new Vector3());
 const height=bounds.max.y-bounds.min.y;
 const [wide,tall,depth]=profile.face;
 const [hairWidth,hairHeight,hairDepth]=hair?profile.cut:[1,1,1];
 const displaced=position.clone();
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
  const weight=MathUtils.smoothstep(y,bounds.max.y-height*1.39,bounds.max.y-height*.78);
  const hairWeight=hair?MathUtils.smoothstep(y,centre.y-height*.22,bounds.max.y):0;
  const hairLength=hair?MathUtils.smoothstep(z,bounds.min.z,bounds.max.z):0;
  displaced.setXYZ(i,
   x*MathUtils.lerp(1,wide,weight)*MathUtils.lerp(1,hairWidth,hairWeight),
   y+(y-centre.y)*((tall-1)*weight+(hairHeight-1)*hairWeight),
   z+(z-centre.z)*((depth-1)*weight+(hairDepth-1)*hairWeight*(1-.45*hairLength)));
 }
 shapes[key]=displaced;
 return displaced;
}

export function dressNpcMesh(mesh,profile,bounds){
 const {material,geometry}=mesh;
 const name=material.name;
 if(name==='Hair'||name==='Eyebrows'){
  material.color.setHex(profile.hair).lerp(new Color(0xffffff),name==='Hair'?.27:.42);
 }else if(name==='Skin'||name==='Skin details'){
  // Keep the detail overlay matched to the underlying skin when both are present.
  material.color.setHex(profile.skin).lerp(new Color(0xffffff),.29);
 }
 if(!faceMaterials.has(name)&&name!=='Outfit')return;
 let byProfile=variants.get(geometry);
 if(!byProfile){byProfile=new WeakMap();variants.set(geometry,byProfile);}
 const existing=byProfile.get(profile);
 if(name==='Outfit'){
  material.vertexColors=true;
  material.color.set(0xffffff);
  material.metalness=0;
  material.roughness=.88;
 }
 if(existing){mesh.geometry=existing;return;}
 const {position}=geometry.attributes;
 if(name==='Outfit'){
  const top=new Color(profile.top).lerp(new Color(0xffffff),.26);
  const trousers=new Color(profile.trousers).lerp(new Color(0xffffff),.30);
  const colour=new Color(),rgb=new Float32Array(position.count*3);
  const waist=bounds.isEmpty()? .85:bounds.max.y*.501;
  for(let i=0;i<position.count;i++){
   colour.copy(trousers).lerp(top,MathUtils.smoothstep(position.getY(i),waist-.027,waist+.025));
   colour.toArray(rgb,i*3);
  }
  mesh.geometry=withAttribute(geometry,'color',new BufferAttribute(rgb,3));
 }else if(!bounds.isEmpty())mesh.geometry=withAttribute(geometry,'position',reshapeHead(position,profile,bounds,name==='Hair'));
 byProfile.set(profile,mesh.geometry);
}
