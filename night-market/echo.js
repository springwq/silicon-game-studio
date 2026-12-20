(() => {
  "use strict";
  const $=id=>document.getElementById(id), board=$("echoBoard"), c=board.getContext("2d");
  const levels=window.ECHO_LEVELS, LEN=36, STEP=250, delta={U:-15,D:15,L:-1,R:1,".":0};
  const amber="#ffc45e", cyan="#4ff2e4", pink="#ff76a8";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const keys={ArrowLeft:"L",ArrowRight:"R",ArrowUp:"U",ArrowDown:"D",KeyA:"L",KeyD:"R",KeyW:"U",KeyS:"D"};
  let en=false,audio,sound=true,best={},level,grid,home,index=0,ghosts,path,route,held=[],pending;
  let endedAt=0,goal=-1,hover=-1;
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
    $("hint").hidden=true;$("helpEcho").setAttribute("aria-expanded","false");bakeLevel();beginRound();menu();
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
    route=planned;held=[];pending=null;fx.ring(p,amber,20);awake();
  }
  function record(){
    if(!plate(cell())||phase!=="running"||ghosts.length>=2)return;
    phase="rewind";rewindTime=performance.now();held=[];pending=null;route=[];
    fx.ring(cell(),colors[ghosts.length],420);fx.burst(cell(),colors[ghosts.length],26);
    [784,587,440,294].forEach((f,i)=>tone(f,i*.07,.16));update();
  }
  function retry(){
    if(phase==="ready"&&ghosts.length)ghosts.pop();
    beginRound();tone(294);
  }
  function finish(won){
    phase=won?"won":"lost";held=[];route=[];endedAt=performance.now();
    if(won){fx.burst(cell(),amber,34);fx.ring(cell(),amber,300);}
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
      fx.dust(prev);
      if(plate(cell())){fx.ring(cell(),grid[cell()]==="a"?cyan:pink,70);tone(587);tone(880,.08);}
      else if(grid[cell()]==="*"){fx.burst(cell(),amber,30);fx.ring(cell(),amber,90);tone(987);tone(1319,.07);}
      else if(beat()%2===0)tone(126+beat()%6*8,0,.065);
    }
    for(const g of ghosts){
      const p=position(g,beat());
      if(plate(p)&&position(g,beat()-1)!==p){tone(740);fx.ring(p,grid[p]==="a"?cyan:pink,110);}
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
    $("keysEcho").replaceChildren(...[["WASD",tr("移动","Move")],[tr("空格","Space"),tr("回声","Echo")],["Z",tr("重试","Retry")],["R",tr("重来","Restart")]].flatMap(([k,s])=>{
      const cap=document.createElement("kbd");cap.textContent=k;return [cap,s];
    }));
    put("levelName",en?level.en:level.name);put("levelNumber",String(index+1).padStart(2,"0"));
    put("restart",tr("重新开始","Restart"));put("helpEcho",tr("线索","Clue"));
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
      put("redo",tr("重玩本关","Restart level"));typeset("endTitle",en?18:22);
    }
    typeset("levelName",en?17:22);update();
  }
  function update(){
    const n=ghosts.length,p=cell(),can=plate(p)&&n<2&&phase==="running";
    $("record").disabled=!can;
    put("record",phase==="rewind"?tr("时间倒流","Rewinding"):tr("留下回声","Record echo"));
    put("undo",phase==="ready"&&n?tr("撤回上轮","Undo echo"):tr("重试本轮","Retry loop"));
    put("roundName",tr("第 "+(n+1)+" 轮","LOOP 0"+(n+1))+" / 03");
    put("prize",hasStar()?"★":"☆");
    const target=["a","b"].find(k=>grid.includes(k)&&!ghosts.some(g=>grid[g.at(-1)]===k));
    const msg=phase==="rewind"?tr("九秒，从头来过。","Nine seconds, all over again."):can?tr("就是这里。点「留下回声」或按空格。","Right here. Tap Record echo or press Space."):
      !target?tr("门会为你打开。去金色出口。","The gates will open for you. Reach the gold exit."):
      target==="a"?tr("踩上青色机关 A。","Step on the cyan switch, A."):
      tr("跟着回声过青门，踩上粉色机关 B。","Follow your echo through the cyan gate to the pink switch, B.");
    goal=phase==="won"||phase==="rewind"||can?-1:grid.indexOf(target||"X");
    const root=$("echo");root.dataset.phase=phase;root.dataset.loop=n+1;root.dataset.can=can;
    put("instruction",msg);board.setAttribute("aria-label",msg);
    trackUI.forEach(({row,bar,hold},i)=>{
      const len=i<n?(ghosts[i].length-1)/LEN:i===n?beat()/LEN:0;
      row.className=i<n?"past":i===n?"now":"empty";
      row.style.setProperty("--lineColor",i<n?colors[i]:amber);
      bar.style.transform="scaleX("+len+")";
      hold.hidden=i>=n;hold.style.left=len*100+"%";
      hold.textContent=i<n?grid[ghosts[i].at(-1)].toUpperCase():"";
    });
  }
  for(let i=0;i<3;i++){
    const row=document.createElement("div"),bar=document.createElement("i"),hold=document.createElement("b");
    row.append(bar,hold);$("tracks").append(row);trackUI.push({row,bar,hold});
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
  const under=e=>{
    const b=board.getBoundingClientRect(),x=Math.floor(((e.clientX-b.left)*720/b.width-30)/44),y=Math.floor(((e.clientY-b.top)*552/b.height-136)/44);
    return x>=0&&x<15&&y>=0&&y<9&&grid[y*15+x]!=="#"?y*15+x:-1;
  };
  board.addEventListener("pointermove",e=>{hover=e.pointerType==="touch"?-1:under(e);board.style.cursor=hover<0?"default":"pointer";});
  board.addEventListener("pointerleave",()=>{hover=-1;});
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
  /* ------------------------------------------------------------------ *
   *  Presentation. One city of rooftops, painted in board coordinates,   *
   *  runs past the board to every edge of the window.                    *
   * ------------------------------------------------------------------ */
  const TAU=Math.PI*2,F=Math.floor;
  const xy=p=>[52+p%15*44,158+F(p/15)*44];
  const hash=(a,b=0)=>{let v=Math.imul(a*73+b*179+374761393,668265263);v=Math.imul(v^(v>>>13),1274126177);return((v^(v>>>16))>>>0)/4294967296;};
  const layer=(w,h)=>{const s=document.createElement("canvas");s.width=w;s.height=h;return s;};
  const rect=(g,x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),w,h);};
  const block=(x,y,w,h,k)=>rect(c,x,y,w,h,k);

  // Each level has its own weather, stone and roof colours.
  const brick=["#57304a","#96505c","#c97c6f","#e8a583"],slate=["#2c3263","#4a5596","#7280c2","#a0addf"],
    jade=["#21485d","#36788a","#62aaac","#9bd4c4"],plum=["#482a5c","#744a8c","#a271b4","#cf9ed0"];
  const themes=[
    {amb:"#6c6296",floor:["#a98498","#b48d9c"],joint:"#75586f",lip:"#d1a8aa",roofs:[brick,plum,brick,slate],fx:"ember",tint:null},
    {amb:"#4f6a9b",floor:["#7192a6","#7a9cae"],joint:"#4a6a83",lip:"#a4c6cb",roofs:[jade,slate,jade,plum],fx:"rain",tint:"#1c4a8a50"},
    {amb:"#736f9c",floor:["#9189a8","#9b93b1"],joint:"#675f80",lip:"#bfb6cd",roofs:[slate,plum,slate,brick],fx:"fog",tint:"#6a62a03c"},
    {amb:"#5b4f9c",floor:["#8577ba","#9080c4"],joint:"#5b4d8d",lip:"#b7a5e4",roofs:[plum,slate,plum,jade],fx:"star",tint:"#3a1c8a48"}
  ];
  let theme=themes[0];

  // Two-pixel-stroke lettering, shared by the logo, the clock and the gates.
  const glyphs={
    M:"XX....XX/XXX..XXX/XXXXXXXX/XX.XX.XX/XX.XX.XX/XX....XX/XX....XX/XX....XX/XX....XX",
    I:"XX/XX/XX/XX/XX/XX/XX/XX/XX",
    D:"XXXXX../XXXXXX./XX..XXX/XX...XX/XX...XX/XX...XX/XX..XXX/XXXXXX./XXXXX..",
    N:"XX...XX/XXX..XX/XXXX.XX/XXXXXXX/XX.XXXX/XX..XXX/XX...XX/XX...XX/XX...XX",
    G:".XXXXX./XXXXXXX/XX...XX/XX...../XX.XXXX/XX.XXXX/XX...XX/XXXXXXX/.XXXXX.",
    H:"XX...XX/XX...XX/XX...XX/XXXXXXX/XXXXXXX/XX...XX/XX...XX/XX...XX/XX...XX",
    T:"XXXXXX/XXXXXX/..XX../..XX../..XX../..XX../..XX../..XX../..XX..",
    E:"XXXXXX/XXXXXX/XX..../XXXXX./XXXXX./XX..../XX..../XXXXXX/XXXXXX",
    C:".XXXXX./XXXXXXX/XX...XX/XX...../XX...../XX...../XX...XX/XXXXXXX/.XXXXX.",
    O:".XXXXX./XXXXXXX/XX...XX/XX...XX/XX...XX/XX...XX/XX...XX/XXXXXXX/.XXXXX.",
    A:".XXXXX./XXXXXXX/XX...XX/XX...XX/XXXXXXX/XXXXXXX/XX...XX/XX...XX/XX...XX",
    B:"XXXXXX./XXXXXXX/XX...XX/XXXXXX./XXXXXXX/XX...XX/XX...XX/XXXXXXX/XXXXXX.",
    0:".XXXX./XXXXXX/XX..XX/XX..XX/XX..XX/XX..XX/XX..XX/XXXXXX/.XXXX.",
    1:"..XX../.XXX../XXXX../..XX../..XX../..XX../..XX../XXXXXX/XXXXXX",
    2:".XXXX./XXXXXX/XX..XX/....XX/..XXXX/.XXXX./XXX.../XXXXXX/XXXXXX",
    3:"XXXXX./XXXXXX/....XX/..XXXX/..XXXX/....XX/....XX/XXXXXX/XXXXX.",
    4:"XX..XX/XX..XX/XX..XX/XX..XX/XXXXXX/XXXXXX/....XX/....XX/....XX",
    5:"XXXXXX/XXXXXX/XX..../XXXXX./XXXXXX/....XX/....XX/XXXXXX/XXXXX.",
    6:".XXXX./XXXXX./XX..../XXXXX./XXXXXX/XX..XX/XX..XX/XXXXXX/.XXXX.",
    7:"XXXXXX/XXXXXX/....XX/....XX/...XX./...XX./..XX../..XX../..XX..",
    8:".XXXX./XXXXXX/XX..XX/.XXXX./XXXXXX/XX..XX/XX..XX/XXXXXX/.XXXX.",
    9:".XXXX./XXXXXX/XX..XX/XX..XX/XXXXXX/.XXXXX/....XX/.XXXXX/.XXXX.",
    ".":"../../../../../../../XX/XX"
  };
  function letters(g,s,x,y,k,u=1){
    for(const ch of s){
      const rows=(glyphs[ch]||"").split("/");
      rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==="X")rect(g,x+i*u,y+j*u,u,u,k);}));
      x+=(rows[0].length+1)*u;
    }
    return x;
  }

  // System type, rasterised small and enlarged: pixel lettering in any language.
  function typeset(id,size){
    const el=$(id),s=el.textContent;
    if(!s)return;
    const probe=layer(1,1).getContext("2d"),z=Number(getComputedStyle(el).getPropertyValue("--z"))||2;
    const heading=el.closest(".levelHeading"),room=heading?heading.clientWidth-(innerWidth<=800?76:0):board.clientWidth*.9;
    let font;
    const measure=()=>{font="800 "+size+'px "PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif';probe.font=font;return Math.ceil(probe.measureText(s).width)+4;};
    let w=measure();while(room>0&&w*z>room&&size>10){size--;w=measure();} // keep whole pixels, shrink the type
    const h=Math.ceil(size*1.36),sheet=layer(w,h),g=sheet.getContext("2d");
    g.font=font;g.textBaseline="middle";g.fillStyle="#fff";g.fillText(s,1,h/2+1);
    const data=g.getImageData(0,0,w,h);
    for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>118?255:0;
    g.putImageData(data,0,0);
    el.style.setProperty("--w",w);el.style.setProperty("--h",h);
    el.style.setProperty("--type","url("+sheet.toDataURL()+")");
  }

  /* ---- city painter ---- */
  const inside=(i,j)=>i>=0&&i<15&&j>=0&&j<9;
  const wall=(i,j)=>{
    if(inside(i,j))return grid[j*15+i]==="#";
    if(i>=-2&&i<=16&&j<=10)return true;
    return !((j+40)%5===1||(i+70)%9===2&&hash(i,F(j/5))>.35);
  };
  const signs=["KOPI","ROTI","茶","SATAY","面","TEH","糖","粥","MAMAK","串"];
  function roof(g,x,y,i,j){
    const bj=F((j+40)/2),bi=F((i+60+bj*2)/3),[dark,base,light,hi]=theme.roofs[F(hash(bi,bj)*4)];
    const edgeU=!wall(i,j-1),edgeL=!wall(i-1,j),edgeR=!wall(i+1,j),seamL=F((i+59+bj*2)/3)!==bi,seamU=F((j+39)/2)!==bj;
    rect(g,x,y,44,44,base);
    for(let k=0;k<4;k++){
      const u=x+k*11;
      rect(g,u,y,2,44,dark);rect(g,u+2,y,3,44,light);rect(g,u+9,y,2,44,dark+"88");
      for(let v=0;v<4;v++){
        const q=y+v*11+(k%2?5:0);
        rect(g,u+2,q,7,2,dark+"b0");rect(g,u+3,q+2,4,1,hi+"a0");
        if(hash(i*7+k,j*5+v)>.86)rect(g,u+2,q+3,7,6,dark+"66");
      }
    }
    if(seamU){rect(g,x,y,44,3,dark);rect(g,x,y+3,44,3,hi);rect(g,x,y+6,44,2,dark);}
    if(seamL){rect(g,x,y,2,44,"#15122c");rect(g,x+2,y,4,44,light);rect(g,x+2,y,1,44,hi);}
    if(edgeU){rect(g,x,y,44,6,light);rect(g,x,y,44,2,hi);rect(g,x,y+6,44,3,dark);}
    if(edgeL){rect(g,x,y,5,44,light);rect(g,x,y,2,44,hi);rect(g,x+5,y,2,44,dark);}
    if(edgeR){rect(g,x+38,y,6,44,light);rect(g,x+42,y,2,44,dark);}
    const kind=hash(i*3+11,j*7+5);
    if(edgeU||edgeL||edgeR||seamL||kind<.52)return;
    if(kind<.64){ // air conditioner
      rect(g,x+9,y+13,26,21,"#16132c88");rect(g,x+8,y+9,26,20,"#39415f");rect(g,x+9,y+10,24,15,"#aeb9cf");rect(g,x+9,y+10,24,2,"#e6edf2");
      rect(g,x+12,y+13,12,10,"#4c5878");rect(g,x+14,y+15,8,6,"#2c3555");rect(g,x+17,y+13,2,10,"#8f9cb9");rect(g,x+12,y+17,12,2,"#8f9cb9");
      for(let q=0;q<3;q++)rect(g,x+27,y+14+q*3,4,1,"#5e6b8a");
    }else if(kind<.75){ // the blue water tanks of every KL roof
      rect(g,x+11,y+33,24,5,"#14122a88");rect(g,x+12,y+8,20,26,"#22497f");rect(g,x+13,y+9,18,24,"#3f7fc0");rect(g,x+15,y+9,4,24,"#86c1e6");
      rect(g,x+13,y+6,18,4,"#70aede");rect(g,x+19,y+3,6,4,"#2c5f9c");for(let q=0;q<3;q++)rect(g,x+13,y+15+q*6,18,1,"#295d99");
    }else if(kind<.87){ // lit skylight
      rect(g,x+9,y+10,26,22,"#1c1733");rect(g,x+11,y+12,22,18,"#ffb45e");rect(g,x+11,y+12,22,5,"#ffe3a0");
      rect(g,x+21,y+12,2,18,"#6b3a4c");rect(g,x+11,y+20,22,2,"#6b3a4c");
      return [x+22,y+21,44,"#ff9a4a",.62];
    }else if(kind<.95){ // potted herbs
      for(let q=0;q<3;q++){
        rect(g,x+8+q*10,y+23,8,7,"#a4553f");rect(g,x+8+q*10,y+23,8,2,"#e08c62");
        rect(g,x+7+q*10,y+14,10,9,"#2b6b58");rect(g,x+9+q*10,y+11,5,10,"#59a873");rect(g,x+10+q*10,y+12,2,3,"#a5df8d");
      }
    }else{ // somebody else's cat, asleep
      rect(g,x+9,y+27,27,4,"#17132c88");rect(g,x+10,y+17,24,11,"#1b1730");rect(g,x+13,y+14,18,4,"#1b1730");rect(g,x+25,y+11,3,5,"#1b1730");rect(g,x+31,y+11,3,5,"#1b1730");
      rect(g,x+13,y+16,15,3,"#453c66");rect(g,x+27,y+20,3,1,"#e8cf8a");rect(g,x+31,y+20,2,1,"#e8cf8a");rect(g,x+8,y+25,9,3,"#1b1730");
    }
  }
  function shop(g,x,y,i,j){
    const n=hash(i+31,j*3),[dark,base,light,hi]=theme.roofs[F(hash(F((i+60+F((j+40)/2)*2)/3),F((j+40)/2))*4)];
    const cloth=[["#e8574f","#ffe9c4"],["#2fa39a","#f6f0cf"],["#f0a13e","#fff0c9"],["#a75fc0","#f7dff0"]][F(hash(i,j+90)*4)];
    rect(g,x,y,44,14,base);for(let k=0;k<4;k++){rect(g,x+k*11,y,2,12,dark);rect(g,x+k*11+2,y,3,11,light);}
    rect(g,x,y+10,44,2,hi);rect(g,x,y+12,44,3,dark);
    rect(g,x,y+15,44,29,"#2a1a35");
    if(n<.2){ // shutter down for the night
      rect(g,x+3,y+18,38,23,"#6a6285");for(let q=0;q<7;q++)rect(g,x+3,y+19+q*3,38,1,"#4b4567");
      rect(g,x+8,y+25,12,8,"#e8d9a9");rect(g,x+10,y+27,8,1,"#8a5a58");rect(g,x+10,y+30,6,1,"#8a5a58");rect(g,x+3,y+39,38,2,"#39324f");
      return null;
    }
    rect(g,x+2,y+24,40,17,"#ff9b4a");rect(g,x+2,y+27,40,9,"#ffc96f");rect(g,x+8,y+27,28,6,"#fff0b5");
    for(let q=0;q<5;q++){ // shelves and customers
      const a=x+4+q*8,h=3+F(hash(i*9+q,j)*5);
      rect(g,a,y+37-h,5,h+1,["#8c3a45","#356b6b","#6b3c74","#b3543f"][F(hash(q,i+j*4)*4)]);rect(g,a+1,y+37-h,2,1,"#ffe9b0");
    }
    rect(g,x+2,y+37,40,5,"#6d3645");rect(g,x+2,y+37,40,1,"#ffcf86");
    for(const q of [0,42])rect(g,x+q,y+15,2,29,"#4a2a44");
    for(let q=0;q<6;q++){
      const a=x+1+q*7,k=cloth[q%2];
      rect(g,a,y+15,7,9,k);rect(g,a,y+15,7,2,"#ffffff55");rect(g,a+1,y+24,5,2,k);rect(g,a,y+22,7,1,"#2a1a3544");
    }
    if(n>.5){
      const s=signs[(((i*3+j*5)%10)+10)%10],w=s.length*(s.length>1?6:13)+6;
      rect(g,x+22-w/2,y+2,w,14,"#1b1430");rect(g,x+23-w/2,y+3,w-2,12,"#3a1f3f");
      g.font="900 "+(s.length>1?9:11)+'px ui-monospace,Menlo,Consolas,"PingFang SC","Microsoft YaHei",monospace';
      g.textAlign="center";g.textBaseline="middle";g.fillStyle=n>.75?"#7ffaf0":"#ffd97e";g.fillText(s,x+22,y+10);
    }
    return [x+22,y+44,86,["#ff9d4d","#ffb35c","#ff8757"][F(n*3)],.95];
  }
  function street(g,x,y,i,j){
    const [a,b]=theme.floor;
    rect(g,x,y,44,44,theme.joint);
    for(let r=0;r<4;r++)for(let q=-1;q<3;q++){
      const u=x+q*22+(r%2?11:0),l=Math.max(x,u),w=Math.min(x+44,u+21)-l;
      if(w<=0)continue;
      const n=hash(i*13+q+(r%2?0:5),j*17+r);
      rect(g,l,y+r*11,w,10,n>.5?a:b);rect(g,l,y+r*11,w,1,theme.lip);
      if(n>.78)rect(g,l+3,y+r*11+3,Math.min(w,6),2,theme.joint+"77");
      if(n<.1)rect(g,l,y+r*11+1,w,9,theme.joint+"55");
    }
    rect(g,x,y,44,1,"#1c153055");rect(g,x,y,1,44,"#1c153055");
    if(wall(i,j-1)){rect(g,x,y,44,6,"#150f2a8c");rect(g,x,y+6,44,5,"#150f2a44");}
    if(wall(i-1,j)){rect(g,x,y,5,44,"#150f2a77");rect(g,x+5,y,4,44,"#150f2a33");}
    if(wall(i+1,j))rect(g,x+41,y,3,44,"#150f2a55");
    if(wall(i,j+1))rect(g,x,y+41,44,3,"#150f2a44");
  }
  function quarter(g,i,j,lights){
    const x=30+i*44,y=136+j*44;
    if(!wall(i,j)){street(g,x,y,i,j);return;}
    const l=wall(i,j+1)?roof(g,x,y,i,j):shop(g,x,y,i,j);
    if(l)lights.push(l);
  }
  function glow(g,x,y,r,k,a=1){
    const q=g.createRadialGradient(x,y,0,x,y,r);
    q.addColorStop(0,k);q.addColorStop(.35,k+"88");q.addColorStop(1,k+"00");
    g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1;
  }

  /* ---- the board, baked per level ---- */
  const ground=layer(720,552),shade=layer(180,138),dusk=layer(180,138),sky=layer(720,140),ghostly=layer(72,64);
  const puddles=[],lanterns=[],cables={};
  let skyAt=-1e9;
  function route2(from,to){ // conduit from a switch to its gate, along the street
    const back=new Map([[from,-1]]),q=[from];
    for(const p of q){
      if(p===to)break;
      for(const d of [1,15,-1,-15])if(grid[p+d]!=="#"&&!back.has(p+d)){back.set(p+d,p);q.push(p+d);}
    }
    const way=[];for(let p=to;p>=0;p=back.get(p))way.unshift(p);
    return way;
  }
  function bakeLevel(){
    theme=themes[index%themes.length];
    const g=ground.getContext("2d"),lights=[];
    rect(g,0,0,720,552,"#0d0b1f");
    for(let j=0;j<10;j++)for(let i=-1;i<16;i++)quarter(g,i,j,lights);
    const s=shade.getContext("2d");
    s.globalCompositeOperation="source-over";rect(s,0,0,180,138,theme.amb);s.globalCompositeOperation="lighter";
    for(const [x,y,r,k,a] of lights)glow(s,x/4,y/4,r/4,k,a);
    puddles.length=0;lanterns.length=0;
    for(let p=0;p<135;p++){
      const i=p%15,j=F(p/15);
      if(grid[p]==="."&&hash(p,index+3)>(theme.fx==="rain"?.62:.84))puddles.push([p,hash(p,9)]);
      if(grid[p]==="#"&&j<8&&grid[p+15]!=="#"&&(i+j)%2===0)lanterns.push([30+i*44+(hash(p)>.5?2:42),136+j*44+25,p]);
    }
    for(const L of "AB"){
      delete cables[L];
      if(grid.includes(L))cables[L]=route2(grid.indexOf(L.toLowerCase()),grid.indexOf(L));
    }
    lift.A=lift.B=0;specks.length=0;waves.length=0;skyAt=-1e9;
    paintCity();
  }

  /* ---- the rest of Kuala Lumpur, out to the window edge ---- */
  function paintCity(){
    const canvas=$("echoCity"),root=$("echo").getBoundingClientRect(),b=board.getBoundingClientRect();
    if(!b.width||!root.width)return;
    const s=b.width/720,left=(b.left-root.left)/s,top=(b.top-root.top)/s,ox=Math.ceil(left),oy=Math.ceil(top);
    const w=ox+720+Math.ceil((root.width/s-left-720))+1,h=oy+552+Math.ceil(root.height/s-top-552)+1;
    canvas.width=w;canvas.height=h;
    Object.assign(canvas.style,{width:w*s+"px",height:h*s+"px",left:(left-ox)*s+"px",top:(top-oy)*s+"px"});
    const g=canvas.getContext("2d"),lights=[];
    const x0=-ox,x1=w-ox,y0=-oy,y1=h-oy;
    g.translate(ox,oy);
    for(let j=0;136+j*44<y1;j++)for(let i=F((x0-30)/44);30+i*44<x1;i++)if(i<1||i>13||j>7)quarter(g,i,j,lights);
    const light=layer(Math.ceil(w/4),Math.ceil(h/4)),lg=light.getContext("2d");
    rect(lg,0,0,light.width,light.height,theme.amb);lg.globalCompositeOperation="lighter";
    for(const [x,y,r,k,a] of lights)glow(lg,(x+ox)/4,(y+oy)/4,r/4,k,a);
    g.globalCompositeOperation="multiply";g.drawImage(light,x0,y0,light.width*4,light.height*4);g.globalCompositeOperation="source-over";
    nightSky(g,x0,x1,y0);
    // Let the world fall away from the board so the console reads cleanly.
    const fade=(a,b2,c2,d,stops,area)=>{
      const q=g.createLinearGradient(a,b2,c2,d);stops.forEach(([u,v])=>q.addColorStop(u,"rgba(9,8,24,"+v+")"));g.fillStyle=q;g.fillRect(...area);
    };
    const veil=[[0,0],[.07,.6],[.2,.86],[1,.95]];
    if(x1>720)fade(720,0,720+Math.min(340,x1-720),0,veil,[720,y0,x1-720,y1-y0]);
    if(x0<0)fade(0,0,Math.max(-340,x0),0,[[0,0],[1,.72]],[x0,y0,-x0,y1-y0]);
    if(y1>552)fade(0,552,0,Math.min(y1,552+(root.width<=800?150:260)),root.width<=800?[[0,0],[.12,.72],[.4,.9],[1,.96]]:[[0,0],[1,.7]],[x0,552,w,y1-552]);
  }
  function nightSky(g,x0,x1,y0){
    const S=Math.sin,H=n=>{let v=Math.imul(n+374761393,668265263);v=Math.imul(v^(v>>>13),1274126177);return((v^(v>>>16))>>>0)/4294967296;};
    const stops=[[0,[12,13,43]],[26,[25,23,65]],[55,[56,39,91]],[80,[106,55,110]],[103,[185,78,119]],[124,[245,132,127]],[140,[255,177,132]]];
    for(let y=y0;y<0;y++){const u=Math.min(1,-y/180);rect(g,x0,y,x1-x0,1,`rgb(${F(12-5*u)},${F(13-5*u)},${F(43-17*u)})`);}
    for(let q=1;q<stops.length;q++){
      const [a,A]=stops[q-1],[b,B]=stops[q];
      for(let y=a;y<b;y++)rect(g,x0,y,x1-x0,1,`rgb(${A.map((v,i)=>F(v+(B[i]-v)*(y-a)/(b-a))).join(",")})`);
    }
    for(let i=0;i<(x1-x0)*(90-y0)/520;i++){
      const x=x0+H(i*7+51)*(x1-x0),y=y0+H(i*7+3)*(90-y0);
      g.globalAlpha=(.25+.6*H(i+803))*Math.min(1,(100-y)/70);rect(g,x,y,1,1,i%4?"#e5e2ff":"#ffdab3");
      if(i%23===0){rect(g,x-1,y,3,1,"#c9d5ff");rect(g,x,y-1,1,3,"#fff5e0");}
    }
    g.globalAlpha=1;
    for(let l=0;l<3;l++)for(let x=F(x0/2)*2;x<x1;x+=2){
      const y=F(102+l*9+S(x*.019+l*3)*6+S(x*.046+l)*3+S(x*.113+l)*1.5+H(x+l)*2);
      rect(g,x,y,2,140-y,["#86517d","#63436d","#44365f"][l]);
    }
    for(let i=F(x0/10);i*10<x1+10;i++){
      const x=i*10-5,w=5+F(H(i+660)*10),y=83+F(H(i+19)*35);
      rect(g,x,y,w,140-y,"#39305b");rect(g,x+2,y-3,w-4,3,"#493660");
      if(i%5===0)rect(g,x+3,y-9,1,7,"#44345c");
      for(let j=0;j<7;j++)for(let q=1;q<w-1;q+=3)if(H(i*91+j*17+q)>.59)rect(g,x+q,y+3+j*4,1,2,"#d98a8d");
    }
    for(let i=F(x0/23)-1;i*23<x1+10;i++){
      const x=i*23-5,y=108+F(H(i+212)*19),k=["#251f42","#302347","#38274b","#292344"][(i%4+4)%4];
      rect(g,x,y,23,140-y,k);rect(g,x+2,y-4,19,4,k);rect(g,x+4,y-6,15,2,k);
      rect(g,x-1,y,25,2,"#151933");rect(g,x+1,y-1,21,1,"#996077");rect(g,x+3,y-5,17,1,"#724962");
      for(let j=0;j<2;j++)for(let q=0;q<3;q++){
        const a=x+3+q*6,b=y+4+j*10;
        rect(g,a-1,b-1,6,8,"#181a35");rect(g,a,b,4,6,H(i*31+j*7+q)>.45?["#ffbf78","#e88b66","#ffd594"][q]:"#54405e");
        rect(g,a+2,b,1,6,k);rect(g,a,b+2,4,1,k);
      }
      rect(g,x,y+12,23,2,"#181932");rect(g,x+1,y+12,21,1,"#53364f");
    }
    if(theme.tint)rect(g,x0,y0,x1-x0,140-y0,theme.tint);
  }

  /* ---- particles ---- */
  const specks=[],waves=[];
  const fx={
    ring(p,k,r){if(!reduced&&p>=0){const [x,y]=xy(p);waves.push({x,y,k,r,age:0});}},
    burst(p,k,n){
      if(reduced)return;
      const [x,y]=xy(p);
      for(let i=0;i<n;i++){const a=TAU*i/n+hash(i,n)*.5,v=45+hash(i,7)*120;specks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-26,age:0,life:.45+hash(i,3)*.55,k,s:2+i%3});}
    },
    dust(p){
      if(reduced)return;
      const [x,y]=xy(p);
      for(let i=0;i<4;i++)specks.push({x:x-6+i*4,y:y+14,vx:(i-1.5)*14,vy:-12-i%2*8,age:0,life:.32,k:theme.lip,s:2});
    }
  };
  function particles(dt){
    const d=dt/1000;
    for(let i=waves.length;i--;){
      const w=waves[i];w.age+=d;
      const u=w.age/(.35+w.r/620);
      if(u>=1){waves.splice(i,1);continue;}
      const r=w.r*(1-(1-u)**3),n=Math.max(16,F(r/3.4));
      c.globalAlpha=(1-u)*.95;
      for(let q=0;q<n;q++){const a=TAU*q/n;block(w.x+Math.cos(a)*r-1,w.y+Math.sin(a)*r-1,3,3,w.k);}
    }
    for(let i=specks.length;i--;){
      const s=specks[i];s.age+=d;
      if(s.age>=s.life){specks.splice(i,1);continue;}
      s.x+=s.vx*d;s.y+=s.vy*d;s.vx*=.955;s.vy=s.vy*.955+70*d;
      c.globalAlpha=1-s.age/s.life;block(s.x,s.y,s.s,s.s,s.k);
    }
    c.globalAlpha=1;
  }

  /* ---- living pieces ---- */
  const lift={A:0,B:0};
  function lamp(x,y,t,k="#ff8a3d"){
    const sway=Math.round(Math.sin(t*1.3+x)*1.4);
    block(x-1,y-12,1,6,"#241736");x+=sway;
    block(x-5,y-7,10,12,"#8d2f3f");block(x-6,y-5,12,8,"#e2553f");block(x-4,y-6,8,10,k);block(x-2,y-5,4,8,"#ffe9a6");
    block(x-3,y-8,6,2,"#3a2140");block(x-3,y+5,6,1,"#3a2140");block(x-1,y+6,2,5,"#f0a04e");
  }
  function moonClock(){
    // The moon carries the nine seconds: one light for each beat left.
    const left=LEN-(phase==="rewind"?F(shown):beat()),low=left<=8&&phase==="running";
    for(let i=0;i<LEN;i++){
      const a=-Math.PI/2+TAU*(i+.5)/LEN,on=i<left,major=i%4===0;
      c.globalAlpha=on?1:.22;
      block(321+Math.cos(a)*35-1,54+Math.sin(a)*35-1,major?3:2,major?3:2,on?low?"#ff6a63":"#ffe9ad":"#c7b9ff");
    }
    c.globalAlpha=1;
  }
  function reflections(t){
    // Rain left on the stone: ragged films that smear whatever light is nearest.
    for(const [p,n] of puddles){
      const [x,y]=xy(p),i=p%15,fits=grid[p+1]!=="#",w=fits?44+F(n*30):26,ox=(fits?16:0)+F(hash(p,4)*12)-6,oy=F(hash(p,6)*24)-10,warm=n>.5?"#ffbd78":"#8fdcf0";
      for(let q=-5;q<=5;q++){
        const l=F(w*Math.sqrt(1-(q/6)**2)/2*(.72+.28*hash(p+i,q)))*2,dx=F(hash(q,p)*8)-4;
        c.globalAlpha=.3;block(x+ox+dx-l/2,y+oy+q,l,1,"#2b2f72");
        if(q%2===0){const m=l*(.25+.2*Math.sin(t*1.3+q+n*9));c.globalAlpha=.34;block(x+ox+dx-m/2+Math.sin(t*1.7+q)*2,y+oy+q,Math.max(2,m),1,warm);}
      }
    }
    c.globalAlpha=1;
  }
  function cable(L,t){
    const way=cables[L],k=L==="A"?cyan:pink,on=lift[L];
    if(!way)return;
    c.save();c.beginPath();
    way.forEach((p,i)=>{const [x,y]=xy(p);if(i)c.lineTo(x+14.5,y+14.5);else c.moveTo(x+14.5,y+14.5);});
    c.lineJoin="miter";c.strokeStyle="#140f28cc";c.lineWidth=5;c.stroke();
    c.globalAlpha=.34+.5*on;c.strokeStyle=k;c.lineWidth=1;c.stroke();
    if(on>.05){
      c.globalAlpha=on;c.lineWidth=3;c.setLineDash([6,14]);c.lineDashOffset=-t*58;c.stroke();
      c.globalAlpha=on*.2;c.setLineDash([]);c.lineWidth=11;c.stroke();
    }
    c.restore();
  }
  function ellipse(x,y,rx,ry,k){for(let q=-ry;q<=ry;q++){const l=Math.round(rx*Math.sqrt(1-(q/(ry+.5))**2));block(x-l,y+q,l*2,1,k);}}
  function sigil(L,x,y,k,u=1){letters(c,L,Math.round(x-3.5*u),Math.round(y-4.5*u),k,u);}
  function plateArt(ch,p,t,on){
    const [x,y]=xy(p),k=ch==="a"?cyan:pink,d=on?2:0;
    ellipse(x,y+6,20,14,"#120d26");ellipse(x,y+3+d,20,14,k);ellipse(x,y+2+d,18,12,"#1d1839");
    ellipse(x,y+2+d,15,10,on?k:"#2d2752");if(!on)ellipse(x,y+2,13,8,"#1d1839");
    sigil(ch.toUpperCase(),x,y+2+d,on?"#1b1633":k);
    if(!reduced)for(let q=0;q<2;q++){
      const u=(t*(on?1.1:.5)+q/2)%1;c.globalAlpha=(1-u)*(on?.75:.36);
      const r=20+u*(on?24:10);
      for(let a=0;a<28;a++)block(x+Math.cos(a*TAU/28)*r-1,y+3+Math.sin(a*TAU/28)*r*.7-1,2,2,k);
    }
    c.globalAlpha=1;
  }
  function gateArt(L,p,t){
    const [x,y]=xy(p),k=L==="A"?cyan:pink,u=lift[L],across=grid[p-1]==="#";
    if(across){ // seen front-on: a shutter that rolls up into its lintel
      const h=Math.round(34*(1-u));
      block(x-18,y-16,36,h,"#171230");
      for(let q=0;q<h-2;q+=5){block(x-17,y-15+q,34,3,k+"5c");block(x-17,y-15+q,34,1,k);}
      if(h>3)block(x-17,y-17+h,34,2,"#fff");
      for(const s of [-1,1]){block(x+s*20-3,y-22,6,44,"#17122e");block(x+s*20-2,y-20,4,41,"#544a7c");block(x+s*20-1,y-20,1,41,k);}
      block(x-24,y-27,48,14,"#17122e");block(x-23,y-26,46,11,"#41376a");block(x-23,y-26,46,1,k);
      block(x-8,y-29,16,17,"#17122e");block(x-7,y-28,14,15,u>.5?k:"#2a2350");sigil(L,x,y-20.5,u>.5?"#17122e":k);
    }else{ // seen side-on: beams strung between two posts
      for(let q=0;q<3;q++){
        const a=(1-u)*(.72+.28*Math.sin(t*9+q*2));
        c.globalAlpha=Math.max(0,a);block(x-9+q*8,y-14,3,34,k);block(x-8+q*8,y-14,1,34,"#fff");
        c.globalAlpha=Math.max(0,a*.24);block(x-12+q*8,y-14,9,34,k);
      }
      c.globalAlpha=1;
      block(x-15,y+15,30,7,"#17122e");block(x-14,y+16,28,4,"#544a7c");block(x-14,y+16,28,1,k);
      block(x-17,y-27,34,15,"#17122e");block(x-16,y-26,32,12,"#41376a");block(x-16,y-26,32,1,k);block(x-16,y-14,32,1,k);
      block(x-8,y-29,16,17,"#17122e");block(x-7,y-28,14,15,u>.5?k:"#2a2350");sigil(L,x,y-20.5,u>.5?"#17122e":k);
    }
  }
  function exitArt(p,t){
    const [x,y]=xy(p);
    c.save();c.globalCompositeOperation="lighter"; // the way home, visible from anywhere
    const g=c.createLinearGradient(0,y-150,0,y);g.addColorStop(0,"#ffb84a00");g.addColorStop(1,"#ffb84a66");
    c.fillStyle=g;const w=Math.round(Math.sin(t*1.6)*2);
    c.beginPath();c.moveTo(x-12,y+10);c.lineTo(x-22-w,y-150);c.lineTo(x+22+w,y-150);c.lineTo(x+12,y+10);c.fill();c.restore();
    block(x-19,y-12,38,34,"#2a1230");block(x-11,y-10,22,30,"#ff9c3e");block(x-9,y-8,18,28,"#ffd06a");block(x-6,y-5,12,25,"#fff6cf");
    for(let q=0;q<4;q++){const u=(t*.6+q/4)%1;c.globalAlpha=1-u;block(x-7+q*4,y+16-u*26,2,3,"#ffffff");}c.globalAlpha=1;
    for(const s of [-1,1]){block(x+s*15-3,y-14,6,36,"#7c1f35");block(x+s*15-2,y-14,3,36,"#e5484a");block(x+s*15-3,y+17,6,5,"#ffc45e");}
    block(x-24,y-17,48,5,"#7c1f35");block(x-23,y-17,46,2,"#ff7d5c");
    block(x-18,y-22,36,5,"#1f6d6b");block(x-22,y-20,44,3,"#2f9a8c");block(x-25,y-23,5,4,"#58cfb0");block(x+20,y-23,5,4,"#58cfb0");block(x-13,y-25,26,3,"#58cfb0");
    block(x-6,y-18,12,8,"#ffc45e");block(x-4,y-15,6,2,"#7c1f35");block(x+1,y-17,2,6,"#7c1f35");
  }
  function starArt(p,t){
    const [x,y0]=xy(p),y=y0-4+Math.round(Math.sin(t*2.4)*3),w=.62+.38*Math.abs(Math.cos(t*1.7));
    ellipse(x,y0+15,9,3,"#120d2688");
    c.save();c.translate(x,y);
    c.globalAlpha=.55;for(let q=0;q<8;q++){const a=q*TAU/8+t*.5,l=19+(q%2)*5;for(let r=15;r<l;r+=3)block(Math.cos(a)*r-1,Math.sin(a)*r-1,2,2,"#ffdf8a");}
    c.globalAlpha=1;c.scale(w,1);
    const rows=["......X......",".....XXX.....",".....XXX.....","XXXXXXXXXXXXX",".XXXXXXXXXXX.","...XXXXXXX...","..XXXXXXXXX..","..XXXX.XXXX..",".XXX.....XXX."];
    for(const [o,k] of [[2,"#b04a3f"],[0,"#ffc84f"]])rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(v==="X")block(i*2-13,j*2-10+o,2,2,k);}));
    block(-3,-6,4,5,"#fff8d6");block(-9,-4,6,2,"#fff1b4");c.restore();
  }
  function start0(p){
    const [x,y]=xy(p);c.globalAlpha=.6;
    for(const s of [-1,1])for(const v of [-1,1]){block(x+s*17-(s>0?5:0),y+v*17,6,2,theme.lip);block(x+s*17,y+v*17-(v>0?5:0),2,7,theme.lip);}
    c.globalAlpha=1;
  }
  // Every walk leaves paw prints: bright ahead of an echo, faint behind it.
  function paws(a,k,step,echo){
    let side=1;
    for(let j=1;j<a.length;j++){
      if(a[j]===a[j-1])continue;
      const [x,y]=xy(a[j-1]),[u,v]=xy(a[j]),dx=Math.sign(u-x),dy=Math.sign(v-y);
      for(const q of [.3,.8]){
        side=-side;
        const at=j-1+q;
        if(!echo&&at>step)return;
        const px=x+(u-x)*q-dy*side*4,py=y+(v-y)*q+dx*side*4+6;
        c.globalAlpha=echo?at>step?.82:.2:Math.max(.16,.75-(step-at)*.07);
        block(px-2,py-2,4,4,k);
        for(const o of [-1,0,1])block(px+dx*5-dy*o*4-1+(o===0?dx:0),py+dy*5+dx*o*4-1+(o===0?dy:0),2,2,k);
      }
    }
    c.globalAlpha=1;
  }
  function brackets(p,k,r){
    const [x,y]=xy(p);
    for(const s of [-1,1])for(const v of [-1,1]){block(x+s*r-(s>0?7:0),y+v*r-(v>0?2:0),7,2,k);block(x+s*r-(s>0?2:0),y+v*r-(v>0?7:0),2,7,k);}
  }
  function where(a,step){
    const n=Math.min(a.length-1,step),j=F(n),u=n-j,[x,y]=xy(a[j]),[x2,y2]=xy(position(a,j+1));
    return {x:Math.round(x+(x2-x)*u),y:Math.round(y+(y2-y)*u),moving:u>.01&&(x!==x2||y!==y2),face:x2<x?-1:1};
  }
  function actor(a,step,t,id,alpha=1){
    const w=where(a,step);
    if(id<0){
      if(!w.moving&&phase!=="rewind"&&!reduced){const r=14+Math.sin(t*3)*2;c.globalAlpha=.6*alpha;for(let q=0;q<18;q++)block(w.x+Math.cos(q*TAU/18)*r-1,w.y+12+Math.sin(q*TAU/18)*r*.45-1,2,2,amber);}
      c.globalAlpha=alpha;NightMarketScene.cat(c,{x:w.x,y:w.y+10,moving:w.moving,face:w.face},1,t);c.globalAlpha=1;return;
    }
    // An echo is the same cat, held together by light.
    const g=ghostly.getContext("2d"),k=colors[id];
    g.globalCompositeOperation="source-over";g.clearRect(0,0,72,64);
    NightMarketScene.cat(g,{x:36,y:46,moving:w.moving,face:w.face},id+2,t);
    g.globalCompositeOperation="source-atop";g.globalAlpha=.58;rect(g,0,0,72,64,k);g.globalAlpha=1;
    g.globalCompositeOperation="destination-out";const roll=F(t*14)%4;
    for(let q=roll;q<64;q+=4)rect(g,0,q,72,1,"#00000070");
    c.save();c.globalCompositeOperation="lighter";
    c.globalAlpha=.3*alpha;for(const o of [-5,5])c.drawImage(ghostly,w.x-36+o+Math.round(Math.sin(t*5+id)*2),w.y-36);
    c.restore();c.globalAlpha=.9*alpha;c.drawImage(ghostly,w.x-36,w.y-36);c.globalAlpha=1;
    block(w.x-13,w.y+15,26,2,k);
  }
  function marker(p,t){
    const [x,y]=xy(p),k=grid[p]==="a"?cyan:grid[p]==="b"?pink:amber,b=Math.round(Math.abs(Math.sin(t*3.4))*6);
    const top=y-(grid[p]==="X"?40:28)-b;
    for(let q=0;q<6;q++){block(x-7+q-1,top+q*2-1,16-q*2,3,"#130e28");}
    for(let q=0;q<6;q++)block(x-6+q,top+q*2,13-q*2,2,k);
  }
  function weather(t){
    if(theme.fx==="rain"){
      for(let q=0;q<64;q++){
        const u=(t*(1.5+hash(q)*.8)+hash(q,2))%1,x=(hash(q,4)*800-u*60+720)%720;
        c.globalAlpha=.3;block(x,u*560-12,1,11,"#bfeaff");
        if(q%3===0){const p=F(hash(q,F(t*1.4+hash(q,8)))*135),v=(t*1.4+hash(q,8))%1;if(grid[p]!=="#"){const [a,b]=xy(p),r=2+v*8;c.globalAlpha=(1-v)*.55;for(let e=0;e<12;e++)block(a+Math.cos(e*TAU/12)*r+q%9-4,b+Math.sin(e*TAU/12)*r*.5+q%7,1,1,"#d8f6ff");}}
      }
    }else if(theme.fx==="fog"){
      for(let q=0;q<9;q++){
        const r=110+hash(q)*90,x=((hash(q,3)*1100+t*(7+q*1.6))%1100)-190,y=170+hash(q,6)*350;
        const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"#cfd0f426");g.addColorStop(1,"#cfd0f400");
        c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
      }
    }else for(let q=0;q<30;q++){
      const star=theme.fx==="star",u=(t*(star?.05:.04)*(1+hash(q))+hash(q,2))%1,x=hash(q,5)*720+Math.sin(t*.8+q)*12,y=star?140+u*412:552-u*412;
      c.globalAlpha=Math.min(1,u*6,(1-u)*6)*(.45+.55*Math.sin(t*3+q*4)**2);
      const k=star?["#fff3c2","#bba6ff","#8be9ff"][q%3]:["#ffb054","#ffdb85","#ff7a52"][q%3];
      block(x,y,2,2,k);if(star&&q%4===0){block(x-2,y,6,1,k);block(x,y-2,1,6,k);}
    }
    c.globalAlpha=1;
  }
  function release(t,since){ // a win sends sky lanterns up over the city
    const u0=Math.max(0,since/1000);
    const [ex,ey]=xy(cell());
    for(let q=0;q<22;q++){
      const a=u0-q*.09;if(a<0)continue;
      const u=a*.17*(1+hash(q)*.7),s=1+q%3,x=ex+(hash(q,4)*720-ex)*Math.min(1,u*2.1)+Math.sin(t+q)*7,y=ey-(u%1.25)*(ey+60);
      c.globalAlpha=Math.min(1,a*3);
      glow(c,x,y,9*s+8,"#ff8c35",.5*c.globalAlpha);
      block(x-3*s,y-4*s,6*s,8*s,["#ff9a4b",cyan,pink][q%5===3?1:q%5===4?2:0]);block(x-2*s,y-5*s,4*s,s,"#ffe9ae");block(x-2*s,y-s,4*s,4*s,"#ffe2a0");block(x-s,y+4*s,2*s,s,"#8d3b45");
    }
    c.globalAlpha=1;
  }
  function illuminate(step,t){
    const s=dusk.getContext("2d");
    s.globalCompositeOperation="source-over";s.drawImage(shade,0,0);s.globalCompositeOperation="lighter";
    const at=(x,y,r,k,a)=>glow(s,x/4,y/4,r/4,k,a);
    for(const [x,y,p] of lanterns)at(x,y,62,"#ff8a42",.6+.08*Math.sin(t*5+p));
    const me=where(path,step);at(me.x,me.y,104,"#ffd9a0",.85);
    ghosts.forEach((g,j)=>{const w=where(g,step);at(w.x,w.y,70,colors[j],.42);});
    for(let p=0;p<135;p++){
      const ch=grid[p],[x,y]=xy(p);
      if(ch==="a"||ch==="b"){const u=lift[ch.toUpperCase()];at(x,y,62+46*u,ch==="a"?cyan:pink,.5);}
      else if(ch==="A"||ch==="B")at(x,y,66,ch==="A"?cyan:pink,.55);
      else if(ch==="X")at(x,y,118,"#ffb651",.95);
      else if(ch==="*"&&!hasStar())at(x,y,80,"#ffd257",.75);
    }
    c.save();c.beginPath();c.rect(0,138,720,414);c.clip();c.globalCompositeOperation="multiply";c.drawImage(dusk,0,0,720,552);c.restore();
  }

  /* ---- type that moves ---- */
  const logo=$("echoLogo").getContext("2d"),clock=$("echoClock").getContext("2d");
  let clockText="",logoKey="";
  function drawLogo(t,f){
    const n=ghosts.length,drift=f>0?Math.round(6*Math.sin(f*Math.PI)):0,key=n+"/"+drift+"/"+(reduced?0:F(t*2)%8);
    if(key===logoKey)return;logoKey=key;
    logo.clearRect(0,0,84,34);
    letters(logo,"MIDNIGHT",0,1,"#fff1d0");
    const breathe=reduced?0:[0,0,0,1,1,1,0,0][F(t*2)%8];
    // Two faint selves wait behind ECHO and light up as you record them.
    for(const i of [1,0]){logo.globalAlpha=n>i?1:.42;letters(logo,"ECHO",(i+1)*(5+breathe)+drift,14,colors[i],2);}
    logo.globalAlpha=1;
    logo.globalCompositeOperation="destination-out";
    for(const [dx,dy] of [[1,0],[0,1],[1,1]])letters(logo,"ECHO",dx,14+dy,"#000",2);
    logo.globalCompositeOperation="source-over";letters(logo,"ECHO",0,14,amber,2);
  }
  function drawClock(){
    const s=$("ticks").textContent,low=phase==="running"&&Number(s)<=2,key=s+low;
    if(key===clockText)return;clockText=key;
    clock.clearRect(0,0,27,10);letters(clock,s,0,0,low?"#ff6a63":"#fff1d0");
  }

  let shown=0;
  function draw(ms){
    requestAnimationFrame(draw);
    if($("echo").hidden||document.hidden){previous=0;return}
    if(ms-lastFrame<15)return;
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
      fx.burst(home,colors[ghosts.length-1],22);
      if(click!==null)choose(click);
      if(buffer)awake();
    }
    const t=reduced?0:ms/1000,since=ms-endedAt,settling=phase==="won"&&!reduced?Math.min(1,since/190):1;
    const step=phase==="rewind"?beat()*f:phase==="running"?Math.max(0,beat()-1+Math.min(1,elapsed/190)):Math.max(0,beat()-1+settling);
    const i=Math.round(step);shown=step;
    put("ticks",Math.max(0,(LEN-beat())*.25-(phase==="running"?elapsed/1000:0)).toFixed(2));
    $("playhead").style.transform="translateX("+(phase==="running"?Math.min(LEN,beat()+elapsed/STEP):step)/LEN*100+"%)";
    for(const L of "AB"){
      const want=grid.includes(L)&&heldAt(L.toLowerCase(),i,position(path,i))?1:0;
      lift[L]=reduced?want:lift[L]+(want-lift[L])*Math.min(1,dt/70);
    }

    if(Math.abs(ms-skyAt)>85){skyAt=ms;const g=sky.getContext("2d");paintKL(g,t);if(theme.tint)rect(g,0,0,720,140,theme.tint);}
    c.globalAlpha=1;c.drawImage(ground,0,0);
    reflections(t);
    cable("A",t);cable("B",t);
    const home0=grid.indexOf("S");start0(home0);
    illuminate(step,t);
    c.drawImage(sky,0,0);moonClock();

    ghosts.forEach((g,j)=>paws(g,colors[j],step,true));
    paws(path,amber,step,false);
    if(hover>=0&&(phase==="ready"||phase==="running"))brackets(hover,"#fff1d0",20);
    if(route.length){
      let p=cell();const seen=new Set([p]);
      for(const d of route){
        const [x,y]=xy(p),n=p+delta[d];
        if(n!==p)for(const q of [.5,1]){const [u,v]=xy(n);block(x+(u-x)*q-1,y+(v-y)*q+5,3,3,"#fff1d0");}
        p=n;seen.add(p);
      }
      brackets(p,amber,18+(reduced?0:Math.round(Math.sin(t*8))));
    }
    // Glow is laid down first, then everything upright, back to front.
    c.save();c.globalCompositeOperation="lighter";
    for(const [x,y] of lanterns)glow(c,x,y,26,"#ff7a35",.34);
    const me=where(path,step);glow(c,me.x,me.y,46,amber,.26);
    ghosts.forEach((g,j)=>{const w=where(g,step);glow(c,w.x,w.y,40,colors[j],.2);});
    for(const p of [grid.indexOf("a"),grid.indexOf("b"),grid.indexOf("A"),grid.indexOf("B")])if(p>=0){const L=grid[p].toUpperCase();glow(c,...xy(p),36+12*lift[L],L==="A"?cyan:pink,.24+.1*lift[L]);}
    c.restore();
    for(const [x,y] of lanterns)lamp(x,y,t);
    const scene=[];
    for(let p=0;p<135;p++){
      const ch=grid[p],y=xy(p)[1];
      if(ch==="a"||ch==="b")scene.push([y-40,()=>plateArt(ch,p,t,lift[ch.toUpperCase()]>.5)]);
      else if(ch==="A"||ch==="B")scene.push([y-2,()=>gateArt(ch,p,t)]);
      else if(ch==="X")scene.push([y-20,()=>exitArt(p,t)]);
      else if(ch==="*"&&!hasStar())scene.push([y-1,()=>starArt(p,t)]);
    }
    ghosts.forEach((g,j)=>scene.push([where(g,step).y+j*.1,()=>actor(g,step,t,j)]));
    scene.push([me.y+.5,()=>{
      if(f>0)for(let j=4;j>0;j--)actor(path,Math.min(beat(),step+j*.7),t,ghosts.length,.5-j*.09);
      const gone=phase==="won"&&!reduced?Math.max(0,1-Math.max(0,since-190)/260):1;
      if(gone>0)actor(path,step,t,-1,gone);
    }]);
    scene.sort((a,b)=>a[0]-b[0]).forEach(([,paint])=>paint());
    if(goal>=0&&(phase==="ready"||phase==="running"))marker(goal,t);
    if(!reduced)weather(t);
    for(let j=0;j<9;j+=2)for(const x of [14,706]){
      if(j===0)block(x-2,140,4,412,"#2a1a3a");
      c.save();c.globalCompositeOperation="lighter";glow(c,x,166+j*44,30,"#ff7a35",.4);c.restore();lamp(x,166+j*44,t);
    }
    particles(dt);
    if(phase==="won"&&!reduced)release(t,since);

    if(phase==="lost"||phase==="running"&&LEN-beat()<=8){ // midnight closes in
      const a=phase==="lost"?.5:(.16+.16*Math.sin(ms/95))*(1-(LEN-beat())/10),g=c.createRadialGradient(360,320,170,360,320,460);
      g.addColorStop(0,"rgba(255,50,80,0)");g.addColorStop(1,"rgba(255,50,80,"+(reduced?.2:a)+")");block(0,0,720,552,g);
    }
    if(f>0&&!reduced){ // tape being dragged backwards
      const k=colors[ghosts.length],pull=Math.sin(f*Math.PI);
      c.save();c.globalCompositeOperation="lighter";c.globalAlpha=.17*pull;c.drawImage(board,-9*pull,0);c.drawImage(board,9*pull,0);c.restore();
      for(let q=0;q<9;q++){
        const y=(hash(q,F(ms/45))*552)|0,h=6+F(hash(q,F(ms/45)+9)*22),dx=(hash(q,F(ms/45)+3)-.5)*90*pull;
        c.drawImage(board,0,y,720,h,dx,y,720,h);block(0,y,720,1,k+"aa");
      }
      c.globalAlpha=.2*pull;block(0,0,720,552,k);c.globalAlpha=1;
    }
    drawLogo(t,f);drawClock();
  }
  new ResizeObserver(()=>paintCity()).observe(board);
  new ResizeObserver(()=>{paintCity();typeset("levelName",en?17:22);typeset("endTitle",en?18:22);}).observe($("echo"));
  start(0);requestAnimationFrame(draw);
})();
