const { chromium } = require("playwright");
const a = require("assert/strict"),
  path = require("path");
(async () => {
  let b = await chromium.launch(),
    ctx = await b.newContext({ acceptDownloads: true }),
    p = await ctx.newPage();
  await p.goto("file://" + path.resolve("Routine.html"));
  await p.getByRole("button", { name: "Plus tard", exact: true }).click();
  await p.getByRole("button", { name: "Bibliothèque", exact: true }).click();
  await p.getByLabel("Rechercher un exercice").fill("cercles de chevilles");
  await p.locator(".exercise-card").click();
  await p.getByRole("button", { name: "Ajouter aux favoris" }).click();
  await p.getByRole("button", { name: "Fermer la fiche" }).click();
  await p.getByRole("button", { name: "Réglages", exact: true }).click();
  await p.getByText("Autres options", {exact:true}).click();
  let pending = p.waitForEvent("download");
  await p
    .getByRole("button", { name: "Enregistrer une copie avec mes données" })
    .click();
  await (await pending).saveAs("evidence/snapshot.html");
  await ctx.close();
  ctx = await b.newContext();
  p = await ctx.newPage();
  await p.goto("file://" + path.resolve("evidence/snapshot.html"));
  a.ok(
    await p.evaluate(() =>
      RoutineApp.state.favorites.includes("cercles-chevilles"),
    ),
  );
  await p.getByRole("button", { name: "Bibliothèque", exact: true }).click();
  await p.getByLabel("Rechercher un exercice").fill("cercles de chevilles");
  await p.locator(".exercise-card").click();
  await p.getByRole("button", { name: "Retirer des favoris" }).click();
  await p.reload();
  a.equal(
    await p.evaluate(() =>
      RoutineApp.state.favorites.includes("cercles-chevilles"),
    ),
    false,
    "le snapshot ne doit pas annuler un retrait local après rechargement",
  );
  await b.close();
  console.log("PASS copie : fusion unique et retrait favori persistant");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
