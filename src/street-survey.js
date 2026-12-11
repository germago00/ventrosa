// Coordinates in the game's local metric frame. Street View labels and OSM
// names do not always agree, so short finishes are located on the existing axes.
export const STREET_SURVEY=[
 {id:'serna',name:'La Serna',at:[-103.8,24.97],view:'VsNTkPZT5IWJfPoUngP3oA',note:'Street View llega al cruce desde Ando. Interior estimado a partir de la ortofoto y de las huellas.'},
 {id:'ando',name:'Ando',at:[-71.75,45.78],view:'oHKW2rfsAIwAyK_baPxyIQ',note:'Lajas oscuras, canaleta clara y pasos de cemento en el callejón del 22. En el 18, ladrillo, zócalo de laja y balcón con balaustres sobre el portón.'},
 {id:'rio',name:'Río',at:[37.17,-49.25],view:'0Jp3IQwbRvsZBjYGauI2sA',note:'Acceso con canto y hierba, muretes escalonados y casa alta de esquina con arco lateral.'},
 {id:'llano',name:'Llano',at:[120.28,-103.47],view:'Ouy_K-_qwFn7YQbMs8yGjg',note:'Plazoleta de adoquín gris, pilón contra el murete, bancos y dos frentes contrastados.'},
 {id:'placita',name:'Placita',at:[144.81,-142.68],view:'Cj35hzuunrzc-7gxwNBRPA',note:'Asfalto en el cruce, hierba junto al murete y casa crema con garaje oscuro y porche cubierto frente a la ladera.'},
 {id:'fuentevilla',name:'Fuentevilla',at:[188.23,-198.03],view:'aB2T3vM5-C8pkbI47Id-vA',note:'Hormigón envejecido con canaleta. Mampostería, ventanucos enrejados y puerta de madera del nº 12.'},
 {id:'tentetieso',name:'Tentetieso',at:[75.97,-178.02],view:'TAyCg2IfffBRC3BGYBYYWA',note:'Hormigón rayado transversal, junta longitudinal, muro seco y hierba al pie de la iglesia.'},
];
export const STREET_DESTINATIONS=STREET_SURVEY.map(({id,name,at:[x,z]})=>({id:'ref/survey-'+id,name:'Calle '+name,x,z}));

const ANDO='way/377106183', RIO='way/793422976';
export function surveyedSurface(road,x,z){
 switch(road.id){
  case 'way/386037717': return {finish:'serna',width:road.width};
  case 'way/462818753': return {finish:'andoLane',width:2.55};
  case ANDO:
   if(x>108&&x<139&&z<-84&&z>-126)return {finish:'llano',width:road.width};
   if(z<-128&&z>-159)return {finish:'placita',width:road.width};
   if(x>-76&&x<-47&&z>20&&z<54)return {finish:'ando',width:road.width};
   break;
  case RIO:
   if(x<55&&z>-61)return {finish:'rio',width:road.width};
   if(z<-116&&z>-151)return {finish:'rioUpper',width:road.width};
   break;
  case 'way/793422977':
   if(z<-154)return {finish:'fuentevilla',width:road.width};
   if(x<170&&z<-125)return {finish:'fuentevilla',width:road.width};
   break;
  case 'way/793422979':
   if(x>48)return {finish:'tentetieso',width:road.width};
   break;
 }
 return null;
}
