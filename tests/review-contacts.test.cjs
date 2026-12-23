"use strict";
const { test } = require("node:test");
const a = require("node:assert/strict");
const D = require("../coach/exercices.json");
const { poseFrames } = require("../poses.js");
// Revenir au repère géométrique initial uniquement dans ce test : les seuils
// de contact (rayon 7, sol 275) restent strictement ceux de la revue originale.
// groundY est une métadonnée de ce repère, pas une coordonnée SVG projetée.
function originalFrame(f) {
  const { s, cx } = f.scene;
  a.ok(Number.isFinite(s) && s > 0 && Number.isFinite(cx), "projection de scène valide");
  const point = ([x, y]) => [(x - 200) / s + cx, (y - 256) / s + 275];
  return {
    ...f,
    points: f.points.map(point),
    ...(f.anchors ? { anchors: Object.fromEntries(Object.entries(f.anchors).map(([k, p]) => [k, point(p)])) } : {}),
    props: f.props.map((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [
      k,
      ["x", "x1", "x2"].includes(k) ? (v - 200) / s + cx
        : ["y", "y1", "y2"].includes(k) ? (v - 256) / s + 275
          : ["w", "r"].includes(k) ? v / s : v,
    ]))),
  };
}
const frames = (id) => poseFrames(D.exercices.find((e) => e.id === id)).map(originalFrame);
const prop = (f, type) => f.props.find((p) => p.type === type);
const near = (x, y, n = 2, msg = "contact") =>
  a.ok(Math.abs(x - y) <= n, `${msg}: ${x} / ${y}`);
