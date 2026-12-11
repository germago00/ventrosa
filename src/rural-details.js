import {solidFence} from './fence-collision.js';
import {groundPatch} from './ground-patch.js';
import {joinedPath,projectSegment} from './street-surfaces.js';
import {surfaceTexture} from './surface-materials.js';

// Authoring coordinates in the existing local metre frame. These additions do
// not transform a house or street. Grotto/path dimensions are visual estimates.
export const ARCOVE={root:[5.6,-21.2],normal:[-.8,-.6],width:6.4};
export const CLOCK_LINK=[[-5.8,-16.8],[-2,-18.5],[4,-13.2],[10.5,-6]];
export const LLANO3={address:'Calle Llano 3',reference:'2574103WM1627S',x:113.90,z:-75.99};
export const CULTIVATION=[
 {id:'llano3',name:'Huertos frente a Llano 3',ring:[[94,-80],[102,-76],[96,-62],[84,-65],[87,-73]],rows:7},
 {id:'lavadero-river',name:'Huerto entre lavadero y río',ring:[[-48.8,145.5],[-40.2,140.8],[-35.9,147.2],[-41.5,155.4],[-44.3,154]],rows:7}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
function inside(x,z,ring){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function ccw(ring){const a=ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1];},0);return a<0?ring.slice().reverse():ring;}
export function makeRuralState(original,mapData){
 const trail=mapData.roads.find(r=>r.id==='way/447732011'),continuation=trail?trail.points.filter((p,i)=>i>=32&&(i%4===0||i===trail.points.length-1)).map(p=>[p[0],p[2]]):[];
 const path=[...CLOCK_LINK,...continuation,[12.8,35.8],[11.5,39.3],[9.04,39.3]],raw=path.map(p=>original(...p)),heights=raw.map((y,i)=>i===0||i===raw.length-1?y:(raw[i-1]+y*2+raw[i+1])/4);
 // Bound local gradients, preserving the two endpoints. This is a derived
 // walkable profile; OSM and MDT files are never rewritten.
 for(let pass=0;pass<3;pass++){
  for(let i=1;i<heights.length;i++){const rise=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])*.57;heights[i]=clamp(heights[i],heights[i-1]-rise,heights[i-1]+rise);}
  heights[heights.length-1]=raw.at(-1);
  for(let i=heights.length-2;i>0;i--){const rise=Math.hypot(path[i+1][0]-path[i][0],path[i+1][1]-path[i][1])*.57;heights[i]=clamp(heights[i],heights[i+1]-rise,heights[i+1]+rise);}
 }
 const sections=joinedPath(path,heights,.72),cuts=sections.slice(1).map((q,i)=>ccw([sections[i].left,sections[i].right,q.right,q.left].map(p=>[p[0],p[2]])));
 function nearest(x,z){if(x<-15||x>46||z<-23||z>42)return null;let best=null;for(let i=0;i<path.length-1;i++){const p=projectSegment(x,z,path[i],path[i+1]);if(!best||p.d<best.d)best={...p,y:mix(heights[i],heights[i+1],p.t)};}return best;}
 function ground(x,z){const old=original(x,z),p=nearest(x,z);if(!p||p.d>=1.55)return old;const t=clamp((p.d-.72)/.83,0,1),weight=1-t*t*(3-2*t);return mix(old,p.y,weight);}
 return{path,heights,sections,cuts,ground,originalGround:original,changed:(x,z)=>{const p=nearest(x,z);return !!p&&p.d<1.55;}};
}

