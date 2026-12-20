// FRONTLINE first-person weapons, built straight in camera space: camera.add(weapon(kind, team)).
// For a 70 degree vertical field of view looking down -Z; sits low right, centre of the screen stays clear.
// Parts: 'muzzle' (flash and tracer origin), 'spin' (heavy: rotate on z). Move the returned group for sway and recoil.
import * as T from 'three';
import { Kit } from './models.js';

const TAU = Math.PI * 2, { sin, cos } = Math, LR = [-1, 1];
const node = (name, x, y, z, ...kids) => { const g = new T.Group(); g.name = name; g.position.set(x, y, z); if (kids.length) g.add(...kids); return g; };

// Armoured glove closed around a grip at the origin; the forearm leaves towards `to`.
function glove(k, x, y, z, to, s, shell = 'bone') {
  k.at(x, y, z, 0, 0, 0, () => {
    k.box('rubber', .062, .085, .07, 0, 0, 0, { c: .016 });
    for (let i = 0; i < 4; i++) { const v = .03 - i * .021; k.box('rubber', .03, .018, .05, -s * .03, v, -.028, { c: .006 }); k.box(shell, .012, .014, .026, -s * .047, v, -.026, { c: .004 }); }
    k.box('rubber', .022, .022, .06, s * .022, .05, -.012, { c: .007, rx: .2 });
    k.box(shell, .05, .02, .06, s * .012, .048, .022, { c: .007 }); k.box('glow', .02, .004, .03, s * .012, .06, .022, { c: 0 });
    const at = t => to.map(v => v * t);
    k.bar('rubber', [0, 0, .02], to, .062, .062, { c: .015 }); k.bar('cast', at(.22), at(.34), .08, .08, { c: .012 }); k.bar(shell, at(.38), at(.95), .094, .09, { c: .018 });
    k.bar('paint', at(.46), at(.56), .098, .094, { c: .016 });
  });
}
const bolt = (k, x, y, z) => k.cyl('steel', .006, .004, x, y, z, { axis: 'x', n: 6 });
function barrelSlots(k, w, y, z0, n, step) { for (const s of LR) for (let i = 0; i < n; i++) k.box('black', .004, .014, step * .55, s * w, y, z0 - i * step, { c: 0, rx: .5 }); }

