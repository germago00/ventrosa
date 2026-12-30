import {createCal5Plan} from './cal5-plan.js';
import {furnishCal5} from './cal5-first-floor.js';
import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox} from './geometry-kit.js';
import {revillaEdges} from './revilla.js';

const accessDigest='4595228d4c7b0f3051129453e125b575481d7d5d4d9353ac7e7ced6261568485';
const levels=[0,2.84,5.48], ceiling=7.58;
const half=3.78,frontWall=-.13;
const hallDepth=5.46,woodDepth=18.84*2/3,storeDepth=26.12*2/3;
const hallEnd=frontWall-hallDepth,woodEnd=hallEnd-woodDepth,rearWall=frontWall-storeDepth;
const partitionHeight=levels[1];

export function createCal5Interior(scene,env,{move,toggle,notify,story,buyHouse}){
 const house=env.structures.find(building=>building.id===922955);
 const edge=revillaEdges(house,env.structures)[0];
 const angle=Math.atan2(edge.nx,edge.nz),co=Math.cos(angle),si=Math.sin(angle),origin=new THREE.Vector3(edge.mx,house.base,edge.mz);
 const point=(x,y,z)=>({x:origin.x+co*x+si*z,y:origin.y+y,z:origin.z-si*x+co*z});
 const local=(x,z)=>[(x-origin.x)*co-(z-origin.z)*si,(x-origin.x)*si+(z-origin.z)*co];
 const doorX=edge.len*.25,storeDoorX=-doorX;
 const windows=[...[-doorX,doorX].map(x=>({x,y:4.20,width:.51,height:.85})),{x:0,y:6.62,width:.51,height:.49}];
 const root=dynamicObject(new THREE.Group(),'Casa la Cal 5 · interior');
 root.position.copy(origin);root.rotation.y=angle;root.visible=false;scene.add(root);
 const parts=[],solids=[],handles=new Set(),boxes=[],floorSurfaces=[],plan=createCal5Plan();
 let drawGroup=null,boxIndex=0;
 function editable(id,label,x,y,z,w,d,draw,axis,bounds){
  const [dx,dz,rotation,length,width,removed]=plan.register(id,label,x,y,z,w,d,axis,bounds);
  const old=drawGroup;
  drawGroup={dx,dz,rotation,x,z,width,wall:label==='Pared',removed};
  try{draw(dx,dz,length);}finally{drawGroup=old;}
 }
 const stairMesh={positions:[],faces:[],indices:new Map()};
 const wallRotation={x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)};
 const tint={plaster:0xe9dfca,wood:0x9d784f,trim:0x5e4936,stone:0xb4a38c,brick:0xb49b82};
 function box(x,y,z,w,h,d,color,solid=true){
  if(w<=0||h<=0||d<=0)return;
  const id='pieza-'+boxIndex++;
  let rotation=0;
  const removedGroup=drawGroup?.removed;
  if(drawGroup){
   const group=drawGroup,rx=x-group.x,rz=z-group.z;
   rotation=group.rotation;
   if(group.wall&&group.width!==null){if(w>=d)d=group.width;else w=group.width;}
   x=group.x+rx*Math.cos(rotation)+rz*Math.sin(rotation)+group.dx;
   z=group.z-rx*Math.sin(rotation)+rz*Math.cos(rotation)+group.dz;
  }else if(solid&&h>.22&&h<3.2&&!(w>.75&&d>.75&&h<.40)){
   const [dx,dz,turn,length,width,removed]=plan.register(id,h>=2?'Pared':'Mueble o pieza',x,y,z,w,d);
   x+=dx;z+=dz;rotation=turn;
   if(removed)return;
   if(w>=d){w=length??w;d=width??d;}else{d=length??d;w=width??w;}
  }
  if(removedGroup)return;
  parts.push(partBox([x,y,z],[w,h,d],color,[0,rotation,0]));
  if(solid){const pos=point(x,y,z);boxes.push({pos,w,h,d,rotation});}
 }
 function slab(y,x1,x2,z1,z2,color){
  if(x2<=x1||z2<=z1)return;
  const floor=levels.indexOf(y);
  if(floor>=0){
   const surface={floor,x1,x2,z1,z2};
   floorSurfaces.push(surface);
   if(plan.enabled)plan.floors.push(surface);
  }
  box((x1+x2)/2,y-.085,(z1+z2)/2,x2-x1,.17,z2-z1,color);
 }
 const stairShift=-1.38;
 const stairSize=plan.register('pb-escalera','Escalera',.055+stairShift,.45,hallEnd-2.25,2.99,4.50,'fixed');
 const run=THREE.MathUtils.clamp(stairSize[3]??4.50,4.20,5.50);
 const lane=THREE.MathUtils.clamp(stairSize[4]??1.10,.96,1.23);
 const storeLeft=-1.44;
 const core={left:-1.44+stairShift,right:1.55+stairShift,back:hallEnd-run,front:hallEnd,width:lane};
 const {left,right,back,front,width}=core;
 const [,rearShift]=plan.register('borde-fondo-p1','Borde del fondo',0,levels[1]+1,-19.20,half*2,.24,'z',[-6,1.30]);
 const upperBack=-19.20+rearShift;
 const arrivalZ=back+width/2;
 const arrival=[right-width,right,back,back+width];
 const firstTurn=front-1.11,turnBack=firstTurn-width;
 const upperFront=back-.22,upperBackEdge=upperFront-run;
 const upperEntry=upperFront-1.10;
 const upperRight=-half,upperLeft=upperRight-(right-left);
 const lowerWest=-half;
 plan.register('p1-escalera','Escalera',(left+right)/2,3.10,(front+back)/2,right-left,run,'fixed');
 const flights=[
  {x1:right-width,x2:right,z1:firstTurn,z2:front,axis:'z',direction:-1,count:3},
  {x1:left+width,x2:right-width,z1:turnBack,z2:firstTurn,axis:'x',direction:-1,count:3},
  {x1:left,x2:left+width,z1:back+width,z2:turnBack,axis:'z',direction:-1,count:5},
  {x1:left+width,x2:right-width,z1:back,z2:back+width,axis:'x',direction:1,count:3},
 ];
 const stairSurfaces=[];
 function walkable({x1,x2,z1,z2},startY,endY,axis='z',direction=1){
  const at=(x,z)=>{
   const progress=axis==='x'?(x-x1)/(x2-x1):(z-z1)/(z2-z1);
   return THREE.MathUtils.lerp(startY,endY,direction>0?progress:1-progress);
  };
  stairSurfaces.push({x1,x2,z1,z2,at});
  const corners=[[x1,z1],[x1,z2],[x2,z2],[x2,z1]];
  const indices=corners.map(([x,z])=>{
   const y=at(x,z),key=[x,y,z].map(n=>Math.round(n*100000)).join(',');
   if(!stairMesh.indices.has(key)){
    const pos=point(x,y,z);
    stairMesh.indices.set(key,stairMesh.positions.length/3);
    stairMesh.positions.push(pos.x,pos.y,pos.z);
   }
   return stairMesh.indices.get(key);
  });
  const [a,b,c,d]=indices;
  stairMesh.faces.push(a,b,c,a,c,d);
 }
 const landingRect=([x1,x2,z1,z2])=>({x1,x2,z1,z2});
 const stairLanding=(y,rect)=>{
  const [x1,x2,z1,z2]=rect;
  box((x1+x2)/2,y-.085,(z1+z2)/2,x2-x1,.17,z2-z1,tint.wood,false);
  walkable(landingRect(rect),y,y);
 };
 slab(0,lowerWest,half,rearWall,frontWall,tint.stone);
 slab(0,storeLeft,half,woodEnd,rearWall,tint.stone);
 slab(ceiling,-half,half,upperBack,frontWall,tint.plaster);
 slab(partitionHeight,lowerWest,half,rearWall,upperBack,tint.stone);
 slab(partitionHeight,storeLeft,half,woodEnd,rearWall,tint.stone);
 function floorWithOpening(y,x1,x2,z1,z2){
  slab(y,-half,x1,upperBack,frontWall,tint.wood);
  slab(y,x2,half,upperBack,frontWall,tint.wood);
  slab(y,x1,x2,upperBack,z1,tint.wood);
  slab(y,x1,x2,z2,frontWall,tint.wood);
 }
 function stairFloor(y){
  floorWithOpening(y,left,right,back,front);
  // Close the unused corner in front of the cross flight.
  slab(y,left,right-width,firstTurn,front,tint.wood);
 }
 stairFloor(levels[1]);
 stairLanding(levels[1],arrival);
 // The two flights share a footprint, with separate doors and landings.
 slab(levels[2],-half,half,upperBack,frontWall,tint.wood);
 slab(levels[2],upperLeft,-half,upperBack,upperBackEdge,tint.wood);
 slab(levels[2],upperLeft,-half,upperFront,frontWall,tint.wood);

 const capHeight=ceiling-levels[2],capY=levels[2]+capHeight/2;
 for(const z of [back,front])box((left+right)/2,capY,z,right-left,capHeight,.12,tint.plaster);
 for(const x of [left,right])box(x,capY,(back+front)/2,.12,capHeight,front-back,tint.plaster);

 const corners=[
  [right-width,right,turnBack,firstTurn],
  [left,left+width,turnBack,firstTurn],
  [left,left+width,back,back+width],
 ];
 function buildFlights(route,minY,maxY,landings=[]){
  const stepCount=route.reduce((total,flight)=>total+flight.count,0);
  const rise=(maxY-minY)/stepCount;
  let y=minY;
  for(const [index,flight] of route.entries()){
   const {x1,x2,z1,z2,axis,direction,count}=flight;
   const alongX=axis==='x',min=alongX?x1:z1,max=alongX?x2:z2;
   walkable(flight,y,y+rise*count,axis,direction);
   for(let i=0;i<count;i++){
    const a=THREE.MathUtils.lerp(min,max,(direction>0?i:count-i-1)/count);
    const b=a+(max-min)/count,top=y+rise*(i+1),bottom=y-.15;
    if(alongX)box((a+b)/2,(top+bottom)/2,(z1+z2)/2,b-a,top-bottom,z2-z1,tint.wood,false);
    else box((x1+x2)/2,(top+bottom)/2,(a+b)/2,x2-x1,top-bottom,b-a,tint.wood,false);
   }
   y+=rise*count;
   if(landings[index])stairLanding(y,landings[index]);
  }
 }
 buildFlights(flights,0,levels[1],corners);
 const beforeUpperStairs=boxIndex;
 const upperFlights=[
  {x1:upperLeft,x2:upperLeft+width,z1:upperBackEdge+width,z2:upperFront,axis:'z',direction:-1,count:5},
  {x1:upperLeft+width,x2:upperRight-width,z1:upperBackEdge,z2:upperBackEdge+width,axis:'x',direction:1,count:3},
  {x1:upperRight-width,x2:upperRight,z1:upperBackEdge+width,z2:upperEntry,axis:'z',direction:1,count:6},
 ];
 stairLanding(levels[2],[upperRight-width,upperRight,upperEntry,upperFront]);
 buildFlights(upperFlights,levels[1],levels[2],[
  [upperLeft,upperLeft+width,upperBackEdge,upperBackEdge+width],
  [upperRight-width,upperRight,upperBackEdge,upperBackEdge+width],
 ]);
 boxIndex=beforeUpperStairs+34;
 const partition=.12,openingDepth=1.18,storeDoorBase=(woodEnd+back-.98)/2;
 const [,storeDoorShift]=plan.register('pb-puerta-almacen','Puerta',storeLeft,1.04,storeDoorBase,.20,openingDepth,'z',
  [woodEnd+openingDepth/2-storeDoorBase,back-.08-openingDepth/2-storeDoorBase]);
 const storeDoorCenter=storeDoorBase+storeDoorShift;
 const openingBack=storeDoorCenter-openingDepth/2,openingFront=storeDoorCenter+openingDepth/2;
 const wallAlongZ=(x,a,b,h=partitionHeight,color=tint.plaster)=>box(x,h/2,(a+b)/2,partition,h,b-a,color);
 const wallAlongX=(z,a,b,h=partitionHeight,color=tint.plaster)=>box((a+b)/2,h/2,z,b-a,h,partition,color);
 const frame=(z,a,b)=>{
  const width=b-a;
  box((a+b)/2,2.1+(partitionHeight-2.1)/2,z,width,partitionHeight-2.1,partition,tint.plaster);
  for(const x of [a+.028,b-.028])box(x,1.05,z,.056,2.10,.19,tint.trim,false);
  box((a+b)/2,2.08,z,width,.064,.19,tint.trim,false);
 };
 const woodDoorRight=half-.085;
 const hallOpeningLeft=right-width;
 const hallOpeningRight=right;
 wallAlongX(front,lowerWest,hallOpeningLeft);
 frame(front,hallOpeningLeft,hallOpeningRight);
 const woodDoorWidth=.88,woodDoorCenter=woodDoorRight-woodDoorWidth/2;
 const [woodDoorShift]=plan.register('pb-puerta-lenero','Puerta',woodDoorCenter,1.04,front,woodDoorWidth,.20,'x',
  [right+.18+woodDoorWidth/2-woodDoorCenter,half-woodDoorWidth/2-woodDoorCenter]);
 const woodDoorLeft=woodDoorCenter+woodDoorShift-woodDoorWidth/2;
 const woodDoorEnd=woodDoorLeft+woodDoorWidth;
 wallAlongX(front,hallOpeningRight,woodDoorLeft);
 frame(front,woodDoorLeft,woodDoorEnd);
 wallAlongX(front,woodDoorEnd,half);
 wallAlongZ(right,back,front);
 wallAlongZ(left,back,firstTurn);
 wallAlongX(firstTurn,left,right-width);
 wallAlongX(back,left,right,partitionHeight,tint.brick);
 // The closed newel sits strictly between the two opposing flights.
 const newelLeft=left+width+.025,newelRight=right-width-.025;
 const newelFront=turnBack-.025,newelBack=back+width+.025;
 for(const base of levels.slice(0,2)){
  const h=base===0?levels[1]:levels[2]-levels[1];
  box((newelLeft+newelRight)/2,base+h/2,(newelFront+newelBack)/2,
   newelRight-newelLeft,h,newelFront-newelBack,tint.plaster);
 }
 // This closes the side of the first flight along its approach.
 const entryWallX=right-width-.06;
 wallAlongZ(entryWallX,firstTurn+.13,front-.05);
 // The passage sits halfway along the shared wall. Outside, the two doors
 // still line up with the facade, with the wide door closing the store.
 wallAlongZ(storeLeft,woodEnd,openingBack,partitionHeight,tint.brick);
 wallAlongZ(storeLeft,openingFront,back,partitionHeight,tint.brick);
 wallAlongZ(storeLeft,front,frontWall,partitionHeight,tint.brick);
 wallAlongX(back,left,storeLeft,partitionHeight,tint.brick);
 wallAlongZ(left,firstTurn,frontWall,partitionHeight,tint.brick);

 box(storeLeft,(2.08+partitionHeight)/2,storeDoorCenter,partition,partitionHeight-2.08,openingDepth,tint.brick);
 for(const z of [openingBack+.028,openingFront-.028])box(storeLeft,1.05,z,.19,2.10,.056,tint.trim,false);
 box(storeLeft,2.08,storeDoorCenter,.19,.064,openingDepth,tint.trim,false);
 wallAlongX(woodEnd,storeLeft,half,partitionHeight,tint.brick);

 const logColors=[0x9d7b55,0xa7835a,0x765741];
 for(const z of [woodEnd+.28,woodEnd+2.35,woodEnd+4.4]){
  for(let row=0;row<3;row++){
   for(let i=0;i<5-row;i++){
    box(1.43+i*.18+row*.085,.09+row*.15,z,.16,.15,.38,logColors[(i+row)%3],false);
   }
  }
  box(1.81,.045,z,1.06,.09,.48,tint.trim);
 }
 for(const z of [rearWall+1.6,rearWall+5.9,-4.88]){
  for(const y of [.24,.92,1.58])box(-3.38,y,z,.56,.065,1.51,tint.wood);
  for(const end of [-.74,.74])box(-3.38,.82,z+end,.52,1.64,.065,tint.trim);
 }
 for(const [x,z,w,d] of [[-2.71,rearWall+1,.65,.66],[-2.85,rearWall+5,.46,.53],[-2.99,-1.17,.63,.54]]){
  box(x,.24,z,w,.48,d,0x977751);
  box(x,.49,z,w+.035,.04,d+.035,0x6e5136,false);
 }
 const height=ceiling+.12;
 for(const x of [-half,half]){
  box(x<0?lowerWest:x,partitionHeight/2,(frontWall+rearWall)/2,.17,partitionHeight,frontWall-rearWall,tint.plaster);
  if(x>0)box(x,(height+partitionHeight)/2,(frontWall+upperBack)/2,.17,height-partitionHeight,frontWall-upperBack,tint.plaster);
  else{
   for(const [base,end,a,b] of [
    [levels[1],levels[2],upperBack,upperFront-.58],[levels[1],levels[2],back+.62,frontWall],
    [levels[2],height,upperBack,upperEntry],[levels[2],height,upperFront,frontWall],
   ])box(x,(base+end)/2,(a+b)/2,.17,end-base,b-a,tint.plaster);
  }
 }
 box((storeLeft+lowerWest)/2,partitionHeight/2,rearWall,storeLeft-lowerWest,partitionHeight,.18,tint.plaster);
 box(half,partitionHeight/2,(woodEnd+rearWall)/2,.17,partitionHeight,rearWall-woodEnd,tint.plaster);
 const rearWindowX=[-1.86,1.88];
 box(0,(height+levels[2])/2,upperBack,half*2,height-levels[2],.18,tint.plaster);
 const rearPanel=(a,b,low,high)=>box((a+b)/2,(low+high)/2,upperBack,b-a,high-low,.18,tint.plaster);
 let rearCursor=-half;
 for(const x of rearWindowX){
  rearPanel(rearCursor,x-.49,partitionHeight,levels[2]);
  rearPanel(x-.49,x+.49,partitionHeight,3.78);
  rearPanel(x-.49,x+.49,4.85,levels[2]);
  box(x,3.78,upperBack,1.02,.065,.30,tint.wood,false);
  for(const u of [-.49,0,.49])box(x+u,4.32,upperBack,.04,1.08,.08,tint.trim,false);
  rearCursor=x+.49;
 }
 rearPanel(rearCursor,half,partitionHeight,levels[2]);
 const rows=[[0,3.35],[3.35,5.95],[5.95,ceiling+.12]];
 for(const [index,[low,high]] of rows.entries()){
  const openings=windows.filter(window=>window.y>low&&window.y<high);
  let cursor=-half;
  for(const window of openings){
   const left=window.x-window.width,right=window.x+window.width,bottom=window.y-window.height,top=window.y+window.height;
   const panel=(a,b,c,d)=>box((a+b)/2,(c+d)/2,frontWall,b-a,d-c,.19,tint.plaster);
   panel(cursor,left,low,high);panel(left,right,low,bottom);panel(left,right,top,high);
   box(window.x,bottom-.035,-.08,right-left+.12,.07,.35,tint.wood,false);
   for(const x of [left,window.x,right])box(x,window.y,-.06,.045,2*window.height,.065,tint.trim,false);
   for(const y of [bottom,window.y,top])box(window.x,y,-.06,right-left,.045,.065,tint.trim,false);
   cursor=right;
  }
  box((cursor+half)/2,(low+high)/2,frontWall,half-cursor,high-low,.19,tint.plaster);
  if(index===0){
   for(const [x,width] of [[doorX,1.05],[storeDoorX,1.85]]){
    box(x,1.08,-.234,width,2.16,.045,0x765435,false);
    const planks=Math.ceil(width/.18);
    for(let i=1;i<planks;i++)box(x-width/2+i*width/planks,1.08,-.264,.018,2.07,.022,tint.trim,false);
    box(x-width*.34,1.03,-.292,.12,.06,.06,0x38302a,false);
   }
  }
 }
 box((lowerWest-half)/2,partitionHeight/2,frontWall,-half-lowerWest,partitionHeight,.17,tint.plaster);
 slab(partitionHeight,lowerWest,-half,upperBack,frontWall,tint.wood);
 slab(ceiling,lowerWest,-half,upperBack,frontWall,tint.plaster);
 const fireplace=new THREE.Vector3();
 let fireplaceAngle=0;
 furnishCal5({box,y:partitionHeight,ceiling:levels[2],half,frontWall,upperBack,core,arrivalZ,doorX,tint,editable,registerDoor:plan.register,planEdits:plan.edits,planAdded:plan.added,onFireplace(x,z,rotation){fireplace.set(x,levels[1],z);fireplaceAngle=rotation;},addLight(x,y,z){
  const light=new THREE.PointLight(0xffe2b9,10,5.3,1.8);
  light.position.set(x,y,z);root.add(light);
 }});
 const bats=[];
 const atticY=levels[2];
 slab(levels[1],upperLeft,-half,upperBackEdge,back+.70,tint.wood);
 slab(ceiling,upperLeft,-half,upperBackEdge,back+.70,tint.plaster);
 const enclosureHeight=ceiling-levels[1],enclosureFront=back+.70;
 box(upperLeft,levels[1]+enclosureHeight/2,(upperBackEdge+enclosureFront)/2,.12,enclosureHeight,enclosureFront-upperBackEdge,tint.plaster);
 for(const z of [upperBackEdge,enclosureFront])box((upperLeft+upperRight)/2,levels[1]+enclosureHeight/2,z,upperRight-upperLeft,enclosureHeight,.12,tint.plaster);
 const stairWallY=(atticY+ceiling)/2,stairWallH=ceiling-atticY;
 box(upperRight,stairWallY,(upperBackEdge+upperEntry)/2,.12,stairWallH,upperEntry-upperBackEdge,tint.plaster);
 const upperDoorHeight=1.98;
 box(upperRight,atticY+(upperDoorHeight+stairWallH)/2,(upperEntry+upperFront)/2,
  .12,stairWallH-upperDoorHeight,upperFront-upperEntry,tint.plaster);
 for(const z of [upperEntry,upperFront]){
  box(upperRight,atticY+upperDoorHeight/2,z,.17,upperDoorHeight,.045,tint.trim,false);
 }
 box(upperRight,atticY+upperDoorHeight,(upperEntry+upperFront)/2,
  .17,.045,upperFront-upperEntry,tint.trim,false);
 const lowerThresholdStart=upperFront-.58,lowerThresholdEnd=back+.62;
 box(upperRight,levels[1]+(2.08+levels[2]-levels[1])/2,(lowerThresholdStart+lowerThresholdEnd)/2,
  .17,levels[2]-levels[1]-2.08,lowerThresholdEnd-lowerThresholdStart,tint.plaster);
 for(const z of [lowerThresholdStart,lowerThresholdEnd]){
  box(upperRight,levels[1]+1.04,z,.19,2.08,.045,tint.trim,false);
 }
 for(const x of [-2.32,2.32]){
  editable('p2-cama-'+x,'Cama',x,atticY+.34,-1.62,1.08,1.99,()=>{
   box(x,atticY+.19,-1.62,1.08,.38,1.99,tint.wood);
   box(x,atticY+.42,-1.62,1.06,.16,1.94,0xddd0b6);
   box(x,atticY+.52,-1.90,1.02,.08,1.37,0x83705b,false);
   box(x,atticY+.53,-.94,.83,.13,.36,0xe8dfce,false);
   box(x,atticY+.48,-.64,1.12,.96,.095,tint.trim);
  });
 }
 // A low masonry oven with a recessed arched mouth and soot-dark bricks.
 const ovenX=2.90,ovenZ=-16.72,brick=[0x925941,0x9c6549,0xa77256,0x80503c];
 editable('p2-horno','Horno',ovenX,atticY+.8,ovenZ,1.91,1.66,()=>{
  box(ovenX,atticY+.37,ovenZ,1.91,.74,1.66,0x897566);
  box(ovenX,atticY+.96,ovenZ-.18,1.91,.65,1.32,0x9c6549);
  box(ovenX,atticY+1.39,ovenZ-.28,1.48,.29,1.07,0x925941);
  box(ovenX-.62,atticY+1.69,ovenZ-.49,.30,.45,.31,0x80503c);
  box(ovenX,atticY+.97,ovenZ+.843,.71,.42,.025,0x292321,false);
  for(let row=0;row<5;row++){
   for(let col=0;col<10;col++){
    const x=(col-4.5)*.177+(row%2-.5)*.068;
    if(row<3&&Math.abs(x)<(row===2?.29:.39))continue;
    box(ovenX+x,atticY+.80+row*.118,ovenZ+.864,.16,.104,.057,brick[(col+2*row)%4],false);
   }
  }
 });
 const fire=new THREE.Group(),fireLight=new THREE.PointLight(0xff7629,0,3.5,2);
 fire.position.copy(fireplace).add(new THREE.Vector3(Math.sin(fireplaceAngle)*.24,.77,Math.cos(fireplaceAngle)*.24));
 const flameGeometry=new THREE.ConeGeometry(.10,.29,7);
 const flames=[0xff7432,0xffcf58,0xff9337].map((color,index)=>{
  const flame=new THREE.Mesh(flameGeometry,new THREE.MeshBasicMaterial({color}));
  flame.position.x=(index-1)*.083;fire.add(flame);return flame;
 });
 fire.rotation.y=fireplaceAngle;fire.add(fireLight);fire.visible=false;root.add(fire);
 let nearFire=false;
 const batMaterial=new THREE.MeshStandardMaterial({color:0x302529,side:THREE.DoubleSide});
 const batBody=new THREE.SphereGeometry(.061,8,6);
 const wingGeometry=new THREE.BufferGeometry();
 wingGeometry.setAttribute('position',new THREE.Float32BufferAttribute([
  0,0,.03,.13,.025,.085,.29,0,-.02, .29,0,-.02,.15,0,-.065,0,0,.03,
  .15,0,-.065,.082,0,-.11,0,0,.03,
 ],3));
 wingGeometry.computeVertexNormals();
 for(let i=0;i<2;i++){
  const bat=new THREE.Group(),body=new THREE.Mesh(batBody,batMaterial);
  body.scale.z=1.45;bat.add(body);
  const wings=[1,-1].map(side=>{
   const wing=new THREE.Mesh(wingGeometry,batMaterial);
   wing.scale.x=side;bat.add(wing);return wing;
  });
  bats.push({bat,wings});root.add(bat);
 }
 // Surface relief and beams sit inside the walls, clear of the doorways.
 for(const z of [-17,-14.5,-12,-9.5,-7]){
  box((lowerWest+storeLeft)/2,2.67,z,storeLeft-lowerWest,.23,.22,tint.trim,false);
  if(z>woodEnd)box(1.55,2.67,z,4.38,.23,.22,0x59402d,false);
 }
 for(const x of [lowerWest+.10,half-.10]){
  const end=x<0?-10.05:-6.05;
  for(let row=0;row<9;row++){
   for(let z=(x<0?rearWall:woodEnd)+.32+row%2*.18;z<end;z+=.51){
    const variation=Math.abs(Math.round(z*71)+row*53)%7;
    if(variation===0)continue;
    box(x,.15+row*.268,z,.035,.15+variation*.012,.37+variation*.014,
     [0x9f9077,0xb0a18a,0xaca089,0xb9a98e,0x928571,0xbaa990,0xa3957f][variation],false);
   }
  }
 }

 for(const [id,wall] of plan.added){
  if(![0,2].includes(wall.floor)||![wall.x,wall.z].every(Number.isFinite))continue;
  const y=levels[wall.floor]+1.10;
  editable(id,'Pared',wall.x,y,wall.z,2,.12,(dx,dz,length)=>{
   const span=length??2;
   if(wall.floor!==2||!id.startsWith('nueva-3593')&&!id.startsWith('nueva-e5a4')){
    box(wall.x,y,wall.z,span,2.2,.12,tint.plaster);return;
   }
   const door=0,halfSpan=span/2;
   for(const [a,b] of (id.startsWith('nueva-e5a4')?[[-halfSpan,left-wall.x-dx],[right-wall.x-dx,door-.48],[door+.48,halfSpan]]:[[-halfSpan,door-.48],[door+.48,halfSpan]]))
    box(wall.x+(a+b)/2,y,wall.z,b-a,2.2,.12,tint.plaster);
   box(wall.x+door,y+1.01,wall.z,.96,.18,.12,tint.plaster);
   for(const x of [door-.46,door+.46])box(wall.x+x,y-.08,wall.z,.06,2.04,.18,tint.trim,false);
  });
 }
 if(plan.enabled){
  const button=document.createElement('button');
  button.type='button';button.className='secondary';
  button.textContent='Editar plano de Casa la Cal 5';
  button.addEventListener('click',()=>plan.open());
  document.querySelector('#welcome .welcome-card')?.append(button);
  if(new URLSearchParams(location.search).has('editor-cal5'))plan.open();
 }
 const mesh=new THREE.Mesh(mergeParts(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88}));
 mesh.receiveShadow=true;root.add(mesh);
 const light=new THREE.HemisphereLight(0xffe7c7,0x8c7764,.62);root.add(light);
 for(const [x,z] of [[1.8,-3.3],[1.8,-12],[1.8,woodEnd+1.9],[-2.1,-9],[-2.1,rearWall+2.6]]){
  const bulb=new THREE.PointLight(0xffe3ba,13,6.8,1.9);
  bulb.position.set(x,2.28,z);
  root.add(bulb);
 }
 const enabled={value:0},axisX=new THREE.Vector2(co,-si),axisZ=new THREE.Vector2(si,co),center=new THREE.Vector2(origin.x,origin.z);
 const seen=new Set();
 function applyCuts(){
  scene.traverse(object=>{
   if(!object.isMesh)return;
   for(let parent=object;parent;parent=parent.parent)if(parent.userData.gameplayDynamic)return;
   for(const material of [object.material].flat()){
    if(!material?.isMeshStandardMaterial||seen.has(material))continue;
    seen.add(material);
    const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,renderer){
     previous.call(this,shader,renderer);
     Object.assign(shader.uniforms,{calActive:enabled,calOrigin:{value:center},calRight:{value:axisX},calOut:{value:axisZ},calBase:{value:origin.y}});
     shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 calWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\ncalWorld=(modelMatrix*vec4(position,1.)).xyz;');
     shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 calWorld;\nuniform vec2 calOrigin,calRight,calOut;\nuniform float calActive,calBase;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     if(calActive>.5){
      vec2 calRelative=calWorld.xz-calOrigin;
      float calX=dot(calRelative,calRight),calZ=dot(calRelative,calOut),calY=calWorld.y-calBase;
      if(calX>-6.85&&calX<3.81&&calZ<-.18&&calY>-.17){
       if(calZ>${(rearWall-.06).toFixed(3)}&&calY<${(partitionHeight+.03).toFixed(3)})discard;
       if(calX>${storeLeft.toFixed(3)}&&calZ>${(woodEnd-.06).toFixed(3)}&&calY<${(partitionHeight+.03).toFixed(3)})discard;
       if(calZ>${(upperBack-.06).toFixed(3)}&&calY<7.63)discard;
      }
      if(calY>3.80&&calY<4.83&&calZ<${(upperBack+.11).toFixed(2)}&&calZ>${(upperBack-1.9).toFixed(2)}&&(abs(calX+1.86)<.46||abs(calX-1.88)<.46))discard;
      if(abs(calZ)<.27&&(${windows.map(window=>`(abs(calX-(${window.x.toFixed(5)}))<${(window.width-.025).toFixed(3)}&&abs(calY-${window.y.toFixed(3)})<${(window.height-.025).toFixed(3)})`).join('||')}))discard;
     }`);
    };
    material.customProgramCacheKey=()=>key+'-casa-cal-5';material.needsUpdate=true;
   }
  });
 }
 const outside=point(doorX,0,1.02),entry=point(doorX,0,-.86);
 outside.y=env.ground(outside.x,outside.z);
 env.mapData.pois.push({id:'ref/cal5-interior',name:'Casa la Cal 5 · entrada',...outside,heading:angle});
 let inside=false,near=false,exitNear=false;
 const hint=document.createElement('button');hint.className='cal5-hint';hint.hidden=true;hint.type='button';
 const dialog=document.createElement('dialog');dialog.id='cal5-access';dialog.setAttribute('aria-labelledby','cal5-title');
 dialog.innerHTML='<form><div class="catalog-heading"><h2 id="cal5-title">Casa la Cal 5</h2><button class="close" type="button" aria-label="Cerrar">×</button></div><label>Contraseña de la casa<input type="password" maxlength="64" required autocomplete="off"></label><p role="status"></p><button class="primary" type="submit">Entrar</button></form>';
 document.body.append(hint,dialog);
 const input=dialog.querySelector('input'),status=dialog.querySelector('[role=status]');
 function enter(){
  inside=true;enabled.value=1;root.visible=true;
  for(const {pos,w,h,d,rotation} of boxes){const c=env.world.createCollider(env.RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(pos.x,pos.y,pos.z).setRotation(rotation?{x:0,y:Math.sin((angle+rotation)/2),z:0,w:Math.cos((angle+rotation)/2)}:wallRotation));solids.push(c);handles.add(c.handle);}
  const incline=env.RAPIER.ColliderDesc.trimesh(new Float32Array(stairMesh.positions),
   new Uint32Array(stairMesh.faces),env.RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES);
  const stairs=env.world.createCollider(incline);
  solids.push(stairs);handles.add(stairs.handle);
  move({...entry,heading:angle+Math.PI});notify('Casa la Cal 5 · Escalera desde el recibidor y leñero a la derecha. E en la puerta pequeña para salir.');
 }
 function leave(reposition=true){
  if(!inside)return;
  inside=false;enabled.value=0;root.visible=false;exitNear=false;hint.hidden=true;
  for(const collider of solids.splice(0))env.world.removeCollider(collider,true);handles.clear();
  if(reposition)move({...outside,heading:angle});
 }
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.onclose=()=>{input.value='';status.textContent='';toggle(false);};
 dialog.querySelector('form').onsubmit=async event=>{
  event.preventDefault();
  let digest;
  try{digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input.value));}
  catch{status.textContent='Abre el juego desde localhost o HTTPS para acceder.';return;}
  if(!dialog.open)return;
  if(Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')!==accessDigest){status.textContent='Contraseña incorrecta.';input.select();return;}
  dialog.close();enter();
 };
 function interact(){
  if(inside&&exitNear){leave();return true;}
  if(inside&&nearFire){
   fire.visible=!fire.visible;
   notify(fire.visible?'Has encendido la chimenea.':'Has apagado la chimenea.');
   return true;
  }
  if(inside||!near||dialog.open)return false;
  if(story){
   const {ownsHouse,served}=story.state();
   if(ownsHouse)enter();
   else if(served===5)buyHouse(enter);
   else notify('La casa se podrá comprar después del encargo del bar de la piscina.');
   return true;
  }
  toggle(true);dialog.showModal();input.focus();return true;
 }
 hint.onclick=interact;
 function update(player,active,vehicle){
  if(inside){
   const time=performance.now()/1000;
   for(const [index,{bat,wings}] of bats.entries()){
    const phase=time*(1.55+index*.17)+index*2.7;
    bat.position.set(1.15+Math.cos(phase)*1.45,atticY+1.65+Math.sin(phase*2)*.13,-15.65+Math.sin(phase)*2.1);
    bat.rotation.y=-phase;
    wings[0].rotation.z=Math.sin(time*28+index)*.78;
    wings[1].rotation.z=-wings[0].rotation.z;
   }
  }
  const [x,z]=local(player.x,player.z);
  nearFire=inside&&Math.abs(player.y-origin.y-fireplace.y)<.8&&Math.hypot(x-fireplace.x,z-fireplace.z)<1.55;
  if(fire.visible&&inside){
   const t=performance.now()/1000;
   fireLight.intensity=8+Math.sin(t*13)*1.5+Math.sin(t*19);
   for(const [index,flame] of flames.entries())flame.scale.y=.74+Math.sin(t*17+index*2)*.24;
  }
  near=!inside&&!vehicle&&Math.abs(x-doorX)<.90&&z>0&&z<2.1&&Math.abs(player.y-outside.y)<1.4;
  exitNear=inside&&Math.hypot(x-doorX,z-frontWall)<1.6&&Math.abs(player.y-origin.y)<.8;
  hint.hidden=!active||!(near||exitNear||nearFire);
  const profile=story&&near?story.state():null;
  hint.textContent=nearFire?(fire.visible?'E · Apagar chimenea':'E · Encender chimenea'):inside?'E · Salir a la plaza':profile&&!profile.ownsHouse?(profile.served===5?'E · Comprar Casa la Cal 5':'E · Casa la Cal 5'):'E · Entrar en Casa la Cal 5';
 }
 function ground(x,z,y){
  if(!inside)return null;
  const [xx,zz]=local(x,z);
  const relative=y-origin.y;
  let nearest=null;
  for(const step of stairSurfaces){
   if(xx<step.x1||xx>step.x2||zz<step.z1||zz>step.z2)continue;
   const top=step.at(xx,zz);
   if(top>relative+.28||top<relative-.58)continue;
   if(nearest===null||Math.abs(top-relative)<Math.abs(nearest-relative))nearest=top;
  }
  if(nearest!==null)return origin.y+nearest;
   let floorY=-.20;
  for(const {floor,x1,x2,z1,z2} of floorSurfaces){
   if(levels[floor]>relative+.28||xx<x1||xx>x2||zz<z1||zz>z2)continue;
   floorY=Math.max(floorY,levels[floor]);
  }
  return origin.y+floorY;
 }
 return{inside:()=>inside,insideDialog:()=>dialog.open,interact,update,leave,applyCuts,ground,allowsCollider:collider=>handles.has(collider.handle),savePoint:()=>inside?{...outside,yaw:angle-Math.PI,heading:angle,distance:5.8}:null,outside};
}
