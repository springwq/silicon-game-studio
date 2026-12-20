const {_electron}=require('playwright')
const {mkdtempSync,rmSync}=require('node:fs')
const path=require('node:path')
const run=require('../frontline/play.cjs')
const binary=process.platform==='darwin'?(process.arch==='arm64'?'mac-arm64':'mac')+'/Frontline.app/Contents/MacOS/Frontline':'win-unpacked/Frontline.exe'
const profile=mkdtempSync(path.join(require('node:os').tmpdir(),'frontline-smoke-'))
;(async()=>{
 let app
 try{
   const args=['--user-data-dir='+profile]
   if(process.env.CI)args.push('--force-device-scale-factor=0.7')
   if(process.env.CPU_RENDER)args.push('--disable-webgl','--disable-webgl2','--disable-gpu','--disable-software-rasterizer')
   app=await _electron.launch({executablePath:process.env.GAME_BINARY||path.resolve('dist',binary),args,timeout:60000})
   const page=await app.firstWindow()
   if(process.env.CI)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(980,700))
   await run(page,()=>page.reload({timeout:90000}))
   // Check the actual packaged renderer. A file in a standalone browser does
   // not exercise Electron's permission policy.
   const checkLock=async locked=>{
     await page.waitForFunction(want=>(document.pointerLockElement===document.querySelector('#view'))===want,locked,{timeout:6000})
   }
   await page.keyboard.press('Tab')
   await checkLock(true)
   await page.keyboard.press('p')
   await checkLock(false)
   await page.click('#resume')
   await checkLock(true)
   await page.keyboard.press('Tab')
   await checkLock(false)
   console.log('PASS pointer lock on takeover, pause, resume and return')
   if(process.env.CPU_RENDER){
     const renderer=await page.getAttribute('#view','data-render')
     if(renderer!=='cpu')throw new Error('Expected CPU compatibility mode, got '+renderer)
   }
 }finally{
   await app?.close()
   rmSync(profile,{recursive:true,force:true,maxRetries:5})
 }
})().catch(e=>{console.error(e);process.exitCode=1})
