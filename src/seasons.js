import * as THREE from 'three';
import {projectSegment} from './street-surfaces.js';

export const SEASONS={auto:'Automática según la nieve',spring:'Primavera',summer:'Verano',autumn:'Otoño',winter:'Invierno'};
export const SEASON_TONE={value:new THREE.Vector3()};
export function seasonState(vegetation,weather,snowCover){
 const season=vegetation==='auto'?(weather==='snow'||snowCover>.12?'winter':'summer'):vegetation;
 return {season,winter:Number(season==='winter'),spring:Number(season==='spring'),summer:Number(vegetation==='summer'),autumn:Number(season==='autumn')};
}
export function updateSeasonTint(s){SEASON_TONE.value.set(s.spring,s.summer,s.autumn);}

export function createSeasonDetails(scene,env){
 const seeds=[[-80,86],[-65,94],[-62,123],[-46,154],[-10,143],[-26,-39],[36,-79],[68,-154],[63,-165]];
 const roadSegments=env.mapData.roads.flatMap(r=>r.points.slice(1).map((b,i)=>{
  const a=r.points[i];return [[a[0],a[2]],[b[0],b[2]],r.width*.5];
 }));
 const nearby=(x,z)=>roadSegments.some(([a,b,w])=>Math.abs(projectSegment(x,z,a,b).d-w)<1.5);
 const shape=new THREE.Shape();
 shape.moveTo(0,-.55);shape.quadraticCurveTo(-.41,-.14,-.38,.13);shape.quadraticCurveTo(-.3,.46,0,.57);
 shape.quadraticCurveTo(.47,.31,.33,-.07);shape.quadraticCurveTo(.25,-.4,0,-.55);
 const fallGeometry=new THREE.ShapeGeometry(shape,4);fallGeometry.rotateX(-Math.PI/2);
 const material=new THREE.MeshStandardMaterial({roughness:.89,side:THREE.DoubleSide});
 const groundLeaves=new THREE.InstancedMesh(fallGeometry,material,seeds.length*85);
 const springFlowers=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),material,seeds.length*28);
 const moving=new THREE.InstancedMesh(fallGeometry,material,24);
 const o=new THREE.Object3D(),color=new THREE.Color();
 const sheltered=(x,z)=>!env.blocked(x,z,.24)&&!env.inRiverChannel(x,z);
 const autumn=[0xac753d,0xc39a56,0x885735,0xcfb371,0x8c7d39,0x9b4830];
 const spring=[0xefe9d2,0xf3cb54,0xd2d5ec];
 const rng=(i,n)=>{const a=Math.sin(i*17.4301+n*11.713)*17879.31;return a-Math.floor(a);};
 for(const [mesh,palette] of [[groundLeaves,autumn],[springFlowers,spring],[moving,autumn]]){
  mesh.name=mesh===moving?'Hojas arrastradas por el viento':mesh===groundLeaves?'Hojas junto a muros y bordillos':'Flores de primavera en el paseo';
  mesh.userData.gameplayDynamic=true;mesh.receiveShadow=mesh!==moving;mesh.visible=false;
  for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,color.setHex(palette[i%palette.length]));
  scene.add(mesh);
 }
 function place(mesh,perSeed,isFlower){
  let count=0;
  for(const [i,[cx,cz]] of seeds.entries())for(let j=0;j<perSeed;j++){
   const k=i*perSeed+j,t=rng(k,1)*6.283,r=(isFlower?2:1.1)+Math.sqrt(rng(k,2))*5.2,x=cx+Math.cos(t)*r,z=cz+Math.sin(t)*r;
   if(!sheltered(x,z)||(!isFlower&&!nearby(x,z)&&j%3===0)||(isFlower&&nearby(x,z)))continue;
   const size=isFlower?.035+rng(k,4)*.042:.085+rng(k,4)*.16;
   o.position.set(x,env.ground(x,z)+(isFlower?.065:.075),z);
   o.scale.set(size,isFlower?size*.51:1,size*(.72+rng(k,5)*.49));o.rotation.set(0,t,0);o.updateMatrix();
   mesh.setMatrixAt(count, o.matrix);mesh.setColorAt(count++,color.setHex((isFlower?spring:autumn)[j%(isFlower?spring.length:autumn.length)]));
  }
  mesh.count=count;mesh.computeBoundingSphere();
 }
 place(groundLeaves,85,false);place(springFlowers,28,true);moving.frustumCulled=false;
 let time=0;
 return{update(dt,s,view,active){
  groundLeaves.visible=s.autumn>.5&&s.snowCover<.38;
  springFlowers.visible=s.spring>.5&&s.snowCover<.18;
  const near=seeds.reduce((best,p)=>Math.hypot(p[0]-view.x,p[1]-view.z)<Math.hypot(best[0]-view.x,best[1]-view.z)?p:best,seeds[0]);
  moving.visible=groundLeaves.visible&&Math.hypot(near[0]-view.x,near[1]-view.z)<26&&(s.rain||0)<.5;
  if(!moving.visible)return;
  if(active)time+=dt;
  for(let i=0;i<moving.count;i++){
   const t=(time*(.17+.12*rng(i,1))+rng(i,3))%1,x=near[0]+(rng(i,4)-.5)*9+2.7*t,z=near[1]+(rng(i,5)-.5)*7+Math.sin(t*7+i)*.22;
   o.position.set(x,env.ground(x,z)+.16+4.8*(1-t),z);
   o.rotation.set(time+i,time*.5+i*.8,t*4);
   o.scale.setScalar(.095*Math.min(1,t*18,(1-t)*16));o.updateMatrix();moving.setMatrixAt(i,o.matrix);
  }
  moving.instanceMatrix.needsUpdate=true;
 }};
}
