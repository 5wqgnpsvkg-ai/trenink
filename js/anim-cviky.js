// Kreslené animace cviků (místo fotek). Klíč = id cviku z data.js (pole `anim`).
// Kreslí se stejným jádrem jako animace rozcvičky (anim.js); po načtení se přidají do ANIMS.
// Vybavení: eq = rám stroje, lavice, sedák (šedě), grip = madlo, wt / wtf = činka (bližší / vzdálenější),
// plate = kotouč osy, band = miniguma, cab = lano kladky nebo guma, pad = válec stroje, off = skrytý prvek.
// Náhled všech animací: navrhy/cviky.html (?kontrola=id1,id2 = mřížka krajních poloh).
import { kit, ANIMS } from './anim.js';

const { FLOOR, L, R, P, at, mix, off, footAt, legIK, legFK, armIK, armFK, figure, seg, circle } = kit;

const lerp = (a, b, t) => a + (b - a) * t;
const bump = (t) => Math.sin(Math.PI * t); // 0 → 1 → 0 (zvednutí nohy při kroku)
const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) / R;
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

// ---------- vybavení ----------
// Jednoručka z boku, osa v rovině obrázku pod úhlem a: madlo a dva kotouče.
const dbSide = (p, a, c = 'wt') => {
  const e0 = at(p, a, -6);
  const e1 = at(p, a, 6);
  return [seg(c, e0, e1, 3), seg(c, at(e0, a + 90, -5), at(e0, a + 90, 5), 4), seg(c, at(e1, a + 90, -5), at(e1, a + 90, 5), 4)];
};
// Jednoručka osou k divákovi: jen kotouč.
const dbEnd = (p, c = 'wt', r = 5.5) => circle(c, p, r);
// Kettlebell visící z ruky (směr a = kam visí).
const kbell = (hand, a = 90, c = 'wt') => [seg(c, at(hand, a + 90, -3.5), at(hand, a + 90, 3.5), 3), circle(c, at(hand, a, 7.5), 6.5)];
// Kotouč osy z boku (kroužek).
const plate = (p, r = 12) => circle('plate', p, r);
// Svislý sloup stroje s kladkou nebo dveře, odkud vede lano / guma.
const post = (x, y0 = 4) => seg('eq', P(x, y0), P(x, FLOOR), 6);

// ---------- postava zepředu (pohled zepředu, ležící na boku apod.) ----------
// pc = střed pánve, sc = střed ramen. Vrací kyčle a ramena (dvojice) a hlavu.
function frontBase(pc, sc, hipW = 9, shW = 15) {
  const d = dist(pc, sc);
  const u = P((sc.x - pc.x) / d, (sc.y - pc.y) / d);
  const v = P(-u.y, u.x);
  return {
    pc, sc,
    hip: [add(pc, v, -hipW), add(pc, v, hipW)],
    sh: [add(sc, v, -shW), add(sc, v, shW)],
    head: add(sc, u, 15),
  };
}
// j: frontBase + legs [{ hip, kn, an, to?, c? }] + arms [{ sh, el, ha, c? }]
function frontFigure(j, hl = []) {
  const out = [];
  for (const l of j.legs) {
    out.push(seg(l.c || 'body', l.hip, l.kn, 7), seg(l.c || 'body', l.kn, l.an, 7), seg(l.c || 'body', l.an, l.to || l.an, 6));
  }
  out.push(seg('body', j.hip[0], j.hip[1], 8));
  out.push(seg(hl.includes('spine') ? 'hl' : 'body', j.pc, j.sc, 10));
  out.push(seg(hl.includes('shoulders') ? 'hl' : 'body', j.sh[0], j.sh[1], 8));
  out.push(seg('body', j.sc, j.head, 6));
  out.push(circle('head', j.head, L.head));
  for (const a of j.arms) out.push(seg(a.c || 'body', a.sh, a.el, 7), seg(a.c || 'body', a.el, a.ha, 7));
  return out;
}

// Pohled shora na stojící postavu čelem nahoru: ramena, hlava a nos (kam se dívá).
function topBody(c, hl = false) {
  return [
    seg(hl ? 'hl' : 'body', off(c, -16, 0), off(c, 16, 0), 13),
    circle('head', off(c, 0, -1), 9.5),
    circle('eye', off(c, 0, -8), 2.4),
  ];
}

const add = (p, v, k) => P(p.x + v.x * k, p.y + v.y * k);
const fwd = (th) => P(-Math.sin(th * R), Math.cos(th * R)); // kolmo na trup, dopředu (postava čelem doprava)
const back = (th) => P(Math.sin(th * R), -Math.cos(th * R)); // kolmo na trup, na stranu zad
const grip = (p, h = 6) => seg('grip', off(p, 1, -h), off(p, 1, h), 4); // svislé madlo (dlaně k sobě)

// Sedák s opěradlem a sloupkem (stroje vsedě).
const seat = (hip, th, len = 54) => {
  const b = back(th);
  const s0 = add(hip, b, 7);
  return [
    seg('eq', P(hip.x + 6, hip.y + 8), P(hip.x + 6, FLOOR), 4),
    seg('eq', off(hip, -10, 8), off(hip, 24, 8), 6),
    seg('eq', s0, at(s0, th, len), 6),
  ];
};

