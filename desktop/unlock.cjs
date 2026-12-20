// Input-driven recovery checks shared by the packaged smoke run and local replay.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
module.exports=async function unlock(page,checkLock,systemEscape){
 const dir=path.resolve(process.env.EVIDENCE_DIR||'output/proof','pointer')
 fs.mkdirSync(dir,{recursive:true})
 const shot=id=>page.screenshot({path:path.join(dir,id+'.png')})
 const paused=async id=>{
   await checkLock(false)
   try{
     await page.locator('#veil').waitFor({timeout:2400})
     assert.match(await page.innerText('#state'),/PAUSED/)
     const clock=await page.innerText('#clock')
     await page.waitForTimeout(1200)
     assert.equal(await page.innerText('#clock'),clock)
     assert.ok(await page.isVisible('#veil'))
     console.log('PASS paused with frozen clock',id,clock)
   }finally{await shot(id)}
 }
 const resume=async()=>{
   await page.click('#resume',{timeout:5000})
   await checkLock(true)
   assert.ok(await page.isHidden('#veil'))
 }
 await checkLock(true)
 await page.evaluate(()=>document.exitPointerLock())
 await paused('external-release')
 // Model an Escape keydown arriving after the browser's unlock notification.
 await page.keyboard.press('Escape')
 assert.ok(await page.isVisible('#veil'),'One Escape must not resume the battle')
 const frozen=await page.innerText('#clock')
 await resume()
 await page.waitForFunction(t=>document.querySelector('#clock').innerText!==t,frozen,{timeout:10000})
 await page.keyboard.press('Escape')
 await paused('key-first')
 await resume()
 await page.keyboard.press('p')
 await paused('pause-key')
 await resume()
 await page.keyboard.press('Tab')
 await checkLock(false)
 await page.locator('#take').waitFor({timeout:3000})
 assert.ok(await page.isHidden('#veil'))
 console.log('PASS pointer lock on takeover, pause, resume and return')
 if(systemEscape){
   await page.keyboard.press('Tab')
   await checkLock(true)
   if(await systemEscape()){
     await paused('mac-system-escape')
     await resume()
     console.log('PASS Mac system Escape and recapture')
   }
   await page.keyboard.press('Tab')
   await checkLock(false)
 }
 // Start a fresh round so no earlier orders can change the fatal encounter.
 await page.click('#pause')
 await page.click('#menu')
 await page.click('#start')
 await page.click('[data-class="heavy"]')
 await checkLock(true)
 await page.keyboard.down('w')
 try{
   await page.locator('#take').waitFor({timeout:45000})
 }finally{await page.keyboard.up('w')}
 await checkLock(false)
 await shot('unit-lost')
 assert.ok(await page.isHidden('#veil'))
 assert.ok(await page.isDisabled('[data-class="heavy"]'))
 console.log('PASS unit loss returns to command without pausing')
}
