// Targeted regression checks only. Reuse posters for the fast source fixture.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {build}=require('esbuild'),{chromium}=require('playwright');
(async()=>{
 const input=process.argv[2];let target=input;
 if(!input){
  const old=fs.readFileSync('essai/index.html','utf8');
  let html=fs.readFileSync('template.html','utf8');
  for(const [key,file] of Object.entries({STYLE:'style.css',CORE:'core.js',POSES:'poses.js',APP:'app.js',DATA:'coach/exercices.json',RULES:'coach/regles-routines.json'}))html=html.replace('/*'+key+'*/',()=>fs.readFileSync(file,'utf8'));
  const bundle=(await build({entryPoints:['mascotte.mjs'],bundle:true,format:'iife',write:false})).outputFiles[0].text;
  html=html.replace('/*MASCOTTE_DATA*/',()=>old.match(/<script type="application\/json" id="mascotte-data">([\s\S]*?)<\/script>/)[1]).replace('/*MASCOTTE*/',()=>bundle.replace(/<\/script/gi,'<\\/script'));
  fs.mkdirSync('.build',{recursive:true});target='.build/ux-corrections.html';fs.writeFileSync(target,html);
 }
 const digest=require('node:crypto').createHash('sha256').update(fs.readFileSync(target)).digest('hex');
 console.log('HTML vérifié :',path.resolve(target),'SHA256',digest,'viewport 375x812 offline file://');
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});let failures=0;
 const check=(name,fn)=>{try{fn();console.log('PASS',name);}catch(e){failures++;console.error('FAIL',name,e.message);}};
 try{
  const context=await browser.newContext({viewport:{width:375,height:812},offline:true});
  await context.addInitScript(()=>localStorage.setItem('routine:v2',JSON.stringify({version:2,onboarded:true,routines:[{id:'ux',name:'Hip thrust',exerciseIds:['hip-thrust']}]})));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('file://'+path.resolve(target));
  await page.locator('[data-page="library"]').click();
  await page.locator('#exerciseSearch').fill('Hip thrust');
  await page.locator('[data-action="detail"][data-id="hip-thrust"]').click();
  await page.waitForSelector('.mascotte-player[data-ready="webgl"]');
  for(let i=0;i<4;i++){
   await page.locator(`[data-mascotte-step="${i}"]`).click();
   const state=await page.evaluate(()=>{const el=document.querySelector('.mascotte-player'),p=Mascotte.players.get(el),r=[...el.querySelectorAll('.clarity-badge')].map(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height};});return {badge:el.querySelector('.figure-pose').textContent.trim(),active:[...el.querySelectorAll('[data-mascotte-step]')].map(e=>e.getAttribute('aria-pressed')),nom:Mascotte.stepsFor(p.meta,Mascotte.data.exercises['hip-thrust'])[+el.querySelector('[aria-current="step"]').dataset.mascotteStep].nom,rects:r};});
   check('étape '+(i+1)+' badge et aria-pressed',()=>{assert.equal(state.badge,(i+1)+' '+state.nom);assert.deepEqual(state.active,Array.from({length:4},(_,j)=>String(i===j)));});
   check('étape '+(i+1)+' badges séparés de 4px',()=>{const [a,b]=state.rects;assert.ok(a&&b);const dx=Math.max(0,Math.abs(a.x-b.x)-28),dy=Math.max(0,Math.abs(a.y-b.y)-28);assert.ok(Math.hypot(dx,dy)>=4-0.1,JSON.stringify(state.rects));});
  }
  await page.screenshot({path:'../corrections-fiche-375.png',fullPage:true});
  const anchors=await page.evaluate(()=>{const el=document.querySelector('.mascotte-player'),p=Mascotte.players.get(el),w=p.renderer.domElement.width/p.renderer.getPixelRatio();const names=p.meta.travail_zone?.map(x=>(x.startsWith('bras_')?'Hand_':'Foot_')+(x.endsWith('_G')?'L':'R'))||[p.meta.zone.os,p.meta.zone.os.replace(/_[LR]$/,'_R')];return [...el.querySelectorAll('.clarity-badge')].map((b,i)=>{const bone=p.model.getObjectByName(names[i]);const v=bone.getWorldPosition(p.target.clone()).project(p.camera),line=b.nextElementSibling;return Math.hypot(parseFloat(line.style.left)-(v.x+1)*w/2,parseFloat(line.style.top)-(1-v.y)*w/2);});});
  check('ancrages corporels conservés',()=>assert.ok(anchors.every(d=>d<.01),JSON.stringify(anchors)));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('[data-mascotte-step="2"]').click();
  const fallback=await page.locator('.figure-pose').textContent();
  check('repli statique synchronisé',()=>assert.equal(fallback.trim(),'3 Tiens'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('[data-action="try-exercise"]').click();
  await page.waitForTimeout(200);
  const layout=await page.evaluate(()=>{const bar=document.querySelector('.session-controls'),section=document.querySelector('.session-wrap');return {position:getComputedStyle(bar).position,padding:parseFloat(getComputedStyle(section).paddingBottom),height:bar.getBoundingClientRect().height,scrollY,buttons:[...bar.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height};})};});
  check('barre fixe, place réservée, boutons visibles sans défilement',()=>{assert.equal(layout.position,'fixed');assert.equal(layout.scrollY,0);assert.ok(layout.padding>=layout.height+16-1,JSON.stringify(layout));assert.ok(layout.buttons.every(r=>r.x>=0&&r.right<=375&&r.y>=0&&r.bottom<=812&&r.w>=44&&r.h>=44),JSON.stringify(layout));});
  await page.screenshot({path:'../corrections-pause-375.png'});
  await page.locator('[data-action="pause"]').click();
  const pausedLabel=await page.locator('[data-action="pause"]').textContent();
  check('Pause fonctionne',()=>assert.match(pausedLabel,/Reprendre/));
  const phaseBefore=await page.locator('.session-title .eyebrow').textContent();
  await page.locator('[data-action="next-step"]').click();
  const phaseAfter=await page.locator('.session-title .eyebrow').textContent();
  check('Suivant fonctionne',()=>assert.notEqual(phaseBefore,phaseAfter));
  await context.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:original.call(this,type,...args);};});
  const noGL=await context.newPage();noGL.on('pageerror',e=>errors.push(String(e)));
  await noGL.goto('file://'+path.resolve(target));await noGL.locator('[data-page="library"]').click();await noGL.locator('#exerciseSearch').fill('Hip thrust');await noGL.locator('[data-action="detail"][data-id="hip-thrust"]').click();
  await noGL.waitForSelector('.mascotte-player[data-ready="fallback"]');
  for(let i=0;i<4;i++){
   await noGL.locator(`[data-mascotte-step="${i}"]`).click();
   const state=await noGL.evaluate(()=>({badge:document.querySelector('.figure-pose').textContent.trim(),image:document.querySelector('.mascotte-poster').naturalWidth,pressed:[...document.querySelectorAll('[data-mascotte-step]')].map(e=>e.getAttribute('aria-pressed'))}));
   check('sans WebGL étape '+(i+1),()=>{assert.match(state.badge,new RegExp('^'+(i+1)+' '));assert.ok(state.image>0);assert.deepEqual(state.pressed,Array.from({length:4},(_,j)=>String(i===j)));});
  }
  check('aucune erreur JS hors ligne file://',()=>assert.deepEqual(errors,[]));
 }finally{await browser.close();}
 console.log('Échecs ciblés :',failures);if(failures)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1);});
