const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:375,height:812},offline:true});
 await c.addInitScript(()=>localStorage.setItem('routine:v2',JSON.stringify({version:2,onboarded:true,settings:{theme:'dark',text:'larger'},routines:[{id:'large',name:'Test',exerciseIds:['retraction-scapulaire']}]})));
 const p=await c.newPage();
 try{
 await p.goto('file://'+path.resolve(process.argv[2]||'essai/index.html'));
 await p.locator('[data-page="routines"]').click();await p.locator('[data-action="start-personal"]').click();
 const buttons=await p.locator('.session-controls button').evaluateAll(bs=>bs.map(b=>{const r=b.getBoundingClientRect();return {left:r.left,right:r.right,bottom:r.bottom};}));
 assert.equal(buttons.length,3);assert.ok(buttons.every(r=>r.left>=0&&r.right<=375&&r.bottom<=812),JSON.stringify(buttons));
 console.log('PASS titre long + texte très grand : trois contrôles visibles à 375×812');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
