// Offline first-person identification, using only player inputs and the rendered HUD.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const cpu=process.env.CPU_RENDER==='1'
const dir=path.resolve(process.env.EVIDENCE_DIR||'output/markers'+(cpu?'-cpu':''))
async function markers(p){
 fs.mkdirSync(dir,{recursive:true})
 const errors=[],log=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setViewportSize({width:1280,height:720})
 await p.context().setOffline(true)
 await p.clock.install({time:new Date('2026-12-20T12:00:00Z')})
 await p.clock.pauseAt(new Date('2026-12-20T12:00:01Z'))
 const tick=async ms=>{for(;ms>0;ms-=50)await p.clock.fastForward(Math.min(ms,50))}
 const hold=async(key,ms)=>{await p.keyboard.down(key);await tick(ms);await p.keyboard.up(key)}
 const click=id=>p.locator(id).click({force:true,timeout:3000})
 const snap=id=>p.screenshot({path:path.join(dir,id+'.png')})
 const read=()=>p.locator('.unit-mark:visible').evaluateAll(els=>els.map(el=>{
   const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
   return {kind:el.dataset.kind,enemy:el.classList.contains('enemy'),portrait:el.classList.contains('face'),
     x,y,d:Math.hypot(x-innerWidth/2,y-innerHeight/2),opacity:+getComputedStyle(el).opacity}
 }))
 async function start(hero,rush=false){
   await p.reload();await tick(150)
   assert.equal(await p.getAttribute('#view','data-render'),cpu?'cpu':'webgl2')
   await click('#start');await tick(250)
   if(rush){await click('#rush');await tick(1800)}
   await click('[data-class='+hero+']');await tick(600)
 }
 await start('heavy')
 await p.keyboard.down('w');await tick(2750);await p.keyboard.press('q')
 const seen=new Set()
 for(let i=0;i<36;i++){
   await tick(50)
   const frame=await read()
   log.push(frame)
   for(const mark of frame.filter(m=>m.enemy)){
     assert.ok(['heavy','engineer','assault'].includes(mark.kind))
     if(!seen.has(mark.kind)){
       const icon=await p.locator('.unit-mark.enemy[data-kind='+mark.kind+']').first().evaluate(el=>{
         const mask=getComputedStyle(el,'::before')
         const shop=document.querySelector('[data-buy='+el.dataset.kind+']')
         return mask.width==='16px'&&mask.maskImage!=='none'&&mask.maskImage===getComputedStyle(shop).getPropertyValue('--icon').trim()
       })
       assert.ok(icon,'Infantry should use the corresponding shop icon')
       await snap('enemy-'+mark.kind)
       seen.add(mark.kind)
     }
   }
 }
 await p.keyboard.up('w')
 await snap('front')
 console.log('Infantry',...seen)
 assert.equal(seen.size,3)
 await p.keyboard.down('Enter')
 // Recoil moves the whole scene. Check against the moving health strips.
 for(let i=0;i<25;i++){
   await tick(16)
   const frame=await read()
   log.push(frame)
   for(const kind of seen){
     const b=frame.find(m=>m.enemy&&m.kind===kind)
     assert.ok(b&&b.opacity===1,'Missing or faded '+kind+' at frame '+i)
   }
   const aligned=await p.locator('#ink').evaluate((ink,marks)=>{
     const g=ink.getContext('2d')
     return marks.every(({x,y})=>[-4,0,4].some(dx=>{
       const [r,gc,b]=g.getImageData(Math.round(x+dx),Math.round(y+15),1,1).data
       return r>230&&gc<115&&b<90
     }))
   },frame.filter(m=>m.enemy))
   assert.ok(aligned,'Marker detached from enemy health at frame '+i)
 }
 console.log('All three infantry markers aligned over 25 firing frames')
 await snap('fire')
 await p.keyboard.up('Enter')
 await p.keyboard.down('w')
 for(let i=0;i<160&&await p.isVisible('#helmet');i++)await tick(100)
 await p.keyboard.up('w');await tick(600)
 assert.ok(await p.isVisible('#take'))
 assert.deepEqual(await read(),[])
 await snap('loss')
 await start('heavy',true)
 let mixed=false,faded=false,portrait=false
 await p.keyboard.down('j');await tick(200);await p.keyboard.up('j')
 await p.keyboard.down('w')
 for(let i=0;i<105&&await p.isVisible('#helmet');i++){
   await tick(50)
   const frame=await read(),allies=frame.filter(m=>!m.enemy)
   log.push(frame)
   for(const a of allies){
     assert.notEqual(a.kind,'heavy')
     if(a.portrait)portrait=true
     if(a.d<60){assert.ok(a.opacity<=.36);faded=true}
   }
   if(!mixed&&allies.some(a=>a.x>100&&a.x<1180)&&frame.filter(m=>m.enemy).length>=2){
     await snap('mixed');mixed=true
   }
 }
 await p.keyboard.up('w')
 await start('heavy',true)
 await p.keyboard.down('i');await tick(85);await p.keyboard.up('i')
 await p.keyboard.down('j')
 for(let i=0;i<32;i++){
   await tick(20)
   const near=(await read()).find(a=>a.portrait&&a.d<60)
   if(near){
     assert.ok(near.opacity<=.36);faded=true
     await snap('fade');break
   }
 }
 await p.keyboard.up('j')
 console.log('Mixed',mixed,'faded',faded,'portrait',portrait)
 fs.writeFileSync(path.join(dir,'markers.json'),JSON.stringify(log))
 assert.ok(mixed&&faded&&portrait)
 await start('heavy')
 await hold('j',1310)
 assert.ok((await read()).some(m=>m.kind==='tank'&&!m.enemy&&!m.portrait))
 await snap('allies')
 await hold('l',1310)
 await hold('d',450);await hold('w',2850);await p.keyboard.press('q')
 await hold('a',200)
 assert.deepEqual(await read(),[])
 await snap('blocked')
 await hold('a',300)
 assert.ok((await read()).some(m=>m.enemy&&m.kind==='assault'))
 await snap('reveal')
 await start('assault')
 await p.keyboard.press('q')
 await p.keyboard.down('d');await tick(2100)
 await snap('cover')
 assert.deepEqual((await read()).filter(m=>m.enemy),[])
 await p.keyboard.up('d');await p.keyboard.press('Tab');await tick(650)
 assert.deepEqual(await read(),[])
 assert.deepEqual(errors,[])
 console.log('PASS infantry, mixed squad, fade, cover, loss and return')
}
module.exports=markers
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:cpu?['--disable-webgl']:[]})
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
   await p.goto(require('node:url').pathToFileURL(path.resolve('desktop/game/index.html')).href)
   await markers(p)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
