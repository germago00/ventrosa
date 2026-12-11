const KEY='ventrosa.paseo.world.v19';
export function loadSession(){try{const v=JSON.parse(localStorage.getItem(KEY)||'null');return v?.schema===19&&v.player&&v.bicycle?v:null;}catch{return null;}}
export function storeSession(data){try{localStorage.setItem(KEY,JSON.stringify({schema:19,savedAt:Date.now(),...data}));return true;}catch{return false;}}
export function validPosition(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>-325&&p.x<425&&p.z>-425&&p.z<325;}
