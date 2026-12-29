import {Matrix4,Quaternion,Vector3} from 'three';

const along=new Vector3(),across=new Vector3(),normal=new Vector3(),matrix=new Matrix4();
const relaxedFingers=new Vector3(),relaxedBack=new Vector3();

// Orthonormal frame from the middle finger and the back of the hand.
export function handFrame(fingers,back,quaternion){
 along.copy(fingers).normalize();
 across.copy(back).addScaledVector(along,-back.dot(along)).normalize();
 if(across.lengthSq()<.5)return false;
 normal.crossVectors(across,along);
 quaternion.setFromRotationMatrix(matrix.makeBasis(across,along,normal));
 return true;
}

export function nativeHandBasis(hand,side){
 const prefix=hand.name.slice(0,-4),index=hand.getObjectByName(prefix+'Finger1');
 const middle=hand.getObjectByName(prefix+'Finger2'),little=hand.getObjectByName(prefix+'Finger4');
 if(!index||!middle||!little)return null;
 const fingers=middle.position.clone().normalize();
 const back=new Vector3().crossVectors(fingers,index.position.clone().sub(little.position))
  .normalize().multiplyScalar(side==='right'?-1:1);
 return {fingers,back};
}

// At rest the reference palms face the thighs. The wrist follows the bend
// of the forearm, instead of keeping a fixed orientation in world space.
export function relaxedHandFrame(forearm,side,rootRotation,out){
 relaxedFingers.set(0,0,.045).applyQuaternion(rootRotation).add(forearm);
 relaxedBack.set(side==='right'?-1:1,0,.16).applyQuaternion(rootRotation);
 return handFrame(relaxedFingers,relaxedBack,out);
}

export function handRotation(basis){
 const rotation=new Quaternion();
 handFrame(basis.fingers,basis.back,rotation);
 return rotation.invert();
}
