import * as THREE from 'three';
// One small, static texture encodes compacted street centres, shoulders and roof shelter.
// Drawn once at startup from existing data; no new ray casts in the render loop.
export function createWinterField(env,scene){
 const size=512,x0=-350,z0=-450,span=850,scale=size/span,make=()=>{const c=document.createElement('canvas');c.width=c.height=size;return c;},core=make(),edge=make(),roofs=make(),C=core.getContext('2d',{willReadFrequently:true}),E=edge.getContext('2d',{willReadFrequently:true}),R=roofs.getContext('2d',{willReadFrequently:true});
 const structures=env.structures.filter(h=>h.ring?.length),minHeight=-40,maxHeight=180,range=maxHeight-minHeight;
 for(const ctx of [C,E]){ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#fff';}
 for(const road of env.mapData.roads){if(['path','track','footway','steps'].includes(road.kind))continue;for(const[ctx,width,opacity]of [[E,(road.width||3.5)+1.35,.85],[C,(road.width||3.5)*.48,.84]]){ctx.globalAlpha=opacity;ctx.lineWidth=Math.max(.7,width*scale);ctx.beginPath();road.points.forEach((p,i)=>ctx[i?'lineTo':'moveTo']((p[0]-x0)*scale,(p[2]-z0)*scale));ctx.stroke();}}
 for(const house of structures.sort((a,b)=>a.base+a.height-b.base-b.height)){const y=house.base+house.height,value=Math.max(1,Math.min(255,Math.round((y-minHeight)/range*255)));R.fillStyle=`rgb(${value},${value},${value})`;R.beginPath();house.ring.forEach((p,i)=>R[i?'lineTo':'moveTo']((p[0]-x0)*scale,(p[1]-z0)*scale));R.closePath();R.fill();}
 // Existing rendered roofs also cover porches, the asador and fronton overhangs.
 const facets=[],v=new THREE.Vector3();scene.updateMatrixWorld(true);scene.traverse(o=>{if(!o.isMesh||o.material?.userData.snowKind!=='roof')return;for(let parent=o;parent;parent=parent.parent)if(parent.userData.gameplayDynamic)return;const g=o.geometry,a=g.attributes.position,index=g.index;for(let i=0;i<(index?index.count:a.count);i+=3){const pts=[];for(let k=0;k<3;k++){v.fromBufferAttribute(a,index?index.getX(i+k):i+k).applyMatrix4(o.matrixWorld);pts.push(v.toArray());}facets.push({pts,y:Math.min(...pts.map(p=>p[1]))});}});
 for(const{pts,y}of facets.sort((a,b)=>a.y-b.y)){const value=Math.max(1,Math.min(255,Math.round((y-minHeight)/range*255)));R.fillStyle=`rgb(${value},${value},${value})`;R.beginPath();pts.forEach((p,i)=>R[i?'lineTo':'moveTo']((p[0]-x0)*scale,(p[2]-z0)*scale));R.closePath();R.fill();}
 const c=C.getImageData(0,0,size,size).data,e=E.getImageData(0,0,size,size).data,r=R.getImageData(0,0,size,size).data,data=new Uint8Array(size*size*4);
 for(let i=0;i<data.length;i+=4){data[i]=c[i+3];data[i+1]=Math.max(0,e[i+3]-c[i+3]*.40);data[i+2]=r[i];data[i+3]=r[i+3];}
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
 function sample(x,z){const xx=(x-x0)/span*size,zz=(z-z0)/span*size;if(xx<0||zz<0||xx>=size||zz>=size)return{core:0,edge:0,roof:-1000};const i=(Math.floor(zz)*size+Math.floor(xx))*4;return{core:data[i]/255,edge:data[i+1]/255,roof:data[i+3]>127?minHeight+data[i+2]/255*range:-1000};}
 return{texture,bounds:new THREE.Vector4(x0,z0,span,range),minHeight,sample};
}
