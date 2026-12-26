const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 const errors=[],network=[],results=[];
 try {
 for(const [width,height] of [[375,812],[768,1024],[1280,800]])for(const colorScheme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height},colorScheme,offline:true,reducedMotion:'reduce'});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.goto(process.argv[2]||'file://'+path.resolve('Routine.html'));
  await page.locator('[data-action="skip-onboard"]').click();
  const banner=page.locator('.beta-banner');
  assert.match(await banner.innerText(),/Version bêta/);
  assert.equal(await banner.locator('a').getAttribute('href'),'https://noxmoze.github.io/derouille/');
  assert.equal(await banner.locator('a').innerText(),'Revenir à la version actuelle');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.evaluate(()=>{const s=RoutineApp.state;s.profile.equipment=RoutineApp.data.materiel.map(e=>e.id);localStorage.setItem('routine:v2',JSON.stringify(s));});await page.reload();
  const open=async id=>page.evaluate(id=>{const b=document.createElement('button');b.dataset.action='detail';b.dataset.id=id;document.body.append(b);b.click();b.remove();},id);
  await open('rouleau-fessiers');
  for(const side of ['gauche','droit']){
   await page.locator(`dialog [data-action="figure-side"][data-side="${side}"]`).click();
   assert.equal(await page.locator('dialog .mascotte-side').innerText(),'Côté massé : fesse '+(side==='droit'?'droite':'gauche'));
   assert.equal(await page.locator('dialog .mascotte-player').getAttribute('data-key'),'rouleau-fessiers'+(side==='droit'?'--miroir':''));
  }
  await page.locator('[data-action="try-exercise"]').click();
  const seen=new Set();
  for(let i=0;i<16;i++){
   const el=page.locator('.session-art .mascotte-player');
   if(!await el.count())break;
   const side=await el.getAttribute('data-side');
   assert.equal(await el.getAttribute('data-key'),'rouleau-fessiers'+(side==='droit'?'--miroir':''));
   const auto=await el.getAttribute('data-auto');
   assert.ok(['gauche','droit'].includes(side));
   assert.equal(await page.locator('.session-art .mascotte-side').innerText(),'Côté massé : fesse '+(side==='droit'?'droite':'gauche'));
   seen.add((auto==='true'?'effort':'preparation')+':'+side);
   if([...['preparation:gauche','preparation:droit','effort:gauche','effort:droit']].every(k=>seen.has(k)))break;
   await page.locator('[data-action="next-step"]').click();
  }
  for(const key of ['preparation:gauche','preparation:droit','effort:gauche','effort:droit'])assert.ok(seen.has(key),key);
  await page.locator('[data-action="quit-session"]').click();await page.locator('[data-action="stop-session"]').click();
  await open('squat-poids-du-corps');
  assert.equal(await page.locator('dialog .mascotte-side').innerText(),'Côté qui travaille : Les deux jambes');
  await page.locator('[data-action="close"]').click();
  await open('rouleau-ischios');
  assert.match(await page.locator('dialog .mascotte-side').innerText(),/^Côté qui travaille : /);
  results.push({width,height,colorScheme,seen:[...seen]});
  console.log('PASS côté massé fiche gauche/droit, préparation, séance gauche/droit, témoin bilatéral',width,colorScheme);
  await context.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 fs.mkdirSync('evidence/ux-fix',{recursive:true});fs.writeFileSync('evidence/ux-fix/regression.json',JSON.stringify({results,errors,network},null,2));
 console.log('PASS 6 variantes, console 0, réseau 0');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
