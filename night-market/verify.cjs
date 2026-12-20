/* Browser acceptance; not required to play.
   In an isolated checkout: npm install --no-save playwright && npx playwright install chromium
   Test source: node night-market/verify.cjs
   Test bundled HTML: APP_URL="file:///absolute/path/to/build/index.html" node night-market/verify.cjs
   Optionally set PLAYWRIGHT_PACKAGE, CHROMIUM_BIN, or EVIDENCE_DIR. APP_URL may also be a local dev server. */
"use strict";
const assert = require("node:assert/strict");
const {mkdirSync, writeFileSync} = require("node:fs");
const {join, resolve, posix} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium, devices} = require(process.env.PLAYWRIGHT_PACKAGE || "playwright");

const dir = resolve(process.env.EVIDENCE_DIR || join(__dirname, "test-results"));
const app = new URL(process.env.APP_URL || pathToFileURL(join(__dirname, "index.html")));
const isFile = app.protocol === "file:";
assert.ok(isFile ||
  (/^https?:$/.test(app.protocol) && ["localhost","127.0.0.1","[::1]"].includes(app.hostname)),
  "Use file:// or a loopback development URL.");
app.searchParams.set("test","1");
app.searchParams.set("seed","4242");
mkdirSync(dir, {recursive:true});
const audit = {target:app.protocol, browser:null, checks:[], httpOrWsAttempts:[], pageErrors:[]};
const pass = (label, evidence = {}) => {
  audit.checks.push({label,...evidence});
  console.log("PASS", label, JSON.stringify(evidence));
};
const state = p => p.evaluate(() => window.NightMarketTest.snapshot());
const waitState = (p,f,arg,timeout=21500) => p.waitForFunction(f,arg,{timeout});
const labelFor = n => String(n+1).padStart(2,"0");
const click = (p,s) => p.locator(s).click();
const visible = (p,s,timeout=23000) => p.locator(s).waitFor({state:"visible",timeout});
const hidden = (p,s,timeout=5000) => p.locator(s).waitFor({state:"hidden",timeout});
const text = async (p,s) => (await p.locator(s).textContent()).trim();
const photo = (p,n) => p.screenshot({path:join(dir,n),fullPage:true});
const score = async p => [+(await text(p,"#score-a")),+(await text(p,"#score-b"))];
const browserPromise = chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});

async function newOfflineContext(browser, opts={}) {
  const context = await browser.newContext({...opts, offline:isFile, serviceWorkers:"block"});
  // The optional loopback preview only permits static bootstrap files; the file://
  // path permits NO network and intentionally accepts local file/data/blob URLs.
  const staticUrls = new Set([app.pathname,
    ...["index.html","style.css","scene.js","behavior.js","game.js","favicon.ico"]
      .map(x=>posix.join(posix.dirname(app.pathname),x)), "/favicon.ico"]);
  const allowed = req => {
    const url = new URL(req.url());
    return !isFile && url.origin === app.origin && req.method()==="GET" &&
      staticUrls.has(url.pathname) && ["document","script","stylesheet","image","other"].includes(req.resourceType());
  };
  await context.route(/^https?:\/\//, async route => {
    if (allowed(route.request())) return route.continue();
    audit.httpOrWsAttempts.push(route.request().url());
    await route.abort("blockedbyclient");
  });
  await context.routeWebSocket(/^wss?:\/\//, async route => {
    audit.httpOrWsAttempts.push(route.url());
    await route.close({code:1000,reason:"offline test"});
  });
  await context.addInitScript(() => {
    window.__offlineDenied = [];
    document.addEventListener("securitypolicyviolation",event=>{
      if (/^(?:https?|wss?):\/\//.test(event.blockedURI)) window.__offlineDenied.push(event.blockedURI);
    });
  });
  const page = await context.newPage();
  page.on("pageerror",e=>audit.pageErrors.push(String(e)));
  await page.goto(app.href);
  await page.click("#partyLink");
  if (isFile) assert.equal(await page.evaluate(()=>navigator.onLine),false);
  return {page,context};
}

