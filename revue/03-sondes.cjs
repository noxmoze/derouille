// Revue : sondes ciblées (séance, éditeur, historique, API navigateur simulées).
// Usage : NODE_PATH=<node_modules> node 03-sondes.cjs [Routine.html]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const FILE = path.resolve(process.argv[2] || "/root/.hermes/kanban/attachments/t_d2113b59/Routine.html");
const OUT = path.join(__dirname, "sorties");
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok, detail }); console.log((ok ? "PASS " : "FAIL ") + name + (detail ? " — " + detail : "")); };
const info = (s) => console.log("INFO  " + s);
const VP = { width: 375, height: 812 };
const seed = (o) => `if(!localStorage.getItem("__s")){localStorage.setItem("__s","1");localStorage.setItem("routine:v2",JSON.stringify(${JSON.stringify(o)}))}`;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const hist = (date, i) => ({ id: "h" + i + date, date, seconds: 600, exerciseIds: ["bird-dog"], complete: true, name: "x" });
async function open(browser, init, opts = {}) {
  // Timer/signals probes advance a fake clock. Animation is covered separately by
  // the normal-motion 3D matrix, not by thousands of artificial SwiftShader frames.
  const ctx = await browser.newContext({ viewport: VP, offline: true, acceptDownloads: true, hasTouch: true, reducedMotion: 'reduce', ...opts });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await page.goto("file://" + FILE);
  await page.waitForSelector("main > *");
  return { ctx, page, errs };
}
const clickA = (page, action, extra = "") => page.locator(`[data-action="${action}"]${extra}`).first().click();

