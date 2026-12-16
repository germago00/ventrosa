import {HOUSE_PRICE,POOL_ORDERS,POOL_REWARD,matchesPoolOrder} from './story-progress.mjs';

const roles=[
 'Dirección', 'Producción', 'Guion y diálogos', 'Diseño de juego', 'Diseño de misiones',
 'Dirección artística', 'Reconstrucción de Ventrosa', 'Modelado 3D', 'Texturas e iluminación',
 'Personajes y animación', 'Programación', 'Interfaz', 'Música', 'Efectos de sonido',
 'Integración web', 'Publicación',
];
const ingredients=['Agua','Mosto','Café','Limón','Leche','Hielo'];
const money=amount=>amount.toLocaleString('es-ES',{useGrouping:'always'})+' €';

export function createStoryFinale(progress,toggle,showCustomer){
 const panel=document.createElement('section');
 panel.className='panel-scrim';panel.id='story-finale';panel.hidden=true;
 panel.innerHTML='<div class="environment-card" role="dialog" aria-modal="true" aria-labelledby="finale-title"><h2 id="finale-title"></h2><div class="finale-content"></div><button class="primary" type="button"></button></div>';
 document.body.append(panel);
 const title=panel.querySelector('h2'),content=panel.querySelector('.finale-content'),close=panel.querySelector('.primary');
 const selected=new Set();
 let mode=null,replay=false;
 function show(next,heading,button){
  mode=next;title.textContent=heading;close.textContent=button;content.replaceChildren();
  panel.dataset.mode=next;panel.hidden=false;toggle(true);close.focus();
 }
 function hide(){
  if(panel.hidden)return;
  if(mode==='credits')progress.markCreditsSeen();
  if(mode==='pool')showCustomer(null);
  panel.hidden=true;content.replaceChildren();selected.clear();mode=null;toggle(false);
 }
 close.onclick=hide;
 function credits(){
  if(!panel.hidden||!progress.hasNiva()||progress.state().creditsSeen)return false;
  show('credits','¡Enhorabuena! Historia al 100 %','Seguir en Ventrosa');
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
  const {poolAccepted,served}=progress.state();
  if(!poolAccepted)return false;
  replay=false;
  selected.clear();show('pool','Bar de la piscina','Salir de la barra');renderOrder(served);return true;
 }
 function renderOrder(served){
  content.replaceChildren();selected.clear();
  const order=POOL_ORDERS[served],count=document.createElement('p');
  showCustomer(order?served:null);
  count.className='finale-count';count.textContent=served+' de '+POOL_ORDERS.length+' bebidas servidas';
  content.append(count);
  if(!order){
   const message=document.createElement('p');
   message.textContent=progress.state().ownsHouse?'Turno completado. Puedes seguir atendiendo la barra.':'Turno completado. Santiago te ofrece Casa la Cal 5 por '+money(HOUSE_PRICE)+'. Acércate a la puerta de la casa para comprarla.';
   const again=document.createElement('button');again.type='button';again.className='primary';again.textContent='Atender otro turno';
   again.onclick=()=>{replay=true;renderOrder(0);content.querySelector('button')?.focus();};
   content.append(message,again);return;
  }
  const request=document.createElement('p'),controls=document.createElement('div'),feedback=document.createElement('p'),serve=document.createElement('button');
  request.className='finale-order';request.textContent=order.customer+' · «¿Me pones '+order.drink.toLowerCase()+', por favor?»';
  controls.className='finale-ingredients';feedback.setAttribute('role','status');
  for(const ingredient of ingredients){
   const button=document.createElement('button');button.type='button';button.textContent=ingredient;button.setAttribute('aria-pressed','false');
   button.onclick=()=>{if(selected.has(ingredient))selected.delete(ingredient);else selected.add(ingredient);button.setAttribute('aria-pressed',String(selected.has(ingredient)));feedback.textContent='';};
   controls.append(button);
  }
  serve.type='button';serve.className='primary';serve.textContent='Servir';
  serve.onclick=()=>{
   let result;
   if(replay){
    if(matchesPoolOrder(order,selected))result={served:served+1,reward:0};
   }else result=progress.servePool(selected);
   if(!result){feedback.textContent='Revisa el pedido y los ingredientes antes de servir.';return;}
   renderOrder(result.served);
   const note=document.createElement('p');note.setAttribute('role','status');note.textContent=result.reward?'Has cobrado '+money(POOL_REWARD)+'.':result.served===POOL_ORDERS.length?'Has servido los cinco pedidos.':'Pedido servido. Se acerca el siguiente cliente.';
   content.prepend(note);content.querySelector('button')?.focus();if(result.reward)close.focus();
  };
  content.append(request,controls,feedback,serve);
 }
 function buy(enter,notify){
  show('house','Casa la Cal 5','Volver a la plaza');
  const message=document.createElement('p'),button=document.createElement('button');
  message.textContent='Santiago te ha ofrecido la casa por '+money(HOUSE_PRICE)+'.';
  button.type='button';button.className='primary';button.textContent='Comprar por '+money(HOUSE_PRICE);
  button.onclick=()=>{if(!progress.buyHouse())return;hide();notify('Casa la Cal 5 ya es tuya.');enter();};
  content.append(message,button);button.focus();
 }
 return {credits,pool,buy,hide,isOpen:()=>!panel.hidden};
}
