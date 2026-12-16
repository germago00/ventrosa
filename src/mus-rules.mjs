export const LANCES={large:'Grande',small:'Chica',pairs:'Pares',game:'Juego',point:'Punto'};
export const MUS_RULES={
 espana:{label:'España · 8 reyes y 8 ases',eight:true,royal:false,leave:false,pointOnRefusal:true,pointOnAcceptance:true,firstCutter:true,dealerDiscardsFirst:true},
 mundial:{label:'Mundial · 4 reyes y 4 ases',eight:false,royal:true,leave:true,pointOnRefusal:false,pointOnAcceptance:true,firstCutter:false,dealerDiscardsFirst:false},
 clasico:{label:'Clásico · 8 reyes y 8 ases, con deje',eight:true,royal:false,leave:true,pointOnRefusal:true,pointOnAcceptance:true,firstCutter:false,dealerDiscardsFirst:false}
};
export const MUS_FORMATS={teams:[0,1,2,3],duel:[0,2]};
const suits=['oros','copas','espadas','bastos'],ranks=[1,2,3,4,5,6,7,10,11,12];
const gameOrder=[33,34,35,36,37,40,32,31];
const rankLabels={1:'as',10:'sota',11:'caballo',12:'rey'};
export const freshDeck=()=>suits.flatMap(suit=>ranks.map(rank=>({rank,suit})));
export const cardKey=({rank,suit})=>rank+'-'+suit;
export const ruleSet=id=>Object.hasOwn(MUS_RULES,id)?MUS_RULES[id]:MUS_RULES.espana;
export function musOptions(config={}){
 const rules=Object.hasOwn(MUS_RULES,config.rules)?config.rules:'espana';
 const format=Object.hasOwn(MUS_FORMATS,config.format)?config.format:'teams';
 const difficulty=['easy','normal','hard'].includes(config.difficulty)?config.difficulty:'normal';
 return {rules,format,difficulty,mus:config.mus==='none'?'none':'vote',
  target:[25,30,40].includes(config.target)?config.target:40,gamesToWin:[1,2,3,4].includes(config.gamesToWin)?config.gamesToWin:1};
}
export function rankOf(card,rules){
 if(!rules.eight)return card.rank;
 if(card.rank===3)return 12;
 if(card.rank===2)return 1;
 return card.rank;
}
export function handValues(cards,rules){
 const values=cards.map(c=>rankOf(c,rules)).sort((a,b)=>b-a);
 const total=values.reduce((sum,n)=>sum+Math.min(n,10),0);
 const royal=rules.royal&&total===31&&values.slice(1).every(n=>n===7);
 const counts=new Map();
 for(const n of values)counts.set(n,(counts.get(n)??0)+1);
 const groups=[...counts].filter(([,n])=>n>1);
 const pairs=groups.length===2?[3,groups[0][0],groups[1][0]]:
  groups.length===1?(groups[0][1]===4?[3,groups[0][0],groups[0][0]]:[groups[0][1]-1,groups[0][0]]):[];
 return {values,total,royal,pairs};
}
export function handKey(summary,lance){
 const {values,total,royal,pairs}=summary;
 if(lance==='large')return values;
 if(lance==='small')return values.slice().reverse().map(n=>13-n);
 if(lance==='pairs')return pairs;
 if(lance==='game')return total>=31?[royal?9:gameOrder.indexOf(total)+1]:[];
 return [total];
}
export function evaluateHand(cards,lance,rules='espana'){
 if(cards.length!==4||cards.some(c=>!c))return [];
 return handKey(handValues(cards,ruleSet(rules)),lance);
}
export function compareHands(a,b){
 for(let i=0;i<Math.max(a.length,b.length);i++){
  const delta=(a[i]??0)-(b[i]??0);
  if(delta)return Math.sign(delta);
 }
 return 0;
}
const names=values=>values.map(n=>rankLabels[n]??String(n)).join(' · ');
export function describeHand(summary,lance){
 if(lance==='large')return names(summary.values);
 if(lance==='small')return names(summary.values.slice().reverse());
 if(lance==='game')return summary.royal?'31 real':summary.total>=31?String(summary.total):'Sin juego';
 if(lance==='point')return String(summary.total);
 const [type,...ranks]=summary.pairs;
 return type?[null,'Par','Medias','Duples'][type]+' de '+names(ranks):'Sin pares';
}
export function shuffle(cards,rng){
 const copy=cards.slice();
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1));
  [copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy;
}
