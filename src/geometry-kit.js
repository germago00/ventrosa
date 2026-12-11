import * as THREE from 'three';
export const partBox=(p,s,c,r=[0,0,0],bone)=>({g:new THREE.BoxGeometry(1,1,1),p,s,c,r,bone});
export const partCylinder=(p,s,c,r=[0,0,0],bone)=>({g:new THREE.CylinderGeometry(1,1,1,10),p,s,c,r,bone});
export function mergeParts(parts,skinned=false,keepUV=false){
 const positions=[],colors=[],normals=[],uv=[],joints=[],weights=[],v=new THREE.Vector3();
 for(const{g,p=[0,0,0],s=[1,1,1],r=[0,0,0],c=0x8d7756,bone=0}of parts){
  const source=g.index?g.toNonIndexed():g,a=source.attributes.position,m=new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),new THREE.Vector3(...s)),color=new THREE.Color(c),normalMatrix=new THREE.Matrix3().getNormalMatrix(m),normal=new THREE.Vector3();
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);positions.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b);if(source.attributes.normal){normal.fromBufferAttribute(source.attributes.normal,i).applyNormalMatrix(normalMatrix);normals.push(normal.x,normal.y,normal.z);}if(keepUV)uv.push(source.attributes.uv?.getX(i)??0,source.attributes.uv?.getY(i)??0);if(skinned){joints.push(bone,0,0,0);weights.push(1,0,0,0);}}
  if(source!==g)source.dispose();g.dispose();
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 if(keepUV)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 if(skinned){geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));}
 if(normals.length===positions.length)geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));else geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
export function dynamicObject(o,id){o.name=id;o.userData.gameplayDynamic=true;return o;}
