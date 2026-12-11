import * as THREE from 'three';

export function createNivaCamera(env,camera,playerCollider){
 const pivot=new THREE.Vector3(),aim=new THREE.Vector3(),goal=new THREE.Vector3(),candidate=new THREE.Vector3(),shortened=new THREE.Vector3();
 const shaft=new THREE.Vector3(),direction=new THREE.Vector3(),side=new THREE.Vector3();
 const radius=new env.RAPIER.Ball(.20),rotation={x:0,y:0,z:0,w:1};
 let heading=0,reverse=false,active=false,choice=0,choiceTime=0;
 const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
 function clearance(to){
  shaft.subVectors(to,pivot);
  const length=shaft.length();if(length<.001)return 0;
  shaft.multiplyScalar(1/length);
  const hit=env.world.castShape(pivot,rotation,shaft,radius,.015,length,true,undefined,undefined,playerCollider,undefined,collider=>!collider.isSensor());
  return hit?Math.max(.06,Math.min(length,hit.time_of_impact-.12)):length;
 }
 function limit(to){
  const clear=clearance(to);
  return shortened.copy(pivot).addScaledVector(shaft,clear);
 }
 function update(point,yaw,pitch,distance,dt,snap,showRear){
  const reset=!active||snap;
  active=true;
  reverse=point.speed<-.55||reverse&&point.speed<-.16;
  const lookingBack=reverse||showRear,offset=yaw-point.heading-Math.PI;
  const target=point.heading+THREE.MathUtils.clamp(wrap(offset),-.92,.92)+(lookingBack?Math.PI:0);
  heading=reset?target:heading+wrap(target-heading)*(1-Math.exp(-dt*7));
  const turning=wrap(heading-point.heading),ahead=Math.cos(turning);
  pivot.set(point.x,point.y+1.93,point.z);
  direction.set(Math.sin(heading),0,Math.cos(heading));side.set(direction.z,0,-direction.x);
  const length=THREE.MathUtils.clamp(distance,4.0,9.5),lift=THREE.MathUtils.clamp(.9+pitch*2.7,.75,2.50);
  function option(index,out){
   out.copy(pivot).addScaledVector(direction,-length);
   if(index===1)out.addScaledVector(side,-.85);
   if(index===2)out.addScaledVector(side,.85);
   out.y+=lift+(index===3?1.26:0);
   if(index===3)out.addScaledVector(direction,length*.32);
   out.y=Math.max(out.y,env.ground(out.x,out.z)+.48);
  }
  choiceTime-=dt;
  if(reset||choiceTime<=0){
   let best=0,bestScore=-Infinity;
   for(let index=0;index<4;index++){
    option(index,candidate);
    const usable=clearance(candidate),score=usable-(index===0?0:index===3?.24:.42)+(choice===index?.16:0);
    if(score>bestScore){bestScore=score;best=index;}
    if(index===0&&usable>=length-.1)break;
   }
   choice=best;choiceTime=.11;
  }
  option(choice,candidate);goal.copy(limit(candidate));
  if(reset)camera.position.copy(goal);
  else{
   const closing=goal.distanceToSquared(pivot)<camera.position.distanceToSquared(pivot);
   camera.position.lerp(goal,1-Math.exp(-dt*(closing?18:6)));
   camera.position.copy(limit(camera.position));
  }
  const proximity=camera.position.distanceTo(pivot),lookAhead=THREE.MathUtils.clamp(2.3-proximity*.16,1.05,2.3);
  aim.set(point.x+Math.sin(point.heading)*lookAhead*ahead,point.y+1.06,point.z+Math.cos(point.heading)*lookAhead*ahead);
  camera.lookAt(aim);
 }
 return{update,reset:()=>{active=false;reverse=false;choice=0;choiceTime=0;}};
}