export const CVIKY = {
  // Dřep s vlastní vahou: dolů pomalu, nahoru rázně, paže před sebou, paty na zemi.
  bw_squat: {
    keys: [
      { p: { t: 0 }, hold: 400, move: 1500 },
      { p: { t: 1 }, hold: 200, move: 700 },
    ],
    build({ t }) {
      const an = footAt(120);
      const hip = P(118 - 22 * t, 82 + 36 * t);
      const th = -90 + 32 * t;
      const sh = at(hip, th, L.torso);
      const u = 20 * (1 - t);
      return figure({
        hip, sh, bend: 0, head: at(sh, -90 + (th + 90) * 0.7, 15),
        legs: [legIK(hip, off(an, -3, 0), -1), legIK(hip, an, -1)],
        arms: [armFK(sh, u + 4, u + 4), armFK(sh, u, u)],
      });
    },
  },

  // Goblet dřep: jednoručka svisle u hrudníku, hrudník nahoru, záda rovná.
  goblet_squat: {
    hl: ['spine'],
    keys: [
      { p: { t: 0 }, hold: 400, move: 1400 },
      { p: { t: 1 }, hold: 200, move: 800 },
    ],
    build({ t }) {
      const an = footAt(120);
      const hip = P(118 - 20 * t, 82 + 37 * t);
      const th = -90 + 26 * t;
      const sh = at(hip, th, L.torso);
      const hand = add(at(sh, th + 180, 2), fwd(th), 16);
      const db = [
        seg('wt', off(hand, 1, 1), off(hand, 1, 13), 3),
        seg('wt', off(hand, -5, 1), off(hand, 7, 1), 5),
        seg('wt', off(hand, -5, 14), off(hand, 7, 14), 5),
      ];
      return [
        ...figure({
          hip, sh, bend: 0, head: at(sh, -90 + (th + 90) * 0.6, 15),
          legs: [legIK(hip, off(an, -3, 0), -1), legIK(hip, an, -1)],
          arms: [armIK(sh, off(hand, -1, 1), 1), armIK(sh, hand, 1)],
        }, this.hl),
        ...db,
      ];
    },
  },

  // Legpress: bedra celou dobu na opěradle, dolů jen do hloubky, kde to platí, nahoře nepropínat.
  leg_press: {
    hl: ['lumbar'],
    keys: [
      { p: { t: 1 }, hold: 300, move: 1400 },
      { p: { t: 0 }, hold: 150, move: 900 },
    ],
    build({ t }) {
      const hip = P(92, 120);
      const th = -152;
      const sh = at(hip, th, L.torso);
      const dir = -38; // směr kolejnic
      const an = at(hip, dir, 44 + 16 * t);
      const toe = dir - 90;
      const pc = at(an, dir, 4); // střed plotny za chodidlem
      const plate = seg('eq', at(pc, toe + 180, 12), at(pc, toe, 24), 5);
      // kolejnice vede pod spodním okrajem plotny, plotna po ní jezdí
      const rail0 = at(at(at(hip, dir, 44), dir, 4), toe + 180, 12);
      const rail = seg('eq', at(rail0, dir + 180, 24), at(rail0, dir, 40), 4);
      const b = back(th);
      const s0 = add(hip, b, 7);
      const hand = off(hip, -9, 2);
      return [
        seg('eq', P(hip.x + 4, hip.y + 9), P(hip.x + 4, FLOOR), 4),
        seg('eq', at(rail0, dir + 180, 18), P(at(rail0, dir + 180, 18).x, FLOOR), 4),
        rail,
        seg('eq', s0, at(s0, th, 62), 6),
        seg('eq', s0, at(s0, 6, 16), 6),
        plate,
        ...figure({
          hip, sh, bend: 0, head: at(sh, -138, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [legIK(off(hip, 3, -2), off(an, 3, -3), -1, toe), legIK(hip, an, -1, toe)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)],
        }, this.hl),
        grip(hand, 4),
      ];
    },
  },

  // Tlak na hrudník na stroji: madla ve výšce spodní části hrudníku, lokty nejdou za záda, nahoře nepropínat.
  chest_press_machine: {
    keys: [
      { p: { t: 0 }, hold: 250, move: 800 },
      { p: { t: 1 }, hold: 200, move: 1300 },
    ],
    build({ t }) {
      const hip = P(100, 112);
      const th = -95;
      const sh = at(hip, th, L.torso);
      const hand = P(sh.x + 17 + 25 * t, sh.y + 14 - t);
      const top = off(hand, 1, -6);
      const pivot = P(sh.x + 30, sh.y - 75);
      const lever = seg('eq', top, at(top, Math.atan2(pivot.y - top.y, pivot.x - top.x) / R, 40), 4);
      return [
        ...seat(hip, th),
        lever,
        ...figure({
          hip, sh, bend: 0, head: at(sh, -88, 15), shF: off(sh, 3, -2),
          legs: [legIK(hip, footAt(137), -1), legIK(hip, footAt(140), -1)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)],
        }),
        grip(hand),
      ];
    },
  },

  // Stahování kladky: táhni k horní části hrudníku, lokty dolů k bokům, trup se nehoupe.
  lat_pulldown: {
    keys: [
      { p: { t: 0 }, hold: 300, move: 900 },
      { p: { t: 1 }, hold: 300, move: 1300 },
    ],
    build({ t }) {
      const hip = P(100, 112);
      const th = -100;
      const sh = at(hip, th, L.torso);
      // tyč jde dolů před obličejem (mírný oblouk dopředu), končí u horní části hrudníku
      const hand = off(mix(off(sh, 10, -46), off(sh, 15, 4), t), 6 * Math.sin(Math.PI * t), 0);
      const pulley = P(sh.x + 11, 6);
      const col = 172; // stroj stojí před tebou, rameno s kladkou vede nad hlavu
      const legs = [legIK(hip, footAt(137), -1), legIK(hip, footAt(140), -1)];
      const kn = legs[1].kn;
      return [
        seg('eq', P(col, 2), P(col, FLOOR), 6),
        seg('eq', P(col, 2), off(pulley, -6, -2), 5),
        seg('eq', off(kn, 2, -8), P(col, kn.y - 8), 3),
        ...seat(hip, th, 40),
        seg('eq', off(kn, -12, -8), off(kn, 2, -8), 7),
        seg('cab', off(hand, 0, -1), pulley, 1.5),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -84, 15), shF: off(sh, 3, -2),
          legs,
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)],
        }),
        seg('grip', off(hand, -5, 1), off(hand, 6, -1), 4),
      ];
    },
  },

  // Veslování na kladce vsedě: záda rovná bez houpání, madlo k pupku, zpět pomalu.
  cable_row: {
    keys: [
      { p: { t: 0 }, hold: 200, move: 900 },
      { p: { t: 1 }, hold: 400, move: 1400 },
    ],
    build({ t }) {
      const hip = P(84, 118);
      const th = -86 - 5 * t;
      const sh = at(hip, th, L.torso);
      const an = P(146, 124);
      const hand = mix(P(121, 97), P(100, 100), t);
      return [
        seg('eq', P(62, 127), P(62, FLOOR), 4),
        seg('eq', P(132, 127), P(132, FLOOR), 4),
        seg('eq', P(54, 127), P(140, 127), 6),
        seg('eq', P(an.x + 5, an.y + 8), P(an.x + 9, an.y - 18), 5),
        seg('eq', P(182, 66), P(182, FLOOR), 6),
        seg('cab', off(hand, 2, 0), P(182, 108), 1.5),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -86, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [legIK(off(hip, 3, -2), off(an, 3, -3), -1, -72), legIK(hip, an, -1, -72)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)],
        }),
        grip(hand, 5),
      ];
    },
  },

  // Rumunský mrtvý tah: zadek dozadu, kolena lehce pokrčená, jednoručky kloužou podél stehen, záda rovná.
  db_rdl: {
    hl: ['spine'],
    keys: [
      { p: { t: 0 }, hold: 400, move: 1500 },
      { p: { t: 1 }, hold: 200, move: 1000 },
    ],
    build({ t }) {
      const an = footAt(120);
      const hip = P(118 - 22 * t, 82 + 8 * t);
      const th = -90 + 56 * t;
      const sh = at(hip, th, L.torso);
      const far = armFK(off(sh, 3, -2), 92 + 18 * t, 92 + 18 * t);
      const near = armFK(sh, 90 + 18 * t, 90 + 18 * t);
      return [
        circle('wt', far.ha, 5),
        ...figure({
          hip, sh, bend: 0, head: at(sh, th, 15), shF: off(sh, 3, -2),
          legs: [legIK(hip, off(an, -3, 0), -1), legIK(hip, an, -1)],
          arms: [far, near],
        }, this.hl),
        circle('wt', near.ha, 5.5),
      ];
    },
  },

  // Hýžďový most: tlač přes paty, nahoře 2 s zatni hýždě, ramena, boky a kolena v jedné přímce.
  glute_bridge: {
    mat: [26, 204],
    keys: [
      { p: { a: 0 }, hold: 400, move: 900 },
      { p: { a: 1 }, hold: 1400, move: 1000 },
    ],
    build({ a }) {
      const sh = P(72, 144);
      const hip = at(sh, -20 * a, L.torso);
      const an = P(156, 146);
      return figure({
        hip, sh, bend: 0, head: P(57, 141),
        legs: [legIK(off(hip, -2, -2), off(an, -5, -1), -1), legIK(hip, an, -1)],
        arms: [null, armFK(sh, 8, 2)],
      });
    },
  },

  // Kliky: dlaně pod rameny, tělo celou dobu v jedné rovině, hrudník k zemi jen v rozsahu bez bolesti.
  pushup: {
    hl: ['spine'],
    keys: [
      { p: { t: 0 }, hold: 300, move: 1200 },
      { p: { t: 1 }, hold: 150, move: 800 },
    ],
    build({ t }) {
      const A = P(46, 140);
      const phi = -(22 - 13 * t);
      const kn = at(A, phi, L.sh);
      const hip = at(A, phi, L.sh + L.th);
      const sh = at(A, phi, L.sh + L.th + L.torso);
      const hand = P(152, 146);
      const leg = (dx, dy) => ({ kn: off(kn, dx, dy), an: off(A, dx, dy), to: at(off(A, dx, dy), 115, L.ft) });
      return figure({
        hip, sh, bend: 0, head: at(sh, phi, 15), hipF: off(hip, 4, -2), shF: off(sh, 4, -2),
        legs: [leg(4, -2), leg(0, 0)],
        arms: [armIK(off(sh, 4, -2), off(hand, 4, -1), 1), armIK(sh, hand, 1)],
      }, this.hl);
    },
  },

  // Přítah gumy vsedě: nohy natažené, guma kolem chodidel, táhni k pupku, záda rovná.
  band_row: {
    mat: [40, 196],
    keys: [
      { p: { t: 0 }, hold: 200, move: 900 },
      { p: { t: 1 }, hold: 500, move: 1100 },
    ],
    build({ t }) {
      const hip = P(78, 141);
      const th = -88 - 4 * t;
      const sh = at(hip, th, L.torso);
      const an = P(141, 143);
      const hand = mix(P(121, 112), P(96, 121), t);
      const sole = off(an, 4, -4);
      return [
        ...figure({
          hip, sh, bend: 0, head: at(sh, -86, 15), shF: off(sh, 3, -2),
          legs: [legIK(off(hip, 3, -1), off(an, 3, -2), -1, -78), legIK(hip, an, -1, -78)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)],
        }),
        seg('cab', hand, sole, 2),
        seg('cab', sole, off(sole, 2, -9), 2),
      ];
    },
  },
};

// ================= Dřep, hýždě a zadní stehna, jednonož =================

// Stojící dřep: kotníky na místě, zadek dozadu a dolů, trup se nakloní o lean stupňů.
function squatBase(t, lean = 30) {
  const an = footAt(120);
  const hip = P(118 - 21 * t, 82 + 36 * t);
  const th = -90 + lean * t;
  const sh = at(hip, th, L.torso);
  return {
    an, hip, th, sh, bend: 0, head: at(sh, -90 + (th + 90) * 0.65, 15),
    legs: [legIK(hip, off(an, -3, 0), -1), legIK(hip, an, -1)],
  };
}
const SQUAT_KEYS = [
  { p: { t: 0 }, hold: 400, move: 1400 },
  { p: { t: 1 }, hold: 200, move: 800 },
];

