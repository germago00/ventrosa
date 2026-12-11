import {CHURCH_PATH,CHURCH_GATE_LANDING,CHURCH_CREST,CHURCH_RAMP_HALF_WIDTH,CHURCH_GARDEN_PATH_WIDTH,CHURCH_WALL_PATH,churchPathHeights,churchWallHeights,joinedPath,projectSegment} from './street-surfaces.js';
import * as THREE from 'three';

// Approximate approach traced against PNOA 2023 and the photographed iron gates.

// The church and existing street axes retain their previous coordinates.

export const CHURCH_APPROACH=CHURCH_PATH;

export function createChurch(h,ground){

 const{box,plane,beam,quad,tri,meshInto,world,RAPIER,counts}=h;

 function roof(a,b,c,d){const u=Math.hypot(b[0]-a[0],b[2]-a[2])/3,v=Math.hypot(d[0]-a[0],d[2]-a[2])/3;quad('roofTile',a,b,c,d,0xe1d4bc,[[0,0],[u,0],[u,v],[0,v]]);}

 function floor(points,color=0xbcb69e){quad('stone',...points,color,points.map(p=>[p[0]/2,p[2]/2]));const[a,b,c]=points,up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(points.flat()),new Uint32Array(up>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2])));}

 const original=h.originalGround||ground,renderGround=h.renderGround||ground;
 let gateAnchor,gardenGateAnchor;

 function foundation(x0,z0,x1,z1,top){
  const ring=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  const foot=(x,z)=>Math.min(top-.32,ground(x,z),renderGround(x,z))-.32;
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),steps=Math.ceil(length/1.3);
   const row=Array.from({length:steps+1},(_,j)=>{
    const t=j/steps,x=a[0]+dx*t,z=a[1]+dz*t;
    return {upper:[x,top,z],lower:[x,foot(x,z),z],u:t*length/2.6};
   });
   for(let j=1;j<row.length;j++){
    const p=row[j-1],q=row[j],uv=({u},y)=>[u,y/2.6];
    quad('fieldstone',p.lower,q.lower,q.upper,p.upper,0xb7aa92,[uv(p,p.lower[1]),uv(q,q.lower[1]),uv(q,top),uv(p,top)]);
   }
   const points=row.flatMap(p=>[...p.lower,...p.upper]),faces=[];
   for(let j=0;j<steps;j++){const k=j*2;faces.push(k,k+2,k+3,k,k+3,k+1);}
   world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(points),new Uint32Array(faces)));
  }
 }

 function build(house){

  counts.church++;const y=house.base,x=98.9,z=-148.5,w=3.75,tone=0xd2b08a;

  foundation(x-w/2,z-w/2,x+w/2,z+w/2,y+.015);
  // Nave and lower sacristy retain their geographic anchor. The annex no longer
  // inherits the full height of the nave from the general-purpose house model.
  foundation(71,-171.4,97.8,-148,y+.015);
  box('fieldstone',84.4,y+5.1,-159.7,26.8,10.2,23.4,0xf0e7d3,0,true);
  foundation(97.78,-164.6,105.2,-154.6,y+.015);
  box('fieldstone',101.49,y+2.1,-159.6,7.42,4.2,10.0,0xede2cb,0,true);
  roof([70.8,y+10.3,-171.8],[98.1,y+10.3,-171.8],[98.1,y+12.5,-159.7],[70.8,y+12.5,-159.7],0xa27950);
  roof([70.8,y+12.5,-159.7],[98.1,y+12.5,-159.7],[98.1,y+10.3,-147.6],[70.8,y+10.3,-147.6],0xa27950);
  for(const xx of [71.0,97.8])tri('fieldstone',[xx,y+10.2,-171.4],[xx,y+12.4,-159.7],[xx,y+10.2,-148.0],0xf0e7d3,[[0,0],[3,1.1],[6,0]]);
  roof([97.77,y+4.25,-164.8],[105.4,y+4.25,-164.8],[105.4,y+5.2,-159.6],[97.77,y+5.2,-159.6],0xa27950);
  roof([97.77,y+5.2,-159.6],[105.4,y+5.2,-159.6],[105.4,y+4.25,-154.4],[97.77,y+4.25,-154.4],0xa27950);

  box('ashlar',x,y+5.5,z,w,11,w,0xcbb293,0,true);

  // Two real openings per face, with central mullion and rounded voussoirs.

  for(let side=0;side<4;side++){

   const a=side*Math.PI/2,co=Math.cos(a),si=Math.sin(a),p=(u,hh,d=w/2)=>[x+u*co+d*si,y+hh,z-u*si+d*co];

   for(const [u,width]of [[-1.62,.51],[0,.56],[1.62,.51]]){const q=p(u,12.7,w/2-.19);box('ashlar',q[0],q[1],q[2],width,3.4,.4,tone,a);}

   for(const center of [-.87,.87])for(let i=0;i<12;i++){

    const aa=i*Math.PI/12,bb=(i+1)*Math.PI/12,f=(r,t)=>p(center+r*Math.cos(t),13.0+r*Math.sin(t));

    quad('ashlar',f(.40,aa),f(.40,bb),f(.62,bb),f(.62,aa),tone);

    quad('ashlar',f(.62,aa),f(.62,bb),p(center+.62*Math.cos(bb),14.15),p(center+.62*Math.cos(aa),14.15),tone);

   }

   for(const hh of [4.8,10.85,14.35]){const q=p(0,hh,0);box('ashlar',q[0],q[1],q[2],w+.17,.17,w+.17,0xd3b996,a);}

  }

  box('ashlar',x,y+14.7,z,w,.85,w,tone);box('ashlar',x,y+15.18,z,w+.4,.23,w+.4,0xb99c77);

  box('plain',x,y+15.36,z,w+.12,.10,w+.12,0x76664c);
  box('plain',x,y+15.025,z,w+.28,.035,w+.28,0x82735b);
  beam([70.8,y+12.5,-159.7],[98.1,y+12.5,-159.7],.18,.18,0xb39a7b,'roofTile');

  for(const dx of [-1.8,1.8])for(const dz of [-1.8,1.8])meshInto('ashlar',new THREE.ConeGeometry(.18,.70,4),x+dx,y+15.76,z+dz,0xc2a784,Math.PI/4);

  beam([x,y+15.4,z],[x,y+17.25,z],.055,.055,0x4b5046);beam([x-.38,y+16.85,z],[x+.38,y+16.85,z],.05,.05,0x4b5046);

  for(const dx of [-.86,.86]){meshInto('plain',new THREE.LatheGeometry([new THREE.Vector2(0,.35),new THREE.Vector2(.18,.28),new THREE.Vector2(.25,-.15),new THREE.Vector2(.36,-.34)],10),x+dx,y+12.54,z,0x676452);beam([x+dx,y+12.4,z],[x+dx,y+13.05,z],.04,.04,0x4f5145);}

  for(const zz of [-171.5,-147.9])beam([70.8,y+10.2,zz],[98.1,y+10.2,zz],.17,.25,0x70583b);
  for(const xx of [72,81.7,93.4])box('ashlar',xx,y+3.7,-147.2,.72,7.4,.90,0xc1a17f);

  const disc=new THREE.CircleGeometry(.53,20);meshInto('plain',disc,89,y+6.5,-147.28,0xc5d4cf);meshInto('ashlar',new THREE.TorusGeometry(.64,.12,5,24),89,y+6.5,-147.23,0xd7bd97);

  plane('window',94.6,y+8.5,-147.2,.75,1.2,0,0xc8b28c);plane('door',76.5,y+1.5,-147.85,1.55,3.0,0,0xb29b7b);

  // Low south chapel and the open three-arch entrance porch.

  foundation(84.15,-148.02,90.85,-144.5,y+.015);
  foundation(71,-148,81.5,-142.8,y+.15);
  box('fieldstone',87.5,y+1.9,-146.26,6.7,3.8,3.52,0xede2cb,0,true);

  roof([84,y+3.9,-148.02],[91,y+3.9,-148.02],[91,y+4.45,-145.95],[84,y+4.45,-145.95],0xa97851);roof([84,y+4.45,-145.95],[91,y+4.45,-145.95],[91,y+3.9,-144.4],[84,y+3.9,-144.4],0xa97851);

  for(let i=0;i<4;i++)box('ashlar',72+i*2.7,y+1.65,-144.4,.45,3.3,.52,0xc1a27e,0,true);

  for(let j=0;j<3;j++){const cx=73.35+j*2.7;for(let i=0;i<12;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12,p=(r,t)=>[cx+r*Math.cos(t),y+2.12+r*Math.sin(t),-144.4];quad('ashlar',p(1.1,a),p(1.1,b),p(1.32,b),p(1.32,a),tone);}}

  roof([71.6,y+3.65,-148],[80.5,y+3.65,-148],[80.5,y+3.4,-143.9],[71.6,y+3.4,-143.9],0xa67c55);
  quad('plain',[71.6,y+3.62,-148],[80.5,y+3.62,-148],[80.5,y+3.37,-143.9],[71.6,y+3.37,-143.9],0x746451);

  // Small roof bell-cote, separate from the tower.

  for(const xx of [87.6,88.9])box('ashlar',xx,y+13.3,-160.1,.35,1.7,.62,0xc6aa86);box('ashlar',88.25,y+14.18,-160.1,1.85,.23,.84,tone);meshInto('plain',new THREE.LatheGeometry([new THREE.Vector2(.13,.2),new THREE.Vector2(.27,-.3)],8),88.25,y+13.35,-160.1,0x5c5a45);

  approach(y);

  for(let i=0;i<8;i++){const xx=108+i*.72,zz=-153+Math.sin(i*.7)*1.2,yy=ground(xx,zz)+.8;const g=new THREE.IcosahedronGeometry(1,0);g.scale(1.25,.75,1.0);meshInto('plain',g,xx,yy,zz,i%2?0x546c3d:0x667947);}

 }

 function pathSurface(sections,tint){
  const rows=[];
  for(let i=0;i<sections.length-1;i++){
   const a=sections[i],b=sections[i+1],L=Math.hypot(b.center[0]-a.center[0],b.center[2]-a.center[2]),n=Math.ceil(L/.7);
   for(let j=0;j<n;j++){const t=j/n,lerp=(p,q)=>p.map((v,k)=>v+(q[k]-v)*t);rows.push({left:lerp(a.left,b.left),right:lerp(a.right,b.right)});}
  }rows.push(sections.at(-1));
  const rampPoints=rows.flatMap(row=>[...row.left,...row.right]),rampFaces=[];
  for(let i=0;i<rows.length-1;i++){
   const a=rows[i].left,b=rows[i].right,c=rows[i+1].right,d=rows[i+1].left,j=i*2;
   quad('stone',a,b,c,d,tint,[a,b,c,d].map(p=>[p[0]/2,p[2]/2]));
   const up=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]);
   rampFaces.push(...(up>0?[j,j+1,j+2,j+1,j+3,j+2]:[j,j+2,j+1,j+1,j+2,j+3]));
  }
  world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(rampPoints),new Uint32Array(rampFaces),RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES));
  // Expose just the stone edge where the reconstructed ground drops below
  // the tread. The uphill side is the graded hillside, with no second wall.
  for(const side of ['left','right'])for(let i=0;i<rows.length-1;i++){
   const a=rows[i][side],b=rows[i+1][side];
   const toe=p=>Math.min(p[1]-.06,renderGround(p[0],p[2])-.035);
   const ya=toe(a),yb=toe(b);
   quad('localRubble',[a[0],ya,a[2]],[b[0],yb,b[2]],b,a,0xbdb098,
    [[a[0]/2.6+a[2]/2.6,ya/2.6],[b[0]/2.6+b[2]/2.6,yb/2.6],[b[0]/2.6+b[2]/2.6,b[1]/2.6],[a[0]/2.6+a[2]/2.6,a[1]/2.6]]);
  }
  return rows.length;
 }
 function approach(churchY){
  const profile=churchPathHeights(original,churchY);
  const sections=joinedPath(CHURCH_APPROACH,profile.map(y=>y+.03),CHURCH_RAMP_HALF_WIDTH);
  const wallPath=joinedPath(CHURCH_WALL_PATH,churchWallHeights(original,churchY).map(y=>y+.03),CHURCH_GARDEN_PATH_WIDTH);
  const rows=pathSurface(sections,0xc8beaa);
  pathSurface(wallPath,0xcac1ae);
  gardenGateAnchor={left:wallPath[1].left,right:wallPath[1].right,forward:[0,-1],leaves:2,width:2.82,height:1.04};
  for(const p of [wallPath[1].left,wallPath[1].right]){
   box('fieldstone',p[0],p[1]+.43,p[2],.33,.86,.46,0xc0b29d);
   box('ashlar',p[0],p[1]+.89,p[2],.44,.14,.56,0xc8beac);
  }
  const gateStart=sections[CHURCH_GATE_LANDING],gateEnd=sections[CHURCH_GATE_LANDING+1];
  const midpoint=(a,b)=>a.map((v,k)=>(v+b[k])/2);
  gateAnchor={left:midpoint(gateStart.left,gateEnd.left),right:midpoint(gateStart.right,gateEnd.right),
   forward:[gateEnd.center[0]-gateStart.center[0],gateEnd.center[2]-gateStart.center[2]]};
  const postKeys=new Set();
  for(const side of ['left','right'])for(let i=0;i<sections.length-1;i++){
   if(i>=CHURCH_CREST)continue;
   const a0=sections[i][side],b0=sections[i+1][side],mx=(a0[0]+b0[0])*.5,mz=(a0[2]+b0[2])*.5;
   if(CHURCH_WALL_PATH.some((r,k)=>k&&projectSegment(mx,mz,CHURCH_WALL_PATH[k-1],r).d<1.38))continue;
   const raw=sections[i][side],b=sections[i+1][side],full=Math.hypot(b[0]-raw[0],b[2]-raw[2]),t=i===0?Math.min(.9,3.8/full):0,a=raw.map((v,k)=>v+(b[k]-v)*t),L=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.ceil(L/1.25));
   const timber=i<=CHURCH_GATE_LANDING,exposed=renderGround(mx,mz)<(raw[1]+b[1])*.5+.27;
   const height=timber?.94:1.04,rail=timber?0xa78c61:0x5a6559,material=timber?'carpentry':'plain';
   const at=(u,dy)=>a.map((v,k)=>v+(b[k]-v)*u+(k===1?dy:0));
   if(exposed){
    beam(at(0,.045),at(1,.045),.14,.20,0xc8bea5,'ashlar');
    for(const hh of [.26,height])beam(at(0,hh),at(1,hh),timber?.047:.031,.052,rail,material);
    for(let j=0;j<=n;j++){
     const t=j/n,p=at(t,0),key=p[0].toFixed(3)+','+p[2].toFixed(3);
     if(!postKeys.has(key)){postKeys.add(key);beam(p,at(t,height+.035),.071,.072,rail,material);}
     if(j===n)continue;
     const slats=Math.max(2,Math.ceil(L/n/(timber?.17:.14)));
     for(let k=1;k<slats;k++){
      const u=(j+k/slats)/n;
      beam(at(u,.24),at(u,height),timber?.027:.016,timber?.031:.018,rail,material);
     }
    }
   }
   if(!exposed)continue;
   const topA=[a[0],a[1]+.98,a[2]],topB=[b[0],b[1]+.98,b[2]];
   const offset=.18*(side==='left'?-1:1);
   const railEdge=(p,section)=>[p[0]+(section.right[0]-section.left[0])*offset,p[1],p[2]+(section.right[2]-section.left[2])*offset];
   const pa=railEdge(a,sections[i]),pb=railEdge(b,sections[i+1]),qa=railEdge(topA,sections[i]),qb=railEdge(topB,sections[i+1]);
   world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array([...pa,...pb,...qb,...qa]),new Uint32Array([0,1,2,0,2,3])));
  }
  const y=churchY+.15;floor([[71,y,-148],[81.5,y,-148],[81.5,y,-142.8],[71,y,-142.8]],0xc7c0a7);
  counts.churchApproach={width:2*CHURCH_RAMP_HALF_WIDTH,traverses:4,mainBends:3,legs:4,posts:postKeys.size,sealedEdges:2*rows,wallPath:true,estimatedLayout:true,fromStreet:'Calle Placita',railMaterial:'timber and iron'};
 }

 return{build,gateAnchor:()=>gateAnchor,gardenGateAnchor:()=>gardenGateAnchor};

}

