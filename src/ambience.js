import {villageSoundBuffers} from './village-sound.js';
import {createNivaAudio} from './niva-audio.js';
// Procedural local audio. One shared noise buffer; no network or audio downloads.
export function createAmbience(env,embeddedBleat,playerCollider){
 let audio,master,noise,nivaSound,shotSample,bleatSample,loadingBleat,cupSample,soundscape,loops={},timer=0,birdTime=3,lastMark=null,enabled=true;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const near=(player,point,r)=>point?clamp(1-Math.hypot(player.x-point.x,player.z-point.z)/r):0;
 const poi=id=>env.mapData.pois.find(point=>point.id===id);
 const fountain=poi('node/3000204113'),bar=poi('ref/bar'),clock=poi('way/447732010');
 const jets=(env.mapData.interactions?.fountainJets||[]).map(({start:[x,y,z]})=>({x,y,z}));
 const bridges=['ref/puente-entrada','ref/puente-arboles'].map(poi).filter(Boolean);
 const roomOcclusion=(a,p,height=p.y+1.35)=>{
  if(!a)return false;
  const dx=a.x-p.x,dz=a.z-p.z,dy=(a.y??height)-height,length=Math.hypot(dx,dy,dz);
  if(length<3)return false;
  const ray=new env.RAPIER.Ray({x:p.x,y:height,z:p.z},{x:dx/length,y:dy/length,z:dz/length});
  return !!env.world.castRay(ray,length-.6,true,undefined,undefined,playerCollider,undefined,c=>!c.isSensor());
 };
 const balance=(anchor,p,yaw)=>{
  const dx=(anchor?.x??p.x)-p.x,dz=(anchor?.z??p.z)-p.z;
  return clamp((Math.cos(yaw)*dx-Math.sin(yaw)*dz)/Math.max(3,Math.hypot(dx,dz)),-.85,.85);
 };
 const riverSegments=env.mapData.water.flatMap(water=>water.points.slice(1).map(([x,z],index)=>{
  const [ax,az]=water.points[index],dx=x-ax,dz=z-az;
  return{ax,az,dx,dz,length:dx*dx+dz*dz||1};
 }));
 function nearestWater(player){
  let distance=Infinity,point=null;
  for(const segment of riverSegments){
   const offset=clamp(((player.x-segment.ax)*segment.dx+(player.z-segment.az)*segment.dz)/segment.length);
   const x=segment.ax+segment.dx*offset,z=segment.az+segment.dz*offset;
   const squared=(player.x-x)**2+(player.z-z)**2;
   if(squared<distance){distance=squared;point={x,z};}
  }
  return{point,distance:Math.sqrt(distance)};
 }
 function speechBuffer(){
  const duration=8,buffer=audio.createBuffer(1,audio.sampleRate*duration,audio.sampleRate),output=buffer.getChannelData(0);
  for(let voice=0;voice<3;voice++){
   let next=voice*.39,phase=0,rough=0;
   for(let syllable=0;next<duration-.4;syllable++){
    const syllableLength=.11+(.06+.06*Math.sin(syllable*1.72+voice)),end=Math.min(output.length,Math.floor((next+syllableLength)*audio.sampleRate));
    const pitch=[116,159,192][voice]+11*Math.sin(syllable*1.72),formant=[510,690,850,1020][(syllable+voice)%4];
    for(let index=Math.floor(next*audio.sampleRate);index<end;index++){
     const elapsed=index/audio.sampleRate-next,fade=Math.sin(Math.PI*clamp(elapsed/syllableLength))**1.4;
     phase+=2*Math.PI/audio.sampleRate*(pitch+10*Math.sin(elapsed*18));rough=.73*rough+.27*(Math.random()*2-1);
     output[index]+=(.075*Math.sin(phase)+.030*Math.sin(2*phase)+.046*Math.sin(2*Math.PI*formant*elapsed)+.033*rough)*fade;
    }
    next+=syllableLength+(syllable%4===3?.46:.048)+voice*.007;
   }
  }
  return buffer;
 }
 function unlock(){try{if(!audio){
  audio=new(window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.gain.value=.65;master.connect(audio.destination);
  noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);const data=noise.getChannelData(0);let last=0;
  for(let index=0;index<data.length;index++){last=last*.50+(Math.random()*2-1)*.50;data[index]=last;}
  const murmur=speechBuffer();soundscape=villageSoundBuffers(audio);
  nivaSound=createNivaAudio(audio,master,noise);
  for(const [index,[name,freq,filterType]] of [['river',1450,'lowpass'],['bridge',970,'lowpass'],['fountain0',1800,'bandpass'],['fountain1',2300,'bandpass'],['fountain2',2900,'bandpass'],['wind',430,'lowpass'],['rain',4200,'lowpass'],['fire',640,'lowpass'],['terrace',760,'lowpass']].entries()){
   const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain(),pan=audio.createStereoPanner();
   source.buffer=name==='terrace'?murmur:name.startsWith('fountain')?soundscape.jets[Number(name.at(-1))]:name==='river'||name==='bridge'?soundscape.stream:noise;source.loop=true;source.playbackRate.value=.94+index*.024;
   filter.type=filterType;filter.frequency.value=freq;filter.Q.value=name.startsWith('fountain')?.61:.24;
   gain.gain.value=0;source.connect(filter).connect(gain).connect(pan).connect(master);source.start(0,index*.29);
   loops[name]={gain,pan,filter};
  }
 }audio.resume().catch(()=>{});loadBleat();}catch{}}
 function tone(freq,volume,duration,chirp=false){if(!audio||!enabled)return;const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(freq,t);if(chirp)osc.frequency.exponentialRampToValueAtTime(freq*1.7,t+duration*.35);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);osc.connect(gain).connect(master);osc.start(t);osc.stop(t+duration+.02);}
 function playSample(buffer,volume,pan=0,rate=1,delay=0){
  const source=audio.createBufferSource(),gain=audio.createGain(),panner=audio.createStereoPanner();
  source.buffer=buffer;source.playbackRate.value=rate;gain.gain.value=volume;panner.pan.value=pan;
  source.connect(gain).connect(panner).connect(master);source.start(audio.currentTime+delay);
 }
 function shot(){
  unlock();if(!audio)return;
  if(!shotSample){
   shotSample=audio.createBuffer(1,Math.floor(audio.sampleRate*.65),audio.sampleRate);
   const data=shotSample.getChannelData(0);let low=0;
   for(let i=0;i<data.length;i++){
    const t=i/audio.sampleRate,n=Math.random()*2-1;
    low=.83*low+.17*n;
    const echo=[.095,.19,.31].reduce((v,d)=>v+(t>d?Math.exp(-(t-d)*23)*.05:0),0);
    data[i]=(n*Math.exp(-t*82)*.73+low*(Math.exp(-t*19)*.47+echo)+Math.sin(t*408)*Math.exp(-t*30)*.20)*Math.min(1,t*900);
   }
  }
  playSample(shotSample,.54,0,.95+Math.random()*.1);
 }
 function loadBleat(){
  if(loadingBleat||bleatSample)return;
  loadingBleat=true;
  const data=embeddedBleat
   ?Promise.resolve(Uint8Array.from(atob(embeddedBleat),c=>c.charCodeAt(0)).buffer)
   :fetch('./assets/audio/sheep-bleat.ogg').then(r=>{if(!r.ok)throw Error('Missing sheep recording');return r.arrayBuffer();});
  data.then(buffer=>audio.decodeAudioData(buffer)).then(sample=>{bleatSample=sample;}).catch(()=>{});
 }
 function bleat(at,viewer,yaw){
  if(!audio||!enabled||!bleatSample)return;
  const dx=at.x-viewer.x,dz=at.z-viewer.z,dist=Math.hypot(dx,dz,at.y-viewer.y);if(dist>30)return;
  playSample(bleatSample,.34*(1-dist/32)**1.5,clamp((Math.cos(yaw)*dx-Math.sin(yaw)*dz)/Math.max(3,dist),-.85,.85),.92+Math.random()*.16);
 }
 function cup(at,p,yaw){
  if(!audio||!enabled)return;
  const dx=at.x-p.x,dz=at.z-p.z,dist=Math.hypot(dx,dz);
  if(dist>15)return;
  if(!cupSample){
   cupSample=audio.createBuffer(1,Math.floor(audio.sampleRate*.29),audio.sampleRate);
   const out=cupSample.getChannelData(0);
   for(let i=0;i<out.length;i++){
    const t=i/audio.sampleRate,second=Math.max(0,t-.11);
    out[i]=Math.min(1,t*900)*Math.exp(-t*36)*(.24*Math.sin(t*9200)+.16*Math.sin(t*14020))
     +(t>.11?.14*Math.min(1,second*900)*Math.exp(-second*43)*Math.sin(second*12310):0);
   }
  }
  playSample(cupSample,.14*(1-dist/15)**1.5,clamp((Math.cos(yaw)*dx-Math.sin(yaw)*dz)/Math.max(3,dist),-.85,.85));
 }
 function update(dt,p,{active=true,yaw=0,weather={},fire={},sound=true,inside=null,vehicle=null}={}){
  nivaSound?.update(dt,active&&sound?vehicle:null);
  enabled=sound&&active;if(!audio)return;master.gain.setTargetAtTime(enabled?.65:0,audio.currentTime,.15);if(!enabled)return;
  timer-=dt;birdTime-=dt;
  if(timer<=0){
   timer=.22;
   const river=nearestWater(p),discharge=weather.riverLevel||0;
   const bridge=bridges.reduce((best,q)=>near(p,q,20)>near(p,best,20)?q:best,null),overBridge=near(p,bridge,17);
   const exposure=near(p,clock,65)*clamp((p.y-(clock?.y??0)+28)/24);
   const hearth={x:fire?.hearth?.[0]??-31,z:fire?.hearth?.[2]??149};
   const waterAnchor=river.point?{...river.point,y:env.ground(river.point.x,river.point.z)+.26}:null;
   const riverMuted=river.distance<18&&roomOcclusion(waterAnchor,p);
   const jetMuted=near(p,fountain,16)>.12&&roomOcclusion(jets[1],p);
   const value={
    river:clamp(1-river.distance/22)**1.55*(.10+.088*discharge)*(riverMuted?.27:1),
    bridge:overBridge**1.8*(.055+.065*discharge)*(bridge?.id==='ref/puente-arboles'?.82:1),
    wind:(.006+(weather.wind?.[0]||1)*.008)*(1+exposure*2.35),rain:(weather.rain||0)*.054,
    fire:fire?.on?near(p,hearth,12)*.047:0,terrace:near(p,bar,19)**1.6*.135*(1-(weather.night||0)*.82)
   };
   const anchors={river:waterAnchor,bridge,terrace:inside==='bar'?null:bar,fire:hearth};
   for(let j=0;j<3;j++){
    const name='fountain'+j,jet=jets[j]||fountain;
    value[name]=near(p,jet,13)**2*.100*(jetMuted?.26:1);anchors[name]=jet;
   }
   if(inside){const damping={car:.24,bar:.12,house:.08}[inside];for(const key of Object.keys(value))value[key]*=damping;if(inside==='bar')value.terrace=.068;}
   for(const [name,volume] of Object.entries(value)){
    const slot=loops[name];
    slot.pan.pan.setTargetAtTime(balance(anchors[name],p,yaw),audio.currentTime,.22);
    slot.gain.gain.setTargetAtTime(volume,audio.currentTime,.32);
   }
   loops.river.filter.frequency.setTargetAtTime((riverMuted?490:1050)+discharge*390+85*Math.sin(audio.currentTime*.87),audio.currentTime,.45);
   loops.bridge.filter.frequency.setTargetAtTime(665+discharge*320,audio.currentTime,.4);
   loops.wind.filter.frequency.setTargetAtTime(330+exposure*413+52*Math.sin(audio.currentTime*.34),audio.currentTime,.5);
  }

  if(birdTime<=0){birdTime=6+Math.random()*9;if(!inside&&(weather.day??1)>.5&&(weather.rain||0)<.5){tone(2100+Math.random()*900,.018,.15,true);setTimeout(()=>tone(2550,.010,.12,true),180);}}
  const mark=Math.floor(weather.hour??13),audible=near(p,clock,230)**1.45*(inside?.24:1);
  if(weather.cycle&&!env.storyClockStopped&&lastMark&&lastMark.clockSet===weather.clockSet&&(mark-lastMark.hour+24)%24===1&&audible>.08&&clock){
   const bell={...clock,y:clock.y+8.1},volume=.17*audible*(roomOcclusion(bell,p)?.45:1);
   playSample(soundscape.chime,volume,balance(clock,p,yaw));
  }
  lastMark=weather.cycle&&!env.storyClockStopped?{hour:mark,clockSet:weather.clockSet}:null;
 }
 return{unlock,update,shot,bleat,cup};
}
