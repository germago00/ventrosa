import * as THREE from 'three';

export function finishFronton({p,b,quad,beam,materials,makeMat,lightAt,counts,L,W}){
 const floor=(u,v)=>p(u,v,.014);
 const grey=0xb3b4a9;
 quad('broomConcrete',floor(-L/2,-W/2),floor(L/2,-W/2),floor(L/2,W/2),floor(-L/2,W/2),grey,[[0,0],[12,0],[12,4],[0,4]]);
 const wall=-(W/2)+.174;
 for(let h=.32;h<5.7;h+=.88){
  const tone=h<1?0x2d5241:0x365a48;
  quad('plain',p(-L/2+.24,wall,h),p(L/2-.06,wall,h),p(L/2-.06,wall,h+.018),p(-L/2+.24,wall,h+.018),tone);
 }
 for(const v of [-W/2+.16,W/2-.33]){
  const amber=0xb7a366;
  beam(p(-L/2+.18,v,.72),p(-L/2+.18,-v,.72),.05,.038,amber);
 }
 const digits=document.createElement('canvas');digits.width=768;digits.height=96;
 const ctx=digits.getContext('2d');ctx.fillStyle='#1f3a2f';ctx.fillRect(0,0,768,96);
 ctx.fillStyle='#e2ce77';ctx.font='bold 59px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 for(let i=0;i<10;i++)ctx.fillText(String(i+1),(i+.5)*76.8,50);
 const t=new THREE.CanvasTexture(digits);t.colorSpace=THREE.SRGBColorSpace;materials.frontonDigits=makeMat({map:t});
 for(let i=0;i<10;i++){
  const u=-L/2+2+i*4.1,z=-W/2+.208;
  quad('frontonDigits',p(u+.20,z,1.44),p(u-.20,z,1.44),p(u-.20,z,1.76),p(u+.20,z,1.76),0xffffff,
   [[i/10,0],[(i+1)/10,0],[(i+1)/10,1],[i/10,1]]);
  if([3,5,7].includes(i))for(let j=0;j<7;j++)quad('plain',p(u-.035,wall+1.6+j*.46,.029),p(u+.035,wall+1.6+j*.46,.029),p(u+.035,wall+1.82+j*.46,.029),p(u-.035,wall+1.82+j*.46,.029),0xcbbc79);
 }
 for(const v of [-5.90,5.90])for(let i=0;i<16;i++){
  const u=-20+i*2.50,n=.25+(i%3)*.10;
  quad('plain',p(u,v-.017,.031),p(u+n,v-.017,.031),p(u+n,v+.016,.031),p(u,v+.016,.031),0xc6c6b6);
 }
 for(const u of [18.8,21.5])for(const v of [-2.4,1.7]){
  b('carpentry',u,v,.47,.36,.065,2.50,0x897259,true);
  for(const z of [v-.94,v+.94])b('plain',u,z,.225,.29,.45,.12,0x6a6e62);
 }
 for(const v of [-4.8,4.6])for(const u of [-15,0,15]){
  beam(p(u-.37,v,7.36),p(u+.37,v,7.36),.065,.070,0x81745d);
  beam(p(u-.37,v,7.34),p(u-.30,v+.72,8.35),.034,.035,0x665c4b);
  beam(p(u+.37,v,7.34),p(u+.31,v-.72,8.15),.034,.035,0x665c4b);
 }
 for(const u of [-14,3,16])lightAt(p(u,1.0,7.20),{range:18,power:11,color:0xffe6c6,bulb:false});
 counts.frontonInterior={numberedMarks:10,benches:4,apron:'continuous paved frontage'};
}
