const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"]
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  try {
    await page.goto("http://127.0.0.1:4173/88WordGame/art-test/", {
      waitUntil: "domcontentloaded", timeout: 60000
    });
    await page.waitForFunction(() => typeof window.__artTestDebug === "function", null, { timeout: 60000 });

    const start = await page.evaluate(() => window.__artTestDebug());
    assert.equal(start.foliageWidth, 240, "Idylwild foliage atlas width should be 240px");
    assert.equal(start.foliageHeight, 320, "Idylwild foliage atlas height should be 320px");
    assert.equal(start.heroWidth, 768, "Puny actor atlas width should be 768px");
    assert.equal(start.heroHeight, 256, "Puny actor atlas height should be 256px");
    assert.equal(start.mode, "idle", "Character should start in idle animation");

    await page.keyboard.down("d");
    await page.waitForTimeout(450);
    const moving = await page.evaluate(() => window.__artTestDebug());
    await page.keyboard.up("d");
    assert.ok(moving.x > start.x + 25, "Character should move right with D");
    assert.equal(moving.mode, "walk", "Character should switch to walk animation while moving");

    await page.keyboard.press("j");
    const attacking = await page.evaluate(() => window.__artTestDebug());
    assert.equal(attacking.mode, "attack", "J should trigger melee attack animation");
    await page.waitForFunction(() => window.__artTestDebug().mode !== "attack", null, { timeout: 4000 });
    assert.deepEqual(errors, [], "Browser should not report unhandled page errors");

    console.log(JSON.stringify({
      passed: true,
      start: { x: start.x, y: start.y },
      movedTo: { x: moving.x, y: moving.y },
      attackTriggered: attacking.mode,
      atlas: {
        foliage: [start.foliageWidth, start.foliageHeight],
        hero: [start.heroWidth, start.heroHeight]
      }
    }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
