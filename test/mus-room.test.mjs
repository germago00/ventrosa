import test from 'node:test';
import assert from 'node:assert/strict';
import {handleMus,leaveMus} from '../server/mus-rooms.mjs';
import {evaluateHand} from '../src/mus.mjs';

test('room keeps the host’s configuration, hides hands and agrees on the result',()=>{
 const room={},a={name:'Ana',id:'a'},b={name:'Berta',id:'b'},latest=new Map(),errors=[];
 const send=(peer,message)=>latest.set(peer,structuredClone(message)),error=(peer,message)=>errors.push([peer.id,message]);
 const action=(peer,type,extra)=>{
  const {id,revision}=latest.get(peer);
  handleMus(room,peer,{type:'mus-'+type,id,revision,...extra},send,error);
 };
 handleMus(room,a,{type:'mus-join',format:'duel',rules:'mundial',mus:'none',target:30,gamesToWin:2},send,error);
 action(a,'start');assert.equal(errors.length,1);
 handleMus(room,b,{type:'mus-join',format:'teams',rules:'espana',mus:'vote',side:'rival'},send,error);
 action(a,'start');
 const ana=latest.get(a),berta=latest.get(b);
 assert.equal(ana.state.phase,'wager');assert.equal(ana.state.lance,'large');
 assert.deepEqual([berta.rules,berta.format,berta.mus,berta.target,berta.gamesToWin],['mundial','duel','none',30,2]);
 assert.equal(ana.occupants.length,2);assert.equal(berta.state.revealed,null);
 assert.notDeepEqual(berta.cards,ana.cards);assert.deepEqual(berta.actions,[]);
 const rev=ana.revision;
 action(b,'act',{action:'bet',amount:12});assert.equal(latest.get(b).revision,rev);
 action(a,'act',{action:'bet',amount:2.5});assert.equal(latest.get(a).revision,rev);
 action(a,'act',{action:'bet',amount:12});
 action(b,'act',{action:'accept'});
 while(latest.get(a).state.turn!==null){
  const turn=latest.get(a).state.turn,p=turn===ana.seat?a:b,v=latest.get(p);
  assert.ok(v.actions.length);
  const move=v.state.phase==='declare'?(evaluateHand(v.cards,v.state.lance,v.rules).length?'have':'none'):'pass';
  action(p,'act',{action:move});
 }
 assert.deepEqual(latest.get(a).state.results,latest.get(b).state.results);
 assert.deepEqual(latest.get(a).state.revealed,latest.get(b).state.revealed);
 leaveMus(room,a,send);assert.equal(latest.get(b).host,true);
 leaveMus(room,b,send);assert.equal(room.mus,null);
});
