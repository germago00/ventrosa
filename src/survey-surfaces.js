import {groundPatch} from './ground-patch.js';

// Material corrections observed in Edge on 27 November 2026.
// The source calls this part of Llano Calle Ando. All axes/heights stay fixed.
export function isLlanoPaving(road,a,b){
 const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
 return road.name==='Calle Ando'&&x>108&&x<139&&z>-126&&z<-84;
}
export function municipalJoints(ring,ground){
 const out=[];
 for(const axis of [0,1]){
  const other=1-axis,min=Math.min(...ring.map(p=>p[axis])),max=Math.max(...ring.map(p=>p[axis]));
  for(let u=Math.ceil(min/3.1)*3.1;u<max;u+=3.1){
   const crossings=[];
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    if((a[axis]>u)===(b[axis]>u))continue;
    crossings.push(a[other]+(b[other]-a[other])*(u-a[axis])/(b[axis]-a[axis]));
   }
   crossings.sort((a,b)=>a-b);
   for(let j=0;j+1<crossings.length;j+=2){
    const p=(v,d)=>axis===0?[u+d,v]:[v,u+d],a=crossings[j]+.025,b=crossings[j+1]-.025;
    if(b-a>.05)out.push(...groundPatch([p(a,-.009),p(b,-.009),p(b,.009),p(a,.009)],ground,.077));
   }
  }
 }
 return out;
}
