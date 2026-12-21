import * as THREE from 'three';
import {createAvatar} from './avatar.js';
import {NPC_CAST,npcAvatar} from './npc-cast.js';
import {playerAppearance} from './player-appearance.js';
import {cardImage} from './mus-cards.js';

export const musChairs=({x,z})=>[
 {x,z:z+1.02,heading:Math.PI},
 {x:x-.91,z,heading:Math.PI/2},
 {x,z:z-1.02,heading:0},
 {x:x+.91,z,heading:-Math.PI/2},
];
export function createMusStage(root,table,appearance){
 const group=new THREE.Group();group.name='Partida de mus · jugadores y cartas';group.visible=false;root.add(group);
 const chairs=musChairs(table),loader=new THREE.TextureLoader(),images=new Map();
 const bots=[null,NPC_CAST.pilar,NPC_CAST.mateo,NPC_CAST.ines];
 const rigs=[null,null,null,null],cards=[];
 const geometry=new THREE.PlaneGeometry(.104,.151);
 const back=texture(null);
 function texture(card){
  const key=card?card.rank+'-'+card.suit:'back';
  if(!images.has(key)){
   const tile=loader.load(cardImage(card));tile.colorSpace=THREE.SRGBColorSpace;tile.anisotropy=4;images.set(key,tile);
  }
  return images.get(key);
 }
 const deck=new THREE.Mesh(new THREE.BoxGeometry(.111,.029,.156),new THREE.MeshStandardMaterial({color:0xe1d2b1,roughness:.88}));
 group.add(deck);
 const deckTop=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:back}));
 deckTop.rotation.x=-Math.PI/2;group.add(deckTop);
 for(let i=0;i<16;i++){
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:back,side:THREE.DoubleSide}));
  mesh.visible=false;mesh.rotation.order='YXZ';group.add(mesh);cards.push(mesh);
 }
 const previewSeats=[0,1,2,3].map(seat=>({seat,peerId:seat===0?'local':null}));
 let view=null,time=0,animations=[];const reachBySeat=Array.from({length:4},()=>({blend:1,hip:.67,footHeight:.10,footForward:.32,lean:.12,handRest:'table',handHeight:.87}));
 function layout(seat,index){
  const a=chairs[seat],rx=Math.sin(a.heading),rz=Math.cos(a.heading),f=(index-1.5)*.084;
  return {x:a.x+rx*.61+rz*f,z:a.z+rz*.61-rx*f,yaw:a.heading+(index-1.5)*.085};
 }
 function source(seat){
  const a=chairs[seat],rx=Math.sin(a.heading),rz=Math.cos(a.heading);
  return {x:a.x+rx*.61+rz*.18,z:a.z+rz*.61-rx*.18};
 }
 function preview(format='teams'){sync({seat:0,occupants:format==='duel'?previewSeats.filter(p=>p.seat%2===0):previewSeats,state:null,cards:[]},true);}
 function sync(data,deal){
  view=data;group.visible=true;
  const {occupants,seat,state}=view;
  for(const [i,chair] of chairs.entries()){
   const occupant=occupants.find(p=>p.seat===i);
   if(!occupant){if(rigs[i])rigs[i].root.visible=false;continue;}
   const profile=occupant.peerId?null:occupant.storyRival?NPC_CAST.javier:bots[i]??NPC_CAST.pablo;
   const style=i===seat?appearance():profile?profile:{look:occupant.look||'man',winter:occupant.winter};
   let rig=rigs[i];
   if(!rig){
    rig=createAvatar(profile?npcAvatar(profile):{look:style.look,realistic:true});
    rig.root.name='Jugador de mus '+(i+1);rig.root.position.set(chair.x,0,chair.z);
    rig.root.rotation.y=chair.heading;
    rig.root.traverse(object=>object.layers.enable(1));
    group.add(rig.root);rigs[i]=rig;
   }
   rig.setAppearance(style.look,!!style.winter,profile??playerAppearance(style.look));rig.root.visible=true;
  }
  if(deal){
   time=0;animations=[];
   if(state){
    const events=state.deal??[],positions=new Map(events.map(({seat,index},order)=>[seat*4+index,order]));
    for(const seat of state.seats)for(let index=0;index<4;index++){
     const event=positions.get(seat*4+index);
     animations.push({seat,index,start:event===undefined?-.5:event*(state.cycle===0?.054:.035)});
    }
   }
  }
  const d=source(state?.dealer??2);
  deck.position.set(d.x,.847,d.z);deckTop.position.set(d.x,.864,d.z);
  for(const [i,mesh] of cards.entries()){
   const item=animations[i];
   if(!item){mesh.visible=false;continue;}
   const card=state?.revealed?.[item.seat]?.[item.index]??(item.seat===seat?view.cards[item.index]:null);
   mesh.material.userData.front=texture(card);
  }
 }
 function update(dt){
  if(!group.visible||!view)return;
  time+=dt;
  const dealer=view.state?.dealer??2,origin=source(dealer);
  let deliver=null;
  for(const [i,event] of animations.entries()){
   const {seat,index,start}=event,mesh=cards[i],target=layout(seat,index);
   const p=THREE.MathUtils.clamp((time-start)/.30,0,1),t=p*p*(3-2*p);
   mesh.visible=time>=start;
   if(!mesh.visible)continue;
   mesh.position.set(THREE.MathUtils.lerp(origin.x,target.x,t),.844+Math.sin(p*Math.PI)*.093+index*.0005,THREE.MathUtils.lerp(origin.z,target.z,t));
   mesh.rotation.set(-Math.PI/2,THREE.MathUtils.lerp(chairs[dealer].heading,target.yaw,t),.48*Math.sin(p*Math.PI));
   const face=p>.78?mesh.material.userData.front:back;
   if(face && mesh.material.map!==face)mesh.material.map=face;
   if(p>0&&p<1)deliver={target,p};
  }
  for(const [i,rig] of rigs.entries()){
   if(!rig?.root.visible)continue;
   const seated=chairs[i];
   let reach=null;
   if(i===dealer&&deliver){
    const dx=deliver.target.x-seated.x,dz=deliver.target.z-seated.z,ang=seated.heading;
    reach={weight:Math.sin(deliver.p*Math.PI)*.84,right:THREE.MathUtils.clamp(dx*Math.cos(ang)-dz*Math.sin(ang),-.29,.26),forward:THREE.MathUtils.clamp(dx*Math.sin(ang)+dz*Math.cos(ang),.48,.76)};
   }
   const seat=reachBySeat[i];seat.lean=.12+(reach?.weight??0)*.20;seat.reach=reach;
   rig.update(dt,0,0,{mode:'sit',headYaw:i===view.state?.turn?0:.07,seat});
  }
 }
 function cameraPoint(camera){
  // Looking past the side of the table keeps the players and the felt in shot.
  const eye=root.localToWorld(new THREE.Vector3(table.x-2.24,2.22,table.z+2.13));
  const target=root.localToWorld(new THREE.Vector3(table.x,.67,table.z-.07));
  camera.position.copy(eye);camera.lookAt(target);
 }
 return{preview,sync,update,camera:cameraPoint,status:()=>({people:rigs.filter(r=>r?.root.visible).length,cards:cards.filter(c=>c.visible).length,time}),reset(){view=null;group.visible=false;},active:()=>group.visible};
}
