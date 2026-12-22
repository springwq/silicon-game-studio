const ink='#151532',cream='#fff0cc',mint='#63edd7',gold='#ffca62',pink='#fe8e99',actors=[['阿策','策划','擅长战略 · 解锁雪原',400,gold],['比特','程序','擅长射击 · 解锁空港',500,mint],['小测','测试','延长试玩时间 · 两组通用',300,pink]]
let team=[],phase=0,focusId=0,spent=0,g,t=0,seed=1
function r(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
function bot(x,y,n,blink=false){
let c=actors[n][4];r(x+6,y+21,18,7,ink);r(x+9,y+22,12,5,c);r(x+14,y+2,2,6,ink);r(x+13,y,4,4,c);r(x+2,y+9,26,11,ink);r(x+5,y+6,20,17,ink);r(x+6,y+7,18,15,c);r(x+7,y+7,15,2,cream);r(x+3,y+12,2,6,c);r(x+25,y+12,2,6,c);r(x+8,y+11,14,9,ink);for(let a of [11,17])r(x+a,y+14,2,blink?1:4,cream);r(x+14,y+24,3,2,ink);if(n===2)r(x+19,y+5,6,4,pink)
}
function icon(el,n){g=el.getContext('2d');bot(1,1,n)}
icon(document.getElementById("logo"),1)
function draw(){g=city.getContext('2d');seed=37;t++
let sky=g.createLinearGradient(0,0,0,134);(night?['#050b23','#161b4e','#392d6b','#7963a0']:level>=4?['#1d3e73','#609aca','#f59c87','#fbd185']:['#292453','#69488e','#ec7791','#ffb063']).forEach((c,i)=>sky.addColorStop(i/3,c));r(0,0,480,150,sky)
for(let i=0;i<90;i++)r(rnd()*480,rnd()*70,1,1,i%5===Math.floor(t/14)%5?'#ffffff':'#bd9acb')
for(let j=-24;j<=24;j++){let w=Math.round(Math.sqrt(576-j*j));r(357-w,67+j,2*w,1,night?'#cddaff':j<7?'#fff1ad':'#ffd383')}
for(let i=0;i<28;i++){let x=(rnd()*550+t/44)%550-70,y=38+rnd()*60;for(let j=0;j<4;j++)r(x+j*10,y-j%2*2,10+Math.floor(rnd()*20),2,'#ffafa955')}
function block(x,y,w,c){r(x,y,w,140-y,c);for(let a=2;a<w-2;a+=4)for(let b=y+4;b<136;b+=5)if(rnd()>.57)r(x+a,b,2,2,rnd()>.5?'#ffbf85':'#a393d8')}
for(let k=0;k<2;k++)for(let x=0;x<480;x+=14)block(x,74+k*25+rnd()*32,17,k?'#392e63':'#825584')
for(let x of [390,419]){r(x,12,1,42,ink);r(x,11,1,2,pink);for(let j=0;j<6;j++){let w=2+j*2;r(x-w,31+j*9,w*2,83-j*9,'#352f60');for(let a=0;a<3;a++)r(x-w,31+j*9+a*3,w*2,1,'#ffa590')}block(x-12,86,24,ink)}
r(391,70,29,4,'#413363');r(391,70,29,1,cream)
for(let x of [8,127,241,460]){r(x,0,6,141,ink);r(x+5,0,1,136,'#c37b93')}
r(0,0,480,6,ink);r(0,132,480,80,ink);r(0,134,480,5,'#765079');r(0,148,480,60,'#48305a')
for(let y=150;y<208;y+=9){r(0,y,480,1,'#30244b');for(let i=0;i<7;i++)r(i*80+y%7*11,y,1,9,'#30244b')}
for(let x of [74,286]){r(x+52,0,1,86,ink);r(x+48,82,10,4,ink);r(x+43,86,20,4,ink);r(x+40,90,26,2,gold);if(!night)for(let j=0;j<54;j++)r(x+40-j/2,92+j,26+Math.floor(j),1,'#ffbe5314')}
function plant(x,y){for(let i=0;i<12;i++){let a=x+Math.floor(rnd()*26)-13;let b=y-8-rnd()*26;r(a,b,4,y-b,'#276270');r(a-2,b,6,9,i%2?'#53b79a':'#408995')}r(x-11,y,24,5,'#ffad80');r(x-9,y+5,20,15,'#ae5765');r(x-9,y+5,6,15,'#e97a68')}
plant(25,152);plant(449,155)
for(let [k,x] of [76,283].entries()){
r(x-9,182,148,6,'#271d41');for(let a of [x,x+115]){r(a,145,7,39,ink);r(a,149,2,32,'#936079')}
r(x-6,140,134,10,ink);r(x-5,141,132,4,'#ffa267');r(x-4,145,130,2,'#ad5660')
r(x+17,103,55,33,ink);r(x+20,106,49,26,'#363966');r(x+39,135,10,5,ink)
for(let j=0;j<6;j++)r(x+24+j%3*2,110+j*3,Math.floor(rnd()*27)+6,1,[mint,pink,gold][j%3])
r(x+25,138,39,2,'#d6afff');r(x+4,130,9,10,cream);r(x+11,132,5,5,cream);r(x+12,133,3,3,ink)
r(x+82,128,31,38,ink);r(x+85,131,25,32,'#6457a3');r(x+94,164,6,18,ink);r(x+80,180,34,4,ink)
work(x,k)
}
props()
}


let arrivals={0:-5000,1:-5000},handoff=0;
function work(x,k){
let n=team[k];if(n==null||step==='work'&&n===(snow?1:0))return
let age=reduced?100:(performance.now()-arrivals[n])/25,p=Math.min(1,age/42),bob=p<1?Math.sin(age*.8)*2:Math.sin(t*.2+k)
let color=actors[n][4],ax=x+63,ay=111
r(x+21,107,47,25,'#17243e')
if(n===1){for(let i=0;i<6;i++)r(x+23+i%3*3,109+i*4,Math.min(29-i%2*10,(t+i*17)%48),2,[mint,pink,gold][i%3])}
else{r(x+39,107,9,25,'#287c9e');r(x+36,112,16,4,cream);r(x+36,124,16,4,cream);r(x+23+t%38,112,4,4,mint);r(x+60-t%36,124,4,4,pink)}
if(phase>0){r(x+17,98,55,3,ink);r(x+17,98,phase===3?55:phase>=4?Math.floor(t*2)%55:phase*18+Math.floor(t/8)%12,3,color)}
let a=Math.round(218+(ax-218)*p),b=Math.round(145+(ay-145)*p+bob)
g.save();g.translate(a,b);g.scale(2,2);bot(0,0,n,t%78<3);g.restore()
if(p<1){for(let j=0;j<2;j++)r(a+14+16*j,b+54+(j===Math.floor(age/4)%2?3:0),12,6,ink)}
else{let hand=Math.floor(t/4+k)%2;r(a-4,b+33,23,7,ink);r(a-9,b+30+hand*3,11,7,color);r(a+1,b+36-hand*3,10,6,cream)
if(phase===1||phase>=3||age<112){let msg=n===0?'Claude':'Codex';r(a+2,90,52,16,ink);r(a+22,106,5,3,ink);g.fillStyle=color;g.font='bold 10px sans-serif';g.fillText(msg,a+7,102)}}
}
function props(){
for(let x of [48,407]){r(x,139,25,41,ink);r(x+2,141,21,37,'#785775');for(let j=0;j<2;j++){r(x+2,158+j*19,21,2,ink);for(let z=0;z<4;z++)r(x+4+z*4,145+j*19-z%2*2,3,13+z%2*2,[mint,pink,gold,cream][z])}}
r(202,104,75,42,ink);r(205,107,69,36,'#254262');r(236,108,7,34,'#4cb8dc')
for(let y of [115,132]){r(228,y,23,4,cream);r(210+t%46,y,4,4,mint);r(264-t%45,y+4,4,4,pink)}
for(let x of [82,289]){r(x,128,8,12,'#713d53');r(x+1,128,6,2,cream);r(x+2,122-t%20/3,2,4,'#ffffffaa')}
if(level>=2){for(let z=0;z<3;z++){r(54,102+z*10,29,10,ink);r(56,103+z*10,25,7,'#493f78');r(58,105+z*10,3,3,mint);r(64,105+z*10,4+t%12,2,gold)}}
if(level>=3){r(390,88,49,34,ink);r(393,91,43,28,'#383563');for(let z=0;z<6;z++){let h=4+z*3+t%5;r(395+z*7,117-h,4,h,z%2?gold:mint)}}
if(false){r(200,147,81,6,ink);r(200,147,81,2,gold);r(203,153,5,22,ink);r(272,153,5,22,ink);if(team.length===3){work(185,2)}return}
let u=phase===3?Math.min(1,(performance.now()-handoff)/850):(1+Math.sin(t/40))/2
let x=['ready','light'].includes(step)?Math.round(285-102*Math.min(1,age/1050)):173+Math.round(95*u);bot(x,157+Math.round(2*Math.sin(t/3)),2,t%68===0);label(x+14,199,'Dot',cream,9);
if(step==='night'||step==='light'){let px=63+Math.floor(24*Math.sin(t/8));bot(px,158,0);r(px+17,169,15,17,cream);r(px+19,173,10,2,ink);label(px+16,197,'PM',cream,9)}
if(step==='work'){r(205,108,68,35,ink);if(snow){r(208,110,62,30,'#bbd8f0');r(232,110,11,30,'#377799');for(let y of [116,130])r(225,y,27,4,'#8f5542')}else{line(215,116,239,125,mint,5);line(239,125,263,116,mint,5);ring(239,125,7,gold)}}
r(x+19,174,13,10,gold);r(x+20,176,11,2,cream)
}
const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const chapters=['派工','调试','夜班','评分','验收','交付']
const logNames=['双人分工','像素办公室与可玩原型','双平台打包','招聘与重复发行','员工影响游戏玩法','夜市捉迷藏','谁在装 NPC？','夜市灯光与编号','午夜回响关卡验收','四个时间循环谜题','午夜回响双平台打包','吉隆坡夜市','指挥与第一人称作战','启动渲染优化','东侧突击引导','命中和来袭方向','桌面端鼠标锁定','安装路径兼容','改善近距离爆炸视野','离线客户端说明','失焦暂停','阵亡镜头','Windows 安装验证','掩体遮挡血条','英雄头像','敌我识别','维修波与护盾','Unity 桌面与网页版本','网页瞄准与射击分离']
const records=[
 ['从经营游戏公司开始','1cc3d7b · 工作室演示。Steven 原话「这个项目没什么意思，游戏也不够好玩」。夜市与时间循环是探索中的其他方案。',2,13],
 ['从俯视到第一人称','7300903 · 进入战场指挥总攻。开发记录另记载 Dot 在 10 局测试中发现坦克堵路，修改寻路后又跑了 10 局。',14,17],
 ['夜间迭代','e2271b3 · Unity 客户端起步。Steven 原话「我要休息了，你继续工作」。灯光、值班与任务顺序为剧情重演。',18,24],
 ['重新评估可玩性','Agent 在一次评审中给创意 8 分、重玩价值 3 分，综合 5 分。这是开发中的一次自评。',25,28],
 ['把上一轮的枪声留下','8b5769c · 回放玩家自己的射击。692d08a · 强化同步命中反馈。60877ab · 加入 3v3 争夺与换人。',29,29],
 ['交付浏览器版','36fbe4f · 网页构建和触屏操作。7695756 · 分离网页版的瞄准与射击，已合并并上线。',30,30]]
$('log').innerHTML=records.map(([name,desc,a,b],k)=>'<hr><button data-jump="'+k+'">↶ '+(k+1)+'　'+name+'</button><p>'+desc+'</p>'+logNames.slice(a-2,b-1).map((n,x)=>'<p><strong>#'+(x+a)+'</strong>　'+n+(x+a===6?' · 已关闭':[7,8,9,10,11,12,13,25,26,27,28].includes(x+a)?' · 未合并':'')+'</p>').join('')).join('')
let level=0,night=false,step='',age=0,elapsed=0,last=0,lastFrame=0,branch=1,rating=0,published=false,sound=false,ac,drag=null
team=[0,1];phase=1
function beep(f=600,d=.1){
 if(!sound)return
 ac??=new AudioContext();const o=ac.createOscillator(),v=ac.createGain();o.type='triangle';o.frequency.value=f;v.gain.setValueAtTime(.08,ac.currentTime);v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(v);v.connect(ac.destination);o.start();o.stop(ac.currentTime+d)
}
function screen05(s,title,desc,bubble,buttons=[],mode='像素重演'){
 step=s;age=0;drag=null;staffNote=0;roster();$('pitches').hidden=s!=='pitch';$('studio').classList.toggle('proposing',s==='pitch')
 $('task').textContent=title;$('hint').textContent=desc;$('bubble').textContent=bubble;$('bubble').hidden=!bubble
 $('mode').textContent=mode;$('stamp').hidden=s!=='reject';$('demo').hidden=s!=='film'
 $('cinema').hidden=s!=='film';if(s!=='film'){$('demo').pause();$('other').pause()}
$('countdown').textContent='交付倒计时 '+(s==='fire'||s==='film'?'00:00':cuts[level])
$('crew').textContent=s==='pitch'?'两款作品 · 任选一线':(snow?'雪原战略':'空港射击')+'　/　'+(lead||'Claude')+' 主创'
if(s==='rated'&&!snow){
 const commits=document.createElement('a')
 commits.className='archiveLink'
 commits.href='https://github.com/springwq/silicon-game-studio/commit/8b5769c7db13cb8a3a65fcfa15c7831f0c966154'
 commits.target='_blank';commits.rel='noopener'
 commits.textContent='看射击回放代码 ↗'
 $('hint').append(commits)
}
if(s==='split'||s==='rated'){
 const fact=document.createElement('strong')
 fact.className='fact'
 fact.textContent=snow?(s==='split'?'实战记录 · A 点占领后获得 100 补给。':'实战记录 · 敌方总部退入迷雾，火箭装填完也打不出去。先侦察，再齐射。'):(s==='split'?'研发记录 · Dot 发现堵车，团队改完寻路后按相同条件复测 10 局。':'研发记录 · 8b5769c 让上一轮的你开火，692d08a 让同步命中更醒目。')
 $('hint').append(fact)
}
if((s==='split'||s==='rated')&&!snow){
 const a=document.createElement('button');a.className='archiveLink';a.textContent=s==='split'?'开发档案 · 寻路复测 ↗':'开发档案 · 回溯合击 ↗'
 a.onclick=()=>{$('archive').click();$('log').querySelector(s==='split'?'[data-jump="1"]':'[data-jump="4"]').scrollIntoView({block:'center'})}
 $('hint').append(a)
}
if(s==='arcade')drops.forEach(d=>d.done=false)
 $('chapter').textContent='0'+(level+1)+' / 06　·　'+chapters[level]
 $('track').innerHTML=chapters.map((n,k)=>'<span class="'+(k===level?'active':k<level?'passed':'')+'">'+n+'</span>').join('')
 $('buttons').replaceChildren()
 buttons.forEach(([label,fn,style])=>{let b=document.createElement('button');b.textContent=label;b.className=style||''
 if(['work','split','night'].includes(s)){
  b.disabled=true
  setTimeout(()=>{b.disabled=false},s==='split'?1800:900)
 }
 b.onclick=()=>{if(step===s){beep();fn()}};$('buttons').append(b)})
 city.classList.toggle('hot',['review','arcade','scout','lock','jam','left','right','core'].includes(s))
 $('help').disabled=!['scout','lock','jam','left','right','core','rewind'].includes(s)
 paint()
}
let snow=false,lead='',order='',bugs=0,paddle=240,found=false,enemy=1,scan=-1,bonus=false
const title05=()=>snow?'霜线指挥部':'云端港 · 交叉火力'
const cuts=['24:00','17:30','08:00','03:00','00:45','00:05']
let shipped=[]
try{shipped=JSON.parse(localStorage.getItem('kl05.shelf.v2')||'[]')}catch{}
function start(n){
 level=n;night=false;phase=1;t=0
 if(n===0){
  incident='';revised=false;receipt=null;published=false;rating=0;bugs=0;order='';lead='';bonus=false
  screen05('pitch','Steven，今晚先做哪一款？','选一份提案，带队做出第一版。','老板，两份提案都齐了！',[],'制作会议')
 }
 if(n===1){
  if(snow)screen05('jam','Dot 汇报：两座桥，只有一支先遣队','Codex：抢北桥，直接压上。Claude：走南桥，绕开正面。Dot：注意另一岸的伏兵。','',[['抢北桥',()=>split05(-1)],['走南桥',()=>split05(1)]],'霜线 · 战术沙盘')
  else screen05('jam','Dot 跑了 10 局，坦克堵了近 40 秒','Codex：重写寻路，让车队分流。Claude：拓宽中路更快。Steven，你选哪版？','',[['Codex 分流',()=>split05(-1),'blue'],['Claude 拓宽',()=>split05(1)]],'云端港 · 早期原型')
 }
 if(n===2){
 incident=(snow?['雪暴遮住了敌军','先遣队丢失无线电信号']:['双翼射击总是错拍','试玩家看不清破盾信号'])[Math.floor(Math.random()*2)]
 screen05('light','夜班突发 · '+incident,snow?'Dot：我能预警敌军方位。Claude：我能放大瞄准区，让齐射更稳。':'Dot：我能显示回放轨迹，延长合击窗口。Claude：我能让破盾信号更醒目。','Dot：我不同意现在发布。',[['Dot 连夜复测',()=>shift05(0)],['Claude 打磨画面',()=>shift05(1)]])
 }
 if(n===3)review05()
 if(n===4){
  misses=emptyScans=retryAt=0;assisted=false
  if(snow){
   found=false;scan=-1;enemy=branch<0?1:0
   screen05('scout','先侦察，再呼叫齐射','敌军绕到了先遣队的另一侧。'+(bonus||order==='QA'?'Dot 提示：先查'+(enemy?'南':'北')+'岸。':'点一片迷雾，派直升机侦察。'),'',[['侦察北岸',()=>scout05(0)],['侦察南岸',()=>scout05(1)]],'霜线 · 实战验收')
  }else screen05('left','给下一秒的自己留一枪','先点亮左翼。'+(bonus||order==='QA'?'Dot 提示：回溯后瞄准右翼，两枪就能同步。':'跟随金色标记，重演自己的射击。'),'',[['攻击左翼',shot05]],'云端港 · 实战验收')
 }
 if(n===5)screen05('ready','《'+title05()+'》等你签发',lead+' 带队，'+(bonus?'Dot 和 Claude 联调完成':owner()+' 交付'+delivery())+'。你给了 '+rating+' 分，最终验收通过。','Dot：验收通过，交给你了！',[['发布游戏 ↗',launch05,'release']])
}
const drafts=Array.from($('pitches').querySelectorAll('details'))
drafts.forEach((el,n)=>el.ontoggle=()=>{
 if(step!=='pitch'||!el.open)return
 $('bubble').textContent=n?'Claude：让过去的你成为队友！':'Codex：你会先守哪一座桥？'
 requestAnimationFrame(()=>{if(el.open&&step==='pitch')el.parentElement.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'})})
})
$('pitches').onclick=e=>{
 const b=e.target.closest('[data-pick]')
 if(!b||step!=='pitch')return
 beep();drafts.forEach(d=>d.open=false);assign(b.dataset.pick==='0');window.scrollTo(0,0)
}
function assign(isSnow){
 snow=isSnow;lead=snow?'Codex':'Claude';branch=snow?-1:1
 screen05('work','已派给 '+lead+' · '+(snow?'双桥战场':'浮空港口'),snow?'Codex 搭建行军路线，Claude 绘制雪原。Dot 正在测试第一波进攻。':'Claude 设计浮空港的轮廓，Codex 接入战斗。Dot 正在测试坦克寻路。',lead+'：收到，开工！',[['查看原型 →',()=>start(1)]])
}
function split05(d){
 branch=d
 screen05('split',snow?'先遣队已通过'+(d<0?'北桥':'南桥'):d<0?'Codex 改好了寻路':'Claude 打开了一条宽路',snow?'Dot：敌军正绕向另一座桥。记住这个情报，验收时用得上。':'Dot：这次车队通过了。下一关，我要测两翼能不能同步。','',[['安排夜班 →',()=>start(2)]],'Dot · 复测中')
}
function shift05(k){
 order=k?'ART':'QA';night=true;phase=4
 screen05('night','夜班开始，Steven 下线',k?'Claude 调整光效，项目经理跟踪交付。':'Dot 复查薄弱点，验收时会给你情报。','关灯了，任务交给我。',[['立即编译',arcade]])
}
function arcade(){
 paddle=240;bugs=0
 screen05('arcade','编译中 · 接住掉落的补丁','点或拖动接板，左右键也行。黄 +1，蓝 +2，避开红色故障 −1。攒够 3 份可联调两版。','',[['跳过等待',()=>start(3)]],'夜班小游戏')
}
function score05(v){
 rating=v
 const options=[[snow?'验收双桥战场 →':'验收回溯合击 →',()=>start(4)]]
 const retry=v<8&&!bonus
 if(retry)options.push(['换 '+(order==='QA'?'Claude':'Dot')+' 的方案',revise05,'blue'])
 const note=bonus?'两版已合并。':retry?'可以换一个方案，也可以直接验收。':'已确认当前方案。'
 screen05('rated','你打了 '+v+' 分 · '+(v<5?'建议返工':v<8?'还有改进空间':'准备验收'),note+(snow?'试试看，能不能在迷雾里找到伏兵。':'真实自评 · Agent 给自己 5 分，创意 8 分，重玩价值只有 3 分。'),snow?'Dot：先确认目标，再开火。':'Agent：「目前有创意，但还不够好玩。」',options)
}
function scout05(k){
 scan=k;found=k===enemy
 if(!found)emptyScans++
 if(found)screen05('lock','看到了！敌军藏在'+(enemy?'南':'北')+'岸','等金色准星移到敌军、变绿时，点目标或按齐射。','',[['呼叫齐射',attempt]],'目标已锁定')
 else screen05('scout','这里是空阵地','Dot：刚才的报告里说他们绕到了另一侧。去另一片迷雾看看。','',[[enemy?'侦察南岸':'侦察北岸',()=>scout05(enemy)]],'侦察中')
}
function barrage(){screen05('hit','炮兵收到，三秒后落弹','视野打开，齐射命中。你的指挥让先遣队守住了桥头。','',[],'霜线 · 火力支援')}
function launch05(){
 const tip=snow
  ?(emptyScans?'先遣队走过的桥是安全的。下次先查另一岸，少飞一趟。':misses||assisted?'准星会折返。成品里还要保持视野，别让侦察单位先撤。':'侦察和齐射配合成功。去双桥峡谷抢 A 点，记得留兵守矿。')
  :(misses||assisted?'先等左翼显示已命中，再按 E。盯住回放倒计时，给核心留一梭子。':'合击成功。去双翼船坞试试反过来，先打右翼，再让过去的你接应。')
 coaching='Dot · 先导验收复盘（自动生成）　'+tip
 receipt=title05()+'　·　'+lead+' 主创 → '+instruction()+' → '+(revised?'改派 ':'采用 ')+owner()+' 的'+delivery()+' → '+rating+' 分'+(bonus?'，消耗 3 个补丁联调两版':'')+' → 签发'+(incident?'　｜　夜班：'+incident:'')+'　｜　攒下 '+bugs+' 份补丁 · '+(assisted?'Agent 协助通过':misses+emptyScans?'调整 '+(misses+emptyScans)+' 次后通过':'一次通过')
 try{sessionStorage.setItem('kl05.report',JSON.stringify({receipt,bonus,revised,order,coaching}))}catch{}
 published=true;beep(950,.55)
 const key=snow?'frostline':'skyport'
 shipped=shipped.filter(x=>x!==key);shipped.push(key)
 try{localStorage.setItem('kl05.shelf.v2',JSON.stringify(shipped))}catch{}
 screen05('fire','《'+title05()+'》发布成功！',bugs>=3?'金色礼花已解锁，全员到放映室集合！':'团队到放映室集合，看看你们做出的游戏。','凌晨的想法，今天能玩了！',[['看成品 ▶',film]])
}
function film(){
 const a=$('demo'),b=$('other');a.src=snow?'/bridges.mp4':'/dock.mp4';b.src=snow?'/dock.mp4':'/bridges.mp4'
 a.poster=snow?'/scene6.jpg':'/sky980.jpg';b.poster=snow?'/sky980.jpg':'/scene6.jpg'
 $('mainCut').textContent='本轮发行 · '+title05();$('sideCut').textContent='同社作品 · '+(snow?'云端港':'霜线指挥部')
 screen05('film','一个工作室，两款游戏','派工剧情取材于团队研发经历。进入发行大厅，两款成品都免登录，推荐电脑全屏体验。','',[['进入发行大厅 →',()=>location.hash='hall']],'成品实录')
 for(const v of [a,b]){v.currentTime=0;v.play().catch(()=>{})}
}
function shelf05(){
 if(!receipt)try{const saved=JSON.parse(sessionStorage.getItem('kl05.report'));if(saved)({receipt,bonus,revised,order,coaching}=saved)}catch{}
 evidence05()
 const latest=published?(snow?'frostline':'skyport'):shipped.at(-1)
 for(const a of $('shelf').children){
  const key=a.dataset.key,featured=key===latest
  a.classList.toggle('featured',featured)
  a.querySelector('small').textContent=featured?'★ 最近发行':shipped.includes(key)?'✓ 已发行':'同社作品'
 }
 $('brief').textContent=(latest?'Steven，已发行 '+shipped.length+' / 2　·　':'')+'两款成品 · 免登录直接试玩'
}
function snowField(){
 r(0,0,480,208,'#c8e5f4')
 for(let n=0;n<56;n++){let x=n*173%478,y=n*29%207;r(x,y,20,3,'#a3cbdf');if(n%3===0){r(x,y-10,5,11,'#466474');r(x-5,y-15,15,10,'#287082');r(x-2,y-21,9,9,'#447783');r(x-2,y-22,9,3,cream)}}
 r(189,0,90,208,'#5787b2');r(196,0,76,208,'#3372a4')
 for(let j=0;j<40;j++)r(197+j*47%62,(j*59+t)%208,11,2,'#8bc9ec')
 for(let k=0;k<2;k++){
  const y=54+104*k,chosen=k===(branch<0?0:1)
  r(0,y-10,480,22,'#9cbdce');r(174,y-16,123,32,ink)
  for(let x=177;x<295;x+=8)r(x,y-13,7,26,'#b48979')
  r(9,y-12,47,24,ink);label(32,y+5,k?'南桥':'北桥',cream,13)
  if(step==='jam'||(step==='split'&&chosen)){ring(235,y,13+Math.sin(t/4)*2,gold);label(235,y+5,'➜',ink,14)}
  if(step==='scout'||step==='lock'||step==='hit'){
   if(scan!==k){
    for(let n=0;n<30;n++)ring(340+(n*33)%118+Math.sin(t/9+n)*4,y+Math.sin(n*3)*20,21,'#455771')
    label(396,y+5,'？',cream,18)
   }else if(k===enemy){
    r(373,y-16,34,36,ink);r(377,y-12,26,29,'#d34a53');r(384,y-21,14,18,ink)
    for(let d of [-1,1]){r(390+23*d,y-19,2,40,'#ee3434');r(370,y+23*d,41,2,'#ee3434')}
   }else label(391,y+4,'空阵地',ink)
  }
 }
 for(let n=0;n<3;n++){
  const progress=step==='jam'?0:step==='split'?Math.min(1,age/2600):1
  const x=142-n*32+progress*186+(step==='hit'?Math.max(0,age-3000)*.073:0),y=104+Math.min(1,progress*3)*branch*52
  r(x-13,y-10,26,21,ink);r(x-11,y-7,22,14,mint);r(x-6,y-5,12,10,'#337689');r(x,y-2,19,4,cream)
 }
 if(drag)line(142,104,...drag,gold,4)
 if(scan!==-1){
 const y=54+104*scan,x=300+Math.sin(t/10)*12
 r(x-14,y-33,31,12,ink);r(x+8,y-31,8,7,mint);r(x-31,y-32,22,4,ink);r(x-30,y-39,4,11,ink);r(x,y-40,2,9,ink);let w=22+16*Math.sin(t*2);r(x-w,y-40,Math.round(w*2),2,ink)
 if(step==='hit'){
 const p=Math.min(1,age/3000)
 for(let n=-1;n<=1;n++){let X=80+p*310,Y=103+(y-103)*p-55*Math.sin(p*Math.PI)+n*9;line(X-12,Y,X,Y,gold,4);ring(X,Y,4,ink)}
 if(p===1){ring(390,y,24,'#ff8542');sparks(390,y,(age-3000)/780)}
 else label(235,110,'齐射 '+Math.ceil(3-age/1000),cream)
 }}
 for(let n=0;n<74;n++)r((n*59+t*.4)%480,(n*89+t)%208,2,2,'#ffffffce')
}
const drops=[240,120,310,195,390,265,85,335].map((x,k)=>({
 x,start:k*720,done:false,value:[1,1,2,-1,1,-1,2,1][k]
}))
function catch05(){
 r(0,0,480,208,'#171633')
 for(let k=0;k<75;k++)r(k*73%477,(t+k*17)%204,2,2,'#635589')
 for(let x=0;x<480;x+=32)r(x,0,1,208,'#333053')
 label(76,19,'补丁  '+bugs+' / 3',mint,12);label(404,19,bugs>=3?'联调就绪':'还差 '+(3-bugs)+' 份',bugs>=3?mint:cream,12);r(140,10,195,7,'#363159');r(140,10,Math.floor(195*Math.min(1,age/7200)),7,gold)
 for(const d of drops){
  const y=(age-d.start)*.1
  if(y<0||y>220||d.done)continue
  if(y>=161&&y<=190&&Math.abs(d.x-paddle)<48){d.done=true;bugs=Math.max(0,bugs+d.value);beep(d.value<0?145:380+bugs*68);continue}
  const color=d.value<0?pink:d.value===2?'#7ae4ff':gold
  r(d.x-14,y-11,28,22,ink);r(d.x-12,y-9,24,18,color)
  label(d.x,y+5,d.value<0?'−1':'+'+d.value,ink,13)
 }
 r(paddle-43,173,86,15,ink);r(paddle-42,175,84,8,mint);r(paddle-32,176,64,2,cream)
 label(paddle,200,'◀  Steven  ▶',cream,10)
}
function moveP(x){paddle=Math.max(45,Math.min(435,x))}
document.addEventListener('keydown',e=>{if(step==='arcade'&&!$('book').open&&!$('studio').hidden&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();moveP(paddle+(e.key==='ArrowLeft'?-45:45))}})

function shot05(){
 if(step==='left'){beep(910);screen05('rewind','左翼命中，记下这一枪','按回溯，刚才的你会回来帮忙。','',[['↶　回溯',shot05]],'已记录左翼射击')}
 else if(step==='rewind'){beep(270,.4);screen05('right','这一次，瞄准右翼','白线进入绿区时点右翼，和过去的自己一起开火。','',[['攻击右翼',attempt]],'回溯 · 双人合击')}
 else if(step==='right'){beep(1100,.3);screen05('both','两翼同步命中！','护盾正在解除。','',[],'同步命中')}
 else if(step==='core'){beep(180,.4);screen05('boom','核心击破！','验收通过，准备签发《云端港》。','',[],'船坞已开启')}
}
function goRoute(){
 if(location.hash==='#frostline'){location.replace('/frostline');return}
 const hall=location.hash==='#hall';$('studio').hidden=hall;$('lounge').hidden=!hall
 document.title=hall?'游戏发行大厅 · 硅基游戏社':'今晚必须交付 · 硅基游戏社'
 if(hall){$('demo').pause();$('other').pause();shelf05()}
 else start(0)
 scrollTo(0,0)
}
$('mute').onclick=()=>{sound=!sound;$('mute').textContent=sound?'音效开':'音效关';beep()}
$('archive').onclick=()=>{$('demo').pause();$('other').pause();$('book').showModal()}
$('book').onclose=()=>{if(step==='film')for(const v of [$('demo'),$('other')])v.play().catch(()=>{})}
$('log').onclick=e=>{if(e.target.hasAttribute('data-jump')){incident='';misses=emptyScans=0;assisted=false;bonus=false;bugs=0;snow=false;lead='Claude';order='QA';rating=5;branch=-1;revised=false;published=false;receipt=null;start(+e.target.dataset.jump);$('book').close()}}
$('help').onclick=()=>{if(step==='jam')split05(-1);else if(step==='scout'){assisted=true;scout05(enemy)}else if(step==='lock'||step==='right'){assisted=true;retryAt=0;attempt()}else shot05()}
const pos=e=>{const a=city.getBoundingClientRect();return [(e.clientX-a.left)*480/a.width,(e.clientY-a.top)*208/a.height]}
city.onpointerdown=e=>{if(!city.classList.contains('hot'))return;city.setPointerCapture(e.pointerId);drag=pos(e);if(step==='arcade')moveP(pos(e)[0])}
city.onpointermove=e=>{if(drag)drag=pos(e);if(step==='arcade')moveP(pos(e)[0])}
city.onpointercancel=()=>drag=null
city.onpointerup=e=>{
 if(!drag)return
 drag=null;const [x,y]=pos(e)
 if(step==='review'){if(y>=32&&y<=187)inspectBuild(x<240?0:1)}
 else if(step==='jam')split05(y<104?-1:1)
 else if(step==='scout')scout05(y<104?0:1);else if((step==='lock'&&x>295&&Math.abs(y-(enemy?158:54))<52)||(step==='right'&&x>310))attempt();else if(step==='arcade')moveP(x)
 else if((step==='left'&&x<170)||(step==='core'&&x>=170&&x<=310))shot05()
 else beep(160)
}
function label(x,y,str,c=cream,size=11){g.font='bold '+size+'px "Microsoft Yahei",sans-serif';g.fillStyle=c;g.textAlign='center';g.fillText(str,x,y);g.textAlign='left'}
function ring(x,y,R,c){g.fillStyle=c;g.beginPath();g.arc(x,y,R,0,Math.PI*2);g.fill()}
function line(x,y,X,Y,c,w){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function sparks(x,y,p){
 for(let k=0;k<36;k++){let a=k*2.4,R=p*(20+k*2);r(x+Math.sin(a)*R,y+Math.cos(a)*R+p*p*28,3,3,[cream,gold,mint,pink][k%4])}
}
function road(){
 r(0,0,480,208,'#352449')
 for(let n=0;n<100;n++){let x=(n*199)%477,y=n*103%209;r(x,y,19,9,'#513052');r(x,y,17,2,'#724163')}
 for(let side of [-1,1]){
 for(let x=0;x<480;x++){
 let y=104+side*67*Math.min(1,Math.max(0,(x-110)/90),Math.max(0,(445-x)/85))
 r(x,y-19,1,39,'#b56758');r(x,y-16,1,33,branch===side&&step==='split'?'#437a80':'#804753')
 if(x%12<6)r(x,y,1,2,'#fdc27a')
 }
 }
 r(157,83,224,42,'#251937');for(let x=160;x<366;x+=14){r(x,90,13,28,'#a95b46');r(x,90,13,4,gold);line(x,92,x+12,116,ink,5)}
 r(213,92,100,24,ink);label(263,108,'窄路堵塞',cream,12);if(step==='split'&&branch===1){r(140,85,262,39,'#437a80');for(let z=0;z<16;z++)r(145+z*16,103,8,2,cream)}
 for(let k=0;k<4;k++){
 const d=step==='split'&&branch<0?(k%2?branch:-branch):0
 const x=130-k*31+(step==='split'?Math.min(400,age*.15):Math.sin(t/4+k)*2),y=104+d*67*Math.min(1,Math.max(0,(x-110)/90),Math.max(0,(445-x)/85))
 for(let j=0;j<4;j++)r(x-18-j*5,y+Math.sin(t+j)*4,4,3,'#ffe7ae66')
 r(x-14,y-10,28,21,ink);r(x-13,y-7,26,15,k%2?gold:mint);r(x-8,y-6,14,12,'#325266');r(x,y-2,20,4,cream)
 }
 if(step==='jam'){
 for(let side of [-1,1]){let y=104+side*67;ring(245,y,17+Math.sin(t*.2)*2,gold);label(245,y+5,side<0?'分流':'拓宽',ink,12)}
 if(drag)line(135,104,...drag,mint,3)
 }else label(69,25,branch<0?'✓ 路线已分流':'✓ 通道已拓宽',mint)
}
function dock(){
 const grad=g.createLinearGradient(0,0,0,208);grad.addColorStop(0,'#363675');grad.addColorStop(.65,'#fe986a');grad.addColorStop(1,'#512e64');g.fillStyle=grad;g.fillRect(0,0,480,208)
 ring(342,65,40,'#ffdc94')
 for(let k=0;k<27;k++){let x=(k*81+t*.6)%570-70;r(x,k*17%112,58,4,'#ffdfbd66')}
 for(let k=0;k<33;k++){let h=17+k*19%54;r(k*15,186-h,14,h,'#553460');r(k*15+3,188-h,6,3,gold)}
 for(let k=0;k<16;k++)r(80-k*6,157+k*4,320+k*12,4,k%2?'#25234a':'#353361')
 const y=70+Math.sin(t/7)*3
 for(let d of [-1,1]){
 line(240,y,240+d*155,y-24,ink,26);line(240,y-3,240+d*155,y-27,'#d2dbf6',14)
 line(240,y,240+d*130,y+42,ink,16);line(240,y,240+d*130,y+39,'#ca8476',7)
 }
 const active=['left','core','right'].indexOf(step)
 for(let k=0;k<3;k++){
 const x=100+k*140,Y=y+(k===1?8:0),lit=step==='both'||step==='boom'||step==='core'||(k===0&&step==='rewind')
 if(active===k)ring(x,Y,30+Math.sin(t/3)*3,gold)
 ring(x,Y,26,ink);ring(x,Y,21,'#a5cbe4');ring(x,Y,17,ink);ring(x,Y,12,lit?mint:k===1?'#666382':'#f05539');ring(x,Y,6,lit?cream:k===1?ink:gold)
 if(active===k){r(x-23,Y+32,46,17,ink);label(x,Y+44,['左翼','核心','右翼'][k],gold)}
 }
 if(['right','both','core'].includes(step)){g.globalAlpha=.58;bot(85,155,1);g.globalAlpha=1;label(100,199,'上一轮',mint)}
 const sx=step==='left'||step==='rewind'?100:step==='right'||step==='both'?380:240
 bot(sx-15,155,0);label(sx,199,'你',gold)
 if(step==='right'&&age<680)for(let k=0;k<14;k++)r((k*53-age*.45+480)%480,k*33%208,68,3,'#96fff2aa')
 if(step==='rewind'||step==='both')for(let x of step==='both'?[100,380]:[100]){line(x,155,x,y,x===100?mint:gold,5);line(x,155,x,y,cream,2);sparks(x,y,(age%650)/650)}
 if(step==='boom'){line(240,155,240,y,gold,7);sparks(240,y,age/650);ring(240,y,Math.min(45,age/12),'#fff9c57a')}
}
function paint(){
 g=city.getContext('2d')
 if(step==='arcade'){catch05();return}if(step==='review'){preview05();return}if(snow&&(level===1||level===4)){snowField();annotate05();return}if(level===1){road();return}
 if(level===4){dock();annotate05();return}
 draw();reportDesk()
 if(night){
 r(0,0,480,208,'#080d314d')
 for(let x of [120,327]){ring(x,122,44,'#66ffff10');r(x-22,108,44,22,'#23475c');for(let j=0;j<5;j++)r(x-19,110+j*4,6+(t+j*61)%32,2,[mint,cream,pink][j%3])}
 let n=Math.floor(age/1300)
 if(age>=staffNote)$('bubble').textContent=(order==='QA'?['Dot：开始复测','Codex：修复中','Dot：复测通过！','项目经理：打包！']:['Claude：重画轮廓','Codex：接入光效','Dot：检查画面','项目经理：打包！'])[Math.min(3,n)]
 let x=450-age*.14;line(x,50,x+35,35,'#f4deff99',1);r(x,49,3,3,cream)
 r(203,105,72,38,ink);label(239,121,'NIGHT SHIFT',mint,9);label(239,135,['BUILD','TEST','REVIEW','DONE'][Math.min(n,3)],gold,10)
 }
 if(step==='rated'){r(174,86,132,70,ink);r(177,89,126,64,'#292553');label(240,108,'你   '+rating+' / 10',cream,13);label(240,138,snow?'已收到反馈':'Agent   5 / 10',gold,17)}
 if(level===5){
 if(step==='fire'){
  const p=reduced?1:Math.min(1,age/950)
  r(132,52,216,95,ink);r(135,55,210,89,'#373156')
  label(240,78,'STUDIO 05    /    ON AIR',gold,12)
  label(240,106,title05(),cream,18)
  label(240,130,['Codex · 构建完成','Dot · 验收通过','Claude · 海报就绪','Steven · 正式发行'][Math.min(3,Math.floor(age/950))],mint,13)
  for(let k=0;k<3;k++)bot([70,380,235][k]*(1-p)+(190+35*k)*p,160+Math.sin(t/3+k)*4,k)
 }else for(let k=0;k<3;k++)bot(190+k*35,165+Math.sin(t/3+k)*4,k)
 if(step==='fire'){
 for(let k=0;k<6;k++)sparks(55+k*73,48+k%2*42,((age+k*350)%1200)/1200)
 if(bugs>=3)for(let k=0;k<60;k++)r(k*53%480,(k*97+age*.13)%208,4,6,gold);for(let k=0;k<70;k++)r((k*53+t)%480,(k*93+age*.09)%208,3,5,[pink,gold,mint,cream][k%4])
 }
 }
}
function frame(now){
 const dt=Math.min(100,now-last);last=now
 if(!$('studio').hidden&&!document.hidden&&!$('book').open){
 age+=dt;elapsed+=dt
 if(step==='work'&&age>4600)start(1)
 else if(step==='split'&&age>5200)start(2)
 else if(step==='night'&&age>5000)arcade()
 else if(step==='arcade'&&age>7200)start(3)
 else if(step==='revision'&&age>2000)review05()
 else if(step==='hit'&&age>4200)start(5)
 else if(step==='both'&&age>1550)screen05('core','护盾消失，击破核心','点中间的金色目标，完成合击。','',[['击破核心',shot05]],'核心暴露')
 else if(step==='boom'&&age>1350)start(5)
 else if(step==='film'&&age>11400)location.hash='hall'
 else if(step==='fire'&&age>4200)film()
 if(now-lastFrame>(reduced?150:40)){lastFrame=now;if(level===1||level===4||step==='arcade'||step==='review')t++;paint()}
 }
 requestAnimationFrame(frame)
}
let coaching='',misses=0,assisted=false,incident='',retryAt=0,emptyScans=0
const hasTrace=()=>bonus||order==='QA'
const hasGlow=()=>bonus||order==='ART'
function aligned(){
 if(reduced||assisted)return true
 return step==='right'?Math.abs(age%2600-1580)<(hasTrace()?530:365):Math.abs(aimOffset())<(hasGlow()?28:19)
}
function aimOffset(){return 78*Math.cos(Math.PI*age/1750)}
function attempt(){
 if(age<retryAt&&!assisted)return
 if(!aligned()){
  misses++;retryAt=age+480;beep(155)
  assisted=misses>=2
  $('task').textContent=assisted?'Dot 已锁定，点一下完成配合':snow?'偏了一点，再等准星变绿':'两枪错开了，再跟一次残影'
  $('hint').textContent=assisted?'这次不用卡时间，直接开火。':snow?'Codex：准星会折返，进入绿色区域时齐射。':'Dot：白线进入绿区时开火，下一轮马上开始。'
  return
 }
 if(snow)barrage();else shot05()
}
function targeting(){
 const ok=aligned(),c=ok?mint:gold
 if(step==='lock'){
  const y=enemy?158:54,x=390+(reduced||assisted?0:aimOffset()),w=hasGlow()?28:19
  r(390-w,y-22,w*2,44,'#41f9b84d')
  for(let j of [-1,1])r(390+j*w,y-23,2,46,mint)
  g.strokeStyle=c;g.lineWidth=3;g.beginPath();g.arc(x,y,15,0,Math.PI*2);g.stroke()
  line(x-22,y,x+22,y,c,2);line(x,y-22,x,y+22,c,2)
  r(15,87,160,31,ink);label(95,108,ok?'锁定！立即齐射':'等准星移到敌军',c,14)
 }else{
  const d=hasTrace()?530:365,x=158+164*1580/2600
  r(148,119,184,38,ink);r(158,143,164,7,'#4e5072')
  r(x-164*d/2600,143,328*d/2600,7,mint)
  r((assisted||reduced?x:158+164*(age%2600)/2600)-2,139,4,15,cream)
  label(240,135,ok?'现在！点右翼':'等白线进绿区',c,12)
  if(ok){line(100,155,100,70,mint,5);ring(100,70,12,cream);ring(380,70,10,mint)}
 }
 if(age<retryAt){r(160,42,160,26,ink);label(240,60,assisted?'Dot 接管瞄准':'未命中 · 再试一次',pink,13)}
}
let revised=false,reviewSide=1,staffNote=0,receipt=null
const staff=['Claude','Codex','Dot']
const instruction=()=>snow?(branch<0?'抢占北桥':'走南桥'):(branch<0?'分流车队':'拓宽通道')
const owner=()=>order==='QA'?'Dot':'Claude'
const delivery=()=>order==='QA'?(snow?'侦察预警':'回放轨迹'):(snow?'敌我轮廓':'命中光效')
function reportDesk(){
 const who=step==='ready'?2:step==='work'?(snow?1:0):step==='light'?2:-1
 if(who<0)return
 const p=reduced?1:Math.min(1,age/1050),x=Math.round((1-p)*(who===0?120:who===1?370:320)+p*196)
 r(219,159,65,34,ink);r(223,162,57,27,'#5e416d')
 r(234,131,29,29,ink);r(237,135,23,20,'#ffc594');r(234,132,29,8,'#30243a')
 r(237,139,6,5,ink);r(256,138,7,5,ink)
 for(let X of [239,250]){r(X,144,9,6,ink);r(X+1,145,6,3,'#8edbff')}
 r(246,146,5,2,ink);r(239,156,20,10,'#5e95d0');r(246,156,6,7,cream)
 r(211,165,77,22,ink);r(214,167,71,5,'#fda56b');r(215,173,69,11,'#ae5861')
 r(223,174,52,13,ink);label(249,184,'STEVEN',gold,9)
 if(who<2)bot(x-14,144+Math.sin(t*.3)*2,who)
 if(p>.55){r(x+7,150,18,18,cream);for(let j=0;j<3;j++)r(x+10,153+j*4,11,2,'#604776')}
 if(step==='ready'){r(219,103,61,17,ink);label(249,115,'✓ PASS',mint,11)}
}
function roster(){
 const show=['jam','pitch','work','light','ready','night','rated'].includes(step)
 $('teamBar').hidden=!show
 if(!show)return
 const lines=step==='jam'?(snow?['建议南桥','建议北桥','侦察报告']:['建议拓宽','建议分流','复测报告']):step==='pitch'?['美术提案','技术提案','待命']:step==='work'?['绘制场景','接入玩法','检查原型']:step==='night'?(order==='QA'?['整理界面','修复问题','复测中']:['打磨光效','接入画面','复核中']):step==='light'?['看我的方案','评估工期','查看风险']:step==='rated'?['收到评分','准备验收','等待验收']:['画面就绪','构建完成','验收通过']
 $('teamBar').innerHTML=staff.map((n,k)=>'<button data-agent="'+k+'"><b>'+n+'</b> '+lines[k]+'</button>').join('')
}
$('teamBar').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return
 const k=+btn.dataset.agent
 if(step==='pitch'&&k<2){const d=drafts[1-k];d.open=!d.open}
 staffNote=age+1900
 if(step==='light'){
  beep()
  $('task').textContent=staff[k]+' · '+incident
  $('hint').textContent=(snow?['敌人一露头，我就给它套上红框，再把准星容错放宽。','今晚只够接一个功能。编译时捡够三份补丁，我就能把两版合起来。','看不见就没法打。我先查伏兵在哪边，给你标出位置。']:['合击成功却看不出来？我给两翼加一道破盾光环。','只够打一个包。接住三份补丁，我就把轨迹和光效一起接上。','我担心两枪错开。让我标出上一轮的弹道，再放宽同步时间。'])[k]
  $('bubble').textContent=['Claude：让人一眼看懂。','Codex：我来合并。','Dot：先解决风险。'][k]
  return
 }
 if(step==='jam'){
  beep()
  $('task').textContent=staff[k]+' 的建议'
  $('hint').textContent=(snow?['走南桥，北边留给直升机盯防。','我带队上北桥。南边的雾里可能有伏兵。','敌人会绕路，记住你没选的那座桥。']:['拓宽中路，车队就能直达。代价是要搬走掩体。','保留掩体，改成两路绕行。我会让车队交替出发。','十局测试里出现了近四十秒的堵车。改完我再跑一轮。'])[k]
  return
 }
 const notes=step==='night'?['轮廓和配色我来复核。','正在打包这一版。','我会把复测结果送到你桌上。']:step==='pitch'?['我想画一座悬在云上的港口。','我想让两座桥决定战局。','选好主创后，我来找漏洞。']:step==='ready'?['画面已封版。','两个成品都能在大厅打开。','验收通过，等你签发。']:snow?['我可以用颜色区分敌我。','先遣队按你的指令过桥。','敌军绕到另一侧了！']:['我可以让护盾破裂更醒目。','回溯会保留你上一轮的射击。','我会复测两翼同时命中。']
 $('bubble').hidden=false;$('bubble').textContent=staff[k]+'：'+notes[k]
}
function preview05(){
 g=city.getContext('2d')
 const after=reviewSide===1,qa=order==='QA'
 r(0,0,480,208,'#171432')
 for(let k=0;k<2;k++){
  const x=12+233*k,lit=after&&k===1
  r(x,32,222,155,reviewSide===k?gold:'#524779')
  r(x+3,35,216,149,'#22213e')
  label(x+111,54,k===0?'01  初版':'02  '+owner()+' 交付',k?mint:cream,12)
  g.save();g.beginPath();g.rect(x+6,62,210,96);g.clip()
  g.translate(x+6,62);g.scale(.4375,.46)
  if(snow){
   const save=step,old=scan;step='scout';scan=k===1&&!qa?(branch<0?1:0):-1
   snowField()
   if(k&&qa){const y=branch<0?158:54;ring(389,y,24,'#ffb32a');label(389,y+9,'!',ink,27)}
   if(k&&!qa){const y=branch<0?158:54;g.strokeStyle='#ff4145';g.lineWidth=6;g.strokeRect(355,y-32,70,64)}
   step=save;scan=old
  }else{
   const save=step;step=k?(qa?'right':'both'):'left';dock();step=save
   if(k&&qa)for(let y=88;y<155;y+=10)r(98,y,6,5,mint)
  }
  g.restore()
  label(x+111,175,k?delivery():snow?'迷雾遮挡':'单人试射',k?mint:cream,11)
 }
 label(240,202,'点击左右样机 · 听团队讲解',gold,12)
}
function inspectBuild(side){
 reviewSide=side
 beep(side?850:440)
 $('hint').textContent=side?reviewComment:snow?'Codex：初版只看得到桥。先遣队过河后，对岸的伏兵还藏在雾里。':'Codex：初版只能打亮一翼。把这一枪录下来，回溯后就能同时打亮两翼。'
 paint()
}
let reviewComment=''
function review05(){
 reviewSide=1
 const comment=order==='QA'?(snow?'复测发现敌军从另一座桥绕行。我已标出可疑位置。':'我标出了上一轮的射击轨迹，回溯后你就能看见队友的落点。'):(snow?'我在侦察后给敌人加了红框，炮兵不会认错目标。':'我加了破盾光环，双翼同时亮起就是开火信号。')
 reviewComment=comment
 screen05('review',owner()+' 交付了「'+delivery()+'」',comment,'',[[revised?'确认新版':'采用这版',rate05],...(!revised?[['改派 '+(order==='QA'?'Claude':'Dot'),revise05,'blue']]:[]),...(bugs>=3?[['用 3 个补丁联调',()=>{bonus=true;rate05()}]]:[])],'改编 · 样机对比')
}
function revise05(){
 revised=true;order=order==='QA'?'ART':'QA'
 screen05('revision','Steven 已改派 '+owner(),'团队正在重做这一版，稍后由你验收。',owner()+'：我来试试另一种方案。')
}
function rate05(){
 screen05('score','Steven，这版你给几分？',bonus?'Dot 和 Claude 已合并两版。验收时两种提示都会出现。':'你采用了'+owner()+' 的'+delivery()+'。低于 8 分可换方案，也能直接验收。','这版能签字吗？',Array.from({length:10},(_,k)=>[k+1,()=>score05(k+1),'score']))
}
function annotate05(){
 if(level!==4)return
 if(step==='right'||step==='lock')targeting()
 const qa=order==='QA',assist=bonus
 if(snow){
  let y=enemy?158:54
  if((qa||assist)&&step==='scout'){ring(390,y,17+Math.sin(t/4)*2,gold);label(390,y+6,'!',ink,18)}
  if((!qa||assist)&&step==='lock'){g.strokeStyle='#fe384e';g.lineWidth=4;g.strokeRect(355,y-31,70,62);label(390,y-34,'敌军',ink,12)}
 }else{
  if((qa||assist)&&step==='right'){for(let y=94;y<150;y+=10)r(98,y+Math.round(t%9),5,6,mint);label(100,37,'回放轨迹',cream,11)}
  if((!qa||assist)&&['both','boom'].includes(step)){for(let x of step==='both'?[100,380]:[240]){g.strokeStyle='#fff8ab';g.lineWidth=3;g.beginPath();g.arc(x,70,29+(age%650)/25,0,Math.PI*2);g.stroke()}}
 }
}
function evidence05(){
 const receiptBox=$('receipt')
 receiptBox.textContent=''
 if(receipt){
  const title=document.createElement('b');title.textContent='★ '+(bonus?'协作型':revised?'迭代型':order==='QA'?'实测型':'视觉型')+'制作人 Steven · 本局战报（模拟）'
  const line=document.createElement('p');line.textContent=receipt
  const share=document.createElement('button'),again=document.createElement('a')
  share.textContent='复制战报';again.href='#studio';again.textContent='再做一款 ↗'
  share.onclick=async()=>{try{await navigator.clipboard.writeText(title.textContent+'\n'+line.textContent+'\n'+location.origin+'/');share.textContent='已复制 ✓'}catch{share.textContent='请长按文字复制'}}
  receiptBox.append(title,line)
  if(coaching){
   const advice=document.createElement('p')
   advice.className='advice';advice.textContent=coaching
   receiptBox.append(advice)
  }
  receiptBox.append(share,again)
 }
 receiptBox.hidden=!receipt
 for(const node of $('proofs').children)node.style.order=node.dataset.key===(published?(snow?'frostline':'skyport'):shipped.at(-1))?'-1':'0'
}

$('watch').onclick=()=>{$('trailer').showModal();$('trailerVideo').play().catch(()=>{})}
$('trailer').onclose=()=>$('trailerVideo').pause()
$('trailer').onclick=e=>{if(e.target===$('trailer'))$('trailer').close()}
window.onhashchange=()=>{if($('trailer').open)$('trailer').close();goRoute()}
goRoute();requestAnimationFrame(frame)
