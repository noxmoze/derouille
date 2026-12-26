// Focused TDD scene contract, independent of the full final battery.
const {build}=require('esbuild');const {chromium}=require('playwright');const fs=require('node:fs');const assert=require('node:assert/strict');const {readCatalog}=require('../mascotte-data.cjs');
(async()=>{
 const es=JSON.parse(fs.readFileSync('coach/exercices.json')).exercices;
 const data=readCatalog('assets/mascotte.glb','assets/clips.json',es);data.exercises=Object.fromEntries(es.map(e=>[e.id,e]));
 const bundle=(await build({entryPoints:['mascotte.mjs'],bundle:true,format:'iife',write:false})).outputFiles[0].text;
 fs.mkdirSync('.build',{recursive:true});fs.writeFileSync('.build/clarity.html',`<style>${fs.readFileSync('style.css','utf8')}.mascotte-stage{position:relative;width:335px;height:335px}#clarity-probe{width:335px}</style><div class="mascotte-stage"></div><script id="mascotte-data" type="application/json">${JSON.stringify(data).replace(/</g,'\\u003c')}</script><script>${bundle.replace(/<\/script/gi,'<\\/script')}</script>`);
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{
 const page=await b.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.goto('file://'+process.cwd()+'/.build/clarity.html');
 for(const key of ['bird-dog','rouleau-fessiers','rowing-haltere-un-bras--miroir','hip-thrust','squat-poids-du-corps']){
 const r=await page.evaluate(async key=>{const p=await Mascotte.createScene(document.querySelector('.mascotte-stage'),key,{width:335});p.seek(p.meta.duree_s*.3);p.render();const c=p.clarity;const before=p.camera.position.clone();p.otherView();const noJump=p.camera.position.distanceTo(before)<1e-8;await new Promise(r=>setTimeout(r,350));const moved=p.camera.position.distanceTo(before)>.01;p.rotate(0);const r={hasZone:!!p.meta.zone,zoneVisible:p.scene.children.some(o=>o.geometry?.type==='SphereGeometry'&&o.material?.color?.getHexString()==='ff8a1f'&&o.material.depthTest===false),noJump,moved,exists:!!c,badges:document.querySelectorAll('.clarity-badge').length,trace:!!c?.trace,contacts:c?.contacts?.length,ring:c?.contacts?.every(x=>x.ring.material.depthTest===false&&x.ring.renderOrder===2),alt:typeof p.otherView,ghost:!!c?.ghost,tracked:c.tracked?.name,expectedTracked:p.meta.suivi?.os};p.dispose();r.cleaned=document.querySelectorAll('.clarity-badge').length===0;return r;},key);
 if(r.hasZone)assert.ok(r.zoneVisible,'le halo ne doit pas être caché dans le bassin');assert.ok(r.noJump,'transition sans saut');assert.ok(r.moved,'autre vue après 250 ms');assert.equal(r.exists,true,key+' clarity');if(r.expectedTracked)assert.equal(r.tracked,r.expectedTracked,'le suivi cao prime');if(key==='hip-thrust')assert.equal(r.badges,2);assert.ok(r.badges>0);assert.ok(r.contacts>=0);assert.ok(r.ring);assert.ok(r.ghost);assert.equal(r.alt,'function');assert.equal(r.cleaned,true);console.log('PASS clarity scene',key,r);
 }
 const manual=await page.evaluate(async()=>{
  const e=Mascotte.data.exercises['rouleau-fessiers'],host=document.createElement('div');host.id='clarity-probe';
  host.innerHTML=Mascotte.art(e,{mode:'fiche',side:'gauche'},0,'<div class="figure-steps"></div>');document.body.append(host);
  const el=host.querySelector('.mascotte-player'),p=await Mascotte.createScene(host.querySelector('.mascotte-stage'),'rouleau-fessiers',{width:335});Mascotte.players.set(el,p);
  host.querySelector('[data-mascotte-step="0"]').click();p.seek(p.meta.duree_s*.5);p.render();host.querySelector('.mascotte-poster').hidden=true;
  return {pressed:host.querySelector('[data-mascotte="auto"]').getAttribute('aria-pressed'),buttons:[...host.querySelectorAll('button')].map(b=>({text:b.textContent,fits:b.scrollWidth<=b.clientWidth+1,height:b.getBoundingClientRect().height}))};
 });
 assert.equal(manual.pressed,'false','le pas à pas désactive Auto pour les lecteurs d’écran');
 assert.ok(manual.buttons.every(b=>b.fits&&b.height>=44),JSON.stringify(manual.buttons));
 await page.locator('#clarity-probe').screenshot({path:'../clarity-preview.png'});
 assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
