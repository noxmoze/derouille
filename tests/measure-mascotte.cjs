const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const url='file://'+path.resolve('Routine.html');
(async()=>{
 fs.mkdirSync('evidence/3d',{recursive:true});
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
 const results=[],errors=[],network=[];
 try {
  const ids=['squat-poids-du-corps','etirement-flechisseurs-hanche','nordic-hamstring-assiste','bird-dog','planche-laterale','rotation-thoracique-quatre-pattes'];
  for(const colorScheme of ['light','dark'])for(const id of ids){
   const context=await browser.newContext({viewport:{width:375,height:812},deviceScaleFactor:1,colorScheme,offline:true,hasTouch:true});
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await page.goto(url);await page.locator('[data-action="skip-onboard"]').click();
   await page.evaluate(()=>{const s=RoutineApp.state;s.profile.equipment=RoutineApp.data.materiel.map(e=>e.id);localStorage.setItem('routine:v2',JSON.stringify(s));});await page.reload();
   const started=await page.evaluate(id=>{const time=performance.now(),b=document.createElement('button');b.dataset.action='detail';b.dataset.id=id;document.body.append(b);b.click();b.remove();return time;},id);
   await page.waitForFunction(()=>document.querySelector('dialog .mascotte-player')?.dataset.ready==='webgl');
   const coldMs=await page.evaluate(started=>performance.now()-started,started);
   await page.locator('[data-action="try-exercise"]').click();
   for(let i=0;i<8;i++){
    const auto=await page.locator('.session-art .mascotte-player').getAttribute('data-auto');if(auto==='true')break;
    await page.locator('[data-action="next-step"]').click();
   }
   await page.waitForFunction(()=>document.querySelector('.session-art .mascotte-player')?.dataset.ready==='webgl');
   const start=await page.evaluate(()=>{const p=[...Mascotte.players.values()].find(p=>p?.renderer);return {frames:p.frames,now:performance.now()};});
   await page.waitForTimeout(5000);
   const metrics=await page.evaluate(start=>{
    const p=[...Mascotte.players.values()].find(p=>p?.renderer),gl=p.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
    const elapsed=performance.now()-start.now;
    return {elapsedMs:elapsed,frames:p.frames-start.frames,fps:(p.frames-start.frames)/elapsed*1000,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'inconnu',sessionFirstMs:p.firstMs,triangles:p.renderer.info.render.triangles,drawCalls:p.renderer.info.render.calls,mat:p.mat.visible};
   },start);
   results.push({id,colorScheme,coldMs,...metrics});
   if(['squat-poids-du-corps','etirement-flechisseurs-hanche','bird-dog'].includes(id)){
    await page.locator('.session-art [data-frame="1"]').click();
    await page.waitForFunction(()=>document.querySelector('.session-art .mascotte-player')?.dataset.ready==='webgl');
    await page.screenshot({path:`evidence/3d/seance-375-${colorScheme}-${id}.png`,fullPage:true});
   }
   console.log(`PASS mesure ${id} ${colorScheme} : premier rendu ${coldMs.toFixed(0)} ms, ${metrics.fps.toFixed(1)} images/s, ${metrics.renderer}`);
   await context.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  fs.writeFileSync('evidence/3d/measurements.json',JSON.stringify({software:true,viewport:[375,812],dpr:1,sampleMs:5000,htmlBytes:fs.statSync('Routine.html').size,results,errors,network},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
