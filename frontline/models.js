// FRONTLINE unit and structure models. Metres, feet at y = 0, facing -Z.
// model(kind, team) -> T.Group. Geometry and material are shared between copies: clone freely, never dispose one copy.
// Every rigid part is one draw call. Moving parts: 'turret', 'legL', 'legR'. Shot origins: Object3D named 'muzzle'.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, { sin, cos, abs, min, max } = Math;

/* ---------------------------------------------------------------- material */

// colour, metalness, roughness, emission
const common = {
  iron:  [0x2b333d, .25, .56, 0],
  cast:  [0x4a5561, .25, .48, 0],
  steel: [0x8a96a2, .40, .34, 0],
  bone:  [0xe8e3d6, .00, .36, 0],
  shade: [0xb3afa4, .00, .48, 0],
  hazard:[0xf2b21b, .05, .48, 0],
  black: [0x16181d, .10, .60, 0],
  rubber:[0x191c21, .00, .92, 0],
  glass: [0x0a1a24, .45, .12, 0],
  warm:  [0xffbf66, .00, .50, 1.5],
  molten:[0xff7a1f, .00, .50, 1.9],
  copper:[0xb8673a, .45, .38, 0],
};
const sides = [
  { paint: [0x254dcc, .08, .38, 0], deep: [0x0a3f6e, .12, .45, 0], glow: [0x10ddff, 0, .4, 1.5], core: [0x7fe9ff, 0, .4, 1.5] },
  { paint: [0xc4241a, .08, .38, 0], deep: [0x7a1511, .12, .45, 0], glow: [0xff2410, 0, .4, 1.8], core: [0xff8a4a, 0, .4, 1.7] },
];

// One standard material for everything: colour, metal, roughness and light live on the vertices.
// A subclass, so material.clone() (hit flashes, build ghosts) keeps working.
export class ArmorMaterial extends T.MeshStandardMaterial {
  constructor(p) {
    super({ vertexColors: true, metalness: 1, roughness: 1, ...p });
    this.onBeforeCompile = s => {
      s.vertexShader = 'attribute vec3 pbr;\nvarying vec3 vPbr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = pbr;');
      s.fragmentShader = 'varying vec3 vPbr;\n' + s.fragmentShader
        .replace('#include <opaque_fragment>', `
          float rim = pow(1. - clamp(dot(normalize(vViewPosition),normal),0.,1.), 3.);
          outgoingLight += rim * mix(vec3(.045,.12,.32),vec3(.65,.39,.18),smoothstep(-.5,.6,normal.y));
          #include <opaque_fragment>`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vPbr.y;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vPbr.x;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vPbr.z;');
    };
    this.customProgramCacheKey = () => 'frontline-armor';
  }
}
let shared;
const armor = () => shared ??= new ArmorMaterial({ name: 'frontline-armor' });

/* ---------------------------------------------------------------- geometry */

// Triangles of a solid that is star-shaped around `mid`; winding is worked out here.
function solid(tris, mid) {
  const pos = new Float32Array(tris.length * 9), nor = new Float32Array(tris.length * 9);
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), m = new T.Vector3();
  let n = 0;
  for (const t of tris) {
    a.set(...t[0]); b.set(...t[1]); c.set(...t[2]);
    u.subVectors(b, a); v.subVectors(c, a); u.cross(v);
    if (u.lengthSq() < 1e-14) continue;
    u.normalize(); m.copy(a).add(b).add(c).divideScalar(3).sub(mid);
    if (u.dot(m) < 0) { u.negate(); v.copy(b); b.copy(c); c.copy(v); }
    for (const p of [a, b, c]) { p.toArray(pos, n); u.toArray(nor, n); n += 3; }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos.slice(0, n), 3));
  g.setAttribute('normal', new T.BufferAttribute(nor.slice(0, n), 3));
  return g;
}
const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];

// Box with every edge chamfered. tx/tz scale the top, sz slides it: wedges and raked armour.
function chamfer(w, h, d, { c = min(w, h, d) * .16, tx = 1, tz = 1, sz = 0 } = {}) {
  const H = [w / 2, h / 2, d / 2], tris = [];
  const P = (axis, s) => {
    const p = [0, 1, 2].map(i => s[i] * (i === axis ? H[i] : H[i] - c)), t = p[1] / h + .5;
    return [p[0] * (1 + (tx - 1) * t), p[1], p[2] * (1 + (tz - 1) * t) + sz * t];
  };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, e = (a + 2) % 3, at = (i, j, k) => { const s = []; s[a] = i; s[b] = j; s[e] = k; return s; };
    for (const i of S) tris.push(...quad(P(a, at(i, -1, -1)), P(a, at(i, 1, -1)), P(a, at(i, 1, 1)), P(a, at(i, -1, 1))));
    if (c > 0) for (const i of S) for (const j of S)
      tris.push(...quad(P(a, at(i, j, -1)), P(a, at(i, j, 1)), P(b, at(i, j, 1)), P(b, at(i, j, -1))));
  }
  if (c > 0) for (const x of S) for (const y of S) for (const z of S) tris.push([0, 1, 2].map(a => P(a, [x, y, z])));
  return solid(tris, new T.Vector3(0, 0, sz / 2));
}

// Extruded outline with chamfered ends. y: outline [x,z], base on 0. x: outline [z,y], centred. z: outline [x,y], centred.
function prism(pts, h, { c = 0, top = 1, axis = 'y' } = {}) {
  const n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const map = axis === 'y' ? (u, v, t) => [u, t, v] : axis === 'x' ? (u, v, t) => [t - h / 2, v, u] : (u, v, t) => [u, v, t - h / 2];
  const ring = (t, inset, k) => pts.map(([u, v]) => {
    const dx = u - cx, dy = v - cy, l = Math.hypot(dx, dy) || 1, f = k * max(0, 1 - inset / l);
    return map(cx + dx * f, cy + dy * f, t);
  });
  const rings = c > 0 ? [ring(0, c, 1), ring(c, 0, 1), ring(h - c, 0, top), ring(h, c, top)] : [ring(0, 0, 1), ring(h, 0, top)];
  const tris = [], ends = [[map(cx, cy, 0), rings[0]], [map(cx, cy, h), rings.at(-1)]];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (const [m, r] of ends) tris.push([m, r[i], r[j]]);
    for (let q = 1; q < rings.length; q++) tris.push(...quad(rings[q - 1][i], rings[q - 1][j], rings[q][j], rings[q][i]));
  }
  return solid(tris, new T.Vector3(...map(cx, cy, h / 2)));
}
const ngon = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => [cos((i + turn) / n * TAU) * r, sin((i + turn) / n * TAU) * r]);

/* ---------------------------------------------------------------- kit */

