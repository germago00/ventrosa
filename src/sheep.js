import {MathUtils} from 'three';
import {createAnimalModel} from './animal-models.js';
import {SHEEPFOLD_ID,sheepfoldFront} from './sheepfold.js';

export function createSheep(scene,env){
 const house=env.structures.find(h=>h.id===SHEEPFOLD_ID);
 if(!house)return {update(){},state:()=>[],near:()=>null,setShorn(){}};
 const front=sheepfoldFront(house),count=6,animals=[];
 const world=(u,d)=>[front.a[0]+front.dx*u+front.nx*d,front.a[1]+front.dz*u+front.nz*d];
 for(let i=0;i<count;i++){
  const u=(i+1)/(count+1),d=1.5+(i%3)*.52;
  const rig=createAnimalModel('sheep',scene,{name:'Oveja del redil '+(i+1),size:i===5?.78:.93+(i%4)*.045,tint:.87+(i%4)*.06,phase:i/count});
  const [x,z]=world(u,d);
  rig.root.position.set(x,env.ground(x,z),z);
  rig.root.rotation.y=front.angle+i*.92;
  animals.push({rig,u,d,home:u,goalU:u,goalD:d,wait:2+i*.9,mode:i%3?'graze':'rest',trip:i,look:0});
 }
 let bleatIn=2,caller=0;
 function update(dt,active,viewer,bleat){
  const [x,z]=world(.5,2),distance=Math.hypot(viewer.x-x,viewer.z-z);
  if(active&&distance<30&&(bleatIn-=dt)<=0){
   const sheep=animals[caller++%animals.length];bleat?.(sheep.rig.root.position);bleatIn=5.5+Math.random()*7;
  }
  for(const a of animals){
   const root=a.rig.root;
   root.visible=distance<100;
   if(!root.visible)continue;
   const t=active?dt:0,near=Math.hypot(viewer.x-root.position.x,viewer.z-root.position.z),watch=near<3.1;
   const [targetX,targetZ]=world(a.goalU,a.goalD);
   let targetYaw=root.rotation.y,speed=0;
   if(watch){
    a.look=1.3;
    targetYaw=Math.atan2(viewer.x-root.position.x,viewer.z-root.position.z);
   }else if(a.mode==='walk'){
    const dx=targetX-root.position.x,dz=targetZ-root.position.z,left=Math.hypot(dx,dz);
    if(left<.13){a.mode=a.trip%4===0?'rest':'graze';a.wait=5.5+a.trip%4;}
    else{
     targetYaw=Math.atan2(dx,dz);
     const blocked=animals.some(b=>a!==b&&Math.hypot(b.rig.root.position.x-root.position.x-dx/left*.46,b.rig.root.position.z-root.position.z-dz/left*.46)<.52);
     if(blocked){a.mode='graze';a.wait=1.6;}
     else{
      const step=Math.min(left,t*.50);
      a.u=MathUtils.lerp(a.u,a.goalU,step/left);
      a.d=MathUtils.lerp(a.d,a.goalD,step/left);
      const [x,z]=world(a.u,a.d);
      root.position.set(x,env.ground(x,z)+.015,z);
      speed=.50;
     }
    }
   }else if((a.wait-=t)<=0){
    a.trip++;
    a.goalU=MathUtils.clamp(a.home+Math.sin(a.trip*2.7)*.10,.10,.90);
    a.goalD=1.13+(1+Math.cos(a.trip*2.1))*.79;
    a.mode='walk';
   }
   a.look=Math.max(0,a.look-t);
   const turn=Math.atan2(Math.sin(targetYaw-root.rotation.y),Math.cos(targetYaw-root.rotation.y));
   root.rotation.y+=MathUtils.clamp(turn,-t*2.1,t*2.1);
   a.rig.pose(t,a.look>0?'alert':a.mode,speed,distance);
  }
 }
 function near(point,shorn){
  let closest=null,distance=2.15;
  for(let i=0;i<animals.length;i++){
   const position=animals[i].rig.root.position,dx=position.x-point.x,dz=position.z-point.z,d=Math.hypot(dx,dz);
   if(shorn.includes(i+1)||d>=distance||Math.abs(position.y-point.y)>1.15)continue;
   closest=i+1;distance=d;
  }
  return closest;
 }
 function setShorn(ids){
  for(const id of ids){
   const animal=animals[id-1];
   if(!animal||animal.shorn)continue;
   animal.shorn=true;animal.wait=4;
   const coat=animal.rig.root.children[0];
   if(coat){coat.scale.x*=.90;coat.scale.y*=.96;}
   animal.rig.root.traverse(object=>{
    if(!object.isMesh)return;
    const shorten=material=>{const copy=material.clone();copy.color?.multiplyScalar(.76);return copy;};
    object.material=Array.isArray(object.material)?object.material.map(shorten):shorten(object.material);
   });
  }
 }
 return {update,near,setShorn,state:()=>animals.map((a,i)=>({id:i+1,x:a.rig.root.position.x,z:a.rig.root.position.z,mode:a.mode,shorn:!!a.shorn,animated:a.rig.modelReady}))};
}
