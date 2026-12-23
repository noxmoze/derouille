// Revue : audit des données et du générateur, sur le Routine.html livré (pas sur les sources).
// Usage : node 01-donnees.cjs [chemin/Routine.html] [dossier coach contenant exercices.json et regles-routines.json]
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const HTML = process.argv[2] || "/root/.hermes/kanban/attachments/t_d2113b59/Routine.html";
const COACH = process.argv[3] || "/root/.hermes/kanban/attachments/t_a55dbd06";
const html = fs.readFileSync(HTML, "utf8");
const grab = (id) => {
  const m = html.match(new RegExp('<script type="application/json" id="' + id + '">([\\s\\S]*?)</script>'));
  if (!m) throw Error("bloc " + id + " introuvable");
  return JSON.parse(m[1]);
};
const DATA = grab("coach-data"), RULES = grab("coach-rules");
const srcD = JSON.parse(fs.readFileSync(path.join(COACH, "exercices.json"), "utf8"));
const srcR = JSON.parse(fs.readFileSync(path.join(COACH, "regles-routines.json"), "utf8"));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log((ok ? "PASS " : "FAIL ") + name + (detail ? " — " + detail : "")); };

// 1. Fidélité
check("exercices.json identique octet pour octet (après JSON.parse)", JSON.stringify(DATA) === JSON.stringify(srcD));
check("regles-routines.json identique", JSON.stringify(RULES) === JSON.stringify(srcR));
check("134 exercices", DATA.exercices.length === 134, String(DATA.exercices.length));
check("20 routines coach", RULES.routines.length === 20, String(RULES.routines.length));
const ids = new Set(DATA.exercices.map((e) => e.id));
check("ids exercices uniques", ids.size === DATA.exercices.length);

// 2. Intégrité des données
const levels = DATA.niveaux;
const badDose = [];
for (const e of DATA.exercices) for (const l of levels) {
  const d = e.dosage?.[l];
  if (!d || !(d.series >= 1) || !Number.isFinite(d.duree_serie_s) || d.repos_s == null || (!d.repetitions && !d.duree_s)) badDose.push(e.id + "/" + l);
}
check("dosage complet pour 3 niveaux et chaque exercice", !badDose.length, badDose.slice(0, 5).join(","));
const both = DATA.exercices.filter((e) => levels.some((l) => e.dosage[l].repetitions && e.dosage[l].duree_s));
check("aucun dosage avec répétitions ET durée (le minuteur ignorerait la durée)", !both.length, both.map((e) => e.id).join(","));
const matIds = new Set(DATA.materiel.map((m) => m.id));
const badMat = DATA.exercices.filter((e) => e.materiel.some((m) => !matIds.has(m)));
check("matériel référencé existe", !badMat.length, badMat.map((e) => e.id).join(","));
const noVideo = DATA.exercices.filter((e) => !e.recherche_video);
check("recherche_video présent partout", !noVideo.length, noVideo.map((e) => e.id).join(","));

// 3. Routines prêtes
const rb = [], chairOnly = [];
for (const r of RULES.routines) {
  if (!r.blocs.length) rb.push(r.id + ": vide");
  const phases = new Set(r.blocs.map((b) => b.phase));
  for (const b of r.blocs) {
    const e = DATA.exercices.find((x) => x.id === b.exercice_id);
    if (!e) { rb.push(r.id + ": exercice inconnu " + b.exercice_id); continue; }
    if (e.unilateral !== b.unilateral) rb.push(r.id + ": unilatéral incohérent " + b.exercice_id);
    if (!b.repetitions && !b.duree_s) rb.push(r.id + ": ni reps ni durée " + b.exercice_id);
    if (b.repetitions && b.duree_s) rb.push(r.id + ": reps ET durée " + b.exercice_id);
  }
  const need = new Set(r.blocs.flatMap((b) => DATA.exercices.find((x) => x.id === b.exercice_id)?.materiel || []));
  for (const m of r.materiel_requis || []) need.delete(m);
  const extra = [...need].filter((m) => m !== "tapis");
  if (extra.length) rb.push(r.id + ": matériel utilisé mais non déclaré " + extra);
  const strictNeed = r.blocs.flatMap((b) => DATA.exercices.find((x) => x.id === b.exercice_id).materiel).filter((m) => m !== "tapis");
  if (r.faisable_sans_materiel && strictNeed.some((m) => m !== "chaise_mur")) rb.push(r.id + ": faisable_sans_materiel faux (" + [...new Set(strictNeed)] + ")");
  if (r.faisable_sans_materiel && strictNeed.includes("chaise_mur")) chairOnly.push(r.id);
}
console.log("INFO  routines étiquetées « Sans matériel possible » mais qui demandent chaise ou mur (alors que le générateur exclut chaise_mur en mode sans matériel) :", chairOnly.length, chairOnly.join(","));
check("20 routines prêtes complètes et cohérentes", !rb.length, rb.slice(0, 6).join(" | "));