// Hýžďový most vleže (varianta: jednoručka, minigumy, guma přes boky, jedna noha).
function bridge(kind) {
  return {
    mat: [26, 204],
    keys: [
      { p: { a: 0 }, hold: 400, move: 900 },
      { p: { a: 1 }, hold: kind === 'single' ? 900 : 1400, move: 1000 },
    ],
    build({ a }) {
      const sh = P(72, 144);
      const ta = -20 * a; // směr trupu od ramen k bokům
      const hip = at(sh, ta, L.torso);
      const an = P(156, 146);
      const near = legIK(hip, an, -1);
      const far = kind === 'single' ? legFK(off(hip, -2, -2), -62, 22, -40) : legIK(off(hip, -2, -2), off(an, -5, -1), -1);
      const top = at(hip, ta - 90, 8); // na bocích
      let arms = [null, armFK(sh, 8, 2)];
      const extra = [];
      if (kind === 'db') {
        arms = [armIK(off(sh, 3, -2), off(top, 2, -1), 1), armIK(sh, top, 1)];
        extra.push(dbEnd(top));
      } else if (kind === 'mini') {
        // miniguma těsně nad koleny: smyčka kolem obou stehen (z boku úzká elipsa napříč stehnem)
        const c = mix(near.kn, hip, 0.2);
        const len = dist(near.kn, hip);
        const u = P((hip.x - near.kn.x) / len, (hip.y - near.kn.y) / len);
        const v = P(-u.y, u.x);
        const pts = [];
        for (let i = 0; i <= 16; i++) {
          const q = (i / 16) * 2 * Math.PI;
          const p = add(add(c, v, 8.5 * Math.cos(q)), u, 3 * Math.sin(q));
          pts.push(`${Math.round(p.x * 10) / 10} ${Math.round(p.y * 10) / 10}`);
        }
        extra.push({ t: 'path', c: 'band', w: 3.5, d: `M${pts.join('L')}Z` });
      } else if (kind === 'band') {
        const h = P(119, 146);
        arms = [null, armIK(sh, h, 1)];
        extra.push(seg('cab', h, top, 2), seg('cab', top, P(top.x + 8, 146), 2));
      }
      return [...figure({ hip, sh, bend: 0, head: P(57, 141), legs: [far, near], arms }), ...extra];
    },
  };
}

