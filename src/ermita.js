export const ERMITA_ID=923923;
export const ERMITA_DESTINATION=[-106.9,116.03];

export function createErmita({box,beam,tri,quad,world,RAPIER,counts,registerEntry,doorLevel},ground){
 function facade(house,roofY){
  if(house.id!==ERMITA_ID)return false;
  counts.ermita=1;
  const [,cornerSouth,,,cornerNorth]=house.ring;
  const length=Math.hypot(cornerSouth[0]-cornerNorth[0],cornerSouth[1]-cornerNorth[1]);
  const tx=(cornerSouth[0]-cornerNorth[0])/length,tz=(cornerSouth[1]-cornerNorth[1])/length;
  const nx=tz,nz=-tx,angle=Math.atan2(nx,nz);
  const x=cornerNorth[0]+tx*length*.73,z=cornerNorth[1]+tz*length*.73;
  const p=(u,y,v=.028)=>[x+tx*u+nx*v,y,z+tz*u+nz*v];
  const [doorX,,doorZ]=p(0,0,.056),sill=doorLevel(doorX,ground(x+.36,z)+.02,doorZ,1.14,angle),shoulder=sill+1.50,radius=.57,trim=.23;
  registerEntry(doorX,sill,doorZ,1.14,angle,house.id);
  const outer=radius+trim,left=-length*.73,right=length*.27;
  const body=(a,b,y,yy)=>quad('localLimestone',p(a,y),p(b,y),p(b,yy),p(a,yy),0xe2d6c5,
   [[a/3,y/3],[b/3,y/3],[b/3,yy/3],[a/3,yy/3]]);
  const high=shoulder+outer+.03;
  body(left,-radius,house.bottom,shoulder);body(radius,right,house.bottom,shoulder);
  body(left,-outer,shoulder,high);body(outer,right,shoulder,high);
  quad('localLimestone',p(left,high),p(right,high),p(right,roofY(cornerSouth)),p(left,roofY(cornerNorth)),0xe2d6c5,
   [[0,0],[length/3,0],[length/3,1],[0,1]]);
  body(-radius,radius,house.bottom,sill);
  const arch=(r,a,v)=>p(r*Math.cos(a),shoulder+r*Math.sin(a),v);
  for(let i=0;i<16;i++){
   const a=Math.PI*i/16,b=Math.PI*(i+1)/16;
   quad('localLimestone',arch(outer,a),arch(outer,b),p(outer*Math.cos(b),high),p(outer*Math.cos(a),high),0xe2d6c5);
   quad('ashlar',arch(radius,a+.014,.049),arch(radius,b-.014,.049),arch(outer,b-.014,.049),arch(outer,a+.014,.049),i===7||i===8?0xc0b29f:0xb5ab9d);
   quad('plain',arch(radius,a,.05),arch(radius,b,.05),arch(radius,b,-.32),arch(radius,a,-.32),0xa99a85);
   tri('plain',p(0,shoulder,-.321),arch(radius,a,-.321),arch(radius,b,-.321),0x6a5945);
  }
  for(const u of [-radius,radius])quad('plain',p(u,sill,.05),p(u,sill,-.32),p(u,shoulder,-.32),p(u,shoulder,.05),0xb9ae9a);
  quad('stone',p(-radius,sill,.05),p(radius,sill,.05),p(radius,sill,-.32),p(-radius,sill,-.32),0xa59c88);
  const block=(u,y,v,w,h,d,key,col)=>box(key,...p(u,y,v),w,h,d,col,angle);
  block(0,sill+.75,-.345,1.14,1.5,.045,'carpentry',0x584033);
  for(const u of [-.29,.29]){
   block(u,sill+.64,-.317,.39,.66,.013,'carpentry',0x674b38);
   block(u,sill+1.23,-.314,.22,.29,.012,'plain',0x82775b);
  }
  block(.065,sill+.72,-.303,.035,.15,.035,'plain',0x353934);
  block(-.96,sill+1.24,.052,.23,.33,.041,'plain',0x485a52);
  for(let i=0;i<3;i++)block(-.96,sill+1.31-i*.062,.076,.143,.014,.006,'plain',0xd1c4a5);
  for(const [a,b] of house.ring.map((a,i)=>[a,house.ring[(i+1)%house.ring.length]])){
   const y=house.base+house.height;
   beam([a[0],y,a[1]],[b[0],y,b[1]],.145,.19,0x645540,'carpentry');
  }
  // The door is shut. The original building boundary still supplies collision.
  const a=[cornerNorth[0],house.bottom,cornerNorth[1]],b=[cornerSouth[0],house.bottom,cornerSouth[1]];
  const c=[cornerSouth[0],roofY(cornerSouth),cornerSouth[1]],d=[cornerNorth[0],roofY(cornerNorth),cornerNorth[1]];
  world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array([...a,...b,...c,...a,...c,...d]),new Uint32Array([0,1,2,3,4,5])));
  buildWalkway();
  return true;
 }

 function buildWalkway(){
  const start=[-106.75,116.4],end=[-111.15,115.71],dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length;
  const point=(u,v)=>[start[0]+tx*u-tz*v,start[1]+tz*u+tx*v];
  const deck=Math.max(...[0,.25,.5,.75,1].map(t=>ground(...point(t*length,0))))+.19;
  const angle=Math.atan2(-tz,tx),width=1.38;
  const b=(u,v,y,w,h,d,key,color,solid=false)=>{
   const [x,z]=point(u,v);
   box(key,x,y,z,w,h,d,color,angle,solid);
  };
  b(length/2,0,deck-.09,length,.14,width,'carpentry',0x858073,true);
  for(let i=0;i<Math.floor(length/.16);i++)b((i+.5)*.16,0,deck-.02,.151,.039,width,'carpentry',[0xaca394,0x9a9284,0xb0a696,0x9d9587][i%4]);
  for(const end of [0,length]){
   const sign=end===0?-1:1,step=end+sign*.16,base=ground(...point(step,0)),top=deck-.11;
   b(step,0,(top+base-.08)/2,.32,Math.max(.09,top-base+.08),width+.07,'stone',0xb7af9c,true);
  }
  for(const side of [-1,1]){
   const v=side*(width/2-.07);
   for(let u=.045;u<length;u+=length/4)b(u,v,deck+.45,.092,.90,.09,'carpentry',0x9a9281);
   b(length-.046,v,deck+.45,.092,.90,.09,'carpentry',0x9a9281);
   b(length/2,v,deck+.90,length,.105,.115,'carpentry',0x9b9180);
   for(const h of [.31,.59])b(length/2,v,deck+h,length,.067,.077,'carpentry',0xa39a89);
   const [x,z]=point(length/2,v);
   world.createCollider(RAPIER.ColliderDesc.cuboid(length/2,.45,.06).setTranslation(x,deck+.46,z).setRotation({x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)}));
  }
 }
 return{facade};
}
