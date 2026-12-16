import * as THREE from 'three';
import {foliageMaterial,leafCrownGeometry} from './visual-finish.js';
import {WOOD_SITES,CUTTABLE_TREES} from './game-data.js';
import {mergeParts,partBox as box,partCylinder as cyl,dynamicObject} from './geometry-kit.js';

export function createForestry(scene,env,{isolated=false}={}){
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.97}),camp=[],sitesAndTrees=[...CUTTABLE_TREES,...env.huntTrees];
 const sites=WOOD_SITES.map(s=>({...s,kind:'stump',y:env.ground(s.x,s.z),hits:0,split:0}));
 for(const s of sites){camp.push(cyl([s.x,s.y+.34,s.z],[.43,.68,.43],0x6b5035),cyl([s.x,s.y+.685,s.z],[.42,.016,.42],0xc0a77a));for(let row=0;row<3;row++)for(let i=0;i<4-row;i++){const x=s.x-1.5+(i+row*.5)*.42,z=s.z+2.2,y=env.ground(x,z)+.22+row*.35;camp.push(cyl([x,y,z],[.19,1.7,.19],0x705338,[Math.PI/2,0,0]),cyl([x,y,z-.86],[.175,.025,.175],0xc7ad7f,[Math.PI/2,0,0]));}env.world.createCollider(env.RAPIER.ColliderDesc.cylinder(.34,.43).setTranslation(s.x,s.y+.34,s.z));}
 const staticCamp=new THREE.Mesh(mergeParts(camp),mat);staticCamp.name='wood-piles';staticCamp.castShadow=staticCamp.receiveShadow=true;scene.add(staticCamp);
 const billets=dynamicObject(new THREE.InstancedMesh(mergeParts([cyl([0,.2,0],[.17,.4,.17],0x80613e),cyl([0,.405,0],[.17,.01,.17],0xcbb17d)]),mat,sites.length),'wood-blocks');billets.castShadow=true;scene.add(billets);
 const split=dynamicObject(new THREE.InstancedMesh(mergeParts([{g:new THREE.CylinderGeometry(.17,.17,.4,8,1,false,0,Math.PI),p:[0,.2,0],c:0xc3a46f}]),mat,sites.length*2),'split-wood');split.castShadow=true;scene.add(split);
 const unitTree=[cyl([0,.38,0],[.05,.76,.05],0x725b40),cyl([0,.75,0],[.032,.35,.032],0x776046,[0,0,.35]),cyl([0,.74,0],[.027,.31,.027],0x6d593c,[0,0,-.45])];
 for(const[p,s,c]of [[[0,.84,0],[.22,.22,.21],0x697848],[[-.13,.75,0],[.19,.19,.18],0x5c7040],[[.13,.78,.06],[.19,.21,.19],0x71824e]])unitTree.push({g:new THREE.IcosahedronGeometry(1,1),p,s,c});
 const crowns=dynamicObject(new THREE.InstancedMesh(mergeParts(unitTree),mat,sitesAndTrees.length),'cuttable-trees');crowns.castShadow=crowns.receiveShadow=true;crowns.frustumCulled=false;scene.add(crowns);
 const canopy=dynamicObject(new THREE.InstancedMesh(leafCrownGeometry(),foliageMaterial(),env.huntTrees.length*2),'copas del monte');
 canopy.castShadow=canopy.receiveShadow=true;canopy.frustumCulled=false;scene.add(canopy);
 const trunk=dynamicObject(new THREE.InstancedMesh(new THREE.CylinderGeometry(.61,1,1,8),new THREE.MeshStandardMaterial({color:0x76664e,roughness:.98}),env.huntTrees.length),'troncos del monte');
 trunk.castShadow=trunk.receiveShadow=true;trunk.frustumCulled=false;scene.add(trunk);
 const stumps=dynamicObject(new THREE.InstancedMesh(mergeParts([cyl([0,.13,0],[1,.26,1],0x69513a),cyl([0,.265,0],[.98,.015,.98],0xc7ad7d)]),mat,sitesAndTrees.length),'tree-stumps');stumps.castShadow=true;scene.add(stumps);
 let saved=[];if(!isolated)try{saved=JSON.parse(localStorage.getItem('ventrosa.paseo.felled')||'[]');}catch{}
 const trees=sitesAndTrees.map((t,i)=>({...t,kind:'tree',index:i,y:env.ground(t.x,t.z),health:4,state:saved.includes(t.id)?'stump':'standing',fall:0,angle:0,axis:new THREE.Vector3(1,0,0),dir:new THREE.Vector3(0,0,1),collider:null}));
 function fallenCollider(t){
  const half=t.height*(t.forest?.34:.38),dir=new THREE.Vector3(0,1,0).applyAxisAngle(t.axis,t.angle);
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
  return env.world.createCollider(env.RAPIER.ColliderDesc.capsule(half,t.radius*.77)
   .setTranslation(t.x+dir.x*half,t.y+.25+dir.y*half,t.z+dir.z*half).setRotation(q));
 }
 function standingCollider(t){const half=t.height*(t.forest?.35:.32);return env.world.createCollider(env.RAPIER.ColliderDesc.cylinder(half,t.radius).setTranslation(t.x,t.y+half,t.z));}
 for(const t of trees)if(t.state==='standing')t.collider=standingCollider(t);
 const chipsN=90,chipPositions=new Float32Array(chipsN*3),chipLives=new Float32Array(chipsN),chipVelocity=Array.from({length:chipsN},()=>new THREE.Vector3()),chipOrigin=Array.from({length:chipsN},()=>new THREE.Vector3());let nextChip=0;
 const chipGeometry=new THREE.BufferGeometry();chipGeometry.setAttribute('position',new THREE.BufferAttribute(chipPositions,3));const chips=dynamicObject(new THREE.Points(chipGeometry,new THREE.PointsMaterial({color:0xd1b07b,size:.045,sizeAttenuation:true})),'wood-chips');chips.frustumCulled=false;scene.add(chips);let serial=0;
 const tmp=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),pitch=new THREE.Quaternion(),offset=new THREE.Vector3();
 let treeVisualDirty=true;function chipsAt(x,y,z,n=12){for(let k=0;k<n;k++){const i=nextChip++%chipsN,phase=(serial++*2.399);chipLives[i]=.55+(i%4)*.06;chipOrigin[i].set(x,y,z);chipVelocity[i].set(Math.cos(phase)*(1.2+(i%3)*.3),1.1+(i%5)*.22,Math.sin(phase)*1.5);}}
 function pointFor(t){return t.kind==='stump'?{x:t.x,y:t.y+.90,z:t.z}:{x:t.x,y:t.y+.85,z:t.z};}
 function nearest(position,allowed=()=>true){let best=null;for(const t of [...sites,...trees]){if(t.state==='stump'||!allowed(t))continue;const d=Math.hypot(position.x-t.x,position.z-t.z);if(Math.abs(position.y-t.y)<2.45&&d<3.4&&(!best||d<best.distance))best={target:t,distance:d};}return best;}
 function fall(t,player){
  let best=null;const away=Math.atan2(t.x-player.x,t.z-player.z);
  for(let k=0;k<10;k++){const a=away+(k%2?1:-1)*Math.ceil(k/2)*.42,dx=Math.sin(a),dz=Math.cos(a),endX=t.x+dx*t.height*.82,endZ=t.z+dz*t.height*.82;if(env.blocked(endX,endZ,1))continue;const diff=env.ground(endX,endZ)-t.y,score=Math.abs(diff)*2+Math.abs(k)*.15;if(!best||score<best.score)best={dx,dz,diff,score};}
  best??={dx:Math.sin(away),dz:Math.cos(away),diff:0};t.dir.set(best.dx,0,best.dz);t.axis.crossVectors(up,t.dir).normalize();t.endAngle=Math.acos(THREE.MathUtils.clamp((best.diff+.18)/t.height,-.12,.7));t.state='falling';t.fall=0;treeVisualDirty=true;if(t.collider){env.world.removeCollider(t.collider,true);t.collider=null;}
 }
 function strike(t,player,power=1){
  if(t.kind==='stump'){t.hits+=power;chipsAt(t.x,t.y+.95,t.z,14);if(t.hits>=3){t.hits=0;t.split=.80;return{wood:1,kind:'log'};}return{wood:0,kind:'chop',remaining:3-t.hits};}
  if(t.state==='standing'){t.health=Math.max(0,t.health-power);chipsAt(t.x,t.y+.82,t.z,18);if(t.health===0){fall(t,player);return{wood:0,kind:'fall'};}return{wood:0,kind:'tree',remaining:t.health};}
  if(t.state==='fallen'){t.state='stump';treeVisualDirty=true;if(t.collider){env.world.removeCollider(t.collider,true);t.collider=null;}if(!isolated)try{localStorage.setItem('ventrosa.paseo.felled',JSON.stringify(trees.filter(v=>v.state==='stump').map(v=>v.id)));}catch{}return{wood:5,kind:'collect-tree'};}
  return{wood:0,kind:'busy'};
 }
 function update(dt){
  for(let i=0;i<sites.length;i++){const s=sites[i];s.split=Math.max(0,s.split-dt);tmp.position.set(s.x,s.y+.7,s.z);tmp.rotation.set(0,0,s.hits%2?.06:0);tmp.scale.setScalar(s.split>0?0:1);tmp.updateMatrix();billets.setMatrixAt(i,tmp.matrix);for(let k=0;k<2;k++){const a=(.8-s.split),sgn=k?1:-1;tmp.position.set(s.x+sgn*a*.58,s.y+.70-a*a*.50,s.z);tmp.rotation.set(0,k*Math.PI,sgn*a*.75);tmp.scale.setScalar(s.split>0?1:0);tmp.updateMatrix();split.setMatrixAt(i*2+k,tmp.matrix);}}
  if(treeVisualDirty){
  treeVisualDirty=false;
  for(const t of trees){if(t.state==='falling'){treeVisualDirty=true;t.fall=Math.min(1,t.fall+dt/1.85);t.angle=t.endAngle*t.fall*t.fall;if(t.fall===1){t.state='fallen';t.collider=fallenCollider(t);}}
   tmp.position.set(t.x,t.y+.25,t.z);tmp.quaternion.setFromAxisAngle(t.axis,t.angle);tmp.scale.set(t.radius/.05,t.height,t.radius/.05);if(t.state==='stump'||t.forest)tmp.scale.setScalar(0);tmp.updateMatrix();crowns.setMatrixAt(t.index,tmp.matrix);tmp.position.set(t.x,t.y,t.z);tmp.rotation.set(0,0,0);tmp.scale.set(t.radius,1,t.radius);tmp.updateMatrix();stumps.setMatrixAt(t.index,tmp.matrix);
   if(t.forest){
    const j=t.index-CUTTABLE_TREES.length,shown=t.state!=='stump'?1:0;
    pitch.setFromAxisAngle(t.axis,t.angle);const place=(dx,y,dz)=>{
     tmp.position.set(t.x,t.y+.19,t.z).add(offset.set(dx,y,dz).applyQuaternion(pitch));tmp.quaternion.copy(pitch);
    };
    place(0,t.height*.34,0);tmp.scale.set(t.radius*shown,t.height*.68*shown,t.radius*shown);tmp.updateMatrix();trunk.setMatrixAt(j,tmp.matrix);
    for(let k=0;k<2;k++){
     place(k?.54:0,t.height*(.56+k*.12),k?.20:0);
     tmp.scale.set(t.height*(k?.29:.37)*shown,t.height*(k?.26:.34)*shown,t.height*.33*shown);tmp.updateMatrix();canopy.setMatrixAt(j*2+k,tmp.matrix);
    }
   }

  }
  for(const mesh of [crowns,stumps,canopy,trunk])mesh.instanceMatrix.needsUpdate=true;
  }
  for(let i=0;i<chipsN;i++){chipLives[i]=Math.max(0,chipLives[i]-dt);if(chipLives[i]>0){chipVelocity[i].y-=5*dt;chipOrigin[i].addScaledVector(chipVelocity[i],dt);chipPositions.set(chipOrigin[i].toArray(),i*3);}else chipPositions[i*3+1]=-1000;}
  chipGeometry.attributes.position.needsUpdate=true;chips.visible=chipLives.some(v=>v>0);for(const mesh of [billets,split])mesh.instanceMatrix.needsUpdate=true;
 }
 function snapshot(){return{sites:sites.map(s=>({id:s.id,hits:s.hits})),trees:trees.map(t=>({id:t.id,state:t.state,health:t.health,fall:t.fall,angle:t.angle,endAngle:t.endAngle,axis:t.axis.toArray(),dir:t.dir.toArray()}))};}
 function restore(saved){if(!saved||!Array.isArray(saved.trees))return;for(const t of trees){const s=saved.trees.find(s=>s.id===t.id);if(!s||t.state==='stump'||!['standing','falling','fallen','stump'].includes(s.state))continue;if(t.collider){env.world.removeCollider(t.collider,true);t.collider=null;}t.state=s.state;t.health=THREE.MathUtils.clamp(Number(s.health)||0,0,4);t.fall=THREE.MathUtils.clamp(Number(s.fall)||0,0,1);t.angle=THREE.MathUtils.clamp(Number(s.angle)||0,0,1.8);t.endAngle=THREE.MathUtils.clamp(Number(s.endAngle)||1.45,0,1.8);if(Array.isArray(s.axis)&&s.axis.length===3&&s.axis.every(Number.isFinite))t.axis.fromArray(s.axis).normalize();if(t.axis.lengthSq()<.1)t.axis.set(1,0,0);if(t.state==='standing')t.collider=standingCollider(t);if(t.state==='fallen'){t.collider=fallenCollider(t);}}
  for(const s of saved.sites||[]){const t=sites.find(t=>t.id===s.id);if(t)t.hits=THREE.MathUtils.clamp(Number(s.hits)||0,0,2.99);}treeVisualDirty=true;update(0);
 }
 update(0);return{snapshot,restore,sites,trees,nearest,strike,update,pointFor,chipsAt,blocked:(x,z)=>trees.some(t=>t.state==='standing'&&Math.hypot(x-t.x,z-t.z)<t.radius+.6),state:()=>trees.map(({id,x,y,z,state,health,fall,angle})=>({id,x,y,z,state,health,fall,angle}))};
}
