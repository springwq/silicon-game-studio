import {match,building,tick,issue,purchase,live,ability,shoot,strike,reload,dist,clamp,dir,spec,slide,rocks,slots,isHidden} from './rules.js'
import {selectSurface,visuals,blue,red,gold} from './scene.js'
import {unitMarkers} from './markers.js'
import {portraits,heroFor} from './portraits.js'
import {sound,mute,suspend} from './sound.js'

const $=id=>document.getElementById(id)
const surface=selectSurface($('view'))
const {canvas}=surface,ink=$('ink'),g=ink.getContext('2d'),map=$('map'),mini=map.getContext('2d')
const state={menu:true,paused:false,hard:false,zoom:false,pitch:0,look:{x:0,z:0,scale:66}}
let en=false,muted=false
try{en=localStorage.frontlineLang==='en';muted=localStorage.frontlineSound==='off'}catch{}
const tr=(a,b)=>en?b:a
const label={tank:['坦克','Tank'],assault:['飞隼','Kestrel'],engineer:['脉冲','Pulse'],heavy:['堡垒','Bulwark'],drone:['无人机','Drone'],factory:['战车厂','Factory'],barracks:['兵营','Barracks'],tower:['炮塔','Turret'],guard:['副炮塔','Guard'],power:['电厂','Reactor'],hq:['总部','HQ']}
const name=k=>label[k][+en]
const powerName={tank:['超载','Overdrive'],drone:['速射','Rapid fire'],assault:['隐身','Cloak'],engineer:['群体修复','Repair'],heavy:['护盾','Shield']}
const roster=['assault','engineer','heavy','tank','drone']
const markers=unitMarkers($('markers'),roster.slice(0,3))
const pins=portraits($('rts'),roster.slice(0,3))
const items=['factory','tank','drone','guard','assault','engineer','heavy','barracks','tower']
let s=match(),selected=[],held=new Set(),pointer,fire=false,air=false,clock=0,flash=0,hurt=0,tipTime=0,command,view
const text=(k,str)=>{if($(k).textContent!==str)$(k).textContent=str}
const html=(k,str)=>{if($(k).innerHTML!==str)$(k).innerHTML=str}
function note(str,t=2.4){text('notice',str);tipTime=t}
function resize(){
  view.size()
  ink.width=innerWidth;ink.height=innerHeight
}
const fmt=n=>String(Math.max(0,Math.ceil(n))).padStart(2,'0')
const time=n=>fmt(Math.floor(n/60))+':'+fmt(Math.floor(n%60))
const bar=(n)=>'<i><b style="width:'+Math.round(clamp(n,0,1)*100)+'%"></b></i>'
const army=()=>s.units.filter(u=>u.speed&&!u.team&&live(u))
const active=()=>!state.menu&&!state.paused&&s.over===null
function language(){
 document.documentElement.lang=en?'en':'zh-CN'
 text('language',tr('EN','中文'));text('audio',muted?tr('静音','OFF'):tr('声音','SFX'))
 text('operation',tr('云端港  /  01','SKYPORT  /  01'))
 text('subtitle',tr('前线指挥官','FIELD COMMAND'))
 html('brief',tr('俯瞰战场，指挥装甲集群。<br>接管一名士兵，亲手切断敌方电力。','Command your squad from above.<br>Take the shot that cuts their power.'))
 text('start',tr('进入战场','DEPLOY'));text('difficulty',state.hard?tr('难度 · 精英','ELITE'):tr('难度 · 标准','STANDARD'))
 text('hint',tr('Tab 切换视角　/　WASD 移动　/　Esc 暂停','Tab   Switch view     /     WASD   Move     /     Esc   Pause'))
 html('keys',tr('<kbd>左键</kbd> 选中 / 框选<br><kbd>右键</kbd> 移动 / 攻击<br><kbd>1–5</kbd> 选择兵种<br><kbd>WASD</kbd> 平移 · 滚轮缩放<br><kbd>Esc</kbd> 作战指南','<kbd>LMB</kbd> Select / drag<br><kbd>RMB</kbd> Move / attack<br><kbd>1–5</kbd> Unit type<br><kbd>WASD</kbd> Pan · Wheel zoom<br><kbd>Esc</kbd> Field manual'))
 $('roster').innerHTML=roster.slice(0,3).map((k,i)=>'<button data-class="'+k+'" title="'+tr('接管 ','Control ')+name(k)+'"><span class="face" data-index="'+i+'"></span><strong>'+name(k)+'</strong><small>'+powerName[k][+en]+'</small><i><b></b></i></button>').join('')
 $('shop').innerHTML=items.map(k=>'<button data-buy="'+k+'">'+name(k)+'<small></small></button>').join('')
 $('orders').innerHTML='<button id="take"></button><button id="all">'+tr('全选','All')+'</button><button id="rush">'+tr('总攻总部','Assault HQ')+'</button><button id="support"></button>'
 $('take').onclick=swap;$('all').onclick=()=>select(army());$('rush').onclick=rush;$('support').onclick=airMode
 text('menu',tr('返回主菜单','Main menu'))
}
function select(list){
 selected=list.filter(live)
 if(selected.length)sound('select')
}
// Only an acquired lock can be lost. Clear it before a deliberate release.
let captured=false
function syncLock(){
 const wasCaptured=captured
 captured=document.pointerLockElement===canvas
 if(captured){
   if(!active()||!s.player)pointerOff()
 }else if(wasCaptured&&active()&&s.player)dialog()
}
document.addEventListener('pointerlockchange',syncLock)
function pointerOff(){
 captured=false
 if(document.pointerLockElement)document.exitPointerLock()
 fire=false;state.zoom=false;pointer=null;held.clear()
}
function lock(){
 // Promise fulfillment can precede the queued change event by one frame.
 try{canvas.requestPointerLock()?.then(syncLock,()=>{})}catch{}
}
const threats=new Map()
const impact=$('impact'),duration={hit:.15,head:.23,kill:.38}
let impactTime=0
function resetFeedback(){
 impactTime=hurt=0
 impact.dataset.cue=''
 threats.clear()
 $('threats').replaceChildren()
}
function incoming(u,attacker){
 hurt=.38
 if(!attacker)return
 let arc=threats.get(attacker.id)
 if(!arc){
   const path=document.createElementNS('http://www.w3.org/2000/svg','path')
   path.setAttribute('d','M-30 -66 Q0 -84 30 -66 Q0 -96 -30 -66')
   $('threats').append(path)
   arc={path};threats.set(attacker.id,arc)
 }
 // Store the bearing of the shot, even if its source is destroyed.
 arc.angle=dir(u,attacker);arc.life=.9
}
function feedback(dt){
 for(const [id,arc] of threats){
   arc.life-=dt
   if(arc.life<=0){arc.path.remove();threats.delete(id);continue}
   const angle=(arc.angle-s.player.yaw)*180/Math.PI
   arc.path.setAttribute('transform','rotate('+angle+')')
   arc.path.style.opacity=Math.min(1,arc.life*6)
 }
}
function swap(){
 if(!active())return
 if(s.player){leave();return}
 const u=selected.find(live)||army()[0]
 if(!u){note(tr('等待援军','Waiting for reinforcements'));return}
 s.player=u;selected=[u];pointerOff();air=false
 state.pitch=-.045
 u.yaw=u.dest?dir(u,u.dest):u.yaw
 u.path=[];u.focus=u.dest=null
 lock();view.event(s,{type:'switch'});sound('switch')
 ui()
}
function leave(dead=false){
 const u=s.player
 if(!u)return
 state.look.x=clamp(u.x,-16,16);state.look.z=clamp(u.z,-23,23)
 resetFeedback()
 u.rise=u.vy=0;s.player=null;pointerOff();view.event(s,{type:'switch'});sound('switch')
 selected=dead?army().slice(0,1):[u]
 if(dead)note(tr('单位阵亡 · 已返回指挥视角','Unit lost · Back in command'))
 ui()
}
$('roster').onclick=e=>{
 const k=e.target.closest('button')?.dataset.class
 const unit=heroFor(s,k)
 if(unit){selected=[unit];swap()}
}
function buy(k){
 if(!active()||s.player)return
 const response=purchase(s,k)
 if(response==='ok'){sound('order');ui();return}
 const reason={factory:tr('先建造战车厂','Build a factory first'),barracks:tr('需要兵营','Build barracks first'),funds:tr('资源不足 · 占领金色矿点可增加收入','Capture gold sites for more credits'),full:tr('建造队列已满','Queue full'),exists:tr('建筑已部署','Already deployed'),limit:tr('战场单位已满','Army at capacity')}
 note(reason[response]);sound('empty')
}
$('shop').onclick=e=>{const btn=e.target.closest('[data-buy]');if(btn)buy(btn.dataset.buy)}
function march(pos,focus,list=selected){
 if(!pos||!list.length)return
 const at={x:clamp(pos.x,-42,42),z:clamp(pos.z,-61,61)}
 issue(s,list,at,focus);command={...at,t:1};sound('order')
}
function rush(){
 if(!active())return
 const squad=army().filter(a=>a!==s.player)
 if(!squad.length){note(tr('等待援军','Waiting for reinforcements'));return}
 if(!s.player)select(squad)
 const hq=building(s,1,'hq')
 if(hq)march(hq,hq,squad)
 if(!s.blackout[1]){
   note(tr('已下令总攻 · 护盾仍在，先炸电厂','Assault ordered · Hit the reactor to drop shields'))
   return
 }
 s.assaultOrdered=true
 if(s.player){note(tr('已下令总攻 · ','Assault ordered · ')+squad.length+tr(' 个友方单位',' allies'),1.8);return}
 note(tr('全军突击敌方总部','All units • Assault enemy HQ'))
}
function airMode(){
 if(!active())return
 if(s.strike>0){note(tr('支援冷却中','Support recharging'));return}
 if(s.player){strike(s,view.trace(s).at,true);return}
 air=!air
 note(air?tr('点击轰炸区域 · 右键取消','Mark a strike · Right click cancels'):'',5)
}
function reset(menu=false){
 pointerOff()
 Object.assign(state,{menu,paused:false,look:{x:0,z:0,scale:66},pitch:0})
 s=match(state.hard);selected=army().slice(0,1);air=false;command=null;hurt=flash=0;resetFeedback()
 $('veil').hidden=true;$('home').hidden=$('shade').hidden=!menu
 $('battle').hidden=$('pause').hidden=menu
 note('');language()
 if(!menu){mute(muted);suspend(false);sound('start');ui()}
 else suspend(true)
 view.camera(s,state,clock,0)
}
function dialog(){
 const ended=s.over!==null
 pointerOff();$('veil').hidden=false
 if(!ended){state.paused=true;suspend(true)}
 text('state',ended?'FRONTLINE   /   '+time(s.t):'FRONTLINE   /   PAUSED')
 text('title',ended?(s.over?tr('防线失守','Defeat'):tr('行动成功','Victory')):tr('行动暂停','Paused'))
 text('info',ended?tr('击破 '+s.score+' 个目标 · '+time(s.t),'Targets destroyed  '+s.score+'   /   '+time(s.t)):tr('击毁红方总部。八分钟后按总部剩余耐久判胜，平局守方胜。','Destroy the red HQ. At 8:00 the stronger HQ wins. Ties favor red.'))
 html('controls',ended?'':tr('<kbd>指挥</kbd> 框选友军，右键移动或攻击。空格回基地，数字 1–5 切兵种。<br><kbd>建设</kbd> 矿点驻守 4 秒后增收。战车厂解锁坦克和无人机。<br><kbd>Tab 接管</kbd> 鼠标瞄准，左键射击，右键瞄镜，空格跳跃，R 换弹。<br><kbd>Q</kbd> 职业技能　<kbd>E</kbd> 手雷　<kbd>F</kbd> 空袭　<kbd>Tab</kbd> 返回指挥<br><kbd>G</kbd> 下令总攻。突击兵开火会解除隐身。摧毁电厂可让总部护盾和炮塔失效 32 秒。','<kbd>RTS</kbd> Drag to select, right click to order. Space centers base. 1–5 select classes.<br>Hold a gold site for 4s to earn credits. Factory unlocks tanks and drones.<br><kbd>Tab</kbd> Take control. LMB fires, RMB zooms, Space jumps, R reloads.<br><kbd>Q</kbd> Skill　<kbd>E</kbd> Grenade　<kbd>F</kbd> Air strike　<kbd>Tab</kbd> Return to command<br><kbd>G</kbd> Order assault. Firing breaks cloak. Destroy the reactor for 32s of turret downtime.'))
 text('resume',ended?tr('再战一局','RETRY'):tr('继续战斗','RESUME'))
}
function resume(){
 if(s.over!==null){reset();return}
 state.paused=false;$('veil').hidden=true;suspend(false)
 if(s.player)lock()
}
$('menu').onclick=()=>reset(true);$('resume').onclick=resume
$('difficulty').onclick=()=>{state.hard=!state.hard;language()}
$('language').onclick=()=>{en=!en;try{localStorage.frontlineLang=en?'en':'zh'}catch{}language();if(!state.menu)ui()}
$('audio').onclick=()=>{muted=!muted;try{localStorage.frontlineSound=muted?'off':'on'}catch{}mute(muted);language();sound('select')}
$('start').onclick=()=>reset();$('pause').onclick=dialog
function ui(){
 const u=s.player
 $('rts').hidden=!!u;$('fps').hidden=!u
 text('clock',time(Math.ceil(Math.max(0,480-s.t))))
 for(const [t,id] of ['friend','foe'].entries()){
   const base=building(s,t,'hq'),n=base?base.hp/base.max:0
   const l=t?tr('敌方总部','RED HQ'):tr('我方总部','BLUE HQ')
   html(id,l+'　'+Math.ceil(n*100)+'%'+bar(n))
 }
 html('budget','▰ '+Math.floor(s.coins[0])+' <small>+'+s.income[0]+'/s</small>')
 const lead=!u&&!s.blackout[1]&&army().some(a=>a.kind==='assault')
 let goal=lead?tr('01   点击飞隼，接管突击兵','01   Select Kestrel to take control'):
   tr('02   炸毁电厂，解除护盾','02   Destroy the reactor')
 if(u&&u.kind==='assault'&&!s.blackout[1]){
   if(flank(u))goal=tr('02   对准金标，按 W 绕到电厂侧翼','02   Face the gold marker · W to flank')
   else if(dist(u,building(s,1,'power'))<29)goal=tr('02   瞄准电厂，按 E 投雷并开火','02   Aim at reactor · E + fire')
 }
 const remaining=s.blackout[1]
 $('mission').classList.toggle('breach',remaining>0)
 $('mission').style.setProperty('--remaining',remaining/32*100+'%')
 $('rush').classList.toggle('breach',remaining>0)
 if(remaining){
   goal=tr('03   敌方停电 ','03   Red offline ')+Math.ceil(remaining)+'s'
   if(!u)goal+=s.assaultOrdered?tr('   /   攻下总部','   /   Destroy HQ'):tr('   /   G 总攻','   /   G Assault')
 }
 if(s.blackout[0])goal+=tr('  我方停电 ','  Blue offline ')+Math.ceil(s.blackout[0])+' s'
 text('mission',goal)
 if(u){
   $('helmet').dataset.index=roster.indexOf(u.kind)
   html('helmet',name(u.kind)+'　<b>'+Math.ceil(u.hp)+'</b> / '+u.max+bar(u.hp/u.max))
   html('rounds',u.reload?tr('换弹中 ','Reloading ')+u.reload.toFixed(1):'<b>'+u.ammo+'</b> / '+u.clip+'　 R')
   const skill=(k,label,cd)=>'<button data-skill="'+k+'"><kbd>'+k+'</kbd>'+label+'<small class="'+(cd?'':'ready')+'">'+(cd?Math.ceil(cd)+'s':tr('就绪','READY'))+'</small></button>'
   html('skills',skill('Q',powerName[u.kind][+en],u.q)+skill('E',tr('手雷','Frag'),s.grenade)+skill('F',tr('空袭','Air strike'),s.strike)+skill('Tab',tr('指挥','Command'),0))
   text('aim',u.buff>0?powerName[u.kind][+en]+' '+u.buff.toFixed(1)+'s':'')
   text('mouse',document.pointerLockElement?'':tr('点击锁定鼠标 · 也可拖动瞄准 · Tab 返回','Click to lock or drag to aim · Tab returns'))
 }else{
   selected=selected.filter(live)
   const n=selected.length
   for(const button of $('roster').children){
     const unit=heroFor(s,button.dataset.class)
     button.disabled=!unit
     button.classList.toggle('lead',lead&&button.dataset.class==='assault')
     button.classList.toggle('picked',selected.includes(unit))
     button.querySelector('b').style.width=(unit?100*unit.hp/unit.max:0)+'%'
   }
   text('take','Tab  '+(n===1?name(selected[0].kind):tr('接管','Control'))+(n>1?' ×'+n:''))
   text('support',air?tr('选择目标','Mark target'):'F  '+tr('空袭','Strike')+(s.strike?' '+Math.ceil(s.strike)+'s':''))
   $('support').className=air?'target':''
   for(const btn of $('shop').children){
     const k=btn.dataset.buy,data=spec[k==='guard'?'tower':k],exists=!data.speed&&building(s,0,k)
     const queued=!data.speed&&s.queue.some(q=>!q.team&&q.kind===k)
     btn.disabled=!!(exists||queued);btn.className=exists?'built':''
     btn.querySelector('small').textContent=exists?'✓':queued?'…':'▰ '+data.cost
   }
   html('queue',s.queue.filter(q=>!q.team).map(q=>'<span>'+name(q.kind)+' '+Math.ceil(q.time)+'s'+bar(1-q.time/q.total)+'</span>').join(''))
 }
}