// Hip thrust: lopatky na hraně lavice (nebo opěradla stroje), boky nahoru do roviny jako stůl.
function hipThrust(kind) {
  return {
    keys: [
      { p: { t: 0 }, hold: 300, move: 900 },
      { p: { t: 1 }, hold: 1200, move: 1100 },
    ],
    build({ t }) {
      const sh = P(74, 112);
      const a = 32 - 32 * t; // úhel trupu pod vodorovnou
      const hip = at(sh, a, L.torso);
      const an = P(157, 146);
      const top = at(hip, a - 90, 9);
      const bench = kind === 'machine'
        ? [seg('eq', P(38, 126), P(80, 116), 7), seg('eq', P(50, 123), P(50, FLOOR), 4), seg('eq', P(top.x + 10, top.y + 4), P(150, 140), 4)]
        : [seg('eq', P(34, 118), P(78, 118), 6), seg('eq', P(40, 118), P(40, FLOOR), 4), seg('eq', P(72, 118), P(72, FLOOR), 4)];
      const eq = kind === 'bb' ? [plate(top), circle('wt', top, 2.5)] : kind === 'db' ? [dbEnd(top)] : [circle('pad', top, 6)];
      return [
        ...bench,
        ...figure({
          hip, sh, bend: 0, head: at(sh, ang(hip, sh) + 25, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [legIK(off(hip, 3, -2), off(an, 3, -2), -1), legIK(hip, an, -1)],
          arms: [armIK(off(sh, 3, -2), off(top, 2, -1), 1), armIK(sh, top, 1)],
        }),
        ...eq,
      ];
    },
  };
}

// Výpad vzad: zadní noha (vzdálenější) jde dozadu, koleno jemně k zemi, přední koleno nad chodidlem.
function lunge(weights) {
  return {
    keys: [
      { p: { t: 0 }, hold: 300, move: 1100 },
      { p: { t: 1 }, hold: 200, move: 900 },
    ],
    build({ t }) {
      const fa = footAt(124);
      const hip = P(lerp(122, 99, t), lerp(82, 114, t));
      const sh = at(hip, -90, L.torso);
      const ba = P(lerp(120, 68, t), lerp(146, 138, t) - 10 * bump(t));
      const legs = [legIK(hip, ba, -1, lerp(17, 62, t)), legIK(hip, fa, -1)];
      if (!weights) {
        const h = off(hip, 5, -6);
        return figure({ hip, sh, bend: 0, head: at(sh, -90, 15), legs, arms: [armIK(off(sh, 3, -2), off(h, 3, -2), 1), armIK(sh, h, 1)] });
      }
      const far = armFK(off(sh, 3, -2), 90, 90);
      const near = armFK(sh, 88, 88);
      return [...dbSide(far.ha, 0, 'wtf'), ...figure({ hip, sh, bend: 0, head: at(sh, -90, 15), shF: off(sh, 3, -2), legs, arms: [far, near] }), ...dbSide(near.ha, 0)];
    },
  };
}

// Jednoruční přítah v opoře o lavici (koleno a ruka na lavici, záda rovná).
function oneArmRow(kind) {
  return {
    hl: ['spine'],
    keys: [
      { p: { t: 0 }, hold: 200, move: 900 },
      { p: { t: 1 }, hold: 400, move: 1300 },
    ],
    build({ t }) {
      const hip = P(80, 84);
      const th = -10;
      const sh = at(hip, th, L.torso);
      const hand = mix(off(sh, 2, 47), off(sh, -24, 14), t);
      const arm = armIK(sh, hand, 1);
      return [
        seg('eq', P(40, 118), P(150, 118), 6), seg('eq', P(46, 118), P(46, FLOOR), 4), seg('eq', P(144, 118), P(144, FLOOR), 4),
        ...figure({
          hip, sh, bend: 0, head: at(sh, th, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [legIK(off(hip, 3, -2), P(56, 114), -1, 180), legIK(hip, footAt(96), -1)],
          arms: [armIK(off(sh, 3, -2), P(140, 113), 1), arm],
        }, this.hl),
        ...(kind === 'kb' ? kbell(arm.ha) : dbSide(arm.ha, 0)),
      ];
    },
  };
}

Object.assign(CVIKY, {
  kb_goblet_squat: {
    hl: ['spine'],
    keys: SQUAT_KEYS,
    build({ t }) {
      const b = squatBase(t, 26);
      const hand = add(at(b.sh, b.th + 180, 4), fwd(b.th), 15);
      return [...figure({ ...b, arms: [armIK(b.sh, off(hand, -1, 1), 1), armIK(b.sh, hand, 1)] }, this.hl), ...kbell(hand)];
    },
  },

  // Dřep s gumou: stojíš na gumě, konce držíš u ramen.
  band_squat: {
    keys: SQUAT_KEYS,
    build({ t }) {
      const b = squatBase(t, 30);
      const hand = add(at(b.sh, b.th + 180, 2), fwd(b.th), 10);
      return [
        seg('cab', hand, off(b.an, 5, 3), 2),
        ...figure({ ...b, arms: [armIK(b.sh, off(hand, -1, 1), 1), armIK(b.sh, hand, 1)] }),
      ];
    },
  },

  // Předkopávání: koleno v ose stroje, nahoru propnout a krátce podržet, dolů pomalu.
  leg_extension: {
    keys: [
      { p: { t: 0 }, hold: 200, move: 800 },
      { p: { t: 1 }, hold: 500, move: 1500 },
    ],
    build({ t }) {
      const hip = P(96, 104);
      const th = -100;
      const sh = at(hip, th, L.torso);
      const kn = at(hip, 0, L.th);
      const s = 95 - 92 * t;
      const an = at(kn, s, L.sh);
      const leg = { kn, an, to: at(an, s - 75, L.ft) };
      const legF = { kn: off(kn, 3, -2), an: off(an, 3, -2), to: off(leg.to, 3, -2) };
      const roll = at(at(kn, s, 24), s - 90, 6);
      const hand = off(hip, 10, -4);
      return [
        ...seat(hip, th, 52),
        seg('eq', off(kn, 1, 0), roll, 4),
        ...figure({ hip, sh, bend: 0, head: at(sh, -86, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2), legs: [legF, leg], arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)] }),
        circle('pad', roll, 5.5),
      ];
    },
  },

  // Zakopávání vleže: břichem na lavici, kolena těsně za hranou, válec nad patami,
  // špičky přitažené, pánev přitisknutá k lavici, zpět pomalu.
  leg_curl: {
    keys: [
      { p: { t: 0 }, hold: 200, move: 900 },
      { p: { t: 1 }, hold: 300, move: 1600 },
    ],
    build({ t }) {
      const pad = 121; // horní hrana lavice
      const hip = P(110, pad - 9);
      const sh = P(hip.x + L.torso, pad - 9);
      const kn = at(hip, 180, L.th);
      const s = lerp(180, 292, t); // bérec: vodorovně dozadu → nahoru k hýždím
      const an = at(kn, s, L.sh);
      const leg = { kn, an, to: at(an, s - 90, L.ft) }; // špičky přitažené k holeni
      const legF = { kn: off(kn, 3, -2), an: off(an, 3, -2), to: off(leg.to, 3, -2) };
      const roll = at(at(kn, s, 27), s - 90 + 180, 6); // válec na zadní straně, nad patou
      const hand = P(sh.x + 20, pad + 22); // madla pod přední částí lavice
      return [
        seg('eq', P(kn.x + 6, pad + 2), P(sh.x + 30, pad + 2), 8),
        seg('eq', P(kn.x + 14, pad + 2), P(kn.x + 14, FLOOR), 5),
        seg('eq', P(sh.x + 26, pad + 2), P(sh.x + 26, FLOOR), 5),
        seg('eq', P(sh.x + 26, hand.y), off(hand, 2, 0), 3),
        seg('eq', kn, roll, 4),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -12, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [legF, leg],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)],
        }),
        circle('pad', roll, 5.5),
        seg('grip', off(hand, -4, 0), off(hand, 5, 0), 4),
      ];
    },
  },

  hip_thrust_machine: hipThrust('machine'),
  hip_thrust_bb: hipThrust('bb'),
  db_hip_thrust: hipThrust('db'),
  db_glute_bridge: bridge('db'),
  mini_band_bridge: bridge('mini'),
  single_glute_bridge: bridge('single'),
  band_glute_bridge: bridge('band'),

  // Sumo mrtvý tah: kettlebell mezi chodidly, zadek dozadu, záda rovná, nahoře se nezaklánět.
  kb_deadlift: {
    hl: ['spine'],
    keys: [
      { p: { t: 1 }, hold: 400, move: 1000 },
      { p: { t: 0 }, hold: 300, move: 1300 },
    ],
    build({ t }) {
      const an = footAt(120);
      const hip = P(118 - 22 * t, 82 + 34 * t);
      const th = -90 + 52 * t;
      const sh = at(hip, th, L.torso);
      const target = P(lerp(119, 127, t), lerp(80, 133, t));
      const near = armIK(sh, target, 1);
      const far = armIK(off(sh, 3, -2), off(target, 2, 0), 1);
      return [
        ...figure({
          hip, sh, bend: 0, head: at(sh, -90 + (th + 90) * 0.7, 15), shF: off(sh, 3, -2),
          legs: [legIK(hip, off(an, -3, 0), -1), legIK(hip, an, -1)],
          arms: [far, near],
        }, this.hl),
        ...kbell(near.ha),
      ];
    },
  },

  // Švih kettlebellem: pohyb z kyčlí, kettlebell vymrští hýždě do výšky hrudníku, záda rovná.
  kb_swing: {
    hl: ['spine'],
    keys: [
      { p: { t: 0 }, hold: 100, move: 520 },
      { p: { t: 1 }, hold: 60, move: 480 },
    ],
    build({ t }) {
      const an = footAt(120);
      const hip = P(118 - 22 * t, 82 + 9 * t);
      const th = -90 + 48 * t;
      const sh = at(hip, th, L.torso);
      const ad = lerp(8, 112, t);
      const near = armFK(sh, ad, ad);
      return [
        ...kbell(near.ha, ad),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -90 + (th + 90) * 0.8, 15), shF: off(sh, 3, -2),
          legs: [legIK(hip, off(an, -3, 0), -1), legIK(hip, an, -1)],
          arms: [armFK(off(sh, 3, -2), ad + 2, ad + 2), near],
        }, this.hl),
      ];
    },
  },

  // Hyperextenze: ohýbáš se v kyčlích, nahoru jen do roviny s nohama.
  back_ext: {
    hl: ['spine'],
    keys: [
      { p: { t: 0 }, hold: 400, move: 1300 },
      { p: { t: 1 }, hold: 300, move: 1500 },
    ],
    build({ t }) {
      const an = P(64, 124);
      const ld = -45;
      const kn = at(an, ld, L.sh);
      const hip = at(an, ld, L.sh + L.th);
      const th = lerp(ld, 58, t);
      const sh = at(hip, th, L.torso);
      const hand = add(at(hip, th, 34), fwd(th), 6);
      const pad = add(at(an, ld, 58), fwd(ld), 8);
      const pc = at(an, ld + 180, 4);
      const leg = { kn, an, to: at(an, 45, L.ft) };
      const legF = { kn: off(kn, 3, -2), an: off(an, 3, -2), to: off(leg.to, 3, -2) };
      return [
        seg('eq', pad, P(pad.x + 6, FLOOR), 5),
        seg('eq', at(pc, 45, 14), P(at(pc, 45, 14).x, FLOOR), 5),
        seg('eq', at(pc, -135, 6), at(pc, 45, 14), 5),
        ...figure({ hip, sh, bend: 0, head: at(sh, th, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2), legs: [legF, leg], arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), -1), armIK(sh, hand, -1)] }, this.hl),
        circle('pad', pad, 6),
      ];
    },
  },

  // Chůze do stran s minigumou (zepředu): mírný podřep, krok do strany, guma pořád napnutá, kolena ven.
  monster_walk: {
    floor: true,
    caption: 'Pohled zepředu',
    move: 380,
    keys: [
      { p: { l: 98, r: 122, ll: 0, lr: 0 }, hold: 120 },
      { p: { l: 98, r: 130, ll: 0, lr: 8 }, hold: 0 },
      { p: { l: 98, r: 138, ll: 0, lr: 0 }, hold: 120 },
      { p: { l: 106, r: 138, ll: 8, lr: 0 }, hold: 0 },
      { p: { l: 114, r: 138, ll: 0, lr: 0 }, hold: 120 },
      { p: { l: 106, r: 138, ll: 8, lr: 0 }, hold: 0 },
      { p: { l: 98, r: 138, ll: 0, lr: 0 }, hold: 120 },
      { p: { l: 98, r: 130, ll: 0, lr: 8 }, hold: 0 },
    ],
    build({ l, r, ll, lr }) {
      const cx = (l + r) / 2;
      const b = frontBase(P(cx, 96), P(cx, 47));
      const leg = (i, x, lift, s) => {
        const an = P(x, 142 - lift);
        const kn = P((b.hip[i].x + x) / 2 + 5 * s, 119 - lift / 2);
        return { hip: b.hip[i], kn, an, to: off(an, 6 * s, 3) };
      };
      const legs = [leg(0, l, ll, -1), leg(1, r, lr, 1)];
      const arm = (i, s) => ({ sh: b.sh[i], el: off(b.sh[i], 11 * s, 18), ha: off(b.hip[i], 1 * s, -6) });
      return [
        ...frontFigure({ ...b, legs, arms: [arm(0, -1), arm(1, 1)] }),
        seg('cab', mix(legs[0].hip, legs[0].kn, 0.75), mix(legs[1].hip, legs[1].kn, 0.75), 2.5),
      ];
    },
  },

  db_reverse_lunge: lunge(true),
  reverse_lunge_bw: lunge(false),

  // Výstupy na lavici: celé chodidlo na lavici, vytlač se přední nohou, dolů pomalu.
  db_step_up: {
    keys: [
      { p: { t: 0 }, hold: 300, move: 1100 },
      { p: { t: 1 }, hold: 300, move: 1300 },
    ],
    build({ t }) {
      const top = 118;
      const fa = P(140, top - 4);
      const hip = P(lerp(110, 136, t), lerp(90, 52, t));
      const sh = at(hip, lerp(-80, -90, t), L.torso);
      const ba = P(lerp(104, 134, t), lerp(146, top - 4, t) - 14 * bump(t));
      const far = armFK(off(sh, 3, -2), 90, 90);
      const near = armFK(sh, 88, 88);
      return [
        seg('eq', P(122, top), P(178, top), 6), seg('eq', P(128, top), P(128, FLOOR), 4), seg('eq', P(172, top), P(172, FLOOR), 4),
        ...dbSide(far.ha, 0, 'wtf'),
        ...figure({ hip, sh, bend: 0, head: at(sh, -90, 15), shF: off(sh, 3, -2), legs: [legIK(hip, ba, -1), legIK(hip, fa, -1)], arms: [far, near] }),
        ...dbSide(near.ha, 0),
      ];
    },
  },

  // Bulharský dřep: zadní noha nártem na židli, dolů svisle, trup v mírném předklonu.
  split_squat_bw: {
    keys: [
      { p: { t: 0 }, hold: 300, move: 1200 },
      { p: { t: 1 }, hold: 200, move: 900 },
    ],
    build({ t }) {
      const fa = footAt(130);
      const ba = P(64, 111);
      const hip = P(lerp(112, 106, t), lerp(84, 112, t));
      const th = lerp(-86, -78, t);
      const sh = at(hip, th, L.torso);
      const h = add(at(hip, th, 6), fwd(th), 5);
      return [
        seg('eq', P(36, 117), P(72, 117), 6), seg('eq', P(40, 117), P(40, FLOOR), 4), seg('eq', P(68, 117), P(68, FLOOR), 4), seg('eq', P(36, 117), P(36, 78), 5),
        ...figure({ hip, sh, bend: 0, head: at(sh, -88, 15), shF: off(sh, 3, -2), legs: [legIK(hip, ba, -1, 178), legIK(hip, fa, -1)], arms: [armIK(off(sh, 3, -2), off(h, 3, -2), 1), armIK(sh, h, 1)] }),
      ];
    },
  },
});

