// A6: real projected body vertices and contact rings, including zoomed clips.
const {build}=require('esbuild');const {chromium}=require('playwright');const fs=require('node:fs');const assert=require('node:assert/strict');const {readCatalog}=require('../mascotte-data.cjs');
(async()=>{
 const final=process.argv.includes('--final'),quick=process.argv.includes('--quick');
 const es=JSON.parse(fs.readFileSync('coach/exercices.json')).exercices;
 const data=readCatalog('assets/mascotte.glb','assets/clips.json',es);data.exercises=Object.fromEntries(es.map(e=>[e.id,e]));
 if(!final){const bundle=(await build({entryPoints:['mascotte.mjs'],bundle:true,format:'iife',write:false})).outputFiles[0].text;fs.mkdirSync('.build',{recursive:true});fs.writeFileSync('.build/framing.html',`<div id="scene" style="position:relative"></div><script id="mascotte-data" type="application/json">${JSON.stringify(data).replace(/</g,'\\u003c')}</script><script>${bundle.replace(/<\/script/gi,'<\\/script')}</script>`);}
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});const results=[],errors=[],network=[];
 try{const context=await browser.newContext({offline:true,viewport:{width:375,height:812}});const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});await page.goto('file://'+process.cwd()+(final?'/Routine.html':'/.build/framing.html'));
 if(final)await page.evaluate(()=>{const h=document.createElement('div');h.id='scene';h.style.position='relative';document.body.append(h);});
 const keys=quick?['etirement-flechisseurs-hanche','couch-stretch','rotation-pied-interieur-bande']:data.animations;
 for(const key of keys){
 const r=await page.evaluate(async key=>{
  const p=await Mascotte.createScene(document.querySelector('#scene'),key,{width:335,capture:true}),v=p.camera.position.clone(),animation=(await Mascotte.source()).animations.find(a=>a.name===key);
  const times=new Set([0,animation.duration/2,animation.duration-1e-5]);for(let t=0;t<animation.duration;t+=1/Mascotte.data.metadata.fps)times.add(t);for(const track of animation.tracks)for(const t of track.times)times.add(Math.min(t,animation.duration-1e-5));
  let body=0,contact=0,frames=0;
  const check=o=>{for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld).project(p.camera);body=Math.max(body,Math.abs(v.x),Math.abs(v.y));}};
  const sizes=[];
  for(const [viewport,tile] of [[375,335],[768,560],[1280,480],[256,256],[128,128]]){
   p.resize(tile);body=0;contact=0;
   for(const time of times){p.seek(time);p.clarity.update();p.model.traverseVisible(o=>{if(o.isMesh)check(o);});for(const c of p.clarity.contacts)if(c.white.visible){const o=c.white;o.updateMatrixWorld(true);for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld).project(p.camera);contact=Math.max(contact,Math.abs(v.x),Math.abs(v.y));}}frames++;}
   sizes.push({viewport,tile,body,contact,contactMargin:(1-contact)*tile/2});
  }
  const initial=p.camera.position.clone();p.rotate(.4);p.rotate(0);const reset=p.camera.position.distanceTo(initial);p.dispose();
  return {key,body:Math.max(...sizes.map(s=>s.body)),contact:Math.max(...sizes.map(s=>s.contact)),frames,reset,sizes};
 },key);results.push(r);console.log('FRAME',JSON.stringify(r));
 assert.ok(r.body<=.90+1e-6,`${key}: corps/accessoire hors borne 90%: ${r.body}`);for(const s of r.sizes)assert.ok(s.contactMargin>=6-1e-4,`${key}: contact marge ${s.contactMargin}px à ${s.viewport}`);assert.ok(r.reset<1e-8,'recentrage identique');
 }
 assert.equal(results.length,quick?3:204);assert.deepEqual(errors,[]);assert.deepEqual(network,[]);fs.mkdirSync('evidence/framing',{recursive:true});fs.writeFileSync('evidence/framing/results.json',JSON.stringify({results,errors,network},null,2));console.log(`PASS A6 ${results.length} clips, 3 tailles + affiches 128/256, cycle complet, recentrage, console 0, réseau 0`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