function assault(team) {
  const k = new Kit(team, { ao: .6 });
  // Kestrel's split-wing arc rifle. Ceramics wrap two independent charge rails.
  k.mats.orange=[0xff5b18,.15,.34,0]
  k.mats.cobalt=[0x1449bc,.3,.28,0]
  k.mats.aqua=[0x27fffb,.15,.21,1.25]
  const rib=(m,seq,width,x=0,c=.004)=>k.form(m,seq,width,x,0,0,{axis:'x',c})
  rib('iron',[[.13,.035],[.09,.078],[-.44,.062],[-.57,.024],[-.51,-.032],[-.05,-.058],[.1,-.018]],.066)
  rib('cobalt',[[.1,.072],[.012,.089],[-.21,.075],[-.16,-.013],[-.015,-.078],[.14,-.007]],.08)
  rib('steel',[[.071,.084],[-.36,.092],[-.39,.078],[.06,.072]],.055)
  k.cyl('black',.033,.388,0,.025,-.624,{axis:'z',n:16})
  k.cyl('aqua',.0335,.138,0,.025,-.632,{axis:'z',n:16})
  for(const s of LR){
    const x=s*.04
    rib('bone',[[.117,.07],[.016,.08],[-.099,.072],[-.186,-.011],[-.058,.021],[.108,.002]],.014,x)
    rib('orange',[[-.052,.07],[-.09,.07],[-.15,.014],[-.073,.048]],.003,x*1.2,.001)
    rib('black',[[.092,.024],[.053,.027],[-.021,.014],[-.009,.003],[.102,-.008]],.004,x*1.19,.001)
    rib('aqua',[[.072,.021],[.044,.021],[.001,.012],[.08,.012]],.002,x*1.26,0)
    // floating forearm cowling with lower vents
    rib('deep',[[-.12,.073],[-.53,.068],[-.64,.014],[-.51,-.018],[-.176,-.018]],.017,x*.88)
    rib('bone',[[-.166,.083],[-.445,.092],[-.59,.054],[-.51,.034],[-.261,.038],[-.211,.021]],.016,x)
    rib('cobalt',[[-.32,.086],[-.445,.093],[-.566,.059],[-.49,.061]],.007,x*1.16,.001)
    rib('orange',[[-.463,.086],[-.528,.079],[-.569,.046],[-.506,.06]],.006,x*1.2,.001)
    k.box('aqua',.007,.012,.303,x*1.08,.017,-.35,{c:.002})
    for(let j=0;j<6;j++){
      k.box('iron',.007,.033,.011,x*1.18,.018,-.255-j*.038,{rx:-.45,c:.001})
      k.box('black',.005,.019,.012,x*1.207,.058,-.219-j*.019,{rx:-.47,c:.001})
    }
    for(const [y,z] of [[.045,.073],[.058,-.043],[.053,-.331],[.066,-.421]])bolt(k,x*1.2,y,z)
    // folded fins at the muzzle
    rib('cobalt',[[-.65,.054],[-.746,.082],[-.86,.063],[-.79,.024],[-.708,-.002]],.018,x*.87)
    k.box('glow',.004,.01,.114,x*1.10,.048,-.757,{c:.002,rx:.14})
    k.bar('orange',[x,.059,-.804],[x,.068,-.753],.012,.014)
  }
  for(let j=0;j<9;j++)k.box('cast',.053,.009,.012,0,.092,-.185-j*.023,{c:.002})
  for(let j=0;j<5;j++)k.cyl('iron',.036,.008,0,.025,-.58-j*.023,{axis:'z',n:16})
  k.cyl('cast',.045,.105,0,.025,-.752,{axis:'z',n:12,c:.008})
  k.cyl('orange',.046,.025,0,.025,-.79,{axis:'z',n:12,c:.003})
  k.cyl('black',.034,.051,0,.025,-.827,{axis:'z',n:12})
  k.box('iron',.076,.094,.044,0,.028,.122,{c:.016})
  k.box('cobalt',.072,.082,.044,0,.028,.132,{c:.013})
  // Suspended optical sight, with beveled asymmetric posts.
  k.box('iron',.083,.019,.115,0,.098,-.111,{c:.004})
  for(const s of LR){
    k.bar('iron',[s*.032,.098,-.098],[s*.043,.136,-.111],.016,.042,{c:.003})
    k.bar('cobalt',[s*.043,.136,-.111],[s*.031,.161,-.114],.015,.039,{c:.003})
    k.box('orange',.014,.009,.034,s*.043,.137,-.111,{c:.002})
    k.box('aqua',.006,.01,.005,s*.032,.108,-.078,{c:.001})
  }
  k.box('bone',.07,.012,.038,0,.162,-.115,{c:.003})
  k.box('glow',.006,.006,.002,0,.132,-.119,{c:.001})
  k.box('iron',.062,.044,.025,0,.094,.038,{rx:-.52,c:.006})
  k.box('glass',.055,.033,.007,0,.098,.05,{rx:-.52,c:.003})
  // Inset locking rails, white wing chevrons and recessed receiver fasteners.
  for(const s of LR){
    k.box('steel',.004,.012,.081,s*.042,.046,.058,{rx:.09,c:.001})
    for(let i=0;i<3;i++){
      const z=.064-i*.017
      k.box('cobalt',.003,.023,.009,s*.048,.047,z,{rx:-.54,c:.001})
    }
    for(let i=0;i<5;i++){
      const z=-.148-.017*i
      k.box('copper',.005,.014,.004,s*.05,.039,z,{rx:.48,c:.001})
    }
    k.cyl('black',.018,.012,s*.042,.034,-.032,{axis:'x',n:20})
    k.cyl('steel',.015,.014,s*.042,.034,-.032,{axis:'x',n:20})
    k.cyl('iron',.011,.015,s*.042,.034,-.032,{axis:'x',n:8})
    k.cyl('aqua',.005,.016,s*.042,.034,-.032,{axis:'x',n:8})
    k.box('iron',.014,.022,.083,s*.034,.098,-.113,{c:.004})
    for(let i=0;i<5;i++)k.box('steel',.003,.008,.004,s*.041,.101,-.09-.011*i,{c:.0006})
  }
  const cell=new Kit(team)
  cell.box('iron',.063,.153,.095,0,-.081,-.105,{rx:-.13,c:.008})
  cell.box('paint',.071,.119,.099,0,-.107,-.099,{rx:-.13,c:.01})
  cell.box('rubber',.081,.028,.113,0,-.17,-.091,{rx:-.13,c:.006})
  for(let i=0;i<3;i++)cell.box('glow',.003,.049,.006,-.036,-.107,-.124+i*.016,{rx:-.13,c:.001})

  glove(k, .004,-.085,.025,[.1,-.16,.24],1)
  // The support hand wraps the fore-end, with articulated knuckle plates and a wrist clasp.
  const arm=new Kit(team)
  arm.mats.orange=k.mats.orange
  arm.bar('rubber',[-.027,-.045,-.39],[-.197,-.238,-.166],.079,.082,{c:.022})
  arm.bar('paint',[-.106,-.13,-.288],[-.20,-.232,-.16],.108,.108,{c:.031})
  arm.bar('bone',[-.128,-.154,-.262],[-.17,-.20,-.208],.115,.115,{c:.034})
  arm.bar('orange',[-.098,-.122,-.30],[-.114,-.139,-.282],.114,.112,{c:.028})
  arm.bar('iron',[-.072,-.098,-.327],[-.102,-.13,-.294],.107,.103,{c:.024})
  arm.box('rubber',.116,.064,.124,-.009,-.046,-.405,{c:.023,rx:.08})
  for(let i=0;i<4;i++){
    const z=-.452+i*.029,y=-.024-i*.004
    arm.box('rubber',.03,.055,.027,-.056,y,z,{c:.009,rz:.08})
    arm.box('bone',.009,.026,.022,-.072,y-.004,z,{c:.003,rz:.08})
    arm.box('paint',.02,.024,.023,-.057,y+.023,z,{c:.006})
  }
  arm.bar('rubber',[-.058,-.051,-.346],[-.066,.017,-.372],.039,.04,{c:.012})
  arm.bar('orange',[-.067,-.026,-.354],[-.073,.014,-.37],.025,.036,{c:.009})
  return {at:[.218,-.202,-.421],turn:[.041,.131,-.08],tip:[0,.025,-.865],
    parts:[k.mesh('frame'),cell.mesh('cell'),arm.mesh('support')]};

}

