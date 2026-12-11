import * as THREE from 'three';
import {surfaceTexture} from './surface-materials.js';
import {finishSurface} from './visual-finish.js';

// Sparse, authored surface treatments. Photographs establish the type of wear;
// positions and extents are visual estimates in the existing local metre frame.
export const ASPHALT_DETAILS=[
 {id:'bar-approach',kind:'repair',road:'way/282279493',hint:[-77.35,93.65],length:2.8,width:1.10,side:.30,tone:0x666e68,source:'user Revilla overview, foreground road repairs'},
 {id:'valle-bend',kind:'repair',road:'way/282279493',hint:[-55,111],length:3.6,width:.85,side:-.45,tone:0x757c73,source:'user Revilla/Valle references; outline interpreted'},
 {id:'ando-lower',kind:'repair',road:'way/377106183',hint:[-76,54],length:2.1,width:.80,side:.22,tone:0x70786f,source:'bar-fronton recording, restrained surface variation'},
 {id:'park-edge',kind:'seal',road:'way/377106183',hint:[-47.8,22.03],length:6.8,side:.74,source:'recording frame 07, seam at the pavement edge'},
 {id:'ando-joint',kind:'joint',road:'way/377106183',hint:[-30,-2],length:3.8,side:-.25,source:'bar-fronton recording; small sealed join, approximate'},
 {id:'fronton-approach',kind:'repair',road:'way/377106183',hint:[-8.32,-16.33],length:2.35,width:1.45,side:-.10,tone:0x7c8177,source:'user photo v16/3, worn road near the stone arch'},
 {id:'rio-cover',kind:'cover',road:'way/793422976',hint:[1.0,-25.3],side:.30,source:'user photo v16/3, square brown cover and repaired surround'}
];
const bounds=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[2])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[2]))];
const overlap=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
function clip(poly,a,b){
 const out=[],d=p=>(b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],u=d(p),v=d(q);if(u>=-1e-8)out.push(p);if(u*v<0){const t=u/(u-v);out.push(p.map((x,k)=>x+(q[k]-x)*t));}}
 return out;
}
function ccw(ring){const area=ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1];},0);return area<0?ring.slice().reverse():ring;}
function within(x,z,ring){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}

