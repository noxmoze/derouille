// Revue : combien des 20 routines du coach un utilisateur peut-il lancer, selon son profil ? (mêmes règles que l'appli : C.available)
// Usage : node 07-routines-lancables.cjs [Routine.html]
const fs = require("fs"), vm = require("vm");
const html = fs.readFileSync(process.argv[2] || "/root/.hermes/kanban/attachments/t_d2113b59/Routine.html", "utf8");
const g = (id) => JSON.parse(html.match(new RegExp('<script type="application/json" id="' + id + '">([\\s\\S]*?)</script>'))[1]);
const D = g("coach-data"), R = g("coach-rules");
const sc = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const ctx = {}; vm.createContext(ctx); vm.runInContext(sc[0], ctx);
const C = vm.runInContext("createCore", ctx)(D, R);
const all = D.materiel.map((m) => m.id), tous = ["triathlon", "course", "velo", "natation", "general"];
const launchable = (p) => R.routines.filter((r) => r.blocs.every((b) => C.available(C.byId[b.exercice_id], p, true)));
const cases = [
  ["défaut (général, débutant, rien coché)", { level: "débutant", sports: ["general"], equipment: [] }],
  ["débutant, tous sports, tapis + chaise/mur", { level: "débutant", sports: tous, equipment: ["tapis", "chaise_mur"] }],
  ["débutant, tous sports, TOUT le matériel", { level: "débutant", sports: tous, equipment: all }],
  ["intermédiaire, triathlon, mini-bande + haltères + tapis", { level: "intermédiaire", sports: ["triathlon"], equipment: ["mini_bande", "halteres", "tapis"] }],
  ["avancé, nageur, TOUT le matériel", { level: "avancé", sports: ["natation"], equipment: all }],
  ["avancé, tous sports, TOUT le matériel", { level: "avancé", sports: tous, equipment: all }],
];

for (const [label, p] of cases) {
  const ok = launchable(p).length; console.log(`INFO  ${label} → ${ok}/20 routines lançables`);
}
const swim = R.routines.filter((r) => r.sports.includes("natation")).length;
console.log(`INFO  routines étiquetées natation : ${swim}`);
const lab = R.routines.filter((r) => r.niveau === "débutant" && r.blocs.some((b) => D.niveaux.indexOf(C.byId[b.exercice_id].niveau) > 0)).map((r) => r.id);
console.log("INFO  routines « débutant » qui contiennent un exercice plus difficile :", lab.join(", "));
console.log("INFO  (ces comptes sont ceux de la règle C.available utilisée par la livraison pour griser « Commencer » ; le contrôle bout en bout est dans 02-navigateur.cjs : « routines coach lançables »)");
process.exit(0);
