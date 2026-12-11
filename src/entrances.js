import {cutIndex} from './cut-index.js';
import {projectSegment} from './street-surfaces.js';

const clamp=t=>Math.max(0,Math.min(1,t));
function contains(x,z,ring){
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }
 return inside;
}

export function createEntrances({quad,box,world,RAPIER,counts},ground,structures,roads,protectedPoint){
 const records=[],entries=[],roadSegments=roads.filter(r=>!r.bridge&&!['track','path','footway'].includes(r.kind))
  .flatMap(r=>r.points.slice(1).map(([x,,z],i)=>({a:[r.points[i][0],r.points[i][2]],b:[x,z],half:r.width/2})));
 const occupied=(x,z)=>structures.some(h=>Math.hypot(x-h.x,z-h.z)<40&&contains(x,z,h.ring));
 const pavement=(x,z)=>roadSegments.some(({a,b,half})=>Math.abs(a[0]-x)<7&&Math.abs(a[1]-z)<7&&projectSegment(x,z,a,b).d<half);
 const frame=(x,z,angle)=>(u,v,y=0)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,y,z-Math.sin(angle)*u+Math.cos(angle)*v];
 const surface=(p,u,v)=>{const [x,,z]=p(u,v);return ground(x,z);};
 const clear=(p,u,v)=>{const [x,,z]=p(u,v);return !occupied(x,z)&&!protectedPoint(x,z);};
 const clearance=(x,z,width,angle)=>Math.max(...[-.47,0,.47].flatMap(a=>[.07,.27,.46].map(v=>surface(frame(x,z,angle),a*width,v))));
 function doorLevel(x,y,z,w,angle){return Math.max(y,clearance(x,z,w,angle)+.075);}
 function windowLevel(x,y,z,w,h,angle,eave){
  const wanted=Math.max(y,clearance(x,z,w,angle)+h/2+.24);
  return wanted>y&&wanted+h/2>eave-.12?null:wanted;
 }
 function register(x,y,z,w,angle,id){
  if(records.some(e=>Math.hypot(e.x-x,e.z-z)<.29))return;
  records.push({x,y,z,w,angle,id});
 }
 function build(){
  for(const e of records){
   const {x,y,z,w,angle}=e,p=frame(x,z,angle),W=w/2+.12;
   if(![-.44,0,.44].every(k=>clear(p,k*w,.16)))continue;
   const land=Math.max(Math.abs(y-surface(p,0,.50)),.06);
   const length=Math.min(w>1.8?2.45:2.05,.72+land*(w>1.8?2.8:2.1));
   const clearLength=[length,length*.78,.55].find(d=>[-.65,0,.65].every(k=>{
    const [x,,z]=p(k*W,d);return clear(p,k*W,d)&&(d<=.55||!pavement(x,z));
   }))??.45;
   const start=-.22,landing=Math.min(.35,clearLength*.46),endLeft=surface(p,-W,clearLength)+.014,endRight=surface(p,W,clearLength)+.014;
   const delta=y-(endLeft+endRight)/2;
   const steps=w<1.8&&clearLength>=.70&&Math.abs(delta)>.26?Math.min(6,Math.ceil(Math.abs(delta)/.17)):0;
   const cut=Math.abs(delta)>.13||surface(p,0,.15)>y+.027||Math.abs(x)>440||z>350||z<-445;
   const approach={...e,W,start,length:clearLength,cut,stepCount:steps,end:(endLeft+endRight)/2};
   const endAt=u=>endLeft+(endRight-endLeft)*(u+W)/(W*2);
   const bend=steps?clearLength-.16:landing;
   const top=(u,v)=>{
    if(v<=landing)return y;
    if(steps&&v<bend)return y-delta*Math.min(steps,1+Math.floor((v-landing)/(bend-landing)*steps))/steps;
    const level=steps?y-delta:y,t=clamp((v-bend)/(clearLength-bend));
    return level+(endAt(u)-level)*t;
   };
   const nx=Math.sin(angle),nz=Math.cos(angle);
   const span=[[-W,start],[W,start],[W,clearLength],[-W,clearLength]];
   approach.ring=span.map(([u,v])=>{const [x,,z]=p(u,v);return[x,z];});
   approach.height=top;approach.local=(xx,zz)=>[(xx-x)*nz-(zz-z)*nx,(xx-x)*nx+(zz-z)*nz];
   entries.push(approach);
   const base=p(0,.01,y-.027);
   box('ashlar',...base,w+.20,.054,.21,0xc0b29b,angle);
   if(!cut)continue;
   const spans=[start,landing];
   for(let j=1;j<=steps;j++)spans.push(landing+(bend-landing)*j/steps);
   spans.push(clearLength);
   function emit(key,points,col,solid){
    quad(key,...points,col,points.map(([x,y,z])=>[(x+z)/2.8,y+(x-z)/2.8]));
    if(solid)world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(points.flat()),new Uint32Array([0,3,1,1,3,2])));
   }
   for(let i=1;i<spans.length;i++){
    const a=spans[i-1],b=spans[i],flat=steps&&a>=landing&&b<=bend,ai=flat?a+.0001:a,bi=flat?ai:b;
    const topAt=(u,v,d)=>p(u,v,top(u,d));
    emit(i===1?'ashlar':'broomConcrete',[topAt(-W,a,ai),topAt(W,a,ai),topAt(W,b,bi),topAt(-W,b,bi)],i===1?0xc2b7a3:0xbdb6a5,true);
    if(flat&&Math.abs(top(0,a-.0001)-top(0,ai))>.015){
     emit('ashlar',[topAt(-W,a,a-.0001),topAt(W,a,a-.0001),topAt(W,a,ai),topAt(-W,a,ai)],0xa9a08e,true);
    }
    for(const u of [-W,W]){
     const aa=topAt(u,a,ai),bb=topAt(u,b,bi),bankA=surface(p,u,a),bankB=surface(p,u,b);
     emit('fieldstone',[p(u,a,bankA-.05),p(u,b,bankB-.05),bb,aa],0xafa38a,Math.abs(bankA-aa[1])+Math.abs(bankB-bb[1])>.27);
    }
   }
  }
  counts.entrances=entries.length;
  const cuts=entries.filter(e=>e.cut);
  const recent=new Map(cuts.map(e=>[e.ring,e]));
  const indexed=cutIndex(cuts.map(e=>e.ring));
  const candidates=points=>indexed(points).map(r=>recent.get(r));
  function height(x,z){
   const point=[[x,0,z]];
   for(const e of candidates(point)){
    const [u,v]=e.local(x,z);
    if(Math.abs(u)<=e.W&&v>=e.start&&v<=e.length)return e.height(u,v);
   }
   return ground(x,z);
  }
  return{candidates,ground:height,
   report:entries.map(({x,y,z,id,angle,w,end,stepCount,cut})=>({id,x,y,z,angle,w,end,stepCount,cut,thresholdGap:clearance(x,z,w,angle)-y}))};
 }
 return{register,build,doorLevel,windowLevel,openSide:(x,z,a)=>clear(frame(x,z,a),0,.22)};
}
