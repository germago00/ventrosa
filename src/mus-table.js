import {createMus,LANCES,MUS_NAMES,MUS_RULES} from './mus.mjs';
import {handValues,describeHand,ruleSet} from './mus-rules.mjs';
import {cardName,cardImage} from './mus-cards.js';

const ACTIONS={mus:'Mus',cut:'Corto el mus',discard:'Cambiar cartas',have:'Sí, tengo',none:'No tengo',pass:'Paso',bet2:'Envido 2',bet5:'Envido 5',ordago:'Órdago',accept:'Queremos', 'accept-own':'Quiero por mi parte',decline:'No quiero',bet:'Otra cantidad'};
const difficultyName={easy:'Fácil',normal:'Normal',hard:'Difícil'};
const img=(card,description='')=>'<img draggable="false" alt="'+description+'" src="'+cardImage(card)+'">';

export function createMusTable(toggle,network,stage){
 const panel=document.createElement('section');panel.className='panel-scrim';panel.id='mus-table';panel.hidden=true;
 panel.innerHTML=
  '<div class="mus-dialog" role="dialog" aria-modal="true" aria-labelledby="mus-title">'+
  '<header class="mus-heading"><div><p>Bar de la Revilla</p><h2 id="mus-title">Mesa de mus</h2></div><button type="button" class="close" data-mus-action="close" aria-label="Dejar la mesa">×</button></header>'+
  '<div class="mus-setup"><label>Modalidad <select id="mus-format"><option value="teams">Cuatro por parejas</option><option value="duel">Duelo de dos</option></select></label> '+
  '<label>Dificultad <select id="mus-difficulty"><option value="easy">Fácil</option><option value="normal" selected>Normal</option><option value="hard">Difícil</option></select></label>'+
  '<label>Reglas <select id="mus-rules">'+Object.entries(MUS_RULES).map(([id,r])=>'<option value="'+id+'">'+r.label+'</option>').join('')+'</select></label>'+
  '<label>Descarte <select id="mus-vote"><option value="vote">Decidir en cada mano</option><option value="none">Sin mus · directo a Grande</option></select></label>'+
  '<label>Tantos por chico <select id="mus-target"><option value="40">40</option><option value="30">30</option></select></label>'+
  '<label>Chicos para ganar <select id="mus-games"><option value="1">1 · Partida rápida</option><option value="2">2</option><option value="3">3</option><option value="4">4 · Campeonato</option></select></label>'+
  '<div class="mus-actions"><button class="primary" data-mus-action="start">Jugar con bots</button><button data-mus-action="online">Jugar en mi sala</button><button data-mus-action="resume" hidden>Volver a mi partida local</button></div>'+
  '<label class="mus-side-choice">En mesa de cuatro <select id="mus-side"><option value="rival">Si puedo, en el equipo rival</option><option value="partner">Si puedo, como pareja del anfitrión</option></select></label><p class="mus-room-status" role="status"></p><details><summary>Cómo se juega y se puntúa</summary><p>En 8 reyes, los treses valen rey y los doses valen as. En 4 reyes, cada carta mantiene su rango y el 31 real gana al 31 normal. En la modalidad clásica se cobra negada en todos los lances. En España, en pares, juego y punto, la primera negativa no da deje. Los revoques rechazados sí cobran el envite anterior.</p><p>La votación de mus empieza en cada mano. Un solo corte lleva a Grande. Si todos dan mus, cada jugador cambia al menos una carta. Pares y Juego se cantan antes de apostar. Las cartas se muestran al terminar la mano o al aceptar un órdago.</p><p><a href="https://lafederaciondemus.es/wp-content/uploads/2025/01/LaFederacion_Reglamento_Oficial_2025.01.25.pdf" target="_blank" rel="noopener noreferrer">Campeonato de España</a> · <a href="https://euskadimus.eus/REGLAMENTOFEDERACIONINTERNACIONALDEMUS.pdf" target="_blank" rel="noopener noreferrer">Reglamento del Mundial</a> · <a href="https://www.nhfournier.es/como-jugar/mus/" target="_blank" rel="noopener noreferrer">Naipes Fournier</a></p></details></div>'+
  '<div class="mus-play" hidden><div class="mus-score"></div><div class="mus-players"></div><p class="mus-status" role="status" aria-live="polite"></p><div class="mus-hand"></div><div class="mus-hand-info"></div><div class="mus-actions"></div><div class="mus-custom" hidden><label>Tantos <input type="number" min="2" max="999" value="10" required inputmode="numeric"></label><button data-mus-action="custom">Confirmar envite</button></div><div class="mus-results" hidden></div><details class="mus-transcript"><summary>Historial de jugadas</summary><div class="mus-log"></div></details></div></div>';
 document.body.append(panel);
 const get=q=>panel.querySelector(q),setup=get('.mus-setup'),play=get('.mus-play'),difficulty=get('#mus-difficulty'),format=get('#mus-format');
 const options=()=>({format:format.value,difficulty:difficulty.value,rules:get('#mus-rules').value,
  mus:get('#mus-vote').value,target:Number(get('#mus-target').value),gamesToWin:Number(get('#mus-games').value)});
 const selected=new Set();
 let game=null,remote=null,waiting=false,timer=null,dealUntil=0,dealKey='',online=false,lastRemoteGame=null,challenge=null,resultReported=false;
 const localOccupants=()=>game.state.seats.map(s=>({seat:s,name:s===2&&challenge?challenge.name:MUS_NAMES[s],peerId:s===0?'local':null,look:s===2&&challenge?'neighbour':undefined}));
 const current=()=>online?remote:game&&{rules:game.state.rules,id:'local',seat:0,host:true,state:game.state,format:game.state.format,difficulty:game.state.difficulty,occupants:localOccupants(),cards:game.cards(),actions:game.actions()};
 function stopTimer(){clearTimeout(timer);timer=null;}
 function screen(playing){
  if(!playing)get('.mus-custom').hidden=true;
  setup.hidden=playing;play.hidden=!playing;panel.classList.toggle('mus-in-play',playing);
  get('[data-mus-action="resume"]').hidden=!game||game.state.phase==='end';
  if(playing)render();else stage.preview(format.value);
 }
 function open(){
  if(!panel.hidden)return;
  panel.hidden=false;document.body.classList.add('mus-open');toggle(true);screen(false);difficulty.focus();
  get('.mus-side-choice').hidden=!network.active();
  get('.mus-room-status').textContent=network.active()?'Conectado a una sala. Los amigos se unen desde esta mesa.':'Para invitar a amigos, entra primero en la misma sala de Multijugador.';
 }
 function startChallenge(contract){
  if(!panel.hidden)return false;
  challenge=contract;resultReported=false;dealKey='';selected.clear();
  game=createMus({format:'duel',rules:'mundial',target:25,gamesToWin:1,names:{2:contract.name}});
  get('#mus-title').textContent='El Lada en juego';
  panel.hidden=false;document.body.classList.add('mus-open');toggle(true);screen(true);
  get('[data-mus-action="close"]').focus();
  return true;
 }
 function close(){
  if(panel.hidden)return;
  stopTimer();
  if(online||waiting)network.send('leave');
  const onClose=challenge?.onClose;
  if(challenge){challenge=null;game=null;get('#mus-title').textContent='Mesa de mus';}
  waiting=online=false;remote=null;selected.clear();dealKey='';panel.hidden=true;document.body.classList.remove('mus-open');stage.reset();toggle(false);
  onClose?.();
 }
 function error(message){
  if(panel.hidden||!waiting&&!online)return;
  waiting=false;
  get('.mus-room-status').textContent=message;
  if(online&&remote)get('.mus-status').textContent=message;
 }
 function disconnect(){
  if(panel.hidden||!waiting&&!online)return;
  waiting=online=false;remote=null;stopTimer();screen(false);
  get('.mus-room-status').textContent='Se perdió la conexión con la sala de mus.';
 }
 function receive(snapshot){
  if(panel.hidden||!online&&!waiting)return;
  if(remote&&snapshot.id===remote.id&&snapshot.revision<remote.revision)return;
  if(lastRemoteGame!==snapshot.state?.matchId){dealKey='';lastRemoteGame=snapshot.state?.matchId;}
  if(remote?.state?.turn!==snapshot.state?.turn||remote?.state?.cycle!==snapshot.state?.cycle)selected.clear();
  waiting=false;online=true;remote=snapshot;get('.mus-custom').hidden=true;stopTimer();screen(true);
 }
 function render(){
  const view=current();if(!view)return;
  const {state:s,seat,occupants,cards}=view;
  const names=Object.fromEntries(occupants.map(p=>[p.seat,p.seat===seat?'Tú':p.name]));
  const opponentIndices=view.format==='duel'?[[0],[2]]:[[0,2],[1,3]];
  const scores=opponentIndices.map(team=>team.map(p=>names[p]).join(' y '));
  const playerTurn=s?.turn===seat,discarding=playerTurn&&s.phase==='discard';
  const key=s?[view.id,s.handNo,s.cycle].join('/'):'lobby';
  if(dealKey!==key){
   dealKey=key;dealUntil=s?performance.now()+(s.cycle===0?1220:Math.max(500,(s.deal?.length??0)*35+330)):0;
   stage.sync(view,true);
  }else stage.sync(view,false);
  const dealing=performance.now()<dealUntil,score=get('.mus-score');
  const rules=view.rules??s?.rules??'espana';
  const banner=MUS_RULES[rules].label;
  score.textContent=s?scores[0]+' '+s.scores[0]+' – '+s.scores[1]+' '+scores[1]+' · A '+s.target+' tantos · Chicos '+s.games.join('–')+' de '+s.gamesToWin+' · Mano '+s.handNo+' · '+banner+(s.mus==='none'?' · Sin mus':''):
   banner+' · '+(view.mus==='none'?'Sin mus':'Mus por mano')+' · '+view.target+' tantos · '+view.gamesToWin+' chico(s) · '+difficultyName[view.difficulty];
  const playerList=get('.mus-players');playerList.replaceChildren();
  for(const person of occupants){
   const el=document.createElement('span'),pairs=s?.declarations?.pairs?.[person.seat],hasGame=s?.declarations?.game?.[person.seat];
   let info=names[person.seat]+(person.peerId?'':' · bot');
   if(person.seat===s?.mano)info+=' · mano';
   if(typeof pairs==='boolean')info+=' · pares '+(pairs?'sí':'no');
   if(typeof hasGame==='boolean')info+=' · juego '+(hasGame?'sí':'no');
   el.textContent=info;el.classList.toggle('mus-turn',person.seat===s?.turn);playerList.append(el);
  }
  let status='',buttons=[];
  if(!s){
   const humans=occupants.filter(p=>p.peerId).length,wait=view.format==='duel'&&humans<2;
   status=wait?'Esperando al segundo jugador.':view.host?'Los asientos libres se cubrirán con bots.':'Esperando a que quien abrió la mesa reparta.';
   if(view.host&&!wait)buttons=['deal-online'];
  }else if(dealing){status='Repartiendo · '+names[s.dealer];}
  else if(['summary','game-end','end'].includes(s.phase)){
   status=s.phase==='end'?'Partida para '+scores[s.winner]:s.phase==='game-end'?'Chico para '+scores[s.gameWinner]:'Tanteo de la mano';
   if(s.phase!=='end')buttons=['next'];
   else if(challenge){
    if(!resultReported){resultReported=true;challenge.onResult(s.winner===0);}
    status=s.winner===0?'Has ganado. El Lada te espera fuera.':'Mateo gana. Puedes volver a retarlo desde la mesa.';
    buttons=[s.winner===0?'credits':'close'];
   }else if(!online)buttons=['new'];else if(view.host)buttons=['deal-online'];
  }else{
   const lance=s.phase==='vote'?'¿Mus?':s.phase==='discard'?'Descarte':LANCES[s.lance];
   status=lance+' · '+(playerTurn?'Te toca':names[s.turn]);
   if(s.phase==='declare')status+=' · '+(playerTurn?'Declara si tienes '+lance.toLowerCase():'declarando');
   if(s.phase==='respond')status+=' · '+names[s.stake.seat]+' · '+(s.stake.all?'Órdago':'Envite de '+s.stake.amount);
   if(playerTurn&&s.phase==='vote'&&s.cycle>0)status+=' · Descarte '+s.cycle;
   if(playerTurn&&discarding)status+=' · Selecciona entre una y cuatro cartas';
   if(playerTurn)buttons=view.actions;
  }
  get('.mus-status').textContent=status;
  const hand=get('.mus-hand'),focused=document.activeElement?.dataset?.musCard;
  hand.innerHTML=dealing?'':cards.map((c,i)=>c?'<button class="mus-card" data-mus-card="'+i+'" aria-label="'+cardName(c)+'" title="'+cardName(c)+'" aria-pressed="'+selected.has(i)+'" '+(discarding?'':'disabled')+'>'+img(c)+'</button>':img(null)).join('');
  if(focused&&discarding)hand.querySelector('[data-mus-card="'+focused+'"]')?.focus();
  if(s?.revealed){
   const reveal=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Ver las manos';reveal.append(summary);
   for(const p of occupants)if(p.seat!==seat){
    const row=document.createElement('div'),label=document.createElement('b');label.textContent=names[p.seat];row.append(label);
    for(const c of s.revealed[p.seat]??[]){const node=document.createElement('img');node.src=cardImage(c);node.alt=cardName(c);row.append(node);}
    reveal.append(row);
   }
   hand.append(reveal);
  }
  const handInfo=get('.mus-hand-info');
  handInfo.textContent=!dealing&&cards.length===4&&cards.every(Boolean)?(()=>{
   const values=handValues(cards,ruleSet(rules));
   return describeHand(values,'pairs')+' · '+(values.total>=31?'Juego '+describeHand(values,'game'):'Punto '+values.total);
  })():'';
  const actionName=a=>{
   if(a==='next')return s.phase==='game-end'?'Siguiente chico':'Siguiente mano';
   if(a==='new')return 'Nueva partida';
   if(a==='close')return 'Dejar la mesa';
   if(a==='credits')return 'Ver créditos';
   if(a==='deal-online')return 'Repartir';
   if(a==='have'||a==='none')return (a==='have'?'Sí, tengo ':'No tengo ')+LANCES[s.lance].toLowerCase();
   if(s?.phase==='respond'&&/^bet[25]$/.test(a))return 'Subo '+a.at(-1);
   if(a==='accept'&&view.format==='duel')return 'Quiero';
   if(a==='decline'&&s?.stake?.accepted)return 'Sin subir';
   return ACTIONS[a];
  };
  get('.mus-play .mus-actions').innerHTML=buttons.map(a=>'<button data-mus-action="'+a+'" '+(a==='discard'&&!selected.size?'disabled':'')+'>'+actionName(a)+'</button>').join('');
  const summary=get('.mus-results');summary.hidden=!s?.revealed;summary.replaceChildren();
  if(s?.revealed)for(const r of s.results){
   const row=document.createElement('details'),head=document.createElement('summary');
   const points=r.paid??0,beneficiary=scores[r.winner],lance=LANCES[r.lance];
   head.textContent=lance+' · '+(r.winner===null?'Sin tantos':points?beneficiary+' +'+points:beneficiary+' · 0 tantos');
   row.append(head);
   const p=document.createElement('p'),comparison=r.victor===null?'':(r.victor===seat?'Llevabas ':names[r.victor]+' llevaba ')+r.contenders.find(c=>c.seat===r.victor)?.description;
   const source=r.method==='declined'?'Envite rechazado. '+(r.leave?r.leave+' de negada. ':'Sin negada inicial. '):
    r.method==='ordago'?'Órdago aceptado. ':r.method==='accepted'?'Envite aceptado de '+r.bid+'. ':
    r.method==='uncontested'?'Solo una pareja podía jugar. ':r.method==='passed'?'Todos pasaron. ':'Nadie tenía pares. ';
   p.textContent=source+(r.base?r.base+' de jugada. ':'')+(comparison?comparison+(r.tied?.length>1?'. El empate se resuelve por mano.':'.')+' ':'')+(r.cancelled?'El tanteo pendiente quedó anulado.':'');
   row.append(p);
   if(r.contenders?.length){
    const cards=document.createElement('p');cards.textContent=r.contenders.map(c=>names[c.seat]+' · '+c.description).join(' / ');row.append(cards);
   }
   summary.append(row);
  }
  const log=get('.mus-log');log.replaceChildren();
  for(const line of s?.history.slice(-36).reverse()??[]){const p=document.createElement('p');p.textContent=line;log.append(p);}
  if(timer===null&&(dealing||!online&&s?.turn>0)){
   timer=setTimeout(()=>{timer=null;if(panel.hidden||play.hidden)return;if(!online&&!dealing)game.bot();render();},dealing?Math.max(1,dealUntil-performance.now()):420);
  }
 }
 function send(type,extra={}){
  if(!network.send(type,{id:remote?.id,revision:remote?.revision,...extra}))error('No se pudo enviar la jugada.');
 }
 format.addEventListener('change',()=>stage.preview(format.value));
 panel.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.musCard!==undefined){
   const i=Number(button.dataset.musCard);if(selected.has(i))selected.delete(i);else selected.add(i);render();return;
  }
  const action=button.dataset.musAction;
  if(action==='bet'){
   const custom=get('.mus-custom'),input=custom.querySelector('input'),stake=current()?.state?.stake?.amount??0;
   custom.hidden=!custom.hidden;input.max=999-stake;if(!custom.hidden)input.focus();return;
  }
  if(action==='close'||action==='credits'){close();return;}
  if(action==='new'){stopTimer();dealKey='';screen(false);difficulty.focus();return;}
  if(action==='online'){
   if(!network.active()){get('.mus-room-status').textContent='Conecta primero con tus amigos en Multijugador.';return;}
   if(waiting)return;
   waiting=true;get('.mus-room-status').textContent='Buscando la mesa de la sala…';send('join',{...options(),side:get('#mus-side').value});return;
  }
  if(action==='deal-online'){send('start');return;}
  if(action==='start'){stopTimer();selected.clear();dealKey='';game=createMus(options());screen(true);return;}
  if(action==='resume'){screen(true);return;}
  if(action==='next'){selected.clear();if(online)send('next');else{game.newHand();render();}return;}
  const input=get('.mus-custom input');
  if(action==='custom'&&!input.reportValidity())return;
  const move=action==='custom'?'bet':action,amount=action==='custom'?Number(input.value):undefined;
  if(online){send('act',{action:move,selection:[...selected],amount});return;}
  if(game?.state.turn===0){
   if(game.act(move,[...selected],amount)){get('.mus-custom').hidden=true;selected.clear();render();}
   else get('.mus-status').textContent='Comprueba el descarte, el envite o lo que llevas antes de declarar.';
  }
 });
 return {open,startChallenge,close,receive,error,disconnect,isOpen:()=>!panel.hidden};
}
