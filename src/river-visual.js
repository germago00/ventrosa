import * as THREE from 'three';
import {foliageMaterial} from './visual-finish.js';

export const RIVER_LEVEL={value:0};

export function finishRiverBed(material){
 material.onBeforeCompile=shader=>{
  shader.uniforms.riverLevel=RIVER_LEVEL;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float riverCross; varying float bedCross;').replace('#include <begin_vertex>','#include <begin_vertex>\nbedCross=riverCross;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float riverLevel; varying float bedCross;').replace('#include <color_fragment>','#include <color_fragment>\nfloat wetBed=1.0-smoothstep(.15+riverLevel*.25,.27+riverLevel*.28,abs(bedCross-.5));\ndiffuseColor.rgb*=mix(vec3(1.),vec3(.62,.54,.42),wetBed*(.22+riverLevel*.47));');
 };
 material.customProgramCacheKey=()=> 'ventrosa-wet-gravel';
 return material;
}

export function createRiverWater(scene,geometry){
 const clock={value:0},light={value:1},cloud={value:.08},rain={value:0},warm={value:0},wind={value:1};
 const material=new THREE.MeshBasicMaterial({color:0xaf9e77,transparent:true,opacity:.46,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{flowTime:clock,flowLight:light,flowCloud:cloud,flowRain:rain,flowWarm:warm,flowWind:wind,riverLevel:RIVER_LEVEL});
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec2 streamUV; varying vec3 streamPoint; attribute vec3 highFlowOffset; uniform float riverLevel;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nstreamUV=uv; transformed+=highFlowOffset*riverLevel; streamPoint=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
    varying vec2 streamUV;
    varying vec3 streamPoint;
    uniform float flowTime, flowLight, flowCloud, flowRain, flowWarm, flowWind, riverLevel;`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 toEye=cameraPosition-streamPoint;
    vec3 eye=normalize(toEye);
    float closeView=1.0-smoothstep(18.0,65.0,length(toEye));
    vec2 flow=vec2(streamUV.x-flowTime*mix(.38,.93,riverLevel),streamUV.y);
    float wave=sin(flow.x*18.0+sin(flow.y*9.0+flowTime*.7)*1.3);
    float broken=sin(flow.x*32.0-flow.y*16.0+sin(flow.x*5.7));
    float windRipple=sin(dot(streamPoint.xz,vec2(8.7,10.4))-flowTime*3.1);
    float slope=(wave*.031+broken*.012+windRipple*.008*flowWind)*closeView;
    float facing=clamp(eye.y+slope,0.0,1.0);
    float grazing=pow(1.0-facing,3.8);
    float sheen=smoothstep(.50,.96,wave*.58+broken*.25+windRipple*.17)*closeView;
    float glint=smoothstep(.82,.99,broken*.54+windRipple*.29+wave*.17)*closeView;
    float showers=pow(.5+.5*sin(length(fract(streamPoint.xz*4.3)-.5)*43.0-flowTime*8.0),6.0)*closeView*flowRain;
    float edge=smoothstep(.0,.11,streamUV.y)*smoothstep(.0,.11,1.0-streamUV.y);
    vec3 shallow=mix(vec3(.12,.085,.036),vec3(.115,.083,.045),riverLevel)*(0.94+0.15*wave*closeView);
    vec3 reflected=mix(vec3(.29,.27,.20),vec3(.43,.32,.17),flowWarm*.72);
    reflected=mix(reflected,vec3(.289,.294,.265),flowCloud*.72);
    float gloss=clamp(grazing*.55+sheen*.46+showers*.24+glint*.40,0.0,1.0);
    diffuseColor.rgb=mix(shallow,reflected,gloss)*mix(.13,1.0,flowLight);
    diffuseColor.a=edge*clamp(.45+riverLevel*.13+grazing*.35+sheen*.17+showers*.12+glint*.16,0.0,.82);`);
 };
 material.customProgramCacheKey=()=> 'ventrosa-shallow-river';
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='Río Ventrosa · agua somera';
 scene.add(mesh);
 return{update(time,weather){
  clock.value=time;RIVER_LEVEL.value=weather.riverLevel;light.value=weather.day;cloud.value=weather.cloud;
  rain.value=weather.rain;warm.value=weather.warm;wind.value=weather.wind[0];
 }};
}

