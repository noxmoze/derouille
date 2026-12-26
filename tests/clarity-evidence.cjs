// Real exercise sheets, with optional A6 fiche/session matrix. No blind scoring.
const {chromium}=require('playwright');const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const pilot=['rouleau-fessiers','rowing-haltere-un-bras','bird-dog','etirement-flechisseurs-hanche','rotation-pied-interieur-bande','rotation-externe-90','hip-thrust','couch-stretch'];
(async()=>{
 const [html,out]=process.argv.slice(2),a6=process.argv.includes('--a6');fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});const errors=[],network=[],captures=[],checks=[];
 try{
 for(const [width,height] of a6?[[375,812],[768,1024],[1280,800]]:[[375,812]]){
 const context=await browser.newContext({viewport:{width,height},offline:true});const page=await context.newPage();
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 await page.goto('file://'+path.resolve(html));await page.locator('[data-action="skip-onboard"]').click();
 for(const id of a6?['etirement-flechisseurs-hanche','couch-stretch','rotation-pied-interieur-bande']:pilot){
 for(const mode of a6?['fiche','seance']:['fiche']){
 await page.evaluate(id=>{const b=document.createElement('button');b.dataset.action='detail';b.dataset.id=id;document.body.append(b);b.click();b.remove();},id);
 if(mode==='seance'){await page.locator('dialog [data-action="try-exercise"]').click();await page.locator('[data-action="pause"]').click();}
 const scope=mode==='fiche'?'dialog':'#session';
 const sideButtons=await page.locator(`${scope} [data-action="figure-side"]`).evaluateAll(bs=>bs.map(b=>b.dataset.side));
 const sides=mode==='seance'?['gauche','droit']:sideButtons;
 for(const side of sides.length?sides:['bilateral']){
 if(side!=='bilateral'&&mode==='fiche')await page.locator(`${scope} [data-action="figure-side"][data-side="${side}"]`).click();
 if(mode==='seance'){
  for(let i=0;i<12&&await page.locator('#session .mascotte-player').getAttribute('data-side')!==side;i++){await page.locator('[data-action="next-step"]').click();await page.waitForTimeout(100);}
  assert.equal(await page.locator('#session .mascotte-player').getAttribute('data-side'),side,'vrai côté de la séance');
 }
 await page.waitForFunction(()=>[...Mascotte.players.values()].some(p=>p?.renderer));
 for(const phase of a6?[0,.25,.5]:[.5]){
 const result=await page.evaluate(phase=>{const [el,p]=[...Mascotte.players].find(([el,p])=>p?.renderer);el.dataset.auto='false';const pose=p.meta.duree_s*phase;p.seek(pose);p.rotate(.4);p.rotate(0);p.render();let body=0,contact=0;const v=p.camera.position.clone(),check=(o,isContact)=>{o.updateMatrixWorld(true);for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld).project(p.camera);if(isContact)contact=Math.max(contact,Math.abs(v.x),Math.abs(v.y));else body=Math.max(body,Math.abs(v.x),Math.abs(v.y));}};p.model.traverseVisible(o=>{if(o.isMesh)check(o,false);});for(const c of p.clarity.contacts)if(c.white.visible)check(c.white,true);return {key:p.key,phase,body,contactMargin:(1-contact)*p.renderer.domElement.width/p.renderer.getPixelRatio()/2,tile:p.renderer.domElement.width/p.renderer.getPixelRatio(),offset:p.offset};},phase);
 assert.ok(result.body<=.900001,JSON.stringify(result));assert.ok(result.contactMargin>=6,JSON.stringify(result));assert.equal(result.offset,0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator(`${scope} .mascotte-stage`).scrollIntoViewIfNeeded();const file=path.join(out,`${id}--${side}--${mode}--${width}--${phase}.png`);await page.screenshot({path:file,fullPage:true});captures.push(file);checks.push({...result,mode,width,height});
 }
 }
 if(mode==='fiche')await page.locator('[data-action="close"]').click();else{await page.locator('[data-action="quit-session"]').click();await page.locator('[data-action="stop-session"]').click();}
 }
 }
 await context.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({captures,checks,errors,network},null,2));console.log('PASS',captures.length,'captures et projections réelles, console 0, réseau 0');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
