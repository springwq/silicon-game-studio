// Exercise the visible command HUD with pointer and keyboard input only.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const cpu=process.env.CPU_RENDER==='1'
const dir=path.resolve(process.env.EVIDENCE_DIR||'output/identity'+(cpu?'-cpu':''))
// Measure each portrait against the other end of its visible leader line.
// No world coordinates, game clock or unit objects are read from the game.
async function movement(p,step,click,snap){
 const routes=[['right',36,23],['forward',0,-32],['A',-22,0],['B',22,0]]
 const failures=[]
 for(const [id,x,z] of routes){
   await p.reload()
   await step(200);await click('#start');await step(500);await click('#all')
   await p.mouse.click(680+x*820/132,410+z*.855*820/132,{button:'right'})
   await p.evaluate(()=>{
     const ctx=document.getElementById('ink').getContext('2d')
     const {moveTo,lineTo,clearRect}=ctx
     const pins=[...document.querySelectorAll('.hero-pin')]
     let point,frame
     window.trail=[]
     ctx.clearRect=function(...args){
       frame={}
       window.trail.push(frame)
       return clearRect.apply(this,args)
     }
     ctx.moveTo=function(x,y){point={x,y};return moveTo.call(this,x,y)}
     ctx.lineTo=function(x,y){
       if(point)point.end=[x,y]
       return lineTo.call(this,x,y)
     }
     const stroke=ctx.stroke
     ctx.stroke=function(...args){
       if(this.strokeStyle==='#67ecff'&&point?.end){
         const pin=pins.find(el=>{
           const r=el.getBoundingClientRect()
           return Math.hypot(r.x+r.width/2-point.x,r.y+r.height/2-point.y)<1
         })
         if(pin)frame[pin.dataset.hero]=[point.x,point.y,...point.end]
       }
       return stroke.apply(this,args)
     }
   })
   for(let t=0;t<14;t++){
     await p.clock.runFor(1000)
     if(t===1){
       const marker=await p.locator('[data-hero=engineer]').boundingBox()
       await p.mouse.click(marker.x+marker.width/2,marker.y+marker.height/2)
     }
     if(t===2){
       assert.deepEqual(await p.locator('#roster .picked').evaluateAll(els=>els.map(el=>el.dataset.class)),['engineer'])
       await snap('squad-'+id)
     }
   }
   const trail=await p.evaluate(()=>window.trail)
   fs.writeFileSync(path.join(dir,'motion-'+id+'.json'),JSON.stringify(trail))
   let jumps=0,worst=0,gap=Infinity
   for(const [i,frame] of trail.entries()){
     for(const [kind,[x,y,ax,ay]] of Object.entries(frame)){
       for(const [other,[u,v]] of Object.entries(frame)){
         if(kind!==other)gap=Math.min(gap,Math.hypot(u-x,v-y))
       }
       const prev=trail[i-1]?.[kind]
       if(!prev)continue
       const delta=Math.hypot(x-ax-prev[0]+prev[2],y-ay-prev[1]+prev[3])
       worst=Math.max(worst,delta)
       if(delta>5)jumps++
     }
   }
   console.log(id,'frames',trail.length,'jumps',jumps,'max step',worst.toFixed(2),'min gap',gap.toFixed(2))
   if(trail.filter(f=>Object.keys(f).length===3).length<200||gap<26||jumps)failures.push(id)
 }
 assert.deepEqual(failures,[],'Missing, overlapping or jumping portraits')
}

