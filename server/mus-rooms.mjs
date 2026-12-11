import {createMus,MUS_FORMATS,musOptions} from '../src/mus.mjs';
import {randomUUID} from 'node:crypto';

const bots=['Bruno','Pilar','Mateo','Inés'];
function sendStates(room,send){
 const table=room.mus;
 for(const [seat,peer] of table.players){
  send(peer,{type:'mus-state',id:table.id,revision:table.revision,seat,host:peer===table.host,
   ...table.options,
   occupants:table.seats.map(s=>{
    const occupant=table.players.get(s),look=occupant?.state;
    return {seat:s,peerId:occupant?.id??null,name:occupant?.name??bots[s],look:look?.look,winter:look?.winter};
   }),
   state:table.game?.state??null,cards:table.game?.cards(seat)??[],
   actions:table.game?.state.turn===seat?table.game.actions():[]});
 }
}
function sync(room,send){
 const table=room.mus;clearTimeout(table.timer);table.revision++;sendStates(room,send);
 const game=table.game,turn=game?.state.turn;
 if(turn==null||table.players.has(turn))return;
 table.timer=setTimeout(()=>{
  if(room.mus!==table||table.game!==game||table.players.has(game.state.turn))return;
  game.bot();sync(room,send);
 },550);
 table.timer.unref();
}
export function leaveMus(room,peer,send){
 const table=room.mus;if(!table)return;
 const seat=Array.from(table.players).find(([,p])=>p===peer)?.[0];
 if(seat===undefined)return;
 table.players.delete(seat);peer.musSeated=false;
 if(table.players.size===0){clearTimeout(table.timer);room.mus=null;return;}
 if(table.host===peer)table.host=table.players.values().next().value;
 sync(room,send);
}
export function handleMus(room,peer,data,send,error){
 let table=room.mus;
 if(data.type==='mus-leave'){leaveMus(room,peer,send);return;}
 if(data.type==='mus-join'){
  if(!table){
   const options=musOptions(data);
   table=room.mus={id:randomUUID(),options,host:peer,seats:MUS_FORMATS[options.format],players:new Map(),revision:0,game:null,timer:null};
  }
  if([...table.players.values()].includes(peer)){sendStates(room,send);return;}
  if(table.game&&table.game.state.phase!=='end'){error(peer,'La partida de mus ya ha empezado. Podrás sentarte en la siguiente.');return;}
  const free=table.seats.filter(s=>!table.players.has(s));
  const hostSeat=Array.from(table.players).find(([,who])=>who===table.host)?.[0];
  const partner=data.side==='partner';
  const preferred=table.options.format==='teams'&&hostSeat!==undefined?free.find(s=>(s%2===hostSeat%2)===partner):undefined;
  const seat=preferred??free[0];
  if(seat===undefined){error(peer,'La mesa de mus está llena.');return;}
  peer.musSeated=true;table.players.set(seat,peer);sync(room,send);return;
 }
 if(!table||data.id!==table.id||data.revision!==table.revision)return;
 const seat=Array.from(table.players).find(([,p])=>p===peer)?.[0];
 if(seat===undefined)return;
 if(data.type==='mus-start'){
  if(peer!==table.host||table.game&&table.game.state.phase!=='end')return;
  if(table.options.format==='duel'&&table.players.size<2){error(peer,'Para el duelo en sala hacen falta dos personas.');return;}
  const names=bots.map((name,i)=>table.players.get(i)?.name??name);
  table.game=createMus({...table.options,names});table.game.state.matchId=randomUUID();sync(room,send);
 }else if(data.type==='mus-next'&&['summary','game-end'].includes(table.game?.state.phase)){
  table.game.newHand();sync(room,send);
 }else if(data.type==='mus-act'&&table.game?.state.turn===seat&&typeof data.action==='string'){
  const selection=Array.isArray(data.selection)?data.selection.slice(0,4):[];
  if(table.game.act(data.action,selection,data.amount))sync(room,send);
  else error(peer,'La jugada ya no está disponible o falta completar la elección.');
 }
}
