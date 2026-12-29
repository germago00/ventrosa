import {AnimationClip,AnimationMixer,Box3,Group,LoopOnce,Quaternion,Vector3,MathUtils} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {dynamicObject} from './geometry-kit.js';
import {handFrame,handRotation,nativeHandBasis,relaxedHandFrame} from './hand-pose.js';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const files=new Map();
const female=new Set(['ando','pool','girl']);
function asset(id){
 if(!files.has(id)){
  const embedded=window.VENTROSA_DATA?.rocketbox?.[id];
  const request=embedded
   ?loader.parseAsync(Uint8Array.from(atob(embedded),c=>c.charCodeAt(0)).buffer,'')
   :loader.loadAsync('./assets/rocketbox/'+id+'.glb'+(id.endsWith('-motion')?'?v=85':''));
  files.set(id,request.catch(error=>{console.warn('Rocketbox · '+id,error);return null;}));
 }
 return files.get(id);
}
const motionProfiles=new Map();

export function createRocketResident(id,fallback,decorate,{fallbackScale=1}={}){
 const root=dynamicObject(new Group(),'Vecino Rocketbox');
 root.add(fallback.root);
 fallback.root.scale.setScalar(fallbackScale);
 let mixer,actions,clip,model,request;
 let gait=0,hands=[];
 const rootRotation=new Quaternion(),wrist=new Quaternion(),inverseParent=new Quaternion(),forearm=new Vector3(),jointPosition=new Vector3();
 const blending=new Map();
 function load(){
  request??=Promise.all([asset(id),asset((female.has(id)?'female':'male')+'-motion')]).then(([avatar,motion])=>{
   if(!avatar||!motion)return;
   model=clone(avatar.scene);
   const bounds=new Box3().setFromObject(model,true);
   if(!Number.isFinite(bounds.min.y)||bounds.max.y<=bounds.min.y){model=null;return;}
   model.position.y=-bounds.min.y;
   if(id==='boy'||id==='girl'){
    const height=id==='boy'?1.25:1.18;
    model.scale.setScalar(height/(bounds.max.y-bounds.min.y));
    model.position.y=-bounds.min.y*model.scale.y;
   }
   model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
   root.add(model);
   model.updateMatrixWorld(true);
   decorate?.(model);
   mixer=new AnimationMixer(model);
   hands=['right','left'].flatMap(side=>{
    const hand=model.getObjectByName('Bip01_'+side[0].toUpperCase()+'_Hand');
    const basis=hand&&nativeHandBasis(hand,side);
    return basis?[{hand,side,offset:handRotation(basis)}]:[];
   });
   const pelvis=model.getObjectByName('Bip01_Pelvis');
   const height=pelvis?.position.y;
   const strideScale=id==='boy'||id==='girl'?MathUtils.clamp(height/.9,.65,1):1;
   const idleFingers=(motion.animations.find(item=>item.name==='idle')?.tracks??[]).filter(track=>/_Finger\d+\.quaternion$/.test(track.name));
   actions=new Map(motion.animations.map(source=>{
    const tracks=source.tracks.map(track=>{
     if(track.name!=='Bip01_Pelvis.position'||height===undefined)return track;
     const copy=track.clone(),offset=height-copy.values[1];
     for(let i=1;i<copy.values.length;i+=3)copy.values[i]=height+(copy.values[i]+offset-height)*strideScale;
     return copy;
    });
    if(source.name==='run'||source.name==='sprint'){
     for(const track of idleFingers){
      const copy=track.clone();
      copy.times=new Float32Array([0]);
      copy.values=copy.values.slice(0,4);
      tracks.push(copy);
     }
    }
    const action=mixer.clipAction(new AnimationClip(source.name,source.duration,tracks));
    return [source.name,action];
   }));
   clip=actions.get('idle');
   clip.setEffectiveWeight(1).play();
   clip.time=(root.id*.317)%clip.getClip().duration;
   blending.set(clip,1);
   mixer.update(0);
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
  const next=pose.clip??(pose.mode==='sit'?'sit_table_idle':pose.greeting&&speed<.25?'wave':
   pose.talking&&speed<.25?'talk':speed>.12?(speed>4.5?'sprint':speed>2.25?'run':speed<1.10?'stroll':'walk'):'idle');
  const action=actions.get(next)??actions.get('idle');
  if(action!==clip){
   if(!blending.has(action)){
    action.reset().setEffectiveWeight(0).play();
    if(isGait(next)&&isGait(clip.getClip().name)){
     action.time=gait*action.getClip().duration;
    }
    blending.set(action,0);
   }
   clip=action;
  }
  clip.setEffectiveTimeScale(isGait(next)?MathUtils.clamp(speed/gaitPace[next],.5,1.65):1);
  const blend=1-Math.exp(-dt*18);
  let total=0;
  for(const [playing,weight] of blending){
   const nextWeight=MathUtils.lerp(weight,Number(playing===clip),blend);
   if(playing!==clip&&nextWeight<.002){playing.stop();blending.delete(playing);continue;}
   blending.set(playing,nextWeight);
   total+=nextWeight;
  }
  for(const [playing,weight] of blending){
   const normalized=weight/total;
   blending.set(playing,normalized);
   playing.setEffectiveWeight(normalized);
  }
  mixer.update(dt);
  let wristWeight=0;
  for(const [playing,weight] of blending){
   const name=playing.getClip().name;
   if(name==='idle'||isGait(name))wristWeight+=weight;
  }
  if(wristWeight>.001){
   root.getWorldQuaternion(rootRotation);
   for(const {hand,side,offset} of hands){
    forearm.copy(hand.getWorldPosition(jointPosition)).sub(hand.parent.getWorldPosition(jointPosition)).normalize();
    if(relaxedHandFrame(forearm,side,rootRotation,wrist)){
     wrist.multiply(offset).premultiply(hand.parent.getWorldQuaternion(inverseParent).invert());
     hand.quaternion.slerp(wrist,wristWeight);
    }
   }
  }
  gait=clip.time/clip.getClip().duration;
 }
 return {root,update,state:()=>({realistic:Boolean(model)||fallback.state().realistic}),load};
}

const joints=[
 ['pelvis','Pelvis'],['spine','Spine1'],['chest','Spine2'],['neck','Neck'],['head','Head'],
 ...['right','left'].flatMap(side=>Object.entries({Thigh:'Thigh',Shin:'Calf',Foot:'Foot',UpperArm:'UpperArm',Forearm:'Forearm',Hand:'Hand'})
  .map(([joint,bone])=>[side+joint,side[0].toUpperCase()+'_'+bone])),
];
const isLeg=name=>/Thigh|Shin|Foot/.test(name);
const gaitPace={stroll:.8,walk:1.55,run:3.1,sprint:5.7};
const isGait=name=>Object.hasOwn(gaitPace,name);
const samplesPerSecond=24;
const armSegments=['R','L'].flatMap(side=>[['UpperArm','Forearm'],['Forearm','Hand']]
 .map(pair=>pair.map(joint=>'Bip01_'+side+'_'+joint)));
const rigKind=look=>/^(woman|neighbour|girl)/.test(look)?'female':'male';

function prepareMotion(kind){
 if(motionProfiles.has(kind))return;
 motionProfiles.set(kind,null);
 asset(kind+'-motion').then(motion=>{
  if(!motion)return;
  const rig=motion.scene;
  rig.updateMatrixWorld(true);
  const reference=joints.map(([name,joint])=>{
   const bone=rig.getObjectByName('Bip01_'+joint);
   return {name,bone,inverse:bone.getWorldQuaternion(new Quaternion()).invert()};
  });
  const toe=rig.getObjectByName('Bip01_R_Toe0'),p=new Vector3(),q=new Quaternion();
  const hips=reference[0].bone,baseY=hips.position.y;
  const mixer=new AnimationMixer(rig),clips=new Map();
  const armBones=armSegments.map(pair=>pair.map(name=>rig.getObjectByName(name)));
  const from=new Vector3(),to=new Vector3();
  const handBones=['right','left'].map(side=>{
   const bone=rig.getObjectByName('Bip01_'+side[0].toUpperCase()+'_Hand');
   return {bone,basis:nativeHandBasis(bone,side)};
  });
  for(const clip of motion.animations){
   if(!['idle','walk','stroll','run','sprint','talk','listen','wave','sit_table_idle'].includes(clip.name))continue;
   const frames=Math.max(2,Math.ceil(clip.duration*samplesPerSecond)),actions=mixer.clipAction(clip);
   const rotations=new Float32Array((frames+1)*reference.length*4),height=new Float32Array(frames+1);
   const arms=new Float32Array((frames+1)*armBones.length*3);
   const wrists=new Float32Array((frames+1)*handBones.length*4);
   let landing=0,minToe=Infinity;
   actions.reset().setLoop(LoopOnce,1).play();actions.clampWhenFinished=true;
   for(let i=0;i<=frames;i++){
    mixer.setTime(i/frames*clip.duration);rig.updateMatrixWorld(true);
    height[i]=hips.position.y-baseY;
    toe.getWorldPosition(p);
    // Pick a low, forward right foot as the entry to the support phase.
    const support=p.y-MathUtils.clamp(p.z,0,.7)*.10;
    if(i<frames&&support<minToe){minToe=support;landing=i/frames;}
    reference.forEach(({bone,inverse},j)=>bone.getWorldQuaternion(q).multiply(inverse).toArray(rotations,(i*reference.length+j)*4));
    armBones.forEach(([parent,child],j)=>{
     from.setFromMatrixPosition(parent.matrixWorld);
     to.setFromMatrixPosition(child.matrixWorld).sub(from).normalize().toArray(arms,(i*armBones.length+j)*3);
    });
    handBones.forEach(({bone,basis},index)=>{
     if(basis){
      bone.getWorldQuaternion(q);
      from.copy(basis.fingers).applyQuaternion(q);
      to.copy(basis.back).applyQuaternion(q);
      handFrame(from,to,q);
     }else q.identity();
     q.toArray(wrists,(i*handBones.length+index)*4);
    });
   }
   actions.stop();
   clips.set(clip.name,{name:clip.name,frames,duration:clip.duration,rotations,height,landing,arms,wrists});
  }
  motionProfiles.set(kind,clips);
 }).catch(error=>console.warn('Retarget Rocketbox · '+kind,error));
}

export function createRocketMotion(root,bones){
 root.updateMatrixWorld(true);
 const reference=joints.map(([name])=>bones[name].getWorldQuaternion(new Quaternion()));
 const ordered=joints.map(([name])=>({name,bone:bones[name],
  parent:joints.findIndex(([other])=>bones[other]===bones[name].parent)}));
 const posedWorld=ordered.map(()=>new Quaternion());
 const q=new Quaternion(),next=new Quaternion(),world=new Quaternion(),body=new Quaternion();
 let elapsed=root.id*.317,previous='',gestureTime=0,motionMix=0,lastClip=null,previousClip=null,previousFrame=0,lastFrame=0,blendTime=1;
 function read(sample,frame,joint,out,temp){
  const i=Math.floor(frame),j=Math.min(i+1,sample.frames);
  return out.fromArray(sample.rotations,(i*joints.length+joint)*4)
   .slerp(temp.fromArray(sample.rotations,(j*joints.length+joint)*4),frame-i);
 }
 const old=new Quaternion(),scratch=new Quaternion();
 const armVectors=armSegments.map(()=>new Vector3()),sampleA=new Vector3(),sampleB=new Vector3();
 const wristFrames=[new Quaternion(),new Quaternion()],wristA=new Quaternion(),wristB=new Quaternion();
 const neutralRoot=new Quaternion();
 function sampleWrist(clip,frame,index,out){
  const first=Math.floor(frame),second=Math.min(first+1,clip.frames);
  return out.fromArray(clip.wrists,(first*2+index)*4)
   .slerp(wristB.fromArray(clip.wrists,(second*2+index)*4),frame-first);
 }
 let useArms=false;
 function sampleArm(clip,frame,index,out){
  const first=Math.floor(frame),second=Math.min(first+1,clip.frames),stride=armSegments.length;
  return out.fromArray(clip.arms,(first*stride+index)*3)
   .lerp(sampleB.fromArray(clip.arms,(second*stride+index)*3),frame-first);
 }
 function apply({look,dt,pose,cycle,speed,movement,freeArms}){
  useArms=false;
  if(pose.mode==='bike'||pose.grounded===false)return;
  const kind=rigKind(look);
  prepareMotion(kind);
  const clips=motionProfiles.get(kind);
  if(!clips)return null;
  const sitting=pose.mode==='sit';
  const gesture=pose.greeting?'wave':pose.talking?'talk':pose.listening?'listen':'';
  if(gesture!==previous){gestureTime=0;previous=gesture;}
  gestureTime+=dt;elapsed+=dt;
  const locomotion=!sitting&&movement>.11;
  const previousGait=lastClip?.name;
  const sprintSpeed=previousGait==='sprint'?4.48:4.85;
  const runSpeed=previousGait==='run'||previousGait==='sprint'?3.25:3.60;
  const walkSpeed=previousGait==='walk'?1.06:1.28;
  const gait=speed>sprintSpeed?'sprint':speed>runSpeed?'run':speed>walkSpeed?'walk':'stroll';
  const name=sitting?(gesture==='talk'?'talk':'sit_table_idle'):locomotion?gait:gesture||'idle';
  const clip=clips.get(name)??clips.get('idle');
  if(!clip)return null;
  motionMix=Math.min(1,motionMix+dt*5);
  const now=gesture&&name===gesture?gestureTime:elapsed;
  const phase=locomotion?(cycle+clip.landing)%1:name==='wave'?Math.min(.99,now/clip.duration):now/clip.duration%1;
  const frame=phase*clip.frames,i=Math.floor(frame),t=frame-i,j=Math.min(i+1,clip.frames);
  if(lastClip!==clip){previousClip=lastClip;previousFrame=lastFrame;lastClip=clip;blendTime=0;}
  blendTime=Math.min(1,blendTime+dt/.20);
  const previousSample=previousClip&&(isGait(previousClip.name)&&locomotion
   ?(cycle+previousClip.landing)%1*previousClip.frames:previousFrame);
  if(freeArms&&!sitting){
   useArms=true;
   for(let index=0;index<armVectors.length;index++){
    sampleArm(clip,frame,index,armVectors[index]);
    if(previousClip&&blendTime<1)armVectors[index].lerp(sampleArm(previousClip,previousSample,index,sampleA),1-blendTime);
    armVectors[index].normalize();
   }
   for(let index=0;index<wristFrames.length;index++){
    const side=index?'left':'right',forearm=armVectors[index*2+1];
    if(name==='idle'||isGait(name))relaxedHandFrame(forearm,side,neutralRoot,wristFrames[index]);
    else sampleWrist(clip,frame,index,wristFrames[index]);
    if(previousClip&&blendTime<1){
     if(previousClip.name==='idle'||isGait(previousClip.name))relaxedHandFrame(forearm,side,neutralRoot,wristA);
     else sampleWrist(previousClip,previousSample,index,wristA);
     wristFrames[index].slerp(wristA,1-blendTime);
    }
   }
  }
  const weight=motionMix*(locomotion?.94:gesture?.78:sitting?.38:.68);
  root.getWorldQuaternion(body);
  for(let k=0;k<ordered.length;k++){
   const {name,bone,parent}=ordered[k],parentWorld=parent<0?body:posedWorld[parent];
   const keepFeet=(sitting||gesture&&!locomotion)&&(name==='pelvis'||isLeg(name));
   const keepHands=(pose.grips||pose.seat?.reach)&&/Arm|Forearm|Hand/.test(name);
   if(!keepFeet&&!keepHands){
    read(clip,frame,k,q,next);
    if(previousClip&&blendTime<1)q.slerp(read(previousClip,previousSample,k,old,scratch),1-blendTime);
    world.copy(body).multiply(q).multiply(reference[k]);
    q.copy(parentWorld).invert().multiply(world);
    bone.quaternion.slerp(q,weight);
   }
   posedWorld[k].copy(parentWorld).multiply(bone.quaternion);
  }
  lastFrame=frame;
  if(blendTime>=1)previousClip=null;
  if(locomotion){
   bones.pelvis.position.y=MathUtils.lerp(bones.pelvis.position.y,.92+MathUtils.lerp(clip.height[i],clip.height[j],t),weight*.78);
   return cycle;
  }
  return null;
 }
 return {apply,arms:()=>useArms?armVectors:null,wrists:()=>useArms?wristFrames:null,ready:look=>Boolean(motionProfiles.get(rigKind(look)))};
}
