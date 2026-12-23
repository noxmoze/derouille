const { chromium } = require("playwright");
const a = require("assert/strict");
const path = require("path");
(async () => {
  let b = await chromium.launch(),
    ctx = await b.newContext(),
    p = await ctx.newPage();
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.stack));
  await p.goto("file://" + path.resolve("Routine.html"));
  await p.getByRole("button", { name: "Plus tard", exact: true }).click();
  await p.waitForTimeout(300);
  await b.close();
  a.deepEqual(errors, []);
  console.log("PASS animation : aucun point indéfini au premier frame");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
