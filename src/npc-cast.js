// The shared GLBs supply the silhouettes and textures. These profiles give
// recurring characters the same face and clothes in every scene.
export const NPC_CAST={
 javier:{look:'host',skin:0xc38f72,top:0x747c52,trousers:0x363b3e,hair:0x473b32,face:[1.07,.98,1.10],cut:[1,.79,.92]},
 lucia:{look:'neighbour',skin:0xd9a786,top:0x824154,trousers:0x33394c,hair:0x352119,face:[.94,1.04,.93],cut:[.94,.97,.90],height:1.04},
 raquel:{look:'woman',skin:0xe6b796,top:0x967064,trousers:0x475977,hair:0x754530,face:[1.03,.96,1.04],cut:[1.04,1.12,1.06],height:.96},
 alvaro:{look:'man',skin:0xd4a386,top:0x57738c,trousers:0x394251,hair:0x4c3425,face:[.96,1.03,.94],cut:[.98,.87,1.09]},
 santiago:{look:'mayor',skin:0xc99c80,top:0x515e72,trousers:0x414244,hair:0x65554d,face:[1.08,.96,1.06],cut:[1,.83,1]},
 domingo:{look:'mayor',skin:0xe0b595,top:0x6a523e,trousers:0x494740,hair:0xb8b1a3,face:[.94,1.05,1.13],cut:[.95,.75,1]},
 bench:{look:'mayor',skin:0xd8a886,top:0x786052,trousers:0x494743,hair:0xb7b8b0,face:[1.11,.98,1.17],cut:[.94,.73,.96],height:.94},
 neighbour:{look:'neighbour',skin:0xc99376,top:0x7d7c52,trousers:0x53463c,hair:0x867970,face:[1.05,.98,1.13],cut:[1.12,.91,1.01]},
 walker:{look:'host',skin:0xa67459,top:0x9ba2a3,trousers:0x434844,hair:0x252321,face:[.97,1.05,.93],cut:[.92,.71,.98]},
 ando:{look:'woman',skin:0xc79575,top:0xa3613c,trousers:0x4c5146,hair:0x583625,face:[.96,1.02,1.12],cut:[.98,.91,.96]},
 llano:{look:'mayor',skin:0xbc8e70,top:0x687052,trousers:0x4f4a42,hair:0x8c867d,face:[1.06,.97,1.18],cut:[1.04,.94,1.01]},
 swimmer:{look:'man',skin:0xe3baa0,top:0x48918b,trousers:0x596271,hair:0x9a6c45,face:[.96,1.00,.92],cut:[1.07,.94,.98],height:.96},
 plaza:{look:'host',skin:0xd3a382,top:0x816b97,trousers:0x53514b,hair:0x6f6259,face:[1.08,.99,1.03],cut:[1.12,.96,1.03],height:.96},
 terrace:{look:'host',skin:0xb88260,top:0xb28b56,trousers:0x515650,hair:0x605244,face:[1.11,.96,1.11],cut:[1.08,.83,.94]},
 smoker:{look:'mayor',skin:0xc79b86,top:0x5b674b,trousers:0x47443e,hair:0xd3ccc0,face:[.97,1.03,1.17],cut:[.94,.78,.96]},
 elena:{look:'neighbour',skin:0xe6b898,top:0x9a654f,trousers:0x534745,hair:0xc0ad9c,face:[1.12,.97,1.17],cut:[1.12,1.03,.98]},
 nuria:{look:'neighbour',skin:0xbd8b72,top:0x537586,trousers:0x464d51,hair:0x887b6f,face:[.92,1.07,.94],cut:[.96,.89,.98]},
 clara:{look:'woman',skin:0xb78365,top:0x825c7b,trousers:0x494f65,hair:0x33231f,face:[1.01,1.01,1.10],cut:[1.05,1.12,1.02]},
 ines:{look:'neighbour',skin:0xdcaa8b,top:0x6d7851,trousers:0x514b44,hair:0xa49b90,face:[1.03,1.02,1.19],cut:[1.07,1.04,1.13]},
 pablo:{look:'mayor',skin:0xe5b696,top:0x9a794d,trousers:0x454954,hair:0x7c7163,face:[.93,1.07,1.06],cut:[1,.85,1.02]},
 pilar:{look:'woman',skin:0xd3a185,top:0x627774,trousers:0x55554a,hair:0x89614a,face:[1.09,.98,.98],cut:[.97,.91,1.04]},
 mateo:{look:'host',skin:0xd7ac89,top:0x825d52,trousers:0x434749,hair:0x87674b,face:[.94,1.05,1.11],cut:[1.02,.87,1.06]},
 father:{look:'host',skin:0xb98667,top:0x678553,trousers:0x4b4b42,hair:0x3e3027,face:[1.06,.97,.95],cut:[1.10,.88,1.02]},
 child:{look:'boy',skin:0xd9a886,top:0xc68347,trousers:0x456479,hair:0x5b412e},
};

export function npcAvatar(character,options={}){
 return {...options,look:character.look,realistic:character.look!=='boy',npc:character};
}
