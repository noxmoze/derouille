// Real 375 px exercise sheets. No scoring is performed here.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const ids=['rouleau-fessiers','rowing-haltere-un-bras','bird-dog','etirement-flechisseurs-hanche','rotation-pied-interieur-bande','rotation-externe-90','hip-thrust','couch-stretch'];
(async()=>{
 const [html,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 const errors=[],network=[],captures=[];
 try {
  const context=await browser.newContext({viewport:{width:375,height:812},offline:true});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.goto('file://'+path.resolve(html));
  await page.locator('[data-action="skip-onboard"]').click();
  for(const id of ids){
   await page.evaluate(id=>{const b=document.createElement('button');b.dataset.action='detail';b.dataset.id=id;document.body.append(b);b.click();b.remove();},id);
   const sides=await page.locator('dialog [data-action="figure-side"]').evaluateAll(bs=>bs.map(b=>b.dataset.side));
   for(const side of sides.length?sides:['bilateral']){
    if(side!=='bilateral')await page.locator(`dialog [data-action="figure-side"][data-side="${side}"]`).click();
    await page.waitForFunction(()=>document.querySelector('dialog .mascotte-player')?.dataset.ready==='webgl');
    await page.evaluate(()=>{document.querySelector('dialog').scrollTop=0;const el=document.querySelector('dialog .mascotte-player');el.dataset.auto='false';el.querySelector('[data-mascotte="auto"], [data-frame="auto"]')?.setAttribute('aria-pressed','false');const p=Mascotte.players.get(el);p.seek(p.meta.duree_s*.5);p.render();});
    await page.waitForTimeout(150);
    await page.evaluate(()=>{const el=document.querySelector('dialog .mascotte-player');Mascotte.players.get(el).render();});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const file=path.join(out,id+(side==='droit'?'--droit':'')+'.png');await page.screenshot({path:file,fullPage:true});captures.push(file);
   }
   await page.locator('[data-action="close"]').click();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({captures,errors,network,viewport:[375,812]},null,2));
  console.log('PASS',captures.length,'captures 375 px, console 0, réseau 0');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
