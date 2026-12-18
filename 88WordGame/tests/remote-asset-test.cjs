const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"]
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  try {
    await page.goto("http://127.0.0.1:4173/88WordGame/remote-asset-test.html", {
      waitUntil: "domcontentloaded", timeout: 60000
    });
    await page.waitForFunction(() => window.__remoteAssetTest, null, { timeout: 60000 });
    const result = await page.evaluate(() => window.__remoteAssetTest);
    assert.equal(result.passed, true, `Remote PixiJS load failed: ${result.error || "unknown error"}`);
    assert.match(result.url, /^https:\/\/raw\.githubusercontent\.com\//, "Test must use the pinned GitHub Raw mirror");
    assert.equal(result.preflight?.status, 200, "GitHub Raw CORS preflight fetch should return HTTP 200");
    assert.match(result.preflight?.contentType || "", /image\/png/i, "GitHub Raw should serve a PNG image");
    assert.equal(result.proofRendered, true, "Visible PixiJS proof badge should be rendered");
    assert.match(result.proofText, /REMOTE ASSET LOADED & RENDERED/);
    assert.ok(result.width > 0 && result.height > 0, "Remote texture dimensions must be valid");
    assert.equal(result.scaleMode, "nearest", "Texture should use nearest-neighbor sampling");
    assert.deepEqual(pageErrors, [], "Browser should not report unhandled page errors");
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
