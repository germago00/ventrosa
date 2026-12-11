import * as THREE from 'three';
import {projectSegment} from './street-surfaces.js';

const isStreet=road=>!road.bridge&&!['track','path','footway'].includes(road.kind);
const urban=(x,z)=>x>-125&&x<195&&z>-203&&z<163;
const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z);

export function addStreetLamps({box,beam,tri,lightAt,counts},ground,map,structures,knownLamps,protect){
 const roads=map.roads.filter(isStreet),positions=[];
 const segments=roads.flatMap(r=>r.points.slice(1).map(([x,,z],i)=>({a:[r.points[i][0],r.points[i][2]],b:[x,z],half:r.width/2})));
 const walls=structures.filter(b=>!b.special).flatMap(b=>b.ring.map((a,i)=>[a,b.ring[(i+1)%b.ring.length]]));
 const inside=(x,z,ring)=>ring.reduce((hit,a,i)=>{
  const b=ring[(i+1)%ring.length];return (a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]?!hit:hit;
 },false);
 function canPlace(x,z,y){
  if(protect(x,z)||Math.abs(ground(x,z)-y)>.58)return false;
  if(structures.some(h=>Math.hypot(h.x-x,h.z-z)<35&&inside(x,z,h.ring)))return false;
  if(walls.some(([a,b])=>Math.abs(a[0]-x)<22&&Math.abs(a[1]-z)<22&&projectSegment(x,z,a,b).d<.48))return false;
  return !segments.some(({a,b,half})=>Math.abs(a[0]-x)<9&&Math.abs(a[1]-z)<9&&projectSegment(x,z,a,b).d<half+.24);
 }
 function lantern(x,z,display='street'){
  const y=ground(x,z),post=0x424844,glass=0xc9bd9e,h=display==='plaza'?2.9:3.12;
  box('ashlar',x,y+.10,z,.26,.23,.26,0x9d9785,0,true);
  box('plain',x,y+.30,z,.16,.28,.16,post);
  beam([x,y+.28,z],[x,y+h-.25,z],.086,.086,post);
  box('plain',x,y+h-.23,z,.24,.055,.24,post);
  box('plain',x,y+h-.06,z,.22,.28,.22,glass);
  box('plain',x,y+h+.088,z,.31,.043,.31,post);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let i=0;i<4;i++){
   const a=corners[i],b=corners[(i+1)%4];
   tri('plain',[x+a[0]*.15,y+h+.10,z+a[1]*.15],[x+b[0]*.15,y+h+.10,z+b[1]*.15],[x,y+h+.24,z],post);
  }
  lightAt([x,y+h-.07,z],{power:display==='plaza'?7.3:5.7,range:display==='plaza'?12:10.7,street:true});
  positions.push({x,z});
 }
 // Civic spaces and pedestrian access outside the OSM street centerlines.
 const local=[
  [[-31.0,-.8],[-29.8,-1.7],[-34.1,2.4]],
  [[-18.2,-11.2],[-16.8,-11.8],[-13.0,-14.5]],
  [[-10.4,147.2],[-11.6,149.5],[-16.0,142.8]],
  [[-42.2,138.9],[-38.8,140.0],[-46.1,137.4]],
  [[165.3,9.3],[164,7.0],[166.6,12.9]],
  [[-94.0,37.4],[-95.7,38.2],[-93.6,37.1]],
  [[-45.5,73.3],[-45.9,74.5],[-47.7,73.1]],
  [[67.7,-147.1],[65.4,-143.6],[64.2,-149.5]]
 ];
 for(const group of local){
  const spot=group.find(([x,z])=>!knownLamps.some(p=>distance(p,x,z)<8.7)&&canPlace(x,z,ground(x,z)));
  if(spot)lantern(...spot,'plaza');
 }
 for(const road of roads){
  let walking=7+(road.id.length%5),side=1;
  for(let i=1;i<road.points.length;i++){
   const [ax,,az]=road.points[i-1],[bx,,bz]=road.points[i],L=Math.hypot(bx-ax,bz-az);
   walking+=L;
   if(walking<21||!urban(bx,bz)||protect(bx,bz)||L<.05)continue;
   if(knownLamps.some(p=>distance(p,bx,bz)<15.8)){walking=15;continue;}
   const y=ground(bx,bz),nx=-(bz-az)/L,nz=(bx-ax)/L;
   const candidate=[side,-side].flatMap(sign=>[.42,.84,1.22].map(d=>{
    const distance=sign*(road.width/2+d);return [bx+nx*distance,bz+nz*distance];
   })).find(([x,z])=>canPlace(x,z,y));
   if(!candidate){walking=19;continue;}
   lantern(...candidate);side=-side;walking=0;
  }
 }
 counts.streetLamps={added:positions.length,total:knownLamps.length,positions};
}

// One transparent batch leaves a visible pool at every lamp within view.
// The three existing point lights still give nearby houses and avatars depth.
export function streetLampPools(scene,lamps,ground){
 const geometry=new THREE.BufferGeometry(),positions=[],strength=[],indices=[];
 for(const lamp of lamps){
  if(lamp.bulb===false)continue;
  const radius=lamp.street?7.2:6.5,n=20;
  const add=(x,z,a)=>{positions.push(x,ground(x,z)+.107,z);strength.push(a);return positions.length/3-1;};
  const center=add(lamp.x,lamp.z,.36);
  const rings=[.28,.56,.81,1].map((r,j)=>Array.from({length:n},(_,i)=>{
   const a=i/n*Math.PI*2;
   return add(lamp.x+Math.cos(a)*r*radius,lamp.z+Math.sin(a)*r*radius,[.31,.18,.054,0][j]);
  }));
  for(let i=0;i<n;i++){
   const j=(i+1)%n;indices.push(center,rings[0][j],rings[0][i]);
   for(let k=1;k<rings.length;k++)indices.push(rings[k-1][i],rings[k-1][j],rings[k][i],rings[k][i],rings[k-1][j],rings[k][j]);
  }
 }
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('lampStrength',new THREE.Float32BufferAttribute(strength,1));
 geometry.setIndex(indices);
 const night={value:0},material=new THREE.ShaderMaterial({
  uniforms:{night},transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:'attribute float lampStrength; varying float intensity; void main(){ intensity=lampStrength; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader:'uniform float night; varying float intensity; void main(){ gl_FragColor=vec4(.47,.32,.15,intensity*night); }'
 });
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='Farolas · luz sobre el pavimento';mesh.userData.gameplayDynamic=true;mesh.visible=false;
 scene.add(mesh);
 return amount=>{night.value=amount;mesh.visible=amount>.03;};
}
