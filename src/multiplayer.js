import * as THREE from 'three';
import {createAvatar} from './avatar.js';
import {playerAppearance} from './player-appearance.js';
import {ROOM_PROTOCOL,ROOM_CODE} from './room-protocol.mjs';

function endpoint(value){
 const parsed=new URL(value.trim());
 if(parsed.protocol==='https:')parsed.protocol='wss:';
 if(parsed.protocol==='http:')parsed.protocol='ws:';
 if(!['wss:','ws:'].includes(parsed.protocol)||parsed.username||parsed.password)throw new Error('Dirección de servidor no válida.');
 if(location.protocol==='https:'&&parsed.protocol!=='wss:')throw new Error('Desde GitHub Pages usa la dirección HTTPS del túnel.');
 if(parsed.pathname==='/')parsed.pathname='/rooms';
 if(parsed.pathname!=='/rooms'||parsed.search||parsed.hash)throw new Error('Pega la dirección del servidor, sin ruta ni parámetros.');
 return parsed.href;
}

function visitor(scene,player){
 const rig=createAvatar({look:player.look,realistic:true,profileForLook:playerAppearance}),canvas=document.createElement('canvas'),ink=canvas.getContext('2d');
 canvas.width=256;canvas.height=58;
 ink.fillStyle='#173b34';ink.fillRect(0,0,256,58);ink.fillStyle='#fff9e6';ink.font='bold 27px system-ui';ink.textAlign='center';ink.textBaseline='middle';ink.fillText(player.name,128,29,235);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const label=new THREE.Sprite(new THREE.SpriteMaterial({map:texture}));label.position.y=2.15;label.scale.set(1.33,.30,1);
 rig.root.position.set(player.x,player.y,player.z);rig.root.rotation.y=player.heading;rig.root.add(label);scene.add(rig.root);
 return{rig,label,texture,player,dispose(){rig.root.removeFromParent();rig.dispose();label.material.dispose();texture.dispose();}};
}