function action(code){
 const u=s.player
 if(code==='Tab'){swap();return}
 if(code==='KeyG'){rush();return}
 if(code==='KeyF'){airMode();return}
 if(u){
   if(code==='KeyQ')ability(s,u)
   if(code==='KeyR'&&u.ammo<u.clip&&!u.reload){reload(u);sound('reload')}
   if(code==='Space'&&!u.rise&&u.r<.8)u.vy=6.3
   if(code==='KeyE'){
     const aim=view.trace(s).at,d=dist(aim,u)||1,f=Math.min(1,29/d)
     strike(s,{x:u.x+(aim.x-u.x)*f,z:u.z+(aim.z-u.z)*f})
   }
 }else{
   if(code==='Space'){state.look.x=0;state.look.z=33}
   if(code.startsWith('Digit')){
     const k=roster[Number(code.slice(5))-1],list=army().filter(a=>a.kind===k)
     if(list.length)select(list);else if(k)note(tr('当前没有','No units • ')+name(k))
   }
 }
}
$('skills').onclick=e=>{const k=e.target.closest('button')?.dataset.skill;if(k)action(k==='Tab'?k:'Key'+k)}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 if(e.code==='Tab'||e.code==='Space')e.preventDefault()
 if(e.repeat)return
 if(e.code==='Escape'||e.code==='KeyP'){
   // The same Escape can arrive after pointerlockchange already paused us.
   if(state.paused){
     if(e.code==='KeyP'||!s.player)resume()
   }else if(active())dialog()
   return
 }
 if(!active())return
 held.add(e.code);action(e.code)
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>{if(active())dialog()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())dialog()})
canvas.addEventListener('contextmenu',e=>e.preventDefault())
function near(x,y){
 let best=Infinity,pick
 for(const u of s.units){
   if(!live(u))continue
   const p=view.project(u.x,u.h*.52,u.z),d=Math.hypot(p.x-x,p.y-y)
   if(d<Math.max(14,u.r*innerHeight/state.look.scale*.53)&&d<best){best=d;pick=u}
 }
 return pick
}
canvas.addEventListener('mousedown',e=>{
 if(!active())return
 const x=e.clientX,y=e.clientY
 if(s.player){
   if(!document.pointerLockElement)lock()
   if(e.button===0)fire=true
   if(e.button===2)state.zoom=true
   return
 }
 if(air){
    if(e.button===0)strike(s,view.floor(x,y),true)
    air=false;note('');return
 }
 if(e.button===0)pointer={x,y,endX:x,endY:y,shift:e.shiftKey,hero:pins.hit(x,y)}
 if(e.button===2){
   const u=near(x,y)
   march(u||view.floor(x,y),u?.team?u:null)
 }
})
window.addEventListener('mouseup',e=>{
 if(e.button===0)fire=false
 if(e.button===2)state.zoom=false
 if(e.button!==0||!pointer||!active())return
 const {x,y,shift,hero}=pointer;pointer=null
 if(Math.hypot(e.clientX-x,e.clientY-y)>7){
   select(army().filter(u=>{
     const p=view.project(u.x,u.h*.5,u.z)
     return (p.x-x)*(p.x-e.clientX)<=0&&(p.y-y)*(p.y-e.clientY)<=0
   }))
   return
 }
 const u=hero||near(x,y)
 if(u&&!u.team){
   if(u.speed)select(shift?[...new Set([...selected,u])]:[u])
   else note(name(u.kind)+'  '+Math.ceil(u.hp)+' / '+u.max)
 }else march(u||view.floor(x,y),u||null)
})
canvas.addEventListener('dblclick',e=>{if(active()&&!s.player){const u=pins.hit(e.clientX,e.clientY)||near(e.clientX,e.clientY);if(live(u)&&!u.team&&u.speed){selected=[u];swap()}}})
window.addEventListener('mousemove',e=>{
 if(!active())return
 if(s.player){
   if(document.pointerLockElement||e.buttons){
     const f=state.zoom?.00145:.0028
     s.player.yaw+=clamp(e.movementX,-210,210)*f
     state.pitch=clamp(state.pitch-clamp(e.movementY,-210,210)*f,-1.34,1.15)
   }
 }else if(pointer){pointer.endX=e.clientX;pointer.endY=e.clientY}
})
canvas.addEventListener('wheel',e=>{
 if(active()&&!s.player){
   const p=view.floor(e.clientX,e.clientY),look=state.look
   const old=look.scale
   look.scale=clamp(old*Math.exp(clamp(e.deltaY*.0018,-.28,.28)),18,70)
   look.x+=(p.x-look.x)*(1-look.scale/old);look.z+=(p.z-look.z)*(1-look.scale/old)
 }
})
map.onclick=e=>{
 if(!active()||s.player)return
 const b=map.getBoundingClientRect()
 state.look.x=(e.clientX-b.left)/b.width*90-45
 state.look.z=(e.clientY-b.top)/b.height*128-64
}
function move(dt){
 const u=s.player
 const key=(a,b)=>Number(held.has('Key'+a)||held.has('Arrow'+b))
 const x=key('D','Right')-key('A','Left'),f=key('W','Up')-key('S','Down')
 if(u){
   u.yaw+=(Number(held.has('KeyL'))-Number(held.has('KeyJ')))*dt*1.8
   state.pitch=clamp(state.pitch+(Number(held.has('KeyI'))-Number(held.has('KeyK')))*dt*1.2,-1.34,1.15)
   if(x||f){
     const step=(state.zoom?.62:held.has('ShiftLeft')?1.37:1)*u.speed*dt/Math.hypot(x,f)
     u.x+=(Math.sin(u.yaw)*f+Math.cos(u.yaw)*x)*step
     u.z+=(-Math.cos(u.yaw)*f+Math.sin(u.yaw)*x)*step;u.walk+=step
     slide(u,s.blocks)
   }
   u.vy-=18*dt;u.rise=Math.max(0,u.rise+u.vy*dt)
   if(!u.rise)u.vy=0
   view.camera(s,state,clock,dt)
   if((fire||held.has("Enter"))&&!u.fire&&!u.reload){
     const {target,at,crit}=view.trace(s)
     if(target&&dist(u,at)>u.range*1.8)note(tr('超出射程 · 向前推进','Out of range · Move closer'),.7)
     shoot(s,u,target,at,crit)
   }
 }else{
   const look=state.look
   look.x=clamp(look.x+x*dt*45,-36,36);look.z=clamp(look.z-f*dt*45,-54,54)
 }
}
function events(){
 let cue
 for(const e of s.events){
   const {type,u,value}=e
   view.event(s,e)
   if(type==='shot'){
     const d=s.player?dist(s.player,u):25
     sound(u.kind==='tank'?'tank':u.kind==='assault'?'rifle':'heavy',d)
     if(u===s.player)flash=.055
   }else{
     if(type==='hit'){
       if(!cue||duration[value]>duration[cue])cue=value
       continue
     }
     sound(type,type==='blast'&&s.player?dist(u,s.player):0)
     if(type==='hurt')incoming(u,e.v)
     if(type==='blackout')note(u.team?tr('护盾解除   /   G  总攻总部','Shields down   /   G  Assault HQ'):tr('我方停电 · 守住总部','Power lost · Defend HQ'),4)
     if(type==='ready')note(name(u.kind)+tr(' 已就绪',' ready'),1.6)
     if(type==='restore'&&u.team)s.assaultOrdered=false
     if(type==='restore')note((u.team?tr('敌方','Red '):tr('我方','Blue '))+tr('电力恢复','power restored'))
     if(type==='capture')note((u.owner?tr('敌方占领矿点','Red site secured'):tr('矿点已占领 +4/s','Site secured +4/s')))
     if(type==='warning')note(value==='power'?tr('3 秒后恢复供电','Power restored in 3s'):tr('敌军出动 · 第 '+s.wave+' 波','Incoming wave '+s.wave))
     if(type==='victory'||type==='defeat')dialog()
   }
 }
 // Multiple victims of the same explosion share one confirmation.
 if(cue&&s.player){
   sound(cue)
   if(!impact.dataset.cue||duration[cue]>=duration[impact.dataset.cue]){
     impact.dataset.cue=cue;impactTime=duration[cue]
   }
 }
 s.events.length=0
 if(s.player&&!live(s.player)&&s.over===null)leave(true)
}
// Stay east of both turrets until the reactor can be hit side-on.
const east={x:41,z:22},lane={x:41,z:-48}
function flank(u){
 if(u.z<=-44||u.x<25&&u.z<12)return null
 return u.x<37.5&&u.z>=12?east:lane
}
function drawRoute(){
 const scout=heroFor(s,'assault'),reactor=building(s,1,'power')
 if(!scout||!reactor)return
 const turn=flank(scout)
 const route=[scout,...(turn===east?[east]:[]),...(turn?[lane]:[]),reactor]
 const points=route.map(a=>view.project(a.x,.35,a.z))
 g.save();g.lineJoin='round';g.lineCap='round'
 g.beginPath()
 for(const pt of points)g.lineTo(pt.x,pt.y)
 g.strokeStyle='#1b2137c9';g.lineWidth=5;g.stroke()
 g.setLineDash([9,6]);g.strokeStyle=gold;g.lineWidth=2.5;g.stroke();g.setLineDash([])
 for(let i=1;i<points.length;i++){
   const {x,y}=points[i],prev=points[i-1]
   if(Math.hypot(y-prev.y,x-prev.x)<25)continue
   g.save();g.translate(x,y);g.rotate(Math.atan2(y-prev.y,x-prev.x))
   g.beginPath();g.moveTo(-22,-6);g.lineTo(-15,0);g.lineTo(-22,6)
   g.lineWidth=5;g.strokeStyle='#182134';g.stroke();g.lineWidth=3;g.strokeStyle=gold;g.stroke()
   g.restore()
 }
 g.restore()
 return points
}
const font='bold 13px Arial, sans-serif'
function tag(x,y,msg,c){
 g.font=font;const w=g.measureText(msg).width+12
 g.fillStyle='#0b151ce6';g.fillRect(x-w/2,y-14,w,20)
 g.fillStyle=c;g.textAlign='center';g.fillText(msg,x,y)
}
function overlay(dt,fade){
 const w=innerWidth,h=innerHeight,u=s.player
 g.clearRect(0,0,w,h)
 if(state.menu){markers.finish();return}
 if(fade>0){
   g.fillStyle='rgba(103,218,255,'+(fade*.32)+')';g.fillRect(0,0,w,h)
   if(fade>.06){pins.hide();markers.finish();return}
 }
 if(hurt>0){
   const vignette=g.createRadialGradient(w/2,h/2,h*.19,w/2,h/2,w*.56)
   vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'rgba(255,44,14,'+hurt*2+')')
   g.fillStyle=vignette;g.fillRect(0,0,w,h)
 }
 const route=!u&&!s.blackout[1]?drawRoute():null
 const bars=u?null:[]
 mini.fillStyle='#111c24';mini.fillRect(0,0,300,400)
 mini.fillStyle='#444247';mini.fillRect(129,0,42,400)
 const mx=x=>150+x*3.33,mz=z=>200+z*3.125
 for(const rock of rocks){
   mini.fillStyle='#624237';mini.beginPath();mini.arc(mx(rock.x),mz(rock.z),rock.r*3.2,0,7);mini.fill()
 }
 for(const [i,p] of s.posts.entries()){
   const c=p.owner<0?gold:p.owner?red:blue
   mini.fillStyle=c;mini.fillRect(mx(p.x)-8,mz(p.z)-8,16,16)
   const a=view.project(p.x,4.3,p.z)
   if(!u&&a.inside)tag(a.x,a.y,(i?'B':'A')+(Math.abs(p.progress)>0&&Math.abs(p.progress)<1?' '+Math.floor(100*Math.abs(p.progress))+'%':'  +4'),c)
 }
 for(const a of s.units){
   if(!live(a))continue
   const chosen=!u&&selected.includes(a)
   const c=a.team?red:blue,rad=a.speed?a.kind==='tank'?6:4:9,xx=mx(a.x),yy=mz(a.z)
   mini.fillStyle=(a===u||chosen)?'white':c
   mini.fillRect(xx-rad,yy-rad,rad*2,rad*2)
   if(a===u){
     mini.strokeStyle='white';mini.lineWidth=3;mini.beginPath();mini.moveTo(xx,yy);mini.lineTo(xx+Math.sin(a.yaw)*35,yy-Math.cos(a.yaw)*35);mini.stroke()
   }
   if(u&&a===u)continue
   const pos=view.project(a.x,a.h+a.rise+.45,a.z)
   if(!pos.inside)continue
   let x=pos.x,y=pos.y
   if(u){
     if(!a.speed&&(!a.team||a.kind==='power'||a.kind==='hq'))continue
     const range=dist(a,u)
     if(a.team&&(range<2.6||isHidden(a)))continue
     if(a.speed&&range>28)continue
     if(!view.exposed(s,a))continue
     if(a.speed)markers.show(s,a,x,y)
     if(!a.team)continue
   }
   if(!u&&chosen){
     const feet=view.project(a.x,.07,a.z)
     const r=Math.max(9,(a.r+.6)*h/(state.look.scale*2))
     g.beginPath();g.ellipse(feet.x,feet.y,r,r*.84,0,0,Math.PI*2);g.strokeStyle=blue;g.lineWidth=2;g.stroke()
     if(a.dest){
       const dest=view.project(a.dest.x,.1,a.dest.z)
       g.strokeStyle='#75eeffa0';g.setLineDash([5,6]);g.beginPath();g.moveTo(feet.x,feet.y);g.lineTo(dest.x,dest.y);g.stroke();g.setLineDash([])
     }
   }
   if(!a.speed&&(a.kind==='hq'||a.kind==='power'||(a.kind==='tower'&&s.blackout[a.team]))){
     tag(x,y-10,a.kind==='tower'?tr('离线','OFF'):name(a.kind)+(u?' '+Math.round(dist(a,u))+'m':''),c)
   }
   const size=a.speed?23:50
   if(!u)bars.push({unit:a,x,y,width:size})
   g.fillStyle='#15161add';g.fillRect(x-size/2-1,y-4,size+2,5)
   g.fillStyle=a.flash>0?'#fff':c;g.fillRect(x-size/2,y-3,size*a.hp/a.max,3)
 }
 markers.finish()
 view.skills.overlay(g,s,w,h)
 if(u){
   g.save();g.translate(w/2,h/2);g.lineWidth=2;g.shadowBlur=3;g.shadowColor='#000'
   g.fillStyle='white';g.fillRect(-1.5,-1.5,3,3)
   for(let i=0;i<4;i++){
     g.fillRect(7+flash*105,-1,8,2)
     g.rotate(Math.PI/2)
   }
   g.restore()
   const turn=u.kind==='assault'&&!s.blackout[1]?flank(u):null
   const goal=turn||building(s,1,'power')
   $('bearing').classList.toggle('action',!goal)
   if(!goal){
      $('bearing').style.left='50%'
      text('bearing',s.assaultOrdered?tr('Tab  返回指挥','Tab  Command view'):tr('G  总攻总部','G  Assault HQ'))
   }else{
      const a=dir(u,goal)-u.yaw,heading=Math.atan2(Math.sin(a),Math.cos(a))
      const title=turn===east?tr('右翼','Right flank'):turn===lane?tr('通道','East lane'):name(goal.kind)
      $('bearing').style.left=(50+clamp(heading,-1.15,1.15)*22)+'%'
      text('bearing',(heading<-.1?'◀ ':'')+title+'  '+Math.round(dist(goal,u))+'m'+(heading>.1?' ▶':''))
   }
 }else{
   pins.draw(g,s,bars,route,selected,dt)
   const top=view.floor(0,0),end=view.floor(w,h)
   mini.strokeStyle='#ffffffab';mini.lineWidth=4
   mini.strokeRect(mx(top.x),mz(top.z),mx(end.x)-mx(top.x),mz(end.z)-mz(top.z))
   if(pointer){
     g.fillStyle='#21e5fa33';g.strokeStyle=blue
     for(const op of ['fillRect','strokeRect'])g[op](pointer.x,pointer.y,pointer.endX-pointer.x,pointer.endY-pointer.y)
   }
   if(command){
     const a=view.project(command.x,.15,command.z)
     g.strokeStyle=blue;g.lineWidth=2;g.beginPath();g.arc(a.x,a.y,8+command.t*30,0,Math.PI*2);g.stroke()
     if((command.t-=dt)<=0)command=null
   }
 }
}
let prev=performance.now(),hud=0
function frame(now){
 const dt=Math.min(.1,(now-prev)/1000);prev=now
 if(!state.paused&&s.over===null){
   clock+=dt
   if(active()){
     tipTime-=dt;if(tipTime<=0)text('notice','')
     if(impactTime>0&&(impactTime-=dt)<=0)impact.dataset.cue=''
     hurt=Math.max(0,hurt-dt);flash=Math.max(0,flash-dt)
     for(let left=dt;left>0&&active();left-=1/40){
       const d=Math.min(left,1/40)
       move(d);tick(s,d);events()
     }
     if(s.player)feedback(dt)
     if((hud-=dt)<=0){ui();hud=.1}
   }
   overlay(dt,view.draw(s,state,clock,dt))
 }
 requestAnimationFrame(frame)
}
try{
 view=visuals(surface)
 window.addEventListener('resize',resize);resize();language()
 requestAnimationFrame(frame)
}catch(e){
 $('fault').hidden=false;text('fault','3D 渲染启动失败 / Unable to start WebGL 2 · '+e.message);throw e
}
