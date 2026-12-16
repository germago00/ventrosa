import * as THREE from 'three';
import {dynamicObject} from './geometry-kit.js';
import {buildVehicle} from './vehicle-mesh.js';

// The delivery follows the existing approach road and Calle del Valle.
const ARRIVAL = 9;
const STOP = 9.5;
const DEPARTURE = 10.5;
const END = 11;

export function createBaker(scene,env){
 const points=id=>env.mapData.roads.find(road=>road.id===id).points;
 const approach=points('way/375507090').slice(0,40).reverse();
 const valley=points('way/282279493');
 const ordered=Math.hypot(valley[0][0]-approach.at(-1)[0],valley[0][2]-approach.at(-1)[2])<5?valley:[...valley].reverse();
 const stop=ordered.findIndex(([x,,z])=>x>-77&&z>92);
 const route=[...approach,...ordered.slice(1,stop+1)].map(([x,,z])=>new THREE.Vector3(x,0,z));
 const path=new THREE.CatmullRomCurve3(route);
 const {root,wheels}=buildVehicle({pickup:true,van:true,color:0xdfc79e});
 dynamicObject(root,'Furgoneta del panadero');
 const canvas=document.createElement('canvas');
 canvas.width=256;canvas.height=64;
 const ink=canvas.getContext('2d');
 ink.fillStyle='#703e27';ink.fillRect(0,0,256,64);
 ink.fillStyle='#fff5da';ink.textAlign='center';ink.font='bold 34px sans-serif';ink.fillText('PANADERÍA',128,44);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const signMaterial=new THREE.MeshBasicMaterial({map:texture});
 for(const side of [-1,1]){
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.34,.31),signMaterial);
  sign.position.set(side*.91,1.69,-1.38);sign.rotation.y=side*Math.PI/2;root.add(sign);
 }
 scene.add(root);root.visible=false;
 let phase='fuera';
 const point=new THREE.Vector3(),tangent=new THREE.Vector3(),length=path.getLength();
 function update(weather){
  const hour=weather.hour;
  root.visible=hour>=ARRIVAL&&hour<END;
  phase=!root.visible?'fuera':hour<STOP?'llegando':hour<DEPARTURE?'repartiendo':'saliendo';
  if(!root.visible)return;
  const fraction=phase==='llegando'?(hour-ARRIVAL)/(STOP-ARRIVAL):phase==='saliendo'?1-(hour-DEPARTURE)/(END-DEPARTURE):1;
  path.getPointAt(fraction,point);path.getTangentAt(fraction,tangent);
  const heading=Math.atan2(tangent.x,tangent.z),sin=Math.sin(heading),cos=Math.cos(heading);
  // Pull up on the plaza side of the road, facing into the village.
  const shoulder=2.1*THREE.MathUtils.smoothstep(fraction,.89,1);
  point.x+=cos*shoulder;point.z-=sin*shoulder;
  const turn=phase==='saliendo'?Math.PI:Math.PI*THREE.MathUtils.smoothstep(hour,DEPARTURE-.12,DEPARTURE);
  const yaw=heading+turn,sy=Math.sin(yaw),cy=Math.cos(yaw);
  const heights=wheels.map(({steering})=>env.ground(point.x+cy*steering.position.x+sy*steering.position.z,point.z-sy*steering.position.x+cy*steering.position.z));
  const [lr,lf,rr,rf]=heights;
  root.position.set(point.x,(lr+lf+rr+rf)/4+.025,point.z);
  root.rotation.set(-Math.atan2((lf+rf-lr-rr)/2,2.92),yaw,Math.atan2((rr+rf-lr-lf)/2,1.88),'YXZ');
  for(const {wheel,radius} of wheels)wheel.rotation.x=(phase==='saliendo'?2-fraction:fraction)*length/radius;
 }
 return {update,state:()=>({phase,x:root.position.x,z:root.position.z,visible:root.visible})};
}
