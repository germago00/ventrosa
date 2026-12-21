import * as THREE from 'three';
import {surfaceTexture} from './surface-materials.js';
import {mergeParts,partBox as box,partCylinder as cyl} from './geometry-kit.js';
export function createTools(socket){
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.15});
 const axe=new THREE.Mesh(mergeParts([cyl([0,-.02,0],[.03,.87,.035],0x9c7444),box([0,.36,.07],[.12,.20,.19],0x778a87),box([0,.36,.19],[.065,.26,.16],0xa0afa8),box([0,.36,.275],[.025,.30,.025],0xd7ded3)]),mat);axe.name='axe';
 const stockParts=[box([0,-.015,-.36],[.095,.14,.32],0x835d39,[.05,0,0]),box([0,-.115,-.14],[.075,.16,.10],0x895f38,[.3,0,0]),box([0,-.02,.17],[.105,.09,.28],0x90613a)];
 const gunParts=[box([0,-.02,-.12],[.10,.12,.25],0x68706e),box([0,-.01,-.52],[.115,.17,.025],0x3d4843)];
 for(const x of [-.026,.026])gunParts.push(cyl([x,.025,.48],[.022,.78,.022],0x53625d,[Math.PI/2,0,0]));gunParts.push({g:new THREE.TorusGeometry(.045,.008,5,12,Math.PI*1.6),p:[0,-.1,-.07],r:[0,Math.PI/2,0],c:0x414d48});
 const opticalHousing=new THREE.LatheGeometry([
  new THREE.Vector2(.023,-.15),new THREE.Vector2(.041,-.15),new THREE.Vector2(.041,-.097),
  new THREE.Vector2(.028,-.066),new THREE.Vector2(.028,.075),new THREE.Vector2(.038,.109),
  new THREE.Vector2(.038,.143),new THREE.Vector2(.025,.143)
 ],16);
 gunParts.push({g:opticalHousing,p:[0,.104,-.055],r:[Math.PI/2,0,0],c:0x313935},
  box([0,.065,-.14],[.043,.044,.035],0x38413d),box([0,.065,.028],[.043,.044,.035],0x38413d));
 for(const z of [-.199,.080])gunParts.push(cyl([0,.104,z],[.025,.009,.025],0x497373,[Math.PI/2,0,0]));
 const gun=new THREE.Group();gun.name='shotgun';
 const metal=new THREE.Mesh(mergeParts(gunParts),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.36}));
 const stock=new THREE.Mesh(mergeParts(stockParts,false,true),new THREE.MeshStandardMaterial({vertexColors:true,map:surfaceTexture('carpentry'),roughness:.58}));
 metal.castShadow=stock.castShadow=true;gun.add(metal,stock);
 const sawParts=[box([0,0,-.12],[.29,.25,.38],0xc88d3d),box([0,.01,-.22],[.30,.07,.13],0x4f5a50),box([0,-.08,-.34],[.09,.12,.19],0x3e4b42),box([0,.01,.38],[.065,.115,.76],0xa3afa6),box([0,.015,.38],[.08,.025,.72],0x4f5a52)];
 for(const side of [-1,1])sawParts.push(cyl([side*.16,.14,-.08],[.025,.27,.025],0x45544b),cyl([side*.16,.24,.05],[.025,.22,.025],0x45544b,[Math.PI/2,0,0]));sawParts.push(cyl([0,.27,-.08],[.025,.32,.025],0x45544b,[0,0,Math.PI/2]));for(let z=.06;z<.75;z+=.065)for(const side of [-1,1])sawParts.push(box([0,side*.069,z],[.077,.023,.033],0x59675b));
 const saw=new THREE.Mesh(mergeParts(sawParts),mat);saw.name='chainsaw';for(const m of [axe,gun,saw]){m.castShadow=true;socket.add(m);}
 const muzzle=new THREE.Mesh(new THREE.ConeGeometry(.08,.22,6),new THREE.MeshBasicMaterial({color:0xffd685}));muzzle.rotation.x=Math.PI/2;muzzle.position.set(0,.025,.91);gun.add(muzzle);muzzle.visible=false;
 let pose={mode:'walk',grips:null,bodyLean:0,bodyRoll:0};
 function update(mode,time,work,held,fireT,aimPitch){
  axe.visible=mode==='wood';gun.visible=mode==='hunt';saw.visible=mode==='saw';muzzle.visible=mode==='hunt'&&fireT<.065;
  const t=work?THREE.MathUtils.clamp(work.time/work.duration,0,1):0,recoil=Math.exp(-fireT*18)*Math.sin(Math.min(1,fireT/.18)*Math.PI);socket.rotation.set(0,0,0);socket.position.set(-.12,1.18,.25);pose={mode,grips:null,bodyLean:0,bodyRoll:0,aimPitch};
  if(mode==='wood'){const lift=t<.4?THREE.MathUtils.smoothstep(t,0,.4):1,hit=t<.4?0:THREE.MathUtils.smoothstep(t,.4,.60),recover=t>.65?THREE.MathUtils.smoothstep(t,.65,1):0,y=work?THREE.MathUtils.lerp(1.19+lift*.49,1.20,hit)+recover*.17:1.19,angle=work?THREE.MathUtils.lerp(-.55-lift*.28,1.60,hit)*(1-recover)-.55*recover:-.55;socket.position.set(-.035,y,.29+hit*.38);socket.rotation.set(angle,0,work?Math.sin(t*Math.PI)*.03:0);pose.grips={right:[0,-.17,0],left:[0,-.32,0]};pose.bodyLean=hit*.16*(1-recover);pose.bodyRoll=work?Math.sin(t*Math.PI)*.025:0;}
  else if(mode==='hunt'){socket.position.set(-.22,1.38,.35-recoil*.07);socket.rotation.x=aimPitch-recoil*.12;pose.grips={right:[0,-.12,-.14],left:[0,-.02,.02]};pose.bodyLean=-.035-recoil*.025;pose.recoil=fireT<.37?Math.exp(-fireT*9)*(1-Math.exp(-fireT*60)):0;}
  else if(mode==='saw'){socket.position.set(-.09,1.06,.34);socket.rotation.x=.05+(held?Math.sin(time*75)*.008:0);pose.grips={right:[0,-.05,-.32],left:[.12,.25,-.08]};pose.bodyLean=held?.08:0;}
  pose.toolPosition=socket.position.toArray();pose.toolRotation=[socket.rotation.x,socket.rotation.y,socket.rotation.z];
  socket.updateMatrixWorld(true);
 }
 update('walk',0,null,false,10,0);return{update,pose:()=>pose,state:()=>({position:socket.position.toArray(),rotation:socket.rotation.toArray().slice(0,3),grips:pose.grips}),models:{axe,gun,saw}};
}
