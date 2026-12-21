import {finishBridge} from './crossings.js';
import {solidFence} from './fence-collision.js';
import {createTreeFinish} from './tree-finish.js';
import {leafCrownGeometry} from './visual-finish.js';
import * as THREE from 'three';

// Original local UTM frame. No translation or rotation of existing landmarks.

export const PARK=[[-40.007,20.220],[-16.454,-3.826],[-17.534,2.615],[-28.832,23.709],[-32.766,27.147]];

export const BRIDGES=[

 {id:'ref/puente-entrada',name:'Puente de entrada',a:[-104.536,107.303],b:[-99.232,97.579],width:5.1,kind:'iron',source:'OSM way/282278434; user photograph 2'},

 {id:'ref/puente-arboles',name:'Puente bajo los árboles',a:[-66.050,122.724],b:[-76.415,128.674],width:2.5,kind:'stone',source:'River/path way/1562014705 junction; user photograph 1; span estimated'}

];

const A=PARK[0],B=PARK[1],DX=B[0]-A[0],DZ=B[1]-A[1],LEN=Math.hypot(DX,DZ),TX=DX/LEN,TZ=DZ/LEN,NX=-TZ,NZ=TX;

function contains(x,z){for(let i=0;i<PARK.length;i++){const a=PARK[i],b=PARK[(i+1)%PARK.length];if((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])<-.00001)return false;}return true;}

function clipped(poly,a,b,sign){const out=[],d=p=>((b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]))*sign;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],dp=d(p),dq=d(q);if(dp>=0)out.push(p);if(dp*dq<0){const t=dp/(dp-dq);out.push(p.map((v,j)=>v+(q[j]-v)*t));}}return out;}

export function makeAndoState(baseGround){

 const ya=baseGround(...A),yb=baseGround(...B),height=(x,z)=>ya+(yb-ya)*((x-A[0])*TX+(z-A[1])*TZ)/LEN;

 const point=(u,v,h=0)=>{const x=A[0]+TX*u+NX*v,z=A[1]+TZ*u+NZ*v;return[x,height(x,z)+h,z];};

 const spawns={};for(const b of BRIDGES){const dx=b.b[0]-b.a[0],dz=b.b[1]-b.a[1],l=Math.hypot(dx,dz);const p=b.kind==='iron'?[b.b[0]+dx/l*4.6,b.b[1]+dz/l*4.6]:[-61,114];spawns[b.id]={x:p[0],z:p[1]};}

 const parkEntry=point(14,.9);spawns['ref/parque-ando']={x:parkEntry[0],z:parkEntry[2]};

 const navigation=[{id:'ref/parque-ando',name:'Parque de Calle Ando',x:point(14,4)[0],z:point(14,4)[2]},...BRIDGES.map(b=>({id:b.id,name:b.name,x:(b.a[0]+b.b[0])/2,z:(b.a[1]+b.b[1])/2}))];

 function cutTerrainTriangle(triangle){const xs=triangle.map(p=>p[0]),zs=triangle.map(p=>p[2]);if(Math.max(...xs)<-40.01||Math.min(...xs)>-16.45||Math.max(...zs)<-3.83||Math.min(...zs)>27.15)return null;let rest=triangle;const outside=[];for(let i=0;i<PARK.length&&rest.length;i++){const a=PARK[i],b=PARK[(i+1)%PARK.length],part=clipped(rest,a,b,-1);for(let j=1;j<part.length-1;j++)outside.push([part[0],part[j],part[j+1]]);rest=clipped(rest,a,b,1);}return outside;}

 const excludeRiverTree=(x,z)=>Math.hypot(x+101.884,z-102.441)<11||BRIDGES.some(b=>{const dx=b.b[0]-b.a[0],dz=b.b[1]-b.a[1],l2=dx*dx+dz*dz,t=((x-b.a[0])*dx+(z-b.a[1])*dz)/l2;return t>-.25&&t<1.25&&Math.abs((x-b.a[0])*dz-(z-b.a[1])*dx)/Math.sqrt(l2)<b.width/2+.45;});

 return{height,point,contains,cutTerrainTriangle,spawns,navigation,excludeRiverTree,boundaryHeight:baseGround,ground:(x,z)=>contains(x,z)?height(x,z):baseGround(x,z)};

}

