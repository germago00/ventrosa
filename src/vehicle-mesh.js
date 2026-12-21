import * as THREE from 'three';
import {mergeParts,partBox} from './geometry-kit.js';

const plastic=0x323532,steel=0x8c928e;
const paintMaterial=new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.24,roughness:.31,clearcoat:.65,clearcoatRoughness:.29});
const detailMaterial=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.64});
const glassMaterial=new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.18,roughness:.17,clearcoat:.76,side:THREE.DoubleSide});
const lampMaterial=new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.24,roughness:.21,clearcoat:.8});

function roundedPanel([x,y,z],[w,h,d],c,r=.045){
 const a=w/2-r,b=h/2-r,s=new THREE.Shape();
 s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
 s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
 s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
 s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
 const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,steps:1,curveSegments:2});
 g.translate(0,0,-(d-2*r)/2);return{g,p:[x,y,z],c};
}
function rings(rows,c){
 const pos=[],index=[];
 for(const [z,w,bottom,top] of rows){
  const inset=Math.min(.09,w*.2),round=Math.min(.10,(top-bottom)*.27);
  for(const [x,y] of [[-w+inset,bottom],[-w,bottom+round],[-w,top-round],[-w+inset,top],[w-inset,top],[w,top-round],[w,bottom+round],[w-inset,bottom]])pos.push(x,y,z);
 }
 for(let r=1;r<rows.length;r++)for(let j=0;j<8;j++){
  const a=(r-1)*8+j,b=(r-1)*8+(j+1)%8;index.push(a,a+8,b,b,a+8,b+8);
 }
 const last=(rows.length-1)*8;
 for(let j=1;j<7;j++)index.push(0,j,j+1,last,last+j+1,last+j);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return{g,c};
}
function quad(a,b,c,d,color){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));g.computeVertexNormals();return {g,c:color};
}
function arch(x,y,z,r,c){
 const s=new THREE.Shape();s.moveTo(-r-.06,0);s.absarc(0,0,r+.06,Math.PI,0,true);s.lineTo(r,0);s.absarc(0,0,r,0,Math.PI,false);
 const g=new THREE.ExtrudeGeometry(s,{depth:.035,bevelEnabled:false,curveSegments:9});
 g.rotateY(-Math.PI/2);return{g,p:[x,y,z],c};
}
function cylinder(r,d,c,p,axis=[Math.PI/2,0,0],segments=20){return{g:new THREE.CylinderGeometry(r,r,d,segments),c,p,r:axis};}
function mesh(parts,material){
 const m=new THREE.Mesh(mergeParts(parts),material);m.castShadow=true;m.receiveShadow=true;return m;
}
function wheelGeometry(radius){
 const profile=[[0,-.116],[.70,-.121],[.86,-.117],[.96,-.090],[1,-.068],[1,.068],[.96,.090],[.86,.117],[.70,.121],[0,.116]];
 const tyre=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r*radius,y)),24);tyre.rotateZ(Math.PI/2);
 const parts=[{g:tyre,c:0x252825}],axle=[0,0,Math.PI/2];
 for(const side of [-1,1]){
  const trim=new THREE.TorusGeometry(radius*.57,.013,5,24);trim.rotateY(Math.PI/2);
  parts.push({g:trim,p:[side*.123,0,0],c:steel},cylinder(radius*.55,.020,0x444a47,[side*.119,0,0],axle),cylinder(radius*.18,.026,steel,[side*.133,0,0],axle,12));
  for(let k=0;k<6;k++){const a=k*Math.PI/3;parts.push(partBox([side*.132,Math.cos(a)*radius*.35,Math.sin(a)*radius*.35],[.012,radius*.32,.041],steel,[a,0,0]));}
 }
 return mergeParts(parts);
}

