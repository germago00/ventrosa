// Match rails to the visible segment, including sloping banks.
export function solidFence(world,RAPIER,a,b,bottom=0,top=1){
 const points=new Float32Array([a[0],a[1]+bottom,a[2],b[0],b[1]+bottom,b[2],b[0],b[1]+top,b[2],a[0],a[1]+top,a[2]]);
 return world.createCollider(RAPIER.ColliderDesc.trimesh(points,new Uint32Array([0,1,2,0,2,3])));
}
