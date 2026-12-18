const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"]
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  try {
    await page.goto("http://127.0.0.1:4173/88WordGame/forest-composition-test.html", {
      waitUntil: "domcontentloaded", timeout: 60000
    });
    await page.waitForFunction(() => window.__forestCompositionTest, null, { timeout: 60000 });
    const result = await page.evaluate(() => window.__forestCompositionTest);
    assert.equal(result.passed, true, `Forest composition preview failed: ${result.error || "unknown error"}`);
    assert.equal(result.tileSize, 16);
    assert.equal(result.frameCount, 129);
    assert.equal(result.atlasWidth, 160);
    assert.equal(result.atlasHeight, 208);
    assert.equal(result.foliageWidth, 240);
    assert.equal(result.foliageHeight, 320);
    assert.equal(result.canvasesRendered, true);
    assert.equal(result.foliageReused, true);
    assert.equal(pageErrors.length, 0, pageErrors.join("\n"));
    const states = await page.locator(".state").allTextContents();
    assert.match(states[0], /基准场景已绘制/);
    assert.match(states[1], /候选场景已绘制/);
    console.log(JSON.stringify(result, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
