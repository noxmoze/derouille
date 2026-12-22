// Revue : barre d'onglets cachée pendant onboarding/séance ? audits axe sur états peu couverts (dialogue, éditeur, séance, historique rempli).
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default || require("@axe-core/playwright");
const path = require("path"), fs = require("fs");
const FILE = path.resolve(process.argv[2] || "/root/.hermes/kanban/attachments/t_d2113b59/Routine.html");
const OUT = path.join(__dirname, "sorties"); fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (n, ok, d = "") => { results.push({ name: n, ok: !!ok, detail: d }); console.log((ok ? "PASS " : "FAIL ") + n + (d ? " — " + d : "")); };
const seed = (o) => `if(!localStorage.getItem("__s")){localStorage.setItem("__s","1");localStorage.setItem("routine:v2",JSON.stringify(${JSON.stringify(o)}))}`;
(async () => {
  const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
  for (const [vpName, vp] of [["375", { width: 375, height: 812 }], ["1280", { width: 1280, height: 800 }]]) {
    for (const scheme of ["light", "dark"]) {
      const ctx = await browser.newContext({ viewport: vp, offline: true, colorScheme: scheme });
      await ctx.addInitScript(seed({ version: 2, onboarded: true, profile: { level: "avancé", sports: ["general", "triathlon"], equipment: ["tapis", "chaise_mur", "mini_bande"] }, history: [{ id: "a", date: new Date().toISOString().slice(0, 10), seconds: 600, exerciseIds: ["bird-dog"], complete: true, name: "x", rating: 3 }], routines: [{ id: "r", name: "Perso", exerciseIds: ["bird-dog"] }] }));
      const page = await ctx.newPage();
      await page.goto("file://" + FILE); await page.waitForSelector("main > *");
      const axe = async (label) => { const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze(); check(`[axe ${vpName}/${scheme}] ${label}`, !r.violations.length, r.violations.map((v) => `${v.id}(${v.nodes.length}): ${v.nodes[0].target.join(" ")}`).join(" ; ")); };
      await axe("accueil");
      await page.locator('[data-action="detail"]').first().click(); await page.waitForSelector("dialog[open]"); await axe("fiche exercice ouverte"); await page.keyboard.press("Escape");
      await page.locator('[data-action="nav"][data-page="routines"]').first().click(); await page.locator('[data-action="ready-detail"]').first().click(); await page.waitForSelector("dialog[open]"); await axe("détail routine coach"); await page.keyboard.press("Escape");
      await page.locator('[data-action="edit-routine"]').first().click(); await page.waitForSelector("dialog[open]"); await axe("éditeur de routine"); await page.keyboard.press("Escape");
      await page.locator('[data-action="nav"][data-page="history"]').first().click(); await axe("historique rempli");
      await page.locator('[data-action="nav"][data-page="library"]').first().click(); await axe("bibliothèque");
      await page.locator('[data-action="nav"][data-page="home"]').first().click(); await page.locator('[data-action="start"]').click(); await page.waitForSelector("#session"); await axe("séance");
      const navVisible = await page.evaluate(() => { const n = document.querySelector("#navigation"); return n.hidden === true && getComputedStyle(n).display !== "none"; });
      check(`[${vpName}/${scheme}] barre d'onglets réellement masquée pendant la séance (attribut hidden respecté par le CSS)`, !navVisible, navVisible ? "hidden=true mais display≠none" : "");
      await ctx.close();
    }
  }
  { // onboarding : navigation masquée ?
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, offline: true });
    const page = await ctx.newPage(); await page.goto("file://" + FILE); await page.waitForSelector(".welcome");
    const v = await page.evaluate(() => { const n = document.querySelector("#navigation"); return n.hidden && getComputedStyle(n).display !== "none"; });
    check("[375] barre d'onglets masquée pendant l'onboarding", !v);
    await page.screenshot({ path: path.join(OUT, "onboarding-375.png") });
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, "resultats-04.json"), JSON.stringify(results, null, 1));
  const f = results.filter((r) => !r.ok); console.log(`\n${results.length - f.length}/${results.length} OK`); process.exit(f.length ? 1 : 0);
})().catch((e) => { console.error("ERREUR", e); process.exit(2); });