// 4. Moteur : chargement de core.js + poses.js tels que dans le HTML
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const ctx = { module: undefined, console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Error, structuredClone };
vm.createContext(ctx);
vm.runInContext(scripts[0], ctx);
const core = vm.runInContext("createCore", ctx)(DATA, RULES);
let poseFrames = null;
try { vm.runInContext(scripts[1], ctx); poseFrames = vm.runInContext("typeof poseFrames==='function'?poseFrames:null", ctx); } catch (e) { console.log("poses.js non chargeable seul :", e.message); }
if (poseFrames) {
  const bad = [];
  for (const e of DATA.exercices) {
    const f = poseFrames(e);
    if (!Array.isArray(f) || f.length < 2) bad.push(e.id + ": frames<2");
    else for (const fr of f) for (const p of fr.points) if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || p[0] < -10 || p[0] > 410 || p[1] < -10 || p[1] > 310) bad.push(e.id + ": point hors cadre/NaN");
  }
  check("134 poses : ≥2 images, points finis, dans le cadre 400×300", !bad.length, [...new Set(bad)].slice(0, 6).join(" | "));
}

// 5. Générateur : échantillon de profils (graine fixe)
let s = 20261222;
const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const subset = (a, max) => a.filter(() => rnd() < 0.35).slice(0, max);
const sportsAll = DATA.sports.map((x) => x.id), eqAll = DATA.materiel.map((x) => x.id).filter((x) => x !== "aucun");
const focusAll = RULES.focus.map((f) => f.id), intentions = Object.keys(RULES.intentions);
const N = +process.env.N || 1500;
const viol = {};
const note = (k, d) => { (viol[k] = viol[k] || []).push(d); };
let short = 0, empty = 0, tooLong = 0, noCalm = 0, thirty = 0, ms = 0, maxMs = 0, shortNoEq = 0, noEq = 0;
const byIntent = {};
const soft = { zones: { n: 0, bad: 0 }, core: { n: 0, bad: 0 }, calm: { n: 0, bad: 0 } };
for (let i = 0; i < N; i++) {
  const profile = { sports: subset(sportsAll, 3), equipment: subset(eqAll, 18), level: pick(levels), bands: { mini_bande: "légère", bande_longue: "légère" }, dumbbell: 2 };
  if (!profile.sports.length) profile.sports = ["general"];
  const opt = { minutes: pick([5, 10, 15, 20, 30]), intention: pick(intentions), focus: subset(focusAll, 3), equipment: rnd() < 0.5, seed: Math.floor(rnd() * 1000) };
  const tag = JSON.stringify({ p: profile.sports.join("+") + "/" + profile.level + "/" + profile.equipment.join("+"), o: opt });
  const t0 = performance.now();
  let g; try { g = core.generate(profile, opt, []); } catch (e) { note("exception", tag + " " + e.message); continue; }
  const dt = performance.now() - t0; ms += dt; maxMs = Math.max(maxMs, dt);
  if (!g.blocks.length) { empty++; note("proposition vide", tag); continue; }
  const eq = opt.equipment;
  const seen = new Set();
  const lim = RULES.durees.find((x) => x.minutes === opt.minutes);
  let calm = false;
  for (const b of g.blocks) {
    const e = core.byId[b.exerciseId];
    if (seen.has(b.exerciseId)) note("doublon", tag); seen.add(b.exerciseId);
    if (levels.indexOf(e.niveau) > levels.indexOf(profile.level)) note("niveau trop haut", tag + " " + e.id);
    for (const m of e.materiel) if (m !== "tapis" && !(eq && profile.equipment.includes(m))) note("matériel non possédé", tag + " " + e.id + ":" + m);
    if (!profile.sports.some((x) => e.sports.includes(x))) note("sport", tag + " " + e.id);
    if (b.series > lim.series_max) note("séries > series_max", tag + " " + e.id);
    if (b.series > e.dosage[profile.level].series) note("séries > dosage", tag + " " + e.id);
    if (b.phase === "retour_calme") calm = true;
    if (b.phase !== "principal" && !e.phases.includes(b.phase)) note("phase non autorisée", tag + " " + e.id);
    if (b.phase === "principal" && !RULES.intentions[opt.intention].types_principal.includes(e.type)) note("type principal non autorisé", tag + " " + e.id);
    if (opt.intention === "avant_effort" && ["étirement", "automassage"].includes(e.type)) note("étirement/automassage avant effort", tag + " " + e.id);
    if (opt.intention === "prevention" && opt.focus.includes("mollet-achille") && e.type === "pliométrie") note("pliométrie + Achille", tag + " " + e.id);
    if (["pistolet_massage"].some((m) => e.materiel.includes(m)) && opt.intention === "avant_effort") note("pistolet avant effort", tag);
  }
  if (g.blocks.length > lim.exercices_total[1]) note("trop d'exercices", tag + " n=" + g.blocks.length);
  const order = g.blocks.map((b) => ["activation", "principal", "retour_calme"].indexOf(b.phase));
  if (order.some((v, k) => k && v < order[k - 1])) note("ordre des phases", tag);
  const real = g.blocks.reduce((a, b) => a + core.estimate(b), 0);
  if (Math.abs(real - g.seconds) > 1) note("durée annoncée ≠ somme des blocs", tag + ` ${real} vs ${g.seconds}`);
  const target = opt.minutes * 60;
  if (g.seconds > target * 1.1 + 1) { tooLong++; note("dépasse 110 %", tag + " " + Math.round(g.seconds / target * 100) + "%"); }
  const isShort = g.seconds < target * 0.85;
  const flagged = g.notes.some((n) => /plus courte/.test(n));
  if (isShort) { short++; if (!eq) shortNoEq++; if (!flagged) note("durée courte non signalée", tag); }
  if (!eq) noEq++;
  if (opt.minutes === 30) thirty++;
  (byIntent[opt.intention] = byIntent[opt.intention] || { n: 0, short: 0 }).n++; if (isShort) byIntent[opt.intention].short++;
  if (!calm && opt.intention !== "avant_effort") noCalm++;
  if (opt.minutes >= 15) {
    const pz = new Set(g.blocks.filter((b) => b.phase === "principal").map((b) => core.byId[b.exerciseId].zones[0]));
    const dedicatedOne = opt.focus.length === 1 && !opt.focus.includes("corps-entier");
    soft.zones.n++; if (pz.size < 3 && !dedicatedOne) soft.zones.bad++;
    if (opt.intention === "force") { soft.core.n++; if (!g.blocks.some((b) => core.byId[b.exerciseId].zones.includes("tronc/gainage")) && !dedicatedOne) soft.core.bad++; }
  }
  { const calmS = g.blocks.filter((b) => b.phase === "retour_calme").reduce((a, b) => a + core.estimate(b), 0); if (opt.intention !== "avant_effort") { soft.calm.n++; if (calmS < 60 || calmS > 180) soft.calm.bad++; } }
  const pliosPlafond = g.blocks.filter((b) => core.byId[b.exerciseId].type === "pliométrie").length;
  if (pliosPlafond > (opt.minutes <= 15 ? 1 : 3)) note("plafond pliométrie", tag);
  if (g.blocks.filter((b) => core.byId[b.exerciseId].type === "automassage").length > 5) note("automassage > 5", tag);
}
console.log(`\nGénérateur : ${N} profils aléatoires, ${(ms / N).toFixed(1)} ms en moyenne, max ${maxMs.toFixed(0)} ms (Node, pas téléphone).`);
console.log(`propositions vides ${empty}, plus courtes que 85 % ${short} (dont sans matériel ${shortNoEq}/${noEq}), sans retour au calme (hors avant effort) ${noCalm}`);
console.log("par intention (courtes/total) :", JSON.stringify(byIntent));
console.log("RÈGLES D'ÉQUILIBRE DU COACH NON GARANTIES (cibles, pas contraintes dures) :", JSON.stringify(soft), "(zones : <3 zones principales à ≥15 min ; core : force ≥15 min sans tronc ; calm : retour au calme hors 1–3 min)");
for (const [k, v] of Object.entries(viol)) console.log(`VIOLATION ${k} : ${v.length} cas, ex. ${v[0]}`);
const hard = Object.keys(viol).filter((k) => !["proposition vide", "durée courte non signalée"].includes(k));
check("générateur : aucune violation dure (niveau, matériel, sport, séries, phases, doublons, ≤110 %)", !hard.length, hard.join(","));
check("générateur : proposition vide jamais silencieuse", !viol["proposition vide"], viol["proposition vide"]?.length + " vides");
check("générateur : durée courte toujours signalée", !viol["durée courte non signalée"]);