export function createAndo(h,ground,mapData,state){

 const{box,quad,tri,beam,meshInto,world,RAPIER,counts}=h;

 const report={parks:0,bridges:0,playTowers:0,swings:0};

 function surface(points,key='plain',color=0x8f9488,collision=false){quad(key,...points,color,points.map(p=>[p[0]/2,p[2]/2]));if(collision){const a=points[0],b=points[1],c=points[2],up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(points.flat()),new Uint32Array(up>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2])));}}

 const treeFinish=createTreeFinish({beam,meshInto,counts},ground);
 const timberTree=(x,z,height=4,radius=1.8)=>treeFinish.tree(x,z,height,radius,false);

 function fence(a,b,top=.98,skip=null,lift=0){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),steps=Math.ceil(l/1.5),ang=Math.atan2(-dz,dx),elevation=(x,z)=>typeof lift==='function'?lift(x,z):lift,tone=lift?0xaba488:0x594d38;for(let i=0;i<steps;i++){const t0=i/steps,t1=(i+1)/steps,mid=(t0+t1)/2;if(skip&&skip(mid*l))continue;const p=[a[0]+dx*t0,a[1]+dz*t0],q=[a[0]+dx*t1,a[1]+dz*t1],yp=ground(...p)+.06+elevation(...p),yq=ground(...q)+.06+elevation(...q);solidFence(world,RAPIER,[p[0],yp,p[1]],[q[0],yq,q[1]],-.07,top);counts.andoFenceColliders=(counts.andoFenceColliders??0)+1;box('plain',p[0],yp+top/2,p[1],.095,top,.095,tone);for(const hh of [.15,top-.06])beam([p[0],yp+hh,p[1]],[q[0],yq+hh,q[1]],.075,.075,tone);for(let k=1;k<6;k++){const t=k/6,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t,y=ground(x,z)+elevation(x,z);box('plain',x,y+top*.52,z,.045,top*.82,.045,tone,ang);}}}

 function park(){report.parks++;const point=state.point,angle=Math.atan2(-TZ,TX),block=(u,v,hh,w,ht,d,color,key='plain',solid=false)=>{const p=point(u,v,hh);box(key,p[0],p[1],p[2],w,ht,d,color,angle,solid);};
  const [sellerX,,sellerZ]=point(12,1.8);
  mapData.interactions??={};
  mapData.interactions.droneSeller={x:sellerX,z:sellerZ};
  mapData.interactions.andoChildren=[
   [[10.5,4.3],[12.2,5.6],[13.2,3.8],[11.3,3.8]],
   [[13.9,1.1],[16.4,1.4],[15.4,2.4],[13.3,2.3]],
  ].map(route=>route.map(([u,v])=>{
   const [x,y,z]=point(u,v);
   return {x,y:y+.055,z};
  }));

  const triangles=THREE.ShapeUtils.triangulateShape(PARK.map(p=>new THREE.Vector2(...p)),[]);const vertices=PARK.map(p=>[p[0],state.height(...p)+.055,p[1]]);for(const t of triangles){tri('plain',...t.map(i=>vertices[i]),0x667e4e);world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(t.map(i=>vertices[i]).flat()),new Uint32Array([0,2,1])));}

  const wallHeight=(x,z)=>Math.max(.9,state.boundaryHeight(x,z)-state.height(x,z)+.20);

  for(let i=0;i<PARK.length;i++){const a=PARK[i],b=PARK[(i+1)%PARK.length];fence(a,b,1.0,i===0?u=>u>12.5&&u<15.5:null,i>0?wallHeight:0);const l=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.ceil(l/1.5),ang=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);for(let j=0;j<steps;j++){const ta=j/steps,tb=(j+1)/steps,pa=[a[0]+(b[0]-a[0])*ta,a[1]+(b[1]-a[1])*ta],pb=[a[0]+(b[0]-a[0])*tb,a[1]+(b[1]-a[1])*tb],ya=state.height(...pa),yb=state.height(...pb);if(i===0){const ba=Math.min(ya,state.boundaryHeight(...pa))-.30,bb=Math.min(yb,state.boundaryHeight(...pb))-.30;quad('stone',[pa[0],ba,pa[1]],[pb[0],bb,pb[1]],[pb[0],yb+.06,pb[1]],[pa[0],ya+.06,pa[1]],0xb4a78d);}else{const x=(pa[0]+pb[0])/2,z=(pa[1]+pb[1])/2,y=state.height(x,z),hh=wallHeight(x,z);box('stone',x,y+(hh-.25)/2,z,l/steps+.04,hh+.25,.38,0xb3a58a,ang,true);}}}

  // The entrance follows the street grade and avoids a high lip at the terrace.

  const outerA=point(12.5,-1.5),outerB=point(15.5,-1.5),innerA=point(12.5,.25,.06),innerB=point(15.5,.25,.06);outerA[1]=ground(outerA[0],outerA[2])+.06;outerB[1]=ground(outerB[0],outerB[2])+.06;surface([outerA,outerB,innerB,innerA],'plain',0xb2ad99,true);

  // Roofed play tower, suspension bridge and slide, read from the video.

  const toyPoint=(u,v,h=0)=>point(26-u,v-1,h),toyBlock=(u,v,...args)=>block(26-u,v-1,...args);

  report.playTowers++;for(const u of [10.35,11.65])for(const v of [4.35,5.65])toyBlock(u,v,1.45,.14,2.9,.14,0x8a6c44,'plain',true);toyBlock(11,5,1.30,1.65,.14,1.65,0xa88b5d);

  for(const v of [4.25,5.75])toyBlock(11,v,2.05,1.4,.88,.065,0xa85d53);toyBlock(10.25,5,1.04,.065,.80,1.35,0xc2aa50);

  surface([toyPoint(10.05,4.05,2.95),toyPoint(11,4.05,3.42),toyPoint(11,5.95,3.42),toyPoint(10.05,5.95,2.95)],'plain',0xa75344);surface([toyPoint(11,4.05,3.42),toyPoint(11.95,4.05,2.95),toyPoint(11.95,5.95,2.95),toyPoint(11,5.95,3.42)],'plain',0xb45d4d);

  surface([toyPoint(10.57,5.88,1.25),toyPoint(11.43,5.88,1.25),toyPoint(11.43,8.0,.20),toyPoint(10.57,8.0,.20)],'plain',0xb2b9a6);for(const u of [10.5,11.5])beam(toyPoint(u,5.88,1.40),toyPoint(u,8.0,.32),.085,.12,0x748c60);

  for(const u of [3.9,9.9])for(const v of [4.45,5.55])toyBlock(u,v,1.15,.12,2.3,.12,0x8a6c44);

  const suspended=u=>1.25-.52*Math.sin((u-4)/6*Math.PI);for(let u=4;u<10;u+=.25)toyBlock(u,5,suspended(u),.22,.065,1.05,0xa98b5d);for(const v of [4.43,5.57])for(let i=0;i<18;i++){const u=4+i/3,uu=u+1/3;beam(toyPoint(u,v,suspended(u)+.65),toyPoint(uu,v,suspended(uu)+.65),.025,.025,0x646e55);beam(toyPoint(u,v,suspended(u)+.05),toyPoint(u,v,suspended(u)+.65),.018,.018,0x646e55);}

  for(const u of [15.0,23.8])for(const s of [-1,1])beam(toyPoint(u,3.5+s*1.08,.08),toyPoint(u,3.5,2.65),.13,.13,0x7b6846);beam(toyPoint(14.6,3.5,2.65),toyPoint(24.2,3.5,2.65),.16,.16,0x736447);

  for(const u of [18,21.2]){report.swings++;toyBlock(u,3.5,.48,.62,.08,.34,0x40594b);for(const du of [-.25,.25])beam(toyPoint(u+du,3.5,.52),toyPoint(u+du,3.5,2.60),.018,.018,0x69736a);}

  for(const [u,v]of [[4.8,8.0],[27,1.8]]){const p=point(u,v);timberTree(p[0],p[2],4.0,1.75);}

  block(28.8,1.25,.50,1.8,.11,.48,0x8a7859,'plain',true);for(const u of [28.2,29.4])block(u,1.25,.26,.10,.5,.40,0x53604b);

 }

 function bridge(spec){report.bridges++;const dx=spec.b[0]-spec.a[0],dz=spec.b[1]-spec.a[1],L=Math.hypot(dx,dz),tx=dx/L,tz=dz/L,nx=-tz,nz=tx,cx=(spec.a[0]+spec.b[0])/2,cz=(spec.a[1]+spec.b[1])/2,angle=Math.atan2(-tz,tx),W=spec.width;

  let deck=-Infinity;for(let i=0;i<9;i++)deck=Math.max(deck,ground(spec.a[0]+dx*i/8,spec.a[1]+dz*i/8));deck+=.46;
  state.bridgeDecks?.push({cx,cz,tx,tz,nx,nz,L,W,deck});

  const p=(u,v,h=0)=>[cx+tx*u+nx*v,deck+h,cz+tz*u+nz*v],block=(u,v,hh,w,ht,d,key,color,solid=false)=>{const a=p(u,v,hh);box(key,a[0],a[1],a[2],w,ht,d,color,angle,solid);};

  surface([p(-L/2,-W/2),p(L/2,-W/2),p(L/2,W/2),p(-L/2,W/2)],'ashlar',0xc8bda4,true);block(0,0,-.15,L,.28,W,'stone',0xb6aa91);

  for(const sign of [-1,1]){const outerA=p(sign*(L/2+4),-W/2),outerB=p(sign*(L/2+4),W/2);outerA[1]=ground(outerA[0],outerA[2])+.06;outerB[1]=ground(outerB[0],outerB[2])+.06;surface([p(sign*L/2,-W/2),p(sign*L/2,W/2),outerB,outerA],'ashlar',0xbdb299,true);block(sign*(L/2-.6),0,-.55,1.2,.85,W,'stone',0xb7ab91);}

  // Open arch under the deck: decorative masonry, without a wall across the river.

  const radius=L*.27;for(const side of [-1,1])for(let i=0;i<16;i++){const u=-radius+2*radius*i/16,uu=-radius+2*radius*(i+1)/16,hh=x=>-.28-1.10*(1-Math.sqrt(Math.max(0,1-(x/radius)**2)));quad('stone',p(u,side*W/2,-.12),p(uu,side*W/2,-.12),p(uu,side*W/2,hh(uu)),p(u,side*W/2,hh(u)),0xb9ab90);}

  if(spec.kind==='stone'){for(const side of [-1,1]){block(0,side*(W/2-.10),.26,L,.52,.27,'stone',0xb8ad93,true);block(0,side*(W/2-.10),.56,L+.12,.10,.36,'ashlar',0xc6bba2);for(let u=-L/2+.65;u<L/2;u+=.75)block(u,side*(W/2-.10),.613,.012,.009,.33,'plain',0x827f6d);}timberTree(-63.6,124.0,8.7,3.5);timberTree(-79.4,126.8,8.2,3.4);const approach=[[-61,114],spec.a];const ddx=approach[1][0]-approach[0][0],ddz=approach[1][1]-approach[0][1],ln=Math.hypot(ddx,ddz),px=-ddz/ln*1.0,pz=ddx/ln*1.0,pts=[[approach[0][0]+px,0,approach[0][1]+pz],[approach[1][0]+px,0,approach[1][1]+pz],[approach[1][0]-px,0,approach[1][1]-pz],[approach[0][0]-px,0,approach[0][1]-pz]];for(const q of pts)q[1]=ground(q[0],q[2])+.065;surface(pts,'stone',0xbab19b,true);}

  else{const stroke=(u,y,uu,yy,v,w=.022)=>{const dx=uu-u,dy=yy-y,l=Math.hypot(dx,dy)||1,a=-dy/l*w/2,b=dx/l*w/2;quad('plain',p(u+a,v,y+b),p(uu+a,v,yy+b),p(uu-a,v,yy-b),p(u-a,v,y-b),0x354b43);};for(const side of [-1,1]){const v=side*(W/2-.10);for(let u=-L/2;u<=L/2;u+=1.4)block(u,v,.58,.075,1.12,.075,'plain',0x354b43);beam(p(-L/2,v,1.08),p(L/2,v,1.08),.055,.055,0x354b43);beam(p(-L/2,v,.12),p(L/2,v,.12),.045,.045,0x354b43);const n=Math.ceil(L/.35);for(let j=0;j<n;j++){const center=-L/2+(j+.5)*L/n;for(let k=0;k<14;k++){const a=k*Math.PI*2/14,b=(k+1)*Math.PI*2/14;stroke(center+.145*Math.cos(a),.60+.45*Math.sin(a),center+.145*Math.cos(b),.60+.45*Math.sin(b),v);}}world.createCollider(RAPIER.ColliderDesc.cuboid(L/2,.53,.065).setTranslation(...p(0,v,.55)).setRotation({x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)}));}

   for(const [u,v,w]of [[L/2+2,-3.7,1.8],[L/2-.5,-3.7,1.2]]){block(u,v,1.15,w,.95,.10,'plain',0xd9d5bf);for(const s of [-1,1])block(u+s*(w/2+.06),v,.98,.10,1.95,.14,'plain',0x7f694b);surface([p(u-w/2-.2,v-.25,1.75),p(u+w/2+.2,v-.25,1.75),p(u+w/2+.2,v+.25,1.62),p(u-w/2-.2,v+.25,1.62)],'plain',0x788064);for(let k=0;k<4;k++)for(const face of [-1,1])block(u+(k-1.5)*w*.18,v+face*.075,1.15,.10,.45,.015,'plain',k%2?0xa3b38b:0xb7c1a5);}

   block(L/2+1,-5.0,.48,1.9,.12,.5,'plain',0x7d6c4e,true);for(const u of [L/2+.35,L/2+1.65])block(u,-5,.25,.10,.5,.40,'plain',0x56604e);

  }

  finishBridge(h,spec,p,L,W,angle,ground,h.lightAt);

 }

 function andoStreet(){const r=mapData.roads.find(r=>r.name==='Calle Ando');if(!r)return;for(let i=0;i<r.points.length-1;i++){const a=r.points[i],b=r.points[i+1];if(a[0]>1||a[2]<-27)continue;const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),nx=-dz/l*r.width/2,nz=dx/l*r.width/2,pts=[[a[0]+nx,0,a[2]+nz],[b[0]+nx,0,b[2]+nz],[b[0]-nx,0,b[2]-nz],[a[0]-nx,0,a[2]-nz]];for(const p of pts)p[1]=ground(p[0],p[2])+.105;surface(pts,'plain',0x4c5352);}}

 function build(){park();for(const b of BRIDGES)bridge(b);counts.parks=report.parks;counts.bridges=report.bridges;counts.playTowers=report.playTowers;counts.swings=report.swings;}

 return{build,report};

}