async function identity(p){
 fs.mkdirSync(dir,{recursive:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.context().setOffline(true)
 await p.clock.install({time:new Date('2026-12-20T12:00:00Z')})
 await p.clock.pauseAt(new Date('2026-12-20T12:00:01Z'))
 await p.reload()
 const step=async ms=>{for(;ms>0;ms-=50)await p.clock.fastForward(Math.min(ms,50))}
 const snap=id=>p.screenshot({path:path.join(dir,id+'.png')})
 const click=sel=>p.locator(sel).click({force:true,timeout:3000})
 const read=()=>p.locator('.hero-pin:visible').evaluateAll(els=>els.map(el=>{
   const r=el.getBoundingClientRect()
   return {id:el.dataset.hero,x:r.x+r.width/2,y:r.y+r.height/2,d:r.width}
 }))
 const trio=async()=>{
   const pins=await read()
   assert.deepEqual(pins.map(pin=>pin.id).sort(),['assault','engineer','heavy'])
   for(const a of pins){
     assert.ok(a.d>=24&&a.d<=28)
     for(const b of pins)if(a!==b)assert.ok(Math.hypot(b.x-a.x,b.y-a.y)>=a.d,'Portrait overlap')
   }
   return pins
 }
 await step(150)
 assert.equal(await p.getAttribute('#view','data-render'),cpu?'cpu':'webgl2')
 await click('#start')
 for(const [width,height] of [[960,600],[1920,1080],[1360,820]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(150);await step(350)
   assert.equal(await p.locator('#ink').evaluate(el=>el.width),width)
   assert.ok(await p.locator('.face').evaluateAll(els=>els.length===6&&els.every(el=>getComputedStyle(el).backgroundImage.startsWith('url('))))
   await snap('opening-'+width)
   console.log('opening',width,await trio())
 }
 const pick=async(id,x,y)=>{
   await p.mouse.click(x,y);await step(200)
   assert.deepEqual(await p.locator('#roster .picked').evaluateAll(els=>els.map(e=>e.dataset.class)),[id])
 }
 const initial=await trio()
 for(const [id,x,z] of [['engineer',-9,25],['heavy',4,23],['assault',-5,22]]){
   const pin=initial.find(a=>a.id===id)
   await click('#all')
   await pick(id,pin.x,pin.y)
   await click('#all')
   await pick(id,680+x*820/132,410+(z*.856-.55)*820/132)
 }
 assert.deepEqual(await trio(),initial,'Portrait click moved a hero')
 await p.mouse.move(660,530)
 for(const [id,dy] of [['near',-220],['far',220]]){
   for(let i=0;i<6;i++){await p.mouse.wheel(0,dy);await p.waitForTimeout(45);await step(100)}
   await snap(id);await trio()
 }
 const heavy=(await trio()).find(a=>a.id==='heavy')
 await p.mouse.dblclick(heavy.x,heavy.y);await step(650)
 assert.equal(await p.getAttribute('#helmet','data-index'),'2')
 assert.deepEqual(await read(),[])
 await snap('takeover')
 await p.keyboard.press('Tab');await step(650);await trio()
 await click('[data-class=heavy]');await step(650)
 await p.keyboard.down('w')
 for(let n=0;n<270&&await p.isVisible('#helmet');n++)await step(50)
 await p.keyboard.up('w');await step(700)
 await snap('loss')
 assert.ok(await p.isDisabled('[data-class=heavy]'))
 assert.ok(!(await read()).some(a=>a.id==='heavy'))
 await p.keyboard.press('Space');await step(200)
 await click('[data-buy=heavy]');await step(6500)
 const replacement=(await trio()).find(a=>a.id==='heavy')
 await pick('heavy',replacement.x,replacement.y)
 await snap('replacement')
 await p.keyboard.press('p');await step(100);await click('#menu');await step(200)
 await click('#start');await step(550)
 await click('[data-buy=assault]');await step(4600)
 await snap('reinforced');await trio()
 const scout=(await trio()).find(a=>a.id==='assault')
 await pick('assault',scout.x,scout.y)
 await click('#all')
 await p.mouse.click(878,531,{button:'right'})
 for(let i=0;i<25;i++){
   await step(100)
   await trio()
 }
 await snap('moving')
 const moved=await trio()
 assert.ok(moved.find(a=>a.id==='assault').x>scout.x+40)
 await movement(p,step,click,snap)
 assert.deepEqual(errors,[])
 console.log('PASS command portraits, unit selection, zoom, takeover, loss and reinforcements')
}
module.exports=identity
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:cpu?['--disable-webgl']:[]})
 try{
   const p=await b.newPage({viewport:{width:1360,height:820},offline:true})
   await p.goto(require('node:url').pathToFileURL(path.resolve('desktop/game/index.html')).href)
   await identity(p)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
