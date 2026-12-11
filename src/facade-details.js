import {identityFor} from './house-identity.js';
// Relief is built around existing opaque leaves/panes. No view into new rooms.
export function createFacadeDetails(h){
 const plaques=new Set(),openings=new Set(),doors=new Set(),counts={doors:0,plaques:0,reveals:0,individualDoors:0};
 const near=fn=>h.nearOnly?h.nearOnly(fn):fn();
 function entry(x,y,z,w,a,id,address){
  const key=id+':'+x.toFixed(2)+':'+z.toFixed(2);if(doors.has(key))return;doors.add(key);
  const draw=()=>{
   const co=Math.cos(a),si=Math.sin(a),p=(u,v,d)=>[x+co*u+si*d,y+v,z-si*u+co*d],profile=identityFor(id);
   for(const yy of [.43,1.65])for(const sign of [-1,1]){const q=p(sign*(w*.5-.10),yy,.038);h.box('plain',...q,.11,.035,.026,0x45473d,a);}
   const handle=p(Math.min(.25,w*.24),1.02,.055);h.box('plain',...handle,.035,.15,.035,0xaaa080,a);counts.doors++;
   if([922955,917936,922947].includes(id)){
    // Existing door leaf stays in place; narrow seams and fittings give it its own joinery.
    for(let u=-w/2+.09;u<w/2-.04;u+=profile.planks){const q=p(u,1.04,.025);h.box('plain',...q,.008,2.02,.009,0x483f32,a);}
    if(w>1.40){const q=p(0,1.06,.032);h.box('carpentry',...q,.028,2.10,.018,profile.wood,a);for(const sign of [-1,1]){const q=p(sign*.075,1.02,.069);h.box('plain',...q,.025,.13,.025,0x4b4b3d,a);}}
    const latch=p(w>1.4?.10:w*.28,.94,.08);h.box('plain',...latch,.15,.033,.025,0x6b6b58,a);counts.individualDoors++;
   }
  };if([922955,917936,922947].includes(id))near(draw);else draw();
  // Numbers 7 and 23 already have their confirmed plaques on the gate/frontage.
  const number=address?.match(/(?:Cal|Revilla)\s+(\d+)/i)?.[1];if(!number||plaques.has(id)||[917936,922947].includes(id))return;plaques.add(id);
  const q=[x-Math.cos(a)*(w*.5+.22)+Math.sin(a)*.08,y+1.77,z+Math.sin(a)*(w*.5+.22)+Math.cos(a)*.08];h.numberPlaque?.(q,a,number);counts.plaques++;
 }
 function opening(x,y,z,w,hh,a,{kind='window',id,trim,arched=false}={}){
  if(w<.26||hh<.35)return;const key=[id,kind,x.toFixed(2),y.toFixed(2),z.toFixed(2)].join(':');if(openings.has(key))return;openings.add(key);
  const spec=identityFor(id),depth=spec.depth,tone=trim??spec.trim,co=Math.cos(a),si=Math.sin(a),p=(u,v,d)=>[x+co*u+si*d,y+v,z-si*u+co*d],low=-hh/2,top=arched?hh/2-w/2:hh/2;
  for(const sign of [-1,1]){
   const u=sign*w/2,uu=sign*(w/2+.085);
   h.quad('ashlar',p(u,low,.003),p(uu,low,depth),p(uu,top,depth),p(u,top,.003),sign<0?0x96866e:tone);
   h.quad('plain',p(u,low,.005),p(u+sign*.018,low,.006),p(u+sign*.018,top,.006),p(u,top,.005),0x4f4c3e);
  }
  if(kind==='window'){
   h.quad('ashlar',p(-w/2,hh/2,.003),p(w/2,hh/2,.003),p(w/2+.085,hh/2+.075,depth),p(-w/2-.085,hh/2+.075,depth),0x93836b);
   h.quad('ashlar',p(-w/2,low,.003),p(-w/2-.085,low-.06,depth+.035),p(w/2+.085,low-.06,depth+.035),p(w/2,low,.003),tone);
   const sill=p(0,low-.075,depth*.56);h.box('ashlar',...sill,w+.23,.045,depth+.12,tone,a);
  }
  counts.reveals++;
 }
 return{entry,opening,counts};
}
