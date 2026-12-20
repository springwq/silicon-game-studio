// Full match, local input only. The controls are mapped with the game's default overview.
const {chromium}=require('playwright')
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const dir=path.resolve(process.env.EVIDENCE_DIR||'output/siege')
async function play(p){
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^(https?|wss?):/.test(r.url()))errors.push(r.url())})
  await p.context().setOffline(true)
  const snap=async id=>p.screenshot({path:path.join(dir,id+'.png')})
  const press=key=>p.keyboard.press(key)
  const wait=async seconds=>{
    await p.waitForFunction(n=>{
      const [m,s]=document.querySelector('#clock').textContent.split(':').map(Number)
      return 480-(m*60+s)>=n||document.querySelector('#state').innerText.includes(' / ')
    },seconds,{timeout:95000})
  }
  const order=async(x,z)=>{
    const [w,h]=await p.evaluate(()=>[innerWidth,innerHeight])
    await p.mouse.click(w/2+x*h/132,h/2+z*h/132*.855,{button:'right'})
  }
  await p.click('#start')
  await p.click('[data-buy="factory"]')
  await p.click('#all')
  await order(36,23)
  await snap('east')
  await wait(7)
  await order(37,-34)
  await p.click('[data-buy="tank"]')
  await p.click('[data-buy="heavy"]')
  await wait(14)
  await snap('flank')
  await p.waitForFunction(()=>document.querySelector('#mission').innerText.includes('敌方停电'),null,{timeout:30000})
  await snap('blackout')
  await p.click('#rush')
  await wait(28)
  await press('f')
  const [w,h]=await p.evaluate(()=>[innerWidth,innerHeight])
  await p.mouse.click(w/2,h/2-53*h/132*.855)
  await snap('advance')
  await p.click('#rush')
  await p.locator('#veil').waitFor({timeout:50000})
  await snap('outcome')
  assert.match(await p.innerText('#title'),/行动成功/)
  console.log(await p.innerText('#info'))
  await p.click('#resume')
  await p.waitForFunction(()=>document.querySelector('#clock').innerText.startsWith('07:'))
  assert.match(await p.innerText('#foe'),/100%/)
  assert.deepEqual(errors,[])
  console.log('PASS capture the flank, disable turrets, attack HQ, victory and restart offline')
}
module.exports=play
if(require.main===module)(async()=>{
 fs.mkdirSync(dir,{recursive:true})
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN})
 try{
 const p=await b.newPage({offline:true,viewport:{width:1360,height:820}})
 await p.goto(pathToFileURL(path.resolve('desktop/game/index.html')).href)
 await play(p)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
