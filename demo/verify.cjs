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
  await click("staff");
  assert.match(await read("more"), /阿布/);
  await page.keyboard.press("Escape");
  await click("hire");
  await click("safe");
  await page.fill("#idea", "  ");
  await click("build");
  assert.match(await read("error"), /输入/);
  await page.fill("#idea", "驾驶飞船在陨石带生存 60 秒");
  await click("build");
  await page.locator("#modal").waitFor({ state: "hidden" });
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
  assert.equal(await page.getAttribute("#bold", "aria-pressed"), "true");
  await click("build");
  await page.clock.runFor(2100);
  await click("launch");
  await survival(true);
  const pulse = await read("last-bold");
  assert.match(pulse, /通关.*脉冲 [1-9]/);
  assert.equal(await read("last-safe"), shield);
  await shot("compare");
  await click("publish");
  await page.reload();
  assert.match(await read("state"), /已发行/);
  await click("library");
  assert.match(await read("more"), /反击版/);
  await shot("library");
  await page.getByText("重玩这一版").click();
  await click("quick");
  await page.clock.runFor(16000);
  assert.match(await read("summary"), /坠毁/);
  assert(!(await page.locator("#publish").isVisible()));
  assert.deepEqual(errors, []);
  const report = { shield, pulse, replay: await read("summary"), errors };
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
