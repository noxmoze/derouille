const { chromium } = require("playwright");
const a = require("assert/strict"),
  path = require("path");
(async () => {
  let b = await chromium.launch(),
    ctx = await b.newContext({ offline: true }),
    p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("file://" + path.resolve("Routine.html"));
  await p.getByRole("button", { name: "Course à pied", exact: true }).click();
  await p.getByRole("button", { name: /^Continuer/ }).click();
  await p.getByRole("button", { name: "Haltères", exact: true }).click();
  await p
    .getByRole("button", {
      name: "Mini-bande élastique (boucle courte)",
      exact: true,
    })
    .click();
  await p.getByLabel("Poids d’un haltère en kg").fill("7.5");
  await p
    .getByLabel("Résistance — Mini-bande élastique (boucle courte)")
    .selectOption("moyenne");
  await p.getByRole("button", { name: /^Continuer/ }).click();
  await p.getByRole("button", { name: "intermédiaire", exact: true }).click();
  await p.getByRole("button", { name: /C’est parti/ }).click();
  let state = await p.evaluate(() => RoutineApp.state);
  a.deepEqual(state.profile.sports, ["course"]);
  a.equal(state.profile.dumbbell, 7.5);
  a.equal(state.profile.bands.mini_bande, "moyenne");
  a.equal(state.profile.level, "intermédiaire");
  await p.reload();
  a.equal(
    await p.getByRole("button", { name: "Plus tard", exact: true }).count(),
    0,
  );
  // Pause and resume: actual monotonic time and immediate preparation screen.
  await p
    .getByRole("button", { name: "Commencer ma routine", exact: true })
    .click();
  a.equal(
    await p.getByText("On se prépare", { exact: true }).isVisible(),
    true,
  );
  await p.waitForTimeout(1200);
  let before = await p.locator("#sessionDigits").textContent();
  await p.getByRole("button", { name: "Pause", exact: true }).click();
  await p.waitForTimeout(1200);
  a.equal(await p.locator("#sessionDigits").textContent(), before);
  await p.getByRole("button", { name: "Reprendre", exact: true }).click();
  await p.waitForTimeout(1200);
  a.notEqual(await p.locator("#sessionDigits").textContent(), before);
  await p.getByRole("button", { name: "Quitter la séance" }).click();
  await p.getByRole("button", { name: "Arrêter sans enregistrer" }).click();
  a.equal(await p.evaluate(() => RoutineApp.state.history.length), 0);
  // Coach routines remain original. Inspect every ready-made routine with a compatible test profile.
  await p.evaluate(() => {
    let s = RoutineApp.state;
    s.profile.level = "avancé";
    s.profile.sports = RoutineApp.data.sports.map((s) => s.id);
    s.profile.equipment = RoutineApp.data.materiel.map((m) => m.id);
    localStorage.setItem("routine:v2", JSON.stringify(s));
  });
  await p.reload();
  await p.getByRole("button", { name: "Routines", exact: true }).click();
  const routines = await p.evaluate(() => RoutineApp.rules.routines);
  for (const r of routines) {
    await p.locator(`[data-action=ready-detail][data-id="${r.id}"]`).click();
    a.deepEqual(
      await p.locator("dialog .routine-item h3").allTextContents(),
      r.blocs.map((x) => x.nom),
    );
    a.equal(
      await p
        .getByRole("button", { name: "Commencer cette routine" })
        .isDisabled(),
      false,
    );
    await p.getByRole("button", { name: "Fermer", exact: true }).click();
  }
  // Create, reorder and rename a personal routine. The same record is retained.
  await p
    .getByRole("button", { name: "Créer une routine", exact: true })
    .click();
  for (const name of ["Cercles de chevilles", "Chat-vache"]) {
    await p.getByLabel("Chercher dans les exercices").fill(name);
    await p
      .getByRole("button", { name: "Ajouter " + name, exact: true })
      .click();
  }
  await p.getByRole("button", { name: "Monter Chat-vache" }).click();
  await p.getByLabel("Nom de la routine").fill("Pause <douce>");
  await p.getByRole("button", { name: "Enregistrer la routine" }).click();
  state = await p.evaluate(() => RoutineApp.state);
  a.deepEqual(state.routines[0].exerciseIds, [
    "chat-vache",
    "cercles-chevilles",
  ]);
  a.equal(await p.locator("script[src]").count(), 0);
  await p.locator("[data-action=edit-routine]").click();
  await p.getByLabel("Nom de la routine").fill("Mon rituel");
  await p.getByRole("button", { name: "Enregistrer la routine" }).click();
  a.equal(await p.evaluate(() => RoutineApp.state.routines.length), 1);
  a.equal(
    await p.evaluate(() => RoutineApp.state.routines[0].name),
    "Mon rituel",
  );
  await b.close();
  a.deepEqual(errors, []);
  console.log(
    "PASS onboarding complet, résistances/poids/niveau, minuteur/pause, 20 routines coach, création/réordre/renommage",
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
