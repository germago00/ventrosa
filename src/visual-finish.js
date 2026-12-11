import {SEASON_TONE} from './seasons.js';
import {WEATHER_VISUAL} from './weather-finish.js';
import * as THREE from 'three';
import {surfaceTexture} from './surface-materials.js';

// Rendering only. No collision, grading, cadastral data or landmark transforms.
export function finishTerrain(material){
 const detail=surfaceTexture('terrainDetail');material.userData.weatherSurface=true;material.onBeforeCompile=shader=>{shader.uniforms.surfaceWet=WEATHER_VISUAL.wet;
  shader.uniforms.groundDetail={value:detail};shader.uniforms.groundSeason=SEASON_TONE;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 terrainWorld;varying vec3 terrainNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nterrainWorld=(modelMatrix*vec4(position,1.)).xyz;terrainNormal=normalize(mat3(modelMatrix)*normal);');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D groundDetail;uniform float surfaceWet;uniform vec3 groundSeason;varying vec3 terrainWorld;varying vec3 terrainNormal;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 photo=texture2D(map,vMapUv).rgb;
   vec3 n=normalize(terrainNormal),blend=pow(abs(n),vec3(4.));blend/=max(.001,blend.x+blend.y+blend.z);
   vec3 grain=texture2D(groundDetail,terrainWorld.yz*.62).rgb*blend.x+texture2D(groundDetail,terrainWorld.xz*.62).rgb*blend.y+texture2D(groundDetail,terrainWorld.xy*.62).rgb*blend.z;
   float macro=texture2D(groundDetail,terrainWorld.xz*.065).r;
   float green=smoothstep(-.012,.046,photo.g-(photo.r+photo.b)*.5);
   vec3 soil=mix(vec3(.31,.277,.212),vec3(.235,.295,.145),green);
   float seasonalGrass=(.35+.65*green);
   soil=mix(soil,soil*vec3(.85,1.12,.81),groundSeason.x*.75*seasonalGrass);
   soil=mix(soil,vec3(.43,.354,.194),groundSeason.y*.64*seasonalGrass);
   soil=mix(soil,soil*vec3(1.17,.95,.77),groundSeason.z*.70*seasonalGrass);
   float rock=smoothstep(.20,.68,1.-abs(n.y));soil=mix(soil,vec3(.38,.369,.323),rock);
   vec3 nearColor=soil*(.69+grain.r*.85)*(.88+macro*.26);
   float closeDetail=1.-smoothstep(50.,155.,distance(cameraPosition,terrainWorld));
   photo*=mix(vec3(1.),vec3(.86,1.065,.84),groundSeason.x*green*.65);
   photo*=mix(vec3(1.),vec3(1.19,.95,.70),max(groundSeason.y,groundSeason.z)*green*.58);
   diffuseColor.rgb*=mix(photo,mix(photo,nearColor,.88),closeDetail)*(1.-surfaceWet*.24);
  `);
 };material.customProgramCacheKey=()=> 'ventrosa-ground-detail18';material.userData.visualDetail='triplanar near field; original orthophoto fades in beyond 50m';return material;
}
let leafMap,grassMap;
export function finishSurface(material,kind){
 material.userData.weatherSurface=true;material.onBeforeCompile=s=>{
  s.uniforms.surfaceWet=WEATHER_VISUAL.wet;s.uniforms.finishRoof={value:kind==='roofTile'?1:0};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 finishWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\nfinishWorld=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   uniform float surfaceWet,finishRoof;varying vec3 finishWorld;
   float finishHash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float finishNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(finishHash(i),finishHash(i+vec2(1.,0.)),f.x),mix(finishHash(i+vec2(0.,1.)),finishHash(i+1.),f.x),f.y);}
  `).replace('#include <map_fragment>',`#include <map_fragment>
   float mineral=finishNoise(finishWorld.xz*.43+finishWorld.y*.29),broad=finishNoise(finishWorld.xz*.087+finishWorld.y*.12);
   float closeFinish=1.-smoothstep(55.,150.,distance(cameraPosition,finishWorld));
   vec3 mineralTint=mix(vec3(.93,.91,.87),vec3(1.04,1.025,.98),mineral);
   diffuseColor.rgb*=mix(vec3(.99),mineralTint,closeFinish)*(.94+broad*.10)*(1.-surfaceWet*.14);
   if(finishRoof>.5)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.76,.84,.66),smoothstep(.70,.90,broad)*.28);
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.96+mineral*.08),.05,1.);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(nonPerturbedNormal,normal,.40+.60*closeFinish));');
 };material.customProgramCacheKey=()=> 'ventrosa-surface27-'+kind;return material;
}
export function createDistanceDetails(scene){
 const objects=[];scene.traverse(o=>{if(o.userData.nearFacadeDetail)objects.push(o);});let timer=0;
 return{count:objects.length,update(dt,p,high=true){timer-=dt;if(timer>0)return;timer=.25;for(const o of objects){const d=o.userData.nearFacadeDetail,r=high?d.radius:d.radius*.72;o.visible=o.userData.comparisonEnabled!==false&&(p.x-d.x)**2+(p.z-d.z)**2<r*r;}}};
}

function plantMap(grass=false){if(grass&&grassMap)return grassMap;if(!grass&&leafMap)return leafMap;const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');let s=grass?741:528;const r=()=>((s=(s*1664525+1013904223)>>>0)/4294967296);
 if(grass){for(let k=0;k<30;k++){const x=15+r()*226,y=30+r()*130;q.fillStyle=['#60734c','#83905e','#738655','#9a9a68'][k%4];q.beginPath();q.moveTo(x-6,256);q.quadraticCurveTo(x-9,y+55,x+(r()-.5)*42,y);q.quadraticCurveTo(x+6,y+70,x+2,256);q.fill();}}
 else for(let k=0;k<140;k++){const a=r()*Math.PI*2,rad=Math.sqrt(r())*110,x=128+Math.cos(a)*rad,y=128+Math.sin(a)*rad*.8;q.fillStyle=['#4e693e','#6c8350','#84945d','#5d7847','#8b9c65'][k%5];q.beginPath();q.ellipse(x,y,8+r()*10,3+r()*5,r()*6,0,7);q.fill();}
 if(!grass){q.fillStyle='#627e4b';q.beginPath();q.ellipse(128,128,8,6,0,0,7);q.fill();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(grass)grassMap=t;else leafMap=t;return t;
}
export function foliageMaterial(grass=false){const m=new THREE.MeshStandardMaterial({map:plantMap(grass),alphaTest:.38,side:THREE.DoubleSide,roughness:1,vertexColors:true});m.userData.foliage=true;m.userData.grasses=grass;m.onBeforeCompile=shader=>{shader.uniforms.leafSeason=SEASON_TONE;shader.uniforms.seasonGrass={value:Number(grass)};shader.uniforms.leafTime=WEATHER_VISUAL.time;shader.uniforms.leafWind=WEATHER_VISUAL.wind;shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float leafTime,leafWind;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 leafP=vec4(position,1.);\n#ifdef USE_INSTANCING\nleafP=instanceMatrix*leafP;\n#endif\nleafP=modelMatrix*leafP;transformed.x+=sin(leafTime*1.8+leafP.x*.7+leafP.z*.45)*.021*leafWind;');shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nuniform vec3 leafSeason;uniform float seasonGrass;')
   .replace('#include <map_fragment>',`#include <map_fragment>
    if(vMapUv.x>1.5){diffuseColor.rgb=vec3(.15,.24,.09);diffuseColor.a=1.;}
    float crownVariation=fract(sin(dot(floor(vMapUv*5.),vec2(24.1,38.3)))*416.7);
    float greenLeaf=dot(diffuseColor.rgb,vec3(.29,.54,.17));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.95,1.18,.79),leafSeason.x*.90);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.29,.94,.71),leafSeason.y*mix(.30,.86,seasonGrass));
    vec3 fallColor=mix(vec3(.26,.115,.027),vec3(.51,.32,.073),crownVariation);
    diffuseColor.rgb=mix(diffuseColor.rgb,fallColor*(.59+greenLeaf*.85),leafSeason.z*mix(.75,.34,seasonGrass));`);};m.customProgramCacheKey=()=> grass?'ventrosa-season-grass':'ventrosa-season-crown';return m;}
export function leafCrownGeometry(){
 const g=new THREE.BufferGeometry(),pos=[],uv=[],colors=[],n=24;let seed=32;const r=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.399963,x=Math.cos(a)*Math.sqrt(1-y*y),z=Math.sin(a)*Math.sqrt(1-y*y),center=new THREE.Vector3(x,y,z).multiplyScalar(.65+r()*.10),normal=new THREE.Vector3(x,y*.65,z).normalize(),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),normal).normalize(),up=new THREE.Vector3().crossVectors(normal,right).normalize(),size=.78+r()*.20,points=[[-1,-1],[1,-1],[1,1],[-1,1]],shade=.85+r()*.20;
  for(const k of [0,1,3,1,2,3]){const p=center.clone().addScaledVector(right,points[k][0]*size*.5).addScaledVector(up,points[k][1]*size*.5);pos.push(...p.toArray());uv.push(points[k][0]*.5+.5,points[k][1]*.5+.5);colors.push(shade,shade,shade);}
 }const core=new THREE.IcosahedronGeometry(.48,0),a=core.attributes.position;for(let i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i));uv.push(2,2);colors.push(.78,.78,.78);}core.dispose();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function addGroundPlants(scene,points,env){
 const roads=env.mapData.roads.flatMap(r=>r.points.slice(1).map((p,i)=>({a:r.points[i],b:p,w:r.width/2+.7}))),spots=[];let seed=328;const r=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const clear=(x,z)=>!env.blocked(x,z,.45)&&!roads.some(({a,b,w})=>{const dx=b[0]-a[0],dz=b[2]-a[2],t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-dx*t,z-a[2]-dz*t)<w;});
 for(const [x,,z]of points)for(let k=0;k<9;k++){const a=r()*6.28,d=1.3+r()*4.2,xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d;if(clear(xx,zz))spots.push([xx,env.ground(xx,zz),zz,.22+r()*.36]);}
 const geo=new THREE.PlaneGeometry(1,1),m=foliageMaterial(true),grass=new THREE.InstancedMesh(geo,m,spots.length*2),o=new THREE.Object3D();spots.forEach(([x,y,z,h],i)=>{for(let k=0;k<2;k++){o.position.set(x,y+h*.5+.01,z);o.rotation.set(0,r()*3.14+k*Math.PI/2,0);o.scale.set(h*1.7,h,1);o.updateMatrix();grass.setMatrixAt(i*2+k,o.matrix);}});m.vertexColors=false;grass.name='Near-ground grass18';grass.castShadow=false;grass.receiveShadow=true;grass.userData.detailVegetation=true;scene.add(grass);return{clumps:spots.length,triangles:spots.length*4};
}
export function createContactShade(scene){const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),g=q.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'rgba(12,19,14,.40)');g.addColorStop(.35,'rgba(12,19,14,.24)');g.addColorStop(1,'rgba(12,19,14,0)');q.fillStyle=g;q.fillRect(0,0,64,64);const tex=new THREE.CanvasTexture(c),mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));mesh.name='player-contact-shadow';mesh.userData.gameplayDynamic=true;mesh.rotation.x=-Math.PI/2;mesh.renderOrder=1;scene.add(mesh);return{update(p,ground,bike=false){mesh.position.set(p.x,ground(p.x,p.z)+.018,p.z);mesh.scale.set(bike?1.25:.95,bike?1.9:.85,1);}};}