export function addAsphaltWear(scene,asphalt,segments,{plazas=[],structures=[]}={}){
 const triangles=[],bins=new Map(),bucket=8;
 for(let i=0;i<asphalt.pos.length;i+=9){const t=[asphalt.pos.slice(i,i+3),asphalt.pos.slice(i+3,i+6),asphalt.pos.slice(i+6,i+9)],bb=bounds(t),id=triangles.length;triangles.push({t,bb});
  for(let x=Math.floor(bb[0]/bucket);x<=Math.floor(bb[2]/bucket);x++)for(let z=Math.floor(bb[1]/bucket);z<=Math.floor(bb[3]/bucket);z++){const key=x+','+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(id);}
 }
 const batches={repair:{p:[],uv:[],c:[]},bitumen:{p:[],uv:[],c:[]},iron:{p:[],uv:[],c:[]}},report={features:[],skipped:[],triangles:0,batches:0,collidersAdded:0,heightProfileChanged:false};
 const exempt=(x,z)=>plazas.some(p=>within(x,z,p.ring))||structures.some(h=>Math.hypot(h.x-x,h.z-z)<25&&within(x,z,h.ring))||(x>-22&&x<2&&z>122&&z<163);
 function surface(ring,key,tone,lift=.004){
  ring=ccw(ring);const bb=[Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))],found=new Set(),batch=batches[key],color=new THREE.Color(tone);let count=0;
  for(let x=Math.floor(bb[0]/bucket);x<=Math.floor(bb[2]/bucket);x++)for(let z=Math.floor(bb[1]/bucket);z<=Math.floor(bb[3]/bucket);z++)for(const id of bins.get(x+','+z)||[])found.add(id);
  for(const id of found){const source=triangles[id];if(!overlap(bb,source.bb))continue;let p=source.t;for(let i=0;i<ring.length&&p.length;i++)p=clip(p,ring[i],ring[(i+1)%ring.length]);
   for(let j=1;j<p.length-1;j++){const t=[p[0],p[j],p[j+1]],x=t.reduce((s,v)=>s+v[0],0)/3,z=t.reduce((s,v)=>s+v[2],0)/3;if(exempt(x,z))continue;
    const area=(t[1][0]-t[0][0])*(t[2][2]-t[0][2])-(t[1][2]-t[0][2])*(t[2][0]-t[0][0]);if(Math.abs(area)<1e-8)continue;
    for(const v of t){batch.p.push(v[0],v[1]+lift,v[2]);batch.uv.push(v[0]*1.4,v[2]*1.4);batch.c.push(color.r,color.g,color.b);}count++;
   }
  }return count;
 }
 function nearest(spec){let best=null;for(const s of segments){if(s.id!==spec.road)continue;const dx=s.b[0]-s.a[0],dz=s.b[2]-s.a[2],ll=dx*dx+dz*dz;if(ll<.0001)continue;const t=THREE.MathUtils.clamp(((spec.hint[0]-s.a[0])*dx+(spec.hint[1]-s.a[2])*dz)/ll,0,1),x=s.a[0]+dx*t,z=s.a[2]+dz*t,d=Math.hypot(x-spec.hint[0],z-spec.hint[1]);if(!best||d<best.d){const L=Math.sqrt(ll);best={x,z,d,tx:dx/L,tz:dz/L,nx:-dz/L,nz:dx/L,width:s.width};}}
  if(!best||best.d>7)return null;const offset=(spec.side||0)*best.width*.5;best.x+=best.nx*offset;best.z+=best.nz*offset;return best;
 }
 function stroke(points,width,tone=0x242b27,lift=.008){let n=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.001)continue;const nx=-(b[1]-a[1])/L*width/2,nz=(b[0]-a[0])/L*width/2;n+=surface([[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]],'bitumen',tone,lift);}return n;}
 for(const spec of ASPHALT_DETAILS){const anchor=nearest(spec);if(!anchor){report.skipped.push(spec.id);continue;}const point=(u,v)=>[anchor.x+anchor.tx*u+anchor.nx*v,anchor.z+anchor.tz*u+anchor.nz*v];let count=0;
  if(spec.kind==='repair'){
   const l=spec.length/2,w=Math.min(spec.width,anchor.width*.60)/2,ring=[[-l+.17,-w],[l-.16,-w*.94],[l,-w+.12],[l-.03,w-.09],[l-.24,w],[-l+.10,w*.91],[-l,w-.18],[-l,-w+.14]].map(p=>point(...p));
   // Corners are gently cut rather than a recurring rectangular stamp.
   count+=surface(ring,'repair',spec.tone,.004);count+=stroke([...ring,ring[0]],.018,0x343b34,.006);
   count+=stroke([point(-l*.8,-w*.72),point(-l*.93,-w*.93),point(-l-.20,-w*.90)],.010,0x41483e,.007);
  }else if(spec.kind==='seal'||spec.kind==='joint'){
   const L=spec.length,points=[];for(let i=0;i<=5;i++)points.push(point((i/5-.5)*L,Math.sin(i*1.7)*.025));count+=stroke(points,spec.kind==='seal'?.025:.016,0x2b322d);
   if(spec.kind==='joint')count+=stroke([point(.2,0),point(.35,.22),point(.24,.38)],.010,0x384038);
  }else if(spec.kind==='cover'){
   const square=s=>[point(-s,-s),point(s,-s),point(s,s),point(-s,s)];
   count+=surface(square(.44),'repair',0x939487,.005);count+=surface(square(.325),'bitumen',0x363c34,.008);count+=surface(square(.285),'iron',0x635548,.010);
   // Low crosshatch and two lifting slots, kept flush with the road surface.
   for(let u=-.22;u<=.23;u+=.085){count+=stroke([point(u,-.245),point(u,.245)],.009,0x7d7363,.012);count+=stroke([point(-.245,u),point(.245,u)],.009,0x7d7363,.012);}
   for(const side of [-1,1])count+=surface([point(-.055,side*.20-.012),point(.055,side*.20-.012),point(.055,side*.20+.012),point(-.055,side*.20+.012)],'bitumen',0x252b25,.014);
  }
  if(count)report.features.push({id:spec.id,kind:spec.kind,anchor:[anchor.x,anchor.z],triangles:count,source:spec.source,placement:'visual estimate, snapped and clipped to the existing asphalt'});else report.skipped.push(spec.id);
 }
 for(const[key,b]of Object.entries(batches)){if(!b.p.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.computeVertexNormals();
  const m=finishSurface(new THREE.MeshStandardMaterial({map:key==='repair'?surfaceTexture('asphaltRepair'):null,vertexColors:true,roughness:key==='iron'?.88:.98,metalness:key==='iron'?.08:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-1}),key==='iron'?'roadIron':'roadRepair');m.userData.snowKind='street';
  const mesh=new THREE.Mesh(g,m);mesh.name='Asfalto · '+key+' · V28';mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);report.triangles+=b.p.length/9;report.batches++;
 }return report;
}
