import * as THREE from 'three';
const CAPACITY=192;
function bootTexture(){
 const c=document.createElement('canvas');c.width=64;c.height=128;const q=c.getContext('2d');
 function outline(){q.beginPath();q.moveTo(28,8);q.bezierCurveTo(12,9,9,26,12,52);q.bezierCurveTo(14,70,18,76,17,94);q.bezierCurveTo(15,118,23,123,36,120);q.bezierCurveTo(49,117,48,105,47,92);q.bezierCurveTo(45,76,51,64,52,47);q.bezierCurveTo(54,20,46,6,28,8);q.closePath();}
 // Soft raised rim, darker compressed sole and a simple boot tread.
 q.shadowColor='rgba(45,62,80,.32)';q.shadowBlur=3;q.shadowOffsetY=2;q.fillStyle='rgba(219,232,240,.69)';outline();q.fill();q.shadowBlur=0;q.shadowOffsetY=0;
 q.save();q.translate(32,64);q.scale(.76,.91);q.translate(-32,-64);outline();q.clip();const g=q.createLinearGradient(8,0,54,0);g.addColorStop(0,'#8295a1');g.addColorStop(.30,'#9caeba');g.addColorStop(.72,'#8ea1ae');g.addColorStop(1,'#6d8292');q.fillStyle=g;q.fillRect(0,0,64,128);
 q.strokeStyle='rgba(199,214,223,.76)';q.lineWidth=3;for(let y=24;y<70;y+=11){q.beginPath();q.moveTo(12,y-3);q.lineTo(31,y+3);q.lineTo(52,y-3);q.stroke();}for(let y=91;y<120;y+=9){q.beginPath();q.moveTo(17,y);q.lineTo(48,y);q.stroke();}q.fillStyle='rgba(208,220,228,.46)';q.fillRect(18,75,28,5);q.restore();
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2;return texture;
}
export function createSnowFootprints(scene,env){
 const geometry=new THREE.PlaneGeometry(.19,.34);geometry.rotateX(-Math.PI/2);geometry.rotateY(Math.PI);const opacity=new Float32Array(CAPACITY),life=new Float32Array(CAPACITY),mirror=new Float32Array(CAPACITY),fade=new THREE.InstancedBufferAttribute(opacity,1).setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('printOpacity',fade);const mirrored=new THREE.InstancedBufferAttribute(mirror,1).setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('printMirror',mirrored);
 const material=new THREE.MeshStandardMaterial({map:bootTexture(),transparent:true,depthWrite:false,roughness:.97,polygonOffset:true,polygonOffsetFactor:-3,side:THREE.DoubleSide});
 material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float printOpacity,printMirror;varying float soleOpacity;').replace('#include <begin_vertex>','#include <begin_vertex>\nsoleOpacity=printOpacity;').replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.x=mix(vMapUv.x,1.-vMapUv.x,printMirror);\n#endif');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float soleOpacity;').replace('#include <alphamap_fragment>','#include <alphamap_fragment>\ndiffuseColor.a*=soleOpacity;if(diffuseColor.a<.012)discard;');};material.customProgramCacheKey=()=> 'ventrosa-snow-bootprints21';
 const mesh=new THREE.InstancedMesh(geometry,material,CAPACITY);mesh.name='Snow bootprints · bounded pool';mesh.userData.gameplayDynamic=true;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=2;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);
 const matrix=new THREE.Matrix4(),hidden=new THREE.Matrix4().makeScale(0,0,0),up=new THREE.Vector3(),forward=new THREE.Vector3(),right=new THREE.Vector3(),position=new THREE.Vector3(),candidate=new THREE.Vector3(),previous=new THREE.Vector3(Infinity,0,0),last={left:new THREE.Vector3(Infinity,0,0),right:new THREE.Vector3(Infinity,0,0)};
 for(let i=0;i<CAPACITY;i++)mesh.setMatrixAt(i,hidden);let cursor=0,travel=0,lastSide='right',live=0;
 function stamp(p,heading,side,cover){const floor=env.ground(p.x,p.z),shelter=env.winterField.sample(p.x,p.z);if(shelter.roof>floor+1.35||Math.abs(p.y-floor)>.23||cover<.20+shelter.core*.19)return false;
  const gx=(env.ground(p.x+.18,p.z)-env.ground(p.x-.18,p.z))/.36,gz=(env.ground(p.x,p.z+.18)-env.ground(p.x,p.z-.18))/.36;up.set(-gx,1,-gz).normalize();if(up.y<.60)return false;forward.set(Math.sin(heading),0,Math.cos(heading)).addScaledVector(up,-forward.dot(up)).normalize();right.crossVectors(up,forward).normalize();matrix.makeBasis(right,up,forward);position.set(p.x,floor+.077,p.z);matrix.setPosition(position);mesh.setMatrixAt(cursor,matrix);life[cursor]=1;opacity[cursor]=1;mirror[cursor]=side==='left'?0:1;mirrored.needsUpdate=true;last[side].copy(p);cursor=(cursor+1)%CAPACITY;live=Math.min(CAPACITY,live+1);mesh.instanceMatrix.needsUpdate=true;fade.needsUpdate=true;return true;
 }
 function step(dt,rig,{active,grounded,riding,moved,snow,heading}){
  const p=rig.root.position,cover=snow?.snowCover||0;if(previous.distanceToSquared(p)>9)travel=0;previous.copy(p);
  if(!active||!grounded||riding||cover<.16||moved<.0002){if(!active||riding||cover<.16)travel=0;return;}travel+=moved;const speed=moved/Math.max(.001,dt),stride=.46+Math.min(6,speed)*.065;if(travel<stride)return;
  const other=lastSide==='left'?'right':'left';
  rig.solePosition(other,candidate);
  const low=candidate.y-env.ground(candidate.x,candidate.z);
  if(low>.16&&travel<stride*1.75)return;if(candidate.distanceToSquared(last[other])<.10&&travel<stride*1.75)return;
  if(stamp(candidate,heading,other,cover)){lastSide=other;travel=0;}else if(travel>stride*2)travel=stride;
 }
 function update(dt,s,active){const cover=s.snowCover||0;mesh.visible=cover>.07&&live>0;if(!active)return;let count=0;const refill=(s.snow?1/38:1/240),strength=THREE.MathUtils.smoothstep(cover,.07,.24);for(let i=0;i<CAPACITY;i++){if(life[i]<=0)continue;life[i]=cover<.07?0:Math.max(0,life[i]-dt*refill);opacity[i]=strength*THREE.MathUtils.smoothstep(life[i],0,.72);if(life[i]>0)count++;}live=count;fade.needsUpdate=true;}
 return{step,update};
}
