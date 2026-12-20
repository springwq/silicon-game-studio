// Open the real unpacked binary with a disposable profile, never the player's save.
const { _electron: electron } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

async function smoke() {
  const binary =
    process.platform === "darwin"
      ? (process.arch === "arm64" ? "mac-arm64" : "mac") +
        "/Silicon Game Studio.app/Contents/MacOS/Silicon Game Studio"
      : "win-unpacked/Silicon Game Studio.exe";
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "studio-smoke-"));
  let app;
  try {
    app = await electron.launch({
      executablePath: path.resolve("dist", binary),
      args: ["--user-data-dir=" + profile],
      timeout: 30000,
    });
    const page = await app.firstWindow();
    await page.context().setOffline(true);
    await page.reload();
    await page.locator("#office").waitFor();
    assert.match(await page.title(), /硅基游戏社/);
    assert.equal(await page.evaluate(() => typeof window.require), "undefined");
    await page.locator("#settings").click();
    await page.locator("#modal").waitFor();
    console.log("Packaged game opened offline and responded to input:", binary);
  } finally {
    await app?.close();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}
smoke().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
