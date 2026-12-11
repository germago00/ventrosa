// Section-specific frontages on existing outlines. Edge indices are BTA,
// not Google address numbers. The parts of Serna away from its entrance are approximate.
const W=(u,y,w=.83,h=1.03)=>({u,y,w,h,kind:'window'});
const D=(u,w=1.04,h=2.06,kind='door')=>({u,y:h/2,w,h,kind});
const G=(u,y,w=.74,h=.79)=>({...W(u,y,w,h),bars:true});
const S=(u,y,w=.54,h=.63)=>({...W(u,y,w,h),closed:true});
const B=(u,y)=>({...W(u,y,.96,1.58),balcony:true});

export const STREET_HOUSES={
 // Ando 22. Facing frontages carry different sill and opening arrangements.
 924410:{street:'ando',walls:[{edge:1,openings:[D(.28,1.12,2.18),D(.67,.89,2.05),G(.85,1.27),B(.26,3.98),B(.70,3.91),S(.25,6.52,.83,1.32),S(.72,6.56,.80,1.26)],band:true}]},
 922949:{street:'ando',walls:[
  {edge:0,finish:'brick',skirt:2.55,openings:[G(.21,1.35,1.12,1.01),G(.72,1.41,1.09,1.02),S(.19,3.85,1.12,1.36),S(.50,3.82,1.09,1.36),W(.80,3.85,1.1,1.36),S(.21,6.48,1.04,1.29),S(.68,6.44,1.05,1.26)]},
  {edge:1,finish:'brick',skirt:2.55,openings:[G(.18,1.29,.87,.94),D(.67,2.92,2.48,'timberGate'),S(.18,4.35,1.04,1.20),S(.49,4.37,1.04,1.24),W(.77,5.75,.97,1.30)],balustrade:[.67,.37,2.57]},
  {edge:3,openings:[D(.26,.97,2.09),G(.74,1.36),B(.30,4.11),B(.72,4.14),S(.32,6.42,.79,.92),S(.74,6.52,.77,.94)]}
 ]},
 // Lower Serna, best supported by the access view. Inferred finishes elsewhere.
 917541:{street:'serna',walls:[{edge:1,openings:[D(.29,1.50,2.10,'timberGate'),G(.73,1.34,.62,.77),S(.28,4.1),S(.75,4.08)],woodBand:true}]},
 924436:{street:'serna',walls:[{edge:3,openings:[D(.67,1.26,2.09),S(.21,1.37),G(.67,3.63,.66,.85)],woodBand:true}]},
 // Placita from across the grass verge and from the supplied image at n.º 1.
 924413:{street:'placita',walls:[{edge:5,finish:'cream',skirt:2.35,openings:[G(.15,1.35,.61,.89),D(.47,2.08,2.31,'timberGate'),G(.80,1.34,.59,.94),S(.30,4.24,.81,1.03)]}]},
 918917:{street:'placita',walls:[{edge:1,finish:'cream',skirt:2.35,porch:[.50,.77,3.20],openings:[]},{edge:2,finish:'cream',skirt:2.35,porch:[.50,.82,3.23],openings:[]}]},
 917535:{street:'placita',walls:[{edge:4,finish:'cream',skirt:2.0,openings:[D(.74,.97,2.13),G(.22,1.22,.65,.78),W(.25,4.12),S(.68,4.17,.77,1.03)],band:true}]},
 923920:{street:'placita',walls:[{edge:3,finish:'cream',skirt:1.55,openings:[D(.33,1.18,2.15),G(.64,1.31),S(.28,4.11,.78,1.05),W(.65,4.13),S(.69,6.54)]}]},
 // Llano hillside side, retaining the already matched houses on the square.
 918423:{street:'llano',walls:[{edge:3,openings:[D(.37,1.10,2.21),G(.71,1.56),B(.32,3.81),S(.70,3.86,.75,1.14),S(.29,6.55),S(.73,6.57)],band:true}]},
 918422:{street:'llano',walls:[{edge:2,openings:[D(.66,1.72,2.15,'timberGate'),G(.24,1.43),W(.28,3.90),B(.68,3.96),S(.29,6.24),S(.71,6.48)]}]},
 // Sparse upper street frontages beside the gardens and cobbled margins.
 918436:{street:'tentetieso',walls:[{edge:3,openings:[D(.68,1.34,1.98,'timberGate'),G(.23,1.38,.60,.63)]},{edge:2,openings:[S(.48,1.51)]}]},
 923919:{street:'tentetieso',walls:[{edge:2,openings:[D(.39,1.25,2.05),S(.73,1.43)]}]},
 924428:{street:'fuentevilla',walls:[{edge:4,openings:[D(.33,1.08,2.10),G(.74,1.43,.57,.60),S(.35,3.46)]},{edge:0,openings:[G(.47,1.55,.59,.78)]}]}
};
// The garage and covered porch share a footprint correction at the foot of
// Placita. The three photos establish the side of the ramp; the offset is estimated.
export function placePlacitaHouses(structures,ground){
 const dx=-13,dz=19;
 return structures.map(house=>{
  if(house.id!==924413&&house.id!==918917)return house;
  const {x,z,ring,holes}=house;
  const move=points=>points.map(([x,z])=>[x+dx,z+dz]);
  const rise=ground(x+dx,z+dz)-ground(x,z);
  return {...house,x:x+dx,z:z+dz,ring:move(ring),holes:holes.map(move),base:house.base+rise,bottom:house.bottom+rise};
 });
}

