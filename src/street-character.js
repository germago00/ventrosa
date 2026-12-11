import * as THREE from 'three';
import {projectSegment} from './street-surfaces.js';

const PROTECTED=new Set([922955,917936,922947,923435,923923]);
const PLACES=[[-69,92],[-15,143],[-26,-22],[34,-84],[83,-127],[120,-74],[141,-160],[174,5]];
const WAYMARKS=[
 {house:922955,name:'CASA LA CAL',near:[-8,138]},
 {house:922947,name:'CALLE REVILLA',near:[-12,128]},
 {house:924424,name:'CALLE DEL RÍO',near:[0,-22]},
 {house:923925,name:'CALLE FUENTEVILLA',near:[142,-156]},
 {house:923435,name:'CALLE DEL FRONTÓN',near:[81,-93]}
];
const PATH_SIGNS=[
 {at:[-104.78,111.11],toward:[-110,119],lines:['GR 93.1','Viniegra de Abajo']},
 {at:[-4.45,-17.1],toward:[4,-13.2],lines:['Torre del reloj','Senda peatonal']}
];
function inside(x,z,ring){
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;
 }
 return hit;
}

export function createStreetCharacter({quad,box,beam,plane,materials,makeMat,counts,nearOnly},ground,structures,roads){
 const busy=new Set(),details={partyWalls:0,eaves:0,portals:0,waymarks:0};
 counts.streetCharacter=details;
 const frontSegments=roads.filter(r=>!['track','path','footway'].includes(r.kind)).flatMap(road=>road.points.slice(1).map((b,i)=>{
  const a=road.points[i];return [[a[0],a[2]],[b[0],b[2]],road.width];
 }));
 function panel(lines,kind){
  const key='streetLabel-'+lines.join('-');
  if(materials[key])return key;
  const c=document.createElement('canvas');c.width=512;c.height=192;
  const q=c.getContext('2d');q.fillStyle=kind==='trail'?'#d0b988':'#294659';q.fillRect(0,0,512,192);
  q.lineWidth=7;q.strokeStyle=kind==='trail'?'#674e33':'#e8e4cd';q.strokeRect(8,8,496,176);
  q.fillStyle=kind==='trail'?'#3a352b':'#f1ead5';q.textAlign='center';q.textBaseline='middle';
  lines.forEach((value,i)=>{q.font=(i?'38px':'bold 51px')+' Georgia';q.fillText(value,256,lines.length===1?101:62+69*i,464);});
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;materials[key]=makeMat({map:texture});
  return key;
 }
 const edges=house=>house.ring.flatMap((a,i)=>{
  const b=house.ring[(i+1)%house.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
  if(L<2.6)return [];
  let nx=-dz/L,nz=dx/L;
  const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
  if(inside(mx+nx*.12,mz+nz*.12,house.ring)){nx=-nx;nz=-nz;}
  const at=(u,y,v=.012)=>[a[0]+dx*u+nx*v,y,a[1]+dz*u+nz*v];
  return [{at,L,nx,nz,mx,mz,angle:Math.atan2(nx,nz)}];
 });
 function facade(house,eave){
  const sign=WAYMARKS.find(mark=>mark.house===house.id);
  if(sign){
   const facing=sign.name==='CASA LA CAL'||sign.name==='CALLE REVILLA'?house.reference?.front:null;
   const candidate=edges(house).filter(e=>!facing||e.nx*facing[0]+e.nz*facing[1]>.6)
    .sort((a,b)=>Math.hypot(a.mx-sign.near[0],a.mz-sign.near[1])-Math.hypot(b.mx-sign.near[0],b.mz-sign.near[1]))[0];
   if(candidate){
    const base=ground(candidate.mx+candidate.nx*.4,candidate.mz+candidate.nz*.4);
    const point=candidate.at(.15,Math.min(eave-.35,base+2.55),.28);
    plane(panel([sign.name],'ceramic'),...point,.72,.24,candidate.angle);
    details.waymarks++;
   }
  }
  if(PROTECTED.has(house.id)||house.reference?.type?.startsWith('bar-')||house.special||house.noRoof||
   !PLACES.some(([x,z])=>Math.hypot(x-house.x,z-house.z)<23))return;
  nearOnly(()=>{
   const candidates=structures.filter(other=>other!==house&&Math.hypot(house.x-other.x,house.z-other.z)<25);
   for(const e of edges(house)){
    const neighbours=[.19,.47,.77].map(t=>candidates.find(other=>{
     const [x,,z]=e.at(t,0,.24);return inside(x,z,other.ring);
    }));
    const neighbor=neighbours[1]||neighbours[0]||neighbours[2];
    if(neighbor){
     const height=neighbor.base+neighbor.height;
     if(eave<height+.68)continue;
     const shade=house.id%2?0xa9a08c:0xb6ab95;
     for(let k=0;k<3;k++){
      if(neighbours[k]!==neighbor)continue;
      const a=k/3+.012,b=(k+1)/3-.012,y=height+.12,top=eave-.09;
      quad('localRubble',e.at(a,y,.034),e.at(b,y,.034),e.at(b,top,.034),e.at(a,top,.034),shade,[[0,0],[e.L/7,0],[e.L/7,(top-y)/2.4],[0,(top-y)/2.4]]);
      beam(e.at(a,y,.102),e.at(b,y,.102),.075,.14,0x6a6e62);
      details.partyWalls++;
     }
    }else if(!house.reference){
     const d=frontSegments.some(([a,b,w])=>projectSegment(e.mx,e.mz,a,b).d < w+3);
     if(!d)continue;
     beam(e.at(.035,eave-.07,.165),e.at(.965,eave-.07,.165),.074,.095,0x625e50);
     const u=house.id%2?.055:.945,base=ground(e.mx+e.nx*.25,e.mz+e.nz*.25);
     if(eave>base+1.6){
      beam(e.at(u,eave-.12,.17),e.at(u,eave-.39,.075),.056,.058,0x65665a);
      beam(e.at(u,eave-.39,.075),e.at(u,base+.14,.075),.056,.058,0x65665a);
     }
     for(let d=.42;d<e.L-.27;d+=.76)beam(e.at(d/e.L,eave-.16,.045),e.at(d/e.L,eave-.16,.22),.056,.066,0x746347,'carpentry');
     details.eaves++;
    }
   }
  });
 }
 function portal(house,x,y,z,w,angle){
  if(!house||PROTECTED.has(house.id)||house.special||house.reference?.type?.startsWith('bar-')||w<.62)return;
  const key=[house.id,x.toFixed(2),z.toFixed(2)].join(':');
  if(busy.has(key))return;
  busy.add(key);
  const c=Math.cos(angle),s=Math.sin(angle),p=(u,h,d)=>[x+c*u+s*d,y+h,z-s*u+c*d];
  const wide=Math.min(w,2.4),groundAt=(u,d)=>{const a=p(u,0,d);return ground(a[0],a[2]);};
  if(Math.abs(y-groundAt(0,.27))>.50)return;
  for(const side of [-1,1]){
   const u=side*(wide*.5+.082);
   const tone=house.id%3===0?0xb5a180:0xb9ac94;
   box('ashlar',...p(u,.31,.095),.135,.61,.20,tone,angle);
   quad('plain',p(u-side*.07,.04,.160),p(u+side*.009,.04,.193),p(u+side*.009,.78,.193),p(u-side*.07,.78,.160),0x6e6252);
   if(w>1.17){
    for(const dy of [.31,.59])box('plain',...p(u+side*.16,dy,.115),.04,.105,.07,0x686b5c,angle);
   }
  }
  const a=p(-wide*.5,0,.11),b=p(wide*.5,0,.11),c1=p(wide*.5,0,.33),d=p(-wide*.5,0,.33);
  for(const q of [a,b,c1,d])q[1]=Math.max(y+.019,ground(q[0],q[2])+.047);
  if(Math.max(a[1],b[1],c1[1],d[1])-y<.22)quad('ashlar',a,b,c1,d,house.id%2?0xada18d:0xb6aa94);
  details.portals++;
 }
 function signs(){
  for(const {at:[x,z],toward:[tx,tz],lines} of PATH_SIGNS){
   if(structures.some(h=>inside(x,z,h.ring)))continue;
   const a=Math.atan2(tx-x,tz-z)+Math.PI/2,y=ground(x,z);
   box('carpentry',x,y+.63,z,.095,1.26,.105,0x837056,a);
   box('carpentry',x,y+1.17,z,.79,.29,.085,0x9b865e,a);
   for(const sign of [-1,1])plane(panel(lines,'trail'),x+Math.sin(a)*sign*.049,y+1.17,z+Math.cos(a)*sign*.049,.76,.275,a+(sign<0?Math.PI:0));
   details.waymarks++;
  }
 }
 return{facade,portal,signs};
}
