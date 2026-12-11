import * as THREE from 'three';
const ease=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
export function createBarSeating({world,local,floor,angle}){
 let phase='idle',seat=null,path=[],index=0,time=0,blend=0,from=null,fromBlend=0,lastHeading=0,exitSide=1;
 const facing=s=>angle+s.heading,frontOffset=s=>s.kind==='stool'?.27:.36;
 const point=(s,d=0,side=0)=>world(s.x+Math.sin(s.heading)*d+Math.cos(s.heading)*side,0,s.z+Math.cos(s.heading)*d-Math.sin(s.heading)*side);
 function begin(s,p,heading){
  if(phase!=='idle')return;seat=s;const q=local(p),dx=q.x-s.x,dz=q.z-s.z;
  exitSide=dx*Math.cos(s.heading)-dz*Math.sin(s.heading)<0?-1:1;path=[];
  if(s.kind==='chair'&&dx*Math.sin(s.heading)+dz*Math.cos(s.heading)<.16)path.push(point(s,frontOffset(s),exitSide*.60));
  path.push(point(s,frontOffset(s)));index=0;time=blend=0;lastHeading=heading;phase='approach';
 }
 function stepOut(p){from={x:p.x,z:p.z};time=0;blend=0;phase='stepOut';}
 function stand(p){
  if(phase==='idle'||phase==='rise'||phase==='stepOut')return;
  if(phase==='approach'||phase==='turn'){const q=point(seat);if(Math.hypot(p.x-q.x,p.z-q.z)>.66)cancel();else stepOut(p);return;}
  from={x:p.x,z:p.z};fromBlend=blend;time=0;phase='rise';
 }
 function cancel(){phase='idle';seat=null;path=[];blend=time=0;}
 function motion(dt,p,heading,active){
  if(phase==='idle')return null;const step=active?dt:0;time+=step;let target={x:p.x,z:p.z},desired=facing(seat);
  if(phase==='approach'){
   const q=path[index],dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz);
   if(L<.025){index++;if(index>=path.length){phase='turn';time=0;from={x:p.x,z:p.z,heading};}}
   else{const d=Math.min(L,step*1.05);target={x:p.x+dx/L*d,z:p.z+dz/L*d};if(L>.25)desired=Math.atan2(dx,dz);}
   if(time>5)stand(p);
  }
  else if(phase==='turn'){const t=ease(time/.32);desired=from.heading+(THREE.MathUtils.euclideanModulo(facing(seat)-from.heading+Math.PI,Math.PI*2)-Math.PI)*t;if(time>=.32){phase='lower';time=0;from={x:p.x,z:p.z};}}
  else if(phase==='lower'){blend=ease(time/(seat.kind==='stool'?.92:1.02));const q=point(seat);target={x:THREE.MathUtils.lerp(from.x,q.x,blend),z:THREE.MathUtils.lerp(from.z,q.z,blend)};if(blend>=1){phase='seated';time=0;}}
  else if(phase==='seated'){target=point(seat);blend=1;}
  else if(phase==='rise'){
   const t=ease(time/(seat.kind==='stool'?.82:.90)),q=point(seat,frontOffset(seat));blend=fromBlend*(1-t);
   target={x:THREE.MathUtils.lerp(from.x,q.x,t),z:THREE.MathUtils.lerp(from.z,q.z,t)};
   if(t>=1&&Math.hypot(p.x-q.x,p.z-q.z)<.06)stepOut(p);
  }
  else if(phase==='stepOut'){
   // Keep this seat passable until the capsule is entirely outside it.
   const q=point(seat,.10,exitSide*.70),dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz),d=Math.min(L,step*.95);
   if(L>.001)target={x:p.x+dx/L*d,z:p.z+dz/L*d};
   if(L<.025){const h=desired;cancel();return{x:target.x,y:floor,z:target.z,heading:h};}
  }
  const delta=THREE.MathUtils.euclideanModulo(desired-heading+Math.PI,Math.PI*2)-Math.PI;lastHeading=heading+delta*Math.min(1,step*10);
  return{x:target.x,y:floor,z:target.z,heading:lastHeading};
 }
 function pose(){if(!seat||phase==='approach'||phase==='turn'||phase==='stepOut')return null;return{mode:'sit',seat:{blend,hip:seat.top+.13,footHeight:seat.kind==='stool'?.415:.10,footForward:seat.kind==='stool'?.38:.44,lean:.04+Math.sin(blend*Math.PI)*.30,handRest:seat.kind==='stool'?'counter':seat.id==='rear-table'?'table':'lap',handHeight:seat.id==='rear-table'?.83:1.23}};}
 return{begin,stand,cancel,motion,pose,busy:()=>phase!=='idle',settled:()=>phase==='seated',seat:()=>seat,blend:()=>blend,focus:()=>seat?THREE.MathUtils.lerp(1.48,seat.top+.69,blend):1.48,phase:()=>phase};
}
