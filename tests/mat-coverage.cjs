// Real skinned vertices, across every baked frame, not metadata bounds.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {build}=require('esbuild'),{chromium}=require('playwright');
const {readCatalog}=require('../mascotte-data.cjs');
(async()=>{
 const exercises=JSON.parse(fs.readFileSync('coach/exercices.json')).exercices;
 const data=readCatalog(process.argv[2]||'assets/mascotte.glb',process.argv[3]||'assets/clips.json',exercises);
 data.exercises=Object.fromEntries(exercises.map(e=>[e.id,e]));
 const bundle=(await build({entryPoints:['mascotte.mjs'],bundle:true,minify:true,format:'iife',write:false})).outputFiles[0].text;
 fs.mkdirSync('.build',{recursive:true});const harness=path.resolve('.build/mat-coverage.html');
 fs.writeFileSync(harness,`<!doctype html><div id="scene"></div><script id="mascotte-data" type="application/json">${JSON.stringify(data).replace(/</g,'\\u003c')}</script><script>${bundle.replace(/<\/script/gi,'<\\/script')}</script>`);
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const context=await browser.newContext({offline:true}),page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('file://'+harness);
  for(const key of ['superman-alterne','superman-alterne--miroir','adducteurs-grenouille']){
   const result=await page.evaluate(async key=>{
    const p=await Mascotte.createScene(document.querySelector('#scene'),key,{width:256});
    const v=p.camera.position.clone(),failures=[];let minMargin=Infinity;
    for(let t=0;t<p.meta.duree_s;t+=1/Mascotte.data.metadata.fps){
     p.seek(t);const body=[Infinity,-Infinity,Infinity,-Infinity],mat=[Infinity,-Infinity,Infinity,-Infinity];
     p.model.traverseVisible(o=>{if(!o.isMesh)return;const b=o.name==='acc_tapis'?mat:o.name.startsWith('acc_')?null:body;if(!b)return;
      for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);b[0]=Math.min(b[0],v.x);b[1]=Math.max(b[1],v.x);b[2]=Math.min(b[2],v.z);b[3]=Math.max(b[3],v.z);}
     });
     const margin=Math.min(body[0]-mat[0],mat[1]-body[1],body[2]-mat[2],mat[3]-body[3]);minMargin=Math.min(minMargin,margin);
     if(margin<-.001)failures.push({t,margin,body,mat});
    }
    p.dispose();return {minMargin,failures};
   },key);
   assert.ok(Number.isFinite(result.minMargin),key+' corps et tapis mesurables');
   assert.equal(result.failures.length,0,key+' reste sur le tapis : '+JSON.stringify(result));console.log('PASS tapis',key,'marge min',result.minMargin);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();fs.unlinkSync(harness);}
})().catch(e=>{console.error(e);process.exit(1);});
