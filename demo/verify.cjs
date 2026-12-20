// Run against the standalone HTML with Playwright and Chrome. No app server required.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");

async function check(browser) {
  const out = path.resolve(process.argv[2] || "output/playwright/studio");
  fs.mkdirSync(out, { recursive: true });
  const context = await browser.newContext({ offline: true, viewport: { width: 1360, height: 820 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url());
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.setDefaultTimeout(3500);
  const click = (id) => page.locator("#" + id).click();
  const read = (id) => page.locator("#" + id).innerText();
  const shot = (name) => page.screenshot({ path: path.join(out, name + ".png"), fullPage: true });
  await page.goto(pathToFileURL(path.resolve(__dirname, "index.html")).href);
  await shot("studio");
  for (const [width, height] of [
    [390, 844],
    [1024, 768],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert(await page.locator("#launch").isVisible());
    if (width === 390) await shot("phone");
  }
  await page.setViewportSize({ width: 1360, height: 820 });
  await click("sound");
  await click("sound");
  const money = async () => Number((await read("money")).replaceAll(",", ""));
  const close = () => page.keyboard.press("Escape");
  assert.equal(await money(), 6800);
  assert.equal(await page.locator(".occupied").count(), 0);
  await click("launch");
  await shot("recruit");
  await click("hire-safe");
  await click("hire-code");
  assert.equal(await money(), 5200);
  await close();
  await click("new");
  await page.fill("#idea", "  ");
  await click("build");
  assert.match(await read("error"), /输入/);
  await page.fill("#idea", "星际幸存者");
  await click("build");
  await click("launch");
  await page.reload();
  assert.equal(await read("percent"), "1 / 3 天");
  assert.equal(await money(), 4900);
  await shot("production");
  await click("launch");
  await click("launch");
  assert.equal(await money(), 4300);
  await click("launch");
  await click("play");
  await click("abort");
  assert.match(await read("hint"), /取消/);
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:05Z"));
  async function survival(pulse) {
    await click("quick");
    await page.keyboard.down("ArrowLeft");
    await page.clock.runFor(384);
    await page.keyboard.up("ArrowLeft");
    for (let sec = 0; sec < 16; sec++) {
      await page.clock.runFor(1000);
      if (sec === 2) await shot(pulse ? "pulse" : "shield");
      if (pulse && (await page.locator("#pulse").isEnabled())) await page.keyboard.press("Space");
    }
    await page.locator("#result").waitFor();
  }
  await survival(false);
  const shield = await read("last-safe");
  assert.match(shield, /通关/);
  await click("compare");
  assert.match(await read("mode"), /焰/);
  await survival(true);
  const pulse = await read("last-bold");
  assert.match(pulse, /通关.*脉冲 [1-9]/);
  assert.equal(await read("last-safe"), shield);
  await shot("compare");
  await click("publish");
  const reportCard = await read("more");
  assert.match(reportCard, /销量/);
  await shot("release");
  const balance = await money();
  assert.equal(balance, 6810);
  await page.reload();
  assert.equal(await money(), balance);
  await click("home");
  await click("expand");
  assert.equal(await page.locator(".staff").count(), 4);
  await close();
  await click("hire");
  await click("hire-art");
  await click("hire-qa");
  await close();
  await click("staff");
  await click("train-code");
  assert.match(await read("more"), /Lv.2/);
  await close();
  await shot("team");
  await click("new");
  await click("sea");
  await click("collect");
  await page.fill("#idea", "深海寻宝");
  await shot("plan");
  await click("build");
  for (let i = 0; i < 3; i++) await click("launch");
  assert.equal(await read("state"), "待试玩");
  await click("launch");
  await click("quick");
  await page.keyboard.down("ArrowLeft");
  await page.clock.runFor(384);
  await page.keyboard.up("ArrowLeft");
  await page.clock.runFor(4300);
  await shot("ocean");
  await page.clock.runFor(12000);
  const ocean = await read("summary");
  assert.match(ocean, /通关/);
  await click("publish");
  await close();
  const after = await money();
  await click("library");
  assert.match(await read("more"), /深海寻宝/);
  assert.match(await read("more"), /星际幸存者/);
  await shot("library");
  await page.getByText("重玩这一版").last().click();
  assert.match(await read("mode"), /焰/);
  await click("quick");
  await page.clock.runFor(16000);
  assert.match(await read("summary"), /坠毁/);
  assert(!(await page.locator("#publish").isVisible()));
  assert.equal(await money(), after);
  const replay = await read("summary");
  await close();
  await click("hire");
  await click("hire-bold");
  await close();
  await click("new");
  assert.match(await read("planner"), /焰/);
  await close();
  // Existing releases survive a version upgrade, and a short runway is recoverable.
  await page.evaluate(() => {
    localStorage.removeItem("silicon.studio.demo.v2");
    localStorage.setItem(
      "silicon.studio.demo.v1",
      JSON.stringify({
        archive: [{ idea: "旧作", planner: "safe", record: "通关" }],
        money: 7200,
        fans: 18,
        days: 5,
      }),
    );
  });
  await page.reload();
  await click("library");
  assert.match(await read("more"), /旧作/);
  await page.getByText("重玩这一版").click();
  assert.match(await read("mode"), /澄/);
  await close();
  await click("hire");
  await click("hire-safe");
  await close();
  await page.evaluate(() => {
    const key = "silicon.studio.demo.v2";
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), money: 0 }));
  });
  await page.reload();
  await click("new");
  assert(await page.locator("#build").isDisabled());
  await close();
  await click("home");
  await click("contract");
  await close();
  assert.equal(await money(), 800);
  await click("new");
  await click("build");
  assert.equal(await read("percent"), "0 / 4 天");
  assert.deepEqual(errors, []);
  const report = {
    shield,
    pulse,
    reportCard,
    ocean,
    after,
    replay,
    legacy: true,
    recovered: true,
    errors,
  };
  fs.writeFileSync(path.join(out, "result.json"), JSON.stringify(report, null, 2));
  console.log(report);
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