export class Kit {
  constructor(team, { ao = 1 } = {}) { this.parts = []; this.mats = { ...common, ...sides[team ? 1 : 0] }; this.team = team ? 1 : 0; this.ao = ao; this.m = new T.Matrix4(); this.n = 0; }
  static pose(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
  }
  at(x, y, z, rx, ry, rz, fn) { const keep = this.m; this.m = keep.clone().multiply(Kit.pose(x, y, z, rx, ry, rz)); fn(this); this.m = keep; return this; }
  put(g, mat, x, y, z, { rx = 0, ry = 0, rz = 0 } = {}) {
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(this.m.clone().multiply(Kit.pose(x, y, z, rx, ry, rz)));
    const [hex, metal, rough, glow] = this.mats[mat], col = new T.Color(hex), N = g.attributes.position.count;
    const color = new Float32Array(N * 3), pbr = new Float32Array(N * 3), nor = g.attributes.normal;
    const wear = glow ? 1 : .95 + .1 * abs(sin(++this.n * 12.9898) * 43758.5453 % 1); // panels never match exactly
    for (let i = 0; i < N; i++) {
      const k = glow ? 1 : wear * (1 - .42 * this.ao * max(0, -nor.getY(i))); // undersides fall into shade
      color.set([col.r * k, col.g * k, col.b * k], i * 3); pbr.set([metal, rough, glow], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(color, 3)); g.setAttribute('pbr', new T.BufferAttribute(pbr, 3));
    this.parts.push(g); return this;
  }
  box(mat, w, h, d, x = 0, y = 0, z = 0, o = {}) { return this.put(chamfer(w, h, d, o), mat, x, y, z, o); }
  form(mat, pts, h, x = 0, y = 0, z = 0, o = {}) { return this.put(prism(pts, h, o), mat, x, y, z, o); }
  cyl(mat, r, h, x = 0, y = 0, z = 0, o = {}) { const n = o.n || 10; return this.put(prism(ngon(n, r, o.turn ?? .5), h, o), mat, x, y, z, o); }
  ball(mat, r, x, y, z, detail = 1) { return this.put(new T.IcosahedronGeometry(r, detail), mat, x, y, z); }
  // Beam between two points.
  bar(mat, a, b, w, h = w, o = {}) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), g = chamfer(w, h, A.distanceTo(B), o);
    const m = new T.Matrix4().lookAt(A, B, abs(B.y - A.y) > .98 * A.distanceTo(B) ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0));
    m.setPosition(A.add(B).multiplyScalar(.5)); g.applyMatrix4(m); return this.put(g, mat, 0, 0, 0);
  }
  // Flat ring lying on XZ, built from wedges; `skip` leaves gaps.
  ring(mat, r, t, h, x, y, z, { n = 16, from = 0, to = 1, skip, gap = 0, ...o } = {}) {
    this.at(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, () => {
      for (let i = 0; i < n; i++) {
        if (skip?.(i)) continue;
        const a = (from + (to - from) * i / n) * TAU + gap, b = (from + (to - from) * (i + 1) / n) * TAU - gap;
        this.form(mat, [[cos(a) * (r - t), sin(a) * (r - t)], [cos(a) * r, sin(a) * r], [cos(b) * r, sin(b) * r], [cos(b) * (r - t), sin(b) * (r - t)]], h, 0, 0, 0, { c: o.c || 0 });
      }
    });
    return this;
  }
  round(n, r, fn, turn = 0) { for (let i = 0; i < n; i++) { const a = (i + turn) / n * TAU; this.at(sin(a) * r, 0, -cos(a) * r, 0, -a, 0, () => fn(i)); } return this; }
  // Engineering chevrons on a plate facing -Z.
  stripes(w, h, x, y, z, o = {}) {
    return this.at(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, () => {
      this.box('hazard', w, h, .03, 0, 0, 0, { c: 0 });
      const s = h * .9, n = Math.floor((w - h) / s + .4);
      for (let i = 0; i < n; i++) {
        const u = -w / 2 + (w - (n - .5) * s - h * .5) / 2 + i * s + .0;
        this.form('black', [[u, -h / 2], [u + s * .5, -h / 2], [u + s * .5 + h * .5, h / 2], [u + h * .5, h / 2]], .02, 0, 0, -.018, { axis: 'z' });
      }
    });
  }
  // Louvres facing +Y.
  grille(w, d, n, x, y, z, o = {}) {
    return this.at(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, () => {
      this.box('black', w, .04, d, 0, 0, 0, { c: 0 });
      for (let i = 0; i < n; i++) this.box(o.mat || 'steel', w * .94, .05, d / n * .5, 0, .035, -d / 2 + (i + .5) * d / n, { c: 0, rx: .5 });
    });
  }
  // Team marks, face up, pointing -Z. Blue: the Broken Ring. Red: the Three Fangs.
  emblem(r, x, y, z, { mat = 'glow', h = .03, ...o } = {}) {
    return this.at(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, () => {
      if (!this.team) {
        this.ring(mat, r, r * .2, h, 0, 0, 0, { n: 7, from: -.17, to: .2 }); this.ring(mat, r, r * .2, h, 0, 0, 0, { n: 7, from: .33, to: .7 });
        for (const s of [-1, 1]) this.form(mat, [[0, -r * .62], [0, -r * .24], [s * r * .5, r * .3], [s * r * .5, -r * .06]], h);
        this.form(mat, [[0, r * .02], [r * .2, r * .26], [0, r * .5], [-r * .2, r * .26]], h);
      } else for (let i = 0; i < 3; i++) this.at(0, 0, 0, 0, i * TAU / 3, 0, () => {
        this.form(mat, [[0, -r * 1.08], [r * .34, -r * .42], [r * .1, -r * .16], [0, -r * .5]], h);
        this.form(mat, [[0, -r * 1.08], [-r * .34, -r * .42], [-r * .1, -r * .16], [0, -r * .5]], h);
      });
    });
  }
  mesh(name) {
    const g = mergeGeometries(this.parts);
    this.parts.forEach(p => p.dispose()); this.parts.length = 0;
    if (this.ao) { // grounded: the lowest band is darkened, light excepted
      g.computeBoundingBox(); const lo = g.boundingBox.min.y, H = (g.boundingBox.max.y - lo) * .3 || 1, { position: p, color: c, pbr } = g.attributes;
      for (let i = 0; i < p.count; i++) if (!pbr.getZ(i)) { const k = .7 + .3 * min(1, (p.getY(i) - lo) / H); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
    }
    g.computeBoundingSphere(); const m = new T.Mesh(g, armor()); m.name = name; m.castShadow = m.receiveShadow = true; return m;
  }
}
const LR = [-1, 1];
const pivot = (name, x, y, z, ...kids) => { const g = new T.Group(); g.name = name; g.position.set(x, y, z); if (kids.length) g.add(...kids); return g; };
const muzzle = (x, y, z) => { const o = new T.Object3D(); o.name = 'muzzle'; o.position.set(x, y, z); return o; };

/* ---------------------------------------------------------------- tank */

