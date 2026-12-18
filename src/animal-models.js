import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {dynamicObject} from './geometry-kit.js';

const assets=new Map();
const species={
 sheep:{height:.87,idle:'idle',walk:'walk',head:'Head',tail:'Tail'},
 boar:{height:.86,idle:'idle',walk:'walk',run:'run',forage:'eat',rest:'sleep',head:'head',tail:'tail'},
 deer:{height:2.28,idle:'idle',walk:'walk',run:'gallop',forage:'eating',rest:'idle_headlow',down:'death',head:'Head',tail:'Tail1'},
 dog:{height:.60,idle:'idle',walk:'walk',run:'gallop',forage:'idle_2_headlow',rest:'idle_2',head:'Head',tail:'Tail1'},
};

const basicGeometry=new THREE.SphereGeometry(1,10,7);
const basicMaterials=new Map(Object.entries({sheep:0xd9d3be,boar:0x575041,deer:0x9a7350,dog:0x9d6943}).map(([kind,color])=>[kind,new THREE.MeshStandardMaterial({color})]));

export async function loadAnimalModels(embedded){
 const loader=new GLTFLoader();
 await Promise.all(Object.entries(species).map(async([kind,spec])=>{
  try{
   const encoded=embedded?.[kind],gltf=encoded
    ?await loader.parseAsync(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer,'')
    :await loader.loadAsync('./assets/animals/'+kind+'.glb');
   const clips=new Map(gltf.animations.map(clip=>[clip.name.split('|').at(-1).toLowerCase(),clip]));
   if(!clips.has(spec.idle)||!clips.has(spec.walk))throw Error('Faltan las animaciones de reposo y marcha');
   // Some source meshes have a different bind pose. Measure them standing.
   const mixer=new THREE.AnimationMixer(gltf.scene);
   mixer.clipAction(clips.get(spec.idle)).play();
   mixer.update(0);
   gltf.scene.updateMatrixWorld(true);
   const box=new THREE.Box3().setFromObject(gltf.scene,true);
   mixer.stopAllAction();
   const scale=spec.height/(box.max.y-box.min.y);
   if(!Number.isFinite(scale)||scale<=0)throw Error('Dimensiones inválidas');
   const centre=box.getCenter(new THREE.Vector3());
   assets.set(kind,{scene:gltf.scene,clips,scale,offset:new THREE.Vector3(-centre.x,-box.min.y,-centre.z).multiplyScalar(scale)});
  }catch(error){console.warn('Modelo de animal '+kind,error);}
 }));
}

function makeBasic(kind){
 const root=new THREE.Group(),h=species[kind].height*(kind==='deer'?.70:1),material=basicMaterials.get(kind);
 for(const [x,y,z,sx,sy,sz] of [[0,.66,0,.26,.24,.47],[0,.77,.41,.13,.14,.17],[-.16,.22,.24,.047,.22,.048],[.16,.22,.24,.047,.22,.048],[-.16,.22,-.27,.047,.22,.048],[.16,.22,-.27,.047,.22,.048]]){
  const mesh=new THREE.Mesh(basicGeometry,material);
  mesh.position.set(x*h,y*h,z*h);
  mesh.scale.set(sx*h,sy*h,sz*h);
  root.add(mesh);
 }
 return root;
}

export function animalPrefab(kind,size=1,tint=1){
 const asset=assets.get(kind),root=new THREE.Group(),model=asset?clone(asset.scene):makeBasic(kind);
 if(asset){model.scale.multiplyScalar(asset.scale*size);model.position.addScaledVector(asset.offset,size);}
 const shaded=new Map();
 const shade=material=>{
  if(!shaded.has(material)){
   const copy=material.clone();copy.color?.multiplyScalar(tint);shaded.set(material,copy);
  }
  return shaded.get(material);
 };
 model.traverse(object=>{
  if(!object.isMesh)return;
  object.castShadow=true;
  object.receiveShadow=true;
  if(object.isSkinnedMesh)object.frustumCulled=false;
  if(tint!==1)object.material=Array.isArray(object.material)?object.material.map(shade):shade(object.material);
 });
 root.name=kind;
 root.add(model);
 return {root,model,animations:asset?[...asset.clips.values()]:[]};
}

