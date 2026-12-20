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
  await click("wire");
  assert.match(await read("more"), /十五秒快闪展/);
  await shot("wire");
  await page.keyboard.press("Escape");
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
  await click("hire");
  await shot("recruit");
  const candidates = await page.locator(".person").allTextContents();
  assert.doesNotMatch(candidates.join(" "), /GPT|Claude|Muse|Grok/);
  await click("hire-safe");
  await click("hire-code");
  assert.equal(await money(), 5200);
  await close();
  await click("new");
  await page.fill("#idea", "  ");
  await click("manual");
  assert.match(await read("error"), /输入/);
  await page.fill("#idea", "星际幸存者");
  assert(await page.locator("#hunt").isDisabled());
  assert.match(await read("fit"), /新搭配/);
  async function pick(id, lead) {
    await click("launch");
    if (lead) await click("lead-" + lead);
    await click("pick-" + id);
  }
  await click("manual");
  await click("launch");
  assert.match(await read("pick-gun"), /推荐/);
  const model = page.locator("#model-tool");
  assert.match(await read("tool-owner"), /澄的工具/);
  await model.selectOption("fable");
  assert.match(await read("pick-gun"), /推荐/);
  assert.match(await read("more"), /连锁爆破/);
  await click("lead-code");
  assert.equal(await model.inputValue(), "gpt");
  await click("lead-safe");
  assert.equal(await model.inputValue(), "fable");
  assert.equal(await page.locator(".occupied").count(), 2);
  await shot("pitch");
  await close();
  assert.equal(await money(), 5200);
  await click("launch");
  assert.equal(await model.inputValue(), "gpt");
  await click("boost");
  await click("pick-gun");
  await page.reload();
  assert.equal(await read("percent"), "1 / 3 天");
  assert.equal(await money(), 4900);
  assert.match(await read("points"), /创意/);
  await click("launch");
  assert(await page.locator("#boost").isDisabled());
  await click("lead-code");
  await click("pick-rush");
  await shot("work");
  await pick("live", "safe");
  await click("launch");
  await shot("qa");
  assert.match(await read("more"), /Bug/);
  await click("ship");
  assert.match(await read("guide"), /精准制导/);
  await click("play");
  const bounds = await page.locator("#game").boundingBox();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + 100);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.25, bounds.y + 100);
  await page.waitForFunction(() => game.x < 235);
  await page.mouse.up();
  await click("abort");
  assert.match(await read("hint"), /取消/);
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:05Z"));
  async function trial(name, move, seconds = 15) {
    await click(seconds === 15 ? "quick" : "play");
    for (let n = 0; n < seconds * 4 + 4; n++) {
      if (await page.isVisible("#result")) break;
      if (move) {
        // Act on the live game state with ordinary keys. Leave the marked lane first.
        const direction = await page.evaluate(() => {
          const g = game;
          if (phase !== "playing") return 0;
          const gem = g.gems.find((gem) => gem.y < g.y + 10);
          const incoming = g.rocks.filter((r) => r.y > 0 && r.y < g.y).sort((a, b) => b.y - a.y);
          const goal = gem?.x ?? incoming[0]?.x ?? 310;
          const options = [0, -1, 1].map((dir) => {
            const x = Math.min(602, Math.max(18, g.x + dir * 285 * 0.25));
            let cost = Math.abs(x - goal);
            if (g.warning && Math.abs(x - g.warning.x) < g.warning.width + 8) {
              cost += 1000 - 4 * Math.abs(x - g.warning.x);
            }
            for (const r of incoming) {
              if (r.y + 0.35 * r.speed > g.y - r.r && Math.abs(x - r.x) < r.r + 16) cost += 550;
            }
            return { dir, cost };
          });
          return options.sort((a, b) => a.cost - b.cost)[0].dir;
        });
        const arrow = direction < 0 ? "ArrowLeft" : "ArrowRight";
        if (direction) await page.keyboard.down(arrow);
        if (await page.isEnabled("#pulse")) await page.keyboard.press("Space");
        await page.clock.runFor(250);
        if (direction) await page.keyboard.up(arrow);
      } else await page.clock.runFor(250);
      if (n === 9) await shot(name);
    }
    await page.locator("#result").waitFor();
    return read("summary");
  }
  const idle = await trial("warning", false);
  assert.match(idle, /坠毁/);
  await click("again");
  const active = await trial("cannon", true);
  assert.match(active, /通关/);
  const shield = await read("last-safe");
  assert.match(shield, /击破 [1-9]/);
  await click("compare");
  await trial("bold", true);
  const pulse = await read("last-bold");
  assert.match(pulse, /脉冲 [1-9]/);
  assert.equal(await read("last-safe"), shield);
  await shot("compare");
  await click("compare");
  assert.equal(await trial("showcase", true), active);
  await click("publish");
  const reportCard = await read("more");
  assert.match(reportCard, /销量/);
  assert.match(reportCard, /快闪展.*35/);
  const earned = await read("fans");
  assert.equal(Number(earned), Math.floor(Number(reportCard.match(/销量 ([0-9]+) 份/)[1]) * 0.12) + 35);

  assert.match(reportCard, /解锁.*猎手/);
  assert.match(reportCard, /搭配/);
  await shot("release");
  const balance = await money();
  await page.reload();
  assert.equal(await money(), balance);
  await click("wire");
  assert.match(await read("more"), /并行社/);
  assert.match(await read("more"), /星际幸存者/);
  await close();
  await click("home");
  await click("expand");
  await close();
  await click("hire");
  await click("hire-art");
  await click("hire-qa");
  await close();
  await click("staff");
  await click("train-code");
  await close();
  assert.equal(await page.locator(".occupied").count(), 4);
  await shot("team");
  await click("new");
  assert.match(await read("fit"), /绝配/);
  assert(await page.locator("#hunt").isEnabled());
  await click("sea");
  await click("collect");
  await page.fill("#idea", "深海寻宝");
  await click("manual");
  await click("launch");
  await click("lead-art");
  await model.selectOption("fable");
  await shot("agents");
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.locator("#modal").evaluate((el) => el.scrollWidth <= el.clientWidth));
  await shot("phone-agent");
  await page.setViewportSize({ width: 1360, height: 820 });
  await click("pick-orbit");
  await page.reload();
  await click("launch");
  await click("lead-art");
  assert.equal(await model.inputValue(), "fable");
  await click("lead-code");
  assert.equal(await model.inputValue(), "gpt");
  await click("pick-magnet");
  await pick("steady", "safe");
  await click("launch");
  const funds = await money();
  await click("delay");
  assert.equal(await money(), funds - 460);
  assert.match(await read("guide"), /连锁爆破.*磁力/);
  const ocean = await trial("ocean", true);
  assert.match(ocean, /通关.*340 份/);
  await click("publish");
  assert.match(await read("more"), /并行社.*50/);
  await close();
  await click("staff");
  const staff = await page.locator(".person").allTextContents();
  assert(staff.some((row) => row.includes("米粒") && row.includes("Claude")));
  assert(staff.some((row) => row.includes("小林") && row.includes("ChatGPT") && row.includes("Lv.2")));
  await shot("tools");
  await close();
  await click("new");
  await click("manual");
  await click("launch");
  await click("lead-art");
  assert.equal(await model.inputValue(), "fable");
  await click("lead-code");
  assert.equal(await model.inputValue(), "gpt");
  await click("pick-gun");
  await pick("repair", "qa");
  await pick("steady", "art");
  await click("launch");
  const formal = await trial("third", true, 60);
  assert.match(formal, /通关.*60.0\/60/);
  const beforePrize = await money();
  await click("publish");
  assert.equal(await money(), beforePrize + 3400 + 1500);
  const final = await read("more");
  assert.match(final, /夺冠/);
  assert.match(final, /白塔.*未入选/);
  assert.match(await read("more"), /本届/);
  await shot("final");
  await close();
  await page.reload();
  await click("cup");
  assert.match(await read("heading"), /第 2 届/);
  await close();
  const after = await money();
  const fansAfter = await read("fans");
  await click("library");
  assert.match(await read("more"), /深海寻宝/);
  await page.locator("details summary").last().click();
  assert.match(await read("more"), /澄使用 ChatGPT · 深度推理/);
  await page.getByText("重玩这一版").last().click();
  assert.match(await read("guide"), /连发炮/);
  const replay = await trial("replay", false);
  assert.equal(replay.split(" · ")[1], idle.split(" · ")[1]);
  assert(!(await page.isVisible("#publish")));
  assert.equal(await money(), after);
  assert.equal(await read("fans"), fansAfter);
  await close();
  await click("new");
  await click("hunt");
  await click("manual");
  await pick("gun", "safe");
  await pick("repair", "code");
  await pick("live", "qa");
  await click("launch");
  assert.match(await read("goal"), /击破/);
  await trial("hunter", true);
  assert.match(await read("summary"), /通关/);
  await click("again");
  await click("delegate");
  const review = await read("summary");
  assert.match(review, /团队验收/);
  await click("publish");
  assert.match(await read("more"), /团队验收/);
  await shot("review");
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
  await click("manual");
  assert.equal(await read("percent"), "0 / 4 天");
  await pick("orbit");
  await click("launch");
  assert(await page.locator("#pick-test").isDisabled());
  await click("pick-indie");
  await pick("rush");
  await pick("live");
  assert.equal(await money(), 40);
  await click("launch");
  assert(await page.locator("#delay").isDisabled());
  await click("ship");
  await click("delegate");
  await click("publish");
  assert.match(await read("more"), /验收未过/);
  // A new owner can ship a commission without playing, then try a different team's work.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await click("launch");
  await click("memory");
  await click("sea");
  await click("crew-art");
  assert.equal(await page.locator("#tool-safe option").count(), 4);
  await page.selectOption("#tool-art", "muse");
  await shot("commission");
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.locator("#modal").evaluate((el) => el.scrollWidth <= el.clientWidth));
  await shot("commission-phone");
  await page.setViewportSize({ width: 1360, height: 820 });
  await click("build");
  await page.clock.runFor(1800);
  assert.match(await read("more"), /米粒.*Muse/);
  assert.equal(await page.locator(".occupied").count(), 2);
  assert.equal(await money(), 6800 - 700 - 800 - 4 * 280);
  await shot("delivery");
  await click("extra-muse");
  assert.equal(await money(), 6800 - 700 - 800 - 4 * 280 - 180);
  assert.equal(await page.locator("#extra-gpt").count(), 0);
  await page.reload();
  await click("launch");
  await click("try-game");
  await click("quick");
  await page.clock.runFor(350);
  await shot("cards");
  const deck = await page.evaluate(() => game.deck);
  assert.equal(new Set(deck).size, 4);
  const tile = async (i) => page.locator("#card-" + i).click();
  const other = deck.findIndex((n) => n !== deck[0]);
  await tile(0);
  await tile(other);
  await page.clock.runFor(800);
  assert.match(await read("health"), /0/);
  for (const n of new Set(deck)) {
    await tile(deck.indexOf(n));
    await tile(deck.lastIndexOf(n));
  }
  await page.clock.runFor(100);
  assert.match(await read("summary"), /通关/);
  await click("publish");
  assert.match(await read("more"), /亲自试玩/);
  const preSale = await money();
  await click("guarantee");
  assert.equal(await money(), preSale + 3400 + 800);
  assert.match(await read("more"), /记忆版/);
  assert.match(await read("more"), /渠道保底/);
  await close();
  await click("new");
  await click("crew-bold");
  await click("crew-code");
  await page.selectOption("#tool-code", "grok");
  await page.selectOption("#tool-bold", "fable");
  await click("build");
  await page.clock.runFor(1800);
  await shot("second-team");
  assert.match(await read("more"), /焰.*Claude/);
  assert.match(await read("more"), /小林.*Grok Bot/);
  const range = async () => (await read("self-release")).match(/\d+/g).map(Number);
  const [min, max] = await range();
  await click("extra-grok");
  const [lo, hi] = await range();
  assert(lo >= min && hi <= max && hi - lo < max - min);
  await page.reload();
  await click("launch");
  assert.deepEqual(await range(), [lo, hi]);
  assert.match(await read("more"), /预售调查/);
  await click("self-release");
  const managed = await read("more");
  assert.match(managed, /自主发行/);
  const sales = Number(managed.match(/销量 ([\d,]+) 份/)[1].replaceAll(",", ""));
  assert(sales >= lo && sales <= hi);
  await close();
  await page.reload();
  await click("library");
  await page.getByText("重玩这一版").last().click();
  await click("quick");
  assert.deepEqual(await page.evaluate(() => game.deck), deck);
  await page.clock.runFor(15500);
  assert.match(await read("summary"), /超时/);
  assert(!(await page.isVisible("#publish")));
  await close();
  await click("launch");
  await click("memory");
  await page.selectOption("#tool-safe", "fable");
  await page.selectOption("#tool-art", "gpt");
  await click("build");
  await page.clock.runFor(1800);
  await click("extra-fable");
  assert.equal(await page.locator("#fix-all").count(), 0);
  await click("try-game");
  await click("quick");
  await page.clock.runFor(15500);
  await click("publish");
  await click("team-check");
  assert.match(await read("more"), /团队验收通过/);
  await click("self-release");
  const season = await read("more");
  assert.match(season, /3\/3 款/);
  await shot("managed-season");
  await close();
  await click("launch");
  await click("memory");
  await click("build");
  await page.clock.runFor(1800);
  await click("extra-gpt");
  assert.match(await read("more"), /多记 2 秒/);
  await click("try-game");
  await click("play");
  await page.clock.runFor(4000);
  assert.equal(await page.locator("#cards .face").count(), 16);
  await page.clock.runFor(1500);
  assert.equal(await page.locator("#cards .face").count(), 0);
  await close();
  assert.deepEqual(errors, []);
  const report = {
    managed,
    season,
    review,
    shield,
    active,
    idle,
    pulse,
    formal,
    final,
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
