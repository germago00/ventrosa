// Engine-neutral gameplay data. Local metres: +X east, +Z south, +Y up.
// Existing buildings, landmarks and road transforms are never altered here.
export const SCENE_VERSION='0.55.0';
export const WOOD_SITES=[
 {id:'fountain',name:'Leña de la fuente',x:-29.2,z:157.4,spawn:{x:-26.6,z:157.6}},
 {id:'entrance',name:'Leña del camino al bar',x:-106.2,z:68.4,spawn:{x:-103.2,z:68.3}}
];
export const CUTTABLE_TREES=[
 {id:'entrada-1',x:-111.0,z:69.4,height:5.2,radius:.24},
 {id:'entrada-2',x:-116.0,z:65.0,height:5.8,radius:.27},
 {id:'fuente-1',x:-34.8,z:162.5,height:4.9,radius:.23},
 {id:'monte-1',x:-5.2,z:233.5,height:5.4,radius:.26},
 {id:'monte-2',x:-4.5,z:247.0,height:5.9,radius:.28},
 {id:'monte-3',x:-27.0,z:273.0,height:5.5,radius:.25}
];
export const HUNT_SPAWN={x:-13.4,z:219.0};
export const HUNT_BOUNDS={minX:-78,maxX:38,minZ:215,maxZ:323};
export const BOAR_HOMES=[[-26,246],[2,268],[-35,282],[12,297],[-23,306],[-52,259]];
export const DEER_HOMES=[[-58,285],[24,276],[-8,310],[18,240]];
export const POOL_BAR={id:'ref/poolbar',name:'Bar de la piscina',buildingIds:[923447,922957],x:158.0,z:-8.5,spawn:{x:163,z:1}};
export const POOL_ENTRANCE={x:168.4,z:7.3};
export const POOL_SERVICE_COUNTER={x:157.42,z:-7.25,heading:1.28};
export const POOL_COUNTER={
 x:POOL_SERVICE_COUNTER.x+Math.sin(POOL_SERVICE_COUNTER.heading)*1.25,
 z:POOL_SERVICE_COUNTER.z+Math.cos(POOL_SERVICE_COUNTER.heading)*1.25,
};
export const VILLAGE_ENTRY_ROAD='way/375507090';
export const STORY_ENTRANCE_LENGTH=50;
export function villageEntryPoint(map,distance,shoulder=0){
 const road=map.roads.find(road=>road.id===VILLAGE_ENTRY_ROAD);
 if(!road?.points?.length)return null;
 for(let i=1;i<road.points.length;i++){
  const [ax,,az]=road.points[i-1],[bx,,bz]=road.points[i];
  const length=Math.hypot(ax-bx,az-bz);
  if(!length)continue;
  if(distance>length){distance-=length;continue;}
  const dx=(ax-bx)/length,dz=(az-bz)/length;
  return {x:ax-dx*distance+dz*shoulder,z:az-dz*distance-dx*shoulder,heading:Math.atan2(dx,dz)};
 }
 return null;
}
export const VILLAGE_SIGN_DISTANCE=55;
export const inHuntingArea=(x,z)=>x>HUNT_BOUNDS.minX&&x<HUNT_BOUNDS.maxX&&z>HUNT_BOUNDS.minZ&&z<HUNT_BOUNDS.maxZ;
export const CONTROLS={walk:'WASD / flechas',run:'Shift',look:'Ratón / arrastrar',interact:'E',tools:{Digit1:'Paseo',Digit2:'Hacha',Digit3:'Escopeta',Digit4:'Motosierra'},map:'M',help:'H',outfit:'U · automática / abrigo / ligera',bar:'E entrar/sentarse/levantarse/salir; C conversar desde taburete; WASD levantarse',fire:'Clic / E',chainsaw:'Mantener clic / E',scope:'3 Escopeta · botón derecho o Z para el visor',fuel:'B · 1 leña / 120 s',cook:'Q · asar carne',eat:'T · consumir ración',returnToVillage:'R',bicycle:'E montar/bajar; W pedalear; S frenar; A/D girar; Shift más ritmo'};
