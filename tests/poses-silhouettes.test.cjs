// Spec UX (revue B1) : silhouettes justes, en vue correcte, différenciées,
// avec accessoires. Contrats imposés : scène 400×300 à échelle commune, mode face
// (épaules ±20°, hanches ±12°), corde à sauter debout sur la pointe des
// pieds, chien tête en bas en V inversé, planche latérale appui avant-bras +
// autre bras levé, dead bug lisible, accessoires tapis/bande/kettlebell/
// ballon. Le rendu CSS/app est côté parent ; poses.js ne fournit que la
// géométrie (points projetés + props).
"use strict";
const { test } = require("node:test");
const a = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const D = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "coach", "exercices.json"), "utf8"),
);
const P = require("../poses.js");
const byId = Object.fromEntries(D.exercices.map((e) => [e.id, e]));
const framesOf = (id) => P.poseFrames(byId[id]);
const f0 = (id) => framesOf(id)[0];

// Index des joints dans la chaîne de 17 points :
// 0 tête, 1 nuque, 2 épaule, 3 hanche, 4/5 coudeG/mainG, 6/7 coudeD/mainD,
// 8-11 genouG/chevilleG/piedG/orteilG, 12-15 genouD/chevilleD/piedD/orteilD,
// 16 queue (point d'équilibre).
const J = {
  tete: 0, nuque: 1, epaule: 2, hanche: 3,
  coudeG: 4, mainG: 5, coudeD: 6, mainD: 7,
  genouG: 8, chevilleG: 9, piedG: 10, orteilG: 11,
  genouD: 12, chevilleD: 13, piedD: 14, orteilD: 15, queue: 16,
};
const pt = (f, i) => f.points[i];
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
// Angle par rapport à la verticale downward (0° = vers le bas, y croît vers le bas).
const angleDown = (from, to) =>
  (Math.atan2(to[0] - from[0], to[1] - from[1]) * 180) / Math.PI;
// Signature visuelle d'une frame (points arrondis + types d'accessoires).
const sig = (f) =>
  JSON.stringify([
    f.points.map((p) => p.map((n) => Math.round(n * 10) / 10)),
    (f.props || []).map((p) => p.type).sort(),
  ]);
const heightOf = (f) =>
  Math.max(...f.points.map((p) => p[1])) - Math.min(...f.points.map((p) => p[1]));
const propsOf = (f) => f.props || [];
const prop = (f, type) => propsOf(f).find((p) => p.type === type);

test("contrat global : 134 poses, 17 points, bornes, animation, props valides", () => {
  a.equal(D.exercices.length, 134);
  for (const e of D.exercices) {
    a.ok(P.families[e.id], "famille pour " + e.id);
    const fr = P.poseFrames(e);
    a.ok(fr.length >= 2, e.id + " : au moins 2 frames");
    for (const f of fr) {
      a.equal(f.points.length, 17, e.id + " : 17 points");
      a.ok(f.points.flat().every(Number.isFinite), e.id + " : points finis");
      a.ok(
        f.points.every(
          ([x, y]) => x >= -10 && x <= 410 && y >= 0 && y <= 300,
        ),
        e.id + " : points dans le cadre",
      );
      a.ok(Array.isArray(f.props), e.id + " : props = tableau");
      for (const p of f.props) {
        a.ok(
          ["tapis", "bande", "kettlebell", "ballon", "haltere", "coussin", "step", "baton", "rouleau", "yeux-fermes", "mur", "banc", "cale-chevilles"].includes(p.type),
          e.id + " : type d'accessoire inconnu " + p.type,
        );
        for (const [k, v] of Object.entries(p)) {
          if (k === "type") continue;
          a.ok(Number.isFinite(v), e.id + " : " + p.type + "." + k + " fini");
          if (k.startsWith("x"))
            a.ok(v >= 0 && v <= 400, e.id + " : " + p.type + "." + k + " en x");
          if (k.startsWith("y") || k === "r")
            a.ok(v >= 0 && v <= 300, e.id + " : " + p.type + "." + k + " en y");
        }
        if (p.type === "tapis") a.ok(p.x2 > p.x1 && p.y2 > p.y1, e.id + " : tapis orienté");
        if (p.type === "bande")
          a.ok(dist([p.x1, p.y1], [p.x2, p.y2]) >= 8, e.id + " : bande non nulle");
      }
    }
    const STATIQUES = [
      "planche-ventrale", "planche-laterale", "chaise-contre-mur",
      "position-creuse", "equilibre-yeux-fermes", "suspension-barre",
      "jambes-au-mur", "isometrie-cou-main", "planche-swiss-ball",
    ];
    if (!STATIQUES.includes(e.id))
      a.ok(
        fr.some((f) => JSON.stringify(f.points) !== JSON.stringify(fr[0].points)),
        e.id + " : au moins une frame animée différente",
      );
  }
});

