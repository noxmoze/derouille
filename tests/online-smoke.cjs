const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const url=process.argv[2]||'https://noxmoze.github.io/derouille/essai/';
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 const c=await b.newContext({viewport:{width:375,height:812},hasTouch:true,colorScheme:'light'});
 const p=await c.newPage(),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('request',r=>requests.push(r.url()));
 try{
 const response=await p.goto(url);assert.equal(response.status(),200);
 const hash=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
 // Read the large HTML through the HTTP client. Chromium may evict an 11 MB
 // navigation body from its inspector cache before Response.body() is called.
 const servedResponse=await c.request.get(url);assert.equal(servedResponse.status(),200);
 const servedSha256=hash(await servedResponse.body());
 assert.equal(servedSha256,hash(fs.readFileSync('essai/index.html')),'HTML servi identique au build');
 const mainResponse=await c.request.get(new URL('../',url).href);assert.equal(mainResponse.status(),200);
 const mainSha256=hash(await mainResponse.body());assert.equal(mainSha256,hash(fs.readFileSync('index.html')),'page principale inchangée');
 assert.equal(await p.evaluate(()=>Mascotte.clips.size),134);
 assert.equal(await p.evaluate(()=>Mascotte.data.animations.length),204);
 await p.locator('[data-action="skip-onboard"]').click();
 assert.match(await p.locator('.beta-banner').innerText(),/Version bêta/);
 assert.equal(await p.locator('.beta-banner a').getAttribute('href'),'https://noxmoze.github.io/derouille/');
 fs.mkdirSync('evidence/ux-fix',{recursive:true});
 await p.screenshot({path:'evidence/ux-fix/beta-375.png',fullPage:true});
 await p.locator('[data-action="start"]').click();await p.waitForSelector('#session');
 assert.ok(await p.locator('#sessionTitle').innerText());
 await p.locator('[data-action="pause"]').click();await p.locator('[data-action="next-step"]').click();
 await p.locator('[data-action="quit-session"]').click();await p.locator('[data-action="stop-session"]').click();
 await p.evaluate(()=>{const s=RoutineApp.state;s.profile.equipment=RoutineApp.data.materiel.map(e=>e.id);localStorage.setItem('routine:v2',JSON.stringify(s));});await p.reload();
 await p.locator('[data-page="library"]').click();await p.locator('#exerciseSearch').fill('Soulevé de terre roumain');
 await p.locator('[data-action="detail"][data-id="souleve-de-terre-roumain"]').click();
 await p.waitForFunction(()=>document.querySelector('dialog .mascotte-player')?.dataset.ready==='webgl');
 const stage=p.locator('dialog .mascotte-stage');await stage.scrollIntoViewIfNeeded();const box=await stage.boundingBox();
 const before=await p.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).offset);
 const devtools=await c.newCDPSession(p);const point={x:box.x+box.width*.35,y:box.y+box.height*.5};
 await devtools.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
 await devtools.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+70,y:point.y}]});
 await devtools.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const after=await p.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).offset);assert.notEqual(after,before,'rotation tactile réelle via CDP');
 await p.locator('dialog [data-mascotte="reset"]').click();assert.equal(await p.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).offset),0);
 const equipment=await p.evaluate(()=>{const p=[...Mascotte.players.values()].find(p=>p?.renderer);return ['acc_haltere_G','acc_haltere_D'].every(name=>p.model.getObjectByName(name)?.visible);});assert.equal(equipment,true);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 fs.mkdirSync('evidence/lot',{recursive:true});await p.screenshot({path:'evidence/lot/essai-en-ligne-375.png',fullPage:true});
 assert.deepEqual(errors,[]);assert.deepEqual(requests.filter(u=>u!==url),[],'aucune sous-ressource réseau');
 fs.writeFileSync('evidence/lot/online.json',JSON.stringify({url,status:response.status(),servedSha256,mainSha256,mainUnchanged:true,exercises:134,clips:204,viewport:[375,812],routineDuJour:true,rotationTactile:true,halteres:true,errors,requests},null,2));
 console.log('PASS essai en ligne 375 px : HTTP 200, routine du jour, séance, bibliothèque, haltères, rotation tactile et recentrage. Console 0 / ressources externes 0.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
