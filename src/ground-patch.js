// Clip overlays to the original MDT triangle grid instead of interpolating long
// quads through the terrain. The terrain and all horizontal positions stay fixed.
function clip(poly,a,b){const out=[],d=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],u=d(p),v=d(q);if(u>=-1e-8)out.push(p);if(u*v<0){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}return out;}
export function groundPatch(ring,ground,lift=.06,detailCell){
 let polygon=ring.map(p=>[...p]);const area=polygon.reduce((s,p,i)=>{const q=polygon[(i+1)%polygon.length];return s+p[0]*q[1]-q[0]*p[1];},0);if(area<0)polygon.reverse();const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),x0=Math.floor((Math.min(...xs)+350)/2.5)*2.5-350,z0=Math.floor((Math.min(...zs)+450)/2.5)*2.5-450,result=[];
 function cell(x,z,s){
  const hh=[ground(x,z),ground(x+s,z),ground(x,z+s),ground(x+s,z+s)];
  const height=(a,b)=>{const u=(a-x)/s,v=(b-z)/s;return(u+v<=1?hh[0]+(hh[1]-hh[0])*u+(hh[2]-hh[0])*v:hh[3]+(hh[2]-hh[3])*(1-u)+(hh[1]-hh[3])*(1-v))+lift;};
  for(const tri of [[[x,z],[x+s,z],[x,z+s]],[[x+s,z],[x+s,z+s],[x,z+s]]]){
   let p=tri;
   for(let i=0;i<polygon.length&&p.length;i++)p=clip(p,polygon[i],polygon[(i+1)%polygon.length]);
   for(let i=1;i<p.length-1;i++)result.push([p[0],p[i],p[i+1]].map(([a,b])=>[a,height(a,b),b]));
  }
 }
 for(let x=x0;x<Math.max(...xs);x+=2.5)for(let z=z0;z<Math.max(...zs);z+=2.5){
  const divisions=detailCell?.(x+1.25,z+1.25)?4:1,s=2.5/divisions;
  for(let i=0;i<divisions;i++)for(let j=0;j<divisions;j++)cell(x+i*s,z+j*s,s);
 }
 return result;
}
