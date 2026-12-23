const { chromium } = require('playwright');
const a = require('node:assert/strict');
const path = require('node:path');
(async () => {
 const b = await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try {
  const p = await b.newPage({offline:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto('file://' + path.resolve('Routine.html'));
  await p.locator('[data-action="skip-onboard"]').click();
  await p.locator('[data-page="library"]').click();
  await p.locator('#exerciseSearch').fill('yeux fermés');
  await p.locator('.exercise-card').click();
  // The cao mascot replaces the old two SVG eye paths. Assert the real decoded
  // art and the matching clip, not an invisible legacy SVG inserted for a test.
  const poster=p.locator('dialog .mascotte-poster');await poster.evaluate(img=>img.decode());
  a.equal(await poster.isVisible(),true);
  a.ok(await poster.evaluate(img=>img.naturalWidth>0));
  a.equal(await p.locator('dialog .art svg').count(),0);
  a.equal(await p.evaluate(()=>Mascotte.clips.has(document.querySelector('dialog .mascotte-player').dataset.figure)),true);
  a.deepEqual(errors,[]);
  console.log('PASS exercice yeux fermés : mascotte 3D pré-rendue décodée, pas de SVG caché');
 } finally {await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
