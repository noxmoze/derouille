"use strict";
const { chromium } = require("playwright");
const a = require("node:assert/strict");
const path = require("node:path");
const ids = [
  "nordic-hamstring-assiste",
  "rouleau-fessiers",
  "rouleau-quadriceps",
  "rouleau-haut-du-dos",
  "rouleau-grand-dorsal",
  "couch-stretch",
  "squat-bulgare",
  "mountain-climbers",
  "rowing-haltere-un-bras",
];
// Vérifier les accessoires réellement dessinés, pas l'ancien groupe .props.
const accessoryPaints = {
  "nordic-hamstring-assiste": ["wood", "mat"],
  "rouleau-fessiers": ["roller"],
  "rouleau-quadriceps": ["roller"],
  "rouleau-haut-du-dos": ["roller"],
  "rouleau-grand-dorsal": ["roller"],
  "couch-stretch": ["wall"],
  "squat-bulgare": ["wood"],
  "mountain-climbers": ["mat"],
  "rowing-haltere-un-bras": ["wood", "steel"],
};
const assertAccessories = (svg, id) => {
  for (const paint of accessoryPaints[id])
    a.ok(svg.includes(`var(--fig-${paint})`), id + " accessoire rendu : " + paint);
};
(async () => {
  const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
  const context = await browser.newContext({
    viewport: { width: 1024, height: 900 },
    reducedMotion: "reduce",
    offline: true,
  });
  const page = await context.newPage(),
    errors = [],
    requests = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  await page.goto("file://" + path.resolve("Routine.html"));
  await page.locator('[data-action="skip-onboard"]').click();
  await page.locator('[data-page="library"]').click();
  const rows = [];
  for (const id of ids) {
    const { name, positions } = await page.evaluate(
      (id) => {
        const e = RoutineApp.data.exercices.find((e) => e.id === id);
        return { name: e.nom, positions: e.pose.positions.map((p) => p.nom) };
      },
      id,
    );
    await page.getByLabel("Rechercher un exercice").fill(name);
    await page.locator(`[data-action="detail"][data-id="${id}"]`).click();
    const svgs = await page
      .locator(".pose-thumbnails svg, .pose-thumbnails img")
      .evaluateAll((nodes) => nodes.map((n) => n.outerHTML));
    a.ok(positions.length >= 2, id + " au moins deux positions déclarées");
    a.equal(svgs.length, positions.length, id + " toutes les positions déclarées dans la fiche");
    for (const svg of svgs) {
      if(svg.startsWith('<img')) {
        a.match(svg,/src="data:image\/webp;base64,/,id+' pose 3D pré-rendue');
      } else {
        a.ok(svg.includes('class="figure-scene"'), id + " scène SVG présente");
        assertAccessories(svg, id);
      }
    }
    rows.push({ id, name, positions, svgs });
    await page
      .getByRole("button", { name: "Fermer la fiche", exact: true })
      .click();
  }
  await page.evaluate((rows) => {
    const section = document.createElement("main");
    section.className = "contact-review";
    section.innerHTML = rows
      .map(
        ({ name, positions, svgs }) =>
          `<section><h2>${name}</h2><div>${svgs.map((s, i) => `<figure>${s}<figcaption>${positions[i]}</figcaption></figure>`).join("")}</div></section>`,
      )
      .join("");
    document.body.replaceChildren(section);
    const style = document.createElement("style");
    style.textContent =
      "body{background:var(--card);padding:16px}.contact-review{max-width:990px;margin:auto}.contact-review section{border:1px solid var(--border);margin-bottom:14px}.contact-review h2{font-size:18px;margin:12px}.contact-review section>div{display:grid;grid-template-columns:repeat(3,1fr)}.contact-review figure{margin:0;text-align:center}.contact-review svg,.contact-review img{width:320px;height:300px;object-fit:contain}.contact-review figcaption{font-size:14px;padding-bottom:10px}";
    document.head.append(style);
  }, rows);
  for (const theme of ["light", "dark"]) {
    await page.evaluate(
      (theme) => (document.documentElement.dataset.theme = theme),
      theme,
    );
    await page.screenshot({
      path: `evidence/contacts-trois-poses-${theme}.png`,
      fullPage: true,
    });
  }
  // Contrôle du vrai moteur d'animation, pas seulement des poses fixes.
  const animated = await browser.newContext({
    viewport: { width: 375, height: 812 },
    offline: true,
  });
  const ap = await animated.newPage();
  ap.on("pageerror", (e) => errors.push(e.message));
  ap.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  ap.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  await ap.goto("file://" + path.resolve("Routine.html"));
  await ap.locator('[data-action="skip-onboard"]').click();
  await ap.locator('[data-page="library"]').click();
  for (const id of ids) {
    const name = rows.find((r) => r.id === id).name;
    await ap.getByLabel("Rechercher un exercice").fill(name);
    await ap.locator(`[data-action="detail"][data-id="${id}"]`).click();
    if(await ap.locator('dialog .mascotte-player').count()) {
      await ap.waitForFunction(()=>document.querySelector('dialog .mascotte-player')?.dataset.ready==='webgl');
      const before=await ap.evaluate(()=>[...Mascotte.players.values()].find(p=>p?.renderer).time);
      await ap.waitForTimeout(1900);
      const after=await ap.evaluate(()=>{const p=[...Mascotte.players.values()].find(p=>p?.renderer);return {time:p.time,mat:p.mat.visible||p.model.getObjectByName('acc_tapis')?.visible===true};});
      a.notEqual(after.time,before,id+' animation 3D réelle');
      a.equal(await ap.evaluate(()=>{const p=[...Mascotte.players.values()].find(p=>p?.renderer);return Object.values(Mascotte.data.metadata.accessoires).every(a=>p.model.getObjectByName(a.noeud).visible===p.meta.accessoires.includes(a.noeud));}),true,id+' accessoires 3D conformes aux extras');
      await ap.getByRole('button',{name:'Fermer la fiche',exact:true}).click();
      continue;
    }
    const svg = ap.locator("dialog .art svg");
    const before = await svg.locator(".figure-scene").innerHTML();
    a.ok(before.includes("<path"), id + " géométrie corporelle présente");
    // L'animation tient le départ 1000 ms, puis interpole pendant 1800 ms.
    await ap.waitForTimeout(1900);
    a.notEqual(
      await svg.locator(".figure-scene").innerHTML(),
      before,
      id + " animation réelle",
    );
    const markup = await svg.evaluate((node) => node.outerHTML);
    assertAccessories(markup, id);
    a.doesNotMatch(markup, /NaN|undefined|Infinity/, id + " coordonnées SVG finies");
    await ap
      .getByRole("button", { name: "Fermer la fiche", exact: true })
      .click();
  }
  await animated.close();
  a.deepEqual(errors, []);
  a.deepEqual(requests, []);
  console.log(
    `PASS ${rows.length} fiches, ${rows.reduce((n, r) => n + r.svgs.length, 0)} poses, ${ids.length} animations réelles à 375×812, file:// hors ligne, console 0, réseau 0. Captures contact clair/sombre.`,
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
