// Footprints read against the 2023 orthophoto. Uneven historic roof heights
// and inferred chimney positions are visual estimates.
export const VILLAGE_ROOFS={
 917947:{shape:'hip',cover:'clay'},924421:{shape:'hip',cover:'clay'},923935:{shape:'hip',cover:'clay'},
 923439:{shape:'hip',cover:'clay'},923425:{shape:'hip',cover:'clay'},923437:{shape:'gable',cover:'clay',chimney:.19},
 924419:{shape:'gable',cover:'clay'},924409:{shape:'gable',cover:'clay',chimney:.73},
 923429:{shape:'gable',cover:'clay',chimney:.27},923442:{shape:'gable',cover:'clay',chimney:.77},
 923926:{shape:'shed',cover:'metal'},922959:{shape:'gable',cover:'metal'},
 923925:{shape:'gable',cover:'clay'},923914:{shape:'gable',cover:'clay'},923921:{shape:'gable',cover:'clay'},
 922954:{shape:'gable',cover:'clay',chimney:.32},924420:{shape:'gable',cover:'clay'},922949:{shape:'gable',cover:'clay'}
};
const TILES=[0xba906f,0xb6a48a,0xc0a283,0xbb9880,0xaea08a];

export function surveyedRoof(house,axis,normal,eave,rise){
 const spec=VILLAGE_ROOFS[house.id];
 if(!spec)return null;
 const ring=house.ring;
 const dot=(p,d)=>p[0]*d[0]+p[1]*d[1],u=ring.map(p=>dot(p,axis)),v=ring.map(p=>dot(p,normal));
 const minU=Math.min(...u),maxU=Math.max(...u),minV=Math.min(...v),maxV=Math.max(...v),center=(minV+maxV)/2;
 const hip=spec.shape==='hip',shed=spec.shape==='shed',inset=Math.min((maxU-minU)*.30,(maxV-minV)*.44);
 const point=(a,b)=>[axis[0]*a+normal[0]*b,axis[1]*a+normal[1]*b];
 const ridge=[point(minU+inset,center),point(maxU-inset,center)];
 const height=p=>eave+(shed?.45*(dot(p,normal)-minV)/Math.max(.1,maxV-minV):hip?0:rise*Math.max(0,1-Math.abs(dot(p,normal)-center)/Math.max(.01,(maxV-minV)/2)));
 const faces=hip?ring.flatMap((p,i)=>{
  const next=ring[(i+1)%ring.length],mid=(u[i]+u[(i+1)%ring.length])/2,end=mid<(minU+maxU)*.5?0:1;
  const make=(xy,y)=>[xy[0],y,xy[1]];
  const a=make(p,eave),b=make(next,eave),r0=make(ridge[0],eave+rise*.78),r1=make(ridge[1],eave+rise*.78);
  const two=Math.abs(u[(i+1)%ring.length]-u[i])>(maxU-minU)*.65;
  if(!two)return [[a,b,end?r1:r0]];
  return u[i]<u[(i+1)%ring.length]?[[a,b,r1],[a,r1,r0]]:[[a,b,r0],[a,r0,r1]];
 }):null;
 return{height,faces,cover:spec.cover,shape:spec.shape,tint:spec.cover==='metal'?0xafb1a6:TILES[house.id%TILES.length]};
}
