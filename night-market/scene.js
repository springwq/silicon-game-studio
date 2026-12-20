(() => {
  "use strict";
  const W=640,H=400;
  const stalls=[
    {id:"tea",name:"月铃茶铺",tag:"茶",x:140,y:237,color:"#56c5a2",shade:"#26706f"},
    {id:"fish",name:"小鱼灯摊",tag:"灯",x:320,y:237,color:"#f5ab73",shade:"#9c4e63"},
    {id:"sweet",name:"星糖工坊",tag:"糖",x:500,y:237,color:"#cf98f9",shade:"#72519c"}
  ];
  const floor=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
  const color=(c,k)=>{c.fillStyle=k;return c};
  const poly=(c,points,k)=>{color(c,k).beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.closePath();c.fill()};
  function text(c,s,x,y,size,k,weight=700,align="center",family="system-ui,sans-serif") {
    color(c,k).font=weight+" "+size+"px "+family;c.textAlign=align;c.textBaseline="middle";c.fillText(s,x,y);
  }
  const seeded=(n)=>{let s=n>>>0||1;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}};
  function star(c,x,y,s,k) {floor(c,x-s,y-1,2*s+1,3,k);floor(c,x-1,y-s,3,2*s+1,k);floor(c,x,y,1,1,"#fff5d6")}
  function pixelDisc(c,x,y,r,k) {
    for(let j=-r;j<=r;j+=2){let w=Math.floor(Math.sqrt(Math.max(0,r*r-j*j)));floor(c,x-w,y+j,w*2+1,2,k)}
  }
  function glow(c,x,y,r,k){
    c.save();
    for(const [f,a] of [[1,.038],[.74,.045],[.53,.055],[.32,.08]]){
      c.globalAlpha=a;pixelDisc(c,x,y,Math.floor(r*f),k);
    }
    c.restore();
  }
  function lamp(c,x,y,k="#ffc589",lit=true) {
    floor(c,x-1,y-12,2,13,"#383554");floor(c,x-7,y-2,14,9,"#523959");
    if(lit)glow(c,x,y+3,24,k);
    floor(c,x-5,y,10,7,k);floor(c,x-3,y+2,6,2,"#fff1b0");floor(c,x-4,y+7,8,2,"#74435e");floor(c,x-1,y+9,2,5,k);
  }
  const backdrop=document.createElement("canvas");backdrop.width=W;backdrop.height=H;
  function background(c) {
    const rng=seeded(111);
    for(let y=0;y<400;y+=5){
      const k=y<198?(`rgb(${16+Math.round(y*.11)},${12+Math.round(y*.07)},${36+Math.round(y*.17)})`):(`rgb(${28+Math.round((400-y)*.065)},${34+Math.round((400-y)*.03)},${55+Math.round((400-y)*.065)})`);
      floor(c,0,y,W,5,k);
    }
    for(let i=0;i<90;i++){let x=rng()*635+2,y=rng()*113+4;floor(c,x,y,rng()>0.8?2:1,1,["#877dac","#b39ad2","#655383","#e2bcb5"][i%4]);}
    pixelDisc(c,320,73,45,"#4b395d");pixelDisc(c,320,73,36,"#996788");pixelDisc(c,320,73,31,"#edaa89");
    for(let j=0;j<6;j++)floor(c,297+j%2*11,64+j*6,36-j*2,2,["#e59f88","#e1988b"][j%2]);
    star(c,71,34,4,"#f7ca8d");star(c,572,47,4,"#ecc9ff");star(c,250,36,3,"#f1b0aa");
    // Layered original night rooftops: distant uneven skyline, then shop silhouettes.
    for(let i=0,x=-8;x<650;i++){
      const w=22+Math.floor(rng()*26),top=111+Math.floor(rng()*27);
      floor(c,x,top,w,111,"#222140");poly(c,[[x-4,top+2],[x+Math.floor(w/2),top-12],[x+w+5,top+2]],"#252444");
      for(let z=0;z<3;z++)if(rng()>.45)floor(c,x+5+z*9,top+9,3,7,["#594363","#a16378","#825a7a"][z]);
      x+=w+7;
    }
    for(const x of [0,44,204,386,585,620]) {
      floor(c,x,135,50,66,"#262b49");floor(c,x-3,137,57,5,"#4b375a");
      for(let i=0;i<3;i++)floor(c,x+5+i*11,152,4,9,"#514360");
    }
    for(let y=204;y<398;y+=13)for(let x=((y-204)/13%2)*19-35;x<640;x+=39){
      let z=Math.floor(rng()*5);floor(c,x+1,y,37,11,["#2b3450","#333957","#303551","#373951","#393b58"][z]);floor(c,x+1,y+10,37,1,"#2a3049");
      if(rng()>.71)floor(c,x+7,y+2,7,1,"#49506a");
    }
    floor(c,0,200,W,4,"#7b536a");floor(c,0,198,W,2,"#a36777");
    // Painted floor markings and bits of confetti.
    for(let i=0;i<64;i++){let x=rng()*625+6,y=rng()*179+211;floor(c,x,y,2,1,["#684e6a","#516379","#46537a","#706172"][i%4]);}
    for(const s of stalls) {
      const x=s.x,y=s.y-39;
      glow(c,x,y+25,64,s.color);
      floor(c,x-54,y+9,108,9,"#191b32");floor(c,x-48,y-29,96,43,"#3e304c");floor(c,x-43,y-26,86,33,s.shade);
      floor(c,x-51,y+3,102,8,"#5e4b62");floor(c,x-52,y-1,104,5,"#b37d7d");
      floor(c,x-45,y-25,4,28,"#c08386");floor(c,x+40,y-25,4,28,"#c08386");
      poly(c,[[x-54,y-24],[x-42,y-45],[x+42,y-45],[x+55,y-24]],s.shade);
      for(let a=0;a<8;a++){const x1=x-52+a*13;poly(c,[[x1,y-25],[x1+4,y-44],[x1+14,y-44],[x1+13,y-25]],a%2?s.color:"#e3bbab");floor(c,x1,y-25,13,5,a%2?s.color:"#f9c4a2");}
      floor(c,x-22,y-18,44,15,"#212139");text(c,["MOON TEA","FISH LAMP","STAR CANDY"][stalls.indexOf(s)],x,y-10,6,"#ffedce",800,"center","ui-monospace,monospace");
      for(let a=0;a<5;a++){floor(c,x-37+a*17,y-4,5,4,a%2?"#edaf95":s.color);}
      // Walkable stamp tiles use identical cues in all footage, regardless of tasks.
      for(let i=-23;i<=23;i+=8){floor(c,x+i,y+26,4,1,s.color+"aa");floor(c,x+i,y+52,4,1,s.color+"aa")}
      for(let i=27;i<52;i+=6){floor(c,x-24,y+i,1,3,s.color+"aa");floor(c,x+23,y+i,1,3,s.color+"aa")}
      floor(c,x-3,y+37,7,4,s.color+"55");floor(c,x-1,y+35,3,8,s.color+"55");
    }
    for(const x of [24,614]) {floor(c,x-1,172,3,202,"#242743");floor(c,x-7,371,14,5,"#161c32");lamp(c,x,176,"#f9bc89");}
    for(const side of [0,1]) {
      const x=side?569:47;
      floor(c,x-15,327,30,15,"#3e3754");floor(c,x-16,325,32,5,"#67465b");
      for(let i=0;i<5;i++){const y=304+i%2*7;floor(c,x-13+i*5,y,4,20,"#3f756a");floor(c,x-14+i*5,y,3,6,"#76ab87")}
    }
    floor(c,0,390,W,10,"#222943");floor(c,0,390,W,2,"#66627c");
  }
  background(backdrop.getContext("2d"));
  function cat(c,cat,id,t) {
    const x=Math.round(cat.x),y=Math.round(cat.y),f=cat.face||1;
    const b=cat.moving?(Math.floor(t*8+(id-1)*3)%2?-2:0):0;
    const bodyY=y+b;
    floor(c,x-11,y+2,22,3,"#1c2445");floor(c,x-7,y+5,14,2,"#232941");
    c.save();c.translate(x,bodyY);c.scale(f,1);
    // The same silhouette/palette, label and animation treatment for every cat.
    floor(c,-13,-8,6,3,"#2d273f");floor(c,-15,-11,4,4,"#2d273f");floor(c,-12,-7,6,2,"#e2bca1");floor(c,-14,-10,2,4,"#e2bca1");
    floor(c,-8,-11,14,13,"#2c2742");floor(c,-6,-10,11,10,"#d6a88e");floor(c,-5,-6,10,6,"#ecbea0");
    floor(c,-8,-23,4,7,"#302941");floor(c,5,-24,4,8,"#302941");floor(c,-7,-22,2,6,"#e4aa99");floor(c,6,-23,2,7,"#e4aa99");
    floor(c,-9,-18,19,10,"#2e2840");floor(c,-7,-17,15,8,"#f1c5a8");floor(c,-7,-15,4,2,"#dba68e");floor(c,3,-16,5,2,"#dba68e");
    const blink=(Math.floor(t*10+id*3)%67===6);
    floor(c,-3,-14,2,blink?1:2,"#593a56");floor(c,5,-14,2,blink?1:2,"#593a56");floor(c,1,-11,3,1,"#a46472");
    floor(c,-7,-8,14,2,"#855ca4");floor(c,3,-7,4,2,"#bd90cb");
    floor(c,-6,0,3,b?-b+1:2,"#ebba9a");floor(c,3,b?1:0,3,2,"#ebba9a");
    c.restore();
    floor(c,x-11,bodyY-37,22,11,"#191b31");floor(c,x-11,bodyY-37,22,1,"#9590b4");
    text(c,String(id).padStart(2,"0"),x,bodyY-31,10,"#fff3d9",900,"center","ui-monospace,monospace");
  }
  function lanternCue(c, event, t) {
    const stall = stalls[event.stallIndex];
    if (!stall) return;
    const elapsed = t-event.at;
    const presence = Math.max(0, Math.min(1,elapsed*4,(event.duration-elapsed)*3));
    if (!presence) return;
    c.save();
    c.globalAlpha=presence;
    const cone=c.createLinearGradient(stall.x,142,stall.x,302);
    cone.addColorStop(0,"#ffdca746");cone.addColorStop(1,"#ffdca716");
    poly(c,[[stall.x-9,145],[stall.x+9,145],[stall.x+72,302],[stall.x-72,302]],cone);
    const path = (t*27)%18;
    for(const sign of [-1,1])for(let k=0;k<5;k++){
      const x=stall.x+sign*(20+(k*18-path+18)%90),y=278+k*3;
      floor(c,x-4,y,8,2,"#e4bd8c80");floor(c,x-sign*5,y-2,3,6,"#f5cf9990");
    }
    floor(c,stall.x-28,126,56,15,"#2b2138");floor(c,stall.x-28,126,56,1,"#e4ad83");
    text(c,"围看换灯",stall.x,135,10,"#ffe3ae",850);
    lamp(c,stall.x,147,"#ffd08a");
    c.restore();
  }
  function draw(c,frame,t=0,events=[]) {
    c.save();c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;c.drawImage(backdrop,0,0);
    const bell=events.filter(e=>e.kind==="bell").find(e=>t>=e.at&&t<e.at+e.duration);
    const pulse=bell ? Math.max(0,1-(t-bell.at)/bell.duration) : 0;
    for(let x=47,i=0;x<615;x+=51,i++){
      const y=Math.round(43+26*Math.sin(i*.25));
      if(i>0){const px=x-51,py=Math.round(43+26*Math.sin((i-1)*.25));c.strokeStyle="#4b415f";c.lineWidth=1;c.beginPath();c.moveTo(px,py-8);c.quadraticCurveTo(px+26,Math.max(py,y)+1,x,y-8);c.stroke();}
      lamp(c,x,y,["#fac289","#e68fba","#b19cf2","#f0c985"][i%4],i%3!==Math.floor(t/2)%3||pulse>0);
    }
    for(let i=0;i<12;i++){
      let x=25+(i*151+Math.floor(t*5+i*11))%590;let y=24+((i*37-Math.floor(t*6)+800)%335);
      if(Math.sin(i*2+t*1.8)>0.37)star(c,x,y,1,["#d9a87f","#bb8bd1","#81c8b9"][i%3])
    }
    if(pulse>0){c.strokeStyle="rgba(247,192,139,"+(pulse*.55)+")";c.lineWidth=2;c.beginPath();c.ellipse(320,78,38+(1-pulse)*56,18+(1-pulse)*25,0,0,Math.PI*2);c.stroke();}
    const lantern=events.find(e=>e.kind==="lantern"&&t>=e.at&&t<e.at+e.duration);
    if(lantern)lanternCue(c,lantern,t);
    // Give every actor a stable public ID even when depth sorted.
    frame.cats.map((a,i)=>({a,id:i+1})).sort((a,b)=>a.a.y-b.a.y).forEach(({a,id})=>cat(c,a,id,t));
    c.restore();
  }
  window.NightMarketScene=Object.freeze({W,H,stalls,draw,seeded,star});
})();

