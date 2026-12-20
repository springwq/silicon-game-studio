// Follow only the visible compass and orders. No simulation state or scripted world coordinates.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const fs=require('node:fs'),assert=require('node:assert/strict')
const dir=path.resolve(process.env.EVIDENCE_DIR||'output/guide')
async function guide(p){
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
 await p.context().setOffline(true)
 await p.clock.install({time:new Date('2026-12-20T12:00:00Z')})
 await p.clock.pauseAt(new Date('2026-12-20T12:00:01Z'))
 await p.reload()
 const step=async ms=>{for(;ms>0;ms-=100)await p.clock.fastForward(Math.min(ms,100))}
 const key=k=>p.keyboard.press(k)
 const hold=async(k,ms)=>{await p.keyboard.down(k);await step(ms);await p.keyboard.up(k)}
 const click=k=>p.locator(k).click({force:true,timeout:3000})
 const snap=async id=>{
   await p.screenshot({path:path.join(dir,id+'.png')})
   console.log(id,await p.innerText('#clock'),await p.innerText('#mission'),await p.innerText('#foe'))
 }
 await step(100);await click('#start');await step(300)
 for(const width of [960,1280,1920]){
   await p.setViewportSize({width,height:Math.max(600,width*9/16)})
   for(const lang of ['zh','en']){
     await step(300)
     assert.match(await p.innerText('#mission'),lang==='en'?/Kestrel/:/飞隼/)
     assert.equal(await p.locator('#roster .lead').count(),1)
     assert.equal(await p.locator('#rush.breach').count(),0)
     await snap(lang+width)
     await click('#language')
   }
 }
 await click('#rush');assert.match(await p.innerText('#notice'),/护盾/)
 await key('g');assert.match(await p.innerText('#notice'),/护盾/)
 await click('#pause');await click('#menu')
 await p.setViewportSize({width:1280,height:720})
 await click('#start');await step(400);await click('#roster .lead');await step(650)
 const marker=()=>p.locator('#bearing').evaluate(el=>({
   offset:(el.getBoundingClientRect().left+el.offsetWidth/2)/innerWidth-.5,
   label:el.innerText,meters:parseInt(el.innerText.match(/(\d+)m/)?.[1])
 }))
 async function face(){
   for(let n=0;n<5;n++){
     const {offset}=await marker()
     if(Math.abs(offset)<.002)return
     await hold(offset<0?'j':'l',Math.round(Math.abs(offset)*1000/(.22*1.8)))
     await step(40)
   }
   assert.fail('cannot center '+JSON.stringify(await marker()))
 }
 await snap('entry')
 for(const [i,label] of [/右翼/,/通道/].entries()){
   assert.match((await marker()).label,label)
   await face();await snap('turn'+i)
   for(let n=0;n<22&&label.test((await marker()).label);n++)await hold('w',400)
 }
 assert.match((await marker()).label,/电厂/)
 await face();await snap('reactor')
 assert.match(await p.innerText('#helmet'),/190/)
 await key('e');await hold('Enter',1900);await snap('offline')
 assert.match(await p.innerText('#mission'),/敌方停电/)
 await key('g');await step(300);await snap('order')
 assert.match(await p.innerText('#notice'),/已下令总攻/)
 assert.match(await p.innerText('#mission'),/Tab/)
 await key('Tab');await step(600);await snap('return')
 assert.ok(await p.locator('#rush.breach').isVisible())
 for(let i=0;i<36&&await p.locator('#veil').isHidden();i++)await step(1000)
 await snap('finish')
 assert.match(await p.innerText('#title'),/行动成功/)
 assert.deepEqual(errors,[])
 console.log('PASS offline guided first assault and victory')
}
module.exports=guide
if(require.main===module)(async()=>{
 fs.mkdirSync(dir,{recursive:true})
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN})
 try{
   const p=await b.newPage({offline:true})
   await p.goto(pathToFileURL(path.resolve('desktop/game/index.html')).href)
   await guide(p)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
