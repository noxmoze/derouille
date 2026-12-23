// Revue : deux onglets ouverts sur le même fichier — l'onglet resté ouvert écrase-t-il les séances de l'autre ?
const { chromium } = require("playwright"); const path = require("path");
const FILE = path.resolve(process.argv[2] || "/root/.hermes/kanban/attachments/t_d2113b59/Routine.html");
(async () => {
  const b = await chromium.launch({args:["--enable-unsafe-swiftshader"]}); const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, offline: true, reducedMotion: "reduce" });
  await ctx.addInitScript(`if(!localStorage.getItem("__s")){localStorage.setItem("__s","1");localStorage.setItem("routine:v2",JSON.stringify({version:2,onboarded:true}))}`);
  const A = await ctx.newPage(); await A.clock.install(); await A.goto("file://" + FILE); await A.waitForSelector("main > *");
  const B = await ctx.newPage(); await B.goto("file://" + FILE); await B.waitForSelector("main > *");
  // A : fait et enregistre une séance
  await A.bringToFront(); await A.locator('[data-action="start"]').click(); let g = 0;
  while (await A.locator("#session").count() && g++ < 400) { await A.clock.runFor(6000); await A.locator('[data-action="next-step"]').click(); }
  await A.locator('[data-action="save-session"]').click();
  const nA = (await A.evaluate(() => window.RoutineApp.state)).history.length;
  // B (ouvert avant) : ajoute un favori
  await B.bringToFront(); await B.locator('[data-action="nav"][data-page="library"]').first().click(); await B.locator(".exercise-card").first().click(); await B.locator('dialog [data-action="favorite"]').click();
  const stored = await B.evaluate(() => JSON.parse(localStorage.getItem("routine:v2")));
  const ok = stored.history.length === 1;
  console.log((ok ? "PASS" : "FAIL") + " deux onglets : la séance enregistrée dans l'onglet A survit à une écriture de l'onglet B — séances en mémoire A=" + nA + ", séances dans localStorage après écriture B=" + stored.history.length);
  await b.close(); process.exit(ok ? 0 : 1);
})();
