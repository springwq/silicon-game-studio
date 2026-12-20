function paintKL(c,t) {
  c.save();
  c.beginPath(); c.rect(0,0,720,140); c.clip();
  c.imageSmoothingEnabled=false;
  const F=Math.floor,S=Math.sin,P=Math.PI;
  const R=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(F(x),F(y),w,h)};
  const H=n=>{let v=Math.imul(n+374761393,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967296};
  const mix=(a,b,u)=>`rgb(${a.map((v,i)=>F(v+(b[i]-v)*u)).join(",")})`;
  const sky=[[0,[12,13,43]],[26,[25,23,65]],[55,[56,39,91]],[80,[106,55,110]],[103,[185,78,119]],[124,[245,132,127]],[140,[255,177,132]]];
  for(let i=1;i<sky.length;i++){
    let [a,A]=sky[i-1],[b,B]=sky[i];
    for(let y=a;y<b;y++)R(0,y,720,1,mix(A,B,(y-a)/(b-a)));
  }
  function disk(x,y,r,k){
    for(let j=-r;j<=r;j++){let w=F(Math.sqrt(r*r-j*j));R(x-w,y+j,2*w+1,1,k)}
  }
  for(let i=0;i<156;i++){
    let x=F(H(i*7)*720),y=F(H(i*7+1)*91),a=.28+.52*H(i+803)+.16*S(t*1.8+i*9);
    c.globalAlpha=a*(1-y/130);R(x,y,1,1,i%4?"#e5e2ff":"#ffdab3");
    if(i%19===0){c.globalAlpha=a*.38;R(x-1,y,3,1,"#c9d5ff");R(x,y-1,1,3,"#fff5e0")}
  }
  c.globalAlpha=1;
  for(let i=6;i>0;i--)disk(321,54,23+i*6,`rgba(255,154,114,${.018+i*.004})`);
  disk(321,54,24,"#ffb486");disk(321,54,23,"#ffe0a2");
  for(let j=-22;j<=22;j++){
    let w=F(Math.sqrt(23*23-j*j));
    R(321-w,54+j,w*2+1,1,mix([255,236,180],[255,166,116],(j+22)/44));
  }
  for(let i=0;i<25;i++){
    let x=F(H(i+89)*34)-17,y=F(H(i+312)*34)-17;
    if(x*x+y*y<300)R(321+x,54+y,1+F(H(i)*4),1,"#ffca911f");
  }
  for(let i=0;i<3;i++){
    let u=((t+i*7.3)%21+21)%21;
    if(u<1.25)for(let j=0;j<15;j++){
      c.globalAlpha=(1-j/15)*S(P*u/1.25)*.85;
      R(63+i*247+u*49-j*2,8+i*9+u*23-j,2,1,"#fff1d7");
    }
  }
  c.globalAlpha=1;
  function cloud(x,y,w,k){
    for(let j=0;j<6;j++){
      let a=F(w*(.13+.17*H(x+j))),b=F(w*(.36+.61*H(y+j)));
      R(x+a-12,y+j*2,b,1+j%2,k);
    }
    R(x-8,y+8,w+12,1,k);R(x+12,y+10,F(w*.65),1,k);
  }
  cloud(22,58,100,"#ae67942e");cloud(249,66,92,"#f69a9855");
  cloud(332,59,69,"#d5829a42");cloud(406,77,91,"#e68b9c46");
  cloud(598,54,107,"#ac6c9940");cloud(113,83,112,"#ed8c9945");
  for(let l=0;l<3;l++)for(let x=0;x<720;x+=2){
    let y=F(102+l*9+S(x*.019+l*3)*6+S(x*.046+l)*3+S(x*.113+l)*1.5+H(x+l)*2);
    R(x,y,2,140-y,["#86517d","#63436d","#44365f"][l]);
  }
  for(let i=0;i<79;i++){
    let x=i*10-5,w=5+F(H(i+660)*10),y=83+F(H(i+19)*35);
    R(x,y,w,140-y,"#39305b");R(x+2,y-3,w-4,3,"#493660");
    if(i%5===0)R(x+3,y-9,1,7,"#44345c");
    for(let j=0;j<7;j++)for(let q=1;q<w-1;q+=3)if(H(i*91+j*17+q)>.59)R(x+q,y+3+j*4,1,2,"#d98a8d");
  }
  function band(x,y,w,h,k){R(x-F(w/2),y,w,h,k)}
  for(let j=0;j<61;j++)band(180,57+j,3+2*F(j/23),1,j%5?"#a99ac0":"#f1c4bd");
  R(179,17,2,30,"#d3c5da");R(180,11,1,12,"#ffe0d1");
  for(let j=0;j<5;j++)band(180,25+j*4,3+j%2*2,2,"#ec91a4");
  [7,11,17,21,23,23,21,19,15,11,9,7].forEach((w,j)=>band(180,44+j,w,1,["#f9d1bb","#b89cbd","#fbc6b5","#61517e","#faad98","#ffdfac","#554873","#ad85aa","#ffd2ba","#a983a9","#d6afc2","#89799e"][j]));
  R(180,10,1,2,"#ff796e");R(178,12,5,1,"#ff8e823b");
  function twin(x,top){
    let base=129,d=base-top;
    R(x,top,1,19,"#f9eee2");R(x-1,top+7,3,12,"#a7b6d6");
    for(let j=0;j<4;j++)band(x,top+10+j*3,3+2*F(j/2),1,"#fff1d8");
    R(x,top,1,2,"#ff887e");
    for(let j=17;j<d;j++){
      let y=top+j,w=j<23?5:j<30?9:j<39?13:j<51?17:j<66?21:j<85?25:29;
      let a=x-F(w/2),f=(j-17)%4;
      band(x,y,w,1,f===0?"#cdd6e5":f===1?"#8293b7":"#485579");
      R(a+1,y,2,1,f?"#8799ba":"#fae5cf");R(x-2,y,4,1,f?"#a6b7d0":"#f8f3dc");
      R(a+w-4,y,3,1,f?"#677da2":"#c5d4e1");
      if(f>=2)for(let q=3;q<w-2;q+=3)if(H(x+j-f+q*13)>.29)R(a+q,y,1,1,q%2?"#ffe4ae":"#d5f1f0");
      if([23,30,39,51,66,85].includes(j))band(x,y,w+2,2,"#e4dedc");
    }
  }
  twin(510,7);twin(566,14);
  for(let j=0;j<15;j++){R(522+j,87-F(j*.75),2,1,"#9babc5");R(553-j,87-F(j*.75),2,1,"#9babc5")}
  R(521,74,35,6,"#536583");R(521,74,35,1,"#fff0ce");R(521,79,35,1,"#c3d3e1");
  for(let x=523;x<555;x+=3)R(x,76,2,2,"#ffdf9c");
  for(let i=0;i<6;i++){
    let u=((t*.012+i*.173)%1+1)%1,x=F([73,233,395,456,636,687][i]+S(t*.23+i*5)*5),y=F(128-u*126),s=i%3?1:2;
    c.globalAlpha=Math.min(1,u*8,(1-u)*8);disk(x,y,5*s,"#ff873018");disk(x,y,3*s,"#ff9c3530");
    band(x,y-2*s,3*s,s,"#ff8b54");band(x,y-s,5*s,3*s,"#ffad57");band(x,y-s,3*s,2*s,"#ffe59a");band(x,y+2*s,3*s,s,"#d75a48");R(x,y+s,1,s,"#fff5b3");
  }
  c.globalAlpha=1;
  for(let i=0;i<32;i++){
    let x=i*23-5,y=108+F(H(i+212)*19),k=["#251f42","#302347","#38274b","#292344"][i%4];
    R(x,y,23,140-y,k);R(x+2,y-4,19,4,k);R(x+4,y-6,15,2,k);
    R(x-1,y,25,2,"#151933");R(x+1,y-1,21,1,"#996077");R(x+3,y-5,17,1,"#724962");
    for(let j=0;j<2;j++)for(let q=0;q<3;q++){
      let a=x+3+q*6,b=y+4+j*10;
      R(a-1,b-1,6,8,"#181a35");R(a,b,4,6,H(i*31+j*7+q)>.45?["#ffbf78","#e88b66","#ffd594"][q]:"#54405e");
      R(a+2,b,1,6,k);R(a,b+2,4,1,k);
    }
    R(x,y+12,23,2,"#181932");R(x+1,y+12,21,1,"#53364f");
  }
  c.restore();
}
