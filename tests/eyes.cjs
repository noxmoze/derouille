const { chromium } = require('playwright');
const a = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    await p.goto('file://' + path.resolve('Routine.html'));
    await p.locator('[data-action="skip-onboard"]').click();
    await p.locator('[data-page="library"]').click();
    await p.locator('#exerciseSearch').fill('yeux fermés');
    await p.locator('.exercise-card').click();
    const svg = p.locator('.dialog-content .art svg.figure-svg');
    a.equal(await svg.locator('.figure-scene path.face-eyes').count(), 2, 'deux yeux fermés dans la vue de face');
    const eyesOnTop = await svg.locator('.face-eyes').evaluateAll((eyes) => {
      const cap = eyes[0].previousElementSibling;
      const head = cap?.previousElementSibling;
      return cap?.getAttribute('fill') === 'var(--fig-dark)'
        && head?.getAttribute('fill') === 'var(--fig-near)'
        && eyes.every((eye) => {
          const box = eye.getBBox();
          return eye.tagName.toLowerCase() === 'path'
            && eye.getAttribute('stroke') === 'var(--fig-eye)'
            && eye.getAttribute('fill') === 'none'
            && box.width > 0 && box.height > 0
            && (head.compareDocumentPosition(eye) & Node.DOCUMENT_POSITION_FOLLOWING);
        });
    });
    a.ok(eyesOnTop, 'les yeux fermés sont tracés après la tête et la casquette, pas cachés derrière');
    console.log('PASS yeux fermés visibles au-dessus de la tête SVG');
  } finally {
    await b.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
