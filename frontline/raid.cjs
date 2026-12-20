// Drive only real controls, advance browser time in 100 ms steps for repeatable aim.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const fs=require('node:fs'),assert=require('node:assert/strict')
const dir=path.resolve(process.env.EVIDENCE_DIR||'output/raid')
async function raid(p){
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^(https?|wss?):/.test(r.url()))errors.push(r.url())})
 const step=async ms=>{for(;ms>0;ms-=100)await p.clock.fastForward(Math.min(ms,100))}
 const shot=async id=>{await p.screenshot({path:path.join(dir,id+'.png')});console.log(id,await p.innerText('#mission'),await p.innerText('#clock'))}
 const press=k=>p.keyboard.press(k)
 const walk=async(k,ms)=>{await p.keyboard.down(k);await step(ms);await p.keyboard.up(k)}
 const click=k=>p.locator(k).click({force:true,timeout:6000})
 await p.context().setOffline(true)
 await p.clock.install({time:new Date('2026-12-20T12:00:00Z')})
 await p.clock.pauseAt(new Date('2026-12-20T12:00:01Z'))
 await p.reload()
 await step(100)
 await click('#start');await step(100)
 await click('[data-buy="factory"]')
 await press('Tab');await step(600)
 await shot('deploy')
 await walk('d',4700)
 await walk('w',4700)
 await press('q')
 await walk('w',3100)
 await walk('j',875)
 await shot('flank')
 await press('e')
 await walk('Enter',1900)
 await shot('disable')
 assert.match(await p.innerText('#mission'),/敌方停电/)
 await press('Tab');await step(500)
 await click('[data-buy="tank"]')
 await click('#rush');await step(450)
 await shot('return')
 assert.match(await p.innerText('#notice'),/全军/)
 assert.deepEqual(errors,[])
 console.log('PASS infiltrate as Kestrel, grenade and rifle, disable reactor, return to RTS and advance')
}
module.exports=raid
if(require.main===module)(async()=>{
 fs.mkdirSync(dir,{recursive:true})
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN})
 try{
 const p=await b.newPage({offline:true,viewport:{width:1280,height:740}})
 await p.goto(pathToFileURL(path.resolve('desktop/game/index.html')).href)
 await raid(p)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
