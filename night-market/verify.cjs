/* Browser acceptance. From a clean checkout: npm install --no-save playwright && npx playwright install chromium.
   Override PLAYWRIGHT_PACKAGE, CHROMIUM_BIN, APP_URL, EVIDENCE_DIR as needed. */
"use strict";
const assert = require("node:assert/strict");
const {mkdirSync} = require("node:fs");
const {join, resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium, devices} = require(process.env.PLAYWRIGHT_PACKAGE || "playwright");

const dir = resolve(process.env.EVIDENCE_DIR || join(__dirname, "test-results"));
const app = new URL(process.env.APP_URL || pathToFileURL(join(__dirname, "index.html")));
app.searchParams.set("test", "1");
mkdirSync(dir, {recursive:true});
const log = (s) => console.log("PASS " + s);
const state = p => p.evaluate(() => window.NightMarketTest.snapshot());
const waitState = (p, f, arg) => p.waitForFunction(f, arg, {timeout:21000});
const id = n => String(n + 1).padStart(2, "0");

async function clickPoint(p, canvas, x, y) {
  await canvas.scrollIntoViewIfNeeded();
  const r = await canvas.boundingBox();
  await p.mouse.click(r.x + (x / 640) * r.width, r.y + (y / 400) * r.height);
}

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:980}, acceptDownloads:true});
    const errors = [], network = [];
    page.on("pageerror", e => errors.push(String(e)));
    page.on("request", req => { if (!req.url().startsWith("file:") && !req.url().startsWith(app.origin)) network.push(req.url()); });
    await page.goto(app.href);
    assert.match(await page.title(), /谁在装 NPC/);
    await page.screenshot({path:join(dir,"01-title.png"),fullPage:true});
    await page.locator("#start").click();
    let first = await state(page), playerId = id(first.player);
    assert.equal(first.positions.length,6);
    assert.equal(first.targets.length,2);
    assert.notEqual(first.targets[0].id,first.targets[1].id);
    const canvas = page.locator("#market");
    assert.equal(await canvas.getAttribute("width"),"640");
    const firstLoc = first.positions[first.player];
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(280);
    await page.keyboard.up("ArrowRight");
    assert.notEqual((await state(page)).positions[first.player].x, firstLoc.x);
    await page.keyboard.press("Space");
    log("six cats, two distinct stalls, keys and stop");

    for (const [i,target] of first.targets.entries()) {
      await clickPoint(page, canvas, target.x, target.y);
      await waitState(page,(n)=>window.NightMarketTest.snapshot().stamps.length>=n,i+1);
    }
    assert.equal((await state(page)).escaped,false);
    await clickPoint(page, canvas, first.targets[1].x, 312);
    await waitState(page,()=>window.NightMarketTest.snapshot().escaped);
    await page.screenshot({path:join(dir,"02-game-two-stamps.png"),fullPage:true});
    log("pointer movement, two one-second stamps and street exit");

    await page.locator("#audience-tools").waitFor({state:"visible",timeout:21000});
    assert.equal(await page.locator("#voting").isVisible(),false);
    assert.equal(await page.locator("#result").isVisible(),false);
    assert.equal(await page.locator(".mission").isVisible(),false);
    await page.locator("#audience-rate").click();
    await page.locator("#voting").waitFor({state:"visible",timeout:23000});
    assert.equal((await state(page)).watchComplete,true);
    assert.equal(await page.locator("#result").isVisible(),false);
    assert.equal(await page.locator("#reveal").isEnabled(),false);
    assert.equal(await page.locator("#votes button").count(),6);
    await page.screenshot({path:join(dir,"03-audience.png"),fullPage:true});
    await page.locator('#votes button[data-id="03"]').click();
    await page.locator("#reveal").click();
    await page.locator("#result").waitFor({state:"visible",timeout:4000});
    assert.equal(await page.locator("#real-id").textContent(),playerId);
    assert.match(await page.locator("#stamp-count").textContent(),/2/);
    assert.match(await page.locator("#detector-label").textContent(),/本地/);
    await page.screenshot({path:join(dir,"04-local-verdict.png"),fullPage:true});
    log("audience before identity reveal; local result labeled");

    const prior = await page.locator("#outcome").textContent();
    await page.locator("#external-result").fill('{"id":"99","evidence":[]}');
    await page.locator("#import-result").click();
    assert.equal(await page.locator("#outcome").textContent(),prior);
    assert.notEqual((await page.locator("#lab-status").textContent()).trim(),"");
    const other = playerId === "06" ? "05" : "06";
    const current = (await page.locator("#clip-id").textContent()).trim();
    const fixture = JSON.stringify({clip_id:current,id:other,evidence:[{second:5.27,reason:"浏览器验收用合成结果（非真实模型）"}]});
    await page.locator("#external-result").fill(fixture);
    await page.locator("#import-result").click();
    assert.equal(await page.locator("#suspect-id").textContent(),other);
    assert.match(await page.locator("#detector-label").textContent(),/外部|导入/);
    await page.locator("#evidence button").first().click();
    assert.equal(await page.locator("#replay-tools").isVisible(),true);
    await page.locator("#trace").click();
    assert.equal(await page.locator("#trace").getAttribute("aria-pressed"),"false");
    await page.locator("#replay-play").click();
    await page.waitForTimeout(500);
    await page.screenshot({path:join(dir,"05-replay.png"),fullPage:true});
    await page.locator("#close-replay").click();
    log("strict result import; bad input preserves verdict; evidence timestamp and replay controls");

    const downloaded = page.waitForEvent("download",{timeout:30000});
    await page.locator("#export-blind").click();
    const download = await downloaded;
    const name = download.suggestedFilename();
    assert.match(name,/\.(mp4|webm)$/i);
    await download.saveAs(join(dir,name));
    log("synthetic blind video downloaded: " + name);

    await page.locator("#retry").click();
    let second = await state(page);
    if (second.phase !== "play" && await page.locator("#start").isVisible()) {
      await page.locator("#start").click();
      second = await state(page);
    }
    assert.notEqual(second.player, first.player);
    assert.equal(second.stamps.length,0);
    log("retry assigns a different cat and clears stamps");
    const secondCanvas=page.locator("#market");
    for (const [i,target] of second.targets.entries()) {
      await clickPoint(page, secondCanvas, target.x, target.y);
      await waitState(page,(n)=>window.NightMarketTest.snapshot().stamps.length>=n,i+1);
    }
    await page.locator("#audience-tools").waitFor({state:"visible",timeout:23000});
    await page.locator("#audience-rate").click();
    await page.locator("#voting").waitFor({state:"visible",timeout:23000});
    await page.locator("#skip-vote").click();
    await page.locator("#result").waitFor({state:"visible",timeout:4000});
    assert.match(await page.locator("#stamp-count").textContent(),/2/);
    assert.match(await page.locator("#outcome").textContent(),/没离开/);
    assert.notEqual((await page.locator("#clip-id").textContent()).trim(),current);
    await page.locator("#external-result").fill(fixture);
    await page.locator("#import-result").click();
    assert.match(await page.locator("#lab-status").textContent(),/不是本局|不属于|不匹配|不一致|跨局|另一局/);
    assert.match(await page.locator("#detector-label").textContent(),/本地/);
    log("standing after two stamps cannot win; previous clip ID rejected without overriding this round");

    const mobile = await browser.newPage({...devices["Pixel 7"]});
    mobile.on("pageerror", e => errors.push(String(e)));
    await mobile.goto(app.href);
    assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await mobile.locator("#start").tap();
    await mobile.locator("#market").tap({position:{x:70,y:80}});
    await mobile.locator("#stop").tap();
    await mobile.screenshot({path:join(dir,"06-mobile.png"),fullPage:true});
    log("mobile viewport and touch controls");
    assert.deepEqual(errors,[]);
    assert.deepEqual(network,[]);
    log("no browser errors and no external requests");
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
