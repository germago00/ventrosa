import * as THREE from 'three';
import {streetLampPools} from './street-lamps.js';
export const WEATHER_VISUAL={time:{value:0},wind:{value:1},wet:{value:0}};
export function createWeatherFinish(scene,env){
 const surfaces=new Set();scene.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.userData.weatherSurface)surfaces.add(m);});const roughness=new Map([...surfaces].map(m=>[m,m.roughness]));
 const vertices=[],indices=[];let seed=725;const r=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(const road of env.mapData.roads){if(['path','track','footway'].includes(road.kind))continue;for(let i=1;i<road.points.length;i+=5){const a=road.points[i-1],b=road.points[i],L=Math.hypot(b[0]-a[0],b[2]-a[2]);if(L<.5)continue;const x=b[0]-(b[2]-a[2])/L*(road.width*.36),z=b[2]+(b[0]-a[0])/L*(road.width*.36);if(env.blocked(x,z,.25))continue;const start=vertices.length/3;vertices.push(x,env.ground(x,z)+.024,z);const wide=.45+r()*.5,deep=.19+r()*.3;for(let k=0;k<=12;k++){const t=k/12*Math.PI*2,xx=x+Math.cos(t)*wide*(.88+r()*.15),zz=z+Math.sin(t)*deep;vertices.push(xx,env.ground(xx,zz)+.024,zz);if(k)indices.push(start,start+k,start+k+1);}}}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();const mat=new THREE.MeshStandardMaterial({color:0x859eaa,roughness:.17,metalness:.12,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide}),puddles=new THREE.Mesh(geometry,mat);puddles.name='Rain puddles';puddles.userData.gameplayDynamic=true;scene.add(puddles);
 const wetSky={value:new THREE.Color()},patchVertices=[],patchIndices=[],edges=[];
 for(const [x,z,width,depth,angle] of [[-8.8,130.3,1.08,.44,.28],[-12.7,140.6,1.35,.49,-.41],[-13.8,148.7,1.42,.51,-.24],[-15.6,153.4,.93,.58,.47],[-17.9,158.5,1.50,.40,-.32],[-17.9,163.7,.76,.44,.36]]){
  const first=patchVertices.length/3,cos=Math.cos(angle),sin=Math.sin(angle),sectors=20;
  const push=(xx,zz,fade)=>{patchVertices.push(xx,env.ground(xx,zz)+.072,zz);edges.push(fade);};
  push(x,z,1);
  for(const band of [.65,1])for(let index=0;index<=sectors;index++){
   const phase=index/sectors*Math.PI*2,variation=band*(.86+.14*r()),offsetX=Math.cos(phase)*width*variation,offsetZ=Math.sin(phase)*depth*variation;
   push(x+offsetX*cos-offsetZ*sin,z+offsetX*sin+offsetZ*cos,band===1?0:.91);
  }
  for(let index=0;index<sectors;index++){
   const inner=first+1+index,outer=inner+sectors+1;
   patchIndices.push(first,inner+1,inner,inner,inner+1,outer,outer,inner+1,outer+1);
  }
 }
 const wetGeometry=new THREE.BufferGeometry();
 wetGeometry.setAttribute('position',new THREE.Float32BufferAttribute(patchVertices,3));wetGeometry.setAttribute('wetEdge',new THREE.Float32BufferAttribute(edges,1));wetGeometry.setIndex(patchIndices);
 const wetAmount={value:0},wetMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide,uniforms:{wetSky,wetAmount},vertexShader:`
 attribute float wetEdge; varying float edge; varying vec3 waterPosition;
 void main(){edge=wetEdge;waterPosition=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(waterPosition,1.0);}
 `,fragmentShader:`
 varying float edge; varying vec3 waterPosition; uniform vec3 wetSky; uniform float wetAmount;
 void main(){
  vec3 ray=normalize(cameraPosition-waterPosition);
  float fresnel=pow(1.-clamp(ray.y,0.,1.),3.);
  float surface=sin(waterPosition.x*14.+sin(waterPosition.z*19.))*.045;
  gl_FragColor=vec4(mix(vec3(.067,.080,.075),wetSky,.22+fresnel*.60+surface),wetAmount*edge*(.23+fresnel*.42));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
 `});
 const plazaWet=new THREE.Mesh(wetGeometry,wetMaterial);plazaWet.name='Empedrado mojado de la fuente';plazaWet.userData.gameplayDynamic=true;plazaWet.visible=false;scene.add(plazaWet);
 const pos=[],roomGroups=[];
 for(const [i,p] of (scene.userData.litWindows||[]).entries()){
  if(i%5!==0&&i%7!==2)continue;
  const co=Math.cos(p.a)*p.w/2,si=Math.sin(p.a)*p.w/2;
  const corners=[[-co,-p.h/2,si],[co,-p.h/2,-si],[co,p.h/2,-si],[-co,p.h/2,si]];
  for(const j of [0,1,3,1,2,3]){const v=corners[j];pos.push(p.x+v[0],p.y+v[1],p.z+v[2]);roomGroups.push((i*.61803398875)%1);}
 }
 const glowGeo=new THREE.BufferGeometry();
 glowGeo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 glowGeo.setAttribute('roomSchedule',new THREE.Float32BufferAttribute(roomGroups,1));
 const evening={value:1};
 const glowMat=new THREE.MeshBasicMaterial({color:0xffcf88,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
 glowMat.onBeforeCompile=shader=>{
  shader.uniforms.windowEvening=evening;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float roomSchedule; varying float windowSchedule;').replace('#include <begin_vertex>','#include <begin_vertex>\nwindowSchedule=roomSchedule;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float windowEvening; varying float windowSchedule;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=smoothstep(windowSchedule-.06,windowSchedule+.07,windowEvening);');
 };
 glowMat.customProgramCacheKey=()=> 'ventrosa-window-schedule';
 const windows=new THREE.Mesh(glowGeo,glowMat);windows.name='Warm windows';scene.add(windows);
 const lamps=scene.userData.lampPositions||[],bulbGeo=new THREE.SphereGeometry(.083,8,6),pool=[0,1,2].map(()=>{
  const light=new THREE.PointLight(0xffcb84,0,10,1.9);
  light.castShadow=false;light.userData.gameplayDynamic=true;light.name='Farola · luz de calle';
  const bulb=new THREE.Mesh(bulbGeo,new THREE.MeshBasicMaterial({color:0xffe6c6,transparent:true,opacity:0,depthWrite:false}));
  bulb.userData.gameplayDynamic=true;bulb.visible=false;
  scene.add(light,bulb);
  return{light,bulb,current:null,chosen:null};
 });
 const lightRoad=streetLampPools(scene,lamps,env.ground);
 let wet=0,lightTimer=0;

 function update(dt,s,p,active){if(active)WEATHER_VISUAL.time.value+=dt;WEATHER_VISUAL.wind.value=s.wind?.[0]||1;wet+=((s.rain||0)-wet)*(1-Math.exp(-dt*(s.rain?.65:.12)));WEATHER_VISUAL.wet.value=wet;for(const m of surfaces)m.roughness=roughness.get(m)*(1-wet*.40);mat.opacity=wet*.39*(1-THREE.MathUtils.smoothstep(s.snowCover||0,.06,.42));puddles.visible=mat.opacity>.012;windows.visible=s.night>.02;glowMat.opacity=s.night*.58;evening.value=s.hour>=19&&s.hour<23?.84:s.hour>=23?.39:s.hour<6?.15:.34;
  wetSky.value.copy(scene.background);wetAmount.value=wet*(1-THREE.MathUtils.smoothstep(s.snowCover||0,.045,.30));plazaWet.visible=wetAmount.value>.02&&Math.hypot(p.x+13,p.z-144)<65;
  lightRoad(s.night);
  lightTimer-=dt;
  if(lightTimer<=0){
   lightTimer=.36;
   const near=lamps.map(l=>({lamp:l,d:Math.hypot(l.x-p.x,l.z-p.z,(l.y-p.y)*.65)}))
    .filter(({d,lamp})=>d<(lamp.range??10)+17).sort((a,b)=>a.d-b.d).slice(0,pool.length);
   for(const slot of pool){const old=slot.current;slot.chosen=near.find(v=>v.lamp===old)?.lamp??null;}
   for(const {lamp} of near){if(pool.some(slot=>slot.chosen===lamp))continue;const free=pool.find(slot=>!slot.chosen);if(free)free.chosen=lamp;}
  }
  for(const slot of pool){
   const {light,bulb,chosen}=slot;
   if(slot.current!==chosen&&light.intensity<.13){
    slot.current=chosen;
    if(chosen){
     light.position.set(chosen.x,chosen.y-.20,chosen.z);
     light.color.setHex(chosen.color??0xffca8b);light.distance=chosen.range??9.5;
     bulb.position.set(chosen.x,chosen.y,chosen.z);bulb.material.color.copy(light.color);
    }
   }
   const power=slot.current&&slot.current===chosen?(chosen.power??4.8)*2.65*s.night:0;
   light.intensity+=(power-light.intensity)*(1-Math.exp(-dt*5.7));
   light.visible=light.intensity>.02;
   bulb.visible=light.visible&&slot.current?.bulb!==false;
   bulb.material.opacity=THREE.MathUtils.clamp(light.intensity*.18,0,.92);
  }

 }
 return{update};
}
