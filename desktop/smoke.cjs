// Exercise the packaged game in a temporary, offline profile.
const { _electron: electron } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

async function smoke() {
  const binary = process.platform === "darwin"
    ? (process.arch === "arm64" ? "mac-arm64" : "mac") +
      "/Midnight Echo.app/Contents/MacOS/Midnight Echo"
    : "win-unpacked/Midnight Echo.exe";
  const executablePath = process.env.GAME_BINARY || path.resolve("dist", binary);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "echo-smoke-"));
  let app;
  try {
    app = await electron.launch({
      executablePath,
      args: ["--user-data-dir=" + profile],
      timeout: 35000,
    });
    const page = await app.firstWindow();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", req => { if (/^(https?|wss?):/.test(req.url())) errors.push(req.url()); });
    await page.context().setOffline(true);
    await page.reload();
    await page.locator("#echoBoard").waitFor();
    assert.match(await page.title(), /Midnight Echo/);
    assert.equal(await page.evaluate(() => typeof window.require), "undefined");
    await page.click("#language");
    await page.keyboard.press("ArrowUp");
    await page.waitForFunction(()=>Number(document.getElementById("ticks").innerText)<8.7);
    await page.keyboard.press("r");
    async function target(symbol) {
      const p=await page.evaluate(ch=>window.ECHO_LEVELS[0].map.join("").indexOf(ch),symbol);
      const b=await page.locator("#echoBoard").boundingBox();
      await page.mouse.click(b.x+b.width*(30+(p%15+.5)*44)/720,b.y+b.height*(136+(Math.floor(p/15)+.5)*44)/552);
    }
    await target("a");
    await page.locator("#record:enabled").waitFor({timeout:8000});
    await page.keyboard.press("Space");
    await page.waitForFunction(()=>document.getElementById("roundName").innerText.includes("02"));
    await target("X");
    await page.locator("#nextLevel").waitFor({timeout:11000});
    assert.match(await page.innerText("#endTitle"),/complete/);
    if(process.env.SMOKE_SCREENSHOT)await page.screenshot({path:process.env.SMOKE_SCREENSHOT});
    await page.click("#nextLevel");
    assert.equal(await page.innerText("#levelNumber"),"02");
    await page.click("#partyLink");
    await page.locator("#solo").waitFor();
    await page.click("#echoLink");
    await page.locator("#echoBoard").waitFor();
    assert.deepEqual(errors, []);
    console.log("PASS offline packaged launch, isolation, keys, reset, language, rewind, exit, next level and party",executablePath);
  } finally {
    await app?.close();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}
smoke().catch(err=>{console.error(err);process.exitCode=1});
