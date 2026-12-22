"use strict";
function createCore(DATA, RULES) {
  const levels = DATA.niveaux,
    byId = Object.fromEntries(DATA.exercices.map((e) => [e.id, e])),
    phases = ["activation", "principal", "retour_calme"];
  const defaults = () => ({
    version: 2,
    updated: 0,
    lastBackup: 0,
    backupDismissed: 0,
    onboarded: false,
    profile: {
      sports: ["general"],
      equipment: [],
      level: "débutant",
      bands: { mini_bande: "légère", bande_longue: "légère" },
      dumbbell: 2,
    },
    settings: { theme: "auto", text: "normal", sound: false, vibration: false },
    favorites: [],
    history: [],
    routines: [],
    snapshots: [],
  });
  const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const ids = (v, allowed, max = 1000) =>
    Array.isArray(v)
      ? [
          ...new Set(
            v.filter((x) => typeof x === "string" && allowed.includes(x)),
          ),
        ].slice(0, max)
      : [];
  const num = (v, min, max, d) =>
    Number.isFinite(v) && v >= min && v <= max ? v : d;
  function sanitize(raw, lenient = false) {
    if (!isObj(raw))
      throw Error("Le fichier doit contenir un objet de données Routine.");
    if (raw.version !== undefined && ![1, 2].includes(raw.version))
      throw Error("Cette version de données n’est pas prise en charge.");
    const s = defaults(),
      p = isObj(raw.profile) ? raw.profile : {},
      t = isObj(raw.settings) ? raw.settings : {};
    s.updated = num(raw.updated, 0, 9e15, 0);
    s.lastBackup = num(raw.lastBackup, 0, 9e15, 0);
    s.backupDismissed = num(raw.backupDismissed, 0, 9e15, 0);
    s.onboarded = raw.onboarded === true;
    s.profile.sports = ids(
      p.sports,
      DATA.sports.map((x) => x.id),
      5,
    );
    if (!s.profile.sports.length) s.profile.sports = ["general"];
    s.profile.equipment = ids(
      p.equipment,
      DATA.materiel.map((x) => x.id).filter((x) => x !== "aucun"),
      18,
    );
    s.profile.level = levels.includes(p.level) ? p.level : "débutant";
    s.profile.dumbbell = num(p.dumbbell, 0.5, 100, 2);
    for (const key of ["mini_bande", "bande_longue"])
      s.profile.bands[key] = ["légère", "moyenne", "forte"].includes(
        p.bands?.[key],
      )
        ? p.bands[key]
        : "légère";
    s.settings = {
      theme: ["auto", "light", "dark"].includes(t.theme) ? t.theme : "auto",
      text: ["normal", "large", "larger"].includes(t.text) ? t.text : "normal",
      sound: t.sound === true,
      vibration: t.vibration === true,
    };
    s.favorites = ids(raw.favorites, Object.keys(byId));
    s.snapshots = Array.isArray(raw.snapshots)
      ? [
          ...new Set(
            raw.snapshots.filter(
              (x) => typeof x === "string" && x.length <= 120,
            ),
          ),
        ].slice(-500)
      : [];
    for (const key of ["history", "routines"])
      if (raw[key] !== undefined && !Array.isArray(raw[key]))
        throw Error("Format incorrect : " + key);
    if ((raw.history?.length || 0) > 10000 || (raw.routines?.length || 0) > 200)
      throw Error("Ce fichier contient trop de données.");
    const bad = Symbol();
    s.history = (raw.history || []).map((h) => {
      if (
        !isObj(h) ||
        typeof h.id !== "string" ||
        h.id.length > 120 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(h.date) ||
        !Number.isFinite(Date.parse(h.date + "T12:00:00Z")) ||
        new Date(h.date + "T12:00:00Z").toISOString().slice(0, 10) !== h.date ||
        num(h.seconds, 0, 86400, null) === null
      ) {
        if (lenient) return bad;
        throw Error("Une séance du fichier est invalide.");
      }
      return {
        id: h.id,
        date: h.date,
        seconds: h.seconds,
        exerciseIds: ids(h.exerciseIds, Object.keys(byId)),
        rating: num(h.rating, 1, 5, null),
        complete: h.complete === true,
        name: typeof h.name === "string" ? h.name.slice(0, 120) : "Ma routine",
      };
    });
    s.history = s.history.filter((h) => h !== bad);
    s.routines = (raw.routines || []).map((r) => {
      if (
        !isObj(r) ||
        typeof r.id !== "string" ||
        r.id.length > 120 ||
        typeof r.name !== "string" ||
        !r.name.trim() ||
        !Array.isArray(r.exerciseIds)
      ) {
        if (lenient) return bad;
        throw Error("Une routine personnelle est invalide.");
      }
      return {
        id: r.id,
        name: r.name.trim().slice(0, 80),
        exerciseIds: ids(r.exerciseIds, Object.keys(byId), 50),
      };
    });
    s.routines = s.routines.filter((r) => r !== bad);
    s.history = [...new Map(s.history.map((x) => [x.id, x])).values()];
    s.routines = [...new Map(s.routines.map((x) => [x.id, x])).values()];
    return s;
  }
  function merge(a, b) {
    a = sanitize(a);
    b = sanitize(b);
    const latest = b.updated > a.updated ? b : a;
    return sanitize({
      ...latest,
      onboarded: a.onboarded || b.onboarded,
      snapshots: [...new Set([...a.snapshots, ...b.snapshots])],
      favorites: [...new Set([...a.favorites, ...b.favorites])],
      history: [
        ...new Map([...a.history, ...b.history].map((x) => [x.id, x])).values(),
      ],
      routines: [
        ...new Map(
          [...(latest === a ? b.routines : a.routines), ...latest.routines].map(
            (x) => [x.id, x],
          ),
        ).values(),
      ],
    });
  }
  function block(e, level, phase, series) {
    const d = e.dosage[level] || e.dosage["débutant"];
    return {
      exerciseId: e.id,
      phase,
      series: series ?? d.series,
      repetitions: d.repetitions,
      duration: d.duree_s,
      rest: d.repos_s,
      unilateral: e.unilateral,
      workSeconds: d.duree_serie_s,
    };
  }
  function estimate(b) {
    return (
      b.series * b.workSeconds +
      b.rest * (b.series - 1) * (b.unilateral ? 2 : 1) +
      (b.unilateral ? 20 : 10) +
      10
    );
  }
  const available = (e, p, eq) =>
    levels.indexOf(e.niveau) <= levels.indexOf(p.level || "débutant") &&
    e.materiel.every(
      (id) => id === "tapis" || (eq && p.equipment?.includes(id)),
    ) &&
    (p.sports || ["general"]).some((s) => e.sports.includes(s));
  function generate(profile = {}, options = {}, history = []) {
    const minutes = [5, 10, 15, 20, 30].includes(+options.minutes)
        ? +options.minutes
        : 10,
      intention = RULES.intentions[options.intention]
        ? options.intention
        : "mobilite",
      focus = options.focus || [],
      seed = options.seed || 0;
    if (focus.length > 3) throw Error("Choisis trois focus maximum.");
    if (options.pain)
      return {
        blocks: [],
        seconds: 0,
        notes: [
          RULES.avertissement_sante,
          "Une douleur n’est pas un focus à entraîner. Arrête et demande un avis professionnel.",
        ],
      };
    const level = levels.includes(profile.level) ? profile.level : "débutant",
      limit = RULES.durees.find((x) => x.minutes === minutes),
      ratio = RULES.repartition_par_intention[intention],
      target = minutes * 60,
      max = target * 1.1;
    let zoneFocus = focus.flatMap(
      (id) => RULES.focus.find((f) => f.id === id)?.zones || [],
    );
    if (zoneFocus.includes("corps entier")) zoneFocus = [];
    if (!zoneFocus.length && !focus.includes("corps-entier"))
      zoneFocus = [
        ...new Set(
          (profile.sports || ["general"]).flatMap(
            (s) => RULES.sports[s]?.zones_prioritaires || [],
          ),
        ),
      ];
    const dedicated = focus.length === 1 && !focus.includes("corps-entier"),
      zoneMax = dedicated ? 5 : 2;
    const recent = new Set(
      history
        .filter(
          (h) => Date.now() - Date.parse(h.date + "T12:00:00") < 2 * 86400000,
        )
        .flatMap((h) => h.exerciseIds),
    );
    const ready = new Set(
      RULES.routines
        .filter((r) => r.focus.some((z) => zoneFocus.includes(z)))
        .flatMap((r) => r.blocs.map((b) => b.exercice_id)),
    );
    let pool = DATA.exercices.filter((e) =>
      available(e, { ...profile, level }, options.equipment !== false),
    );
    pool = pool.filter(
      (e) =>
        !(
          (intention === "avant_effort" &&
            ["étirement", "automassage"].includes(e.type)) ||
          (intention === "reveil" &&
            ["pliométrie", "automassage"].includes(e.type)) ||
          (["apres_effort", "detente", "mobilite", "reveil"].includes(
            intention,
          ) &&
            e.intensite === "élevée") ||
          (intention === "prevention" &&
            focus.includes("mollet-achille") &&
            e.type === "pliométrie")
        ),
    );
    const score = (e) =>
      (zoneFocus.includes(e.zones[0])
        ? 5
        : e.zones.some((z) => zoneFocus.includes(z))
          ? 3
          : 0) +
      ((profile.sports || []).some((s) => e.sports.includes(s)) ? 2 : 0) +
      (ready.has(e.id) ? 1 : 0) -
      (recent.has(e.id) ? 2 : 0);
    let best = { blocks: [], seconds: 0 },
      bestScore = -Infinity;
    for (let attempt = 0; attempt < 28; attempt++) {
      let randState = ((seed + 1) * 7919 + attempt * 15485863) >>> 0;
      const rand = () => {
        randState = (Math.imul(randState, 1664525) + 1013904223) >>> 0;
        return randState / 4294967296;
      };
      let blocks = [],
        seconds = 0;
      function safe(e) {
        const es = blocks.map((b) => byId[b.exerciseId]);
        if (es.some((x) => x.id === e.id)) return false;
        if (es.filter((x) => x.zones[0] === e.zones[0]).length >= zoneMax)
          return false;
        if (
          e.intensite === "élevée" &&
          es.some((x) => x.intensite === "élevée" && x.zones[0] === e.zones[0])
        )
          return false;
        if (
          e.type === "pliométrie" &&
          (es.filter((x) => x.type === "pliométrie").length >=
            (minutes <= 15 ? 1 : 3) ||
            es.some(
              (x) =>
                x.intensite === "élevée" &&
                ["quadriceps", "mollet", "fessiers"].includes(x.zones[0]),
            ))
        )
          return false;
        if (
          e.type === "automassage" &&
          es.filter((x) => x.type === "automassage").length >= 5
        )
          return false;
        if (
          minutes <= 15 &&
          e.type === "renforcement" &&
          e.zones.includes("épaules") &&
          es.filter(
            (x) => x.type === "renforcement" && x.zones.includes("épaules"),
          ).length >= 2
        )
          return false;
        if (
          e.zones[0] === "quadriceps" &&
          e.type === "renforcement" &&
          es.filter((x) =>
            ["fessiers", "ischios", "thorax/dos", "bas du dos"].includes(
              x.zones[0],
            ),
          ).length <= es.filter((x) => x.zones[0] === "quadriceps").length
        )
          return false;
        if (
          /^(pompes|pectoraux)/.test(e.id) &&
          !es.some((x) => /rowing|retraction|face-pull|ecartement/.test(x.id))
        )
          return false;
        return true;
      }
      function candidates(phase) {
        return pool
          .filter(
            (e) =>
              safe(e) &&
              (phase === "principal"
                ? RULES.intentions[intention].types_principal.includes(e.type)
                : e.phases.includes(phase)),
          )
          .map((e) => ({ e, s: score(e) + rand() * 5 }))
          .sort((a, b) => b.s - a.s);
      }
      for (const phase of phases) {
        if (ratio[phase] === 0) continue;
        const phaseTarget = target * ratio[phase];
        let phaseTime = 0,
          count = 0;
        const countMax = limit.phases[phase][1];
        for (;;) {
          let chosen = null;
          for (const { e } of candidates(phase)) {
            const b = block(
              e,
              level,
              phase,
              phase === "principal"
                ? Math.min(e.dosage[level].series, limit.series_max)
                : 1,
            );
            while (
              b.series > 1 &&
              (estimate(b) > phaseTarget - phaseTime + 25 ||
                seconds + estimate(b) > max)
            )
              b.series--;
            if (
              seconds + estimate(b) <= max &&
              (!count || phaseTime + estimate(b) <= phaseTarget + 40)
            ) {
              chosen = b;
              break;
            }
          }
          if (
            !chosen ||
            count >= countMax ||
            blocks.length >= limit.exercices_total[1]
          )
            break;
          blocks.push(chosen);
          seconds += estimate(chosen);
          phaseTime += estimate(chosen);
          count++;
          if (phaseTime >= phaseTarget) break;
        }
      }
      // Fill unused budget without ever stretching a coach-prescribed work interval.
      while (seconds < target * 0.85) {
        let added = false;
        for (const b of blocks.filter((x) => x.phase === "principal")) {
          let cap = Math.min(
            byId[b.exerciseId].dosage[level].series,
            limit.series_max,
          );
          if (b.series < cap) {
            let n = { ...b, series: b.series + 1 },
              delta = estimate(n) - estimate(b);
            if (seconds + delta <= max) {
              b.series++;
              seconds += delta;
              added = true;
              break;
            }
          }
        }
        if (added) continue;
        for (const phase of ["principal", "retour_calme", "activation"]) {
          if (!ratio[phase]) continue;
          for (const { e } of candidates(phase)) {
            const b = block(e, level, phase, 1);
            if (
              seconds + estimate(b) <= max &&
              blocks.length < limit.exercices_total[1]
            ) {
              blocks.push(b);
              seconds += estimate(b);
              added = true;
              break;
            }
          }
          if (added) break;
        }
        if (!added) break;
      }
      const posture = {
        debout: 0,
        accroupi: 1,
        suspendu: 1,
        a_genoux: 2,
        quatre_pattes: 2,
        assis: 3,
        planche: 4,
        allonge_dos: 4,
        allonge_cote: 4,
        allonge_ventre: 4,
      };
      blocks.sort(
        (a, b) =>
          phases.indexOf(a.phase) - phases.indexOf(b.phase) ||
          (byId[b.exerciseId].type === "pliométrie") -
            (byId[a.exerciseId].type === "pliométrie") ||
          (posture[byId[a.exerciseId].pose.posture_base] ?? 4) -
            (posture[byId[b.exerciseId].pose.posture_base] ?? 4),
      );
      const quality =
        (seconds >= target * 0.85 ? 10000 : 0) -
        Math.abs(target - seconds) +
        blocks.reduce((s, b) => s + score(byId[b.exerciseId]), 0) * 2 +
        (blocks.some((b) => b.phase === "retour_calme") ? 15 : 0);
      if (quality > bestScore) {
        best = { blocks, seconds };
        bestScore = quality;
      }
    }
    const notes = [];
    if (best.seconds < target * 0.85)
      notes.push(
        "Proposition plus courte : pas assez d’exercices compatibles. Essaie un autre focus ou une durée plus courte.",
      );
    if (
      !best.blocks.some((b) => b.phase === "retour_calme") &&
      intention !== "avant_effort"
    )
      notes.push(
        "Pas de retour au calme compatible dans ce budget. Prends un moment pour redescendre à ton rythme.",
      );
    if (["force", "prevention"].includes(intention))
      notes.push(
        "Garde 48 h entre deux séances intenses sur les mêmes muscles. Évite une force exigeante la veille d’une séance clé.",
      );
    return { ...best, notes };
  }
  function timeline(blocks) {
    let items = [];
    blocks.forEach((b, index) => {
      items.push({ kind: "prepare", seconds: 10, index });
      for (let series = 1; series <= b.series; series++) {
        for (const side of b.unilateral ? ["Gauche", "Droite"] : ["Ensemble"]) {
          items.push({
            kind: "effort",
            seconds:
              b.duration || Math.round(b.workSeconds / (b.unilateral ? 2 : 1)),
            repetitions: b.repetitions,
            side,
            series,
            index,
          });
          if (series < b.series && b.rest)
            items.push({ kind: "rest", seconds: b.rest, index, side, series });
          if (b.unilateral && series === 1 && side === "Gauche")
            items.push({ kind: "switch", seconds: 10, index });
        }
      }
      items.push({ kind: "transition", seconds: 10, index });
    });
    return items;
  }
  return {
    defaults,
    sanitize,
    merge,
    block,
    estimate,
    generate,
    available,
    timeline,
    byId,
  };
}
if (typeof module !== "undefined") module.exports = { createCore };
