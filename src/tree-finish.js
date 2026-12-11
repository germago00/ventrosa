import * as THREE from 'three';
import {leafCrownGeometry} from './visual-finish.js';
// Replaces crowns at the same authoring anchors; never scatters new trees.
export function createTreeFinish({beam,meshInto,counts},ground){
 const report={pollards:[],largeBridgeTrees:[]};counts.trees25??=[];counts.trees25.push(report);
 function tree(x,z,height=4,radius=1.8,trimmed=false){
  const y=ground(x,z),large=height>7,trunkH=trimmed?3.1:height*.76,trunkR=large?.34:.12;
  meshInto('carpentry',new THREE.CylinderGeometry(trunkR*.72,trunkR,trunkH,7),x,y+trunkH/2,z,0x958d76);
  const forkY=trimmed?2.70:height*.49,headY=trimmed?3.55:height*.82;
  for(let k=0;k<4;k++){const a=k*Math.PI/2+.40;beam([x,y+forkY,z],[x+Math.cos(a)*radius*.48,y+headY-.15,z+Math.sin(a)*radius*.45],large?.16:.09,large?.16:.09,0x817b64,'carpentry');}
  const lobes=trimmed?[[0,.05,0,1],[-.60,-.12,-.12,.78],[.65,-.12,.10,.78],[.02,.35,.05,.72],[.03,-.12,-.48,.70]]:[[0,0,0,1],[-.50,.10,.12,.84],[.55,.16,.15,.84],[.05,.43,-.18,.70]];
  for(let k=0;k<lobes.length;k++){const[dx,dy,dz,s]=lobes[k],g=leafCrownGeometry();g.scale(radius*s,radius*(trimmed?.60:.72)*s,radius*(trimmed?.94:.90)*s);meshInto('foliage',g,x+dx*(trimmed?1:radius*.7),y+headY+dy*(trimmed?1:radius*.65),z+dz*(trimmed?1:radius*.7),[0xffffff,0xe5eddb,0xeef2e4,0xf5f5e8,0xdfe9d1][k],k*.67);}
  if(trimmed)report.pollards.push([x,z]);if(large)report.largeBridgeTrees.push([x,z]);
 }
 return{tree};
}
