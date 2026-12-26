const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const smoke=process.argv.includes('--smoke');
// Keep the full 18-exercise interaction regression corpus from the pilot.
// Every final exercise is still rendered in every viewport/theme combination.
// Metadata, all baked frames and all 204 mirrors are checked separately by cao-compatibility.
const interactionIds=new Set([
 'squat-poids-du-corps','etirement-flechisseurs-hanche','nordic-hamstring-assiste',
 'bird-dog','planche-laterale','rotation-thoracique-quatre-pattes',
 'etirement-quadriceps-debout','balancier-jambe-avant-arriere','rouleau-haut-du-dos',
 'chaise-contre-mur','ecartement-bande-devant','sauts-cheville-pogo','equilibre-une-jambe',
 'souleve-de-terre-roumain','pont-fessier','superman-alterne',
 'extension-thoracique-chaise','pont-fessier-swiss-ball'
]);
const exhaustive=process.argv.includes('--exhaustive');
const url='file://'+path.resolve('Routine.html');
const viewports=process.argv.includes('--fallback')?[]:smoke?[[375,812]]:[[375,812],[768,1024],[1280,800]];
const cases=[];
async function open(page,id){
 await page.evaluate(id=>{
  const b=document.createElement('button');b.dataset.action='detail';b.dataset.id=id;document.body.append(b);b.click();b.remove();
 },id);
}
async function player(page){await page.waitForFunction(()=>document.querySelector('.mascotte-player')?.dataset.ready==='webgl');}
(async()=>{
 fs.mkdirSync('evidence/3d',{recursive:true});
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
 let errors=[],network=[];
 try {
  for(const [width,height] of viewports)for(const colorScheme of smoke?['light']:['light','dark']){
   const context=await browser.newContext({viewport:{width,height},colorScheme,offline:true,hasTouch:true});
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
   await page.goto(url);await page.locator('[data-action="skip-onboard"]').click();
   assert.equal(await page.evaluate(()=>typeof Mascotte),'object','moteur 3D embarqué');
   assert.equal(await page.evaluate(()=>Mascotte.tempo?.(RoutineApp.data.exercices.find(e=>e.id==='rotation-thoracique-quatre-pattes'),'débutant')),6,'tempo issu du dosage');
   assert.deepEqual(await page.evaluate(()=>[Mascotte.clipTime?.(1.9,4,4),Mascotte.clipTime?.(2.1,4,4)]),[2,2],'pause de 0,8 s au pic du mouvement');
   for(const id of smoke?['squat-poids-du-corps','etirement-flechisseurs-hanche']:await page.evaluate(()=>[...Mascotte.clips.keys()])){
    await open(page,id);await player(page);
    const checks=await page.evaluate(()=>{
     const [el,p]=[...Mascotte.players].find(([el,p])=>p?.renderer);
     return {shadows:p.renderer.shadowMap.enabled,map:p.light.shadow.mapSize.x,bias:p.light.shadow.bias,normal:p.light.shadow.normalBias,radius:p.light.shadow.radius,opacity:p.grid.material.opacity,fill:p.fill.intensity,mat:p.mat.visible,matTop:p.mat.position.y+.018,side:el.querySelector('.mascotte-side').textContent,az:p.baseAz,meta:Mascotte.cameraFor(p.meta).azim,lights:p.scene.children.filter(c=>c.isLight).map(l=>l.intensity),fog:p.scene.fog.color.getHexString(),bg:p.scene.background.getHexString(),stage:el.querySelector('.mascotte-stage').getBoundingClientRect().width};
    });
    assert.equal(checks.shadows,true);assert.equal(checks.map,1024);assert.equal(checks.bias,-.0005);assert.equal(checks.normal,.02);assert.equal(checks.radius,4);assert.equal(checks.opacity,.12);assert.equal(checks.fill,.8);assert.equal(checks.matTop,0);assert.equal(checks.mat,false,'pas de tapis synthétique si fourni par cao');
    assert.equal(await page.evaluate(()=>{const p=[...Mascotte.players.values()].find(p=>p?.renderer);return p.model.getObjectByName('acc_tapis').visible===(p.meta.accessoires||[]).includes('acc_tapis');}),true,'tapis importé suit les extras');
    assert.ok(checks.side.includes(id==='rouleau-fessiers'?'Côté massé :':'Côté qui travaille :'));assert.equal(checks.fog,checks.bg);assert.ok(checks.stage<=560.1&&checks.stage<=height*.6+.1);assert.ok(Math.abs(checks.az*180/Math.PI-checks.meta)<.001);assert.deepEqual(checks.lights,[2.4,2.4,.8]);
    assert.equal(checks.bg,colorScheme==='dark'?'2c3c31':'eaf1ea','thème réel du rendu');
    const interactions=smoke||exhaustive||interactionIds.has(id);
    // Normalized square framing is viewport-independent. Check every exercise
    // over all frames once, then retain it on the pilot for all six variants.
    if(interactions||(width===375&&colorScheme==='light')){
    const occupation=await page.evaluate(()=>{
     const m=Mascotte,p=[...m.players.values()].find(p=>p?.renderer),d=m.clips.get(p.meta.exercice).duree;
     if(p.zoomed)return null;
     const T=p.camera.position.clone(),v=T.clone();let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
     for(let time=0;time<d;time+=1/m.data.metadata.fps){p.seek(time);p.model.traverseVisible(o=>{if(o.isMesh){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);let ancestor=o,accessory=false;while(ancestor&&ancestor!==p.model){if(ancestor.name.startsWith('acc_'))accessory=true;ancestor=ancestor.parent;}if(accessory&&p.meta.boite)for(let ax=0;ax<3;ax++)v.setComponent(ax,Math.max(p.meta.boite.min[ax]-.3,Math.min(p.meta.boite.max[ax]+.3,v.getComponent(ax))));v.project(p.camera);minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);}}});}
     p.seek(0);return Math.max(maxX-minX,maxY-minY)/2;
    });
    assert.ok(occupation===null||(occupation>=.70&&occupation<=.80),`${id} occupation réelle union des frames : ${occupation}`);
    }
    if(!interactions){
     assert.equal(await page.locator('dialog .figure-player svg').count(),0,'pas de SVG de substitution');
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
     await page.locator('[data-action="close"]').click();
     await page.waitForFunction(()=>Mascotte.players.size===0);
     cases.push({width,height,colorScheme,id,interactions:false});
     console.log('PASS rendu 3D',width,colorScheme,id);continue;
    }
    if(await page.locator('dialog [data-action="figure-side"]').count()){
     await page.locator('dialog [data-side="droit"][data-action="figure-side"]').click();await player(page);
     assert.equal(await page.locator('dialog .mascotte-player').getAttribute('data-auto'),'true','changer de côté conserve la lecture');
     await page.locator('dialog [data-side="gauche"][data-action="figure-side"]').click();await player(page);
    }
    const slow=page.locator('dialog [data-mascotte="slow"]');await slow.click();assert.equal(await page.locator('dialog .mascotte-player').getAttribute('data-speed'),'0.5');await slow.click();
    await page.locator('dialog [data-frame="1"]').click();await player(page);
    assert.equal(await page.locator('dialog .mascotte-player').getAttribute('data-auto'),'false');
    const frozen=await page.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).time);await page.waitForTimeout(120);
    assert.equal(await page.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).time),frozen);
    const stage=page.locator('dialog .mascotte-stage');await stage.focus();await page.keyboard.press('ArrowRight');
    assert.ok(await page.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).offset)>0);
    await page.locator('dialog [data-mascotte="reset"]').click();assert.equal(await page.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).offset),0);
    if(await page.locator('dialog [data-action="figure-side"]').count()){
     const before=await page.locator('dialog .mascotte-player').getAttribute('data-key');
     await page.locator('dialog [data-side="droit"][data-action="figure-side"]').click();await player(page);
     const after=await page.locator('dialog .mascotte-player').getAttribute('data-key');assert.notEqual(before,after);
     assert.equal(await page.evaluate(()=>{const p=[...Mascotte.players.values()].find(p=>p?.renderer);let ok=true;p.model.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(p.meta.materiaux_orange.includes(m.name)&&'#'+m.color.getHexString()!==Mascotte.data.metadata.orange.a.toLowerCase())ok=false;});return ok;}),true);
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.locator('[data-action="close"]').click();
    await page.waitForFunction(()=>Mascotte.players.size===0);
    cases.push({width,height,colorScheme,id,interactions:true});
    console.log('PASS parcours 3D',width,colorScheme,id);
   }
   // Every coach exercise is now migrated, with no hidden SVG substitute.
   assert.deepEqual(await page.evaluate(()=>[...Mascotte.clips.keys()].sort()),JSON.parse(fs.readFileSync('coach/exercices.json')).exercices.map(e=>e.id).sort());
   await open(page,'fente-arriere');await player(page);assert.equal(await page.locator('dialog .figure-player svg').count(),0);await page.locator('[data-action="close"]').click();
   // Copy the actual self-contained document, not a reconstruction.
   const portable=await page.evaluate(()=>RoutineApp.portableHTML());assert.ok(portable.includes('id="mascotte-data"'));assert.ok(portable.includes('three.js'));
   await context.close();
  }
  if(!smoke){
   for(const fallback of ['reduce','no-webgl']){
    const context=await browser.newContext({viewport:{width:375,height:812},offline:true,reducedMotion:fallback==='reduce'?'reduce':'no-preference'});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    if(fallback==='no-webgl')await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args);};});
    await page.goto(url);await page.locator('[data-action="skip-onboard"]').click();await open(page,'bird-dog');
    await page.waitForFunction(()=>['fallback','poster'].includes(document.querySelector('dialog .mascotte-player').dataset.ready));
    const image=page.locator('dialog .mascotte-poster');await image.evaluate(img=>img.decode());assert.equal(await image.isVisible(),true);
    assert.equal(await page.locator('dialog canvas').count(),0);
    const first=await image.getAttribute('src');await page.locator('dialog [data-mascotte-step]').nth(2).click();const second=await page.locator('dialog .mascotte-poster').getAttribute('src');assert.notEqual(first,second);
    const stage=page.locator('dialog .mascotte-stage');await stage.focus();await page.keyboard.press('ArrowRight');
    if(fallback==='no-webgl'){await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');assert.notEqual(await page.locator('dialog .mascotte-poster').getAttribute('src'),second);}
    else {await player(page);const time=await page.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).time);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).time),time);await page.evaluate(()=>Mascotte.sync());assert.equal(await page.locator('dialog .mascotte-poster').isVisible(),true,'resynchroniser en mouvement réduit restaure l’affiche');}
    await page.screenshot({path:`evidence/3d/repli-${fallback}.png`,fullPage:true});
    await context.close();console.log('PASS repli',fallback,'pas à pas et rotation manuelle');
   }
   // A system preference change stops a live scene immediately.
   const context=await browser.newContext({offline:true});const page=await context.newPage();
   await page.goto(url);await page.locator('[data-action="skip-onboard"]').click();await open(page,'squat-poids-du-corps');await player(page);await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('dialog .mascotte-player').dataset.ready==='poster');assert.equal(await page.locator('dialog canvas').count(),0);await context.close();
  }
  if(!smoke&&viewports.length){
   assert.equal(cases.length,134*viewports.length*2,'chaque exercice rendu dans chaque variante');
   assert.equal(cases.filter(c=>c.interactions).length,(exhaustive?134:18)*viewports.length*2,'corpus de parcours complet');
  }
  assert.deepEqual(errors,[],'0 erreur console');assert.deepEqual(network,[],'0 requête réseau');
  fs.writeFileSync('evidence/3d/cases.json',JSON.stringify(cases,null,2));
  console.log(`PASS mascotte : ${cases.length} rendus file:// hors ligne dont ${cases.filter(c=>c.interactions).length} parcours complets, ombres, tapis, caméra extras, thèmes, côtés, pas à pas, ralenti, recentrage et copie. Console 0 / réseau 0.`);
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
