import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {handFrame,handRotation,relaxedHandFrame} from './hand-pose.js';
import {dressNpcMesh,npcHeadBounds,npcTargetFit} from './npc-mesh.js';
import {createNpcHair,loadNpcHair} from './npc-hair.js';
import {applyWinterKnit,loadWinterKnit} from './player-appearance.js';

const assets=new Map();
const residentLooks={mayor:{height:1.72},host:{height:1.83},neighbour:{height:1.63}};
const UP=new THREE.Vector3(0,1,0),FORWARD=new THREE.Vector3(0,0,1);
const clamp=THREE.MathUtils.clamp;
const bonePairs=[
 ['pelvis','Hips'],['spine','Spine'],['chest','Spine2'],['neck','Neck'],['head','Head'],
 ...['left','right'].flatMap(side=>{
  const label=side[0].toUpperCase()+side.slice(1);
  return [['UpperArm','Arm'],['Forearm','ForeArm'],['Hand','Hand'],['Thigh','UpLeg'],['Shin','Leg'],['Foot','Foot']]
   .map(([source,target])=>[side+source,label+target]);
 }),
];

const pending = new Map();

function loadVisitorModel(look) {
 if(assets.has(look)) return Promise.resolve(assets.get(look));
 if(!pending.has(look)){
  const loader = new GLTFLoader();
  const encoded = window.VENTROSA_DATA?.visitors?.[look];
  const model = encoded
   ? loader.parseAsync(Uint8Array.from(atob(encoded), v => v.charCodeAt(0)).buffer, '')
   : loader.loadAsync('./assets/visitors/'+look+'.glb?v=53');
  pending.set(look, model.then(gltf => {
   if(bonePairs.some(([,name]) => !gltf.scene.getObjectByName(name)?.isBone)) throw new Error('Esqueleto incompleto');
   assets.set(look, gltf.scene);
   return gltf.scene;
  }).catch(error => {
   console.warn('Modelo de visitante '+look, error);
   return null;
  }));
 }
 return pending.get(look);
}

export function loadVisitorModels(look) {
 return Promise.all([...['man','woman',look,...Object.keys(residentLooks)].map(loadVisitorModel),loadNpcHair(),loadWinterKnit()]);
}