// ================= Tlak na hrudník, přítah, přítah shora =================

// Tlak vleže: na zemi (lokty se dole dotknou země) nebo na lavici, jednoručky dlaněmi k sobě nebo osa.
function press(kind) {
  const bench = kind !== 'floor';
  const y0 = bench ? 110 : 140;
  return {
    mat: bench ? null : [24, 200],
    keys: [
      { p: { t: 0 }, hold: 250, move: 1300 },
      { p: { t: 1 }, hold: 150, move: 900 },
    ],
    build({ t }) {
      const sh = P(66, y0);
      const hip = P(116, y0 + 2);
      const an = bench ? P(150, 146) : P(158, 146);
      const bot = kind === 'bb' ? off(sh, 16, -10) : off(sh, 24, -17);
      const hand = mix(off(sh, 8, -47), bot, t);
      const near = armIK(sh, hand, 1);
      const far = armIK(off(sh, 3, -2), off(hand, 3, -2), 1);
      const eq = (p, c) => (kind === 'bb' ? (c === 'wt' ? [plate(p), circle('wt', p, 2.5)] : []) : dbSide(p, 0, c));
      return [
        ...(bench ? [seg('eq', P(34, 116), P(126, 116), 6), seg('eq', P(42, 116), P(42, FLOOR), 4), seg('eq', P(118, 116), P(118, FLOOR), 4)] : []),
        ...eq(far.ha, 'wtf'),
        ...figure({
          hip, sh, bend: 0, head: off(sh, -15, -3), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [legIK(off(hip, 3, -2), off(an, 3, -2), -1), legIK(hip, an, -1)],
          arms: [far, near],
        }),
        ...eq(near.ha, 'wt'),
      ];
    },
  };
}

// Přítah s tělem v záklonu (TRX, ručník za dveře): tělo rovně jako prkno, hrudník k úchytům.
function inclinedRow({ A, anchor, len, phi0, phi1, door }) {
  return {
    hl: ['spine'],
    keys: [
      { p: { t: 0 }, hold: 200, move: 1000 },
      { p: { t: 1 }, hold: 400, move: 1300 },
    ],
    build({ t }) {
      const d = -(180 - lerp(phi0, phi1, t));
      const kn = at(A, d, L.sh);
      const hip = at(A, d, L.sh + L.th);
      const sh = at(A, d, L.sh + L.th + L.torso);
      const hand = at(anchor, ang(anchor, sh), len);
      const near = armIK(sh, hand, 1);
      const leg = (dx, dy) => ({ kn: off(kn, dx, dy), an: off(A, dx, dy), to: at(off(A, dx, dy), -50, L.ft) });
      return [
        seg('eq', P(door, FLOOR), P(door, Math.min(anchor.y - 8, 24)), 5),
        ...(len < 40 ? [seg('grip', P(door, anchor.y), off(anchor, -1, 0), 3)] : []),
        seg('cab', near.ha, anchor, len < 40 ? 3.5 : 2),
        ...figure({
          hip, sh, bend: 0, head: at(sh, d, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [leg(3, -2), leg(0, 0)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), near],
        }, this.hl),
      ];
    },
  };
}

// Shyby podhmatem (s gumou: smyčka z hrazdy pod koleno).
function chinUp(band) {
  return {
    keys: [
      { p: { t: 0 }, hold: 300, move: 1100 },
      { p: { t: 1 }, hold: 250, move: 1600 },
    ],
    build({ t }) {
      const bar = P(122, -4);
      const sh = P(117, lerp(bar.y + 46, bar.y + 24, t));
      const hip = at(sh, 95, L.torso);
      const hand = off(bar, 0, 2);
      const leg = legFK(hip, 65, 140, 160);
      const legF = legFK(off(hip, 3, -2), 68, 138, 158);
      const loop = off(leg.kn, 2, 5);
      return [
        seg('eq', P(92, bar.y), P(152, bar.y), 5),
        ...(band ? [seg('cab', off(bar, -3, 0), loop, 2), seg('cab', loop, off(bar, 3, 0), 2)] : []),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -88, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [legF, leg],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, 0), 1), armIK(sh, hand, 1)],
        }),
      ];
    },
  };
}

Object.assign(CVIKY, {
  db_floor_press: press('floor'),
  db_bench_neutral: press('db'),
  bb_bench: press('bb'),

  // Tlak s gumou ve stoje: guma kolem zad, tlač před sebe ve výšce hrudníku, nezakláněj se.
  band_press: {
    keys: [
      { p: { t: 0 }, hold: 250, move: 800 },
      { p: { t: 1 }, hold: 200, move: 1200 },
    ],
    build({ t }) {
      const hip = P(116, 85);
      const sh = at(hip, -90, L.torso);
      const hand = P(sh.x + lerp(14, 45, t), sh.y + lerp(14, 10, t));
      const pit = off(sh, 4, 13); // guma vede pod paží a kolem zad
      return [
        ...figure({
          hip, sh, bend: 0, head: at(sh, -90, 15), shF: off(sh, 3, -2),
          legs: [legIK(hip, footAt(102), -1), legIK(hip, footAt(128), -1)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)],
        }),
        seg('cab', hand, pit, 2.5),
        seg('cab', pit, off(sh, -9, 9), 2.5),
      ];
    },
  },

  // Kliky o zvýšenou plochu: ruce na lavici nebo stole, tělo v rovině, lokty asi 45° od těla.
  incline_pushup: {
    hl: ['spine'],
    keys: [
      { p: { t: 0 }, hold: 300, move: 1200 },
      { p: { t: 1 }, hold: 150, move: 800 },
    ],
    build({ t }) {
      const A = P(66, 140);
      const phi = -lerp(43.5, 31, t);
      const kn = at(A, phi, L.sh);
      const hip = at(A, phi, L.sh + L.th);
      const sh = at(A, phi, L.sh + L.th + L.torso);
      const hand = P(150, 110);
      const leg = (dx, dy) => ({ kn: off(kn, dx, dy), an: off(A, dx, dy), to: at(off(A, dx, dy), 115, L.ft) });
      return [
        seg('eq', P(134, 114), P(188, 114), 6), seg('eq', P(140, 114), P(140, FLOOR), 4), seg('eq', P(182, 114), P(182, FLOOR), 4),
        ...figure({
          hip, sh, bend: 0, head: at(sh, phi, 15), hipF: off(hip, 4, -2), shF: off(sh, 4, -2),
          legs: [leg(4, -2), leg(0, 0)],
          arms: [armIK(off(sh, 4, -2), off(hand, 4, -1), 1), armIK(sh, hand, 1)],
        }, this.hl),
      ];
    },
  },

  // Přítah na stroji s oporou hrudníku: hrudník na polštáři, lokty podél těla dozadu.
  chest_supported_row: {
    keys: [
      { p: { t: 0 }, hold: 200, move: 900 },
      { p: { t: 1 }, hold: 400, move: 1300 },
    ],
    build({ t }) {
      const hip = P(88, 112);
      const th = -68;
      const sh = at(hip, th, L.torso);
      const f = fwd(th);
      const hand = mix(off(sh, 38, 26), off(sh, -2, 26), t);
      const top = off(hand, 1, -6);
      const pivot = P(sh.x + 44, sh.y - 40);
      const p0 = add(at(hip, th, 16), f, 9);
      return [
        seg('eq', P(hip.x + 6, hip.y + 8), P(hip.x + 6, FLOOR), 4),
        seg('eq', off(hip, -10, 8), off(hip, 20, 8), 6),
        seg('eq', p0, P(p0.x + 4, FLOOR), 4),
        seg('eq', p0, add(at(hip, th, 46), f, 9), 8),
        seg('eq', top, at(top, ang(top, pivot), 30), 4),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -60, 15), shF: off(sh, 3, -2),
          legs: [legIK(hip, footAt(124), -1), legIK(hip, footAt(127), -1)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)],
        }),
        grip(hand),
      ];
    },
  },

  db_row: oneArmRow('db'),
  kb_row: oneArmRow('kb'),
  trx_row: inclinedRow({ A: P(138, 142), anchor: P(196, 10), len: 96, phi0: 47, phi1: 63, door: 200 }),
  door_row: inclinedRow({ A: P(156, 142), anchor: P(178, 79), len: 25, phi0: 72, phi1: 82, door: 184 }),

  chin_up: chinUp(false),
  chin_up_band: chinUp(true),

  // Stahování gumy ukotvené nahoře (vkleče): lokty táhni dolů k bokům.
  band_pulldown: {
    mat: [44, 150],
    keys: [
      { p: { t: 0 }, hold: 300, move: 900 },
      { p: { t: 1 }, hold: 300, move: 1300 },
    ],
    build({ t }) {
      const kn = P(104, 145);
      const hip = at(kn, -92, L.th);
      const sh = at(hip, -94, L.torso);
      const leg = (dx, dy) => ({ kn: off(kn, dx, dy), an: off(P(73, 146), dx, dy), to: off(P(62, 148), dx, dy) });
      const hand = off(mix(off(sh, 12, -44), off(sh, 15, 5), t), 6 * bump(t), 0);
      const anchor = P(176, 6);
      return [
        seg('eq', P(180, FLOOR), P(180, 2), 5),
        seg('cab', hand, anchor, 2),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -86, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [leg(3, -2), leg(0, 0)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), 1), armIK(sh, hand, 1)],
        }),
        seg('grip', off(hand, -4, 1), off(hand, 5, -1), 4),
      ];
    },
  },
});