export function createMultiplayer({scene,button,canOpen,onOpen,onClose,onCar,onDisconnect,onMus,onMusError,localState,notify}){
 const dialog=document.createElement('dialog');dialog.id='room-dialog';dialog.setAttribute('aria-labelledby','room-title');
 dialog.innerHTML=`<div class="catalog-heading"><div><div class="eyebrow">PASEO COMPARTIDO · HASTA CUATRO</div><h2 id="room-title">Multijugador</h2></div><button class="close" type="button" data-close aria-label="Cerrar multijugador">×</button></div>
 <div class="catalog-details"><label>Nombre<input data-name maxlength="24" placeholder="Visitante" autocomplete="nickname"></label><label>Dirección del servidor<input data-server type="url" spellcheck="false" placeholder="https://ejemplo.trycloudflare.com"></label>
 <label>Código de sala<input data-code maxlength="6" placeholder="ABC234" spellcheck="false"></label>
 <div class="catalog-map-actions"><button data-create>Crear sala</button><button data-join>Unirse</button><button data-leave hidden>Salir de la sala</button><button data-copy hidden>Copiar invitación</button></div>
 <p data-status role="status">Usad el mismo servidor. La primera persona crea la sala; las demás se unen con el código.</p><input data-invitation hidden readonly aria-label="Enlace de invitación"></div>`;
 document.body.append(dialog);
 const get=selector=>dialog.querySelector(selector);
 const server=get('[data-server]'),code=get('[data-code]'),name=get('[data-name]'),status=get('[data-status]'),create=get('[data-create]'),join=get('[data-join]'),leave=get('[data-leave]'),copy=get('[data-copy]'),invitation=get('[data-invitation]');
 const incoming=new URLSearchParams(location.hash.slice(1));
 server.value=incoming.get('server')??(location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)?location.origin:location.protocol==='file:'?'http://localhost:8787':'');
 code.value=(incoming.get('room')??'').slice(0,6).toUpperCase();
 const peers=new Map();
 let socket=null,id=null,current=null,timeout=0,lastSent=0;
 function send(message){
  if(socket?.readyState!==WebSocket.OPEN||socket.bufferedAmount>4096)return false;
  socket.send(JSON.stringify(message));return true;
 }
 function controls(){
  create.disabled=join.disabled=Boolean(socket);leave.hidden=!socket;copy.hidden=!current||location.protocol==='file:';
  server.readOnly=code.readOnly=name.readOnly=Boolean(socket);button.textContent=current?`Sala ${current.code} · ${current.count}/4`:'Multijugador';
 }
 function disconnected(message){
  clearTimeout(timeout);
  const active=Boolean(current);
  const pending=socket;socket=null;id=null;current=null;
  if(pending&&pending.readyState<WebSocket.CLOSING)pending.close();
  for(const remote of peers.values())remote.dispose();peers.clear();
  if(active)onDisconnect();
  controls();invitation.hidden=true;status.textContent=message;
  if(active&&!dialog.open)notify(message);
 }
 function updateRoom(data){
  const changed=!current||current.count!==data.count;
  current=data;
  if(changed){
   code.value=data.code;controls();
   status.textContent=`Sala ${data.code} · ${data.count} de 4. ${data.count<2?'Esperando a otra persona.':'Ya podéis pasear juntos.'}`;
  }
  const activeIds=new Set();
  for(const player of data.players){
   if(player.id===id)continue;
   activeIds.add(player.id);
   let remote=peers.get(player.id);
   if(!remote){remote=visitor(scene,player);peers.set(player.id,remote);}
   remote.rig.setAppearance(player.look==='woman'?'woman':'man',player.winter===true);
   remote.player=player;
  }
  for(const [key,remote] of peers)if(!activeIds.has(key)){remote.dispose();peers.delete(key);}
  onCar(data.car,id);
 }
 function connect(type){
  if(socket)return;
  const roomCode=code.value.trim().toUpperCase();
  if(type==='join'&&!ROOM_CODE.test(roomCode)){status.textContent='Introduce el código de seis caracteres.';return;}
  let url;
  try{url=endpoint(server.value);}
  catch(error){status.textContent=error instanceof TypeError?'Introduce la dirección del servidor.':error.message;return;}
  let connection;
  try{connection=new WebSocket(url);}
  catch{status.textContent='No se pudo abrir la conexión.';return;}
  socket=connection;controls();status.textContent='Conectando…';
  timeout=setTimeout(()=>{if(socket===connection)disconnected('El servidor no respondió. Comprueba que el servidor y el túnel siguen abiertos.');},10000);
  connection.onopen=()=>{if(socket===connection)send({type,version:ROOM_PROTOCOL,name:name.value,code:roomCode});};
  connection.onmessage=event=>{
   if(socket!==connection)return;
   let data;
   try{data=JSON.parse(event.data);}catch{return;}
   if(data?.type==='joined'&&data.id){clearTimeout(timeout);id=data.id;lastSent=0;}
   if(id&&(data?.type==='snapshot'||data?.type==='joined')&&Array.isArray(data.players)&&data.car&&ROOM_CODE.test(data.code))updateRoom(data);
   if(data?.type==='mus-state'&&id)onMus?.(data);
   if(data?.type==='mus-error'&&id)onMusError?.(data.message);
   if(data?.type==='error'){if(!id)disconnected(data.message);else notify(data.message);}
  };
  connection.onclose=()=>{if(socket===connection)disconnected('Conexión cerrada. Comprueba el servidor y vuelve a entrar con el código.');};
  connection.onerror=()=>{if(socket===connection)disconnected('No se pudo conectar. Revisa la dirección, el servidor y el túnel.');};
 }
 function update(ms,dt){
  if(!id)return;
  if(ms-lastSent>=95){lastSent=ms;const player=localState();if(player)send({type:'state',...player});}
  for(const {rig,label,player} of peers.values()){
   const hidden=current.car.driver===player.id||player.musSeated;
   rig.root.visible=!hidden;if(hidden)continue;
   const delta=rig.root.position.distanceToSquared({x:player.x,y:player.y,z:player.z});
   const weight=delta>64?1:1-Math.exp(-dt*12);
   rig.root.position.x+=(player.x-rig.root.position.x)*weight;rig.root.position.y+=(player.y-rig.root.position.y)*weight;rig.root.position.z+=(player.z-rig.root.position.z)*weight;
   const angle=player.heading-rig.root.rotation.y;rig.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*weight;
   rig.update(dt,player.speed,undefined,{mode:player.mode,grounded:true,pedalPhase:player.phase});
   label.position.y=player.mode==='sit'?1.77:2.13;
  }
 }
 create.onclick=()=>connect('create');join.onclick=()=>connect('join');leave.onclick=()=>disconnected('Has salido de la sala.');
 copy.onclick=async()=>{
  if(!current)return;
  const url=new URL(location.href);url.hash=new URLSearchParams({server:server.value.trim(),room:current.code});
  try{await navigator.clipboard.writeText(url.href);notify('Invitación copiada.');}
  catch{invitation.hidden=false;invitation.value=url.href;invitation.select();}
 };
 get('[data-close]').onclick=()=>dialog.close();
 dialog.addEventListener('cancel',event=>{event.preventDefault();dialog.close();});
 dialog.onclose=onClose;
 button.onclick=()=>{if(canOpen()){onOpen();dialog.showModal();}};
 addEventListener('pagehide',()=>{if(socket)disconnected('Conexión cerrada.');});
 return{isOpen:()=>dialog.open,active:()=>Boolean(id),mus:(type,data)=>send({type:'mus-'+type,...data}),update,take:()=>send({type:'take'}),release:car=>send({type:'release',car})};
}
