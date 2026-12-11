import * as THREE from 'three';
// Original procedural limestone: cracks, bands and lichen, not a Street View texture.
export function clockRockMaterial(makeMat){
 const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d');let seed=25071;const r=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 q.fillStyle='#aaa99a';q.fillRect(0,0,512,512);
 for(let i=0;i<18000;i++){const v=100+r()*100;q.fillStyle=`rgba(${v+7},${v+8},${v-2},.24)`;q.fillRect(r()*512,r()*512,1+r()*9,1+r()*5);}
 for(let i=-2;i<14;i++){let x=-10,y=i*48;q.strokeStyle='rgba(62,66,59,.36)';q.lineWidth=1+r()*2;q.beginPath();q.moveTo(x,y);while(x<530){x+=20+r()*30;y+=r()*18-11;q.lineTo(x,y);}q.stroke();q.translate(0,2);q.strokeStyle='rgba(228,226,208,.35)';q.lineWidth=1;q.stroke();q.translate(0,-2);}
 for(let i=0;i<32;i++){let x=r()*512,y=r()*512;q.strokeStyle='rgba(50,58,53,.34)';q.lineWidth=.8+r()*2;q.beginPath();q.moveTo(x,y);for(let k=0;k<4;k++){x+=r()*22-11;y+=10+r()*18;q.lineTo(x,y);}q.stroke();}
 for(let i=0;i<180;i++){q.fillStyle=i%3?'rgba(103,116,77,.25)':'rgba(193,186,126,.32)';q.beginPath();q.ellipse(r()*512,r()*512,2+r()*12,1+r()*5,r()*3,0,7);q.fill();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
 const m=makeMat({map:t,bumpMap:t,bumpScale:.09,roughness:1});m.userData.weatherSurface=true;return m;
}
export function fractureRock(g,phase){
 const a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),s=1+.065*Math.sin(x*13+y*7+z*9+phase);a.setXYZ(i,x*s,y*s,z*s);}
 g.computeVertexNormals();return g;
}