// 6. Cas limites moteur
const e1 = (f) => { try { return f(); } catch (e) { return e; } };
check("douleur : aucune prescription", e1(() => core.generate({}, { pain: true })).blocks.length === 0);
check("4 focus refusés", e1(() => core.generate({}, { focus: ["a", "b", "c", "d"] })) instanceof Error);
check("profil vide / undefined acceptés", Array.isArray(core.generate(undefined, undefined, undefined).blocks));
check("niveau inconnu retombe sur débutant", core.generate({ level: "dieu", sports: ["general"] }, { minutes: 10 }).blocks.length > 0);
check("minutes invalides retombent sur 10", Math.abs(core.generate({ sports: ["general"] }, { minutes: 7 }).seconds - 600) < 150);
const hist = [{ date: "2026-12-21", exerciseIds: ["bird-dog"] }];
check("history avec date future/invalide ne casse pas", Array.isArray(core.generate({ sports: ["general"] }, {}, [{ date: "zzz", exerciseIds: [] }, ...hist]).blocks));

// 7. Stockage : sanitize / merge
const S = (v) => e1(() => core.sanitize(v));
check("sanitize({}) OK", !(S({}) instanceof Error));
check("sanitize(null) rejeté", S(null) instanceof Error);
check("sanitize version 99 rejetée", S({ version: 99 }) instanceof Error);
check("sanitize __proto__ sans pollution", (() => { S(JSON.parse('{"__proto__":{"x":1},"profile":{"__proto__":{"y":1}}}')); return ({}).x === undefined && ({}).y === undefined; })());
const mixed = { version: 2, history: [{ id: "ok", date: "2026-12-01", seconds: 60, exerciseIds: [], complete: true }, { id: "ko", date: "2026-02-30", seconds: 60 }] };
const r = S(mixed);
// Constat : une seule entrée invalide fait tout rejeter (chargement localStorage compris).
console.log("INFO  une entrée d'historique invalide parmi une valide →", r instanceof Error ? "TOUT est rejeté (« " + r.message + " »)" : "entrée invalide ignorée");
fs.writeFileSync(path.join(__dirname, "resultats-01-donnees.json"), JSON.stringify({ results, viol: Object.fromEntries(Object.entries(viol).map(([k, v]) => [k, { n: v.length, exemple: v[0] }])), stats: { N, short, empty, noCalm, shortNoEq, noEq, maxMs, byIntent } }, null, 1));
const fails = results.filter((r) => !r.ok);
console.log(`\n${results.length - fails.length}/${results.length} contrôles OK`);
process.exit(fails.length ? 1 : 0);
