const {chromium}=require('playwright');
const AxeBuilder=require('@axe-core/playwright').default;
const path=require('node:path');const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{
 const context=await b.newContext({viewport:{width:375,height:812},colorScheme:'light'});const p=await context.newPage();
 await p.goto('file://'+path.resolve('Routine.html'));await p.locator('[data-action="skip-onboard"]').click();
 await p.locator('[data-action="detail"]').first().click();await p.waitForSelector('dialog[open]');
 for(let i=0;i<3;i++){const r=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();assert.deepEqual(r.violations,[]);console.log(JSON.stringify(r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,checks:n.any.map(a=>a.data)}))})),null,2));}
 assert.equal(await p.locator('[data-mascotte-step]').evaluateAll(bs=>bs.every(b=>!getComputedStyle(b).transitionProperty.includes('background'))),true,'ne pas interpoler le fond sous un texte qui change immédiatement');
 console.log(await p.locator('[data-mascotte-step]').evaluateAll(bs=>bs.map(b=>({text:b.textContent,current:b.getAttribute('aria-current'),fg:getComputedStyle(b).color,bg:getComputedStyle(b).backgroundColor,transition:getComputedStyle(b).transition}))));
 console.log('PASS contraste des étapes : trois audits axe et aucune transition du fond');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
