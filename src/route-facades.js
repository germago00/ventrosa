import * as THREE from 'three';
// Visual observations: Google Street View, September 2024, reviewed 27/11/2026.
// These are BTA footprint identifiers, not street numbers. All authoring anchors
// and roof heights remain unchanged; only facade treatments are replaced.
export const ROUTE_FACADES={
 924424:{kind:'clock-house',front:[-.8,-.6],source:'user-photo-16-3',note:'House beside stone arch opposite fronton: timber door, barred low windows and small brown upper shutters'},
 924430:{kind:'llano-green',front:[.18,.98],source:'aeFbflDjat-z_FX5Oc0_mA',note:'Pale stone, red surrounds, green shutters, three axes and central arched door'},
 923432:{kind:'llano-openings',front:[-.99,-.10],source:'Ouy_K-_qwFn7YQbMs8yGjg',note:'Unfinished stone front, four dark upper openings, wide low opening and pedestrian door'},
 924412:{kind:'llano-maroon',front:[-1,0],source:'Ouy_K-_qwFn7YQbMs8yGjg',note:'Red ashlar surrounds, maroon shutters, narrow balconies, attic slits and grey garage'},
 917950:{kind:'llano-ochre',front:[-1,0],source:'Ouy_K-_qwFn7YQbMs8yGjg',note:'Narrow ochre rendered body, closed timber balconera, high barred opening'},
 923436:{kind:'llano-ochre-low',front:[-1,0],source:'Ouy_K-_qwFn7YQbMs8yGjg',note:'Neighbouring ochre body, small openings, mixed brick and stone side'},
 923925:{kind:'fuentevilla-corner',front:[-.25,-.97],source:'aB2T3vM5-C8pkbI47Id-vA',note:'No12: rough rubble, small irregular apertures, aged wooden doorway and rendered loft; no balconies'},
 924432:{kind:'fuentevilla-red',front:[-.94,.34],source:'aB2T3vM5-C8pkbI47Id-vA',note:'Opposite rural front: large red sandstone blocks around small barred openings; no balconies'},
 923425:{kind:'pool-gallery',front:[.24,.97],source:'3yiTw6FSrrvG7Tht4VzVZA',note:'House beside pool approach: golden stone base, white upper gallery and loft vents; use not confirmed'},
 917542:{kind:'pool-neighbour',front:[.30,.95],source:'3yiTw6FSrrvG7Tht4VzVZA',note:'Neighbouring stone/render house with sparse windows and narrow green balcony'},
 924419:{kind:'river-corner',front:[.34,.94],source:'0Jp3IQwbRvsZBjYGauI2sA',note:'Tall pale stone house, timber shutters, small barred basement and attic openings'},
 924409:{kind:'long-rural',front:[.29,.96],source:'0Jp3IQwbRvsZBjYGauI2sA',note:'Lower ochre rubble frontage, uneven windows and small loft openings'},
 923439:{kind:'ochre-house',front:[-.45,.89],source:'0Jp3IQwbRvsZBjYGauI2sA',note:'Ochre stone house above the garden terraces, iron balconies'},
 923434:{kind:'townhall',front:[.887,.463],source:'4URgWwcUm8uYe10YHDkMVQ',note:'September 2024: three iron balconies, central flags, two sandstone arches, two barred ground windows, noticeboard and wall lanterns'},
 922942:{kind:'plaza-house',front:[-.36,.93],source:'yMchr_rEYiF4_xOvsDqZaA',note:'House adjoining town hall: broad sandstone jambs, arched timber door, barred windows'}
};

