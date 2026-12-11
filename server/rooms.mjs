import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep,extname} from 'node:path';
import {randomInt,randomUUID} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {handleMus,leaveMus} from './mus-rooms.mjs';
import {NIVA_HOME,ROOM_PROTOCOL,ROOM_CODE} from '../src/room-protocol.mjs';

const docs=fileURLToPath(new URL('../docs',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.glb':'model/gltf-binary','.txt':'text/plain; charset=utf-8'};
const port=Number(process.env.VENTROSA_PORT||8787),host='127.0.0.1';
const rooms=new Map();
const codeAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const range=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max;
const point=(data)=>data&&range(data.x,-325,425)&&range(data.z,-425,325)&&range(data.heading,-Math.PI,Math.PI);
const send=(peer,data)=>{if(peer.readyState===WebSocket.OPEN&&peer.bufferedAmount<16384)peer.send(JSON.stringify(data));};
const error=(peer,message)=>send(peer,{type:'error',message});
const snapshot=room=>({type:'snapshot',code:room.code,count:room.peers.size,car:room.car,players:[...room.peers].filter(peer=>peer.state).map(peer=>({id:peer.id,name:peer.name,...peer.state,musSeated:!!peer.musSeated}))});
const broadcast=room=>{const message=snapshot(room);for(const peer of room.peers)send(peer,message);};

const http=createServer(async(request,response)=>{
  response.setHeader('X-Content-Type-Options','nosniff');
  if(request.method!=='GET'&&request.method!=='HEAD'){response.writeHead(405).end();return;}
  try{
    const url=new URL(request.url,'http://localhost');
    if(url.pathname==='/health'){response.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({ok:true,protocol:ROOM_PROTOCOL}));return;}
    const route=url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname);
    if(!/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+$/.test(route))throw new Error('Bad path');
    const file=resolve(docs,'.'+route),type=types[extname(file).toLowerCase()];
    if(!type||!file.startsWith(docs+sep))throw new Error('Not public');
    const info=await stat(file);
    if(!info.isFile())throw new Error('Not a file');
    response.writeHead(200,{'Content-Type':type,'Content-Length':info.size,'Cache-Control':'no-cache'});
    if(request.method==='HEAD')response.end();else createReadStream(file).on('error',()=>response.destroy()).pipe(response);
  }catch{response.writeHead(404).end('No encontrado');}
});
const sockets=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false});
http.on('upgrade',(request,socket,head)=>{
  if(request.url!=='/rooms'||sockets.clients.size>=64){socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');return;}
  sockets.handleUpgrade(request,socket,head,peer=>sockets.emit('connection',peer));
});

function enter(peer,message){
  if(message.version!==ROOM_PROTOCOL){error(peer,'Actualiza Ventrosa y el servidor a la misma versión.');return;}
  let room;
  if(message.type==='create'){
    if(rooms.size>=32){error(peer,'El servidor no admite más salas.');return;}
    let code;
    do{code=Array.from({length:6},()=>codeAlphabet[randomInt(codeAlphabet.length)]).join('');}while(rooms.has(code));
    room={code,peers:new Set(),car:{...NIVA_HOME,driver:null}};
    rooms.set(code,room);
  }else if(typeof message.code==='string'&&ROOM_CODE.test(message.code))room=rooms.get(message.code);
  if(!room){error(peer,'No existe esa sala. Revisa el código y el servidor.');return;}
  if(room.peers.size>=4){error(peer,'La sala está llena (4 jugadores).');return;}
  peer.name=typeof message.name==='string'?message.name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24)||'Visitante':'Visitante';
  peer.room=room;room.peers.add(peer);
  send(peer,{...snapshot(room),type:'joined',id:peer.id});
  broadcast(room);
}

sockets.on('connection',peer=>{
  peer.id=randomUUID();peer.isAlive=true;
  let nextState=0,windowStart=Date.now(),messages=0;
  const deadline=setTimeout(()=>{if(!peer.room)peer.close(1008,'Sin sala');},12000);
  peer.on('pong',()=>{peer.isAlive=true;});
  peer.on('error',()=>peer.terminate());
  peer.on('close',()=>{
    clearTimeout(deadline);
    const room=peer.room;if(!room)return;
    room.peers.delete(peer);leaveMus(room,peer,send);
    if(room.car.driver===peer.id)room.car.driver=null;
    if(!room.peers.size)rooms.delete(room.code);else broadcast(room);
  });
  peer.on('message',(bytes,binary)=>{
    const now=Date.now();
    if(now-windowStart>=1000){windowStart=now;messages=0;}
    if(binary||++messages>50){peer.close(1008,'Límite de mensajes');return;}
    let data;
    try{data=JSON.parse(bytes.toString());}catch{return;}
    if(!data||typeof data!=='object')return;
    const room=peer.room;
    if(!room){if(data.type==='create'||data.type==='join')enter(peer,data);return;}
    if(typeof data.type==='string'&&data.type.startsWith('mus-')){handleMus(room,peer,data,send,(who,message)=>send(who,{type:'mus-error',message}));return;}
    if(data.type==='state'&&now>=nextState&&point(data)&&range(data.y,-200,500)){
      nextState=now+45;
      peer.state={x:data.x,y:data.y,z:data.z,heading:data.heading,speed:range(data.speed,0,9)?data.speed:0,mode:['walk','bike','sit'].includes(data.mode)?data.mode:'walk',phase:range(data.phase,0,Math.PI*2)?data.phase:0};
      peer.state.look=data.look==='woman'?'woman':'man';
      peer.state.winter=data.winter===true;
      if(room.car.driver===peer.id&&point(data.car))Object.assign(room.car,{x:data.car.x,z:data.car.z,heading:data.car.heading});
    }else if(data.type==='take'){
      const state=peer.state;
      if(!room.car.driver&&state&&Math.hypot(room.car.x-state.x,room.car.z-state.z)<4){room.car.driver=peer.id;broadcast(room);}
      else if(room.car.driver!==peer.id)error(peer,room.car.driver?'Ya hay alguien conduciendo.':'Acércate primero al Niva.');
    }else if(data.type==='release'&&room.car.driver===peer.id){
      if(point(data.car))Object.assign(room.car,{x:data.car.x,z:data.car.z,heading:data.car.heading});
      room.car.driver=null;broadcast(room);
    }
  });
});
setInterval(()=>{for(const room of rooms.values())broadcast(room);},100).unref();
setInterval(()=>{for(const peer of sockets.clients){if(!peer.isAlive){peer.terminate();continue;}peer.isAlive=false;peer.ping();}},20000).unref();
http.listen(port,host,()=>console.log(`Ventrosa: http://localhost:${port} · salas activas en /rooms`));
