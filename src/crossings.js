import * as THREE from 'three';

export function finishBridge({quad,beam,plane,box,materials,makeMat,counts},spec,p,L,W,angle,ground,lightAt){
 const stone=spec.kind==='stone',plank=stone?'setts':'cobbleBridge';
 const margin=stone?.23:.15;
 const tile=(u,v,a,b,h,key,tint)=>quad(key,p(u,v,h),p(a,v,h),p(a,b,h),p(u,b,h),tint,[[u/1.45,v/1.45],[a/1.45,v/1.45],[a/1.45,b/1.45],[u/1.45,b/1.45]]);
 tile(-L/2,-W/2+margin,L/2,W/2-margin,.014,plank,stone?0xbaae94:0xd9d3bb);
 for(const side of [-1,1]){
  const v=side*(W/2-margin);
  beam(p(-L/2,v,.021),p(L/2,v,.021),stone?.035:.024,.13,stone?0xbdb6a2:0xb6b8ad,'ashlar');
  for(const end of [-1,1]){
   for(let j=0;j<4;j++){
    const u=end*(L/2-.18-j*.24),a=p(u,side*(W/2+.015),-.13);
    const y=ground(a[0],a[2]),h=Math.max(.21,a[1]-y+.09);
    box('fieldstone',a[0],a[1]-h/2,a[2],.23,h,.19,[0xb19e83,0xc0ad95,0xac9f87][j%3],angle);
   }
   if(stone){
    const u=end*(L/2-.16),a=p(u,side*(W/2-.10),.35);
    box('ashlar',...a,.38,.70,.41,0xbfb49a,angle);
   }
  }
  if(stone){
   const radius=L*.27,spring=-1.05,rise=.82,face=side*(W/2+.018),rim=(r,a)=>p(r*Math.cos(a),face,spring+rise*Math.sin(a)*r/radius);
   for(let i=0;i<15;i++){
    const a=i*Math.PI/15+.006,b=(i+1)*Math.PI/15-.006;
    quad('ashlar',rim(radius,a),rim(radius,b),rim(radius+.26,b),rim(radius+.26,a),i%3?0xc2b59b:0xab9e86);
   }
  }
 }
 if(!stone){
  const tags=[['VENTROSA','Plano del pueblo'],['SIETE VILLAS','Senderos del Alto Najerilla']];
  const makePanel=(i,text)=>{
   const key='bridgeNotice'+i,c=document.createElement('canvas');c.width=512;c.height=288;
   const q=c.getContext('2d');q.fillStyle='#efe5ba';q.fillRect(0,0,512,288);q.fillStyle='#557151';q.fillRect(0,0,512,66);
   q.fillStyle='#f8efd3';q.font='bold 34px sans-serif';q.fillText(text[0],20,46);
   q.fillStyle='#5d6549';q.font='21px sans-serif';q.fillText(text[1],20,98);
   q.strokeStyle='#9d8255';q.lineWidth=7;q.beginPath();q.moveTo(22,236);q.bezierCurveTo(160,105,227,255,360,138);q.lineTo(487,162);q.stroke();
   q.strokeStyle='#6b8c81';q.lineWidth=5;q.beginPath();q.moveTo(15,154);q.bezierCurveTo(156,234,286,126,491,216);q.stroke();
   for(let j=0;j<18;j++){const x=28+j*24,y=130+Math.sin(j*.77)*24+(j%3)*15;q.fillStyle=j%4?'#a49368':'#68795a';q.fillRect(x,y,10+j%4*3,9+j%5);}
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;materials[key]=makeMat({map:t});return key;
  };
  tags.forEach((text,i)=>{
   const [u,v,w]=i?[L/2-.5,-3.7,1.2]:[L/2+2,-3.7,1.8];
   const key=makePanel(i,text);
   plane(key,...p(u,v+.065,1.18),w*.89,.72,angle);
  });
  const a=p(L/2+1.6,-4.55,0),y=ground(a[0],a[2]),x=a[0],z=a[2];
  beam([x,y,z],[x,y+3.03,z],.085,.085,0x444e44);
  box('plain',x,y+3.14,z,.23,.33,.23,0xcdc0a1);
  box('plain',x,y+3.35,z,.33,.10,.32,0x414940);
  lightAt([x,y+3.1,z],{range:8,power:5,color:0xffca8b});
 }
 counts.bridgeSurfaces??={};
 counts.bridgeSurfaces[spec.kind]={surface:plank,abutments:4,ironSignboards:stone?0:2};
}
