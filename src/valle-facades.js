import {solidFence} from './fence-collision.js';
import {createTreeFinish} from './tree-finish.js';
import {groundPatch} from './ground-patch.js';
import {STREET_HOUSES} from './street-houses.js';

// Edge indices refer to the unmodified BTA footprints. Offsets run left to
// right when seen from the street. Heights are measured from each doorstep.
const W=(u,y,w=.83,h=1.03)=>({u,y,w,h,kind:'window'});
const B=(u,y,flowers=false)=>({...W(u,y,.96,1.66),balcony:true,flowers});
const D=(u,w=1.04,h=2.06,kind='door')=>({u,y:h/2,w,h,kind});
const S=(u,y)=>({...W(u,y,.54,.63),closed:true});
const G=(u,y,w=.74,h=.79)=>({...W(u,y,w,h),bars:true});
const roller=(u,y)=>({...W(u,y,.97,1.53),closed:true});
const PROFILES={
 ...STREET_HOUSES,
 918937:{survey:'49',walls:[
  {edge:1,openings:[G(.17,1.19),D(.51),G(.81,1.15),roller(.18,3.55),roller(.50,3.59),roller(.82,3.62),S(.18,5.25),S(.82,5.31)],rail:[.50,.86,2.77],bench:.83},
  {edge:2,openings:[G(.53,1.26),S(.45,3.65)]},
 ]},
 923939:{survey:'49',walls:[{edge:3,openings:[D(.25),G(.69,1.24),B(.26,3.38,true),B(.72,3.45,true),S(.63,5.05)]}]},
 923913:{survey:'49',walls:[{edge:2,openings:[D(.28,2.27,2.19),S(.80,1.58),S(.60,4.14)],woodBand:true}]},
 918929:{survey:'53',walls:[{edge:2,openings:[G(.49,1.5,.57,.70)]},{edge:1,openings:[]}]},
 918420:{survey:'49',walls:[{edge:1,openings:[D(.56,1.36),S(.27,4.27)],woodBand:true}]},
 917533:{survey:'54',walls:[
  {edge:2,trim:0xe9d9ba,openings:[G(.11,1.18,.66,.85),D(.28,1.03,2.34),D(.77,2.84,2.63,'blueGate'),B(.20,3.65),W(.49,3.69),B(.79,3.79),B(.21,6.45),B(.80,6.52)]},
  {edge:3,trim:0xe2d2b7,openings:[G(.26,1.47),G(.68,1.52),W(.28,4.03),W(.72,4.08)]},
 ]},
 922954:{survey:'54',walls:[{edge:1,openings:[D(.30,2.32,2.27,'blueGate'),G(.73,1.20),B(.30,3.86),W(.74,4.03),B(.32,6.52)]}]},
 918915:{survey:'50',walls:[
  {edge:0,finish:'ochre',openings:[D(.24),G(.73,1.37,1.03,1.07),B(.24,3.81,true),B(.73,3.88,true),S(.26,6.18),S(.75,6.28)]},
  {edge:1,finish:'ochre',openings:[D(.65,1.77,2.07),{...W(.68,3.56),flowers:true},S(.65,6.20)],lamp:.37},
 ]},
 922961:{survey:'23',walls:[{edge:5,finish:'creamRed',openings:[D(.77,1.50,2.24),G(.23,1.54),B(.23,3.70),B(.71,3.75),S(.22,6.27),S(.72,6.24)],bench:.89}]},
 924437:{survey:'23',walls:[{edge:0,finish:'salmon',openings:[D(.75,1.25,2.06),G(.37,1.48),B(.23,3.64),W(.54,3.72),B(.77,3.78),S(.25,5.97),S(.72,6.04)]}]},
 918935:{survey:'30',walls:[{edge:2,openings:[D(.51,2.72,2.12,'whiteGate')]}]},
 917540:{survey:'30',walls:[{edge:0,openings:[D(.40,1.96,2.02),G(.77,1.33,.68,.84)]}]},
 923940:{survey:'30',walls:[{edge:4,openings:[D(.18,.95),S(.38,1.45),S(.32,4.08),S(.68,4.13)],band:true}]},
 922953:{survey:'17',walls:[{edge:8,openings:[G(.20,1.31),D(.78,1.13),S(.18,3.73),S(.65,3.9)],band:true}]},
 923431:{survey:'15',walls:[{edge:4,finish:'brick',openings:[]},{edge:3,finish:'cream',openings:[]}]},
 922956:{survey:'15',walls:[{edge:1,openings:[D(.51,1.64,2.24),B(.52,3.82),roller(.52,6.20)]}]},
 918448:{survey:'9',walls:[{edge:1,openings:[D(.22,.96),G(.46,1.22,.55,.57),S(.46,3.58),S(.70,1.22),S(.72,4.09)],band:true}]},
 922944:{survey:'9',walls:[{edge:4,openings:[D(.36,.98),G(.66,1.29,.94,1.13),S(.79,4.42)],band:true}]},
};
export const VALLE_FACADES=Object.fromEntries(Object.entries(PROFILES).map(([id,{survey,walls}])=>[id,{survey,edges:walls.map(wall=>wall.edge)}]));