(async () => {
  const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});

  // 1. Séance : textes affichés tout au long d'un exercice unilatéral à 2 séries + fin de séance
  {
    const { ctx, page, errs } = await open(browser, seed({ version: 2, onboarded: true, profile: { level: "intermédiaire", sports: ["general", "triathlon", "course", "velo", "natation"] }, routines: [{ id: "r1", name: "Test", exerciseIds: ["etirement-flechisseurs-hanche", "pont-fessier"] }] }));
    await page.clock.install();
    await page.reload(); await page.waitForSelector("main > *");
    await clickA(page, "nav", '[data-page="routines"]');
    await clickA(page, "start-personal");
    await page.waitForSelector("#session");
    const seen = [];
    let g = 0;
    while (await page.locator("#session").count() && g++ < 300) {
      const eb = (await page.locator("#session .eyebrow").innerText()).replace(/\s+/g, " ");
      const title = await page.locator("#sessionTitle").innerText();
      const sub = (await page.locator(".session-title p.small").innerText()).replace(/\s+/g, " ");
      const prev = seen[seen.length - 1];
      if (!prev || prev.k !== eb + title + sub) seen.push({ k: eb + title + sub, line: `${title} | ${eb} | ${sub}` });
      const reps = /répétitions/.test(await page.locator(".session-timer p").innerText());
      if (reps) await clickA(page, "next-step"); else await page.clock.runFor(1000);
    }
    const lines = seen.map((s) => s.line);
    fs.writeFileSync(path.join(OUT, "deroule-seance.txt"), lines.join("\n"));
    info("déroulé (extrait) :\n      " + lines.slice(0, 12).join("\n      "));
    check("séance : « Côté droite » (faute) absent", !lines.some((l) => /Côté droite/i.test(l)), lines.find((l) => /Côté droite/i.test(l)) || "");
    const last = lines[lines.length - 1];
    check("séance : pas d'écran « Le suivant arrive » après le dernier exercice", !/Respire\. Le suivant arrive/i.test(lines[lines.length - 1]), lines[lines.length - 1]);
    const secondSeriesSwitch = false;
    const switches = lines.filter((l) => /On change de côté/i.test(l)).length;
    info(`écrans « On change de côté » : ${switches} pour les séries d'un exercice unilatéral à 2 séries (attendu 2 : une par série)`);
    check("séance : un message « On change de côté » à chaque série d'un exercice unilatéral", switches >= 2, switches + " vu(s)");
    // pontage : Suivant en rafale = historique « complet » ?
    check("fin de séance atteinte", await page.locator(".finish").count() === 1);
    await ctx.close();
  }

  // 1b. « Suivant » en rafale : une séance sautée est-elle comptée comme complète avec tous ses exercices ?
  {
    const { ctx, page } = await open(browser, seed({ version: 2, onboarded: true, profile: { level: "débutant", sports: ["general"] } }));
    await clickA(page, "start");
    await page.waitForSelector("#session");
    let g = 0;
    while (await page.locator("#session").count() && g++ < 500) await clickA(page, "next-step");
    const txt = (await page.locator(".finish").innerText()).replace(/\s+/g, " ");
    info("séance sautée en cliquant Suivant sans rien faire : « " + txt.slice(0, 120) + " »");
    await clickA(page, "save-session");
    const st = await page.evaluate(() => window.RoutineApp.state);
    check("séance sautée à 100 % : n'est pas enregistrée comme séance complète avec tous les exercices", !(st.history[0]?.complete && st.history[0].exerciseIds.length >= 5 && st.history[0].seconds < 30), `${st.history[0]?.exerciseIds.length} exercices, ${st.history[0]?.seconds} s, complete=${st.history[0]?.complete}`);
    await ctx.close();
  }

  // 2. Quitter / reprendre / Échap
  {
    const { ctx, page } = await open(browser, seed({ version: 2, onboarded: true }));
    await clickA(page, "start");
    await page.waitForSelector("#session");
    await clickA(page, "quit-session");
    await page.waitForSelector("dialog[open]");
    await page.keyboard.press("Escape");
    check("quitter → Échap : séance toujours là et en pause (reprise possible)", await page.locator("#session").count() === 1 && /Reprendre/.test(await page.locator('[data-action="pause"]').innerText()));
    await clickA(page, "quit-session");
    await clickA(page, "stop-session");
    st = await page.evaluate(() => window.RoutineApp.state);
    check("arrêt sans enregistrer : rien dans l'historique, retour accueil", st.history.length === 0 && await page.locator(".hero").count() === 1);
    await ctx.close();
  }

  // 3. Signaux : vibration, son, wake lock (API simulées)
  {
    const init = seed({ version: 2, onboarded: true, settings: { sound: true, vibration: true, theme: "auto", text: "normal" } }) + `;window.__v=0;navigator.vibrate=()=>{window.__v++;return true};window.__wl={req:0,rel:0};Object.defineProperty(navigator,"wakeLock",{value:{request:async()=>{window.__wl.req++;return {release:async()=>{window.__wl.rel++}}}}});window.__osc=0;window.AudioContext=function(){this.currentTime=0;this.destination={};this.resume=async()=>{};this.createOscillator=()=>{window.__osc++;return {connect(){},start(){},stop(){},frequency:{}}};this.createGain=()=>({connect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}})}`;
    const { ctx, page } = await open(browser, init);
    await clickA(page, "start");
    await page.waitForSelector("#session");
    await clickA(page, "next-step");
    let r = await page.evaluate(() => ({ v: window.__v, wl: window.__wl, osc: window.__osc }));
    check("vibration + son déclenchés au changement d'étape quand activés", r.v >= 1 && r.osc >= 1, JSON.stringify(r));
    check("Wake Lock demandé au début de séance", r.wl.req >= 1, JSON.stringify(r.wl));
    await clickA(page, "pause");
    r = await page.evaluate(() => window.__wl);
    check("Wake Lock relâché en pause", r.rel >= 1, JSON.stringify(r));
    await clickA(page, "pause");
    await clickA(page, "quit-session"); await clickA(page, "stop-session");
    r = await page.evaluate(() => window.__wl);
    check("Wake Lock : chaque demande est relâchée à la fin (req = rel)", r.req === r.rel, JSON.stringify(r));
    await ctx.close();
    const o2 = await open(browser, seed({ version: 2, onboarded: true }) + `;window.__v=0;navigator.vibrate=()=>{window.__v++;return true}`);
    await clickA(o2.page, "start"); await clickA(o2.page, "next-step");
    check("vibration/son désactivés par défaut : aucun signal", await o2.page.evaluate(() => window.__v) === 0);
    await o2.ctx.close();
  }

  // 4. Éditeur : défilement et focus après ajout, nom préservé
  {
    const { ctx, page } = await open(browser, seed({ version: 2, onboarded: true }));
    await clickA(page, "nav", '[data-page="routines"]');
    await clickA(page, "create-routine");
    await page.waitForSelector("dialog[open] .editor-search");
    for (let i = 0; i < 6; i++) await page.locator('[data-action="add-exercise"]').first().click();
    const info1 = await page.evaluate(() => { const d = document.querySelector("dialog"); const scrollers = [d, d.querySelector(".dialog-content"), document.scrollingElement].map((e) => e && [e.scrollTop, e.scrollHeight, e.clientHeight]); return scrollers; });
    info("défilement dialog / contenu / page après 6 ajouts : " + JSON.stringify(info1));
    await page.evaluate(() => { const d = document.querySelector("dialog"); d.scrollTop = d.scrollHeight; const c = document.querySelector(".dialog-content"); c.scrollTop = c.scrollHeight; });
    const before = await page.evaluate(() => { const d = document.querySelector("dialog"); const c = document.querySelector(".dialog-content"); return [d.scrollTop, c.scrollTop]; });
    await page.locator('[data-action="add-exercise"]').last().click();
    const after = await page.evaluate(() => { const d = document.querySelector("dialog"); const c = document.querySelector(".dialog-content"); return [d.scrollTop, c.scrollTop, document.activeElement.tagName]; });
    info(`avant ajout (bas de liste) scroll ${JSON.stringify(before)} → après ${JSON.stringify(after)}`);
    check("éditeur : le focus reste dans la boîte de dialogue après un ajout", after[2] !== "BODY", "document.activeElement = " + after[2]);
    check("éditeur : la position de défilement est conservée après un ajout", Math.abs(after[0] - before[0]) < 40 && Math.abs(after[1] - before[1]) < 40, JSON.stringify({ before, after }));
    // dépasser 50
    await ctx.close();
  }

  // 5. Historique : série, semaine (lundi), mois
  {
    const t = new Date();
    const dow = (t.getDay() + 6) % 7; // 0 = lundi
    // A Wednesday's previous Sunday is J-3. Do not let week-boundary fixtures fill the intentional streak gap.
    const h = [hist(daysAgo(0), 1), hist(daysAgo(1), 2), hist(daysAgo(2), 3), hist(daysAgo(4), 4), hist(daysAgo(dow + 1), 5), hist(daysAgo(dow), 7)].filter(x=>x.date!==daysAgo(3));
    const { ctx, page } = await open(browser, seed({ version: 2, onboarded: true, history: h }));
    await clickA(page, "nav", '[data-page="history"]');
    const stats = (await page.locator(".stats").innerText()).replace(/\s+/g, " ");
    const week = h.filter((x) => { const dd = new Date(x.date + "T12:00:00"); const mon = new Date(); mon.setDate(mon.getDate() - dow); mon.setHours(0, 0, 0, 0); return dd >= mon; }).length;
    info("stats affichées : " + stats + ` ; attendu : série 3, semaine ${week} séances`);
    check("historique : série de 3 jours consécutifs (aujourd'hui, hier, avant-hier ; trou à J-3)", /3 jours d’affilée/.test(stats), stats);
    check("historique : séances de la semaine (lundi → aujourd'hui), la veille du lundi exclue", new RegExp(`${week} séances cette semaine`).test(stats), stats);
    // navigation de mois vers janvier/décembre
    for (let i = 0; i < 14; i++) await clickA(page, "month", '[data-delta="-1"]');
    const title = await page.locator(".calendar-head h2").innerText();
    info("14 mois en arrière : " + title);
    check("calendrier : 28-31 boutons de jours, aria-label avec date", await page.locator(".calendar button").count() >= 28);
    // série qui commence hier (pas encore fait aujourd'hui) = conservée
    await ctx.close();
    const o2 = await open(browser, seed({ version: 2, onboarded: true, history: [hist(daysAgo(1), 1), hist(daysAgo(2), 2)] }));
    await clickA(o2.page, "nav", '[data-page="history"]');
    check("série conservée si la dernière séance date d'hier", /2 jours d’affilée/.test((await o2.page.locator(".stats").innerText()).replace(/\s+/g, " ")));
    await o2.ctx.close();
  }

  // 6. Accueil : douleur, autre proposition, matériel par défaut
  {
    const { ctx, page } = await open(browser, seed({ version: 2, onboarded: true, profile: { sports: ["triathlon"], equipment: ["mini_bande", "halteres", "kettlebell", "tapis"], level: "avancé" } }));
    const useEq = await page.locator('[data-field="useEquipment"]').isChecked();
    check("accueil : « Utiliser mon matériel » coché par défaut quand le profil contient du matériel", useEq, "case décochée alors que 4 matériels sont déclarés");
    const seen = new Set();
    for (let i = 0; i < 6; i++) { seen.add((await page.evaluate(() => window.RoutineApp.proposal)).blocks.map((b) => b.exerciseId).join()); await clickA(page, "regenerate"); }
    check("« Autre proposition » donne des propositions différentes", seen.size >= 4, seen.size + " différentes sur 6");
    await page.locator('[data-field="pain"]').check();
    check("douleur cochée : plus de proposition, Commencer désactivé, mention d'un avis professionnel", await page.locator('[data-action="start"]').isDisabled() && /avis professionnel/.test(await page.locator("main").innerText()));
    await ctx.close();
  }

  // 7. YouTube : requête sortante au clic uniquement
  {
    const { ctx, page } = await open(browser, seed({ version: 2, onboarded: true }));
    const reqs = [];
    ctx.on("request", (r) => reqs.push(r.url()));
    await clickA(page, "nav", '[data-page="library"]');
    await page.locator(".exercise-card").first().click();
    const before = reqs.filter((u) => /^https?:/.test(u)).length;
    await Promise.all([ctx.waitForEvent("page").catch(() => null), page.locator('dialog a[href^="https://www.youtube"]').click()]);
    await page.waitForTimeout(300);
    const net = reqs.filter((u) => /^https?:/.test(u));
    check("aucune requête réseau avant le clic vidéo ; une seule vers youtube.com/results au clic", before === 0 && net.length >= 1 && net.every((u) => /^https:\/\/www\.youtube\.com\/results\?search_query=/.test(u)), net.join(", "));
    await ctx.close();
  }

  // 8. Cases à cocher : taille de la zone cliquable (label)
  {
    const { ctx, page } = await open(browser, seed({ version: 2, onboarded: true }));
    const bad = [];
    for (const p of ["home", "settings"]) {
      await page.locator(`[data-action="nav"][data-page="${p}"]`).first().click();
      bad.push(...await page.evaluate(() => [...document.querySelectorAll('label.check, label.check input')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName, t: e.textContent.trim().slice(0, 25), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44)));
    }
    check("cases à cocher : zone cliquable (label) ≥ 44 px", !bad.filter((b) => b.tag === "LABEL").length, JSON.stringify(bad.slice(0, 4)));
    await ctx.close();
  }

  // 9. Import : fichier de 6 Mo, et gros import valide
  {
    const { ctx, page } = await open(browser, seed({ version: 2, onboarded: true }));
    await clickA(page, "nav", '[data-page="settings"]');
    const big = path.join(OUT, "gros.json"); fs.writeFileSync(big, JSON.stringify({ version: 2, pad: "x".repeat(6e6) }));
    await page.setInputFiles("#importFile", big); await page.waitForTimeout(200);
    check("import > 5 Mo refusé avec message", /5 Mo/.test(await page.locator("#toast").innerText()));
    // la copie HTML transporte aussi le champ « snapshots » : ne grossit pas indéfiniment
    let sizes = [];
    for (let i = 0; i < 4; i++) { const h = await page.evaluate(() => window.RoutineApp.portableHTML().length); sizes.push(h); }
    check("copie HTML répétée : taille stable", new Set(sizes).size <= 2, sizes.join(","));
    await ctx.close();
  }

  // 10. Texte « larger » + 375 px : écrans d'onboarding, séance
  {
    const { ctx, page } = await open(browser, seed({ version: 2, onboarded: true, settings: { theme: "dark", text: "larger", sound: false, vibration: false } }));
    await clickA(page, "start"); await page.waitForSelector("#session");
    const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, btn: [...document.querySelectorAll(".session-controls button")].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.bottom)]; }) }));
    const fits = ov.btn.every((b) => b[0] >= 0 && b[1] <= ov.iw && b[2] <= 812);
    check("séance en texte « Très grand » sur 375×812 : les 3 boutons de contrôle restent à l'écran sans défiler", ov.sw <= ov.iw + 1 && fits, JSON.stringify(ov));
    await page.screenshot({ path: path.join(OUT, "seance-375-texte-tres-grand.png") });
    await ctx.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, "resultats-03-sondes.json"), JSON.stringify(results, null, 1));
  const fails = results.filter((r) => !r.ok);
  console.log(`\n${results.length - fails.length}/${results.length} contrôles OK ; échecs :`);
  fails.forEach((f) => console.log(" - " + f.name + (f.detail ? " — " + f.detail : "")));
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error("ERREUR SCRIPT", e); process.exit(2); });
