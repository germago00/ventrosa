const rankNames={1:'As',10:'Sota',11:'Caballo',12:'Rey'};
const colors={oros:['#af772a','#e8bf60'],copas:['#8e2d31','#d39254'],espadas:['#344e64','#9bb9c3'],bastos:['#426038','#a6ac61']};
const shapes={
 oros:'<circle r="12"/><circle r="8" fill="none" stroke="#fff1bc" stroke-width="1.2"/><path d="M0-5 5 0 0 5-5 0Z" fill="#9f6323"/>',
 copas:'<path d="M-11-9H11C10 1 7 4 2 5V9H8V11H-8V9H-2V5C-7 4-10 1-11-9Z"/><path d="M-8-6H8M-5-2Q0 3 5-2" stroke="#f7dfb0" fill="none" stroke-width="1.4"/>',
 espadas:'<path d="M0-15 3-10 2 4H7V7H2V11H-2V7H-7V4H-2L-3-10Z"/><path d="M0-11V3" stroke="#edf5eb" stroke-width=".9"/>',
 bastos:'<path d="M-3 13-5-6-2-12 5-13 6-7 3-3 1 13Z"/><path d="M-1 8 0-5 3-9" fill="none" stroke="#f0dd9e" stroke-width="1.4"/>',
};
const layouts={2:[[45,40],[45,90]],3:[[45,36],[45,65],[45,94]],4:[[28,39],[62,39],[28,91],[62,91]],5:[[28,38],[62,38],[45,65],[28,92],[62,92]],6:[[28,36],[62,36],[28,65],[62,65],[28,94],[62,94]],7:[[28,36],[62,36],[28,65],[62,65],[28,94],[62,94],[45,65]]};
export const cardName=({rank,suit})=>(rankNames[rank]??rank)+' de '+suit;
function court(rank,suit,ink,pale){
 const horse=rank===11?'<path d="M16 86q2-18 17-22l13 6 9-9 10 1 7-12 4 3-1 17-10 13-8 12H25Z" fill="#c6a579" stroke="#4d4036"/><path d="M30 90 23 107M50 91l2 15m10-21 7 20" fill="none" stroke="#4d4036" stroke-width="3"/><path d="M66 59 63 68 70 69" fill="none" stroke="#4d4036"/>':'';
 const crown=rank===12?'<path d="M36 40 34 29 40 34 45 26 50 34 57 29 54 40Z" fill="#d5aa4a" stroke="#6b4d2e"/>':'<path d="M35 42q-3-15 12-15 10 3 10 12l-12-3Z" fill="'+ink+'" stroke="#514235"/>';
 const y=rank===11?7:0;
 return horse+'<g transform="translate(0 '+y+')"><path d="M36 55 54 54 61 85 50 91 33 86 31 68Z" fill="'+ink+'" stroke="#53483d"/><path d="M36 58 51 84m-17-2 20-20" stroke="'+pale+'" stroke-width="2"/><path d="M34 59 26 70 23 57M53 59l11 12 4-12" fill="none" stroke="#514235" stroke-width="3"/><path d="M38 40q0-9 8-9 9 2 8 12l-2 10-7 4-6-7Z" fill="#e1ba91" stroke="#685043"/><path d="M42 44h2m5 0h2m-8 6q4 2 7 0" fill="none" stroke="#69483a"/>'+crown+'<g transform="translate(24 51) scale(.66)" fill="'+pale+'" stroke="'+ink+'" stroke-width="1.2">'+shapes[suit]+'</g></g>';
}
export function cardSvg(card){
 const frame='<rect width="90" height="130" rx="6" fill="#fff5df"/><rect x="4" y="4" width="82" height="122" rx="3" fill="none" stroke="#b09a73" stroke-width="1"/>';
 if(!card)return '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="130" viewBox="0 0 90 130">'+frame+'<rect x="7" y="7" width="76" height="116" rx="3" fill="#8c3d36"/><path d="M13 18 77 110M13 48 67 119M23 11 77 82M77 18 13 110M77 48 23 119M67 11 13 82" stroke="#e9c384" stroke-width="2" opacity=".8"/><path d="M45 37 66 65 45 93 24 65Z" fill="#eed5a2" stroke="#734138"/><circle cx="45" cy="65" r="13" fill="#914c3a" stroke="#725043"/><path d="M45 54v22M34 65h22" stroke="#f4d18c"/></svg>';
 const {rank,suit}=card,[ink,pale]=colors[suit];
 const corner='<text x="12" y="20" text-anchor="middle" fill="'+ink+'" font-family="Georgia,serif" font-size="16" font-weight="bold">'+(rank===1?'1':rank)+'</text>';
 const pips=rank>=10?court(rank,suit,ink,pale):(layouts[rank]??[[45,65]]).map(([x,y])=>'<g transform="translate('+x+' '+y+') scale('+(rank===1?2.45:rank>4?.86:1.04)+')" stroke="'+ink+'" fill="'+pale+'" stroke-width="1.4">'+shapes[suit]+'</g>').join('');
 const cuts={oros:0,copas:1,espadas:2,bastos:3}[suit];
 let edge='';for(let i=0;i<cuts;i++){const x=37+i*8;edge+='<path d="M'+x+' 7h3m-3 116h3" stroke="#fff5df" stroke-width="3"/>';}
 return '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="130" viewBox="0 0 90 130">'+frame+'<path d="M22 7h46m-46 116h46" stroke="'+ink+'" stroke-width="1.25"/>'+edge+corner+'<g transform="rotate(180 45 65)">'+corner+'</g>'+pips+'</svg>';
}
export const cardImage=c=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(cardSvg(c));
