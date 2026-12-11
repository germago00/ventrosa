import test from 'node:test';
import assert from 'node:assert/strict';
import {createMus,evaluateHand} from '../src/mus.mjs';
import {cardKey,compareHands,freshDeck} from '../src/mus-rules.mjs';

const suits=['oros','copas','espadas','bastos'];
const sample=(ranks,offset=0)=>ranks.map((rank,i)=>({rank,suit:suits[(i+offset)%4]}));
const rngFrom=(seed)=>()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
// Assign exactly these distinct physical cards to the first deal through Fisher–Yates.
function fixture(ranks,options={}){
 const seats=ranks.length===2?[0,2]:[0,1,2,3],used=new Set();
 const hands=ranks.map(row=>row.map(rank=>{
  const card=suits.map(suit=>({rank,suit})).find(c=>!used.has(cardKey(c)));
  assert.ok(card,'fixture cannot deal the same card twice');used.add(cardKey(card));return card;
 }));
 const tail=Array.from({length:4},(_,i)=>hands.map(h=>h[i])).flat().map(cardKey);
 const goal=freshDeck().map(cardKey).filter(c=>!used.has(c)).concat(tail.reverse());
 const original=freshDeck().map(cardKey),draws=[];
 for(let i=original.length-1;i>0;i--){
  const j=original.indexOf(goal[i]);assert.ok(j<=i);
  draws.push((j+.2)/(i+1));[original[j],original[i]]=[original[i],original[j]];
 }
 const spare=rngFrom(173);
 const game=createMus({mus:'none',format:seats.length===2?'duel':'teams',rng:()=>draws.shift()??spare(),...options});
 for(let i=0;i<seats.length;i++)assert.deepEqual(game.cards(seats[i]),hands[i]);
 return game;
}
function advance(game,callback=()=>null){
 let guard=0;
 while(game.state.turn!==null){
  assert.ok(++guard<100,'hand terminates');
  const {phase,lance,turn,rules}=game.state;
  const chosen=callback(game.state);
  const move=chosen??(phase==='wager'?'pass':phase==='vote'?'cut':phase==='respond'?'decline':
   evaluateHand(game.cards(turn),lance,rules).length?'have':'none');
  const [action,selection,amount]=Array.isArray(move)?move:[move];
  assert.ok(game.act(action,selection,amount),phase+' '+action);
 }
}
const result=(g,lance)=>g.state.results.find(r=>r.lance===lance);

