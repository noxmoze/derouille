const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 const context=await browser.newContext({offline:true}),page=await context.newPage();
 await page.goto('file://'+path.resolve('Routine.html'));
 await page.locator('[data-action="skip-onboard"]').click();
 await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action='detail';b.dataset.id='fente-arriere';document.body.append(b);b.click();b.remove();});
 assert.equal(await page.locator('dialog svg[data-animate]').count(),1);
 await page.locator('dialog [data-action="figure-side"][data-side="droit"]').click();
 assert.equal(await page.locator('dialog svg[data-animate]').count(),1,'le changement de côté SVG conserve la lecture automatique');
 console.log('PASS changement de côté SVG conserve auto');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
