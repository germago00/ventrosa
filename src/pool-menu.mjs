export const POOL_INGREDIENTS={
 Agua:{color:0x9ac4bf,measure:1},
 Mosto:{color:0xa45059,measure:1},
 Café:{color:0x634737,measure:.65},
 Leche:{color:0xf2e5cf,measure:.6},
 Limón:{color:0xe9bf58,measure:.25},
 Naranja:{color:0xf69b47,measure:.8},
 Ginebra:{color:0xa7c6ba,measure:.35},
 Ron:{color:0xca8743,measure:.35},
 Whisky:{color:0xbe753a,measure:.45},
 Tónica:{color:0xc2ded4,measure:1},
 Soda:{color:0xa5d1ce,measure:.9},
 Almíbar:{color:0xe7d2a7,measure:.18},
 Angostura:{color:0x813924,measure:.04},
 Hielo:{color:0xbadce4,measure:0},
};
export const POOL_METHODS={direct:'Directo',shake:'Agitar',stir:'Remover'};
export const POOL_GLASSES={tall:'Vaso alto',low:'Vaso bajo',cup:'Copa'};

const menu=[
 {customer:'Elena',drink:'Limonada con naranja',ingredients:['Agua','Limón','Naranja','Hielo'],method:'stir',glass:'tall'},
 {customer:'Javier',drink:'Mosto frío',ingredients:['Mosto','Hielo'],method:'direct',glass:'tall'},
 {customer:'Nuria',drink:'Gimlet de limón',ingredients:['Ginebra','Limón','Almíbar','Hielo'],method:'shake',glass:'cup'},
 {customer:'Pablo',drink:'Old Fashioned',ingredients:['Whisky','Almíbar','Angostura','Hielo'],method:'stir',glass:'low'},
 {customer:'Clara',drink:'Ron naranja',ingredients:['Ron','Naranja','Limón','Hielo'],method:'shake',glass:'tall'},
 {customer:'Elena',drink:'Gintonic de limón',ingredients:['Ginebra','Tónica','Limón','Hielo'],method:'direct',glass:'tall'},
 {customer:'Pablo',drink:'Café con leche',ingredients:['Café','Leche'],method:'stir',glass:'low'},
 {customer:'Clara',drink:'Daiquiri del valle',ingredients:['Ron','Limón','Almíbar','Hielo'],method:'shake',glass:'cup'},
 {customer:'Nuria',drink:'Naranja con soda',ingredients:['Naranja','Soda','Hielo'],method:'direct',glass:'tall'},
 {customer:'Javier',drink:'Mosto especiado',ingredients:['Mosto','Soda','Angostura','Naranja','Hielo'],method:'stir',glass:'tall'},
 {customer:'Clara',drink:'Café con hielo',ingredients:['Café','Hielo'],method:'direct',glass:'low'},
 {customer:'Pablo',drink:'Sour de naranja',ingredients:['Whisky','Naranja','Limón','Almíbar','Hielo'],method:'shake',glass:'low'},
];
export const POOL_ORDERS=menu.slice(0,5);
export const POOL_EXTRA_ORDERS=menu.slice(5);

export function poolOrderError(order,ingredients,method,glass){
 const selection=new Set(ingredients);
 if(selection.size!==order.ingredients.length||!order.ingredients.every(item=>selection.has(item)))return 'Revisa los ingredientes del pedido. Puedes vaciar el vaso y volver a prepararlo.';
 if(glass!==order.glass)return 'Cambia a '+POOL_GLASSES[order.glass].toLowerCase()+'.';
 if(method!==order.method)return order.method==='direct'?'Este pedido se sirve directo.':'Este pedido necesita '+POOL_METHODS[order.method].toLowerCase()+' la mezcla después de añadir los ingredientes.';
 return '';
}
