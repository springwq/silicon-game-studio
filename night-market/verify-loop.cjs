const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require('node:url'), path=require('node:path'),fs=require('node:fs');
const out=path.resolve(process.argv[3]||"output/echo-proof");
fs.mkdirSync(out,{recursive:true});
const play=async(p)=>{
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const snap=n=>p.screenshot({path:path.join(out,n+'.png'),fullPage:true});
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'night-market/index.html')).href);
  await p.locator('#echoBoard').waitFor();
  await snap('opening');
  await p.click('#language');assert.equal(await p.locator('#language').innerText(),'中文');
  const maps=await p.evaluate(()=>window.ECHO_LEVELS);
  const cell=async ch=>{
    const n=maps[0].map.join('').indexOf(ch);
    const b=await p.locator('#echoBoard').boundingBox();
    await p.mouse.click(b.x+b.width*(30+(n%15+.5)*44)/720,b.y+b.height*(136+(Math.floor(n/15)+.5)*44)/552);
  };
  await cell('a');await p.waitForSelector('#record:not(:disabled)',{timeout:9200});
  await snap('plate');await p.keyboard.press('Space');await p.waitForFunction(()=>document.getElementById('roundName').textContent.includes('02'));
  await cell('X');await p.locator('#nextLevel').waitFor({timeout:11500});await snap('victory');
  await p.click('#nextLevel');await p.keyboard.press('r');
  assert.equal(await p.locator('#levelNumber').innerText(),'02');
  await p.click('#partyLink');await p.locator('#start').waitFor();await p.click('#echoLink');
  await p.locator('#echoBoard').waitFor();assert.deepEqual(errors,[]);
  console.log('PASS offline, click movement, hold plate, rewind, exit, language, next, reset, party');
};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});try{
const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});await play(p);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
