export function loadProvisions(saved={}){
 const count=v=>Math.max(0,Math.min(999999,Math.floor(Number(v)||0)));
 return{wood:count(saved.wood),game:count(saved.game),raw:count(saved.raw??count(saved.game)*2),cooked:count(saved.cooked),eaten:count(saved.eaten),bikeWood:Math.min(12,count(saved.bikeWood)),stackWood:count(saved.stackWood),stew:count(saved.stew),cured:count(saved.cured),bread:count(saved.bread)};
}
export function useProvision(inventory,recipe,{near=false,lit=false,nearBike=false,nearStock=false}={}){
 if(recipe==='eat-bread'){
  if(!inventory.bread)return {ok:false,message:'No tienes pan en la mochila.'};
  inventory.bread--;inventory.eaten++;
  return {ok:true,seconds:45,message:'Pan comido · 45 segundos de vigor.'};
 }
 if(['bike-load','bike-unload','stack-store','stack-take'].includes(recipe)){
  const bike=recipe.startsWith('bike'),load=recipe==='bike-load'||recipe==='stack-store',key=bike?'bikeWood':'stackWood';if(!(bike?nearBike:nearStock))return{ok:false,message:bike?'Acércate a la bici y detente.':'Acércate al leñero junto a la fuente.'};const qty=Math.min(bike?3:5,load?inventory.wood:inventory[key],load&&bike?12-inventory.bikeWood:999999-(load?inventory[key]:inventory.wood));if(qty<=0)return{ok:false,message:load&&bike&&inventory.bikeWood===12?'Las alforjas están llenas (12 leñas).':'No hay leña disponible para ese traslado.'};inventory.wood+=load?-qty:qty;inventory[key]+=load?qty:-qty;return{ok:true,message:qty+' leñas '+(load?'guardadas en ':'recuperadas de ')+(bike?'las alforjas.':'el leñero.')};
 }
 if(['stew','cure'].includes(recipe)){if(!near||!lit)return{ok:false,message:'Acércate al asador encendido.'};const raw=recipe==='stew'?2:1;if(inventory.raw<raw||inventory.wood<1)return{ok:false,message:recipe==='stew'?'Necesitas 2 carnes crudas y 1 leña.':'Necesitas 1 carne cruda y 1 leña.'};inventory.raw-=raw;inventory.wood--;inventory[recipe==='stew'?'stew':'cured']+=2;return{ok:true,message:recipe==='stew'?'Dos raciones de guiso preparadas.':'Dos raciones de carne ahumada preparadas.'};}
 if(recipe==='fuel'){if(!near)return{ok:false,message:'Acércate al asador.'};if(inventory.wood<1)return{ok:false,message:'Necesitas 1 de leña. Hay junto a la fuente y en el camino al bar.'};inventory.wood--;return{ok:true,seconds:120,message:'1 de leña → 2 minutos de fuego.'};}
 if(recipe==='cook'){if(!near)return{ok:false,message:'Acércate al asador.'};if(!lit)return{ok:false,message:'Enciende el asador con E. B añade leña.'};if(inventory.raw<1)return{ok:false,message:'Necesitas carne cruda. Puedes conseguirla en el monte.'};inventory.raw--;inventory.cooked++;return{ok:true,message:'Carne asada guardada. T para comer una ración.'};}
 if(['eat','eat-stew','eat-cured'].includes(recipe)){const key=recipe==='eat-stew'?'stew':recipe==='eat-cured'?'cured':inventory.cooked?'cooked':inventory.stew?'stew':'cured';if(inventory[key]<1)return{ok:false,message:'No tienes esa ración. Cocina carne en el asador.'};inventory[key]--;inventory.eaten++;const seconds=key==='stew'?150:key==='cured'?120:90;return{ok:true,seconds,message:'Ración consumida · '+seconds+' segundos de vigor.'};}
 return{ok:false,message:'Acción desconocida.'};
}
