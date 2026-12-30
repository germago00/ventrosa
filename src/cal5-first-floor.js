export function furnishCal5({box,y,ceiling,half,frontWall,upperBack,core,arrivalZ,upperEntryDepth,doorX,tint,editable,registerDoor,planEdits,planAdded,onFireplace,addLight}){
 const {left,right,front,back}=core,wallHeight=ceiling-y-.17;
 const item=(x,h,z,w,height,d,color,solid=true)=>box(x,y+h,z,w,height,d,color,solid);
 const walls=[];
 function wall(axis,at,start,end,...doors){
  if(start>end)[start,end]=[end,start];
  const id='p1-pared-'+walls.length;
  walls.push({id,axis,at,start,end,doors});
 }
 function buildWalls(){
  for(const [id,wall] of planAdded){
   if(wall.floor===1&&[wall.x,wall.z].every(Number.isFinite)){
    walls.push({id,axis:'x',at:wall.z,start:wall.x-1,end:wall.x+1,doors:[]});
   }
  }
  const assignments=new Map(walls.map(w=>[w.id,[]]));
  for(const wall of walls){
   const {id,axis,at,start,end,doors}=wall;
   for(const [index,[center,width]] of doors.sort((a,b)=>a[0]-b[0]).entries()){
    const doorId=id+'-puerta-'+index,edit=planEdits[doorId];
    const target=walls.find(w=>w.id===edit?.host&&!planEdits[w.id]?.removed)??wall;
    const midpoint=(target.start+target.end)/2;
    const shift=axis==='x'?edit?.dx:edit?.dz;
    const position=target.id===edit?.host&&Number.isFinite(edit.offset)?midpoint+edit.offset:
     center+(Number.isFinite(shift)?shift:0);
    assignments.get(target.id).push({doorId,width,position,home:id,homeOffset:center-(start+end)/2});
   }
  }
  for(const {id,axis,at,start,end} of walls){
   const doors=assignments.get(id),center=(start+end)/2,span=end-start;
   editable(id,'Pared',axis==='x'?center:at,y+wallHeight/2,axis==='x'?at:center,
    axis==='x'?span:.12,axis==='x'?.12:span,(dx,dz,length)=>{
     const leftLimit=Math.min(...doors.map(d=>d.position-d.width/2-.055),center-.175);
     const rightLimit=Math.max(...doors.map(d=>d.position+d.width/2+.055),center+.175);
     const low=length===null?start:Math.min(center-length/2,leftLimit);
     const high=length===null?end:Math.max(center+length/2,rightLimit);
     const panel=(a,b,h=wallHeight,base=0)=>axis==='x'
      ?item((a+b)/2,base+h/2,at,b-a,h,.12,tint.plaster)
      :item(at,base+h/2,(a+b)/2,.12,h,b-a,tint.plaster);
     const angle=Number.isFinite(planEdits[id]?.rotation)?planEdits[id].rotation:0;
     let cursor=low;
     for(const {doorId,width,position,home,homeOffset} of doors.sort((a,b)=>a.position-b.position)){
      const c=Math.min(high-width/2,Math.max(cursor+width/2,position)),a=c-width/2,b=c+width/2;
      if(a<cursor-1e-5)continue;
      panel(cursor,a);panel(a,b,wallHeight-2.08,2.08);
      for(const jamb of [a,b]){
       if(axis==='x')item(jamb,1.04,at,.055,2.08,.15,tint.trim,false);
       else item(at,1.04,jamb,.15,2.08,.055,tint.trim,false);
      }
      const offset=c-center,ax=axis==='x'?1:0,az=axis==='z'?1:0;
      registerDoor(doorId,'Puerta', (axis==='x'?center:at)+dx+offset*(ax*Math.cos(angle)+az*Math.sin(angle)),y+1.04,
       (axis==='x'?at:center)+dz+offset*(-ax*Math.sin(angle)+az*Math.cos(angle)),width,.20,
       'transfer',{host:id,home,homeOffset,angle:angle+(axis==='z'?Math.PI/2:0),offset});
      cursor=b;
     }
     panel(cursor,high);
    });
  }
 }
 const wx=(...args)=>wall('x',...args),wz=(...args)=>wall('z',...args);
 const bedrooms=-3.85,rearRooms=-14.05,aseoBack=-12.03;
 wx(bedrooms,-half,0,[-1.85,.96]);wx(bedrooms,0,half,[1.70,.98]);wz(0,bedrooms,frontWall);
 // Arrival faces the living room. Plaza bedrooms are to its right.
 wz(left,back,front);
 wz(right,back,front,[arrivalZ,core.width],[front-upperEntryDepth/2,upperEntryDepth]);
 wx(back,left,right);
 wx(front,left,right);
 wx(-10.25,right,.85);
 wz(right,-10.25,back);
 wx(back,-half,left);
 wz(left,-11.83,back);
 // The living room extends up to the bath; the passage follows the
 // outside edge of the stair enclosure and turns at the rear rooms.
 wz(2.42,-14.05,-10.65,[-11.55,.88],[-13.06,.88]);
 wx(-10.65,2.42,half);
 wx(-12.28,2.42,half);
 wx(-14.05,2.42,half);
 wz(-2.14,aseoBack,-10.25,[-11.14,.88]);
 // Single uninterrupted divider behind the WC. The passage to bedroom
 // three stays open around its right-hand end.
 wx(aseoBack,-half,.855);
 wx(rearRooms,-half,0,[-1.28,.96]);
 wx(rearRooms,0,2.18,[1.15,.94]);
 wz(0,upperBack,rearRooms);


 wx(-10.25,-half,-2.14);
 buildWalls();

 function bed(x,z,w,tone,turn=false){
  editable('cama-'+x,'Cama',x,y+.3,z,turn?1.92:w,turn?w:1.92,()=>{
  const piece=(h,offset,span,height,depth,color,solid=true)=>{
   if(turn)item(x+offset,h,z,depth,height,span,color,solid);
   else item(x,h,z+offset,span,height,depth,color,solid);
  };
  piece(.22,0,w,.40,1.92,tint.wood);
  piece(.45,0,w-.045,.13,1.88,0xe9dfca,false);
  piece(.533,.25,w-.06,.04,1.31,tone,false);
  piece(.563,-.62,w*.82,.10,.36,0xf2e5d6,false);
  piece(.49,-.93,w,.89,.10,tint.trim);
  });
 }
 function wardrobe(x,z,w,d){
  item(x,.95,z,w,1.90,d,0x89704e);
  item(x,.99,z+d/2+.02,.035,.16,.04,tint.trim,false);
 }
 function chair(x,z,tone,face){
  editable('sillon-'+z,'Sillón',x,y+.3,z,1.10,.77,()=>{
  item(x,.24,z,1.10,.44,.77,tone);
  item(x,.53,z+face*.30,1.08,.44,.18,tone,false);
  for(const u of [-.46,.46])item(x+u,.42,z,.17,.19,.70,tone,false);
  });
 }
 function fixture(id,x,z,w,d,draw){editable(id,"Mueble o pieza",x,y+.6,z,w,d,draw);}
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
 bed(-2.74,-1.51,1.39,0x77836d,true);fixture('p1-mesa-comedor',1.72,-1.84,1.42,.85,()=>{
  item(1.72,.76,-1.84,1.42,.10,.85,tint.wood);
  for(const x of [1.12,2.32])for(const z of [-2.16,-1.52])item(x,.35,z,.085,.70,.085,tint.trim);
 });
 chair(1.72,-.93,0x84634f,1);
 chair(1.72,-2.76,0x84634f,-1);
 for(const h of [.30,.72,1.14,1.56,1.98])item(3.43,h,-1.32,.42,.055,1.22,tint.wood);
 for(const z of [-1.94,-.70])item(3.43,1.02,z,.42,2.04,.054,tint.trim);
 chair(3.12,-6.60,0x84634f,1);chair(3.12,-9.31,0x84634f,-1);
 fixture('p1-banera',3.47,-11.50,.54,1.31,()=>{
  item(3.47,.30,-11.50,.54,.53,1.31,0xe7e2d5);
  item(3.47,.574,-11.50,.43,.025,1.08,0xbcc9c5,false);
 });
 fixture('p1-lavabo-bano',2.99,-10.99,.48,.44,()=>sink(2.99,-10.99,.48));
 fixture('p1-lavabo-aseo',-2.90,-10.57,.48,.44,()=>{
  sink(-2.90,-10.57,.48);
  item(-3.29,1.48,-10.57,.055,.62,.48,tint.trim,false);
  item(-3.25,1.48,-10.57,.027,.53,.39,0x9cadad,false);
 });
 fixture('p1-retrete',-3.33,-11.46,.37,.52,()=>{
  item(-3.33,.24,-11.46,.37,.45,.52,0xe8e5db);
  item(-3.33,.48,-11.48,.39,.065,.49,0xf5f0e2,false);
  item(-3.33,.515,-11.51,.25,.012,.27,0xa9a59b,false);
 });
 fixture('p1-cisterna',-3.33,-11.68,.38,.18,()=>item(-3.33,.53,-11.68,.38,.43,.18,0xe6e1d7));
 const kitchenItem=(x,h,z,...params)=>item(x*.78,h,z-6.12,...params);
 fixture('p1-encimera',1.37*.78,-18.61,2.4,.58,()=>{
  kitchenItem(1.37,.44,-12.49,2.36,.86,.54,0xba9a60);
  kitchenItem(1.37,.90,-12.49,2.40,.074,.58,0xdfc488);
  kitchenItem(.53,.947,-12.48,.46,.025,.40,0x8e9694,false);
  kitchenItem(.55,1.04,-12.69,.035,.17,.041,0x8d9594,false);
  kitchenItem(1.66,.948,-12.49,.61,.025,.36,0x363532,false);
  for(const x of [1.50,1.81])for(const z of [-12.61,-12.41])kitchenItem(x,.965,z,.115,.014,.115,0x282825,false);
 });
 editable('p1-chimenea','Chimenea',3.25*.78,y+.6,-18.02,.65,.57,(dx,dz)=>{
  onFireplace(3.25*.78+dx,-18.02+dz,planEdits['p1-chimenea']?.rotation??0);
  kitchenItem(3.25,.40,-11.90,.65,.76,.57,0x242522);
  kitchenItem(3.25,1.60,-11.99,.19,1.72,.19,0x242522);
 });
 fixture('p1-frigorifico',2.94*.78,-17.11,.59,.55,()=>{
  kitchenItem(2.94,.83,-10.99,.59,1.66,.55,0xd8dcd7);
  kitchenItem(2.93,1.04,-10.70,.37,.035,.041,0x858889,false);
 });
 for(const z of [-12.64,-13.21,-13.78])for(const h of [.26,.77,1.28,1.79])
  item(3.48,h,z,.42,.06,.52,tint.wood);
 bed(-2.75,-17.57,1.35,0x957664);
 fixture('p1-armario',-.38,-14.63,.65,.43,()=>wardrobe(-.38,-14.63,.65,.43));
 for(const [x,z] of [[-1.8,-1.7],[1.8,-1.7],[-2.8,-4.3],[1.1,-17.4],[-1.8,-17.4],[-1.2,-11.7]])addLight(x,y+2.32,z);
}
