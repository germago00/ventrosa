import {MUS_FORMATS,LANCES,musOptions,ruleSet,freshDeck,shuffle,handValues,handKey,compareHands,describeHand} from './mus-rules.mjs';
import {chooseMusMove} from './mus-bots.mjs';

export {MUS_FORMATS,LANCES,MUS_RULES,musOptions,evaluateHand} from './mus-rules.mjs';
export const MUS_NAMES=['Tú','Pilar','Mateo','Inés'];
const stages=['large','small','pairs','game'];
const declares=lance=>lance==='pairs'||lance==='game';
const handsPerDeal=4;

export function createMus(config={}){
 const options=musOptions(config),{format,difficulty,rules:ruleId,mus,target,gamesToWin}=options;
 const rules=ruleSet(ruleId),rng=config.rng??Math.random,botRng=config.botRng??Math.random;
 const seats=MUS_FORMATS[format],team=seat=>seats.length===2?Number(seat!==0):seat%2;
 const name=seat=>config.names?.[seat]??MUS_NAMES[seat];
 const scores=[0,0],games=[0,0],history=[];
 const state={...options,seats,scores,games,phase:'',handNo:0,turn:null,mano:seats[0],cycle:0,history,results:[],winner:null,gameWinner:null,matchId:null};
 const orderFrom=seat=>{const start=seats.indexOf(seat);return seats.map((_,i)=>seats[(start+i)%seats.length]);};
 const order=()=>orderFrom(state.mano);
 const firstCutter=rules.firstCutter&&mus==='vote'&&format==='teams';
 let stock=[],discard=[],replacements=[],hands=[],turns=[],turnIndex=0,eligible=[],lanceIndex=0,stake=null,results=[],firstDeal=true;
 let responseAccepted=false,calc=[];

 function log(message){history.push(message);if(history.length>100)history.shift();}
 function draw(){
  if(!stock.length){stock=shuffle(discard,rng);discard=[];}
  return stock.pop();
 }
 function queue(players){turns=players;turnIndex=0;state.turn=players[0]??null;}
 function next(){state.turn=turns[++turnIndex]??null;return state.turn!==null;}
 function newHand(){
  if(state.handNo&&state.phase!=='summary'&&state.phase!=='game-end')return false;
  if(state.phase==='game-end'){scores.fill(0);state.gameWinner=null;}
  const index=seats.indexOf(state.mano);
  state.mano=seats[state.handNo?(index+1)%seats.length:0];
  state.dealer=seats[(seats.indexOf(state.mano)+seats.length-1)%seats.length];
  state.handNo++;
  stock=shuffle(freshDeck(),rng);discard=[];replacements=[];hands=[[],[],[],[]];
  const dealOrder=order();
  state.deal=Array.from({length:handsPerDeal},(_,i)=>dealOrder.map(p=>{hands[p].push(draw());return {seat:p,index:i};})).flat();
  state.cycle=0;state.declarations={pairs:{},game:{}};state.calls=[];state.phase='vote';state.lance=null;state.stake=null;state.results=[];state.revealed=null;
  log('Mano '+state.handNo+' · reparte '+name(state.dealer)+'.');
  if(mus==='none')startLances();else queue(order());
  return true;
 }
 function bestSeat(players){
  let victor=null,best=[];
  for(const seat of players){
   const key=handKey(calc[seat],state.lance);
   if(victor===null||compareHands(key,best)>0){victor=seat;best=key;}
  }
  return victor;
 }
 function stage(index){
  if(index>=stages.length){settle();return;}
  lanceIndex=index;state.lance=stages[index];stake=null;state.stake=null;
  if(declares(state.lance)){state.phase='declare';queue(order());return;}
  beginWager();
 }
 function beginWager(){
  if(state.lance==='game'&&!order().some(seat=>state.declarations.game[seat]))state.lance='point';
  const lance=state.lance;
  eligible=order().filter(seat=>!declares(lance)||state.declarations[lance][seat]);
  if(!eligible.length){finishLance('none');return;}
  if(eligible.every(seat=>team(seat)===team(eligible[0]))){finishLance('uncontested');return;}
  state.phase='wager';queue(eligible);log(LANCES[lance]+'.');
 }
 function startLances(){
  calc=hands.map(h=>h.length?handValues(h,rules):null);
  results=[];stage(0);
 }
 function declaration(seat){return handKey(calc[seat],state.lance).length?'have':'none';}
 function intrinsic(lance,method,winner){
  if(lance==='pairs'||lance==='game')return eligible.reduce((n,seat)=>{
   if(team(seat)!==winner)return n;
   return n+(lance==='pairs'?calc[seat].pairs[0]:calc[seat].total===31?3:2);
  },0);
  if(lance==='point')return Number(method==='passed'||(method==='accepted'?rules.pointOnAcceptance:rules.pointOnRefusal));
  return Number(method==='passed');
 }
 function outcome(method){
  const lance=state.lance,victor=bestSeat(eligible);
  const contenders=eligible.map(seat=>({seat,description:describeHand(calc[seat],lance)}));
  if(victor===null)return {lance,method,winner:null,victor:null,points:0,contenders,leave:0,bid:0,base:0};
  const tied=eligible.filter(seat=>compareHands(handKey(calc[victor],lance),handKey(calc[seat],lance))===0);
  const declined=method==='declined',ordago=method==='ordago',winner=declined?stake.team:team(victor);
  const firstRefusal=lance==='large'||lance==='small'||rules.leave?1:0;
  const leave=declined?(stake.previous||firstRefusal):0;
  const bid=method==='accepted'?stake.amount:0;
  const base=ordago?0:intrinsic(lance,method,winner);
  return {lance,winner,victor,tied,contenders,method,bid,base,leave,points:leave+bid+base,offeredBy:stake?.seat??null};
 }
 function finishLance(method){
  const line=outcome(method);results.push(line);
  if(line.leave){
   award(line,line.leave,'leave');
   log(LANCES[line.lance]+' · '+name(line.offeredBy)+' cobra '+line.paid+' de negada.');
   if(state.gameWinner!==null){
    for(const pending of results){if(pending.bid||pending.base)pending.cancelled=true;}
    reveal();return;
   }
  }
  stage(lanceIndex+1);
 }
 function award(line,points,when){
  if(!points||state.gameWinner!==null)return;
  const {winner}=line,credited=Math.min(target-scores[winner],points);
  scores[winner]+=credited;line.paid=(line.paid??0)+credited;line[when+'Paid']=credited;
  if(scores[winner]===target){
   state.gameWinner=winner;games[winner]++;
   if(games[winner]===gamesToWin)state.winner=winner;
  }
 }
 function reveal(){
  state.results=results;state.revealed=hands.map(h=>h.slice());state.stake=null;state.turn=null;
  state.phase=state.winner!==null?'end':state.gameWinner!==null?'game-end':'summary';
 }
 function settle(ordago=false){
  if(ordago){
   const line=outcome('ordago');for(const prior of results){if(prior.bid||prior.base)prior.cancelled=true;}
   line.points=target-scores[line.winner];results.push(line);award(line,line.points,'ordago');
  }else{
   for(const line of results){
    if(state.gameWinner!==null){if(line.bid||line.base)line.cancelled=true;continue;}
    award(line,line.bid+line.base,'showdown');
   }
  }
  reveal();
 }
 function call(seat,action,amount){
  state.calls.push({seat,action,amount,lance:state.lance});
 }
 function offer(seat,amount,all=false){
  const previous=stake?.amount??0;stake={team:team(seat),seat,amount:all?previous:previous+amount,previous,all};
  responseAccepted=false;state.stake=stake;state.phase='respond';
  queue(eligible.filter(s=>team(s)!==stake.team));
  log(name(seat)+(all?' · Órdago.':' · '+(previous?'Sube a ':'Envida ')+stake.amount+'.'));
 }
 function canAcceptOrdago(){
  if(ruleId!=='espana'||!stake?.all||team(eligible[0])===team(state.turn))return true;
  if(!declares(state.lance))return true;
  const companions=eligible.filter(s=>s!==state.turn&&team(s)===team(state.turn));
  if(state.lance==='game')return calc[state.turn].total!==33;
  return companions.length>0||compareHands(calc[state.turn].pairs,[1,1])!==0;
 }
 function betActions(){const remaining=999-(stake?.amount??0);return [...(remaining>=2?['bet2']:[]),...(remaining>=5?['bet5']:[]),...(remaining>=2?['bet']:[])];}
 function actions(){
  switch(state.phase){
   case 'vote':return ['mus','cut'];
   case 'discard':return ['discard'];
   case 'declare':return ['have','none'];
   case 'wager':return ['pass','bet2','bet5','bet','ordago'];
   case 'respond':return [
    ...(canAcceptOrdago()?['accept']:[]),
    ...(canAcceptOrdago()&&turnIndex<turns.length-1&&!responseAccepted?['accept-own']:[]),
    'decline',...(!stake.all?[...betActions(),'ordago']:[])
   ];
   default:return [];
  }
 }
 function act(action,selected=[],amount){
  const seat=state.turn;if(seat===null||!actions().includes(action))return false;
  if(state.phase==='declare'&&action!==declaration(seat))return false;
  if(action==='bet'&&(!Number.isSafeInteger(amount)||amount<2||amount>999||(stake?.amount??0)+amount>999))return false;
  if((action==='bet2'||action==='bet5')&&(stake?.amount??0)+Number(action.at(-1))>999)return false;
  switch(action){
   case 'have':case 'none':
    state.declarations[state.lance][seat]=action==='have';
    log(name(seat)+' · '+LANCES[state.lance]+(action==='have'?' sí.':' no.'));
    if(!next())beginWager();break;
   case 'mus':
    log(name(seat)+' · Mus.');
    if(!next()){
     state.phase='discard';replacements=[];
     queue(rules.dealerDiscardsFirst?orderFrom(state.dealer).slice(0,1).concat(order().filter(p=>p!==state.dealer).reverse()):order());
    }break;
   case 'cut':
    log(name(seat)+' · Corta el mus.');
    if(firstDeal&&firstCutter)state.mano=seat;
    firstDeal=false;startLances();break;
   case 'discard':{
    const indexes=Array.isArray(selected)?[...new Set(selected.filter(i=>Number.isInteger(i)&&i>=0&&i<handsPerDeal))].sort():[];
    if(!indexes.length)return false;
    for(const i of indexes){discard.push(hands[seat][i]);hands[seat][i]=null;replacements.push({seat,index:i});}
    log(name(seat)+' · '+indexes.length+(indexes.length===1?' carta al descarte.':' cartas al descarte.'));
    if(!next()){
     const dealOrder=orderFrom(seats[(seats.indexOf(state.dealer)+1)%seats.length]);
     replacements.sort((a,b)=>dealOrder.indexOf(a.seat)-dealOrder.indexOf(b.seat)||a.index-b.index);
     for(const {seat,index} of replacements)hands[seat][index]=draw();
     state.deal=replacements;state.phase='vote';state.cycle++;queue(order());
    }break;
   }
   case 'pass':call(seat,action);log(name(seat)+' · Paso.');if(!next())finishLance('passed');break;
   case 'bet2':case 'bet5':case 'bet':{
    const count=action==='bet'?amount:Number(action.at(-1));call(seat,action,count);offer(seat,count);break;
   }
   case 'ordago':call(seat,action);offer(seat,0,true);break;
   case 'accept-own':
    call(seat,action);log(name(seat)+' · Quiero por mi parte.');responseAccepted=true;state.stake={...stake,accepted:true};next();break;
   case 'accept':
    call(seat,action);log(name(seat)+' · Queremos.');if(stake.all)settle(true);else finishLance('accepted');break;
   case 'decline':
    call(seat,action);log(name(seat)+(responseAccepted?' · Sin subir.':' · No quiero.'));
    if(!next()){
     if(!responseAccepted)finishLance('declined');
     else if(stake.all)settle(true);
     else finishLance('accepted');
    }break;
  }
  return true;
 }
 function bot(){
  if(state.turn===null)return false;
  const move=chooseMusMove({state,hand:hands[state.turn].slice(),actions:actions(),order:order(),team,rules,rng:botRng});
  return act(move.action,move.selection);
 }
 newHand();
 return {state,act,actions,bot,newHand,cards:(seat=0)=>hands[seat]?.slice()??[]};
}
