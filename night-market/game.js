(() => {
  "use strict";
  const S=window.NightMarketScene, R=window.NightMarketBehavior;
  if(!S||!R)throw new Error("夜市场景或角色规则未加载");
  const {W,H,stalls}=S;
  const $=id=>document.getElementById(id);
  const goalTime=18, hz=30, step=1/hz, stampRadius=27;
  const canvas=$("market"), ctx=canvas.getContext("2d");
  const number=id=>String(id+1).padStart(2,"0");
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const idOf=id=>Number(id)-1;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const keys=new Set(), moveKeys=new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD"]);
  const starts=[{x:111,y:274},{x:243,y:302},{x:332,y:335},{x:414,y:289},{x:517,y:314},{x:578,y:274}];
  const publicFrame=(cats)=>({cats:cats.map(({x,y,face,moving})=>({x,y,face,moving}))});
  const initial=publicFrame(starts.map((p,i)=>({...p,face:i%2?1:-1,moving:false})));
  const testOrigin=location.protocol==="file:"||["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  const testParams=new URLSearchParams(location.search);
  const demoSeed=testOrigin?testParams.get("seed"):null;
  let round=null, phase="lobby", priorPlayer=-1, counter=0, cursor=null, target=null, manual=false, sound=true, audio=null, loop=0;
  let vote=null, verdict=null, local=null, replayAt=0, replaySpeed=0, replayWall=0, trace=true;
  let lastAnnounce=null, watchAt=0, watchRate=1, watchWall=0, watchPlaying=false, watchComplete=false;
  const scoreKey="night-market-party-v1";
  const party={scores:[0,0],runner:0,rounds:0};
  try {
    const saved=JSON.parse(sessionStorage.getItem(scoreKey)||"null");
    if(saved&&Array.isArray(saved.scores)&&saved.scores.length===2&&saved.scores.every(x=>Number.isInteger(x)&&x>=0)&&[0,1].includes(saved.runner)&&Number.isInteger(saved.rounds)&&saved.rounds>=0){
      party.scores=saved.scores;party.runner=saved.runner;party.rounds=saved.rounds;
    }
  } catch {}
  const roleName=index=>index===0?"A":"B";
  function renderScore(){
    $("score-a").textContent=String(party.scores[0]);$("score-b").textContent=String(party.scores[1]);
    const runner=round?.mode==="party"?round.runner:party.runner;
    $("roles").textContent=roleName(runner)+" 潜入 · "+roleName(1-runner)+" 巡夜";
    $("round-count").textContent="第 "+(round?.partyRound||party.rounds+1)+" 局";
  }
  function saveScore(){try{sessionStorage.setItem(scoreKey,JSON.stringify(party))}catch{}}
  const voteButtons=Array.from($("votes").querySelectorAll("button"));
  const label=s=>{$("stage-tag").textContent=s};
  const announce=s=>{$("announcer").textContent=s};
  function show(id,v) {$(id).hidden=!v}
  function focus(el) {el.focus({preventScroll:true});if(!el.getBoundingClientRect)return;const r=el.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)el.scrollIntoView({block:"nearest",behavior:reduce?"instant":"smooth"});}
  function audioReady(){
    if(!sound)return;
    try{if(!audio){const AC=window.AudioContext||window.webkitAudioContext;if(AC)audio=new AC()}if(audio?.state==="suspended")audio.resume().catch(()=>{});}catch{}
  }
  function sfx(kind){
    if(!sound||!audio||audio.state!=="running")return;
    const tunes={lantern:[[520,0,.13],[698,.08,.18],[1047,.17,.22]],bell:[[660,0,.43],[880,.025,.33],[495,.12,.34]],stamp:[[523,0,.08],[659,.06,.1],[784,.12,.14]],start:[[392,0,.12],[523,.09,.22]],finish:[[392,0,.1],[294,.1,.15]]};
    for(const [f,offset,dur] of tunes[kind]){
      const t=audio.currentTime+offset,o=audio.createOscillator(),g=audio.createGain();o.type=kind==="bell"?"sine":"triangle";o.frequency.value=f;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.09,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur+.01);
    }
  }
  const activeEvent=(r,t)=>r.events.find(e=>t>=e.at&&t<e.at+e.duration);
  const sceneAt=(r,t)=>r.frames[Math.min(r.frames.length-1,Math.max(0,Math.floor(t/goalTime*r.frames.length)))];
  function move(cat,vx,vy,v,dt){
    const norm=Math.hypot(vx,vy);
    if(norm<.01){cat.moving=false;return}
    const prev=cat.x, oldY=cat.y;
    cat.x=clamp(cat.x+vx/norm*v*dt,31,W-31);
    cat.y=clamp(cat.y+vy/norm*v*dt,214,H-19);
    if(Math.abs(vx)>.01)cat.face=vx>=0?1:-1;
    cat.moving=Math.hypot(cat.x-prev,cat.y-oldY)>.12;
  }
  function stop() {keys.clear();target=null;cursor=null;manual=true;if(round&&phase==="play")R.stop(round.cats[round.player]);}
  function stepRound(next){
    const r=round,prev=r.t;r.t=next;
    for(const event of r.events)if(prev<event.at&&next>=event.at){
      sfx(event.kind);
      if(event.kind==="bell")r.notice="钟声响起；可以跟着猫群稍停。";
      else if(event.kind==="lantern")r.notice=stalls[event.stallIndex].name+"亮灯；猫群开始换方向。";
    }
    for(let i=0;i<r.cats.length;i++){
      const cat=r.cats[i];
      if(i!==r.player||!manual){R.wander(cat,next,{step,stalls,events:r.events,move});continue}
      let dx=(keys.has("ArrowRight")||keys.has("KeyD")?1:0)-(keys.has("ArrowLeft")||keys.has("KeyA")?1:0);
      let dy=(keys.has("ArrowDown")||keys.has("KeyS")?1:0)-(keys.has("ArrowUp")||keys.has("KeyW")?1:0);
      if(dx||dy){R.control(cat,dx,dy,step,move);continue}
      if(target){
        dx=target.x-cat.x;dy=target.y-cat.y;const last=d(cat,target);
        R.control(cat,dx,dy,step,move,last);
        if(d(cat,target)<.38)target=null;
      }else R.control(cat,0,0,step,move);
    }
    const me=r.cats[r.player],still=!me.moving;
    for(const stall of r.targets){
      if(r.stamps.has(stall.id))continue;
      const n=manual&&still&&d(me,stall)<=stampRadius?(r.hold[stall.id]||0)+1:0;
      r.hold[stall.id]=n;
      if(n>=hz){
        r.stamps.add(stall.id);r.stampTimes.push({second:next,reason:stall.name+"的印章在这里到手。"});sfx("stamp");
        if(r.stamps.size===r.targets.length){r.lastStamp=stall;r.notice="两枚印章到手！离开最后一个圈，回到街上。"}
        else r.notice=stall.name+" · 已盖章";
      }
    }
    if(r.lastStamp&&!r.escaped&&d(me,r.lastStamp)>stampRadius+12&&me.moving){
      r.escaped=true;r.exitTime=next;r.notice="已回到街上，继续混进猫群。";
    }
    r.frames.push(publicFrame(r.cats));
  }
  function renderLobby(t){
    S.draw(ctx,initial,t);
    if(phase==="lobby"&&!reduce&&!$("app").hidden)loop=requestAnimationFrame(ms=>renderLobby(ms/1000%36));
  }
  function ring(c,x,y,r,color,fill) {
    c.beginPath();c.ellipse(x,y,r,r*.62,0,0,Math.PI*2);c.lineWidth=2;c.strokeStyle=color;c.stroke();if(fill){c.fillStyle=fill;c.fill()}
  }
  function privateOverlays(r){
    const me=r.cats[r.player];
    ring(ctx,me.x,me.y+2,15,"#d8f69b","#c2f57824");
    // Private pointer follows the feet, away from overlapping public labels.
    const px=Math.round(me.x),py=Math.round(me.y)+12;
    ctx.save();
    for(let i=0;i<5;i++){
      ctx.fillStyle="#14192f";ctx.fillRect(px-i-2,py+i-1,i*2+5,3);
    }
    for(let i=0;i<5;i++){
      ctx.fillStyle="#d8f69b";ctx.fillRect(px-i-1,py+i,i*2+3,1);
    }
    ctx.restore();
    for(const s of r.targets){
      const p=(r.hold[s.id]||0)/hz, done=r.stamps.has(s.id);const k=done?"#d2ec87":"#ffe1a2";
      ctx.save();ctx.globalAlpha=.8;ring(ctx,s.x,s.y,24,k,done?"#a5e27b32":"#ffe19b12");ctx.restore();
      if(!done&&p>0){ctx.fillStyle="#171c29";ctx.fillRect(s.x-17,s.y+12,34,5);ctx.fillStyle="#d2ec87";ctx.fillRect(s.x-16,s.y+13,32*p,3)}
      if(done){ctx.font="bold 13px system-ui";ctx.fillStyle=k;ctx.textAlign="center";ctx.fillText("✓",s.x,s.y+20)}
    }
    if(cursor&&r.t-cursor.at<.48){
      const p=clamp((r.t-cursor.at)/.48,0,1);
      ctx.save();ctx.globalAlpha=1-p;ring(ctx,cursor.x,cursor.y,5+11*p,"#fff2b3");ctx.restore();
    }
  }
  function renderMission(){
    const r=round;
    $("countdown").textContent=(Math.max(0,goalTime-r.t)).toFixed(1);
    $("meter").style.transform="scaleX("+(1-r.t/goalTime)+")";
    const active=activeEvent(r,r.t);
    show("bell-overlay",!!active);
    if(active)$("bell-overlay").lastElementChild.textContent=active.kind==="bell"?"钟响 · 留意猫群停顿":stalls[active.stallIndex].name+"亮灯 · 猫群可能靠近";
    const next=r.events.find(e=>e.at>r.t);
    $("next-bell").textContent=active?(active.kind==="bell"?"钟声响起":"摊位亮灯"):!next?"混进猫群 · 等待闭市":((next.kind==="bell"?"钟声":"摊位亮灯")+" · "+(next.at-r.t).toFixed(1)+" 秒后");
    const rows=[...$("missions").children];
    for(const [i,s] of r.targets.entries()){
      const done=r.stamps.has(s.id);
      rows[i].classList.toggle("is-done",done);
      rows[i].lastElementChild.textContent=done?"已盖章":r.hold[s.id]>0?Math.floor((r.hold[s.id]/hz)*100)+"%":"未盖章";
    }
    const exit=$("leave-ring");exit.hidden=r.stamps.size!==r.targets.length;
    exit.classList.toggle("is-done",r.escaped);
    exit.lastElementChild.textContent=r.escaped?"已离开":"回到街上 →";
    if(r.notice&&lastAnnounce!==r.notice){lastAnnounce=r.notice;announce(r.notice);}
  }
  function mainFrame(ms){
    if(phase!=="play"||!round)return;
    const r=round,elapsed=clamp((ms-r.start)/1000,0,goalTime);
    const ticks=Math.min(goalTime*hz,Math.floor(elapsed*hz+.0001));
    while(r.frames.length-1<ticks)stepRound(r.frames.length*step);
    S.draw(ctx,r.frames.at(-1),elapsed,r.events);privateOverlays(r);renderMission();
    if(elapsed>=goalTime){finish();return}
    loop=requestAnimationFrame(mainFrame);
  }
  function chooseSeed(){
    if(demoSeed!==null&&/^\d{1,10}$/.test(demoSeed))return (Number(demoSeed)+counter*173729)>>>0;
    if(globalThis.crypto?.getRandomValues)return crypto.getRandomValues(new Uint32Array(1))[0];
    return Math.floor(Math.random()*4294967296);
  }
  function newRound(mode="party") {
    if(!["lobby","result","replay"].includes(phase))return;
    cancelAnimationFrame(loop);audioReady();
    const seed=chooseSeed(),rng=S.seeded(seed);
    counter++;
    const player=priorPlayer<0?Math.floor(rng()*6):(priorPlayer+1+Math.floor(rng()*5))%6;
    priorPlayer=player;
    const first=Math.floor(rng()*3),second=(first+1+Math.floor(rng()*2))%3;
    const shuffled=starts.map(x=>({...x}));
    for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
    const cats=R.beginCats(shuffled,seed);
    round={seed,player,mode,runner:mode==="party"?party.runner:null,partyRound:mode==="party"?party.rounds+1:null,events:R.planEvents(seed),lastStamp:null,stampTimes:[],escaped:false,exitTime:null,targets:[stalls[first],stalls[second]],stamps:new Set(),hold:{},cats,frames:[publicFrame(cats)],start:performance.now(),t:0,notice:null,scored:false};
    phase="play";vote=null;verdict=null;local=null;manual=false;target=null;cursor=null;keys.clear();replaySpeed=0;trace=true;lastAnnounce=null;
    for(const field of ["real-id","suspect-id","stamp-count","exit-status"])$(field).textContent="—";
    $("locked-summary").textContent="";$("evidence").replaceChildren();
    voteButtons.forEach(btn=>btn.setAttribute("aria-pressed","false"));$("reveal").disabled=true;$("stop").disabled=false;
    ["intro","handover","voting","audience-wait","audience-tools","locked-votes","result","replay-tools","bell-overlay"].forEach(id=>show(id,false));
    for(const id of ["app","clockbox","mission","sidebar","keybar","route-hint"])show(id,true);
    $("deck").classList.remove("public-view");show("scoreboard",mode==="party");renderScore();
    $("aside-note").querySelector("h2").textContent=mode==="party"?"双人派对":"巡夜猫";
    $("witness-copy").textContent=mode==="party"?"潜入方独自操作。倒计时结束后，把屏幕交给巡夜方。":"不用投票。巡夜猫会看整段动作；要混入猫群，不要只追求速度。";
    $("witness-chip").textContent=mode==="party"?"◉ 两人轮换 · 不联网":"◉ 单人练习 · 不联网";
    $("identity").replaceChildren(document.createTextNode(mode==="party"?roleName(round.runner)+"，你的猫 ":"你的猫 "),Object.assign(document.createElement("strong"),{textContent:number(player)}));
    const rows=round.targets.map((s,i)=>{
      const li=document.createElement("li"),n=document.createElement("b"),name=document.createElement("span"),progress=document.createElement("span");
      n.textContent="0"+(i+1);name.textContent=s.name;progress.textContent="未盖章";li.append(n,name,progress);return li;
    });
    const exit=document.createElement("li");exit.id="leave-ring";exit.hidden=true;
    const n=document.createElement("b"),name=document.createElement("span"),progress=document.createElement("span");n.textContent="03";name.textContent="离开盖章圈";progress.textContent="回到街上 →";exit.append(n,name,progress);
    $("missions").replaceChildren(...rows,exit);
    canvas.setAttribute("aria-label","夜市地图；点击地面移动，或用方向键和 WASD");
    if($("board").getBoundingClientRect().bottom>innerHeight||$("board").getBoundingClientRect().top<0)
      $("board").scrollIntoView({block:"center",behavior:"instant"});
    label("潜入中 · 私人视角");sfx("start");canvas.focus({preventScroll:true});announce("第 "+number(player)+" 号是你；两个目标摊位已显示。");mainFrame(performance.now());
  }
  function renderWatch() {
    S.draw(ctx,sceneAt(round,watchAt),watchAt,round.events);
    $("audience-progress").value=watchAt;
    $("audience-time").textContent=watchAt.toFixed(2).padStart(5,"0")+"s";
  }
  function watchTick(ms){
    if(!watchPlaying||!["audience","vote"].includes(phase))return;
    const prev=watchAt;
    if(!document.hidden)watchAt=Math.min(goalTime,watchAt+clamp((ms-watchWall)/1000,0,.25)*watchRate);
    watchWall=ms;
    for(const event of round.events)if(prev<event.at&&watchAt>=event.at)sfx(event.kind);
    renderWatch();
    if(watchAt>=goalTime){
      watchPlaying=false;watchComplete=true;phase="vote";$("audience-toggle").textContent="↻ 重播回放";
      $("audience-toggle").setAttribute("aria-pressed","false");
      label("回放结束 · 巡夜者锁票");
      $("audience-ready").textContent="已看完全片，可以锁票或重播。";
      show("voting",true);show("audience-wait",false);focus($("vote-title"));return;
    }
    loop=requestAnimationFrame(watchTick);
  }
  function startWatch(){
    watchPlaying=true;watchWall=performance.now();$("audience-toggle").textContent="Ⅱ 暂停盲看";
    $("audience-toggle").setAttribute("aria-pressed","true");loop=requestAnimationFrame(watchTick);
  }
  function finish(){
    const r=round;
    $("stop").disabled=true;keys.clear();target=null;cursor=null;
    for(const id of ["bell-overlay","clockbox","mission","sidebar","keybar","route-hint"])show(id,false);
    $("identity").textContent="";$("missions").replaceChildren();$("announcer").textContent="";
    $("deck").classList.add("public-view");
    for(const frame of r.frames){frame.cats.forEach(Object.freeze);Object.freeze(frame.cats);Object.freeze(frame)}
    Object.freeze(r.frames);
    if(r.mode==="solo"){
      local=R.observe(r.frames,{hz,events:r.events,seed:r.seed,stalls});verdict={...local};
      showResult();return;
    }
    phase="handover";canvas.setAttribute("aria-label","屏幕已遮住");
    ctx.fillStyle="#080b13";ctx.fillRect(0,0,W,H);
    show("app",false);show("echoLink",false);show("handover",true);
    $("handover-title").textContent="把屏幕交给玩家 "+roleName(1-r.runner);
    $("receive").textContent="我是玩家 "+roleName(1-r.runner)+"，开始盲看 →";
    focus($("handover-title"));
  }
  function receive(){
    if(phase!=="handover")return;
    phase="audience";audioReady();
    show("handover",false);show("app",true);
    canvas.setAttribute("aria-label","无提示的公开夜市回放");
    label("巡夜盲看 · 仅公开画面");
    watchAt=0;watchRate=1;watchComplete=false;$("audience-rate").textContent="1× 速度";$("audience-rate").setAttribute("aria-pressed","false");
    $("audience-ready").textContent="正在放映。只有夜市公开画面和声音。";
    show("audience-tools",true);show("audience-wait",true);renderWatch();focus($("audience-title"));startWatch();
  }
  function partyEvidence(r,suspect){
    const who=idOf(suspect);
    let max=-1,best=.5;
    for(const event of r.events){
      const start=event.at+.1,end=Math.min(17.95,start+.7);
      const pd=d(sceneAt(r,start).cats[who],sceneAt(r,end).cats[who]);
      const td=d(sceneAt(r,start).cats[r.player],sceneAt(r,end).cats[r.player]);
      const change=suspect===number(r.player)?pd:Math.abs(td-pd);
      if(change>max){max=change;best=start+.28}
    }
    return [{second:Math.round(best*100)/100,reason:suspect===number(r.player)?("看看被锁定的 "+suspect+" 号在这一秒的动作。"):("对照巡夜方选中的 "+suspect+" 号与真人在这一秒的动作。")}];
  }
  function setScore(r,won){
    if(r.mode!=="party"||r.scored)return;
    r.scored=true;
    party.scores[won?r.runner:1-r.runner]++;
    party.rounds++;
    party.runner=1-r.runner;
    saveScore();renderScore();
  }
  function updateVerdict(){
    const r=round, caught=verdict.id===number(r.player), filled=r.stamps.size===r.targets.length, clear=filled&&r.escaped, won=clear&&!caught;
    setScore(r,won);
    $("real-id").textContent=number(r.player);$("suspect-id").textContent=verdict.id;
    $("detector-label").textContent=r.mode==="party"?"巡夜者锁定":"巡夜猫锁定";
    $("stamp-count").textContent=r.stamps.size+" / "+r.targets.length;
    $("exit-status").textContent=r.escaped?"已离开":"未离开";
    $("outcome").textContent=won?"潜入成功！":!filled?"印章没集齐":!r.escaped?"还没离开盖章圈":"你被抓到了";
    let reason=filled?(r.escaped?"两枚印章到手，已回到街上。":"两枚印章到手，但你还在最后的盖章圈里。"):"两个指定摊位都须各停满 1 秒。";
    reason+=caught?" 巡夜方锁定了真人编号。":" 巡夜方没有猜中你的编号。";
    if(r.mode==="party")reason+=" 玩家 "+roleName(won?r.runner:1-r.runner)+" 得 1 分。";
    else if(clear&&local?.confidence==="low")reason+=won?" 你把意图藏得很好。":" 只有一点破绽，下次试试跟队绕行。";
    $("outcome-explanation").textContent=reason;
    $("retry").textContent=r.mode==="party"?"换边再战 · "+roleName(1-r.runner)+" 潜入 ↻":"马上再试 ↻";
    const evidence=[...verdict.evidence,...r.stampTimes];
    if(r.exitTime!==null)evidence.push({second:r.exitTime,reason:"离开最后一个盖章圈，回到街上。"});
    const buttons=evidence.map(({second,reason})=>{
      const b=document.createElement("button"),t=document.createElement("time"),s=document.createElement("span");
      b.type="button";b.className="secondary";t.textContent="▶ "+second.toFixed(2)+"s";s.textContent=reason;b.append(t,s);
      b.addEventListener("click",()=>beginReplay(Number(second.toFixed(2))));return b;
    });
    $("evidence").replaceChildren(...buttons);
  }
  function showResult(){
    phase="result";show("echoLink",true);for(const id of ["audience-tools","audience-wait","voting","locked-votes"])show(id,false);
    label("身份已揭晓 · 夜市档案");show("result",true);
    S.draw(ctx,sceneAt(round,goalTime),goalTime,round.events);
    canvas.setAttribute("aria-label","夜市已闭市，可查看关键时刻回放");
    updateVerdict();focus($("outcome"));
  }
  function reveal(){
    if(phase!=="vote"||round.mode!=="party"||!watchComplete||watchPlaying||!vote)return;
    const r=round;
    verdict={id:vote,evidence:partyEvidence(r,vote)};
    phase="locked";for(const id of ["audience-tools","audience-wait","voting"])show(id,false);show("locked-votes",true);
    label("猜测已锁定 · 即将揭晓");
    $("locked-summary").textContent="玩家 "+roleName(1-r.runner)+" 锁定 "+vote+" 号。";
    focus($("locked-title"));
    setTimeout(()=>{if(round===r&&phase==="locked")showResult()},reduce?250:750);
  }
  function back(){
    if(!["result","replay"].includes(phase))return;
    stopReplay();phase="lobby";round=null;verdict=null;vote=null;watchPlaying=false;
    for(const id of ["result","replay-tools","scoreboard"])show(id,false);
    for(const id of ["intro","sidebar","mission","keybar"])show(id,true);
    $("deck").classList.remove("public-view");
    $("identity").textContent="开局后，只有潜入者知道自己的编号。";
    const common=["在两个指定摊位各停 1 秒","离开最后一个盖章圈","顺着猫群节奏，不露馅"];
    $("missions").replaceChildren(...common.map((line,i)=>{const li=document.createElement("li"),b=document.createElement("b");b.textContent="0"+(i+1);li.append(b,document.createTextNode(line));return li;}));
    $("witness-copy").textContent="潜入者秘密完成任务，再遮屏交接。巡夜者只看原画回放，选中真人就抓到对方。";
    $("witness-chip").textContent="◉ 同机轮换 · 全程离线";
    label("等待开局");renderLobby(0);focus($("start"));
  }
  function drawReplay() {
    const t=replayAt, r=round, frame=sceneAt(r,t);
    S.draw(ctx,frame,t,r.events);
    if(trace){
      const ids=[[r.player,"#d6ee87"],[idOf(verdict.id),"#ffaccc"]].filter(([id],i)=>!i||id!==r.player);
      for(const [id,k] of ids){
        ctx.save();ctx.strokeStyle=k;ctx.lineWidth=2;ctx.globalAlpha=.82;ctx.setLineDash([3,4]);ctx.beginPath();
        for(let tick=Math.max(0,Math.floor(t*hz)-120);tick<=Math.floor(t*hz);tick+=3){
          const c=r.frames[tick]?.cats[id];if(c)ctx.lineTo(c.x,c.y+4);
        }
        ctx.stroke();ctx.restore();const p=frame.cats[id];ring(ctx,p.x,p.y,16,k);
      }
    }
    $("scrub").value=String(t);$("replay-time").textContent=t.toFixed(2).padStart(5,"0")+"s";
  }
  function replayFrame(now){
    if(phase!=="replay"||!replaySpeed)return;
    replayAt=Math.min(goalTime,replayAt+(now-replayWall)/1000*replaySpeed);replayWall=now;drawReplay();
    if(replayAt>=goalTime){stopReplay();return}
    loop=requestAnimationFrame(replayFrame);
  }
  function stopReplay(){
    cancelAnimationFrame(loop);replaySpeed=0;
    $("replay-play").setAttribute("aria-pressed","false");$("replay-play").textContent="▶ 半速播放";
  }
  function beginReplay(t){
    if(!round||!verdict)return;
    stopReplay();phase="replay";replayAt=clamp(t,0,goalTime);show("replay-tools",true);
    $("trace").textContent=trace?"轨迹开":"轨迹关";$("trace").setAttribute("aria-pressed",String(trace));label("回放 · 绿圈真人 / 粉圈嫌疑");
    drawReplay();focus($("replay-play"));
  }
  canvas.addEventListener("pointerdown",e=>{
    if(phase!=="play"||e.button!==0)return;
    audioReady();const rect=canvas.getBoundingClientRect();const x=clamp((e.clientX-rect.left)*W/rect.width,31,W-31),y=clamp((e.clientY-rect.top)*H/rect.height,214,H-19);
    target={x,y};cursor={x,y,at:round.t};manual=true;keys.clear();canvas.focus({preventScroll:true});e.preventDefault();
  });
  window.addEventListener("keydown",e=>{
    if(phase!=="play"||e.altKey||e.metaKey||e.ctrlKey||["INPUT","TEXTAREA","BUTTON"].includes(e.target?.tagName))return;
    if(moveKeys.has(e.code)){manual=true;target=null;keys.add(e.code);e.preventDefault();}
    if(e.code==="Space"){stop();e.preventDefault();}
  });
  window.addEventListener("keyup",e=>keys.delete(e.code));
  window.addEventListener("blur",()=>{if(phase==="play")keys.clear()});
  voteButtons.forEach(b=>b.addEventListener("click",()=>{
    if(phase!=="vote"||!watchComplete)return;
    vote=b.dataset.id;voteButtons.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));$("reveal").disabled=false;
  }));
  $("audience-toggle").addEventListener("click",()=>{
    if(!["audience","vote"].includes(phase))return;
    if(watchPlaying){watchPlaying=false;cancelAnimationFrame(loop);$("audience-toggle").textContent="▶ 继续盲看";$("audience-toggle").setAttribute("aria-pressed","false");return;}
    if(watchAt>=goalTime){watchAt=0;phase="audience";show("voting",false);show("audience-wait",true);label("巡夜盲看 · 仅公开画面");$("audience-ready").textContent="正在重播原回放。";}
    audioReady();startWatch();
  });
  $("audience-rate").addEventListener("click",()=>{
    watchRate=watchRate===1?2:1;$("audience-rate").textContent=watchRate+"× 速度";$("audience-rate").setAttribute("aria-pressed",String(watchRate===2));
  });
  $("start").addEventListener("click",()=>newRound("party"));
  $("solo").addEventListener("click",()=>newRound("solo"));
  $("receive").addEventListener("click",receive);
  $("back").addEventListener("click",back);
  $("retry").addEventListener("click",()=>{if(!round)return;newRound(round.mode);canvas.scrollIntoView({block:"center",behavior:reduce?"instant":"smooth"});});
  $("stop").addEventListener("click",()=>{if(phase==="play"){stop();canvas.focus({preventScroll:true})}});
  $("reveal").addEventListener("click",reveal);
  $("sound").addEventListener("click",()=>{sound=!sound;if(sound)audioReady();$("sound").setAttribute("aria-pressed",String(sound));$("sound").textContent=sound?"♪ 声音开":"♪ 声音关";if(phase==="play")canvas.focus({preventScroll:true});});
  $("trace").addEventListener("click",()=>{trace=!trace;$("trace").setAttribute("aria-pressed",String(trace));$("trace").textContent=trace?"轨迹开":"轨迹关";drawReplay()});
  $("close-replay").addEventListener("click",()=>{stopReplay();phase="result";show("replay-tools",false);label("身份已揭晓 · 夜市档案");S.draw(ctx,sceneAt(round,goalTime),goalTime,round.events);focus($("outcome"))});
  $("scrub").addEventListener("input",e=>{stopReplay();replayAt=Number(e.target.value);drawReplay()});
  $("replay-play").addEventListener("click",()=>{
    if(replaySpeed){stopReplay();return}
    if(replayAt>=goalTime)replayAt=0;replaySpeed=.5;replayWall=performance.now();
    $("replay-play").setAttribute("aria-pressed","true");$("replay-play").textContent="Ⅱ 暂停";loop=requestAnimationFrame(replayFrame);
  });
  if(testOrigin&&testParams.get("test")==="1")window.NightMarketTest=Object.freeze({snapshot:()=>round?({
    phase,t:round.t,player:round.player,mode:round.mode,runner:round.runner,positions:round.cats.map(({x,y})=>({x,y})),
    targets:round.targets.map(x=>({...x})),stamps:[...round.stamps],escaped:round.escaped,watchAt,watchComplete,replayAt,vote,events:round.events.map(x=>({...x})),verdict:verdict?structuredClone(verdict):null,session:structuredClone(party),local:local?structuredClone(local):null
  }):{phase}});
  $("partyLink").addEventListener("click",()=>{ $("echo").hidden=true; $("app").hidden=false; renderLobby(0); });
  $("echoLink").addEventListener("click",()=>{
    if(phase==="play") {cancelAnimationFrame(loop);phase="result";}
    if(phase==="result"||phase==="replay")back();
    if(phase!=="lobby")return;
    cancelAnimationFrame(loop);$("app").hidden=true;$("echo").hidden=false;
  });
  renderLobby(0);
})();