function engineer(team) {
  const k = new Kit(team, { ao: .6 });
  k.form('iron', [[.1, -.04], [.1, .05], [-.36, .05], [-.4, .0], [-.34, -.06], [0, -.06]], .08, 0, 0, 0, { axis: 'x', c: .01 });
  k.form('hazard', [[.11, .01], [.1, .085], [.02, .1], [-.24, .1], [-.31, .05], [-.29, .01]], .1, 0, 0, 0, { axis: 'x', c: .014 });
  for (const s of LR) { // chevrons, cell window, fasteners
    for (let i = 0; i < 3; i++) k.form('black', [[-.175 - i * .034, .024], [-.192 - i * .034, .024], [-.172 - i * .034, .084], [-.155 - i * .034, .084]], .003, s * .05, 0, 0, { axis: 'x' });
    k.box('cast', .014, .046, .13, s * .049, .05, -.05, { c: .005 }); k.box('black', .004, .032, .11, s * .057, .05, -.05, { c: 0 }); for (let i = 0; i < 4; i++) k.box(i < 3 ? 'glow' : 'deep', .004, .022, .02, s * .0595, .05, -.01 - i * .027, { c: 0 });
    bolt(k, s * .05, .03, .085); bolt(k, s * .05, .07, .07); k.box('steel', .006, .012, .26, s * .041, -.03, -.16, { c: 0 });
  }
  // plasma bottle under a roll cage
  k.cyl('core', .026, .17, 0, .128, -.12, { axis: 'z', n: 10 }); for (const z of [-.03, -.21]) k.cyl('iron', .034, .024, 0, .128, z, { axis: 'z', n: 10, c: .005 }); for (let i = 0; i < 3; i++) k.cyl('steel', .029, .006, 0, .128, -.08 - i * .04, { axis: 'z', n: 10 });
  for (const s of LR) k.bar('steel', [s * .036, .1, .0], [s * .036, .1, -.25], .008); k.bar('copper', [-.03, .12, -.22], [-.034, .03, -.36], .014, .014, { c: .003 });
  // focusing coils and the three-jaw emitter
  k.cyl('cast', .045, .12, 0, .01, -.43, { axis: 'z', n: 10, c: .008 }); for (let i = 0; i < 4; i++) k.cyl(i % 2 ? 'iron' : 'copper', .055 - i * .003, .022, 0, .01, -.4 - i * .03, { axis: 'z', n: 12, c: .004 });
  k.cyl('steel', .022, .2, 0, .01, -.58, { axis: 'z', n: 10 }); k.cyl('core', .013, .14, 0, .01, -.7, { axis: 'z', n: 8 }); k.cyl('glow', .027, .014, 0, .01, -.6, { axis: 'z', n: 10 }); k.cyl('glow', .027, .014, 0, .01, -.64, { axis: 'z', n: 10 });
  for (let i = 0; i < 3; i++) k.at(0, .01, 0, 0, 0, i * TAU / 3 + Math.PI, () => { k.form('bone', [[-.5, .03], [-.52, .052], [-.66, .058], [-.79, .026], [-.8, .015], [-.66, .038]], .026, 0, 0, 0, { axis: 'x', c: .004 }); k.box('paint', .028, .006, .06, 0, .056, -.61, { c: 0 }); });
  // gauge the player reads, grip, shoulder brace
  k.cyl('iron', .03, .018, -.012, .11, .07, { axis: 'z', n: 10, c: .004 }); k.cyl('glass', .024, .004, -.012, .11, .08, { axis: 'z', n: 10 }); for (let i = 0; i < 6; i++) { const a = 2.6 + i * .55; k.box(i > 4 ? 'hazard' : 'glow', .004, .008, .002, -.012 + sin(-a) * .017, .11 + cos(a) * .017, .083, { c: 0, rz: a }); } k.box('core', .003, .016, .002, -.008, .115, .084, { c: 0, rz: -.6 });
  k.form('rubber', [[.05, -.05], [0, -.05], [.03, -.16], [.08, -.15]], .038, 0, 0, 0, { axis: 'x', c: .007 }); k.box('iron', .06, .09, .05, 0, .0, .12, { c: .012 }); k.box('iron', .05, .03, .1, 0, -.07, -.32, { c: .008 });
  glove(k, .004, -.1, .04, [.11, -.15, .24], 1, 'hazard'); glove(k, -.02, -.085, -.32, [-.16, -.2, .28], -1, 'hazard');
  return { at: [.225, -.185, -.37], turn: [.04, .1, -.03], tip: [0, .01, -.84], parts: [k.mesh('frame')] };
}

