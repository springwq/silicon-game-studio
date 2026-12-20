const {_electron}=require('playwright')
const {mkdtempSync,rmSync,realpathSync}=require('node:fs')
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
   const launched=await app.evaluate(()=>process.execPath)
   console.log('Running desktop client',launched)
   if(process.env.GAME_BINARY&&realpathSync(process.env.GAME_BINARY)!==realpathSync(launched)){
     throw new Error('Unexpected desktop executable')
   }
   const page=await app.firstWindow()
   if(process.env.GAME_SHORTCUT){
     // Read the Unicode target in the installed client, without a console code page conversion.
     const target=await app.evaluate(({shell},link)=>shell.readShortcutLink(link).target,process.env.GAME_SHORTCUT)
     if(realpathSync(target)!==realpathSync(launched))throw new Error('Unexpected shortcut target: '+target)
     console.log('PASS installed Start menu target',target)
   }
   if(process.env.CI)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(980,700))
   await run(page,async()=>{
     await page.reload({timeout:90000})
     const urlMatches=await app.evaluate(({app,BrowserWindow})=>{
       const {pathToFileURL}=process.getBuiltinModule('node:url')
       const game=process.getBuiltinModule('node:path').join(app.getAppPath(),'desktop','game','index.html')
       return BrowserWindow.getAllWindows()[0].webContents.getURL()===pathToFileURL(game).href
     })
     if(!urlMatches)throw new Error('Loaded game URL differs from the pointer lock allowlist')
   })
   // Check the actual packaged renderer. A file in a standalone browser does
   // not exercise Electron's permission policy.
   const checkLock=async locked=>{
     try{
       await page.waitForFunction(want=>want?document.pointerLockElement===document.querySelector('#view'):!document.pointerLockElement,locked,{timeout:6000})
     }catch(error){
       const windowFocused=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFocused())
       const state=await page.evaluate(()=>({documentFocused:document.hasFocus(),lockedId:document.pointerLockElement?.id,visibility:document.visibilityState}))
       console.error('Pointer lock timeout',{expected:locked,windowFocused,...state})
       throw error
     }
   }
   await page.click('#pause')
   await page.click('#menu')
   await page.click('#start')
   await page.keyboard.press('Tab')
   const systemEscape=process.platform==='darwin'&&process.env.CHECK_MAC_ESCAPE==='1'?()=>{
     const result=require('node:child_process').execFileSync('/usr/bin/swift',
       [path.join(__dirname,'escape.swift'),String(app.process().pid)],{encoding:'utf8',timeout:60000}).trim()
     console.log(result)
     return result==='Sent Mac system Escape'
   }:null
   await require('./unlock.cjs')(page,checkLock,systemEscape)
   if(process.env.CPU_RENDER){
     const renderer=await page.getAttribute('#view','data-render')
     if(renderer!=='cpu')throw new Error('Expected CPU compatibility mode, got '+renderer)
   }
 }finally{
   await app?.close()
   rmSync(profile,{recursive:true,force:true,maxRetries:5})
 }
})().catch(e=>{console.error(e);process.exitCode=1})
