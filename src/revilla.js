import {layApron} from './access-surfaces.js';
import {createTreeFinish} from './tree-finish.js';
import {leafCrownGeometry} from './visual-finish.js';
import * as THREE from 'three';
import {barbecueDirection} from './barbecue-frame.js';

// Hand-matched to the seven distinct user references. Positions follow BTA/OSM;

// facade proportions and the small barbecue offset remain visual estimates.

const PROFILES={

 918443:{type:'bar-yellow',height:10.35,floors:3,front:[-.74,.67],photos:[1,2]},

 922960:{type:'bar-red',height:10.35,floors:3,front:[-.74,.67],photos:[1,2]},

 922941:{type:'corner',height:8.4,floors:3,front:[-.79,.61],photos:[3]},

 917941:{type:'bodega',height:3.4,floors:1,front:[-.78,.63],photos:[1]},

 923444:{type:'cal-corner',height:8.15,floors:3,front:[-.53,.85],photos:[9]},

 918438:{type:'cal-stone',height:7.5,floors:3,front:[-.53,.85],photos:[9]},

 918921:{type:'cal-stone',height:7.5,floors:3,front:[-.53,.85],photos:[9]},

 923451:{type:'cal-stone',height:7.5,floors:3,front:[-.53,.85],photos:[9]},

 922947:{type:'cal-stone',height:7.5,floors:3,front:[-.53,.85],photos:[9],address:'Revilla 23'},

 918444:{type:'cal-red',height:9.85,floors:3,front:[-.53,.85],photos:[9]},

 917957:{type:'cal-low',height:7.0,floors:3,front:[-.53,.85],photos:[9]},

 918424:{type:'lavadero',height:2.45,floors:1,front:[.92,-.39],photos:[7,8]},

 923448:{type:'rural-shed',height:2.8,floors:1,front:[.8,-.6],photos:[7]},

 924429:{type:'rural-shed',height:2.7,floors:1,front:[.8,-.6],photos:[7]},

 9229451:{type:'valle-stone',height:8.6,floors:3,columns:1,front:[-.94,-.34],photos:[4,5],address:'Casa la Cal 1'},

 9229453:{type:'valle-tall',height:10.5,floors:3,front:[-.94,-.34],photos:[4,5],address:'Casa la Cal 3'},

 922955:{type:'valle-pale',height:7.0,floors:2,front:[-.94,-.34],photos:[4,5,6],address:'Casa la Cal 5'},

 917531:{type:'valle-cream',height:8.55,floors:3,front:[-.94,-.34],photos:[4,6],address:'Casa la Cal 9'},

 917936:{type:'valle-pale',height:5.7,floors:2,front:[-.94,-.34],photos:[6],address:'Casa la Cal 7, cuerpo posterior'},

 917952:{type:'valle-stone',height:7.5,floors:3,front:[-.94,-.34],photos:[4],address:'Casa la Cal 13'},

 923426:{type:'cal-low',height:7.0,floors:3,front:[-.94,-.34],photos:[9]}

};

// Cadastral parcels split one existing roof into street numbers 1 and 3.

// All coordinates stay in the original UTM frame; no block rotation is applied.

const CASA_CAL_PARCELS={"1":[[5.18,121.67],[10.65,123.99],[16.66,126.53],[16.15,127.88],[15.67,129.13],[12.1,138.49],[4.88,136.94],[7.32,129.51],[2.67,127.58],[-1.27,126.26],[-0.61,124.48],[1.5,123.13]],"3":[[4.88,136.94],[-4.49,134.93],[-1.27,126.26],[2.67,127.58],[7.32,129.51]]};

function addressParcels(original){return original.flatMap(h=>h.id!==922945?[{...h}]:Object.entries(CASA_CAL_PARCELS).map(([number,ring])=>({...h,id:9229450+Number(number),ring,x:ring.reduce((s,p)=>s+p[0],0)/ring.length,z:ring.reduce((s,p)=>s+p[1],0)/ring.length,addressParcel:true,sourceBtaId:922945})));}

function clip(ring,n,cut,sign){const out=[];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],da=a[0]*n[0]+a[1]*n[1]-cut,db=b[0]*n[0]+b[1]*n[1]-cut;if(da*sign>=-.00001)out.push(a);if(da*db<0){const t=da/(da-db);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}return out;}

export function applyRevillaProfiles(original,ground){

 const out=[];for(const h of addressParcels(original)){const profile=PROFILES[h.id];if(!profile){out.push({...h});continue;}

  const ring=h.ring,pr=ring.map(p=>p[0]*profile.front[0]+p[1]*profile.front[1]),max=Math.max(...pr),front=ring.filter((p,i)=>pr[i]>max-1.9),samples=front.length?front:ring;

  const base=samples.reduce((a,p)=>a+ground(p[0],p[1]),0)/samples.length;

  const house={...h,reference:{...profile,sourceId:h.id},height:profile.height,floors:profile.floors,base,bottom:Math.min(h.bottom,base-.2),noRoof:profile.type==='courtyard'||profile.type.startsWith('bar-')};

  if(profile.type==='corner'){

   const cut=max-4.0;for(const [sign,type,height]of [[1,'corner-garage',2.7],[-1,'corner-main',8.4]]){const part=clip(ring,profile.front,cut,sign);if(part.length<3)continue;out.push({...house,id:h.id*10+(sign===1?1:2),ring:part,x:part.reduce((s,p)=>s+p[0],0)/part.length,z:part.reduce((s,p)=>s+p[1],0)/part.length,height,reference:{...house.reference,type}});}

  }else out.push(house);

 }const bar=out.filter(h=>h.reference?.type.startsWith('bar-'));if(bar.length){const level=bar.reduce((s,h)=>s+h.base,0)/bar.length;for(const h of bar)h.base=level;}return out;

}