function heavy(team) {
  const k = new Kit(team, { ao: .6 }), b = new Kit(team, { ao: .3 });
  k.form('iron', [[.12, -.08], [.12, .06], [-.28, .075], [-.33, .03], [-.3, -.09], [-.05, -.1]], .15, 0, 0, 0, { axis: 'x', c: .016 });
  k.form('bone', [[.13, .0], [.11, .09], [-.2, .105], [-.28, .07], [-.24, .0]], .172, 0, 0, 0, { axis: 'x', c: .02 }); k.form('paint', [[-.06, .104], [-.14, .106], [-.16, -.002], [-.08, -.002]], .178, 0, 0, 0, { axis: 'x', c: .004 });
  for (const s of LR) {
    k.box('black', .004, .03, .3, s * .0755, -.035, -.1, { c: 0 }); for (let i = 0; i < 6; i++) k.box(i < 5 ? 'glow' : 'deep', .005, .018, .034, s * .078, -.035, .01 - i * .046, { c: 0 });
    bolt(k, s * .087, .03, .085); bolt(k, s * .087, .065, .075); bolt(k, s * .087, .03, -.2); bolt(k, s * .087, .075, -.2); k.box('cast', .02, .05, .09, s * .08, .045, -.01, { c: .006 }); k.emblem(.02, s * .092, .045, -.01, { rz: -s * Math.PI / 2, h: .003 });
  }
  k.grille(.1, .12, 5, 0, .108, -.0, { rx: .04 }); // coolant louvres and the carry frame, kept below eye line
  for (const z of [-.1, -.23]) k.box('iron', .03, .05, .022, .045, .125, z, { c: .005 }); k.box('rubber', .034, .026, .17, .045, .155, -.165, { c: .009 });
  k.box('iron', .07, .036, .02, -.035, .125, .075, { c: .005, rx: -.35 }); k.box('glass', .06, .026, .004, -.035, .127, .086, { c: 0, rx: -.35 }); for (let i = 0; i < 7; i++) k.box(i < 5 ? 'glow' : 'molten', .005, .016, .003, -.056 + i * .007, .1275, .089, { c: 0, rx: -.35 });
  k.cyl('cast', .088, .07, 0, -.005, -.35, { axis: 'z', n: 14, c: .012 }); k.ring('glow', .091, .012, .01, 0, -.005, -.35, { n: 14, rx: Math.PI / 2 });
  // belt feed
  k.box('iron', .07, .1, .14, .1, -.06, -.12, { c: .014 }); for (let i = 0; i < 7; i++) k.box(i % 2 ? 'copper' : 'steel', .07, .016, .03, .145 + i * .012, -.07 - i * .02, -.1 + i * .006, { c: .004, rz: -.9 });
  k.form('rubber', [[.06, -.08], [.0, -.08], [.03, -.19], [.085, -.18]], .042, 0, 0, 0, { axis: 'x', c: .008 }); glove(k, .004, -.125, .045, [.12, -.14, .24], 1);
  k.box('iron', .04, .05, .04, -.09, -.02, -.27, { c: .008 }); k.bar('rubber', [-.1, -.02, -.27], [-.165, -.02, -.27], .032); glove(k, -.16, -.03, -.27, [-.12, -.26, .26], -1);
  // rotating group
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = cos(a) * .045, y = sin(a) * .045; b.cyl('steel', .0155, .5, x, y, -.25, { axis: 'z', n: 8 }); b.cyl('black', .0105, .004, x, y, -.501, { axis: 'z', n: 8 }); b.cyl('molten', .0165, .012, x, y, -.44, { axis: 'z', n: 8 }); }
  b.cyl('iron', .018, .46, 0, 0, -.23, { axis: 'z', n: 8 }); for (const [z, m] of [[-.06, 'iron'], [-.22, 'cast'], [-.39, 'paint']]) { b.cyl(m, .072, .026, 0, 0, z, { axis: 'z', n: 12, c: .006 }); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; b.box('steel', .012, .012, .03, cos(a) * .07, sin(a) * .07, z, { c: .002, rz: a }); } }
  return { at: [.265, -.23, -.4], turn: [.05, .12, -.02], tip: [0, -.005, -.92], parts: [k.mesh('frame'), node('spin', 0, -.005, -.385, b.mesh('barrels'))] };
}