export function buildVehicle({pickup=false,van=false,color=0xab2828}={}){
 const root=new THREE.Group(),paint=[],details=[],windows=[],lamps=[];
 let driverDoor=null;
 const wheelX=pickup?.94:.772,front=pickup?1.43:1.13,rear=pickup?-1.49:-1.13,radius=pickup?.40:.345,w=pickup?.92:.83;
 const nose=pickup?2.23:1.77,tail=pickup?-2.25:-1.78;
 const hood=pickup?1.19:1.10,roof=pickup?1.83:1.70,belt=pickup?1.18:1.08;
 const b=(p,s,c,r)=>details.push(partBox(p,s,c,r));
 paint.push(rings([[tail,w-.075,.60,belt-.11],[tail+.18,w,.53,belt],[rear,w,.55,belt],[front,w,.55,hood],[nose-.15,w-.02,.55,hood-.025],[nose,w-.09,.64,hood-.13]],color));
 const frontFoot=pickup?.79:.65,frontTop=pickup?.44:.40,backFoot=pickup?-.66:-1.68,backTop=pickup?-.59:-1.55,baseW=w-.04,topW=w-.135;
 paint.push(rings([[backTop-.065,topW-.012,roof-.09,roof-.02],[backTop+.09,topW,roof-.10,roof],[frontTop-.13,topW,roof-.10,roof],[frontTop,topW-.04,roof-.11,roof-.028]],color));
 for(const side of [-1,1]){
  const x=side*baseW,xx=side*topW;
  for(const z of [rear,front])details.push(arch(side*(w+.025),radius-.04,z,radius+.025,plastic));
  for(const [za,zb,ta,tb] of [[backFoot+.06,pickup?-.11:-.50,backTop+.07,pickup?-.12:-.51],[pickup?-.055:-.44,frontFoot-.07,pickup?-.058:-.44,frontTop-.055]]){
   const pts=[[x,belt-.025,za],[x,belt-.025,zb],[xx,roof-.08,tb],[xx,roof-.08,ta]];
   if(van&&side===1&&za===-.055){
    driverDoor=new THREE.Group();
    driverDoor.position.set(x,0,zb);
    const pane=pts.map(([px,py,pz])=>[px-x,py,pz-zb]);
    driverDoor.add(mesh([quad(...pane,0x43575c)],glassMaterial));
    driverDoor.add(mesh([roundedPanel([0,.98,(za-zb)/2],[.045,.38,zb-za],color,.018)],paintMaterial));
    root.add(driverDoor);
    continue;
   }
   windows.push(quad(...pts,0x43575c));
   const strip=pts.map((p,i)=>[p[0]+side*.002,p[1]-(i>1?.075:0),p[2]]);
   windows.push(quad(strip[3],strip[2],pts[2],pts[3],0x758789));
  }
  for(const [z0,z1] of [[backFoot,backTop],[pickup?-.085:-.475,pickup?-.09:-.475],[frontFoot,frontTop]]){
   const p=new THREE.Vector3(x,belt-.026,z0),q=new THREE.Vector3(xx,roof-.065,z1),d=q.clone().sub(p);
   const g=new THREE.CylinderGeometry(.035,.045,d.length(),5);
   g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
   paint.push({g,c:color,p:p.lerp(q,.5).toArray()});
  }
  const mirror=roundedPanel([side*(w+.10),belt+.165,frontFoot-.19],[.18,.12,.13],plastic,.025);
  details.push(mirror);b([side*w,belt+.12,frontFoot-.19],[.12,.038,.045],plastic);
  lamps.push(roundedPanel([side*(w+.10),belt+.165,frontFoot-.259],[.125,.078,.018],0x818d8b,.007));
  b([side*(w+.005),belt-.10,-.18],[.02,.034,.155],plastic);
  b([side*(w+.003),.72,0],[.021,.067,1.34],plastic);
  b([side*(w+.003),.96,frontFoot-.21],[.011,.010,.79],0x43403a);
  if(pickup){
   paint.push(roundedPanel([side*(w-.065),1.20,-1.47],[.13,.37,1.56],color,.041));
   b([side*(w-.065),1.391,-1.47],[.14,.033,1.58],plastic);
   lamps.push(roundedPanel([side*.72,1.08,tail-.011],[.21,.32,.060],0x982e27,.024));
   lamps.push(roundedPanel([side*.70,1.04,nose+.017],[.33,.16,.054],0xe8e5ce,.018));
   lamps.push(roundedPanel([side*.78,.94,nose+.033],[.13,.057,.024],0xd7893a,.008));
  }else{
   lamps.push(cylinder(.131,.051,0x858985,[side*.55,.959,nose+.014]));
   lamps.push(cylinder(.108,.043,0xe5e2c7,[side*.55,.959,nose+.040]));
   lamps.push(roundedPanel([side*.63,1.072,nose-.10],[.235,.065,.044],0xda8836,.012));
   lamps.push(roundedPanel([side*.66,.91,tail-.029],[.22,.154,.050],0x9b2625,.016));
  }
 }
 for(const [base,top] of [[frontFoot,frontTop],[backFoot,backTop]]){
  windows.push(quad([-baseW+.02,belt,base],[baseW-.02,belt,base],[topW-.034,roof-.07,top],[-topW+.034,roof-.07,top],0x536d75));
 }
 details.push(roundedPanel([0,.605,nose+.036],[w*2+.04,.15,.17],steel,.033),roundedPanel([0,.605,tail-.033],[w*2+.04,.15,.17],steel,.033));
 details.push(roundedPanel([0,.94,nose+.011],[pickup?1.06:1.37,.25,.055],plastic,.020));
 for(let row=0;row<5;row++)b([0,.854+row*.036,nose+.044],[pickup?.92:.77,.011,.013],0x626765);
 if(pickup){
  paint.push(roundedPanel([0,1.19,tail+.065],[1.69,.36,.15],color,.039));
  b([0,1.015,-1.45],[1.63,.042,1.49],plastic);
  for(let i=-6;i<=6;i++)b([i*.115,1.04,-1.45],[.026,.018,1.46],0x424542);
  if(van){
   paint.push(roundedPanel([0,1.64,-1.37],[1.76,1.29,1.72],color,.105));
   for(const side of [-1,1]){
    details.push(roundedPanel([side*.89,1.69,-1.38],[.025,.32,1.35],0x703e27,.012));
   }
   b([0,1.64,-2.237],[.025,1.03,.024],0x63564a);
   for(const side of [-1,1])b([side*.10,1.50,-2.25],[.10,.038,.035],plastic);
  }
 }
 root.add(mesh(paint,paintMaterial),mesh(details,detailMaterial),mesh(windows,glassMaterial),mesh(lamps,lampMaterial));
 const wheelGeo=wheelGeometry(radius),wheels=[];
 for(const x of [-wheelX,wheelX])for(const z of [rear,front]){
  const steering=new THREE.Group(),wheel=new THREE.Mesh(wheelGeo,detailMaterial);steering.position.set(x,radius,z);wheel.castShadow=true;steering.add(wheel);root.add(steering);wheels.push({steering,wheel,front:z>0,radius});
 }
 return {root,wheels,driverDoor};
}
