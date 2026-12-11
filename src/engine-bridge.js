import {animalPrefab} from './animal-models.js';
import {BIKE_HOME} from './bicycle.js';
import {CHURCH_PATH,CHURCH_GREEN,CHURCH_WALL_PATH} from './street-surfaces.js';
import {DAY_PRESETS,WEATHER} from './environment.js';
import * as THREE from 'three';
import * as data from './game-data.js';
import {ROUTE_FACADES} from './route-facades.js';
import {ANDO_FACADES} from './ando-facades.js';
import {createAvatar} from './avatar.js';
import {createTools} from './tools.js';
import {PLAZA_SHOTS} from './plaza-demo.js';

export function engineBridge(scene,env){
 function plazaScene(){
  const root=new THREE.Group(),clip=new THREE.Box3(
   new THREE.Vector3(-137,-60,24),new THREE.Vector3(85,170,253));
  root.name='Ventrosa-UTM-local';
  const box=new THREE.Box3(),matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),normal=new THREE.Vector3();
  for(const node of scene.children){
   if(node.userData.gameplayDynamic)continue;
   node.traverse(mesh=>{
    if(!mesh.isMesh||(!mesh.visible&&!mesh.userData.nearFacadeDetail))return;
    const g=mesh.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),u=g.getAttribute('uv'),c=g.getAttribute('color');
    if(!p||Array.isArray(mesh.material))return;
    if(!g.boundingBox)g.computeBoundingBox();
    const position=[],color=[],normalData=[],uv=[],indices=g.index,points=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
    const tint=new THREE.Color();
    for(let instance=0;instance<(mesh.isInstancedMesh?mesh.count:1);instance++){
     matrix.copy(mesh.matrixWorld);
     tint.set(0xffffff);
     if(mesh.isInstancedMesh){
      mesh.getMatrixAt(instance,matrix);
      matrix.premultiply(mesh.matrixWorld);
      if(mesh.instanceColor)mesh.getColorAt(instance,tint);
     }
     if(Math.abs(matrix.determinant())<1e-10||!box.copy(g.boundingBox).applyMatrix4(matrix).intersectsBox(clip))continue;
     normalMatrix.getNormalMatrix(matrix);
     const count=indices?.count??p.count;
     for(let i=0;i<count;i+=3){
      for(let j=0;j<3;j++)points[j].fromBufferAttribute(p,indices?indices.getX(i+j):i+j).applyMatrix4(matrix);
      if(!box.setFromPoints(points).intersectsBox(clip))continue;
      for(let j=0;j<3;j++){
       const k=indices?indices.getX(i+j):i+j;
       position.push(points[j].x,points[j].y,points[j].z);
       uv.push(u?.getX(k)??0,u?.getY(k)??0);
       if(n){
        normal.fromBufferAttribute(n,k).applyNormalMatrix(normalMatrix);
        normalData.push(normal.x,normal.y,normal.z);
       }
       if(c||mesh.instanceColor)color.push(tint.r*(c?.getX(k)??1),tint.g*(c?.getY(k)??1),tint.b*(c?.getZ(k)??1));
      }
     }
    }
    if(!position.length)return;
    const geo=new THREE.BufferGeometry(),material=mesh.material.clone();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    if(normalData.length)geo.setAttribute('normal',new THREE.Float32BufferAttribute(normalData,3));
    else geo.computeVertexNormals();
    material.vertexColors=Boolean(color.length);
    if(color.length)geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
    const output=new THREE.Mesh(geo,material);
    output.name=mesh.name||'VentrosaTerreno'+root.children.length;
    root.add(output);
   });
  }
  const marks=new THREE.MeshBasicMaterial({color:0x00ff74});
  const mark=(name,x,y,z)=>{
   const marker=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.2),marks);
   marker.name=marker.geometry.name=name;marker.position.set(x,y,z);root.add(marker);
  };
  const shot=PLAZA_SHOTS[0],[x,z]=shot.spawn;
  mark('VT_INICIO',x,env.ground(x,z)+1.15,z);
  mark('VT_VISTA_PLAZA',...shot.eye);
  mark('VT_MIRA_PLAZA',...shot.target);
  mark('VT_VISTA_CASA',...PLAZA_SHOTS[1].eye);
  mark('VT_MIRA_CASA',...PLAZA_SHOTS[1].target);
  return root;
 }
 function staticScene(unrealPreview=false){
  if(unrealPreview)return plazaScene();
  const root=new THREE.Group();root.name='Ventrosa-UTM-local';
  for(const child of scene.children){if(child.isLight||child.isCamera||child.userData.gameplayDynamic)continue;
   if(child.isInstancedMesh){const positions=[],colors=[],uv=[],normals=[],g=child.geometry.index?child.geometry.toNonIndexed():child.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color,m=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),v=new THREE.Vector3(),nn=new THREE.Vector3(),tint=new THREE.Color();for(let i=0;i<child.count;i++){child.getMatrixAt(i,m);m.premultiply(child.matrixWorld);if(Math.abs(m.determinant())<1e-10)continue;normalMatrix.getNormalMatrix(m);tint.copy(child.material.color);if(child.instanceColor){const t=new THREE.Color();child.getColorAt(i,t);tint.multiply(t);}for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k).applyMatrix4(m);positions.push(...v.toArray());nn.fromBufferAttribute(n,k).applyNormalMatrix(normalMatrix);normals.push(...nn.toArray());uv.push(u?.getX(k)||0,u?.getY(k)||0);colors.push(tint.r*(c?.getX(k)??1),tint.g*(c?.getY(k)??1),tint.b*(c?.getZ(k)??1));}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));const material=child.material.clone();material.color.set(0xffffff);material.vertexColors=true;const mesh=new THREE.Mesh(geo,material);mesh.name=child.name||'baked-vegetation';root.add(mesh);if(g!==child.geometry)g.dispose();
   }else{const clone=child.clone(true);if(child.userData.nearFacadeDetail)clone.visible=true;clone.traverse(o=>{o.userData={};});root.add(clone);}
  }
  return root;
 }
 function manifest(){return{version:data.SCENE_VERSION,units:'metres',axes:{x:'east',y:'up',z:'south'},crs:'EPSG:25830',origin:{E:512300,N:4667150,H:960},worldConversion:{E:'x + 512300',N:'4667150 - z',H:'y + 960'},playableBounds:{x:[-325,425],z:[-425,325]},spawn:env.safePoint(env.mapData.pois.find(p=>p.id==='way/985862469')),buildings:env.structures,facadeObservations:ANDO_FACADES,routeFacadeObservations:ROUTE_FACADES,protectedCorrections:{casaCal7Gate:{x:-8.8,z:145.22},revilla23:{bta:922947,x:-25.2,z:103.81},casaCal5:{bta:922955,rightDoorWidth:1.05,leftDoorWidth:1.85},fountain:{bta:918424,front:[.92,-.39]},barbecue:env.mapData.interactions?.asador},landmarks:env.mapData.pois,interactions:env.mapData.interactions,roads:env.mapData.roads,water:env.mapData.water,atmosphere:{presets:DAY_PRESETS,weather:WEATHER,current:env.atmosphere,implementation:'src/environment.js: local visual simulation, no live weather connection'},gameplay:{bicycle:{home:BIKE_HOME,controls:'E mount/dismount; W pedal; S brake; A/D steer; Shift faster'},churchApproach:CHURCH_PATH,churchGardenPath:CHURCH_WALL_PATH,churchGreen:CHURCH_GREEN,sheepfold:{bta:922940,source:'user correction'},woodSites:data.WOOD_SITES,trees:[...data.CUTTABLE_TREES,...env.huntTrees],mus:{seats:4,mode:'local bots',difficulties:['easy','normal','hard']},boars:data.BOAR_HOMES,deer:data.DEER_HOMES,provisions:{fuel:{wood:1,seconds:120},cook:{raw:1,cooked:1},eat:{cooked:1,vigorSeconds:90}},huntingBounds:data.HUNT_BOUNDS,poolBar:data.POOL_BAR,controls:data.CONTROLS},contracts:{character:'avatar.glb · named bones + tool-socket; attach exactly one tool prefab',toolForward:'+Z',animations:['idle','walk','run','axe-chop','shotgun-aim','chainsaw-cut','bicycle-pedal'],save:'wood/game/raw/cooked/eaten counters and collected tree IDs; game logic must be adapted to the destination engine'},rendering:{staticReference:'world.glb is the rendered reference scene; building records preserve separate authoring anchors',materials:'PBR color/normal maps embedded; procedural particles are described by interaction anchors, not baked into the static scene'}};}
 function collisions(){const out=[];env.world.forEachCollider(c=>{if(!env.staticCollisionHandles.includes(c.handle))return;const s=c.shape,record={type:c.shapeType(),position:c.translation(),rotation:c.rotation()};for(const key of ['halfExtents','radius','halfHeight','vertices','indices'])if(s[key]!==undefined)record[key]=ArrayBuffer.isView(s[key])?Array.from(s[key]):s[key];out.push(record);});return{format:'Rapier fixed collider recipes',units:'metres',shapeTypes:{cuboid:1,ball:0,capsule:2,cylinder:10,trimesh:6,convexPolyhedron:9},colliders:out};}
 function character(look='man',preview=false){
  const rig=createAvatar({look}),tools=createTools(rig.tools),clips=[];
  const actions=[['idle',2,0,'walk'],['walk',1,3,'walk'],['run',.8,5.7,'walk'],['axe-chop',1.03,0,'wood'],['shotgun-aim',2,0,'hunt'],['chainsaw-cut',2,0,'saw'],['bicycle-pedal',1,0,'bike']];
  for(const[name,duration,speed,mode]of (preview?actions.slice(0,3):actions)){
   rig.resetTransition();rig.update(0,speed,0,{mode:'walk'});
   const times=[],rotations=new Map(Object.keys(rig.bones).map(n=>[n,[]])),pelvis=[],toolPosition=[],toolRotation=[],frames=Math.ceil(duration*30);
   for(let i=0;i<=frames;i++){const t=duration*i/frames;times.push(t);tools.update(mode,t,mode==='wood'?{time:t,duration}:null,mode==='saw',10,0);rig.update(1/30,speed,t/duration*Math.PI*2,mode==='bike'?{mode:'bike',pedalPhase:t/duration*Math.PI*2,grips:{right:[-.29,1.12,.64],left:[.29,1.12,.64]}}:tools.pose());for(const[n,b]of Object.entries(rig.bones))rotations.get(n).push(...b.quaternion.toArray());pelvis.push(...rig.bones.pelvis.position.toArray());toolPosition.push(...rig.tools.position.toArray());toolRotation.push(...rig.tools.quaternion.toArray());}
   const tracks=[...rotations].map(([n,values])=>new THREE.QuaternionKeyframeTrack(n+'.quaternion',times,values));tracks.push(new THREE.VectorKeyframeTrack('pelvis.position',times,pelvis),new THREE.VectorKeyframeTrack('tool-socket.position',times,toolPosition),new THREE.QuaternionKeyframeTrack('tool-socket.quaternion',times,toolRotation));clips.push(new THREE.AnimationClip(name,duration,tracks));
  }
  for(const m of Object.values(tools.models))rig.tools.remove(m);tools.update('walk',0,null,false,10,0);rig.update(0,0,0,tools.pose());rig.root.name='Ventrosa-character';return{root:rig.root,animations:clips};
 }
 function prefabs(){const rig=createAvatar(),tools=createTools(rig.tools),result={};for(const[name,mesh]of Object.entries(tools.models)){const m=mesh.clone(true);m.visible=true;m.children.forEach(c=>c.visible=false);m.userData={};result[name]=m;}for(const[name,key]of [['tree','cuttable-trees'],['stump','tree-stumps']]){const source=scene.getObjectByName(key);const m=new THREE.Mesh(source.geometry,source.material);m.name=name;result[name]=m;}for(const kind of ['boar','deer','sheep','dog'])result[kind]=animalPrefab(kind).root;const cycle=scene.getObjectByName('bicycle');if(cycle){result.bicycle=cycle.clone(true);result.bicycle.name='bicycle';result.bicycle.position.set(0,0,0);result.bicycle.rotation.set(0,0,0);}return result;}
 return{staticScene,manifest,collisions,character,prefabs};
}
