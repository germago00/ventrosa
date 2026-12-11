// The user explicitly requested this local rotation towards the river in V15.
// Keep the barbecue root and all unrelated town anchors unchanged.
export function barbecueDirection(x,z,water,fallback=0){
 let best=null;
 for(const river of water||[])for(let i=1;i<river.points.length;i++){
  const a=river.points[i-1],b=river.points[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),p=[a[0]+dx*t,a[1]+dz*t],d=Math.hypot(p[0]-x,p[1]-z);
  if(!best||d<best.distance)best={riverPoint:p,distance:d,angle:Math.atan2(p[0]-x,p[1]-z)};
 }
 return best||{angle:fallback,riverPoint:[x+Math.sin(fallback),z+Math.cos(fallback)],distance:0};
}
