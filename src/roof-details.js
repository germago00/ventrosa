import {VILLAGE_ROOFS} from './village-roofs.js';
import {ROUTE_FACADES} from './route-facades.js';
import {VALLE_FACADES} from './valle-facades.js';
// Detail meshes follow the eaves and ridges provided by the roof builder.
export function createRoofDetails({quad,beam,box,counts},structures){
 const report={houses:[],ridgeCaps:0,eaveTiles:0,partyFlashings:0,chimneys:0};counts.roofFinish25=report;
 function inside(x,z,r){let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
 function facade(h,roofY,eave){
  if(h.noRoof||VILLAGE_ROOFS[h.id]?.cover==='metal'||h.reference?.type==='lavadero'||h.reference?.type?.startsWith('bar-')||(!h.reference&&!ROUTE_FACADES[h.id]&&!VALLE_FACADES[h.id]&&!h.photoCalibrated&&!VILLAGE_ROOFS[h.id]))return;
  const ring=h.ring;let axis=[1,0],longest=0;
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L>longest){longest=L;axis=[(b[0]-a[0])/L,(b[1]-a[1])/L];}}
  if(h.photoCalibrated){const a=ring[0],b=ring[1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);axis=[(b[0]-a[0])/L,(b[1]-a[1])/L];}
  if(h.reference?.address?.startsWith('Casa la Cal')){const f=h.reference.front,L=Math.hypot(...f);axis=[f[1]/L,-f[0]/L];}
  const normal=[-axis[1],axis[0]],values=ring.map(p=>p[0]*normal[0]+p[1]*normal[1]),middle=(Math.min(...values)+Math.max(...values))/2,ends=[];
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],va=values[i]-middle,vb=values[(i+1)%ring.length]-middle;if(va*vb<=0&&Math.abs(va-vb)>.0001){const t=va/(va-vb);ends.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}
  ends.sort((a,b)=>(a[0]-b[0])*axis[0]+(a[1]-b[1])*axis[1]);
  if(ends.length>=2){const a=ends[0],b=ends.at(-1),L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/.37);if(roofY(a)>eave+.08)for(let i=0;i<n;i++){
   const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],start=p(i/n),end=p((i+.95)/n),tone=[0xba9477,0xc5a186,0xae8c72,0xc0a18a][(i+h.id)%4];
   const at=(v,angle)=>[v[0]+normal[0]*Math.cos(angle)*.17,roofY(v)+.07+Math.sin(angle)*.10,v[1]+normal[1]*Math.cos(angle)*.17];
   for(let k=0;k<5;k++)quad('roofTile',at(start,k*Math.PI/5),at(end,k*Math.PI/5),at(end,(k+1)*Math.PI/5),at(start,(k+1)*Math.PI/5),tone);report.ridgeCaps++;
  }}
  const chimney=VILLAGE_ROOFS[h.id]?.chimney;
  if(chimney!==undefined&&ends.length>=2){
   const a=ends[0],b=ends.at(-1),x=a[0]+(b[0]-a[0])*chimney+.48*normal[0],z=a[1]+(b[1]-a[1])*chimney+.48*normal[1];
   if(inside(x,z,ring)){
    const y=roofY([x,z]),angle=Math.atan2(-axis[1],axis[0]),height=.73+(h.id%3)*.10;
    box('ashlar',x,y+height/2-.16,z,.57,height+.32,.53,0xb6a28b,angle);
    box('plain',x,y+height+.065,z,.70,.13,.66,0x64584d,angle);
    counts.chimneys++;report.chimneys++;
   }
  }
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<1.3)continue;
   let nx=-dz/L,nz=dx/L;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(inside(mx+nx*.08,mz+nz*.08,ring)){nx=-nx;nz=-nz;}
   const neighbour=structures.find(v=>v.id!==h.id&&inside(mx+nx*.35,mz+nz*.35,v.ring));
   if(neighbour){if(neighbour.base+neighbour.height>eave+.40){beam([a[0],roofY(a)+.12,a[1]],[b[0],roofY(b)+.12,b[1]],.055,.11,0x7c7f70);report.partyFlashings++;}continue;}
   const n=Math.ceil(L/.31);for(let j=0;j<n;j++){
    const t=(j+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t,point=(u,v)=>{const xx=x+dx/L*u+nx*v,zz=z+dz/L*u+nz*v;return[xx,roofY([xx,zz])+.072,zz];};
    const tone=[0xc1a38b,0xb39a86,0xc6b19b][(j+h.id)%3];quad('roofTile',point(-.125,-.19),point(.125,-.19),point(.125,.15),point(-.125,.15),tone);report.eaveTiles++;
   }
  }
  report.houses.push(h.id);
 }
 return{facade};
}