test('Grande and Chica compare rank by rank, with no advantage from the suit',()=>{
 const higher=sample([12,4,4,1]),lower=sample([11,11,11,11]);
 assert.equal(compareHands(evaluateHand(higher,'large'),evaluateHand(lower,'large')),1);
 assert.equal(compareHands(evaluateHand(higher,'small'),evaluateHand(lower,'small')),1);
 assert.equal(compareHands(evaluateHand(sample([12,11,7,5]),'large'),evaluateHand(sample([12,11,7,4]),'large')),1);
 assert.equal(compareHands(evaluateHand(sample([1,4,5,7]),'small'),evaluateHand(sample([1,4,5,6]),'small')),-1);
 assert.deepEqual(evaluateHand(higher,'large'),evaluateHand(sample([12,4,4,1],1),'large'));
});
test('both rank systems, duples and singles, every Juego, and 31 real',()=>{
 const cards=sample([12,3,2,1]);
 assert.deepEqual(evaluateHand(cards,'pairs','espana'),[3,12,1]);
 assert.deepEqual(evaluateHand(cards,'pairs','mundial'),[]);
 assert.deepEqual(evaluateHand(cards,'point','espana'),[22]);
 assert.deepEqual(evaluateHand(cards,'point','mundial'),[16]);
 assert.deepEqual(evaluateHand(sample([10,10,10,10]),'pairs'),[3,10,10]);
 assert.deepEqual(evaluateHand(sample([10,10,7,7]),'pairs'),[3,10,7]);
 assert.deepEqual(evaluateHand(sample([10,10,10,1]),'pairs'),[2,10]);
 assert.deepEqual(evaluateHand(sample([10,10,12,7]),'pairs'),[1,10]);
 const order=[[10,10,10,3],[10,10,7,7],[10,10,10,5],[10,10,10,6],[10,10,10,7],[10,10,10,10],[10,10,6,6],[10,10,6,5]];
 assert.deepEqual(order.map(r=>evaluateHand(sample(r),'game','mundial')[0]),[1,2,3,4,5,6,7,8]);
 assert.deepEqual(evaluateHand(sample([7,7,7,12]),'game','mundial'),[9]);
 assert.deepEqual(evaluateHand(sample([7,7,7,12]),'game','espana'),[8]);
 assert.deepEqual(evaluateHand(sample([7,7,7,3]),'game','espana'),[8]);
});
test('one pair keeps Grande if their partner outranks the bidder and the rival',()=>{
 const g=fixture([[12,4,5,6],[11,11,7,6],[12,12,7,4],[12,10,6,1]]);
 assert.ok(g.act('bet2'));assert.equal(g.state.turn,1);assert.ok(g.act('accept'));
 assert.deepEqual(g.state.scores,[0,0]);assert.equal(g.state.revealed,null);
 advance(g);const line=result(g,'large');
 assert.deepEqual([line.winner,line.victor,line.bid,line.paid],[0,2,2,2]);
});
test('Grande in paso recognizes a lexicographic winner even though a rival has higher sum',()=>{
 const g=fixture([[12,4,4,1],[11,11,11,11]]);
 advance(g);
 assert.deepEqual([result(g,'large').victor,result(g,'large').paid],[0,1]);
});
test('the first tie goes to mano, and rotates on the next hand',()=>{
 const g=fixture([[3,11,7,1],[12,11,7,2]]);
 advance(g);
 assert.deepEqual(result(g,'large').tied,[0,2]);assert.equal(result(g,'large').victor,0);
 assert.ok(g.newHand());assert.equal(g.state.turn,2);assert.equal(g.state.dealer,0);
});
test('Grande refused: the better hand remains visible in the audited result',()=>{
 const g=fixture([[11,11,7,1],[12,4,5,6]]);
 assert.ok(g.act('bet2'));assert.ok(g.act('decline'));assert.deepEqual(g.state.scores,[1,0]);
 advance(g);
 const {winner,victor,bid,base,leave,paid,method}=result(g,'large');
 assert.deepEqual([winner,victor,bid,base,leave,paid,method],[0,2,0,0,1,1,'declined']);
});
test('normal Pares declarations, rejected Pares and both partners’ intrinsic points',()=>{
 const g=fixture([[1,2,7,5],[11,11,6,4],[10,10,10,4],[7,7,5,6]]);
 let declined=false;
 advance(g,({phase,lance,turn})=>{
  if(phase==='declare'&&lance==='pairs'&&turn===0)assert.equal(g.act('none'),false);
  if(lance==='pairs'&&phase==='wager'&&turn===0&&!declined){declined=true;return 'bet2';}
 });
 const line=result(g,'pairs');
 assert.deepEqual([line.winner,line.leave,line.base,line.paid],[0,0,3,3]);
 const classic=fixture([[1,2,7,5],[11,11,6,4],[10,10,10,4],[7,7,5,6]],{rules:'clasico'});
 advance(classic,({lance,phase,turn})=>lance==='pairs'&&phase==='wager'&&turn===0?'bet2':null);
 assert.deepEqual([result(classic,'pairs').leave,result(classic,'pairs').paid],[1,4]);
});
test('Punto is separate and counts its own point in Spain when accepted or refused',()=>{
 for(const rule of ['espana','mundial','clasico'])for(const response of ['accept','decline']){
  const g=fixture([[12,7,6,5],[11,6,5,4]],{rules:rule});
  advance(g,({phase,lance,turn})=>lance==='point'?(phase==='respond'?response:turn===0?'bet2':null):null);
  const expected=response==='accept'?3:rule==='espana'?1:rule==='clasico'?2:1;
  assert.equal(result(g,'point').paid,expected);
 }
});
test('a refused raise pays the prior stake immediately, and can finish before pending lances',()=>{
 const g=fixture([[12,7,6,5],[11,6,5,4]],{gamesToWin:2});
 g.state.scores[1]=38;
 g.act('bet2');g.act('bet5');g.act('decline');
 assert.equal(g.state.phase,'game-end');assert.equal(g.state.scores[1],40);
 assert.equal(result(g,'large').leave,2);assert.deepEqual(g.state.games,[0,1]);
 assert.ok(g.newHand());assert.deepEqual(g.state.scores,[0,0]);assert.deepEqual(g.state.games,[0,1]);
});
test('finite high envites wait for the tally; an accepted Órdago supersedes them',()=>{
 const g=fixture([[12,7,6,5],[11,6,5,4]],{gamesToWin:2});
 assert.equal(g.act('bet',[],0),false);
 assert.ok(g.act('bet',[],70));assert.ok(g.act('accept'));
 assert.deepEqual(g.state.scores,[0,0]);assert.equal(g.state.lance,'small');
 assert.ok(g.act('ordago'));assert.ok(g.act('accept'));
 assert.equal(g.state.phase,'game-end');
 assert.equal(result(g,'large').cancelled,true);
 assert.equal(result(g,'small').method,'ordago');
 assert.equal(g.state.winner,null);
});
test('accepting on one’s own behalf lets the partner raise, or retain the accepted wager',()=>{
 for(const nextMove of ['decline','bet2']){
  const g=fixture([[12,4,5,6],[11,11,7,6],[12,12,7,4],[12,10,6,1]]);
  assert.ok(g.act('bet2'));assert.ok(g.act('accept-own'));assert.equal(g.state.turn,3);
  assert.ok(g.act(nextMove));if(nextMove==='bet2'){assert.equal(g.state.turn,0);assert.ok(g.act('accept'));}
  advance(g);
  assert.equal(result(g,'large').paid,nextMove==='bet2'?4:2);
 }
});
test('no restrictions on repeat human mus after all agree, no duplicated live cards when recycling',()=>{
 for(const rules of ['espana','mundial','clasico']){
  const g=createMus({rules,rng:rngFrom(13)});
  for(let n=0;n<12;n++){
   assert.equal(g.state.phase,'vote');for(let i=0;i<4;i++)assert.ok(g.act('mus'));
   assert.equal(g.state.phase,'discard');assert.equal(g.act('discard',[]),false);
   for(let i=0;i<4;i++)assert.ok(g.act('discard',[0,1,2,3]));
   const cards=g.state.seats.flatMap(p=>g.cards(p));assert.equal(new Set(cards.map(cardKey)).size,16);
   assert.equal(g.state.deal.length,16);
  }
  g.act('mus');const cutter=g.state.turn;assert.ok(g.act('cut'));
  assert.equal(g.state.lance,'large');assert.equal(g.state.mano,rules==='espana'?cutter:0);
 }
});
test('deterministic full bot matches finish in both formats and both mus modes',()=>{
 for(const rules of ['espana','mundial','clasico'])for(const format of ['teams','duel'])for(const mus of ['vote','none']){
  const g=createMus({rules,format,mus,difficulty:'hard',target:30,gamesToWin:2,rng:rngFrom(28),botRng:rngFrom(46)});
  for(let h=0;h<50&&g.state.phase!=='end';h++){
   let moves=0;while(g.state.turn!==null){assert.ok(++moves<200);assert.ok(g.bot());}
   assert.ok(g.state.revealed);assert.ok(g.state.scores.every(n=>n>=0&&n<=30));
   for(const line of g.state.results)assert.ok((line.paid??0)<=line.points);
   if(g.state.phase!=='end')assert.ok(g.newHand());
  }
  assert.equal(g.state.phase,'end');assert.equal(g.state.games[g.state.winner],2);
 }
});
