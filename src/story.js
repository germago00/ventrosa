import * as THREE from 'three';
import {dynamicObject,mergeParts,partBox} from './geometry-kit.js';
import {CUTTABLE_TREES,POOL_COUNTER} from './game-data.js';
import {HOUSE_PRICE,STORY_TREES} from './story-progress.mjs';
import {POOL_ORDERS} from './pool-menu.mjs';

export const STORY_START={x:-116,z:55.5,heading:.92};
export const SANTIAGO={x:-95,z:72.4};
export const TOWN_HALL={x:34,z:-86};
export const TOWN_HALL_APPROACH=[
 {x:52.603,z:-57.542},{x:48,z:-58.5},{x:47,z:-59.5},{x:48,z:-61},
 {x:47,z:-65},{x:44,z:-70},{x:43,z:-75},{x:40,z:-79},TOWN_HALL,
];
export const ALVARO={x:-50.5,z:124,heading:1.75};
export const STORY_BIKE={x:-51.8,z:124.4,heading:1.18};
export const RAQUEL={x:-10.9,z:137.4};
export const AXE_PICKUP={x:-20.75,z:-8.85};
export const RIFLE_PICKUP={x:-31.15,z:144.15,heading:-.42};
export const STORY_NIVA={x:-69,z:96,heading:2.55};
export const WAITRESS='Lucía';
export const MUS_RIVAL='Chino';