// ================= Zdraví ramen, horní záda, biceps, triceps =================

// Zevní rotace ve stoje (shora): loket u boku, předloktí se otáčí ven jako dveře na pantu, odpor ze strany.
function extRotTop(kind) {
  return {
    floor: false,
    caption: 'Pohled shora',
    keys: [
      { p: { a: 0 }, hold: 250, move: 1100 },
      { p: { a: 1 }, hold: 300, move: 1500 },
    ],
    build({ a }) {
      const c = P(120, 96);
      const el = off(c, 17, 3);
      const hand = at(el, lerp(-165, -45, a), L.fa + 3);
      const anchor = P(62, 74);
      return [
        kind === 'cable' ? circle('wt', anchor, 6) : seg('eq', off(anchor, 0, -26), off(anchor, 0, 26), 5),
        seg('cab', hand, anchor, 1.5),
        ...topBody(c),
        seg('body', off(c, 15, 0), el, 8),
        seg('hl', el, hand, 7),
      ];
    },
  };
}

// Bicepsový zdvih ve stoje: lokty u těla, nahoru bez švihu, dolů pomalu.
function curl(kind, up = 800, down = 1300) {
  return {
    keys: [
      { p: { t: 0 }, hold: 200, move: up },
      { p: { t: 1 }, hold: 300, move: down },
    ],
    build({ t }) {
      const hip = P(116, 83);
      const sh = at(hip, -90, L.torso);
      const fa = lerp(92, -62, t);
      const el = off(sh, 2, 25);
      const elF = off(el, 3, -2);
      const near = { el, ha: at(el, fa, L.fa) };
      const far = { el: elF, ha: at(elF, fa + 2, L.fa) };
      let back = [];
      let front = [];
      if (kind === 'db') {
        back = dbSide(far.ha, fa + 92, 'wtf');
        front = dbSide(near.ha, fa + 90);
      } else if (kind === 'cable') {
        back = [post(182, 60), seg('cab', near.ha, P(178, 140), 1.5)];
        front = [circle('wt', near.ha, 3)];
      } else {
        back = [seg('cab', near.ha, P(124, 148), 2)];
      }
      return [
        ...back,
        ...figure({ hip, sh, bend: 0, head: at(sh, -90, 15), shF: off(sh, 3, -2), legs: [legIK(hip, footAt(112), -1), legIK(hip, footAt(122), -1)], arms: [far, near] }),
        ...front,
      ];
    },
  };
}

// Stahování na triceps (kladka nebo guma nahoře): lokty u těla se nehýbou, dole propnout.
function pushdown(kind) {
  return {
    keys: [
      { p: { t: 0 }, hold: 200, move: 800 },
      { p: { t: 1 }, hold: 300, move: 1300 },
    ],
    build({ t }) {
      const hip = P(110, 84);
      const th = -84;
      const sh = at(hip, th, L.torso);
      const el = at(sh, 94, L.ua);
      const fa = lerp(-35, 88, t);
      const near = { el, ha: at(el, fa, L.fa) };
      const elF = off(el, 3, -2);
      const far = { el: elF, ha: at(elF, fa + 2, L.fa) };
      const cable = kind === 'cable';
      const anchor = cable ? P(sh.x + 26, 4) : P(sh.x + 38, 8);
      return [
        cable ? post(sh.x + 48, 0) : seg('eq', P(sh.x + 42, FLOOR), P(sh.x + 42, 0), 5),
        cable ? seg('eq', P(sh.x + 48, 0), off(anchor, -4, -4), 5) : seg('grip', P(sh.x + 42, 8), anchor, 3),
        seg('cab', near.ha, anchor, kind === 'cable' ? 1.5 : 2),
        ...figure({ hip, sh, bend: 0, head: at(sh, -86, 15), shF: off(sh, 3, -2), legs: [legIK(hip, footAt(104), -1), legIK(hip, footAt(118), -1)], arms: [far, near] }),
        seg('grip', off(near.ha, 0, -3), off(near.ha, 1, 4), 4),
      ];
    },
  };
}

