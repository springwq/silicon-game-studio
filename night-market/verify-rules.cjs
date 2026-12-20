const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=__dirname;
function stub(tagName='DIV'){
 const listeners={};
 return {tagName,children:[],hidden:false,style:{},dataset:{},classList:{toggle(){}},textContent:'',setAttribute(){},removeAttribute(){},
 append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},get lastElementChild(){return this.children.at(-1)},
 addEventListener(k,v){listeners[k]=v},fire(k,e){listeners[k]?.(e)},focus(){},getBoundingClientRect(){return {left:0,top:0,right:640,bottom:400,width:640,height:400}},scrollIntoView(){},querySelectorAll(){return this.children}};
}
const createCanvas=()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})});
function run(seed, mode){
const c=createCanvas(640,400),els=Object.fromEntries([...fs.readFileSync(dir+'/index.html','utf8').matchAll(/id="([\w-]+)"/g)].map(([,id])=>[id,stub()]));
els.market.getContext=c.getContext.bind(c);
for(let i=1;i<=6;i++){const b=stub('BUTTON');b.dataset.id='0'+i;els.votes.children.push(b);}
let now=0,last=null,timeout=null;
const mission=stub();const w={crypto:globalThis.crypto,listener:{},addEventListener(k,x){this.listener[k]=x}};
const ctx=vm.createContext({window:w,document:{hidden:false,getElementById:id=>els[id]||els.missions.children.find(el=>el.id===id),querySelector:()=>mission,createTextNode:text=>({text}),createElement(tag){return tag==='canvas'?createCanvas(1,1):stub(tag.toUpperCase())}},location:{protocol:'file:',search:'?test=1&seed='+seed},URLSearchParams,matchMedia:()=>({matches:false}),performance:{now:()=>now},requestAnimationFrame:fn=>{last=fn;return 1},cancelAnimationFrame:()=>{last=null},setTimeout:fn=>{timeout=fn;},crypto:globalThis.crypto,structuredClone,innerHeight:850,Math,console,URL,AbortController});
for(const f of ['blind.js','scene.js','game.js'])vm.runInContext(fs.readFileSync(dir+'/'+f,'utf8'),ctx,{filename:f}),w.NightMarketBlind=ctx.NightMarketBlind;
const snapshot=()=>w.NightMarketTest.snapshot();
const actions=[];
const advance=(stop,by=16.67)=>{while(now+.001<stop){now=Math.min(stop,now+by);if(last){const fn=last;last=null;fn(now);}}};
const press=(k)=>{actions.push([Math.round(now),k]);w.listener.keydown({target:els.market,code:k,preventDefault(){}})};
const click=(x,y)=>{actions.push([Math.round(now),x,y]);els.market.fire('pointerdown',{clientX:x,clientY:y,button:0,preventDefault(){}})};
els.start.fire('click');const start=snapshot();
const {player,targets}=start;
targets.sort((a,b)=>Math.hypot(a.x-start.positions[player].x,a.y-start.positions[player].y)-Math.hypot(b.x-start.positions[player].x,b.y-start.positions[player].y));
const street=[{x:498,y:323},{x:423,y:362},{x:312,y:291},{x:203,y:368},{x:88,y:281},{x:222,y:302},{x:370,y:356}];
let which=0,dest=null,stop=false,cursor=0,s;
const route=()=>{
 s=snapshot();
 if(which<2&&s.stamps.includes(targets[which].id)){which++;dest=null}
 if(which<2&&dest===null)dest=targets[which];
 if(which===2&&(!dest||Math.hypot(dest.x-s.positions[player].x,dest.y-s.positions[player].y)<5))dest=street[(cursor++)%street.length];
 if(dest&&(actions.length===0||actions.at(-1).length===2||actions.at(-1)[1]!==dest.x||actions.at(-1)[2]!==dest.y))click(dest.x,dest.y);
};
for(let time=0;time<18000;time+=50){
 advance(time);
 if((time>=4900&&time<=6000)||(time>=10900&&time<=12000)){if(!stop){press("Space");stop=true}continue;}
 stop=false;
 if(mode==='no-input')continue;
 if(mode==='camp'&&snapshot().stamps.length===2)continue;
 route();
}
advance(18100);
const end=snapshot();
assert.equal(end.phase,"audience");
assert.equal(els.voting.hidden,true);
assert.equal(mission.hidden,true);
assert.equal(els.identity.textContent,"");
assert.equal(els.missions.children.length,0);
els.reveal.fire("click");
assert.equal(snapshot().phase,"audience");
els["audience-rate"].fire("click");advance(27500);
assert.equal(snapshot().phase,"vote");
assert.equal(snapshot().watchComplete,true);
const miss="01";
els.votes.children.find(x=>x.dataset.id===miss).fire("click");
els.reveal.fire("click");
assert.equal(snapshot().phase,"locked");
assert.equal(els.result.hidden,true);
assert.doesNotMatch(els["locked-summary"].textContent,/真人|身份/);
timeout();
assert.equal(els["real-id"].textContent,"06");
assert.match(end.clipId,/^nm1-[a-f0-9]{32}$/);
if(mode==="win"){
 assert.deepEqual([...end.stamps],["fish","tea"]);
 assert.equal(end.escaped,true);
 assert.equal(end.local.id,"04");
 assert.equal(els.outcome.textContent,"潜入成功！");
 els["external-result"].value=JSON.stringify({clip_id:"nm1-"+"0".repeat(32),id:"02",evidence:[{second:5.27,reason:"different case"}]});
 els["import-result"].fire("click");
 assert.equal(els["suspect-id"].textContent,"04");
 els["external-result"].value=JSON.stringify({clip_id:end.clipId,id:"02",evidence:[{second:5.27,reason:"sample"}]});
 els["import-result"].fire("click");
 assert.equal(els["suspect-id"].textContent,"02");
 assert.match(els["detector-label"].textContent,/来源未验证/);
 els.evidence.children[0].fire("click");
 assert.equal(els["replay-time"].textContent,"05.27s");
 els["close-replay"].fire("click");
 els.retry.fire("click");
 assert.notEqual(snapshot().player,player);
} else if(mode==="camp"){
 assert.deepEqual([...end.stamps],["fish","tea"]);
 assert.equal(end.escaped,false);
 assert.equal(els.outcome.textContent,"还没离开盖章圈");
} else {
 assert.equal(end.stamps.length,0);
 assert.equal(end.escaped,false);
 assert.equal(els.outcome.textContent,"印章没集齐");
}
return {seed,player:player+1,targets:targets.map(x=>x.id),start:start.positions[player],actions,stamps:end.stamps,escaped:end.escaped,vote:miss,detector:end.local.id,evidence:end.local.evidence,outcome:els.outcome.textContent};
}
const won=run(4242,"win");
const camp=run(4242,"camp");const idle=run(4242,"no-input");
console.log(JSON.stringify({status:"passed",fixture:"Node VM with Canvas and DOM shims (not browser)",win:won,camping:camp.outcome,idle:idle.outcome},null,2));
