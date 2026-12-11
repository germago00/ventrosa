import {clockRockMaterial,fractureRock} from './clock-rock.js';
import * as THREE from 'three';
export function createClockTower(h,ground,scene){
 const{box,quad,tri,beam,plane,meshInto,materials,makeMat,counts,world,RAPIER}=h;
 materials.clockRock=clockRockMaterial(makeMat);
 return function build(x,z,y){
  let colliders=0;
  const rockMesh=(g,xx,yy,zz,color,rotation)=>{
   const p=g.attributes.position;
   const desc=RAPIER.ColliderDesc.convexHull(p.array);
   if(desc){
    world.createCollider(desc.setTranslation(xx,yy,zz).setRotation({x:0,y:Math.sin(rotation/2),z:0,w:Math.cos(rotation/2)}));colliders++;
   }
   meshInto('clockRock',g,xx,yy,zz,color,rotation);
  };
  counts.clock++;const base=y+.22,H=6.25,W=2.55,top=base+H;
  box('localClock',x,base+H/2,z,W,H,W,0xf5e6d1,0,true);box('ashlar',x,base-.12,z,W+.16,.30,W+.16,0xc5b3a2,0,true);
  // Metalwork visible above the four faces against a bright sky.
  const vane=top+.95;
  beam([x-.38,vane+1.30,z],[x+.42,vane+1.30,z],.030,.028,0x414436);
  tri('plain',[x+.24,vane+1.42,z],[x+.49,vane+1.30,z],[x+.24,vane+1.21,z],0x383e35);
  box('plain',x-.39,vane+1.31,z,.20,.14,.030,0x383e35);
  for(let side=0;side<4;side++){
   const a=side*Math.PI/2,p=(u,h,d=.008)=>[x+u*Math.cos(a)+Math.sin(a)*(W/2+d),base+h,z-u*Math.sin(a)+Math.cos(a)*(W/2+d)];
   // Small tone differences between existing courses avoid a printed brick grid.
   for(let row=0;row<Math.ceil(H/.40);row++){const low=row*.40,high=Math.min(H,low+.40);for(let start=-W/2-(row%2?.32:0),k=0;start<W/2;start+=.64,k++){const left=Math.max(-W/2,start)+.007,right=Math.min(W/2,start+.64)-.007;if(right<=left)continue;const tones=[0xf3ddc5,0xe8d2b8,0xf5e2cb,0xeed6bc,0xf1dcc3];quad('localClock',p(left,low+.006,.013),p(right,low+.006,.013),p(right,high-.006,.013),p(left,high-.006,.013),tones[(row*7+k*3+side)%tones.length],[[0,0],[1,0],[1,1],[0,1]]);}}
   for(let y=.40,row=0;y<H;y+=.40,row++){
    quad('plain',p(-W/2,y-.005),p(W/2,y-.005),p(W/2,y+.005),p(-W/2,y+.005),0x8e7c71);
    for(let u=-W/2+(row%2?.32:.64);u<W/2;u+=.64)quad('plain',p(u-.004,y-.39),p(u+.004,y-.39),p(u+.004,y),p(u-.004,y),0x8e7c71);
   }
  }
  const doorZ=z+W/2+.033;quad('carpentry',[x-.37,base,doorZ],[x+.25,base,doorZ],[x+.25,base+2.12,doorZ],[x-.37,base+2.12,doorZ],0x594139);
  for(const u of [-.435,.315])box('ashlar',x+u,base+1.08,doorZ,.13,2.22,.15,0xbba390);box('ashlar',x-.06,base+2.19,doorZ,.88,.14,.18,0xbba390);
  const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.fillStyle='#f2f0e6';q.beginPath();q.arc(128,128,123,0,Math.PI*2);q.fill();q.lineWidth=3;q.strokeStyle='#343938';q.stroke();q.font='23px Georgia';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#222a29';
  for(let i=1;i<=12;i++){const a=i*Math.PI/6;q.fillText(String(i),128+95*Math.sin(a),128-95*Math.cos(a));}
  for(let i=0;i<60;i++){const a=i*Math.PI/30,r=i%5===0?108:114;q.beginPath();q.moveTo(128+r*Math.sin(a),128-r*Math.cos(a));q.lineTo(128+118*Math.sin(a),128-118*Math.cos(a));q.lineWidth=i%5===0?2:1;q.stroke();}q.beginPath();q.arc(128,128,5,0,Math.PI*2);q.fill();
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;materials.clockFace=makeMat({map:tex,alphaTest:.3,roughness:.65});
  const faceY=top-.90;
  for(let i=0;i<4;i++){const a=i*Math.PI/2;plane('clockFace',x+Math.sin(a)*(W/2+.025),faceY,z+Math.cos(a)*(W/2+.025),1.08,1.08,a);}
  for(let i=0;i<4;i++){const a=i*Math.PI/2,g=new THREE.TorusGeometry(.535,.010,5,40);g.rotateY(a);meshInto('plain',g,x+Math.sin(a)*(W/2+.042),faceY,z+Math.cos(a)*(W/2+.042),0x50544a);}
  const hands=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x172422,roughness:.75}),8);hands.name='clock-moving-hands';hands.userData.gameplayDynamic=true;hands.frustumCulled=false;scene.add(hands);
  const o=new THREE.Object3D(),qy=new THREE.Quaternion(),qz=new THREE.Quaternion(),ay=new THREE.Vector3(0,1,0),az=new THREE.Vector3(0,0,1);
  function setHour(hour){for(let i=0;i<4;i++)for(let k=0;k<2;k++){const a=i*Math.PI/2,ang=(k?hour%1*60/60:hour%12/12)*Math.PI*2,L=k?.43:.29,normal=[Math.sin(a),Math.cos(a)],right=[Math.cos(a),-Math.sin(a)];o.position.set(x+normal[0]*(W/2+.065)+right[0]*Math.sin(ang)*L/2,faceY+Math.cos(ang)*L/2,z+normal[1]*(W/2+.065)+right[1]*Math.sin(ang)*L/2);o.quaternion.copy(qy.setFromAxisAngle(ay,a)).multiply(qz.setFromAxisAngle(az,-ang));o.scale.set(k?.027:.045,L,.023);o.updateMatrix();hands.setMatrixAt(i*2+k,o.matrix);}hands.instanceMatrix.needsUpdate=true;}
  scene.userData.clockTower={root:[x,y,z],bodyHeight:H,width:W,faceY,setHour};setHour(13.5);
  for(const side of [-1,1]){box('ashlar',x,top+.07,z+side*(W/2+.05),W+.30,.18,.23,0xb29a86);box('ashlar',x+side*(W/2+.05),top+.07,z,.23,.18,W+.30,0xb29a86);}
  // A narrow underside shadow keeps the existing cornice readable against the sky.
  box('plain',x,top-.025,z,W+.20,.045,W+.20,0x665d4b);
  const r=W/2+.18,apex=[x,top+.95,z],corners=[[x-r,top+.17,z-r],[x+r,top+.17,z-r],[x+r,top+.17,z+r],[x-r,top+.17,z+r]];
  for(let i=0;i<4;i++)tri('plain',corners[i],corners[(i+1)%4],apex,[0x8a7860,0xa08760,0xb79a69,0x7c7160][i]);
  beam([x,top+.92,z],[x,top+2.85,z],.027,.027,0x323c36);
  // Low iron bell support: two small hoods and the hanging bell silhouette.
  meshInto('plain',new THREE.ConeGeometry(.31,.13,12),x,top+1.86,z,0x3c443d);meshInto('plain',new THREE.ConeGeometry(.25,.12,12),x,top+1.20,z,0x3b423b);
  const bell=[new THREE.Vector2(.02,.23),new THREE.Vector2(.12,.19),new THREE.Vector2(.16,-.08),new THREE.Vector2(.24,-.19),new THREE.Vector2(.25,-.22)];meshInto('plain',new THREE.LatheGeometry(bell,12),x,top+1.49,z,0x5c5b40);for(const s of [-1,1])beam([x+s*.16,top+1.22,z],[x+s*.16,top+1.81,z],.025,.025,0x303c36);
  // Small stepped access stays on the existing rock and leaves the tower anchor fixed.
  const endZ=z+W/2+5.2,endY=Math.min(base-.50,ground(x-.06,endZ)+.10),rise=base+.04-endY,n=Math.min(24,Math.max(4,Math.ceil(rise/.17))),step=4.7/n;
  for(let i=0;i<n;i++){const zz=z+W/2+.20+(i+.5)*step,yy=base+.04-rise*i/n,foot=Math.min(yy-.1,ground(x-.06,zz)-.12);box('ashlar',x-.06,(yy+foot)/2,zz,1.02,yy-foot,step+.018,0xb9b4a4,0,true);}
  let last=null;for(let i=0;i<6;i++){const xx=x-1.25-i*.17,zz=z+1.1+i*1.1,yy=ground(xx,zz);meshInto('carpentry',new THREE.CylinderGeometry(.045,.07,.95,7),xx,yy+.44,zz,0x9d967c);const p=[xx,yy+.82,zz];if(last){const mid=[(p[0]+last[0])/2,(p[1]+last[1])/2-.14,(p[2]+last[2])/2];beam(last,mid,.025,.025,0xd7d0b5);beam(mid,p,.025,.025,0xd7d0b5);}last=p;}
  for(let i=0;i<9;i++){const a=.5+i*.97,rr=1.9+(i%4)*.55,xx=x+Math.sin(a)*rr,zz=z+Math.cos(a)*rr;if(zz>z+.2&&Math.abs(xx-x)<1.0)continue;const g=fractureRock(new THREE.IcosahedronGeometry(1,2),a);g.scale(.85+(i%3)*.35,.85+(i%4)*.24,.88+(i%2)*.45);rockMesh(g,xx,ground(xx,zz)-.40,zz,[0xe7e6d4,0xf2ecda,0xd6d9c7][i%3],a);if(i%2===0){for(let k=0;k<5;k++)meshInto('plain',new THREE.IcosahedronGeometry(.10,0),xx+Math.sin(k*2)*.36,ground(xx,zz)+.28+(k%2)*.1,zz+Math.cos(k*2)*.30,k%3?0xc4ab47:0x748451);}}
  // Continue the crest with fractured slabs and smaller embedded outcrops.
  // Leave the eastern access and the steps clear.
  let outcrops=0;
  for(let i=0;i<33;i++){
   const angle=i*2.399,dist=2.7+Math.sqrt(i)*1.45;
   const dx=Math.cos(angle)*dist*.89,dz=Math.sin(angle)*dist*1.14;
   if((dx>-.85&&dz>.45)||(dx>1.3&&dz>-1.2)||ground(x+dx,z+dz)<base-13)continue;
   const xx=x+dx,zz=z+dz,y=ground(xx,zz),size=.54+(.5+.5*Math.sin(i*3.1))*.93;
   const g=fractureRock(new THREE.IcosahedronGeometry(1,1),i*.71);
   g.rotateZ(.18+Math.sin(i)*.29);g.scale(size*(.88+i%3*.45),size*(.40+i%5*.18),size*(.75+i%4*.27));
   rockMesh(g,xx,y-size*.29,zz,[0xd2cabb,0xe5d9c4,0xcacdbc,0xded7c7][i%4],angle*.36);
   outcrops++;
  }
  // Exposed, connected shoulders beneath the tower, interrupted by earth
  // and low scrub. Follow the rock face rather than covering the access steps.
  const spurs=[
   {x:-3.6,z:0.6,w:2.65,d:4.7,h:2.22,a:.22},
   {x:-4.8,z:3.0,w:2.25,d:4.6,h:1.75,a:.35},
   {x:-6.2,z:5.0,w:2.35,d:3.6,h:1.45,a:.43},
   {x:-1.6,z:-3.4,w:3.25,d:3.6,h:1.40,a:-.14}
  ];
  for(const [i,spur] of spurs.entries()){
   const xx=x+spur.x,zz=z+spur.z,y=ground(xx,zz);
   const rock=fractureRock(new THREE.IcosahedronGeometry(1,2),i*1.35);
   rock.rotateX(-.21);rock.rotateZ(.24);rock.scale(spur.w,spur.h,spur.d);
   rockMesh(rock,xx,y-spur.h*.54,zz,[0xb0a38f,0xb7af9c,0xa9a491,0xaba498][i],spur.a);
   for(let j=0;j<4;j++){
    const px=xx+Math.cos(j*2.7)*spur.w*.86,pz=zz+Math.sin(j*2.7)*spur.d*.81,py=ground(px,pz);
    const scrub=new THREE.IcosahedronGeometry(.42+(j%3)*.10,1);scrub.scale(1.15,.62,.94);
    meshInto('plain',scrub,px,py+.18,pz,[0x808358,0x888d59,0x737b4d,0x9a8f51][j],i+j);
   }
  }
  // The pointed secondary rock sits beside the crown, visible from Calle Río.
  // Keep the installed clock access and stair lane clear.
  const ribs=[
   [-7.3,-4.4,2.52,3.55,2.26,.28],
   [-5.7,-5.7,1.43,4.23,1.54,.48],
   [-4.3,-5.5,1.64,2.41,1.80,.36],
   [-7.6,-7.2,2.06,1.40,2.04,.35],
   [-6.4,-7.9,1.18,1.23,1.54,.58],
   [-7.6,-1.6,2.25,1.63,2.32,.42],
   [-2.8,-1.6,1.60,1.47,2.18,.34]
  ];
  for(const [i,[dx,dz,w,h,d,turn]] of ribs.entries()){
   const xx=x+dx,zz=z+dz,y=ground(xx,zz);
   const rock=fractureRock(new THREE.IcosahedronGeometry(1,1),i*1.35);
   const positions=rock.attributes.position;
   for(let j=0;j<positions.count;j++){
    const u=positions.getX(j),v=positions.getY(j),r=positions.getZ(j);
    const foot=THREE.MathUtils.clamp((1-v)*.41+.30,.28,1.12);
    positions.setXYZ(j,u*foot+v*.27,v+(Math.abs(u)<.2?v*.08:0),r*(foot*.52+.48)-v*.14);
   }
   rock.rotateZ(-.15);rock.scale(w,h,d);
   rockMesh(rock,xx,y+h*.12,zz,[0x9f9b8c,0xb6ab98,0xa39e8e,0xb2a58f][i%4],turn);
  }
  counts.clockProfile={ribs:ribs.length,walkway:'existing alignment',colliders};
  // Thin rock skin follows the existing relief exactly, leaving the access open.
  let patches=0;for(let ix=-6;ix<6;ix++)for(let iz=-5;iz<5;iz++){
   const dx=ix*.75,dz=iz*.75;if(dx*dx/20+dz*dz/12>1||Math.abs(dx)<1.30&&dz>-.1||Math.abs(dx)<1.45&&Math.abs(dz)<1.45)continue;
   const p=(u,v)=>[x+u,ground(x+u,z+v)+.028,z+v];
   quad('clockRock',p(dx,dz),p(dx,dz+.75),p(dx+.75,dz+.75),p(dx+.75,dz),0xe2e1ce,[[dx/2,dz/2],[dx/2,(dz+.75)/2],[(dx+.75)/2,(dz+.75)/2],[(dx+.75)/2,dz/2]]);patches++;
  }
  counts.clockRock25={existingRockAnchors:9,outcrops,spurs:spurs.length,colliders,skinPatches:patches,terrainHeightChanged:false};
  counts.clockDetails={anchor:[x,y,z],faces:4,bodyHeight:H,width:W,steps:n,bell:true,source:'four user photographs; dimensions estimated'};
 };
}