function tank(team) {
  const k = new Kit(team);
  const track = [[-2.02, .62], [-1.62, .06], [1.72, .06], [2.22, .5], [2.16, .9], [1.85, 1.02], [-1.75, 1.02]];
  for (const s of LR) {
    k.form('rubber', track, .68, s * 1.36, 0, 0, { axis: 'x', c: .04 });
    for (let i = 0; i < track.length; i++) { // links
      const [z, y] = track[i], [u, v] = track[(i + 1) % track.length], L = Math.hypot(u - z, v - y), n = Math.round(L / .23), a = Math.atan2(v - y, u - z);
      for (let q = 0; q < n; q++) { const t = (q + .5) / n; k.box('cast', .7, .07, .13, s * 1.36, y + (v - y) * t, z + (u - z) * t, { c: 0, rx: -a }); }
    }
    for (let i = 0; i < 5; i++) { k.cyl('cast', .3, .1, s * 1.69, .4, -1.32 + i * .7, { axis: 'x', n: 10, c: .03 }); k.cyl('bone', .12, .06, s * 1.725, .4, -1.32 + i * .7, { axis: 'x', n: 6 }); }
    // ceramic skirts in three plates, gaps left open
    [[-1.42, 1.0], [-.2, 1.22], [1.16, 1.28]].forEach(([z, d], i) => {
      k.box(i === 1 ? 'paint' : 'bone', .34, .5, d, s * 1.57, .98, z, { c: .05, tx: .55, tz: .96 });
      k.box('iron', .02, .05, d * .7, s * 1.74, .86, z, { c: 0 });
      k.box('glow', .06, .05, d * .62, s * 1.64, 1.17, z, { c: 0, rz: -s * .3 });
    });
    k.form('bone', [[-2.16, .86], [-1.96, .62], [-1.86, 1.0], [-1.92, 1.2]], .62, s * 1.36, 0, 0, { axis: 'x', c: .03 });
    k.box('cast', .6, .08, 4.05, s * 1.3, 1.1, .05);
    k.box('warm', .3, .09, .05, s * .72, .84, -2.06, { c: 0, rx: -.5 });
  }
  k.form('iron', [[-2.12, .72], [-1.8, .36], [1.95, .34], [2.28, .66], [2.2, 1.12], [1.5, 1.24], [-.95, 1.24]], 2.06, 0, 0, 0, { axis: 'x', c: .07 });
  k.box('bone', 1.5, .08, .98, 0, 1.015, -1.5, { rx: -.418, c: .03 }); // glacis
  k.box('paint', .34, .05, .96, 0, 1.045, -1.513, { rx: -.418, c: 0 });
  k.stripes(1.7, .17, 0, .56, -2.0, { rx: .72 });
  for (const s of LR) { k.box('steel', .13, .2, .16, s * .9, .6, -2.06); k.grille(.62, .86, 6, s * .42, 1.25, 1.66, { rx: .1 }); }
  for (const s of LR) { k.cyl('copper', .15, .5, s * .82, 1.04, 2.22, { axis: 'z', n: 8, c: .03 }); k.cyl('molten', .1, .03, s * .82, 1.04, 2.48, { axis: 'z', n: 8 }); }
  k.box('cast', 1.1, .34, .3, 0, .84, 2.28, { c: .05 }); k.box('glow', .9, .06, .03, 0, .9, 2.44, { c: 0 });
  k.cyl('steel', .86, .12, 0, 1.2, .42, { n: 16 });
  const hull = k.mesh('hull');

  // turret: arrowhead plan, split ceramic cheeks, twin-rail cannon
  const t = new Kit(team, { ao: .6 });
  t.cyl('iron', .78, .12, 0, 0, 0, { n: 14 });
  t.form('cast', [[-.42, -1.2], [.42, -1.2], [1.02, -.3], [1.0, .95], [.6, 1.4], [-.6, 1.4], [-1.0, .95], [-1.02, -.3]], .58, 0, .08, 0, { c: .06, top: .84 });
  for (const s of LR) {
    t.form('bone', [[s * .3, -1.42], [s * .5, -1.4], [s * 1.2, -.34], [s * 1.12, .26], [s * .82, .26], [s * .36, -.9]], .5, 0, .16, 0, { c: .05, top: .9 });
    t.form('paint', [[s * .84, .34], [s * 1.12, .34], [s * 1.06, .98], [s * .8, 1.12]], .44, 0, .18, 0, { c: .04, top: .92 });
    t.box('glow', .04, .06, .62, s * 1.15, .36, -.02, { c: 0, ry: s * .1 });
    for (let i = 0; i < 3; i++) t.cyl('steel', .05, .2, s * (.98 - i * .02), .56, .5 + i * .18, { n: 6, rz: -s * .7 }); // smoke tubes
  }
  t.emblem(.36, 0, .672, .34, { h: .03 });
  t.box('cast', .84, .02, .84, 0, .665, .34, { c: 0 });
  t.cyl('bone', .24, .16, -.5, .62, -.28, { n: 8, c: .04 }); t.box('glass', .26, .1, .05, -.5, .72, -.5, { c: 0 });
  t.box('iron', .2, .28, .3, .52, .78, -.3, { c: .04 }); t.box('glow', .13, .12, .03, .52, .82, -.46, { c: 0 });
  t.box('iron', 1.15, .34, .34, 0, .38, 1.48, { c: .05 }); t.grille(1.0, .24, 3, 0, .56, 1.48);
  t.bar('steel', [.82, .5, 1.2], [.98, 1.08, 1.5], .025);
  t.box('iron', .56, .44, .5, 0, .36, -1.2, { c: .08, tz: .8 });
  for (const s of LR) { // rails
    t.box('steel', .09, .25, 1.75, s * .12, .38, -2.15, { c: .025 });
    t.box('bone', .07, .17, .7, s * .185, .38, -1.72, { c: .025 });
  }
  t.box('glow', .08, .07, 1.7, 0, .38, -2.14, { c: 0 });
  for (let i = 0; i < 4; i++) t.box('iron', .36, .31, .09, 0, .38, -1.52 - i * .33, { c: .04 });
  t.box('paint', .42, .36, .2, 0, .38, -2.86, { c: .06 }); t.box('iron', .46, .12, .1, 0, .38, -2.94, { c: .02 });
  return [hull, pivot('turret', 0, 1.3, .42, t.mesh('turretMesh'), muzzle(0, .38, -3.05))];
}

/* ---------------------------------------------------------------- infantry */

