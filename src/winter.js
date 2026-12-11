import * as THREE from 'three';
import {createWinterField} from './winter-field.js';
export const SNOW_LEVEL={value:0},FROST_LEVEL={value:0};
const FIELD={value:null},BOUNDS={value:new THREE.Vector4(-350,-450,850,220)},MIN_HEIGHT={value:-40};
const KIND={object:0,terrain:1,roof:2,foliage:3,street:4};
// Shared coverage uniforms; all placements, original buffers and collisions stay intact.
export function snowMaterial(material){
 if(!material?.isMeshStandardMaterial||material.userData.snowLayer)return material;material.userData.snowLayer=true;const before=material.onBeforeCompile,key=material.customProgramCacheKey(),kind=KIND[material.userData.snowKind]||0;
 material.onBeforeCompile=function(s,renderer){before.call(this,s,renderer);Object.assign(s.uniforms,{winterAmount:SNOW_LEVEL,winterFrost:FROST_LEVEL,winterField:FIELD,winterBounds:BOUNDS,winterMinimum:MIN_HEIGHT,winterKind:{value:kind}});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 winterPosition,winterNormal;varying float winterCrown;').replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nwinterNormal=normalize(inverseTransformDirection(transformedNormal,viewMatrix));').replace('#include <project_vertex>',`vec4 winterP=vec4(transformed,1.);vec4 winterCentre=vec4(0.,0.,0.,1.);float winterScale=1.;
 #ifdef USE_INSTANCING
 winterP=instanceMatrix*winterP;winterCentre=instanceMatrix*winterCentre;winterScale=length(instanceMatrix[1].xyz);
 #endif
 winterPosition=(modelMatrix*winterP).xyz;winterCentre=modelMatrix*winterCentre;
 winterCrown=clamp(.50+(winterPosition.y-winterCentre.y)/max(.1,winterScale)*.72,0.,1.);
 #include <project_vertex>`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 uniform float winterAmount,winterFrost,winterKind,winterMinimum;uniform sampler2D winterField;uniform vec4 winterBounds;
 varying vec3 winterPosition,winterNormal;varying float winterCrown;
 float winterHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float winterNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(winterHash(i),winterHash(i+vec2(1.,0.)),f.x),mix(winterHash(i+vec2(0.,1.)),winterHash(i+1.),f.x),f.y);}
 `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 float winterCoat=0.;
 if(winterAmount+winterFrost*.13>.004){
 vec2 winterUV=(winterPosition.xz-winterBounds.xy)/winterBounds.z;
 vec4 winterArea=texture2D(winterField,clamp(winterUV,0.,1.));
 float winterInside=step(0.,winterUV.x)*step(0.,winterUV.y)*step(winterUV.x,1.)*step(winterUV.y,1.);
 winterArea*=winterInside;
 float winterRoof=winterMinimum+winterArea.b*winterBounds.w;
 float winterExposed=1.-step(.55,winterArea.a)*smoothstep(.55,1.65,winterRoof-winterPosition.y);
 float winterNy=normalize(winterNormal).y;
 bool winterSheet=(winterKind>.5&&winterKind<2.5)||winterKind>3.5;
 float winterUp=smoothstep(.27,.88,winterSheet?abs(winterNy):max(0.,winterNy));
 // Roof geometry can have inverted winding, but the underside never turns white.
 if(winterKind>1.5&&winterKind<2.5&&cameraPosition.y<winterPosition.y-.15)winterUp=0.;
 float winterMacro=winterNoise(winterPosition.xz*.29)*.68+winterNoise(winterPosition.xz*1.17)*.32;
 float winterFine=winterNoise(winterPosition.xz*18.);
 float winterCatching=(winterAmount+winterFrost*.13)*1.18-winterMacro*.28;
 float winterCompacted=clamp(winterArea.r,0.,1.);
 if(winterKind>3.5)winterCatching+=winterArea.g*.14-winterCompacted*.27;
 if(winterKind>2.5&&winterKind<3.5){winterUp*=smoothstep(.32,.78,winterCrown);winterCatching-=.04;}
 winterCoat=smoothstep(-.035,.20,winterCatching)*winterUp*winterExposed;
 float winterGrain=mix(1.,.965+winterFine*.055,1.-smoothstep(18.,48.,distance(cameraPosition,winterPosition)));
 vec3 winterWhite=vec3(.79,.845,.895)*winterGrain*(.975+winterMacro*.045);
 if(winterKind>3.5)winterWhite=mix(winterWhite,vec3(.59,.665,.72),winterCompacted*.47);
 // Preserve a hint of the original tiles, cobbles and leaf contours beneath the cover.
 winterWhite*=.968+.045*clamp(dot(diffuseColor.rgb,vec3(.3,.5,.2)),0.,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,winterWhite,winterCoat*.975);
 roughnessFactor=mix(roughnessFactor,.98-winterCompacted*.16*step(3.5,winterKind),winterCoat);
 }
 `).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,winterCoat*.78));');};material.customProgramCacheKey=()=>key+'-snow21-'+kind;return material;
}
export function snowStaticScene(scene,env){
 const field=createWinterField(env,scene);FIELD.value=field.texture;BOUNDS.value.copy(field.bounds);MIN_HEIGHT.value=field.minHeight;env.winterField=field;const seen=new Set();
 scene.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(p.userData.gameplayDynamic)return;for(const m of Array.isArray(o.material)?o.material:[o.material])if(!seen.has(m)&&!m.userData.noSnow&&m.isMeshStandardMaterial&&!m.transparent&&m.metalness<.09){seen.add(m);if(m.userData.foliage&&!o.userData.detailVegetation)m.userData.snowKind='foliage';snowMaterial(m);}});
}
export function createSnowfall(scene,env){
 const count=640,positions=new Float32Array(count*3),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 const c=document.createElement('canvas');c.width=c.height=32;const q=c.getContext('2d'),g=q.createRadialGradient(16,16,1,16,16,15);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.3,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,32,32);const tex=new THREE.CanvasTexture(c),material=new THREE.PointsMaterial({color:0xf3f7ff,map:tex,size:.095,transparent:true,opacity:.85,depthWrite:false,sizeAttenuation:true}),flakes=new THREE.Points(geometry,material);flakes.name='Winter snowfall';flakes.userData.gameplayDynamic=true;flakes.frustumCulled=false;scene.add(flakes);let time=0;
 return{update(dt,camera,s,active){if(active)time+=dt;SNOW_LEVEL.value=s.snowCover||0;flakes.visible=(s.snow||0)>0;if(!flakes.visible)return;for(let i=0;i<count;i++){const x=camera.position.x+((i*7.131+time*.30)%48+48)%48-24+Math.sin(time*.7+i)*.35,z=camera.position.z+((i*11.717+time*.13)%48+48)%48-24,y=camera.position.y-3+((i*.519-time*1.25)%27+27)%27,roof=env.winterField.sample(x,z).roof;positions[i*3]=x;positions[i*3+1]=y<env.ground(x,z)||y<roof+.6?-1000:y;positions[i*3+2]=z;}geometry.attributes.position.needsUpdate=true;}};
}