async function canvasPoint(p, x, y, touch=false) {
  const c = p.locator("#market");
  await c.scrollIntoViewIfNeeded();
  const box = await c.boundingBox();
  assert.ok(box,"ready world canvas");
  const xx = box.x+box.width*x/640, yy = box.y+box.height*y/400;
  if (touch) await p.touchscreen.tap(xx,yy);
  else await p.mouse.click(xx,yy);
}

async function collectAndLeave(p, initial, leave) {
  for (const [i,s] of initial.targets.entries()) {
    await canvasPoint(p,s.x,s.y);
    await waitState(p,n=>window.NightMarketTest.snapshot().stamps.length>=n,i+1,9500);
  }
  assert.equal((await state(p)).escaped,false,"A stationary second stamp is not street exit");
  if (leave) {
    const last = initial.targets.at(-1);
    await canvasPoint(p,last.x, Math.min(350,last.y+72));
    await waitState(p,()=>window.NightMarketTest.snapshot().escaped,undefined,4400);
  }
}

async function handAndVote(p, guess) {
  await visible(p,"#handover");
  assert.equal(await p.locator("#app").isVisible(),false,"Handover covers private app surface");
  assert.equal(await p.locator("#market").isVisible(),false,"Handover hides canvas");
  assert.equal(await p.locator("#mission").isVisible(),false,"Handover hides task");
  assert.equal(await p.locator("#real-id").isVisible(),false,"Handover hides answer");
  assert.equal(await p.locator("#voting").isVisible(),false);
  assert.doesNotMatch(await p.locator("body").innerText(),/你的编号|你的任务|真身是|真人编号/);
  await photo(p,"03-handover.png");
  await click(p,"#receive");
  await visible(p,"#audience-tools",5000);
  assert.equal(await p.locator("#mission").isVisible(),false);
  assert.equal(await p.locator("#result").isVisible(),false);
  assert.equal(await p.locator("#voting").isVisible(),false);
  await click(p,"#audience-rate");
  await photo(p,"04-blind-watch.png");
  await visible(p,"#voting");
  assert.equal((await state(p)).watchComplete,true);
  assert.equal(await p.locator("#result").isVisible(),false);
  assert.equal(await p.locator("#reveal").isEnabled(),false);
  assert.equal(await p.locator("#votes button").count(),6);
  await click(p,`#votes button[data-id="${guess}"]`);
  assert.equal(await p.locator("#result").isVisible(),false,"Selecting alone never reveals the answer");
  await click(p,"#reveal");
  await visible(p,"#locked-votes",3000);
  assert.equal(await p.locator("#result").isVisible(),false,"Answer stays hidden during the lock beat");
  await visible(p,"#result",5000);
  assert.equal(await text(p,"#suspect-id"),guess);
}

