const {chromium}=require('playwright'), assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
require('node:fs').mkdirSync('output/echo-proof',{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
const p=await b.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.clock.install({time:new Date("2026-12-20T15:00:00Z")});await p.clock.pauseAt(new Date("2026-12-20T15:00:02Z"));
await p.goto(pathToFileURL(path.resolve('output/play/index.html')).href);
const maps=await p.evaluate(()=>window.ECHO_LEVELS);
const snap=async id=>p.screenshot({path:'output/echo-proof/mobile-'+id+'.png',fullPage:true});
await p.clock.fastForward(90);await snap('start');
const go=async (map,ch)=>{
const b=await p.locator('#echoBoard').boundingBox(),n=map.join('').indexOf(ch);
await p.touchscreen.tap(b.x+(30+44*(n%15+.5))*b.width/720,b.y+(136+44*(Math.floor(n/15)+.5))*b.height/552);
};
const advance=async (fn,limit=100)=>{
  for(let i=0;i<limit;i++){if(await fn())return;await p.clock.fastForward(110);}
  throw Error(await p.innerText('#console')+' '+await p.innerText('#notice'))
};
for(const [i,{map}] of maps.entries()){
  console.log("Level",i+1);
  if(i===3){await go(map,'*');await advance(()=>p.locator('#prize').innerText().then(t=>t==='★'))}
  for(const ch of map.join('').includes('b')?['a','b']:['a']){
    if(i===2&&ch==='b'){await go(map,'*');await advance(()=>p.locator('#prize').innerText().then(t=>t==='★'))}
    await go(map,ch);await advance(()=>p.locator('#record').isEnabled());await p.locator('#record').tap();await p.clock.fastForward(120);
  }
  if(i<2){await go(map,'*');await advance(()=>p.locator('#prize').innerText().then(t=>t==='★'))}
  await go(map,'X');await advance(()=>p.locator('#ending').isVisible());
  await snap('win'+i);console.log(await p.innerText('#summary'));assert.match(await p.innerText('#endTitle'),/成功/);assert.equal(await p.innerText('#prize'),'★');
  await p.locator('#nextLevel').tap();
}
await p.keyboard.press('ArrowUp');await advance(()=>p.locator('#ending').isVisible());
assert.match(await p.innerText('#endTitle'),/时间到了/);await p.locator('#nextLevel').tap();
await p.reload();assert.equal(await p.locator('#stations .finished').count(),4);
assert.deepEqual(errors,[]);console.log("All stars, timeout, retry and medal persistence PASS");
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
