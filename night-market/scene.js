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
  // Bake the lamps, streets and skyline once. Animation runs on the replay clock.
  const garland = [18,62,106,150,194,238,402,446,490,534,578,622].map(x=>({
    x,y:Math.round(22+32*Math.sin(Math.PI*(x<320?x:W-x)/276))
  }));
  function skyline(c,rng){
    for(let y=0;y<202;y+=3){
      floor(c,0,y,W,3,`rgb(${22+Math.round(y*.54)},${19+Math.round(y*.29)},${61+Math.round(y*.37)})`);
    }
    for(let i=0;i<143;i++) floor(c,rng()*W,rng()*121,1+i%2,1,["#e9c99e","#ecd6ff","#9275c8"][i%3]);
    for(const [x,y] of [[76,73],[224,23],[388,48],[525,18],[572,61]])star(c,x,y,3,"#ffe5ab");
    glow(c,320,64,99,"#ff927b");
    pixelDisc(c,320,64,42,"#ffaf80");
    pixelDisc(c,320,62,40,"#ffe195");
    pixelDisc(c,320,59,36,"#fff0b8");
    for(const [x,y,r] of [[304,44,6],[301,54,2],[339,75,8],[348,65,3]])pixelDisc(c,x,y,r,"#ffe3a2");
    for(const [x,y] of [[248,78],[362,92],[428,65],[60,97]]){
      for(const [i,w] of [44,66,49,82].entries())floor(c,x-w/2,y+i*3,w,2,"#eb9db670");
    }
    for(let j=0;j<2;j++){
      for(let x=0;x<W;x+=4){
        const h=104+Math.sin(x*.04+j)*9+Math.sin(x*.011)*13+rng()*3+j*20;
        floor(c,x,h,4,102,j?"#4c3678":"#745092");
      }
    }
    function roof(x,y,w,k){
      for(let v=0;v<12;v++){
        const dx=Math.round(w*(.15+.85*(v/11)**1.9));
        floor(c,x-dx,y+v,dx*2+1,1,k);
      }
      for(const sign of [-1,1])for(let i=0;i<5;i++)
        floor(c,x+sign*(w+i)-2,y+10-i,5,3,k);
      floor(c,x-w,y+11,2*w,2,"#9c597b");
      floor(c,x-w+3,y+13,2*w-6,2,"#231f47");
    }
    for(const [x,y] of [[59,77],[202,95],[428,89],[574,65]]){
      floor(c,x-1,y-14,2,18,"#272047");
      pixelDisc(c,x,y-10,2,"#e99362");
      for(let i=0;i<4;i++){
        let yy=y+i*21;
        floor(c,x-13-i*3,yy+12,26+i*6,18,"#342047");
        for(let j=-2;j<=2;j++)floor(c,x+j*5-1,yy+15,3,6,j%2?"#cf6a70":"#ffc47e");
        roof(x,yy,21+i*4,"#251f49");
      }
    }
    for(let x=0;x<W;x+=36){
      const y=Math.floor(120+rng()*25);
      floor(c,x,y,36,82,"#251e40");
      for(let j=0;j<5;j++)for(let v=0;v<3;v++)
        floor(c,x+3+j*6,y+15+v*12,4,8,rng()<.4?"#9e5469":"#53345c");
      roof(x+18,y-5,22,"#211e40");
    }
    for(let i=1;i<garland.length;i++){
      const a=garland[i-1],b=garland[i];
      if(b.x-a.x>60)continue;
      for(let x=a.x;x<b.x;x++){
        const u=(x-a.x)/(b.x-a.x);
        const y=a.y+(b.y-a.y)*u+6*Math.sin(u*Math.PI)-9;
        floor(c,x,y,1,2,"#221936");
        if((x-a.x)%11===5)floor(c,x,y+2,2,2,"#ffcf8b");
      }
    }
  }
  function kiosk(c,s){
    const x=s.x, dark="#322041", gold="#ffce81";
    glow(c,x,178,82,s.color);
    floor(c,x-60,197,120,14,"#18182e");
    floor(c,x-50,157,100,47,dark);
    floor(c,x-46,160,92,34,"#874254");
    for(let i=0;i<11;i++)floor(c,x-43+i*8,166,6,23,i%2?"#b05150":"#de825e");
    floor(c,x-48,191,96,11,s.shade);
    for(let i=0;i<10;i++)floor(c,x-46+i*10,192,2,10,"#27223770");
    for(const dx of [-47,43]){
      floor(c,x+dx,156,5,47,"#602c46");
      floor(c,x+dx,162,2,38,"#ffb475");
    }
    floor(c,x-54,186,108,6,dark);
    floor(c,x-54,185,108,3,"#ffc082");
    floor(c,x-53,202,106,3,"#915067");
    for(let j=-3;j<=3;j++){
      let px=x+j*11;
      if(s.id==="fish"){
        pixelDisc(c,px,178+j%2*2,4,gold);
        floor(c,px-3,177+j%2*2,1,2,dark);
        floor(c,px+4,175+j%2*2,2,6,"#f5835c");
      } else if(s.id==="tea"){
        floor(c,px-3,178,6,7,"#4f777c");floor(c,px-4,177,8,3,"#fff4b8");
        floor(c,px-2,180,2,3,s.color);
      } else {
        floor(c,px,175,1,10,gold);
        for(let k=0;k<3;k++)pixelDisc(c,px,181-4*k,2,["#ffd59d","#ed75a6","#ffe2c5"][k]);
      }
    }
    for(let i=0;i<20;i++){
      const w=47+Math.floor(i*.66);
      for(let j=0;j<9;j++){
        const a=Math.floor(j*w*2/9),b=Math.floor((j+1)*w*2/9);
        floor(c,x-w+a,139+i,b-a,1,j%2?"#ffe1af":s.color);
        floor(c,x-w+a,139+i,1,1,s.shade);
      }
    }
    floor(c,x-48,137,96,3,s.shade);
    for(let j=0;j<9;j++){
      const px=x-60+j*13;
      floor(c,px,158,13,5,j%2?"#ec9b75":s.shade);
      floor(c,px+1,163,11,2,dark);
    }
    floor(c,x-31,143,62,17,dark);floor(c,x-29,144,58,1,gold);
    text(c,s.name,x,152,12,"#fff0b6",900);
    for(const dx of [-55,55])lamp(c,x+dx,172,s.color);
    glow(c,x,225,50,s.color);
    for(let j=0;j<19;j++){
      const a=j*Math.PI*2/19;
      floor(c,x+24*Math.cos(a)-1,s.y+15*Math.sin(a),3,2,s.color+"a0");
    }
    star(c,x,s.y,4,s.color);
  }
  function background(c){
    const rng=seeded(111);
    skyline(c,rng);
    floor(c,0,196,W,204,"#232540");
    floor(c,0,196,W,3,"#a35d7d");
    for(let y=201;y<400;y+=14)for(let x=(y%4===1?-21:0);x<W;x+=42){
      floor(c,x+1,y,40,12,["#373258","#343158","#413759","#383659","#343055"][Math.floor(rng()*5)]);
      floor(c,x+2,y,38,1,"#544169");
      if(rng()>.5)floor(c,x+3,y+3,Math.floor(2+rng()*10),1,"#524464");
    }
    for(const s of stalls){
      for(let i=0;i<74;i++){
        const d=rng()*151;
        floor(c,s.x-36+rng()*72,206+d,2+Math.round(rng()*11),1,s.color+(d<64?"40":"1b"));
      }
      kiosk(c,s);
    }
    for(const x of [15,625]){
      floor(c,x-3,159,6,124,"#241e3b");
      floor(c,x-8,279,16,5,"#191732");
      for(const y of [165,206,247])lamp(c,x,y,"#ffab61");
    }
    for(let i=0;i<85;i++)floor(c,5+rng()*624,210+rng()*177,3,1,i%2?"#9d596d":"#666188");
    floor(c,0,391,W,9,"#1c1933");floor(c,0,391,W,2,"#8c5379");
    for(const edge of [0,640])for(let i=0;i<52;i++){
      const x=rng()*80,y=384+x*.3-rng()*20;
      pixelDisc(c,Math.abs(edge-x),y,4+i%4,["#252247","#3d2c58","#714267","#4e365f"][i%4]);
      if(i%4===0)star(c,Math.abs(edge-x),y,2,"#ee8099");
    }
  }
  background(backdrop.getContext("2d"));
  // Feet stay on the simulation anchor. All six cats share the same sprites.
  const fur = {
    X:"#251931",g:"#d5704a",a:"#ffae59",b:"#ffd68d",w:"#fff2ce",
    e:"#3d2639",p:"#ed7278",s:"#bc5866",v:"#7b487e",m:"#71ded0"
  };
  const head = [
    ".XX........XX.",
    ".XbX......XbX.",
    ".XpaXXXXXXapX.",
    ".XpaaabbbaapX.",
    "XbaaagagaagabX",
    "XbaaaaaaaaaabX",
    "XbaabbbbbbaabX",
    "XbawewwwwwewwX",
    "XbawewwwwwewwX",
    "XgbppwweswwppX",
    ".XgbbwwwwwwbX.",
    "..XXggbbbbXX.."
  ];
  const faces=[false,true].map(blink=>{
    const sprite=document.createElement("canvas");sprite.width=28;sprite.height=24;
    const ctx=sprite.getContext("2d");
    head.forEach((row,j)=>[...row].forEach((k,i)=>{
      if(k!==".")floor(ctx,2*i,2*j,2,2,fur[blink&&j===7&&k==="e"?"w":k]);
    }));
    return sprite;
  });
  function cat(c,a,id,t){
    const x=Math.round(a.x),y=Math.round(a.y);
    const step=a.moving?Math.floor(t*12+id)%4:0;
    floor(c,x-12,y+1,24,4,"#17162dc0");floor(c,x-9,y+5,18,1,"#21192f");
    c.save();c.translate(x,y);c.scale(a.face||1,1);
    const dot=(x,y,w,h,k)=>floor(c,x,y,w,h,fur[k]);
    const curl=Math.round(Math.sin(t*4+id)*2);
    dot(-17,-8,11,6,"X");dot(-20,-14+curl,7,11-curl,"X");
    dot(-18,-12+curl,3,8-curl,"a");dot(-16,-6,10,2,"a");dot(-18,-12+curl,3,3,"w");
    for(const side of [-1,1]){
      const stride=step===1?side*2:step===3?-side*2:0;
      dot(side*5-4+stride,-5,8,8,"X");dot(side*5-2+stride,-3,4,4,"w");
    }
    c.translate(0,step%2?-1:0);
    dot(-9,-14,18,13,"X");dot(-7,-11,14,9,"a");dot(-2,-9,7,7,"w");
    dot(-9,-11,18,4,"v");dot(-8,-11,16,2,"m");dot(1,-10,4,4,"g");dot(2,-10,2,2,"b");
    c.drawImage(faces[Number((Math.floor(t*9)+id*7)%43===3)],-14,-34);
    c.restore();
  }
  // Resolve labels in a fixed order using current public positions only. Scrubbing
  // to the same instant must yield the same layout, even after a crowded crossing.
  function badges(c,actors){
    const labels=[];
    for(const {a,id} of actors){
      const x=Math.round(a.x), y=Math.round(a.y)-45;
      let placed=false;
      for(let r=0;r<=actors.length*2&&!placed;r++){
        for(const dx of [0,-30,30,-60,60]){
          const px=x+dx,py=y-r*18;
          if(px<15||px>W-15||py<10)continue;
          if(labels.some(l=>Math.abs(l.x-px)<30&&Math.abs(l.y-py)<18))continue;
          if(actors.some(o=>Math.abs(o.a.x-px)<29&&py>o.a.y-43&&py<o.a.y+12))continue;
          labels.push({id,x:px,y:py,anchor:x,top:y+9});
          placed=true;break;
        }
      }
    }
    for(const l of labels){
      c.strokeStyle="#ffe9b9";c.lineWidth=1;
      c.beginPath();c.moveTo(l.x+.5,l.y+6);c.lineTo(l.anchor+.5,l.top);c.stroke();
    }
    for(const {x,y,id} of labels){
      floor(c,x-13,y-8,26,16,"#16142a");floor(c,x-11,y-8,22,1,"#ebbd97");
      text(c,String(id).padStart(2,"0"),x,y+1,14,"#fff9db",900,"center","ui-monospace,monospace");
    }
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
    garland.forEach(({x,y},i)=>{
      const tone=["#ff985e","#ff6b76","#ffc260"][i%3];
      lamp(c,x,y,tone);
      if(pulse>0)glow(c,x,y,33,"#ffcf7e");
    });
    for(let i=0;i<9;i++){
      const age=(t*.42+i*.13)%1;
      floor(c,stalls[0].x-27+(i%3)*24+Math.sin(7*age+i)*3,134-age*21,4,2,"#ffeac15a");
    }
    for(let i=0;i<12;i++){
      let x=25+(i*151+Math.floor(t*5+i*11))%590;let y=24+((i*37-Math.floor(t*6)+800)%335);
      if(Math.sin(i*2+t*1.8)>0.37)star(c,x,y,1,["#d9a87f","#bb8bd1","#81c8b9"][i%3])
    }
    if(pulse>0){c.strokeStyle="rgba(247,192,139,"+(pulse*.55)+")";c.lineWidth=2;c.beginPath();c.ellipse(320,64,38+(1-pulse)*56,18+(1-pulse)*25,0,0,Math.PI*2);c.stroke();}
    const lantern=events.find(e=>e.kind==="lantern"&&t>=e.at&&t<e.at+e.duration);
    if(lantern)lanternCue(c,lantern,t);
    // Give every actor a stable public ID even when depth sorted.
    const actors=frame.cats.map((a,i)=>({a,id:i+1}));
    [...actors].sort((a,b)=>a.a.y-b.a.y).forEach(({a,id})=>cat(c,a,id,t));
    badges(c,actors);
    c.restore();
  }
  window.NightMarketScene=Object.freeze({W,H,stalls,draw,seeded,star,cat});
})();

