const { test } = require("node:test");
const a = require("node:assert/strict");
const fs = require("node:fs");
const DATA = JSON.parse(
  fs.readFileSync("coach/exercices.json"),
);
const RULES = JSON.parse(
  fs.readFileSync(
    "coach/regles-routines.json",
  ),
);
let createCore;
try {
  createCore = require("../core.js").createCore;
} catch {}
test("moteur disponible", () => a.equal(typeof createCore, "function"));
const core = () => createCore(DATA, RULES);
test("formule coach et côtés sans doublement", () => {
  let c = core();
  for (const e of DATA.exercices)
    for (const l of DATA.niveaux) {
      let d = e.dosage[l],
        b = c.block(e, l, "principal", d.series);
      a.equal(
        c.estimate(b),
        d.series * d.duree_serie_s +
          d.repos_s * (d.series - 1) * (e.unilateral ? 2 : 1) +
          (e.unilateral ? 20 : 10) +
          10,
      );
    }
});
test("génération profils : matériel, niveau, phases, sécurité, durée et variété", () => {
  const c = core();
  let total = 0,
    short = 0;
  for (const level of DATA.niveaux)
    for (const minutes of [5, 10, 15, 20, 30])
      for (const intention of Object.keys(RULES.intentions))
        for (const eq of [[], DATA.materiel.map((x) => x.id)]) {
          let p = { level, sports: ["course"], equipment: eq };
          let r = c.generate(p, {
            minutes,
            intention,
            focus: ["hanches"],
            equipment: eq.length > 0,
            seed: total++,
          });
          a.ok(r.blocks.length > 0);
          a.ok(r.seconds <= minutes * 66);
          if (r.seconds < minutes * 51) {
            short++;
            a.ok(r.notes.some((n) => n.includes("courte")));
          }
          a.equal(
            r.seconds,
            r.blocks.reduce((s, b) => s + c.estimate(b), 0),
          );
          for (const b of r.blocks) {
            let e = c.byId[b.exerciseId];
            a.ok(DATA.niveaux.indexOf(e.niveau) <= DATA.niveaux.indexOf(level));
            a.ok(e.materiel.every((id) => eq.includes(id) || id === "tapis"));
            if (b.phase === "principal")
              a.ok(
                RULES.intentions[intention].types_principal.includes(e.type),
              );
            else a.ok(e.phases.includes(b.phase));
            if (intention === "avant_effort")
              a.ok(!["étirement", "automassage"].includes(e.type));
          }
          a.ok(
            r.blocks.filter((b) => c.byId[b.exerciseId].type === "pliométrie")
              .length <= (minutes <= 15 ? 1 : 3),
          );
          let high = r.blocks
            .filter((b) => c.byId[b.exerciseId].intensite === "élevée")
            .map((b) => c.byId[b.exerciseId].zones[0]);
          a.equal(high.length, new Set(high).size);
        }
  console.log("PROFILS", total, "durées courtes signalées", short);
});
test("douleur ne génère pas une prescription", () =>
  a.equal(
    core().generate(
      { level: "débutant", sports: ["course"], equipment: [] },
      { pain: true, minutes: 10 },
    ).blocks.length,
    0,
  ));
test("prévention Achille sans saut et trois focus maximum", () => {
  let c = core();
  a.ok(
    c
      .generate(
        { level: "avancé", sports: ["course"], equipment: [] },
        { intention: "prevention", focus: ["mollet-achille"], minutes: 15 },
      )
      .blocks.every((b) => c.byId[b.exerciseId].type !== "pliométrie"),
  );
  a.throws(() =>
    c.generate({}, { focus: ["cheville", "pied", "hanches", "cou"] }),
  );
});
test("validation JSON, migration, fusion idempotente et rejet hostile", () => {
  let c = core(),
    s = c.sanitize({
      version: 1,
      favorites: ["cercles-chevilles", "inconnu"],
      history: [],
    });
  a.equal(s.version, 2);
  a.deepEqual(s.favorites, ["cercles-chevilles"]);
  a.throws(() => c.sanitize({ version: 99 }));
  a.throws(() => c.sanitize({ version: 2, history: "oops" }));
  a.throws(() =>
    c.sanitize({ version: 2, history: [{ id: "a", date: "nimportequoi" }] }),
  );
  s.history = [
    {
      id: "x",
      date: "2026-12-21",
      seconds: 120,
      exerciseIds: ["cercles-chevilles"],
      rating: 3,
      complete: true,
    },
  ];
  a.equal(c.merge(s, s).history.length, 1);
  a.equal(c.merge(s, { version: 2, history: [] }).history.length, 1);
  a.ok(
    !Object.hasOwn(
      c.sanitize(JSON.parse('{"version":2,"__proto__":{"polluted":true}}')),
      "__proto__",
    ),
  );
});
test("timeline : repos, côtés, séries et transitions", () => {
  let c = core(),
    e = c.byId["cercles-chevilles"],
    b = c.block(e, "débutant", "activation", 2);
  b.rest = 15;
  let t = c.timeline([b]);
  a.equal(t.filter((x) => x.kind === "effort").length, 4);
  a.deepEqual(
    t.filter((x) => x.kind === "effort").map((x) => [x.side, x.series]),
    [
      ["Gauche", 1],
      ["Droite", 1],
      ["Gauche", 2],
      ["Droite", 2],
    ],
  );
  a.equal(t.filter((x) => x.kind === "rest").length, 2);
});
test("dates calendaires impossibles et notes invalides rejetées ou normalisées", () => {
  let c = core();
  a.throws(() =>
    c.sanitize({
      version: 2,
      history: [{ id: "x", date: "2026-02-30", seconds: 120 }],
    }),
  );
  a.throws(() =>
    c.sanitize({
      version: 2,
      history: [{ id: "x", date: "2026-01-01", seconds: -1 }],
    }),
  );
});
test("sports et focus variés, trois phases dans l’ordre et aucun doublon", () => {
  let c = core(),
    n = 0;
  for (const sport of DATA.sports.map((s) => s.id))
    for (const f of RULES.focus) {
      let level = DATA.niveaux[n % 3],
        minutes = [5, 10, 15, 20, 30][n % 5],
        intention = Object.keys(RULES.intentions)[n % 7],
        equipment = n % 2 ? DATA.materiel.map((m) => m.id) : [];
      let r = c.generate(
        { level, sports: [sport], equipment },
        {
          minutes,
          focus: [f.id],
          intention,
          equipment: equipment.length > 0,
          seed: n++,
        },
      );
      a.ok(r.blocks.length > 0);
      a.equal(new Set(r.blocks.map((b) => b.exerciseId)).size, r.blocks.length);
      a.ok(r.seconds <= minutes * 66);
      let ps = r.blocks.map((b) =>
        ["activation", "principal", "retour_calme"].indexOf(b.phase),
      );
      a.deepEqual(ps, [...ps].sort());
      for (const b of r.blocks) {
        let e = c.byId[b.exerciseId];
        a.ok(e.sports.includes(sport));
        a.ok(DATA.niveaux.indexOf(e.niveau) <= DATA.niveaux.indexOf(level));
        a.ok(
          e.materiel.every((id) => id === "tapis" || equipment.includes(id)),
        );
      }
    }
  console.log("PROFILS SPORTS/FOCUS", n);
});