test("scène 400×300 : les figures debout restent lisibles (hauteur de 170 à 196)", () => {
  // La nouvelle scène réserve 196 unités à l'enveloppe corporelle et garde
  // une seule échelle pour toutes les positions, plutôt qu'un zoom par frame.
  for (const id of [
    "marche-de-la-valise", "squat-poids-du-corps", "corde-a-sauter",
    "etirement-triceps", "pectoraux-encadrement-porte",
  ]) {
    const h = heightOf(f0(id));
    a.ok(h >= 170 && h <= 196, id + " : hauteur frame0 = " + h.toFixed(1) + " (attendu 170–196)");
  }
});

test("mode face debout : épaules ±20°, hanches ±12° (miroir, pas de profil)", () => {
  const EP = 20, HANC = 12, TOL = 3.5;
  for (const id of [
    "marche-de-la-valise", "jumping-jacks", "etirement-triceps",
    "pectoraux-encadrement-porte", "glissements-au-mur",
  ]) {
    const e = byId[id];
    a.equal(e.pose.vue, "face", id + " : doit être en vue face");
    const f = f0(id);
    // Jambes : cuisses écartées de ±12° de chaque côté de la verticale.
    for (const [genou, signe] of [[J.genouG, -1], [J.genouD, 1]]) {
      const ang = angleDown(signe === -1 ? f.anchors.hipL : f.anchors.hipR, pt(f, genou));
      a.ok(
        Math.abs(Math.abs(ang) - HANC) <= TOL,
        id + " : hanche " + ang.toFixed(1) + "° (attendu ±" + HANC + "°)",
      );
      a.ok(Math.sign(ang) === signe || Math.abs(ang) < 0.5, id + " : hanche mirroir");
    }
    // Bras : hauts du bras écartés de ±20° (sauf s'ils sont volontairement
    // redesignés par la famille — ici on vérifie la stance de base).
    const brasOuver = ["etirement-triceps", "pectoraux-encadrement-porte", "glissements-au-mur"];
    if (!brasOuver.includes(id)) {
      for (const [coude, signe] of [[J.coudeG, -1], [J.coudeD, 1]]) {
        const ang = angleDown(signe === -1 ? f.anchors.shoulderL : f.anchors.shoulderR, pt(f, coude));
        a.ok(
          Math.abs(Math.abs(ang) - EP) <= TOL,
          id + " : épaule " + ang.toFixed(1) + "° (attendu ±" + EP + "°)",
        );
        a.ok(Math.sign(ang) === signe || Math.abs(ang) < 0.5, id + " : épaule mirroir");
      }
    }
  }
  // Garde-fou : un exercice de profil ne change pas de stance.
  const sq = f0("squat-poids-du-corps");
  const angSq = angleDown(pt(sq, J.hanche), pt(sq, J.genouG));
  a.ok(Math.abs(angSq) < 10, "squat-poids-du-corps : reste en stance profil (±6°)");
});

