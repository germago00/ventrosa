import {leafCrownGeometry} from './visual-finish.js';
import {CHURCH_GREEN,CHURCH_WALL_PATH,nearGardenGate,projectSegment} from './street-surfaces.js';
import * as THREE from 'three';
import {CHURCH_APPROACH} from './iglesia.js';

// Additive scenery only: no edits to a building, road, ramp, fountain or bar.
export function createRouteEnvironment(h,ground,structures,mapData,originalGround=ground){
 const{box,beam,quad,tri,meshInto,world,RAPIER,counts,lightAt}=h;
 const nearApproach=(x,z,d)=>CHURCH_APPROACH.some((r,i)=>i&&projectSegment(x,z,CHURCH_APPROACH[i-1],r).d<d);
 function spanDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
 function fence(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),n=Math.ceil(L/.85);
  for(let i=0;i<n;i++){
   const p=[a[0]+dx*i/n,a[1]+dz*i/n],q=[a[0]+dx*(i+1)/n,a[1]+dz*(i+1)/n],mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;
   if(nearApproach(mx,mz,1.8)||nearGardenGate(mx,mz))continue;
   if(CHURCH_WALL_PATH.some((r,k)=>k&&projectSegment(mx,mz,CHURCH_WALL_PATH[k-1],r).d<1.48))continue;
   const y0=ground(...p)+.08,y1=ground(...q)+.08;
   quad('fieldstone',[p[0],y0-.08,p[1]],[q[0],y1-.08,q[1]],[q[0],y1+.23,q[1]],[p[0],y0+.23,p[1]],0xbbb19c);
   if(world){const p0=[p[0],y0,p[1]],p1=[q[0],y1,q[1]],p2=[q[0],y1+1.10,q[1]],p3=[p[0],y0+1.10,p[1]];world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array([...p0,...p1,...p2,...p3]),new Uint32Array([0,1,2,0,2,3])));}
   for(const yy of [.39,1.02])beam([p[0],y0+yy,p[1]],[q[0],y1+yy,q[1]],.035,.035,0x404c43);
   for(let j=0;j<5;j++){const t=j/5,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t,y=y0+(y1-y0)*t;beam([x,y+.24,z],[x,y+1.10,z],j===0?.035:.019,j===0?.035:.019,0x404c43);}
  }
 }
 function tree(x,z,seed,scale=1){
  const y=ground(x,z),height=(5.3+seed*.15)*scale;meshInto('carpentry',new THREE.CylinderGeometry(.13,.24,height,9),x,y+height/2,z,0x897d65);
  for(let i=0;i<5;i++){const a=i*2.4+seed,xx=x+Math.sin(a)*1.1,zz=z+Math.cos(a)*1.0;beam([x,y+height*.6,z],[xx,y+height+1.1,zz],.12,.14,0x756f5b,'carpentry');const g=leafCrownGeometry();g.scale(2.0*scale,1.75*scale,1.9*scale);meshInto('foliage',g,xx,y+height+.55+(i%2)*.45,zz,0xffffff);}
 }
 function church(){
  const church=structures.find(v=>v.id===918932);if(!church)return;const y=church.base;
  for(const xx of [71.02,97.80])for(const zz of [-171.30,-148.04])for(let i=0;i<23;i++){
   const sy=y+.22+i*.43,wide=i%2===0;const sx=xx<80?-1:1,sz=zz<-160?-1:1,width=wide?.88:.59,tone=i%4===0?0xb8aa93:0xd4c2a4;box('ashlar',xx+sx*.03,sy,zz-sz*width/2,.06,.39,width,tone);box('ashlar',xx-sx*width/2,sy,zz+sz*.03,width,.39,.06,tone);
  }
  // The user's views show one green square wrapping around the west and
  // front of the church, above the Placita rock. Keep the building side open.
  const ring=CHURCH_GREEN;
  fence(ring[0],ring[1]);for(let i=3;i<8;i++)fence(ring[i],ring[i+1]);
  fence(ring[8],[60,-166]);fence([60,-170],ring[0]);
  for(const[x,z]of [[60,-170],[60,-166]])box('ashlar',x,ground(x,z)+.6,z,.36,1.20,.36,0xb9ad96);
  for(const[x,z,seed]of [[64,-162,1],[64,-152,2],[68,-132,3],[81,-130,4]])tree(x,z,seed);
  // The straight upper retaining wall meets exposed rock on the right, as
  // seen from Placita. Follow the terrain at the toe and cap the wall in stone.
  for(let k=3;k<7;k++){
   const a=ring[k],b=ring[k+1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),n=Math.ceil(L/2.1),nx=-dz/L,nz=dx/L;
   for(let i=0;i<n;i++){
    const t=i/n,u=(i+1)/n,p=[a[0]+dx*t,a[1]+dz*t],q=[a[0]+dx*u,a[1]+dz*u],topA=[p[0],y-.08,p[1]],topB=[q[0],y-.08,q[1]],baseA=[p[0]-nx*.8,originalGround(...p)-.12,p[1]-nz*.8],baseB=[q[0]-nx*.8,originalGround(...q)-.12,q[1]-nz*.8];
    const mx=(p[0]+q[0])*.5,mz=(p[1]+q[1])*.5;
    if(nearApproach(mx,mz,2.15)||nearGardenGate(mx,mz,.38))continue;
    if(Math.max(topA[1]-baseA[1],topB[1]-baseB[1])<.36)continue;
    if(k===3){
     const m=[(topA[0]+baseB[0])*.5-nx*.30,(topA[1]+baseB[1])*.5+.35*Math.sin(i*2.3),(topA[2]+baseB[2])*.5-nz*.30];
     for(const[v,w,j]of [[topA,topB,0],[topB,baseB,1],[baseB,baseA,2],[baseA,topA,3]])tri('clockRock',v,w,m,[0xe6e3d0,0xf3ecdb,0xdedecb,0xd3d6c3][(i+j)%4]);
    }else{
     const lowA=[p[0],Math.min(topA[1]-.12,baseA[1])-.35,p[1]],lowB=[q[0],Math.min(topB[1]-.12,baseB[1])-.35,q[1]];
     const u=t*L/2.5,v=u+(L/n)/2.5,top=topA[1]/2.5;
     quad('localRubble',lowA,lowB,topB,topA,i%4===0?0xc1b59d:0xcac0a9,[[u,lowA[1]/2.5],[v,lowB[1]/2.5],[v,top],[u,top]]);
     beam(topA,topB,.14,.29,0xc9c0ad,'ashlar');
    }
   }
  }
  // The garden gate opens through the stone parapet. Show its face on
  // either side of the ramp, downhill of the turf and fence.
  for(const [a,b] of [[65.7,71.12],[74.88,83.5]]){
   const n=Math.ceil((b-a)/1.15);
   for(let i=0;i<n;i++){
    const p=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n;
    const edge=x=>-124+(x-65)/24+1.05;
    const z0=edge(p),z1=edge(q),top=y+.14,lo0=Math.min(top-.40,ground(p,z0)-.16),lo1=Math.min(top-.40,ground(q,z1)-.16);
    quad('localRubble',[p,lo0,z0],[q,lo1,z1],[q,top,z1],[p,top,z0],0xc6bba6,
     [[p/2.5,lo0/2.5],[q/2.5,lo1/2.5],[q/2.5,top/2.5],[p/2.5,top/2.5]]);
    quad('ashlar',[p,top,z0],[q,top,z1],[q,top,z1-1],[p,top,z0-1],0xcbc2ad);
   }
  }
  tree(68.1,-127.6,2,1.22);tree(77.9,-128.4,3,1.12);
  const x=75.7,z=-124.4,base=ground(x,z);
  meshInto('plain',new THREE.CylinderGeometry(.040,.075,4,8),x,base+2,z,0x293439);
  box('plain',x,base+.24,z,.19,.48,.19,0x555a53);
  for(const [dx,h] of [[-.25,3.54],[.28,4.14]]){
   beam([x,base+h-.31,z],[x+dx,base+h-.19,z],.05,.05,0x303b3e);
   meshInto('plain',new THREE.CylinderGeometry(.16,.095,.30,4),x+dx,base+h,z,0xe3e1cf,.7854);
   meshInto('plain',new THREE.ConeGeometry(.21,.16,4),x+dx,base+h+.21,z,0x30373a,.7854);
   lightAt?.([x+dx,base+h,z]);
  }
  counts.churchFence=1;counts.churchGardenTrees=6;counts.churchPlaza='green square, west and south';

 }
 function gardens(){
  const ring=[[43.4,-56.2],[51,-59.7],[60.8,-65.8]],roads=mapData.roads.filter(r=>!['path','track','footway'].includes(r.kind));
  for(let j=0;j<ring.length-1;j++){
   const a=ring[j],b=ring[j+1],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));
   for(let i=0;i<n;i++){
    const p=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n],q=[a[0]+(b[0]-a[0])*(i+1)/n,a[1]+(b[1]-a[1])*(i+1)/n],mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;
    if(roads.some(r=>r.points.some((v,k)=>k&&spanDistance(mx,mz,[r.points[k-1][0],r.points[k-1][2]],[v[0],v[2]])<r.width/2+.65)))continue;
    const y0=ground(...p),y1=ground(...q);quad('fieldstone',[p[0],y0,p[1]],[q[0],y1,q[1]],[q[0],y1+.64,q[1]],[p[0],y0+.64,p[1]],0xd1c7af);beam([p[0],y0+.65,p[1]],[q[0],y1+.65,q[1]],.24,.34,0xb7ae98,'ashlar');
   }
  }
  counts.routeGardenWalls=1;
 }
 return{build:()=>{church();gardens();}};
}
