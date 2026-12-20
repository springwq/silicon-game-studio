(() => {
  "use strict";
  const DUR = 18, COUNT = 6, PLAYER_SPEED = 94, EPSILON = .085;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const label = i => String(i + 1).padStart(2, "0");
  const seeded = n => {
    let x = n >>> 0 || 0x54a9ac85;
    return () => {
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      return (x >>> 0) / 4294967296;
    };
  };
  function planEvents(seed) {
    const rnd = seeded((seed >>> 0) ^ 0x596dba38);
    return [
      {kind: "bell", at: 5, duration: 1.05},
      {kind: "bell", at: 11, duration: 1.05},
      {kind: "lantern", at: rnd() < .5 ? 7.55 : 13.25, duration: 2.3,
        stallIndex: Math.floor(rnd() * 3), crowdOffset: Math.floor(rnd() * COUNT)}
    ].sort((a, b) => a.at - b.at);
  }

  function beginCats(starts, seed) {
    return starts.map(({x, y}, i) => {
      const rng = seeded((seed >>> 0) ^ Math.imul(i + 7, 0x96ac50cd));
      return {
        x: x + (rng() - .5) * 14, y: y + (rng() - .5) * 12,
        face: i % 2 ? 1 : -1, moving: false, actor: i, rng,
        base: 84 + rng() * 19, velocity: 0, commandAge: 0, pause: .16 + rng() * .66,
        delays: [.015 + rng() * .245, .015 + rng() * .245],
        tails: [-.22 + rng() * .43, -.22 + rng() * .43],
        aim: null, pace: 83 + rng() * 21, wave: 1.7 + rng() * 1.7, cue: null, phase: rng() * 6.28
      };
    });
  }

  function smoothMove(cat, dx, dy, desired, dt, move, maxDistance = Infinity) {
    cat.velocity += (desired - cat.velocity) * (1 - Math.exp(-dt * 13));
    const speed = Math.min(cat.velocity, maxDistance / dt);
    if (speed > 1.6) move(cat, dx, dy, speed, dt);
    else cat.moving = false;
  }

  function stop(cat) {
    cat.velocity = 0;
    cat.commandAge = 0;
    cat.moving = false;
  }

  function control(cat, dx, dy, dt, move, maxDistance = Infinity) {
    if (Math.hypot(dx, dy) < .01 || maxDistance <= .05) {
      stop(cat); return;
    }
    cat.commandAge += dt;
    // Walking and crowd speeds share the same distribution. Turning/stopping gives the runner
    // a gentler first step; sustained travel rises into the faster (but overlapping) walk range.
    const travel = clamp((cat.commandAge - .16) / 1.18, 0, 1);
    const pace = clamp((cat.base || PLAYER_SPEED) * (.87 + .20 * travel), 65, 113);
    smoothMove(cat, dx, dy, pace, dt, move, maxDistance);
  }

  function assignAim(cat, stalls, allowStall) {
    const random = cat.rng;
    const stall = stalls[Math.floor(random() * stalls.length)];
    let aim;
    if (allowStall && stall && random() < .49) {
      aim = {x: stall.x + (random() - .5) * 44, y: stall.y + 4 + (random() - .5) * 26};
    } else {
      // Several crossing lanes and occasional longer walks, not a perimeter loop.
      aim = {x: 39 + random() * 557, y: 259 + random() * 115};
    }
    cat.aim = aim;
    cat.pace = clamp(cat.base + (random() - .48) * 47, 62, 117);
  }

  function wander(cat, t, {step, stalls, events, move}) {
    const bells = events.filter(e => e.kind === "bell");
    if (bells.some((b, i) => t >= b.at + cat.delays[i] && t < b.at + b.duration + cat.tails[i])) {
      stop(cat);
      return;
    }
    const lantern = events.find(e => e.kind === "lantern");
    const respond = lantern && (cat.actor + lantern.crowdOffset) % COUNT < 4;
    if (respond && cat.cue !== lantern.at && t >= lantern.at + .12 + cat.delays[0]*2 && t < lantern.at + 1.1) {
      const target = stalls[lantern.stallIndex];
      const lane = ((cat.actor + lantern.crowdOffset) % COUNT) - 1.5;
      cat.aim = {x: target.x + lane * 25 + (cat.rng() - .5) * 14, y: target.y + 18 + cat.rng() * 25};
      cat.pause = .02 + cat.rng() * .23;
      cat.pace = clamp(cat.base + 7 + cat.rng() * 7, 76, 117);
      cat.cue = lantern.at;
    }
    if (cat.pause > 0) {
      cat.pause -= step;
      stop(cat);
      return;
    }
    if (!cat.aim) assignAim(cat, stalls, true);
    const distance = dist(cat, cat.aim);
    if (distance < 4.25) {
      const nearStall = stalls.some(p => dist(cat,p) < 36);
      cat.pause = nearStall ? .57 + cat.rng() * 1.27 : .13 + Math.pow(cat.rng(), 1.56) * 1.45;
      if (cat.rng() < (nearStall ? .48 : .16)) cat.face *= -1;
      assignAim(cat, stalls, true);
      stop(cat);
      return;
    }
    const wave = Math.sin(t * cat.wave + cat.phase) * 5.5;
    const near = distance < 22 ? .73 + distance / 82 : 1;
    smoothMove(cat, cat.aim.x - cat.x, cat.aim.y - cat.y, clamp((cat.pace + wave) * near, 42, 118), step, move, distance);
  }

  function stableOrder(frames, seed) {
    // The stable shuffle depends on the public scene and a seeded tie stream, not cat IDs sorted numerically.
    let value = (seed >>> 0) ^ 0xcc38cc75;
    for (const c of frames[0].cats) value = Math.imul(value ^ (Math.round(c.x * 7) + 251 * Math.round(c.y * 7)), 0x45d9f3b);
    const random = seeded(value);
    const order = Array.from({length:COUNT}, (_,i) => i);
    for (let i = COUNT - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }
  const middle = xs => {
    const ordered = [...xs].sort((a,b) => a-b);
    const half = ordered.length >> 1;
    return ordered.length % 2 ? ordered[half] : (ordered[half] + ordered[half - 1]) / 2;
  };

  function observe(frames, {hz = 30, events = planEvents(1), seed = 0, stalls = []} = {}) {
    // No identity, objectives, controls or UI state enter this routine.
    const end = Math.min(DUR, (frames.length - 1) / hz);
    const order = stableOrder(frames, seed), rank = new Map(order.map((i,n) => [i,n]));
    const frameAt = t => clamp(Math.round(t * hz), 0, frames.length - 1);
    const catsAt = (i,t) => frames[frameAt(t)].cats[i];
    const summary = Array.from({length:COUNT}, (_, i) => ({i,id:label(i),score:0,evidence:[]}));
    function cite(i, at, reason, strength) {
      summary[i].score += strength;
      summary[i].evidence.push({second: Math.round(clamp(at,0,end)*100)/100, reason, strength});
    }
    for (const event of events.filter(e => e.kind === "bell" && e.at + .81 <= end)) {
      const a = event.at + .31, b = event.at + .77;
      const paths = summary.map(({i}) => {
        let path = 0;
        for (let f = frameAt(a)+1; f <= frameAt(b); f++) path += dist(frames[f-1].cats[i], frames[f].cats[i]);
        return path;
      });
      const baseline = middle(paths);
      paths.forEach((p,i) => {
        if (p >= 12 && p - baseline >= 9)
          cite(i, event.at+.58, label(i) + " 号在大多数猫已经停步时，仍连续穿过地砖。", 3.7 + Math.min(7.3,(p-baseline-9)*.18));
      });
    }

    // Sustained bursts (not any peak speed) and unusually long camping provide independent evidence.
    const measures = summary.map(({i}) => {
      let fastest = 0, fastAt = 0, longest = 0, idleAt = 0, idleStart = null, rush = 0, rushAt = 0;
      let runStart = 0, runDistance = 0, lastCenter = null;
      for (let f = 1; f < frames.length; f++) {
        const d = dist(frames[f-1].cats[i], frames[f].cats[i]), t = f/hz;
        if (d < EPSILON) {
          if (idleStart === null) idleStart = t - 1/hz;
          if (t-idleStart > longest) { longest=t-idleStart; idleAt=(t+idleStart)/2; }
          runStart=t;runDistance=0;lastCenter=null;
        } else {
          idleStart=null;runDistance+=d;
          if (!lastCenter) lastCenter=frames[f-1].cats[i];
          if (t - runStart > 2.3) {
            const straight = dist(lastCenter,frames[f].cats[i])/Math.max(1,runDistance);
            const value = (t-runStart) * straight;
            if(value > rush){rush=value;rushAt=(t+runStart)/2;}
          }
        }
      }
      for (let t=.40;t<end-.4;t+=.12) {
        const velocity = dist(catsAt(i,t-.33),catsAt(i,t+.33))/.66;
        if(velocity>fastest){fastest=velocity;fastAt=t;}
      }
      return {fastest,fastAt,longest,idleAt,rush,rushAt};
    });
    const normalFast = middle(measures.map(x => x.fastest));
    const normalRush = middle(measures.map(x => x.rush));
    const normalIdle = middle(measures.map(x => x.longest));
    measures.forEach(({fastest,fastAt,longest,idleAt,rush,rushAt},i) => {
      if (fastest > Math.max(110,normalFast + 9))
        cite(i,fastAt,label(i)+" 号在这小段的步速明显超过大多数猫。",Math.min(2.6,1+(fastest-normalFast-9)*.08));
      if (rush > Math.max(3.55,normalRush + 1.3))
        cite(i,rushAt,label(i)+" 号沿同一方向持续穿行，很少像周围的猫那样停看。",Math.min(5,1.8+(rush-3.55)*1.25));
      if (longest > Math.max(3.6,normalIdle+1.3))
        cite(i,idleAt,label(i)+" 号在其他猫来去时，连续多秒守在原地。",Math.min(7.2,2.2+(longest-3.6)*1.05));
    });
    // Two precise, repeated stops at distinct public stall centres are weak secondary evidence.
    // Pausing around the edge of a stall or joining a transient crowd should not be penalized.
    const visits = summary.map(({i}) => stalls.map(stall => {
      let since = null, at = null, max = 0;
      for (let f = 1; f < frames.length; f++) {
        const t = f/hz, c = frames[f].cats[i];
        if (dist(c,stall) <= 12 && dist(c,frames[f-1].cats[i]) < EPSILON) {
          if (since === null) since=t-1/hz;
          if (t-since > max) {max=t-since;at=(t+since)/2;}
        } else since=null;
      }
      return {at,max};
    }).filter(visit => visit.max >= .78 && visit.max <= 2.45));
    const medianVisits = middle(visits.map(list => list.length));
    visits.forEach((seen,i) => {
      if (seen.length >= 2 && seen.length > medianVisits)
        cite(i,seen[1].at,label(i)+" 号先后在两个摊位正中定点停步，落点比周围猫更规律。",2.7);
    });
    function compare(a,b) {
      const bucket = n => Math.round(n * 2);
      return bucket(b.score) - bucket(a.score) || rank.get(a.i) - rank.get(b.i);
    }
    const sorted = summary.sort(compare);
    const top = sorted[0], margin = top.score - sorted[1].score;
    const confidence = top.score < 2.4 || margin < .65 ? "low" : top.score > 7 && margin > 2.9 ? "high" : "medium";
    const distinct = [];
    for (const item of top.evidence.sort((a,b)=>b.strength-a.strength)) {
      if (!distinct.some(e => Math.abs(e.second-item.second)<.08)) distinct.push({second:item.second,reason:item.reason});
      if (distinct.length===3) break;
    }
    if (!distinct.length) {
      const spot=measures[top.i].longest > .15 ? measures[top.i].idleAt : end/2;
      distinct.push({second:Math.round(spot*100)/100,reason:"未发现明显异常；巡夜猫只能低把握地作出猜测。"});
    }
    return {id:top.id,evidence:distinct.sort((a,b)=>a.second-b.second),score:top.score,confidence,
      scores:sorted.map(({id,score})=>({id,score:Math.round(score*100)/100}))};
  }

  const api = Object.freeze({PLAYER_SPEED, planEvents, beginCats, wander, control, stop, observe, seeded});
  if (typeof module === "object" && module.exports) module.exports = api;
  else window.NightMarketBehavior = api;
})();

