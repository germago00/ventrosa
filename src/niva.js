import * as THREE from 'three';
import {dynamicObject} from './geometry-kit.js';
import {buildVehicle} from './vehicle-mesh.js';
import {NIVA_HOME} from './room-protocol.mjs';

const yawAngle=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
const quat=angle=>({x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)});

function buildModel(){
 const {root,wheels}=buildVehicle();dynamicObject(root,'niva');
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=48;const ink=canvas.getContext('2d');
 ink.fillStyle='#eeeadd';ink.fillRect(0,0,192,48);ink.strokeStyle='#252923';ink.lineWidth=4;ink.strokeRect(2,2,188,44);ink.font='bold 34px monospace';ink.fillStyle='#212421';ink.textAlign='center';ink.textBaseline='middle';ink.fillText('R & G',96,25);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const plate=new THREE.Mesh(new THREE.PlaneGeometry(.42,.103),new THREE.MeshBasicMaterial({map:texture}));
 plate.position.set(0,.60,1.895);root.add(plate);const rear=plate.clone();rear.position.z=-1.895;rear.rotation.y=Math.PI;root.add(rear);
 return{root,wheels};
}

export function createNiva(scene,env,playerCollider,pickup){
 const spec=pickup||{...NIVA_HOME,id:'ref/niva',name:'Lada Niva · Casa la Cal 5'};
 const {root,wheels}=pickup?buildVehicle({pickup:true,color:pickup.color}):buildModel();
 if(pickup)dynamicObject(root,spec.id);
 root.name=spec.name;scene.add(root);
 const state={x:spec.x,z:spec.z,heading:spec.heading,y:0,speed:0},target={...state};
 const radius=wheels[0].radius,track=2*Math.abs(wheels[0].steering.position.x),wheelbase=wheels[1].steering.position.z-wheels[0].steering.position.z;
 const halfLength=pickup?2.23:1.72,halfWidth=pickup?.91:.81;
 let parked,driving=false,driver=null,rotation=0,steerVisual=0;
 const shape=new env.RAPIER.Cuboid(halfWidth-.04,.44,halfLength-.10);
 const down={x:0,y:-1,z:0};
 const drivingSurface=(x,z,reference)=>{
  const ground=env.ground(x,z);
  for(const bridge of env.bridgeDecks){
   const xx=x-bridge.cx,zz=z-bridge.cz;
   const along=xx*bridge.tx+zz*bridge.tz,lateral=xx*bridge.nx+zz*bridge.nz;
   if(Math.abs(lateral)>bridge.W/2-.06||Math.abs(along)>bridge.L/2+4)continue;
   if(Math.abs(along)<=bridge.L/2)return bridge.deck;
   const end=Math.sign(along)*(bridge.L/2+4);
   const apron=env.ground(bridge.cx+end*bridge.tx+lateral*bridge.nx,bridge.cz+end*bridge.tz+lateral*bridge.nz)+.06;
   return THREE.MathUtils.lerp(bridge.deck,apron,(Math.abs(along)-bridge.L/2)/4);
  }
  const start=Math.max(ground+.65,reference+.93);
  const ray=new env.RAPIER.Ray({x,y:start,z},down);
  let surface=-Infinity;
  env.world.intersectionsWithRay(ray,Math.min(4.5,Math.max(1.7,start-ground+1.3)),true,hit=>{
   const y=start-hit.timeOfImpact;
   if(hit.normal.y>.26&&y<=reference+.93)surface=Math.max(surface,y);
   return true;
  },undefined,undefined,parked??undefined,undefined,c=>c.handle!==playerCollider.handle&&!c.isSensor());
  return Number.isFinite(surface)&&surface>=ground-1.0?Math.max(ground,surface):ground;
 };
 function supporter(x,z,heading,reference,probe=false){
  const sx=Math.sin(heading),cz=Math.cos(heading);
  const height=(right,forward)=>{
   const xx=x+cz*right+sx*forward,zz=z-sx*right+cz*forward;
   return probe?drivingSurface(xx,zz,reference):env.ground(xx,zz);
  };
  const samples=wheels.map(({steering})=>height(steering.position.x,steering.position.z));
  const [lr,lf,rr,rf]=samples,front=(lf+rf)/2,back=(lr+rr)/2,left=(lf+lr)/2,right=(rf+rr)/2;
  const y=(front+back)/2;
  return{y,pitch:-Math.atan2(front-back,wheelbase),roll:Math.atan2(right-left,track),samples};
 }
 const poi={id:spec.id,name:spec.name,x:state.x,z:state.z,y:0};env.mapData.pois.push(poi);
 const ride={y:0,pitch:0,roll:0};
 function render(support=supporter(state.x,state.z,state.heading,state.y,true),dt=0,acceleration=0){
  state.y=support.y;
  const weight=dt?1-Math.exp(-dt*13):1;
  ride.y=THREE.MathUtils.lerp(ride.y,support.y,weight);
  ride.pitch=THREE.MathUtils.lerp(ride.pitch,support.pitch-Math.max(-.052,Math.min(.052,acceleration*.006)),weight);
  ride.roll=THREE.MathUtils.lerp(ride.roll,support.roll+steerVisual*Math.min(.07,state.speed**2*.0005),weight);
  root.position.set(state.x,ride.y+.025,state.z);
  root.rotation.set(ride.pitch,state.heading,ride.roll,'YXZ');
  wheels.forEach(({steering,wheel,front,radius},i)=>{
   const plane=ride.y+Math.tan(ride.roll)*steering.position.x-Math.tan(ride.pitch)*steering.position.z;
   const stroke=THREE.MathUtils.clamp(support.samples[i]-plane,-.17,.17);
   steering.position.y=radius+stroke;wheel.rotation.x=rotation;steering.rotation.y=front?-steerVisual*.41:0;
  });
  Object.assign(poi,{x:state.x,y:state.y,z:state.z});
  if(parked){parked.setTranslation({x:state.x,y:state.y+.94,z:state.z});parked.setRotation(quat(state.heading));}
 }
 function setParked(enabled){
  if(!enabled&&parked){env.world.removeCollider(parked,true);parked=null;}
  if(enabled&&!parked)parked=env.world.createCollider(env.RAPIER.ColliderDesc.cuboid(halfWidth,.50,halfLength).setTranslation(state.x,state.y+.94,state.z).setRotation(quat(state.heading)));
 }
 function near(point){return Math.hypot(point.x-state.x,point.z-state.z)<3.05&&Math.abs(point.y-state.y)<1.65;}
 function mount(){
  driving=true;state.speed=0;setParked(false);
  return state;
 }
 function stop(){driving=false;state.speed=0;setParked(true);}
 function obstruction(x,z,heading,support){
  const orientation=new THREE.Quaternion().setFromEuler(new THREE.Euler(support.pitch,heading,support.roll,'YXZ'));
  return env.world.intersectionWithShape({x,y:support.y+1.08,z},orientation,shape,undefined,undefined,playerCollider,undefined,collider=>collider.handle!==parked?.handle&&!env.terrainColliders.has(collider.handle)&&!collider.isSensor());
 }
 function inspect(x=state.x,z=state.z,heading=state.heading){
  const support=supporter(x,z,heading,env.ground(x,z),true),hit=obstruction(x,z,heading,support);
  return{x,z,heading,...support,hit:hit?{shape:hit.shapeType(),at:hit.translation()}:null};
 }
 function audit(){
  return env.mapData.roads.map(road=>{
   const blocks=[];let samples=0,open=0;
   for(let index=1;index<road.points.length;index++){
    const [x,,z]=road.points[index],a=road.points[index-1],dx=x-a[0],dz=z-a[2],length=Math.hypot(dx,dz);
    if(length<.1||x<-322||x>422||z<-422||z>322)continue;
    const heading=Math.atan2(dx,dz);samples++;
    let best;
    for(const offset of [0,-.52,.52,-1.04,1.04]){
     const spot=inspect(x+dz/length*offset,z-dx/length*offset,heading);
     best??=spot;
     if(!spot.hit){open++;best=null;break;}
    }
    if(best)blocks.push({x,z,hit:best.hit});
   }
   return{id:road.id,name:road.name,kind:road.kind,samples,open,blocks};
  });
 }
 function testLeg(x,z,heading,length,throttle=1){
  if(driving)return null;
  const previous={...state},oldRotation=rotation,oldSteer=steerVisual;
  setParked(false);
  Object.assign(state,{x,z,heading,speed:0,y:env.ground(x,z)});
  render();
  for(let m=0;m<900&&Math.hypot(state.x-x,state.z-z)<length;m++)move(1/60,throttle,0,true);
  const result={x:state.x,z:state.z,y:state.y,distance:Math.hypot(state.x-x,state.z-z)};
  Object.assign(state,previous);rotation=oldRotation;steerVisual=oldSteer;render();setParked(true);
  return result;
 }
 function exit(){
  for(const [side,forward] of [[-1,0],[1,0],[-1,-1.18],[1,-1.18],[0,-halfLength-.42],[0,halfLength+.42]]){
   const sx=Math.sin(state.heading),cz=Math.cos(state.heading);
   const x=state.x+side*(halfWidth+.54)*cz+forward*sx,z=state.z-side*(halfWidth+.54)*sx+forward*cz,y=env.ground(x,z);
   if(Math.abs(y-state.y)>.75||env.blocked(x,z,.35))continue;
   const hit=env.world.intersectionWithShape({x,y:y+.89,z},quat(0),new env.RAPIER.Capsule(.49,.29),undefined,undefined,parked??undefined,undefined,collider=>collider.handle!==playerCollider.handle&&!collider.isSensor());
   if(!hit)return{x,y,z,heading:state.heading};
  }
  return null;
 }
 function move(dt,throttle,steer,low=false,braking=false){
  const previousSpeed=state.speed;
  steerVisual=THREE.MathUtils.lerp(steerVisual,steer,1-Math.exp(-dt*9));
  if(!throttle&&Math.abs(state.speed)<.001){state.speed=0;render(undefined,dt);return 0;}
  const limit=braking?0:throttle>0?(low?7:17):throttle<0&&state.speed<.18?-5:0,acceleration=braking||throttle<0&&state.speed>.18?11:throttle?(low?7:5.8):3.1;
  state.speed+=THREE.MathUtils.clamp(limit-state.speed,-acceleration*dt,acceleration*dt);
  const turn=-steerVisual*THREE.MathUtils.clamp(state.speed*.34,-1.65,1.65)/(1+Math.max(0,Math.abs(state.speed)-7)*.09)*dt;
  for(const [travel,steering] of [[1,1],[.48,1],[1,0],[0,1]]){
   if(!travel&&!turn)continue;
   const angle=yawAngle(state.heading+turn*steering),x=state.x+Math.sin(angle)*state.speed*dt*travel,z=state.z+Math.cos(angle)*state.speed*dt*travel;
   if(x<-322||x>422||z<-422||z>322)continue;
   const support=supporter(x,z,angle,state.y,true);
   if(obstruction(x,z,angle,support))continue;
   const forward=(x-state.x)*Math.sin(angle)+(z-state.z)*Math.cos(angle);
   rotation=yawAngle(rotation+forward/radius);
   if(travel<1)state.speed*=.65;
   Object.assign(state,{x,z,heading:angle});render(support,dt,(state.speed-previousSpeed)/dt);
   return turn*steering;
  }
  state.speed=0;render(undefined,dt,-8);return 0;
 }
 function readRoom(car,id){
  driver=car.driver;
  if(!driving||driver!==id)Object.assign(target,car);
 }
 function update(dt){
  if(driving)return;
  const distance=Math.hypot(target.x-state.x,target.z-state.z);
  const angle=yawAngle(target.heading-state.heading);
  if(distance<.002&&Math.abs(angle)<.002)return;
  const weight=distance>8?1:1-Math.exp(-dt*13);
  const heading=yawAngle(state.heading+angle*weight);
  const forward=(target.x-state.x)*Math.sin(heading)+(target.z-state.z)*Math.cos(heading);
  if(distance<=8)rotation=yawAngle(rotation+forward*weight/radius);
  steerVisual=THREE.MathUtils.lerp(steerVisual,distance>.012?-Math.sign(forward)*THREE.MathUtils.clamp(angle*4,-1,1):0,1-Math.exp(-dt*9));
  state.x+=(target.x-state.x)*weight;state.z+=(target.z-state.z)*weight;state.heading=heading;render(undefined,distance>8?0:dt);
 }
 function hold(){Object.assign(target,{x:state.x,z:state.z,heading:state.heading});driver=null;}
 function finish(){stop();hold();}
 state.y=env.ground(state.x,state.z);render();setParked(true);
 function show(point=spec){
  Object.assign(state,{x:point.x,z:point.z,heading:point.heading,y:env.ground(point.x,point.z),speed:0});
  hold();render();root.visible=true;setParked(true);
 }
 return{hide(){root.visible=false;setParked(false);},show,id:spec.id,name:spec.name,near,mount,stop,exit,move,readRoom,update,hold,finish,inspect,audit,testLeg,driving:()=>driving,driver:()=>driver,state:()=>state};
}
