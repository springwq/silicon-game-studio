// Offline duel. Use visible HUD state and real input only, including pointer-lock turns.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const cpu=process.env.CPU_RENDER==='1'
const reduced=process.env.REDUCED_MOTION==='1'
const dir=path.resolve(process.env.EVIDENCE_DIR||'output/combat'+(cpu?'-cpu':'')+(reduced?'-reduced':''))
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
   const frame=await p.screenshot({path:path.join(dir,id+'.png')})
   if(id.startsWith('exchange-')||id.startsWith('loss-')){
     // At this fixed angle, the road and defenders should stay dark even under tank fire.
     const hot=await p.evaluate(async encoded=>{
       const png=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
       const img=await createImageBitmap(new Blob([png],{type:'image/png'}))
       const ctx=new OffscreenCanvas(80,48).getContext('2d')
       ctx.drawImage(img,img.width*.38,img.height*.375,img.width*.24,img.height*.25,0,0,80,48)
       img.close()
       const pixels=ctx.getImageData(0,0,80,48).data
       let bright=0
       for(let i=0;i<pixels.length;i+=4)if(pixels[i]>186)bright++
       return bright/(80*48)
     },frame.toString('base64'))
     console.log(id,'bright red coverage',hot.toFixed(3))
     assert.ok(hot<.80,'A close blast washed out the target in '+id)
   }
   console.log(id,await p.innerText('#helmet'),await cue(),await directions())
 }
 const hold=async(k,n)=>{await p.keyboard.down(k);await tick(n);await p.keyboard.up(k)}
 await tick(80)
 if(cpu)assert.equal(await p.getAttribute('#view','data-render'),'cpu')
 await p.locator('#start').click({force:true});await tick(150)
 const hero=p.locator('[data-class="heavy"]')
 await hero.click({force:true});await tick(550)
 assert.ok(await p.evaluate(()=>!!document.pointerLockElement))
 await hold('w',2750);await p.keyboard.press('q');await p.keyboard.down('w')
 for(let i=1;i<=32;i++){
   await tick(50)
   if(i%2===0&&i>=22)await snap('incoming-'+i)
 }
 await p.keyboard.up('w');await hold('d',150)
 await snap('front');assert.equal(await cue(),'')
 assert.ok((await directions()).some(a=>Math.abs(a)<10))
 await hold('Enter',50);await snap('hit');assert.equal(await cue(),'hit')
 await tick(200);assert.equal(await cue(),'')
 await hold('i',40);await tick(50);await hold('Enter',50);await snap('head')
 assert.equal(await cue(),'head')
 for(let i=0;i<17&&await cue()!=='kill';i++){
   await hold('Enter',100)
   await snap('exchange-'+i)
 }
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
 // Use an independent run so the last mouse turn cannot alter the fatal approach.
 await p.keyboard.press('p')
 for(const id of ['menu','start']){
   await p.locator('#'+id).click({force:true})
   await tick(100)
 }
 await hero.click({force:true});await tick(550)
 assert.ok(await p.isVisible('#helmet'))
 await p.keyboard.down('w')
 for(let i=0;i<500&&await p.isVisible('#helmet');i++)await tick(25)
 await p.keyboard.up('w')
 assert.ok(await p.isVisible('#take'))
 assert.ok(await p.isHidden('#veil'))
 for(let i=0;i<10;i++){
   await snap('loss-'+i)
   await tick(25)
 }
 await tick(300);await snap('overview')
 assert.ok(await hero.isDisabled())
 assert.deepEqual(errors,[])
 console.log('PASS offline duel, impact priority, direction and view reset')
}
module.exports=duel
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:cpu?['--disable-webgl']:[]})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},offline:true,reducedMotion:reduced?'reduce':'no-preference'})
 await p.goto(require('node:url').pathToFileURL(path.resolve('desktop/game/index.html')).href)
 await duel(p)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
