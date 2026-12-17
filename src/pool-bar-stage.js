import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox as box,partCylinder as cylinder} from './geometry-kit.js';
import {createPoolCustomers} from './pool-customers.js';
import {surfaceTexture} from './surface-materials.js';
import {POOL_INGREDIENTS} from './pool-menu.mjs';

const counter={x:159.7,z:-5.16,heading:2.04};
const glassScales={tall:[.93,1.19,.93],low:[1.24,.79,1.24],cup:[1.16,.94,1.16]};

export function createPoolBarStage(scene,env){
 const customers=createPoolCustomers(scene,env),root=dynamicObject(new THREE.Group(),'Barra de la piscina · puesto de servicio');
 const camera=new THREE.PerspectiveCamera(54,1,.05,1100);
 const absolute=(x,y,z)=>root.localToWorld(new THREE.Vector3(x,y,z));
 let station,glass,tumbler,liquid,ice,bottle,stream,shaker,spoon;
 const citrus=new Map();
 let serving=0,pouring=0,mixing=0,method='',volume=0,level=0;
 const tone=new THREE.Color();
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
  for(const [i,ingredient] of Object.values(POOL_INGREDIENTS).slice(0,-1).entries()){
   const x=(i<7?-1.49:.40)+(i%7)*.16,z=.22+(i%2)*.08;
   mesh([cylinder([x,1.22,z],[.056,.19,.056],ingredient.color),
    cylinder([x,1.35,z],[.025,.10,.025],ingredient.color),
    cylinder([x,1.41,z],[.028,.031,.028],0xcbb992),
    box([x,1.22,z-.053],[.073,.06,.008],0xe9d9b2)],station);
  }
  glass=new THREE.Group();root.add(glass);
  tumbler=new THREE.Mesh(new THREE.CylinderGeometry(.079,.060,.155,18,1,true),new THREE.MeshStandardMaterial({
   color:0xd9eee8,transparent:true,opacity:.43,roughness:.16,side:THREE.DoubleSide,depthWrite:false,
  }));
  tumbler.position.y=.0775;glass.add(tumbler);
  const base=mesh([cylinder([0,.012,0],[.062,.021,.062],0xb3c8bf)],glass);
  base.name='Fondo del vaso';
  liquid=new THREE.Mesh(new THREE.CylinderGeometry(.071,.058,1,18),new THREE.MeshStandardMaterial({roughness:.34}));
  glass.add(liquid);
  ice=mesh([box([-.023,.019,0],[.041,.039,.037],0xc5e3e9,[.2,.3,.2]),box([.028,.027,-.01],[.034,.038,.036],0xddebf0,[.4,0,.3]),box([.004,.016,.03],[.033,.033,.033],0xcae6eb,[.38,.22,.07])],glass);
  for(const [name,side] of [['Limón',-1],['Naranja',1]]){
   const color=POOL_INGREDIENTS[name].color;
   const segment=new THREE.CylinderGeometry(.026,.026,.008,12,1,false,Math.PI*.15,Math.PI);
   const fruit=mesh([{g:segment,c:color,r:[0,0,Math.PI/2]}],glass);
   fruit.position.set(side*.062,.139,-.016);
   citrus.set(name,fruit);
  }
  bottle=new THREE.Group();root.add(bottle);
  mesh([cylinder([0,-.17,0],[.052,.23,.052],0xe4dcc8),cylinder([0,-.025,0],[.024,.08,.024],0xd6c6ab)],bottle);
  stream=new THREE.Mesh(new THREE.CylinderGeometry(.011,.013,.25,8),new THREE.MeshStandardMaterial({roughness:.38}));
  stream.position.set(0,1.39,-.13);root.add(stream);
  shaker=mesh([
   {g:new THREE.CylinderGeometry(.074,.057,.179,16),p:[0,0,0],c:0xaab5ae},
   cylinder([0,.104,0],[.075,.035,.075],0xc9d1c9),cylinder([0,.137,0],[.045,.05,.045],0xa7b0aa),
  ],root,new THREE.MeshStandardMaterial({vertexColors:true,metalness:.62,roughness:.27}));
  spoon=mesh([cylinder([0,.108,0],[.005,.23,.005],0xc7d2ca),cylinder([0,0,0],[.024,.012,.014],0xb6c1ba)],root,
   new THREE.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.25}));
 }
 function open(){
  if(!station)build();
  root.visible=true;
  root.updateMatrixWorld(true);
 }
 function startOrder(customer){
  customers.show(customer);
  setGlass('tall');
  clear();
 }
 function setGlass(type){
  glass.scale.set(...glassScales[type]);
  const coupe=type==='cup';
  tumbler.scale.set(coupe?1.32:1,coupe?.66:1,coupe?1.32:1);
  tumbler.position.y=coupe?.104:.0775;
  glass.getObjectByName('Fondo del vaso').scale.setY(coupe?4.8:1);
  glass.userData.coupe=coupe;
  for(const fruit of citrus.values())fruit.position.y=coupe?.151:.139;
 }
 function clear(){
  pouring=serving=mixing=volume=level=0;method='';
  glass.position.set(0,1.142,-.18);glass.visible=true;
  liquid.visible=ice.visible=bottle.visible=stream.visible=shaker.visible=spoon.visible=false;
  for(const fruit of citrus.values())fruit.visible=false;
 }
 function close(){
  customers.show(null);
  root.visible=false;
 }
 function pour(name){
  const {color:hex,measure}=POOL_INGREDIENTS[name],color=new THREE.Color(hex);
  mixing=0;
  if(name==='Hielo'){ice.visible=true;return;}
  if(citrus.has(name))citrus.get(name).visible=true;
  if(volume===0)tone.copy(color);else tone.lerp(color,measure/(volume+measure));
  volume+=measure;
  liquid.visible=true;
  liquid.material.color.copy(tone);
  stream.material.color.copy(color);
  stream.scale.set(measure<.1?.45:1,1,measure<.1?.45:1);
  for(const part of bottle.children)part.material.color.copy(color);
  pouring=.32;
 }
 function mix(next){
  method=next;mixing=.69;pouring=0;
 }
 function serve(){
  serving=.52;pouring=0;
 }
 function update(dt,aspect){
  if(!root.visible)return null;
  customers.update(dt,absolute(0,1.79,-1.92));
  pouring=Math.max(0,pouring-dt);serving=Math.max(0,serving-dt);mixing=Math.max(0,mixing-dt);
  bottle.visible=stream.visible=pouring>0;
  if(pouring>0){
   bottle.position.set(.03,1.51,-.14);bottle.rotation.z=-2.03+pouring;
  }
  const coupe=glass.userData.coupe,bottom=coupe?.054:.014,capacity=coupe?.096:.133;
  const target=volume>0?Math.min(.96,.55+volume*.37):0;
  level=THREE.MathUtils.damp(level,target,12,dt);
  const height=Math.max(.001,capacity*level);
  liquid.scale.set(coupe?1.25:1,height,coupe?1.25:1);liquid.position.y=bottom+height/2;
  ice.position.y=bottom+Math.min(capacity-.025,height*.78);
  shaker.visible=mixing>0&&method==='shake';
  spoon.visible=mixing>0&&method==='stir';
  const phase=(.69-mixing)*31;
  if(shaker.visible){shaker.position.set(.13+Math.sin(phase)*.13,1.58+Math.cos(phase)*.043,-.19);shaker.rotation.z=.92+Math.cos(phase)*.32;}
  if(spoon.visible){spoon.position.set(Math.cos(phase)*.043,1.24,glass.position.z+Math.sin(phase)*.043);spoon.rotation.z=.2*Math.cos(phase);}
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
 return {open,close,startOrder,clear,pour,setGlass,mix,serve,update,ready:()=>pouring===0&&mixing===0};
}
