const cadastral={
  'VT-922945-1':'2472001WM1627S', 'VT-922945-3':'2472002WM1627S',
  'VT-922955':'2472003WM1627S', 'VT-917936':'2472004WM1627S',
  'VT-917531':'2472005WM1627S', 'VT-917952':'2472006WM1627S', 'VT-922947':'2372610WM1627S'
};
const landmarks={church:'Iglesia',fronton:'Frontón',clock:'Torre del reloj',lavadero:'Lavadero y fuente de los Tres Caños','bar-red':'Bar de la Revilla · fachada roja','bar-yellow':'Bar de la Revilla · fachada ocre'};
const plazaLabels={923434:'Ayuntamiento',922942:'Casa junto al Ayuntamiento'};
const extensions={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};

export function buildingRecords(structures,pois){
  const records=new Map();
  for(const house of structures){
    const id=house.addressParcel?`VT-${house.sourceBtaId}-${house.id%10}`:`VT-${house.reference?.sourceId??house.id}`;
    const record=records.get(id)??{id,x:house.x,z:house.z,rings:[],label:house.reference?.address??landmarks[house.special??house.reference?.type]??plazaLabels[house.id]??'',cadastral:cadastral[id]??''};
    record.rings.push(house.ring);
    records.set(id,record);
  }
  const clock=pois.find(place=>place.id==='way/447732010');
  if(clock&&![...records.values()].some(record=>record.label===landmarks.clock)){
    const {x,z}=clock,id='VT-OSM-447732010';
    records.set(id,{id,x,z,rings:[[[x-2,z-2],[x+2,z-2],[x+2,z+2],[x-2,z+2]]],label:landmarks.clock,cadastral:''});
  }
  return [...records.values()].sort((first,second)=>first.id.localeCompare(second.id,'es',{numeric:true}));
}

function openStore(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('ventrosa-building-catalog',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('photos',{keyPath:'key'}).createIndex('building','building');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('Almacén ocupado'));
  });
}

function photoTransaction(database,mode,operation){
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction('photos',mode);
    const request=operation(transaction.objectStore('photos'));
    transaction.oncomplete=()=>resolve(request.result);
    transaction.onabort=()=>reject(transaction.error);
  });
}

const fold=text=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const pathFor=points=>points.map(([x,z])=>`${x},${z}`).join(' ');

