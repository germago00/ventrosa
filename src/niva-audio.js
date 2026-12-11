export function createNivaAudio(audio,master,noise){
 const mix=audio.createGain(),filter=audio.createBiquadFilter(),wave=audio.createPeriodicWave(
  new Float32Array([0,1,.62,.56,.27,.25,.16,.12,.08]),new Float32Array([0,0,.15,-.08,.12,-.05,.08,0,.03])
 );
 mix.gain.value=0;filter.type='lowpass';filter.frequency.value=290;mix.connect(filter).connect(master);
 const engine=audio.createOscillator(),exhaust=audio.createOscillator(),exhaustGain=audio.createGain(),tremor=audio.createOscillator(),tremorDepth=audio.createGain();
 engine.setPeriodicWave(wave);engine.frequency.value=29;engine.connect(mix);engine.start();
 exhaust.type='sine';exhaust.frequency.value=57;exhaustGain.gain.value=.18;exhaust.connect(exhaustGain).connect(mix);exhaust.start();
 tremor.type='sine';tremor.frequency.value=6;tremorDepth.gain.value=.6;tremor.connect(tremorDepth).connect(engine.frequency);tremor.start();
 const road=audio.createBufferSource(),roadFilter=audio.createBiquadFilter(),roadGain=audio.createGain();
 road.buffer=noise;road.loop=true;roadFilter.type='lowpass';roadFilter.frequency.value=180;roadGain.gain.value=0;road.connect(roadFilter).connect(roadGain).connect(master);road.start();
 let load=0,previousGear=-1,shift=0;
 function update(dt,vehicle){
  const throttle=vehicle?.throttle>0?1:vehicle?.speed<-.12?.57:0,speed=Math.abs(vehicle?.speed??0),low=vehicle?.low===true;
  load+=(throttle-load)*(1-Math.exp(-dt*5.7));
  const gear=low||vehicle?.speed<0?0:speed>12?3:speed>7.5?2:speed>3.7?1:0;
  if(gear!==previousGear){shift=gear>previousGear&&previousGear>=0?.11:0;previousGear=gear;}
  shift=Math.max(0,shift-dt);
  const floor=[0,3.7,7.5,12][gear],travel=low?speed*8.6:Math.max(0,speed-floor)*[12.4,8.0,6.7,5.3][gear];
  const rate=27+travel+load*14+(low?load*7:0)-shift*24,time=audio.currentTime;
  engine.frequency.setTargetAtTime(rate,time,.12);exhaust.frequency.setTargetAtTime(rate*2.013,time,.12);
  filter.frequency.setTargetAtTime(158+rate*2.0+load*155,time,.14);
  mix.gain.setTargetAtTime(vehicle?(0.067+load*.049+Math.min(speed,17)*.002)*(1-shift*1.6):0,time,.12);
  roadFilter.frequency.setTargetAtTime(180+speed*37,time,.16);road.playbackRate.setTargetAtTime(.68+speed*.10,time,.16);
  roadGain.gain.setTargetAtTime(vehicle?Math.min(.056,speed*.004):0,time,.16);
 }
 return{update};
}
