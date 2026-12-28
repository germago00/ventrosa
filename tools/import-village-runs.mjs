import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {AnimationMixer,LoopOnce,Object3D,Quaternion,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Source: KinemIQ_Free_Animations_CC0_GLB.zip, v1.0 (see asset credits).
const source=process.argv[2];
if(!source)throw new Error('Provide the extracted KinemIQ pack folder.');
function readGlb(path){
 const file=readFileSync(path),size=file.readUInt32LE(12);
 return {file,json:JSON.parse(file.toString('utf8',20,20+size)),binary:file.subarray(28+size)};
}
function skeleton(json){
 const nodes=json.nodes.map(info=>{
  const node=new Object3D();
  node.name=info.name.replaceAll(' ','_');
  if(info.translation)node.position.fromArray(info.translation);
  if(info.rotation)node.quaternion.fromArray(info.rotation);
  return node;
 });
 json.nodes.forEach((info,i)=>info.children?.forEach(index=>nodes[i].add(nodes[index])));
 return nodes;
}
const mannequin=skeleton(readGlb(join(source,'KinemIQ_Mannequin.glb')).json);
const sourceHipHeight=mannequin.find(o=>o.name==='pelvis').getWorldPosition(new Vector3()).y;
const loader=new GLTFLoader();
const sources=[
 ['relaxed','Idle_relaxed'],['natural_walk','Walk_forwards'],
 ['run','Run_jog_forwards'],['sprint','Run_sprint'],
];
const clips=await Promise.all(sources.map(async ([name,file])=>{
 const {file:glb}=readGlb(join(source,'GLB',file+'.glb'));
 const animation=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
 return {name,rig:animation.scene,clip:animation.animations[0]};
}));
const names=[
 ['Pelvis','pelvis'],['Spine','spine_01'],['Spine1','spine_02'],['Spine2','spine_03'],
 ['Neck','neck_01'],['Head','Head'],
 ...['L','R'].flatMap(side=>Object.entries({
  Thigh:['thigh','calf'],Calf:['calf','foot'],Foot:['foot','ball'],Toe0:['ball',''],
  Clavicle:['clavicle',''],UpperArm:['upperarm','lowerarm'],Forearm:['lowerarm','hand'],Hand:['hand',''],
 }).map(([target,[joint,child]])=>[side+'_'+target,joint+'_'+side.toLowerCase(),child&&child+'_'+side.toLowerCase()])),
];
for(const kind of ['male','female']){
 const path=new URL('../docs/assets/rocketbox/'+kind+'-motion.glb',import.meta.url);
 const {json,binary}=readGlb(path),target=skeleton(json);
 // Generated accessors are appended after this boundary, so rerunning keeps
 // the archive size stable and can replace the baked clips in place.
 const base=json.extras?.ventrosaGaitBase??{
  bytes:binary.length,accessors:json.accessors.length,views:json.bufferViews.length
 };
 json.extras={...json.extras,ventrosaGaitBase:base};
 json.accessors.length=base.accessors;
 json.bufferViews.length=base.views;
 const buffers=[binary.subarray(0,base.bytes)];
 let length=base.bytes;
 function accessor(values,type,arity){
  const data=Buffer.alloc(values.length*4);
  values.forEach((value,i)=>data.writeFloatLE(value,i*4));
  const view=json.bufferViews.length,index=json.accessors.length;
  json.bufferViews.push({buffer:0,byteOffset:length,byteLength:data.length});
  json.accessors.push({bufferView:view,componentType:5126,count:values.length/arity,type,
   ...(arity===1?{min:[values[0]],max:[values.at(-1)]}:{})});
  buffers.push(data);length+=data.length;
  return index;
 }
 json.animations=json.animations.filter(a=>!clips.some(c=>c.name===a.name));
 for(const {name,rig,clip} of clips){
  const bindings=names.map(([targetName,sourceName,childName])=>{
   const index=target.findIndex(o=>o.name==='Bip01_'+targetName);
   const bone=target[index],moving=rig.getObjectByName(sourceName);
   const rest=mannequin.find(o=>o.name===sourceName);
   if(!bone||!moving||!rest)throw new Error('Missing joint '+sourceName);
   const base=rest.getWorldQuaternion(new Quaternion()).invert().multiply(bone.getWorldQuaternion(new Quaternion()));
   const child=childName&&rig.getObjectByName(childName);
   const targetChild=child&&bone.children.find(o=>o.name.endsWith('_'+names.find(x=>x[1]===childName)?.[0]));
   return {index,bone,moving,child,targetChild,base,targetName,output:[],world:new Quaternion()};
  }).sort((a,b)=>a.index-b.index);
  const pelvis=bindings[0],height=pelvis.bone.position.y;
  const mixer=new AnimationMixer(rig),action=mixer.clipAction(clip);
  action.setLoop(LoopOnce,1).play();action.clampWhenFinished=true;
  const count=Math.ceil(clip.duration*(name==='relaxed'?20:30)),times=[],heights=[];
  const q=new Quaternion(),swing=new Quaternion(),p=new Vector3(),from=new Vector3(),to=new Vector3();
  const armSwing={L:new Quaternion(),R:new Quaternion()};
  for(let i=0;i<=count;i++){
   const time=i===count?0:i/count*clip.duration;
   times.push(i/count*clip.duration);
   mixer.setTime(time);rig.updateMatrixWorld(true);
   const displacement=pelvis.moving.getWorldPosition(p).y-sourceHipHeight;
   heights.push(0,height+displacement*.78,0);
   pelvis.bone.position.set(0,heights.at(-2),0);
   for(const entry of bindings){
    const {bone,moving,base,child,targetChild,output,world,targetName}=entry;
    moving.getWorldQuaternion(world).multiply(base);
    if(targetChild){
     from.copy(targetChild.position).normalize().applyQuaternion(world);
     to.setFromMatrixPosition(child.matrixWorld).sub(p.setFromMatrixPosition(moving.matrixWorld)).normalize();
     const arm=/^([LR])_(UpperArm|Forearm)$/.exec(targetName);
     if(arm){
      const side=arm[1],sign=side==='L'?1:-1,upper=arm[2]==='UpperArm';
      const running=name==='run'||name==='sprint';
      // Fit the capture to street clothes and a narrower shoulder silhouette.
      // Let the elbow drive the forearm, then carry that correction to the hand.
      if(upper){
       to.x=sign*Math.max(.065,Math.abs(to.x)*(running?.57:.40));
       if(!running&&name==='relaxed')to.z*=.53;
      }else{
       to.x*=running?.54:.58;
       if(name==='relaxed')to.z*=.52;
       armSwing[side].setFromUnitVectors(
        p.setFromMatrixPosition(child.matrixWorld).sub(from.setFromMatrixPosition(moving.matrixWorld)).normalize(),
        to.normalize());
       from.copy(targetChild.position).normalize().applyQuaternion(world);
      }
      to.normalize();
     }
     world.premultiply(swing.setFromUnitVectors(from,to));
    }else if(targetName.endsWith('_Hand')){
     world.premultiply(armSwing[targetName[0]]);
    }
    bone.parent.getWorldQuaternion(q).invert().multiply(world).normalize();
    bone.quaternion.copy(q);
    const sign=output.length&&swing.fromArray(output,output.length-4).dot(q)<0?-1:1;
    output.push(q.x*sign,q.y*sign,q.z*sign,q.w*sign);
   }
  }
  // Restore the bind pose before mapping the next source clip.
  for(const {index,bone} of bindings)bone.quaternion.fromArray(json.nodes[index].rotation??[0,0,0,1]);
  pelvis.bone.position.fromArray(json.nodes[pelvis.index].translation);
  const input=accessor(times,'SCALAR',1);
  const tracks=[{node:pelvis.index,path:'translation',output:accessor(heights,'VEC3',3)},
   ...bindings.map(({index,output})=>({node:index,path:'rotation',output:accessor(output,'VEC4',4)}))];
  json.animations.push({name,channels:tracks.map(({node,path},sampler)=>({sampler,target:{node,path}})),
   samplers:tracks.map(({output})=>({input,output,interpolation:'LINEAR'}))});
 }
 json.buffers[0].byteLength=length;
 const raw=JSON.stringify(json),info=Buffer.from(raw+' '.repeat((4-Buffer.byteLength(raw)%4)%4));
 const head=Buffer.alloc(20),chunk=Buffer.alloc(8);
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+info.length+length,8);
 head.writeUInt32LE(info.length,12);head.write('JSON',16);
 chunk.writeUInt32LE(length);chunk.write('BIN\0',4);
 writeFileSync(path,Buffer.concat([head,info,chunk,...buffers]));
}
