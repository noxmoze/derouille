const { test } = require("node:test"),
  a = require("node:assert/strict"),
  fs = require("node:fs");
const D = JSON.parse(
  fs.readFileSync("coach/exercices.json"),
);
let P;
try {
  P = require("../poses.js");
} catch {}
test("134 poses articulées explicites et finies", () => {
  a.ok(P, "poses.js disponible");
  for (const e of D.exercices) {
    a.ok(P.families[e.id], e.id);
    let frames = P.poseFrames(e);
    a.ok(frames.length >= 2, e.id);
    for (const f of frames) {
      a.equal(f.points.length, 17);
      a.ok(f.points.flat().every(Number.isFinite));
      a.ok(
        f.points.every(([x, y]) => x >= -10 && x <= 410 && y >= 0 && y <= 300),
        e.id + JSON.stringify(f.points),
      );
    }
    if (
      ![
        "planche-ventrale",
        "planche-laterale",
        "chaise-contre-mur",
        "position-creuse",
        "equilibre-yeux-fermes",
        "suspension-barre",
        "jambes-au-mur",
        "isometrie-cou-main",
        "planche-swiss-ball",
      ].includes(e.id)
    )
      a.ok(
        frames.some(
          (f) => JSON.stringify(f.points) !== JSON.stringify(frames[0].points),
        ),
        e.id,
      );
  }
});
