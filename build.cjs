const fs=require('fs');const path=require('path');const fallback=path.resolve(__dirname,'../../work/tooling/node_modules');
function lib(name){try{return require.resolve(name)}catch{return require.resolve(path.join(fallback,name));}}
const esbuild=require(lib('esbuild'));
(async()=>{
 const threeEntry=path.join(path.dirname(lib('three')),'three.module.js'),rapierEntry=path.join(path.dirname(lib('@dimforge/rapier3d-compat')),'rapier.mjs');
 const virtualFS={name:'workspace-files',setup(build){
  build.onResolve({filter:/.*/},args=>{let p;if(args.path==='three')p=threeEntry;else if(args.path.startsWith('three/addons/'))p=path.resolve(path.dirname(threeEntry),'../examples/jsm',args.path.slice('three/addons/'.length));else if(args.path==='@dimforge/rapier3d-compat')p=rapierEntry;else p=path.isAbsolute(args.path)?args.path:path.resolve(args.importer?path.dirname(args.importer):__dirname,args.path);return {path:p,namespace:'workspace'};});
  build.onLoad({filter:/.*/,namespace:'workspace'},args=>({contents:fs.readFileSync(args.path,'utf8'),loader:'js'}));
 }};
 const result=await esbuild.build({entryPoints:[path.join(__dirname,'src/main.js')],bundle:true,format:'iife',write:false,minify:true,legalComments:'eof',target:['es2022'],plugins:[virtualFS]});
 const local=fs.existsSync(path.join(__dirname,'public/index.html'));
 const pub=path.join(__dirname,local?'public':'docs');
 const plazaDemo=process.argv.includes('--plaza-demo');
 if(!plazaDemo)fs.writeFileSync(path.join(pub,'game.js'),result.outputFiles[0].contents);
 if(!local){console.log('Built docs/game.js for GitHub Pages');return;}
 let html=fs.readFileSync(path.join(pub,'index.html'),'utf8');
 const data={};for(const n of ['terrain','buildings','osm'])data[n]=JSON.parse(fs.readFileSync(path.join(pub,`assets/${n}.json`),'utf8'));
 data.materials24={};for(const name of fs.readdirSync(path.join(pub,'assets/ventrosa24')).filter(n=>n.endsWith('.png')))data.materials24[name]='data:image/png;base64,'+fs.readFileSync(path.join(pub,'assets/ventrosa24',name)).toString('base64');
 if(!plazaDemo){data.referencePhotos25={};for(const name of fs.readdirSync(path.join(pub,'assets/references25')).filter(n=>n.endsWith('.png')))data.referencePhotos25[name]='data:image/png;base64,'+fs.readFileSync(path.join(pub,'assets/references25',name)).toString('base64');}
 data.archiveImages=Object.fromEntries(fs.readdirSync(path.join(pub,'assets/archive')).filter(n=>n.endsWith('.jpg')).map(n=>[n,'data:image/jpeg;base64,'+fs.readFileSync(path.join(pub,'assets/archive',n)).toString('base64')]));
 data.ortho='data:image/jpeg;base64,'+fs.readFileSync(path.join(pub,'assets/ortofoto.jpg')).toString('base64');
 function embedModels(folder,names){
  return Object.fromEntries(names.map(name=>[name,fs.readFileSync(path.join(pub,'assets',folder,name+'.glb')).toString('base64')]));
 }
 data.visitors=embedModels('visitors',['man','woman','man-winter','woman-winter','mayor','host','neighbour','npc-hair']);
 data.winterKnit='data:image/webp;base64,'+fs.readFileSync(path.join(pub,'assets/visitors/fisherman-knit.webp')).toString('base64');
 data.animals=embedModels('animals',['sheep','deer','boar','dog']);
 data.rocketbox=embedModels('rocketbox',['baker','bench','walker','ando','llano','pool','boy','girl','male-motion','female-motion']);
 data.sheepBleat=fs.readFileSync(path.join(pub,'assets/audio/sheep-bleat.ogg')).toString('base64');
 html=html.replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+fs.readFileSync(path.join(pub,'style.css'),'utf8')+'</style>');
 html=html.replace('<script src="./game.js"></script>',()=>'<script>window.VENTROSA_DATA='+JSON.stringify(data).replace(/</g,'\\u003c')+';</script><script>'+result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>');
 html=html.replace('href="./assets/osm.json"','href="data:application/json;base64,'+Buffer.from(JSON.stringify(data.osm)).toString('base64')+'"');
  const fullNotices=fs.readFileSync(path.join(pub,'LICENCIAS.txt'),'utf8')+'\n\nTHREE.JS — MIT\n'+fs.readFileSync(path.join(pub,'licencias/three-MIT.txt'),'utf8')+'\n\nRAPIER — APACHE 2.0\n'+fs.readFileSync(path.join(pub,'licencias/rapier-Apache-2.0.txt'),'utf8')+'\n\nMAKEHUMAN / ARA 3D GEN\n'+fs.readFileSync(path.join(pub,'assets/visitors/LICENSE.txt'),'utf8')+'\n'+fs.readFileSync(path.join(pub,'licencias/ara3dgen-MIT.txt'),'utf8');
 const rocketNotices='\n\nMICROSOFT ROCKETBOX\n'+fs.readFileSync(path.join(pub,'assets/rocketbox/LICENSE-ROCKETBOX.md'),'utf8')+'\n'+fs.readFileSync(path.join(pub,'assets/rocketbox/CREDITS.md'),'utf8');
 html=html.replace('href="./LICENCIAS.txt" target="_blank"','href="data:text/plain;base64,'+Buffer.from(fullNotices+rocketNotices).toString('base64')+'" download="LICENCIAS.txt"');
 if(plazaDemo)html=html.replace('<body>','<body data-plaza-demo data-public-build>').replace('<title>Ventrosa · A tu paso</title>','<title>Ventrosa · Comparación de la plaza</title>').replace(/<li>Modo V:.*?<\/li>/,'');
 const target=path.resolve(__dirname,plazaDemo?'../Ventrosa-Demo-Plaza.html':'Ventrosa.html');
 fs.writeFileSync(target,html);
 console.log('Archivo generado:',target,fs.statSync(target).size,'bytes');
})().catch(e=>{console.error(e);process.exit(1)});
