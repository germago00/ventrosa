export function furnishCal5({box,y,ceiling,half,frontWall,upperBack,core,arrivalZ,upperLane,doorX,tint,addLight}){
 const {left,right,front,back}=core,wallHeight=ceiling-y-.17;
 const item=(x,h,z,w,height,d,color,solid=true)=>box(x,y+h,z,w,height,d,color,solid);
 function wall(axis,at,start,end,...doors){
  const panel=(a,b,h=wallHeight,base=0)=>axis==='x'
   ?item((a+b)/2,base+h/2,at,b-a,h,.12,tint.plaster)
   :item(at,base+h/2,(a+b)/2,.12,h,b-a,tint.plaster);
  let cursor=start;
  for(const [center,span] of doors.sort((a,b)=>a[0]-b[0])){
   const a=center-span/2,b=center+span/2;
   panel(cursor,a);panel(a,b,wallHeight-2.08,2.08);
   for(const jamb of [a,b]){
    if(axis==='x')item(jamb,1.04,at,.055,2.08,.15,tint.trim,false);
    else item(at,1.04,jamb,.15,2.08,.055,tint.trim,false);
   }
   cursor=b;
  }
  panel(cursor,end);
 }
 const wx=(...args)=>wall('x',...args),wz=(...args)=>wall('z',...args);
 const bedrooms=-3.85,kitchen=-9.92,upperDoor=(upperLane.z1+upperLane.z2)/2;
 wx(bedrooms,-half,0,[-1.85,.96]);wx(bedrooms,0,half,[1.70,.98]);wz(0,bedrooms,frontWall);
 wx(kitchen,-half,0,[-1.85,.98]);wx(kitchen,0,half,[1.72,.98]);wz(0,upperBack,kitchen);
 // Both doors face the open living room and its hall on the west side.
 wz(left,back,front,[arrivalZ,.87],[upperDoor,.85]);
 wz(right,back,front);
 wx(back,left,right);
 wx(front,left,right);
 const upperWall=(z)=>box((left+right)/2,(y+ceiling)/2,z,right-left,ceiling-y,.12,tint.plaster);
 upperWall(upperLane.z1);upperWall(upperLane.z2);
 wx(-5.13,-half,-2.30);wx(-7.20,-half,-2.30);
 wz(-2.30,-7.20,-5.13,[-6.13,.91]);
 wx(-8.72,-half,-2.30);wx(-9.72,-half,-2.30);wz(-2.30,-9.72,-8.72,[-9.22,.84]);
 wz(-2.30,-8.72,-7.20,[-7.95,.87]);


 function bed(x,z,w,tone){
  item(x,.22,z,w,.40,1.92,tint.wood);
  item(x,.45,z,w-.045,.13,1.88,0xe9dfca,false);
  item(x,.533,z+.25,w-.06,.04,1.31,tone,false);
  item(x,.563,z-.62,w*.82,.10,.36,0xf2e5d6,false);
  item(x,.49,z-.93,w,.89,.10,tint.trim);
 }
 function wardrobe(x,z,w,d){
  item(x,.95,z,w,1.90,d,0x89704e);
  item(x,.99,z+d/2+.02,.035,.16,.04,tint.trim,false);
 }
 function chair(x,z,tone,face){
  item(x,.24,z,1.10,.44,.77,tone);
  item(x,.53,z+face*.30,1.08,.44,.18,tone,false);
  for(const u of [-.46,.46])item(x+u,.42,z,.17,.19,.70,tone,false);
 }
 function sink(x,z,w){
  item(x,.77,z,w,.16,.44,0xe9e5d9);
  item(x,.39,z,.14,.72,.17,0xdedbcf);
  item(x,.92,z-.17,.04,.16,.045,0x898c88,false);
 }
 for(let x=-half+.11;x<-.08;x+=.19) item(x,.003,-1.98,.181,.009,3.61,Math.round(x*100)%3?0xab8358:0xb69267,false);
 for(const [a,b] of [[-half,-doorX-.55],[-doorX+.55,-.06]]){
  for(let row=0;row<8;row++)for(let x=a;x<b-.035;x+=.31){
   const w=Math.min(.30,b-x);
   item(x+w/2,.13+row*.251,frontWall-.115,w,.24,.055,row%3?0xa99881:0xb7aa94,false);
  }
 }
 bed(-2.87,-1.51,1.39,0x77836d);bed(.72,-1.54,.91,0x71879a);
 for(const h of [.30,.72,1.14,1.56,1.98])item(3.43,h,-1.32,.42,.055,1.22,tint.wood);
 for(const z of [-1.94,-.70])item(3.43,1.02,z,.42,2.04,.054,tint.trim);
 chair(-3.02,-4.72,0x84634f,-1);chair(-1.12,-4.62,0x84634f,-1);
 item(-3.39,.30,-6.12,.57,.53,1.25,0xe7e2d5);
 item(-3.39,.574,-6.12,.45,.025,1.02,0xbcc9c5,false);
 sink(-2.88,-5.51,.51);sink(-2.69,-9.43,.45);
 item(-3.37,.24,-9.19,.37,.45,.52,0xe8e5db);
 item(-3.37,.53,-9.41,.38,.43,.18,0xe6e1d7);
 item(1.37,.44,-12.49,2.36,.86,.54,0xba9a60);
 item(1.37,.90,-12.49,2.40,.074,.58,0xdfc488);
 item(.53,.947,-12.48,.46,.025,.40,0x8e9694,false);
 item(.55,1.04,-12.69,.035,.17,.041,0x8d9594,false);
 item(1.66,.948,-12.49,.61,.025,.36,0x363532,false);
 for(const x of [1.50,1.81])for(const z of [-12.61,-12.41])item(x,.965,z,.115,.014,.115,0x282825,false);
 item(3.25,.40,-11.90,.65,.76,.57,0x242522);
 item(3.25,1.60,-11.99,.19,1.72,.19,0x242522);
 item(2.94,.83,-10.99,.59,1.66,.55,0xd8dcd7);
 item(2.93,1.04,-10.70,.37,.035,.041,0x858889,false);
 for(const h of [.26,.77,1.28,1.79])item(-3.38,h,-7.96,.52,.06,1.15,tint.wood);
 bed(-2.79,-11.74,1.35,0x957664);
 wardrobe(-.75,-10.95,1.17,.43);
 for(const [x,z] of [[-1.8,-1.7],[1.8,-1.7],[-2.8,-4.3],[1.7,-11.45],[-1.8,-11.4]])addLight(x,y+2.32,z);
}
