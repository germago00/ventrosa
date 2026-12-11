import * as THREE from 'three';
import {mergeParts,partCylinder as cyl,dynamicObject} from './geometry-kit.js';
export function createFire(scene,frame){
 let on=false,time=0,fuel=0,smoulder=0;const at=frame?.hearth||[-26.4,6,146.8],chimney=frame?.chimney||[at[0],at[1]+3.0,at[2]],q=new THREE.Object3D();
 function sprite(smoke){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,36,0,32,32,31);g.addColorStop(0,smoke?'rgba(112,114,110,.58)':'rgba(255,244,165,.98)');g.addColorStop(.32,smoke?'rgba(127,129,122,.36)':'rgba(255,165,26,.85)');g.addColorStop(.70,smoke?'rgba(149,149,138,.10)':'rgba(241,70,6,.30)');g.addColorStop(1,'rgba(100,100,95,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
 const flames=dynamicObject(new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:sprite(false),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),10),'asador-flames');
 const smoke=dynamicObject(new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:sprite(true),transparent:true,depthWrite:false,side:THREE.DoubleSide}),16),'asador-smoke');flames.frustumCulled=smoke.frustumCulled=false;scene.add(flames,smoke);
 const glow=new THREE.PointLight(0xffa149,0,6,2);glow.position.set(at[0],at[1]+.35,at[2]);glow.userData.gameplayDynamic=true;scene.add(glow);
 const logs=[];for(const side of [-1,1])logs.push(cyl([at[0]+side*.22,at[1]-.05,at[2]],[.075,.75,.075],0x5b3d26,[Math.PI/2,0,side*.25]));const wood=new THREE.Mesh(mergeParts(logs),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));wood.name='asador-firewood';scene.add(wood);
 function update(dt,camera,atmosphere){
  time+=dt;if(on){fuel=Math.max(0,fuel-dt);if(fuel===0)on=false;}smoulder=on?9:Math.max(0,smoulder-dt);flames.visible=on;smoke.visible=on||smoulder>0;smoke.material.opacity=on?.82:smoulder/9*.65;glow.intensity=on?1.8+Math.sin(time*13)*.2:0;
  const facing=Math.atan2(camera.position.x-at[0],camera.position.z-at[2]);
  if(on){for(let i=0;i<10;i++){const t=(time*(.7+(i%3)*.13)+i*.173)%1;q.position.set(at[0]+Math.sin(i*2.3+time)*.22,at[1]+.12+t*.55,at[2]+Math.cos(i*2.7)*.19);q.rotation.set(0,facing,Math.sin(time*7+i)*.10);q.scale.set((.25+.09*Math.sin(time*9+i))*(1-t*.3),.55+t*.38,1);q.updateMatrix();flames.setMatrixAt(i,q.matrix);}flames.instanceMatrix.needsUpdate=true;}
  if(smoke.visible){const wind=atmosphere?.wind||[1,.27];for(let i=0;i<16;i++){const t=(time*.12+i/16)%1,drift=t*t*1.45;q.position.set(chimney[0]+drift*wind[0]+Math.sin(time*.6+i)*t*.20,chimney[1]+.15+t*5.3,chimney[2]+drift*wind[1]+Math.cos(i*1.7)*t*.12);if(camera.quaternion)q.quaternion.copy(camera.quaternion);else q.rotation.set(0,facing,0);q.rotateZ(Math.sin(time*.4+i)*.26);q.scale.setScalar((.56+t*1.7)*(1-Math.max(0,t-.84)*4));q.updateMatrix();smoke.setMatrixAt(i,q.matrix);}smoke.instanceMatrix.needsUpdate=true;}
 }
 function toggle(){if(on)on=false;else if(fuel>0)on=true;return on;}
 function addFuel(seconds=120){fuel+=seconds;on=true;smoulder=9;}
 update(0,{position:new THREE.Vector3()});return{toggle,addFuel,update,state:()=>({on,fuelSeconds:Math.round(fuel),smokeVisible:on||smoulder>0,smokePuffs:16,hearth:at,chimney}),near:p=>Math.hypot(p.x-at[0],p.z-at[2])<3.6};
}
