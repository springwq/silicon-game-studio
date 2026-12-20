(() => {
  "use strict";
  const S=window.NightMarketScene, B=window.NightMarketBlind;
  if(!S)throw new Error("夜市场景未加载");
  const {W,H,stalls}=S;
  const $=id=>document.getElementById(id);
  const goalTime=18, hz=30, step=1/hz, speed=112, bellTimes=[5,11], bellLength=.95, stampRadius=27;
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
  let vote=null, verdict=null, local=null, replayAt=0, replaySpeed=0, replayWall=0, trace=true, clip=null, clipURL=null, exportTask=null, exportAbort=null;
  let lastAnnounce=null, watchAt=0, watchRate=1, watchWall=0, watchPlaying=false, watchComplete=false;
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
    const tunes={bell:[[660,0,.43],[880,.025,.33],[495,.12,.34]],stamp:[[523,0,.08],[659,.06,.1],[784,.12,.14]],start:[[392,0,.12],[523,.09,.22]],finish:[[392,0,.1],[294,.1,.15]]};
    for(const [f,offset,dur] of tunes[kind]){
      const t=audio.currentTime+offset,o=audio.createOscillator(),g=audio.createGain();o.type=kind==="bell"?"sine":"triangle";o.frequency.value=f;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.09,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur+.01);
    }
  }
  const bellsAt=t=>bellTimes.findIndex(b=>t>=b&&t<b+bellLength);
  const sceneAt=(r,t)=>r.frames[Math.min(r.frames.length-1,Math.max(0,Math.floor(t/goalTime*r.frames.length)))];
  function move(cat,vx,vy,v,dt){
    const norm=Math.hypot(vx,vy);
    if(norm<.01){cat.moving=false;return}
    const prev=cat.x, oldY=cat.y;
    cat.x=clamp(cat.x+vx/norm*v*dt,31,W-31);
    cat.y=clamp(cat.y+vy/norm*v*dt,214,H-19);
    if(Math.abs(vx)>1)cat.face=vx>=0?1:-1;
    cat.moving=Math.hypot(cat.x-prev,cat.y-oldY)>.12;
  }
  function wander(cat,t,rng){
    if(bellTimes.some(b=>t>=b+cat.reaction&&t<b+bellLength+cat.reaction*.34)){cat.moving=false;return}
    if(cat.pause>0){cat.pause-=step;cat.moving=false;return}
    if(d(cat,cat.aim)<5){
      const nearStall=stalls.some(s=>d(cat,s)<stampRadius);
      cat.pause=(nearStall?0.94:rng()<.2?1.36:.35)+rng()*(nearStall?1.15:1.72);
      if(nearStall||rng()<.28)cat.face*=-1;
      const s=stalls[Math.floor(rng()*stalls.length)];
      cat.aim=rng()<.47?{x:s.x+(rng()-.5)*33,y:s.y+(rng()-.5)*18}:{x:38+520*rng(),y:263+109*rng()};
      cat.pace=49+rng()*63;
      cat.moving=false;return;
    }
    move(cat,cat.aim.x-cat.x,cat.aim.y-cat.y,cat.pace,step);
  }
  function stop() {keys.clear();target=null;cursor=null;manual=true;}
  function stepRound(next){
    const r=round;r.t=next;const bell=bellsAt(next);
    if(bell>=0&&r.lastBell!==bell){r.lastBell=bell;sfx("bell");round.notice="钟响了，像路人一样停住";}
    for(let i=0;i<r.cats.length;i++){
      const cat=r.cats[i];
      if(i!==r.player||!manual){wander(cat,next,r.rng);continue}
      let dx=(keys.has("ArrowRight")||keys.has("KeyD")?1:0)-(keys.has("ArrowLeft")||keys.has("KeyA")?1:0);
      let dy=(keys.has("ArrowDown")||keys.has("KeyS")?1:0)-(keys.has("ArrowUp")||keys.has("KeyW")?1:0);
      if(dx||dy){move(cat,dx,dy,speed,step);continue}
      if(target){
        const last=d(cat,target);
        if(last<=speed*step+.1){cat.x=target.x;cat.y=target.y;cat.moving=last>.12;target=null;continue}
        dx=target.x-cat.x;dy=target.y-cat.y;move(cat,dx,dy,speed,step);
      } else cat.moving=false;
    }
    const me=r.cats[r.player],still=!me.moving;
    for(const stall of r.targets){
      if(r.stamps.has(stall.id))continue;
      const n=manual&&still&&d(me,stall)<=stampRadius?(r.hold[stall.id]||0)+1:0;
      r.hold[stall.id]=n;
      if(n>=hz){
        r.stamps.add(stall.id);sfx("stamp");
        if(r.stamps.size===r.targets.length){r.lastStamp=stall;r.notice="两枚印章到手！离开最后一个圈，回到街上。"}
        else r.notice=stall.name+" · 已盖章";
      }
    }
    if(r.lastStamp&&!r.escaped&&d(me,r.lastStamp)>stampRadius+12&&me.moving){
      r.escaped=true;r.notice="已回到街上，继续混进猫群。";
    }
    r.frames.push(publicFrame(r.cats));
  }
  function renderLobby(t){
    S.draw(ctx,initial,t);
    if(phase==="lobby"&&!reduce)loop=requestAnimationFrame(ms=>renderLobby(ms/1000%36));
  }
  function ring(c,x,y,r,color,fill) {
    c.beginPath();c.ellipse(x,y,r,r*.62,0,0,Math.PI*2);c.lineWidth=2;c.strokeStyle=color;c.stroke();if(fill){c.fillStyle=fill;c.fill()}
  }
  function privateOverlays(r){
    const me=r.cats[r.player];ring(ctx,me.x,me.y+2,13,"#d8f69b","#c2f57824");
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
    const currentB=bellsAt(r.t)>=0;
    show("bell-overlay",currentB);
    const nextBell=bellTimes.find(t=>t>r.t);
    $("next-bell").textContent=currentB?"钟声响起":nextBell===undefined?"钟声结束 · 完成任务":("下一次钟声 · "+(nextBell-r.t).toFixed(1)+" 秒后");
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
    S.draw(ctx,r.frames.at(-1),elapsed);privateOverlays(r);renderMission();
    if(elapsed>=goalTime){finish();return}
    loop=requestAnimationFrame(mainFrame);
  }
  function chooseSeed(){
    if(demoSeed!==null&&/^\d{1,10}$/.test(demoSeed))return (Number(demoSeed)+counter*173729)>>>0;
    if(globalThis.crypto?.getRandomValues)return crypto.getRandomValues(new Uint32Array(1))[0];
    return Math.floor(Math.random()*4294967296);
  }
  function newRound() {
    if(phase==="play")return;
    cancelAnimationFrame(loop);resetClip();audioReady();
    const seed=chooseSeed(),rng=S.seeded(seed);
    counter++;
    const player=priorPlayer<0?Math.floor(rng()*6):(priorPlayer+1+Math.floor(rng()*5))%6;
    priorPlayer=player;
    const first=Math.floor(rng()*3),second=(first+1+Math.floor(rng()*2))%3;
    const shuffled=starts.map(x=>({...x}));
    for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
    const cats=shuffled.map((p,i)=>({x:p.x+(rng()-.5)*20,y:p.y+(rng()-.5)*12,face:i%2?1:-1,moving:false,reaction:.035+rng()*.145,pause:.24+rng()*.35,pace:55+rng()*45,aim:{x:70+rng()*496,y:255+rng()*115}}));
    round={seed,rng,player,lastStamp:null,escaped:false,clipId:null,targets:[stalls[first],stalls[second]],stamps:new Set(),hold:{},cats,frames:[publicFrame(cats)],start:performance.now(),t:0,lastBell:-1,notice:null};
    phase="play";vote=null;verdict=null;local=null;manual=false;target=null;cursor=null;keys.clear();replaySpeed=0;trace=true;lastAnnounce=null;
    voteButtons.forEach(btn=>btn.setAttribute("aria-pressed","false"));$("reveal").disabled=true;$("stop").disabled=false;$("external-result").value="";
    ["intro","voting","audience-wait","audience-tools","locked-votes","result","lab","replay-tools","bell-overlay"].forEach(id=>show(id,false));show("clockbox",true);document.querySelector(".mission").hidden=false;
    $("identity").replaceChildren(document.createTextNode("你的猫 "),Object.assign(document.createElement("strong"),{textContent:number(player)}));
    const rows=round.targets.map((s,i)=>{
      const li=document.createElement("li"),n=document.createElement("b"),name=document.createElement("span"),progress=document.createElement("span");
      n.textContent="0"+(i+1);name.textContent=s.name;progress.textContent="未盖章";li.append(n,name,progress);return li;
    });
    const exit=document.createElement("li");exit.id="leave-ring";exit.hidden=true;
    const n=document.createElement("b"),name=document.createElement("span"),progress=document.createElement("span");n.textContent="03";name.textContent="离开盖章圈";progress.textContent="回到街上 →";exit.append(n,name,progress);
    $("missions").replaceChildren(...rows,exit);
    label("潜入中 · 私人视角");sfx("start");canvas.focus({preventScroll:true});announce("第 "+number(player)+" 号是你；两个目标摊位已显示。");mainFrame(performance.now());
  }
  // Local exercise: score visible travel and stop timings for all six. No player/mission data is read.
  function localDetect(frames){
    const catAt=(i,t)=>frames[Math.min(frames.length-1,Math.max(0,Math.round(t*hz)))].cats[i];
    const out=Array.from({length:6},(_,i)=>{
      let score=0;const evidence=[];
      const record=(s,reason,w)=>{score+=w;evidence.push({second:Math.round(s*10)/10,reason,w})};
      for(const b of bellTimes){
        const delta=d(catAt(i,b+.08),catAt(i,b+.62));
        if(delta>11)record(b+.5,"钟声响起后，"+number(i)+" 号仍有可见位移。",7+Math.min(12,delta/4));
      }
      let longest=0,start=0,stopAt=.2,fastest=0,fastAt=.2;
      for(let f=1;f<frames.length;f++){
        const a=frames[f-1].cats[i],b=frames[f].cats[i];
        if(d(a,b)<.3){if(!start)start=f;const dur=(f-start)/hz;if(dur>longest){longest=dur;stopAt=(start+f)/2/hz}}
        else start=0;
      }
      for(let t=.35;t<goalTime-.35;t+=.12){
        const v=d(catAt(i,t-.2),catAt(i,t+.2));
        if(v>fastest){fastest=v;fastAt=t}
      }
      if(longest>2.7)record(stopAt,number(i)+" 号在这段时间里长时间停在一处。",Math.min(12,longest));
      if(fastest>43)record(fastAt,number(i)+" 号短时间走过的距离偏长。",1);
      if(!evidence.length)record(stopAt,number(i)+" 号在此处停顿；本地规则未找到强异常。",0);
      return {id:number(i),evidence:evidence.sort((a,b)=>b.w-a.w).slice(0,3).map(({second,reason})=>({second,reason})).sort((a,b)=>a.second-b.second),score};
    });
    return out.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))[0];
  }
  function renderWatch() {
    S.draw(ctx,sceneAt(round,watchAt),watchAt);
    $("audience-progress").value=watchAt;
    $("audience-time").textContent=watchAt.toFixed(2).padStart(5,"0")+"s";
  }
  function watchTick(ms){
    if(!watchPlaying||!["audience","vote"].includes(phase))return;
    const prev=watchAt;
    if(!document.hidden)watchAt=Math.min(goalTime,watchAt+clamp((ms-watchWall)/1000,0,.25)*watchRate);
    watchWall=ms;
    if(bellTimes.some(t=>prev<t&&watchAt>=t))sfx("bell");
    renderWatch();
    if(watchAt>=goalTime){
      watchPlaying=false;watchComplete=true;phase="vote";$("audience-toggle").textContent="↻ 重播盲片";
      $("audience-toggle").setAttribute("aria-pressed","false");
      label("盲看片结束 · 观众投票");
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
    phase="audience";$("stop").disabled=true;keys.clear();target=null;cursor=null;
    show("bell-overlay",false);show("clockbox",false);
    $("identity").textContent="";$("missions").replaceChildren();document.querySelector(".mission").hidden=true;
    label("观众盲看 · 仅公开画面");local=localDetect(round.frames);verdict={...local,source:"local"};
    for(const frame of round.frames){frame.cats.forEach(Object.freeze);Object.freeze(frame.cats);Object.freeze(frame)}
    Object.freeze(round.frames);
    round.clipId=B?.makeClipId?.()||null;
    $("clip-id").textContent=round.clipId||"无法生成";
    $("import-guide").textContent=round.clipId ? B.manualInstructions(round.clipId) : "当前浏览器无法生成盲片 ID。";
    watchAt=0;watchRate=1;watchComplete=false;$("audience-rate").textContent="1× 速度";$("audience-rate").setAttribute("aria-pressed","false");
    $("audience-ready").textContent="正在放映。画面和声音都只有夜市的公开线索。";
    show("audience-tools",true);show("audience-wait",true);renderWatch();focus($("audience-title"));startWatch();
  }
  function updateVerdict(){
    const r=round, matched=verdict.id===number(r.player), filled=r.stamps.size===r.targets.length, clear=filled&&r.escaped, caught=matched||vote===number(r.player);
    $("real-id").textContent=number(r.player);$("vote-id").textContent=vote||"未投票";
    $("suspect-id").textContent=verdict.id;
    $("detector-label").textContent=verdict.source==="local"?"本地规则 · 嫌疑编号":"外部导入 · 来源未验证";
    $("stamp-count").textContent=r.stamps.size+" / "+r.targets.length;
    $("outcome").textContent=clear&&!caught?"潜入成功！":!filled?"印章没集齐":!r.escaped?"还没离开盖章圈":"你被认出来了";
    let reason=filled?(r.escaped?"两枚印章已集齐，已回到街上。":"两枚印章已集齐，但未离开最后的盖章圈。"):"需要在两个指定摊位各连续停满 1 秒。";
    reason+=caught?"至少有一方猜中了你的编号。":"观众和侦探均未猜中你的编号。";
    if(verdict.source!=="local")reason+=" 当前显示外部导入的结果，无法验证来源。";
    $("outcome-explanation").textContent=reason;
    $("evidence").replaceChildren(...verdict.evidence.map(({second,reason})=>{
      const b=document.createElement("button"),t=document.createElement("time"),s=document.createElement("span");
      b.type="button";b.className="secondary";t.textContent="▶ "+second.toFixed(2)+"s";s.textContent=reason;b.append(t,s);
      b.addEventListener("click",()=>beginReplay(second));return b;
    }));
  }
  function reveal(){
    if(phase!=="vote"||!watchComplete||watchPlaying)return;
    const r=round;
    phase="locked";show("audience-tools",false);show("audience-wait",false);show("voting",false);show("locked-votes",true);
    label("猜测已锁定 · 即将揭晓");
    $("locked-summary").textContent="观众："+(vote||"未投票")+" · 本地规则："+verdict.id;
    focus($("locked-title"));
    setTimeout(()=>{
      if(round!==r||phase!=="locked")return;
      phase="result";show("locked-votes",false);show("result",true);show("lab",true);label("身份已揭晓 · 夜市档案");updateVerdict();focus($("outcome"));
    },750);
  }
  function drawReplay() {
    const t=replayAt, r=round, frame=sceneAt(r,t);
    S.draw(ctx,frame,t);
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
  function resetClip(){
    exportAbort?.abort();exportAbort=null;exportTask=null;
    if(clipURL)URL.revokeObjectURL(clipURL);clip=null;clipURL=null;
    $("blind-preview").removeAttribute("src");show("blind-preview",false);
    $("export-blind").disabled=false;$("export-blind").textContent="导出 18 秒盲片";labStatus("");
  }
  function labStatus(s,error=false){$("lab-status").textContent=s;$("lab-status").classList.toggle("error",error)}
  async function exportBlind(){
    if(!round||!B||!B.supported()){labStatus("当前浏览器不支持盲片录制。请用新版 Chrome / Edge 打开同一个页面。",true);return}
    if(clip){B.downloadClip(clip);return}
    if(exportTask)return;
    const r=round, ac=new AbortController();exportAbort=ac;
    $("export-blind").disabled=true;labStatus("正在离线重新绘制 18 秒盲片，请让网页保持在前台。");
    exportTask=B.exportClip({frames:r.frames,drawFrame:S.draw,duration:goalTime,width:W,height:H,signal:ac.signal,onProgress:p=>{if(round===r&&!ac.signal.aborted)$("export-blind").textContent="生成中 "+Math.round(p*100)+"%"}});
    try{
      const result=await exportTask;if(round!==r||ac.signal.aborted)return;clip=result;clipURL=URL.createObjectURL(result.blob);
      $("blind-preview").src=clipURL;show("blind-preview",true);B.downloadClip(result);
      $("export-blind").textContent="再次保存盲片";labStatus("已生成盲片。可下载后送外部 Astra；导入时须使用本局盲片 ID。");
    }catch(e){
      if(round!==r||ac.signal.aborted)return;
      $("export-blind").textContent="重新导出盲片";labStatus("盲片未生成：" + (e.message||String(e)).replace(/[。！？.!?]+$/u,"")+"。比赛结果没有改变。",true);
    }finally{if(round===r&&!ac.signal.aborted){exportTask=null;exportAbort=null;$("export-blind").disabled=false}}
  }
  async function copyPrompt(){
    if(!B||!round?.clipId){labStatus("标准提示模块没有加载。",true);return}
    const prompt=B.promptFor(round.clipId);
    try{await navigator.clipboard.writeText(prompt);labStatus("已复制标准提示。导入前另加本局 clip_id。");}
    catch{
      const a=document.createElement("textarea");a.value=prompt;a.setAttribute("aria-label","标准提示");$("lab-status").before(a);a.focus();a.select();
      try{if(document.execCommand("copy")){a.remove();labStatus("已复制标准提示。");return}}catch{}
      a.readOnly=true;labStatus("无法访问剪贴板，请手动复制已选中的提示。");
    }
  }
  function importResult(){
    if(!round||!B||!verdict)return;
    try{
      const next=B.parseResult($("external-result").value,round.clipId);
      verdict={...next,source:"import"};updateVerdict();if(phase==="replay")drawReplay();
      labStatus("已展示人工提供的外部结果；本站不验证是否来自 Astra。");
    }catch(e){labStatus("结果未导入：" + (e.message||String(e)).replace(/[。！？.!?]+$/u,"")+"。当前判断不变。",true)}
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
    vote=b.dataset.id;voteButtons.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));$("reveal").disabled=false;
  }));
  $("audience-toggle").addEventListener("click",()=>{
    if(!["audience","vote"].includes(phase))return;
    if(watchPlaying){watchPlaying=false;cancelAnimationFrame(loop);$("audience-toggle").textContent="▶ 继续盲看";$("audience-toggle").setAttribute("aria-pressed","false");return;}
    if(watchAt>=goalTime){watchAt=0;phase="audience";show("voting",false);show("audience-wait",true);label("观众盲看 · 仅公开画面");$("audience-ready").textContent="正在重播原盲片。";}
    audioReady();startWatch();
  });
  $("audience-rate").addEventListener("click",()=>{
    watchRate=watchRate===1?2:1;$("audience-rate").textContent=watchRate+"× 速度";$("audience-rate").setAttribute("aria-pressed",String(watchRate===2));
  });
  $("copy-clip-id").addEventListener("click",async()=>{
    if(!round?.clipId)return;
    try{await navigator.clipboard.writeText(round.clipId);labStatus("已复制本局盲片 ID。");}
    catch{const range=document.createRange();range.selectNodeContents($("clip-id"));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);labStatus("请手动复制已高亮的盲片 ID。");}
  });
  $("start").addEventListener("click",newRound);$("retry").addEventListener("click",()=>{newRound();canvas.scrollIntoView({block:"center",behavior:reduce?"instant":"smooth"});});
  $("stop").addEventListener("click",()=>{if(phase==="play"){stop();canvas.focus({preventScroll:true})}});
  $("reveal").addEventListener("click",reveal);$("skip-vote").addEventListener("click",()=>{vote=null;reveal()});
  $("sound").addEventListener("click",()=>{sound=!sound;if(sound)audioReady();$("sound").setAttribute("aria-pressed",String(sound));$("sound").textContent=sound?"♪ 声音开":"♪ 声音关";if(phase==="play")canvas.focus({preventScroll:true});});
  $("trace").addEventListener("click",()=>{trace=!trace;$("trace").setAttribute("aria-pressed",String(trace));$("trace").textContent=trace?"轨迹开":"轨迹关";drawReplay()});
  $("close-replay").addEventListener("click",()=>{stopReplay();phase="result";show("replay-tools",false);label("身份已揭晓 · 夜市档案");S.draw(ctx,sceneAt(round,goalTime),goalTime);focus($("outcome"))});
  $("scrub").addEventListener("input",e=>{stopReplay();replayAt=Number(e.target.value);drawReplay()});
  $("replay-play").addEventListener("click",()=>{
    if(replaySpeed){stopReplay();return}
    if(replayAt>=goalTime)replayAt=0;replaySpeed=.5;replayWall=performance.now();
    $("replay-play").setAttribute("aria-pressed","true");$("replay-play").textContent="Ⅱ 暂停";loop=requestAnimationFrame(replayFrame);
  });
  $("export-blind").addEventListener("click",exportBlind);$("copy-prompt").addEventListener("click",copyPrompt);$("import-result").addEventListener("click",importResult);
  if(testOrigin&&testParams.get("test")==="1")window.NightMarketTest=Object.freeze({snapshot:()=>round?({
    phase,t:round.t,player:round.player,positions:round.cats.map(({x,y})=>({x,y})),
    targets:round.targets.map(x=>({...x})),stamps:[...round.stamps],escaped:round.escaped,watchAt,watchComplete,clipId:round.clipId,local:local?structuredClone(local):null
  }):{phase}});
  renderLobby(0);
})();
