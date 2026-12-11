import {ARCHIVE_STOPS} from './archive-route.js';
import * as THREE from 'three';
import {COMPARISON_VIEWS} from './reference-comparison.js';
import {PLAZA_SHOTS} from './plaza-demo.js';

export function createPhotoMode({camera,renderer,scene,env,photos,bundled,archiveImages,canOpen,onOpen,onClose,showAvatar,comparison}){
 const shot=camera.clone(),surveyCamera=new THREE.OrthographicCamera(-265,265,265,-265,.05,1600),base=new THREE.Vector3(),forward=new THREE.Vector3(),angles=new THREE.Spherical(),aim=new THREE.Vector3();
 const button=document.createElement('button');button.type='button';button.className='pill';button.textContent='Modo foto';button.title='Modo foto (P)';
 document.querySelector('.hud nav').prepend(button);
 const panel=document.createElement('section');panel.id='photo-studio';panel.hidden=true;panel.setAttribute('aria-label','Modo foto');
 panel.innerHTML=`
 <div class="photo-controls">
  <div class="photo-heading"><div><div class="eyebrow">VENTROSA · ENCUADRE Y REFERENCIA</div><h2>Modo foto</h2></div><button type="button" class="close" data-close aria-label="Volver al paseo">×</button></div>
  <div class="photo-options">
   <label>Lugar <select data-view aria-label="Lugar"><option value="here">Vista actual</option></select></label>
   <button type="button" data-archive>Ruta de fotos</button><label>Referencia <select data-ref aria-label="Foto de referencia"><option value="">Sin foto</option></select></label>
   <label class="photo-file">Abrir foto tuya <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" aria-label="Abrir foto tuya"></label>
   <label class="photo-person"><input type="checkbox" data-avatar> Mostrar personaje</label>
  </div>
  <div class="photo-options photo-sliders">
   <label>Desplazar <input data-side type="range" min="-12" max="12" step=".1" value="0"></label>
   <label>Distancia <input data-depth type="range" min="-15" max="15" step=".1" value="0"></label>
   <label>Altura <input data-height type="range" min="-3" max="10" step=".05" value="0"></label>
   <label>Giro <input data-yaw type="range" min="-180" max="180" step=".5" value="0"></label>
   <label>Inclinación <input data-pitch type="range" min="-65" max="65" step=".5" value="0"></label>
   <label>Ángulo <input data-fov type="range" min="23" max="92" step=".5" value="62"></label>
  </div>
  <div class="photo-options photo-footer"><button type="button" data-reset>Restablecer</button><button type="button" data-download>Guardar PNG</button><a data-credit target="_blank" rel="noreferrer" hidden>Fuente</a><a data-license target="_blank" rel="noreferrer" hidden>Licencia</a><span data-status role="status">Arrastra la vista para orientar la cámara. Esc para volver.</span></div>
 </div>
 <div class="photo-stage"><div class="photo-preview" hidden><img alt="Fotografía de referencia"></div><div class="photo-model" aria-label="Vista de la maqueta"></div></div>`;
 document.body.append(panel);
 const get=selector=>panel.querySelector(selector);
 const position=get('[data-view]'),reference=get('[data-ref]'),file=get('input[type=file]'),preview=get('.photo-preview'),model=get('.photo-model'),img=get('img'),avatar=get('[data-avatar]'),status=get('[data-status]');
 const inputs=Object.fromEntries(['side','depth','height','yaw','pitch','fov'].map(name=>[name,get('[data-'+name+']')]));
 for(const item of COMPARISON_VIEWS){
  position.add(new Option(item.label,item.id));
  if(bundled)reference.add(new Option(item.label,item.id));
 }
 for(const item of ARCHIVE_STOPS){position.add(new Option(item.label,item.id));reference.add(new Option(item.label,item.id));}
 if(comparison)for(const item of PLAZA_SHOTS)position.add(new Option(item.label,item.id));
 let active=false,localURL='',drag=null,sourceName='Vista actual',capturing=false;
 let snapshot,activeArchive=null,nearStation=null;
 const glCanvas=renderer.domElement;
 const helper=new THREE.Vector3(),v=new THREE.Vector4(),scissor=new THREE.Vector4();
 function applyReference(){
  const record=COMPARISON_VIEWS.find(item=>item.id===reference.value),archive=ARCHIVE_STOPS.find(item=>item.id===reference.value);
  const url=reference.value==='local'?localURL:archive?(archiveImages?.[archive.filename]||'./assets/archive/'+archive.filename):record?(photos?.[record.photo]||'./assets/references25/'+record.photo):'';
  preview.hidden=!url;
  if(url){img.src=url;}else img.removeAttribute('src');
  const credit=get('[data-credit]'),license=get('[data-license]');
  credit.hidden=license.hidden=!archive;
  if(archive){credit.href=archive.source;credit.textContent=archive.credit;license.href=archive.license;status.textContent=archive.note;}
  else{credit.removeAttribute('href');license.removeAttribute('href');status.textContent='Arrastra la vista para orientar la cámara. Esc para volver.';}
 }
 reference.onchange=applyReference;
 file.onchange=()=>{
  const picture=file.files[0];file.value='';
  if(!picture)return;
  if(!/^image\/(jpeg|png|webp|avif|gif)$/.test(picture.type)){status.textContent='Elige una imagen JPG, PNG, WebP, AVIF o GIF.';return;}
  if(localURL)URL.revokeObjectURL(localURL);
  localURL=URL.createObjectURL(picture);
  if(!reference.querySelector('option[value=local]'))reference.add(new Option('Mi foto','local'));
  reference.value='local';applyReference();
  status.textContent='Tu foto se abre aquí y se queda en este navegador.';
 };
 img.onerror=()=>{preview.hidden=true;status.textContent='No se pudo abrir la referencia.';};
 img.onload=()=>{if(reference.value)preview.hidden=false;};
 function preset(){
  const fixed=comparison&&PLAZA_SHOTS.find(item=>item.id===position.value);
  const match=COMPARISON_VIEWS.find(item=>item.id===position.value);
  activeArchive=ARCHIVE_STOPS.find(item=>item.id===position.value)||null;
  if(activeArchive?.aerial){base.fromArray(activeArchive.aerial.eye);forward.set(0,-1,0);sourceName=activeArchive.label;}
  else if(activeArchive){const {eye,aim:target,height}=activeArchive;base.set(eye[0],env.ground(...eye)+1.85,eye[1]);aim.set(target[0],env.ground(...target)+height,target[1]);forward.subVectors(aim,base).normalize();sourceName=activeArchive.label;}
  else if(fixed){base.fromArray(fixed.eye);aim.fromArray(fixed.target);forward.subVectors(aim,base).normalize();sourceName=fixed.label;}
  else if(match){base.set(match.eye[0],env.ground(...match.eye)+1.70,match.eye[1]);aim.set(match.aim[0],env.ground(...match.aim)+match.height,match.aim[1]);forward.subVectors(aim,base).normalize();sourceName=match.label;}
  else{base.copy(snapshot.position);forward.copy(snapshot.direction);sourceName='Vista actual';}
  for(const name of ['side','depth','height','yaw','pitch'])inputs[name].value=0;
  inputs.fov.value=activeArchive?.fov??fixed?.fov??match?.fov??snapshot.fov;
  for(const name of ['yaw','pitch','height'])inputs[name].disabled=!!activeArchive?.aerial;
 }
 position.onchange=()=>{preset();if(activeArchive||bundled&&position.value!=='here'&&reference.value!=='local'){reference.value=position.value;applyReference();}};
 get('[data-archive]').onclick=()=>{const index=ARCHIVE_STOPS.findIndex(item=>item.id===position.value);position.value=ARCHIVE_STOPS[(index+1)%ARCHIVE_STOPS.length].id;position.onchange();};
 get('[data-reset]').onclick=preset;
 avatar.onchange=()=>showAvatar(avatar.checked);
 model.onpointerdown=event=>{if(event.button!==0)return;drag={x:event.clientX,y:event.clientY};model.setPointerCapture(event.pointerId);};
 model.onpointermove=event=>{if(!drag)return;inputs.yaw.value=THREE.MathUtils.clamp(Number(inputs.yaw.value)-(event.clientX-drag.x)*.22,-180,180);inputs.pitch.value=THREE.MathUtils.clamp(Number(inputs.pitch.value)-(event.clientY-drag.y)*.19,-65,65);drag={x:event.clientX,y:event.clientY};};
 model.onpointerup=model.onpointercancel=model.onlostpointercapture=()=>{drag=null;};
 model.onwheel=event=>{event.preventDefault();inputs.fov.value=THREE.MathUtils.clamp(Number(inputs.fov.value)+event.deltaY*.041,23,92);};
 function view(){
  if(!active)return null;
  if(activeArchive?.aerial){
   surveyCamera.position.copy(base);
   surveyCamera.position.x+=Number(inputs.side.value);surveyCamera.position.z-=Number(inputs.depth.value);
   surveyCamera.zoom=THREE.MathUtils.clamp(activeArchive.fov/Number(inputs.fov.value),.60,2);
   surveyCamera.updateProjectionMatrix();surveyCamera.up.set(0,0,-1);surveyCamera.lookAt(surveyCamera.position.x,surveyCamera.position.y-10,surveyCamera.position.z);
   return surveyCamera;
  }
  shot.position.copy(base).addScaledVector(helper.set(forward.x,0,forward.z).normalize(),Number(inputs.depth.value));
  shot.position.addScaledVector(helper.set(-forward.z,0,forward.x).normalize(),Number(inputs.side.value));
  shot.position.y+=Number(inputs.height.value);
  angles.setFromVector3(forward);
  angles.theta+=THREE.MathUtils.degToRad(Number(inputs.yaw.value));
  angles.phi=THREE.MathUtils.clamp(angles.phi-THREE.MathUtils.degToRad(Number(inputs.pitch.value)),.04,Math.PI-.04);
  shot.lookAt(aim.copy(shot.position).add(helper.setFromSpherical(angles)));
  shot.fov=Number(inputs.fov.value);
  return shot;
 }
 function render(){
  if(!active)return false;
  const r=model.getBoundingClientRect();
  if(r.width<2||r.height<2)return false;
  const aspect=activeArchive?.aerial?1:!preview.hidden&&img.naturalWidth?img.naturalWidth/img.naturalHeight:r.width/r.height;
  const width=Math.min(r.width,r.height*aspect),height=width/aspect;
  const x=r.left+(r.width-width)/2,y=innerHeight-r.bottom+(r.height-height)/2;
  const previousColor=renderer.getClearColor(new THREE.Color()),previousAlpha=renderer.getClearAlpha();
  renderer.setScissorTest(false);
  renderer.setViewport(0,0,innerWidth,innerHeight);
  renderer.setClearColor(0xe4e1d4,1);renderer.clear();
  renderer.setClearColor(previousColor,previousAlpha);
  const renderView=view();if(renderView.isPerspectiveCamera){renderView.aspect=aspect;renderView.updateProjectionMatrix();}renderer.setViewport(x,y,width,height);renderer.setScissor(x,y,width,height);
  renderer.setScissorTest(true);renderer.render(scene,renderView);renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);
  return true;
 }
 function download(){
  if(!active||capturing)return;
  capturing=true;
  try{
   const renderView=view(),aspect=renderView.isOrthographicCamera?1:shot.aspect,ratio=renderer.getPixelRatio(),size=renderer.getSize(new THREE.Vector2());
   const width=Math.max(1,Math.round(aspect>=1?1600:1600*aspect)),height=Math.max(1,Math.round(aspect>=1?1600/aspect:1600));
   renderer.getViewport(v);renderer.getScissor(scissor);const test=renderer.getScissorTest();
   let data;
   try{
    renderer.setPixelRatio(1);renderer.setSize(width,height,false);renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);
    shot.aspect=width/height;shot.updateProjectionMatrix();renderer.render(scene,renderView);data=glCanvas.toDataURL('image/png');
   }finally{
    renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false);renderer.setViewport(v);renderer.setScissor(scissor);renderer.setScissorTest(test);shot.aspect=aspect;shot.updateProjectionMatrix();
   }
   const link=document.createElement('a');link.download='Ventrosa-'+sourceName.normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-zA-Z0-9]+/g,'-')+'.png';link.href=data;link.click();status.textContent='PNG guardado sin la interfaz ni la foto de referencia.';
  }catch{status.textContent='El navegador no pudo exportar la captura.';}
  finally{capturing=false;}
 }
 get('[data-download]').onclick=download;
 function close(){
  if(!active)return;
  active=false;panel.hidden=true;drag=null;document.body.classList.remove('photo-studio-active');renderer.setScissorTest(false);
  onClose();
 }
 function open(archive=false,viewId=''){
  if(active||!canOpen())return;
  snapshot={position:camera.position.clone(),direction:camera.getWorldDirection(new THREE.Vector3()),fov:camera.fov};
  onOpen();active=true;panel.hidden=false;avatar.checked=false;showAvatar(false);
  position.value=viewId||(archive?'plaza':'here');preset();
  if(activeArchive)reference.value=activeArchive.id;
  else if(archive&&bundled)reference.value='plaza';
  else if(ARCHIVE_STOPS.some(item=>item.id===reference.value))reference.value='';
  applyReference();
  document.body.classList.add('photo-studio-active');get('[data-close]').focus();
 }
 if(comparison){
  const toggle=document.createElement('button');toggle.type='button';toggle.className='demo-ab';
  get('.photo-footer').prepend(toggle);comparison.bind(toggle);
 }
 const stationButton=document.createElement('button');stationButton.type='button';stationButton.className='pill archive-station';stationButton.hidden=true;
 stationButton.onclick=()=>{if(nearStation)open(false,nearStation.id);};document.body.append(stationButton);
 function updateStation(p,enabled){
  nearStation=enabled&&!active?ARCHIVE_STOPS.find(({station:[x,z]})=>Math.hypot(p.x-x,p.z-z)<4.0):null;
  stationButton.hidden=!nearStation;
  if(nearStation){const label='Ver foto · '+nearStation.label;if(stationButton.textContent!==label)stationButton.textContent=label;}
 }
 const routeButton=document.createElement('button');routeButton.type='button';routeButton.className='pill';routeButton.textContent='Ruta de fotos';routeButton.onclick=()=>open(false,ARCHIVE_STOPS[0].id);document.querySelector('.hud nav').prepend(routeButton);
 button.onclick=()=>open();get('[data-close]').onclick=close;
 function handleKey(event){
  if(!active)return false;
  if(event.code==='Escape'||(!event.repeat&&!event.target.matches?.('input,select')&&['KeyP','KeyV'].includes(event.code))){close();event.preventDefault();}
  return true;
 }
 return{open,handleKey,view,render,updateStation,active:()=>active};
}
