// Derived street grading. Source MDT, road axes and building records are immutable.
// Heights are visual estimates; Street View supplies surface/threshold references,
// not survey-quality elevations. Construction happens once, before the first frame.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const CHURCH_GREEN=[[60,-174],[70,-174],[70,-148],[94,-147],[93,-138],[89,-123],[65,-124],[60,-138],[60,-146]];
export const POOL_ENCLOSURE=[[163,-9],[198,-15],[202,12],[171,15]];
// Four traverses fitted to the slope, with one rounded return between each.
const approachCorners=[[119.254,-122.946],[109.5,-133.7],[104.2,-129.3],[99.9,-142.0],[95.4,-143]];
const approach=[approachCorners[0]];
for(let i=1;i<=3;i++){
 const a=approachCorners[i-1],b=approachCorners[i],c=approachCorners[i+1];
 const setback=(p,d)=>{const f=d/Math.hypot(p[0]-b[0],p[1]-b[1]);return b.map((v,k)=>v+(p[k]-v)*f);};
 const start=setback(a,i===3?1.8:2.4),end=setback(c,i===3?1.7:2.4);
 for(let j=0;j<=8;j++){
  const t=j/8,u=1-t;approach.push(start.map((v,k)=>u*u*v+2*u*t*b[k]+t*t*end[k]));
 }
}
const join=approachCorners.at(-1),atLast=(t)=>approach.at(-1).map((v,k)=>v+(join[k]-v)*t);
const gateStart=atLast(.25),gateEnd=atLast(.76);
export const CHURCH_GATE_LANDING=approach.length;
export const CHURCH_UPPER_LANDING=approach.length+2;
export const CHURCH_CREST=CHURCH_UPPER_LANDING+1;
export const CHURCH_PATH=[...approach,gateStart,gateEnd,join,[92,-142.45],[85,-141.9],[82.4,-142.15],[76,-144]];
export const CHURCH_RAMP_HALF_WIDTH=.87;
export const CHURCH_WALL_PATH=[[73,-132],[73,-123.67],[73,-120.1],[72,-115.5],[70,-111.5],[69,-106],[67.7,-100.7],[63.2,-98.8],[61.3,-95.5],[58.2,-91],[53,-86.7],[50,-84.4]];
export const CHURCH_GARDEN_GATE=CHURCH_WALL_PATH[1];
export const CHURCH_GARDEN_PATH_WIDTH=1.48;
export const nearGardenGate=(x,z,margin=0)=>Math.abs(x-CHURCH_GARDEN_GATE[0])<CHURCH_GARDEN_PATH_WIDTH+.22+margin&&Math.abs(z-CHURCH_GARDEN_GATE[1])<2;
export function churchPathHeights(original,churchY){
 const ds=[0];for(let i=1;i<CHURCH_PATH.length;i++)ds.push(ds[i-1]+Math.hypot(CHURCH_PATH[i][0]-CHURCH_PATH[i-1][0],CHURCH_PATH[i][1]-CHURCH_PATH[i-1][1]));
 const bottom=original(...CHURCH_PATH[0])+.09,top=churchY+.12;
 const landing=CHURCH_GATE_LANDING,landingY=top-1.85,joinY=top-1.54;
 const anchors=[[0,bottom],[5,25.95],[14,28.1],[23,36.98],[landing,landingY],[landing+1,landingY],[CHURCH_UPPER_LANDING,joinY],[CHURCH_CREST,top]];
 return ds.map((d,i)=>{
  if(i>=CHURCH_CREST)return top;
  const j=anchors.findIndex(([index])=>index>=i&&index>0),[a,ya]=anchors[j-1],[b,yb]=anchors[j];
  return ya+(yb-ya)*(d-ds[a])/(ds[b]-ds[a]);
 });
}
export function churchWallHeights(original,churchY){
 const top=churchY+.015;
 return CHURCH_WALL_PATH.map((p,i)=>{
  if(i<2)return top;
  if(i===2)return Math.min(top-.35,original(...p)+1.15);
  return original(...p)+.12;
 });
}
export function projectSegment(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return{t,d:Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)};}
export function makeStreetSurfaces(original,mapData,structures,admitsStreet=()=>true){
 const segments=[],bins=new Map(),size=12;
 const isUrban=(x,z)=>x>-130&&x<202&&z>-226&&z<170;
 function add(s){const r=s.width/2+2.2;for(let x=Math.floor((Math.min(s.a[0],s.b[0])-r)/size);x<=Math.floor((Math.max(s.a[0],s.b[0])+r)/size);x++)for(let z=Math.floor((Math.min(s.a[1],s.b[1])-r)/size);z<=Math.floor((Math.max(s.a[1],s.b[1])+r)/size);z++){const key=x+','+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(s);}segments.push(s);}
 const protectedPoint=(x,z)=>z>=65||z<-213||x>195||x<-45||(x<1&&z>-72);
 for(const road of mapData.roads){
  if(['track','path','footway'].includes(road.kind)||road.bridge)continue;
  const ps=[];let distance=0,last=null;for(const p of road.points){if(last)distance+=Math.hypot(p[0]-last[0],p[2]-last[2]);last=p;ps.push({x:p[0],z:p[2],s:distance,y:original(p[0],p[2])});}
  for(let i=0;i<ps.length;i++){let sum=0,weight=0;for(let j=Math.max(0,i-12);j<Math.min(ps.length,i+13);j++){const ds=ps[j].s-ps[i].s;if(Math.abs(ds)>9)continue;const w=Math.exp(-ds*ds/20);sum+=ps[j].y*w;weight+=w;}ps[i].grade=sum/weight;}
  for(let i=0;i<ps.length-1;i++){const a=ps[i],b=ps[i+1];if(!isUrban((a.x+b.x)/2,(a.z+b.z)/2))continue;add({a:[a.x,a.z],b:[b.x,b.z],y0:a.grade,y1:b.grade,width:road.width,id:road.id});}
 }
 const churchY=structures.find(h=>h.id===918932)?.base||41.141;
 const pathY=churchPathHeights(original,churchY),wallY=churchWallHeights(original,churchY);
 const rampSections=joinedPath(CHURCH_PATH,pathY,CHURCH_RAMP_HALF_WIDTH);
 const wallSections=joinedPath(CHURCH_WALL_PATH,wallY,CHURCH_GARDEN_PATH_WIDTH);
 const plaza=mapData.plazas.find(p=>p.name==='Plaza del Ayuntamiento');
 const inPoly=(x,z,r)=>{let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])v=!v;}return v;};
 function ground(x,z){
  const old=original(x,z);if(!admitsStreet(x,z))return old;
  let sum=0,w=0,blend=0;for(const s of bins.get(Math.floor(x/size)+','+Math.floor(z/size))||[]){const p=projectSegment(x,z,s.a,s.b),k=1-smooth((p.d-s.width/2)/2.0);if(k<=0)continue;const ww=k/(.3+p.d*p.d);sum+=(s.y0+(s.y1-s.y0)*p.t)*ww;w+=ww;blend=Math.max(blend,k);}
  let y=w?old+(sum/w-old)*blend:old;
  if(protectedPoint(x,z))return y;
  // A gently graded apron in front of the municipal doorway; no floating slab.
  if(plaza){const ring=plaza.ring,dist=Math.min(...ring.map((p,i)=>projectSegment(x,z,p,ring[(i+1)%ring.length]).d)),k=inPoly(x,z,ring)?1:1-smooth(dist/2);if(k>0){const target=26.79-(z+86.3)*.17+(x-29)*.02;y+=(target-y)*k;}}
  const gardenDistance=inPoly(x,z,CHURCH_GREEN)?0:Math.min(...CHURCH_GREEN.map((p,i)=>projectSegment(x,z,p,CHURCH_GREEN[(i+1)%CHURCH_GREEN.length]).d));
  if(gardenDistance<2){const k=1-smooth(gardenDistance/2);y+=(churchY-.02-y)*k;}
  const porchDistance=Math.hypot(Math.max(71-x,0,x-81.5),Math.max(-148-z,0,z+142.8));
  if(porchDistance<2){const k=1-smooth(porchDistance/2);y+=(churchY+.08-y)*k;}
  if(x<47||x>124||z<-149||z>-81)return y;
  let best=null;
  for(const [path,heights,main]of [[CHURCH_PATH,pathY,true],[CHURCH_WALL_PATH,wallY,false]])for(let i=0;i<path.length-1;i++){
   const p=projectSegment(x,z,path[i],path[i+1]);
   if(!best||p.d<best.d)best={...p,y:heights[i]+(heights[i+1]-heights[i])*p.t,main};
  }
  // Cut and fill taper back to the original hillside. The detailed terrain
  // grid follows this shoulder, and the path mesh replaces its exact centre.
  const width=best.main?CHURCH_RAMP_HALF_WIDTH:CHURCH_GARDEN_PATH_WIDTH;
  const delta=best.y-.06-y,shoulder=best.main?Math.min(3.5,1.9+Math.abs(delta)*.70):2.0;
  if(best.d<width+shoulder){
   const k=1-smooth((best.d-width)/shoulder);
   y+=delta*k;
  }
  return y;
 }
 const cuts=[rampSections,wallSections].flatMap(sections=>sections.slice(1).flatMap((p,i)=>{
  const a=sections[i].left,b=sections[i].right,c=p.right,d=p.left;
  const turns=[a,b,c,d].map((v,k,pts)=>{const w=pts[(k+1)%4],q=pts[(k+2)%4];return(w[0]-v[0])*(q[2]-w[2])-(w[2]-v[2])*(q[0]-w[0]);});
  return (turns.some(t=>t<0)&&turns.some(t=>t>0)?[[a,b,d],[b,c,d]]:[[a,b,c,d]]).map(r=>r.map(p=>[p[0],p[2]]));
 }));
 for(const ring of cuts){const area=ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1];},0);if(area<0)ring.reverse();}
 return{ground,cuts,report:{roadSegments:segments.length,source:'derived MDT street profiles, September 2024 visual references',buildingAnchorsChanged:false}};
}

// A shared cross-section joins each bend once: the old separate rectangles and
// duplicate end posts caused the church rails to intersect at the switchbacks.
export function joinedPath(points,heights,width=1.05){
 return points.map((p,i)=>{const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)],unit=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l];},a=unit(prev,p),b=unit(p,next),d=i===0?b:i===points.length-1?a:null;
  let nx,nz,m=width;if(d){nx=-d[1];nz=d[0];}else{nx=-a[1]-b[1];nz=a[0]+b[0];const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;m=Math.min(width*1.7,width/Math.max(.2,nx*(-b[1])+nz*b[0]));}
  return{center:[p[0],heights[i],p[1]],left:[p[0]-nx*m,heights[i],p[1]-nz*m],right:[p[0]+nx*m,heights[i],p[1]+nz*m]};
 });
}
