// Terrain triangles only need the nearby surface cut-outs. The returned rings
// retain authoring order so clipping is numerically identical to the full scan.
export function cutIndex(rings,size=12){
 const bins=new Map();
 rings.forEach((ring,id)=>{
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  for(let x=Math.floor(Math.min(...xs)/size);x<=Math.floor(Math.max(...xs)/size);x++)for(let z=Math.floor(Math.min(...zs)/size);z<=Math.floor(Math.max(...zs)/size);z++){
   const key=x+','+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(id);
  }
 });
 return triangle=>{
  const xs=triangle.map(p=>p[0]),zs=triangle.map(p=>p[2]),found=new Set();
  for(let x=Math.floor(Math.min(...xs)/size);x<=Math.floor(Math.max(...xs)/size);x++)for(let z=Math.floor(Math.min(...zs)/size);z<=Math.floor(Math.max(...zs)/size);z++)for(const id of bins.get(x+','+z)||[])found.add(id);
  return Array.from(found).sort((a,b)=>a-b).map(id=>rings[id]);
 };
}
