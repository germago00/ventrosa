export function villageSoundBuffers(audio){
 function buffer(seconds,sample){
  const count=Math.floor(seconds*audio.sampleRate),b=audio.createBuffer(1,count,audio.sampleRate),data=b.getChannelData(0);
  for(let i=0;i<count;i++)data[i]=sample(i/audio.sampleRate,i,count);
  return b;
 }
 let seed=50103,fast=0,slow=0;
 const noise=()=>((seed=(seed*1664525+1013904223)>>>0)/2147483648-1);
 const stream=buffer(7.5,(t,i,count)=>{
  const n=noise();fast+= (n-fast)*.38;slow+=(n-slow)*.022;
  const flicker=.54+.25*Math.sin(t*7.54)+.13*Math.sin(t*17.59);
  return (.37*slow+.37*fast*flicker+.10*n)*Math.min(1,i/1100,(count-i)/1100);
 });
 const jets=[0,1,2].map(j=>{
  let low=0;
  return buffer(3.2,(t,i,count)=>{
   const n=noise();low+=(n-low)*.24;
   const trills=.45+.21*Math.sin(t*(26+8*j))+.16*Math.sin(t*71+2*j);
   return (n*.10+low*.32)*trills*Math.min(1,i/250,(count-i)/250);
  });
 });
 const chime=buffer(4.05,(t)=>{
  const attack=Math.min(1,t*360);
  const modes=[[219,2.4,.33],[433,2.15,.42],[513.1,1.58,.27],[640.7,1.0,.13],[878,.62,.20],[1097,.265,.17],[1395,.14,.12]];
  let value=0;
  for(const [f,d,w] of modes)value+=Math.sin(t*2*Math.PI*f)*Math.exp(-t/d)*w;
  return attack*(value*.57+noise()*Math.exp(-t*260)*.18)*Math.min(1,(4.05-t)/.33);
 });
 return{stream,jets,chime};
}
