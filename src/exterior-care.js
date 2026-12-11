import * as THREE from 'three';
import {ROUTE_FACADES} from './route-facades.js';
// Details follow the already identified photo facades and their existing openings.
export function createExteriorCare(h,ground,structures){
 const {quad,beam,box,materials,makeMat,counts}=h,c=document.createElement('canvas');c.width=128;c.height=256;const q=c.getContext('2d');let seed=71;const r=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);for(let i=0;i<900;i++){const x=r()*128,y=r()*256;q.fillStyle=`rgba(70,66,49,${r()*.12})`;q.fillRect(x,y,2+r()*8,3+r()*25);}materials.weathered=makeMat({map:new THREE.CanvasTexture(c),transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const inside=(x,z,ring)=>{let v=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])v=!v;}return v;};
 function facade(house,eave){const profile=house.reference,route=ROUTE_FACADES[house.id],front=profile?.front||route?.front;if(!front||house.id===918424||profile?.type?.startsWith('bar-'))return;let done=0;for(let i=0;i<house.ring.length;i++){const a=house.ring[i],b=house.ring[(i+1)%house.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<3)continue;let nx=-dz/L,nz=dx/L;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(inside(mx+nx*.08,mz+nz*.08,house.ring)){nx=-nx;nz=-nz;}if(nx*front[0]+nz*front[1]<.72||structures.some(v=>v.id!==house.id&&inside(mx+nx*.4,mz+nz*.4,v.ring)))continue;const at=(u,y,d=.23)=>[a[0]+dx*u+nx*d,y,a[1]+dz*u+nz*d],angle=Math.atan2(nx,nz),u=route?.015:.985,base=Math.max(house.bottom+.05,Math.min(house.base,ground(...[at(u,0,.3)[0],at(u,0,.3)[2]])));
  if(!route&&![922947].includes(house.id)){beam(at(.01,eave-.04,.30),at(.99,eave-.04,.30),.105,.085,0x66695e);beam(at(u,base+.08,.30),at(u,eave-.18,.30),.065,.075,0x5d6259);beam(at(u,eave-.18,.30),at(u,eave-.10,.44),.065,.075,0x5d6259);beam(at(u,base+.08,.30),at(u,base+.08,.46),.065,.075,0x575d53);}
  for(let y=base+.6;y<eave-.4;y+=1.75){const pt=at(u,y,.34);box('plain',...pt,.13,.035,.035,0x858576,angle);}
  for(const t of [.025,.97]){const low=at(t,base+.04,.245),high=at(t,Math.min(eave-.2,base+1.2+(house.id%3)*.25),.245),w=Math.min(.65,L*.11),tx=dx/L*w;quad('weathered',[low[0]-tx/2,low[1],low[2]-dz/L*w/2],[low[0]+tx/2,low[1],low[2]+dz/L*w/2],[high[0]+tx/2,high[1],high[2]+dz/L*w/2],[high[0]-tx/2,high[1],high[2]-dz/L*w/2],0xffffff);}
  // Cable on the photographed frontages, without additional poles or changed apertures.
  if([922955,917936].includes(house.id)){
   const hh=base+2.74,span=.86,steps=5;let previous=null;
   for(let i=0;i<=steps;i++){const t=.07+span*i/steps,pt=at(t,hh-.045*Math.sin(i*Math.PI/steps),.30);if(previous)beam(previous,pt,.014,.014,0x353c34);previous=pt;if(i===0||i===steps)box('plain',...pt,.045,.06,.025,0x555d4f,angle);}
  }
  // Small joints/brackets rather than new apertures or invented extra doors.
  for(let xx=.45;xx<L;xx+=1.10)beam(at(xx/L,eave-.11,.26),at(xx/L,eave-.11,.40),.025,.035,0x969184);done++;
 }if(done)counts.refinedExteriors=(counts.refinedExteriors||0)+1;}
 return{facade};
}
