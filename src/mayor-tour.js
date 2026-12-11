import * as THREE from 'three';
import {createVillageNavigation} from './village-navigation.js';
import {CHURCH_PATH} from './street-surfaces.js';
export function createMayorTour(env,notify,topics){
 let actor,poi,home,navigation,mode='idle',index=0,route=[],waypoint=0,blockedTime=0;const stops=[{key:'bar',id:'ref/bar'},{key:'fronton',id:'way/377106185'},{key:'clock',id:'ref/clock-path'},{key:'church',point:{x:CHURCH_PATH.at(-1)[0],z:CHURCH_PATH.at(-1)[1]}}];
 const panel=document.createElement('div');panel.id='tour-status';panel.hidden=true;panel.style.cssText='position:fixed;z-index:9;left:50%;top:18px;transform:translateX(-50%);max-width:440px;padding:10px 15px;border-radius:9px;background:#f7f0e3ed;border:1px solid #9eae9b;color:#2e4d3e;text-align:center';panel.innerHTML='<span></span> <button style="margin-left:9px">Terminar visita</button>';document.body.append(panel);panel.querySelector('button').onclick=()=>cancel();
 function destination(stop){if(stop.point)return stop.point;const p=env.mapData.pois.find(p=>p.id===stop.id);return env.safePoint(p);}
 function plan(to){navigation??=createVillageNavigation(env);route=navigation.path(actor.rig.root.position,to);waypoint=0;blockedTime=0;return route.length>0;}
 function go(){actor.greet=0;mode='walking';if(!plan(destination(stops[index]))){mode='waiting';notify('Domingo: Nos paramos aquí un momento. Puedo contarte lo que verás en '+topics[stops[index].key].title.toLowerCase()+'.');}}
 function start(){if(!actor)return;actor.greet=0;index=0;go();notify('Domingo: Vamos primero al bar. Camina conmigo; te esperaré si te quedas atrás.');}
 function next(){if(mode!=='waiting')return;if(index<stops.length-1){index++;go();}else cancel(true);}
 function cancel(finished=false){if(!actor)return;panel.hidden=true;mode='returning';if(!plan(home))mode='idle';notify(finished?'Domingo: Aquí termina la visita. ¡Disfruta del pueblo! Vuelvo a la entrada.':'Domingo: Seguimos otro rato. Vuelvo a la entrada.');}
 function tick(dt,player,indoors){if(!actor)return;actor.speed=0;const active=mode==='walking'||mode==='waiting';panel.hidden=!active;let label=mode==='waiting'?'Parada: '+topics[stops[index].key].title+' · E para hablar':'Hacia '+topics[stops[index].key].title.toLowerCase();if(mode==='idle'||mode==='waiting'||indoors){if(active)panel.querySelector('span').textContent=label;sync();return;}
  const root=actor.rig.root,d=Math.hypot(root.position.x-player.x,root.position.z-player.z);if(mode==='walking'&&d>9){panel.querySelector('span').textContent='Domingo te espera · Acércate para seguir';sync();return;}panel.querySelector('span').textContent=label;
 if(dt>0&&env.churchGate?.near(root.position,1.35))env.churchGate.open();
  const q=route[waypoint];if(!q){if(mode==='returning')mode='idle';else{mode='waiting';notify('Domingo: Hemos llegado a '+topics[stops[index].key].title.toLowerCase()+'. Acércate y pulsa E.');}sync();return;}
  const dx=q.x-root.position.x,dz=q.z-root.position.z,L=Math.hypot(dx,dz);if(L<.17){waypoint++;sync();return;}const speed=mode==='returning'?1.55:1.55,step=Math.min(L,dt*speed),nx=root.position.x+dx/L*step,nz=root.position.z+dz/L*step;
  if(!env.blocked(nx,nz,.31)){root.position.set(nx,env.ground(nx,nz),nz);const desired=Math.atan2(dx,dz);actor.heading+=(THREE.MathUtils.euclideanModulo(desired-actor.heading+Math.PI,Math.PI*2)-Math.PI)*Math.min(1,dt*7);actor.speed=dt>0?speed:0;blockedTime=0;}else{blockedTime+=dt;if(blockedTime>1.5){const target=mode==='returning'?home:destination(stops[index]);if(!plan(target))mode=mode==='returning'?'idle':'waiting';}}sync();
 }
 function sync(){if(!poi||!actor)return;const p=actor.rig.root.position;poi.x=p.x;poi.y=p.y;poi.z=p.z;}
 return{attach(a,p){actor=a;poi=p;home={x:a.rig.root.position.x,z:a.rig.root.position.z};},start,next,cancel,tick,controls:()=>({active:mode==='walking'||mode==='waiting',waiting:mode==='waiting',last:index===stops.length-1,key:stops[index].key}),moving:()=>mode!=='idle'};
}