export function createStory(scene,env,progress,{toggle,notify,equip,restoreForest,sheep,clock,repairClock,rifle,waitress,onWin,barInterior,bike,santiagoPosition,finale,javier,onSpeaker}){
 const clockPoint=clock?{x:clock.root[0]-.06,y:clock.root[1]+.22,z:clock.root[2]+clock.width/2+2.1}:null;
 const bar=env.mapData.pois.find(p=>p.id==='ref/bar-door');
 const panel=document.createElement('section');
 panel.className='panel-scrim';panel.id='story-dialog';panel.hidden=true;
 panel.innerHTML='<div class="environment-card" role="dialog" aria-modal="true" aria-labelledby="story-title"><h2 id="story-title"></h2><div id="story-lines"></div><div class="story-choices"></div><div class="story-navigation"><button class="secondary" type="button" data-previous aria-label="Bocadillo anterior" title="Bocadillo anterior">←</button><button class="primary" type="button"></button><button class="secondary" type="button" data-forward aria-label="Bocadillo siguiente" title="Bocadillo siguiente">→</button></div></div>';
 const title=panel.querySelector('h2'),lines=panel.querySelector('#story-lines'),choices=panel.querySelector('.story-choices'),next=panel.querySelector('.primary');
 const back=panel.querySelector('[data-previous]'),forward=panel.querySelector('[data-forward]');
 lines.setAttribute('aria-live','polite');
 const hud=document.createElement('aside');
 hud.id='story-hud';hud.hidden=true;
 const status=document.createElement('strong'),objective=document.createElement('span'),action=document.createElement('button');
 action.type='button';action.hidden=true;action.title='También puedes pulsar E';hud.append(status,objective,action);document.body.append(panel,hud);
 const poolHint=document.createElement('span');
 poolHint.className='story-pool-hint';poolHint.hidden=true;poolHint.textContent='Busca el mostrador de madera con el cartel «Atender barra».';
 hud.append(poolHint);
 const axe=dynamicObject(new THREE.Mesh(mergeParts([
  partBox([0,0,0],[.045,.67,.042],0x835533,[0,0,.32]),
  partBox([-.105,.25,0],[.24,.14,.065],0x848786,[0,0,.32]),
 ]),new THREE.MeshStandardMaterial({vertexColors:true})),'Hacha de Santiago');
 axe.position.set(AXE_PICKUP.x,env.ground(AXE_PICKUP.x,AXE_PICKUP.z)+.37,AXE_PICKUP.z);
 axe.castShadow=true;scene.add(axe);axe.visible=false;
 const markers=CUTTABLE_TREES.filter(t=>STORY_TREES.includes(t.id)).map(t=>{
  const marker=dynamicObject(new THREE.Mesh(new THREE.RingGeometry(.48,.62,24),new THREE.MeshBasicMaterial({color:0xe9ba60,side:THREE.DoubleSide})),'Árbol del encargo');
  marker.rotation.x=-Math.PI/2;
  marker.position.set(t.x,env.ground(t.x,t.z)+.075,t.z);
  marker.visible=false;scene.add(marker);
  return {id:t.id,marker};
 });
 restoreForest(progress.state().forest);
 sheep.setShorn(progress.state().shorn);
 let nearby=null,previous='',lastFeet=null;
 function render(){
  const {alias,mission,stage,percent,euros,logs,shorn,pieces,poolAccepted,served,ownsHouse}=progress.state();
  const text={
   arrival:'Sigue la carretera y habla con Santiago en la entrada.',
   axe:'Recoge el hacha en la entrada del frontón, por la calle Ando.',
   trees:'Sal hacia el monte por Casa la Cal. Corta los tres árboles y recoge sus troncos ('+logs.length+'/3).',
   return:'Lleva la madera a Santiago en la entrada del pueblo.',
   'clock-offer':'Habla con Santiago para el siguiente encargo.',
   clock:'Sube al reloj y pulsa E o Acción junto a la puerta para arreglarlo.',
   raquel:progress.hasBike()?'Habla con Raquel en la plaza de Casa la Cal, junto a la fuente.':'Si quieres, compra primero la bici a Álvaro por 50 €. Después, habla con Raquel en la plaza de Casa la Cal.',
   sheep:'Sube al redil por encima de la iglesia y esquila las ovejas ('+shorn.length+'/6).',
   'sheep-return':'Vuelve a la plaza de Casa la Cal y habla con Raquel.',
   'bar-offer':'Habla con Lucía, la camarera, en la puerta del bar.',
   rifle:'Recoge el rifle junto a la pared del lavadero de Casa la Cal.',
   hunt:'Sal al monte por Casa la Cal. Caza y recoge dos piezas distintas ('+pieces.length+'/2).',
   'bar-return':'Lleva las dos piezas a Lucía en la puerta del bar.',
   'dog-offer':'Habla con Chino en la plaza del bar, junto a las casas.',
   'dog-search':progress.hasDrone()?'Busca al perro por las afueras. Puedes ir a pie o desplegar el dron con 5.':'Busca al perro por las afueras. Si quieres buscar desde el aire, en el parque infantil venden un dron por 300 €.',
   'dog-return':'El perro corre hacia su dueño. Vuelve a la plaza del bar.',
   'dog-reunited':'Habla con Chino en la plaza del bar.',
   'javier-to-bar':'Chino va al bar. Ve a la mesa del mus cuando llegue.',
   mus:'Busca a Chino en la mesa del fondo. Gánale al mus a 25 piedras para llevarte el Lada.',
   complete:ownsHouse?'Pasea, vende caza a Lucía o lleva leña a Santiago.':served===POOL_ORDERS.length?'Compra Casa la Cal 5 en la puerta.':poolAccepted?'Sirve cinco bebidas en el bar de la piscina ('+served+'/5).':'Habla con Santiago en la plaza del Ayuntamiento.',
  }[stage];
  const heading=alias+' · Misión '+mission+' · Historia '+percent+' % · '+euros+' €';
  if(heading!==status.textContent)status.textContent=heading;
  if(text!==previous){objective.textContent=text;previous=text;
   axe.visible=stage==='axe';
   rifle.visible=stage==='rifle';
   for(const {id,marker} of markers)marker.visible=stage==='trees'&&!logs.includes(id);
  }
 }
 function talk(heading,dialogue,label,finish){
  let index=0;
  choices.replaceChildren();
  title.textContent=heading;
  function showLine(){
   const [speaker,message]=dialogue[index],name=document.createElement('strong'),bubble=document.createElement('p');
   name.textContent=speaker; bubble.textContent=message;
   onSpeaker?.(speaker);
   lines.replaceChildren(name,bubble);
   back.disabled=index===0;
   forward.disabled=index===dialogue.length-1;
   next.textContent=forward.disabled?label:'Siguiente';
   if((back.disabled&&document.activeElement===back)||(forward.disabled&&document.activeElement===forward))next.focus();
  }
  function move(step){
   const target=index+step;
   if(target<0||target>=dialogue.length)return;
   index=target;
   showLine();
  }
  back.onclick=()=>move(-1);
  forward.onclick=()=>move(1);
  showLine();
  next.onclick=()=>{
   if(!forward.disabled){move(1);return;}
   panel.hidden=true;onSpeaker?.(null);toggle(false);finish?.();render();
  };
  panel.hidden=false;toggle(true);next.focus();
 }
 function sell(kind){
  const paid=progress.sell(kind);
  if(paid)notify('Venta realizada · +'+paid+' €');
  render();
 }
 function trade(){
  if(!progress.canSell('raw')||!panel.hidden)return false;
  const {raw,cooked}=progress.supplies;
  talk(WAITRESS,[[WAITRESS,'Si traes caza del monte, te pago 50 € por pieza. Si ya viene asada, te doy 100 €.']], 'Hasta luego');
  for(const [kind,count,label,price] of [['raw',raw,'cruda',50],['cooked',cooked,'asada',100]]){
   if(!count)continue;
   const button=document.createElement('button');button.type='button';button.textContent='Vender '+count+' de carne '+label+' · '+count*price+' €';
   button.onclick=()=>{sell(kind);button.remove();if(!choices.children.length)next.focus();};choices.append(button);
  }
  return true;
 }
 function offerWoodSale(){
  const lots=Math.floor(progress.supplies.wood/5);
  if(!lots)return;
  const button=document.createElement('button');button.type='button';button.textContent='Entregar '+lots*5+' de leña · '+lots*100+' €';
  button.onclick=()=>{sell('wood');button.remove();next.focus();};choices.append(button);
 }
 function talkToSantiago(alias){
  const {poolAccepted,served,ownsHouse}=progress.state();
  if(!poolAccepted)talk('El bar de la piscina',[
   ['Santiago','Ahora que has terminado los encargos, quería proponerte una cosa. En el bar de la piscina hace falta alguien que atienda la barra.'],
   [alias,'¿Qué tendría que hacer?'],
   ['Santiago','Preparar las bebidas que te pidan. Haz el primer turno de cinco pedidos y te llevas ocho mil euros. Sé que sigues buscando casa. Cuando termines, hablamos de la de Casa la Cal 5.'],
  ],'Aceptar el turno',()=>progress.acceptPool());
  else talk('Santiago',[['Santiago',ownsHouse?'Ya tienes casa. Si te sobra leña, aquí siempre nos hace falta.':served===POOL_ORDERS.length?'Puedes comprar Casa la Cal 5 por '+HOUSE_PRICE.toLocaleString('es-ES',{useGrouping:'always'})+' €. Ve a la puerta cuando quieras.':'En la barra de la piscina verás lo que pide cada cliente. Con cinco pedidos terminas el turno.']], 'Hasta luego');
  offerWoodSale();
 }
 function interact(){
  if(!nearby||!panel.hidden)return false;
  const {stage,alias}=progress.state();
  const advance=event=>{if(progress.advance(event))progress.saveAt(lastFeet);};
  if(typeof nearby==='number'){
   if(progress.shear(nearby)){
    const {shorn}=progress.state();sheep.setShorn(shorn);progress.saveAt(lastFeet);
    notify('Oveja esquilada · '+shorn.length+'/6');render();
   }
  }else if(nearby==='clock'){
   advance('repair');repairClock();
   talk('El reloj vuelve a andar',[
    [alias,'Santiago, ya se mueve el minutero. Voy a dejarlo en hora.'],
    ['Santiago · mensaje','Gracias. Por cierto, Álvaro vende su bici por cincuenta euros. Suele estar junto a la pickup blanca. Si te interesa, ya puedes hablar con él.'],
    ['Santiago · mensaje','Si sigues cortando leña, te doy cien euros por cada cinco que me traigas. Yo me voy a la plaza del Ayuntamiento. Para el siguiente encargo, busca a Raquel junto a la fuente.'],
   ], 'Continuar');
  }else if(nearby==='alvaro'){
   if(progress.hasBike())talk('Álvaro',[['Álvaro','¿Qué tal te va con la bici? Si la dejas en una cuesta, apóyala bien.']], 'Hasta luego');
   else if(!progress.clockFixed())talk('Álvaro',[['Álvaro','Estoy pensando vender la bici. De momento la necesito para moverme por el pueblo.']], 'Hasta luego');
   else talk('La bici de Álvaro',[
    [alias,'Santiago me ha dicho que vendes la bici. ¿Sigue en venta?'],
    ['Álvaro','Sí. La uso poco desde que tengo la pickup. Por cincuenta euros te la llevas. El sillín lo puedes bajar si te queda alto.'],
    [alias,'Me viene bien para moverme por el pueblo. Trato hecho.'],
   ],'Pagar 50 €',()=>{advance('buy-bike');notify('Bici comprada · Acércate y pulsa E o Acción para montar.');});
  }else if(nearby==='rifle'){
   advance('pickup-rifle');equip('hunt');notify('Rifle recogido. Sal al monte por Casa la Cal.');render();
  }else if(nearby==='waitress'){
   if(stage==='bar-offer')talk('Un encargo para el bar',[
    [WAITRESS,'Tú eres quien ha estado echando una mano a Santiago, ¿verdad? Me ha dicho que eres cazador.'],
    [alias,'¿Necesitas algo del monte?'],
    [WAITRESS,'Carne para el guiso de mañana. Tráeme dos piezas de caza. Con dos me da para todos los que han reservado.'],
    [alias,'Ahora mismo no llevo rifle.'],
    [WAITRESS,'El que usamos está junto al lavadero de Casa la Cal, cerca de la fuente. Cuando vuelvas con la carne, abro el bar.'],
    [WAITRESS,'Si te sobra caza, te pago cincuenta euros por pieza cruda o cien si la asas. En el asador junto a la fuente puedes encender el fuego con leña. La carne asada también te sirve de ración para el camino.'],
   ],'Aceptar el encargo',()=>advance('accept-hunt'));
   else if(stage==='bar-return')talk('El bar abre',[
    [alias,'Te traigo las dos piezas. ¿Dónde te las dejo?'],
    [WAITRESS,'Dámelas aquí, que las meto en la nevera. Gracias por el viaje.'],
    [WAITRESS,'El bar ya está abierto. Aquí solemos echar una partida de mus, pero Chino llegará más tarde. Ha perdido a su perro y está buscándolo. Si quieres hablar con él, lo he visto en la plaza, por el lado de las casas.'],
   ],'Entregar la carne',()=>{advance('deliver-game');equip('walk');notify('Bar de la Revilla abierto.');});
   else if(stage==='rifle')talk(WAITRESS,[[WAITRESS,'El rifle está junto al lavadero de Casa la Cal.']], 'Seguir');
   else trade();
  }else if(nearby==='javier'){
   if(stage==='dog-offer')talk('El perro del Chino',[
    [alias,'Lucía me ha dicho que estás buscando a tu perro. ¿Te echo una mano?'],
    [MUS_RIVAL,'Sí, gracias. Creo que está por las afueras.'],
    [MUS_RIVAL,progress.hasDrone()?'Con el dron quizá lo veas mejor desde arriba.':'Igual desde arriba se le ve mejor. El padre que está con su hijo en el parque infantil, enfrente del frontón, vende un dron.'],
    [alias,'Voy a dar una vuelta a ver si lo encuentro.'],
   ],'Buscar al perro',()=>advance('accept-search'));
   else if(stage==='dog-reunited')talk('De vuelta en la plaza',[
    [MUS_RIVAL,'¡Ahí estás! Me tenías preocupado. Gracias por traerlo de vuelta.'],
    [alias,'En cuanto me acerqué, salió corriendo hacia aquí.'],
    [MUS_RIVAL,'Te debo una. Tengo un Lada que apenas uso. Si te apetece, me lo juego contigo al mus. Voy a la mesa del fondo.'],
   ],'Nos vemos en el bar',()=>advance('talk-javier'));
   else talk(MUS_RIVAL,[[MUS_RIVAL,stage==='dog-return'?'Voy a esperarlo aquí.':'Creo que está por las afueras.']], 'Seguir');
  }else if(nearby==='dog'){
   advance('find-dog');equip('walk');notify('El perro ha salido corriendo hacia la plaza.');render();
  }else if(nearby==='bar'){
   notify('El bar está cerrado en Historia.');
  }else if(nearby==='pool'){
   finale.pool();
  }else if(nearby==='raquel'){
   if(stage==='raquel')talk('Seis ovejas y dos manos',[
    ['Raquel','Santiago me ha dicho que quizá podías echarme una mano. Tengo seis ovejas en el redil, encima de la iglesia, y hoy me he quedado sola para esquilarlas.'],
    [alias,'Puedo subir ahora. ¿Me dejas las tijeras?'],
    ['Raquel','Claro. Llévatelas y cuando acabes me buscas aquí.'],
    [alias,'¿Y si se mueven?'],
    ['Raquel','Se van a mover. Acércate con calma y ve una por una. Cuando acabes, nos vemos aquí.'],
   ],'Aceptar las tijeras',()=>advance('accept'));
   else if(stage==='sheep-return')talk('La lana, en el saco',[
    ['Raquel','¿Has podido con las seis? La pequeña no se está quieta un segundo.'],
    [alias,'Con ella he tardado más que con las demás. Te devuelvo las tijeras.'],
    ['Raquel','Gracias, me has ahorrado toda la tarde. Lucía te buscaba. Está en la puerta del bar.'],
   ],'Terminar el encargo',()=>advance('report'));
   else talk('Raquel',[['Raquel',stage==='sheep'?'El redil está justo encima de la iglesia. Las tijeras ya las tienes.':'Cuando vuelvas a subir a la iglesia, pásate a verlas.']], 'Seguir');
  }else if(nearby==='axe'){
   if(progress.advance('pickup')){progress.saveAt(lastFeet);equip('wood');notify('Hacha recogida. Sigue Casa la Cal hasta el monte.');render();}
  }else if(stage==='arrival'){
   talk('Una casa en Ventrosa',[
    [alias,'Conocí Ventrosa preparando un proyecto para un concurso de la universidad. Empecé mirando un mapa y acabé preguntándome cómo sería vivir aquí. Me gustaría ahorrar y, algún día, comprar una casa en el pueblo.'],
   ['Santiago','Encantado. Bienvenido a Ventrosa. Aquí nos alegra que venga gente con ganas de quedarse. También hace falta arrimar el hombro. Los trabajos del pueblo los sacamos entre todos.'],
   [alias,'Pues puedo empezar por ahí. ¿En qué te puedo ayudar?'],
   ['Santiago','Hay tres árboles marcados que tenemos que retirar. He dejado un hacha junto al frontón. Recógela, sube al monte por Casa la Cal y tráeme los troncos.'],
    [alias,'De acuerdo. Primero el frontón y luego el monte. Nos vemos aquí a la vuelta.'],
   ],'Aceptar el encargo',()=>{if(progress.advance('meet'))progress.saveAt(lastFeet);});
  }else if(stage==='return'){
   talk('El primer jornal',[
    ['Santiago','Gracias por traer la madera. La vamos a dejar aquí para que se seque.'],
    [alias,'He tardado más de lo que pensaba, pero ya empiezo a conocer el camino.'],
    ['Santiago','Quédate con el hacha. Y toma, cincuenta euros por el trabajo.'],
   ],'Entregar la madera y cobrar 50 €',()=>{if(progress.advance('deliver'))progress.saveAt(lastFeet);notify('Misión completada · +50 € · Conservas el hacha.');});
  }else if(stage==='complete'){
   talkToSantiago(alias);
  }else if(stage==='clock-offer'){
   talk('Un pueblo fuera de hora',[
    ['Santiago','¿Tienes un rato? El reloj de la peña se paró ayer. ¿Puedes subir a echarle un vistazo?'],
    [alias,'Sí. ¿Por dónde se sube?'],
    ['Santiago','Por las escaleras junto al arco de la calle Río. Al llegar arriba, mira el mecanismo junto a la puerta. Avísame cuando vuelva a andar.'],
   ],'Subir al reloj',()=>advance('offer'));
  }else{
   const hint=stage==='axe'?'Te he dejado el hacha junto al frontón.':stage==='trees'?'Corta los tres árboles del monte y recoge los troncos.':stage==='clock'?'El camino al reloj empieza junto al arco de la calle Río.':'Si te sobra leña, te pago cien euros por cada cinco que me traigas.';
   talk('Santiago',[['Santiago',hint]],'Seguir');
   if(progress.canSell('wood'))offerWoodSale();
  }
  return true;
 }
 action.onclick=interact;
 function challenge(){
  if(progress.stage()!=='mus'||!panel.hidden)return false;
  const {alias}=progress.state();
  talk('La apuesta del Chino',[
   [MUS_RIVAL,'Bueno, ¿sigue en pie lo del mus?'],
   [alias,'Claro. ¿Cómo jugamos?'],
   [MUS_RIVAL,'Una partida, tú y yo. Cuatro reyes, cuatro ases y a veinticinco piedras. Si me ganas, es tuyo. Si pierdes, siempre puedes pedir la revancha.'],
   [alias,'Vale. Reparte.'],
  ],'Jugar a 25 piedras',()=>barInterior.startChallenge({
   name:MUS_RIVAL,
   onResult:won=>{
    if(won&&progress.advance('win-mus')){onWin();notify('Has ganado el Lada. Te espera en la plaza del bar.');}
   },
   onClose:()=>finale.credits(),
  }));
  return true;
 }
 function update(feet,active,inside=false){
  if(active&&!inside)lastFeet={x:feet.x,y:feet.y,z:feet.z};
  hud.hidden=!active;render();
  const {stage,shorn,poolAccepted}=progress.state();
  const near=point=>point&&Math.hypot(feet.x-point.x,feet.z-point.z)<2.5&&Math.abs(feet.y-(point.y??env.ground(point.x,point.z)))<1.75;
  poolHint.hidden=!(active&&!inside&&poolAccepted&&Math.hypot(feet.x-POOL_COUNTER.x,feet.z-POOL_COUNTER.z)<18);
  nearby=null;
  if(active&&!inside){
   if(stage==='axe'&&near(AXE_PICKUP))nearby='axe';
   else if(stage==='clock'&&near(clockPoint))nearby='clock';
   else if(progress.clockFixed()&&near(RAQUEL))nearby='raquel';
   else if(stage==='sheep')nearby=sheep.near(feet,shorn);
   if(nearby===null&&stage==='rifle'&&near(RIFLE_PICKUP))nearby='rifle';
   if(nearby===null&&near(ALVARO)&&!(progress.hasBike()&&bike.near(feet)))nearby='alvaro';
   if(nearby===null&&near(santiagoPosition()))nearby='santiago';
   if(nearby===null&&near(waitress)&&['bar-offer','rifle','hunt','bar-return'].includes(stage))nearby='waitress';
   if(nearby===null&&stage==='dog-search'&&javier.nearDog(feet))nearby='dog';
   if(nearby===null&&['dog-offer','dog-search','dog-return','dog-reunited'].includes(stage)&&javier.nearOwner(feet))nearby='javier';
   if(nearby===null&&poolAccepted&&near(POOL_COUNTER))nearby='pool';
   if(nearby===null&&!progress.barOpen()&&near(bar))nearby='bar';
  }
  action.hidden=!nearby;
  const label=typeof nearby==='number'?'Esquilar oveja '+nearby:({axe:'Recoger el hacha',clock:'Arreglar el reloj',raquel:'Hablar con Raquel',alvaro:'Hablar con Álvaro',rifle:'Recoger el rifle',waitress:stage==='bar-return'?'Entregar la carne':'Hablar con Lucía',javier:'Hablar con Chino',dog:'Llamar al perro',bar:'Bar cerrado',pool:'Atender la barra',santiago:stage==='return'?'Entregar la madera':'Hablar con Santiago'})[nearby]??'';
  if(action.textContent!==label)action.textContent=label;
 }
 return {update,interact,challenge,trade,next:()=>next.click(),page:step=>(step<0?back:forward).click(),isOpen:()=>!panel.hidden};
}
