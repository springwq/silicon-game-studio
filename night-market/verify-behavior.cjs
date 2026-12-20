"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const R = require("./behavior.js");
const HZ = 30, dt = 1 / HZ;
const stalls = [{id:"tea",x:140,y:237},{id:"fish",x:320,y:237},{id:"sweet",x:500,y:237}];
const starts = [{x:111,y:274},{x:243,y:302},{x:332,y:335},{x:414,y:289},{x:517,y:314},{x:578,y:274}];
const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const between=(v,a,b)=>Math.max(a,Math.min(b,v));
const photo = cats => ({cats:cats.map(({x,y,face,moving})=>({x,y,face,moving}))});
const circuit = [{x:97,y:318},{x:220,y:348},{x:322,y:289},{x:460,y:365},{x:551,y:279},{x:401,y:321},{x:242,y:286}];
function move(cat,vx,vy,v,step) {
  const norm = Math.hypot(vx,vy);
  if(norm<.01){cat.moving=false;return;}
  const x=cat.x,y=cat.y;
  cat.x=between(cat.x+vx/norm*v*step,31,609);
  cat.y=between(cat.y+vy/norm*v*step,214,381);
  if(Math.abs(vx)>1)cat.face=vx>=0?1:-1;
  cat.moving=Math.hypot(cat.x-x,cat.y-y)>.12;
}

function simulation(seed, mode, supplyPrivateNoise=false) {
  const rng=R.seeded(seed ^ 0x19d5204d);
  const player=Math.floor(rng()*6), first=Math.floor(rng()*3);
  const next=(first+1+Math.floor(rng()*2))%3;
  const shuffled=starts.map(where=>({...where}));
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  const events=R.planEvents(seed), set=R.beginCats(shuffled,seed);
  const cat=set[player];
  const shops=[stalls[first],stalls[next]].sort((a,b)=>distance(cat,a)-distance(cat,b));
  const offsetSafe = mode === "camouflage" && seed % 4 !== 0;
  const stops = shops.map((stall,i)=>({
    ...stall, x:stall.x + (offsetSafe ? (i % 2 === 0 ? 17 : -17) : 0),
    y:stall.y + (offsetSafe ? 8 : 0)
  }));
  const frame=[photo(set)], stamps=[];
  let left=false,index=0,goal=null,held=0,turn=0,pauseUntil=0;
  const jitter=R.seeded(seed^244880);
  for(let sample=1;sample<=18*HZ;sample++){
    const t=sample/HZ;
    for(let i=0;i<set.length;i++) if(i!==player) R.wander(set[i],t,{step:dt,stalls,events,move});
    const bellPause=events.some(e=>e.kind==="bell" && t>=e.at-.04 && t<e.at+1.03);
    const lantern=events.find(e=>e.kind==="lantern");
    const cover=mode==="camouflage";
    const interruption=((cover||mode==="fast-blend") && bellPause) || t<pauseUntil;
    if(interruption) R.stop(cat);
    else {
      if(!goal){
        if(index<2) goal=stops[index];
        else {
          // After the stamps, vary the path and stop briefly at ordinary places. Both policies
          // have the same normal speed, controls, and available crowd event.
          const spill=cover && t>=lantern.at+.2 && t<lantern.at+lantern.duration && turn===0;
          if(spill)goal={x:stalls[lantern.stallIndex].x+32,y:stalls[lantern.stallIndex].y+39};
          else if(cover||mode==="fast-blend")goal=circuit[(turn+player)%circuit.length];
          else goal={x:cat.x<310 ? 598 : 42,y:255+(turn%2)*72};
          turn++;
        }
      }
      const step=distance(cat,goal);
      if(step>.32) R.control(cat,goal.x-cat.x,goal.y-cat.y,dt,move,step);
      else {
        R.stop(cat);
        if(index<2){
          held++;
          if(held>=HZ){
            stamps.push(goal.id);
            index++;
            held=0;
            goal=null;
          }
        } else {
          goal=null;
          pauseUntil=t+(cover?.41+jitter()*.44:.46+jitter()*.66);
        }
      }
    }
    if(index===2&&distance(cat,shops[1])>39&&cat.moving)left=true;
    const visible=photo(set);
    frame.push(supplyPrivateNoise?{...visible,player:(player+1)%6,objective:[]}:visible);
  }
  const verdict=R.observe(frame,{hz:HZ,events,seed,stalls});
  return {seed, player:String(player+1).padStart(2,"0"), stamps, left, caught:verdict.id===String(player+1).padStart(2,"0"),verdict};
}

