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
 // Arrival faces the living room. Plaza bedrooms are to its right.
 wz(left,back,front);wz(right,back,front,[arrivalZ,.88],[upperDoor,.88]);
 wx(back,left,right);wx(front,left,right);
 const upperWall=z=>box((left+right)/2,(y+ceiling)/2,z,right-left,ceiling-y,.12,tint.plaster);
 upperWall(upperLane.z1);upperWall(upperLane.z2);
 // A return beside the bedrooms links the larger living room to its balcony.
 // The left branch runs behind the stairwell toward the rear rooms.
 wx(-10.25,-half,-2.14);wz(-2.14,-13.02,-10.25,[-11.10,.88]);
 wx(-13.02,-half,-2.14);
 wz(2.42,-13.02,-10.25,[-11.55,.88]);
 wx(-10.25,2.42,half);
 wx(-13.02,2.42,half);
 wx(rearRooms,-half,0,[-1.28,.96]);wx(rearRooms,0,2.18,[1.15,.94]);
 wz(0,upperBack,rearRooms);wz(2.18,upperBack,rearRooms);
 wx(rearRooms,2.18,half,[3.06,.87]);
 wx(-14.91,2.18,half);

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
 chair(3.12,-6.43,0x84634f,1);chair(3.12,-8.13,0x84634f,-1);
 item(-3.39,.30,-11.89,.57,.53,1.25,0xe7e2d5);
 item(-3.39,.574,-11.89,.45,.025,1.02,0xbcc9c5,false);
 sink(-3.20,-10.78,.51);sink(3.43,-14.49,.45);
 item(3.30,.24,-13.92,.37,.45,.52,0xe8e5db);
 item(3.30,.53,-13.70,.38,.43,.18,0xe6e1d7);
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
 for(const z of [-10.70,-11.63,-12.55])for(const h of [.26,.77,1.28,1.79])
  item(3.48,h,z,.42,.06,.80,tint.wood);
 bed(1.03,-15.40,1.35,0x957664);
 wardrobe(.43,-13.43,.61,.41);
 for(const [x,z] of [[-1.8,-1.7],[1.8,-1.7],[-2.8,-4.3],[1.1,-14.4],[-1.8,-14.4],[-1.2,-11.7]])addLight(x,y+2.32,z);
}