const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
// Joints en appui : le trait a un rayon de 7, la ligne de sol est y=275.
const ground = (f) => f.groundY ?? Math.max(...f.points.map((p) => p[1])) + 7;
const lineY = (p, q, x) => p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]);
function samples(id) {
  const fr = frames(id),
    out = [...fr];
  for (let i = 0; i < fr.length - 1; i++)
    for (const t of [0.25, 0.5, 0.75]) {
      const f = fr[i],
        g = fr[i + 1];
      out.push({
        ...f,
        points: f.points.map((p, j) =>
          p.map((v, k) => v + (g.points[j][k] - v) * t),
        ),
        props: f.props.map((p, j) =>
          Object.fromEntries(
            Object.entries(p).map(([k, v]) => [
              k,
              typeof v === "number" ? v + (g.props[j][k] - v) * t : v,
            ]),
          ),
        ),
      });
    }
  return out;
}
test("Nordic : genoux et chevilles fixes au sol, bascule alignée et retenue visible", () => {
  const fr = frames("nordic-hamstring-assiste");
  a.equal(fr.length, 3, "départ, bascule, réception");
  const ref = fr[0];
  for (const f of samples("nordic-hamstring-assiste")) {
    const p = f.points,
      ret = prop(f, "cale-chevilles");
    a.ok(ret, "retenue visible");
    for (const k of [8, 12, 9, 13]) {
      near(p[k][1] + 7, ground(f));
      a.ok(distance(p[k], ref.points[k]) < 1, "appui immobile");
    }
    a.ok(
      distance([ret.x, ret.y], p[9]) < 16,
      "retenue au niveau des chevilles",
    );
    const u = [p[3][0] - p[8][0], p[3][1] - p[8][1]],
      v = [p[2][0] - p[3][0], p[2][1] - p[3][1]];
    near(u[0] * v[1] - u[1] * v[0], 0, 0.01, "genou bassin épaule alignés");
  }
  a.ok(fr[1].points[3][0] < ref.points[3][0] - 20, "bascule visible");
  a.ok(fr[1].points[5][1] < ground(fr[1]) - 20, "mains libres pendant bascule");
  near(fr[2].points[5][1] + 7, ground(fr[2]), 2, "réception mains");
});
test("Rouleaux : sol et contact réel avec la zone nommée dans les poses et interpolations", () => {
  for (const id of [
    "rouleau-fessiers",
    "rouleau-quadriceps",
    "rouleau-haut-du-dos",
    "rouleau-grand-dorsal",
  ])
    for (const f of samples(id)) {
      const p = f.points,
        r = prop(f, "rouleau");
      a.ok(r, id + " rouleau");
      const y =
        id === "rouleau-fessiers"
          ? p[3][1]
          : id === "rouleau-quadriceps"
            ? lineY(p[3], p[8], r.x)
            : lineY(p[2], p[3], r.x);
      near(r.y - 8, y + 7, 2, id + " contact corps");
      near(r.y + 6, ground(f), 2, id + " rouleau au sol");
      if (id === "rouleau-fessiers") {
        near(r.x, p[3][0], 2);
        a.ok(distance(p[9], p[12]) < 2, "cheville croisée sur genou opposé");
        near(p[14][1] + 7, ground(f));
      }
      if (id === "rouleau-haut-du-dos" || id === "rouleau-grand-dorsal")
        a.ok(p[2][1] > ground(f) - 40, "corps allongé près du sol");
    }
});
test("Couch stretch et bulgare : supports fixes et contacts conservés pendant animation", () => {
  for (const id of ["couch-stretch", "squat-bulgare"]) {
    const type = id === "couch-stretch" ? "mur" : "banc",
      ref = prop(frames(id)[0], type);
    a.ok(ref, id + " support");
    for (const f of samples(id)) {
      const p = f.points,
        s = prop(f, type);
      a.deepEqual(s, ref, "support immobile");
      near(p[10][1] + 7, ground(f), 2, "pied avant au sol");
      if (type === "mur") {
        near(p[12][1] + 7, ground(f), 2, "genou arrière au sol");
        near(p[14][0] + 7, s.x, 2, "pied au mur");
        a.ok(p[13][1] < p[12][1] - 30, "tibia relevé");
      } else {
        near(p[14][1] + 7, s.y, 2, "pied arrière sur assise");
        a.ok(p[14][0] >= s.x && p[14][0] <= s.x + s.w, "pied sur support");
      }
    }
  }
});
test("Grimpeurs : genou sous le buste dans la pose centrale puis alternance et mains au sol", () => {
  const fr = frames("mountain-climbers");
  a.equal(fr.length, 3);
  for (const f of samples("mountain-climbers"))
    for (const k of [5, 7])
      near(f.points[k][1] + 7, ground(f), 2, "mains en appui");
  for (const [i, k, other] of [
    [1, 8, 12],
    [2, 12, 8],
  ]) {
    const p = fr[i].points;
    a.ok(p[k][0] > p[2][0] && p[k][0] < p[3][0], "genou sous buste");
    a.ok(
      p[k][1] - lineY(p[2], p[3], p[k][0]) > 25,
      "flexion nettement visible",
    );
    a.ok(p[other][0] > p[3][0] + 25, "autre jambe allongée");
  }
});
test("Rowing : main et genou sur banc fixe, haltère lié à main mobile", () => {
  const fr = frames("rowing-haltere-un-bras"),
    ref = prop(fr[0], "banc");
  a.ok(ref, "banc visible");
  for (const f of samples("rowing-haltere-un-bras")) {
    const p = f.points,
      b = prop(f, "banc"),
      h = prop(f, "haltere");
    a.deepEqual(b, ref);
    for (const k of [7, 12]) {
      near(p[k][1] + 7, b.y, 2, "appui sur banc");
      a.ok(p[k][0] >= b.x && p[k][0] <= b.x + b.w);
    }
    a.ok(distance([h.x, h.y], p[5]) < 1, "haltère dans main");
    near(p[10][1] + 7, ground(f), 2, "pied au sol");
  }
  a.ok(
    fr[1].points[5][1] < fr[0].points[5][1] - 25,
    "tirage de la main mobile",
  );
});
