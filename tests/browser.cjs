const { chromium, firefox, webkit } = require("playwright");
const { AxeBuilder } = require("@axe-core/playwright");
const fs = require("node:fs");
const a = require("node:assert/strict");
const path = require("node:path");
const out = path.resolve("evidence");
fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.resolve("Routine.html");
(async () => {
  a.ok(fs.existsSync("Routine.html"), "Le fichier HTML autonome doit exister");
  let browser = await chromium.launch({ headless: true }),
    results = [],
    errors = [],
    network = [];
  for (const [w, h] of [
    [375, 812],
    [768, 1024],
    [1280, 800],
  ])
    for (const theme of ["light", "dark"]) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        colorScheme: theme,
        offline: true,
        acceptDownloads: true,
      });
      const p = await ctx.newPage();
      p.on("pageerror", (e) => errors.push(String(e)));
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      p.on("request", (r) => {
        if (/^https?:/.test(r.url())) network.push(r.url());
      });
      await p.goto(url);
      await p.getByRole("button", { name: "Plus tard", exact: true }).click();
      await p.getByRole("heading", { name: "Un peu chaque jour." }).waitFor();
      a.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        "pas de débordement accueil",
      );
      await p.screenshot({
        path: `${out}/accueil-${w}-${theme}.png`,
        fullPage: true,
      });
      let axe = await new AxeBuilder({ page: p })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      a.deepEqual(
        axe.violations.map((v) => v.id),
        [],
        JSON.stringify(
          axe.violations.map((v) => ({
            id: v.id,
            nodes: v.nodes.map((n) => n.target),
          })),
        ),
      );
      let small = await p
        .locator(
          "button:visible,select:visible,input:not([type=checkbox]):visible",
        )
        .evaluateAll((es) =>
          es
            .filter((e) => {
              let r = e.getBoundingClientRect();
              return r.width < 44 || r.height < 44;
            })
            .map((e) => e.outerHTML.slice(0, 120)),
        );
      a.deepEqual(small, [], "cibles 44 px");
      await p
        .getByRole("button", { name: "Commencer ma routine", exact: true })
        .click();
      await p.locator("#session").waitFor();
      await p.screenshot({
        path: `${out}/seance-${w}-${theme}.png`,
        fullPage: true,
      });
      await p.getByRole("button", { name: "Pause", exact: true }).click();
      await p
        .getByRole("button", { name: "Comment faire", exact: true })
        .click();
      await p.getByRole("dialog").waitFor();
      await p.getByRole("button", { name: "Fermer la fiche" }).click();
      await p.getByRole("button", { name: "Quitter la séance" }).click();
      await p.getByRole("button", { name: "Arrêter sans enregistrer" }).click();
      await p
        .getByRole("button", { name: "Bibliothèque", exact: true })
        .click();
      await p.getByLabel("Rechercher un exercice").fill("cercles de chevilles");
      a.equal(await p.locator(".exercise-card").count(), 1);
      await p
        .getByRole("button", { name: /Ouvrir Cercles de chevilles/ })
        .click();
      await p.getByRole("button", { name: "Ajouter aux favoris" }).click();
      await p.getByRole("button", { name: "Fermer la fiche" }).click();
      await p.getByRole("button", { name: "Réglages", exact: true }).click();
      await p.getByText("Autres options", {exact:true}).click();
      let pending = p.waitForEvent("download");
      await p
        .getByRole("button", { name: "Enregistrer une copie avec mes données" })
        .click();
      let copy = await pending;
      await copy.saveAs(`${out}/copie-${w}-${theme}.html`);
      pending = p.waitForEvent("download");
      await p.getByRole("button", { name: "Sauvegarder mes données" }).click();
      let download = await pending;
      let exported = `${out}/export-${w}-${theme}.json`;
      await download.saveAs(exported);
      let state = JSON.parse(fs.readFileSync(exported));
      a.ok(state.favorites.includes("cercles-chevilles"));
      await p.reload();
      a.ok(
        await p.evaluate(() =>
          RoutineApp.state.favorites.includes("cercles-chevilles"),
        ),
      );
      let screens = [];
      for (const screen of [
        "Bibliothèque",
        "Routines",
        "Historique",
        "Réglages",
      ]) {
        await p.getByRole("button", { name: screen, exact: true }).click();
        a.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          ),
          false,
          screen + " sans débordement",
        );
        let audit = await new AxeBuilder({ page: p })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        a.deepEqual(
          audit.violations.map((v) => v.id),
          [],
          screen +
            JSON.stringify(
              audit.violations.map((v) => ({
                id: v.id,
                nodes: v.nodes.map((n) => n.target),
              })),
            ),
        );
        let undersized = await p
          .locator(
            "button:visible,select:visible,input:not([type=checkbox]):visible",
          )
          .evaluateAll((es) =>
            es
              .filter((e) => {
                const target = e.id === 'importFile' ? document.querySelector('#importLabel') : e;
                let r = target.getBoundingClientRect();
                return r.width < 44 || r.height < 44;
              })
              .map((e) => e.outerHTML.slice(0, 100)),
          );
        a.deepEqual(undersized, [], screen + " cibles tactiles");
        screens.push(screen);
      }
      results.push({
        width: w,
        height: h,
        theme,
        axe: 0,
        screens,
        offline: true,
      });
      await ctx.close();
    }
  // Dedicated full interaction test with deterministic small custom session.
  let ctx = await browser.newContext({ offline: true, acceptDownloads: true });
  let p = await ctx.newPage();
  await p.goto(url);
  await p.getByRole("button", { name: "Plus tard", exact: true }).click();
  a.deepEqual(
    await p.evaluate(() => RoutineApp.data.exercices),
    JSON.parse(
      fs.readFileSync(
        "coach/exercices.json",
      ),
    ).exercices,
  );
  a.equal(await p.evaluate(() => RoutineApp.rules.routines.length), 20);
  await p.getByRole("button", { name: "Routines", exact: true }).click();
  await p
    .getByRole("button", { name: "Créer une routine", exact: true })
    .click();
  await p.getByLabel("Nom de la routine").fill("Ma pause");
  await p
    .getByLabel("Chercher dans les exercices")
    .fill("Cercles de chevilles");
  await p
    .getByRole("button", { name: "Ajouter Cercles de chevilles", exact: true })
    .click();
  await p
    .getByRole("button", { name: "Enregistrer la routine", exact: true })
    .click();
  await p.getByRole("button", { name: "Lancer Ma pause", exact: true }).click();
  let guard = 0;
  while (await p.locator("#session").count()) {
    a.ok(guard++ < 20);
    if (/À toi de jouer|Côté gauche|Côté droit/i.test(await p.locator('.session-title .eyebrow').innerText())) await p.waitForTimeout(5400);
    await p.getByRole("button", { name: "Suivant", exact: true }).click();
  }
  await p
    .getByRole("button", { name: "Ressenti 4 sur 5", exact: true })
    .click();
  await p
    .getByRole("button", { name: "Enregistrer ma séance", exact: true })
    .click();
  a.equal(await p.evaluate(() => RoutineApp.state.history.length), 1);
  await p.reload();
  a.equal(await p.evaluate(() => RoutineApp.state.history.length), 1);
  await p.getByRole("button", { name: "Réglages", exact: true }).click();
  let dl = p.waitForEvent("download");
  await p.getByRole("button", { name: "Sauvegarder mes données" }).click();
  let d = await dl;
  await d.saveAs(out + "/roundtrip.json");
  await p.locator("#importFile").setInputFiles(out + "/roundtrip.json");
  await p.getByText("Données importées et fusionnées.").waitFor();
  a.equal(await p.evaluate(() => RoutineApp.state.history.length), 1);
  await p.getByText('Autres options', {exact:true}).click();
  dl = p.waitForEvent("download");
  await p
    .getByRole("button", { name: "Enregistrer une copie avec mes données" })
    .click();
  d = await dl;
  await d.saveAs(out + "/roundtrip.html");
  let other = await browser.newContext({ offline: true });
  let cp = await other.newPage();
  await cp.goto("file://" + out + "/roundtrip.html");
  a.equal(await cp.evaluate(() => RoutineApp.state.history.length), 1);
  await cp.reload();
  a.equal(await cp.evaluate(() => RoutineApp.state.history.length), 1);
  await other.close();
  await ctx.close();
  let reduced = await browser.newContext({ reducedMotion: "reduce" }),
    rp = await reduced.newPage();
  await rp.goto(url);
  await rp.getByRole("button", { name: "Plus tard", exact: true }).click();
  await rp.locator('[data-action="nav"][data-page="library"]').click();
  await rp.locator("#exerciseSearch").fill("squat");
  await rp.locator('[data-action="detail"][data-id="squat-poids-du-corps"]').click();
  const poster = rp.locator("dialog .art .mascotte-poster");
  await poster.evaluate(img=>img.decode());
  a.equal(await poster.isVisible(),true,"affiche présente même sans animation");
  a.equal(await rp.locator('dialog canvas').count(),0,"mouvement réduit sans WebGL automatique");
  const geometry = await poster.getAttribute('src');
  await rp.waitForTimeout(300);
  a.equal(await poster.getAttribute('src'),geometry);
  await reduced.close();
  await browser.close();
  a.deepEqual(errors, [], "zéro erreur console");
  a.deepEqual(network, [], "zéro requête réseau");
  let optional = [];
  for (const [name, type] of [
    ["firefox", firefox],
    ["webkit", webkit],
  ]) {
    if (fs.existsSync(type.executablePath())) {
      let b = await type.launch();
      let pg = await b.newPage();
      await pg.goto(url);
      await pg.getByRole("button", { name: "Plus tard", exact: true }).click();
      a.ok(await pg.locator("#main").isVisible());
      await b.close();
      optional.push(name + " OK");
    } else optional.push(name + " absent");
  }
  fs.writeFileSync(
    out + "/browser-results.json",
    JSON.stringify(
      { results, errors, network, optional, roundtrip: true, session: true },
      null,
      2,
    ),
  );
  console.log(
    "PASS navigateur",
    results.length,
    "configurations, séance, copie, import/export, historique.",
  );
  console.log(optional.join(" / "));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
