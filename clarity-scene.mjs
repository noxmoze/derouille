import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {workingBones,badgeBones} from './clarity.mjs';
const palette={light:{trace:'#D6006F',contact:'#0B6E4F',ghost:'#34506B',badge:'#1D2B25',fg:'#FFFFFF'},dark:{trace:'#FF6FB5',contact:'#7BE0B0',ghost:'#9DB4CC',badge:'#F2F6F3',fg:'#1B2420'}};
const radius=name=>/Foot|Toe/.test(name)?.06:/Hand/.test(name)?.05:/LowerLeg/.test(name)?.08:/Hips/.test(name)?.12:/Head/.test(name)?.07:.14;
// Shared contact placement for drawing and cycle-wide camera fitting.
export function contactStates(model,meta,u){
 const automatic=!Array.isArray(meta.contacts);
 const descriptors=automatic?['Foot_L','Foot_R','Toe_L','Toe_R','Hand_L','Hand_R','LowerLeg_L','LowerLeg_R','Hips','Spine','Chest','Head'].map(os=>({os,surface:'auto'})):meta.contacts;
 const boxes=(meta.accessoires||[]).filter(n=>n!=='acc_tapis').map(n=>model.getObjectByName(n)).filter(Boolean).map(o=>({name:o.name,box:new T.Box3().setFromObject(o,true)}));
 return descriptors.map(d=>{
  const b=model.getObjectByName(d.os),point=b?.getWorldPosition(new T.Vector3())||new T.Vector3();
  let active=!!b&&(!d.plages||d.plages.some(([a,b])=>u>=a&&u<=b)),object=d.surface!=='sol'&&d.surface!=='auto';
  if(active&&automatic){object=false;if(point.y>.04){const near=boxes.map(x=>({...x,dist:x.box.distanceToPoint(point)})).sort((a,b)=>a.dist-b.dist)[0];active=!!near&&near.dist<=.05;if(active){object=true;near.box.clampPoint(point,point);}}else point.y=.004;
  }else if(active&&object){const box=boxes.find(x=>x.name==='acc_'+d.surface.split('.')[0]);active=!!box;if(box)box.box.clampPoint(point,point);}else point.y=.004;
  return {d,b,point,object,active,radius:(d.surface!=='sol'&&d.surface!=='auto'?.04:(d.rayon_m||radius(d.os)))+.012};
 });
}
export function addClarity(p,host,animation){
 const {model,scene,mixer,meta,camera}=p,resources=[],dom=[];
 const own=o=>{scene.add(o);resources.push(o);return o;};
 const material=(color,opacity=1,extra={})=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false,...extra});
 const bones=badgeBones(meta).map(n=>model.getObjectByName(n)).filter(Boolean);
 const start=new Map(),samples=new Map();
 const candidates=[...new Set([...bones,...workingBones(meta).map(n=>model.getObjectByName(n)).filter(Boolean),model.getObjectByName(meta.suivi?.os),...['Head','Chest','Hips'].map(n=>model.getObjectByName(n)).filter(Boolean)])].filter(Boolean);
 for(const b of candidates)samples.set(b,[]);
 for(let i=0;i<32;i++){
  mixer.setTime(animation.duration*i/32);model.updateMatrixWorld(true);
  for(const [b,points] of samples)points.push(b.getWorldPosition(new T.Vector3()));
 }
 const pathLength=pts=>pts.slice(1).reduce((s,v,i)=>s+v.distanceTo(pts[i]),0);
 const limb=candidates.filter(b=>/Hand|Foot/.test(b.name)).sort((a,b)=>pathLength(samples.get(b))-pathLength(samples.get(a)))[0];
 let tracked=model.getObjectByName(meta.suivi?.os)||limb;
 if(!meta.suivi?.os&&(!tracked||pathLength(samples.get(tracked)||[])<.04))tracked=candidates.filter(b=>/Head|Chest|Hips/.test(b.name)).sort((a,b)=>pathLength(samples.get(b))-pathLength(samples.get(a)))[0]||bones[0];
 // A supplied tracked bone can be outside the default candidates.
 if(tracked&&!samples.has(tracked)){const pts=[];for(let i=0;i<32;i++){mixer.setTime(animation.duration*i/32);model.updateMatrixWorld(true);pts.push(tracked.getWorldPosition(new T.Vector3()));}samples.set(tracked,pts);}
 mixer.setTime(0);model.updateMatrixWorld(true);
 for(const b of bones)start.set(b,b.getWorldPosition(new T.Vector3()));
 const ghost=clone(model);ghost.name='clarity-ghost';
 ghost.traverse(o=>{if(o.name.startsWith('acc_'))o.visible=false;if(o.isMesh){o.castShadow=false;o.material=material('#34506B',.28);o.renderOrder=-1;}});own(ghost);
 const xray=[];
 model.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];if(!mats.some(m=>meta.materiaux_orange?.includes(m.name)))return;
  const mesh=o.clone(false);mesh.matrixAutoUpdate=false;mesh.material=mats.map(m=>material('#FF8A1F',meta.materiaux_orange?.includes(m.name)?.45:0,{depthFunc:T.GreaterDepth}));if(!Array.isArray(o.material))mesh.material=mesh.material[0];mesh.renderOrder=1;own(mesh);xray.push([o,mesh]);
 });
 let halo,zoneRing;
 if(meta.zone){
  const r=meta.zone.rayon_m||.085;
  halo=own(new T.Mesh(new T.SphereGeometry(r,16,10),material('#FF8A1F',.45,{depthTest:false})));halo.renderOrder=1;
  zoneRing=own(new T.Mesh(new T.RingGeometry(r-.0035,r+.0035,48),material('#C94A12',1,{depthTest:false,side:T.DoubleSide})));zoneRing.renderOrder=2;
 }
 const badges=bones.map(b=>{
  const el=document.createElement('span');el.className='clarity-badge';el.setAttribute('aria-hidden','true');el.textContent=/_L$/.test(b.name)?'G':/_R$/.test(b.name)?'D':meta.cote_travaille==='droit'?'D':'G';
  el.style.cssText='position:absolute;width:28px;height:28px;box-sizing:border-box;border:2px solid white;border-radius:50%;font:700 15px/24px system-ui;text-align:center;pointer-events:none;z-index:3';host.append(el);dom.push(el);
  const line=document.createElement('span');line.style.cssText='position:absolute;height:2px;background:currentColor;transform-origin:0 50%;pointer-events:none;z-index:2';host.append(line);dom.push(line);return {b,el,line};
 });
 let trace,outline,arrow,arrowBack,curve;
 const points=samples.get(tracked)||[];
 // Projected metric length in the camera plane, not depth-only movement.
 const projected=points.map(v=>v.clone().applyMatrix4(camera.matrixWorldInverse));
 const amplitude=pathLength(projected.map(v=>new T.Vector3(v.x,v.y,0)));
 const extent=points.length?new T.Box3().setFromPoints(points).getSize(new T.Vector3()).length():0;
 if(points.length&&amplitude>=.06){
  curve=new T.CatmullRomCurve3(points,true);trace=own(new T.Mesh(new T.TubeGeometry(curve,64,.01,6,true),material('#D6006F')));outline=own(new T.Mesh(new T.TubeGeometry(curve,64,.015,6,true),material('#FFFFFF')));
  const peak=meta.repere_camera?.pic_u?.[0]??.5,t=peak*.55;
  arrow=own(new T.Mesh(new T.ConeGeometry(.04,.12,12),material('#D6006F')));arrow.position.copy(curve.getPoint(t));arrow.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),curve.getTangent(t).normalize());
  arrowBack=own(new T.Mesh(new T.ConeGeometry(.048,.135,12),material('#FFFFFF')));arrowBack.position.copy(arrow.position);arrowBack.quaternion.copy(arrow.quaternion);
 }
 if(trace){outline.renderOrder=0;trace.renderOrder=1;arrowBack.renderOrder=0;arrow.renderOrder=1;}
 const props=(meta.accessoires||[]).filter(n=>n!=='acc_tapis').map(n=>model.getObjectByName(n)).filter(Boolean);
 const wall=props.find(o=>o.name==='acc_mur');const wallEdges=wall?own(new T.Box3Helper(new T.Box3().setFromObject(wall,true),0x5B6770)):null;
 const automatic=!Array.isArray(meta.contacts);
 const descriptors=automatic?['Foot_L','Foot_R','Toe_L','Toe_R','Hand_L','Hand_R','LowerLeg_L','LowerLeg_R','Hips','Spine','Chest','Head'].map(os=>({os,surface:'auto'})):meta.contacts;
 const contacts=descriptors.map(d=>{
  const r=d.rayon_m||radius(d.os),object=d.surface!=='sol'&&d.surface!=='auto';
  const disk=own(new T.Mesh(new T.CircleGeometry(object?.04:r,24),material('#0B6E4F',.45)));
  const ring=own(new T.Mesh(new T.RingGeometry((object?.04:r)*.9,(object?.04:r)+.006,24),material('#0B6E4F',1,{depthTest:false,side:T.DoubleSide})));
  const white=own(new T.Mesh(new T.RingGeometry((object?.04:r)+.006,(object?.04:r)+.012,24),material('#FFFFFF',1,{depthTest:false,side:T.DoubleSide})));
  ring.renderOrder=white.renderOrder=2;return {d,b:model.getObjectByName(d.os),disk,ring,white,alpha:0};
 });
 let last=0;
 function update(){
  const now=performance.now(),dt=Math.min(.12,(now-last)/1000);last=now;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||p.capture,u=p.time/animation.duration;
  ghost.visible=reduced||bones.some(b=>b.getWorldPosition(new T.Vector3()).distanceTo(start.get(b))>=.03);
  for(const [src,dst] of xray)dst.matrix.copy(src.matrixWorld);
  if(halo){const b=model.getObjectByName(meta.zone.os);halo.visible=zoneRing.visible=!!b;if(b){halo.position.copy(b.localToWorld(new T.Vector3(...(meta.zone.decalage_m||[0,0,0]))));zoneRing.position.copy(halo.position);zoneRing.quaternion.copy(camera.quaternion);}}
  const w=p.renderer.domElement.width/p.renderer.getPixelRatio();
  const placed=[];
  for(const {b,el,line} of badges){
   const v=b.getWorldPosition(new T.Vector3()).project(camera),x=(v.x+1)*w/2,y=(1-v.y)*w/2;
   const candidates=[[30,-30],[30,30],[-58,-30],[-58,30]];
   for(let dy=-96;dy<=96;dy+=32)for(let dx=-96;dx<=96;dx+=32)candidates.push([dx,dy]);
   const positions=candidates.map(([dx,dy])=>({x:T.MathUtils.clamp(x+dx,6,w-34),y:T.MathUtils.clamp(y+dy,6,w-34)}));
   const free=q=>!(q.x<120&&q.y<40)&&placed.every(r=>q.x>=r.x+32||r.x>=q.x+32||q.y>=r.y+32||r.y>=q.y+32);
   const pos=positions.find(free)||positions[0];placed.push(pos);
   const bx=pos.x,by=pos.y;el.style.left=bx+'px';el.style.top=by+'px';
   // Only the label moves. The leader always starts at the projected body bone.
   const dx=bx+14-x,dy=by+14-y;line.style.left=x+'px';line.style.top=y+'px';line.style.width=Math.hypot(dx,dy)+'px';line.style.transform=`rotate(${Math.atan2(dy,dx)}rad)`;
  }
  const boxes=props.map(o=>({name:o.name,box:new T.Box3().setFromObject(o,true)}));if(wallEdges)wallEdges.box.copy(boxes.find(x=>x.name==='acc_mur').box);
  const states=contactStates(model,meta,u);
  for(const [i,c] of contacts.entries()){const {active,object,point}=states[i];
   c.alpha=reduced?(active?1:0):T.MathUtils.clamp(c.alpha+(active?1:-1)*dt/.12,0,1);
   for(const o of [c.disk,c.ring,c.white]){o.visible=c.alpha>0;o.position.copy(point);o.quaternion.copy(object?camera.quaternion:new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2));o.material.transparent=true;o.material.opacity=c.alpha*(o===c.disk?.45:1);}
  }
  if(trace){const dist=camera.position.distanceTo(p.target),ppm=w/(2*dist*Math.tan(T.MathUtils.degToRad(camera.fov/2)));trace.scale.setScalar(1); // Radius changes only, never scale the path.
   if(Math.abs((trace.userData.ppm||0)-ppm)>.5){trace.geometry.dispose();outline.geometry.dispose();trace.geometry=new T.TubeGeometry(curve,64,2/ppm,6,true);outline.geometry=new T.TubeGeometry(curve,64,3/ppm,6,true);trace.userData.ppm=ppm;}
  }
 }
 function setTheme(t){const c=palette[t];for(const {el,line} of badges){el.style.background=c.badge;el.style.color=c.fg;el.style.borderColor=t==='dark'?'#2C3C31':'white';line.style.color=c.badge;}ghost.traverse(o=>{if(o.isMesh)o.material.color.set(c.ghost);});if(trace){trace.material.color.set(c.trace);arrow.material.color.set(c.trace);}for(const c2 of contacts){c2.disk.material.color.set(c.contact);c2.ring.material.color.set(c.contact);}}
 function dispose(){for(const el of dom)el.remove();for(const o of resources){o.traverse(n=>{if(n.geometry&&!n.isSkinnedMesh&&o!==ghost&&!xray.some(([,x])=>x===o))n.geometry.dispose();if(n.material)for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose();});scene.remove(o);}ghost.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();});}
 return {update,setTheme,dispose,ghost,trace,contacts,tracked,amplitude,extent,points};
}