export function createRouteFacades(h,ground,structures){
 const{box,plane,beam,quad,tri,counts,materials,makeMat}=h;
 const sign=document.createElement('canvas');sign.width=256;sign.height=92;
 const ink=sign.getContext('2d');ink.fillStyle='#213950';ink.fillRect(0,0,256,92);ink.strokeStyle='#eadfc4';ink.lineWidth=4;ink.strokeRect(4,4,248,84);
 ink.fillStyle='#f4ead2';ink.font='bold 30px Georgia';ink.textAlign='center';ink.fillText('CALLE LLANO',128,55);
 const plaque=new THREE.CanvasTexture(sign);plaque.colorSpace=THREE.SRGBColorSpace;materials.llanoPlate=makeMat({map:plaque,roughness:.72});
 const inside=(x,z,r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
 const lerp=(a,b,t)=>a+(b-a)*t;
 function edges(house){return house.ring.flatMap((a,i)=>{
  const b=house.ring[(i+1)%house.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<2.2)return[];
  let nx=-dz/L,nz=dx/L;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(inside(mx+nx*.12,mz+nz*.12,house.ring)){nx=-nx;nz=-nz;}
  if(structures.some(v=>v.id!==house.id&&inside(mx+nx*.35,mz+nz*.35,v.ring)))return[];
  const angle=Math.atan2(nx,nz),at=(u,y,d=.075)=>[a[0]+dx*u+nx*d,y,a[1]+dz*u+nz*d];
  return[{a,b,dx,dz,L,nx,nz,angle,at,score:nx*house.referenceRoute.front[0]+nz*house.referenceRoute.front[1]}];
 });}
 function panel(e,low,high,tone,key='localRubble'){quad(key,e.at(0,low,.026),e.at(1,low,.026),e.at(1,high,.026),e.at(0,high,.026),tone,[[0,0],[e.L/2.6,0],[e.L/2.6,(high-low)/2.6],[0,(high-low)/2.6]]);}
 function localBox(e,u,y,w,hh,d,c,key='plain',depth=.13){const p=e.at(u,y,depth);box(key,p[0],p[1],p[2],w,hh,d,c,e.angle);}
 function recess(e,u,y,w,hh){const p=e.at(u,y,.046);plane('plain',p[0],y,p[2],w+.15,hh+.15,e.angle,0x272d29);}
 function rectDoor(e,u,y,w=1.1,hh=2.1,tone=0x79634e){
  const p=e.at(u,y,.13);y=h.doorLevel(p[0],y,p[2],w,e.angle);h.registerEntry?.(p[0],y,p[2],w,e.angle);recess(e,u,y+hh/2,w,hh);h.refineOpening?.(p[0],y+hh/2,p[2],w,hh,e.angle,{kind:'door'});localBox(e,u,y+hh/2,w,hh,.055,tone,'carpentry',.10);localBox(e,u,y+hh+.09,w+.36,.18,.26,0x86725b,'ashlar',.15);for(const s of [-1,1])localBox(e,u+s*(w/2+.07)/e.L,y+hh/2,.14,hh,.18,0xbca58b,'ashlar',.13);localBox(e,u+.18/e.L,y+1.03,.055,.10,.05,0x343a34,'plain',.17);
 }
 function opening(e,u,y,w,hh){recess(e,u,y,w,hh);localBox(e,u,y+hh/2+.08,w+.34,.17,.23,0x5b4b3b,'carpentry',.13);localBox(e,u,y-hh/2-.08,w+.18,.12,.15,0xa7977b,'ashlar',.10);}
 function renderPanel(e,low,high,tone){quad('plaster',e.at(0,low,.052),e.at(1,low,.052),e.at(1,high,.052),e.at(0,high,.052),tone,[[0,0],[e.L/3,0],[e.L/3,(high-low)/3],[0,(high-low)/3]]);}
 function bars(e,u,y,w,hh){
  for(let x=-w/2+.10;x<w/2-.03;x+=.12){const t=u+x/e.L,d=.010/e.L;quad('plain',e.at(t-d,y-hh/2,.205),e.at(t+d,y-hh/2,.205),e.at(t+d,y+hh/2,.205),e.at(t-d,y+hh/2,.205),0x343d38);}
  for(const yy of [y-hh*.28,y+hh*.28])quad('plain',e.at(u-w/2/e.L,yy-.012,.205),e.at(u+w/2/e.L,yy-.012,.205),e.at(u+w/2/e.L,yy+.012,.205),e.at(u-w/2/e.L,yy+.012,.205),0x343d38);
 }
 function window(e,u,y,w=1,hh=1.45,style='glass',trim=0xc5b493,shutter=0xaaa28d){
  const position=e.at(u,y,.064);
  const fitted=h.windowLevel(position[0],y,position[2],w,hh,e.angle,y+hh/2+.58);
  if(fitted===null)return;
  y=fitted;
  recess(e,u,y,w,hh);
  for(const sign of [-1,1]){localBox(e,u+sign*(w/2+.085)/e.L,y,.17,hh+.34,.24,trim,'ashlar');localBox(e,u,y+sign*(hh/2+.08),w+.32,.16,.24,trim,'ashlar');}
  localBox(e,u,y-hh/2-.13,w+.43,.12,.37,0xc4b9a0,'ashlar',.18);
  const q=e.at(u,y,.064);h.refineOpening?.(q[0],y,q[2],w,hh,e.angle,{kind:'window',trim});plane('plain',q[0],y,q[2],w,hh,e.angle,style==='roller'?shutter:style==='timber'?0x534635:0x63716c);
  if(style==='timber'){
   localBox(e,u,y,w-.05,hh-.04,.045,0x96806a,'carpentry',.079);for(let xx=-w/2+.10;xx<w/2;xx+=.14)beam(e.at(u+xx/e.L,y-hh/2+.04,.114),e.at(u+xx/e.L,y+hh/2-.04,.114),.009,.012,0x685840);for(const side of [-1,1])for(const yy of [-.28,.28])localBox(e,u+side*(w*.38)/e.L,y+hh*yy,.12,.025,.020,0x3e433c,'plain',.13);for(const sign of [-1,1])localBox(e,u,y+sign*hh*.29,w-.10,.065,.025,0x6c5740,'carpentry',.11);localBox(e,u,y,.035,hh,.025,0x473e32,'plain',.11);
  }else if(style==='greenShutter'){
   localBox(e,u,y,w-.035,hh-.04,.048,shutter,'carpentry',.09);
   for(const side of [-1,1]){
    localBox(e,u+side*w*.25/e.L,y,.028,hh-.035,.025,0x657963,'plain',.120);
    for(const dy of [-.31,.31])localBox(e,u+side*w*.25/e.L,y+hh*dy,w*.46,.033,.024,0x71856d,'carpentry',.123);
   }
  }else if(style==='roller'){
   for(let yy=y-hh/2+.035;yy<y+hh/2;yy+=.065)quad('plain',e.at(u-w/2/e.L,yy-.004,.082),e.at(u+w/2/e.L,yy-.004,.082),e.at(u+w/2/e.L,yy+.004,.082),e.at(u-w/2/e.L,yy+.004,.082),0x8c897b);
  }else{
   h.lightWindow?.(e.at(u,y,.071),e.angle,w,hh);
   quad('plain',e.at(u-w*.35/e.L,y+hh*.36,.067),e.at(u-w*.22/e.L,y+hh*.36,.067),e.at(u+w*.16/e.L,y-hh*.08,.067),e.at(u+w*.04/e.L,y-hh*.08,.067),0x87968e);
   localBox(e,u,y,.055,hh,.05,0x70583d,'carpentry',.095);localBox(e,u,y-.05,w,.055,.05,0x70583d,'carpentry',.095);
   // A pale lower curtain occupies part of the glazing, leaving darker glass above.
   const a=e.at(u,y-hh*.25,.069);plane('plain',a[0],a[1],a[2],w*.82,hh*.36,e.angle,0xcac7b3);
  }
  if(style==='bars')bars(e,u,y,w,hh);counts.windows++;
 }
 function archDoor(e,u,bottom,w,hh,trim=0xb68f78){
  const entry=e.at(u,bottom,.10);bottom=h.doorLevel(entry[0],bottom,entry[2],w,e.angle);h.registerEntry?.(entry[0],bottom,entry[2],w,e.angle);h.refineOpening?.(entry[0],bottom+hh/2,entry[2],w,hh,e.angle,{kind:'door',arched:true});
  const radius=w/2,spring=bottom+hh-radius,pt=(x,y,d=.10)=>e.at(u+x/e.L,y,d),steps=16;
  quad('carpentry',pt(-radius,bottom),pt(radius,bottom),pt(radius,spring),pt(-radius,spring),0x6e5a42,[[0,0],[1,0],[1,2],[0,2]]);
  for(let i=0;i<steps;i++){const aa=i*Math.PI/steps,bb=(i+1)*Math.PI/steps;tri('carpentry',pt(0,spring),pt(radius*Math.cos(aa),spring+radius*Math.sin(aa)),pt(radius*Math.cos(bb),spring+radius*Math.sin(bb)),0x6e5a42);quad('ashlar',pt(radius*Math.cos(aa),spring+radius*Math.sin(aa),.17),pt(radius*Math.cos(bb),spring+radius*Math.sin(bb),.17),pt((radius+.29)*Math.cos(bb),spring+(radius+.29)*Math.sin(bb),.17),pt((radius+.29)*Math.cos(aa),spring+(radius+.29)*Math.sin(aa),.17),i%3?trim:0xc2a28a);}
  for(const sign of [-1,1])localBox(e,u+sign*(radius+.145)/e.L,(bottom+spring)/2,.29,spring-bottom,.28,trim,'ashlar',.17);
  for(let xx=-radius+.10;xx<radius;xx+=.13){const top=spring+Math.sqrt(Math.max(0,radius*radius-xx*xx));beam(pt(xx,bottom,.125),pt(xx,top-.035,.125),.012,.015,0x453d31);}
  for(const yy of [bottom+.38,bottom+1.18])if(yy<spring+.1)beam(pt(-radius+.06,yy,.145),pt(radius-.06,yy,.145),.06,.035,0x373e37);
  localBox(e,u+.12/e.L,bottom+1.0,.07,.075,.055,0x555447,'plain',.17);localBox(e,u,bottom-.03,w+.48,.12,.48,0xb9ac96,'ashlar',.18);
 }
 function balcony(e,u,floor,w=1.6,depth=.5){
  localBox(e,u,floor,w+.12,.13,depth+.16,0xb3aa97,'ashlar',depth/2+.12);
  const front=depth+.13,p=(xx,yy,zz=front)=>e.at(u+xx/e.L,yy,zz);
  beam(p(-w/2,floor+.92),p(w/2,floor+.92),.04,.04,0x303a35);beam(p(-w/2,floor+.13),p(w/2,floor+.13),.03,.03,0x303a35);
  for(let xx=-w/2;xx<=w/2+.001;xx+=.14)quad('plain',p(xx-.012,floor+.10),p(xx+.012,floor+.10),p(xx+.012,floor+.92),p(xx-.012,floor+.92),0x303a35);
  for(const sign of [-1,1]){beam(p(sign*w/2,floor+.92,.11),p(sign*w/2,floor+.92),.035,.035,0x303a35);beam(p(sign*w/2,floor-.06,.04),p(sign*w/2,floor-.45,front-.03),.04,.04,0x343e37);}
  counts.balconies++;
 }
 function flags(e,u,y){
  for(const [i,colors]of [[-1,[0xc7a239,0xa63e32,0xc7a239]],[0,[0xa72f27,0xe2b44a,0xa72f27]],[1,[0x345a8d,0x345a8d,0x345a8d]]]){
   const q=u+i*.29/e.L,start=e.at(q,y,.25),tip=e.at(q+i*.13/e.L,y+.75,1.02);beam(start,tip,.023,.023,0x8b8062);
   for(let stripe=0;stripe<3;stripe++){const a=lerp(y+.13,y+.70,stripe/3),b=lerp(y+.13,y+.70,(stripe+1)/3);quad('plain',e.at(q+i*.04/e.L,a,.49),e.at(q+(i*.04+.40)/e.L,a-.10,.70),e.at(q+(i*.04+.40)/e.L,b-.10,.70),e.at(q+i*.04/e.L,b,.49),colors[stripe]);}
  }
 }
 function lantern(e,u,y){h.lightAt?.(e.at(u,y+.27,.57));
  beam(e.at(u,y-.12,.12),e.at(u,y+.12,.55),.045,.045,0x353c35);
  localBox(e,u,y+.27,.30,.40,.27,0x92917b,'plain',.57);
  for(const side of [-1,1])beam(e.at(u+side*.15/e.L,y+.05,.70),e.at(u+side*.12/e.L,y+.48,.70),.022,.022,0x343b34);
  localBox(e,u,y+.50,.39,.055,.37,0x353b33,'plain',.57);
  const apex=e.at(u,y+.66,.57),a=e.at(u-.20/e.L,y+.52,.36),b=e.at(u+.20/e.L,y+.52,.36),c=e.at(u+.20/e.L,y+.52,.77),d=e.at(u-.20/e.L,y+.52,.77);
  for(const [p,q]of [[a,b],[b,c],[c,d],[d,a]])tri('plain',p,q,apex,0x414a3d);
 }
 function facade(house,roofY,eave){
  const profile=ROUTE_FACADES[house.id];if(!profile)return false;
  // Copy for decoration only; never attach the route profile to the frozen model.
  const list=edges({...house,referenceRoute:profile});list.sort((a,b)=>b.score-a.score);const front=list[0];if(!front)return true;
  counts.routeFacades=(counts.routeFacades||0)+1;const base=house.base,kind=profile.kind,masonryKey=['llano-green','llano-maroon','clock-house','pool-neighbour'].includes(kind)?'localMortar':'localRubble';
  const doorBase=(e,u,w)=>{const p=e.at(u,base,.10),step=e.at(u,base,.40);return h.doorLevel(p[0],Math.max(house.bottom+.08,Math.min(base,ground(step[0],step[2])+.07)),p[2],w,e.angle);};
  for(const e of list){
   panel(e,house.bottom+.01,eave-.02,kind==='long-rural'?0xe4d6bf:kind==='ochre-house'?0xeee1c7:0xf5eddf,masonryKey);
   const top=roofY([(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2]);if(top>eave+.1)tri(masonryKey,e.at(0,eave,.026),e.at(1,eave,.026),e.at(.5,top,.026),0xe3d5bc);
   // Deep exposed timber eaves, gutters and alternating corner quoins.
   beam(e.at(0,eave,.20),e.at(1,eave,.20),.15,.32,0x6a5943,'carpentry');
   for(let xx=.25;xx<e.L;xx+=.58)beam(e.at(xx/e.L,eave-.16,.05),e.at(xx/e.L,eave-.16,.46),.095,.14,0x6a5943,'carpentry');
   for(const u of [.015,.985])for(let yy=base+.22,j=0;yy<eave-.15;yy+=.42,j++)localBox(e,u,yy,j%2?.27:.46,.34,.13,j%3?0xc9b497:0xb9a58c,'ashlar',.060);
   beam(e.at(.015,base+.1,.22),e.at(.015,eave+.05,.22),.07,.075,0x625d51);beam(e.at(.015,eave-.10,.28),e.at(.985,eave-.10,.28),.085,.08,0x625d51);
   beam(e.at(0,base+2.66,.12),e.at(1,base+2.66,.12),.022,.025,0x3e433a);
   if(e!==front){
    if(kind==='fuentevilla-corner'&&e.L>4.5&&e.score>-.18){
     for(const u of [.25,.71])window(e,u,base+1.23,.56,.75,'bars',0xa58c75);
     window(e,.32,eave-1.10,.44,.61,'timber',0x9f896e);
    }else if(e.L>5&&e.score>-.1){
     window(e,.40,base+3.7,.73,1.05,'timber');
     if(kind==='river-corner')archDoor(e,.72,doorBase(e,.72,1.12),1.12,2.2);
    }
    continue;
   }
   const floor=u=>{const p=e.at(u,base,.5);return Math.max(house.bottom+.08,Math.min(base,(h.surfaceGround||ground)(p[0],p[2])+.09));},low=floor(.5),span=eave-low;
   if(kind==='clock-house'){
    rectDoor(e,.61,floor(.61),1.00,2.13,0x70573e);for(const u of [.17,.87])window(e,u,low+1.42,.83,1.17,'bars',0xb18c78);for(const u of [.16,.49,.82])window(e,u,eave-1.12,.77,.78,'roller',0xb18c78,0x89745e);
    h.nearOnly(()=>{
     for(const u of [.16,.49,.82])localBox(e,u,eave-.65,1.10,.154,.24,0x584638,'carpentry',.17);
     for(const u of [.17,.87]){
      localBox(e,u,low+2.10,1.21,.17,.24,0x5c4939,'carpentry',.18);
      for(const row of [-1,0,1])for(const side of [-1,1])localBox(e,u+side*.57/e.L,low+1.49+row*.36,row%2?.27:.20,.32,.11,0xac8272,'ashlar',.080);
     }
     for(const u of [.045,.970])for(let row=0;base+.23+row*.48<eave-.19;row++)localBox(e,u,base+.23+row*.48,row%2?.25:.46,.37,.09,row%3?0xab8371:0x9b7362,'ashlar',.065);
     for(const row of [.22,.50,.78])localBox(e,.61,floor(.61)+row,.026,.13,.06,0x423e37,'plain',.173);
     lantern(e,.96,base+2.74);
    });
   }else if(kind==='llano-green'){
    archDoor(e,.52,floor(.52),1.33,2.36,0xb48a78);for(const u of [.16,.85])window(e,u,low+1.25,.70,.92,'bars',0xb28e7c);
    for(const [f,hh]of [[.43,1.72],[.71,1.45],[.90,.78]])for(const u of [.17,.50,.83]){window(e,u,low+span*f,.83,hh,'greenShutter',0xb39480,0x96a68a);if(f<.85)balcony(e,u,low+span*f-hh/2-.08,1.08,.13);}
    lantern(e,.93,Math.min(eave-.65,base+2.55));
    plane('llanoPlate',...e.at(.07,base+2.48,.128),.63,.24,e.angle);

   }else if(kind==='llano-openings'){
    opening(e,.32,low+1.30,Math.min(2.3,e.L*.35),.85);rectDoor(e,.78,floor(.78),.90,2.05,0x69604c);
    for(const f of [.43,.76])for(const u of [.24,.73])opening(e,u,low+span*f,Math.min(1.07,e.L*.20),1.20);
   }else if(kind==='llano-maroon'){
    rectDoor(e,.51,floor(.51),Math.min(2.25,e.L*.40),2.1,0x747774);window(e,.13,low+1.05,.65,.82,'bars',0xb18c78);
    for(const u of [.19,.82]){
     const [x,,z]=e.at(u,base,.43),y=(h.surfaceGround??ground)(x,z);
     localBox(e,u,y+.43,Math.min(1.48,e.L*.22),.11,.41,0xb3a38c,'ashlar',.43);
     for(const sign of [-1,1])localBox(e,u+sign*.40/e.L,y+.20,.14,.38,.30,0x9b8a73,'ashlar',.43);
    }
    for(const f of [.40,.68])for(const u of [.18,.51,.84]){const hh=u===.51?1.65:1.13;window(e,u,low+span*f,.80,hh,'roller',0xb38d79,0x8f5656);if(u===.51)balcony(e,u,low+span*f-hh/2-.07,1.12,.22);}
    for(const u of [.18,.51,.84])window(e,u,eave-.52,.62,.39,'glass',0xb38d79);
   }else if(kind.startsWith('llano-ochre')){
    renderPanel(e,base+1.9,eave-.03,0xc9ad70);rectDoor(e,.37,floor(.37),1.40,2.15,0x655445);
    if(kind==='llano-ochre'){window(e,.52,low+span*.46,.83,1.82,'timber',0xb6a58c);window(e,.52,eave-1.1,.95,.90,'bars',0xb6a58c);}else{window(e,.30,low+span*.52,.64,.70,'timber');window(e,.73,eave-1.0,.63,.63,'timber');}
   }else if(kind==='fuentevilla-corner'){
    const threshold=floor(.69);
    renderPanel(e,eave-1.5,eave-.03,0xbfb19a);rectDoor(e,.69,threshold,.98,2.05,0x90816a);window(e,.27,low+1.48,.70,.91,'bars',0xb7a18a);
    h.numberPlaque?.(e.at(.69,threshold+2.35,.20),e.angle,'12');
    localBox(e,.69,threshold+1.65,.32,.27,.030,0x535348,'plain',.153);
    for(const k of [-1,0,1])localBox(e,.69+k*.093/e.L,threshold+1.65,.013,.26,.024,0x7d776a,'plain',.174);
    for(const[u,f]of [[.19,.57],[.69,.65],[.48,.86]])opening(e,u,low+span*f,.43,.54);
   }else if(kind==='fuentevilla-red'){
    for(const[u,f]of [[.22,.15],[.70,.20],[.26,.48],[.74,.52],[.30,.81],[.78,.84]])window(e,u,low+span*f,.58,.69,f<.6?'bars':'timber',0xab8271);
   }else if(kind==='pool-gallery'){
    const galleryY=low+span*.40;rectDoor(e,.24,floor(.24),1.60,2.12,0x65513c);rectDoor(e,.72,floor(.72),1.48,2.12,0x65513c);
    for(const u of [.18,.50,.82])window(e,u,galleryY+1.12,.95,1.77,'timber',0xb7ac96);
    localBox(e,.5,galleryY,e.L+.06,.17,1.05,0xc6bfae,'ashlar',.49);
    beam(e.at(0,galleryY+.93,.99),e.at(1,galleryY+.93,.99),.04,.04,0xd8d9cb);
    for(let xx=0;xx<e.L;xx+=.135)quad('plain',e.at((xx-.010)/e.L,galleryY+.09,.99),e.at((xx+.010)/e.L,galleryY+.09,.99),e.at((xx+.010)/e.L,galleryY+.91,.99),e.at((xx-.010)/e.L,galleryY+.91,.99),0xd1d6cb);
    for(const u of [0,.33,.66,1])localBox(e,u,galleryY+1.3,.095,2.6,.095,0xd5dacd,'plain',.99);
    quad('roofTile',e.at(-.02,galleryY+2.75,.02),e.at(1.02,galleryY+2.75,.02),e.at(1.02,galleryY+2.56,1.18),e.at(-.02,galleryY+2.56,1.18),0xbda78e);
    for(const u of [.24,.73])opening(e,u,eave-.62,.62,.37);
   }else if(kind==='pool-neighbour'){
    renderPanel(e,base+2.6,eave-.05,0xc9b7a3);rectDoor(e,.26,floor(.26),1.08,2.1);
    for(const f of [.38,.64,.86])for(const u of [.25,.72])window(e,u,low+span*f,.73,1.10,'roller',0xbca996,0x93a28d);balcony(e,.72,low+span*.64-.65,1.12,.23);
   }else
   if(kind==='townhall'){
    const sill=u=>{const p=e.at(u,base,.55);return Math.max(house.bottom+.08,Math.min(base,(h.surfaceGround||ground)(p[0],p[2])+.12));};
    archDoor(e,.20,sill(.20),1.15,2.12);archDoor(e,.55,sill(.55),1.63,2.62);
    window(e,.065,base+1.28,.66,.87,'bars',0xb98e78);window(e,.82,base+1.28,.84,1.05,'bars',0xb98e78);
    for(const u of [.17,.53,.86]){window(e,u,base+4.15,1.03,1.55,'roller',0xb99680,0x776354);balcony(e,u,base+3.31,u===.53?1.76:1.40,u===.53?.42:.20);}
    flags(e,.53,base+4.3);
    localBox(e,.36,base+1.49,.72,.80,.13,0xd1d0c3,'plain',.15);localBox(e,.36,base+1.49,.59,.65,.025,0x9ca39b,'plain',.23);
    for(const yy of [-.16,-.04,.08,.20])localBox(e,.36,base+1.49+yy,.37,.022,.01,0xd5d5c7,'plain',.25);
    lantern(e,.025,base+3.48);lantern(e,.975,base+3.48);
    localBox(e,.685,base+4.35,.43,.65,.12,0xbda78b,'ashlar',.13);localBox(e,.685,base+4.35,.25,.41,.022,0xa28d70,'plain',.21);
    counts.townhall=1;
   }else if(kind==='plaza-house'){
    const threshold=doorBase(e,.25,1.54),radius=.77,spring=threshold+2.55-radius;
    archDoor(e,.25,threshold,1.54,2.55,0xb59a7c);window(e,.66,base+1.20,1.18,.93,'bars',0xb99b7f);
    for(let stone=1;stone<9;stone++){
     const angle=stone*Math.PI/9;
     const joint=r=>e.at(.25+Math.cos(angle)*r/e.L,spring+Math.sin(angle)*r,.174);
     beam(joint(radius+.012),joint(radius+.283),.013,.011,0x89755c);
    }
    for(const side of [-1,1])for(let row=1;row<5;row++){
     const y=threshold+(spring-threshold)*row/5,center=.25+side*(radius+.145)/e.L;
     beam(e.at(center-.134/e.L,y,.312),e.at(center+.134/e.L,y,.312),.012,.012,0x8e785f);
    }
    localBox(e,.25,threshold+1.05,.037,2.05,.036,0x41382d,'carpentry',.14);
    for(const side of [-1,1])localBox(e,.25+side*.12/e.L,threshold+1.08,.054,.072,.036,0x454239,'plain',.18);
    window(e,.27,base+4.05,1.24,1.92,'bars',0xba927d);window(e,.67,base+4.05,1.40,1.92,'bars',0xba927d);
    for(const u of [.19,.46,.74])window(e,u,eave-.72,.59,.69,'timber',0xb9a48b);
   }else if(kind==='river-corner'){
    for(const u of [.19,.70])window(e,u,base+.73,.65,.74,'bars');
    for(const yy of [base+3.50,base+6.38])for(const [i,u]of [.18,.48,.78].entries())window(e,u,yy,.76,1.22,i===2&&yy>base+5?'glass':'timber');
    for(const u of [.18,.48,.78])window(e,u,eave-.70,.62,.63,'timber');
   }else if(kind==='long-rural'){
    for(const [u,yy,ww,hh]of [[.17,base+3.10,.82,1.25],[.39,base+3.00,.74,1.25],[.66,base+3.58,.78,1.26],[.86,base+3.65,.75,1.23]])window(e,u,yy,ww,hh,'roller',0xc2aa92);
    for(const u of [.20,.73])window(e,u,eave-.55,.46,.40,'timber');window(e,.40,base+1.0,.62,.67,'bars');
   }else{
    archDoor(e,.23,doorBase(e,.23,1.25),1.25,2.27);window(e,.72,base+1.3,.70,.90,'timber');
    for(const u of [.22,.66]){window(e,u,base+3.84,.84,1.50,'glass');window(e,u,base+6.36,.75,1.16,u===.22?'timber':'glass');}
    balcony(e,.66,base+3.02,1.6,.53);balcony(e,.22,base+5.70,1.15,.38);
    for(const u of [.15,.43,.75])if(eave-base>7.9)window(e,u,eave-.44,.40,.38,'timber');
   }
  }
  return true;
 }
 return{facade};
}
