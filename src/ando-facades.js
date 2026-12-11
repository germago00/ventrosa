// Facade observations from the user's Street View recording, September 2024.
// Profiles decorate the existing BTA footprints; no building is moved or resized.
export const ANDO_FACADES={
 924420:{kind:'brick',frames:[2,3,4],note:'Brick upper storeys, pale garage and white roller shutters'},
 923932:{kind:'stone',frames:[3,4,5],note:'Stone wall opposite the brick house; barred lower openings'},
 922949:{kind:'pink',frames:[4,5,6],note:'Pale pink render on the left of the climb'},
 919411:{kind:'yellow',frames:[6,7],note:'Ochre upper volume and dark timber lintels'},
 923917:{kind:'porch-stone',frames:[7,8,9],note:'Stone and timber frontage before the fronton'},
 924424:{kind:'stone',frames:[21,22],note:'Small stone house beyond the open side of the fronton'},
 924421:{kind:'stone',frames:[22,23,24],note:'Stone house at the upper end of the route'}
};
export function createAndoFacades(h,ground,structures,mapData){
 const{box,plane,beam,quad,tri,counts,nearOnly}=h,road=mapData.roads.find(r=>r.name==='Calle Ando').points;
 const inside=(x,z,r)=>{let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])v=!v;}return v;};
 function facade(house,roofY,eave){
  const profile=ANDO_FACADES[house.id];if(!profile)return false;counts.andoFacades=(counts.andoFacades||0)+1;
  const base=house.base,edges=[];
  for(let i=0;i<house.ring.length;i++){
   const a=house.ring[i],b=house.ring[(i+1)%house.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<2)continue;
   let nx=-dz/L,nz=dx/L;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(inside(mx+nx*.1,mz+nz*.1,house.ring)){nx=-nx;nz=-nz;}
   if(structures.some(s=>s.id!==house.id&&inside(mx+nx*.4,mz+nz*.4,s.ring)))continue;
   const nearest=road.reduce((s,p)=>Math.hypot(p[0]-mx,p[2]-mz)<s.d?{p,d:Math.hypot(p[0]-mx,p[2]-mz)}:s,{d:Infinity}),facing=((nearest.p[0]-mx)*nx+(nearest.p[2]-mz)*nz)/nearest.d;
   const ang=Math.atan2(nx,nz),at=(t,y,d=.075)=>[a[0]+dx*t+nx*d,y,a[1]+dz*t+nz*d];
   const panel=(low,high,key,color)=>quad(key,at(0,low),at(1,low),at(1,high),at(0,high),color,[[0,0],[L/2.3,0],[L/2.3,(high-low)/2.3],[0,(high-low)/2.3]]);
   const kind=profile.kind,brick=kind==='brick',stone=kind.includes('stone');
   panel(base+.02,eave-.02,stone?'stone':'plaster',stone?0xd5c2a6:kind==='pink'?0xe4cac0:kind==='yellow'?0xd5a65a:0xba8067);
   if(roofY([(a[0]+b[0])/2,(a[1]+b[1])/2])>eave+.1)tri(stone?'stone':'plaster',at(0,eave),at(1,eave),at(.5,roofY([(a[0]+b[0])/2,(a[1]+b[1])/2])),stone?0xd5c2a6:brick?0xc59177:kind==='pink'?0xe4cac0:0xd5a65a);
   if(brick){panel(base,base+2.65,'plaster',0xe5ddc8);for(let y=base+2.9;y<eave-.1;y+=.14)quad('plain',at(0,y,.081),at(1,y,.081),at(1,y+.012,.081),at(0,y+.012,.081),0xc5ad95);for(let y=base+3;y<eave-.1;y+=.28)for(let t=.15;t<L;t+=.6)quad('plain',at(t/L,y,.083),at((t+.01)/L,y,.083),at((t+.01)/L,y+.13,.083),at(t/L,y+.13,.083),0xc5ad95);}
   beam(at(0,eave,.19),at(1,eave,.19),.18,.34,0x644b34);for(let t=.25;t<L;t+=.65)beam(at(t/L,eave-.11,.05),at(t/L,eave-.11,.42),.10,.11,0x70563b);
   if(facing<.25||nearest.d>24)continue;edges.push({at,ang,L,facing,nx,nz});
   const columns=Math.max(1,Math.min(3,Math.floor(L/(brick?3.5:3.0)))),levels=Math.max(1,Math.min(3,house.floors));
   for(let level=1;level<levels;level++)for(let k=0;k<columns;k++){
    const t=(k+.5)/columns,yy=base+Math.min(house.height-1.05,level*2.65+1.1),w=brick?1.4:.83,hh=brick?1.3:1.25,p=at(t,yy,.13);
    for(const side of [-1,1]){const j=at(t+side*(w/2+.07)/L,yy,.15);box('plain',j[0],yy,j[2],.15,hh+.30,.20,stone?0xb6a387:0xd3c7ac,ang);const k=at(t,yy+side*(hh/2+.07),.15);box('plain',k[0],k[1],k[2],w+.30,.15,.20,stone?0xb6a387:0xd3c7ac,ang);}const back=at(t,yy,.105);plane('plain',back[0],yy,back[2],w+.08,hh+.08,ang,0x514d40);if(brick){const glass=at(t,yy,.112);plane('plain',glass[0],yy,glass[2],w,hh,ang,0xe4e6de);for(let sy=yy-hh/2+.05;sy<yy+hh/2;sy+=.09)quad('plain',at(t-w/2/L,sy,.116),at(t+w/2/L,sy,.116),at(t+w/2/L,sy+.009,.116),at(t-w/2/L,sy+.009,.116),0xb6bcb2);}else{const glass=at(t,yy,.112);plane('window',glass[0],yy,glass[2],w,hh,ang,0xf8f1dc,kind==='yellow'?2:0);}counts.windows++;
    if(stone||kind==='yellow')box('plain',p[0]+nx*.05,yy+hh/2+.14,p[2]+nz*.05,w+.30,.17,.21,0x65503d,ang);
    box('plain',p[0],yy-hh/2-.1,p[2],w+.32,.13,.28,0xb8a58b,ang);
   }
   if(stone){for(const t of [.22,.77]){const p=at(t,base+1.4,.13);plane('window',p[0],p[1],p[2],.70,.94,ang,0xc6c5b0,0);for(let k=-2;k<=2;k++){const q=at(t+k*.12/L,base+1.4,.18);box('plain',q[0],q[1],q[2],.025,1.0,.025,0x465044,ang);}counts.windows++;}}
   beam(at(0,base+2.75,.13),at(1,base+2.75,.13),.035,.04,0x42483b);
   for(const t of [.03,.97]){const p=at(t,(base+eave)/2,.13);box('plain',p[0],p[1],p[2],.075,house.height,.075,0x665d49,ang);}
  }
  edges.sort((a,b)=>b.facing-a.facing||b.L-a.L);const e=edges[0];if(!e)return true;
  const brick=profile.kind==='brick',garage=brick||profile.kind==='porch-stone',w=garage?Math.min(3.15,e.L*.45):1.15,entry=e.at(.5,base,.3),threshold=h.doorLevel(entry[0],Math.max(house.bottom+.10,ground(entry[0],entry[2])+.03),entry[2],w,e.ang),p=e.at(.5,threshold+1.16,.21);
  if(brick)h.registerEntry(p[0]+e.nx*.09,threshold,p[2]+e.nz*.09,w,e.ang);
  box('plain',p[0],p[1],p[2],w+.27,2.55,.16,garage?0xc2baa5:0xb39e81,e.ang);plane(brick?'plain':'door',p[0]+e.nx*.09,p[1],p[2]+e.nz*.09,w,2.32,e.ang,brick?0xe4e6de:0x9b896f);
  const finish=()=>{
   const span=(u,yy,v,top,w,d,c)=>beam(e.at(u,yy,v),e.at(u,top,v),w,d,c);
   const local=(u,y,wide,height,depth,tone,key='plain',stand=.25)=>{const a=e.at(u,y,stand);box(key,a[0],a[1],a[2],wide,height,depth,tone,e.ang);};
   if(brick){
    for(let stripe=0;stripe<21;stripe++){
     const y=threshold+.078+stripe*.106;
     beam(e.at(.5-(w*.48)/e.L,y,.309),e.at(.5+(w*.48)/e.L,y,.309),.012,.013,0xb6b8ad);
    }
    local(.5,threshold+.73,.19,.037,.021,0x626963,'plain',.32);
   }else{
    const stone=profile.kind.includes('stone');
    for(const side of [-1,1]){
     for(let row=0;row<5;row++)local(.5+side*(w*.5+.12)/e.L,threshold+.234+row*.462,.165+(row%2)*.064,.406,.105,stone?0xb3a18a:0xc2a98c,'ashlar',.249);
     if(stone){
      for(let row=0;base+.23+row*.48<eave-.19;row++)local(side<0?.035:.965,base+.23+row*.48,row%2?.26:.41,.399,.085,row%2?0xa89880:0xb8a78d,'ashlar',.095);
     }
    }
    local(.5,threshold+2.36,w+.39,.17,.22,stone?0x574638:0x765844,'carpentry',.29);
    if(profile.kind==='pink'||profile.kind==='yellow')local(.5,base+.23,e.L-.16,.44,.066,profile.kind==='pink'?0xb69b87:0xaa865f,'ashlar',.106);
   }
   span(.045,base+.22,.173,eave-.15,.051,.056,0x5d5649);
   beam(e.at(.045,eave-.15,.17),e.at(.045,eave+.025,.35),.051,.059,0x5d5649);
  };
  if(nearOnly)nearOnly(finish);else finish();
  counts.andoFinish=(counts.andoFinish||0)+1;
  if(brick){for(let i=0;i<3;i++){const q=e.at(.5+(i-1)*.65/e.L,base+2.08,.32);box('plain',q[0],q[1],q[2],.42,.22,.018,0x535d54,e.ang);}for(let yy=base+3.05;yy<eave;yy+=2.65)beam(e.at(0,yy,.16),e.at(1,yy,.16),.15,.29,0xddcfb9);}
  if(profile.kind==='porch-stone'){
   const yy=base+2.6;for(const t of [.1,.9])beam(e.at(t,base,.9),e.at(t,yy,.9),.15,.15,0x765539);quad('plain',e.at(.04,yy+.32,.08),e.at(.96,yy+.32,.08),e.at(.96,yy,.98),e.at(.04,yy,.98),0xa5734d);beam(e.at(.04,yy,.98),e.at(.96,yy,.98),.16,.18,0x785b3b);
  }
  return true;
 }
 return{facade};
}
