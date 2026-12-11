// Interior furniture only. The room, exterior bar, doorway and window keep their anchors.
// Negative X is the left side when entering from the terrace.
export const BAR_SIDE=-1;
export const barAt=(x,y,z)=>[BAR_SIDE*x,y,z];
export const BAR_COUNTER_PARTS=[
 {p:barAt(1.65,.55,-6.4),size:[.88,1.10,5.0],tone:0x79563c,solid:true},
 {p:barAt(1.57,1.13,-6.4),size:[1.06,.10,5.20],tone:0x483f35,solid:true},
 {p:barAt(2.78,1.20,-6.7),size:[.22,1.95,4.6],tone:0x684c36,solid:true},
 ...[.70,1.35,2.0].map(y=>({p:barAt(2.64,y,-6.7),size:[.39,.065,4.6],tone:0x423e31}))
];
export const BAR_TABLES=[-3.30,-6.65].map(z=>({x:BAR_SIDE*-1.17,z}));
export const BAR_SEATS=[
 {id:'window',x:BAR_SIDE*-1.17,z:-1.92,heading:Math.PI,kind:'chair',top:.54},
 {id:'rear-table',x:BAR_SIDE*-1.17,z:BAR_TABLES.at(-1).z+1.02,heading:Math.PI,kind:'chair',top:.54},
 {id:'counter-front',x:BAR_SIDE*.43,z:-5.30,heading:BAR_SIDE*Math.PI/2,kind:'stool',top:.78},
 {id:'counter-rear',x:BAR_SIDE*.43,z:-7.40,heading:BAR_SIDE*Math.PI/2,kind:'stool',top:.78}
];
export const BAR_HOST={x:BAR_SIDE*2.37,z:-6.55,heading:-BAR_SIDE*Math.PI/2};
export const BAR_TALK={x:BAR_SIDE*.65,z:-6.55};
