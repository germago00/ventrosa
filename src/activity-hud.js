export function createActivityHUD(callbacks){
 const ui=document.createElement('aside');ui.id='activities';ui.innerHTML=`<div class="activity-tools" aria-label="Herramientas"><button data-tool="walk">1 Paseo</button><button data-tool="wood">2 Hacha</button><button data-tool="hunt">3 Escopeta</button><button data-tool="saw">4 Motosierra</button></div><div class="activity-counts"><span id="wood-count"></span><span id="game-count"></span><button id="help-toggle">H · Cómo jugar</button><button id="sound-toggle">Sonido activo</button></div><div id="provision-actions"><button data-recipe="fuel">B · Añadir leña</button><button data-recipe="cook">Q · Asar carne</button><button data-recipe="eat">T · Comer ración</button></div><section id="activity-help"></section><p id="activity-prompt" role="status"></p><div id="work-progress" hidden><span></span></div>`;document.body.append(ui);
 ui.querySelectorAll('[data-recipe]').forEach(b=>b.addEventListener('click',()=>callbacks.recipe(b.dataset.recipe)));
 const reticle=document.createElement('div');reticle.id='aim-reticle';reticle.setAttribute('aria-hidden','true');document.body.append(reticle);
 const touch=document.body.classList.contains('touch-play');
 const wc=ui.querySelector('#wood-count'),gc=ui.querySelector('#game-count'),prompt=ui.querySelector('#activity-prompt'),help=ui.querySelector('#activity-help'),progress=ui.querySelector('#work-progress');let open=!touch,mode='';const text=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
 ui.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>callbacks.equip(b.dataset.tool)));ui.querySelector('#help-toggle').addEventListener('click',()=>{open=!open;help.hidden=!open;});ui.querySelector('#sound-toggle').addEventListener('click',()=>text(ui.querySelector('#sound-toggle'),callbacks.sound()?'Sonido activo':'Sonido apagado'));
 if(touch){
  ui.querySelector('#help-toggle').textContent='Ayuda';
  for(const button of ui.querySelectorAll('[data-tool],[data-recipe]'))button.textContent=button.textContent.replace(/^(?:[1-4] |[BQT] · )/,'');
 }
 let storyLabels=false;
 function update(s){
  ui.hidden=!s.active;
  if(s.story){
   if(!storyLabels){ui.querySelector('[data-tool=hunt]').textContent=touch?'Rifle':'3 Rifle';storyLabels=true;}
   for(const b of ui.querySelectorAll('[data-tool]'))b.hidden=b.dataset.tool!=='walk'&&!(b.dataset.tool==='wood'&&s.axe||b.dataset.tool==='hunt'&&s.rifle||b.dataset.tool==='saw'&&s.saw);
  }
 reticle.hidden=!(s.active&&s.mode==='hunt'&&!s.scoped);reticle.classList.toggle('on-target',!!s.target);text(wc,'Leña '+s.inventory.wood);text(gc,'Carne '+s.inventory.raw+' · Raciones '+(s.inventory.cooked+(s.inventory.stew||0)+(s.inventory.cured||0))+(s.vigor?' · Vigor '+s.vigor+' s':''));text(prompt,touch&&s.mode==='hunt'?'':s.prompt);progress.hidden=s.progress===null;progress.firstElementChild.style.width=(s.progress||0)*100+'%';
  const actions=ui.querySelector('#provision-actions');actions.hidden=!s.nearFire&&s.inventory.cooked===0;for(const b of actions.querySelectorAll('[data-recipe]')){const k=b.dataset.recipe;b.hidden=k!=='eat'&&!s.nearFire;b.disabled=k==='fuel'?s.inventory.wood===0:k==='cook'?(!s.lit||s.inventory.raw===0):s.inventory.cooked===0;}
  if(mode!==s.mode){mode=s.mode;open=!touch;for(const b of ui.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===mode));help.innerHTML=mode==='hunt'?'<h3>Cazar, paso a paso</h3><ol><li>Sal del pueblo por Casa la Cal.</li><li>Busca <b>jabalíes o ciervos</b>. Mantén pulsado el <b>botón derecho</b> para usar el visor o pulsa <b>Z</b> para activarlo y desactivarlo.</li><li>Mueve el ratón. Si no gira, <b>arrastra sobre el juego</b>.</li><li><b>E o clic</b> dispara. Acércate y <b>E</b> recoge la pieza.</li></ol><button id="goto-hunt">Empezar en el monte →</button>':mode==='saw'?'<h3>Motosierra</h3><p>Acércate a un árbol de las zonas de leña. <b>Mantén E o clic</b> mientras cortas. Espera a que caiga y pulsa <b>E</b> junto al tronco para recogerlo.</p>':mode==='wood'?'<h3>Cortar leña</h3><p>Pulsa <b>E</b> junto al tocón o a un árbol de las zonas de leña. Tres golpes parten un tronco; cuatro derriban un árbol. <b>4</b> cambia a motosierra.</p>':'<h3>Tu paseo</h3><p><b>WASD</b> caminar · <b>Shift</b> correr · ratón para mirar.</p><p><b>E</b> interactuar · <b>M</b> mapa · <b>H</b> ocultar ayuda · <b>G</b> mochila, recetas y guardar.</p><p>Bici delante de Casa la Cal 5: <b>E</b> para montar. Hay leña junto a la fuente y en el camino al bar. <b>E</b> enciende el asador con 1 leña; <b>B</b> añade combustible. <b>Q</b> asa carne y <b>T</b> come una ración para correr con vigor durante 90 s. <b>G</b> abre las alforjas, el leñero y otras recetas. El paseo se guarda automáticamente.</p>';if(s.story&&mode!=='hunt')help.textContent='E o Acción para interactuar. Abre el mapa con M para orientarte. Sigue el objetivo de Historia.';if(s.story)help.querySelector('#goto-hunt')?.remove();else help.querySelector('#goto-hunt')?.addEventListener('click',callbacks.hunt);}
  if(touch&&help.dataset.mode!==s.mode){
   help.dataset.mode=s.mode;
   const instructions={
    hunt:'Usa Visor para apuntar, Disparar y Acción para recoger una pieza.',
    saw:'Acércate a un árbol y mantén pulsado Acción para cortar.',
    wood:'Pulsa Acción junto a un tocón o un árbol de las zonas de leña.',
    walk:'Mueve el joystick y arrastra sobre el paisaje para mirar. Toca Acción para interactuar. El mapa muestra puntos de interés y la mochila guarda tus provisiones.',
   };
   const huntLink=help.querySelector('#goto-hunt');
   const description=document.createElement('p');
   description.textContent=instructions[s.mode];
   help.replaceChildren(description);
   if(huntLink)help.append(huntLink);
  }
  help.hidden=!open;
 }
 return{update,toggle:()=>{open=!open;help.hidden=!open;}};
}
