const { chromium } = require("playwright");
const a = require("assert/strict"),
  path = require("path");
(async () => {
  let b = await chromium.launch(),
    ctx = await b.newContext({
      viewport: { width: 375, height: 812 },
      offline: true,
    }),
    p = await ctx.newPage(),
    url = "file://" + path.resolve("Routine.html");
  await p.goto(url);
  await p.getByRole("button", { name: "Plus tard", exact: true }).click();
  a.ok(
    (await p.getByRole("heading", { name: "À quoi on pense ?" }).boundingBox())
      .y <
      (await p.getByRole("heading", { name: "Au programme" }).boundingBox()).y,
    "les choix précèdent le détail du programme sur mobile",
  );
  let chip = p.locator("[data-action=focus][data-id=hanches]");
  await chip.focus();
  await p.keyboard.press("Enter");
  a.equal(
    await p.evaluate(() => document.activeElement?.dataset.id),
    "hanches",
    "clavier : focus conservé après sélection",
  );
  await p.getByRole("button", { name: "Réglages", exact: true }).click();
  await p.getByLabel("Taille du texte").selectOption("larger");
  await p.getByRole("button", { name: "Historique", exact: true }).click();
  a.equal(
    await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
    "historique sans débordement à texte très grand",
  );
  let bad = await p
    .locator(".calendar button")
    .evaluateAll(
      (es) => es.filter((e) => e.getBoundingClientRect().width < 44).length,
    );
  a.equal(bad, 0);
  await ctx.close();
  ctx = await b.newContext();
  p = await ctx.newPage();
  await p.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      value: {
        getItem: (key) => (key === "routine:v2" ? "{json casse" : null),
        setItem: (key, value) => {
          window.savedByKey ??= {};
          window.savedByKey[key] = value;
        },
      },
    });
  });
  await p.goto(url);
  await p.getByRole("button", { name: "Plus tard", exact: true }).click();
  await p.getByRole("button", { name: "Réglages", exact: true }).click();
  a.equal(
    await p
      .getByRole("button", {
        name: "Télécharger les données illisibles originales",
      })
      .count(),
    1,
    "corruption conservée après sauvegarde",
  );
  await ctx.close();
  ctx = await b.newContext();
  p = await ctx.newPage();
  await p.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Denied", "SecurityError");
      },
    });
  });
  await p.goto(url);
  await p.getByRole("button", { name: "Plus tard", exact: true }).click();
  a.ok(
    await p
      .getByText("La mémoire de ce navigateur est indisponible.", {
        exact: false,
      })
      .isVisible(),
  );
  await b.close();
  console.log(
    "PASS clavier, texte grand, stockage corrompu et stockage bloqué",
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
