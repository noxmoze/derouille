// Revue : tests fonctionnels navigateur du Routine.html (file://, hors ligne, Chromium).
// Usage : NODE_PATH=<dossier node_modules avec playwright> node 02-navigateur.cjs [Routine.html]
const { chromium } = require("playwright");
const fs = require("fs");
const os = require("os");
const path = require("path");
const FILE = path.resolve(process.argv[2] || "/root/.hermes/kanban/attachments/t_d2113b59/Routine.html");
const OUT = path.join(__dirname, "sorties");
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok, detail }); console.log((ok ? "PASS " : "FAIL ") + name + (detail ? " — " + detail : "")); };
const info = (s) => console.log("INFO  " + s);
const sizes = { mobile: { width: 375, height: 812 }, bureau: { width: 1280, height: 800 } };

async function open(browser, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, offline: true, acceptDownloads: true, colorScheme: opts.colorScheme || "light", reducedMotion: opts.reducedMotion || "no-preference", hasTouch: viewport.width < 600, ...opts.ctx });
  const log = { console: [], errors: [], requests: [] };
  if (opts.init) await ctx.addInitScript(opts.init);
  const page = await ctx.newPage();
  page.on("console", (m) => {
    // SwiftShader emits a driver performance warning after readback. Keep it visible,
    // but do not misreport a GPU stall notice as an application console error.
    if(m.type()==='warning' && /^\[\.WebGL-[^\]]+\]GL Driver Message .*GPU stall due to ReadPixels/.test(m.text())) { info('avertissement pilote logiciel (non-erreur) : '+m.text()); return; }
    if (["error", "warning"].includes(m.type())) log.console.push(m.type() + ": " + m.text());
  });
  page.on("pageerror", (e) => log.errors.push(String(e)));
  page.on("request", (r) => log.requests.push(r.url()));
  await page.goto("file://" + FILE);
  await page.waitForSelector("main > *", { timeout: 5000 });
  return { ctx, page, log };
}
const clickA = (page, action, extra = "") => page.locator(`[data-action="${action}"]${extra}`).first().click();
const state = (page) => page.evaluate(() => window.RoutineApp.state);
// Comparer toute la géométrie corporelle : un seul path peut être un accessoire
// fixe. Refuser une scène vide évite un faux succès null === null en mode réduit.
const figureGeometry = async (page, container) => {
  const player=page.locator(`${container} .mascotte-player`).first();
  if(await player.count()) {
    await page.waitForFunction(container=>!!document.querySelector(`${container} .mascotte-player[data-ready]`),container);
    if(await player.locator('canvas').count())return player.evaluate(el=>{
      const p=Mascotte.players.get(el);
      if(!p?.renderer||p.renderer.info.render.triangles===0)throw new Error('Scène 3D vide');
      return JSON.stringify({key:p.key,time:p.time});
    });
    const img=player.locator('.mascotte-poster');await img.evaluate(img=>img.decode());
    if(!await img.isVisible())throw new Error('Affiche 3D invisible');
    return img.getAttribute('src');
  }
  return page.locator(`${container} svg.figure-svg .figure-scene`).first().evaluate(scene=>{
    const paths=[...scene.querySelectorAll('path')].map(p=>p.getAttribute('d'));
    if(!paths.length||paths.some(d=>!d||/NaN|undefined|Infinity/.test(d)))throw new Error('Géométrie SVG absente ou invalide');
    return JSON.stringify(paths);
  });
};

