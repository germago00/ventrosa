import {groundPatch} from './ground-patch.js';
import {valleSections,valleWidths} from './valle-survey.js';

const start=-23,end=152;
export function vallePaving(points,ground,emit,detailCell){
 const sections=valleSections(points);
 const tilesUV=(p,a,b)=>{
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
  return [(a.distance+((p[0]-a.x)*dx+(p[2]-a.z)*dz)/length)/2.65,((p[0]-a.x)*dz-(p[2]-a.z)*dx)/length/2.65];
 };
 let count=0;
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i],x=(a.x+b.x)/2;
  if(x<start||x>end)continue;
  count++;
  const edge=p=>1.70+Math.max(0,1-Math.abs(p.x+17)/8)*.62;
  const offset=(p,d)=>[p.x+p.nx*d,p.z+p.nz*d];
  const strip=(key,a0,a1,b0,b1,tint,lift)=>{
   const ring=[offset(a,a0),offset(b,b0),offset(b,b1),offset(a,a1)];
   for(const t of groundPatch(ring,ground,lift,detailCell)){
    const points=[t[0],t[2],t[1]];
    emit(key,points,tint,points.map(p=>key==='valleSetts'?tilesUV(p,a,b):[p[0]/2.55,p[2]/2.55]));
   }
  };
  const aw=edge(a),bw=edge(b),[al,ar]=valleWidths(a.x),[bl,br]=valleWidths(b.x);
  strip('valleSetts',-aw,aw,-bw,bw,0xe8e3d3,.058);
  strip('ashlar',aw,aw+.12,bw,bw+.12,0xcac1ab,.065);
  strip('ashlar',-aw-.12,-aw,-bw-.12,-bw,0xcac1ab,.065);
  if(al>aw+.121&&bl>bw+.121)strip('plazaCobble',aw+.12,al,bw+.12,bl,0xcbbfa6,.041);
  if(ar>aw+.121&&br>bw+.121)strip('plazaCobble',-ar,-aw-.12,-br,-bw-.12,0xd3c5a9,.041);
  if(i%13===0&&x>2&&x<145)strip('ashlar',aw+.17,Math.min(al,aw+.30),bw+.17,Math.min(bl,bw+.30),0xaba18e,.049);
 }
 return count;
}

export function isVallePaving(a,b){
 const x=(a[0]+b[0])/2;
 return x>=start&&x<=end;
}
