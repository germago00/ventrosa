import * as THREE from 'three';
import {buildVehicle} from './vehicle-mesh.js';
// Static decoration. No house, street, fountain or terrace transform is edited.
export const PARKED_PICKUPS=[{id:'ref/pickup-cal3',name:'Pickup · Casa la Cal 3',x:-5.55,z:128.35,heading:-1.926,color:0x73826e},{id:'ref/pickup-bar',name:'Pickup · frente al bar',x:-48,z:123.2,heading:1.183,color:0xb5aaa0}];
export function createParkedPickups(scene,env){
 const result=[];for(const spec of PARKED_PICKUPS){const {root}=buildVehicle({pickup:true,color:spec.color}),forward=new THREE.Vector2(Math.sin(spec.heading),Math.cos(spec.heading)),right=new THREE.Vector2(Math.cos(spec.heading),-Math.sin(spec.heading)),height=(r,f)=>env.ground(spec.x+right.x*r+forward.x*f,spec.z+right.y*r+forward.y*f),front=(height(-.94,1.43)+height(.94,1.43))/2,back=(height(-.94,-1.49)+height(.94,-1.49))/2,left=(height(-.94,1.43)+height(-.94,-1.49))/2,rightY=(height(.94,1.43)+height(.94,-1.49))/2;
 root.position.set(spec.x,(front+back)/2+.035,spec.z);root.rotation.set(-Math.atan2(front-back,2.92),spec.heading,Math.atan2(rightY-left,1.88),'YXZ');root.name=spec.name;root.userData.parkedPickup=true;scene.add(root);root.updateMatrixWorld();const q=root.quaternion;
 const center=new THREE.Vector3(0,.87,0).applyQuaternion(q).add(root.position);env.world.createCollider(env.RAPIER.ColliderDesc.cuboid(.91,.61,2.27).setTranslation(center.x,center.y,center.z).setRotation({x:q.x,y:q.y,z:q.z,w:q.w}));env.mapData.pois.push({id:spec.id,name:spec.name,x:spec.x,z:spec.z,y:env.ground(spec.x,spec.z)});result.push({...spec,y:root.position.y});}return result;
}
