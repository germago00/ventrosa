import {Euler,Group,Mesh,MeshStandardMaterial,Quaternion,Vector3,MathUtils} from 'three';
import {dynamicObject,mergeParts,partBox,partCylinder} from './geometry-kit.js';

export function createChurchGate(scene,world,RAPIER,anchor){
 if(!anchor)return null;
 const {left,right,forward}=anchor;
 const center=new Vector3().fromArray(left).lerp(new Vector3().fromArray(right),.5);
 const across=new Vector3(right[0]-left[0],0,right[2]-left[2]);
 const half=across.length()/2;
 across.normalize();
 const bearing=Math.atan2(-across.z,across.x);
 const width=anchor.width??1,height=anchor.height??1,leafCount=anchor.leaves??1;
 const iron=leafCount===2?0x555f60:0x46534a,parts=[];
 const root=new Group();
 root.position.copy(center);root.rotation.y=bearing;
 root.name=leafCount===2?'Verja del jardín de la iglesia':'Cancela de la iglesia';
 scene.add(root);
 const material=new MeshStandardMaterial({vertexColors:true,roughness:.87,metalness:.18});
 function mesh(parent,pieces){
  const m=new Mesh(mergeParts(pieces),material);
  m.castShadow=true;m.receiveShadow=true;parent.add(m);
 }
 for(const side of [-1,1]){
  const x=side*(width/2+.033),extension=half-width/2;
  parts.push(partBox([x,.52,0],[.066,1.04,.066],iron));
  for(const y of [.22,.54,.91])parts.push(partBox([side*(half+width/2)*.5,y,0],[extension,.035,.041],iron));
  for(const t of [.45,.85])parts.push(partBox([side*(width/2+extension*t),.55,0],[.021,.76,.023],iron));
  const p=center.clone().addScaledVector(across,side*(half+width/2)*.5);
  world.createCollider(RAPIER.ColliderDesc.cuboid(extension/2,.52,.034)
   .setTranslation(p.x,center.y+.53,p.z).setRotation(new Quaternion().setFromEuler(new Euler(0,bearing,0))));
 }
 mesh(root,parts);
 const q=new Quaternion(),rotation=new Euler(),mid=new Vector3(),sweep=new Vector3();
 const openAngle=(Math.sin(bearing)*forward[0]+Math.cos(bearing)*forward[1]>0?-1:1)*Math.PI*.52;
 const leaves=Array.from({length:leafCount},(_,index)=>{
  const sign=index===0?1:-1,length=width/leafCount,body=length-.022;
  const pivot=dynamicObject(new Group(),'Hoja de la cancela');
  pivot.position.x=-sign*width/2;root.add(pivot);
  const pieces=[];
  for(const y of [.075,height-.055])pieces.push(partBox([sign*length/2,y,0],[body,.043,.045],iron));
  const stems=Math.round(length/.105);
  for(let i=0;i<stems;i++)pieces.push(partBox([sign*(i+.48)*length/stems,height*.51,0],[.021,height-.09,.024],iron));
  for(const y of [.24,.76])pieces.push(partCylinder([0,y,0],[.031,.109,.031],0x383e37));
  if(leafCount===2){
   for(let y=.20;y<height-.10;y+=.12)pieces.push(partBox([sign*length/2,y,-.008],[body,.009,.012],iron));
   const g=new Vector3(sign*body,height-.14,0);
   pieces.push(partBox([sign*body/2,height/2,0],[g.length(),.024,.033],iron,[0,0,Math.atan2(g.y,g.x)]));
  }
  pieces.push(partBox([sign*(length-.10),.57,.026],[.15,.048,.045],0x766f5f));
  mesh(pivot,pieces);
  const collider=world.createCollider(RAPIER.ColliderDesc.cuboid(body/2,height/2,.034));
  return {pivot,hinge:center.clone().addScaledVector(across,-sign*width/2),sign,length,collider};
 });
 let angle=0,target=0;
 function sync(){
  for(const leaf of leaves){
   leaf.pivot.rotation.y=angle*leaf.sign;
   q.setFromEuler(rotation.set(0,bearing+angle*leaf.sign,0));
   mid.set(leaf.sign*leaf.length/2,height/2+.015,0).applyQuaternion(q).add(leaf.hinge);
   leaf.collider.setTranslation(mid);leaf.collider.setRotation(q);
  }
 }
 function near(p,range=1.5){return Math.abs(p.y-center.y)<.8&&Math.hypot(p.x-center.x,p.z-center.z)<range+(leafCount===2?.35:0);}
 function open(){target=openAngle;}
 function toggle(p){
  if(!near(p))return false;
  target=target===0?openAngle:0;
  return true;
 }
 function update(dt,p){
  const step=MathUtils.clamp(target-angle,-dt*2.7,dt*2.7);
  if(!step)return;
  const closing=target===0;
  if(closing&&near(p,1.25)){
   for(const leaf of leaves){
    const next=bearing+(angle+step)*leaf.sign;
    sweep.set(p.x-leaf.hinge.x,0,p.z-leaf.hinge.z);
    const along=(Math.cos(next)*sweep.x-Math.sin(next)*sweep.z)*leaf.sign;
    const cross=Math.sin(next)*sweep.x+Math.cos(next)*sweep.z;
    if(along>-.29&&along<leaf.length+.29&&Math.abs(cross)<.36)return;
   }
  }
  angle+=step;
  sync();
 }
 sync();
 return {update,open,toggle,near,handles:leaves.map(leaf=>leaf.collider.handle),state:()=>({x:center.x,y:center.y,z:center.z,width,height,angle,open:target!==0})};
}
