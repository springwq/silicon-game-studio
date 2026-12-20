// Exercise actual player controls, reading the HUD and captured pixels only.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const cpu=process.env.CPU_RENDER==='1',reduced=process.env.REDUCED_MOTION==='1'
const dir=path.resolve(process.env.EVIDENCE_DIR||'output/skills'+(cpu?'-cpu':'')+(reduced?'-reduced':''))
async function skills(p){
 fs.mkdirSync(dir,{recursive:true})
 const errors=[],record={}
 p.on('pageerror',e=>errors.push(e.message))
 await p.context().setOffline(true)
 await p.setViewportSize({width:1280,height:720})
 await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
 await p.clock.install({time:new Date('2026-12-20T11:00:00Z')})
 await p.clock.pauseAt(new Date('2026-12-20T11:00:01Z'))
 const tick=async n=>{for(;n>0;n-=50)await p.clock.fastForward(Math.min(n,50))}
 const click=id=>p.locator(id).click({force:true,timeout:3000})
 const key=k=>p.keyboard.press(k)
 async function start(kind,rush=false){
   await p.reload();await tick(150)
   assert.equal(await p.getAttribute('#view','data-render'),cpu?'cpu':'webgl2')
   await click('#start');await tick(200)
   if(rush){await key('g');await tick(1400)}
   await click('[data-class='+kind+']');await tick(650)
 }
 async function shot(id){
   const png=await p.screenshot({path:path.join(dir,id+'.png')})
   const pixels=await p.evaluate(async b64=>{
     const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/png'}))
     const ctx=new OffscreenCanvas(1280,720).getContext('2d')
     ctx.drawImage(bitmap,0,0);bitmap.close()
     const frame=ctx.getImageData(0,0,1280,720).data
     const ink=document.getElementById('ink').getContext('2d').getImageData(0,0,1280,720).data
     // On returning from the spawn, the command camera tracks the hero
     // with Z clamped to 23 m. Engineer starts two metres beyond that clamp.
     const scale=720/132,tilt=129/Math.hypot(129,78)
     let mint=0,ice=0,repair=0,shield=0,dome=0,plus=0,maxRadius=0,reticle=false
     for(let y=0;y<720;y++)for(let x=0;x<1280;x++){
       const i=(y*1280+x)*4
       const side=(x<100||x>=1180)&&y>226&&y<494
       const dx=x-640,dy=(y-360)/tilt-2*scale
       const r=Math.hypot(dx,dy)
       const green=frame[i]<125&&frame[i+1]>215&&frame[i+2]>116&&frame[i+2]<207
       const blue=frame[i]<130&&frame[i+1]>193&&frame[i+2]>225
       if(green&&r>55&&r<130){repair++;maxRadius=Math.max(maxRadius,r)}
       if(blue&&dx*dx+(y-360)**2<256)shield++
       if(blue&&x>685&&x<828&&y>296&&y<415)dome++
       if(ink[i+3]>140){
         if(side&&ink[i]<145&&ink[i+1]>205&&ink[i+2]<210)mint++
         if(side&&ink[i]<155&&ink[i+1]>195&&ink[i+2]>225)ice++
         if(!side&&x>240&&x<1040&&ink[i]<120&&ink[i+1]>215&&ink[i+2]>120&&ink[i+2]<205)plus++
         if(x===640&&y===360&&ink[i]>230&&ink[i+1]>230&&ink[i+2]>230)reticle=true
       }
     }
     return {mint,ice,repair,shield,dome,plus,maxRadius,reticle}
   },png.toString('base64'))
   record[id]=pixels
   fs.writeFileSync(path.join(dir,'pixels.json'),JSON.stringify(record,null,2))
   console.log(id,JSON.stringify(pixels))
   return pixels
 }
 await start('engineer')
 await key('q');await tick(200)
 const burst=await shot('repair')
 assert.equal(await p.innerText('#aim'),'','Repair should be instantaneous')
 assert.match(await p.innerText('[data-skill=Q] small'),/16s/)
 assert.ok(burst.reticle&&burst.mint>25)
 await key('Tab');await tick(650)
 const ring=await shot('radius')
 assert.ok(ring.repair>60&&Math.abs(ring.maxRadius-16*720/132)<3,'Missing 16 m wave')
 assert.equal(ring.plus,0,'No healing marks on full-health units')
 await tick(850)
 const clear=await shot('cleared')
 assert.ok(clear.repair<ring.repair*.25)
 await click('[data-class=engineer]');await tick(650);await key('q');await tick(200)
 assert.equal((await shot('cooldown')).mint,0)
 await start('engineer',true)
 // Follow Kestrel into the lane. A plus in the world, separate from the
 // edge flash, must appear to the right of her portrait when she is healed.
 await p.keyboard.down('w');await p.keyboard.down('d');await tick(1400)
 await p.keyboard.up('d');await tick(650);await p.keyboard.up('w')
 assert.equal((await shot('before-ally-repair')).plus,0)
 await key('q');await tick(50)
 const saved=await shot('ally-repair')
 assert.ok(saved.plus>10&&saved.reticle,'Missing first-person feedback on ally')
 await start('engineer',true)
 await p.keyboard.down('w');await tick(2800);await p.keyboard.up('w')
 await shot('wounded')
 await key('q');await tick(150);await shot('rescue')
 await key('Tab');await tick(580)
 assert.ok((await shot('healed')).plus>10,'Missing feedback over repaired allies')
 await start('heavy')
 await key('q');await tick(150)
 const visor=await shot('visor')
 assert.ok(visor.reticle&&visor.ice>60&&visor.mint===0)
 await key('Tab');await tick(600)
 const active=await shot('canopy')
 await tick(5150)
 const last=await shot('before-expiry')
 await tick(200)
 const off=await shot('expired')
 assert.ok(active.shield>off.shield+20&&last.shield>off.shield+20,'Shield must match damage reduction')
 await start('heavy')
 await key('q');await tick(150);await key('Tab');await tick(600)
 await click('[data-class=engineer]');await tick(600)
 await p.keyboard.down('l');await tick(660);await p.keyboard.up('l')
 const ally=await shot('ally-view')
 assert.ok(ally.reticle&&!ally.ice,'Only the protected hero should see the visor')
 await tick(4200)
 assert.ok(ally.dome>(await shot('ally-expired')).dome+80,'Missing third-person shield')
 await start('heavy')
 await key('q');await tick(5900)
 assert.ok((await shot('last-tick')).ice>60)
 await tick(200)
 assert.equal((await shot('normal')).ice,0)
 await start('heavy');await key('q');await tick(150)
 await key('p');await click('#menu');await tick(250)
 await click('#start');await tick(250);await click('[data-class=heavy]');await tick(650)
 assert.equal((await shot('restarted')).ice,0)
 assert.deepEqual(errors,[])
 console.log('PASS repair range, recipients, cooldown, shield and expiry',cpu?'cpu':'webgl2',reduced?'reduced':'default')
}
module.exports=skills
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:cpu?['--disable-webgl']:[]})
 try{
   const p=await b.newPage({offline:true})
   await p.goto(require('node:url').pathToFileURL(path.resolve('desktop/game/index.html')).href)
   await skills(p)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
