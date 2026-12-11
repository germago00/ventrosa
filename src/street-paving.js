import {groundPatch} from './ground-patch.js';
import {valleSections} from './valle-survey.js';
import {surveyedSurface} from './street-survey.js';

const details={
 serna:{surface:'asphalt',tone:0x626562,edge:'plazaCobble',edgeTone:0xc2b59a},
 ando:{surface:'asphalt',tone:0x626661,edge:'broomConcrete',edgeTone:0xc5c1b2},
 andoLane:{surface:'fieldstone',tone:0x999081,joint:'cobble',seam:.078,edge:'broomConcrete',edgeTone:0xc7bdab},
 rio:{surface:'plazaCobble',tone:0xbdb9a4,edge:'fieldstone',edgeTone:0xbab5a5},
 rioUpper:{surface:'broomConcrete',tone:0xcecbbd,edge:'plazaCobble',edgeTone:0xc2b597},
 llano:{surface:'setts',tone:0xcfcdc3,edge:'broomConcrete',edgeTone:0xc3b9a7},
 placita:{surface:'asphalt',tone:0x626662,edge:'broomConcrete',edgeTone:0xc4bcad},
 fuentevilla:{surface:'broomConcrete',tone:0xc4c0af,joint:'ashlar',seam:.056,edge:'plazaCobble',edgeTone:0xbbaf96},
 tentetieso:{surface:'tentetiesoConcrete',tone:0xd9d3c4,joint:'broomConcrete',seam:.075,edge:'plazaCobble',edgeTone:0xafaa8d},
};

export function paintSurveyedStreet(road,ground,coveredByRiver,emit,detailCell){
 const samples=valleSections(road.points);
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1],b=samples[i],x=(a.x+b.x)/2,z=(a.z+b.z)/2;
  const plan=surveyedSurface(road,x,z);
  if(!plan||coveredByRiver(x,z))continue;
  const {surface,tone,joint,seam,edge,edgeTone}=details[plan.finish];
  const half=plan.width/2,point=(p,n)=>[p.x+p.nx*n,p.z+p.nz*n];
  const strip=(key,left,right,tint,height)=>{
   const ring=[point(a,left),point(b,left),point(b,right),point(a,right)];
   const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
   for(const [p,q,r] of groundPatch(ring,ground,height,detailCell)){
    const tri=[p,r,q];
    emit(key,tri,tint,tri.map(p=>{
     const px=p[0]-a.x,pz=p[2]-a.z;
     return [(a.distance+(px*dx+pz*dz)/length)/2.8,(px*dz-pz*dx)/length/2.8];
    }));
   }
  };
  if(seam){
   strip(surface,-half,-seam,tone,.048);
   strip(surface,seam,half,tone,.048);
   strip(joint,-seam,seam,0xa69e8c,.040);
  }else strip(surface,-half,half,tone,.048);
  const margin=plan.finish==='andoLane'?.19:plan.finish==='rio'?.31:.23;
  strip(edge,-half-margin,-half,edgeTone,.045);
  strip(edge,half,half+margin,edgeTone,.045);
 }
}
