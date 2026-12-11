import * as THREE from 'three';

export function createFountainFlow(scene,jets){
 if(!jets?.length)return null;
 const geometry=new THREE.BufferGeometry(),positions=new Float32Array(jets.length*(5+16)*6),colors=new Float32Array(positions.length);
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 const bright=new THREE.Color(0xe4ebe2),pool=new THREE.Color(0xbdc7b1);
 for(let i=0;i<jets.length;i++){
  for(let j=0;j<21;j++)for(let end=0;end<2;end++)(j<5?bright:pool).toArray(colors,(i*21+j)*6+end*3);
 }
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
 const material=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.63,depthWrite:false});
 const water=new THREE.LineSegments(geometry,material);
 water.name='Fuente · chorros y ondas';
 water.frustumCulled=false;
 water.userData.gameplayDynamic=true;
 scene.add(water);
 let previous=-Infinity;
 return{update(time,weather,view){
  const [x,,z]=jets[1]?.start??jets[0].start;
  water.visible=Math.hypot(view.x-x,view.z-z)<34;
  if(!water.visible||time>=previous&&time-previous<1/32)return;
  previous=time;
  material.opacity=(.28+.41*weather.day)*(1-.26*weather.snowCover);
  let index=0;
  const point=(x,y,z)=>{positions[index++]=x;positions[index++]=y;positions[index++]=z;};
  for(let i=0;i<jets.length;i++){
   const {start:[x0,y0,z0],end:[x1,y1,z1]}=jets[i];
   const length=Math.hypot(x1-x0,z1-z0)||1,nx=-(z1-z0)/length,nz=(x1-x0)/length;
   const droplet=t=>{
    const sway=.017*Math.sin(Math.PI*t)*Math.sin(time*8+t*4+i);
    point(x0+(x1-x0)*t+nx*sway,y0+(y1-y0)*t*t,z0+(z1-z0)*t+nz*sway);
   };
   for(let j=0;j<5;j++){
    const t=((time*2.35+j/5+i*.12)%1);
    droplet(t);droplet(Math.min(1,t+.13));
   }
   for(let k=0;k<2;k++){
    const ripple=(time*1.65+k*.5+i*.17)%1,r=.015+ripple*.14;
    const ring=angle=>point(x1+Math.cos(angle)*r,y1+.006+.002*(1-ripple),z1+Math.sin(angle)*r);
    for(let j=0;j<8;j++){
     ring(j*Math.PI/4);ring((j+.64)*Math.PI/4);
    }
   }
  }
  geometry.attributes.position.needsUpdate=true;
 }};
}
