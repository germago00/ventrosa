import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox as box,partCylinder as cylinder} from './geometry-kit.js';
import {createPoolCustomers} from './pool-customers.js';
import {surfaceTexture} from './surface-materials.js';

export const POOL_INGREDIENTS={
 Agua:{color:0x9ac4bf,label:'Agua'},
 Mosto:{color:0xa45059,label:'Mosto'},
 Café:{color:0x634737,label:'Café'},
 Limón:{color:0xe9bf58,label:'Limón'},
 Leche:{color:0xf2e5cf,label:'Leche'},
 Hielo:{color:0xbadce4,label:'Hielo'},
};

const counter={x:159.7,z:-5.16,heading:2.04};

export function createPoolBarStage(scene,env){
 const customers=createPoolCustomers(scene,env),root=dynamicObject(new THREE.Group(),'Barra de la piscina · puesto de servicio');
 const camera=new THREE.PerspectiveCamera(54,1,.05,1100);
 const absolute=(x,y,z)=>root.localToWorld(new THREE.Vector3(x,y,z));
 let station,glass,liquid,ice,bottle,stream,serving=0,pouring=0,steps=0,tone=new THREE.Color();
 root.visible=false;root.position.set(counter.x,env.ground(counter.x,counter.z),counter.z);root.rotation.y=counter.heading;
 scene.add(root);
 function mesh(parts,parent=root,material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82})){
  const object=new THREE.Mesh(mergeParts(parts,false,!!material.map),material);
  object.receiveShadow=true;parent.add(object);return object;
 }
 function build(){
  station=new THREE.Group();root.add(station);
  mesh([
   box([0,.52,0],[3.4,1.04,.74],0x72583e),
   box([0,1.06,0],[3.54,.12,.91],0xa58460),
   box([0,.18,-.36],[3.42,.18,.075],0x49382d),
   box([0,.83,-.37],[3.42,.07,.07],0x49382d),
   box([-1.65,1.48,-.4],[.09,2.96,.09],0x805f42),
   box([1.65,1.48,-.4],[.09,2.96,.09],0x805f42),
   box([0,2.92,-.13],[3.55,.14,2.45],0x9a7753,[.065,0,0]),
  ],station,new THREE.MeshStandardMaterial({vertexColors:true,map:surfaceTexture('carpentry'),roughness:.92}));
  mesh([
   box([0,1.13,-.17],[.8,.025,.34],0x37534a),
   box([-1.22,1.15,.03],[.52,.045,.36],0xbfbea6),
   box([1.1,1.14,.02],[.43,.04,.32],0x636e68),
   box([1.1,1.23,.13],[.43,.18,.035],0x788681),
  ],station);
  for(const [i,[,ingredient]] of Object.entries(POOL_INGREDIENTS).entries()){
   if(i===5)break;
   const x=-1.38+i*.19,z=.20;
   mesh([cylinder([x,1.22,z],[.056,.19,.056],ingredient.color),
    cylinder([x,1.35,z],[.025,.10,.025],ingredient.color),
    cylinder([x,1.41,z],[.028,.031,.028],0xcbb992),
    box([x,1.22,z-.053],[.073,.06,.008],0xe9d9b2)],station);
  }
  glass=new THREE.Group();root.add(glass);
  const tumbler=new THREE.Mesh(new THREE.CylinderGeometry(.079,.060,.155,18,1,true),new THREE.MeshStandardMaterial({
   color:0xd9eee8,transparent:true,opacity:.43,roughness:.16,side:THREE.DoubleSide,depthWrite:false,
  }));
  tumbler.position.y=.0775;glass.add(tumbler);
  mesh([cylinder([0,.012,0],[.062,.021,.062],0xb3c8bf)],glass);
  liquid=new THREE.Mesh(new THREE.CylinderGeometry(.071,.058,1,18),new THREE.MeshStandardMaterial({roughness:.34}));
  glass.add(liquid);
  ice=mesh([box([-.02,.105,0],[.045,.04,.04],0xc5e3e9,[.2,.3,.2]),box([.033,.12,-.01],[.034,.04,.04],0xddebf0,[.4,0,.3])],glass);
  bottle=new THREE.Group();root.add(bottle);
  mesh([cylinder([0,-.17,0],[.052,.23,.052],0xe4dcc8),cylinder([0,-.025,0],[.024,.08,.024],0xd6c6ab)],bottle);
  stream=new THREE.Mesh(new THREE.CylinderGeometry(.011,.013,.25,8),new THREE.MeshStandardMaterial({roughness:.38}));
  stream.position.set(0,1.39,-.13);root.add(stream);
 }
 function open(){
  if(!station)build();
  root.visible=true;
  root.updateMatrixWorld(true);
 }
 function startOrder(index){
  customers.show(index);
  clear();
 }
 function clear(){
  pouring=serving=steps=0;
  glass.position.set(0,1.142,-.18);glass.visible=true;liquid.visible=ice.visible=bottle.visible=stream.visible=false;
 }
 function close(){
  customers.show(null);
  root.visible=false;
 }
 function pour(name){
  const color=new THREE.Color(POOL_INGREDIENTS[name].color);
  if(name==='Hielo'){ice.visible=true;return;}
  if(steps===0)tone.copy(color);else tone.lerp(color,1/(steps+1));
  steps++;
  liquid.visible=true;
  liquid.material.color.copy(tone);
  stream.material.color.copy(color);
  for(const part of bottle.children)part.material.color.copy(color);
  pouring=.32;
 }
 function serve(){
  serving=.52;pouring=0;
 }
 function update(dt,aspect){
  if(!root.visible)return null;
  customers.update(dt);
  pouring=Math.max(0,pouring-dt);serving=Math.max(0,serving-dt);
  bottle.visible=stream.visible=pouring>0;
  if(pouring>0){
   bottle.position.set(.03,1.51,-.14);bottle.rotation.z=-2.03+pouring;
  }
  const height=Math.min(.113,steps*.035)*(pouring>0?1-pouring*.6:1);
  liquid.scale.y=height;liquid.position.y=.016+height/2;
  if(serving>0)glass.position.z=THREE.MathUtils.lerp(-.18,.34,1-serving/.52);
  if(camera.aspect!==aspect){
   camera.aspect=aspect;
   camera.fov=aspect<.85?67:54;
   camera.updateProjectionMatrix();
  }
  camera.position.copy(absolute(0,1.79,-1.92));
  camera.lookAt(absolute(aspect>1.3?.32:0,aspect<.85?1.13:1.47,.58));
  return camera;
 }
 return {open,close,startOrder,clear,pour,serve,update};
}
