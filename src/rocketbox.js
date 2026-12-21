import {AnimationClip,AnimationMixer,Box3,Group} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {dynamicObject} from './geometry-kit.js';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const files=new Map();
const female=new Set(['ando','pool']);
function asset(id){
 if(!files.has(id)){
  const embedded=window.VENTROSA_DATA?.rocketbox?.[id];
  const request=embedded
   ?loader.parseAsync(Uint8Array.from(atob(embedded),c=>c.charCodeAt(0)).buffer,'')
   :loader.loadAsync('./assets/rocketbox/'+id+'.glb');
  files.set(id,request.catch(error=>{console.warn('Rocketbox · '+id,error);return null;}));
 }
 return files.get(id);
}
const restingProfiles=new Map();

export function createRocketResident(id,fallback,decorate){
 const root=dynamicObject(new Group(),'Vecino Rocketbox');
 root.add(fallback.root);
 let mixer,actions,clip,model,request;
 function load(){
  request??=Promise.all([asset(id),asset((female.has(id)?'female':'male')+'-motion')]).then(([avatar,motion])=>{
   if(!avatar||!motion)return;
   model=clone(avatar.scene);
   const bounds=new Box3().setFromObject(model,true);
   if(!Number.isFinite(bounds.min.y)){model=null;return;}
   model.position.y=-bounds.min.y;
   model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
   root.add(model);
   model.updateMatrixWorld(true);
   decorate?.(model);
   mixer=new AnimationMixer(model);
   const pelvis=model.getObjectByName('Bip01_Pelvis');
   const height=pelvis?.position.y;
   actions=new Map(motion.animations.map(source=>{
    const tracks=source.tracks.map(track=>{
     if(track.name!=='Bip01_Pelvis.position'||height===undefined)return track;
     const copy=track.clone(),offset=height-copy.values[1];
     for(let i=1;i<copy.values.length;i+=3)copy.values[i]+=offset;
     return copy;
    });
    const action=mixer.clipAction(new AnimationClip(source.name,source.duration,tracks));
    return [source.name,action];
   }));
   fallback.root.removeFromParent();
   fallback.dispose();
  }).catch(error=>console.warn('Vecino Rocketbox · '+id,error));
 }
 function update(dt,speed,phase,pose={}){
  if(!request)load();
  if(!actions){
   fallback.update(dt,speed,phase,pose);
   return;
  }
  const next=pose.clip??(pose.mode==='sit'?'sit_table_idle':pose.greeting?'wave':speed>.12?(speed<1.10?'stroll':'walk'):'idle');
  const action=actions.get(next)??actions.get('idle');
  if(action!==clip){
   clip?.fadeOut(.24);
   action.reset().setEffectiveWeight(1).fadeIn(clip?.24:0).play();
   clip=action;
  }
  clip.setEffectiveTimeScale(speed>.12&&pose.mode!=='sit'?Math.max(.55,speed/(next==='stroll'?1:1.35)):1);
  mixer.update(dt);
 }
 return {root,update,state:()=>({realistic:Boolean(model)||fallback.state().realistic}),load};
}

export function createRocketIdle(){
 const sample=new Map([
  ['spine','Bip01_Spine1'],['chest','Bip01_Spine2'],['neck','Bip01_Neck'],['head','Bip01_Head'],
 ]);
 let elapsed=0;
 function apply(bones,look,dt,weight){
  if(weight<.02)return;
  const kind=look.startsWith('woman')?'female':'male';
  if(!restingProfiles.has(kind)){
   restingProfiles.set(kind,null);
   asset(kind+'-motion').then(motion=>{
    const rest=motion?.animations.find(clip=>clip.name==='idle');
    if(!rest)return;
    motion.scene.updateMatrixWorld(true);
    const tracks=[];
    for(const [joint,name] of sample){
     const bone=motion.scene.getObjectByName(name);
     const track=rest.tracks.find(track=>track.name===name+'.quaternion');
     if(!bone||!track)continue;
     const axes=bone.getWorldQuaternion(bone.quaternion.clone());
     const first=bone.quaternion.clone().fromArray(track.values).invert();
     tracks.push({joint,axes,inverse:axes.clone().invert(),first,curve:track.createInterpolant(),delta:axes.clone(),blend:axes.clone()});
    }
    restingProfiles.set(kind,{tracks,duration:rest.duration});
   });
  }
  const profile=restingProfiles.get(kind);
  if(!profile)return;
  elapsed=(elapsed+dt)%profile.duration;
  for(const {joint,axes,inverse,first,curve,delta,blend} of profile.tracks){
   delta.fromArray(curve.evaluate(elapsed)).premultiply(first).premultiply(axes).multiply(inverse);
   blend.identity().slerp(delta,weight*.45);
   bones[joint].quaternion.multiply(blend);
  }
 }
 return {apply};
}