(async () => {
  const browser=await browserPromise;
  try {
    audit.browser = browser.version();
    const {page:p,context} = await newOfflineContext(browser,{viewport:{width:1440,height:980}});
    assert.match(await p.title(),/Midnight Echo/);
    assert.equal(await p.locator("#start").isVisible(),true);
    assert.equal(await p.locator("#solo").isVisible(),true);
    await photo(p,"01-lobby.png");
    await click(p,"#start");
    await waitState(p,()=>window.NightMarketTest.snapshot().phase==="play",undefined,4000);
    const first=await state(p);
    assert.equal(first.positions.length,6);
    assert.equal(first.targets.length,2);
    assert.notEqual(first.targets[0].id,first.targets[1].id);
    const lantern=first.events.find(e=>e.kind==="lantern");
    assert.ok(lantern && lantern.at>0 && lantern.at<18,"round includes a timed lantern route");
    assert.equal(first.events.filter(e=>e.kind==="bell").length,2);
    assert.deepEqual(await score(p),[0,0]);
    assert.match(await text(p,"#roles"),/A\s*潜入.*B\s*巡夜/);
    await p.keyboard.down("ArrowDown");
    const pos=first.positions[first.player];
    await waitState(p,q=>window.NightMarketTest.snapshot().positions.some((r,i)=>
      i===window.NightMarketTest.snapshot().player && r.y>q.y+.5),pos,1500);
    await p.keyboard.up("ArrowDown");
    await p.keyboard.press("Space");
    await collectAndLeave(p,first,true);
    await photo(p,"02-private-escape.png");
    await waitState(p,at=>window.NightMarketTest.snapshot().t>=at,lantern.at);
    assert.ok(await p.locator("#market").isVisible(),"lantern parade shares the playable street");
    await photo(p,"02b-lantern-route.png");
    const miss=labelFor((first.player+1)%6);
    await handAndVote(p,miss);
    assert.equal(await text(p,"#real-id"),labelFor(first.player));
    assert.match(await text(p,"#outcome"),/成功|潜入.*赢/);
    assert.deepEqual(await score(p),[1,0]);
    pass("party: two stamps and exit, privacy curtain, blind playback, wrong guess awards runner", {round:1,score:[1,0]});

    const jump = p.locator("#evidence button").first();
    assert.ok(await jump.isVisible(),"key-moment replay action displayed");
    await jump.click();
    await visible(p,"#replay-tools",3500);
    const at=await text(p,"#replay-time");
    assert.match(at,/\d{2}\.\d{2}s/);
    await click(p,"#close-replay");
    await jump.click();
    assert.equal(await text(p,"#replay-time"),at);
    await click(p,"#close-replay");
    assert.deepEqual(await score(p),[1,0],"replay must not award a second point");
    await photo(p,"05-party-result.png");
    pass("party: repeatable exact-second replay leaves score unchanged",{at});

    await click(p,"#retry");
    await waitState(p,()=>window.NightMarketTest.snapshot().phase==="play",undefined,4000);
    const second=await state(p);
    assert.notEqual(second.player,first.player);
    assert.deepEqual(await score(p),[1,0]);
    assert.match(await text(p,"#roles"),/B\s*潜入.*A\s*巡夜/);
    await collectAndLeave(p,second,true);
    await handAndVote(p,labelFor(second.player));
    assert.equal(await text(p,"#real-id"),labelFor(second.player));
    assert.match(await text(p,"#outcome"),/抓|识破|暴露|巡夜.*赢/);
    assert.deepEqual(await score(p),[2,0]);
    pass("party: role swapped, count retained, matching guess awards new watcher",{round:2,score:[2,0]});
    audit.httpOrWsAttempts.push(...await p.evaluate(()=>window.__offlineDenied));
    await context.close();

    const mobile = await newOfflineContext(browser,devices["Pixel 7"]);
    const m=mobile.page;
    assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await m.locator("#solo").tap();
    const solo=await state(m);
    await canvasPoint(m,solo.targets[0].x,solo.targets[0].y,true);
    await waitState(m,()=>window.NightMarketTest.snapshot().stamps.length===1,undefined,9500);
    await m.locator("#stop").tap();
    const deadline=Date.now()+24000;
    for (;;) {
      assert.ok(Date.now()<deadline,"solo result did not arrive before deadline");
      assert.equal(await m.locator("#voting").isVisible(),false,"solo must never solicit self-vote");
      assert.equal(await m.locator("#handover").isVisible(),false,"solo must never use handover");
      if (await m.locator("#result").isVisible()) break;
      const s=await state(m);
      assert.ok(["play","result"].includes(s.phase),"solo should go from play straight to result");
      await m.waitForTimeout(175);
    }
    assert.match(await text(m,"#detector-label"),/巡夜猫/);
    assert.match(await text(m,"#outcome-explanation"),/.{4,}/);
    assert.match(await text(m,"#stamp-count"),/1\s*\/\s*2/);
    await photo(m,"06-mobile-solo.png");
    await m.locator("#retry").tap();
    assert.notEqual((await state(m)).player,solo.player);
    assert.equal(await m.locator("#scoreboard").isVisible(),false);
    pass("solo: 390-ish touch viewport, one stamp fails with a reason, no self vote, direct retry");
    audit.httpOrWsAttempts.push(...await m.evaluate(()=>window.__offlineDenied));
    await mobile.context.close();

    assert.deepEqual(audit.pageErrors,[]);
    assert.deepEqual(audit.httpOrWsAttempts,[]);
    pass(isFile ? "file:// with offline:true, zero HTTP(S)/WS(S) attempts" : "loopback static bootstrap only; zero runtime HTTP(S)/WS(S) attempts");
  } finally {
    writeFileSync(join(dir,"browser-acceptance.json"),JSON.stringify(audit,null,2)+"\n");
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
