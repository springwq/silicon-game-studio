"use strict";

// Isolated browser/media acceptance fixture. Never sends data or opens a user session.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {mkdtemp, mkdir, rm, stat} = require("node:fs/promises");
const {tmpdir} = require("node:os");
const {join} = require("node:path");
const {execFile} = require("node:child_process");
const {promisify} = require("node:util");
const {chromium} = require("playwright");
const run = promisify(execFile);

test("Chromium downloads standalone blind video with 18s canvas and only synthesized bells", {timeout:50000}, async () => {
  const temp = !process.env.NIGHT_MARKET_EVIDENCE_DIR;
  const dir = temp ? await mkdtemp(join(tmpdir(),"night-market-camera-")) : process.env.NIGHT_MARKET_EVIDENCE_DIR;
  await mkdir(dir,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_BIN || "/usr/bin/chromium",
    args:["--no-sandbox","--disable-dev-shm-usage"],headless:true});
  try {
    const context = await browser.newContext({acceptDownloads:true, viewport:{width:800,height:520}});
    const page = await context.newPage();
    const errors = [];
    const remote = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", req => { if (/^https?:/.test(req.url())) remote.push(req.url()); });
    await context.setOffline(true);
    await page.setContent('<button id="download">Download</button><div id="status"></div>');
    await page.addScriptTag({path:join(__dirname,"blind.js")});
    await page.evaluate(() => {
      document.querySelector("#download").addEventListener("click", async () => {
        try {
          const clip = await NightMarketBlind.exportClip({width:640,height:400,
            drawFrame(ctx,t) {
              ctx.fillStyle = "#161a36"; ctx.fillRect(0,0,640,400);
              ctx.fillStyle = "#f0cc8e"; ctx.font = "20px monospace";
              for (let i = 0; i < 6; i++) {
                const x = 80 + i * 82 + 25 * Math.sin(i + t);
                const y = 140 + 32 * Math.cos(i + t);
                ctx.fillRect(x,y,20,15);
                ctx.fillText(String(i+1).padStart(2,"0"),x,y-5);
              }
            }
          });
          NightMarketBlind.downloadClip(clip);
          document.querySelector("#status").textContent = clip.mime;
        } catch (e) {
          document.querySelector("#status").textContent = "ERROR: " + e.message;
          throw e;
        }
      });
    });
    const promise = page.waitForEvent("download",{timeout:30000});
    await page.locator("#download").click();
    const download = await promise;
    const filename = download.suggestedFilename();
    assert.match(filename,/^night-market-blind\.(webm|mp4)$/);
    const path = join(dir,"fixture-" + filename);
    await download.saveAs(path);
    const info = await stat(path);
    assert.ok(info.size >= 4000);
    const probe = JSON.parse((await run("ffprobe",["-v","error","-show_entries",
      "stream=codec_name,codec_type,width,height:format=duration",
      "-of","json",path])).stdout);
    const {stdout: waveform} = await run("ffmpeg",["-v","error","-i",path,"-vn","-ac","1",
      "-ar","8000","-f","s16le","pipe:1"],{encoding:"buffer",maxBuffer:4 * 1024 * 1024});
    function energy(from,to) {
      let sum = 0, n = 0;
      for(let sample=Math.round(from*8000);sample<Math.min(waveform.length/2,Math.round(to*8000));sample++){
        const value=waveform.readInt16LE(sample*2);sum+=value*value;n++;
      }
      assert.ok(n>0);
      return Math.sqrt(sum/n);
    }
    const hits=[energy(5.08,5.60),energy(11.08,11.60)];
    const rest=[energy(2,3),energy(7,8),energy(13,14)];
    const video = probe.streams.find(x=>x.codec_type==="video");
    assert.equal(video.width,640); assert.equal(video.height,400);
    assert.ok(probe.streams.some(x=>x.codec_type==="audio"));
    const seconds=Number(probe.format.duration || (waveform.length/2)/8000);
    assert.ok(seconds >= 17.5 && seconds <= 18.7,"duration " + seconds);
    assert.ok(hits.every(value=>value>100),"expected both bell peaks");
    assert.ok(rest.every(value=>value<50),"expected synthetic silence between bells");
    assert.deepEqual(errors,[]);
    assert.deepEqual(remote,[]);
    console.log(JSON.stringify({fixture:path,mime:await page.locator("#status").textContent(),bytes:info.size,seconds,streams:probe.streams,hits,rest,remote}));
    if (filename.endsWith(".mp4")) {
      const {stdout} = await run(process.execPath,[join(__dirname,"astra-review.cjs"),path,"--check"]);
      assert.equal(stdout,"");
    }
  } finally {
    await browser.close();
    if (temp) await rm(dir,{recursive:true,force:true});
  }
});

