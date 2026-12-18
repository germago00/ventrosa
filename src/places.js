import {paintPoolBasin,poolXZ} from './municipal-pool.js';
import {solidFence} from './fence-collision.js';
import {CHURCH_GREEN,CHURCH_PATH,CHURCH_WALL_PATH,POOL_ENCLOSURE,projectSegment} from './street-surfaces.js';
import {groundPatch} from './ground-patch.js';
import * as THREE from 'three';
import {POOL_BAR,POOL_ENTRANCE,POOL_SERVICE_COUNTER,VILLAGE_SIGN_DISTANCE,villageEntryPoint} from './game-data.js';
export function createPlaces(h,ground,structures,mapData){
 const{box,plane,quad,tri,beam,meshInto,materials,makeMat,counts,world,RAPIER}=h;
 const sign=document.createElement('canvas');sign.width=512;sign.height=128;const ctx=sign.getContext('2d');ctx.fillStyle='#eee6d0';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#486451';ctx.lineWidth=10;ctx.strokeRect(8,8,496,112);ctx.fillStyle='#355546';ctx.font='600 48px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('BAR · PISCINA',256,67);const texture=new THREE.CanvasTexture(sign);texture.colorSpace=THREE.SRGBColorSpace;materials.poolSign=makeMat({map:texture});
 function facade(house,roofY,eave){
  if(!POOL_BAR.buildingIds.includes(house.id))return false;if(house.id===POOL_BAR.buildingIds[0])counts.poolBars=1;
  for(let i=0;i<house.ring.length;i++){const a=house.ring[i],b=house.ring[(i+1)%house.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<2.3)continue;let nx=-dz/L,nz=dx/L;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(nx*(mx-house.x)+nz*(mz-house.z)<0){nx=-nx;nz=-nz;}const ang=Math.atan2(nx,nz),p=(t,y,d=.07)=>[a[0]+dx*t+nx*d,y,a[1]+dz*t+nz*d];beam(p(0,eave,.17),p(1,eave,.17),.18,.22,0x67553c);
   const facing=(174-mx)*nx+(1-mz)*nz;if(facing<=0)continue;const y=ground(mx+nx*.3,mz+nz*.3),w=Math.min(3.3,L*.72),q=p(.5,y+1.4,.12);quad('stone',p(0,y),p(1,y),p(1,eave-.06),p(0,eave-.06),0xd2c5a9,[[0,0],[L/2.4,0],[L/2.4,2],[0,2]]);box('plain',q[0],q[1],q[2],w+.24,1.55,.14,0xbfae8b,ang);plane('window',q[0]+nx*.09,q[1],q[2]+nz*.09,w,1.3,ang,0xe2e6d7);box('plain',q[0]+nx*.27,y+.72,q[2]+nz*.27,w+.45,.14,.55,0x938168,ang);const s=p(.5,y+2.58,.15);plane('poolSign',s[0],s[1],s[2],Math.min(3.0,L-.2),.72,ang);for(let k=0;k<12;k++){const t0=.06+k*.88/12,t1=t0+.88/12;quad('plain',p(t0,y+2.25,.1),p(t1,y+2.25,.1),p(t1,y+2.08,1.35),p(t0,y+2.08,1.35),k%2?0x657e68:0xd8ceb1);}
  }return true;
 }
 function greenChurch(){
  const ring=CHURCH_GREEN;
  const nearRamp=t=>t.some(([x,,z])=>[CHURCH_PATH,CHURCH_WALL_PATH].some(path=>path.some((p,i)=>i&&projectSegment(x,z,path[i-1],p).d<1.25)));
  for(const triangle of groundPatch(ring,ground,.045))if(!nearRamp(triangle))tri('grass',...triangle,0x9fb58a,triangle.map(p=>[p[0]/4,p[2]/4]));
  for(const[x,z]of [[62,-157],[62,-154]]){const y=ground(x,z);box('plain',x,y+.52,z,1.7,.12,.48,0x8c7956,0,true);for(const s of [-1,1])box('plain',x+s*.58,y+.26,z,.12,.5,.38,0x526151);}
  for(const path of [[[67.5,-174],[70,-174],[70,-142.8],[67.5,-142.8]],[[60,-169.3],[69,-169.3],[69,-166.7],[60,-166.7]],[[68,-145.2],[76,-145.2],[76,-142.8],[68,-142.8]]])for(const t of groundPatch(path,ground,.075))if(!nearRamp(t))tri('ashlar',...t,0xc4beac,t.map(p=>[p[0],p[2]]));
  counts.churchGreen=1;
 }
 function pool(){
  const direction=document.createElement('canvas');direction.width=512;direction.height=224;
  const ink=direction.getContext('2d');ink.fillStyle='#eee6d0';ink.fillRect(0,0,512,224);
  ink.strokeStyle='#486451';ink.lineWidth=9;ink.strokeRect(7,7,498,210);
  ink.textAlign='center';ink.fillStyle='#355546';ink.font='bold 59px Georgia';ink.fillText('←  BAR',256,100);
  ink.font='31px Georgia';ink.fillText('Mostrador exterior',256,163);
  const directionMap=new THREE.CanvasTexture(direction);directionMap.colorSpace=THREE.SRGBColorSpace;
  materials.poolDirection=makeMat({map:directionMap,roughness:.84});
  const sx=POOL_ENTRANCE.x-2,sz=POOL_ENTRANCE.z+1.6,sy=ground(sx,sz);
  box('plain',sx,sy+.83,sz,.085,1.66,.085,0x645141);
  box('plain',sx,sy+1.54,sz,1.39,.62,.065,0x645141);
  plane('poolDirection',sx,sy+1.54,sz+.038,1.33,.58,0);
  const service=document.createElement('canvas');service.width=512;service.height=144;
  const label=service.getContext('2d');
  label.fillStyle='#eee6d0';label.fillRect(0,0,512,144);
  label.strokeStyle='#486451';label.lineWidth=8;label.strokeRect(7,7,498,130);
  label.textAlign='center';label.fillStyle='#355546';label.font='bold 47px Georgia';
  label.fillText('ATENDER BARRA',256,65);
  label.font='28px Georgia';label.fillText('BAR DE LA PISCINA',256,109);
  const serviceMap=new THREE.CanvasTexture(service);serviceMap.colorSpace=THREE.SRGBColorSpace;
  materials.poolService=makeMat({map:serviceMap,roughness:.85});
  const {x,z,heading}=POOL_SERVICE_COUNTER,y=ground(x,z);
  const nx=Math.sin(heading),nz=Math.cos(heading);
  box('plain',x,y+.51,z,1.76,1.02,.58,0x775939,heading,true);
  box('plain',x,y+1.05,z,1.94,.09,.72,0x9b7751,heading);
  for(const side of [-1,1]){
   box('plain',x+side*.81*nz-.24*nx,y+1.34,z-side*.81*nx-.24*nz,.055,.58,.055,0x604c36,heading);
  }
  box('plain',x-.24*nx,y+1.58,z-.24*nz,1.58,.44,.07,0x604c36,heading);
  plane('poolService',x-.20*nx,y+1.58,z-.20*nz,1.51,.39,heading);
  // The aerial view shows the pool on the west side and open lawn to the east.
  const net=document.createElement('canvas');net.width=net.height=128;const nq=net.getContext('2d');nq.strokeStyle='#6c766a';nq.lineWidth=1.5;for(let i=-128;i<256;i+=20){nq.beginPath();nq.moveTo(i,0);nq.lineTo(i+128,128);nq.moveTo(i+128,0);nq.lineTo(i,128);nq.stroke();}const nt=new THREE.CanvasTexture(net);nt.colorSpace=THREE.SRGBColorSpace;nt.wrapS=nt.wrapT=THREE.RepeatWrapping;materials.poolMesh=makeMat({map:nt,alphaTest:.45});
  for(const t of groundPatch([[160.7,-9.5],[163.7,-10.25],[171,14.4],[167.9,15.2]],ground,.065))tri('stone',...t,0xd5c5b2,t.map(p=>[p[0]/2,p[2]/2]));
  for(const t of groundPatch([poolXZ(5.21,-9.40),[197.5,-14],[201,11.5],poolXZ(5.21,9.45)],ground,.053))tri('grass',...t,0xa6b993,t.map(p=>[p[0]/3,p[2]/3]));
  paintPoolBasin(h,ground);
  for(const[x,z]of [[160,1],[161,-4],[163,7],[157,5]]){const yy=ground(x,z);box('plain',x,yy+.76,z,1.0,.07,1.0,0xb3b49c,0,true);for(const s of [-1,1]){box('plain',x+s*.38,yy+.38,z,.04,.75,.04,0x586254);box('plain',x+s*.85,yy+.46,z,.42,.07,.43,0x75816b,0,true);box('plain',x+s*.85,yy+.76,z-.2,.43,.59,.04,0x75816b,0,true);}beam([x,yy,z],[x,yy+2.35,z],.055,.055,0x6a715e);meshInto('plain',new THREE.ConeGeometry(1.12,.36,10),x,yy+2.40,z,0xd0c5a5);}
  // PNOA plan reference: lawn fence follows the outside of the pool enclosure,
  // not the water coping. The western access beside the bar is kept open.
  for(let i=0;i<POOL_ENCLOSURE.length;i++){
   const a=POOL_ENCLOSURE[i],b=POOL_ENCLOSURE[(i+1)%POOL_ENCLOSURE.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/1.65);
   for(let j=0;j<n;j++){
    const t=j/n,u=(j+1)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,xx=a[0]+(b[0]-a[0])*u,zz=a[1]+(b[1]-a[1])*u;
    if(i===3&&z>3&&z<10){
     if(zz<=3||z>9){const yy=ground(x,z);box('ashlar',x,yy+.56,z,.26,1.13,.26,0xbab39a,0,true);}
     continue;
    }
    const y0=ground(x,z),y1=ground(xx,zz);solidFence(world,RAPIER,[x,y0,z],[xx,y1,zz],-.04,1.10);counts.poolFenceColliders=(counts.poolFenceColliders??0)+1;beam([x,y0,z],[x,y0+1.12,z],.095,.095,0xb4b7ac);for(const hh of [.18,1.08])beam([x,y0+hh,z],[xx,y1+hh,zz],.022,.022,0x677260);quad('poolMesh',[x,y0+.16,z],[xx,y1+.16,zz],[xx,y1+1.08,zz],[x,y0+1.08,z],0x858e7e,[[0,0],[1.7,0],[1.7,1],[0,1]]);
   }
  }
  counts.poolFence=1;
  counts.poolTerrace=1;
 }
 function villageSign(){
  const p=villageEntryPoint(mapData,VILLAGE_SIGN_DISTANCE,3.55);
  if(!p)return;
  const face=document.createElement('canvas');face.width=512;face.height=176;
  const ink=face.getContext('2d');
  ink.fillStyle='#252622';ink.fillRect(0,0,512,176);
  ink.fillStyle='#fbfaf3';ink.fillRect(4,4,504,168);
  ink.strokeStyle='#bd2527';ink.lineWidth=13;ink.strokeRect(17,17,478,142);
  ink.fillStyle='#222522';ink.textAlign='center';ink.textBaseline='middle';ink.font='bold 82px Arial';ink.fillText('Ventrosa',256,91,431);
  const map=new THREE.CanvasTexture(face);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  materials.villageEntrySign=makeMat({map,roughness:.7,emissive:0x5d5044,emissiveIntensity:.09});
  const height=ground(p.x,p.z)+1.55,angle=p.heading+Math.PI;
  const rx=Math.cos(angle),rz=-Math.sin(angle),nx=Math.sin(angle),nz=Math.cos(angle);
  for(const offset of [-.67,.67]){
   const x=p.x+rx*offset-nx*.075,z=p.z+rz*offset-nz*.075,y=ground(x,z);
   box('plain',x,(y+height)/2,z,.05,height-y,.06,0x89938d,angle);
  }
  box('plain',p.x,height,p.z,1.98,.68,.048,0xa0aaa4,angle);
  plane('villageEntrySign',p.x+nx*.026,height,p.z+nz*.026,1.96,.67,angle);
 }
 return{facade,build:()=>{greenChurch();pool();villageSign();}};
}