Object.assign(CVIKY, {
  cable_ext_rot: extRotTop('cable'),
  band_ext_rot: extRotTop('band'),

  // Zevní rotace vleže na boku (od hlavy): horní loket na boku, předloktí zvedej ke stropu.
  side_ext_rot: {
    mat: [22, 218],
    caption: 'Pohled od hlavy',
    keys: [
      { p: { a: 0 }, hold: 300, move: 1200 },
      { p: { a: 1 }, hold: 300, move: 1600 },
    ],
    trail({ a }) { return at(P(116, 114), lerp(75, -80, a), L.fa); },
    build({ a }) {
      const sb = P(112, 138);
      const st = at(sb, -90, 30);
      const m = mix(sb, st, 0.5);
      const el = off(st, 4, 6);
      return [
        seg('far', P(114, 126), P(154, 128), 10),
        seg('far', P(114, 141), P(154, 142), 10),
        seg('body', sb, P(158, 146), 7),
        seg('body', sb, st, 14),
        circle('head', m, 10),
        circle('eye', at(m, 10, 6), 2.4),
        seg('body', st, el, 7),
        seg('hl', el, at(el, lerp(75, -80, a), L.fa), 7),
      ];
    },
  },

  // Face pull: lano ve výšce obličeje, táhni k obličeji, lokty do stran a nahoru.
  face_pull: {
    keys: [
      { p: { t: 0 }, hold: 200, move: 900 },
      { p: { t: 1 }, hold: 400, move: 1300 },
    ],
    build({ t }) {
      const hip = P(104, 84);
      const sh = at(hip, -92, L.torso);
      const hand = mix(off(sh, 46, -6), off(sh, 12, -16), t);
      const pulley = P(186, sh.y - 6);
      return [
        post(190, 10),
        seg('cab', hand, pulley, 1.5),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -90, 15), shF: off(sh, 3, -2),
          legs: [legIK(hip, footAt(92), -1), legIK(hip, footAt(118), -1)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, -2), -1), armIK(sh, hand, -1)],
        }),
        seg('grip', off(hand, 0, -4), off(hand, 0, 4), 4),
      ];
    },
  },

  // Zadní ramena na stroji (shora): hrudník na polštáři, rozpažuj s lehce pokrčenými lokty.
  reverse_fly_machine: {
    floor: false,
    caption: 'Pohled shora',
    keys: [
      { p: { a: 0 }, hold: 200, move: 1000 },
      { p: { a: 1 }, hold: 400, move: 1300 },
    ],
    build({ a }) {
      const c = P(120, 100);
      const arm = (s) => {
        const sh = off(c, 16 * s, 0);
        const d = s > 0 ? lerp(-82, 6, a) : lerp(-98, -186, a);
        const el = at(sh, d, L.ua);
        const ha = at(el, d - 12 * s, L.fa);
        return [seg('body', sh, el, 7), seg('body', el, ha, 7), seg('grip', at(ha, d + 90, -5), at(ha, d + 90, 5), 4)];
      };
      return [seg('eq', off(c, -14, -15), off(c, 14, -15), 8), ...topBody(c), ...arm(-1), ...arm(1)];
    },
  },

  // Rozpažování gumy (shora): paže před sebou ve výšce hrudníku, rozpažuj, lopatky k sobě.
  band_pull_apart: {
    floor: false,
    caption: 'Pohled shora',
    keys: [
      { p: { a: 0 }, hold: 250, move: 900 },
      { p: { a: 1 }, hold: 350, move: 1300 },
    ],
    build({ a }) {
      const c = P(120, 100);
      const hand = (s) => at(off(c, 16 * s, 0), s > 0 ? lerp(-82, -6, a) : lerp(-98, -174, a), 47);
      const hl = hand(-1);
      const hr = hand(1);
      return [
        ...topBody(c),
        seg('body', off(c, -16, 0), hl, 7),
        seg('body', off(c, 16, 0), hr, 7),
        seg('cab', hl, hr, 2.5),
      ];
    },
  },

  // Zadní ramena s lehkými jednoručkami (zepředu): vsedě v předklonu, rozpažuj s lehce pokrčenými lokty.
  light_rear_fly: {
    caption: 'Pohled zepředu',
    keys: [
      { p: { a: 0 }, hold: 250, move: 1000 },
      { p: { a: 1 }, hold: 300, move: 1400 },
    ],
    build({ a }) {
      const cx = 120;
      const shy = 98;
      const leg = (s) => [seg('body', P(cx + 11 * s, 114), P(cx + 16 * s, 118), 8), seg('body', P(cx + 16 * s, 118), P(cx + 17 * s, 144), 7), seg('body', P(cx + 17 * s, 144), P(cx + 22 * s, 147), 6)];
      const arm = (s) => {
        const sh = P(cx + 15 * s, shy);
        const d = s > 0 ? lerp(84, -4, a) : lerp(96, 184, a);
        const el = at(sh, d, L.ua);
        const ha = at(el, d + 10 * s * a, L.fa);
        return { sh, el, ha };
      };
      const al = arm(-1);
      const ar = arm(1);
      return [
        seg('eq', P(cx - 34, 122), P(cx + 34, 122), 7), seg('eq', P(cx - 28, 122), P(cx - 28, FLOOR), 4), seg('eq', P(cx + 28, 122), P(cx + 28, FLOOR), 4),
        ...leg(-1), ...leg(1),
        seg('body', P(cx, 112), P(cx, shy), 10),
        seg('body', al.sh, ar.sh, 9),
        seg('body', al.sh, al.el, 7), seg('body', al.el, al.ha, 7),
        seg('body', ar.sh, ar.el, 7), seg('body', ar.el, ar.ha, 7),
        dbEnd(al.ha), dbEnd(ar.ha),
        circle('head', P(cx, 104), L.head),
      ];
    },
  },

  db_hammer_curl: curl('db'),
  light_hammer_curl: curl('db', 1000, 2600),
  cable_curl: curl('cable'),
  band_curl: curl('band'),

  cable_pushdown: pushdown('cable'),
  band_pushdown: pushdown('band'),

  // Zapažování s lehkou jednoručkou: opora o židli, paže u těla, pohybuje se jen předloktí.
  light_kickback: {
    keys: [
      { p: { t: 0 }, hold: 200, move: 700 },
      { p: { t: 1 }, hold: 600, move: 1300 },
    ],
    build({ t }) {
      const hip = P(84, 86);
      const th = -16;
      const sh = at(hip, th, L.torso);
      const el = at(sh, 166, L.ua);
      const fa = lerp(95, 172, t);
      const near = { el, ha: at(el, fa, L.fa) };
      return [
        seg('eq', P(140, 112), P(178, 112), 6), seg('eq', P(144, 112), P(144, FLOOR), 4), seg('eq', P(174, 112), P(174, FLOOR), 4), seg('eq', P(178, 112), P(178, 72), 5),
        ...figure({
          hip, sh, bend: 0, head: at(sh, th, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [legIK(off(hip, 3, -2), footAt(70), -1), legIK(hip, footAt(104), -1)],
          arms: [armIK(off(sh, 3, -2), P(150, 108), 1), near],
        }),
        ...dbSide(near.ha, fa + 90),
      ];
    },
  },
});

// ================= Střed těla, kardio =================

// Pallof press (shora): bokem ke kladce / gumě, ruce od hrudníku před sebe, ramena se nenatočí.
function pallof(kind) {
  return {
    floor: false,
    caption: 'Pohled shora',
    hl: ['shoulders'],
    keys: [
      { p: { t: 0 }, hold: 300, move: 900 },
      { p: { t: 1 }, hold: 900, move: 1100 },
    ],
    build({ t }) {
      const c = P(126, 100);
      const hand = P(c.x, c.y - lerp(16, 47, t));
      const anchor = P(40, 84);
      return [
        kind === 'cable' ? circle('wt', anchor, 6) : seg('eq', off(anchor, 0, -26), off(anchor, 0, 26), 5),
        seg('cab', hand, anchor, 1.5),
        ...topBody(c, true),
        seg('body', off(c, -16, 0), hand, 7),
        seg('body', off(c, 16, 0), hand, 7),
        seg('grip', off(hand, -4, 0), off(hand, 4, 0), 4),
      ];
    },
  };
}

