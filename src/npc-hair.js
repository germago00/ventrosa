import {Color,Matrix4,Mesh} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

let pending;
const styles=new Map();
const fittings=new WeakMap();

export function loadNpcHair(){
 if(!pending){
  const loader=new GLTFLoader();
  const embedded=window.VENTROSA_DATA?.visitors?.['npc-hair'];
  const source=embedded
   ?loader.parseAsync(Uint8Array.from(atob(embedded),c=>c.charCodeAt(0)).buffer,'')
   :loader.loadAsync('./assets/visitors/npc-hair.glb');
  pending=source.then(({scene})=>{
   scene.traverse(mesh=>{
    if(mesh.isMesh)styles.set(mesh.name,mesh);
   });
  }).catch(error=>console.warn('Peinados de Ventrosa',error));
 }
 return pending;
}

export function createNpcHair(scene,skinMesh,profile,fit){
 const style=styles.get(profile.hairstyle);
 const head=scene.getObjectByName('Head');
 if(!style||!head||!fit||!skinMesh)return null;
 // Match the scalp of the source model, then bind the fitted hair to the
 // head bone. The current character animation drives it without extra IK.
 let cache=fittings.get(skinMesh.geometry);
 if(!cache){cache=new Map();fittings.set(skinMesh.geometry,cache);}
 if(!cache.has(profile.hairstyle)){
  const scalpToSkin=new Matrix4().makeScale(...fit.scale);
  scalpToSkin.setPosition(...fit.offset);
  const skinToHead=new Matrix4().copy(head.matrixWorld).invert().multiply(skinMesh.matrixWorld);
  const geometry=style.geometry.clone().applyMatrix4(skinToHead.multiply(scalpToSkin));
  geometry.computeVertexNormals();
  cache.set(profile.hairstyle,geometry);
 }
 const material=style.material.clone();
 material.flatShading=false;
 material.color.setHex(profile.hair).lerp(new Color(0xffffff),.15);
 const hair=new Mesh(cache.get(profile.hairstyle),material);
 hair.name='NPC · '+profile.hairstyle;
 hair.layers.mask=skinMesh.layers.mask;
 hair.castShadow=hair.receiveShadow=true;
 head.add(hair);
 return hair;
}
