// Exercise the shipped NSIS installer only on disposable Windows runners.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const {setTimeout:delay}=require('node:timers/promises')

const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
async function run(){
 assert.equal(process.platform,'win32')
 assert.equal(process.env.INSTALL_TEST_RUNNER,'github-hosted')
 const version=require('../package.json').version
 const dest=path.join(process.env.RUNNER_TEMP,'云端港 演示')
 const shortcut=path.join(process.env.APPDATA,'Microsoft','Windows','Start Menu','Programs','Frontline.lnk')
 const game=path.join(dest,'Frontline.exe')
 const installed=path.join(dest,'resources','app.asar')
 const setup=path.resolve('dist','Frontline-'+version+'-win-x64.exe')
 const baseline=path.join(process.env.RUNNER_TEMP,'baseline','Frontline-0.5.5-win-x64.exe')
 assert.ok(!fs.existsSync(dest)&&!fs.existsSync(shortcut),'Expected a clean Windows runner')

 function install(file){
   // NSIS /D must be last and unquoted, even for paths containing spaces.
   execFileSync(file,['/S','/currentuser','/D='+dest],{windowsVerbatimArguments:true,timeout:120000})
   for(const item of [game,installed,shortcut])assert.ok(fs.existsSync(item),'Missing '+item)
   const target=execFileSync('pwsh',['-NoProfile','-NonInteractive','-Command',
     '(New-Object -ComObject WScript.Shell).CreateShortcut($env:LINK_FILE).TargetPath'],
     {env:{...process.env,LINK_FILE:shortcut},encoding:'utf8'}).trim()
   assert.equal(path.relative(game,target),'','Incorrect Start menu target: '+target)
   console.log('PASS install and Start menu target',path.basename(file),target)
 }
 if(fs.existsSync(baseline)){
   assert.equal(digest(baseline),'376be48b7048bb0f2754fbafbb08794d65880e6e4509527dd36a3a86709ca851')
   install(baseline)
 }else{
   console.log('Upgrade not verified: 0.5.5 installer unavailable')
 }
 install(setup)
 const expected=path.resolve('dist','win-unpacked')
 for(const rel of ['Frontline.exe','resources/app.asar']){
   assert.equal(digest(path.join(dest,rel)),digest(path.join(expected,rel)),rel+' differs from current build')
 }
 console.log('PASS installed executable and game content match',version)
 execFileSync(process.execPath,[path.join(__dirname,'smoke.cjs')],{
   stdio:'inherit',env:{...process.env,GAME_BINARY:game,EVIDENCE_DIR:'output/installed'}
 })
 execFileSync(path.join(dest,'Uninstall Frontline.exe'),['/S','/currentuser'],{timeout:120000})
 // NSIS may finish removing the files from a child process.
 for(let i=0;i<100&&(fs.existsSync(game)||fs.existsSync(shortcut));i++)await delay(200)
 for(const item of [game,installed,shortcut])assert.ok(!fs.existsSync(item),'Still present after uninstall: '+item)
 console.log('PASS uninstalled Frontline and removed Start menu entry')
}
run().catch(error=>{console.error(error);process.exitCode=1})
