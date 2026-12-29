import * as THREE from 'three';
import {dynamicObject} from './geometry-kit.js';
import {humanGeometry} from './avatar-model.js';
import {LOCOMOTION} from './avatar-motion-data.js';
import {attachVisitorModel} from './avatar-realistic.js';
import {createRocketMotion} from './rocketbox.js';

const TAU=Math.PI*2;
const runMix=speed=>THREE.MathUtils.smoothstep(speed,2.95,4.35);
export function advanceGait(phase,distance,speed){
 const walkingStride=THREE.MathUtils.lerp(1.05,2.25,THREE.MathUtils.smoothstep(speed,.65,3));
 const runningStride=THREE.MathUtils.lerp(2.25,3.48,THREE.MathUtils.smoothstep(speed,3,5.7));
 return (phase+distance*TAU/THREE.MathUtils.lerp(walkingStride,runningStride,runMix(speed)))%TAU;
}

// Continuous weighted visitor, retargeted locomotion, tool and pedal IK.
// Its root/collider contract preserves all town coordinates and gameplay sockets.
export function createAvatar(options={}){
 const root=dynamicObject(new THREE.Group(),'player'),bones=[],byName={},bind={},parts=[];
 function bone(name,parent,p){const b=new THREE.Bone();b.name=name;b.position.set(...p);(parent?byName[parent]:root).add(b);byName[name]=b;bind[name]=new THREE.Vector3(...p);bones.push(b);return bones.length-1;}
 const pelvis=bone('pelvis',null,[0,.92,0]),spine=bone('spine','pelvis',[0,.18,0]),chest=bone('chest','spine',[0,.22,0]),neck=bone('neck','chest',[0,.20,0]),head=bone('head','neck',[0,.115,0]);
 const ids={pelvis,spine,chest,neck,head};
 for(const[side,label]of [[-1,'right'],[1,'left']]){ids[label+'Thigh']=bone(label+'Thigh','pelvis',[side*.105,-.01,0]);ids[label+'Shin']=bone(label+'Shin',label+'Thigh',[0,-.415,0]);ids[label+'Foot']=bone(label+'Foot',label+'Shin',[0,-.405,0]);ids[label+'UpperArm']=bone(label+'UpperArm','chest',[side*.245,.11,0]);ids[label+'Forearm']=bone(label+'Forearm',label+'UpperArm',[0,-.31,0]);ids[label+'Hand']=bone(label+'Hand',label+'Forearm',[0,-.30,0]);}
 for(const label of ['right','left'])byName[label+'UpperArm'].rotation.z=label==='right'?-Math.PI/2:Math.PI/2;
 const boneIds=Object.fromEntries(bones.map((b,i)=>[b.name,i])),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.91});
 let look=options.look||'man',winter=false,npc=options.npc,geometry=humanGeometry(boneIds,look,winter,npc);
 // Correct winding for the lofted surfaces without rendering double-sided skin.
 const mesh=new THREE.SkinnedMesh(geometry,material);mesh.name='human-body';mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);root.updateMatrixWorld(true);const skeleton=new THREE.Skeleton(bones);mesh.bind(skeleton);mesh.frustumCulled=false;
 const visitor=options.realistic?attachVisitorModel(root,byName,mesh,options.outfitTint,options.skinTint):null;
 const rocket=options.realistic||options.rocketMotion?createRocketMotion(root,byName):null;
 const visualProfile=()=>options.profileForLook?.(look)??npc;
 visitor?.appearance(look,winter,visualProfile());
 const variants=new Map();
 function fallbackVariants(profile){if(!variants.has(profile))variants.set(profile,new Map());return variants.get(profile);}
 fallbackVariants(npc).set(look+':false',geometry);
 function setAppearance(nextLook=look,nextWinter=winter,nextNpc){
  if(look===nextLook&&winter===nextWinter&&npc===nextNpc)return;
  look=nextLook;winter=nextWinter;npc=nextNpc;
  const key=look+':'+winter,appearances=fallbackVariants(npc);
  if(!appearances.has(key))appearances.set(key,humanGeometry(boneIds,look,winter,npc));
  mesh.geometry=geometry=appearances.get(key);
  visitor?.appearance(look,winter,visualProfile());
 }
 function setFade(value){
  if(material.alphaHash!==value){material.alphaHash=value;material.opacity=value?.38:1;material.needsUpdate=true;}
  visitor?.fade(value);
 }
 function solePosition(side,target){
  if(!visitor?.solePosition(side,target))target.set(0,-.099,.05).applyMatrix4(byName[side+'Foot'].matrixWorld);
  return target;
 }
 function dispose(){visitor?.dispose();for(const appearances of variants.values())for(const variant of appearances.values())variant.dispose();skeleton.dispose();material.dispose();}
 const bindPose=bones.map(b=>({p:b.position.clone(),q:b.quaternion.clone()}));
 // The animation graph owns an independent pose. IK and transition blending
 // cannot contaminate AnimationMixer's cached properties on the visible rig.
 const motionRoot=new THREE.Group(),motionBones={};for(const b of bones){const copy=new THREE.Bone();copy.name=b.name;copy.position.copy(b.position);copy.quaternion.copy(b.quaternion);motionBones[b.name]=copy;(motionBones[b.parent.name]||motionRoot).add(copy);}
 const mixer=new THREE.AnimationMixer(motionRoot),actions={};for(const data of LOCOMOTION){const tracks=Object.entries(data.rotations).map(([name,values])=>new THREE.QuaternionKeyframeTrack(name+'.quaternion',data.times,values));tracks.push(new THREE.VectorKeyframeTrack('pelvis.position',data.times,data.positions));const action=mixer.clipAction(new THREE.AnimationClip(data.name,data.duration,tracks));action.play();actions[data.name]=action;}
 let smoothSpeed=0,gaitPhase=0,airTime=0,weights={idle:1,walk:0,run:0},transitionState=null,transitionAlpha=1;
 actions.walk.paused=actions.run.paused=true;
 const feet={right:{anchor:new THREE.Vector3(),planted:false},left:{anchor:new THREE.Vector3(),planted:false}};
 const footSole=[[-.07,-.099,-.075],[.07,-.099,-.075],[-.07,-.099,.18],[.07,-.099,.18]];
 function clearContacts(){feet.right.planted=feet.left.planted=false;}
 function transition(from,kind,fromYaw=root.rotation.y){clearContacts();transitionState={kind,time:0,duration:kind==='mount'?.46:.38,offset:from.clone().sub(root.position),yawOffset:THREE.MathUtils.euclideanModulo(fromYaw-root.rotation.y+Math.PI,Math.PI*2)-Math.PI,pose:bones.map(b=>({p:b.position.clone(),q:b.quaternion.clone()}))};transitionAlpha=0;}
 function resetTransition(){transitionState=null;transitionAlpha=1;smoothSpeed=0;gaitPhase=0;airTime=0;clearContacts();}
 function plantFeet(){if(!options.ground)return;root.updateMatrixWorld(true);let raise=0;const pt=new THREE.Vector3();for(const label of ['right','left']){const matrix=byName[label+'Foot'].matrixWorld;let bottom=Infinity;for(const v of footSole){pt.fromArray(v).applyMatrix4(matrix);bottom=Math.min(bottom,pt.y);}raise=Math.max(raise,options.ground(matrix.elements[12],matrix.elements[14])+.008-bottom);}byName.pelvis.position.y+=THREE.MathUtils.clamp(raise,0,.22);}
 const tools=new THREE.Group();tools.name='tool-socket';root.add(tools);
 const down=new THREE.Vector3(0,-1,0),v=new THREE.Vector3(),q=new THREE.Quaternion();let time=0,lastErrors={};
 function solveArm(label,target,gripQ,elbowOut=.8){
  const upper=byName[label+'UpperArm'],fore=byName[label+'Forearm'],hand=byName[label+'Hand'],S=upper.getWorldPosition(new THREE.Vector3()),T=target.clone(),dir=T.clone().sub(S),distance=THREE.MathUtils.clamp(dir.length(),.095,.603);dir.normalize();T.copy(S).addScaledVector(dir,distance);
  const preferred=new THREE.Vector3(label==='right'?-elbowOut:elbowOut,-.50,-.25).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())),perp=preferred.addScaledVector(dir,-preferred.dot(dir)).normalize(),a=(.31*.31-.30*.30+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,.31*.31-a*a)),elbow=S.clone().addScaledVector(dir,a).addScaledVector(perp,h);
  const upperQ=new THREE.Quaternion().setFromUnitVectors(down,elbow.clone().sub(S).normalize());upper.quaternion.copy(upper.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(upperQ));upper.updateWorldMatrix(false,true);
  const foreQ=new THREE.Quaternion().setFromUnitVectors(down,T.sub(elbow).normalize());fore.quaternion.copy(upperQ.clone().invert().multiply(foreQ));fore.updateWorldMatrix(false,true);hand.quaternion.copy(foreQ.invert().multiply(gripQ));
 }
 function solvePedal(label,localTarget){
  const upper=byName[label+'Thigh'],shin=byName[label+'Shin'],foot=byName[label+'Foot'],S=upper.getWorldPosition(new THREE.Vector3()),T=root.localToWorld(new THREE.Vector3(...localTarget)),dir=T.clone().sub(S),distance=THREE.MathUtils.clamp(dir.length(),.12,.815);dir.normalize();T.copy(S).addScaledVector(dir,distance);
  const forward=new THREE.Vector3(0,0,1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())),perp=forward.addScaledVector(dir,-forward.dot(dir)).normalize(),a=(.415*.415-.405*.405+distance*distance)/(2*distance),hh=Math.sqrt(Math.max(0,.415*.415-a*a)),knee=S.clone().addScaledVector(dir,a).addScaledVector(perp,hh),upperQ=new THREE.Quaternion().setFromUnitVectors(down,knee.clone().sub(S).normalize());
  upper.quaternion.copy(upper.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(upperQ));upper.updateWorldMatrix(false,true);const shinQ=new THREE.Quaternion().setFromUnitVectors(down,T.sub(knee).normalize());shin.quaternion.copy(upperQ.clone().invert().multiply(shinQ));shin.updateWorldMatrix(false,true);foot.quaternion.copy(shinQ.invert().multiply(root.getWorldQuaternion(new THREE.Quaternion())));
 }
 function conformFeet(cycle,movement,run){
  if(!options.ground)return;
  root.updateMatrixWorld(true);
  const rotation=root.getWorldQuaternion(new THREE.Quaternion()),forward=new THREE.Vector3(0,0,.12).applyQuaternion(rotation);
  for(const label of ['right','left']){
   const foot=byName[label+'Foot'],world=foot.getWorldPosition(new THREE.Vector3());
   const state=feet[label],step=(cycle+(label==='left'?.5:0))%1;
   const contact=THREE.MathUtils.smoothstep(step,.015,.11)*(1-THREE.MathUtils.smoothstep(step,.17,THREE.MathUtils.lerp(.34,.24,run)))*movement;
   if(contact>.02){
    if(!state.planted){state.anchor.copy(world);state.planted=true;}
    const dx=state.anchor.x-world.x,dz=state.anchor.z-world.z,amount=contact*Math.min(1,.17/(Math.hypot(dx,dz)||1));
    world.x+=dx*amount;world.z+=dz*amount;
   }else state.planted=false;
   const clearance=world.y-options.ground(world.x,world.z)-.10;
   const weight=Math.max(contact*.83,(1-THREE.MathUtils.smoothstep(clearance,.00,.16))*(1-movement*.65));
   if(weight<.005)continue;
   const leg=[byName[label+'Thigh'],byName[label+'Shin'],foot],animated=leg.map(b=>b.quaternion.clone());
   world.y+=THREE.MathUtils.clamp(-clearance,-.13,.20);
   solvePedal(label,root.worldToLocal(world.clone()).toArray());
   const slope=THREE.MathUtils.clamp(Math.atan2(options.ground(world.x+forward.x,world.z+forward.z)-options.ground(world.x-forward.x,world.z-forward.z),.24),-.44,.44);
   const desired=rotation.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-slope));
   foot.quaternion.copy(foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(desired));
   leg.forEach((b,i)=>b.quaternion.slerp(animated[i],1-weight));
  }
  root.updateMatrixWorld(true);
 }
 function sitPose(seat){
  const weight=THREE.MathUtils.clamp(seat.blend,0,1);plantFeet();root.updateMatrixWorld(true);const feet=Object.fromEntries(['right','left'].map(label=>[label,root.worldToLocal(byName[label+'Foot'].getWorldPosition(new THREE.Vector3()))]));
  byName.pelvis.position.y=THREE.MathUtils.lerp(byName.pelvis.position.y,seat.hip,weight);byName.pelvis.rotation.x-=weight*.045;const spineQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(seat.lean||.04,0,0));byName.spine.quaternion.slerp(spineQ,weight);byName.chest.rotation.x+=Math.sin(time*1.45)*.006*weight;root.updateMatrixWorld(true);
  for(const[label,side]of [['right',-1],['left',1]]){const goal=new THREE.Vector3(side*.112,seat.footHeight,seat.footForward),target=feet[label].lerp(goal,weight);solvePedal(label,target.toArray());byName[label+'Foot'].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),side*.055*weight));}
  root.updateMatrixWorld(true);const arms=THREE.MathUtils.smoothstep(weight,.12,.86),rotation=root.getWorldQuaternion(new THREE.Quaternion()),handQ=rotation.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-1.38));
  for(const[label,side]of [['right',-1],['left',1]]){const hand=byName[label+'Hand'].getWorldPosition(new THREE.Vector3()),target=new THREE.Vector3(side*.145,seat.handRest!=='lap'?seat.handHeight:seat.hip-.025,seat.handRest==='counter'?.57:seat.handRest==='table'?.48:.26);if(seat.cards&&label==='left')target.set(side*.13,seat.hip+.02,.24);
  if(label==='right'&&seat.reach){
   target.lerp(new THREE.Vector3(seat.reach.right,seat.reach.height??.925,seat.reach.forward),seat.reach.weight);
  }
  target.applyMatrix4(root.matrixWorld);hand.lerp(target,arms);const orientation=byName[label+'Hand'].getWorldQuaternion(new THREE.Quaternion()).slerp(handQ,arms);solveArm(label,hand,orientation,seat.cards?.22:.8);}
 }
 function update(dt,speed,phase,pose={}){
  const onBike=pose.mode==='bike',k=dt>0?1-Math.exp(-dt*10):1;
  root.rotation.order='YXZ';root.rotation.x=onBike?(pose.bikePitch||0):0;root.rotation.z=onBike?(pose.bikeLean||0):0;time+=dt;
  smoothSpeed=THREE.MathUtils.lerp(smoothSpeed,onBike||pose.mode==='sit'?0:Math.abs(speed),k);
  const movement=THREE.MathUtils.smoothstep(smoothSpeed,.035,1.25),run=runMix(smoothSpeed);
  weights={idle:1-movement,walk:movement*(1-run),run:movement*run};
  gaitPhase=!onBike&&Number.isFinite(phase)?phase:advanceGait(gaitPhase,smoothSpeed*dt,smoothSpeed);
  const cycle=THREE.MathUtils.euclideanModulo(gaitPhase/TAU,1);
  // Both clips put the right foot under the body at phase zero. Sampling
  // them at the same gait phase keeps the feet aligned through acceleration.
  for(const name of ['idle','walk','run'])actions[name].setEffectiveWeight(weights[name]);
  actions.walk.time=cycle*actions.walk.getClip().duration;
  actions.run.time=cycle*actions.run.getClip().duration;
  mixer.update(dt);
  for(const b of bones){b.position.copy(motionBones[b.name].position);b.quaternion.copy(motionBones[b.name].quaternion).normalize();}
  // The source idle is a combat stance. Relax it into an upright village walker's
  // rest pose while retaining a little recorded motion and quiet breathing.
  if(weights.idle>0){const relax=weights.idle*.93;for(const b of bones){const q=new THREE.Quaternion();if(b.name.endsWith('UpperArm'))q.setFromAxisAngle(new THREE.Vector3(0,0,1),b.name.startsWith('right')?-.075:.075);b.quaternion.slerp(q,relax);}byName.pelvis.position.y=THREE.MathUtils.lerp(byName.pelvis.position.y,.925,relax);byName.chest.rotation.x+=Math.sin(time*1.8)*.008*weights.idle;}
  byName.pelvis.position.x+=Math.sin(TAU*cycle)*.020*movement;
  const useArmMotion=Boolean(options.realistic||options.rocketMotion)&&!onBike&&!pose.grips
   &&(Boolean(npc)||pose.mode==='walk'||pose.mode===undefined);
  airTime=pose.grounded===false?airTime+dt:0;
  const animateGrounded=airTime<.10;
  const rocketPose={look,dt,pose:{...pose,grounded:animateGrounded},cycle,speed:smoothSpeed,movement,freeArms:useArmMotion};
  if(pose.mode!=='sit'&&!onBike&&!transitionState)rocket?.apply(rocketPose);
  if(options.ground&&pose.mode!=='sit'&&!onBike&&pose.grounded!==false){
   const f=.28,dx=Math.sin(root.rotation.y)*f,dz=Math.cos(root.rotation.y)*f;
   const grade=Math.atan2(options.ground(root.position.x+dx,root.position.z+dz)-options.ground(root.position.x-dx,root.position.z-dz),2*f);
   byName.spine.rotation.x+=THREE.MathUtils.clamp(grade,-.40,.42)*movement*.32;
   byName.head.rotation.x-=THREE.MathUtils.clamp(grade,-.40,.42)*movement*.18;
  }
  byName.head.rotation.x-=byName.chest.rotation.x*.26*movement;
  if(pose.mode==='walk'&&!pose.grips&&!pose.greeting&&!rocket?.ready(look)){
   const trail=look.startsWith('woman')?.034:.064;
   byName.leftUpperArm.rotation.z+=trail*weights.idle;byName.rightUpperArm.rotation.z-=trail*weights.idle;
   for(const label of ['right','left'])byName[label+'Forearm'].rotation.x-=.11*weights.idle;
  }
  byName.spine.rotation.x+=(pose.mode==='hunt'?-.04:0)+(pose.bodyLean||0);byName.spine.rotation.z+=pose.bodyRoll||0;byName.head.rotation.x+=(pose.aimPitch||0)*.55;byName.head.rotation.y+=pose.headYaw||0;
  if(pose.mode==='hunt'&&pose.recoil){
   byName.chest.rotation.x-=.10*pose.recoil;
   byName.chest.rotation.y+=.045*pose.recoil;
   byName.neck.rotation.x+=.037*pose.recoil;
  }
  if(onBike){byName.pelvis.position.set(0,1.13,-.14);byName.pelvis.rotation.set(.25,0,0);byName.spine.rotation.set(.72,0,0);byName.chest.rotation.set(0,0,0);byName.neck.rotation.set(0,0,0);byName.head.rotation.set(-.75,0,0);}
  root.updateMatrixWorld(true);
  const onFoot=!onBike&&pose.mode!=='sit'&&pose.grounded!==false&&!transitionState;
  if(onBike){for(const[label,side]of [['right',-1],['left',1]])solvePedal(label,[side*.15,.53-side*.17*Math.sin(pose.pedalPhase||0),-.04+side*.17*Math.cos(pose.pedalPhase||0)]);root.updateMatrixWorld(true);}else if(pose.mode==='sit'&&pose.seat){sitPose(pose.seat);}else if(pose.mode==='sit'){byName.pelvis.position.set(0,.63,0);byName.spine.rotation.set(0,0,0);root.updateMatrixWorld(true);for(const[label,side]of [['right',-1],['left',1]])solvePedal(label,[side*.105,.10,.48]);}else if(onFoot&&!visitor?.active()){if(movement<.1)plantFeet();conformFeet(cycle,movement,run);}
  if(onBike||pose.mode==='sit'||pose.grounded===false)clearContacts();
  if(pose.mode==='sit'&&!transitionState)rocket?.apply(rocketPose);
  if(pose.greeting&&!onBike&&!rocket?.ready(look)){byName.rightUpperArm.rotation.set(-2.45,0,-.15);byName.rightForearm.rotation.set(-.42,0,0);byName.rightHand.rotation.z=Math.sin(time*11)*.35;}
  if(pose.grips&&!onBike){
   const sway=Math.sin(TAU*cycle)*movement,step=Math.cos(TAU*cycle*2)*movement;
   tools.position.fromArray(pose.toolPosition).add(new THREE.Vector3(sway*.025,step*.026+Math.sin(time*2.15)*.006,step*.021));
   tools.rotation.set(pose.toolRotation[0]+step*.065,pose.toolRotation[1]+sway*.055,pose.toolRotation[2]+sway*.04);
   tools.updateMatrixWorld(true);
   // Keep the tool's whole grip frame within both arms' reach, especially while
   // recovering an axe swing. The activity timing and hit position are unchanged.
   const inverseRoot=root.getWorldQuaternion(new THREE.Quaternion()).invert();
   for(let i=0;i<4;i++)for(const label of ['right','left'])if(pose.grips[label]){const shoulder=byName[label+'UpperArm'].getWorldPosition(new THREE.Vector3()),target=tools.localToWorld(new THREE.Vector3(...pose.grips[label])),shift=shoulder.sub(target),length=shift.length();if(length>.592){tools.position.add(shift.multiplyScalar((length-.592)/length).applyQuaternion(inverseRoot));tools.updateMatrixWorld(true);}}
  }
  if(pose.grips){const gripQ=(onBike?root:tools).getWorldQuaternion(new THREE.Quaternion());for(const label of ['right','left'])if(pose.grips[label])solveArm(label,(onBike?root:tools).localToWorld(new THREE.Vector3(...pose.grips[label])),gripQ);}
  if(transitionState){const t=transitionState;t.time+=dt;transitionAlpha=THREE.MathUtils.smoothstep(t.time/t.duration,0,1);for(let i=0;i<bones.length;i++){const target=bones[i].quaternion.clone();bones[i].position.lerpVectors(t.pose[i].p,bones[i].position,transitionAlpha);bones[i].quaternion.copy(t.pose[i].q).slerp(target,transitionAlpha);}const lift=Math.sin(Math.PI*transitionAlpha);byName.rightThigh.rotation.x-=lift*.30;byName.rightThigh.rotation.z-=lift*.22;root.position.addScaledVector(t.offset,1-transitionAlpha);root.position.y+=lift*.05;root.rotation.y+=t.yawOffset*(1-transitionAlpha);if(t.time>=t.duration){transitionState=null;transitionAlpha=1;}}
  root.updateMatrixWorld(true);lastErrors={};if(pose.grips)for(const label of ['right','left'])if(pose.grips[label])lastErrors[label]=byName[label+'Hand'].getWorldPosition(new THREE.Vector3()).distanceTo((onBike?root:tools).localToWorld(new THREE.Vector3(...pose.grips[label])));
  mesh.updateMatrixWorld(true);
  visitor?.update({feetOnGround:onFoot,ground:options.ground,cycle,movement,run,
   alignArms:useArmMotion&&pose.mode!=='sit'&&!transitionState,
   armDirections:animateGrounded?rocket?.arms():null,
   wristFrames:animateGrounded?rocket?.wrists():null,
   restHands:pose.mode==='sit'&&Boolean(pose.seat)&&!pose.grips&&!transitionState});
  if(pose.grips&&!onBike&&visitor?.active()){
   visitor.gripTool(tools,pose.grips);
   lastErrors=visitor.gripErrors(tools,pose.grips);
  }
 }
 return{root,mesh,material,skeleton,bones:byName,tools,update,transition,resetTransition,setAppearance,setFade,dispose,solePosition,look:()=>look,state:()=>({look,winter,realistic:visitor?.active()??false,facing:root.rotation.y,gripErrors:{...lastErrors},toolWorld:tools.getWorldPosition(new THREE.Vector3()).toArray(),height:1.80,vertices:geometry.attributes.position.count,triangles:geometry.index.count/3,locomotion:{...weights,speed:smoothSpeed},transition:transitionState?.kind||null,transitionAlpha,animationSource:"Rocketbox · Quaternius / KinemIQ",bones:bones.length,skinnedMeshes:1,armTargets:['rightHand','leftHand'],hands:{right:byName.rightHand.getWorldPosition(new THREE.Vector3()).toArray(),left:byName.leftHand.getWorldPosition(new THREE.Vector3()).toArray()}})};
}
