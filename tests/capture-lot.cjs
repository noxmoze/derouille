// Capture the real session screen, not an isolated model preview.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {values,positionals}=require('node:util').parseArgs({options:{ids:{type:'string'},output:{type:'string',default:'evidence/lot'}},allowPositionals:true});
const selected=values.ids?.split(',');
const url=positionals[0]||'file://'+path.resolve('essai/index.html');
(async()=>{
 fs.mkdirSync(values.output,{recursive:true});
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:375,height:812},hasTouch:true,offline:url.startsWith('file:'),colorScheme:'light'});
 const page=await context.newPage(),errors=[],network=[],captures=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url()!==url)network.push(r.url());});
 const response=await page.goto(url);
 const sourceBytes=url.startsWith('file:')?fs.readFileSync(require('node:url').fileURLToPath(url)):await response.body();
 const sourceSha256=require('node:crypto').createHash('sha256').update(sourceBytes).digest('hex');
 const save=complete=>fs.writeFileSync(path.join(values.output,'captures.json'),JSON.stringify({url,sourceSha256,viewport:[375,812],complete,captures,errors,network},null,2));
 await page.locator('[data-action="skip-onboard"]').click();
 await page.evaluate(()=>{const s=RoutineApp.state;s.profile.equipment=RoutineApp.data.materiel.map(e=>e.id);localStorage.setItem('routine:v2',JSON.stringify(s));});await page.reload();
 const allIds=await page.evaluate(()=>[...Mascotte.clips.keys()]);assert.equal(allIds.length,134);
 const ids=selected||allIds;assert.ok(ids.length>0&&ids.every(id=>allIds.includes(id)),'ids demandés connus');
 for(const id of ids){
  await page.evaluate(id=>{const b=document.createElement('button');b.dataset.action='detail';b.dataset.id=id;document.body.append(b);b.click();b.remove();},id);
  await page.waitForFunction(()=>document.querySelector('dialog .mascotte-player')?.dataset.ready==='webgl');
  await page.locator('[data-action="try-exercise"]').click();
  for(let i=0;i<8;i++){if(await page.locator('.session-art .mascotte-player').getAttribute('data-auto')==='true')break;await page.locator('[data-action="next-step"]').click();}
  await page.waitForFunction(()=>document.querySelector('.session-art .mascotte-player')?.dataset.ready==='webgl');
  // Freeze the timer, select a labelled pose, then seek precisely to cao's peak.
  await page.locator('[data-action="pause"]').click();
  const sides=(selected||['fente-grimpeur-rotation','buchero-bande','rouleau-fessiers','balancier-lateral-jambe','etirement-quadriceps-debout','bird-dog']).includes(id)?['gauche','droit']:['initial'];
  for(const side of sides){
   if(side!=='initial'){
    for(let i=0;i<8;i++){
     if((await page.locator('.session-title .eyebrow').innerText()).toLowerCase().includes('côté '+side))break;
     await page.locator('[data-action="next-step"]').click();
    }
    assert.match((await page.locator('.session-title .eyebrow').innerText()).toLowerCase(),new RegExp('côté '+side));
   }
   await page.locator('.session-art [data-frame="1"]').click();
   await page.waitForFunction(()=>document.querySelector('.session-art .mascotte-player')?.dataset.ready==='webgl');
   const info=await page.evaluate(()=>{
    const [el,p]=[...Mascotte.players].find(([el,p])=>el.closest('.session-art')&&p?.renderer);
    const t=p.meta.repere_camera.pic_s[0];p.seek(t);p.render();
    return {key:el.dataset.key,time:p.time,expectedPeak:t,accessories:p.meta.accessoires,orange:p.meta.materiaux_orange,camera:p.meta.camera_conseillee,label:el.querySelector('.mascotte-side').textContent};
   });
   assert.equal(info.time,info.expectedPeak);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const file=path.join(values.output,`seance-375-${id}-${side}.png`);await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});await page.screenshot({path:file,fullPage:true});captures.push({id,side,file,...info});save(false);console.log('PASS séance',id,side,info.key);
  }
  await page.locator('[data-action="quit-session"]').click();await page.locator('[data-action="stop-session"]').click();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);assert.equal(new Set(captures.map(c=>c.id)).size,ids.length);
 save(true);
 await browser.close();console.log(`PASS ${captures.length} captures / ${ids.length} exercices, 375 px, console 0, ressources externes 0`);
})().catch(e=>{console.error(e);process.exit(1);});