export function createRevilla(h,ground,structures,mapData){

 const{box,plane,beam,lightAt,quad,tri,meshInto,materials,makeMat,counts,registerEntry,refineOpening,nearOnly,windowLevel,doorLevel}=h;

 counts.referenceHouses=0;counts.fountains=0;counts.barbecues=0;

 function pickEdges(house,all=false){const edges=[];for(let i=0;i<house.ring.length;i++){const a=house.ring[i],b=house.ring[(i+1)%house.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<1.5)continue;let nx=-dz/len,nz=dx/len;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(inside(mx+nx*.05,mz+nz*.05,house.ring)){nx=-nx;nz=-nz;}const facing=nx*house.reference.front[0]+nz*house.reference.front[1];if(facing<.72&&!all)continue;if(structures.some(v=>v!==house&&Math.hypot(v.x-mx,v.z-mz)<35&&inside(mx+nx*.4,mz+nz*.4,v.ring)))continue;edges.push({a,b,dx,dz,len,nx,nz,mx,mz,angle:Math.atan2(nx,nz),facing});}return edges.sort((a,b)=>b.facing-a.facing||b.len-a.len);}

 function at(edge,t,y,depth=.055){return [edge.a[0]+edge.dx*t+edge.nx*depth,y,edge.a[1]+edge.dz*t+edge.nz*depth];}

 function panel(edge,low,high,shade,material='plaster',t0=0,t1=1){quad(material,at(edge,t0,low),at(edge,t1,low),at(edge,t1,high),at(edge,t0,high),shade,[[0,0],[edge.len/3,0],[edge.len/3,(high-low)/3],[0,(high-low)/3]]);}

 // Additive stone facing: leaves every opening, threshold and authoring ring unchanged.
 function localMasonry(e,low,high,key,tone=0xf3eee2){quad(key,at(e,0,low,.023),at(e,1,low,.023),at(e,1,high,.023),at(e,0,high,.023),tone,[[0,0],[e.len/3,0],[e.len/3,(high-low)/3],[0,(high-low)/3]]);}
 function sillWindow(edge,t,y,w=1.0,height=1.6,trim=0xcbb89a,shutters=false){const p=at(edge,t,y);box('plain',p[0],y,p[2],w+.25,height+.26,.11,trim,edge.angle);plane('window',p[0]+edge.nx*.062,y,p[2]+edge.nz*.062,w,height,edge.angle,0xffffff,shutters?2:0);counts.windows++;}

 function plazaFinish(house,edge,eave){
  const id=house.id,base=house.base;
  if(![9229451,9229453,922955,917531,917952,918444,918443,922960].includes(id)||edge.len<2.8)return;
  const ochre=id===918443||id===917531,red=id===922960||id===918444,tall=id===9229453,calFive=id===922955;
  const trim=red?0xa26655:ochre?0xc1a080:0xb5a089,wood=calFive?0x725742:0x594638;
  const block=(t,y,w,height,depth,color,material='plain',stand=.08)=>{const p=at(edge,t,y,stand);box(material,p[0],p[1],p[2],w,height,depth,color,edge.angle);};
  nearOnly(()=>{
   for(let along=.22;along<edge.len-.11;along+=.49)beam(at(edge,along/edge.len,eave-.144,.02),at(edge,along/edge.len,eave-.144,.31),.079,.10,wood,'carpentry');
   if(red||ochre||calFive){
    for(const side of [.028,.972]){
     for(let row=0;base+.22+row*.43<eave-.19;row++)block(side,base+.24+row*.43,row%2?.28:.39,.37,.09,trim,'ashlar',.031);
    }
   }
   if(tall){
    for(const y of [base+4.0,base+6.85])for(const t of [1/6,.5,5/6]){
     block(t,y+1.00,1.26,.083,.15,wood,'carpentry',.14);
     block(t,y-.88,1.24,.103,.25,trim,'ashlar',.20);
    }
    for(const t of [.22,.78]){
     const p=at(edge,t,base+2.74,.19);
     beam(p,at(edge,t,base+2.49,.31),.085,.102,wood,'carpentry');
    }
   }
   if(calFive){
    for(const t of [.25,.75]){
     const leftIsTowardEnd=edge.dx*edge.nz-edge.dz*edge.nx<0,wide=leftIsTowardEnd?t>.5:t<.5,w=wide?1.85:1.05;
     for(const side of [-1,1])block(t+side*(w*.5+.092)/edge.len,base+1.08,.17,2.18,.12,trim,'ashlar',.165);
     if(!h.plazaPreview){block(t,base+2.236,w+.34,.15,.15,trim,'ashlar',.17);continue;}
     block(t,base+2.255,w+.34,.17,.19,trim,'demoAshlar',.17);
     const carved=at(edge,t,base+2.242,.266);
     beam([carved[0]-Math.cos(edge.angle)*(w*.5+.12),carved[1],carved[2]+Math.sin(edge.angle)*(w*.5+.12)],[carved[0]+Math.cos(edge.angle)*(w*.5+.12),carved[1],carved[2]-Math.sin(edge.angle)*(w*.5+.12)],.026,.018,0xa48e75,'demoAshlar');
     for(const side of [-1,1])for(let row=1;row<=5;row++)block(t+side*(w*.5+.092)/edge.len,base+.09+row*.36,.168,.013,.022,0x9c8c75,'demoAshlar',.233);
    }
    for(const t of [.25,.75]){
     if(!h.plazaPreview){
      block(t,base+3.26,1.30,.105,.27,trim,'ashlar',.21);
      block(t,base+5.88,1.06,.08,.23,trim,'ashlar',.20);
      continue;
     }
     block(t,base+3.26,1.36,.117,.30,trim,'demoAshlar',.21);
     block(t,base+5.881,1.13,.087,.26,trim,'demoAshlar',.20);
     block(t,base+5.812,1.01,.028,.20,0x9a8b76,'demoAshlar',.20);
     for(const [center,width,height]of [[4.2,1.03,1.72],[6.25,.90,.65]]){
      for(const side of [-1,1])block(t+side*(width*.5+.065)/edge.len,base+center,.107,height+.18,.115,trim,'demoAshlar',.122);
      block(t,base+center+height*.5+.073,width+.223,.123,.14,trim,'demoAshlar',.139);
      block(t,base+center-height*.5-.028,width+.17,.041,.045,0x8c7c69,'demoAshlar',.208);
     }
    }
   }
   if(id===917531){
    for(const t of [.25,.75])block(t,base+3.19,1.25,.13,.22,0xbbab93,'ashlar',.23);
   }
   if(h.plazaPreview){
    if(tall){
     for(const t of [1/6,.5,5/6])for(const y of [base+4.0,base+6.85]){
      block(t,y+.928,1.26,.084,.173,0x504237,'demoWood',.19);
      block(t,y-.88,1.27,.079,.28,0x9b8672,'demoAshlar',.23);
     }
    }else if(id===917531){
     for(const t of [.25,.75])for(const y of [base+4.1,base+6.8]){
      for(const side of [-1,1])block(t+side*.61/edge.len,y,.13,1.94,.09,0xb49b80,'demoAshlar',.107);
      block(t,y+.93,1.35,.105,.15,0xb79c82,'demoAshlar',.143);
     }
     for(const y of [base+2.88,base+5.44]){
      const a=at(edge,.03,y,.109),b=at(edge,.97,y,.109);beam(a,b,.055,.079,0xba9c79,'demoAshlar');
     }
    }else if([9229451,917952].includes(id)){
     for(const t of id===9229451?[.5]:[.25,.75]){
      block(t,base+3.26,1.28,.116,.25,0xa99a85,'demoAshlar',.21);
      const upper=house.height>6.6;
      if(upper)block(t,base+5.87,1.09,.075,.22,0x9d8d77,'demoAshlar',.16);
     }
    }
   }
   if(red||ochre||tall||calFive)beam(at(edge,.05,base+2.55,.18),at(edge,.95,base+2.49,.18),.018,.021,0x44433a);
   const down=.94;
   if(!tall){beam(at(edge,down,base+.22,.22),at(edge,down,eave-.12,.22),.048,.053,0x47463e);beam(at(edge,down,eave-.12,.22),at(edge,down,eave-.07,.29),.048,.052,0x47463e);}
  });
  counts.plazaFinish=(counts.plazaFinish||0)+1;
 }

 function rail(edge,t,y,w,depth=.52,flowers=false){const p=at(edge,t,y,depth/2+.09),co=Math.cos(edge.angle),si=Math.sin(edge.angle);box('plain',p[0],y-.08,p[2],w,.14,depth,0xa99477,edge.angle);const a=[p[0]-co*w/2+edge.nx*depth/2,y+.82,p[2]+si*w/2+edge.nz*depth/2],b=[p[0]+co*w/2+edge.nx*depth/2,y+.82,p[2]-si*w/2+edge.nz*depth/2];beam(a,b,.045,.045,0x34433b);const n=Math.max(4,Math.ceil(w/.23));for(let i=0;i<=n;i++){const t=i/n,pt=[a[0]+t*(b[0]-a[0]),y,a[2]+t*(b[2]-a[2])];beam(pt,[pt[0],y+.82,pt[2]],.025,.025,0x34433b);}for(const sign of [-1,1]){const x=p[0]+sign*co*w/2,z=p[2]-sign*si*w/2;beam([x-edge.nx*depth/2,y+.82,z-edge.nz*depth/2],[x+edge.nx*depth/2,y+.82,z+edge.nz*depth/2],.045,.045,0x34433b);}counts.balconies++;if(flowers){box('plain',p[0]+edge.nx*depth/2,y+.57,p[2]+edge.nz*depth/2,w*.8,.18,.18,0x815d44,edge.angle);for(let i=0;i<5;i++){const o=(i/4-.5)*w*.7,xx=p[0]+co*o+edge.nx*depth/2,zz=p[2]-si*o+edge.nz*depth/2;meshInto('plain',new THREE.IcosahedronGeometry(.12,0),xx,y+.77,zz,i%2?0xb84d4e:0x638455);}}}

 function archDoor(edge,t,y,w,height){const w0=at(edge,t,y,.13);y=doorLevel(w0[0],y,w0[2],w,edge.angle);const p=at(edge,t,y+height/2,.13);plane('door',p[0],p[1],p[2],w,height,edge.angle);const centerY=y+height-w/2;for(let i=0;i<9;i++){const a=i*Math.PI/9,b=(i+1)*Math.PI/9;const point=(r,ang)=>[p[0]+Math.cos(edge.angle)*r*Math.cos(ang),centerY+r*Math.sin(ang),p[2]-Math.sin(edge.angle)*r*Math.cos(ang)];quad('ashlar',point(w/2,a),point(w/2,b),point(w/2+.22,b),point(w/2+.22,a),0xc7ad8f);}}

 function fascia(edge,y){beam(at(edge,0,y,.14),at(edge,1,y,.14),.18,.28,0x5f4934);}

 function facade(house,roofY,eave){if(!house.reference)return false;counts.referenceHouses++;const type=house.reference.type,base=house.base,fronts=pickEdges(house),all=pickEdges(house,true),front=fronts[0]||all[0];if(!front)return true;

  if(type==='lavadero'){fountain(house,front);return true;}

  if(house.id===922947){revilla23(house,fronts,all,eave);return true;}

  if(house.id===917936){casaCal7(house,front,all,eave);return true;}

  if(type==='courtyard')return true;

  if(type==='rural-shed'){const p=at(front,.5,base+1.05);plane('door',p[0],p[1],p[2],1.8,2.1,front.angle,0xb5a38b);return true;}

  if(type.startsWith('cal-')){calHouse(house,fronts,all,eave);return true;}

  for(const e of all){fascia(e,eave);if(type.startsWith('bar-')){localMasonry(e,house.bottom,eave-.01,'localMortar',0xf7f3e8);

    // Thin coloured bands frame the stone panels instead of repainting the complete wall.

    const tint=type==='bar-yellow'?0xd7b66d:0xb96f65;

    for(const y of [base+2.7,base+5.55,base+8.35])panel(e,y,y+.20,tint,'plain');

    for(const t of [0,1]){const p=at(e,t,base+house.height/2,.035);box('plain',p[0],p[1],p[2],.28,house.height,.10,tint,e.angle);}

    const columns=e.facing>.72?2:Math.max(1,Math.round(e.len/3.4));for(let k=0;k<columns;k++){const t=(k+.5)/columns;for(const y of [base+1.3,base+4.12,base+6.92]){
     if(y===base+1.3&&e.facing>.72&&k===columns-1)continue;
     const q=at(e,t,y),level=windowLevel(q[0],y,q[2],1.05,1.94,e.angle,Math.min(eave,y+1.68));
     if(level!==null)sillWindow(e,t,level,1.05,1.94,tint);
    }sillWindow(e,t,base+9.30,.78,.64,tint);if(e.facing>.72){rail(e,t,base+5.99,1.15,.23);}}

    rail(e,.5,base+3.18,Math.max(1.3,e.len-.5),.60,true);

   }else if(type==='corner-garage'){

    if(e.facing>.72){for(const t of [.26,.72]){const p=at(e,t,base,.025),w=Math.min(2.3,e.len*.35),bottom=doorLevel(p[0],base,p[2],w,e.angle);plane('door',p[0],bottom+1.125,p[2],w,2.25,e.angle,0x8e7a64);box('plain',p[0],bottom+2.37,p[2],Math.min(2.6,e.len*.4),.25,.20,0x62503b,e.angle);}}

   }else{

    if(type==='valle-cream')panel(e,base+.7,base+house.height-.05,0xe6d4a7);

  if(type==='valle-pale')panel(e,base+.10,base+house.height-.1,0xf0ece1,'localMortar');
  if(type==='valle-tall')localMasonry(e,house.bottom,eave-.02,'localRubble',0xf0e4d3);

    if(type==='corner-main'&&e.facing<.1)panel(e,base+5.8,base+house.height,0xddd1b6);

    if(e.facing<.15&&e.len<5)continue;

    const count=house.reference.columns??(type==='valle-tall'?3:type==='valle-pale'||type==='valle-cream'||type==='valle-stone'?2:Math.min(3,Math.max(1,Math.round(e.len/3.2))));

    const levels=type==='valle-tall'?[base+4.0,base+6.85,base+9.25]:type==='valle-cream'?[base+1.3,base+4.1,base+6.8]:type==='valle-low'||type==='bodega'?[base+1.35]:[base+1.35,base+4.2,...(house.height>6.6?[base+6.25]:[])];

    for(let row=0;row<levels.length;row++){const attic=type==='valle-tall'&&row===2||type==='valle-pale'&&row===2;for(let k=0;k<count;k++){if(row===0&&type!=='valle-tall'&&e.facing>.72&&(type==='valle-pale'||k===Math.floor(count*(type==='valle-cream'||type==='corner-main'?.3:.45))))continue;const t=(k+.5)/count;const w=attic?.9:1.03,height=attic?.65:1.72,q=at(e,t,levels[row]);if(row===0&&type==='corner-main'&&e===front&&Math.abs(t-.30)*e.len<w*.5+.80)continue;const windowY=windowLevel(q[0],q[1],q[2],w,height,e.angle,Math.min(eave,levels[row]+1.65));if(windowY===null)continue;sillWindow(e,t,windowY,w,height,type==='valle-cream'?0xc9ac89:type==='valle-tall'?0xb4a68f:0xcbbb9e,type==='valle-cream');if(type==='valle-tall'){const a=at(e,t,levels[row]+(attic?.42:.98),.13);box('plain',a[0],a[1],a[2],attic?1.15:1.35,.18,.17,0x69533e,e.angle);}if(e.facing>.72&&!attic&&row>0||type==='valle-tall'&&row<2&&e.facing>.72)rail(e,t,levels[row]-.9,1.35,.35,true);}}

   }

  }

  // Street View, Casa la Cal, September 2024: stone benches and dark attic slots.
   plazaFinish(house,front,eave);
   if(house.id===922955)for(const t of [.06,.5,.94]){const q=at(front,t,base,.62),seat=ground(q[0],q[2])+.44,w=t===.5?1.1:.8;box('stone',q[0],seat,q[2],w,.12,.36,0xb8ad95,front.angle,true);for(const side of [-1,1]){const r=at(front,t+side*(w*.35)/front.len,base,.62);box('stone',r[0],seat-.23,r[2],.15,.40,.29,0x998f7b,front.angle);}}
  if(house.id===9229453)for(const t of [1/6,.5,5/6]){const q=at(front,t,base+9.25,.16);plane('plain',q[0],q[1],q[2],.89,.64,front.angle,0x242a22);for(let k=-2;k<=2;k++){const r=at(front,t+k*.16/front.len,base+9.25,.18);box('plain',r[0],r[1],r[2],.018,.62,.025,0x393e32,front.angle);}const f=at(front,t,base+8.84,.29);box('carpentry',f[0],f[1],f[2],.98,.17,.30,0x746049,front.angle);for(let k=-3;k<=3;k++){const r=at(front,t+k*.12/front.len,base+8.98,.32);box('plain',r[0],r[1],r[2],.11,.12,.12,k%3?0xb56b70:0xe6dccc);}}

  if(type.startsWith('bar-')){

   const p=at(front,.78,base+1.16);plane('door',p[0]+front.nx*.06,p[1],p[2]+front.nz*.06,1.10,2.35,front.angle);

   if(type==='bar-yellow'){const q=at(front,.065,base+2.78,.16);plane('revillaPlate',q[0],q[1],q[2],.43,.215,front.angle);counts.referenceStreetPlates=(counts.referenceStreetPlates||0)+1;}
   if(type==='bar-red')awning(front,base+2.65);

  }else if(type==='valle-tall'){

   const p=at(front,.5,base);const y=doorLevel(p[0],base+.025,p[2],2.3,front.angle);plane('door',p[0],y+1.325,p[2],2.3,2.65,front.angle);box('plain',p[0],y+2.74,p[2],2.7,.27,.21,0x5a4737,front.angle);

  }else if(type==='corner-main')archDoor(front,.3,base,1.20,2.5);

  else if(type==='valle-cream'){const p=at(front,.25,base+1.27,.14);plane('door',p[0],p[1],p[2],1.55,2.55,front.angle);}

  else if(type!=='corner-garage'){for(const t of type==='valle-pale'?[.25,.75]:[.45]){const p=at(front,t,base+1.08,.13);const right=front.dx*front.nz-front.dz*front.nx>0?t>.5:t<.5;plane('door',p[0],p[1],p[2],house.id===922955&&!right?1.85:1.05,2.20,front.angle,house.id===922955&&h.plazaPreview?(right?0xaa8e78:0x96765f):0xffffff);}}

  if(['corner-main','valle-tall'].includes(type)){for(const off of [-1.5,1.5]){const x=house.x+off,z=house.z,y=roofY([x,z]);box('plaster',x,y+.8,z,.65,1.6,.65,0xc5b293);box('plain',x,y+1.64,z,.85,.12,.85,0x53584b);}}

  return true;

 }

 function awning(e,y){const w=Math.min(5,e.len-.3),center=at(e,.5,y,1.0),co=Math.cos(e.angle),si=Math.sin(e.angle);for(let i=0;i<18;i++){const u=-w/2+i*w/18,a=[center[0]+u*co-e.nx*.85,y+.15,center[2]-u*si-e.nz*.85],b=[a[0]+w/18*co,a[1],a[2]-w/18*si],c=[b[0]+e.nx*1.7,y-.16,b[2]+e.nz*1.7],d=[a[0]+e.nx*1.7,y-.16,a[2]+e.nz*1.7];quad('plain',a,b,c,d,i%2?0xe8dcc3:0xa36055);quad('plain',d,c,[c[0],c[1]-.20,c[2]],[d[0],d[1]-.20,d[2]],i%2?0xe8dcc3:0xa36055);}}

 function calHouse(house,fronts,all,eave){const y=house.base,type=house.reference.type;for(const e of all)fascia(e,eave);for(const e of fronts){

   const red=type==='cal-red';panel(e,y+.12,eave-.05,red?0xcbb29d:0xe0d4bd,'stone');

   const cols=red?2:1;

   for(let row=0;row<3;row++)for(let k=0;k<cols;k++){const t=(k+.5)/cols,yy=y+(red?[1.25,4.0,6.75]:[1.3,3.95,6.55])[row];if(row===0&&k===0)continue;

    const small=!red&&row===2,w=small?.52:.87,height=small?.68:1.52,q=at(e,t,yy);
    const fitted=windowLevel(q[0],yy,q[2],w,height,e.angle,Math.min(eave,yy+1.45));
    if(fitted!==null)sillWindow(e,t,fitted,w,height,0xa7997d);

    if(red&&row>0){const a=at(e,t,yy+.86,.17);box('plain',a[0],a[1],a[2],1.02,.18,.17,0x5e8167,e.angle);rail(e,t,yy-.82,1.08,.16);}

   }

   if(red)for(const t of [.25,.75])sillWindow(e,t,y+8.85,.47,.62,0xa7997d);

   const a=at(e,red?.55:.40,y+1.15,.14);plane('door',a[0],a[1],a[2],red?1.65:1.12,2.30,e.angle,red?0x9d9180:type==='cal-corner'?0xb2c2a5:0xc6b6a0);

   if(type==='cal-corner')rail(e,.52,y+3.12,1.1,.25);

   if(type==='cal-stone'){const a=at(e,.75,y+1.4,.16);box('plain',a[0],a[1],a[2],1.15,.65,.035,0x333b33,e.angle);for(let i=0;i<6;i++){const u=(i/5-.5)*1.1,co=Math.cos(e.angle),si=Math.sin(e.angle);beam([a[0]+u*co,y+1.1,a[2]-u*si],[a[0]+u*co,y+1.7,a[2]-u*si],.025,.025,0x817e6b);}}

  }}

 function facadeEdge(a,b,hint){const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);let nx=-dz/len,nz=dx/len;if(nx*hint[0]+nz*hint[1]<0){nx=-nx;nz=-nz;}return{a,b,dx,dz,len,nx,nz,mx:(a[0]+b[0])/2,mz:(a[1]+b[1])/2,angle:Math.atan2(nx,nz)};}

 function stoneFacing(e,low,high,seed){let s=seed>>>0;const r=()=>((s=(s*1664525+1013904223)>>>0)/4294967296),pt=(u,y,d=.175)=>at(e,u/e.len,y,d);quad('plain',pt(0,low,.17),pt(e.len,low,.17),pt(e.len,high,.17),pt(0,high,.17),0xb9b09a);let row=0;for(let y=low;y<high;row++){const hh=Math.min(high-y,.16+r()*.11);for(let x=-(row%2)*.27;x<e.len;){const w=.21+r()*.34,x0=Math.max(.007,x+.009),x1=Math.min(e.len-.007,x+w-.009);if(x1>x0+.06){const h0=y+.008,h1=y+hh-.008,shade=new THREE.Color().setHSL(.06+r()*.05,.08+r()*.17,.46+r()*.17).convertSRGBToLinear(),poly=[[x0+.012,h0+.008],[x1-.014,h0+r()*.018],[x1,h0+hh*.40],[x1-.010,h1-.006],[x0+.018,h1],[x0,h0+hh*.45]];for(let i=1;i<poly.length-1;i++)tri(seed===7007?'localLimestone':'localRubble',pt(...poly[0]),pt(...poly[i]),pt(...poly[i+1]),shade.clone().lerp(new THREE.Color(seed===7007?0xe7e6d7:0xe7d8be),.64));}x+=w;}

   y+=hh;}

 }

 function insetOpening(e,t,y,w,h,{boarded=false,bars=false,wood=0x6d5945}={}){const p=at(e,t,y,.22),co=Math.cos(e.angle),si=Math.sin(e.angle),local=(u,v,dep=.04)=>[p[0]+u*co+e.nx*dep,y+v,p[2]-u*si+e.nz*dep];box('plain',p[0],y,p[2],w+.14,h+.14,.07,0xb4a58d,e.angle);let a=local(0,0);box('plain',a[0],a[1],a[2],w,h,.04,0x303c35,e.angle);

  if(boarded){for(let i=0;i<7;i++){const a=local((i/7-.5)*w+w/14,0,.07);box('plain',a[0],a[1],a[2],w/7-.012,h-.06,.025,i%2?0x93816c:0x7e6c57,e.angle);}for(const v of [-h*.28,h*.28])beam(local(-w*.44,v,.095),local(w*.44,v,.095),.045,.045,0x5d5346);}

  else{a=local(0,0,.055);box('plain',a[0],a[1],a[2],w-.10,h-.10,.025,0x6f8178,e.angle);for(const u of [-w/2+.025,0,w/2-.025])beam(local(u,-h/2,.08),local(u,h/2,.08),.045,.045,wood);for(const v of [-h/2+.025,0,h/2-.025])beam(local(-w/2,v,.08),local(w/2,v,.08),.045,.045,wood);}

  refineOpening?.(p[0]+e.nx*.055,y,p[2]+e.nz*.055,w,h,e.angle,{kind:'window'});
  if(bars){for(let i=0;i<6;i++){const u=(i/5-.5)*w*.88;beam(local(u,-h*.49,.13),local(u,h*.49,.13),.022,.025,0x354138);}beam(local(-w/2,0,.13),local(w/2,0,.13),.025,.025,0x354138);}counts.windows++;

 }

 function numberPlate(e,t,y,number){const text=String(number),width=.08+text.length*.09,p=at(e,t,y,.34),co=Math.cos(e.angle),si=Math.sin(e.angle),point=(u,v)=>[p[0]+u*co+e.nx*.035,y+v,p[2]-u*si+e.nz*.035];box('plain',p[0],y,p[2],width,.18,.035,0xe6e7d9,e.angle);const glyphs={'7':[[[-.03,.055],[.03,.055],[-.01,-.055]]],'2':[[[-.03,.045],[0,.06],[.03,.04],[.025,.015],[-.03,-.055],[.035,-.055]]],'3':[[[-.03,.05],[.025,.055],[.035,.025],[0,0],[.035,-.02],[.025,-.055],[-.03,-.05]]]};[...text].forEach((c,i)=>{const shift=(i-(text.length-1)/2)*.09;for(const line of glyphs[c]||[])for(let j=0;j<line.length-1;j++)beam(point(line[j][0]+shift,line[j][1]),point(line[j+1][0]+shift,line[j+1][1]),.012,.012,0x263c46);});}

 function revilla23(house,fronts,all,eave){const y=house.base;for(const e of all)fascia(e,eave);const hint=house.reference.front,tx=hint[1],tz=-hint[0],points=fronts.flatMap(e=>[e.a,e.b]).sort((a,b)=>(a[0]*tx+a[1]*tz)-(b[0]*tx+b[1]*tz));if(points.length<2)return;const whole=facadeEdge(points[0],points.at(-1),hint),split=[whole.a[0]+whole.dx*.36,whole.a[1]+whole.dz*.36],left=facadeEdge(whole.a,split,hint),main=facadeEdge(split,whole.b,hint);

  // Keep the narrow neighbouring frontage distinct; no extra doors on number 23.

  stoneFacing(left,y+.02,eave-.10,2301);const door=at(left,.53,y+1.12,.23);box('plain',door[0],door[1],door[2],1.03,2.24,.06,0x41644f,left.angle);registerEntry?.(door[0],y,door[2],1.03,left.angle);refineOpening?.(door[0]+left.nx*.031,door[1],door[2]+left.nz*.031,1.03,2.24,left.angle,{kind:'door'});for(const v of [-.65,.60])beam(at(left,.39,y+1.12+v,.28),at(left,.67,y+1.12+v,.28),.04,.035,0x37513e);insetOpening(left,.53,y+4.0,.80,1.65,{wood:0x65513a});rail(left,.53,y+3.13,1.0,.22);insetOpening(left,.53,y+6.5,.40,.65,{wood:0x6b5b46});

  stoneFacing(main,y+.02,eave-.10,2323);insetOpening(main,.39,y+1.12,1.05,.72,{bars:true,wood:0x615749});insetOpening(main,.38,y+3.95,.92,1.03,{boarded:true});insetOpening(main,.82,y+3.85,.28,.63,{wood:0x544d3d});

  beam(at(whole,0,y+2.72,.30),at(whole,1,y+2.72,.30),.035,.035,0x3d3d32);beam(at(main,.985,y+.05,.30),at(main,.985,eave+.12,.30),.055,.055,0x44463b);for(let u=.2;u<whole.len;u+=.66){const p=at(whole,u/whole.len,eave-.12,.26);box('plain',p[0],p[1],p[2],.11,.13,.34,0x6b523a,whole.angle);}numberPlate(main,.10,y+1.75,23);

 }

 function casaCal7(house,front,all,eave){const y=house.base;for(const e of all){fascia(e,eave);if(e!==front&&e.len>3.2)insetOpening(e,.55,y+3.7,.53,.82,{wood:0x6b5943});}stoneFacing(front,y+.02,eave-.12,7007);insetOpening(front,.20,y+1.43,.60,.75,{bars:true});insetOpening(front,.29,y+3.95,.67,1.05,{wood:0x715940});insetOpening(front,.72,y+3.95,.67,1.05,{wood:0x715940});const opening=at(front,.66,y,.23),sill=doorLevel(opening[0],y-.04,opening[2],1.17,front.angle),p=at(front,.66,sill+1.14,.23),co=Math.cos(front.angle),si=Math.sin(front.angle);box('plain',p[0],p[1],p[2],1.17,2.28,.08,0xb3a38b,front.angle);registerEntry?.(p[0],sill,p[2],1.17,front.angle);refineOpening?.(p[0]+front.nx*.08,p[1],p[2]+front.nz*.08,1.17,2.28,front.angle,{kind:'door'});for(let i=0;i<8;i++){const u=(i/8-.5)*.98+.98/16;box('plain',p[0]+co*u+front.nx*.07,p[1],p[2]-si*u+front.nz*.07,.98/8-.009,2.10,.04,i%2?0x596f6a:0x4d6461,front.angle);}for(const v of [-.72,.64])beam(at(front,.58,p[1]+v,.35),at(front,.74,p[1]+v,.35),.045,.04,0x354d45);}

 function garden(house,e){const y=house.base,width=Math.min(3.5,e.len-.3),p=at(e,.5,y,0),co=Math.cos(e.angle),si=Math.sin(e.angle),point=(u,h,d=0)=>[p[0]+co*u+e.nx*d,y+h,p[2]-si*u+e.nz*d],iron=0x3e584c;

  for(const s of [-1,1]){let a=point(s*(width/2+.18),1.12);box('ashlar',a[0],a[1],a[2],.38,2.25,.40,0xc2baa5,e.angle);a=point(s*(width/2+.18),2.29);box('plain',a[0],a[1],a[2],.45,.08,.47,0xc2b89f,e.angle);a=point(s*(width/2+.18),2.35);box('plain',a[0],a[1],a[2],.34,.04,.35,0xb7ae97,e.angle);}

  for(const side of [-1,1]){const mid=side*width/4,a=point(mid,.40,.02);box('plain',a[0],a[1],a[2],width/2-.045,.51,.055,iron,e.angle);const diamond=[[mid-.21,.40],[mid,.56],[mid+.21,.40],[mid,.24],[mid-.21,.40]];for(let i=0;i<4;i++)beam(point(...diamond[i],.065),point(...diamond[i+1],.065),.025,.025,0x819184);for(let i=0;i<10;i++){const u=mid+(i/9-.5)*(width/2-.08);beam(point(u,.16,.05),point(u,1.90,.05),.022,.025,iron);tri('plain',point(u-.045,1.89,.05),point(u+.045,1.89,.05),point(u,2.01,.05),iron);}for(const h of [.14,.67,1.16,1.87])beam(point(mid-width/4+.025,h,.05),point(mid+width/4-.025,h,.05),.035,.035,iron);for(let i=0;i<10;i++){const u0=mid-width*.21+i*width*.042,u1=u0+width*.042,h0=1.60+.17*Math.sin(i*Math.PI/10),h1=1.60+.17*Math.sin((i+1)*Math.PI/10);beam(point(u0,h0,.055),point(u1,h1,.055),.023,.023,iron);}}

  numberPlate(e,.5-(width/2+.18)/e.len,y+1.66,7);

 }

 function fountain(house,e){counts.fountains++;const y=house.base,p=at(e,.5,y,.16),co=Math.cos(e.angle),si=Math.sin(e.angle),normal=[e.nx,e.nz],pos=(u,v,h)=>[p[0]+u*co+v*normal[0],y+h,p[2]-u*si+v*normal[1]];

  panel(e,y+.1,y+house.height-.08,0xf1e7d4,'localLimestone');

  const b=(u,v,h,w,hh,d,c,key='ashlar',solid=false)=>{const a=pos(u,v,h);box(key,a[0],a[1],a[2],w,hh,d,c,e.angle,solid);};

  const basin=(u,w,depth)=>{b(u,.46,.23,w,.16,depth,0x9f9d87);b(u,.46+depth/2,.47,w,.48,.13,0xb5b09c,'ashlar',true);for(const s of [-1,1])b(u+s*w/2,.46,.47,.13,.48,depth,0xb5b09c,'ashlar',true);const a=pos(u-w/2+.1,.46-depth/2+.05,.47),bb=pos(u+w/2-.1,.46-depth/2+.05,.47),c=pos(u+w/2-.1,.46+depth/2-.1,.47),d=pos(u-w/2+.1,.46+depth/2-.1,.47);quad('plain',a,bb,c,d,0x5d6250);const v=.46+depth/2+.072;quad('fountainDamp',pos(u-w/2+.035,v,.25),pos(u+w/2-.035,v,.25),pos(u+w/2-.035,v,.69),pos(u-w/2+.035,v,.69),0xffffff);};

  basin(0,2.15,1.0);basin(-2.0,1.8,.65);basin(2.0,1.8,.65);b(0,.03,1.02,2.5,.72,.22,0x9f9e88);

  quad('fountainDamp',pos(-1.18,.148,.68),pos(1.18,.148,.68),pos(1.18,.148,1.36),pos(-1.18,.148,1.36),0xffffff);
  // Rolled eave tiles follow the present roof edge; no roof height or slope changes.
  for(let u=.10;u<e.len-.05;u+=.17){const g=new THREE.CylinderGeometry(.070,.070,.24,8,1,true,0,Math.PI);g.rotateX(-Math.PI/2);const q=at(e,u/e.len,y+house.height+.02,.06);meshInto('plain',g,q[0],q[1],q[2],[0xb0a68e,0x9f9d88,0xb6a38b][Math.floor(u/.17)%3],e.angle);}
  for(let i=0;i<12;i++){const a=i*Math.PI/12,bb=(i+1)*Math.PI/12;quad('ashlar',pos(1.25*Math.cos(a),.16,1.23+.34*Math.sin(a)),pos(1.25*Math.cos(bb),.16,1.23+.34*Math.sin(bb)),pos(1.40*Math.cos(bb),.16,1.23+.47*Math.sin(bb)),pos(1.40*Math.cos(a),.16,1.23+.47*Math.sin(a)),0xa6a38e);}

  mapData.interactions??={};
  mapData.interactions.fountainJets=[-.72,0,.72].map(u=>{
   beam(pos(u,.17,1.16),pos(u,.39,1.16),.065,.065,0x7d6a48);
   beam(pos(u,.385,1.16),pos(u,.412,1.16),.052,.052,0x7d6a48);
   return{start:pos(u,.412,1.139),end:pos(u,.66,.476)};
  });

  // The new side view shows a timber window and a pedestrian door on the
  // barbecue side of the lavadero. Only decoration is attached to this wall.
  const side=pickEdges(house,true).filter(v=>v!==e).sort((a,b)=>b.nz-a.nz)[0];
  if(side){
   localMasonry(side,house.bottom,y+house.height-.025,'localLimestone',0xefe6d4);
   const sill=at(side,.73,y,.10),bottom=Math.max(house.bottom+.08,Math.min(y,ground(sill[0],sill[2])+.06));
   plane('door',sill[0],bottom+1.01,sill[2],.88,2.02,side.angle,0xa89880);
   const w=at(side,.28,y+1.39,.11);box('carpentry',w[0],w[1],w[2],1.56,.95,.09,0x706152,side.angle);box('plain',w[0],w[1],w[2],1.36,.78,.025,0x514b40,side.angle);
   const tx=Math.cos(side.angle),tz=-Math.sin(side.angle);for(const u of [-.44,0,.44])box('carpentry',w[0]+tx*u,w[1],w[2]+tz*u,.045,.83,.15,0x665c4d,side.angle);
   numberPlate(side,.73,y+2.19,2);counts.lavaderoSideDoor=true;
  }
  // User correction: more room between lavadero and shelter. The fountain is
  // fixed; move the shelter 5 m toward the river, keeping its river-facing front.
  const a=pos(-9.0,-1.5,0),frame=barbecueDirection(a[0],a[2],mapData.water,e.angle+Math.PI/2);
  barbecue(a[0]+Math.sin(frame.angle)*5,a[2]+Math.cos(frame.angle)*5,frame.angle);

 }

 function barbecue(x,z,angle){counts.barbecues++;const riverFacing=barbecueDirection(x,z,mapData.water,angle);angle=riverFacing.angle;const y=ground(x,z),co=Math.cos(angle),si=Math.sin(angle),p=(u,v,h)=>[x+u*co+v*si,y+h,z-u*si+v*co];

  mapData.interactions??={};mapData.interactions.asador={root:[x,y,z],rotationY:angle,hearth:p(0,.06,.82),chimney:p(0,-.15,3.94),approach:p(0,2.85,.12),towardsRiver:riverFacing.riverPoint};
  // Open-front stone cobertizo, with the cooking hearth under its roof.

  const block=(u,v,h,w,hh,d,key='stone',shade=0xc7b59b,solid=true)=>{const a=p(u,v,h);box(key,a[0],a[1],a[2],w,hh,d,shade,angle,solid);};

  block(0,.28,.01,3.9,.12,2.65,'ashlar',0xb8b09b);

  block(0,-1.05,1.22,4.4,2.44,.30);

  for(const side of [-1,1]){block(side*2.05,.25,1.12,.28,2.24,2.9);block(side*2.05,1.7,1.12,.32,2.24,.32);}

  quad('ashlar',p(-2.3,-1.3,2.65),p(2.3,-1.3,2.65),p(2.3,2.0,2.30),p(-2.3,2.0,2.30),0xb68b6a,[[0,0],[4.6,0],[4.6,3.3],[0,3.3]]);

  beam(p(-2.3,1.77,2.22),p(2.3,1.77,2.22),.17,.20,0x64513e);

  for(const u of [-1.8,-.6,.6,1.8])beam(p(u,-1.2,2.55),p(u,1.9,2.21),.12,.14,0x64513e);

  for(const s of [-1,1]){const a=p(s*.85,0,.72);box('stone',a[0],a[1],a[2],.32,1.45,1.25,0xb9a38b,angle,true);}let a=p(0,-.48,.8);box('stone',a[0],a[1],a[2],2.0,1.6,.28,0xb5a18a,angle,true);a=p(0,0,.68);box('ashlar',a[0],a[1],a[2],2.1,.18,1.4,0xc6b39a,angle);

  a=p(0,-.12,1.9);box('stone',a[0],a[1],a[2],1.8,.85,1.0,0xb6a088,angle);a=p(0,-.15,3);box('stone',a[0],a[1],a[2],.65,1.5,.70,0xb5a18b,angle);a=p(0,-.15,3.82);box('plain',a[0],a[1],a[2],.94,.16,.97,0x4c5046,angle);for(let i=0;i<7;i++)beam(p(-.64+i*.21,-.3,.85),p(-.64+i*.21,.40,.85),.035,.035,0x424840);

  const table=p(0,5.1,0),ty=ground(table[0],table[2]),tb=(u,v,hh,w,h,d,tone=0xb2b6ad)=>{const a=p(u,v,0);box('plain',a[0],ty+hh,a[2],w,h,d,tone,angle,true);};
  tb(0,5.1,.79,2.18,.13,.95);for(const u of [-.64,.64]){const a=p(u,5.1,0),foot=ground(a[0],a[2])-.04;box('plain',a[0],(foot+ty+.73)/2,a[2],.20,ty+.73-foot,.63,0x9ca59c,angle,true);}
  for(const v of [4.10,6.10]){tb(0,v,.44,2.18,.12,.38,0xaeb4a9);for(const u of [-.70,.70]){const a=p(u,v,0),foot=ground(a[0],a[2])-.04;box('plain',a[0],(foot+ty+.38)/2,a[2],.20,ty+.38-foot,.32,0x969f94,angle,true);}}
  mapData.interactions.asador.table=[table[0],ty,table[2]];counts.barbecueTable=1;

 }

 const treeFinish=createTreeFinish({beam,meshInto,counts},ground);
 function streetFurniture(){

  paving([[-14.0,125.4],[-5.0,128.4],[-8.8,143.8],[-12.7,154.3],[-18.5,166.8],[-20.3,166.0],[-17.0,150.8],[-15.6,136.0]]);

  garden({base:ground(-8.8,145.22)},{a:[-7.49,143.01],b:[-10.11,147.43],dx:-2.62,dz:4.42,len:5.138,nx:-.860,nz:-.510,mx:-8.8,mz:145.22,angle:Math.atan2(-.860,-.510)});

  // Public-space details use the photographed alignment, not generic scattered trees.

  const plants=[[-81,90],[-74,102],[-8.0,131.0],[-10.7,138.1],[-13.4,144.6],[-15.6,150.4],[-15.8,157.0]];

  for(const[x,z]of plants){const y=ground(x,z);treeFinish.tree(x,z,4,1.55,true);for(const side of [-1,1]){box('plain',x+side*.45,y+.9,z,.045,1.8,.045,0x777460);beam([x+side*.45,y+1.55,z],[x,y+1.55,z],.018,.018,0x777460);}}


  for(const[x,z]of [[-76,88],[-78,99]]){const y=ground(x,z);box('plain',x,y+.49,z,2.0,.13,.5,0x6b6350,0,true);for(const dx of [-.7,.7])box('plain',x+dx,y+.25,z,.08,.5,.35,0x424d41);}

  const x=-65,z=94,y=ground(x,z);box('plain',x,y+1.7,z,.12,3.4,.12,0x364438);
  for(const hh of [.08,.19,.32])meshInto('plain',new THREE.CylinderGeometry(.15-hh*.12,.17-hh*.12,.08,8),x,y+hh,z,0x364438);
  for(const side of [-1,1]){
   const xx=x+side*.7;beam([x,y+2.6,z],[xx,y+3.4,z],.075,.075,0x364438);
   box('plain',xx,y+3.55,z,.27,.44,.27,0xc8c8ad);
   lightAt([xx,y+3.43,z],{range:10,power:6,color:0xffcb88});
   for(const dx of [-.16,.16])for(const dz of [-.16,.16])beam([xx+dx,y+3.30,z+dz],[xx+dx*.83,y+3.81,z+dz*.83],.025,.025,0x38463c);
   box('plain',xx,y+3.30,z,.37,.055,.37,0x38463c);const top=[xx,y+3.98,z];
   for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4,b=(k+1)*Math.PI/2+Math.PI/4;tri('plain',[xx+Math.cos(a)*.32,y+3.82,z+Math.sin(a)*.32],[xx+Math.cos(b)*.32,y+3.82,z+Math.sin(b)*.32],top,0x38463c);}
  }
  counts.lantern25={anchor:[x,z],heads:2,additionalLights:0};


  terrace();

 }

 function paving(ring){const points=ring.map(p=>new THREE.Vector2(...p)),indices=THREE.ShapeUtils.triangulateShape(points,[]);function part(a,b,c,level=0){const ab=Math.hypot(a[0]-b[0],a[1]-b[1]),bc=Math.hypot(b[0]-c[0],b[1]-c[1]),ca=Math.hypot(c[0]-a[0],c[1]-a[1]);if(Math.max(ab,bc,ca)>3&&level<6){const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);for(const t of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])part(...t,level+1);return;}const pos=p=>[p[0],ground(...p)+.055,p[1]];tri('stone',pos(a),pos(b),pos(c),0xc8bea4,[a,b,c].map(p=>[p[0]/2,p[1]/2]));}for(const t of indices)part(...t.map(i=>ring[i]));}

 function terrace(){const bar=structures.find(h=>h.reference?.type==='bar-red');if(!bar)return;const e=pickEdges(bar)[0];if(!e)return;const co=Math.cos(e.angle),si=Math.sin(e.angle),point=(u,v,h=0)=>{const x=e.mx+co*u+e.nx*v,z=e.mz-si*u+e.nz*v;return[x,ground(x,z)+.11+h,z];};

  // Terrace follows the facade and opens towards the square, leaving a walkway.

  const u0=-3.1,u1=9,v0=.18,v1=5.4;

  for(let u=u0;u<u1;u+=1.5)for(let v=v0;v<v1;v+=1.3){const uu=Math.min(u1,u+1.5),vv=Math.min(v1,v+1.3);quad('ashlar',point(u,v),point(uu,v),point(uu,vv),point(u,vv),0xd1c7ad,[[u/2,v/2],[uu/2,v/2],[uu/2,vv/2],[u/2,vv/2]]);}

  for(const [a,b]of [[point(u0,v1,.04),point(u1,v1,.04)],[point(u1,v0,.04),point(u1,v1,.04)]])beam(a,b,.14,.20,0xada58e);

  const chair=(u,v,turn,occupied=false)=>{const a=point(u,v),ang=e.angle+turn,back=occupied?-.20:.20;box('plain',a[0],a[1]+.45,a[2],.44,.06,.44,0x527564,ang,true);const dx=Math.sin(ang)*back,dz=Math.cos(ang)*back;box('plain',a[0]+dx,a[1]+.69,a[2]+dz,.44,.43,.045,0x527564,ang,true);for(const s of [-1,1]){const tx=Math.cos(ang)*s*.16,tz=-Math.sin(ang)*s*.16;beam([a[0]+tx,a[1]+.04,a[2]+tz],[a[0]+tx,a[1]+.44,a[2]+tz],.035,.035,0x425a4c);}};

  for(const [u,v]of [[-1.9,1.7],[.5,1.8],[3.5,2.0],[6.5,2.0],[1.0,4.1],[4.3,4.0]]){const a=point(u,v);box('plain',a[0],a[1]+.75,a[2],.88,.06,.82,0xb2b8a8,e.angle,true);box('plain',a[0],a[1]+.38,a[2],.07,.74,.07,0x536457);chair(u-.75,v,Math.PI/2,u===6.5||u===3.5);chair(u+.75,v,-Math.PI/2,u===3.5);}

  mapData.interactions??={};
  chair(3.5,1.27,0,true);
  chair(3.5,2.73,Math.PI,true);
  mapData.interactions.terraceTables={
   beer:point(6.5,2.0,.78),
   smoker:point(5.75,2.0),
   cards:point(3.5,2.0,.78),
   seats:[point(2.75,2.0),point(4.25,2.0),point(3.5,1.27),point(3.5,2.73)],
   angle:e.angle,
  };
  const portal=point(e.len*.28,0),outside=point(e.len*.28,1.45);
  const height=Math.max(outside[1]-.025,Math.min(outside[1]+.23,bar.base+.065));
  counts.barApproach=layApron(h,[portal[0],portal[2]],1.35,1.50,e.angle,height,ground);
  mapData.interactions.terraceVisit={
   route:[[e.len*.28,.40],[e.len*.28,.94],[-3.04,.94],[-3.12,1.35],[-2.65,1.7]].map(([u,v])=>point(u,v)),
   heading:e.angle+Math.PI/2
  };
  for(const [u,v] of [[-1.9,1.7],[.5,1.8],[3.5,2.0]]){
   const [x,y,z]=point(u-.15,v+.066);
   meshInto('plain',new THREE.CylinderGeometry(.098,.095,.013,12),x,y+.79,z,0xd4cdaf);
   meshInto('plain',new THREE.CylinderGeometry(.048,.038,.071,12,1,true),x,y+.827,z,0xd9d3bb);
   meshInto('plain',new THREE.TorusGeometry(.025,.008,6,12),x+.062,y+.827,z,0xd9d3bb,e.angle);
   meshInto('plain',new THREE.CylinderGeometry(.041,.041,.009,12),x,y+.836,z,0x514132);
  }

  for(const [u,v]of [[4.0,2.0],[7.1,3.9]]){const a=point(u,v);beam(a,[a[0],a[1]+2.65,a[2]],.045,.045,0x7b7867);for(let i=0;i<8;i++){const aa=i*Math.PI/4,bb=(i+1)*Math.PI/4;tri('plain',[a[0],a[1]+2.8,a[2]],[a[0]+Math.cos(aa)*1.45,a[1]+2.36,a[2]+Math.sin(aa)*1.45],[a[0]+Math.cos(bb)*1.45,a[1]+2.36,a[2]+Math.sin(bb)*1.45],0xe3e0cd);}}

  for(const u of [2.1,8.4]){const a=point(u,4.55);box('plain',a[0],a[1]+1.2,a[2],.18,2.4,.18,0x7c7158);for(const [dx,dz]of [[-.55,0],[.55,0],[0,.4]]){const g=leafCrownGeometry();g.scale(1.15,.8,1.2);meshInto('foliage',g,a[0]+dx,a[1]+2.85,a[2]+dz,0xffffff);}}

 }

 return{facade,streetFurniture};

}

function inside(x,z,ring){let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}