export function attachVisitorModel(root,bones,fallback,outfitTint,skinTint){
 const q=new THREE.Quaternion(),offset=new THREE.Vector3(),rootRotation=new THREE.Quaternion(),inverseRoot=new THREE.Quaternion();
 const hipPoint=new THREE.Vector3(),ankle=new THREE.Vector3(),knee=new THREE.Vector3(),axis=new THREE.Vector3(),pole=new THREE.Vector3();
 const world=new THREE.Vector3(),sample=new THREE.Vector3(),soleRotation=new THREE.Quaternion();
 const armDirection=new THREE.Vector3(),armOrigin=new THREE.Vector3(),armEnd=new THREE.Vector3();
 const wrist=new THREE.Quaternion(),forearm=new THREE.Vector3(),handBack=new THREE.Vector3();
 const direction=new THREE.Vector3(),swing=new THREE.Quaternion(),desired=new THREE.Quaternion(),footEuler=new THREE.Euler(0,0,0,'YXZ');
 root.updateMatrixWorld(true);
 const inverseRest=bonePairs.map(([name])=>bones[name].getWorldQuaternion(new THREE.Quaternion()).invert());
 const hipRest=root.worldToLocal(bones.pelvis.getWorldPosition(new THREE.Vector3()));
 let active=null, faded=false, appearanceRequest=0,lastPose=null;
 const variants=new Map();

 function create(template,look,npc){
  const model=clone(template);
  const bounds=new THREE.Box3().setFromObject(model,true);
  const scale=(residentLooks[look]?.height??1.79)/(bounds.max.y-bounds.min.y)*(npc?.height??1);
  const headBounds=npc?npcHeadBounds(template):null;
  const fit=npc?npcTargetFit(look):null;
  model.scale.setScalar(scale);
  model.position.y=-bounds.min.y*scale;
  model.updateMatrixWorld(true);
  const pairs=bonePairs.map(([name,target],i)=>{
   const bone=model.getObjectByName(target);
   const rest=bone.getWorldQuaternion(new THREE.Quaternion());
   return {bone,source:bones[name],rest,correction:inverseRest[i].clone().multiply(rest)};
  });
  const legs=['right','left'].map((side,i)=>{
   const [upper,lower,foot]=['Thigh','Shin','Foot'].map(joint=>pairs.find(p=>p.source===bones[side+joint]));
   return {side,sign:i===0?-1:1,upper:upper.bone,lower:lower.bone,foot:foot.bone,
    footRest:foot.rest,sole:foot.bone.getWorldPosition(new THREE.Vector3()).y,
    thighLength:lower.bone.position.length()*scale,shinLength:foot.bone.position.length()*scale,
    planted:false,contact:new THREE.Vector3()};
  });
  const arms=['right','left'].map(side=>{
   const [upper,lower,hand]=['UpperArm','Forearm','Hand'].map(joint=>pairs.find(p=>p.source===bones[side+joint]));
   const wristOffset=handRotation({fingers:new THREE.Vector3(0,1,0),
    back:new THREE.Vector3(side==='right'?1:-1,0,0)});
   return {side,upper:upper.bone,lower:lower.bone,hand:hand.bone,correction:hand.correction,wristOffset,
    chain:[upper.bone,lower.bone,hand.bone],source:[upper.source,lower.source,hand.source],
    upperLength:lower.bone.position.length()*scale,lowerLength:hand.bone.position.length()*scale};
  });
  const hip=pairs[0].bone,hipPosition=hip.position.clone(),materials=[];
  let originalHair,skinMesh;
  model.traverse(object=>{
   object.layers.mask=root.layers.mask;
   if(!object.isMesh)return;
   object.castShadow=true;
   object.receiveShadow=true;
   object.frustumCulled=false;
   object.material=object.material.clone();
   if(outfitTint!==undefined&&object.material.name==='Outfit'){
    object.material.color.setHex(outfitTint);object.material.metalness=0;object.material.emissive.setHex(0);
   }
   if(object.material.name==='Skin'){
    if(skinTint!==undefined){object.material.color.setHex(skinTint);object.material.metalness=0;object.material.emissive.setHex(0);}
    object.material.roughness=.68;
    if(object.material.normalMap)object.material.normalScale.multiplyScalar(.75);
   }else if(object.material.name==='Hair'){
    object.material.roughness=.88;
   }else if(object.material.name==='Techwear jacket'){
    object.material.roughness=.79;
    if(object.material.normalMap)object.material.normalScale.multiplyScalar(.82);
   }
   if(npc){
    if(object.material.name==='Hair')originalHair=object;
    if(object.material.name==='Skin')skinMesh=object;
    dressNpcMesh(object,npc,headBounds,fit);
    if(npc.winterMaterials&&object.material.name==='Techwear jacket')applyWinterKnit(object.material);
   }
   const {transparent,opacity,alphaTest,alphaHash}=object.material;
   materials.push({material:object.material,transparent,opacity,alphaTest,alphaHash});
  });
  if(npc?.hairstyle){
   const hair=createNpcHair(model,skinMesh,npc,fit);
   if(hair){
    if(originalHair)originalHair.visible=false;
    const {material}=hair;
    materials.push({material,transparent:material.transparent,opacity:material.opacity,alphaTest:material.alphaTest,alphaHash:material.alphaHash});
   }
  }
  root.add(model);
  return {model,pairs,hip,hipPosition,materials,legs,arms};
 }

 function appearance(look,winter,npc){
  const key=residentLooks[look]?look:(look.startsWith('woman')?'woman':'man')+(winter?'-winter':'');
  if(!variants.has(npc))variants.set(npc,new Map());
  const appearances=variants.get(npc);
  const request = ++appearanceRequest;
  function show(template) {
   if(request!==appearanceRequest || !template)return;
   if(active)active.model.visible=false;
   if(!appearances.has(key))appearances.set(key,create(template,key,npc));
   active=appearances.get(key);
   active.model.visible=true;
   fallback.visible=false;
   applyFade();
   if(lastPose)update(lastPose);
  }
  if(look.endsWith('-original')){
   if(active)active.model.visible=false;
   active=null;
   fallback.visible=true;
  }else if(assets.has(key)){
   show(assets.get(key));
  }else{
   fallback.visible=!active;
   loadVisitorModel(key).then(show);
  }
 }
 function applyFade(){
  for(const {material,transparent,opacity,alphaTest,alphaHash} of active?.materials??[]){
   // Keep opaque pieces in the depth buffer and preserve alpha-cutout hair.
   const fadeAmount=faded?.38:1;
   const hash=alphaHash||(faded&&!transparent);
   if(material.alphaHash!==hash){material.alphaHash=hash;material.needsUpdate=true;}
   material.opacity=opacity*fadeAmount;
   material.alphaTest=alphaTest*fadeAmount;
  }
 }
 function fade(value){
  if(value===faded)return;
  faded=value;
  applyFade();
 }
 // Align each segment by its actual child direction. MakeHuman's rest stance
 // has legs angled outwards, so copying a straight procedural bone's rotation
 // alone diverges further at the knees and ankles.
 function aim(bone,child,from,to){
  bone.getWorldQuaternion(q);
  direction.copy(child.position).normalize().applyQuaternion(q);
  axis.copy(to).sub(from).normalize();
  swing.setFromUnitVectors(direction,axis).multiply(q);
  bone.quaternion.copy(bone.parent.getWorldQuaternion(q).invert().multiply(swing));
  bone.updateWorldMatrix(false,true);
 }
 function fitLeg(leg,pose){
  const {side,sign,upper,lower,foot,footRest,sole,thighLength,shinLength}=leg;
  const source=bones[side+'Foot'];
  hipPoint.setFromMatrixPosition(upper.matrixWorld);
  source.getWorldPosition(ankle);
  source.getWorldQuaternion(desired);
  soleRotation.copy(inverseRoot).multiply(desired);
  if(pose.feetOnGround){
   root.worldToLocal(ankle);
   // Keep each foot on its side of the centre line with modest outward yaw.
   ankle.x=sign*clamp(sign*ankle.x,.087,.198);
   ankle.y+=sole-.10;
   root.localToWorld(ankle);
   footEuler.setFromQuaternion(soleRotation);
   footEuler.y=clamp(footEuler.y,-.105,.105)+sign*.075;
   footEuler.z=clamp(footEuler.z,-.12,.12);
   footEuler.x=clamp(footEuler.x,-.54-pose.run*.43,.66+pose.run*.50);
   if(pose.ground){
    const step=(pose.cycle+(sign===1?.5:0))%1;
    const contact=THREE.MathUtils.smoothstep(step,.015,.09)*(1-THREE.MathUtils.smoothstep(step,.17,THREE.MathUtils.lerp(.34,.26,pose.run)))*(1-.83*pose.run);
    if(contact>.12&&pose.movement>.20){
     const dx=leg.contact.x-ankle.x,dz=leg.contact.z-ankle.z,drift=Math.hypot(dx,dz);
     if(!leg.planted||drift>.28){leg.contact.copy(ankle);leg.planted=true;}
     else{
      const weight=contact*.68;
      ankle.x+=dx*weight;ankle.z+=dz*weight;
     }
    }else leg.planted=false;
    const slope=THREE.MathUtils.smoothstep(pose.movement,0,.4)*contact+(1-pose.movement);
    direction.copy(FORWARD).applyQuaternion(rootRotation).multiplyScalar(.13);
    const grade=Math.atan2(pose.ground(ankle.x+direction.x,ankle.z+direction.z)-pose.ground(ankle.x-direction.x,ankle.z-direction.z),.26);
    footEuler.x=THREE.MathUtils.lerp(footEuler.x,-clamp(grade,-.40,.40),slope*.72);
    soleRotation.setFromEuler(footEuler).premultiply(rootRotation);
    let lift=-Infinity;
    for(const z of [-.055,.145]){
     sample.set(0,-sole,z).applyQuaternion(soleRotation).add(ankle);
     lift=Math.max(lift,pose.ground(sample.x,sample.z)+.008-sample.y);
    }
    ankle.y+=clamp(lift,-.10,.19)*(lift>0?1:Math.max(contact,1-pose.movement));
   }
   desired.setFromEuler(footEuler).premultiply(rootRotation);
  }else leg.planted=false;
  world.copy(ankle).sub(hipPoint);
  const distance=clamp(world.length(),.14,thighLength+shinLength-.008);
  world.normalize();
  ankle.copy(hipPoint).addScaledVector(world,distance);
  pole.copy(FORWARD).applyQuaternion(rootRotation);
  // Keep the front of the knee in the same plane as the foot, including in turns.
  pole.addScaledVector(world,-pole.dot(world));
  if(pole.lengthSq()<.001){
   pole.copy(UP).applyQuaternion(rootRotation);
   pole.addScaledVector(world,-pole.dot(world));
  }
  pole.normalize();
  const centre=(thighLength**2-shinLength**2+distance**2)/(2*distance);
  knee.copy(hipPoint).addScaledVector(world,centre).addScaledVector(pole,Math.sqrt(Math.max(0,thighLength**2-centre**2)));
  aim(upper,lower,hipPoint,knee);
  aim(lower,foot,knee,ankle);
  foot.quaternion.copy(foot.parent.getWorldQuaternion(q).invert().multiply(desired).multiply(footRest));
  foot.updateWorldMatrix(false,true);
 }
 function gripTool(socket,grips){
  if(!active)return;
  // The rendered visitor has different arm lengths from the motion rig.
  // Position the grip frame within both visible arms' reach, then solve them.
  for(let pass=0;pass<4;pass++)for(const arm of active.arms){
   const grip=grips[arm.side];if(!grip)continue;
   const shift=arm.upper.getWorldPosition(new THREE.Vector3()).sub(socket.localToWorld(new THREE.Vector3(...grip)));
   const max=arm.upperLength+arm.lowerLength-.025,length=shift.length();
   if(length>max){socket.position.add(shift.multiplyScalar((length-max)/length).applyQuaternion(inverseRoot));socket.updateMatrixWorld(true);}
  }
  const rotation=socket.getWorldQuaternion(new THREE.Quaternion());
  for(const {side,upper,lower,hand,correction,upperLength,lowerLength} of active.arms){
   const grip=grips[side];if(!grip)continue;
   const shoulder=upper.getWorldPosition(hipPoint),elbow=lower.getWorldPosition(knee);
   const target=socket.localToWorld(ankle.fromArray(grip));
   world.subVectors(target,shoulder);
   const length=clamp(world.length(),.10,upperLength+lowerLength-.005);world.normalize();
   pole.subVectors(elbow,shoulder).addScaledVector(world,-pole.dot(world));
   if(pole.lengthSq()<.001){pole.set(side==='right'?-.8:.8,-.4,-.2).applyQuaternion(rootRotation);pole.addScaledVector(world,-pole.dot(world));}
   pole.normalize();target.copy(shoulder).addScaledVector(world,length);
   const along=(upperLength**2-lowerLength**2+length**2)/(2*length);
   elbow.copy(shoulder).addScaledVector(world,along).addScaledVector(pole,Math.sqrt(Math.max(0,upperLength**2-along**2)));
   aim(upper,lower,shoulder,elbow);
   aim(lower,hand,elbow,target);
   hand.quaternion.copy(hand.parent.getWorldQuaternion(q).invert().multiply(rotation).multiply(correction));
   hand.updateWorldMatrix(false,true);
  }
  active.model.updateWorldMatrix(false,true);
 }
 function gripErrors(socket,grips){
  return Object.fromEntries((active?.arms??[]).filter(arm=>grips[arm.side]).map(arm=>[arm.side,
   arm.hand.getWorldPosition(new THREE.Vector3()).distanceTo(socket.localToWorld(new THREE.Vector3(...grips[arm.side])))]));
 }

 function update(pose){
  lastPose=pose;
  if(!active)return;
  const {hip,hipPosition,pairs,legs}=active;
  root.getWorldQuaternion(rootRotation);
  inverseRoot.copy(rootRotation).invert();
  root.worldToLocal(offset.setFromMatrixPosition(bones.pelvis.matrixWorld)).sub(hipRest);
  // The target hip is under an armature which can itself be rotated relative
  // to the visitor root. Convert the displacement to the hip parent's axes.
  hip.parent.getWorldQuaternion(q).invert().multiply(rootRotation);
  hip.position.copy(hipPosition).addScaledVector(offset.applyQuaternion(q),1/active.model.scale.x);
  for(const {bone, source, correction} of pairs){
   bone.parent.getWorldQuaternion(q).invert();
   source.getWorldQuaternion(bone.quaternion).premultiply(q).multiply(correction);
   bone.updateMatrix();
   bone.updateWorldMatrix(false,false);
  }
  if(pose.alignArms){
   let segment=0;
   for(const [index,{side,chain,source,hand,wristOffset}] of active.arms.entries()){
    for(let i=0;i<2;i++,segment++){
     const target=pose.armDirections?.[segment];
     if(target)armDirection.copy(target).applyQuaternion(rootRotation);
     else armDirection.setFromMatrixPosition(source[i+1].matrixWorld)
      .sub(armOrigin.setFromMatrixPosition(source[i].matrixWorld)).normalize();
     armOrigin.setFromMatrixPosition(chain[i].matrixWorld);
     armEnd.copy(armOrigin).add(armDirection);
     aim(chain[i],chain[i+1],armOrigin,armEnd);
    }
    const captured=pose.wristFrames?.[index];
    if(captured)wrist.copy(rootRotation).multiply(captured);
    else{
     forearm.setFromMatrixPosition(hand.matrixWorld)
      .sub(armOrigin.setFromMatrixPosition(hand.parent.matrixWorld)).normalize();
     if(!relaxedHandFrame(forearm,side,rootRotation,wrist))continue;
    }
    hand.quaternion.copy(wrist.multiply(wristOffset)
     .premultiply(hand.parent.getWorldQuaternion(q).invert()));
    hand.updateWorldMatrix(false,true);
   }
  }
  if(pose.restHands){
   for(const {hand,lower,wristOffset} of active.arms){
    forearm.setFromMatrixPosition(hand.matrixWorld).sub(armOrigin.setFromMatrixPosition(lower.matrixWorld)).normalize();
    handBack.copy(UP).applyQuaternion(rootRotation);
    if(handFrame(forearm,handBack,wrist)){
     hand.quaternion.copy(wrist.multiply(wristOffset)
      .premultiply(hand.parent.getWorldQuaternion(q).invert()));
     hand.updateWorldMatrix(false,true);
    }
   }
  }
  for(const leg of legs)fitLeg(leg,pose);
  active.model.updateWorldMatrix(false,true);
 }
 function dispose(){
  appearanceRequest++;
  for(const appearances of variants.values())for(const {model,materials} of appearances.values()){
   model.removeFromParent();
   for(const {material} of materials)material.dispose();
  }
 }
 function solePosition(side,target){
  if(!active)return false;
  const {foot,footRest,sole}=active.legs[side==='right'?0:1];
  foot.getWorldQuaternion(q).multiply(swing.copy(footRest).invert());
  target.set(0,-sole,.05).applyQuaternion(q).add(world.setFromMatrixPosition(foot.matrixWorld));
  return true;
 }
 return {appearance,fade,update,dispose,solePosition,gripTool,gripErrors,active:()=>Boolean(active)};
}
