import {solidFence} from './fence-collision.js';
// Fixed footprint, base and roof. Openings and pen face the church.
export const SHEEPFOLD_ID=922940;
export function sheepfoldFront(house,church={x:88.76,z:-158.45}){
 let best;for(let i=0;i<house.ring.length;i++){const a=house.ring[i],b=house.ring[(i+1)%house.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);let nx=-dz/L,nz=dx/L;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(nx*(mx-house.x)+nz*(mz-house.z)<0){nx=-nx;nz=-nz;}const score=(nx*(church.x-mx)+nz*(church.z-mz))/Math.hypot(church.x-mx,church.z-mz);if(!best||score>best.score)best={index:i,a,b,dx,dz,L,nx,nz,score,angle:Math.atan2(nx,nz)};}return best;
}
export function createSheepfold(h,ground){
 const {quad,tri,box,beam,counts,world,RAPIER,registerEntry,doorLevel}=h;
 function facade(house,roofY,eave){
  if(house.id!==SHEEPFOLD_ID)return false;counts.sheepfold=1;const front=sheepfoldFront(house);
  for(let i=0;i<house.ring.length;i++){
   const a=house.ring[i],b=house.ring[(i+1)%house.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<1)continue;
   let nx=-dz/L,nz=dx/L;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(nx*(mx-house.x)+nz*(mz-house.z)<0){nx=-nx;nz=-nz;}
   const angle=Math.atan2(nx,nz),p=(u,y,d=.045)=>[a[0]+dx*u+nx*d,y,a[1]+dz*u+nz*d];
   const panel=(u,v,low,high,d=.045,key='fieldstone',color=0xc7bda7)=>{if(high<=low)return;quad(key,p(u,low,d),p(v,low,d),p(v,high,d),p(u,high,d),color,[[0,0],[(v-u)*L/2.7,0],[(v-u)*L/2.7,(high-low)/2.7],[0,(high-low)/2.7]]);};
   if(i===front.index){
    const [doorX,,doorZ]=p(.18,0,.15),floor=doorLevel(doorX,house.bottom+.06,doorZ,3,angle);
    registerEntry(doorX,floor,doorZ,3,angle,house.id);
    const holes=[{u:.18,w:3,low:floor,high:Math.min(eave-.25,floor+2.65),door:true},...[.43,.65,.85].map(u=>({u,w:3.1,low:house.base+1.35,high:eave-.35}))];let previous=0;
    for(const o of holes){const left=o.u-o.w/2/L,right=o.u+o.w/2/L;panel(previous,left,house.bottom,eave);panel(left,right,house.bottom,o.low);panel(left,right,o.high,eave);panel(left,right,o.low,o.high,-2.4,'plain',0x282b21);quad('plain',p(left,o.low,-2.4),p(right,o.low,-2.4),p(right,o.low,.01),p(left,o.low,.01),0x9b8c5c);for(const t of [left,right])beam(p(t,o.low,.09),p(t,o.high,.09),.14,.16,0x796344,'carpentry');beam(p(left,o.high,.13),p(right,o.high,.13),.19,.25,0x6e5d43,'carpentry');if(o.door){for(let u=left;u<right;u+=.20/L)beam(p(u,floor+.04,.14),p(u,floor+1.24,.14),.12,.14,0x827052,'carpentry');for(const yy of [floor+.25,floor+1.05])beam(p(left,yy,.16),p(right,yy,.16),.09,.10,0x5d513b);}previous=right;}panel(previous,1,house.bottom,eave);
    const start=.035,end=.965,d=3.5,n=Math.ceil((end-start)*L/2),post=u=>{const q=p(u,0,d),y=ground(q[0],q[2]);box('carpentry',q[0],y+.62,q[2],.12,1.24,.12,0x756345);};
    for(let j=0;j<=n;j++)post(start+j/n*(end-start));
    for(let j=0;j<n;j++){const u=start+j/n*(end-start),v=start+(j+1)/n*(end-start);if((u+v)/2>.13&&(u+v)/2<.23)continue;const A0=p(u,0,d),B0=p(v,0,d);for(const q of [A0,B0])q[1]=ground(q[0],q[2]);solidFence(world,RAPIER,A0,B0,0,1.13);for(const yy of [.33,.72,1.10]){const A=p(u,0,d),B=p(v,0,d);A[1]=ground(A[0],A[2])+yy;B[1]=ground(B[0],B[2])+yy;beam(A,B,.025,.025,0x666653);}}
    for(const u of [start,end]){const A0=p(u,0,.12),B0=p(u,0,d);for(const q of [A0,B0])q[1]=ground(q[0],q[2]);solidFence(world,RAPIER,A0,B0,0,1.13);for(const yy of [.33,.72,1.10]){const A=p(u,0,.12),B=p(u,0,d);A[1]=ground(A[0],A[2])+yy;B[1]=ground(B[0],B[2])+yy;beam(A,B,.025,.025,0x666653);}}counts.sheepfoldOpenWindows=3;counts.sheepfoldPen=1;
   }else panel(0,1,house.bottom,eave);
   const top=roofY([mx,mz]);if(top>eave+.1)tri('fieldstone',p(0,eave),p(1,eave),p(.5,top),0xc7bda7);
   beam(p(0,eave,.15),p(1,eave,.15),.17,.29,0x6e5d43,'carpentry');for(let u=.8;u<L;u+=1.15)beam(p(u/L,eave-.12,.06),p(u/L,eave-.12,.40),.11,.12,0x736047,'carpentry');
  }return true;
 }return{facade};
}
