export function createTouchControls(canvas,{enabled,look,action,aim,primary,pause}){
 if(!matchMedia('(hover: none) and (pointer: coarse)').matches)return null;

 document.body.classList.add('touch-play');
 canvas.setAttribute('aria-label','Paseo en tercera persona por Ventrosa. Joystick para moverte y arrastra para mirar.');
 const root=document.createElement('div');
 root.id='touch-controls';
 root.hidden=true;
 root.innerHTML=[
  '<div id="touch-stick" aria-label="Joystick de movimiento"><span></span></div>',
  '<div class="touch-actions">',
  '<button type="button" data-touch="pace" aria-pressed="false">Correr</button>',
  '<button type="button" data-touch="aim" aria-pressed="false" hidden>Visor</button>',
  '<button type="button" data-touch="primary" hidden>Disparar</button>',
  '<button type="button" data-touch="action">Acción</button></div>',
 ].join('');
 document.body.append(root);

 const stick=root.querySelector('#touch-stick'),knob=stick.firstElementChild;
 const buttons=Object.fromEntries([...root.querySelectorAll('button')].map(button=>[button.dataset.touch,button]));
 const movement={x:0,forward:0};
 let steering=null,view=null,actionPointer=null,brakePointer=null,running=false,vehicle=false,scoped=false;

 function setMovement(x,forward){
  movement.x=x;
  movement.forward=forward;
  knob.style.transform='translate('+x*34+'px,'+(-forward*34)+'px)';
 }
 function moveStick(event){
  const rect=stick.getBoundingClientRect();
  const x=(event.clientX-(rect.left+rect.width/2))/34;
  const forward=((rect.top+rect.height/2)-event.clientY)/34;
  const magnitude=Math.hypot(x,forward);
  if(magnitude<.12){setMovement(0,0);return;}
  const scale=Math.min(1,(magnitude-.12)/.88)/magnitude;
  setMovement(x*scale,forward*scale);
 }
 function pointerStart(event){return event.pointerType!=='mouse'&&enabled();}
 stick.addEventListener('pointerdown',event=>{
  if(steering!==null||!pointerStart(event))return;
  event.preventDefault();
  steering=event.pointerId;
  stick.setPointerCapture(steering);
  moveStick(event);
 });
 stick.addEventListener('pointermove',event=>{if(event.pointerId===steering)moveStick(event);});

 canvas.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse')return;
  event.preventDefault();
  if(view||!enabled())return;
  canvas.setPointerCapture(event.pointerId);
  view={id:event.pointerId,x:event.clientX,y:event.clientY};
 });
 canvas.addEventListener('pointermove',event=>{
  if(view?.id!==event.pointerId||!enabled())return;
  look(event.clientX-view.x,event.clientY-view.y);
  view.x=event.clientX;
  view.y=event.clientY;
 });
 buttons.action.addEventListener('pointerdown',event=>{
  if(actionPointer!==null||!pointerStart(event))return;
  event.preventDefault();
  actionPointer=event.pointerId;
  buttons.action.setPointerCapture(actionPointer);
  action();
 });
 // Accessibility clicks can arrive without a preceding touch press.
 buttons.action.addEventListener('click',event=>{if(enabled()&&(event.detail===0||event.pointerType==='mouse'))action();});
 buttons.pace.addEventListener('pointerdown',event=>{
  if(!vehicle||!pointerStart(event))return;
  brakePointer=event.pointerId;
  buttons.pace.setPointerCapture(brakePointer);
 });
 buttons.pace.addEventListener('click',()=>{
  if(enabled()&&!vehicle){running=!running;buttons.pace.setAttribute('aria-pressed',String(running));}
 });
 buttons.aim.addEventListener('click',()=>{if(enabled())aim();});
 buttons.primary.addEventListener('click',()=>{if(enabled())primary();});
 document.getElementById('touch-pause')?.addEventListener('click',()=>{if(enabled())pause();});

 const visibility=document.getElementById('touch-visibility');
 if(visibility){
  const preference='ventrosa.touchMinimal';
  function setMinimal(minimal){
   document.body.classList.toggle('touch-minimal',minimal);
   visibility.textContent=minimal?'Mostrar botones':'Vista despejada';
   if(minimal&&!vehicle){
    running=false;
    buttons.pace.setAttribute('aria-pressed','false');
   }
  }
  try{setMinimal(localStorage.getItem(preference)==='true');}catch{}
  visibility.addEventListener('click',()=>{
   const minimal=!document.body.classList.contains('touch-minimal');
   setMinimal(minimal);
   try{localStorage.setItem(preference,String(minimal));}catch{}
   if(!minimal)document.getElementById('touch-menu')?.focus({preventScroll:true});
  });
 }

 function release(event){
  const id=event.pointerId;
  if(id===steering){steering=null;setMovement(0,0);}
  if(view?.id===id)view=null;
  if(id===actionPointer)actionPointer=null;
  if(id===brakePointer)brakePointer=null;
 }
 for(const target of [stick,canvas,buttons.action,buttons.pace]){
  for(const name of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(name,release);
 }
 function reset(){
  if(steering!==null)setMovement(0,0);
  steering=actionPointer=brakePointer=null;
  view=null;
 }
 function update({visible,driving,aiming,scope,actionLabel}){
  root.hidden=!visible;
  if(!visible){reset();return;}
  if(vehicle!==driving){
   vehicle=driving;
   root.classList.toggle('touch-driving',vehicle);
   running=false;
   brakePointer=null;
   buttons.pace.textContent=vehicle?'Freno':'Correr';
   buttons.pace.setAttribute('aria-pressed','false');
  }
  buttons.aim.hidden=buttons.primary.hidden=!aiming;
  if(scoped!==scope){
   scoped=scope;buttons.aim.setAttribute('aria-pressed',String(scoped));
  }
  if(buttons.action.textContent!==actionLabel)buttons.action.textContent=actionLabel;
 }
 return {movement,fast:()=>running,braking:()=>brakePointer!==null,held:()=>actionPointer!==null,reset,update};
}
