// Calle Valle · Google Street View, septiembre de 2024. Las etiquetas
// identifican la posición de cámara, no el número de la vivienda fotografiada.
export const VALLE_ROAD='way/282279493';
export const VALLE_STOPS=[
 {label:'53',pano:'3yiTw6FSrrvG7Tht4VzVZA',at:[148.08,21.16],detail:'Canto, arbolado podado y murete a la entrada oriental.'},
 {label:'49',pano:'Zdy4BpJbY3TKHMm00L0VaA',at:[138.42,23.41],detail:'Balcón corrido de tres huecos, bancos de piedra y balcones individuales en la casa contigua.'},
 {label:'37',pano:'Hg_ECTvVbhEnByBRvHIb7A',at:[109.56,32.02],detail:'Continuidad del adoquín y encuentro con el tramo de las casas altas.'},
 {label:'54',pano:'com3xH3dl2_NbAEvZHs5Rg',at:[97.02,38.51],detail:'Esquina de piedra con portón azul grisáceo, montantes superiores y balcón de forja.'},
 {label:'50',pano:'T8ulxyrczGvcqUlJBirO8w',at:[87.97,47.13],detail:'Casa ocre de esquina, zócalo de piedra oscura, balcones estrechos y pilón.'},
 {label:'23',pano:'wTMk1JI0T_hoio8Gucv9Wg',at:[73.39,62.10],detail:'Jardín detrás de murete, cancilla, revoco claro con recercados rojos.'},
 {label:'30',pano:'3XKAZztE2pac7_AMpGofKA',at:[58.49,75.19],detail:'Garaje bajo de portón blanco, anexos con alero y hastial de piedra.'},
 {label:'17',pano:'tx1r5cyA2_VBmBpR_kFHWQ',at:[39.94,92.23],detail:'Árboles de alineación, murete bajo rematado con teja y accesos de canto.'},
 {label:'15',pano:'yqBdp9LVWQu8mFmdfazKmg',at:[30.69,100.47],detail:'Testero de ladrillo, paño de hierba y rampa lateral de piedra.'},
 {label:'9',pano:'_Jnyhs540GrhPI91L4n-Bg',at:[13.80,111.52],detail:'Huecos pequeños y enrejados, bajantes, parches en el adoquín.'},
 {label:'Fuente',pano:'WZWODf-6cs_9wK7fY1-06A',at:[-12.99,123.58],detail:'El adoquín se abre y enlaza con el asfalto de la curva junto al lavadero.'}
];
export const VALLE_DESTINATIONS=[
 {id:'ref/valle-este',name:'Calle Valle · balcón corrido',x:139.12,z:24.34,yaw:1.76},
 {id:'ref/valle-pilon',name:'Calle Valle · cruce del pilón',x:86.94,z:50.64,yaw:1.81},
 {id:'ref/valle-fuente',name:'Calle Valle · hacia la fuente',x:13.24,z:111.97,yaw:1.95},
];

export function valleSections(points){
 if(points.length<2)return [];
 const length=(a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2]);
 const unit=(a,b)=>[(b[0]-a[0])/length(a,b),(b[2]-a[2])/length(a,b)];
 let distance=0;
 return points.map((p,i)=>{
  const prev=i?unit(points[i-1],p):unit(p,points[i+1]);
  const next=i<points.length-1?unit(p,points[i+1]):prev;
  const dot=1+prev[0]*next[0]+prev[1]*next[1];
  if(i)distance+=length(points[i-1],p);
  return {x:p[0],z:p[2],distance,nx:(prev[1]+next[1])/dot,nz:-(prev[0]+next[0])/dot};
 });
}

const shoulderLimits=[
 // local X, ancho a uno y otro lado de la franja, en metros
 [-23,2.1,2.1],[-12,2.2,2.85],[8,2.35,3.8],[34,2.5,3.6],
 [63,2.8,3.4],[86,2.4,3.9],[104,2.85,3.45],[131,2.35,3.65],[153,1.77,1.77]
];
export function valleWidths(x){
 const i=shoulderLimits.findIndex(p=>x<p[0]);
 if(i===0)return shoulderLimits[0].slice(1);
 if(i<0)return shoulderLimits.at(-1).slice(1);
 const a=shoulderLimits[i-1],b=shoulderLimits[i],f=(x-a[0])/(b[0]-a[0]);
 return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
}