const xAxis=new THREE.Vector3(1,0,0),yAxis=new THREE.Vector3(0,1,0);
export function createAnimalModel(kind,scene,{name=kind,size=1,tint=1,phase=0,coat}={}){
 const spec=species[kind],{root,model}=animalPrefab(kind,size,tint),asset=assets.get(kind);
 if(coat==='shepherd'){
  root.scale.set(.93,1.08,1.12);
  if(!asset)root.scale.multiplyScalar(size);
  model.traverse(mesh=>{
   if(!mesh.isMesh||Array.isArray(mesh.material))return;
   const name=mesh.material.name;
   if(name!=='Main'&&name!=='Main_Light')return;
   mesh.material=mesh.material.clone();
   mesh.material.color.setHex(name==='Main'?0xac7546:0x9e6d44);
   mesh.material.roughness=.85;mesh.material.metalness=0;
   if(name==='Main'){
    mesh.material.onBeforeCompile=shader=>{
     shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 coatPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncoatPosition=position;');
     shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 coatPosition;')
      .replace('#include <color_fragment>',`#include <color_fragment>
       float saddle=smoothstep(.011,.019,coatPosition.z)*smoothstep(-.017,-.011,coatPosition.y);
       float muzzle=1.-smoothstep(-.022,-.018,coatPosition.y);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.024,.016),max(saddle,muzzle));`);
    };
   }
  });
 }
 dynamicObject(root,name);
 const mixer=asset?new THREE.AnimationMixer(model):null;
 const head=model.getObjectByName(spec.head),tail=model.getObjectByName(spec.tail);
 const headPose=head?.quaternion.clone(),tailPose=tail?.quaternion.clone();
 const legs=[];
 model.traverse(bone=>{if(bone.isBone&&/^(?:leg_[bf]_[lr]|(?:front|back|hind)upperleg\.[lr])$/i.test(bone.name))legs.push({bone,pose:bone.quaternion.clone()});});
 const turn=new THREE.Quaternion(),heading=new THREE.Quaternion(),local=new THREE.Vector3();
 let action,clip,time=phase*2.7,pending=0,headDip=0,dead=false;
 scene.add(root);
 function pose(dt,state,speed,distance,alert=0,fall=0){
  if(!root.visible)return;
  time+=dt;
  const injured=state==='injured';
  root.rotation.z=state==='down'&&!spec.down?THREE.MathUtils.smoothstep(fall,0,1)*Math.PI/2:injured?(Math.sin(time*8)*.055-.072)*Math.min(1,speed+.3):0;
  root.rotation.x=THREE.MathUtils.lerp(root.rotation.x,injured?.073+Math.cos(time*8)*.022:0,dt?1-Math.exp(-dt*11):1);
  if(!mixer)return;
  if(state==='down'){
   if(!dead){
    dead=true;mixer.stopAllAction();
    if(spec.down&&asset.clips.has(spec.down)){
     action=mixer.clipAction(asset.clips.get(spec.down));action.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
     action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;
    }else action=null;
   }
   if(action){action.time=fall*(action.getClip().duration-.001);mixer.update(0);}
   return;
  }
  if(dead){dead=false;mixer.stopAllAction();action=null;clip=null;pending=0;}
  const next=injured&&speed>.1?spec.walk:speed>.18?speed>1.55&&spec.run?spec.run:spec.walk
   :state==='graze'||state==='drink'||state==='sniff'?spec.forage:state==='rest'?spec.rest:spec.idle;
  const name=next||spec.idle;
  pending+=dt;
  const changing=clip!==name;
  if(!changing&&dt>0&&pending<(distance>32?.09:distance>16?.038:0))return;
  if(changing){
   action?.fadeOut(.24);
   action=mixer.clipAction(asset.clips.get(name)||asset.clips.get(spec.idle));
   action.reset().setEffectiveWeight(1).fadeIn(clip?.24:0).play();
   action.setLoop(THREE.LoopRepeat,Infinity);action.clampWhenFinished=false;action.time=phase*action.getClip().duration;
   clip=name;
  }
  action.timeScale=name===spec.walk?THREE.MathUtils.clamp(speed/(kind==='dog'?1.1:.70),.55,1.7)
   :name===spec.run?THREE.MathUtils.clamp(speed/3.3,.68,1.6):1;
  if(head)head.quaternion.copy(headPose);
  if(tail)tail.quaternion.copy(tailPose);
  for(const leg of legs)leg.bone.quaternion.copy(leg.pose);
  mixer.update(pending*(injured?1+.23*Math.sin(time*7.7):1));
  for(const leg of legs)leg.pose.copy(leg.bone.quaternion);
  if(head)headPose.copy(head.quaternion);
  if(tail)tailPose.copy(tail.quaternion);
  if(injured){
   if(head)head.quaternion.multiply(turn.setFromAxisAngle(xAxis,.13+Math.sin(time*8)*.07));
   for(const [i,leg] of legs.entries())if(i%2===0)leg.bone.quaternion.multiply(turn.setFromAxisAngle(xAxis,.15*Math.max(0,Math.sin(time*8+i))));
  }

  if(kind==='sheep'&&head){
   const target=state==='graze'?.48+Math.sin(time*5.7)*.035:state==='alert'?-.095:0;
   headDip=THREE.MathUtils.lerp(headDip,target,1-Math.exp(-pending*5));
   head.parent.getWorldQuaternion(turn).invert();
   local.copy(xAxis).applyQuaternion(root.getWorldQuaternion(heading)).applyQuaternion(turn);
   head.quaternion.premultiply(turn.setFromAxisAngle(local,headDip));
   if(tail)tail.quaternion.multiply(turn.setFromAxisAngle(yAxis,Math.sin(time*4)*.11));
  }
  if(kind==='dog'){
   if(tail)tail.quaternion.multiply(turn.setFromAxisAngle(yAxis,Math.sin(time*(alert?13:7))*(state==='greet'?.56:alert?.32:.17)));
   if(head&&state==='greet')head.quaternion.multiply(turn.setFromEuler(new THREE.Euler(-.11,0,Math.sin(time*4)*.12)));
  }
  pending=0;
 }
 return {root,pose,modelReady:!!asset,animationTime:()=>action?.time??0};
}