test("corde à sauter : debout, jambes tendues, pointes de pieds au sol", () => {
  const f = f0("corde-a-sauter");
  // Debout : hanches hautes, cuisses quasi verticales (pas d'accroupissement).
  for (const genou of [J.genouG, J.genouD]) {
    const ang = angleDown(pt(f, J.hanche), pt(f, genou));
    a.ok(Math.abs(ang) <= 25, "corde : cuisse à " + ang.toFixed(1) + "° (debout, pas accroupi)");
  }
  a.ok(
    pt(f, J.hanche)[1] < pt(f, J.chevilleG)[1],
    "corde : hanches au-dessus des chevilles",
  );
  // Pointes : le pied descend sous la cheville (orteils-appui).
  for (const [pied, cheville] of [[J.piedG, J.chevilleG], [J.piedD, J.chevilleD]]) {
    a.ok(
      pt(f, pied)[1] >= pt(f, cheville)[1] + 8,
      "corde : pied " + (pt(f, pied)[1] - pt(f, cheville)[1]).toFixed(1) + "px sous la cheville (pointe)",
    );
  }
});

test("chien tête en bas : V inversé (hanches sommet, mains et pieds au sol)", () => {
  const f = f0("chien-tete-en-bas");
  const hanche = pt(f, J.hanche);
  a.ok(
    hanche[1] <= Math.min(...f.points.map((p) => p[1])) + 0.5,
    "chien : la hanche est le point le plus haut (V inversé)",
  );
  a.ok(
    pt(f, J.epaule)[1] > hanche[1] + 25,
    "chien : l'épaule descend sous la hanche (bras tendus vers le sol)",
  );
  a.ok(
    Math.abs(pt(f, J.mainG)[1] - pt(f, J.mainD)[1]) < 12 &&
      Math.abs(pt(f, J.orteilG)[1] - pt(f, J.orteilD)[1]) < 12,
    "chien : mains et pieds approximativement de niveau",
  );
});

test("planche latérale : appui avant-bras, autre bras levé vers le plafond", () => {
  const f = f0("planche-laterale");
  const ep = pt(f, J.epaule), hanche = pt(f, J.hanche);
  // A straight support line slopes from forearm to foot. Horizontal would
  // suspend the foot now that the rendered contours determine the contacts.
  const ankle = pt(f, J.chevilleG), s=f.scene.s;
  a.ok(Math.abs((hanche[0]-ep[0])*(ankle[1]-ep[1])-(hanche[1]-ep[1])*(ankle[0]-ep[0]))<.01,
    'planche latérale : épaule, hanche et cheville alignées');
  // Side 0 = avant-bras d'appui : coude sous l'épaule, avant-bras horizontal au sol.
  const coude0 = pt(f, J.coudeG), main0 = pt(f, J.mainG);
  a.ok(
    coude0[1] >= ep[1] + 20,
    "planche latérale : coude d'appui sous l'épaule (+" +
      (coude0[1] - ep[1]).toFixed(1) + "px)",
  );
  a.ok(
    Math.abs(main0[1] - coude0[1]) <= 12,
    "planche latérale : avant-bras d'appui horizontal au sol",
  );
  a.ok(
    main0[1] >= hanche[1] + 20*s,
    "planche latérale : main d'appui sous la ligne du corps",
  );
  // Side 1 = bras levé vers le plafond.
  const main1 = pt(f, J.mainD);
  a.ok(
    ep[1] - main1[1] >= 40,
    "planche latérale : autre bras levé (+" + (ep[1] - main1[1]).toFixed(1) + "px au-dessus de l'épaule)",
  );
});

test("dead bug lisible : bras vers le plafond, jambes en tabletop, Shin horizontal", () => {
  const f = f0("dead-bug");
  const sh = pt(f, J.epaule), hanche = pt(f, J.hanche);
  for (const main of [J.mainG, J.mainD]) {
    a.ok(
      pt(f, main)[1] < sh[1] - 35,
      "dead bug : main " + (sh[1] - pt(f, main)[1]).toFixed(1) + "px au-dessus de l'épaule (bras vers le plafond)",
    );
  }
  for (const [genou, cheville] of [[J.genouG, J.chevilleG], [J.genouD, J.chevilleD]]) {
    a.ok(
      pt(f, genou)[1] < hanche[1] - 25,
      "dead bug : genou " + (hanche[1] - pt(f, genou)[1]).toFixed(1) + "px au-dessus de la hanche (tabletop)",
    );
    a.ok(
      Math.abs(pt(f, cheville)[1] - pt(f, genou)[1]) <= 15,
      "dead bug : tibia horizontal (écart y genou/cheville = " +
        Math.abs(pt(f, cheville)[1] - pt(f, genou)[1]).toFixed(1) + ")",
    );
  }
});

