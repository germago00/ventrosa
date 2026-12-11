import {groundPatch} from './ground-patch.js';

// Local metres from the PNOA orthophoto, checked against the satellite views.
const cemetery=[[3.3,-238.8],[33.5,-232.5],[24.6,-205.9],[-6.0,-213.7]];
export const CEMETERY={id:'ref/cementerio',name:'Cementerio · Camino Campellar',x:-5.5,z:-214.3};
const interpolate=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

export function addAerialDetails({quad,tri,box,beam,counts},ground){
 function patch(ring,key,tint,lift=.055){
  for(const t of groundPatch(ring,ground,lift))tri(key,...t,tint,t.map(([x,,z])=>[x/2.5,z/2.5]));
 }
 function wall(a,b,height,from=0,to=1){
  const first=interpolate(a,b,from),last=interpolate(a,b,to),length=Math.hypot(last[0]-first[0],last[1]-first[1]);
  const segments=Math.max(1,Math.ceil(length/1.5));
  for(let i=0;i<segments;i++){
   const p=interpolate(first,last,i/segments),q=interpolate(first,last,(i+1)/segments),y=ground(...p),yy=ground(...q);
   const low=[p[0],y-.15,p[1]],nextLow=[q[0],yy-.15,q[1]],top=[p[0],y+height,p[1]],nextTop=[q[0],yy+height,q[1]],u=i*length/segments/2.3,v=u+length/segments/2.3;
   quad('localRubble',low,nextLow,nextTop,top,i%3===0?0xc0b89f:0xb5ab94,[[u,0],[v,0],[v,height/2.3],[u,height/2.3]]);
   beam(top,nextTop,.19,.30,0xc0b69d,'ashlar');
  }
 }
 function cemeteryGround(){
  const [a,b,c,d]=cemetery;
  const at=(u,v)=>interpolate(interpolate(a,b,u),interpolate(d,c,u),v);
  const rectangle=(u0,v0,u1,v1)=>[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)];
  patch(cemetery,'grass',0x88996f);
  patch(rectangle(.47,.035,.555,.97),'stone',0xcfc7b3,.077);
  for(const row of [.28,.57,.79])patch(rectangle(.08,row,.92,row+.035),'stone',0xbab39a,.083);
  for(let i=0;i<4;i++){
   if(i===2){wall(c,d,1,.0,.45);wall(c,d,1,.53,1);}
   else wall(cemetery[i],cemetery[(i+1)%4],i===3?.94:1.04);
  }
  for(const v of [.15,.34,.47,.65])for(const u of [.14,.27,.39,.63,.74,.87]){
   if(Math.sin(u*19+v*23)> .91)continue;
   const [x,z]=at(u,v),floor=ground(x,z),tone=u>.60?0xc8c1ad:0xbab8ab;
   box('ashlar',x,floor+.13,z,.92,.29,1.66,tone,-.25);
   const [hx,hz]=at(u,v-.03);
   box('ashlar',hx,ground(hx,hz)+.33,hz,.74,.72,.15,tone,-.25);
  }
  counts.campellarCemetery=1;
 }
 cemeteryGround();
 // Open fields west of the centre and the plots below Tentetieso.
 const boundaries=[
  [[-31,-134],[-26,-151],[-23,-163]],
  [[-18,-169],[-5,-170],[12,-167],[21,-165]],
  [[30,-176],[35,-187]],
  [[45,-68],[53,-72],[62,-75],[72,-77]],
  [[-42,152],[-40,161],[-37,170]],
 ];
 for(const line of boundaries)for(let i=1;i<line.length;i++)wall(line[i-1],line[i],.43);
 counts.aerialPlotBoundaries=boundaries.length;
}
