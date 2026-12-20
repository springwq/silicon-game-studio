const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const out=path.resolve(process.env.EVIDENCE_DIR||'output/proof')
async function run(page,launch,full=false){
 fs.mkdirSync(out,{recursive:true})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 page.on('request',r=>{if(/^(https?|wss?):/.test(r.url()))errors.push(r.url())})
 await page.context().setOffline(true)
 await launch()
 page.setDefaultTimeout(process.env.CI?90000:24000)
 const snap=async n=>page.screenshot({path:path.join(out,n+'.png')})
 await page.locator('#start').waitFor()
 await page.waitForFunction(()=>!!document.querySelector('#operation').innerText||!document.querySelector('#fault').hidden,null,{polling:250})
 assert.equal(await page.innerText('#fault'),'')
 const renderer=await page.getAttribute('#view','data-render')
 const reason=await page.getAttribute('#view','data-reason')
 console.log('Renderer',renderer,reason)
 assert.ok(renderer==='webgl2'?reason==='accelerated':
   renderer==='cpu'&&['unavailable','software'].includes(reason))
 assert.match(await page.title(),/FRONTLINE/)
 assert.equal(await page.evaluate(()=>typeof window.require),'undefined')
 await page.waitForTimeout(460)
 await snap('title')
 await page.click('#language')
 await page.click('#audio')
 await page.click('#start')
 await page.locator('#take').waitFor()
 await page.click('button[data-buy="factory"]')
 await page.locator('#queue span').waitFor()
 assert.match(await page.innerText('#queue'),/Factory/)
 await snap('orders')
 await page.keyboard.press('Tab')
 await page.locator('#helmet').waitFor()
 // Capture the short-lived HUD text even if a slow runner stalls between inputs.
 const cloak=page.locator('#aim')
 const seen=await cloak.evaluateHandle(el=>{
   const signal={active:false}
   signal.observer=new MutationObserver(()=>{
     if(el.innerText.includes('Cloak'))signal.active=true
   })
   signal.observer.observe(el,{childList:true,characterData:true,subtree:true})
   return signal
 })
 try{
   await page.keyboard.press('q')
   await page.waitForFunction(signal=>signal.active,seen,{polling:100})
 }catch(error){
   console.error('Missing cloak feedback',await page.evaluate(()=>({
     focused:document.hasFocus(),locked:document.pointerLockElement?.id,
     paused:!document.querySelector('#veil').hidden,
     unit:document.querySelector('#helmet').innerText,
     skills:document.querySelector('#skills').innerText,
     clock:document.querySelector('#clock').innerText
   })))
   await snap('cloak-error')
   throw error
 }finally{
   await seen.evaluate(signal=>signal.observer.disconnect())
   await seen.dispose()
 }
 await page.keyboard.down('w')
 await page.keyboard.down('Enter')
 await page.waitForFunction(()=>document.querySelector('#rounds b')?.innerText<32)
 await page.keyboard.up('Enter')
 await page.keyboard.up('w')
 await snap('battle')
 await page.keyboard.press('Tab')
 await page.locator('#take').waitFor()
 await page.keyboard.press('p')
 await page.locator('#veil').waitFor()
 const frozen=await page.innerText('#clock')
 await page.waitForTimeout(1100)
 assert.equal(await page.innerText('#clock'),frozen)
 await page.click('#resume')
 await page.waitForFunction(()=>document.querySelector('[data-buy="factory"]').innerText.includes('✓'),null,{timeout:120000})
 await page.click('button[data-buy="tank"]')
 assert.match(await page.innerText('#queue'),/Tank/)
 // The next combat event can replace a command notice before the next frame.
 // Start observing before sending the actual mouse click, even on slow GPU runners.
 const assault=await page.locator('#notice').evaluateHandle(el=>{
   const signal={seen:false,last:el.innerText}
   const observer=new MutationObserver(()=>{
     signal.last=el.innerText
     if(signal.last.includes('Assault')){
       signal.seen=true
       observer.disconnect()
     }
   })
   observer.observe(el,{childList:true,subtree:true,characterData:true})
   return signal
 })
 await page.click('#rush')
 try{
   await page.waitForFunction(signal=>signal.seen,assault,{polling:100})
 }catch(error){
   console.error('Missed assault notice',await assault.jsonValue(),await page.innerText('#clock'))
   throw error
 }finally{await assault.dispose()}
 if(full){
   await page.keyboard.press('4');await page.keyboard.press('Tab')
   await page.waitForFunction(()=>document.querySelector('#helmet').innerText.includes('Tank'))
   await snap('tank')
   await page.keyboard.press('Tab')
   await page.click('#pause')
   await page.click('#menu')
   await page.click('#language')
   await page.click('#difficulty')
   await page.click('#start')
   assert.equal(await page.innerText('#queue'),'')
   assert.match(await page.innerText('#friend'),/100%/)
   await snap('retry')
 }
 assert.deepEqual(errors,[])
 console.log('PASS offline launch, language, audio control, orders, factory, FPS, cloak, fire, return, pause, production, attack')
 fs.writeFileSync(path.join(out,'offline.json'),JSON.stringify({title:await page.title(),clock:await page.innerText('#clock'),errors,full},null,2))
}
module.exports=run
if(require.main===module)(async()=>{
 const browser=await require('playwright').chromium.launch({executablePath:process.env.CHROMIUM_BIN})
 try{
 const page=await browser.newPage({viewport:{width:1360,height:820}})
 await run(page,()=>page.goto(pathToFileURL(path.resolve('desktop/game/index.html')).href),true)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