Object.assign(CVIKY, {
  // Plank: lokty pod rameny, tělo v rovině, zatni hýždě a břicho, dýchej plynule.
  plank: {
    hl: ['spine'],
    mat: [24, 200],
    keys: [
      { p: { b: 0 }, hold: 1200, move: 1400 },
      { p: { b: 0.7 }, hold: 200, move: 1400 },
    ],
    build({ b }) {
      const sh = P(150, 120);
      const A = at(sh, 170, 114);
      const kn = at(A, -10, L.sh);
      const hip = at(A, -10, L.sh + L.th);
      const leg = (dx, dy) => ({ kn: off(kn, dx, dy), an: off(A, dx, dy), to: at(off(A, dx, dy), 115, L.ft) });
      const arm = (dx, dy) => ({ el: P(sh.x + dx, 145 + dy), ha: P(sh.x + 23 + dx, 146 + dy) });
      return figure({
        hip, sh, bend: b, head: at(sh, -10, 15), hipF: off(hip, 4, -2), shF: off(sh, 4, -2),
        legs: [leg(4, -2), leg(0, 0)], arms: [arm(4, -2), arm(0, 0)],
      }, this.hl);
    },
  },

  pallof_cable: pallof('cable'),
  pallof_band: pallof('band'),

  // Dead bug: bedra přitisknutá k zemi, ruce ke stropu, střídavě natahuj nohy.
  dead_bug: {
    hl: ['lumbar'],
    mat: [26, 210],
    keys: [
      { p: { n: 0, f: 0 }, hold: 300, move: 1100 },
      { p: { n: 1, f: 0 }, hold: 400, move: 1100 },
      { p: { n: 0, f: 0 }, hold: 300, move: 1100 },
      { p: { n: 0, f: 1 }, hold: 400, move: 1100 },
    ],
    build({ n, f }) {
      const sh = P(72, 142);
      const hip = P(122, 142);
      const leg = (h, e) => legFK(h, lerp(-90, -12, e), lerp(0, -12, e), lerp(-70, -82, e));
      return figure({
        hip, sh, bend: 0, head: P(57, 139), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
        legs: [leg(off(hip, 3, -2), f), leg(hip, n)],
        arms: [armFK(off(sh, 3, -2), -88, -88), armFK(sh, -86, -86)],
      }, this.hl);
    },
  },

  // Bird dog: na čtyřech natáhni opačnou ruku a nohu, 2 s podrž, záda rovná.
  bird_dog: {
    hl: ['spine'],
    mat: [26, 210],
    keys: [
      { p: { a: 0, b: 0 }, hold: 300, move: 1000 },
      { p: { a: 1, b: 0 }, hold: 1400, move: 1000 },
      { p: { a: 0, b: 0 }, hold: 300, move: 1000 },
      { p: { a: 0, b: 1 }, hold: 1400, move: 1000 },
    ],
    build({ a, b }) {
      const hip = P(95, 113);
      const sh = P(143, 100);
      const hipF = off(hip, 4, -2);
      const shF = off(sh, 4, -2);
      const leg = (h, e) => legFK(h, lerp(95, 182, e), lerp(178, 182, e), lerp(168, 92, e));
      const arm = (s, e) => armFK(s, lerp(81, -4, e), lerp(81, -4, e));
      return figure({
        hip, sh, bend: 0, head: at(sh, -12, 15), hipF, shF,
        legs: [leg(hipF, a), leg(hip, b)],
        arms: [arm(shF, b), arm(sh, a)],
      }, this.hl);
    },
  },

  // Boční plank (zepředu): loket pod ramenem, boky nahoru, tělo v rovině.
  side_plank: {
    caption: 'Pohled zepředu',
    hl: ['spine'],
    mat: [24, 214],
    keys: [
      { p: { t: 0 }, hold: 500, move: 900 },
      { p: { t: 1 }, hold: 2400, move: 900 },
    ],
    build({ t }) {
      const S = P(70, 120); // spodní rameno nad loktem
      const u = P(Math.cos(lerp(-150, -167, t) * R), Math.sin(lerp(-150, -167, t) * R));
      const vd = P(u.y, -u.x); // ke spodní straně (k zemi)
      const sc = add(S, vd, -15);
      const pc = add(sc, u, -50);
      const b = frontBase(pc, sc);
      // frontBase: [0] = spodní strana (u země), [1] = horní strana
      const ld = lerp(0, 13, t);
      const leg = (i) => {
        const h = b.hip[i];
        const an = at(h, ld, L.th + L.sh);
        return { hip: h, kn: at(h, ld, L.th), an, to: off(an, 4, 3) };
      };
      const top = { sh: b.sh[1], ...armIK(b.sh[1], add(b.hip[1], vd, -3), -1) };
      return frontFigure({
        ...b,
        legs: [leg(0), leg(1)],
        arms: [{ sh: b.sh[0], el: P(b.sh[0].x, 145), ha: P(b.sh[0].x + 6, 146) }, top],
      }, this.hl);
    },
  },

  // Přitahování kolen ve visu: ramena dolů od uší, kolena k hrudníku, pánev se podsadí, dolů pomalu.
  hanging_knee_raise: {
    keys: [
      { p: { t: 0 }, hold: 300, move: 1000 },
      { p: { t: 1 }, hold: 300, move: 1400 },
    ],
    build({ t }) {
      const bar = P(122, -20);
      const sh = P(118, bar.y + 47);
      const hip = at(sh, lerp(92, 80, t), L.torso);
      const leg = (h) => legFK(h, lerp(92, -28, t), lerp(100, 66, t), lerp(110, 30, t));
      const hand = off(bar, 0, 2);
      return [
        seg('eq', P(92, bar.y), P(152, bar.y), 5),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -90, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [leg(off(hip, 3, -2)), leg(hip)],
          arms: [armIK(off(sh, 3, -2), off(hand, 3, 0), 1), armIK(sh, hand, 1)],
        }),
      ];
    },
  },

  // Chůze do kopce na pásu: sklon, nedrž se madel, paže se volně pohybují.
  incline_walk: {
    move: 420,
    keys: [
      { p: { nx: 20, nl: 0, nt: 0, fx: -20, fl: 0, ft: 45, s: -1 }, hold: 0 },
      { p: { nx: 0, nl: 0, nt: 11, fx: 0, fl: 10, ft: 15, s: 0 }, hold: 0 },
      { p: { nx: -20, nl: 0, nt: 45, fx: 20, fl: 0, ft: 0, s: 1 }, hold: 0 },
      { p: { nx: 0, nl: 10, nt: 15, fx: 0, fl: 0, ft: 11, s: 0 }, hold: 0 },
    ],
    build({ nx, nl, nt, fx, fl, ft, s }) {
      const deck = (x) => 146 - 0.1 * (x - 50);
      const hip = P(108, 79);
      const sh = at(hip, -84, L.torso);
      const foot = (x, l) => P(hip.x + x, deck(hip.x + x) - 4 - l);
      return [
        seg('eq', P(44, deck(44) + 3), P(176, deck(176) + 3), 6),
        seg('eq', P(170, deck(170) + 3), P(170, FLOOR), 5),
        seg('eq', P(170, deck(170)), P(178, 72), 5),
        seg('eq', P(166, 72), P(186, 67), 6),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -84, 15), shF: off(sh, 3, -2),
          legs: [legIK(hip, foot(fx, fl), -1, ft), legIK(hip, foot(nx, nl), -1, nt)],
          arms: [armFK(off(sh, 3, -2), 90 + 28 * s, 75 + 28 * s), armFK(sh, 90 - 28 * s, 75 - 28 * s)],
        }),
      ];
    },
  },

  // Rotoped / orbitrek: šlapej plynule, záda rovná.
  bike_intervals: {
    linear: true,
    keys: [
      { p: { a: 0 }, hold: 0, move: 500 },
      { p: { a: 180 }, hold: 0, move: 500 },
      { p: { a: 360 }, hold: 0, move: 0 },
    ],
    build({ a }) {
      const crank = P(124, 126);
      const hip = P(96, 82);
      const th = -58;
      const sh = at(hip, th, L.torso);
      const bar = P(150, 66);
      const pedal = (d) => at(crank, d, 13);
      return [
        seg('eq', P(84, 148), P(176, 148), 5),
        seg('eq', off(hip, 0, 7), crank, 5),
        seg('eq', crank, P(160, 124), 5),
        seg('eq', P(160, 124), P(100, 148), 4),
        seg('eq', P(157, 124), P(152, 68), 5),
        seg('eq', P(146, 66), P(158, 63), 6),
        circle('plate', P(160, 124), 15),
        seg('eq', crank, pedal(a + 180), 3),
        seg('eq', off(hip, -9, 7), off(hip, 9, 7), 6),
        ...figure({
          hip, sh, bend: 0, head: at(sh, -45, 15), hipF: off(hip, 3, -2), shF: off(sh, 3, -2),
          legs: [legIK(off(hip, 3, -2), off(pedal(a + 180), 0, -6), -1, 8), legIK(hip, off(pedal(a), -3, -4), -1, 8)],
          arms: [armIK(off(sh, 3, -2), off(bar, 3, -2), 1), armIK(sh, bar, 1)],
        }),
        seg('grip', crank, pedal(a), 3),
      ];
    },
  },

  // Švihadlo (zepředu): nízko a měkce na špičkách, výskok jen tolik, aby pod nohama prošlo švihadlo.
  rope_intervals: {
    caption: 'Pohled zepředu',
    linear: true,
    keys: [
      { p: { a: 0 }, hold: 0, move: 330 },
      { p: { a: 180 }, hold: 0, move: 330 },
      { p: { a: 360 }, hold: 0, move: 0 },
    ],
    build({ a }) {
      const lift = 7 * Math.max(0, -Math.cos(a * R)) ** 2;
      const cx = 120;
      const b = frontBase(P(cx, 84 - lift), P(cx, 34 - lift));
      const leg = (i, s) => {
        const an = P(cx + 6 * s, 140 - lift);
        return { hip: b.hip[i], kn: P(cx + 8 * s, 112 - lift), an, to: off(an, 3 * s, 6) };
      };
      const arm = (i, s) => ({ sh: b.sh[i], el: P(cx + 20 * s, 58 - lift), ha: P(cx + 38 * s, 70 - lift) });
      const al = arm(0, -1);
      const ar = arm(1, 1);
      const hy = 70 - lift;
      const apex = hy - Math.cos(a * R) * (Math.cos(a * R) > 0 ? 70 : 80);
      // Švihadlo jako lomená čára přímo po oblouku (výřez se pak řídí skutečnou výškou švihadla).
      const r = (v) => Math.round(v * 10) / 10; // bez zápisu typu 1e-15, ten by rozbil výřez
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const s = i / 10;
        pts.push(`${r(lerp(al.ha.x, ar.ha.x, s))} ${r(hy + (apex - hy) * 4 * s * (1 - s))}`);
      }
      const d = `M${pts.join('L')}`;
      const front = Math.sin(a * R) > 0;
      return [
        { t: 'path', c: front ? 'off' : 'cab', w: 2, d },
        ...frontFigure({ ...b, legs: [leg(0, -1), leg(1, 1)], arms: [al, ar] }),
        { t: 'path', c: front ? 'cab' : 'off', w: 2, d },
      ];
    },
  },
});

Object.assign(ANIMS, CVIKY);
