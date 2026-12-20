(() => {
  "use strict";
  const $=id=>document.getElementById(id), board=$("echoBoard"), c=board.getContext("2d");
  const levels=window.ECHO_LEVELS, LEN=36, STEP=250, delta={U:-15,D:15,L:-1,R:1,".":0};
  const amber="#ffce70", cyan="#5df3ea", pink="#ff87ad", violet="#c095ff";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const keys={ArrowLeft:"L",ArrowRight:"R",ArrowUp:"U",ArrowDown:"D",KeyA:"L",KeyD:"R",KeyW:"U",KeyS:"D"};
  let en=false,audio,sound=true,best={},level,grid,home,index=0,ghosts,path,route,held=[],pending;
  let phase,elapsed,rewindTime,flashUntil=0,trackUI=[],queuedCell=null,lastFrame=0,previous=0;
  const tr=(zh,english)=>en?english:zh;
  const put=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s;};
  const position=(trail,i)=>trail[Math.min(i,trail.length-1)];
  const cell=()=>path[path.length-1], beat=()=>path.length-1;
  const plate=p=>grid[p]==="a"||grid[p]==="b";
  const heldAt=(letter,i=beat(),live=cell())=>grid[live]===letter||ghosts.some(g=>grid[position(g,i)]===letter);
  const open=(p,i,live)=>grid[p]!=="#"&&(!"AB".includes(grid[p])||heldAt(grid[p].toLowerCase(),i,live));
  const hasStar=()=>[...ghosts,path].some(g=>g.includes(grid.indexOf("*")));
  const colors=[cyan,pink,amber];
  try{best=JSON.parse(localStorage.getItem("echo-stars-v1")||"{}")||{};}catch{}
  function tone(f,delay=0,duration=.13){
    if(!sound)return;
    try{
      audio??=new AudioContext();
      if(audio.state==="suspended")audio.resume();
      const o=audio.createOscillator(),v=audio.createGain(),at=audio.currentTime+delay;
      o.type="triangle";o.frequency.value=f;v.gain.setValueAtTime(.001,at);
      v.gain.exponentialRampToValueAtTime(.10,at+.008);v.gain.exponentialRampToValueAtTime(.001,at+duration);
      o.connect(v).connect(audio.destination);o.start(at);o.stop(at+duration);
    }catch{}
  }
  function notify(s){
    put("notice",s);$("notice").hidden=false;flashUntil=performance.now()+1400;
  }
  function beginRound(){
    phase="ready";queuedCell=null;path=[home];route=[];pending=null;elapsed=0;held=[];
    $("ending").hidden=true;$("notice").hidden=true;update();
  }
  function start(n){
    index=n;level=levels[n];grid=level.map.join("");home=grid.indexOf("S");ghosts=[];
    $("hint").hidden=true;$("helpEcho").setAttribute("aria-expanded","false");beginRound();menu();
  }
  // Search position AND time. A cat can wait at a gate for a future echo.
  function plan(goal){
    const seen=new Set(),queue=[{p:cell(),i:beat(),walk:[]}];
    for(let j=0;j<queue.length;j++){
      const {p,i,walk}=queue[j];
      if(p===goal)return walk;
      if(i===LEN)continue;
      for(const d of ["U","R","D","L","."]){
        const next=p+delta[d],k=(i+1)*135+next;
        if(seen.has(k)||(d!=="."&&!open(next,i,p)))continue;
        seen.add(k);queue.push({p:next,i:i+1,walk:walk.concat(d)});
      }
    }
    return null;
  }
  function awake(){
    if(phase==="ready"){
      phase="running";elapsed=0;previous=performance.now();tone(330);
    }
  }
  function choose(p){
    if(phase==="rewind"){queuedCell=p;pending=null;return;}
    if(!["ready","running"].includes(phase)||grid[p]==="#")return;
    const planned=plan(p);
    if(!planned){
      notify(tr("需要回声开门，或先重试这一轮","Leave an echo on a switch or retry"));tone(156);return;
    }
    route=planned;held=[];pending=null;awake();
  }
  function record(){
    if(!plate(cell())||phase!=="running"||ghosts.length>=2)return;
    phase="rewind";rewindTime=performance.now();held=[];pending=null;route=[];
    [784,587,440,294].forEach((f,i)=>tone(f,i*.07,.16));update();
  }
  function retry(){
    if(phase==="ready"&&ghosts.length)ghosts.pop();
    beginRound();tone(294);
  }
  function finish(won){
    phase=won?"won":"lost";held=[];route=[];
    if(won){
      best[index]=Math.max(best[index]||0,hasStar()?2:1);
      try{localStorage.setItem("echo-stars-v1",JSON.stringify(best));}catch{}
      [523,659,784,1047,1319].forEach((f,i)=>tone(f,.08*i,.45));
    }else [330,247,196].forEach((f,i)=>tone(f,.10*i,.30));
    update();menu();$("ending").hidden=false;
  }
  function tick(){
    const dir=pending||held.at(-1)||route.shift()||".";
    pending=null;
    const prev=cell(),dest=prev+delta[dir];
    path.push(dir!=="."&&open(dest,beat(),prev)?dest:prev);
    if(cell()!==prev){
      if(plate(cell())){tone(587);tone(880,.08);}
      else if(grid[cell()]==="*"){tone(987);tone(1319,.07);}
      else if(beat()%2===0)tone(126+beat()%6*8,0,.065);
    }
    for(const g of ghosts){
      const p=position(g,beat());
      if(plate(p)&&position(g,beat()-1)!==p)tone(740);
    }
    if(grid[cell()]==="X"){finish(true);return;}
    if(beat()>=LEN){
      if(plate(cell())&&ghosts.length<2)record();else finish(false);
      return;
    }
    update();
  }
  function menu(){
    put("language",en?"中文":"EN");put("partyLink",tr("夜市派对","Party · 中文"));
    put("audioToggle",sound?"♫":"× ♫");$("audioToggle").setAttribute("aria-label",tr("切换音效","Toggle sound"));
    $("audioToggle").setAttribute("aria-pressed",String(sound));
    put("keysEcho",tr("点击寻路   /   WASD 移动   /   空格 留下回声   /   Z 重试","Click to move   /   WASD   /   Space · Echo   /   Z · Retry"));
    put("levelName",en?level.en:level.name);put("levelNumber",String(index+1).padStart(2,"0"));
    put("restart",tr("重新开始","Restart"));put("helpEcho",tr("查看线索","Clue"));
    put("hint",en?level.hintEn:level.hint);
    $("stations").replaceChildren(...levels.map((l,i)=>{
      const b=document.createElement("button");
      b.textContent=best[i]===2?"★":best[i]?"✓":String(i+1).padStart(2,"0");
      b.setAttribute("aria-current",String(i===index));b.setAttribute("aria-label",en?l.en:l.name);
      if(best[i])b.className="finished";
      b.onclick=()=>{start(i);tone(392)};return b;
    }));
    if(phase==="won"||phase==="lost"){
      const win=phase==="won",stars=levels.filter((_,i)=>best[i]===2).length;
      put("award",win?(hasStar()?"★  STAR COLLECTED":"✦  ESCAPED"):"00:00");
      put("endTitle",win?tr("穿越成功","Loop complete"):tr("时间到了","Time’s up"));
      put("summary",win?tr("本轮用时 ","Time ")+(beat()*.25).toFixed(2)+"s  ·  "+tr("收集星星 ","Stars ")+stars+" / "+levels.length:tr("已保留前几轮的回声。","Your earlier echoes are safe."));
      put("nextLevel",!win?tr("重试本轮","Retry loop"):index===levels.length-1?tr("返回首关","First level"):tr("下一关 →","Next level →"));
      put("redo",tr("重玩本关","Restart level"));
    }
    update();
  }
  function update(){
    const n=ghosts.length,p=cell(),can=plate(p)&&n<2&&phase==="running";
    $("record").disabled=!can;
    put("record",phase==="rewind"?tr("时间倒流…","Rewinding…"):tr("留下回声  ↶","Record echo  ↶"));
    put("undo",phase==="ready"&&n?tr("撤回上轮","Undo echo"):tr("重试本轮","Retry loop"));
    put("roundName",tr("第 "+(n+1)+" 轮","LOOP 0"+(n+1))+" / 03");
    put("prize",hasStar()?"★":"☆");
    const target=["a","b"].find(k=>grid.includes(k)&&!ghosts.some(g=>grid[g.at(-1)]===k));
    const msg=can?tr("按空格或点「留下回声」，让过去的你替你踩住机关。","Press Space or Record echo. Your past self will hold the switch."):
      !target?tr("点击金色出口。回声会重走原路，替你开门。","Tap the gold exit. Your echoes retrace your steps and open the gates."):
      target==="a"?tr("点击青色 A 机关，或用方向键走过去。","Tap the cyan A switch or use the arrow keys to reach it."):
      tr("跟着第一道回声，穿过青门，踩住粉色 B 机关。","Follow your echo through the cyan gate to the pink B switch.");
    put("instruction",msg);board.setAttribute("aria-label",msg);
    trackUI.forEach(({bar,tick},i)=>{
      bar.style.setProperty("--lineColor",i<n?colors[i]:amber);
      bar.style.transform="scaleX("+(i<n?(ghosts[i].length-1)/LEN:i===n?(LEN-beat())/LEN:0)+")";
      tick.hidden=i>=n;tick.style.left=beat()/LEN*100+"%";
    });
  }
  for(let i=0;i<3;i++){
    const row=document.createElement("div"),bar=document.createElement("i"),tick=document.createElement("b");
    row.append(bar,tick);$("tracks").append(row);trackUI.push({bar,tick});
  }
  $("record").onclick=record;$("undo").onclick=retry;$("restart").onclick=$("redo").onclick=()=>start(index);
  $("nextLevel").onclick=()=>phase==="won"?start((index+1)%levels.length):retry();
  $("language").onclick=()=>{en=!en;document.documentElement.lang=en?"en":"zh-CN";menu()};
  $("audioToggle").onclick=()=>{sound=!sound;menu();tone(587)};
  $("helpEcho").onclick=()=>{
    $("hint").hidden=!$("hint").hidden;$("helpEcho").setAttribute("aria-expanded",String(!$("hint").hidden));
  };
  board.addEventListener("pointerdown",e=>{
    const b=board.getBoundingClientRect(),x=Math.floor(((e.clientX-b.left)*720/b.width-30)/44),y=Math.floor(((e.clientY-b.top)*552/b.height-136)/44);
    if(x>=0&&x<15&&y>=0&&y<9)choose(y*15+x);
  });
  document.addEventListener("keydown",e=>{
    if($("echo").hidden||e.metaKey||e.altKey||e.ctrlKey)return;
    const d=keys[e.code];
    if(!d&&!["Space","KeyR","KeyZ"].includes(e.code))return;
    e.preventDefault();if(e.repeat)return;
    if(e.code==="KeyR")return start(index);
    if(e.code==="KeyZ")return retry();
    if(e.code==="Space")return record();
    if(phase==="won"||phase==="lost")return;
    route=[];queuedCell=null;pending=d;held.push(d);awake();
  });
  document.addEventListener("keyup",e=>{held=held.filter(d=>d!==keys[e.code])});
  window.addEventListener("blur",()=>{held=[];pending=null;previous=0});
  document.addEventListener("visibilitychange",()=>{previous=0});
  const xy=p=>[52+p%15*44,158+Math.floor(p/15)*44];
  const block=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)};
  function label(s,x,y,k,size=16){
    c.fillStyle=k;c.font="900 "+size+"px ui-monospace,monospace";
    c.textAlign="center";c.textBaseline="middle";c.fillText(s,x,y);
  }
  function halo(x,y,k,r){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k+"72");g.addColorStop(1,k+"00");
    block(x-r,y-r,r*2,r*2,g);
  }
  function lamp(x,y,t){
    block(x-1,y-15,2,14,"#1c142a");halo(x,y,"#ff853f",24);
    block(x-5,y-8,10,18,"#733044");block(x-7,y-6,14,13,"#f77041");
    block(x-5,y-6,10,13,"#ffab48");block(x-2,y-6,4,13,"#ffe496");
    block(x-4,y-10,8,3,"#593452");block(x-1+Math.sin(t),y+10,2,6,"#f69156");
  }
  function base(t){
    block(0,0,720,552,"#100e23");paintKL(c,t);
    for(let x=2;x<720;x+=12)block(x,140,8,395,"#1f1734");
    for(let i=0;i<9;i++)for(const x of [14,706]){
      block(x-3,127+i*44,6,49,"#553052");
      if(i%2===0)lamp(x,151+i*44,t+i);
    }
    for(let p=0;p<135;p++){
      const [x,y]=xy(p),j=Math.floor(p/15),i=p%15;
      if(grid[p]!=="#"){
        block(x-22,y-22,44,44,"#28203e");
        block(x-21,y-21,42,42,(i+j)%2?"#40365c":"#473b63");
        block(x-20,y-21,40,2,"#5a4973");
        block(x-19,y+18,38,2,"#342d51");
        block(x-13+(p*13)%20,y-8+(p*5)%14,8,2,"#514269");
        if(grid[p-15]==="#")block(x-22,y-22,44,8,"#1614316b");
        if(grid[p-1]==="#")block(x-22,y-22,5,44,"#17142c49");
      }else{
        // Sloped blue tiles end in a row of glowing shop windows.
        const edge=grid[p+15]!=="#";
        block(x-22,y-22,44,44,"#16162c");
        block(x-22,y-21,44,edge?21:42,"#212444");
        for(let k=0;k<4;k++){
          const u=x-21+k*11;
          block(u,y-20,8,edge?18:40,"#2b3057");
          block(u,y-20,2,edge?17:39,"#38426a");
          block(u+2,y-19,5,2,"#46517a");
        }
        if(edge){
          block(x-22,y-1,44,3,"#805577");
          block(x-22,y+3,44,3,"#110f22");
          for(let k=0;k<3;k++){
            const u=x-18+k*13,lit=(p*7+k*13)%11<4;
            block(u,y+8,9,10,lit?"#af5266":"#443353");
            block(u+1,y+8,7,7,lit?"#ffb770":"#65405c");
            block(u+4,y+8,1,10,"#452646");block(u,y+11,9,1,"#452646");
          }
        }
        if((j===0||j===8)&&i%4===1)lamp(x,y+4,t);
        if(i===0||i===14)block(x+(i?19:-22),y-22,3,44,"#835576");
      }
    }
  }
  function fixture(ch,p,t,i){
    const [x,y]=xy(p),k=ch.toLowerCase()==="a"?cyan:pink;
    const pulse=Math.round(2*Math.sin(t*4));
    if(plate(p)){
      const on=heldAt(ch,i,position(path,i));
      halo(x,y,k,on?42:28+pulse);
      block(x-17,y-14,34,31,"#1d1738");block(x-16,y-14,32,28,k);
      block(x-13,y-11,26,22,on?k:"#20253f");label(ch.toUpperCase(),x,y+1,on?"#261c38":k,19);
      if(!on)for(const sign of [-1,1])block(x+sign*19-1,y-4,2,9,k);
    }else if(ch==="A"||ch==="B"){
      const on=heldAt(ch.toLowerCase(),i,position(path,i));
      const horizontal=grid[p-1]==="#";
      c.save();c.translate(x,y);if(!horizontal)c.rotate(Math.PI/2);
      for(const sign of [-1,1]){
        block(sign*19-3,-20,6,40,"#18132b");block(sign*19-2,-15,4,30,k);
      }
      if(!on){
        for(let n=-1;n<=1;n++){block(-17,n*10-2,34,4,k+"66");block(-17,n*10,34,1,k)}
      }else for(let j=-12;j<=12;j+=8)block(j,0,4,2,k);
      c.restore();
      if(!on){block(x-8,y-9,16,18,"#16172b");label(ch,x,y+1,k,14)}
    }else if(ch==="X"){
      halo(x,y,amber,38+pulse);
      block(x-17,y-19,34,37,"#30203e");block(x-15,y-17,30,33,"#f28c53");block(x-12,y-16,24,30,"#ffda81");
      block(x-9,y-12,18,26,"#754267");block(x-6,y-9,12,23,"#2f2146");
      block(x-18,y+15,36,3,amber);label("➜",x+pulse,y+2,"#fff4cb");
    }else if(ch==="*"&&!hasStar()){
      halo(x,y,amber,24);label("★",x,y+pulse,amber,26);
    }else if(ch==="S"){
      block(x-12,y+11,24,2,"#aca0db");block(x-6,y+15,12,2,"#aca0db");
    }
  }
  function trail(a,k){
    c.save();c.beginPath();a.forEach((p,i)=>{const [x,y]=xy(p);if(i)c.lineTo(x,y+7);else c.moveTo(x,y+7)});
    c.lineWidth=3;c.setLineDash([4,6]);c.strokeStyle=k+"94";c.stroke();c.restore();
  }
  function actor(a,step,t,id){
    const n=Math.min(a.length-1,step),j=Math.floor(n),u=n-j;
    const [x,y]=xy(a[j]),[x2,y2]=xy(position(a,j+1));
    const px=Math.round(x+(x2-x)*u),py=Math.round(y+(y2-y)*u);
    const echo=id>=0,k=echo?colors[id]:amber;
    halo(px,py,k,26);block(px-11,py+13,22,3,k);
    c.save();
    if(echo){c.globalAlpha=.72;c.filter=id?"hue-rotate(283deg) saturate(1.7)":"hue-rotate(151deg) saturate(1.6)"}
    NightMarketScene.cat(c,{x:px,y:py+10,moving:u>.01&&(x!==x2||y!==y2),face:x2<x?-1:1},id+2,t);
    c.restore();
    if(!echo)for(let l=0;l<4;l++)block(px-5+l,py-32+l,11-l*2,1,k);
    else {block(px+9,py-23,12,14,k);label(id+1,px+15,py-15,"#16152b",11)}
  }
  function draw(ms){
    requestAnimationFrame(draw);
    if($("echo").hidden||document.hidden){previous=0;return}
    if(ms-lastFrame<30)return;
    lastFrame=ms;
    const dt=previous?Math.min(150,Math.max(0,ms-previous)):0;previous=ms;
    if(ms>flashUntil)$("notice").hidden=true;
    if(phase==="running"){
      elapsed+=dt;
      while(phase==="running"&&elapsed>=STEP){elapsed-=STEP;tick()}
    }
    const f=phase==="rewind"?Math.max(0,1-(ms-rewindTime)/(reduced?60:450)):0;
    if(phase==="rewind"&&!f){
      const buffer=pending,click=queuedCell,down=held;ghosts.push(path);beginRound();pending=buffer;held=down;
      if(click!==null)choose(click);
      if(buffer)awake();
    }
    const t=reduced?0:ms/1000,step=phase==="rewind"?beat()*f:phase==="running"?Math.max(0,beat()-1+Math.min(1,elapsed/135)):beat();
    const i=Math.round(step);
    put("ticks",Math.max(0,(LEN-beat())*.25-(phase==="running"?elapsed/1000:0)).toFixed(2));
    base(t);
    for(let j=0;j<grid.length;j++)if(!"#.".includes(grid[j]))fixture(grid[j],j,t,i);
    ghosts.forEach((g,j)=>trail(g,colors[j]));
    if(route.length){
      const future=[cell()];for(const d of route)future.push(future.at(-1)+delta[d]);
      trail(future,amber);
    }
    ghosts.forEach((g,j)=>actor(g,step,t,j));
    if(f>0){
      c.save();c.globalAlpha=.28;
      for(let j=1;j<5;j++)actor(path,Math.min(beat(),step+j*.45),t,-1);
      c.restore();block(0,0,720,552,"#37ccff2d");
    }
    actor(path,step,t,-1);
    if(phase==="won"&&!reduced){
      for(let j=0;j<68;j++)block((j*113+t*30)%720,(j*37+t*70)%552,3,7,colors[j%3]);
    }
  }
  start(0);requestAnimationFrame(draw);
})();
