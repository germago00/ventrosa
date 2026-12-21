import {RepeatWrapping,SRGBColorSpace,TextureLoader} from 'three';

// The same face and hair profile drives both outfits.
const PLAYERS={
 man:{
  skin:0xe5b89c,hair:0x493227,cut:[1.03,1.04,1.03],
  morphs:{square:.39,wideChin:.34,wideNose:.36,leanCheeks:.30},
  winterMaterials:{'Techwear jacket':0xab9270,'Techwear pants':0x667184,Straps:0x645040,'Boot shafts':0x75523c},
 },
 woman:{
  skin:0xe6b79c,hair:0x63402b,cut:[1.045,1.10,1.045],hairDrop:.21,hairCurl:1,
  morphs:{oval:.55,younger:.24,fullCheeks:.41,narrowChin:.28,narrowNose:.23},
  winterMaterials:{'Techwear jacket':0xaf6972,'Techwear pants':0x626e83,Straps:0x695057,'Boot shafts':0x704d44},
 },
};

export function playerAppearance(look){
 return look.startsWith('woman')?PLAYERS.woman:PLAYERS.man;
}
let knit;
export function loadWinterKnit(){
 const source=window.VENTROSA_DATA?.winterKnit??'./assets/visitors/fisherman-knit.webp';
 return new TextureLoader().loadAsync(source).then(texture=>{
  texture.colorSpace=SRGBColorSpace;
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.anisotropy=2;
  knit=texture;
 }).catch(error=>console.warn('Tejido de invierno',error));
}

export function applyWinterKnit(material){
 if(!knit)return;
 material.onBeforeCompile=shader=>{
  shader.uniforms.winterKnit={value:knit};
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nuniform sampler2D winterKnit;')
   .replace('#include <map_fragment>',`#include <map_fragment>
     #ifdef USE_MAP
       float knitDetail=texture2D(winterKnit,vMapUv*5.0).r;
       diffuseColor.rgb*=mix(.78,1.31,knitDetail);
     #endif`);
 };
 material.customProgramCacheKey=()=> 'ventrosa-winter-knit';
}