test("accessoires attendus : kettlebell, ballon, tapis, bande", () => {
  // Kettlebell porté à les deux mains (squat goblet, swing).
  for (const id of ["squat-goblet", "swing-kettlebell"]) {
    for (const f of framesOf(id)) {
      const kb = prop(f, "kettlebell");
      a.ok(kb, id + " : kettlebell présent dans chaque frame");
      const milieuMains = [
        (pt(f, J.mainG)[0] + pt(f, J.mainD)[0]) / 2,
        (pt(f, J.mainG)[1] + pt(f, J.mainD)[1]) / 2,
      ];
      a.ok(
        dist([kb.x, kb.y], milieuMains) <= 14,
        id + " : kettlebell entre les mains",
      );
    }
  }
  // Ballon (Swiss ball) sous le point de soutien.
  const ballonChecks = {
    "planche-swiss-ball": [J.mainG, J.mainD],
    "curl-ischios-swiss-ball": [J.chevilleG, J.chevilleD],
    "pont-fessier-swiss-ball": [J.chevilleG, J.chevilleD],
  };
  for (const [id, joints] of Object.entries(ballonChecks)) {
    const f = f0(id);
    const b = prop(f, "ballon");
    a.ok(b, id + " : ballon présent");
    const support = [
      (pt(f, joints[0])[0] + pt(f, joints[1])[0]) / 2,
      (pt(f, joints[0])[1] + pt(f, joints[1])[1]) / 2,
    ];
    a.ok(
      b.y >= support[1] - 4,
      id + " : ballon sous le point de soutien (y " + b.y.toFixed(1) + " ≥ " + support[1].toFixed(1) + ")",
    );
  }
  // Tapis : rectangle au sol sous la figure.
  for (const id of ["dead-bug", "chien-tete-en-bas", "pompe-scapulaire"]) {
    const f = f0(id);
    const t = prop(f, "tapis");
    a.ok(t, id + " : tapis présent");
    a.ok(Math.abs(t.y2-256)<.01 && Math.abs(t.y1-(256-7*f.scene.s))<.01, id + ' : tapis de 7 unités posé sur le sol');
    a.ok(t.x2 - t.x1 >= 60, id + " : tapis assez large");
  }
  // Bande : entre les mains (tirages) ou entre les chevilles (déplacements latéraux).
  const fp = f0("face-pull-elastique");
  const band = prop(fp, "bande");
  a.ok(band, "face-pull : bande présente");
  a.ok(
    dist([band.x1, band.y1], pt(fp, J.mainG)) <= 12 &&
      dist([band.x2, band.y2], pt(fp, J.mainD)) <= 12,
    "face-pull : bande entre les deux mains",
  );
  const mm = f0("marche-du-monstre");
  const band2 = prop(mm, "bande");
  a.ok(band2, "marche-du-monstre : bande présente");
  a.ok(
    dist([band2.x1, band2.y1], pt(mm, J.chevilleG)) <= 12 &&
      dist([band2.x2, band2.y2], pt(mm, J.chevilleD)) <= 12,
    "marche-du-monstre : bande entre les chevilles",
  );
});

test("différenciation : les 5 cartes citées de la revue sont distinctes + gap global", () => {
  const cites = [
    "squat-goblet", "swing-kettlebell", "jumping-jacks",
    "face-pull-elastique", "fente-laterale",
  ];
  const sigs = cites.map((id) => sig(f0(id)));
  a.equal(new Set(sigs).size, 5, "les 5 exercices cités ont 5 silhouettes distinctes");
  // Gap global : bien plus de 63 signatures distinctes (baseline avant correction).
  const all = new Set(D.exercices.map((e) => sig(f0(e.id))));
  a.ok(all.size >= 70, "signatures frame0 distinctes = " + all.size + " (≥ 70, baseline 63)");
});

test("marche de la valise ≠ jumping jacks (debout face identique avant correctif)", () => {
  a.notEqual(
    sig(f0("marche-de-la-valise")),
    sig(f0("jumping-jacks")),
    "valise et jumping jacks doivent différer (stance/portage)",
  );
});