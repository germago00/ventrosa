// Existing court frame, including the entrance face toward Calle Ando.
export const COURT={x:-28.5,z:-15.2,angle:.881,halfLength:22.1,halfWidth:7.7};
const {x,z,angle,halfLength,halfWidth}=COURT,c=Math.cos(angle),s=Math.sin(angle);
const world=(u,v)=>[x-u*c+v*s,z+u*s+v*c];
const local=(x0,z0)=>[-(x0-x)*c+(z0-z)*s,(x0-x)*s+(z0-z)*c];
const clamp=(t)=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
const roadEdge=u=>13.58-u*.091-1.75;
export const COURT_RING=[[-halfLength,-halfWidth],[halfLength,-halfWidth],[halfLength,halfWidth],[-halfLength,halfWidth]].map(p=>world(...p)).reverse();
export const COURT_WALK=[[-halfLength,halfWidth],[halfLength,halfWidth],[halfLength,roadEdge(halfLength)+.09],[-halfLength,roadEdge(-halfLength)+.09]].map(p=>world(...p));

export function makeFrontonGround(original,courtY){
 return function frontage(x,z){
  const [u,v]=local(x,z),edge=roadEdge(u),d=Math.abs(u)-halfLength;
  if(d>1.8||v<halfWidth-.14||v>edge+.30)return original(x,z);
  const old=original(x,z),street=original(...world(u,edge+.12));
  const cross=clamp((v-halfWidth)/(edge-halfWidth+.12));
  return mix(old,mix(courtY+.018,street+.027,cross),clamp(1-Math.max(d,0)/1.8)*clamp(1-Math.max(v-edge,0)/.30));
 };
}
