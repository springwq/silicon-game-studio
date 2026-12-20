// Offline duel. Use visible HUD state and real input only, including pointer-lock turns.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const cpu=process.env.CPU_RENDER==='1'
const dir=path.resolve(process.env.EVIDENCE_DIR||(cpu?'output/combat-cpu':'output/combat'))
async function duel(p){
 fs.mkdirSync(dir,{recursive:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.context().setOffline(true)
 await p.clock.install({time:new Date('2026-12-20T12:00:00Z')})
 await p.clock.pauseAt(new Date('2026-12-20T12:00:01Z'))
 await p.reload()
 const tick=async n=>{for(;n>0;n-=50)await p.clock.fastForward(Math.min(n,50))}
 const cue=()=>p.getAttribute('#impact','data-cue',{timeout:1200})
 const directions=()=>p.locator('#threats path').evaluateAll(paths=>paths.map(el=>Math.round(el.transform.baseVal.getItem(0).angle)))
 const snap=async id=>{
   await p.screenshot({path:path.join(dir,id+'.png')})
   console.log(id,await p.innerText('#helmet'),await cue(),await directions())
 }
 const hold=async(k,n)=>{await p.keyboard.down(k);await tick(n);await p.keyboard.up(k)}
 await tick(80)
 if(cpu)assert.equal(await p.getAttribute('#view','data-render'),'cpu')
 await p.locator('#start').click({force:true});await tick(150)
 const hero=p.locator('[data-class="heavy"]')
 await hero.click({force:true});await tick(550)
 assert.ok(await p.evaluate(()=>!!document.pointerLockElement))
 await hold('w',2750);await p.keyboard.press('q');await hold('w',1600);await hold('d',150)
 await snap('front');assert.equal(await cue(),'')
 assert.ok((await directions()).some(a=>Math.abs(a)<10))
 await hold('Enter',50);await snap('hit');assert.equal(await cue(),'hit')
 await tick(200);assert.equal(await cue(),'')
 await hold('i',40);await tick(50);await hold('Enter',50);await snap('head')
 assert.equal(await cue(),'head')
 for(let i=0;i<17&&await cue()!=='kill';i++)await hold('Enter',100)
 await snap('kill');assert.equal(await cue(),'kill')
 await hold('Enter',200);assert.equal(await cue(),'kill')
 const box=await hero.boundingBox()
 const origin=box?box.x+box.width/2:80
 for(const [i,id] of ['left','rear','right'].entries()){
   await p.mouse.move(origin+(i+1)*561,330,{steps:4})
   await tick(50);await snap(id)
   assert.ok((await directions()).some(a=>Math.cos(a*Math.PI/180+(i+1)*Math.PI/2)>.95))
 }
 await p.keyboard.press('Tab');await tick(250)
 assert.equal(await cue(),'');assert.deepEqual(await directions(),[])
 await p.keyboard.press('Tab');await tick(100)
 assert.equal(await cue(),'')
 assert.deepEqual(errors,[])
 console.log('PASS offline duel, impact priority, direction and view reset')
}
module.exports=duel
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:cpu?['--disable-webgl']:[]})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},offline:true,reducedMotion:'reduce'})
 await p.goto(require('node:url').pathToFileURL(path.resolve('desktop/game/index.html')).href)
 await duel(p)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
