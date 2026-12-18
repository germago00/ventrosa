import {HOUSE_PRICE,POOL_REWARD} from './story-progress.mjs';
import {POOL_ORDERS,POOL_EXTRA_ORDERS,POOL_INGREDIENTS,POOL_METHODS,POOL_GLASSES,poolOrderError} from './pool-menu.mjs';

const roles=[
 'Dirección', 'Producción', 'Guion y diálogos', 'Diseño de juego', 'Diseño de misiones',
 'Dirección artística', 'Reconstrucción de Ventrosa', 'Modelado 3D', 'Texturas e iluminación',
 'Personajes y animación', 'Programación', 'Interfaz', 'Música', 'Efectos de sonido',
 'Integración web', 'Publicación',
];
const money=amount=>amount.toLocaleString('es-ES',{useGrouping:'always'})+' €';

export function createStoryFinale(progress,toggle,stage){
 const panel=document.createElement('section');
 panel.className='panel-scrim';panel.id='story-finale';panel.hidden=true;
 panel.innerHTML='<div class="environment-card" role="dialog" aria-modal="true" aria-labelledby="finale-title"><h2 id="finale-title"></h2><div class="finale-content"></div><button class="primary" type="button"></button></div>';
 document.body.append(panel);
 const title=panel.querySelector('h2'),content=panel.querySelector('.finale-content'),close=panel.querySelector('.primary');
 const selected=new Set();
 let mode=null,replay=false,nextOrderTimer,extraStart=0;
 function show(next,heading,button){
  mode=next;title.textContent=heading;close.textContent=button;content.replaceChildren();
  panel.dataset.mode=next;panel.hidden=false;toggle(true);close.focus();
 }
 function hide(){
  if(panel.hidden)return;
  if(mode==='credits')progress.markCreditsSeen();
  if(mode==='pool'){clearTimeout(nextOrderTimer);stage.close();}
  panel.hidden=true;content.replaceChildren();selected.clear();mode=null;toggle(false);
 }
 close.onclick=hide;
 function credits(){
  if(!panel.hidden||!progress?.hasNiva()||progress.state().creditsSeen)return false;
  show('credits','¡Enhorabuena! Historia al 100 %','Seguir en Ventrosa');
  const intro=document.createElement('p');intro.textContent='El Lada te espera en la plaza del bar. Puedes seguir viviendo en Ventrosa y aceptar nuevos encargos.';
  const frame=document.createElement('div'),list=document.createElement('dl');
  frame.className='finale-roll';frame.tabIndex=0;frame.setAttribute('aria-label','Créditos de Ventrosa');
  for(const role of roles){
   const label=document.createElement('dt'),name=document.createElement('dd');
   label.textContent=role;name.textContent='Germán Anoz Varea';list.append(label,name);
  }
  frame.append(list);content.append(intro,frame);return true;
 }
 function pool(){
  const {poolAccepted,served}=progress?.state()??{poolAccepted:true,served:0};
  if(!poolAccepted)return false;
  replay=false;
  stage.open();
  selected.clear();show('pool','Bar de la piscina','Salir de la barra');renderOrder(served);return true;
 }
 function renderOrder(served){
  content.replaceChildren();selected.clear();
  const order=served<POOL_ORDERS.length?(replay?POOL_EXTRA_ORDERS[(extraStart+served)%POOL_EXTRA_ORDERS.length]:POOL_ORDERS[served]):null,count=document.createElement('p');
  stage.startOrder(order?.customer??null);
  count.className='finale-count';count.textContent=served+' de '+POOL_ORDERS.length+' bebidas servidas';
  content.append(count);
  if(!order){
   const message=document.createElement('p');
   message.textContent=!progress||progress.state().ownsHouse?'Turno completado. Puedes seguir atendiendo la barra.':'Turno completado. Santiago te ofrece Casa la Cal 5 por '+money(HOUSE_PRICE)+'. Acércate a la puerta de la casa para comprarla.';
   const again=document.createElement('button');again.type='button';again.className='primary';again.textContent='Atender otro turno';
   again.onclick=()=>{if(replay)extraStart=(extraStart+POOL_ORDERS.length)%POOL_EXTRA_ORDERS.length;replay=true;renderOrder(0);content.querySelector('button')?.focus();};
   content.append(message,again);return;
  }
  const request=document.createElement('p'),controls=document.createElement('div'),feedback=document.createElement('p'),serve=document.createElement('button'),reset=document.createElement('button'),added=document.createElement('p');
  const ticket=document.createElement('p'),tools=document.createElement('div'),glassLabel=document.createElement('label'),glassSelect=document.createElement('select'),methodButtons={};
  request.className='finale-order';request.textContent=order.customer+' · «¿Me pones '+order.drink.toLowerCase()+', por favor?»';
  ticket.className='finale-ticket';ticket.textContent=order.ingredients.join(' · ')+' · '+POOL_GLASSES[order.glass]+' · '+POOL_METHODS[order.method];
  tools.className='finale-drink-tools';glassLabel.textContent='Vaso ';
  let method='direct',glass='tall';
  for(const [id,label] of Object.entries(POOL_GLASSES))glassSelect.add(new Option(label,id));
  glassSelect.onchange=()=>{glass=glassSelect.value;stage.setGlass(glass);feedback.textContent='';};
  glassLabel.append(glassSelect);tools.append(glassLabel);
  function setMethod(next,animate=false){
   method=next;
   for(const [id,button] of Object.entries(methodButtons))button.setAttribute('aria-pressed',String(id===method));
   if(animate){stage.mix(next);feedback.textContent=next==='shake'?'Mezcla agitada.':'Mezcla removida.';}
  }
  for(const id of ['shake','stir']){
   const button=document.createElement('button');button.type='button';button.textContent=POOL_METHODS[id];button.disabled=true;
   button.onclick=()=>setMethod(id,true);methodButtons[id]=button;tools.append(button);
  }
  setMethod('direct');
  controls.className='finale-ingredients';feedback.setAttribute('role','status');added.className='finale-tray';added.textContent='Vaso vacío';
  for(const [ingredient,{color}] of Object.entries(POOL_INGREDIENTS)){
   const button=document.createElement('button');button.type='button';button.textContent=ingredient;
   button.style.setProperty('--drink-tone','#'+color.toString(16).padStart(6,'0'));
   button.onclick=()=>{
    selected.add(ingredient);stage.pour(ingredient);button.disabled=true;setMethod('direct');
    added.textContent='En el vaso · '+[...selected].join(', ');
    serve.disabled=false;reset.disabled=false;feedback.textContent='';
    for(const control of Object.values(methodButtons))control.disabled=false;
    if([...controls.children].every(item=>item.disabled))serve.focus();
   };
   controls.append(button);
  }
  reset.type='button';reset.textContent='Vaciar vaso';reset.disabled=true;
  reset.onclick=()=>{
   selected.clear();stage.clear();setMethod('direct');added.textContent='Vaso vacío';feedback.textContent='';
   for(const button of controls.children)button.disabled=false;
   for(const button of Object.values(methodButtons))button.disabled=true;
   serve.disabled=reset.disabled=true;controls.firstElementChild.focus();
  };
  serve.type='button';serve.className='primary';serve.textContent='Servir';serve.disabled=true;
  serve.onclick=()=>{
   const error=poolOrderError(order,selected,method,glass);
   if(error){feedback.textContent=error;return;}
   if(!stage.ready()){feedback.textContent='Espera a que termine la preparación.';return;}
   const result=replay||!progress?{served:served+1,reward:0}:progress.servePool(selected,method,glass);
   if(!result)return;
   serve.disabled=reset.disabled=glassSelect.disabled=true;
   for(const button of controls.children)button.disabled=true;
   for(const button of Object.values(methodButtons))button.disabled=true;
   feedback.textContent='Pedido servido.';stage.serve();
   nextOrderTimer=setTimeout(()=>{
    renderOrder(result.served);
    if(result.reward){
     const note=document.createElement('p');note.setAttribute('role','status');note.textContent='Has cobrado '+money(POOL_REWARD)+'.';content.prepend(note);
    }
    (content.querySelector('button')??close).focus();
   },650);
  };
  const actions=document.createElement('div');actions.className='finale-drink-actions';actions.append(reset,serve);
  content.append(request,ticket,tools,controls,added,actions,feedback);
 }
 function buy(enter,notify){
  show('house','Casa la Cal 5','Volver a la plaza');
  const message=document.createElement('p'),button=document.createElement('button');
  message.textContent='Santiago te ha ofrecido la casa por '+money(HOUSE_PRICE)+'.';
  button.type='button';button.className='primary';button.textContent='Comprar por '+money(HOUSE_PRICE);
  button.onclick=()=>{if(!progress.buyHouse())return;hide();notify('Casa la Cal 5 ya es tuya.');enter();};
  content.append(message,button);button.focus();
 }
 return {credits,pool,buy,hide,isOpen:()=>!panel.hidden,serving:()=>mode==='pool'};
}