export function addRiverDetails(scene,river,ground,blocked,bridgeDecks){
 let seed=1623;
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const stoneGeo=new THREE.SphereGeometry(1,7,4);
 const dry=new THREE.MeshStandardMaterial({roughness:.88}),wet=new THREE.MeshStandardMaterial({roughness:.70});
 const plantMaterial=foliageMaterial(true);
 plantMaterial.vertexColors=false;
 const stones=[],wetStones=[],rushes=[];
 const nearBridge=(x,z)=>bridgeDecks.some(({cx,cz,tx,tz,L,W})=>{
  const dx=x-cx,dz=z-cz;
  return Math.abs(dx*tx+dz*tz)<L/2+1&&Math.abs(dz*tx-dx*tz)<W/2+1;
 });
 for(let i=4;i<river.rows.length-4;i++){
  const row=river.rows[i],next=river.rows[i+1],[a,b]=river.water[i],[c,d]=river.water[i+1];
  for(let k=0;k<6;k++){
   const inWater=k<4,side=k%2,first=inWater?a:row[side?5:3],second=inWater?b:row[side?4:2];
   const start=inWater?c:next[side?5:3],end=inWater?d:next[side?4:2];
   const t=rand(),u=rand(),x=THREE.MathUtils.lerp(THREE.MathUtils.lerp(first[0],second[0],u),THREE.MathUtils.lerp(start[0],end[0],u),t);
   const z=THREE.MathUtils.lerp(THREE.MathUtils.lerp(first[2],second[2],u),THREE.MathUtils.lerp(start[2],end[2],u),t);
   const span=.037+rand()**1.65*(inWater?.113:.21);
   const height=span*(inWater?.31:.44);
   (inWater?wetStones:stones).push([x,ground(x,z)-height*.19,z,span,height,span*(.57+rand()*.45),rand()*6.28,rand()]);
  }
  if(i%2!==0)continue;
  for(const side of [2,5]){
   const p=row[side];
   if(p[0]<-155||p[0]>-23||p[2]<74||p[2]>208||blocked(p[0],p[2],.8)||nearBridge(p[0],p[2])||rand()<.26)continue;
   for(let j=0;j<4;j++){
    const x=p[0]+(rand()-.5)*.8,z=p[2]+(rand()-.5)*.8,h=.19+rand()*.38,w=.28+rand()*.31;
    rushes.push([x,ground(x,z)+.02,z,w,h,w,rand()*6.28,rand()]);
   }
  }
 }
 const plantGeometry=new THREE.BufferGeometry(),positions=[],uv=[];
 for(let i=0;i<3;i++){
  const a=i*Math.PI/3,dx=Math.cos(a)*.5,dz=Math.sin(a)*.5;
  positions.push(-dx,0,-dz,dx,0,dz,-dx,1,-dz,dx,0,dz,dx,1,dz,-dx,1,-dz);
  uv.push(0,0,1,0,0,1,1,0,1,1,0,1);
 }
 plantGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 plantGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 plantGeometry.computeVertexNormals();
 const transform=new THREE.Object3D(),color=new THREE.Color();
 const batches=[
  ['Cantos de orilla',stones,stoneGeo,dry,[0x746c59,0x8c816a,0x8a755e,0xb2a58b],'object'],
  ['Grava sumergida',wetStones,stoneGeo,wet,[0x594a39,0x735b44,0x866d51,0x84775f],'water'],
  ['Hierbas de ribera',rushes,plantGeometry,plantMaterial,[0xc5c188,0xa0ae72,0xb5c17e,0xd1c99a],'foliage']
 ];
 for(const [name,items,geometry,material,palette,snowKind] of batches){
  if(!items.length)continue;
  const mesh=new THREE.InstancedMesh(geometry,material,items.length);
  material.userData.snowKind=snowKind;
  if(snowKind==='water')material.userData.noSnow=true;
  mesh.name='Río Ventrosa · '+name;
  mesh.receiveShadow=true;
  items.forEach(([x,y,z,sx,sy,sz,angle,tone],i)=>{
   transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.rotation.y=angle;transform.updateMatrix();
   mesh.setMatrixAt(i,transform.matrix);
   mesh.setColorAt(i,color.setHex(palette[Math.floor(tone*palette.length)]));
  });
  mesh.computeBoundingSphere();
  scene.add(mesh);
 }
 return{pebbles:wetStones.length+stones.length,riverPlants:rushes.length};
}
