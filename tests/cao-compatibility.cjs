// Optional read-only compatibility probe for a supplied cao lot. No app publication.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {build}=require('esbuild');
const {chromium}=require('playwright');
const {readCatalog}=require('../mascotte-data.cjs');
(async()=>{
 const [glb,clips]=process.argv.slice(2);
 const exercises=JSON.parse(fs.readFileSync('coach/exercices.json')).exercices;
 const data=readCatalog(glb,clips,exercises);
 data.exercises=Object.fromEntries(exercises.map(e=>[e.id,e]));
 const bundle=(await build({entryPoints:['mascotte.mjs'],bundle:true,minify:true,format:'iife',write:false})).outputFiles[0].text;
 fs.mkdirSync('.build',{recursive:true});
 const harness=path.resolve('.build/compatibility.html');
 fs.writeFileSync(harness,`<!doctype html><meta charset="utf-8"><div id="scene"></div><script id="mascotte-data" type="application/json">${JSON.stringify(data).replace(/</g,'\\u003c')}</script><script>${bundle.replace(/<\/script/gi,'<\\/script')}</script>`);
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[],network=[];
 try{
  const context=await browser.newContext({offline:true,viewport:{width:375,height:812}}),page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.goto('file://'+harness);
  for(const key of data.animations){
   const result=await page.evaluate(async key=>{
    const m=Mascotte,p=await m.createScene(document.querySelector('#scene'),key,{width:256,capture:true}),meta=m.data.metadata.clips[key],cam=meta.camera_conseillee;
    p.seek(meta.duree_s/2);p.render();
    const accessories=Object.values(m.data.metadata.accessoires).map(a=>{const o=p.model.getObjectByName(a.noeud);return {name:a.noeud,visible:o?.visible};});
    const colors={};p.model.traverse(o=>{if(o.isMesh)for(const mat of Array.isArray(o.material)?o.material:[o.material])if(m.data.metadata.materiaux_membres.includes(mat.name))colors[mat.name]='#'+mat.color.getHexString();});
    p.setTheme('dark');const mat=p.model.getObjectByName('acc_tapis');
    const times=new Set([0,...Array.from({length:Math.ceil(meta.duree_s*m.data.metadata.fps)},(_,i)=>i/m.data.metadata.fps)]);
    const visibleMin=[Infinity,Infinity,Infinity],visibleMax=[-Infinity,-Infinity,-Infinity],v=p.camera.position.clone();
    const anim=(await m.source()).animations.find(a=>a.name===key);for(const track of anim.tracks)for(const t of track.times)times.add(t);times.add(anim.duration);
    for(const time of times){p.seek(time);p.clarity.update();p.model.traverseVisible(o=>{if(o.isMesh)for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);v.toArray().forEach((value,i)=>{visibleMin[i]=Math.min(visibleMin[i],value);visibleMax[i]=Math.max(visibleMax[i],value);});}});for(const c of p.clarity.contacts)if(c.white.visible){const radius=c.white.geometry.parameters.outerRadius;for(let axis=0;axis<3;axis++){visibleMin[axis]=Math.min(visibleMin[axis],c.white.position.getComponent(axis)-radius);visibleMax[axis]=Math.max(visibleMax[axis],c.white.position.getComponent(axis)+radius);}}}
    const result={union:[p.union.min.toArray(),p.union.max.toArray()],visibleUnion:[visibleMin,visibleMax],accessories,colors,baseAz:p.baseAz,anchor:p.cameraAnchor?.toArray(),fov:p.camera.fov,syntheticMat:p.mat.visible,darkMat:mat?.material?.color?.getHexString(),label:m.workingSide(key),expectedLabel:meta.libelle_cote.replace('Côté qui travaille : ','')};
    p.dispose();return result;
   },key);
   const meta=data.metadata.clips[key],cam=meta.camera_conseillee;
   for(let end=0;end<2;end++)for(let axis=0;axis<3;axis++)assert.ok(Math.abs(result.union[end][axis]-result.visibleUnion[end][axis])<1e-5,`${key} cadrage ignore les descendants d’accessoires cachés : ${JSON.stringify(result)}`);
   for(const a of result.accessories)assert.equal(a.visible,meta.accessoires.includes(a.name),`${key} ${a.name}`);
   for(const [name,color] of Object.entries(result.colors))assert.equal(color.toLowerCase(),(meta.materiaux_orange.includes(name)?data.metadata.orange.a:data.metadata.couleur_corps).toLowerCase(),key+' '+name);
   assert.ok(result.anchor.every((v,i)=>Math.abs(v-[cam.target[0],cam.target[2],-cam.target[1]][i])<1e-12),key+' Blender → glTF, zéro signé normalisé par JSON');
   assert.equal(result.fov,cam.fov);assert.ok(Math.abs(result.baseAz-(meta.exercice==='hip-thrust'?-90:cam.azim)*Math.PI/180)<1e-12,key+' azimut : arrondi IEEE-754 seulement');
   assert.equal(result.syntheticMat,false,'pas de tapis doublé');assert.equal(result.darkMat,'2f4048');
   assert.equal(result.label,result.expectedLabel);
   console.log('PASS cao format 3 :',key);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log(`PASS ${data.clips.length} exercices / ${data.animations.length} clips, accessoires, orange, caméra Blender, miroirs et étiquettes. Console 0 / réseau 0.`);
 }finally{await browser.close();fs.unlinkSync(harness);}
})().catch(e=>{console.error(e);process.exit(1);});
