import * as THREE from 'three';
import {createAvatar} from './avatar.js';
import {NPC_CAST,npcAvatar} from './npc-cast.js';
import {dynamicObject,mergeParts,partBox,partCylinder} from './geometry-kit.js';
import {cardImage} from './mus-cards.js';

export function createTerraceTables(scene,env){
 const plan=env.mapData.interactions?.terraceTables;
 const group=dynamicObject(new THREE.Group(),'Clientes de la terraza de la Revilla');
 const patrons=[];
 let age=0,poseTime=0,props;

 function build(){
  scene.add(group);
  const sit=(point,table,character,cards=false)=>{
   const rig=createAvatar(npcAvatar(character));
   rig.root.position.fromArray(point);
   rig.root.rotation.y=Math.atan2(table[0]-point[0],table[2]-point[2]);
   group.add(rig.root);
   const seat={blend:1,hip:cards?.52:.67,footHeight:.025,footForward:.35,lean:cards?.19:.10,
    handRest:cards?'lap':'table',handHeight:table[1]-point[1]+.045,cards};
   patrons.push({rig,seat});
   return rig;
  };
  const smoker=sit(plan.smoker,plan.beer,NPC_CAST.smoker);
  const players=[
   {...NPC_CAST.elena,top:0x9b573d,trousers:0x624b3c,shirtAccent:0xde9b75},
   {...NPC_CAST.nuria,top:0x284b69,trousers:0x39464d,shirtAccent:0x7dacc0},
   {...NPC_CAST.clara,top:0x7c496e,trousers:0x494353,shirtAccent:0xb68ba7},
   {...NPC_CAST.ines,top:0x6a7645,trousers:0x4a4b37,shirtAccent:0xb8bd8b},
  ];
  plan.seats.forEach((point,i)=>sit(point,plan.cards,players[i],true));
  const solid=parts=>new THREE.Mesh(mergeParts(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}));
  const beer=solid([
   partCylinder([0,.076,0],[.032,.145,.032],0x593519),
   partCylinder([0,.162,0],[.024,.044,.024],0x593519),
   partCylinder([0,.206,0],[.013,.064,.013],0x68401d),
   partCylinder([0,.080,0],[.033,.049,.033],0xdbc889),
   partCylinder([0,.235,0],[.016,.009,.016],0x714b2d),
  ]);
  beer.position.fromArray(plan.beer);
  group.add(beer);

  const cigarette=solid([
   partBox([0,0,.022],[.007,.007,.063],0xe9e1d3),
   partBox([0,0,-.013],[.007,.007,.018],0xba884d),
   partBox([0,0,.056],[.007,.007,.006],0xb14a2c),
  ]);
  const hand=smoker.bones.rightHand;
  cigarette.position.set(.012,-.018,.055);
  cigarette.rotation.set(0,.70,0);
  hand.add(cigarette);
  const origin=new THREE.Vector3();
  const smokeGeometry=new THREE.SphereGeometry(1,6,4);
  const smoke=Array.from({length:4},()=>{
   const puff=new THREE.Mesh(smokeGeometry,new THREE.MeshBasicMaterial({
    color:0xd9d8d1,transparent:true,depthWrite:false,
   }));
   group.add(puff);
   return puff;
  });

  const deck=new THREE.Group();
  deck.position.fromArray(plan.cards);
  deck.rotation.y=plan.angle;
  group.add(deck);
  const textureLoader=new THREE.TextureLoader();
  const cardGeometry=new THREE.PlaneGeometry(.068,.098);
  const cardMat=card=>{
   const map=textureLoader.load(cardImage(card));
   map.colorSpace=THREE.SRGBColorSpace;
   return new THREE.MeshBasicMaterial({map});
  };
  const back=cardMat(null);
  const putCard=(x,y,z,turn,material)=>{
   const card=new THREE.Mesh(cardGeometry,material);
   card.rotation.set(-Math.PI/2,0,turn,'YXZ');
   card.position.set(x,y,z);
   deck.add(card);
   return card;
  };
  const stack=new THREE.Mesh(new THREE.BoxGeometry(.068,.016,.098),new THREE.MeshStandardMaterial({color:0xe9ddc0}));
  stack.position.set(-.13,.008,.055);
  deck.add(stack);
  putCard(-.13,.017,.055,0,back);
  const played=['oros','copas','espadas','bastos'].map((suit,i)=>{
   const x=(i%2-.5)*.11,z=(Math.floor(i/2)-.5)*.13;
   const mesh=putCard(x,.008+i*.001,z,i*.38,cardMat({rank:[1,5,7,3][i],suit}));
   const from=deck.worldToLocal(new THREE.Vector3().fromArray(plan.seats[i]));
   return {mesh,x,z,from};
  });
  return {cigarette,smoker,hand,origin,smoke,played};
 }

 function update(dt,player,{active,indoors}){
  if(!plan)return;
  const distance=Math.hypot(player.x-plan.cards[0],player.z-plan.cards[2]);
  const near=!indoors&&distance<30,wasVisible=group.visible;
  group.visible=near;
  if(!near)return;
  props??=build();
  age+=active?dt:0;
  poseTime+=active?dt:0;
  const turn=Math.floor(age/3)%4;
  const progress=(age%3)/3;
  if(!wasVisible||distance<13||poseTime>.075){
   patrons.forEach(({rig,seat},i)=>{
    const weight=i===turn+1?Math.sin(Math.PI*Math.min(1,progress*3))*.93:0;
    seat.reach=weight?{right:-.095,forward:.48,height:seat.handHeight,weight}:null;
    rig.update(poseTime,0,0,{mode:'sit',seat,headYaw:Math.sin(age*.7+i)*.15});
   });
   poseTime=0;
  }
  props.played.forEach(({mesh,x,z,from},i)=>{
   const slide=i===turn?1-THREE.MathUtils.smoothstep(progress,.03,.30):0;
   mesh.position.set(x+from.x*slide*.37,.008+i*.001+slide*.10,z+from.z*slide*.37);
  });
  // The detailed avatar has its own skeleton and hand axes.
  props.grip??=props.smoker.root.getObjectByName('WeaponR');
  const grip=props.grip;
  const hand=grip??props.hand;
  if(props.cigarette.parent!==hand){
   hand.add(props.cigarette);
   if(grip){
    const scale=grip.getWorldScale(props.origin).x;
    props.cigarette.scale.setScalar(1/scale);
    props.cigarette.position.set(0,0,0);
    props.cigarette.rotation.set(0,.15,0);
   }else{
    props.cigarette.scale.setScalar(1);
    props.cigarette.position.set(.012,-.018,.055);
    props.cigarette.rotation.set(0,.70,0);
   }
  }
  props.origin.set(0,0,.059);
  props.cigarette.localToWorld(props.origin);
  props.smoke.forEach((puff,i)=>{
   const phase=(age*.53+i/4)%1;
   puff.position.copy(props.origin);
   puff.position.x+=phase*.14;
   puff.position.y+=phase*.44;
   puff.scale.setScalar(.009+phase*.051);
   puff.material.opacity=.23*Math.sin(Math.PI*phase);
  });
 }
 return {update};
}
