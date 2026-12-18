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
    await page.goto("http://127.0.0.1:4173/88WordGame/visual-demo.html?autotest=1", {
      waitUntil: "domcontentloaded", timeout: 60000
    });
    await page.waitForFunction(() => typeof window.__pixelHeroDebug === "function", null, { timeout: 60000 });
    await page.waitForFunction(() => document.querySelector("#loading")?.classList.contains("hide"), null, { timeout: 60000 });

    const start = await page.evaluate(() => window.__pixelHeroDebug());
    assert.equal(start.autoDemo, true, "自动演示应默认启动");
    assert.equal(start.foliageLoaded, true, "正式森林场景应加载真实像素植被图集");
    assert.equal(start.foliageWidth, 240, "森林植被图集宽度应为240px");
    assert.equal(start.foliageHeight, 320, "森林植被图集高度应为320px");
    assert.equal(start.livingSlimes, 5, "测试场景应有5只存活史莱姆");

    await page.waitForTimeout(8000);
    const moved = await page.evaluate(() => window.__pixelHeroDebug());
    const distance = Math.hypot(moved.x - start.x, moved.y - start.y);
    assert.ok(distance > 25, `角色应自动移动至少25像素，实际移动 ${distance.toFixed(1)}px`);

    await page.waitForFunction(() => window.__pixelHeroDebug().defeated.length > 0, null, { timeout: 50000 });
    const result = await page.evaluate(() => window.__pixelHeroDebug());
    assert.ok(result.gold > 120, "击败史莱姆后应获得金币奖励");
    assert.equal(result.autoDemo, true, "战斗过程中自动演示应保持运行");
    assert.deepEqual(errors, [], "浏览器不应出现未处理的页面错误");

    console.log(JSON.stringify({
      passed: true,
      foliageAtlas: [result.foliageWidth, result.foliageHeight],\n      movementPixels: Number(distance.toFixed(1)),
      defeated: result.defeated,
      livingSlimes: result.livingSlimes,
      gold: result.gold,
      hp: result.hp
    }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
