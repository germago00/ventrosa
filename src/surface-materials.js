import * as THREE from 'three';
const cache=new Map(),normals=new WeakMap();
function rng(seed){let s=seed;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296);}
function texture(canvas,srgb=true){const t=new THREE.CanvasTexture(canvas);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
export const surfaceNormal=t=>normals.get(t);
export function surfaceTexture(kind){
 if(cache.has(kind))return cache.get(kind);const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d'),r=rng(kind==='rubble'?84:kind==='ashlar'?97:132),h=document.createElement('canvas');h.width=h.height=512;const b=h.getContext('2d');b.fillStyle='#555';b.fillRect(0,0,512,512);
 if(kind==='poolTile'){
  q.fillStyle='#85aebe';q.fillRect(0,0,512,512);
  for(let j=0;j<20;j++)for(let i=0;i<20;i++){const v=6*Math.floor(r()*5);q.fillStyle='rgb('+(123+v)+','+(164+v)+','+(181+v)+')';q.fillRect(i*25.6+1,j*25.6+1,24.4,24.4);}
 }else if(kind==='corrugatedRoof'){
  q.fillStyle='#b9b7aa';q.fillRect(0,0,512,512);
  for(let x=0;x<512;x+=32){
   const grad=q.createLinearGradient(x,0,x+32,0);grad.addColorStop(0,'#93958d');grad.addColorStop(.24,'#c8c8bc');grad.addColorStop(.58,'#b3b4a8');grad.addColorStop(1,'#93958d');
   q.fillStyle=grad;q.fillRect(x,0,32,512);
   q.fillStyle='rgba(121,92,68,.10)';q.fillRect(x+2,46+r()*410,2,18+r()*93);
  }
  for(const z of [1,254]){q.fillStyle='rgba(69,72,65,.19)';q.fillRect(0,z,512,3);}
 }else if(kind==='tentetiesoConcrete'){
  q.fillStyle='#b8b5a9';q.fillRect(0,0,512,512);
  for(let i=0;i<18000;i++){const v=104+Math.floor(r()*119);q.fillStyle=`rgba(${v},${v},${v-6},.25)`;q.fillRect(r()*512,r()*512,1+r()*1.5,1+r());}
  for(let x=0;x<512;x+=51.2){q.fillStyle='rgba(62,60,54,.36)';q.fillRect(x,0,2,512);q.fillStyle='rgba(226,224,210,.43)';q.fillRect(x+2,0,1.3,512);}
 }else if(kind==='broomConcrete'){
  q.fillStyle='#b3b2a7';q.fillRect(0,0,512,512);
  for(let i=0;i<22000;i++){const v=113+r()*103;q.fillStyle=`rgba(${v},${v},${v-4},.28)`;q.fillRect(r()*512,r()*512,.5+r()*1.4,.5+r()*1.4);}
  for(let x=0;x<512;x+=4+r()*3){q.fillStyle='rgba(64,66,60,.13)';q.fillRect(x,0,.7,512);q.fillStyle='rgba(242,241,226,.12)';q.fillRect(x+1,0,.6,512);}
 }else if(kind==='valleSetts'){
  q.fillStyle='#777269';q.fillRect(0,0,512,512);
  for(let row=0;row<20;row++)for(let col=0;col<16;col++){
   const x=col*32,y=row*25.6,v=159+Math.floor(r()*22),d=(col%2)*2;
   const shape=g=>{g.beginPath();g.moveTo(x+2,y+2);g.lineTo(x+14,y+2+d);g.lineTo(x+20,y+4+d);g.lineTo(x+30,y+2);g.lineTo(x+30,y+23.5);g.lineTo(x+19,y+25-d);g.lineTo(x+13,y+23.5-d);g.lineTo(x+2,y+23.5);g.closePath();g.fill();};
   q.fillStyle=`rgb(${v+9},${v+6},${v-2})`;shape(q);q.strokeStyle='rgba(232,222,199,.25)';q.lineWidth=.85;q.stroke();
  }
 }else if(kind==='valleBrick'){
  q.fillStyle='#918573';q.fillRect(0,0,512,512);
  for(let row=0;row<37;row++)for(let col=-1;col<14;col++){
   const x=col*40+(row%2)*20,y=row*14,v=128+Math.floor(r()*42);
   q.fillStyle=`rgb(${v+28},${v-13},${v-29})`;q.fillRect(x+1,y+1,38,12);
   q.fillStyle='rgba(82,50,37,.22)';q.fillRect(x+2,y+11,37,2);
  }
 }else if(kind==='valleMetal'){
  q.fillStyle='#bbb8ae';q.fillRect(0,0,512,512);
  for(let x=0;x<512;x+=32){
   q.fillStyle='#817e73';q.fillRect(x,0,2,512);
   q.fillStyle='#dad7c7';q.fillRect(x+3,0,3,512);
  }
 }else if(kind==='setts'){
  q.fillStyle='#817f76';q.fillRect(0,0,512,512);
  for(let row=-1;row<24;row++)for(let col=-1;col<13;col++){const x=col*43+(row%2)*21.5,y=row*23,v=141+r()*32;q.fillStyle=`rgb(${v+4},${v+3},${v-2})`;q.beginPath();q.roundRect(x+1,y+1,40+r(),20+r(),1.6);q.fill();q.strokeStyle='rgba(232,229,210,.20)';q.lineWidth=.8;q.stroke();}
 }else if(kind==='concrete'){
  q.fillStyle='#b5b2a4';q.fillRect(0,0,512,512);for(let i=0;i<18000;i++){const v=120+r()*105;q.fillStyle=`rgba(${v},${v},${v-5},.30)`;q.fillRect(r()*512,r()*512,.7+r()*1.5,.7+r()*1.5);}q.strokeStyle='rgba(62,61,51,.18)';q.lineWidth=1;for(let i=0;i<4;i++){let x=r()*512,y=r()*512;q.beginPath();q.moveTo(x,y);for(let j=0;j<8;j++){x+=(r()-.5)*32;y+=8+r()*13;q.lineTo(x,y);}q.stroke();}
 }else if(kind==='cobble'){
  q.fillStyle='#918b78';q.fillRect(0,0,512,512);for(let row=-1;row<17;row++)for(let col=-1;col<15;col++){const x=col*38+(row%2)*19+r()*3,y=row*33+r()*3,v=140+r()*40;q.fillStyle=`rgb(${v+9},${v+5},${v-8})`;q.beginPath();q.roundRect(x+1,y+1,33+r()*3,27+r()*3,5);q.fill();b.fillStyle='#aaa';b.fillRect(x+3,y+3,31,25);}
 }else if(kind==='plazaCobble'){
  q.fillStyle='#697052';q.fillRect(0,0,512,512);
  for(let row=-1;row<19;row++)for(let col=-1;col<18;col++){const x=col*31+(row%2)*15.5+r()*3,y=row*29+r()*3,v=123+r()*55;q.fillStyle=`rgb(${v+12},${v+9},${v-3})`;q.beginPath();q.ellipse(x+14,y+13,11+r()*3,10+r()*3,r()*.45,0,7);q.fill();q.strokeStyle='rgba(225,222,198,.22)';q.lineWidth=.8;q.stroke();}
  for(let i=0;i<6500;i++){q.fillStyle=i%3?'rgba(52,65,35,.12)':'rgba(218,214,185,.18)';q.fillRect(r()*512,r()*512,1+r()*2,1);}
 }else if(kind==='cultivatedSoil'){
  q.fillStyle='#a18a69';q.fillRect(0,0,512,512);for(let i=0;i<28000;i++){const v=85+r()*80;q.fillStyle=`rgba(${v+19},${v+7},${v-13},.36)`;q.beginPath();q.ellipse(r()*512,r()*512,.6+r()*3,.6+r()*2,r()*3,0,7);q.fill();}
 }else if(kind==='terrainDetail'){
  q.fillStyle='#8f8c7a';q.fillRect(0,0,512,512);for(let i=0;i<51000;i++){const v=90+r()*110;q.fillStyle=`rgba(${v+4},${v+3},${v-3},.28)`;q.fillRect(r()*512,r()*512,.6+r()*2.8,.5+r()*2.2);}for(let i=0;i<1800;i++){const x=r()*512,y=r()*512,v=105+r()*80;q.fillStyle=`rgba(${v+5},${v},${v-8},.4)`;q.beginPath();q.ellipse(x,y,1+r()*2.6,.7+r()*1.8,r()*6,0,7);q.fill();}
 }else if(kind==='fieldstone'||kind==='villageStone'||kind==='rubble'){
  const village=kind==='villageStone';q.fillStyle=village?'#bdb7aa':'#c2baab';q.fillRect(0,0,512,512);
  // Uneven, elongated field stones with broken corners, broad mortar and
  // mineral variation. Deliberately separate from the calibrated Revilla finish.
  let row=0;for(let yy=-30;yy<512;row++){
   const hh=21+r()*(village?22:15);for(let xx=-70+(row%2)*31;xx<512;){
    const ww=22+r()*(village?62:49),gap=village?1.5+r()*1.5:2+r()*2,x=xx+gap,y=yy+gap,w=ww-gap*1.7,vh=hh-gap*1.7;
    const poly=[[x+3+r()*4,y+2],[x+w*.58,y],[x+w-2,y+2+r()*3],[x+w,y+vh*.65],[x+w-3-r()*3,y+vh-1],[x+w*.35,y+vh],[x+1,y+vh-2-r()*3],[x,y+vh*.35]];
    const tone=r(),v=141+r()*28,red=tone<.12,grey=tone>.48;q.fillStyle=`rgb(${v+(grey?1:red?14:8)},${v+(grey?0:red?-5:4)},${v-(grey?2:red?17:7)})`;
    q.beginPath();poly.forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p));q.closePath();q.fill();q.save();q.clip();
    const grad=q.createLinearGradient(x,y,x+w,y+vh);grad.addColorStop(0,'rgba(246,238,218,.18)');grad.addColorStop(.45,'rgba(160,146,119,.01)');grad.addColorStop(1,'rgba(47,46,39,.14)');q.fillStyle=grad;q.fillRect(x,y,w,vh);
    for(let k=0;k<35;k++){q.fillStyle=r()>.5?'rgba(47,46,39,.13)':'rgba(246,237,214,.17)';q.fillRect(x+r()*w,y+r()*vh,1+r()*3,1+r()*2);}q.restore();
    b.fillStyle=`rgb(${175+r()*40},180,180)`;b.beginPath();poly.forEach((p,i)=>i?b.lineTo(...p):b.moveTo(...p));b.closePath();b.fill();xx+=ww;
   }yy+=hh;
  }
 }else if(kind==='carpentry'){
  q.fillStyle='#b39a77';q.fillRect(0,0,512,512);for(let x=0;x<512;x+=85){q.fillStyle='rgba(46,37,28,.30)';q.fillRect(x,0,3,512);}
  for(let i=0;i<1300;i++){const x=r()*512,y=r()*512;q.strokeStyle=r()>.5?'rgba(51,42,31,.11)':'rgba(245,230,193,.10)';q.lineWidth=.5+r();q.beginPath();q.moveTo(x,y);q.bezierCurveTo(x+r()*5,y+30,x-r()*6,y+65,x+r()*3,y+120);q.stroke();}
 }else if(kind==='roofTile'){
  q.fillStyle='#917c65';q.fillRect(0,0,512,512);for(let y=-18;y<512;y+=36)for(let x=-22;x<512;x+=23){const v=144+r()*38;q.fillStyle=`rgb(${v+23},${v+1},${v-24})`;q.fillRect(x+1,y+1,21,34);const g=q.createLinearGradient(x,0,x+23,0);g.addColorStop(0,'rgba(42,39,30,.34)');g.addColorStop(.55,'rgba(249,223,179,.25)');g.addColorStop(1,'rgba(47,41,32,.19)');q.fillStyle=g;q.fillRect(x+1,y+1,21,34);q.fillStyle='rgba(63,58,42,.28)';q.fillRect(x,y+33,23,3);if(r()<.21){q.fillStyle='rgba(99,106,66,.26)';q.fillRect(x+2,y+2,5+r()*12,4+r()*15);}}
 }else if(kind==='ashlar'){
  q.fillStyle='#b3a28b';q.fillRect(0,0,512,512);for(let row=0;row<10;row++)for(let j=-1;j<7;j++){const x=j*86+(row%2)*43,y=row*52,v=148+r()*22;q.fillStyle=`rgb(${v+19},${v+8},${v-3})`;q.fillRect(x+1,y+1,83,49);b.fillStyle='#bbb';b.fillRect(x+1,y+1,83,49);q.strokeStyle='rgba(89,69,49,.12)';q.strokeRect(x+2,y+2,81,47);}
 }else if(kind==='asphalt'||kind==='asphaltRepair'){
  const repair=kind==='asphaltRepair';q.fillStyle=repair?'#727970':'#8b8c86';q.fillRect(0,0,512,512);for(let i=0;i<60000;i++){const v=(repair?94:100)+r()*(repair?68:90);q.fillStyle=`rgba(${v},${v},${v-3},.26)`;q.fillRect(r()*512,r()*512,.6+r()*1.1,.6+r());}
 }else if(kind==='grass'){
  q.fillStyle='#7e8c61';q.fillRect(0,0,512,512);for(let i=0;i<32000;i++){const v=65+r()*65;q.strokeStyle=`rgba(${v+10},${v+23},${v-12},.25)`;const x=r()*512,y=r()*512;q.beginPath();q.moveTo(x,y);q.lineTo(x+r()*2-1,y-1-r()*3);q.stroke();}
 }else{q.fillStyle='#cdc6b4';q.fillRect(0,0,512,512);for(let i=0;i<19000;i++){const v=130+r()*80;q.fillStyle=`rgba(${v},${v},${v-10},.16)`;q.fillRect(r()*512,r()*512,1+r()*3,1);}}
 for(let i=0;i<23000;i++){q.fillStyle=r()>.5?'rgba(255,255,240,.06)':'rgba(38,37,30,.06)';q.fillRect(r()*512,r()*512,1,1);}
 const t=texture(c);if(['rubble','ashlar','fieldstone','villageStone'].includes(kind)){const data=b.getImageData(0,0,512,512).data,n=document.createElement('canvas');n.width=n.height=512;const ctx=n.getContext('2d'),im=ctx.createImageData(512,512);for(let y=0;y<512;y++)for(let x=0;x<512;x++){const i=(y*512+x)*4,dx=(data[(y*512+(x+1)%512)*4]-data[(y*512+(x+511)%512)*4])/255,dy=(data[(((y+1)%512)*512+x)*4]-data[(((y+511)%512)*512+x)*4])/255,v=new THREE.Vector3(-dx*.7,dy*.7,1).normalize();im.data[i]=(v.x*.5+.5)*255;im.data[i+1]=(v.y*.5+.5)*255;im.data[i+2]=(v.z*.5+.5)*255;im.data[i+3]=255;}ctx.putImageData(im,0,0);normals.set(t,texture(n,false));}cache.set(kind,t);return t;
}