function leg(team, s, big, kind) {
  const k = new Kit(team, { ao: .7 }), w = big ? 1.42 : 1, engineer = kind === 'engineer';
  k.ball('iron', .105 * w, 0, 0, 0, 0);
  k.bar('cast', [0, -.02, 0], [0, -.46, -.03], .15 * w, .17 * w);
  k.box(engineer ? 'hazard' : 'bone', .17 * w, .3, .1, s * .02, -.21, -.1 * w, { c: .03, tx: 1.15 });
  k.box('paint', .05, .28, .16 * w, s * .1 * w, -.21, 0, { c: .015 });
  k.box(big ? 'paint' : 'bone', .17 * w, .15, .12, 0, -.47, -.1 * w, { c: .04 }); k.box('glow', .09 * w, .03, .02, 0, -.47, -.166 * (big ? 1.2 : 1), { c: 0 });
  k.bar('iron', [0, -.46, -.02], [0, -.9, .03], .13 * w, .14 * w);
  k.box('bone', .18 * w, .32, .11, 0, -.69, -.07 * w, { c: .035, tx: 1.12 }); k.box('cast', .15 * w, .28, .12, 0, -.7, .08 * w, { c: .04 });
  k.box('iron', .18 * w, .13, .34 * (big ? 1.15 : 1), 0, -.935, -.06, { c: .035, tz: .8 }); k.box('steel', .15 * w, .06, .1, 0, -.92, -.22 * (big ? 1.1 : 1), { c: .02 });
  return k.mesh(s < 0 ? 'legLMesh' : 'legRMesh');
}
function arm(k, s, shoulder, elbow, hand, w, mat = 'bone') {
  k.ball('iron', w * .62, ...shoulder, 0); k.bar('cast', shoulder, elbow, w, w); k.ball('iron', w * .6, ...elbow, 0);
  k.bar('cast', elbow, hand, w * .92, w * .92);
  const on = t => elbow.map((v, i) => v + (hand[i] - v) * t); k.bar(mat, on(.12), on(.66), w * 1.26, w * 1.26, { c: .03 }); k.bar('paint', on(.7), on(.8), w * 1.12, w * 1.12, { c: .015 }); k.box('rubber', w * 1.05, w * 1.05, w * 1.15, ...hand, { c: .025 });
}
function soldier(kind, team) {
  const k = new Kit(team, { ao: .45 }), heavy = kind === 'heavy', engineer = kind === 'engineer';
  let tip;
  if (kind === 'assault') {
    k.box('cast', .4, .18, .27, 0, 1.03, 0); k.box('paint', .15, .24, .06, 0, .99, -.15, { c: .02 }); k.box('iron', .31, .2, .22, 0, 1.18, 0);
    for (const s of LR) k.box('iron', .1, .14, .16, s * .23, 1.04, 0, { c: .02 });
    k.box('cast', .44, .4, .33, 0, 1.42, 0, { tx: 1.22, c: .06 });
    for (const s of LR) { k.box('bone', .25, .3, .1, s * .135, 1.45, -.18, { c: .035, tx: 1.1, ry: -s * .22, rx: .06 }); k.box('shade', .16, .09, .08, s * .08, 1.25, -.15, { c: .02 }); }
    k.box('glow', .035, .22, .03, 0, 1.45, -.235, { c: 0 });
    k.cyl('iron', .12, .1, 0, 1.61, 0, { n: 8 });
    // Flight helmet, two cheek vanes, swept optical strip and fabric collar.
    k.mats.silk=[team?0x781631:0xf03f13,.0,.64,.08]
    k.ball('iron',.189,0,1.849,-.037,2)
    k.at(0,1.876,-.052,-.18,0,0,()=>{
      k.cyl('bone',.201,.128,0,.025,0,{n:18,c:.04,top:.76})
      k.box('paint',.093,.086,.31,0,.095,.015,{c:.035})
      k.box('glass',.355,.147,.223,0,-.034,-.085,{c:.064,tx:1.15})
      for(const f of LR){
        k.bar('glow',[0,-.049,-.205],[f*.153,.009,-.17],.041,.024,{c:.008})
        k.bar('bone',[f*.091,-.156,-.126],[f*.201,.033,-.08],.06,.085,{c:.021})
        k.bar('paint',[f*.164,.06,0],[f*.22,.172,.276],.06,.092,{c:.019})
        k.cyl('glow',.04,.04,.193*f,-.02,.011,{axis:'x',n:12})
      }
    })
    k.cyl('silk',.244,.15,0,1.585,-.02,{n:14,top:.85,c:.024,rx:.15})
    k.bar('silk',[-.24,1.69,.088],[.139,1.62,-.17],.138,.112,{c:.025})
    for(const f of LR){
      k.ball('paint',.16,f*.35,1.526,-.015,1)
      k.bar('bone',[f*.29,1.598,-.155],[f*.458,1.61,.118],.172,.143,{c:.042})
      k.bar('glow',[f*.388,1.635,-.157],[f*.466,1.64,.058],.035,.085)
      k.bar('deep',[f*.201,1.25,.29],[f*.439,1.82,.35],.096,.113)
      k.bar('bone',[f*.228,1.37,.29],[f*.485,1.81,.37],.119,.128,{c:.035})
    }
    k.box('iron', .4, .44, .18, 0, 1.43, .25, { c: .05 });
    for (const s of LR) { k.cyl('cast', .085, .42, s * .13, 1.24, .37, { n: 8, c: .03 }); k.cyl('glow', .089, .05, s * .13, 1.5, .37, { n: 8 }); k.cyl('copper', .06, .1, s * .13, 1.15, .37, { n: 8, top: .7 }); }
    k.box('paint', .1, .3, .05, 0, 1.46, .36, { c: .015 });
    arm(k, 1, [.38, 1.48, 0], [.45, 1.28, .04], [.17, 1.306, -.24], .12); arm(k, -1, [-.38, 1.48, 0], [-.36, 1.218, -.2], [.04, 1.362, -.56], .12);
    k.at(.13, 1.43, 0, 0, .04, 0, () => {
      k.box('iron', .085, .15, .52, 0, 0, -.32, { c: .025 }); k.box('bone', .1, .1, .34, 0, .05, -.42, { c: .03 }); k.box('cast', .07, .14, .22, 0, -.02, .03, { c: .03, tz: .7 });
      k.box('paint', .065, .2, .1, 0, -.15, -.36, { rx: -.2 }); k.box('steel', .05, .06, .42, 0, .03, -.78, { c: .015 }); k.box('iron', .09, .09, .12, 0, .03, -1.0, { c: .02 });
      k.box('iron', .05, .07, .18, 0, .14, -.3, { c: .015 }); k.box('glow', .106, .025, .24, 0, .03, -.42, { c: 0 });
    });
    tip = [.09, 1.46, -1.1];
  } else if (engineer) {
    k.box('cast', .42, .18, .3, 0, 1.03, 0); k.box('iron', .33, .2, .24, 0, 1.18, 0);
    for (const s of LR) { k.box('hazard', .13, .18, .2, s * .25, 1.0, 0, { c: .025 }); k.box('black', .14, .04, .21, s * .25, 1.03, 0, { c: 0 }); }
    k.box('cast', .46, .4, .34, 0, 1.42, 0, { tx: 1.15, c: .07 }); k.box('hazard', .42, .27, .1, 0, 1.46, -.17, { c: .04, tx: 1.1 });
    for (const s of LR) k.box('black', .06, .3, .115, s * .12, 1.45, -.17, { c: .01, rz: s * .25 });
    k.box('glow', .1, .06, .03, 0, 1.42, -.235, { c: 0 }); k.cyl('iron', .13, .1, 0, 1.6, 0, { n: 8 });
    // round welding helmet with brim and lamp
    k.cyl('bone', .185, .24, 0, 1.68, 0, { n: 10, c: .05 }); k.cyl('hazard', .2, .13, 0, 1.87, 0, { n: 10, c: .04, top: .78 }); k.cyl('hazard', .245, .035, 0, 1.86, -.02, { n: 10 });
    k.box('glass', .25, .12, .06, 0, 1.78, -.165, { c: .02 }); k.box('glow', .2, .025, .03, 0, 1.765, -.2, { c: 0 }); k.box('warm', .09, .07, .06, 0, 1.94, -.18, { c: .01 }); k.box('black', .06, .03, .34, 0, 2.005, 0, { c: 0 });
    for (const s of LR) { k.box('paint', .22, .18, .3, s * .4, 1.52, 0, { c: .06, rz: -s * .25 }); k.box('hazard', .06, .03, .24, s * .4, 1.62, 0, { c: 0, rz: -s * .25 }); }
    // field forge on the back, crane arm folded over the right shoulder
    k.box('hazard', .58, .56, .3, 0, 1.4, .34, { c: .05 }); k.box('iron', .62, .1, .34, 0, 1.38, .34, { c: .02 }); k.stripes(.5, .12, 0, 1.2, .5, { ry: Math.PI });
    k.box('cast', .5, .06, .24, 0, 1.69, .34); k.emblem(.1, -.12, 1.725, .34, { h: .012 });
    for (const s of LR) k.cyl('steel', .07, .5, s * .34, 1.16, .36, { n: 8, c: .02 });
    k.cyl('iron', .09, .14, .2, 1.66, .34, { n: 8 }); k.bar('hazard', [.2, 1.8, .36], [.44, 2.04, .1], .08, .1); k.ball('iron', .07, .44, 2.03, .1, 0);
    k.bar('steel', [.44, 2.02, .1], [.46, 1.86, -.34], .055, .07); k.box('iron', .1, .07, .1, .46, 1.85, -.37); for (const s of LR) k.bar('steel', [.46 + s * .035, 1.84, -.4], [.46 + s * .06, 1.77, -.5], .025, .04, { c: 0 });
    arm(k, 1, [.38, 1.46, 0], [.46, 1.16, .02], [.2, 1.14, -.26], .125, 'hazard'); arm(k, -1, [-.38, 1.46, 0], [-.4, 1.15, -.18], [.02, 1.14, -.5], .125, 'hazard');
    k.at(.15, 1.2, 0, 0, .05, 0, () => { // plasma cutter
      k.box('hazard', .14, .18, .36, 0, 0, -.3, { c: .04 }); k.box('black', .145, .05, .2, 0, .02, -.3, { c: 0 }); k.cyl('steel', .06, .3, 0, 0, -.62, { axis: 'z', n: 8 });
      k.ring('iron', .1, .035, .06, 0, 0, -.7, { n: 8, rx: Math.PI / 2 }); k.cyl('glow', .035, .22, 0, 0, -.84, { axis: 'z', n: 6, top: .4 }); k.cyl('glow', .05, .16, 0, .12, -.3, { axis: 'z', n: 6 });
    });
    tip = [.1, 1.2, -1.0];
  } else {
    // siege suit: no neck, shoulders like gate towers, drum on the back
    k.box('iron', .6, .24, .4, 0, 1.04, 0, { c: .06 }); k.box('paint', .22, .3, .08, 0, .99, -.22, { c: .03 }); k.box('cast', .52, .16, .36, 0, 1.2, 0);
    k.box('cast', .74, .5, .5, 0, 1.49, 0, { tx: 1.12, c: .09 });
    k.box('bone', .66, .34, .14, 0, 1.5, -.27, { c: .06, tx: 1.14, rx: .1 }); k.box('iron', .5, .05, .1, 0, 1.3, -.26, { c: .02 }); k.emblem(.11, 0, 1.5, -.35, { rx: Math.PI / 2 + .1, h: .02 });
    k.form('bone', [[-.24, 1.8], [-.2, 1.7], [.18, 1.7], [.22, 1.86], [.06, 1.98], [-.14, 1.96]], .34, 0, 0, 0, { axis: 'x', c: .05 }); k.box('iron', .36, .1, .16, 0, 1.78, -.17, { c: .02 }); k.box('glow', .28, .035, .04, 0, 1.79, -.25, { c: 0 });
    k.box('cast', .5, .14, .12, 0, 1.75, .18, { c: .04 });
    for (const s of LR) k.at(s * .56, 1.62, 0, 0, 0, -s * .14, () => {
      k.box('bone', .36, .36, .54, 0, 0, 0, { c: .09, tx: .72, tz: .82 }); k.box('paint', .375, .1, .46, 0, -.08, 0, { c: .02 }); k.box('iron', .2, .04, .34, 0, .18, 0, { c: .01 }); k.box('glow', .05, .03, .28, 0, .205, 0, { c: 0 });
    });
    k.cyl('iron', .29, .46, 0, 1.46, .44, { axis: 'x', n: 12, c: .04 }); for (const s of LR) { k.cyl('paint', .23, .06, s * .24, 1.46, .44, { axis: 'x', n: 12 }); k.cyl('glow', .1, .04, s * .28, 1.46, .44, { axis: 'x', n: 8 }); }
    k.box('steel', .3, .5, .12, 0, 1.46, .27); for (const s of LR) { k.cyl('copper', .07, .26, s * .28, 1.76, .3, { n: 8, c: .02 }); k.cyl('molten', .045, .02, s * .28, 2.02, .3, { n: 8 }); }
    arm(k, 1, [.54, 1.5, 0], [.62, 1.14, .06], [.4, 1.02, -.26], .18); arm(k, -1, [-.54, 1.5, 0], [-.52, 1.16, -.22], [.1, 1.14, -.58], .18);
    k.at(.32, 1.0, 0, 0, .04, 0, () => { // rotary cannon
      k.box('iron', .26, .28, .5, 0, 0, -.28, { c: .06 }); k.box('bone', .28, .14, .36, 0, .1, -.32, { c: .04 }); k.box('glow', .285, .03, .26, 0, .0, -.3, { c: 0 });
      k.cyl('cast', .13, .1, 0, 0, -.58, { axis: 'z', n: 10 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.cyl('steel', .034, .62, cos(a) * .075, sin(a) * .075, -.92, { axis: 'z', n: 6 }); }
      k.cyl('iron', .125, .06, 0, 0, -.92, { axis: 'z', n: 10 }); k.cyl('paint', .13, .08, 0, 0, -1.18, { axis: 'z', n: 10 }); k.box('steel', .05, .16, .05, 0, .2, -.42, { c: .01 }); k.box('rubber', .2, .05, .05, -.06, .28, -.42, { c: .01 });
      k.bar('copper', [.1, .05, -.1], [.12, .3, .34], .1, .06);
    });
    tip = [.27, 1.0, -1.26];
  }
  const x = heavy ? .22 : .14;
  const accessories=[]
  if(kind==='assault'){
    const cloth=new Kit(team)
    cloth.mats.silk=k.mats.silk
    cloth.bar('silk',[0,0,0],[-.19,.096,.39],.18,.055,{c:.018})
    cloth.bar('silk',[-.19,.096,.38],[-.24,.076,.79],.168,.046,{c:.016})
    cloth.bar('silk',[-.24,.076,.779],[-.41,.175,1.07],.139,.032,{c:.012})
    cloth.bar('silk',[-.15,.083,.29],[-.038,-.104,.922],.078,.04,{c:.013})
    accessories.push(pivot('scarf',-.21,1.65,.107,cloth.mesh('silk')))
  }
  return [...accessories,k.mesh('torso'), ...LR.map(s => pivot(s < 0 ? 'legL' : 'legR', s * x, 1, 0, leg(team, s, heavy, kind))), muzzle(...tip)];
}

/* ---------------------------------------------------------------- drone */

function drone(team) {
  const k = new Kit(team, { ao: .3 });
  k.form('cast', [[0, -.72], [.24, -.3], [.22, .34], [.1, .62], [-.1, .62], [-.22, .34], [-.24, -.3]], .2, 0, .2, 0, { c: .04, top: .8 });
  k.form('bone', [[0, -.8], [.2, -.3], [.17, .2], [-.17, .2], [-.2, -.3]], .1, 0, .36, 0, { c: .03, top: .72 });
  k.box('paint', .07, .03, .62, 0, .465, -.14, { c: 0 }); k.ball('iron', .12, 0, .25, -.6, 1); k.ball('glow', .075, 0, .25, -.67, 1);
  for (const s of LR) {
    k.bar('iron', [s * .15, .3, 0], [s * .4, .3, .04], .1, .22);
    k.ring('bone', .37, .07, .16, s * .53, .22, .04, { n: 12, c: .02 }); k.ring('paint', .375, .075, .05, s * .53, .28, .04, { n: 4, from: s > 0 ? -.12 : .38, to: s > 0 ? .12 : .62 });
    k.ring('glow', .305, .03, .03, s * .53, .3, .04, { n: 12 }); k.cyl('iron', .075, .16, s * .53, .22, .04, { n: 8 });
    for (let i = 0; i < 3; i++) k.box('steel', .05, .012, .25, s * .53 + sin(i * TAU / 3) * .17, .33, .04 + cos(i * TAU / 3) * .17, { c: 0, ry: i * TAU / 3, rz: .3 });
    k.form('paint', [[.3, .34], [.62, .34], [.8, .64], [.64, .64]], .035, s * .15, 0, 0, { axis: 'x' }); k.box('molten', .07, .07, .03, s * .07, .3, .63, { c: 0 });
    k.box('steel', .04, .04, .42, s * .09, .13, -.42, { c: .01 });
  }
  k.box('iron', .26, .13, .34, 0, .15, -.1, { c: .03 }); for (const s of LR) k.bar('steel', [s * .12, .16, .16], [s * .2, .01, .2], .03); k.emblem(.1, 0, .42, .34, { h: .015 });
  return [k.mesh('body'), muzzle(0, .13, -.68)];
}

/* ---------------------------------------------------------------- structures */

const oct = (r, t = .5) => ngon(8, r, t);
function door(k, w, h, z, mat = 'warm') { // portal facing -Z, standing on y = 0
  for (const s of LR) { k.box('iron', .26, h + .2, .5, s * (w / 2 + .12), h / 2, z, { c: .05 }); k.box('glow', .06, h * .7, .04, s * (w / 2 + .12), h * .55, z - .26, { c: 0 }); }
  k.box('iron', w + .5, .34, .56, 0, h + .16, z, { c: .06 }); k.stripes(w + .2, .18, 0, h + .16, z - .29);
  k.box(mat, w, .12, .04, 0, h - .12, z + .04, { c: 0 });
  const n = Math.ceil(h / .34); for (let i = 0; i < n; i++) k.box(i % 2 ? 'cast' : 'steel', w, h / n * .9, .1, 0, (i + .5) * h / n - .08, z + .08, { c: .015 });
}

function hq(team) {
  const k = new Kit(team);
  k.form('iron', oct(4.98), .42, 0, 0, 0, { c: .1 }); k.form('cast', oct(4.5), .3, 0, .4, 0, { c: .05 }); k.ring('glow', 4.62, .1, .05, 0, .4, 0, { n: 8, from: 1 / 16, to: 17 / 16, gap: .06 });
  // seven leaves of sloped ceramic around the keep; the eighth side is the gate
  k.round(8, 3.62, i => {
    if (i === 0) return;
    k.box('bone', 2.35, 1.75, .6, 0, 1.45, 0, { c: .1, tx: .74, sz: .62 }); k.box(i % 2 ? 'paint' : 'shade', 1.1, .85, .12, 0, 1.4, -.07, { c: .04, rx: .32, tx: .86 });
    k.box('iron', .8, .1, .05, 0, 1.2, -.2, { c: 0, rx: .32 }); k.box('iron', .8, .1, .05, 0, 1.45, -.117, { c: 0, rx: .32 });
  });
  k.round(8, 4.02, i => { k.box('cast', .34, 2.5, .62, 0, 1.6, 0, { c: .07, sz: .8, tz: .7 }); k.box('glow', .08, 1.7, .05, 0, 1.65, .14, { c: 0, rx: .342 }); }, .5);
  k.at(0, .4, 0, 0, 0, 0, () => door(k, 1.5, 1.7, -3.75)); k.box('cast', 2, .44, 1.5, 0, .22, -4.2, { c: .05, tz: .35, sz: .4 });
  k.form('cast', oct(3.1), 1.0, 0, 2.1, 0, { c: .1, top: .92 });
  k.form('bone', oct(3.25), .3, 0, 2.95, 0, { c: .08 }); k.ring('glow', 2.98, .06, .07, 0, 2.82, 0, { n: 8, from: 1 / 16, to: 17 / 16 });
  // bridge: a prow of lit glass looking out over the canyon
  const prow = [[0, -3.5], [1.7, -2.35], [1.9, .3], [-1.9, .3], [-1.7, -2.35]];
  k.form('iron', prow, .3, 0, 3.2, 0, { c: .06 }); k.form('warm', prow.map(([x, z]) => [x * .93, z * .95]), .34, 0, 3.5, 0); k.form('bone', prow.map(([x, z]) => [x * 1.04, z * 1.04]), .34, 0, 3.82, 0, { c: .09, top: .86 });
  for (let i = -4; i <= 4; i++) if (i) k.box('iron', .07, .36, .1, i * .4, 3.67, -3.36 + abs(i) * .27, { c: 0, ry: -Math.sign(i) * .6 });
  k.box('paint', .5, .06, 1.5, 0, 4.14, -2.3, { c: .01 });
  // keep and roof deck, emblem readable from orbit
  k.form('cast', oct(2.1), .95, 0, 3.2, .75, { c: .08 }); k.form('iron', oct(2.28), .22, 0, 4.12, .75, { c: .06 }); k.form('deep', oct(1.98), .05, 0, 4.33, .75); k.ring('bone', 2.2, .2, .14, 0, 4.3, .75, { n: 8, from: 1 / 16, to: 17 / 16, gap: .07 });
  k.emblem(1.45, 0, 4.37, .75, { h: .06 });
  // sensor mast, off axis, for the skyline
  k.form('iron', ngon(6, .62), 1.2, 1.95, 3.1, 1.75, { c: .06 }); k.form('bone', ngon(6, .5), 1.5, 1.95, 4.2, 1.75, { c: .06, top: .62 }); k.ring('glow', .48, .1, .07, 1.95, 4.85, 1.75, { n: 6, from: 1 / 12, to: 13 / 12 });
  k.cyl('steel', .09, 1.35, 1.95, 5.65, 1.75, { n: 6, top: .5 }); for (const [y, w] of [[6.0, 1.1], [6.35, .75]]) k.box('iron', w, .05, .07, 1.95, y, 1.75, { c: 0 }); k.ball('glow', .1, 1.95, 6.92, 1.75, 0);
  k.at(-1.95, 4.2, 1.95, -.75, .7, 0, () => { k.cyl('iron', .16, .7, 0, -.6, 0, { n: 6 }); k.put(prism(ngon(10, .35), .34, { top: 2.5 }), 'bone', 0, .05, 0); k.cyl('deep', .8, .03, 0, .385, 0, { n: 10 }); k.cyl('steel', .03, .6, 0, .35, 0, { n: 5 }); k.ball('glow', .09, 0, .98, 0, 0); });
  for (const s of LR) { k.box('cast', .9, .7, 1.2, s * 2.55, 3.5, .3, { c: .09 }); k.grille(.7, .95, 6, s * 2.55, 3.88, .3); k.cyl('steel', .12, 2.2, s * 2.9, 1.2, 2.6, { n: 8, c: .03 }); }
  return [k.mesh('body')];
}

function power(team) {
  const k = new Kit(team), n12 = r => ngon(12, r);
  k.form('iron', n12(3.18), .4, 0, 0, 0, { c: .08 }); k.form('cast', n12(2.75), .5, 0, .38, 0, { c: .06 });
  k.round(3, 2.45, () => { k.box('cast', 1.5, .8, .9, 0, .85, 0, { c: .1, tz: .7, sz: .12 }); k.grille(1.15, .55, 5, 0, 1.28, .08); k.stripes(1.2, .18, 0, .72, -.44, { rx: .1 }); }, .5);
  k.form('iron', n12(1.75), .9, 0, .85, 0, { c: .08, top: .8 }); k.ring('glow', 2.3, .16, .06, 0, .88, 0, { n: 12, gap: .05 }); k.cyl('copper', 1.2, .5, 0, 1.7, 0, { n: 12, c: .06 });
  for (let i = 0; i < 4; i++) k.ring(i % 2 ? 'copper' : 'steel', 1.14 - i * .08, .25, .1, 0, 2.2 + i * .14, 0, { n: 12 });
  // the sun in a cage
  k.cyl('core', .42, 4.1, 0, 2.2, 0, { n: 10 }); k.ball('glow', 1.22, 0, 4.0, 0, 1); k.ball('core', .8, 0, 4.62, 0, 1);
  k.ring('bone', 1.82, .24, .24, 0, 3.88, 0, { n: 12, c: .05, gap: .03 }); k.ring('glow', 1.6, .07, .1, 0, 3.95, 0, { n: 12 });
  k.ring('steel', 1.56, .12, .14, 0, 5.02, 0, { n: 12 });
  // three ceramic claws
  k.round(3, 0, () => {
    const claw = [[-2.95, .4], [-2.2, .4], [-1.75, 2.1], [-1.82, 3.9], [-1.3, 5.5], [-.62, 6.5], [-.7, 6.95], [-1.2, 6.8], [-2.15, 5.5], [-2.72, 3.7]];
    for (let i = 0; i < 4; i++) { k.form(i % 2 ? 'shade' : 'bone', [claw[(10 - i) % 10], claw[9 - i], claw[i + 2], claw[i + 1]], .78 - i * .09, 0, 0, 0, { axis: 'x', c: .05 }); }
    k.form('paint', [[-2.98, 2.0], [-2.76, 3.6], [-2.58, 3.6], [-2.6, 2.0]], .4, 0, 0, 0, { axis: 'x', c: .03 });
    for (const s of LR) { k.bar('glow', [s * .37, 1.2, -2.5], [s * .37, 3.3, -2.28], .05, .12, { c: 0 }); k.bar('iron', [s * .52, .5, -2.3], [s * .3, 3.6, -2.2], .12, .2); }
    k.box('iron', .6, .4, .3, 0, 3.98, -1.86, { c: .05 }); k.box('iron', .34, .26, .34, 0, 6.72, -.72, { c: .05 }); k.box('glow', .1, .06, .9, 0, 6.02, -1.62, { c: 0, rx: -.97 });
  });
  k.ring('iron', .82, .3, .26, 0, 6.5, 0, { n: 9, c: .05 }); k.ring('glow', .56, .1, .12, 0, 6.6, 0, { n: 9 });
  for (const a of [.12, .45, .79]) k.at(0, 0, 0, 0, a * TAU, 0, () => { k.bar('steel', [2.5, .9, .6], [1.3, 2.0, .2], .16); k.bar('steel', [2.5, .9, .95], [1.3, 2.0, .5], .16); });
  return [k.mesh('body')];
}

function tower(team) {
  const k = new Kit(team), hex = (r, t = 0) => ngon(6, r, t);
  k.form('iron', hex(1.98), .28, 0, 0, 0, { c: .07 }); k.form('cast', hex(1.5), .3, 0, .26, 0, { c: .05 });
  k.round(3, 1.28, i => { k.box('bone', .8, 1.6, .62, 0, 1.05, 0, { c: .09, tx: .66, tz: .7, sz: .55 }); k.box('paint', .3, 1.1, .08, 0, 1.06, -.12, { c: .02, rx: .39 }); k.box('glow', .08, .9, .04, 0, 1.06, -.19, { c: 0, rx: .39 }); k.box('iron', 1.0, .26, .7, 0, .36, -.1, { c: .05 }); });
  k.round(3, 1.45, () => k.stripes(1.0, .2, 0, .44, 0, { rx: 0 }), .5);
  k.form('cast', hex(.85), 1.75, 0, .5, 0, { c: .05, top: .84 }); k.form('iron', ngon(12, 1.0), .26, 0, 2.1, 0, { c: .05 }); k.ring('glow', 1.03, .07, .07, 0, 2.18, 0, { n: 12 });
  const t = new Kit(team, { ao: .4 });
  t.cyl('steel', .72, .14, 0, 0, 0, { n: 12 });
  t.form('cast', [[-.45, -.75], [.45, -.75], [.72, -.1], [.62, .85], [.3, 1.1], [-.3, 1.1], [-.62, .85], [-.72, -.1]], .85, 0, .1, 0, { c: .08, top: .84 });
  t.form('bone', [[-.3, -.95], [.3, -.95], [.62, -.2], [.5, .5], [-.5, .5], [-.62, -.2]], .42, 0, .72, 0, { c: .08, top: .76 }); t.emblem(.28, 0, 1.15, -.16, { h: .03 });
  t.box('glow', .5, .08, .06, 0, .68, -.84, { c: .01 }); t.box('iron', .72, .5, .4, 0, .6, 1.05, { c: .07 }); t.grille(.55, .3, 3, 0, .86, 1.05);
  for (const s of LR) { // twin guns outboard
    t.box('iron', .3, .5, .8, s * .84, .55, -.05, { c: .07 }); t.box('paint', .16, .56, .62, s * 1.02, .55, 0, { c: .05, tz: .7 }); t.cyl('cast', .15, .62, s * .84, .55, -.7, { axis: 'z', n: 8, c: .03 });
    t.cyl('steel', .085, 1.0, s * .84, .55, -1.3, { axis: 'z', n: 8 }); t.cyl('iron', .14, .26, s * .84, .55, -1.72, { axis: 'z', n: 8, c: .03 }); for (let i = 0; i < 3; i++) t.cyl('glow', .105, .05, s * .84, .55, -1.12 - i * .17, { axis: 'z', n: 8 });
  }
  t.cyl('steel', .03, .62, .4, 1.1, .4, { n: 5 }); t.ball('glow', .05, .4, 1.72, .4, 0);
  return [k.mesh('body'), pivot('turret', 0, 2.32, 0, t.mesh('turretMesh'), muzzle(0, .55, -1.9))];
}

function barracks(team) {
  const k = new Kit(team);
  k.form('iron', [[-2.2, -2.7], [2.2, -2.7], [2.75, -2.1], [2.75, 2.1], [2.2, 2.7], [-2.2, 2.7], [-2.75, 2.1], [-2.75, -2.1]], .3, 0, 0, 0, { c: .07 });
  // vaulted hall, ribbed in ceramic
  const vault = (r, h) => [[-r, .25], [r, .25], [r, 1.1], [r * .74, 1.1 + h * .62], [r * .32, 1.1 + h], [-r * .32, 1.1 + h], [-r * .74, 1.1 + h * .62], [-r, 1.1]];
  k.form('cast', vault(1.62, 1.75), 4.5, 0, 0, .1, { axis: 'z', c: .05 });
  for (let i = 0; i < 4; i++) k.form(i === 0 ? 'paint' : 'bone', vault(1.82, 1.9), .52, 0, 0, -1.85 + i * 1.28, { axis: 'z', c: .08 });
  for (let i = 0; i < 3; i++) for (const s of LR) { k.box('glow', .05, .07, .66, s * 1.02, 2.46, -1.21 + i * 1.28, { c: 0, rz: -s * .7 }); k.box('warm', .06, .3, .42, s * 1.62, .95, -1.21 + i * 1.28, { c: 0 }); }
  k.box('iron', .96, .1, 4.3, 0, 3.02, .1, { c: .03 }); k.box('deep', 1.3, .08, 1.5, 0, 3.1, .72, { c: .02 }); k.emblem(.6, 0, 3.15, .72, { h: .05 });
  k.at(0, .22, 0, 0, 0, 0, () => door(k, 1.5, 1.55, -2.42)); k.box('cast', 1.9, .26, .6, 0, .13, -2.82, { c: .03, tz: .4, sz: .12 });
  // drop pods racked along both flanks
  for (const s of LR) for (let i = 0; i < 3; i++) k.at(s * 2.22, .28, -1.3 + i * 1.3, 0, 0, 0, () => {
    k.form('bone', ngon(6, .46), 1.0, 0, 0, 0, { c: .08 }); k.form('paint', ngon(6, .42), .42, 0, .98, 0, { c: .05, top: .5 }); k.box('glow', .04, .5, .2, s * .42, .55, 0, { c: 0 }); k.ring('iron', .5, .1, .12, 0, .28, 0, { n: 6 });
  });
  k.box('iron', .5, .9, .5, -.95, 2.9, 1.85, { c: .06 }); k.cyl('steel', .05, 1.2, -.95, 3.3, 1.85, { n: 6, top: .5 }); k.ball('glow', .08, -.95, 3.95, 1.85 - .0, 0).box('steel', .6, .04, .04, -.95, 3.7, 1.85, { c: 0 });
  return [k.mesh('body')];
}

function factory(team) {
  const k = new Kit(team);
  k.form('iron', [[-2.4, -2.5], [2.4, -2.5], [2.7, -2.2], [2.7, 2.2], [2.4, 2.5], [-2.4, 2.5], [-2.7, 2.2], [-2.7, -2.2]], .28, 0, 0, 0, { c: .06 });
  k.box('cast', 4.3, 2.3, 4.2, 0, 1.35, .2, { c: .1 });
  for (const s of LR) for (let i = 0; i < 4; i++) { k.box('bone', .3, 2.35, .62, s * 2.16, 1.4, -1.45 + i * 1.12, { c: .07, tx: .7 }); if (i < 3) k.box('warm', .06, .26, .34, s * 2.17, 1.8, -.9 + i * 1.12, { c: 0 }); }
  // saw-tooth roof with furnace light in the glazing
  for (let i = 0; i < 3; i++) k.at(0, 2.45, -1.75 + i * 1.32, 0, 0, 0, () => {
    k.form(i === 1 ? 'paint' : 'bone', [[0, 0], [1.3, 0], [1.3, .16], [.16, .98], [0, .98]], 3.5, -.25, 0, 0, { axis: 'x', c: .05 }); k.box('molten', 3.1, .46, .05, -.25, .5, -.02, { c: 0 }); for (let q = 0; q < 6; q++) k.box('iron', .08, .52, .09, -1.75 + q * .6, .5, -.03, { c: 0 });
  });
  // assembly mouth: the light of the forge inside, hazard jaws around it
  k.box('molten', 2.3, 1.45, .05, 0, 1.05, -1.93, { c: 0 }); for (let i = 0; i < 3; i++) k.box('iron', 2.4, .1, .08, 0, .75 + i * .45, -1.97, { c: 0 });
  for (const s of LR) { k.box('iron', .42, 2.0, .8, s * 1.4, 1.2, -2.05, { c: .07 }); k.stripes(1.7, .26, s * 1.4, 1.2, -2.47, { rz: Math.PI / 2 }); k.box('steel', .1, .08, 2.0, s * .7, .32, -2.5, { c: 0 }); }
  k.box('iron', 3.25, .46, .86, 0, 2.28, -2.05, { c: .08 }); k.stripes(2.9, .26, 0, 2.28, -2.5); k.box('glow', 2.5, .07, .05, 0, 2.0, -2.46, { c: 0 });
  // stacks and the overhead crane
  for (const z of [.55, 1.6]) { k.cyl('iron', .46, .5, 2.02, 2.3, z, { n: 8, c: .05 }); k.cyl('bone', .34, 1.7, 2.02, 2.7, z, { n: 8, c: .04, top: .86 }); k.cyl('paint', .345, .26, 2.02, 3.7, z, { n: 8 }); k.ring('iron', .4, .16, .34, 2.02, 4.35, z, { n: 8 }); k.cyl('molten', .25, .05, 2.02, 4.5, z, { n: 8 }); }
  k.cyl('iron', .36, 1.5, -2.25, .25, 1.55, { n: 8 }); k.cyl('hazard', .26, 3.0, -2.25, 1.6, 1.55, { n: 6, c: .04 }); k.box('iron', .7, .4, .7, -2.25, 4.62, 1.55, { c: .08 });
  k.bar('hazard', [-2.1, 4.72, 1.5], [-.55, 4.8, -1.5], .24, .28, { c: .04 }); for (let i = 1; i < 6; i++) k.box('black', .26, .3, .14, -2.1 + 1.55 * i / 6, 4.72 + .08 * i / 6, 1.5 - 3 * i / 6, { c: 0, ry: -.48 });
  k.cyl('steel', .03, .5, -.55, 4.22, -1.5, { n: 5 }); k.box('iron', .34, .16, .34, -.55, 4.18, -1.5, { c: .04 }); k.ball('glow', .09, -2.25, 4.9, 1.55, 0);
  k.box('deep', 1.2, .08, 1.0, 1.95, 2.52, -1.05, { c: .02 }); k.emblem(.46, 1.95, 2.57, -1.05, { h: .05 });
  return [k.mesh('body')];
}

/* ---------------------------------------------------------------- entry */

const makers = { tank, drone, hq, power, tower, barracks, factory, assault: t => soldier('assault', t), engineer: t => soldier('engineer', t), heavy: t => soldier('heavy', t) };
export const kinds = Object.keys(makers);
const bank = new Map();
export function model(kind, team = 0) {
  const side = team ? 1 : 0, key = kind + side;
  if (!makers[kind]) throw new Error('FRONTLINE: unknown model ' + kind);
  if (!bank.has(key)) { const g = new T.Group(); g.name = kind; g.userData = { kind, team: side }; g.add(...makers[kind](side)); bank.set(key, g); }
  return bank.get(key).clone(true);
}