test("public cues: both bells and a deterministic lane-specific lantern event",()=>{
  for(const seed of [1,17,71,10354,9999]){
    const events=R.planEvents(seed);
    assert.deepEqual(events,R.planEvents(seed));
    assert.deepEqual(events.filter(e=>e.kind==="bell").map(e=>e.at),[5,11]);
    const crowd=events.filter(e=>e.kind==="lantern");
    assert.equal(crowd.length,1);assert.ok(crowd[0].stallIndex>=0&&crowd[0].stallIndex<3);
    assert.ok(crowd[0].at>0 && crowd[0].at+crowd[0].duration<18);
  }
});

test("same public trace does not read private mission or identity, and ties rotate across all six IDs",()=>{
  assert.deepEqual(simulation(951,"camouflage").verdict,simulation(951,"camouflage",true).verdict);
  const cats=starts.map(p=>({...p,face:1,moving:false}));
  const frames=Array.from({length:541},()=>({cats}));
  const chosen=Array.from({length:120},(_,i)=>R.observe(frames,{hz:30,events:R.planEvents(i),seed:i}));
  assert.ok(chosen.every(r=>r.confidence==="low"),"ties must not become confident results");
  const counts=Object.fromEntries(Array.from({length:6},(_,i)=>{
    const id=String(i+1).padStart(2,"0");
    return [id,chosen.filter(x=>x.id===id).length];
  }));
  assert.ok(Object.values(counts).every(n=>n>=10&&n<=34),JSON.stringify(counts));
  console.log(JSON.stringify({fixture:"120 identical public trajectories with varying seeded tiebreak",counts}));
});

test("mouse/keyboard steering uses overlapping crowd walking ranges and immediate stop",()=>{
  const cats=R.beginCats(starts,4242);
  const u=cats[0];
  let commanded=0;
  for(let i=0;i<150;i++)R.control(u,1,0,dt,(_,x,y,s)=>{commanded=Math.max(commanded,s)});
  assert.ok(commanded>=84&&commanded<=113);
  const speeds=[];
  const e=R.planEvents(4242);
  for(let i=0;i<540;i++)for(let j=1;j<cats.length;j++)
    R.wander(cats[j],i/HZ,{step:dt,stalls,events:e,move:(cat,x,y,s,t)=>{speeds.push(s);move(cat,x,y,s,t)}});
  assert.ok(speeds.some(v=>v>=commanded-1)&&speeds.some(v=>v<commanded-15));
  R.control(u,0,0,dt,()=>assert.fail("zero command must not move"));
  assert.equal(u.moving,false);
});

test("paired 96-round fixture: camouflage reduces the solo patrol's catches without guaranteed wins",()=>{
  const sample=Array.from({length:96},(_,i)=>(Math.imul(i+1, 2654435761)^0x447eaacf)>>>0);
  const runs={rush:sample.map(s=>simulation(s,"rush")),"fast-blend":sample.map(s=>simulation(s,"fast-blend")),camouflage:sample.map(s=>simulation(s,"camouflage"))};
  const outcomes=Object.fromEntries(Object.entries(runs).map(([k,v])=>[k,{
    rounds:v.length,caught:v.filter(x=>x.caught).length,objectives:v.filter(x=>x.stamps.length===2&&x.left).length,
    wins:v.filter(x=>x.stamps.length===2&&x.left&&!x.caught).length,
    highConfidence:v.filter(x=>x.verdict.confidence==="high").length
  }]));
  console.log(JSON.stringify({fixture:"same 96 deterministic paired seeds, 18 s, 30Hz, public movement only; rush: direct and no bell response; fast-blend: direct stamp centres then varies path and observes bells; camo: cues plus edges in 3/4",...outcomes}));
  const {rush,camouflage}=outcomes;
  assert.ok(rush.objectives>=90 && camouflage.objectives>=90,JSON.stringify(outcomes));
  assert.ok(rush.caught-camouflage.caught>=20,JSON.stringify(outcomes));
  assert.ok(camouflage.caught>0 && camouflage.wins>40,JSON.stringify(outcomes));
  assert.ok(outcomes["fast-blend"].wins>rush.wins && outcomes["fast-blend"].wins < camouflage.wins,JSON.stringify(outcomes));
});

