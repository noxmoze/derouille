import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {unzlibSync} from 'fflate';

// One scene implementation for the application AND build-time stills.
const data = JSON.parse(document.getElementById('mascotte-data').textContent);
const rm = matchMedia('(prefers-reduced-motion: reduce)');
const clips = new Map(data.clips.map(c => [c.id, c]));
const players = new Map();
const preferences = new Map();
let sourcePromise, paused = false, raf = 0;
const themes = {
  light: {background:'#eaf1ea', floor:'#E4E7E3', mat:'#BFD3D8', shadow:0.28},
  dark: {background:'#222a30', floor:'#3A4348', mat:'#2F4048', shadow:0.45},
};
const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function theme() {
  const t = document.documentElement.dataset.theme;
  return t === 'dark' || t === 'sombre' || ((!t || t === 'auto') && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
}
function source() {
  return sourcePromise ||= new Promise((resolve,reject) => {
    const encoded=Uint8Array.from(atob(data.glb), c=>c.charCodeAt(0));
    const bytes=data.glbEncoding==='zlib'?unzlibSync(encoded):encoded;
    new GLTFLoader().parse(bytes.buffer, '', resolve, reject);
  });
}
function keyFor(e,side) {
  const base=data.metadata.clips[e.id];
  if (!base) return e.id;
  // The working leg, not the camera or the anatomical colour, decides the side.
  const work=base.travail || [];
  const legs=work.filter(x=>x.startsWith('jambe_'));
  const single=legs.length===1 ? legs[0] : work.length===1 ? work[0] : null;
  const baseSide=single?.endsWith('_D') ? 'droit' : 'gauche';
  return e.id+(e.unilateral && side && side!==baseSide ? '--miroir' : '');
}
function frameTimes(c,e) {
  // Spread the labelled steps over the useful half of the looping movement.
  const n=e.pose.positions.length;
  return Array.from({length:n},(_,i)=>c.duree * (n===1 ? 0.5 : 0.55*i/(n-1)));
}
function still(key,t,frame=0,angle=0) {
  const poses=data.posters?.[key]?.[t];
  return poses?.[frame]?.[angle+1] || poses?.[0]?.[1] || '';
}
function workingSide(key) {
  const label=data.metadata.clips[key]?.libelle_cote;
  if(label)return label.replace(/^Côté qui travaille : /,'');
  const work=data.metadata.clips[key]?.travail || [];
  const sides=new Set(work.map(x=>x.endsWith('_G')?'gauche':x.endsWith('_D')?'droit':null).filter(Boolean));
  return sides.size===1 ? [...sides][0] : 'les deux';
}
function tempo(e,level='débutant') {
  const dosage=e.dosage?.[level];
  return dosage?.repetitions && dosage?.duree_serie_s ? dosage.duree_serie_s/dosage.repetitions : clips.get(e.id).duree;
}
function clipTime(elapsed,cycle,duration) {
  const half=(Math.max(cycle,.8)-.4)/2,phase=elapsed%Math.max(cycle,.8);
  const ease=t=>t*t*(3-2*t);
  if(phase<half)return ease(phase/half)*duration/2;
  if(phase<half+.4)return duration/2;
  return duration/2+ease((phase-half-.4)/half)*duration/2;
}
function art(e,opts,index,controls) {
  const c=clips.get(e.id);
  if (!c) return null;
  const key=keyFor(e,opts.side),t=theme();
  if (opts.mode==='vignette') return `<img class="mascotte-thumb" data-mascotte-key="${key}" data-poster-frame="${opts.frame ?? e.pose.positions.length-1}" src="${still(key,t,opts.frame ?? e.pose.positions.length-1)}" alt="${escape(e.nom)}" width="360" height="360" loading="lazy">`;
  const auto=opts.animate!==false&&opts.frame==null;
  const pref=preferences.get(opts.mode+':'+e.id)||{};
  return `<div class="figure-player mascotte-player" data-figure="${escape(e.id)}" data-mode="${opts.mode}" data-side="${opts.side||''}" data-key="${key}" data-frame="${index}" data-auto="${auto}" data-speed="${pref.speed||1}" data-cycle="${tempo(e,opts.level)}"><div class="mascotte-stage" tabindex="0" data-pose="${e.id}" data-mode="${opts.mode}" data-side="${opts.side||''}" role="group" aria-label="${escape(e.nom)} en 3D. Glisser horizontalement ou utiliser les flèches pour tourner."><img class="mascotte-poster" src="${still(key,t,index)}" alt="${escape(e.pose.positions[index].nom)}" width="360" height="360"><span class="figure-pose"><b>${index+1}</b> <span>${escape(e.pose.positions[index].nom)}</span></span></div><p class="mascotte-side">${e.id==='rouleau-fessiers'?'Côté massé : '+(opts.side==='droit'?'droit':'gauche'):'Côté qui travaille : '+workingSide(key)}</p><div class="mascotte-tools"><button type="button" data-mascotte="slow" aria-pressed="${pref.speed===0.5}">Ralenti ×0,5</button><button type="button" data-mascotte="reset">Recentrer la vue</button></div>${controls}<p class="mascotte-fallback small muted" hidden>Positions fixes. Glisse pour changer de point de vue.</p></div>`;
}
const fitCache=new Map();
function bounds(model,mixer,animation,key,baseAz,elev,cameraAnchor,fov) {
  const action=mixer.clipAction(animation);action.play();
  if(fitCache.has(key))return fitCache.get(key);
  const union=new THREE.Box3(),times=new Set([0,animation.duration]);
  const tan=Math.tan(THREE.MathUtils.degToRad(fov/2))*.75;
  const views=Array.from({length:13},(_,i)=>{
    const angle=baseAz+(i-6)*Math.PI/18;
    const camera=new THREE.PerspectiveCamera();
    camera.position.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev));
    camera.lookAt(0,0,0);camera.updateMatrixWorld();
    return {rotation:new THREE.Matrix3().setFromMatrix4(camera.matrixWorldInverse),support:[-Infinity,-Infinity,-Infinity,-Infinity]};
  });
  for(let t=0;t<animation.duration;t+=1/data.metadata.fps)times.add(t);
  for(const track of animation.tracks)for(const t of track.times)times.add(t);
  const v=new THREE.Vector3();
  for(const t of times){
    mixer.setTime(Math.min(t,animation.duration-1e-5));model.updateMatrixWorld(true);
    model.traverseVisible(o=>{
      if(!o.isMesh)return;
      for(let i=0;i<o.geometry.attributes.position.count;i++){
        o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);union.expandByPoint(v);
        for(const view of views){
          const m=view.rotation.elements,x=m[0]*v.x+m[3]*v.y+m[6]*v.z,y=m[1]*v.x+m[4]*v.y+m[7]*v.z,z=m[2]*v.x+m[5]*v.y+m[8]*v.z;
          const s=view.support;s[0]=Math.max(s[0],x/tan+z);s[1]=Math.max(s[1],-x/tan+z);s[2]=Math.max(s[2],y/tan+z);s[3]=Math.max(s[3],-y/tan+z);
        }
      }
    });
  }
  const center=cameraAnchor || union.getCenter(new THREE.Vector3());
  const targets=[],distances=views.map(view=>{
    const v=center.clone().applyMatrix3(view.rotation),s=view.support;
    v.x=(s[0]-s[1])*tan/2;v.y=(s[2]-s[3])*tan/2;
    targets.push(v.clone().applyMatrix3(view.rotation.clone().transpose()));
    return Math.max((s[0]+s[1])/2-v.z,(s[2]+s[3])/2-v.z);
  });
  mixer.setTime(0);
  const result={union,distances,targets};fitCache.set(key,result);return result;
}
function roundedMat() {
  const w=.75,h=1.9,r=.04,s=new THREE.Shape();
  s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
  s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
  s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);
  s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
  const geometry=new THREE.ExtrudeGeometry(s,{depth:.018,bevelEnabled:false,curveSegments:4});
  geometry.rotateX(-Math.PI/2);
  const mat=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({roughness:1}));
  mat.position.y=-.018;mat.receiveShadow=true;mat.name='mat';return mat;
}
async function createScene(host,key,{width=360,pixelRatio=1,selectedTheme=theme(),floor=true,capture=false}={}) {
  const gltf=await source();
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:capture});
  if(!context) return null;
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,preserveDrawingBuffer:capture});
  renderer.setPixelRatio(pixelRatio);renderer.setSize(width,width);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.01,200);
  const model=clone(gltf.scene),materials=[];
  const meta=data.metadata.clips[key],c=clips.get(meta.exercice),orange=meta.materiaux_orange||[];
  const accessories=Object.values(data.metadata.accessoires||{});
  // Enlarge only the three undersized mats reported by cao. Clone the bind-pose
  // geometry, not the skinned node or animated bone. Height and top stay intact.
  const enlargedMat=['superman-alterne','adducteurs-grenouille'].includes(meta.exercice)
    ? model.getObjectByName('acc_tapis') : null;
  if(enlargedMat)enlargedMat.geometry=meta.exercice==='adducteurs-grenouille'
    ? enlargedMat.geometry.clone().scale(2.6,1,1)
    : enlargedMat.geometry.clone().scale(1.5,1,1.5);
  for(const a of accessories){const o=model.getObjectByName(a.noeud);if(o)o.visible=(meta.accessoires||[]).includes(a.noeud);}
  model.traverse(o=>{
    if(o.isMesh){
      o.castShadow=true;
      o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(orange.includes(m.name))m.color.set(data.metadata.orange.a);
        else if(data.metadata.materiaux_membres?.includes(m.name))m.color.set(data.metadata.couleur_corps);
        materials.push(m);
      }
    }
  });
  scene.add(model);
  const mixer=new THREE.AnimationMixer(model),animation=THREE.AnimationClip.findByName(gltf.animations,key);
  const floorExercise=/^(a_genoux|quatre_pattes|allonge|assis)/.test(data.exercises[meta.exercice].pose.posture_base);
  const cam=meta.camera_conseillee||c.cam||{},baseAz=THREE.MathUtils.degToRad(cam.azim??-60),elev=THREE.MathUtils.degToRad(cam.elev??(floorExercise?28:20));
  const cameraAnchor=cam.target ? new THREE.Vector3(cam.target[0],cam.target[2],-cam.target[1]) : null;
  camera.fov=cam.fov??38;camera.updateProjectionMatrix();
  const fit=bounds(model,mixer,animation,key,baseAz,elev,cameraAnchor,camera.fov),union=fit.union,target=union.getCenter(new THREE.Vector3());
  const hemi=new THREE.HemisphereLight(0xffffff,0x69717a,2.4);scene.add(hemi);
  const light=new THREE.DirectionalLight(0xffffff,2.4);light.position.set(-2,4,3);light.castShadow=true;
  light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.1,far:12});
  light.shadow.bias=-.0005;light.shadow.normalBias=.02;light.shadow.radius=4;scene.add(light);
  const fill=new THREE.DirectionalLight(0xffffff,.8);fill.position.set(2,2,4);scene.add(fill);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.021;ground.name='floor';scene.add(ground);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.ShadowMaterial({transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=0;shadow.receiveShadow=true;shadow.name='contact-shadow';scene.add(shadow);
  const grid=new THREE.GridHelper(8,32,0x7d8b8d,0xadb5b1);grid.position.y=-.002;grid.material.transparent=true;grid.material.opacity=.12;scene.add(grid);
  const mat=roundedMat();mat.position.x=target.x;mat.position.z=target.z;mat.visible=!accessories.some(a=>a.noeud==='acc_tapis')&&floorExercise;scene.add(mat);
  ground.visible=floor;
  let offset=0,disposed=false;
  const p={renderer,scene,camera,model,mixer,union,meta,key,frames:0,time:0,readyMs:0,baseAz,elev,target,cameraAnchor,mat,grid,light,fill,shadow,offset:0};
  function updateCamera(){
    const az=baseAz+offset;
    const direction=new THREE.Vector3(Math.sin(az)*Math.cos(elev),Math.sin(elev),Math.cos(az)*Math.cos(elev));
    camera.position.copy(target).add(direction);camera.lookAt(target);camera.updateMatrixWorld();
    // Exact projected vertices across all frames, not the oversized corners of a world AABB.
    const index=THREE.MathUtils.clamp(offset/(Math.PI/18)+6,0,12),lo=Math.floor(index),hi=Math.min(12,lo+1);
    const distance=THREE.MathUtils.lerp(fit.distances[lo],fit.distances[hi],index-lo);
    target.copy(fit.targets[lo]).lerp(fit.targets[hi],index-lo);
    camera.position.copy(target).addScaledVector(direction,distance);camera.lookAt(target);camera.updateMatrixWorld();
  }
  p.setTheme=t=>{
    const colors=themes[t];scene.background=new THREE.Color(colors.background);scene.fog=new THREE.Fog(colors.background,6,14);
    ground.material.color.set(colors.floor);mat.material.color.set(colors.mat);shadow.material.opacity=colors.shadow;
    for(const a of accessories){const o=model.getObjectByName(a.noeud);if(o)o.traverse(n=>{if(n.isMesh)for(const m of Array.isArray(n.material)?n.material:[n.material])m.color.set(t==='dark'&&a.couleur_sombre?a.couleur_sombre:a.couleur);});}
  };
  p.rotate=value=>{offset=THREE.MathUtils.clamp(value,-Math.PI/3,Math.PI/3);p.offset=offset;updateCamera();};
  p.seek=time=>{p.time=time;mixer.setTime(Math.min(time,animation.duration-1e-5));model.updateMatrixWorld(true);};
  p.render=()=>{if(!disposed){renderer.render(scene,camera);p.frames++;}};
  p.resize=w=>{renderer.setSize(w,w);p.render();};
  p.dispose=()=>{
    if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);
    model.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();});
    for(const m of materials)m.dispose();
    enlargedMat?.geometry.dispose();
    for(const o of [mat,ground,shadow,grid]){o.geometry.dispose();o.material.dispose();}
    light.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();
  };
  p.setTheme(selectedTheme);p.rotate(0);p.seek(0);
  host.append(canvas);p.render();p.readyMs=performance.now();
  return p;
}
function preferenceKey(el){return el.dataset.mode+':'+el.dataset.figure;}
function showStill(el,angle=0) {
  const img=el.querySelector('.mascotte-poster');
  img.src=still(el.dataset.key,theme(),+el.dataset.frame,angle);img.hidden=false;
}
function disposePlayer(el,p){p?.observer?.disconnect();p?.dispose?.();players.delete(el);}
async function mount(el) {
  if(players.has(el))return;
  players.set(el,null);
  const stage=el.querySelector('.mascotte-stage'),start=performance.now();
  let p;
  try {p=await createScene(stage,el.dataset.key,{width:Math.max(1,stage.clientWidth),pixelRatio:Math.min(devicePixelRatio,1.5)});}catch{p=null;}
  if(!el.isConnected||!players.has(el)){p?.dispose();return;}
  if(!p){el.dataset.ready='fallback';el.querySelector('.mascotte-fallback').hidden=false;players.set(el,{fallback:true,offset:0});return;}
  const c=clips.get(el.dataset.figure),e=data.exercises[el.dataset.figure];
  p.seek(frameTimes(c,e)[+el.dataset.frame]);p.render();p.firstMs=performance.now()-start;
  p.canvas=stage.querySelector('canvas');p.canvas.setAttribute('aria-label',`${e.nom}. Vue 3D orientable`);p.canvas.tabIndex=0;
  p.observer=new ResizeObserver(()=>{if(stage.clientWidth)p.resize(stage.clientWidth);});p.observer.observe(stage);
  players.set(el,p);el.dataset.ready='webgl';
  el.querySelector('.mascotte-poster').hidden=true;
}
function cleanup(){for(const [el,p] of players)if(!el.isConnected||!el.getClientRects().length||(document.querySelector('dialog[open]')&&!el.closest('dialog')))disposePlayer(el,p);}
function sync(options={}) {
  paused=!!options.paused;cleanup();
  for(const el of document.querySelectorAll('.mascotte-player')){
    if(!el.getClientRects().length||(document.querySelector('dialog[open]')&&!el.closest('dialog')))continue;
    if(!players.get(el)?.renderer)showStill(el);
    if(rm.matches){disposePlayer(el,players.get(el));showStill(el);el.dataset.ready='poster';}
    else mount(el);
  }
  startLoop();
}
function startLoop(){if(!raf)raf=requestAnimationFrame(loop);}
function loop(now) {
  raf=0;cleanup();let live=false;
  for(const [el,p] of players){
    if(!p||p.fallback)continue;
    const rect=el.getBoundingClientRect(),visible=rect.bottom>0&&rect.top<innerHeight;
    const running=!rm.matches&&!paused&&!document.hidden&&visible&&el.dataset.auto==='true';
    if(running){
      const dt=p.last?Math.min((now-p.last)/1000,.1):0;
      p.elapsed=(p.elapsed||0)+dt*Number(el.dataset.speed||1);
      const duration=clips.get(el.dataset.figure).duree;
      p.seek(clipTime(p.elapsed,Number(el.dataset.cycle),duration));p.render();live=true;
    }
    p.last=running?now:0;
  }
  if(live||[...players.values()].some(p=>!p))startLoop();
}
function rotate(el,delta,absolute=false) {
  const p=players.get(el);
  if(!p&&!rm.matches)return;
  const current=p?.offset||0,next=THREE.MathUtils.clamp(absolute?delta:current+delta,-Math.PI/3,Math.PI/3);
  if(p?.fallback){p.offset=next;showStill(el,Math.round(next/(Math.PI/3)));return;}
  if(rm.matches&&!p){
    // Reduced motion still permits a deliberate, static orbit gesture.
    mount(el).then(()=>{const q=players.get(el);if(q?.rotate){q.rotate(next);q.render();}else if(q?.fallback){q.offset=next;showStill(el,Math.round(next/(Math.PI/3)));}});return;
  }
  p?.rotate(next);p?.render();
}
let gesture;
document.addEventListener('pointerdown',event=>{
  const stage=event.target.closest('.mascotte-stage');if(!stage)return;
  stage.focus();gesture={el:stage.closest('.mascotte-player'),x:event.clientX,y:event.clientY,id:event.pointerId,locked:false};
});
document.addEventListener('pointermove',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  if(!gesture.locked&&Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){gesture=null;return;}
  if(Math.abs(dx)>5||gesture.locked){gesture.locked=true;rotate(gesture.el,-dx*.012);gesture.x=event.clientX;gesture.y=event.clientY;}
});
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,()=>gesture=null);
document.addEventListener('keydown',event=>{
  const el=event.target.closest('.mascotte-player');if(!el||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();rotate(el,event.key==='ArrowLeft'?-.15:.15);
});
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-mascotte]');if(!button)return;
  const el=button.closest('.mascotte-player');
  if(button.dataset.mascotte==='reset')rotate(el,0,true);
  else {
    const speed=Number(el.dataset.speed)===.5?1:.5;el.dataset.speed=speed;
    preferences.set(preferenceKey(el),{speed});button.setAttribute('aria-pressed',String(speed===.5));
  }
});
rm.addEventListener('change',()=>sync({paused}));
document.addEventListener('visibilitychange',()=>{for(const p of players.values())if(p)p.last=0;startLoop();});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>updateTheme());
function updateTheme(){for(const img of document.querySelectorAll('.mascotte-thumb'))img.src=still(img.dataset.mascotteKey,theme(),+img.dataset.posterFrame);for(const [el,p] of players){if(p?.setTheme){p.setTheme(theme());p.render();}if(!p||p.fallback||rm.matches)showStill(el,Math.round((p?.offset||0)/(Math.PI/3)));}}
new MutationObserver(updateTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
document.addEventListener('scroll',startLoop,{passive:true,capture:true});
window.Mascotte={art,sync,createScene,source,clips,data,players,keyFor,workingSide,frameTimes,tempo,clipTime};
