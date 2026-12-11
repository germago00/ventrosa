import * as THREE from 'three';

export function createLandmarkLight(scene,env){
 const settings=[
  {x:-28.5,z:-15.2,radius:36,night:19,day:5,color:0xdfd5bd,points:[[-36,-17,6.1],[-20,-13,6.1]]},
  {x:76.7,z:-144.4,radius:29,night:8,day:1.9,color:0xf5c996,points:[[74,-144.9,2.4],[78.5,-144.9,2.4]]},
  {x:-13,z:142,radius:29,night:11,day:0,color:0xffca8f,points:[[-9,132,3.8],[-17,149,3.7]]}
 ];
 const church=env.structures.find(house=>house.special==='church');
 const porchLevel=church?.base??env.ground(76.7,-144.4);
 for(const [index,zone] of settings.entries())zone.positions=zone.points.map(([x,z,offset])=>new THREE.Vector3(x,(index===1?porchLevel:env.ground(x,z))+offset,z));
 const lights=[0,1].map(()=>{
  const light=new THREE.PointLight(0xffdfb8,0,20,1.8);
  light.name='Luz ambiental de hito';light.userData.gameplayDynamic=true;scene.add(light);return light;
 });
 let current=-1,blend=0;
 function update(dt,weather,position){
  const distance=(zone)=>Math.hypot(position.x-zone.x,position.z-zone.z);
  const selected=settings.findIndex(zone=>distance(zone)<zone.radius+12);
  if(current!==selected&&(blend<.012||current===-1))current=selected;
  const zone=settings[current];
  const amount=zone&&current===selected?1-THREE.MathUtils.smoothstep(distance(zone),zone.radius*.66,zone.radius+12):0;
  blend+=(amount-blend)*(1-Math.exp(-dt*5));
  if(!zone)return;
  for(const [index,light] of lights.entries()){
   light.position.copy(zone.positions[index]);
   light.color.setHex(zone.color);
   light.distance=current===0?22:current===1?9.5:15;
   light.intensity=blend*(zone.night*.34*weather.night+zone.day*weather.day*(.74+.26*weather.cloud));
  }
 }
 return{update};
}
