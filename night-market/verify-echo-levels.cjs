"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const WIDTH = 15, HEIGHT = 9, LIMIT = 36;
const MOVES = { U:[0,-1], D:[0,1], L:[-1,0], R:[1,0], ".":[0,0] };
const cardinals = Object.keys(MOVES).filter(k=>k!==".");
const isGate = tile => tile === "A" || tile === "B";
const manhattan = (a,b) => Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
const eq = (a,b) => a[0] === b[0] && a[1] === b[1];
const tileAt = (rows,[x,y]) => rows[y]?.[x] ?? "#";

function grid(level,index) {
  const {map,solutions} = level;
  for(const key of ["name","en","hint","hintEn"]) assert.ok(typeof level[key]==="string" && level[key].trim(), `Missing ${key}`);
  assert.equal(map.length, HEIGHT);
  const keys = {};
  for(let y=0;y<HEIGHT;y++) {
    assert.equal(map[y].length, WIDTH);
    for(let x=0;x<WIDTH;x++) {
      const t=map[y][x];
      assert.match(t,/^[#.SXaAbB*]$/);
      if(x===0||x===WIDTH-1||y===0||y===HEIGHT-1) assert.equal(t,"#","Outer boundary must be wall");
      if(t==="#"||t===".") continue;
      assert.ok(!keys[t],"Every marked tile occurs exactly once");
      keys[t]=[x,y];
    }
  }
  assert.deepEqual(Object.keys(keys).sort(),[...(index===0?"*ASXa":"*ABSXab")].sort());
  assert.equal(solutions.length,index===0?2:3);
  for(const s of solutions) assert.match(s,/^[UDLR.]{1,36}$/);
  return keys;
}

function nextPosition(rows,actor,ghosts,move) {
  assert.ok(Object.hasOwn(MOVES,move),"Unknown command");
  const [dx,dy] = MOVES[move], p = [actor[0]+dx,actor[1]+dy];
  const target = tileAt(rows,p);
  assert.notEqual(target,"#","Wall entry");
  // Read *old* positions. A closed gate blocks entry only, not staying inside or leaving.
  if(move!=="." && isGate(target)) {
    assert.ok([actor,...ghosts].some(old=>tileAt(rows,old)===target.toLowerCase()), `Closed ${target} entry`);
  }
  return p;
}

function run(level,keys,solutions = level.solutions) {
  let firstStar=null;
  const older=[], laps=[];
  for(let j=0;j<solutions.length;j++) {
    let now=[...keys.S];const trace=[now], gates={};
    const script=solutions[j];
    for(let t=0;t<script.length;t++) {
      const before=older.map(r=>r[Math.min(t,r.length-1)]);
      let next;
      try { next=nextPosition(level.map,now,before,script[t]); }
      catch(e) { throw new Error(`${level.name}: life ${j+1}, step ${t+1}: ${e.message}`,{cause:e}); }
      now=next;
      trace.push(now);
      const after=older.map(r=>r[Math.min(t+1,r.length-1)]);
      const kind=tileAt(level.map,now);
      if(!firstStar && [now,...after].some(p=>eq(p,keys["*"]))) firstStar={life:j+1,step:t+1};
      if(script[t]!=="."&&isGate(kind)) (gates[kind]??=[]).push(t+1);
      if(kind==="X") assert.ok(j===solutions.length-1 && t===script.length-1,"Premature exit");
    }
    const goal=j===solutions.length-1?"X":j===0?"a":"b";
    assert.ok(eq(now,keys[goal]),`${level.name}: life ${j+1} must end on ${goal}`);
    older.push(trace);
    laps.push({steps:script.length,ends:goal,waits:[...script].filter(c=>c===".").length,gates});
  }
  assert.ok(firstStar,"A complete solution must collect the star");
  return {laps,star:firstStar};
}

function distance(rows,a,b,blocked="") {
  const q=[[a,0]], seen=new Set([a.join(",")]);
  for(let i=0;i<q.length;i++) {
    const [p,n]=q[i];
    if(eq(p,b)) return n;
    for(const d of cardinals) {
      const [dx,dy]=MOVES[d], next=[p[0]+dx,p[1]+dy], k=next.join(",");
      const t=tileAt(rows,next);
      if(t!=="#" && !blocked.includes(t) && !seen.has(k)) {
        seen.add(k);q.push([next,n+1]);
      }
    }
  }
  return Infinity;
}

function noShortcut(rows,key,index) {
  const d=(a,b,blocked)=>distance(rows,key[a],key[b],blocked);
  assert.ok(Number.isFinite(d("S","X","")),"Exit should be connected when gates are open");
  assert.ok(Number.isFinite(d("S","a","AB")));
  assert.equal(d("S","X","A"),Infinity,"A is a mandatory cut");
  assert.ok(manhattan(key.a,key.A)>1,"An actor cannot leave a and enter A in one move");
  if(index>0) {
    assert.equal(d("S","b","A"),Infinity,"B's plate cannot be reached without A");
    assert.ok(Number.isFinite(d("S","b","B")),"B's plate is on its entrance side");
    assert.equal(d("S","X","B"),Infinity,"B is a mandatory cut");
    assert.ok(manhattan(key.b,key.B)>1,"An actor cannot leave b and enter B in one move");
  }
  // Induction: before A has ever been crossed, a traveller cannot hold nonadjacent
  // a and enter A on the same beat. Thus a different body is needed. Likewise b
  // is behind A, so an earlier life that never crossed A cannot help open B.
  // These cuts and distances prove a lower bound over all legal paths, not just the fixture.
}

function timingChecks(level,key,result) {
  assert.equal(result.star.life,1,"Final star is collected by the first life");
  assert.ok(result.laps[1].waits>0 && result.laps[2].waits>0);
  assert.throws(()=>run(level,key,[level.solutions[0],level.solutions[1].replace(/\./g,""),level.solutions[2]]),/Closed A entry/);
  const d=(a,b,blocked)=>distance(level.map,key[a],key[b],blocked);
  const firstA=d("S","a","AB")+1;
  const finalStarTrip=d("S","*","")+d("*","X","");
  const secondBThenStar=firstA+d("A","b","B")+d("b","*","B");
  const secondStarThenExit=d("S","*","B")+d("*","b","B")+1+d("B","X","");
  for(const lowerBound of [finalStarTrip,secondBThenStar,secondStarThenExit]) {
    assert.ok(lowerBound>LIMIT,"Later lives cannot collect the star within the step budget");
  }
  return {firstPossibleAEntry:firstA,finalStarTrip,secondBThenStar,secondStarThenExit};
}

function turnFixtures() {
  const row=["######","#a.AX#","######"];
  const at=[2,1], onPlate=[1,1], off=[4,1];
  assert.throws(()=>nextPosition(row,at,[off],"R"),/Closed A entry/);
  assert.deepEqual(nextPosition(row,at,[onPlate],"R"),[3,1]);
  assert.deepEqual(nextPosition(row,[3,1],[off],"."),[3,1],"A closed door does not evict");
  assert.deepEqual(nextPosition(row,[3,1],[off],"R"),[4,1],"May leave a closed doorway");
  assert.deepEqual(nextPosition(row,[1,1],[[2,1]],"R"),[2,1],"Actors may overlap");
}

const window={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"levels.js"),"utf8"),{window},{timeout:1000});
const levels=JSON.parse(JSON.stringify(window.ECHO_LEVELS));
assert.ok(levels.length>=4 && levels.length<=5);
turnFixtures();
levels.forEach((level,index)=>{
  const keys=grid(level,index);
  noShortcut(level.map,keys,index);
  const result=run(level,keys);
  const timing=index===levels.length-1?timingChecks(level,keys,result):undefined;
  assert.ok(result.laps.at(-1).steps<=LIMIT);
  console.log(JSON.stringify({name:level.name,lives:result.laps.length,minimumLives:index===0?2:3,...result,timing}));
});
console.log("All Midnight Echo levels passed: bounds, gate cuts, complete star solutions, and timing.");
