// Bake the MIT Rocketbox neutral runs onto the matching glTF rigs in place.
// Input: m-run.fbx and f-run.fbx from Microsoft-Rocketbox (see the asset notice).
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {AnimationMixer,LoopOnce,Object3D,Quaternion,Vector3} from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';

const source=process.argv[2];
const dir=new URL('../docs/assets/rocketbox/',import.meta.url);
const q=new Quaternion(),p=new Vector3();
for(const [sex,kind] of [['m','male'],['f','female']]){
 const input=readFileSync(join(source,sex+'-run.fbx'));
 const src=new FBXLoader().parse(input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),'');
 const clip=src.animations[0],mixer=new AnimationMixer(src),action=mixer.clipAction(clip);
 action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play();
 const path=new URL(kind+'-motion.glb',dir),raw=readFileSync(path),size=raw.readUInt32LE(12);
 const gltf=JSON.parse(raw.toString('utf8',20,20+size)),buffers=[raw.subarray(28+size)];
 const rig=gltf.nodes.map(n=>{
  const bone=new Object3D();
  bone.name=n.name.replaceAll(' ','_');
  if(n.translation)bone.position.fromArray(n.translation);
  if(n.rotation)bone.quaternion.fromArray(n.rotation);
  return bone;
 });
 gltf.nodes.forEach((n,i)=>n.children?.forEach(j=>rig[i].add(rig[j])));
 const core=/^Bip01_(Pelvis|Spine\d?|Neck|Head|[LR]_(Thigh|Calf|Foot|Toe0|Clavicle|UpperArm|Forearm|Hand))$/;
 const joints=rig.map((bone,index)=>({bone,index,source:src.getObjectByName(bone.name),rotations:[]}))
  .filter(entry=>core.test(entry.bone.name)&&entry.source);
 const hips=joints.find(entry=>entry.bone.name==='Bip01_Pelvis');
 const height=hips.bone.position.y;
 const times=[],positions=[];
 const frames=Math.round(clip.duration*30);
 let initialHeight;
 for(let i=0;i<=frames;i++){
  const time=i/frames*clip.duration;
  times.push(time);
  mixer.setTime(time);src.updateMatrixWorld(true);
  hips.source.getWorldPosition(p);
  initialHeight??=p.y;
  positions.push(0,height+(p.y-initialHeight)*.01,0);
  hips.bone.position.fromArray(positions,positions.length-3);
  for(const entry of joints){
   entry.bone.parent.getWorldQuaternion(q).invert();
   entry.source.getWorldQuaternion(entry.bone.quaternion).premultiply(q).normalize();
   const values=entry.rotations,last=values.length-4,boneQ=entry.bone.quaternion;
   const sign=last>=0&&q.fromArray(values,last).dot(boneQ)<0?-1:1;
   values.push(boneQ.x*sign,boneQ.y*sign,boneQ.z*sign,boneQ.w*sign);
  }
 }
 let offset=buffers[0].length;
 function accessor(values,type,arity){
  const data=Buffer.alloc(values.length*4);
  values.forEach((v,i)=>data.writeFloatLE(v,i*4));
  const view=gltf.bufferViews.length,i=gltf.accessors.length;
  gltf.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length});
  gltf.accessors.push({bufferView:view,componentType:5126,count:values.length/arity,type,
   ...(arity===1?{min:[values[0]],max:[values.at(-1)]}:{})});
  buffers.push(data);offset+=data.length;return i;
 }
 const inputIndex=accessor(times,'SCALAR',1);
 const samples=[{index:hips.index,path:'translation',output:accessor(positions,'VEC3',3)},
  ...joints.map(x=>({index:x.index,path:'rotation',output:accessor(x.rotations,'VEC4',4)}))];
 gltf.animations=gltf.animations.filter(a=>a.name!=='run');
 gltf.animations.push({name:'run',channels:samples.map(({index,path},sampler)=>({sampler,target:{node:index,path}})),
  samplers:samples.map(({output})=>({input:inputIndex,output,interpolation:'LINEAR'}))});
 gltf.buffers[0].byteLength=offset;
 const json=JSON.stringify(gltf),info=Buffer.from(json+' '.repeat((4-Buffer.byteLength(json)%4)%4));
 const head=Buffer.alloc(20),chunk=Buffer.alloc(8);
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+info.length+offset,8);
 head.writeUInt32LE(info.length,12);head.write('JSON',16);
 chunk.writeUInt32LE(offset);chunk.write('BIN\0',4);
 writeFileSync(path,Buffer.concat([head,info,chunk,...buffers]));
}
