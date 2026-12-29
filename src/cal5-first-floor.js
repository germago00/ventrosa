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
 const bedrooms=-3.85,rearRooms=-13.10,upperDoor=(upperLane.z1+upperLane.z2)/2;
 wx(bedrooms,-half,0,[-1.85,.96]);wx(bedrooms,0,half,[1.70,.98]);wz(0,bedrooms,frontWall);
 // Both stair doors open to the living room and its passage on the balcony side.
 wz(left,back,front,[arrivalZ,.87],[upperDoor,.85]);
 wz(right,back,front);wx(back,left,right);wx(front,left,right);
 const upperWall=z=>box((left+right)/2,(y+ceiling)/2,z,right-left,ceiling-y,.12,tint.plaster);
 upperWall(upperLane.z1);upperWall(upperLane.z2);
 // Doorways on the outer side of the straight hall. Storage extends back
 // along the side of the landing so its doorway only takes up one bay.
 wx(-5.43,-half,-2.16);wx(-7.55,-half,-2.16);
 wz(-2.16,-7.55,-5.43,[-6.58,.89]);
 wz(-2.16,-11.45,-7.55,[-8.23,.90]);
 wx(-11.45,-half,-2.16);
 // At the turn the kitchen is straight ahead; bedroom 3 opens off the
 // same rear wall along the second leg. The small bathroom closes the L.
 wx(rearRooms,-half,0,[-1.37,.96]);wx(rearRooms,0,2.18,[1.28,.94]);wz(0,upperBack,rearRooms);
 wz(-half+.04,-13.10,-11.45);
 wx(-11.45,left,2.18);
 wz(2.18,-13.10,-11.45,[ -12.28,.91]);
 wx(-11.32,2.18,half);
 wz(2.18,upperBack,rearRooms);
 wx(rearRooms,2.18,half);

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
 chair(-3.05,-5.00,0x84634f,-1);chair(-.98,-4.49,0x84634f,-1);
 item(-3.39,.30,-6.12,.57,.53,1.25,0xe7e2d5);
 item(-3.39,.574,-6.12,.45,.025,1.02,0xbcc9c5,false);
 sink(-2.94,-5.87,.51);sink(3.43,-12.47,.45);
 item(3.40,.24,-11.87,.37,.45,.52,0xe8e5db);
 item(3.40,.53,-11.65,.38,.43,.18,0xe6e1d7);
 const kitchenItem=(x,h,z,...params)=>item(-x,h,z-2.95,...params);
 kitchenItem(1.37,.44,-12.49,2.36,.86,.54,0xba9a60);
 kitchenItem(1.37,.90,-12.49,2.40,.074,.58,0xdfc488);
 kitchenItem(.53,.947,-12.48,.46,.025,.40,0x8e9694,false);
 kitchenItem(.55,1.04,-12.69,.035,.17,.041,0x8d9594,false);
 kitchenItem(1.66,.948,-12.49,.61,.025,.36,0x363532,false);
 for(const x of [1.50,1.81])for(const z of [-12.61,-12.41])kitchenItem(x,.965,z,.115,.014,.115,0x282825,false);
 kitchenItem(3.25,.40,-11.90,.65,.76,.57,0x242522);
 kitchenItem(3.25,1.60,-11.99,.19,1.72,.19,0x242522);
 kitchenItem(2.94,.83,-10.99,.59,1.66,.55,0xd8dcd7);
 kitchenItem(2.93,1.04,-10.70,.37,.035,.041,0x858889,false);
 for(const z of [-8.45,-9.74,-11.02])for(const h of [.26,.77,1.28,1.79])
  item(-3.39,h,z,.48,.06,1.16,tint.wood);
 bed(1.03,-14.53,1.35,0x957664);
 wardrobe(.43,-13.43,.61,.41);
 for(const [x,z] of [[-1.8,-1.7],[1.8,-1.7],[-2.8,-4.3],[1.1,-14.4],[-1.8,-14.4],[-1.2,-11.7]])addLight(x,y+2.32,z);
}