const WALL_FINISH={
 ochre:['plaster',0xd1bb93,0x806f60,0x867560],
 creamRed:['plaster',0xe8ddc8,0x9d6657,0xa96e5e],
 salmon:['plaster',0xc68a74,0x998674,0xc0ad95],
 cream:['plaster',0xccbfb0,0x9a8b7b,0xb7aa96],
 brick:['valleBrick',0xeee0ca,0x9b8c76,0xc6ac8a],
};

function frame(ring,i){
 let [a,b]=[ring[i],ring[(i+1)%ring.length]];
 const area=ring.reduce((sum,p,j)=>{const q=ring[(j+1)%ring.length];return sum+p[0]*q[1]-p[1]*q[0];},0);
 if(area<0)[a,b]=[b,a];
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=dz/length,nz=-dx/length;
 return {a:b,b:a,length,angle:Math.atan2(nx,nz),at:(u,y,depth)=>[b[0]-u*dx+nx*depth,y,b[1]-u*dz+nz*depth]};
}

export function createValleFacades(h,ground){
 const {box,beam,plane,quad,tri,nearOnly,registerEntry,counts,world,RAPIER,lightAt}=h;
 counts.valle={houses:0,doors:0,windows:0,balconies:0};
 counts.surveyedHouses={};
 const tree=createTreeFinish(h,ground);
 function facade(house,roofY,eave){
  const profile=PROFILES[house.id];
  if(!profile)return false;
  for(const wall of profile.walls){
   const {a,b,length,angle,at}=frame(house.ring,wall.edge);
   const yAt=u=>{const [x,,z]=at(u,0,.24);return ground(x,z);};
   const trim=wall.trim??WALL_FINISH[wall.finish]?.[3]??0xb8a489;
   const base=Math.min(house.base,yAt(.5)+.12);
   const face=(material,tint,low,top,d=.028)=>{
    for(let i=0;i<Math.ceil(length);i++){
     const u=i/Math.ceil(length),v=(i+1)/Math.ceil(length),l=top(u),r=top(v);
     quad(material,at(u,low,d),at(v,low,d),at(v,r,d),at(u,l,d),tint,[[u*length/2.5,0],[v*length/2.5,0],[v*length/2.5,(r-low)/2.5],[u*length/2.5,(l-low)/2.5]]);
    }
   };
   const block=(material,u,y,w,hh,d,tint,depth=.10)=>box(material,...at(u,y,depth),w,hh,d,tint,angle);
   const span=(u,y,w,d)=>{const f=w/(2*length);return [at(u-f,y,d),at(u+f,y,d)];};
   const metal=0x46433c;
   function railing(u,w,y,depth=.45,flowers=false){
    const [left,right]=span(u,y+.77,w,depth);
    block('ashlar',u,y-.072,w+.10,.14,depth+.07,0xb6a591,depth*.52);
    beam(left,right,.034,.029,metal);
    beam(...span(u,y+.16,w,depth),.025,.028,metal);
    const bars=Math.max(3,Math.floor(w/.165));
    for(let i=0;i<=bars;i++){
     const t=u+(i/bars-.5)*w/length;
     beam(at(t,y+.10,depth),at(t,y+.77,depth),.022,.026,metal);
    }
    for(const side of [-1,1]){
     const t=u+side*w/(2*length);
     beam(at(t,y+.77,.085),at(t,y+.77,depth),.031,.031,metal);
     for(let i=1;i<=2;i++)beam(at(t,y+.12,i*depth/3),at(t,y+.77,i*depth/3),.021,.021,metal);
    }
    if(flowers){
     block('carpentry',u,y+.20,w*.63,.19,.18,0xa56c4f,depth-.08);
     for(let i=-2;i<=2;i++){
      const t=u+i*w*.13/length;
      block('plain',t,y+.34,.15,.13,.14,0x798257,depth-.07);
      block('plain',t+.024/length,y+.435,.08,.07,.07,i%2?0xa64d54:0xd9b39a,depth-.09);
     }
    }
    counts.valle.balconies++;
   }
   if(wall.finish){
    const [key,tint,stone]=WALL_FINISH[wall.finish];
    const plinth=base+(wall.skirt??(wall.finish==='ochre'?1.08:.62));
    face(key,tint,house.bottom,u=>roofY([a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])])-.024);
    face('fieldstone',stone,house.bottom,()=>plinth,.047);
   }
   nearOnly(()=>{
    if(wall.band||wall.woodBand){
     const y=Math.min(eave-.35,base+2.72);
     beam(at(.015,y,.052),at(.985,y+.024,.052),wall.woodBand?.15:.04,.061,wall.woodBand?0x746352:0xa18b71,wall.woodBand?'carpentry':'ashlar');
    }
    for(const opening of wall.openings){
     const {u,kind,closed,bars}=opening;
     const available=2*Math.min(u,1-u)*length-.19;
     const width=Math.min(opening.w,available);
     if(width<.28)continue;
     const isDoor=kind!=='window';
     const height=Math.min(opening.h,eave-base-.1);
     const anchor=at(u,0,.095),nominal=base+opening.y;
    const y=isDoor?h.doorLevel(anchor[0],yAt(u)+.065,anchor[2],width,angle)+height/2:
     h.windowLevel(anchor[0],Math.min(nominal,eave-height/2-.13),anchor[2],width,height,angle,Math.min(eave,nominal+height/2+.62));
    if(y===null)continue;
     for(const side of [-1,1])block('ashlar',u+side*(width/2+.055)/length,y,.105,height+.16,.085,trim,.078);
     block('ashlar',u,y+height/2+.059,width+.22,.118,.123,trim,.089);
     if(isDoor){
      if(kind==='door')plane('door',...at(u,y,.085),width,height,angle,0xd4c8b7);
      else if(kind==='timberGate'){
       const [p,q]=span(u,y-height/2,width,.107);
       quad('carpentry',p,q,[q[0],y+height/2,q[2]],[p[0],y+height/2,p[2]],0x947b5c);
       block('plain',u,y,.025,height,.021,0x4e4031,.13);
       block('carpentry',u,y+.30,width,.076,.039,0x8e7357,.13);
       block('plain',u+.075/length,y-.08,.075,.031,.023,metal,.145);
       registerEntry(...at(u,y-height/2,.095),width,angle);
      }
      else{
       const blue=kind==='blueGate',transom=blue?.40:0;
       const leafY=y-transom/2;
       const [p,q]=span(u,leafY-(height-transom)/2,width,.107);
       quad('valleMetal',p,q,[q[0],leafY+(height-transom)/2,q[2]],[p[0],leafY+(height-transom)/2,p[2]],blue?0x9faeb5:0xe1e0d7);
       block('plain',u,leafY,.021,height-transom,.026,0x77766b,.13);
       block('plain',u+width*.057/length,leafY,.08,.028,.019,metal,.135);
       if(blue){
        const top=y+height/2-.20;
        block('plain',u,top,width,.39,.036,0x444a46,.10);
        for(let i=-2;i<=2;i++)block('plain',u+i*width*.16/length,top,.033,.38,.032,0xb2aaa0,.129);
        block('plain',u,top-.185,width,.04,.034,0xb2aaa0,.129);
       }
       registerEntry(...at(u,y-height/2,.095),width,angle);
      }
      counts.valle.doors++;
     }else{
      plane('window',...at(u,y,.072),width,height,angle,closed?0xb7a694:0xffffff,closed?2:0);
      block('ashlar',u,y-height/2-.028,width+.17,.068,.19,trim,.113);
      if(bars){
       for(let i=-2;i<=2;i++)block('plain',u+i*width*.155/length,y,.019,height+.025,.024,metal,.176);
       for(const yOff of [-.29,.29])block('plain',u,y+height*yOff,width,.021,.022,metal,.18);
      }
      if(opening.balcony)railing(u,Math.min(width+.30,available),y-height/2,.46,opening.flowers);
      else if(opening.flowers)block('carpentry',u,y-height/2+.05,width*.77,.15,.17,0x9d654e,.18);
      counts.valle.windows++;
     }
    }
    if(wall.rail){const [u,f,y]=wall.rail;railing(u,length*f,base+y,.48);}
    if(wall.balustrade){
     const [u,f,level]=wall.balustrade,y=base+level,width=length*f;
     block('ashlar',u,y,width+.14,.18,.44,0xd2c5ad,.23);
     block('ashlar',u,y+.70,width+.14,.10,.26,0xdbcfb8,.39);
     for(let i=0;i<Math.floor(width/.26);i++){
      const t=u-f/2+.11/length+i*.26/length;
      for(const [dy,w,hh] of [[.14,.11,.14],[.27,.072,.15],[.40,.125,.11],[.54,.069,.17],[.64,.10,.07]])block('ashlar',t,y+dy,w,hh,w,0xddcfb4,.39);
     }
    }
    if(wall.porch){
     const [u,f,level]=wall.porch,width=length*f,y=base+level;
     block('plain',u,y+.83,width,1.35,.011,0x423e32,.061);
     block('plaster',u,y+.25,width,.66,.14,0xc0ad8e,.103);
     for(const t of [u-f/2,u,u+f/2])block('carpentry',t,y+1.00,.075,1.24,.090,0x76664e,.11);
     block('roofTile',u,Math.min(eave-.16,y+1.52),width+.40,.134,.66,0xb6a18b,.27);
    }
    if(wall.bench){
     const u=wall.bench,y=yAt(u);
     block('ashlar',u,y+.42,1.18,.10,.41,0xb7a995,.39);
     for(const s of [-1,1])block('ashlar',u+s*.40/length,y+.185,.15,.38,.32,0xad9b87,.40);
    }
   const [x,,z]=at(.94,0,.11),drainY=ground(x,z);
    beam([x,drainY+.12,z],[x,eave-.15,z],.05,.05,0x77726b);
    if(wall.lamp){
     const u=wall.lamp,y=yAt(u)+3.22;
     lightAt(at(u,y+.19,.53),{range:9.6,power:5.3});
     beam(at(u,y-.29,.088),at(u,y,.36),.033,.035,0x49443a);
     block('ashlar',u,y+.13,.16,.29,.16,0xc8bc97,.36);
     block('plain',u,y+.31,.23,.069,.23,metal,.36);
    }
   });
  }
  if(profile.street)counts.surveyedHouses[profile.street]=(counts.surveyedHouses[profile.street]??0)+1;
  else counts.valle.houses++;
  return true;
 }
 function furniture(){
  const patch=(ring,key,col,lift=.060)=>{for(const t of groundPatch(ring,ground,lift))tri(key,t[0],t[2],t[1],col,[t[0],t[2],t[1]].map(p=>[p[0]/2.2,p[2]/2.2]));};
  const wall=(a,b,height)=>{
   const slope=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=Math.atan2(a[1]-b[1],b[0]-a[0]),steps=Math.ceil(slope/1.1);
   for(let i=0;i<steps;i++){
    const t=(i+.5)/steps,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=ground(x,z);
    box('fieldstone',x,y+height*.48,z,slope/steps+.015,height+.065,.37,0xb8a995,angle,true);
    box('ashlar',x,y+height,z,slope/steps+.02,.11,.44,0xc2b7a3,angle);
   }
  };
  // Narrow grass-and-stone parcels alongside the existing street, away from drive lines.
  patch([[63.0,65.1],[67.0,61.65],[70.0,63.6],[65.1,68.1]],'grass',0x94a57e);
  wall([62.7,65.3],[67.0,61.75],.61);
  wall([67.0,61.75],[69.2,62.76],.61);
  const fence=([x,z])=>[x,ground(x,z)+1.55,z];
  const run=[[62.7,65.3],[67.0,61.75],[69.2,62.76]];
  for(let i=1;i<run.length;i++){
   const a=run[i-1],b=run[i];
   for(let j=0;j<=4;j++){
    const t=j/4,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=ground(x,z);
    beam([x,y+.63,z],fence([x,z]),.027,.027,0x55584c);
   }
   beam(fence(a),fence(b),.025,.025,0x55584c);
   solidFence(world,RAPIER,fence(a),fence(b),-1.10,.01);
  }
  // Small square basin and pyramid-topped pedestal, separate from the lavadero.
  const x=83.59,z=56.62,y=ground(x,z),a=.78;
  box('ashlar',x,y+.47,z,.57,.94,.55,0xb6a382,a,true);
  const cap=atPyramid(x,y+.92,z,.71,a);
  for(const [p,q] of cap.edges)tri('ashlar',p,q,cap.tip,0xbca987);
  const bx=x+.64,bz=z+.34,by=ground(bx,bz);
  box('ashlar',bx,by+.07,bz,.80,.14,.76,0xb7a684,a,true);
  for(const s of [-1,1]){
   box('ashlar',bx+s*.34*Math.cos(a),by+.255,bz-s*.34*Math.sin(a),.12,.36,.76,0xb4a483,a);
   box('ashlar',bx+s*.32*Math.sin(a),by+.255,bz+s*.32*Math.cos(a),.74,.36,.12,0xb7a786,a);
  }
  box('plain',bx,by+.158,bz,.62,.022,.56,0x767d63,a);
  beam([x+.21,y+.58,z+.16],[x+.48,y+.52,z+.28],.036,.036,0x695642);
  patch([[115.5,24],[120.7,22.64],[121.08,23.91],[116.3,25.64]],'fieldstone',0xb7a58d,.045);
  patch([[99.3,36.52],[103.2,34.4],[104.2,36.02],[100.7,38.2]],'plain',0xb0a897,.044);
  patch([[29.0,95.82],[34.3,93.08],[35.0,94.1],[30.16,96.4]],'grass',0x91a36b,.053);
  for(const [tx,tz,r] of [[145,25.55,1.52],[137.8,20.0,1.62],[127.9,30.05,1.5],[118,24.3,1.34],[107.9,35.8,1.46],[98.0,35.9,1.46],[88.8,52.4,1.42],[76.2,64.9,1.57],[72.0,59.9,1.38],[62.5,76.8,1.73],[51.8,78.5,1.8],[39.9,97.08,1.62],[30.9,97.2,1.5],[20.7,111,1.42],[13.2,108.2,1.48],[6.9,118.46,1.47]]){
   const yy=ground(tx,tz);
   const ring=Array.from({length:8},(_,i)=>[tx+.34*Math.cos(i*Math.PI/4),tz+.34*Math.sin(i*Math.PI/4)]);
   patch(ring,'grass',0x867b64);
   tree.tree(tx,tz,4,r,true);
   box('plain',tx,yy+.56,tz,.19,1.1,.19,0x786a55,0,true);
  }
 }
 return {facade,furniture};
}

function atPyramid(x,y,z,width,angle){
 const c=Math.cos(angle),s=Math.sin(angle),half=width/2;
 const corners=[[-half,-half],[half,-half],[half,half],[-half,half]].map(([u,v])=>[x+u*c+v*s,y,z-u*s+v*c]);
 return {tip:[x,y+.20,z],edges:corners.map((p,i)=>[p,corners[(i+1)%4]])};
}
