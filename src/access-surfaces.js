// Fitted only where a step would otherwise split routes already modeled.
export function layApron(h,origin,width,depth,angle,threshold,ground){
 const {quad,beam,world,RAPIER}=h,tx=Math.cos(angle),tz=-Math.sin(angle),nx=-tz,nz=tx;
 const [x,z]=origin,groundAt=(u,d)=>ground(x+tx*u+nx*d,z+tz*u+nz*d);
 const p=(u,d,t)=>[x+tx*u+nx*d,t,z+tz*u+nz*d],W=width/2;
 const a=p(-W,0,threshold),b=p(W,0,threshold),c=p(W,depth,groundAt(W,depth)+.055),d=p(-W,depth,groundAt(-W,depth)+.055);
 const points=[a,b,c,d],edges=points.map(([x,,z])=>[x/.9,z/.9]);
 quad('broomConcrete',...points,0xbbb2a1,edges);
 world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(points.flat()),new Uint32Array([0,2,1,0,3,2])));
 beam(d,c,.025,.075,0x87887b);
 return{origin,width,depth,angle,threshold,street:[(d[0]+c[0])/2,(d[1]+c[1])/2,(d[2]+c[2])/2]};
}
