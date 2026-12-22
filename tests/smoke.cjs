const { chromium } = require("playwright");
const { AxeBuilder } = require("@axe-core/playwright");
const path = require("path");
(async () => {
  let b = await chromium.launch(),
    ctx = await b.newContext({ viewport: { width: 375, height: 812 } }),
    p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log("CONSOLE", m.text());
  });
  await p.goto("file://" + path.resolve("Routine.html"));
  console.log("ONBOARD", await p.getByRole("heading").allTextContents());
  await p.getByRole("button", { name: "Plus tard", exact: true }).click();
  for (const name of [
    "Aujourd’hui",
    "Bibliothèque",
    "Routines",
    "Historique",
    "Réglages",
  ]) {
    await p.getByRole("button", { name, exact: true }).click();
    console.log(
      name,
      "overflow",
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    );
    let axe = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    console.log(
      "AXE",
      axe.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes
          .slice(0, 6)
          .map((n) => ({ target: n.target, why: n.failureSummary })),
      })),
    );
  }
  await p.screenshot({ path: "evidence/smoke.png", fullPage: true });
  await b.close();
})();