function tank(team) { // the main gun from the commander's optic, full scale and alive with detail
  const k = new Kit(team, { ao: .6 });
  k.form('cast', [[.3, -.24], [.3, .12], [-.35, .16], [-.62, .06], [-.62, -.2], [-.3, -.28]], .62, 0, 0, 0, { axis: 'x', c: .05 }); // mantlet
  k.form('bone', [[.26, .1], [.2, .19], [-.36, .22], [-.6, .1], [-.5, .04]], .52, 0, 0, 0, { axis: 'x', c: .04 }); k.form('paint', [[.0, .196], [-.16, .206], [-.16, .1], [0, .1]], .53, 0, 0, 0, { axis: 'x', c: .01 });
  for (const s of LR) { k.box('iron', .07, .26, .5, s * .3, -.06, -.1, { c: .02 }); k.box('glow', .012, .03, .34, s * .34, -.02, -.1, { c: 0 }); for (let i = 0; i < 4; i++) bolt(k, s * .262, .13, .12 - i * .15); }
  k.emblem(.075, .12, .222, .1, { h: .012, rx: -.04 }); k.grille(.2, .2, 5, -.1, .205, .08, { rx: -.05 });
  for (const s of LR) { // rails in ceramic shrouds
    k.box('steel', .075, .2, 2.3, s * .1, -.04, -1.7, { c: .018 }); k.box('bone', .055, .15, .74, s * .152, -.04, -1.1, { c: .018 }); k.box('bone', .05, .13, .56, s * .148, -.04, -1.86, { c: .018 }); k.box('paint', .058, .154, .1, s * .153, -.04, -1.3, { c: .012 });
    for (let i = 0; i < 4; i++) k.box('black', .008, .05, .06, s * .181, -.04, -.88 - i * .1, { c: 0, rx: .4 });
  }
  k.box('core', .05, .05, 2.2, 0, -.02, -1.68, { c: 0 }); k.box('glow', .11, .02, 2.2, 0, -.07, -1.68, { c: 0 });
  for (let i = 0; i < 6; i++) { k.box('iron', .3, .25, .07, 0, -.04, -.72 - i * .36, { c: .03 }); k.box('copper', .12, .03, .075, 0, .09, -.72 - i * .36, { c: .006 }); }
  k.box('iron', .34, .28, .1, 0, -.04, -2.62, { c: .035 }); k.box('paint', .36, .3, .16, 0, -.04, -2.76, { c: .05 }); for (const s of LR) k.box('iron', .07, .3, .2, s * .13, -.04, -2.92, { c: .02 });
  // recoil buffers and the coaxial gun
  for (const s of LR) { k.cyl('steel', .035, .56, s * .2, .08, -.78, { axis: 'z', n: 8 }); k.cyl('iron', .05, .2, s * .2, .08, -.62, { axis: 'z', n: 8, c: .01 }); }
  k.cyl('iron', .05, .4, -.25, -.12, -.74, { axis: 'z', n: 8, c: .01 }); k.cyl('steel', .022, .5, -.25, -.12, -1.1, { axis: 'z', n: 8 }); k.box('hazard', .012, .1, .2, -.341, -.12, .02, { c: 0 }); for (let i = 0; i < 3; i++) k.box('black', .014, .12, .025, -.342, -.12, .08 - i * .06, { c: 0, rx: .6 });
  return { at: [.62, -.62, -1.0], turn: [.07, .11, 0], tip: [0, -.04, -3.05], parts: [k.mesh('frame')] };
}

