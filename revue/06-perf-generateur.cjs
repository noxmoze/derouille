// Revue : coût du générateur dans le navigateur, CPU ×6 (≈ téléphone d'entrée de gamme).
const { chromium } = require("playwright"); const path = require("path");
const FILE = path.resolve(process.argv[2] || "/root/.hermes/kanban/attachments/t_d2113b59/Routine.html");
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, offline: true });
  await ctx.addInitScript(`if(!localStorage.getItem("__s")){localStorage.setItem("__s","1");localStorage.setItem("routine:v2",JSON.stringify({version:2,onboarded:true,profile:{level:"avancé",sports:["triathlon","course","velo","natation","general"],equipment:${JSON.stringify(["tapis","chaise_mur","mini_bande","bande_longue","halteres","kettlebell","swiss_ball","rouleau","balle_massage","step","barre_traction","baton","sangle_etirement","corde_a_sauter","coussin"])}}}))}`);
  const p = await ctx.newPage(); await p.goto("file://" + FILE); await p.waitForSelector("main > *");
  const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  const r = await p.evaluate(() => { const A = window.RoutineApp, out = []; const prof = A.state.profile; for (const minutes of [10, 30]) for (const intention of ["force", "mobilite", "reveil"]) { const t = performance.now(); for (let i = 0; i < 5; i++) A.core.generate(prof, { minutes, intention, focus: ["hanches", "epaules", "tronc"], equipment: true, seed: i }, []); out.push([minutes + "min/" + intention, Math.round((performance.now() - t) / 5)]); } return out; });
  console.log("INFO  générateur à CPU ×6, ms par proposition :", JSON.stringify(r));
  const worst = Math.max(...r.map((x) => x[1])); console.log((worst < 1000 ? "PASS" : "FAIL") + " générateur : pire proposition < 1000 ms à CPU ×6 (" + worst + " ms) — chaque tap sur durée/focus/intention la relance de façon synchrone");
  await b.close(); process.exit(worst < 1000 ? 0 : 1);
})();