export function createRuralDetails(h,ground,structures,mapData,state){
 const {box,quad,tri,beam,materials,makeMat,world,RAPIER,counts}=h;
 const record={cropPlots:[],plants:0,stoneOutlineSegments:0,clockAccessSteps:0};
 materials.plazaSetts=makeMat({map:surfaceTexture('cobble')});
 materials.plazaCobble25=makeMat({map:surfaceTexture('plazaCobble')});materials.soil25=makeMat({map:surfaceTexture('cultivatedSoil')});
 function patch(ring,key,tone,lift=.09,solid=false){
  for(const t of groundPatch(ring,ground,lift)){
   tri(key,...t,tone,t.map(p=>[p[0]/2,p[2]/2]));
   if(solid){const a=t[0],b=t[1],c=t[2],up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(t.flat()),new Uint32Array(up>=0?[0,1,2]:[0,2,1])));}
  }
 }
 function strip(a,b,width=.15,key='ashlar',tone=0xb6b4a2,lift=.115){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),nx=-dz/L*width/2,nz=dx/L*width/2;patch([[a[0]-nx,a[1]-nz],[b[0]-nx,b[1]-nz],[b[0]+nx,b[1]+nz],[a[0]+nx,a[1]+nz]],key,tone,lift);}
 function plaza(){
  const back=[[-2.8,130],[-4.9,135.05],[-7.9,143.12],[-10.5,147.55],[-12.6,153.16]],normal=[-.94,-.34],front=back.map(p=>[p[0]+normal[0]*6.25,p[1]+normal[1]*6.25]);
  const ring=[...back,...front.slice().reverse()];patch(ring,'plazaCobble25',0xe7e1c9,.085);
  const stoneColors=[0x8e8370,0x9c937e,0xada18d,0xb7aa94,0x8d786a,0xaba493,0x948c79];
  const random=(x,z,seed)=>{const a=Math.sin(x*11.87+z*79.17+seed*37.42)*4091.3603;return a-Math.floor(a);};
  const strips=back.flatMap((point,index)=>index?[[back[index-1],point],[front[index-1],front[index]],[point,front[index]]]:[[point,front[index]]]);
  function available(x,z,margin){
   return inside(x,z,ring)&&!structures.some(h=>Math.hypot(h.x-x,h.z-z)<18&&inside(x,z,h.ring))&&!strips.some(([a,b])=>projectSegment(x,z,a,b).d<margin);
  }
  for(let row=0,z=127.2;h.plazaPreview&&z<153.3;z+=.248,row++){
   for(let column=0,x=-19.2+(row%2)*.155;x<-2.4;x+=.31,column++){
    const cx=x+(random(row,column,1)-.5)*.084,cz=z+(random(row,column,2)-.5)*.056;
    if(!available(cx,cz,.27)||random(row,column,3)<.13)continue;
    const width=.091+random(row,column,4)*.038,height=.060+random(row,column,5)*.032,rotation=random(row,column,6)*.55,y=ground(cx,cz)+.104+random(row,column,7)*.016;
    const edge=[];
    for(let s=0;s<6;s++){
     const a=s*Math.PI/3+rotation,r=.81+random(row,column,s+10)*.24;
     edge.push([cx+Math.cos(a)*width*r,cz+Math.sin(a)*height*r]);
    }
    if(edge.some(([xx,zz])=>!available(xx,zz,.18)))continue;
    const tint=stoneColors[Math.floor(random(row,column,11)*stoneColors.length)];
    for(let s=0;s<6;s++){
     const a=edge[s],b=edge[(s+1)%6],va=[a[0],ground(...a)+.089,a[1]],vb=[b[0],ground(...b)+.089,b[1]],top=[cx,y,cz];
     tri('demoCobble',top,vb,va,tint,[[cx/2,cz/2],[b[0]/2,b[1]/2],[a[0]/2,a[1]/2]]);
    }
    record.plazaRelief=(record.plazaRelief||0)+1;
   }
  }
  counts.pavements25={plazaRing:ring,stoneBandWidth:.15,cropPlots:CULTIVATION.map(p=>p.id),heightProfileChanged:false};
  // Outer stone bands and shared divisions only: no painted parking symbols
  // or filled concrete rectangles inside each bay.
  for(let i=0;i<back.length;i++){strip(back[i],front[i]);record.stoneOutlineSegments++;if(i){strip(back[i-1],back[i]);strip(front[i-1],front[i]);record.stoneOutlineSegments+=2;}}
  for(let i=0;i<back.length-1;i++){
   const a=back[i],b=back[i+1];for(let j=0;j<5;j++){const t=.16+j*.15,p=[mix(a[0],b[0],t)+normal[0]*(2.4+(j%2)*1.7),mix(a[1],b[1],t)+normal[1]*(2.4+(j%2)*1.7)];patch([[p[0]-.20,p[1]-.09],[p[0]+.34,p[1]-.05],[p[0]+.1,p[1]+.21]],'grass',0x6b7952,.10);}
  }
  counts.plazaStoneOutlines={segments:record.stoneOutlineSegments,painted:false,raisedSlabs:false,individualStones:record.plazaRelief};
 }
 function leafPlant(x,z,index,crop='greens'){
  const y=ground(x,z)+.12,r=(crop==='beans'?.10:.14)+(index%3)*.018,tone=[0x58783d,0x718c48,0x789450,0x4c7040][index%4];
  for(let k=0;k<5;k++){const a=k*Math.PI*2/5,dx=Math.cos(a)*r,dz=Math.sin(a)*r,px=-Math.sin(a)*r*.58,pz=Math.cos(a)*r*.58;quad('plain',[x,y+.02,z],[x+dx+px,y+.05,z+dz+pz],[x+dx*.68,y+.22,z+dz*.68],[x+dx-px,y+.05,z+dz-pz],tone);}
  if(index%13===0){beam([x,y-.02,z],[x,y+.90,z],.025,.025,0x918264);for(const s of [-1,1])quad('plain',[x,y+.25,z],[x+s*.16,y+.42,z+.08],[x+s*.12,y+.63,z],[x,y+.58,z-.08],0x5b7840);box('plain',x+.09,y+.47,z,.07,.07,.07,0xa6643c);}
  if(crop==='beans'){
   const tip=[x+.10,y+.73,z];
   beam([x-.08,y+.03,z],tip,.013,.013,0x6a8245);
   for(const h of [.30,.48,.65])quad('plain',[x+.04,y+h,z],[x+.25,y+h+.09,z+.045],[x+.16,y+h+.145,z-.045],[x+.03,y+h+.09,z-.035],0x526d3e);
  }else if(crop==='chard'){
   for(const side of [-1,1]){beam([x,y+.035,z],[x+side*.095,y+.31,z+.03],.015,.014,0xa46751);quad('plain',[x,y+.09,z],[x+side*.21,y+.23,z+.09],[x+side*.11,y+.35,z],[x+side*.14,y+.25,z-.11],0x647343);}
  }else if(crop==='leeks'){
   for(let blade=0;blade<5;blade++){const a=blade*2.39,dx=Math.sin(a)*.13,dz=Math.cos(a)*.13;quad('plain',[x-.016,y,z],[x+.015,y,z],[x+dx,y+.33,z+dz],[x+dx-.012,y+.25,z+dz],0x77865a);}
  }
  record.plants++;
 }
 function crops(spec){
  const {ring}=spec,roads=mapData.roads.filter(r=>!['path','track','footway'].includes(r.kind));
  const free=(x,z,margin=.6)=>!structures.some(s=>inside(x,z,s.ring))&&!roads.some(r=>r.points.some((p,i)=>i&&projectSegment(x,z,[r.points[i-1][0],r.points[i-1][2]],[p[0],p[2]]).d<r.width/2+margin));
  patch(ring,'soil25',0xbcaa8a,.075);const minX=Math.min(...ring.map(p=>p[0])),maxX=Math.max(...ring.map(p=>p[0])),minZ=Math.min(...ring.map(p=>p[1])),maxZ=Math.max(...ring.map(p=>p[1]));let plants=0;
  for(let x=minX+.65,row=0;x<maxX-.2;x+=1.1,row++){
   let first=null,last=null;for(let z=minZ+.7;z<maxZ-.3;z+=.86){if(!inside(x,z,ring)||!free(x,z))continue;leafPlant(x,z,row+plants,spec.id==='lavadero-river'?(row%2?'chard':'beans'):(row%2?'leeks':'greens'));plants++;first??=[x,z];last=[x,z];}
   if(spec.id==='lavadero-river'&&first&&last&&last[1]-first[1]>2&&row%2===0){
    for(let z=first[1];z<=last[1];z+=1.35){
     const y=ground(x,z);
     beam([x-.20,y,z],[x+.07,y+1.35,z+.045],.026,.028,0xa18b69,'carpentry');
     beam([x+.25,y,z],[x+.07,y+1.35,z+.045],.024,.027,0x8b7b62,'carpentry');
    }
   }
   if(first&&last&&last[1]-first[1]>.8){strip(first,last,.13,'soil25',0x766e53,.084);for(const side of [-1,1])strip([first[0]+side*.22,first[1]],[last[0]+side*.22,last[1]],.20,'soil25',side<0?0xbdab8c:0xa89576,.09);}
  }
  // Stone boundary and a sparse wire fence, leaving the street side accessible.
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/1.8);
   for(let j=0;j<n;j++){const p=[mix(a[0],b[0],j/n),mix(a[1],b[1],j/n)],q=[mix(a[0],b[0],(j+1)/n),mix(a[1],b[1],(j+1)/n)],x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;if(!free(x,z,.2))continue;
    if(i===0&&j===1){
     const y0=ground(...p),y1=ground(...q),dx=(q[0]-p[0])*.65,dz=(q[1]-p[1])*.65;
     for(const [v,y] of [[p,y0],[q,y1]])box('ashlar',v[0],y+.36,v[1],.28,.72,.28,0xb4a68d,0,true);
     const turn=spec.id==='lavadero-river'?-.44:.38,tx=dx*Math.cos(turn)-dz*Math.sin(turn),tz=dx*Math.sin(turn)+dz*Math.cos(turn);
     const gateEnd=[p[0]+tx,ground(p[0]+tx,p[1]+tz),p[1]+tz];
     for(const hh of [.19,.76])beam([p[0],y0+hh,p[1]],[gateEnd[0],gateEnd[1]+hh,gateEnd[2]],.036,.033,0x74664c,'carpentry');
     beam([p[0],y0+.20,p[1]],[gateEnd[0],gateEnd[1]+.76,gateEnd[2]],.042,.035,0x827257,'carpentry');
     for(let k=0;k<8;k++){const f=k/8,xx=mix(p[0],gateEnd[0],f),zz=mix(p[1],gateEnd[2],f),yy=mix(y0,gateEnd[1],f);beam([xx,yy+.17,zz],[xx,yy+.79,zz],.025,.025,0x74664c,'carpentry');}
     counts.cropGates=(counts.cropGates||0)+1;
     continue;
    }
    const y0=ground(...p),y1=ground(...q);solidFence(world,RAPIER,[p[0],y0,p[1]],[q[0],y1,q[1]],-.04,1.14);counts.cropFenceColliders=(counts.cropFenceColliders??0)+1;quad('fieldstone',[p[0],y0,p[1]],[q[0],y1,q[1]],[q[0],y1+.40,q[1]],[p[0],y0+.40,p[1]],spec.id==='lavadero-river'?0xada387:0xbdb59c);beam([p[0],y0+.42,p[1]],[q[0],y1+.42,q[1]],.18,.25,0xc0b69e,'ashlar');box('plain',p[0],y0+.71,p[1],.035,1.42,.035,0x687161);for(const hh of [.7,1.12])beam([p[0],y0+hh,p[1]],[q[0],y1+hh,q[1]],.012,.012,0x6d7866);}
  }
  record.cropPlots.push({id:spec.id,plants,ring});
 }
 function alcove(){
  const [x,z]=ARCOVE.root,[nx,nz]=ARCOVE.normal,tx=nz,tz=-nx,y=ground(x,z),angle=Math.atan2(nx,nz),p=(u,d,h=0)=>[x+tx*u+nx*d,y+h,z+tz*u+nz*d];
  const block=(u,d,hh,w,h,depth,tone=0xc3b49a)=>{const a=p(u,d,hh);box('fieldstone',...a,w,h,depth,tone,angle,true);};
  const R=1.23,outer=1.54,spring=.79;
  for(const sign of [-1,1])block(sign*2.22,-.24,1.04,1.40,2.08,.70);
  block(0,-1.06,1.05,6.0,2.1,.30,0xa99d83);
  for(let i=0;i<18;i++){
   const a=i*Math.PI/18,b=(i+1)*Math.PI/18,arc=(r,t,d=.18)=>p(r*Math.cos(t),d,spring+r*Math.sin(t));
   quad('ashlar',arc(R,a),arc(R,b),arc(outer,b),arc(outer,a),i%3?0xbfae91:0xafa087);
   quad('fieldstone',arc(outer,a),arc(outer,b),p(outer*Math.cos(b),.12,2.92-Math.abs(outer*Math.cos(b))*.22),p(outer*Math.cos(a),.12,2.92-Math.abs(outer*Math.cos(a))*.22),0xc9b89b);
   quad('fieldstone',arc(R,a,.16),arc(R,a,-.93),arc(R,b,-.93),arc(R,b,.16),0x887c61);
   tri('plain',p(0,-.90,.72),arc(R,a,-.90),arc(R,b,-.90),0x283b2b);
  }
  for(const sign of [-1,1]){block(sign*(R+.15),.03,spring/2,.30,spring,.38,0xbaac91);quad('fieldstone',p(sign*R,.15,0),p(sign*R,-.94,0),p(sign*R,-.94,spring),p(sign*R,.15,spring),0x92866b);}
  quad('plain',p(-R,-.89,0),p(R,-.89,0),p(R,-.89,spring),p(-R,-.89,spring),0x2f4030);
  for(const sign of [-1,1]){tri('fieldstone',p(sign*3.2,.12,2.08),p(sign*3.2,.12,2.23),p(0,.12,2.94),0xc5b396);beam(p(sign*3.35,.12,2.29),p(0,.12,3.04),.17,.26,0xb0a58c,'ashlar');}
  const courtyard=[p(-4,3.0),p(3.2,3.0),p(3.2,.15),p(-4,.15)].map(q=>[q[0],q[2]]);patch(courtyard,'plazaSetts',0xa9ab94,.10,true);
  // Low retaining wall on the road edge, with an opening beside the stairs.
  const wall=(u,v,uu,vv)=>{const a=p(u,v),b=p(uu,vv),L=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.ceil(L/.7);for(let i=0;i<n;i++){const s=i/n,t=(i+1)/n,pa=[mix(a[0],b[0],s),mix(a[2],b[2],s)],pb=[mix(a[0],b[0],t),mix(a[2],b[2],t)],ya=ground(...pa),yb=ground(...pb);quad('fieldstone',[pa[0],ya,pa[1]],[pb[0],yb,pb[1]],[pb[0],yb+.67,pb[1]],[pa[0],ya+.67,pa[1]],0xbbae93);beam([pa[0],ya+.69,pa[1]],[pb[0],yb+.69,pb[1]],.16,.40,0xc6bca7,'ashlar');world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array([pa[0],ya,pa[1],pb[0],yb,pb[1],pb[0],yb+.70,pb[1],pa[0],ya+.70,pa[1]]),new Uint32Array([0,1,2,0,2,3])));}};
  wall(-4.0,3.15,1.8,3.15);wall(-4,3.15,-4,-.1);
  const basin=p(0,-.24,.11);box('ashlar',...basin,1.15,.16,.58,0x8e927d,angle,true);quad('plain',p(-.48,-.48,.205),p(.48,-.48,.205),p(.48,-.04,.205),p(-.48,-.04,.205),0x526d52);beam(p(0,-.75,1.19),p(0,-.25,.22),.015,.015,0x9fae93);
  for(const sign of [-1,1]){const a=p(sign*1.58,.47,.18);box('plain',...a,.30,.30,.30,0x9e7356);for(let i=0;i<3;i++)leafPlant(a[0]+(i-1)*.07,a[2],i+3);}
  const lamp=p(0,.25,2.6);box('plain',...lamp,.18,.30,.18,0x3a4538,angle);beam(p(0,.02,2.66),p(0,.38,2.78),.035,.035,0x465240);
  counts.clockAlcove={root:[x,y,z],arch:true,estimatedPlacement:true};
 }
 function clockAccess(){
  const {sections,path,heights}=state;
  const surface=(points,key,tone)=>{quad(key,...points,tone,points.map(p=>[p[0]/1.5,p[2]/1.5]));const a=points[0],b=points[1],c=points[2],up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(points.flat()),new Uint32Array(up>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2])));};
  for(let i=0;i<sections.length-1;i++){
   const a=sections[i],b=sections[i+1],L=Math.hypot(b.center[0]-a.center[0],b.center[2]-a.center[2]),stairs=i<CLOCK_LINK.length&&Math.abs(heights[i+1]-heights[i])/L>.22,n=Math.ceil(L/(stairs?.28:.65));
   const at=(side,t)=>a[side].map((v,k)=>mix(v,b[side][k],t));
   for(let j=0;j<n;j++){
    const t=j/n,u=(j+1)/n,left=at('left',t),right=at('right',t),nextL=at('left',u),nextR=at('right',u);
    if(stairs){const top=Math.max(left[1],nextL[1])+.09;for(const p of [left,right,nextL,nextR])p[1]=top;record.clockAccessSteps++;}
    else for(const p of [left,right,nextL,nextR])p[1]+=.07;
    surface([left,right,nextR,nextL],stairs?'ashlar':'plain',stairs?0xb6b09b:0x9d9477);
    for(const [p,q]of [[left,nextL],[right,nextR]])quad('fieldstone',[p[0],Math.min(p[1]-.25,state.originalGround(p[0],p[2])-.35),p[2]],[q[0],Math.min(q[1]-.25,state.originalGround(q[0],q[2])-.35),q[2]],q,p,0xa99f87);
    if(stairs&&j<n-1){const next=Math.max(at('left',u)[1],at('left',(j+2)/n)[1])+.09;quad('ashlar',nextL,nextR,[nextR[0],next,nextR[2]],[nextL[0],next,nextL[2]],0xa59f8c);}
   }
  }
  // Rope on the exposed upper approach. Posts occur once, outside the tread.
  let previous=null;for(let i=Math.max(CLOCK_LINK.length,sections.length-10);i<sections.length;i+=2){const p=sections[i].right,y=p[1]+.07;box('carpentry',p[0],y+.47,p[2],.075,.94,.075,0x9c957a);const top=[p[0],y+.82,p[2]];if(previous){const mid=previous.map((v,k)=>(v+top[k])/2-(k===1?.14:0));beam(previous,mid,.022,.022,0xd1c9ac);beam(mid,top,.022,.022,0xd1c9ac);}previous=top;}
  mapData.interactions??={};mapData.interactions.clockPath={points:path,heights,width:1.44};
  counts.clockAccess={segments:path.length-1,steps:record.clockAccessSteps,linksExistingOSM:true};
 }
 function bins(){
  const colors=[0xc9b341,0x58876b,0x868e88];for(let i=0;i<3;i++){const x=-25.8-i*.42,z=145.1-i*1.12,y=ground(x,z);box('plain',x,y+.51,z,.80,1.0,.84,colors[i],-.4);box('plain',x,y+1.04,z,.86,.11,.91,colors[i],-.4);for(const s of [-1,1])box('plain',x+s*.28,y+.08,z,.12,.16,.13,0x454e43);box('plain',x,y+.80,z+.43,.21,.08,.03,0x4b5549);}
 }
 function build(){plaza();for(const spec of CULTIVATION)crops(spec);alcove();clockAccess();bins();counts.ruralDetails=record;}
 return{build,report:record};
}
