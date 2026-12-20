// Walk behind B2. Read the composited HUD pixels without accessing simulation state.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const cpu=process.env.CPU_RENDER==='1'
const dir=path.resolve(process.env.EVIDENCE_DIR||'output/cover'+(cpu?'-cpu':''))
async function cover(p){
 fs.mkdirSync(dir,{recursive:true})
 await p.context().setOffline(true)
 await p.clock.install({time:new Date('2026-12-20T12:00:00Z')})
 await p.clock.pauseAt(new Date('2026-12-20T12:00:01Z'))
 await p.reload()
 const step=async ms=>{for(;ms>0;ms-=50)await p.clock.fastForward(Math.min(ms,50))}
 const snap=id=>p.screenshot({path:path.join(dir,id+'.png')})
 const bars=()=>p.locator('#ink').evaluate(canvas=>{
   const {width:w,height:h}=canvas
   const data=canvas.getContext('2d').getImageData(0,0,w,h).data
   const found=[]
   for(let y=0;y<h;y++){
     let n=0
     for(let x=0;x<w;x++){
       const i=4*(y*w+x)
       if(data[i]===255&&data[i+1]===84&&data[i+2]===54)n++
       else{
         if(n>=18&&!found.some(b=>Math.abs(b.x-(x-n/2))<2&&y-b.y<4))found.push({x:x-n/2,y})
         n=0
       }
     }
   }
   return found
 })
 await step(150)
 assert.equal(await p.getAttribute('#view','data-render'),cpu?'cpu':'webgl2')
 await p.locator('#start').click({force:true});await step(300)
 await p.locator('[data-class=assault]').click({force:true});await step(650)
 await p.keyboard.press('q')
 await p.keyboard.down('d')
 const samples=[]
 for(let ms=50;ms<=3900;ms+=50){
   await step(50)
   const red=await bars()
   samples.push({ms,red})
   if(ms===2100)assert.ok(await p.isVisible('#bearing'))
   if(ms%300===0||ms===3450)await snap(ms)
 }
 await p.keyboard.up('d')
 assert.ok(await p.isVisible('#bearing'))
 await p.keyboard.press('Tab');await step(600)
 assert.ok((await bars()).length>=6)
 fs.writeFileSync(path.join(dir,'samples.json'),JSON.stringify(samples))
 assert.ok(samples.filter(f=>f.ms>=1850&&f.ms<=2600).every(f=>!f.red.length),'Health bar leaked through B2')
 const visible=samples.filter(f=>f.red.length)
 const last=visible.filter(f=>f.ms<1850).at(-1)?.ms
 const back=visible.find(f=>f.ms>2600)?.ms
 console.log('B2 last visible',last,'ms, first visible again',back,'ms')
 // At 3.40 s the line to the west turret (-7,-32) clears B2's far corner (19,12).
 assert.ok(last>=1350&&back>=3400&&back<=3700,'Expected visible targets on both sides of cover')
 assert.ok(samples.every(f=>!!f.red.length===(f.ms<=last||f.ms>=back)),'Health bars flickered at the edge')
 console.log('PASS B2 cover, return, waypoint and command view')
}
module.exports=cover
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:cpu?['--disable-webgl']:[]})
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
   await p.goto(require('node:url').pathToFileURL(path.resolve('desktop/game/index.html')).href)
   await cover(p)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
