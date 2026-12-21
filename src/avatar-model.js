import * as THREE from 'three';

// Original continuous, smoothly weighted visitor mesh. Metres, T-pose, +Z front.
const looks={
 man:{jacket:0x526557,pants:0x41444a,skin:0xc39170,hair:0x40342c,boot:0x4c3b32},
 woman:{jacket:0xa05742,pants:0x3d536c,skin:0xc9967c,hair:0x462e23,boot:0x604439},
 mayor:{jacket:0x596275,pants:0x565450,skin:0xc5a28a,hair:0x81786e,boot:0x413d35},
 neighbour:{jacket:0x8b7c61,pants:0x555d50,skin:0xae805f,hair:0x655346,boot:0x474038}
};
export function humanGeometry(ids,look='man',winter=false,npc){
 look=look.replace(/-original$/,'');
 const p=[],c=[],j=[],w=[],ix=[],seams=[];
 const detailed=look.endsWith('-demo');
 if(detailed)look=look.slice(0,-5);
 const female=['woman','neighbour','girl'].includes(look),older=look==='mayor',child=look==='boy'||look==='girl',base=looks[look]||looks.man;
 const palette={...base,...(winter?{jacket:female?0x804d45:0x435b6c}:null)};
 if(npc)Object.assign(palette,{jacket:npc.top,pants:npc.trousers,skin:npc.skin,hair:npc.hair});
 const jacketShade=new THREE.Color(palette.jacket),pantsShade=new THREE.Color(palette.pants);
 const mix=(a,b,t)=>[[ids[a],1-t],[ids[b],t]],smooth=(a,b,t)=>THREE.MathUtils.smoothstep(t,a,b);
 function vertex(x,y,z,color,weights){const v=new THREE.Color(color),shade=.97+.018*Math.sin(x*67+y*91+z*38);if(child){const head=smooth(1.46,1.58,y);x*=1+head*.14;y+=(y-1.52)*head*.07;z*=1+head*.09;}p.push(x,y,z);c.push(v.r*shade,v.g*shade,v.b*shade);const a=weights.filter(v=>v[1]>0);for(let k=0;k<4;k++){j.push(a[k]?.[0]||0);w.push(a[k]?.[1]||0);}}
 const detail=(color,t)=>color.clone().multiplyScalar(t);
 function loft(rings,axis,color,weight,segments=20,shape){const start=p.length/3;for(const r of rings)for(let k=0;k<=segments;k++){const a=k/segments*Math.PI*2;let[x,y,z]=axis==='y'?[r[0]+Math.cos(a)*r[3],r[1],r[2]+Math.sin(a)*r[4]]:axis==='x'?[r[0],r[1]+Math.cos(a)*r[3],r[2]+Math.sin(a)*r[4]]:[r[0]+Math.cos(a)*r[3],r[1]+Math.sin(a)*r[4],r[2]];if(shape)[x,y,z]=shape(x,y,z,a);vertex(x,y,z,typeof color==='function'?color(x,y,z,a):color,weight(x,y,z));}
  for(let n=0;n<rings.length;n++)seams.push([start+n*(segments+1),start+n*(segments+1)+segments]);
  for(let n=0;n<rings.length-1;n++)for(let k=0;k<segments;k++){const a=start+n*(segments+1)+k,b=a+segments+1;if(axis==='y')ix.push(a,b,a+1,b,b+1,a+1);else ix.push(a,a+1,b,b,a+1,b+1);}
 }
 function ellipsoid(at,scale,color,bone,seg=16,rings=9){const rs=[];for(let k=0;k<=rings;k++){const a=k/rings*Math.PI;rs.push([at[0],at[1]-Math.cos(a)*scale[1],at[2],Math.max(.0001,Math.sin(a)*scale[0]),Math.max(.0001,Math.sin(a)*scale[2])]);}loft(rs,'y',color,()=>[[ids[bone],1]],seg);}
 const torsoWeights=(x,y)=>y<1.15?mix('pelvis','spine',smooth(.92,1.16,y)):mix('spine','chest',smooth(1.18,1.43,y));
 const hip=child?.151:female?.201:.181,waist=child?.143:female?.148:.179,shoulder=child?.176:female?.200:.231,coat=winter?.011:0;
 loft([[0,.875,-.008,hip,.117],[0,.916,-.005,hip+.003,.124],[0,.968,-.011,hip-.005,.119],[0,1.037,-.014,waist+.011,.113],[0,1.102,-.017,waist,.108],[0,1.165,-.014,waist+.012,.117],[0,1.218,-.008,shoulder-.034,.129],[0,1.270,.002,shoulder-.025,female?.145:.137],[0,1.332,-.002,shoulder-.014,.132],[0,1.383,-.008,shoulder,.118],[0,1.431,-.009,shoulder-.009,.102],[0,1.465,-.007,shoulder-.048,.092],[0,1.497,0,.080,.067]].map(([x,y,z,wide,deep])=>[x,y,z,wide+coat,deep+coat]),'y',(x,y,z,a)=>detail(jacketShade,1+.065*Math.sin(y*61+a*.92)+(y<.93?-.16:0)),torsoWeights,32);
 loft([[0,.805,-.012,hip-.020,.099],[0,.854,-.013,hip+.014,.119],[0,.901,-.006,hip+.010,.126],[0,.958,-.006,hip,.118]],'y',palette.pants,()=>[[ids.pelvis,1]],28);
 loft([[0,1.47,0,.059,.059],[0,1.54,0,.060,.061],[0,1.58,.006,.065,.064]],'y',palette.skin,(x,y)=>mix('neck','head',smooth(1.51,1.57,y)),18);
 // Chin, cheekbones, forehead and skull, rather than a stretched sphere.
 const skin=new THREE.Color(palette.skin),warm=new THREE.Color(0xb57660),beard=new THREE.Color(0x5c5148),ridge=(value,center,width)=>Math.exp(-(((value-center)/width)**2));
 function faceTint(x,y,z){if(z<.037)return skin;const cheek=ridge(Math.abs(x),.059,.024)*ridge(y,1.65,.022),jaw=ridge(y,1.594,.036);return skin.clone().lerp(warm,cheek*((female||child)?.31:.21)).lerp(beard,(female||child?0:older?.10:.17)*jaw);}
 const facialShape=(x,y,z,a)=>{
  const front=Math.max(0,Math.sin(a))**3;
  const jaw=1-(female?.14:.03)*ridge(y,1.571,.061),cheek=1+(female?.045:0)*ridge(y,1.644,.027);
  return [x*jaw*cheek*(female?.95:1),y,z+front*((female?.017:.023)*ridge(x,0,.019)*ridge(y,1.665,.036)-.011*ridge(Math.abs(x),.035,.021)*ridge(y,1.686,.013)+.005*ridge(x,0,.033)*ridge(y,1.624,.012))];
 };
 loft([[0,1.545,.017,.036,.043],[0,1.559,.021,.049,.058],[0,1.575,.017,.061,.069],[0,1.599,.013,.073,.079],[0,1.622,.01,.081,.083],[0,1.645,.004,.087,.088],[0,1.663,0,.089,.089],[0,1.682,0,.090,.089],[0,1.695,0,.087,.088],[0,1.711,-.004,.086,.090],[0,1.748,-.009,.078,.083],[0,1.775,-.012,.061,.069],[0,1.796,-.016,.031,.039],[0,1.801,-.016,.001,.001]],'y',faceTint,()=>[[ids.head,1]],36,facialShape);
 // Close-cropped hair with an irregular hairline, leaving the face exposed.
 const hairColor=new THREE.Color(winter?0x4c5153:palette.hair),hairRings=[];
 const hairWeight=(x,y)=>female&&y<1.58?mix('neck','head',smooth(1.46,1.58,y)):[[ids.head,1]];
 for(let row=0;row<=16;row++){
  const a=row/16*Math.PI/2,y=1.713+Math.sin(a)*(winter?.103:female?.111:.092);
  hairRings.push([0,y,-.011,Math.max(.001,Math.cos(a)*(female?.102:.093)),Math.max(.001,Math.cos(a)*(female?.108:.094))]);
 }
 loft(hairRings,'y',(x,y,z,a)=>detail(hairColor,1+.12*Math.sin((female?23:14)*a+y*49)),hairWeight,36,(x,y,z,a)=>{
  const front=smooth(.03,.78,Math.sin(a)),around=1-smooth(1.72,1.814,y);
  const waviness=female&&!winter?(.006*Math.sin(a*17+y*84)+.004*Math.sin(a*29-y*124))*around:0;
  return[x+Math.cos(a)*waviness,y-around*(front*(.018+.012*Math.sin(a*3))+(1-front)*(female?.079:.057)),z+Math.sin(a)*waviness];
 });
 if(female){
  const chocolate=new THREE.Color(palette.hair);
  function lock(cx,cy,cz,turns,height,rad,phase,index){
   const count=18,segments=7,start=p.length/3;
   for(let row=0;row<=count;row++){
    const t=row/count,a=phase+t*Math.PI*2*turns,taper=.70+.30*Math.sin(t*Math.PI);
    const baseX=cx+Math.cos(a)*rad*taper,baseZ=cz+Math.sin(a)*rad*taper,y=cy-height*t;
    for(let segment=0;segment<=segments;segment++){
     const b=segment/segments*Math.PI*2,thickness=(.009+.004*Math.sin(t*Math.PI))*(.36+.64*Math.sin(Math.PI*t)**.24);
     vertex(baseX+Math.cos(a)*Math.cos(b)*thickness,y+Math.sin(b)*thickness,baseZ+Math.sin(a)*Math.cos(b)*thickness,detail(chocolate,.89+.18*Math.sin(b+t*4)+.09*(index%3)),hairWeight(baseX,y));
    }
    seams.push([start+row*(segments+1),start+row*(segments+1)+segments]);
   }
   for(let row=0;row<count;row++)for(let segment=0;segment<segments;segment++){
    const a=start+row*(segments+1)+segment,b=a+segments+1;ix.push(a,a+1,b,b,a+1,b+1);
   }
  }
  const baseRows=winter?1:2;
  for(let row=0;row<baseRows;row++)for(let index=0;index<12;index++){
   const a=Math.PI*(.94+index*.102)+row*.13;
   const x=Math.cos(a)*(.091+row*.012),z=-.006+Math.sin(a)*(.092+row*.009);
   lock(x,1.725+row*.052,z,1.7+(index%4)*.26,.15+row*.037+(index%3)*.024,.016+(index%3)*.003,index*.79,row*12+index);
  }
  if(!winter)for(let index=0;index<8;index++){
   const a=.27+index*.36;lock(Math.cos(a)*.085,1.776+.014*Math.sin(a),Math.sin(a)*.061,1.22,.066+(index%3)*.013,.014,index*.52,index);
  }
 }
 for(const side of [-1,1]){
  ellipsoid([side*(female?.081:.087),1.656,-.003],[.013,.026,.016],palette.skin,'head',12,7);
  ellipsoid([side*(female?.088:.094),1.656,.005],[.006,.014,.010],0xa47360,'head',10,6);
  ellipsoid([side*.034,1.687,.079],[.014,.0046,.007],0xd4cbbc,'head',12,5);
  ellipsoid([side*.034,1.687,.085],[.005,.0046,.003],female?0x4f4c38:0x3a4339,'head',10,5);
  ellipsoid([side*.035,1.701,.081],[.019,.0031,.005],palette.hair,'head',12,4);
 }
 ellipsoid([0,1.655,.106],[.013,.012,.011],palette.skin,'head',12,7);
 ellipsoid([0,1.622,.094],[.023,.003,.005],female?0x995c53:0x84584d,'head',14,5);
 // Small jacket collar and a quiet zipper; vertex colours keep one material.
 for(const s of [-1,1])ellipsoid([s*.044,1.483,.052],[.031,.025,.025],0x69725e,'chest',12,5);
 if(detailed){
  const collar=[[0,1.445,-.005,.096,.073],[0,1.471,-.012,.081,.069],[0,1.497,-.009,.070,.062],[0,1.505,-.008,.067,.060]];
  loft(collar,'y',(x,y,z,angle)=>detail(jacketShade,.72+.18*Math.cos(angle)),torsoWeights,28);
  for(const side of [-1,1]){
   const yoke=[[side*.149,1.245,-.10,.009,.006],[side*.171,1.30,-.10,.009,.006],[side*.182,1.35,-.091,.008,.006],[side*.162,1.416,-.076,.007,.006]];
   loft(yoke,'y',detail(jacketShade,.64),torsoWeights,8);
   const pocketBack=[[side*.092,.817,-.088,.044,.006],[side*.094,.853,-.112,.053,.005],[side*.096,.889,-.112,.048,.005]];
   loft(pocketBack,'y',detail(pantsShade,.82),()=>[[ids.pelvis,1]],12);
  }
 }
 const zipper=[[0,.902,.121],[0,.968,.109],[0,1.037,.101],[0,1.102,.093],[0,1.165,.105],[0,1.218,.123],[0,1.270,female?.149:.141],[0,1.332,.132],[0,1.383,.111],[0,1.431,.096],[0,1.465,.087],[0,1.494,.069]].map(([x,y,z])=>[x,y,z+coat,.005,.004]);loft(zipper,'y',winter?0xc1bba4:0x938776,torsoWeights,8);
 for(const side of [-1,1]){
  const pocket=[[side*.090,.966,.101,.006,.003],[side*.106,.992,.085,.006,.003],[side*.121,1.018,.063,.006,.003],[side*.139,1.047,.048,.005,.003]].map(([x,y,z,wide,deep])=>[x,y,z+coat,wide,deep]);
  loft(pocket,'y',detail(jacketShade,.72),torsoWeights,8);
 }
 for(const[side,label]of [[-1,'right'],[1,'left']]){
  const x=side*.105,legWeights=(xx,y)=>y>.84?mix(label+'Thigh','pelvis',smooth(.84,.95,y)):mix(label+'Shin',label+'Thigh',smooth(.40,.56,y));
  loft([[x,.085,0,.052,.053],[x,.14,-.005,.054,.058],[x,.19,-.010,.061,.062],[x,.27,-.020,.066,.070],[x,.34,-.015,.068,.071],[x,.40,-.004,.062,.066],[x,.47,.008,.065,.070],[x,.52,.008,.071,.073],[x,.60,.004,.079,.081],[x,.69,-.003,.086,.087],[x,.81,-.009,.094,.093],[x,.91,-.007,.095,.090]].map(([xx,y,z,wide,deep])=>[xx+(female?side*smooth(.63,.91,y)*.016:0),y,z,wide*(female?.91+.14*smooth(.49,.84,y):1.02),deep*(female?.92:1.04)]),'y',(xx,y,z,a)=>detail(pantsShade,.97+.09*Math.sin(y*81)*Math.exp(-Math.abs(y-.48)*6)+.06*Math.sin(a)),legWeights,20);
  loft([[x,.055,-.102,.001,.001],[x,.066,-.077,.073,.058],[x,.067,0,.080,.060],[x,.061,.13,.078,.053],[x,.049,.202,.058,.036],[x,.048,.221,.001,.001]],'z',palette.boot,()=>[[ids[label+'Foot'],1]],18,detailed?(xx,y,z)=>[x+(xx-x)*.86,Math.max(.018,y),z<0?z*.90:z*.96]:undefined);
  if(detailed){
   loft([[x,.035,-.087,.026,.014],[x,.034,-.064,.061,.019],[x,.033,.02,.070,.018],[x,.032,.13,.063,.017],[x,.033,.20,.041,.013],[x,.034,.212,.002,.002]],'z',0x373733,()=>[[ids[label+'Foot'],1]],20);
   for(let lace=0;lace<4;lace++){const z=.035+lace*.024;ellipsoid([x,.118-lace*.005,z],[.027,.0029,.0038],0x817566,label+'Foot',10,5);}
  }
  const arms=[[side*.152,1.40,-.013,.012,.026]];
  for(const [v,r,depth,y] of [[.18,.065,.077,1.408],[.209,.083,.086,1.416],[.245,.085,.081,1.425],[.289,.079,.077,1.431],[.34,.073,.070,1.434],[.395,.068,.064,1.435],[.46,.061,.059,1.435],[.515,.056,.055,1.43],[.558,.057,.057,1.428],[.601,.060,.058,1.428],[.653,.057,.054,1.43],[.713,.052,.048,1.43],[.764,.046,.044,1.43],[.813,.041,.039,1.43],[.843,.037,.036,1.43]])arms.push([side*v,y,-.009,(r+coat*.6)*(female?.91:1),depth+coat*.52]);
  const armWeight=(xx)=>{const v=Math.abs(xx);return v<.27?mix('chest',label+'UpperArm',smooth(.17,.27,v)):v<.66?mix(label+'UpperArm',label+'Forearm',smooth(.48,.63,v)):mix(label+'Forearm',label+'Hand',smooth(.78,.85,v));};
  if(side<0)arms.reverse();loft(arms,'x',(xx,y,z,a)=>detail(jacketShade,Math.abs(xx)>.801?.77:1+.065*Math.sin(xx*73+a)),armWeight,22);
  const hand=winter?0x494741:palette.skin,id=label+'Hand';
  ellipsoid([side*.867,1.43,.001],[.042,.022,.035],hand,id,14,7);
  for(let finger=0;finger<4;finger++){const span=[.034,.043,.039,.028][finger];ellipsoid([side*(.889+span*.43),1.422,(finger-1.6)*.015],[span*.57,.013,.0085],hand,id,8,5);}
  ellipsoid([side*.865,1.411,.032],[.033,.013,.013],hand,id,10,5);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(j,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(w,4));geo.setIndex(ix);geo.computeVertexNormals();const normal=geo.attributes.normal,v=new THREE.Vector3(),other=new THREE.Vector3();for(const[a,b]of seams){v.fromBufferAttribute(normal,a).add(other.fromBufferAttribute(normal,b)).normalize();normal.setXYZ(a,v.x,v.y,v.z);normal.setXYZ(b,v.x,v.y,v.z);}geo.computeBoundingSphere();return geo;
}
