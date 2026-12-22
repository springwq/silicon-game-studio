const ink='#151532',cream='#fff0cc',mint='#63edd7',gold='#ffca62',pink='#fe8e99',actors=[['阿策','策划','擅长战略 · 解锁雪原',400,gold],['比特','程序','擅长射击 · 解锁空港',500,mint],['小测','测试','延长试玩时间 · 两组通用',300,pink]]
let team=[],phase=0,focusId=0,spent=0,g,t=0,seed=1
function r(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
function bot(x,y,n,blink=false){
let c=actors[n][4];r(x+6,y+21,18,7,ink);r(x+9,y+22,12,5,c);r(x+14,y+2,2,6,ink);r(x+13,y,4,4,c);r(x+2,y+9,26,11,ink);r(x+5,y+6,20,17,ink);r(x+6,y+7,18,15,c);r(x+7,y+7,15,2,cream);r(x+3,y+12,2,6,c);r(x+25,y+12,2,6,c);r(x+8,y+11,14,9,ink);for(let a of [11,17])r(x+a,y+14,2,blink?1:4,cream);r(x+14,y+24,3,2,ink);if(n===2)r(x+19,y+5,6,4,pink)
}
function icon(el,n){g=el.getContext('2d');bot(1,1,n)}
icon(logo,1)
function draw(){g=city.getContext('2d');seed=37;t++
let sky=g.createLinearGradient(0,0,0,134);(i===3?['#050b23','#161b4e','#392d6b','#7963a0']:i>=5?['#1d3e73','#609aca','#f59c87','#fbd185']:['#292453','#69488e','#ec7791','#ffb063']).forEach((c,i)=>sky.addColorStop(i/3,c));r(0,0,480,150,sky)
for(let i=0;i<90;i++)r(rnd()*480,rnd()*70,1,1,i%5===Math.floor(t/14)%5?'#ffffff':'#bd9acb')
for(let j=-24;j<=24;j++){let w=Math.round(Math.sqrt(576-j*j));r(357-w,67+j,2*w,1,i===3?'#cddaff':j<7?'#fff1ad':'#ffd383')}
for(let i=0;i<28;i++){let x=(rnd()*550+t/44)%550-70,y=38+rnd()*60;for(let j=0;j<4;j++)r(x+j*10,y-j%2*2,10+Math.floor(rnd()*20),2,'#ffafa955')}
function block(x,y,w,c){r(x,y,w,140-y,c);for(let a=2;a<w-2;a+=4)for(let b=y+4;b<136;b+=5)if(rnd()>.57)r(x+a,b,2,2,rnd()>.5?'#ffbf85':'#a393d8')}
for(let k=0;k<2;k++)for(let x=0;x<480;x+=14)block(x,74+k*25+rnd()*32,17,k?'#392e63':'#825584')
for(let x of [390,419]){r(x,12,1,42,ink);r(x,11,1,2,pink);for(let j=0;j<6;j++){let w=2+j*2;r(x-w,31+j*9,w*2,83-j*9,'#352f60');for(let a=0;a<3;a++)r(x-w,31+j*9+a*3,w*2,1,'#ffa590')}block(x-12,86,24,ink)}
r(391,70,29,4,'#413363');r(391,70,29,1,cream)
for(let x of [8,127,241,460]){r(x,0,6,141,ink);r(x+5,0,1,136,'#c37b93')}
r(0,0,480,6,ink);r(0,132,480,80,ink);r(0,134,480,5,'#765079');r(0,148,480,60,'#48305a')
for(let y=150;y<208;y+=9){r(0,y,480,1,'#30244b');for(let i=0;i<7;i++)r(i*80+y%7*11,y,1,9,'#30244b')}
for(let x of [74,286]){r(x+52,0,1,86,ink);r(x+48,82,10,4,ink);r(x+43,86,20,4,ink);r(x+40,90,26,2,gold);for(let j=0;j<54;j++)r(x+40-j/2,92+j,26+Math.floor(j),1,'#ffbe5314')}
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
let n=team[k];if(n==null)return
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
if(phase===1||phase>=3||age<112){let msg=n===0?'设计中':'测试中';r(a+2,90,52,16,ink);r(a+22,106,5,3,ink);g.fillStyle=color;g.font='bold 10px sans-serif';g.fillText(msg,a+7,102)}}
}
function props(){
for(let x of [48,407]){r(x,139,25,41,ink);r(x+2,141,21,37,'#785775');for(let j=0;j<2;j++){r(x+2,158+j*19,21,2,ink);for(let z=0;z<4;z++)r(x+4+z*4,145+j*19-z%2*2,3,13+z%2*2,[mint,pink,gold,cream][z])}}
r(202,104,75,42,ink);r(205,107,69,36,'#254262');r(236,108,7,34,'#4cb8dc')
for(let y of [115,132]){r(228,y,23,4,cream);r(210+t%46,y,4,4,mint);r(264-t%45,y+4,4,4,pink)}
for(let x of [82,289]){r(x,128,8,12,'#713d53');r(x+1,128,6,2,cream);r(x+2,122-t%20/3,2,4,'#ffffffaa')}
if(i>=3){for(let z=0;z<3;z++){r(54,102+z*10,29,10,ink);r(56,103+z*10,25,7,'#493f78');r(58,105+z*10,3,3,mint);r(64,105+z*10,4+t%12,2,gold)}}
if(i>=6){r(390,88,49,34,ink);r(393,91,43,28,'#383563');for(let z=0;z<6;z++){let h=4+z*3+t%5;r(395+z*7,117-h,4,h,z%2?gold:mint)}}
if(false){r(200,147,81,6,ink);r(200,147,81,2,gold);r(203,153,5,22,ink);r(272,153,5,22,ink);if(team.length===3){work(185,2)}return}
let u=phase===3?Math.min(1,(performance.now()-handoff)/850):(1+Math.sin(t/40))/2
let x=183+Math.round(76*u);bot(x,157+Math.round(2*Math.sin(t/3)),1,t%68===0);r(x+19,174,13,10,gold);r(x+20,176,11,2,cream)
}
const scenes=[
 ['起点','两张桌子，一间公司','Steven','这个项目取什么名字','Steven 想做一款经营游戏工作室的游戏。玩家招募 AI 员工，等团队交付，再亲手玩到做出来的作品。','先做个能玩的版本！','最早的提案里，招聘、组队和试玩都在同一间办公室里。',8],
 ['推翻','第一版被打回','Steven','这个项目没什么意思，游戏也不够好玩','几次重做后，Steven 放下了原来的经营框架，把目标改成让 Agent 做出一款他自己想玩的游戏。','得让人想再玩一局。','从经营模拟转向 3D 战场。这里用像素草图重演方向的变化。',9],
 ['试玩','坦克堵了近 40 秒','Steven','你能开发 3D 游戏吗','Claude 交付模型，Dot 独立跑了 10 局。坦克挤在窄路上，两个难度还能用同一条路线速胜。','路口又卡住了！','修改寻路和守军反应后，团队用相同条件重跑 10 局，长时间堵塞没有再出现。',10],
 ['夜班','办公室的灯还亮着','Steven','我要休息了，你继续工作','进度没有按预期更新。Steven 醒来后，提出让项目经理主动跟进，别再等他提醒。','下一轮谁来跟进？','Steven 还提出分段验收，每做出一版就反馈，别等到最后一刻。',9],
 ['决定','截止前，换引擎吗？','Steven','黑客松的截止时间是今天晚上 12:00','Agent 建议沿用已经验收的客户端。Unity 支持自动化构建，但切换意味着要重新验证。你会怎么选？','制作人，等你拍板。','这两个选项根据讨论整理。选择后揭晓当时真实的决定。',11],
 ['合击','和过去的自己开火','Steven','为什么 要看到过去的自己？','先在左侧开火，按 E 回溯，再去右侧。上一轮的你会重演第一枪，两翼同时亮起，核心才会暴露。','左边那一枪，交给我！','成品实录 · 双翼船坞。注意两翼亮起时，射手站在哪一侧。',11],
 ['自评','一张只有 5 分的成绩单','Steven','你认为这个游戏好玩吗','Agent 认为创意有辨识度，但打法固定，玩过一次就缺少重来的动力。后续版本加入了机甲换人和 3v3 据点争夺。','再玩一局的理由呢？','Agent 原话「目前有创意，但还不够好玩。」',10],
 ['交付','最后一道关在浏览器里','Steven','对鼠标支持不好','团队分别验证了浏览器允许和拒绝锁定鼠标的情况。正式包两轮各通过 38 项检查，修复发布到原站。','这一版，交给你玩。','《云端港 · 交叉火力》正式亮相。下一站，游戏发行大厅。',10]
]
const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let i=0,elapsed=0,playing=!reduced,rate=1,choice=-1,last=performance.now(),lastDraw=0,restore=false
const starts=scenes.map((_,a)=>scenes.slice(0,a).reduce((x,v)=>x+v[7],0))
const waiting=()=>i===4&&choice<0
const showing=()=>!$('studio').hidden
const media=()=>document.querySelector('#evidence video')
const revealChoice=(n)=>{choice=n;elapsed=6;renderReplay()}
const scoreView='<article><b>Agent 自评　5 / 10</b>'+['核心创意','美术表现','射击体验','策略深度','重玩价值'].map((s,k)=>'<label>'+s+'<meter min="0" max="10" value="'+(8-k-(k>0?1:0))+'"></meter>'+(8-k-(k>0?1:0))+'</label>').join('')+'</article>'
function exhibit(){
 if(i===5)return '<video aria-label="双翼船坞实机回放" muted playsinline preload="auto" poster="/sky980.jpg" src="/dock.mp4"></video>'
 if(i===6)return scoreView
 if(i===7)return '<a href="/skyport" style="display:block;padding:0"><img class="finalArt" alt="云端港官网" src="/sky-poster-600.webp"></a>'
 if(i===4)return '<article><b>'+(waiting()?'两份方案':'Unity')+'</b><p style="margin-top:10px">'+(waiting()?'沿用客户端 / 换引擎':'先验证一个战斗瞬间。')+'</p></article>'
 return '<canvas id="mini" width="240" height="135" aria-label="像素重演"></canvas>'
}
function paintMini(){
 let el=$('mini');if(!el)return
 g=el.getContext('2d')
 const text=(x,y,s,c)=>{g.fillStyle=c;g.font='bold 11px monospace';g.fillText(s,x,y)}
 if(i===1){
 r(0,0,240,135,'#241e40')
 for(let n=0;n<7;n++){r(14+n*21,22,1,88,'#52456d');r(14,22+n*14,127,1,'#52456d')}
 for(let n=0;n<3;n++){r(22+n*35,32+n*19,26,18,'#ffc475');r(26+n*35,36+n*19,18,10,ink)}
 text(14,127,'01   /   经营原型示意',mint)
 g.translate(166,79);g.rotate(-.18);g.strokeStyle=pink;g.lineWidth=3;g.strokeRect(-18,-21,80,32);text(-10,0,'重新设计',pink);g.setTransform(1,0,0,1,0,0);return
 }
 if(i===2){
 r(0,0,240,135,'#493352')
 for(let n=0;n<60;n++)r(n*71%240,n*41%135,7,4,'#6b4557')
 for(let n=0;n<240;n+=4){const width=Math.abs(n-120)/4+18;r(n,67-width,4,width*2,'#b8715e')}
 const fixed=i===2&&elapsed>=5
 for(let n=0;n<4;n++){
 const x=fixed?(t*2+n*56)%260-20:Math.min(112-n*25,t*2%320-n*25)
 r(x,58,21,18,ink);r(x+1,61,19,12,mint);r(x+6,62,10,9,'#398990');r(x+11,65,17,3,cream)
 }
 r(0,0,240,22,ink);text(9,15,i===1?'3D   /   战场概念草图':fixed?'复测   /   道路畅通':'初测   /   窄路拥堵',gold)
 if(!fixed)text(118,50,'!!',gold)
 }else{
 r(0,0,240,135,'#181931')
 for(let n=0;n<3;n++){let x=13+n*74;r(x,23,64,87,'#38375f');r(x,23,64,3,actors[n][4]);bot(x+17,37+Math.round(Math.sin(t/6+n)*2),n);text(x+8,85,(i===3?['代码','复核','跟进']:['策划','程序','测试'])[n],cream);r(x+7,94,Math.floor((t+n*19)%50),4,actors[n][4])}
 text(12,126,i===3?'NIGHT SHIFT   /   夜间协作':'TEAM 05   /   初始构想',mint)
 }
}
function sync(){
 const active=playing&&showing()&&!document.hidden&&!$('notes').open
 $('toggle').textContent=playing?'Ⅱ 暂停':'▶ 播放'
 const v=media();if(v){v.playbackRate=rate;if(active)v.play().catch(()=>{});else v.pause()}
 last=performance.now()
}
function renderReplay(){
 let [,title,role,q,p,b,c]=scenes[i]
 if(i===4&&!waiting()){
 title='Steven 的决定';q='那就改成 unity';p=(choice===0?'你和 Agent 最初的建议一致。':choice===1?'你和 Steven 做了同一个决定。':'Steven 选择了换引擎。')+' 团队先验证 Unity 客户端能否启动，再把战斗接进去。';b='从一个战斗瞬间开始。';c='这次转向之后，团队重新设计了战斗玩法。'
 }
 $('subject').textContent=title;$('speaker').textContent=role+'　/　原话节选';$('quote').textContent='「'+q+'」';$('story').textContent=p;$('bubble').textContent=b
 $('take').textContent='0'+(i+1)+' / 08　·　'+(i<4?'像素重演':i===5?'成品实录':'开发档案')
 $('caption').textContent=c;$('evidence').innerHTML=exhibit()
 $('decision').innerHTML=waiting()?'<button onclick="revealChoice(0)">保留客户端</button><button onclick="revealChoice(1)">换 Unity</button>':i===7?'<a href="/skyport">试玩云端港 ↗</a>':''
 
 phase=i===3?4:1;team=i===0?[0]:[0,1];t=0;draw();paintMini();update();sync()
}
function update(){
 $('clock05').textContent=Math.floor(starts[i]+elapsed)+' / 78 s'
 Array.from($('chapters').children).forEach((el,k)=>{el.setAttribute('aria-current',k===i);el.style.setProperty('--fill',(k<i?100:k>i?0:100*elapsed/scenes[i][7])+'%')})
 $('prev').disabled=i===0
}
function go(n){if(n>7){location.hash='hall';return}i=Math.max(0,n);elapsed=0;choice=-1;renderReplay()}
function tick(now){
 const dt=Math.max(0,Math.min(0.25,(now-last)/1000));last=now
 if(showing()&&playing&&!document.hidden&&!$('notes').open){
 elapsed+=dt*rate
 if(waiting()&&elapsed>=6){revealChoice(2)}
 else if(elapsed>=scenes[i][7])go(i+1)
 if(now-lastDraw>55){lastDraw=now;if(!reduced){draw();paintMini()}else if(i===2)paintMini();update()}
 }
 requestAnimationFrame(tick)
}
scenes.forEach((s,k)=>{const b=document.createElement('button');b.textContent=s[0];b.onclick=()=>go(k);$('chapters').append(b)})
$('toggle').onclick=()=>{playing=!playing;sync()}
$('prev').onclick=()=>go(i-1);$('forward').onclick=()=>waiting()?revealChoice(2):go(i+1)
$('speed').onclick=()=>{rate=rate===1?2:rate===2?1.5:1;$('speed').textContent=rate+'×';sync()}
$('about').onclick=()=>{$('notes').showModal();sync()};$('notes').onclose=sync
function route(){
 if(location.hash==='#hall'){location.replace('/#hall');return}
 if(location.hash==='#frostline'){location.replace('/frostline');return}
 const hall=location.hash==='#hall';$('studio').hidden=hall;$('lounge').hidden=!hall
 document.title=hall?'游戏发行大厅 · 硅基游戏社':'硅基游戏社 · 云端港开发回放'
 if(!hall){playing=!reduced;go(0)}else sync()
 window.scrollTo(0,0)
}
window.onhashchange=route;document.addEventListener('visibilitychange',sync)
route();requestAnimationFrame(tick)