const makers = { assault, engineer, heavy, tank };
export const weapons = Object.keys(makers);
const bank = new Map();
export function weapon(kind, team = 0) {
  const side = team ? 1 : 0, id = makers[kind] ? kind : 'assault', key = id + side; // anything unarmed borrows the rifle
  if (!bank.has(key)) {
    const { at, turn, tip, parts } = makers[id](side), g = new T.Group(), rig = node('rig', ...at, ...parts, node('muzzle', ...tip));
    rig.rotation.set(...turn); g.name = 'weapon'; g.userData = { kind: id, team: side }; g.add(rig);
    g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } });
    bank.set(key, g);
  }
  return bank.get(key).clone(true);
}

// One texture lives on the rifle's rear glass. The CPU path uses the HUD instead.
export function fitSight(gun) {
  const rig=gun.getObjectByName('rig')
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=128
  const ctx=canvas.getContext('2d')
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  const screen=new T.Mesh(new T.PlaneGeometry(.054,.029),new T.MeshBasicMaterial({map:texture}))
  screen.rotation.x=-.52
  screen.position.set(0,.101,.055)
  rig.add(screen)

  const pane=new T.Mesh(new T.PlaneGeometry(.064,.046),new T.MeshBasicMaterial({
    color:0x23ddff,transparent:true,opacity:.14,depthWrite:false
  }))
  pane.position.set(0,.132,-.111)
  rig.add(pane)
  const dot=new T.Mesh(new T.RingGeometry(.0038,.0048,32),new T.MeshBasicMaterial({color:0x51fff8}))
  dot.position.set(0,.132,-.109)
  rig.add(dot)

  // A separate material keeps the distortion off the other instances of the rifle.
  const cloak=new T.ShaderMaterial({
    transparent:true,
    uniforms:{time:{value:0}},
    vertexShader:`
      varying vec3 n,eye,p;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        p=position;
        n=normalMatrix*normal;
        eye=-pos.xyz;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying vec3 n,eye,p;
      uniform float time;
      void main(){
        float edge=pow(1.-abs(dot(normalize(eye), normalize(n))),2.);
        float scan=pow(.5+.5*sin(46.*p.z+time*4.+p.y*19.),9.);
        float weave=.5+.5*sin(800.*p.y+time*1.7);
        gl_FragColor=vec4(vec3(.03,.61,.92)+edge*vec3(.4,.4,.1),.16+.6*edge+.18*scan+.08*weave);
        #include <colorspace_fragment>
      }`
  })
  const parts=rig.children.filter(child=>child.isMesh&&child.material.vertexColors)
  const solid=parts.map(m=>m.material)
  let last=''
  return (u,t)=>{
    cloak.uniforms.time.value=t
    for(let i=0;i<parts.length;i++)parts[i].material=u.buff>0?cloak:solid[i]

    const value=u.reload?'--':String(u.ammo).padStart(2,'0')
    if(value===last)return
    last=value
    ctx.fillStyle='#041020'
    ctx.fillRect(0,0,256,128)
    ctx.fillStyle=u.reload||u.ammo<8?'#ff703b':'#53fffd'
    ctx.font='italic 900 115px Arial'
    ctx.fillText(value,12,104)
    for(let i=0;i<8;i++){
      ctx.globalAlpha=!u.reload&&u.ammo>i*u.clip/8?1:.18
      ctx.fillRect(165,108-i*13,66,9)
    }
    ctx.globalAlpha=1
    texture.needsUpdate=true
  }
}
