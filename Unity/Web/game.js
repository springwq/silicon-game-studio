'use strict'
const $ = id => document.getElementById(id)
const canvas = $('game'), panel = $('panel')
const state = document.body.dataset
const pad = window.skyportPad = {x:0, y:0, dx:0, dy:0, taps:0, fire:0, mouse:0}
const labels = [...document.querySelectorAll('[data-en]')]
for (const el of labels) el.dataset.zh = el.getAttribute('aria-label') || el.textContent
let player, pending, failed, languageSet, musicSet, progress = 0, cleared = 0
let english = false, music = true
const t = (zh,en) => english ? en : zh
const levels = [
  ['灯塔湾','Beacon Bay','点亮航标','Light beacons'],
  ['双翼船坞','Twin Docks','与自己合击','Echo sync'],
  ['引雷桥','Arc Bridge','引雷清障','Draw lightning'],
  ['风暴环门','Storm Gate','冲出反击圈','Dodge strikes'],
  ['离港甲板','Skyfall','护送燕鸥号','Escort Tern 07'],
  ['浮空货场','Freight','营救维修员','Extract the tech'],
  ['赏金撤离','Cash Out','单命挑战','One life']
]
const keys = [
  ['W A S D  /  ⇧','移动 / 冲刺','Move / dash'],
  ['鼠标','移动瞄准，左键射击，右键放大或治疗','Move to aim, left fire, right zoom or heal'],
  ['T','切换自由瞄准与拖动瞄准','Toggle free look / drag aim'],
  ['Q  /  F  /  R','技能 / 爆发或反击 / 换弹','Skill / surge or counter / reload'],
  ['E','争夺战换人，战役回溯','Switch hero or rewind'],
  ['P  /  M','暂停 / 暂停后返回菜单','Pause / menu while paused'],
  ['B  /  L','音乐 / 菜单语言','Music / menu language']
]
function status() {
  $('loading').hidden = !!player || !!failed
  $('loading').value = progress
  $('retry').hidden = !failed
  $('status').textContent = failed ? t('加载失败，请检查网络及 WebGL 2 支持','Check network and WebGL 2 support') :
    player ? (matchMedia('(pointer:coarse)').matches ? t('横屏游玩','Play in landscape') :
      t('按 1 进入射击训练','Press 1 for target practice')) :
    (pending ? t('准备出发','Preparing') : t('加载中','Loading')) + '  '+ Math.floor(progress*100)+'%'
}
function menu() {
  document.documentElement.lang = english ? 'en' : 'zh-CN'
  for (const el of labels) {
    const label = t(el.dataset.zh,el.dataset.en)
    if (el.hasAttribute('aria-label')) {
      el.title = label
      el.setAttribute('aria-label',label)
    } else el.textContent = label
  }
  $('music').setAttribute('aria-pressed',String(music))
  status()
}
function showList(missions) {
  pending = 0
  status()
  $('panelTitle').textContent = missions ? $('missions').textContent : $('help').title
  $('content').replaceChildren()
  const list = missions ? levels : keys
  list.forEach((row,i)=>{
    const line = document.createElement(missions?'button':'div')
    const label = document.createElement('b')
    label.textContent = missions ? '0'+(i+1) : english && i===1 ? 'Mouse' : row[0]
    line.append(label, missions ? t(...row) : t(row[1],row[2]))
    if (missions) {
      const note = document.createElement('em')
      note.textContent = (cleared & (1<<(i+1))) ? t('已完成','Cleared') : t(row[2],row[3])
      line.append(note)
      line.dataset.level = i+1
      line.onclick = ()=>launch(i+1)
    }
    $('content').append(line)
  })
  panel.showModal()
}
const option = n=>player?.SendMessage('SkyportClient','WebOption',n)
const syncMouse = bindMouse(canvas,pad,()=>option(3))
function launch(level) {
  if (panel.open) panel.close()
  if (state.stage !== 'Menu' || failed) return
  pending = level
  if (!player) return status()
  pending = 0
  canvas.focus({preventScroll:true})
  player.SendMessage('SkyportClient','WebLaunch',level)
}
function resetPad() {
  pad.x = pad.y = pad.dx = pad.dy = pad.taps = pad.fire = 0
  $('stick').firstChild.style.transform = ''
}
let savedLanguage, savedMusic
window.skyportState = (stage,mission,role,score,lang,wins,drag)=>{
  Object.assign(state,{stage:['Menu','Briefing','Playing','Paused','Victory','Recover','Defeat'][stage],mission,role})
  savedLanguage = !!lang
  savedMusic = !!score
  if (!languageSet) english = savedLanguage
  if (!musicSet) music = savedMusic
  cleared = wins
  syncMouse(stage===2,!!drag)
  if (stage!==2) resetPad()
  if (stage===0) menu()
}
$('play').onclick = ()=>launch(8)
$('missions').onclick = ()=>showList(true)
$('help').onclick = ()=>showList(false)
$('close').onclick = ()=>panel.close()
$('language').onclick = ()=>{
  if (player) return option(1)
  languageSet = true
  english = !english
  menu()
}
$('music').onclick = ()=>{
  if (player) return option(2)
  musicSet = true
  music = !music
  menu()
}
$('retry').onclick = ()=>location.reload()
$('fullscreen').hidden = !document.fullscreenEnabled
$('fullscreen').onclick = async()=>{
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
window.addEventListener('keydown',e=>{
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || state.stage!=='Menu') return
  const key = e.key.toLowerCase()
  if (/^[1-8]$/.test(key)) launch(+key)
  else if (panel.open) return
  else if (key==='enter' && !(e.target instanceof HTMLButtonElement)) launch(8)
  else if (key==='b') $('music').click()
  else if (key==='l') $('language').click()
  else return
  e.preventDefault()
})
window.addEventListener('blur',()=>{
  resetPad()
  if (state.stage==='Playing') option(3)
})
canvas.oncontextmenu = e=>e.preventDefault()
$('pause').onclick = ()=>option(3)
for (const key of document.querySelectorAll('[data-tap]')) {
  key.onpointerdown = ()=>{ pad.taps |= +key.dataset.tap }
}
function drag(id,down,move,up) {
  const area = $(id)
  let pointer
  area.onpointerdown = e=>{
    if (pointer!=null) return
    pointer = e.pointerId
    area.setPointerCapture(pointer)
    down(e)
  }
  area.onpointermove = e=>{ if (pointer===e.pointerId) move(e) }
  area.onlostpointercapture = e=>{
    if (pointer!==e.pointerId) return
    pointer = null
    up()
  }
}
function moveStick(e) {
  const r = $('stick').getBoundingClientRect()
  const x = e.clientX-r.left-r.width/2, y = e.clientY-r.top-r.height/2
  const distance = Math.max(32,Math.hypot(x,y))
  pad.x = x/distance
  pad.y = -y/distance
  $('stick').firstChild.style.transform = 'translate('+pad.x*32+'px,'+(-pad.y*32)+'px)'
}
drag('stick',moveStick,moveStick,()=>{
  pad.x = pad.y = 0
  $('stick').firstChild.style.transform = ''
})
for (const id of ['look','fire']) {
  let x,y
  drag(id,e=>{
    x = e.clientX
    y = e.clientY
    if (id==='fire') { pad.fire=1; pad.taps|=1 }
  },e=>{
    pad.dx += (e.clientX-x)*.105
    pad.dy += (e.clientY-y)*.105
    x = e.clientX
    y = e.clientY
  },()=>{ if (id==='fire') pad.fire=0 })
}
function fail(error) {
  failed = true
  status()
  console.error(error)
}
menu()
const loader = document.createElement('script')
loader.src = 'Build/web.loader.js'
loader.onerror = fail
loader.onload = async()=>{
  try {
    player = await createUnityInstance(canvas, {
      autoSyncPersistentDataPath:true,
      dataUrl:'Build/web.data.unityweb',
      frameworkUrl:'Build/web.framework.js.unityweb',
      codeUrl:'Build/web.wasm.unityweb',
      streamingAssetsUrl:'StreamingAssets',
      companyName:'Skyport',productName:'Frontline',productVersion:'0.9.3',
      devicePixelRatio:Math.min(1.4,window.devicePixelRatio,1920/innerWidth)
    },value=>{ progress=value; status() })
    const switchLanguage = languageSet && english!==savedLanguage
    const switchMusic = musicSet && music!==savedMusic
    languageSet = musicSet = false
    if (switchLanguage) option(1)
    if (switchMusic) option(2)
    menu()
    if (pending) launch(pending)
  } catch (e) { fail(e) }
}
document.head.appendChild(loader)
