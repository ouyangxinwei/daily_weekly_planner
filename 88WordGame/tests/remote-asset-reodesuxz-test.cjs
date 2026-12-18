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
    await page.goto("http://127.0.0.1:4173/88WordGame/remote-asset-test-reodesuxz.html", {
      waitUntil: "domcontentloaded", timeout: 60000
    });
    await page.waitForFunction(() => window.__remoteAssetTest02, null, { timeout: 60000 });
    const result = await page.evaluate(() => window.__remoteAssetTest02);
    assert.equal(result.passed, true, `Candidate 02 PixiJS load failed: ${result.error || "unknown error"}`);
    assert.match(result.url, /^https:\/\/raw\.githubusercontent\.com\//);
    assert.equal(result.preflight?.status, 200);
    assert.match(result.preflight?.contentType || "", /image\/png/i);
    assert.equal(result.proofRendered, true);
    assert.match(result.proofText, /CANDIDATE 02 LOADED & RENDERED/);
    assert.ok(result.width > 0 && result.height > 0);
    assert.equal(result.scaleMode, "nearest");
    assert.deepEqual(pageErrors, []);
    console.log(JSON.stringify(result, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
