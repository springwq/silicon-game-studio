const rates = {
  rifle: 55, heavy: 90, tank: 280, grenade: 180, blast: 130,
  hit: 42, head: 42, kill: 0, hurt: 140, reload: 420, empty: 150,
  select: 65, order: 90, ready: 220, capture: 500, blackout: 800,
  restore: 600, switch: 120, skill: 250, warning: 850,
  victory: 1800, defeat: 1800, start: 400
};

// Duration, initial body frequency, crack frequency, amplitude.
const weapons = {
  rifle:   [.34, 185, 4200, .78],
  heavy:   [.48, 148, 3100, .94],
  tank:    [1.12, 102, 1900, 1.25],
  grenade: [.86, 126, 2600, 1.08],
  blast:   [1.42, 88, 1550, 1.2]
};

let ctx, output, noise, muted = false, paused = false;
const voices = new Set(), last = new Map();

function release(v) {
  voices.delete(v);
  for (const s of v.sources) {
    s.onended = null;
    s.stop();
  }
  for (const n of v.nodes) n.disconnect();
}

function sync() {
  if (muted || paused) {
    for (const v of voices) release(v);
    last.clear();
    if (ctx) ctx.suspend().catch(() => {});
    return;
  }
  try {
    if (!ctx) {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return;
      const c = new Audio({ latencyHint: "interactive" });
      const comp = c.createDynamicsCompressor(), master = c.createGain();
      comp.threshold.value = -15;
      comp.knee.value = 8;
      comp.ratio.value = 8;
      comp.attack.value = .002;
      comp.release.value = .18;
      master.gain.value = .74;
      comp.connect(master).connect(c.destination);
      noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      output = comp;
      ctx = c;
    }
    ctx.resume().catch(() => {});
  } catch {}
}

export function mute(flag) { muted = !!flag; sync(); }
export function suspend(flag) { paused = !!flag; sync(); }

export function sound(cue, distance = 0) {
  if (muted || paused || typeof rates[cue] !== "number") return;
  if (cue === "start") sync();
  if (!ctx || (ctx.state !== "running" && cue !== "start")) return;
  const now = ctx.currentTime, w = weapons[cue];
  if (now - (last.get(cue) ?? -Infinity) < rates[cue] / 1000) return;
  const finale = cue === "victory" || cue === "defeat";
  if (voices.size >= (w ? 11 : finale || cue === "kill" ? 16 : 14)) return;
  last.set(cue, now);

  const meters = Math.max(0, Math.min(130, Number(distance) || 0));
  const d = meters / 130, near = 1 - d, jitter = .94 + Math.random() * .12;
  const t = now + .003 + (w ? meters / 343 : 0);
  const bus = ctx.createGain(), air = ctx.createBiquadFilter();
  bus.gain.value = 1 / (1 + meters * .037);
  air.type = "lowpass";
  air.frequency.value = Math.min(ctx.sampleRate * .46, 18500 / (1 + 19 * d * d));
  air.Q.value = .55;
  bus.connect(air).connect(output);
  const v = { sources: [], nodes: [bus, air], pending: 0 };
  voices.add(v);

  function layer(type, from, to, len, amp, delay = 0, attack = .002, q = .8) {
    const a = t + delay, end = a + len, gain = ctx.createGain();
    const hiss = type.endsWith("pass");
    const s = hiss ? ctx.createBufferSource() : ctx.createOscillator();
    const f = hiss ? ctx.createBiquadFilter() : s;
    if (hiss) {
      s.buffer = noise;
      f.Q.value = q;
      s.connect(f);
      v.nodes.push(f);
    }
    f.type = type;
    f.frequency.setValueAtTime(from, a);
    f.frequency.exponentialRampToValueAtTime(to, a + len * .46);
    gain.gain.setValueAtTime(0, a);
    gain.gain.linearRampToValueAtTime(amp, a + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, end);
    f.connect(gain).connect(bus);
    v.nodes.push(s, gain);
    v.sources.push(s);
    v.pending++;
    s.onended = () => { if (--v.pending === 0) release(v); };
    if (hiss) s.start(a, Math.random() * .4);
    else s.start(a);
    s.stop(end + .005);
  }

  const tone = (hz, at = 0, len = .16, vol = .18, end = hz) =>
    layer("sine", hz, end, len, vol, at, .004);
  const click = (at = 0, hz = 3400, vol = .32) =>
    layer("bandpass", hz, hz * .6, .055, vol, at, .001, 1.6);
  const notes = (seq, step, len = .28, vol = .18) =>
    seq.forEach((hz, i) => tone(hz, i * step, len, vol));

  if (w) {
    const [len, body, crack, amp] = w;
    const boom = len > .6;
    layer("highpass", crack * jitter, 950, boom ? .12 : .065, amp * (.22 + near * .85));
    layer("bandpass", crack * .58, 320, len * .57, amp * 1.32, .002, .003, .65);
    layer("sine", body * jitter, boom ? 34 : 53, len * .82, amp * .91, .003, .004);
    layer("lowpass", boom ? 680 : 1150, 95, len, amp * 1.65, .009, .008);
    layer("bandpass", 650, 180, len, amp * (.28 + d * 1.1), .035 + d * .09, .018);
    if (boom) layer("lowpass", 310, 65, len, amp * 1.8, .075, .026);
    else click(.055, 2700 * jitter, .19 * near + .01);
    return;
  }

  switch (cue) {
    case "hit": click(0, 4900, .58); tone(235, 0, .085, .22, 86); break;
    case "head": click(0, 6900, .58); tone(1380, 0, .12, .24, 850); break;
    case "kill": click(0, 4100, .48); notes([740, 1110], .068, .22); break;
    case "hurt": layer("lowpass", 1250, 120, .32, 1.3); tone(155, 0, .31, .49, 42); break;
    case "reload": click(0, 1900); click(.13, 900, .55); click(.32, 3200, .5); click(.38, 1450); break;
    case "empty": click(0, 2400, .52); tone(480, 0, .046, .09, 210); break;
    case "select": click(0, 5200, .12); tone(880, 0, .085, .12); break;
    case "order": notes([660, 990], .045, .12, .14); break;
    case "ready": notes([523, 784, 1047], .078, .24); break;
    case "capture": notes([392, 523, 659, 784], .105, .44, .21); break;
    case "blackout": layer("lowpass", 3200, 90, .65, .9); tone(620, 0, .83, .32, 48); break;
    case "restore": tone(110, 0, .48, .22, 660); notes([523, 784], .15, .36); break;
    case "switch": click(0, 1700); click(.063, 3700); break;
    case "skill": tone(310, 0, .28, .22, 1240); click(.16, 5500, .22); break;
    case "warning": for (const at of [0, .25]) layer("triangle", 440, 330, .21, .28, at, .012); break;
    case "victory": notes([392, 494, 587, 784, 988, 1175], .135, .68, .22); tone(196, 0, 1.4, .23); break;
    case "defeat": notes([392, 349, 294, 196], .21, .75, .22); tone(98, 0, 1.5, .26, 49); break;
    case "start": notes([262, 392, 523], .085, .32, .16); break;
  }
}