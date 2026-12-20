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
   // CI virtual displays may lack a hardware GPU. This flag applies to the test process only.
   if(process.env.CI)args.push('--enable-unsafe-swiftshader')
   app=await _electron.launch({executablePath:process.env.GAME_BINARY||path.resolve('dist',binary),args,timeout:60000})
   const page=await app.firstWindow()
   await run(page,()=>page.reload({timeout:60000}))
 }finally{
   await app?.close()
   rmSync(profile,{recursive:true,force:true,maxRetries:5})
 }
})().catch(e=>{console.error(e);process.exitCode=1})