export function createBuildingCatalog({env,button,position,canOpen,onOpen,onClose}){
  const records=buildingRecords(env.structures,env.mapData.pois),byId=new Map(records.map(record=>[record.id,record]));
  const temporary=new Map(),pictureURLs=[];
  const dialog=document.createElement('dialog');
  dialog.id='building-catalog';
  dialog.setAttribute('aria-labelledby','building-catalog-title');
  dialog.innerHTML=`<div class="catalog-heading"><div><div class="eyebrow">VENTROSA · ARCHIVO DE FACHADAS</div><h2 id="building-catalog-title">Edificios del paseo</h2></div><button class="close" type="button" data-close aria-label="Cerrar edificios">×</button></div>
  <div class="catalog-body"><div><svg class="catalog-map" role="img" aria-label="Mapa de edificios. También puedes seleccionarlos en la lista."></svg><div class="catalog-map-actions"><button type="button" data-zoom>Acercar al edificio</button><button type="button" data-overview>Ver todo</button><button type="button" data-nearby>Edificio más cercano</button></div></div>
  <div class="catalog-details"><label>Buscar por número, calle o referencia<input type="search" placeholder="Ej. Revilla 23"></label><label>Selecciona un edificio<select></select></label>
  <div class="catalog-record"><h3 data-number></h3><div data-address></div><small data-ref></small></div>
  <label>Vista de la foto<select data-view><option value="fachada">Fachada principal</option><option value="esquina">Esquina / lateral</option><option value="detalle">Detalle</option><option value="cubierta">Cubierta / trasera</option></select></label>
  <label>Añadir fotos a esta ficha<input type="file" accept="image/jpeg,image/png,image/webp" multiple></label>
  <p class="catalog-note">Las fotos añadidas aquí quedan en este navegador. Descárgalas con el número del edificio para guardarlas o enviarlas. Sirven de referencia para modelar la fachada.</p>
  <p role="status" class="catalog-status"></p><div class="catalog-gallery"></div></div></div>`;
  document.body.append(dialog);
  const find=selector=>dialog.querySelector(selector);
  const map=find('svg'),picker=find('select'),search=find('input[type=search]'),fileInput=find('input[type=file]'),gallery=find('.catalog-gallery'),status=find('.catalog-status');
  const svg=(tag,attrs,parent=map)=>{
    const element=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))element.setAttribute(key,value);
    parent.append(element);return element;
  };
  const vertices=records.flatMap(record=>record.rings.flat());
  const xs=vertices.map(([x])=>x),zs=vertices.map(([,z])=>z),margin=24;
  const west=Math.min(...xs)-margin,north=Math.min(...zs)-margin;
  const overview=[west,north,Math.max(...xs)+margin-west,Math.max(...zs)+margin-north];
  const outlines=new Map();
  for(const water of env.mapData.water)svg('polyline',{points:pathFor(water.points),class:'catalog-water','stroke-width':water.width});
  for(const road of env.mapData.roads)svg('polyline',{points:pathFor(road.points.map(([x,,z])=>[x,z])),class:'catalog-road','stroke-width':road.width});
  for(const record of records){
    const group=svg('g',{'data-id':record.id,class:'catalog-outline'});
    for(const ring of record.rings)svg('polygon',{points:pathFor(ring)},group);
    svg('title',{},group).textContent=[record.id,record.label].filter(Boolean).join(' · ');
    outlines.set(record.id,group);
  }
  const marker=svg('circle',{r:3,class:'catalog-position'});
  const viewBox=box=>map.setAttribute('viewBox',box.join(' '));
  viewBox(overview);
  let selected,storePromise,sharedPromise,generation=0;
  const store=()=>storePromise??=openStore().catch(()=>null);
  const shared=()=>sharedPromise??=(location.protocol==='file:'?Promise.resolve({}):fetch('./assets/building-photos/index.json').then(response=>response.ok?response.json():{}).catch(()=>({})));
  const clearGallery=()=>{gallery.replaceChildren();for(const url of pictureURLs.splice(0))URL.revokeObjectURL(url);};

  function fillPicker(query=''){
    const words=fold(query).trim().split(/\s+/);
    const filtered=records.filter(record=>words.every(word=>fold(`${record.id} ${record.label} ${record.cadastral}`).includes(word)));
    picker.replaceChildren(...filtered.map(record=>new Option([record.id,record.label].filter(Boolean).join(' · '),record.id)));
    if(filtered.includes(selected))picker.value=selected.id;
    else if(filtered.length)choose(filtered[0]);
    else{picker.add(new Option('Sin coincidencias',''));choose(null);}
  }

  function choose(record){
    if(selected&&selected!==record)outlines.get(selected.id).classList.remove('selected');
    selected=record;
    if(record){picker.value=record.id;outlines.get(record.id).classList.add('selected');}
    find('[data-number]').textContent=record?.id??'Sin coincidencias';
    find('[data-address]').textContent=record?(record.label||'Dirección pendiente de identificar'):'';
    find('[data-ref]').textContent=record?(record.cadastral?`Referencia de parcela: ${record.cadastral}`:'Sin referencia catastral vinculada'):'';
    fileInput.disabled=!record;find('[data-zoom]').disabled=!record;
    status.textContent='';
    refreshGallery(record);
  }

  async function refreshGallery(record){
    const revision=++generation;
    clearGallery();
    if(!record)return;
    const database=await store();
    const [local,published]=await Promise.all([
      database?photoTransaction(database,'readonly',table=>table.index('building').getAll(record.id)).catch(()=>{if(revision===generation)status.textContent='No se pudieron leer las fotos guardadas en este navegador.';return [];}):[],
      shared()
    ]);
    if(revision!==generation||!dialog.open)return;
    const manifest=published?.[record.id];
    for(const filename of Array.isArray(manifest)?manifest:[]){
      if(typeof filename!=='string'||!filename.startsWith(`${record.id}_`)||!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(filename))continue;
      addCard({filename,url:`./assets/building-photos/${record.id}/${filename}`,caption:'Foto publicada'});
    }
    for(const entry of [...local,...[...temporary.values()].filter(item=>item.building===record.id)]){
      const url=URL.createObjectURL(entry.blob);
      pictureURLs.push(url);
      addCard({filename:entry.filename,url,caption:entry.view,entry,database});
    }
    if(!gallery.childElementCount){const note=document.createElement('p');note.textContent='Todavía no hay fotos en esta ficha.';gallery.append(note);}
  }

  function addCard({filename,url,caption,entry,database}){
    const card=document.createElement('figure'),image=document.createElement('img'),label=document.createElement('figcaption'),download=document.createElement('a');
    image.src=url;image.alt=`${caption} de ${selected.id}`;image.loading='lazy';image.decoding='async';label.textContent=caption;
    download.href=url;download.download=filename;download.textContent='Descargar';card.append(image,label,download);
    if(entry){
      const remove=document.createElement('button');remove.type='button';remove.textContent='Quitar';
      remove.onclick=async()=>{
        try{if(temporary.has(entry.key))temporary.delete(entry.key);else await photoTransaction(database,'readwrite',table=>table.delete(entry.key));if(selected?.id===entry.building)refreshGallery(selected);}
        catch{status.textContent='No se pudo quitar la foto.';}
      };
      card.append(' · ',remove);
    }
    gallery.append(card);
  }

  fileInput.onchange=async()=>{
    const record=selected,files=[...fileInput.files],view=find('[data-view]').value;
    fileInput.value='';
    if(!record||!files.length)return;
    const database=await store();
    let saved=0,skipped=0,volatile=0;
    for(const file of files){
      const extension=extensions[file.type];
      if(!extension||file.size>12*1024*1024||!file.size){skipped++;continue;}
      const suffix=globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;
      const key=`${record.id}_${view}_${suffix}`,entry={key,building:record.id,filename:`${key}.${extension}`,view,blob:file};
      try{if(!database)throw new Error('Almacén no disponible');await photoTransaction(database,'readwrite',table=>table.put(entry));saved++;}
      catch{temporary.set(key,entry);volatile++;}
    }
    if(selected===record&&dialog.open){
      status.textContent=[saved?`${saved} guardadas.`:'',volatile?`${volatile} solo en esta sesión; descárgalas antes de cerrar la página.`:'',skipped?`${skipped} omitidas (JPG, PNG o WebP; hasta 12 MB por foto).`:''].filter(Boolean).join(' ');
      refreshGallery(record);
    }
  };

  function selectVisible(record){
    if(search.value){search.value='';fillPicker();}
    choose(record);
  }
  function nearest(){
    const point=position();
    return records.reduce((best,record)=>Math.hypot(point.x-record.x,point.z-record.z)<Math.hypot(point.x-best.x,point.z-best.z)?record:best);
  }
  map.addEventListener('click',event=>{const record=byId.get(event.target.closest('[data-id]')?.dataset.id);if(record)selectVisible(record);});
  find('[data-zoom]').onclick=()=>{if(selected)viewBox([selected.x-53,selected.z-53,106,106]);};
  find('[data-overview]').onclick=()=>viewBox(overview);
  find('[data-nearby]').onclick=()=>{selectVisible(nearest());find('[data-zoom]').click();};
  search.oninput=()=>fillPicker(search.value);
  picker.onchange=()=>choose(byId.get(picker.value));
  find('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('cancel',event=>{event.preventDefault();dialog.close();});
  dialog.onclose=()=>{generation++;clearGallery();onClose();};

  function open(){
    if(dialog.open||!canOpen())return;
    onOpen();
    dialog.showModal();
    const point=position();
    marker.setAttribute('cx',point.x);marker.setAttribute('cy',point.z);
    if(!selected){fillPicker();selectVisible(nearest());}else refreshGallery(selected);
    search.focus();
  }
  button.onclick=open;
  button.disabled=false;
  return{open,isOpen:()=>dialog.open};
}