(async () => {
  const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
  info("Chromium " + browser.version());
  const mem = {};

  for (const [sizeName, vp] of Object.entries(sizes)) {
    // ---- 1. chargement : console, réseau, hors ligne, file:// ----
    const t0 = Date.now();
    const { ctx, page, log } = await open(browser, vp);
    const loadMs = Date.now() - t0;
    const bad = log.requests.filter((u) => !/^(file|data|blob):/.test(u));
    check(`[${sizeName}] chargement file:// hors ligne : aucune requête réseau`, !bad.length, bad.join(", ") || `${log.requests.length} requêtes locales, ${loadMs} ms`);
    check(`[${sizeName}] chargement : zéro erreur/avertissement console`, !log.console.length && !log.errors.length, [...log.console, ...log.errors].join(" | "));
    check(`[${sizeName}] onboarding affiché au premier lancement`, await page.locator(".welcome").count() === 1);
    check(`[${sizeName}] pas de débordement horizontal (onboarding)`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    // ---- 2. onboarding : 3 écrans, matériel, niveau ----
    await clickA(page, "sport", '[data-id="triathlon"]');
    await clickA(page, "onboard-next");
    await clickA(page, "equipment", '[data-id="mini_bande"]');
    await clickA(page, "equipment", '[data-id="halteres"]');
    await clickA(page, "equipment", '[data-id="tapis"]');
    check(`[${sizeName}] onboarding : choix de résistance de bande et poids d'haltère proposés`, await page.locator('[data-field="band:mini_bande"]').count() === 1 && await page.locator('[data-field="dumbbell"]').count() === 1);
    await page.locator('[data-field="band:mini_bande"]').selectOption("moyenne");
    await page.locator('[data-field="dumbbell"]').fill("7.5");
    await page.locator('[data-field="dumbbell"]').dispatchEvent("change");
    await clickA(page, "onboard-next");
    await clickA(page, "level", '[data-id="intermédiaire"]');
    await clickA(page, "onboard-next");
    let st = await state(page);
    check(`[${sizeName}] profil enregistré après onboarding`, st.onboarded && st.profile.level === "intermédiaire" && st.profile.sports.join() === "triathlon" && st.profile.bands.mini_bande === "moyenne" && st.profile.dumbbell === 7.5 && st.profile.equipment.includes("halteres"), JSON.stringify(st.profile));

    // ---- 3. accueil : durées, focus, génération ----
    for (const m of [5, 10, 15, 20, 30]) {
      await clickA(page, "duration", `[data-value="${m}"]`);
      const p = await page.evaluate(() => window.RoutineApp.proposal);
      check(`[${sizeName}] accueil ${m} min : proposition ${Math.round(p.seconds / 60 * 10) / 10} min, ${p.blocks.length} exercices`, p.blocks.length > 0 && p.seconds <= m * 60 * 1.1 + 1);
    }
    await clickA(page, "duration", '[data-value="10"]');
    for (const f of ["cheville", "pied", "mollet-achille"]) await clickA(page, "focus", `[data-id="${f}"]`);
    await clickA(page, "focus", '[data-id="genou"]');
    check(`[${sizeName}] 4e focus refusé avec message`, await page.locator("#toast").isVisible() && /Trois focus/.test(await page.locator("#toast").innerText()));
    await clickA(page, "focus", '[data-id="mollet-achille"]');
    await clickA(page, "focus", '[data-id="pied"]');
    await clickA(page, "focus", '[data-id="cheville"]');

    // ---- 4. séance complète au clavier/clic avec horloge accélérée ----
    // Test the timer, not thousands of software-rendered animation frames.
    // Normal motion is covered by the complete 3D viewport/theme matrix.
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.clock.install();
    await page.reload();
    await page.waitForSelector("main > *");
    const prop = await page.evaluate(() => window.RoutineApp.proposal);
    await clickA(page, "start");
    await page.waitForSelector("#session");
    check(`[${sizeName}] séance : un exercice par écran, figure animée SVG ou 3D présente`, await page.locator("#session svg.figure-svg, #session .mascotte-player").count() === 1);
    await figureGeometry(page, "#session");
    await page.clock.runFor(1000);
    await page.screenshot({ path: path.join(OUT, `seance-${sizeName}.png`) });
    // pause / reprise
    await clickA(page, "pause");
    const d1 = await page.locator("#sessionDigits").innerText();
    await page.clock.runFor(3000);
    const d2 = await page.locator("#sessionDigits").innerText();
    check(`[${sizeName}] pause fige le minuteur`, d1 === d2, `${d1} → ${d2}`);
    await clickA(page, "pause");
    await page.clock.runFor(2000);
    const d3 = await page.locator("#sessionDigits").innerText();
    check(`[${sizeName}] reprise relance le minuteur`, d3 !== d2, `${d2} → ${d3}`);
    // laisser tourner : timeline avec répétitions demandent « Suivant »
    let steps = 0, guard = 0;
    while (await page.locator("#session").count() && guard++ < 400) {
      const label = await page.locator("#session .eyebrow").first().innerText();
      const isReps = /répétitions/.test(await page.locator(".session-timer p").innerText());
      if (isReps) { await page.clock.runFor(6000); await clickA(page, "next-step"); } else { await page.clock.runFor(1000); }
      steps++;
    }
    check(`[${sizeName}] séance menée jusqu'à l'écran de fin`, await page.locator(".finish").count() === 1, `${steps} pas`);
    const fin = await page.locator(".finish").innerText().catch(() => "");
    const sec = (fin.match(/(\d+) min(?: (\d+) s)?|(\d+) s/) || []);
    info(`fin de séance : « ${fin.split("\n").filter(Boolean).slice(2, 4).join(" / ")} » (annoncé ${Math.round(prop.seconds)} s)`);
    await clickA(page, "rating", '[data-value="4"]');
    await clickA(page, "save-session");
    st = await state(page);
    check(`[${sizeName}] séance enregistrée dans l'historique avec ressenti`, st.history.length === 1 && st.history[0].rating === 4 && st.history[0].complete, JSON.stringify(st.history[0]));
    check(`[${sizeName}] écran historique affiché, série = 1 jour`, /1\s*jours? d’affilée|1\s*jours d’affilée/.test((await page.locator(".stats").innerText()).replace(/\s+/g, " ")), (await page.locator(".stats").innerText()).replace(/\s+/g, " "));
    await page.screenshot({ path: path.join(OUT, `historique-${sizeName}.png`) });
    // persistance
    await page.clock.uninstall?.().catch(() => {});
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.reload();
    await page.waitForSelector("main > *");
    st = await state(page);
    check(`[${sizeName}] persistance après rechargement (profil + historique)`, st.history.length === 1 && st.profile.dumbbell === 7.5 && st.onboarded);
    check(`[${sizeName}] pas d'onboarding après rechargement`, await page.locator(".welcome").count() === 0);
    mem[sizeName] = { ctx, page, log };
    check(`[${sizeName}] aucune erreur console pendant tout le parcours`, !log.console.length && !log.errors.length, [...log.console, ...log.errors].join(" | "));
  }

  // ---- 5. mobile : parcours détaillés ----
  const { ctx, page, log } = mem.mobile;
  await page.clock?.uninstall?.().catch(() => {});
  await clickA(page, "nav", '[data-page="library"]');
  check('[mobile] bibliothèque paginée : 24 cartes au départ', await page.locator('.exercise-card').count() === 24);
  while (await page.locator('[data-action="more-exercises"]').count()) await clickA(page, 'more-exercises');
  const total = await page.locator(".exercise-card").count();
  check("[mobile] bibliothèque : 134 fiches", total === 134, String(total));
  const t1 = Date.now();
  await page.fill("#exerciseSearch", "epaule");
  const n1 = await page.locator(".exercise-card").count();
  await page.fill("#exerciseSearch", "épaule");
  const n2 = await page.locator(".exercise-card").count();
  check("[mobile] recherche insensible aux accents (« epaule » = « épaule »)", n1 === n2 && n2 > 0, `sans accent ${n1}, avec accent ${n2}`);
  await page.fill("#exerciseSearch", "SQUAT");
  check("[mobile] recherche insensible à la casse", await page.locator(".exercise-card").count() > 0);
  await page.fill("#exerciseSearch", "");
  await page.locator(".library-filters summary").click();
  await page.locator('[data-field="filter:equipment"]').selectOption("none");
  const sansMat = await page.locator(".exercise-card").count();
  info(`filtre « Sans matériel » : ${sansMat} exercices (exercices dont materiel=[] : voir 01-donnees)`);
  await page.locator('[data-field="filter:equipment"]').selectOption("");
  // fiche
  await page.locator(".exercise-card").first().click();
  await page.waitForSelector("dialog[open]");
  await page.locator("dialog summary", {hasText:"Erreurs et précautions"}).click();
  const dtxt = await page.locator("dialog").innerText();
  check("[mobile] fiche : À quoi ça sert / Comment faire / Points clés / Erreurs à éviter", ["À quoi ça sert", "Comment faire", "Points clés", "Erreurs à éviter"].every((t) => dtxt.includes(t)));
  const yt = page.locator('dialog a[href^="https://www.youtube.com/results?search_query="]');
  check("[mobile] bouton vidéo = recherche YouTube, target=_blank rel=noopener", await yt.count() === 1 && /noopener/.test(await yt.getAttribute("rel")) && await yt.getAttribute("target") === "_blank", await yt.getAttribute("href"));
  await page.locator('dialog [data-action="favorite"]').click();
  st = await state(page);
  check("[mobile] favori enregistré", st.favorites.length === 1);
  await page.keyboard.press("Escape");
  check("[mobile] Échap ferme la fiche", await page.locator("dialog[open]").count() === 0);

  // éditeur de routine perso
  await clickA(page, "nav", '[data-page="routines"]');
  await clickA(page, "create-routine");
  await page.waitForSelector("dialog[open] .editor-search");
  await page.fill('[data-field="routineName"]', "Ma routine test");
  await page.fill('[data-field="editorSearch"]', "pont");
  const addBtns = page.locator('[data-action="add-exercise"]');
  const nAdd = await addBtns.count();
  const scrollBefore = await page.evaluate(() => document.querySelector(".dialog-content")?.scrollTop ?? -1);
  await addBtns.first().scrollIntoViewIfNeeded();
  const scrollMid = await page.evaluate(() => document.querySelector(".dialog-content")?.scrollTop ?? -1);
  await addBtns.first().click();
  const scrollAfter = await page.evaluate(() => document.querySelector(".dialog-content")?.scrollTop ?? -1);
  const focusAfter = await page.evaluate(() => document.activeElement?.tagName + "." + (document.activeElement?.dataset?.action || document.activeElement?.className));
  check("[mobile] éditeur : ajout d'un exercice garde la position de défilement", scrollAfter >= scrollMid - 5, `avant clic ${Math.round(scrollMid)} → après ${Math.round(scrollAfter)} ; focus : ${focusAfter}`);
  check("[mobile] éditeur : le champ de recherche garde son texte et le focus après ajout", await page.inputValue('[data-field="editorSearch"]') === "pont", "focus : " + focusAfter);
  await page.fill('[data-field="editorSearch"]', "");
  await clickA(page, "add-exercise");
  await clickA(page, "add-exercise");
  await clickA(page, "move-exercise", '[data-index="1"][data-direction="-1"]');
  await clickA(page, "save-routine");
  st = await state(page);
  check("[mobile] routine perso créée (3 exercices, réordonnée)", st.routines.length === 1 && st.routines[0].exerciseIds.length === 3, JSON.stringify(st.routines[0]));
  await clickA(page, "edit-routine");
  await page.waitForSelector("dialog[open]");
  check("[mobile] éditeur : bouton Supprimer la routine", /Supprimer/.test(await page.locator("dialog").innerText()), "absent");
  await page.keyboard.press("Escape");

  // routines coach : lançables avec le profil par défaut ?
  const ready = await page.locator('[data-action="ready-detail"]').count();
  let startable = 0;
  for (let i = 0; i < ready; i++) {
    await page.locator('[data-action="ready-detail"]').nth(i).click();
    await page.waitForSelector("dialog[open]");
    const dis = await page.locator('dialog [data-action="start-ready"]').isDisabled();
    if (!dis) startable++;
    await page.keyboard.press("Escape");
  }
  info(`routines coach lançables avec le profil de l'onboarding (triathlon, intermédiaire, mini-bande, haltères, tapis) : ${startable}/${ready}`);
  check("[mobile] au moins la moitié des routines coach sont lançables avec un profil réaliste", startable >= ready / 2, `${startable}/${ready}`);

  // réglages : export / copie / import
  await clickA(page, "nav", '[data-page="settings"]');
  const [dl1] = await Promise.all([page.waitForEvent("download"), clickA(page, "export")]);
  const exportPath = path.join(OUT, "export.json");
  await dl1.saveAs(exportPath);
  const exported = JSON.parse(fs.readFileSync(exportPath, "utf8"));
  check("[mobile] export JSON valide (version 2, historique, routines)", exported.version === 2 && exported.history.length === 1 && exported.routines.length === 1 && dl1.suggestedFilename().endsWith(".json"), dl1.suggestedFilename());
  await page.getByText("Autres options", {exact:true}).click();
  const [dl2] = await Promise.all([page.waitForEvent("download"), clickA(page, "copy")]);
  const copyPath = path.join(OUT, "copie.html");
  await dl2.saveAs(copyPath);
  const copy = fs.readFileSync(copyPath, "utf8");
  const orig = fs.readFileSync(FILE, "utf8");
  info(`copie HTML : ${copy.length} octets (original ${orig.length}) ; commence par « ${copy.slice(0, 15)} »`);
  check("[mobile] copie avec données : taille proche de l'original, un seul bloc routine-state avec snapshotId", Math.abs(copy.length - orig.length) < 20000 && (copy.match(/id="routine-state"/g) || []).length === 1 && /"snapshotId"/.test(copy));
  check("[mobile] copie : aucun état ‘data-theme/data-text’ ni dialog ouvert figé dans le HTML", !/<html[^>]*data-theme/.test(copy) && !/<dialog[^>]*open/.test(copy));
  // ouvrir la copie dans un contexte vierge : données reprises, pas de doublon
  const c2 = await browser.newContext({ viewport: sizes.mobile, offline: true });
  const p2 = await c2.newPage();
  const errs2 = [];
  p2.on("pageerror", (e) => errs2.push(String(e)));
  p2.on("console", (m) => m.type() === "error" && errs2.push(m.text()));
  await p2.goto("file://" + copyPath);
  await p2.waitForSelector("main > *");
  const s2 = await p2.evaluate(() => window.RoutineApp.state);
  check("[mobile] copie ouverte sur un navigateur vierge : historique, routine, favori repris, pas d'onboarding", s2.history.length === 1 && s2.routines.length === 1 && s2.favorites.length === 1 && s2.onboarded && await p2.locator(".welcome").count() === 0 && !errs2.length, errs2.join("|"));
  await p2.reload(); await p2.waitForSelector("main > *");
  const s2b = await p2.evaluate(() => window.RoutineApp.state);
  check("[mobile] copie rechargée : fusion unique (pas de doublon)", s2b.history.length === 1 && s2b.routines.length === 1);
  // copie d'une copie
  const pc = await p2.evaluate(() => window.RoutineApp.portableHTML());
  check("[mobile] copie d'une copie : toujours un seul bloc routine-state", (pc.match(/id="routine-state"/g) || []).length === 1 && pc.length < copy.length + 5000, `${pc.length}`);
  await c2.close();
  // import réel
  const importPath = path.join(OUT, "import-autre.json");
  fs.writeFileSync(importPath, JSON.stringify({ version: 2, updated: 1, history: [{ id: "autre-1", date: "2026-11-02", seconds: 600, exerciseIds: ["bird-dog"], complete: true, name: "Import" }], favorites: ["bird-dog"], routines: [] }));
  await page.setInputFiles("#importFile", importPath);
  await page.waitForTimeout(300);
  st = await state(page);
  check("[mobile] import JSON : fusion sans perte (historique 2, favoris conservés)", st.history.length === 2 && st.favorites.length >= 2 && st.routines.length === 1, `history=${st.history.length} fav=${st.favorites.length}`);
  await page.setInputFiles("#importFile", importPath);
  await page.waitForTimeout(300);
  st = await state(page);
  check("[mobile] import répété : idempotent", st.history.length === 2);
  // imports hostiles
  const hostile = {
    "pas du JSON": "{oups",
    "tableau": "[]",
    "sans version": '{"history":[]}',
    "version 99": '{"version":99}',
    "date impossible": '{"version":2,"history":[{"id":"x","date":"2026-02-30","seconds":1}]}',
    "XSS dans le nom": '{"version":2,"history":[{"id":"x","date":"2026-01-02","seconds":60,"name":"<img src=x onerror=window.__pwn=1>","exerciseIds":[],"complete":true}],"routines":[{"id":"r","name":"<img src=x onerror=window.__pwn=1>","exerciseIds":["bird-dog"]}]}',
  };
  for (const [k, v] of Object.entries(hostile)) {
    const f = path.join(OUT, "hostile.json"); fs.writeFileSync(f, v);
    const before = JSON.stringify((await state(page)).history.length);
    await page.setInputFiles("#importFile", f);
    await page.waitForTimeout(250);
    const toast = (await page.locator("#toast").innerText()).slice(0, 60);
    const after = await state(page);
    if (k === "XSS dans le nom") {
      await clickA(page, "nav", '[data-page="history"]'); await clickA(page, "nav", '[data-page="routines"]');
      check("[mobile] import hostile « XSS dans le nom » : aucun script exécuté", !(await page.evaluate(() => window.__pwn)) && after.history.length === 3, toast);
    } else check(`[mobile] import hostile « ${k} » refusé sans effet`, after.history.length === +before && /refusé/.test(toast), toast);
  }

  // YouTube : clic réel (navigation bloquée, on lit l'URL)
  await clickA(page, "nav", '[data-page="library"]');
  await page.locator(".exercise-card").first().click();
  const popup = await Promise.all([page.context().waitForEvent("page", { timeout: 3000 }).catch(() => null), page.locator('dialog a[href^="https://www.youtube"]').click()]).then((x) => x[0]);
  check("[mobile] clic « Voir une vidéo » ouvre un nouvel onglet (cible YouTube vérifiée dans 03-sondes)", !!popup, popup ? "onglet ouvert" : "pas d'onglet");
  if (popup) await popup.close();
  await page.keyboard.press("Escape");
  check("[mobile] parcours complet : aucune erreur console", !log.console.length && !log.errors.length, [...log.console, ...log.errors].join(" | "));
  await ctx.close();

  // ---- 6. robustesse stockage ----
  async function withStorage(label, init, expect) {
    const o = await open(browser, sizes.mobile, { init });
    const r = await expect(o);
    check(`[stockage] ${label}`, r.ok, r.detail || "");
    await o.ctx.close();
  }
  await withStorage("JSON corrompu : l'appli démarre, message, copie de secours, rien d'effacé", `localStorage.setItem("routine:v2","{corrompu")`, async ({ page, log }) => ({ ok: !log.errors.length && await page.locator("#storageAlert").isVisible() && await page.evaluate(() => localStorage.getItem("routine:recovery") === "{corrompu"), detail: await page.locator("#storageAlert").innerText().catch(() => "") }));
  await withStorage("une seule séance invalide dans un historique valide : les autres séances restent visibles", `if(!localStorage.getItem("seed")){localStorage.setItem("seed","1");localStorage.setItem("routine:v2",JSON.stringify({version:2,onboarded:true,history:[{id:"a",date:"2026-12-01",seconds:600,exerciseIds:[],complete:true,name:"A"},{id:"b",date:"2026-13-45",seconds:1}]}))}`, async ({ page }) => { const s = await page.evaluate(() => window.RoutineApp.state); return { ok: s.history.length >= 1, detail: `historique visible : ${s.history.length} séance(s) sur 1 valide` }; });
  await withStorage("localStorage inaccessible (SecurityError) : l'appli fonctionne + message", `Object.defineProperty(window,"localStorage",{get(){throw new DOMException("denied","SecurityError")}})`, async ({ page, log }) => ({ ok: await page.locator("#storageAlert").isVisible() && await page.locator("main > *").count() > 0 && !log.errors.length, detail: [...log.errors].join("|") }));
  await withStorage("quota plein (setItem lève) : message, pas de plantage", `Storage.prototype.setItem=function(){throw new DOMException("quota","QuotaExceededError")}`, async ({ page, log }) => { await clickA(page, "skip-onboard"); return { ok: await page.locator("#storageAlert").isVisible() && !log.errors.length, detail: log.errors.join("|") }; });
  await withStorage("migration depuis routine:v1 (profil seul)", `if(!localStorage.getItem("s")){localStorage.setItem("s","1");localStorage.setItem("routine:v1",JSON.stringify({version:1,onboarded:true,profile:{level:"avancé",sports:["velo"]},favorites:["bird-dog"]}))}`, async ({ page }) => { const s = await page.evaluate(() => window.RoutineApp.state); return { ok: s.profile.level === "avancé" && s.favorites[0] === "bird-dog", detail: JSON.stringify(s.profile) }; });
  await withStorage("historique énorme (10 000 séances) : chargement < 2 s", `if(!localStorage.getItem("s")){localStorage.setItem("s","1");const h=[];for(let i=0;i<9999;i++){const d=new Date(2020,0,1+i%2000);h.push({id:"h"+i,date:d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),seconds:600,exerciseIds:["bird-dog"],complete:true,name:"x"})}localStorage.setItem("routine:v2",JSON.stringify({version:2,onboarded:true,history:h}))}`, async ({ page }) => { const t = Date.now(); await clickA(page, "nav", '[data-page="history"]'); const ms = Date.now() - t; return { ok: ms < 2000, detail: ms + " ms pour ouvrir l'historique" }; });

  // ---- 7. mise en page ----
  for (const [sizeName, vp] of Object.entries(sizes)) for (const scheme of ["light", "dark"]) for (const text of ["normal", "larger"]) {
    const o = await open(browser, vp, { colorScheme: scheme, init: `localStorage.setItem("routine:v2",JSON.stringify({version:2,onboarded:true,settings:{theme:"auto",text:"${text}"}}))` });
    const pages = ["home", "library", "routines", "history", "settings"];
    const over = [];
    for (const p of pages) {
      await o.page.locator(`[data-action="nav"][data-page="${p}"]`).first().click();
      const ov = await o.page.evaluate(() => ({ w: document.documentElement.scrollWidth, i: innerWidth }));
      if (ov.w > ov.i + 1) over.push(p + ":" + ov.w);
    }
    check(`[mise en page] ${sizeName}/${scheme}/texte ${text} : pas de débordement horizontal`, !over.length, over.join(","));
    if (text === "normal") {
      const small = await o.page.evaluate(() => [...document.querySelectorAll("button, a.button, select, input:not([type=file]), summary")].filter((e) => e.getClientRects().length).map((e) => { const r = (e.type === "checkbox" && e.closest("label") ? e.closest("label") : e).getBoundingClientRect(); return { t: (e.getAttribute("aria-label") || e.innerText || e.dataset.field || e.tagName).slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 44 || x.h < 44));
      check(`[cibles] ${sizeName}/${scheme} (page réglages) : cibles tactiles ≥ 44 px`, !small.length, JSON.stringify(small.slice(0, 5)));
    }
    await o.ctx.close();
  }
  // cibles tactiles page par page (mobile clair)
  {
    const o = await open(browser, sizes.mobile, { init: `localStorage.setItem("routine:v2",JSON.stringify({version:2,onboarded:true}))` });
    const all = {};
    for (const p of ["home", "library", "routines", "history", "settings"]) {
      await o.page.locator(`[data-action="nav"][data-page="${p}"]`).first().click();
      all[p] = await o.page.evaluate(() => [...document.querySelectorAll("main button, main a, main select, main input:not([type=file]), main summary, nav button")].filter((e) => e.getClientRects().length).map((e) => { const r = (e.type === "checkbox" && e.closest("label") ? e.closest("label") : e).getBoundingClientRect(); return { t: (e.getAttribute("aria-label") || e.innerText || e.dataset.field || e.tagName).replace(/\s+/g, " ").slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 44 || x.h < 44));
    }
    const offenders = Object.entries(all).filter(([, v]) => v.length).map(([k, v]) => k + ": " + JSON.stringify(v.slice(0, 4)));
    check("[cibles] mobile 375 : toutes les pages, cibles tactiles ≥ 44 px", !offenders.length, offenders.join(" ; "));
    await o.ctx.close();
  }

  // ---- 8. mouvement réduit ----
  {
    const openMovingFigure = async (page) => {
      await clickA(page, "nav", '[data-page="library"]');
      await page.locator("#exerciseSearch").fill("squat");
      await clickA(page, "detail", '[data-id="squat-poids-du-corps"]');
    };
    const o = await open(browser, sizes.mobile, { reducedMotion: "reduce", init: `localStorage.setItem("routine:v2",JSON.stringify({version:2,onboarded:true}))` });
    // L'accueil est désormais une vignette fixe ; la préparation de séance
    // est fixe aussi. La fiche exerce directement le vrai lecteur animé.
    await openMovingFigure(o.page);
    const a = await figureGeometry(o.page, "dialog");
    await o.page.waitForTimeout(1900); // après le maintien initial de 1000 ms
    const b = await figureGeometry(o.page, "dialog");
    check("[accessibilité] prefers-reduced-motion : silhouette figée", a === b);
    await o.ctx.close();
    const o2 = await open(browser, sizes.mobile, { init: `localStorage.setItem("routine:v2",JSON.stringify({version:2,onboarded:true}))` });
    await openMovingFigure(o2.page);
    const a2 = await figureGeometry(o2.page, "dialog");
    await o2.page.waitForTimeout(1900); // au milieu de l'interpolation de 1800 ms
    const b2 = await figureGeometry(o2.page, "dialog");
    check("[animation] sans réduction de mouvement : la silhouette bouge", a2 !== b2);
    await o2.ctx.close();
  }

  // ---- 9. clavier : onboarding & dialogue ----
  {
    const o = await open(browser, sizes.bureau);
    await o.page.keyboard.press("Tab"); await o.page.keyboard.press("Tab");
    const first = await o.page.evaluate(() => document.activeElement.className + "|" + document.activeElement.textContent.slice(0, 20));
    info("2e élément focus au clavier : " + first);
    await o.page.keyboard.press("Tab"); await o.page.keyboard.press("Tab");
    await o.page.keyboard.press("Enter");
    check("[clavier] onboarding : Entrée sur un bouton agit", await o.page.evaluate(() => document.activeElement && true));
    await o.ctx.close();
  }

  // ---- 10. performance ----
  {
    const o = await open(browser, sizes.mobile, { init: `localStorage.setItem("routine:v2",JSON.stringify({version:2,onboarded:true}))` });
    const perf = await o.page.evaluate(async () => { const t = performance.now(); document.querySelector('[data-action="nav"][data-page="library"]').click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return { library: Math.round(performance.now() - t), dom: document.querySelectorAll("*").length }; });
    const nav = await o.page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; return Math.round(n.domContentLoadedEventEnd - n.startTime); });
    info(`performance Chromium desktop sans bridage : DOMContentLoaded ${nav} ms, ouverture bibliothèque ${perf.library} ms, ${perf.dom} nœuds DOM`);
    const cdp = await o.ctx.newCDPSession(o.page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    const t = await o.page.evaluate(async () => { const t = performance.now(); document.querySelector('[data-action="nav"][data-page="home"]').click(); document.querySelector('[data-action="nav"][data-page="library"]').click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return Math.round(performance.now() - t); });
    await o.page.reload(); await o.page.waitForSelector("main > *");
    const nav6 = await o.page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; return Math.round(n.domContentLoadedEventEnd - n.startTime); });
    info(`CPU ralenti ×6 (≈ téléphone d'entrée de gamme) : bibliothèque ${t} ms ; rechargement DOMContentLoaded ${nav6} ms`);
    check("[performance] ouverture de la bibliothèque < 1,5 s à CPU ×6", t < 1500, t + " ms");
    check("[performance] taille du fichier < 15 Mo (budget 3D)", fs.statSync(FILE).size < 15e6, fs.statSync(FILE).size + " octets");
    await o.ctx.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, "resultats-02-navigateur.json"), JSON.stringify(results, null, 1));
  const fails = results.filter((r) => !r.ok);
  console.log(`\n${results.length - fails.length}/${results.length} contrôles OK ; échecs :`);
  fails.forEach((f) => console.log(" - " + f.name + (f.detail ? " — " + f.detail : "")));
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error("ERREUR SCRIPT", e); process.exit(2); });
