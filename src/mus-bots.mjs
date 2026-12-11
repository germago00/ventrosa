import {freshDeck,cardKey,handValues,handKey,compareHands} from './mus-rules.mjs';

const levels={
 easy:{trials:20,noise:.37,bluff:.06,keep:.18,mus:.52},
 normal:{trials:44,noise:.17,bluff:.08,keep:.14,mus:.62},
 hard:{trials:84,noise:.065,bluff:.13,keep:.11,mus:.68}
};
const clamp=n=>Math.max(0,Math.min(1,n));
function sample(pool,n,rng){
 const out=pool.slice();
 for(let i=0;i<n;i++){
  const j=i+Math.floor(rng()*(out.length-i));
  [out[i],out[j]]=[out[j],out[i]];
 }
 return out.slice(0,n);
}
function merit(summary){
 const {values,pairs,total,royal}=summary;
 const large=(values[0]/12)**3*.29+(values[1]/12)**3*.26+values[2]/65;
 const small=((13-values[3])/12)**3*.29+((13-values[2])/12)**3*.26+(13-values[1])/65;
 const score=royal?.56:total===31?.51:total===32?.35:total>=31?.21:total===30?.24:total===29?.16:.016*Math.max(0,total-18);
 return Math.max(large,small)+Math.min(large,small)*.28+score+(pairs[0]??0)*.20+(pairs[1]??0)*.009;
}
// Each policy receives only its own four cards, table actions and public calls.
export function chooseMusMove({state,hand,actions,order,team,rules,rng}){
 const {phase,lance,turn,difficulty,scores,target,stake}=state;
 const level=levels[difficulty],mine=team(turn),rival=1-mine,s=handValues(hand,rules);
 if(phase==='declare')return {action:handKey(s,lance).length?'have':'none'};
 const known=new Set(hand.map(cardKey)),pool=freshDeck().filter(c=>!known.has(cardKey(c)));
 if(phase==='vote'||phase==='discard'){
  const value=merit(s),trials=level.trials>>1;
  let discard=[0],gain=-Infinity;
  for(let mask=1;mask<16;mask++){
   const indices=[0,1,2,3].filter(i=>mask&(1<<i));
   const kept=hand.filter((_,i)=>!(mask&(1<<i)));
   let mean=0;
   for(let i=0;i<trials;i++)mean+=merit(handValues([...kept,...sample(pool,indices.length,rng)],rules));
   const change=mean/trials-value-(phase==='vote'?indices.length*.012:0);
   if(change>gain){discard=indices;gain=change;}
  }
  if(phase==='discard')return {action:'discard',selection:discard};
  const pressure=target-Math.max(...scores)<=5?.14:0,tempo=Math.min(.18,state.cycle*.036);
  const cut=(s.royal||value>1.16||state.cycle>=8||value+pressure+tempo+(rng()-.5)*level.noise>level.mus&&gain<level.keep);
  return {action:cut?'cut':'mus'};
 }
 let tried=0,wins=0;
 const others=order.filter(p=>p!==turn),decl=state.declarations;
 const knownKey=handKey(s,lance);
 for(let i=0;i<level.trials*20&&tried<level.trials;i++){
  const cards=sample(pool,others.length*4,rng);
  const candidates=others.map((p,j)=>handValues(cards.slice(j*4,j*4+4),rules));
  const matches=(p,index)=>['pairs','game'].every(kind=>{
   const call=decl[kind][p];return typeof call!=='boolean'||Boolean(handKey(candidates[index],kind).length)===call;
  });
  if(!others.every(matches))continue;
  let best=[],victor=order[0];
  for(const p of order){
   const key=p===turn?knownKey:handKey(candidates[others.indexOf(p)],lance);
   if(compareHands(key,best)>0){best=key;victor=p;}
  }
  tried++;wins+=Number(team(victor)===mine);
 }
 const probability=clamp((wins+2.5)/(tried+5)+(rng()-.5)*level.noise);
 const remaining=target-scores[mine],opponent=target-scores[rival];
 const prior=state.calls.filter(c=>c.lance===lance&&c.seat!==turn).slice(-5);
 const opposing=prior.filter(c=>team(c.seat)!==mine);
 const teammate=prior.some(c=>team(c.seat)===mine&&c.action.startsWith('bet'));
 const confidence=clamp(probability+(teammate?.07:0)-opposing.filter(c=>c.action.startsWith('bet')).length*.09);
 if(phase==='wager'){
  if(confidence>.96&&(remaining<=6||opponent<=5)&&rng()<.35)return {action:'ordago'};
  if(confidence>.85&&difficulty!=='easy'&&remaining>=4)return {action:'bet5'};
  const bluff=rng()<level.bluff&&opponent>4&&remaining>3;
  return {action:confidence>.66||bluff?'bet2':'pass'};
 }
 const priorLoss=Math.min(stake.previous||1,opponent),offerLoss=Math.min(stake.amount,opponent),offerWin=Math.min(stake.amount,remaining);
 if(stake.all)return {action:actions.includes('accept')&&confidence>(opponent<=priorLoss?.47:difficulty==='hard'?.78:.80)?'accept':'decline'};
 if(difficulty==='hard'&&confidence>.93&&stake.amount<Math.max(5,remaining)&&actions.includes('bet2'))return {action:'bet2'};
 const needed=Math.max(.31,(offerLoss-priorLoss)/(offerLoss+offerWin)+.075);
 return {action:confidence>needed?'accept':'decline'};
}
