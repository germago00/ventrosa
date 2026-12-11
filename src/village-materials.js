import * as THREE from 'three';
export const VILLAGE_MATERIALS={
 localMortar:{file:'mortero-claro',role:'Bar y casas con junta clara',roughness:.96,normal:.38},
 localRubble:{file:'mamposteria-rojiza',role:'Mampostería rojiza y parda',roughness:1,normal:.42},
 localLimestone:{file:'piedra-lavadero',role:'Piedra envejecida del lavadero',roughness:.98,normal:.36},
 localClock:{file:'sillar-reloj',role:'Sillares del reloj',roughness:.95,normal:.20}
};
const maps=new Map();
export async function preloadVillageMaterials(embedded={}){
 const names=[...Object.values(VILLAGE_MATERIALS).flatMap(m=>[m.file+'.png',m.file+'-normal.png']),'humedad-pilas.png','placa-revilla.png'],loader=new THREE.TextureLoader();
 await Promise.all(names.map(async file=>{const texture=await loader.loadAsync(embedded[file]||'./assets/ventrosa24/'+file);texture.name='Ventrosa24/'+file;texture.colorSpace=file.endsWith('-normal.png')?THREE.NoColorSpace:THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=['humedad-pilas.png','placa-revilla.png'].includes(file)?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;texture.anisotropy=4;maps.set(file,texture);}));
}
export function addVillageMaterials(materials,makeMat){
 for(const[key,spec]of Object.entries(VILLAGE_MATERIALS)){const m=makeMat({map:maps.get(spec.file+'.png'),normalMap:maps.get(spec.file+'-normal.png'),normalScale:new THREE.Vector2(spec.normal,spec.normal),roughness:spec.roughness});m.name='Ventrosa24/'+spec.file;m.userData.referenceRole=spec.role;m.userData.portablePBR=true;materials[key]=m;}
 materials.fountainDamp=makeMat({map:maps.get('humedad-pilas.png'),transparent:true,depthWrite:false,opacity:.82,roughness:1});materials.fountainDamp.name='Ventrosa24/humedad-pilas';
 materials.revillaPlate=makeMat({map:maps.get('placa-revilla.png'),roughness:.65});materials.revillaPlate.name='Ventrosa24/placa-revilla';
}
