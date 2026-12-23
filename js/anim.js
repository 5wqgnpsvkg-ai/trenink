// Kreslené animace postavičky pro kroky rozcvičky, u kterých fotka neukazuje přesně ten pohyb
// (schváleno 22. 12. 2026). V datech je u kroku / cviku pole anim s klíčem z ANIMS.
// V HTML: <svg data-anim="klíč"></svg>, po vykreslení obrazovky je rozběhne mountAll().
//
// Souřadnice kolem 240 × 160, podlaha je na y = 150. Výřez (poměr 3 : 2 jako fotky) se přiblíží podle pohybu.
// Postava je z boku čelem doprava: „far“ = vzdálenější ruka a noha (šedě), bližší bíle,
// „hl“ = část, na kterou se soustředit (červeně). Úhly ve stupních, 0 = doprava, 90 = dolů.
// Každá animace má klíčové polohy (keys) s parametry; mezi nimi se plynule přechází ve smyčce.

const FLOOR = 150;
const L = { torso: 50, neck: 6, head: 9, ua: 25, fa: 23, th: 33, sh: 31, ft: 11 };
const R = Math.PI / 180;

const P = (x, y) => ({ x, y });
const at = (p, deg, len) => P(p.x + Math.cos(deg * R) * len, p.y + Math.sin(deg * R) * len);
const mix = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const off = (p, dx, dy) => P(p.x + dx, p.y + dy);
const r1 = (n) => Math.round(n * 10) / 10;

// Dvoučlánková inverzní kinematika: z kořene a k cíli t (délky l1, l2); side ±1 = na kterou stranu se ohne kloub.
function ik(a, t, l1, l2, side) {
  const dx = t.x - a.x;
  const dy = t.y - a.y;
  const d = Math.max(1, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01));
  const base = Math.atan2(dy, dx);
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const ang = Math.acos(Math.max(-1, Math.min(1, c)));
  const mid = P(a.x + Math.cos(base + side * ang) * l1, a.y + Math.sin(base + side * ang) * l1);
  return [mid, P(a.x + Math.cos(base) * d, a.y + Math.sin(base) * d)];
}

const footAt = (x) => P(x, FLOOR - 4); // kotník stojící nohy
const legIK = (hip, ankle, side = -1, toeDeg = 17) => {
  const [kn, an] = ik(hip, ankle, L.th, L.sh, side);
  return { kn, an, to: at(an, toeDeg, L.ft) };
};
const legFK = (hip, t, s, f) => {
  const kn = at(hip, t, L.th);
  const an = at(kn, s, L.sh);
  return { kn, an, to: at(an, f, L.ft) };
};
const armIK = (sh, hand, side) => {
  const [el, ha] = ik(sh, hand, L.ua, L.fa, side);
  return { el, ha };
};
const armFK = (sh, u, f) => {
  const el = at(sh, u, L.ua);
  return { el, ha: at(el, f, L.fa) };
};

// ---------- kreslicí prvky ----------
const seg = (c, a, b, w) => ({ t: 'line', c, w, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
const circle = (c, p, r) => ({ t: 'circle', c, cx: p.x, cy: p.y, r });

// Postava z boku. j: { hip, sh, bend, head, legs: [far, near], arms: [far, near], hipF?, shF?, pelvis? }
// bend > 0 = záda vyhrbená (kulatá), bend < 0 = prohnutá.
function figure(j, hl = []) {
  const k = (part) => (hl.includes(part) ? 'hl' : 'body');
  const out = [];
  const limb = (from, l, c, w, keys) => {
    let prev = from;
    for (const key of keys) { out.push(seg(c, prev, l[key], w)); prev = l[key]; }
  };
  const [fl, nl] = j.legs;
  const [fa, na] = j.arms;
  if (fl) limb(j.hipF || j.hip, fl, 'far', 6, ['kn', 'an', 'to']);
  if (fa) limb(j.shF || j.sh, fa, 'far', 6, ['el', 'ha']);
  // trup jako křivka z kyčle k ramenu, prohnutí kolmo na trup (n míří na stranu zad)
  const th = Math.atan2(j.sh.y - j.hip.y, j.sh.x - j.hip.x);
  const n = P(Math.sin(th), -Math.cos(th));
  const mid = mix(j.hip, j.sh, 0.5);
  const c = P(mid.x + n.x * j.bend * 2, mid.y + n.y * j.bend * 2);
  out.push({ t: 'path', c: k('spine'), w: 10, d: `M${r1(j.hip.x)} ${r1(j.hip.y)}Q${r1(c.x)} ${r1(c.y)} ${r1(j.sh.x)} ${r1(j.sh.y)}` });
  if (hl.includes('lumbar')) {
    // jen bedra: spodní 45 % křivky trupu (rozdělení kvadratické křivky v t)
    const t = 0.45;
    const q = mix(j.hip, c, t);
    const e = mix(mix(j.hip, c, t), mix(c, j.sh, t), t);
    out.push({ t: 'path', c: 'hl', w: 10, d: `M${r1(j.hip.x)} ${r1(j.hip.y)}Q${r1(q.x)} ${r1(q.y)} ${r1(e.x)} ${r1(e.y)}` });
  }
  if (j.pelvis) out.push(seg(k('pelvis'), j.hip, j.pelvis, 8));
  out.push(seg('body', j.sh, j.head, 6));
  out.push(circle('head', j.head, L.head));
  if (nl) limb(j.hip, nl, k('nearLeg'), 7, ['kn', 'an', 'to']);
  if (na) limb(j.sh, na, k('nearArm'), 7, ['el', 'ha']);
  return out;
}

// ---------- jednotlivé animace (klíč = id kroku rozcvičky) ----------
export const ANIMS = {
  // Chůze na místě: střídavě zvedá kolena, paže jdou proti nohám, nikdy obě nohy ve vzduchu.
  march: {
    move: 380,
    keys: [
      { p: { n: 1, f: 0, s: 1 }, hold: 120 },
      { p: { n: 0, f: 0, s: 0 }, hold: 0 },
      { p: { n: 0, f: 1, s: -1 }, hold: 120 },
      { p: { n: 0, f: 0, s: 0 }, hold: 0 },
    ],
    build({ n, f, s }) {
      const hip = P(112, 82);
      const sh = at(hip, -90, L.torso);
      const leg = (l) => legFK(hip, 90 - 75 * l, 90 + 8 * l, 17 + 35 * l);
      const arm = (sw) => armFK(sh, 90 + 32 * sw, 40 + 32 * sw);
      return figure({ hip, sh, bend: 0, head: at(sh, -90, 15), legs: [leg(f), leg(n)], arms: [arm(-s), arm(s)] });
    },
  },

  // Houpání pánve vleže: bedra se přitisknou k podložce (zmizí mezera), kostrč se lehce zvedne.
  pelvic_tilt: {
    mat: [26, 204],
    hl: ['pelvis', 'lumbar'],
    move: 900,
    keys: [
      { p: { b: -6, pd: 24 }, hold: 500 },
      { p: { b: 1, pd: -14 }, hold: 700 },
    ],
    build({ b, pd }) {
      const sh = P(72, 144);
      const hip = P(120, 144);
      const an = P(166, FLOOR - 4);
      return figure({
        hip, sh, bend: b, head: P(57, 141), pelvis: at(hip, pd, 11),
        legs: [legIK(off(hip, -3, -2), off(an, -5, -1), -1), legIK(hip, an, -1)],
        arms: [null, armFK(sh, 8, 2)],
      }, this.hl);
    },
  },

  // Otevírání knihy: pohled od hlavy. Horní paže přejde obloukem na druhou stranu, hrudník se otevře,
  // pohled sleduje ruku, kolena zůstávají na sobě.
  open_book: {
    mat: [22, 218],
    caption: 'Pohled od hlavy',
    move: 1500,
    keys: [
      { p: { phi: -90, a: 22, face: 10 }, hold: 500 },
      { p: { phi: -145, a: -200, face: -165 }, hold: 800 },
    ],
    trail({ phi, a }) { return at(at(P(112, 138), phi, 30), a, 46); },
    build({ phi, a, face }) {
      const sb = P(112, 138);
      const st = at(sb, phi, 30);
      const m = mix(sb, st, 0.5);
      return [
        seg('far', P(114, 126), P(154, 128), 10), // horní stehno (kolena pokrčená dopředu)
        seg('far', P(114, 141), P(154, 142), 10), // spodní stehno
        seg('body', sb, P(158, 146), 7), // spodní paže leží na podložce
        seg('body', sb, st, 14), // hrudník (spojnice ramen)
        circle('head', m, 10),
        circle('eye', at(m, face, 6), 2.4), // kam se díváš
        seg('hl', st, at(st, a, 46), 7), // horní paže
      ];
    },
  },

  // Kočka a kráva na čtyřech: záda se střídavě vyhrbí (hlava dolů) a jemně prohnou (hlava nahoru).
  cat_cow: {
    mat: [34, 200],
    hl: ['spine'],
    move: 1100,
    keys: [
      { p: { b: 9, nk: 100, hy: 2 }, hold: 600 },
      { p: { b: -7, nk: -28, hy: -1 }, hold: 600 },
    ],
    build({ b, nk, hy }) {
      const hip = P(95, 113 + hy);
      const sh = P(143, 100);
      const leg = (dx, dy) => ({ kn: P(92 + dx, 146 + dy), an: P(60 + dx, 147 + dy), to: P(51 + dx, 149 + dy) });
      return figure({
        hip, sh, bend: b, head: at(sh, nk, 15), hipF: off(hip, 4, -2), shF: off(sh, 4, -2),
        legs: [leg(4, -2), leg(0, 0)],
        arms: [armIK(off(sh, 4, -2), P(154, 145), 1), armIK(sh, P(150, 147), 1)],
      }, this.hl);
    },
  },

  // Na čtyřech zadek k patám: dlaně zůstávají, zadek jde dozadu k patám, záda zůstávají rovná.
  rock_back: {
    mat: [34, 204],
    move: 1300,
    keys: [
      { p: { ha: -93, th: -10.4 }, hold: 400 },
      { p: { ha: -140, th: 0 }, hold: 500 },
    ],
    trail({ ha }) { return at(P(95, 146), ha, L.th); },
    build({ ha, th }) {
      const kn = P(95, 146);
      const hip = at(kn, ha, L.th);
      const sh = at(hip, th, L.torso);
      const leg = (dx, dy) => ({ kn: off(kn, dx, dy), an: P(63 + dx, 147 + dy), to: P(55 + dx, 149 + dy) });
      return figure({
        hip, sh, bend: 0, head: at(sh, th + 12, 15), hipF: off(hip, 4, -2), shF: off(sh, 4, -2),
        legs: [leg(4, -2), leg(0, 0)],
        arms: [armIK(off(sh, 4, -2), P(164, 145), 1), armIK(sh, P(160, 147), 1)],
      });
    },
  },

  // Předklon s rovnými zády: ruce v bok, zadek dozadu, kolena lehce povolená, záda pořád rovná.
  hinge: {
    hl: ['spine'],
    move: 1100,
    keys: [
      { p: { t: 0 }, hold: 500 },
      { p: { t: 1 }, hold: 600 },
    ],
    build({ t }) {
      const an = footAt(120);
      const hip = P(120 - 20 * t, 82 + 5 * t);
      const th = -90 + 52 * t;
      const sh = at(hip, th, L.torso);
      const front = P(-Math.sin(th * R), Math.cos(th * R));
      const hand = P(hip.x + Math.cos(th * R) * 7 + front.x * 7, hip.y + Math.sin(th * R) * 7 + front.y * 7);
      return figure({
        hip, sh, bend: 0, head: at(sh, th, 15),
        legs: [legIK(hip, off(an, -3, 0), -1), legIK(hip, an, -1)],
        arms: [armIK(sh, off(hand, -2, 0), 1), armIK(sh, hand, 1)],
      }, this.hl);
    },
  },

  // Kočka a kráva ve stoje: mírný podřep, dlaně na stehnech nad koleny, záda se vyhrbí a jemně prohnou.
  cat_cow_st: {
    hl: ['spine'],
    move: 1100,
    keys: [
      { p: { b: 8, nk: 75 }, hold: 600 },
      { p: { b: -6, nk: -15 }, hold: 600 },
    ],
    build({ b, nk }) {
      const hip = P(100, 96);
      const leg = legIK(hip, footAt(116), -1);
      const legF = legIK(hip, footAt(113), -1);
      const sh = at(hip, -30, L.torso);
      const hand = mix(hip, leg.kn, 0.88);
      return figure({
        hip, sh, bend: b, head: at(sh, nk, 15),
        legs: [legF, leg],
        arms: [armIK(sh, mix(hip, legF.kn, 0.88), 1), armIK(sh, hand, 1)],
      }, this.hl);
    },
  },

  // Přitažení kolene k hrudníku ve stoje: střídavě jedno koleno rukama k hrudníku, trup zůstává rovně.
  knee_hug: {
    move: 700,
    keys: [
      { p: { n: 0, f: 0 }, hold: 300 },
      { p: { n: 1, f: 0 }, hold: 800 },
      { p: { n: 0, f: 0 }, hold: 300 },
      { p: { n: 0, f: 1 }, hold: 800 },
    ],
    build({ n, f }) {
      const hip = P(112, 82);
      const sh = at(hip, -90, L.torso);
      const leg = (l) => legFK(hip, 90 - 140 * l, 90 + 18 * l, 17 + 45 * l);
      const ln = leg(n);
      const lf = leg(f);
      const l = Math.max(n, f);
      const up = n >= f ? ln : lf;
      const grip = at(up.kn, 90 + 18 * l, 7); // na holeni těsně pod kolenem
      const hand = mix(P(sh.x + 2, sh.y + 46), grip, l);
      return figure({
        hip, sh, bend: 0, head: at(sh, -90, 15),
        legs: [lf, ln],
        arms: [armIK(sh, off(hand, 2, 0), 1), armIK(sh, hand, 1)],
      });
    },
  },
};

// ---------- přehrávání ----------
const ease = (t) => (1 - Math.cos(Math.PI * t)) / 2;
const lerpP = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * t]));

function cycle(def) {
  return def.keys.reduce((s, k) => s + k.hold + (k.move ?? def.move), 0);
}

// def.linear: rovnoměrný pohyb bez zpomalení v krajních polohách (otáčení pedálů, švihadla).
function paramsAt(def, ms) {
  const keys = def.keys;
  const e = def.linear ? (t) => t : ease;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (ms < k.hold) return k.p;
    ms -= k.hold;
    const mv = k.move ?? def.move;
    if (ms < mv) return lerpP(k.p, keys[(i + 1) % keys.length].p, e(ms / mv));
    ms -= mv;
  }
  return keys[0].p;
}

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

// Výřez, ve kterém je celý pohyb: projde celou smyčku, vezme krajní body a přiblíží (poměr 3 : 2, podlaha dole).
function fitBox(def, total, trail) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const add = (x, y, m = 0) => {
    x0 = Math.min(x0, x - m); y0 = Math.min(y0, y - m);
    x1 = Math.max(x1, x + m); y1 = Math.max(y1, y + m);
  };
  for (let i = 0; i <= 48; i++) {
    for (const p of def.build(paramsAt(def, (total * i) / 48))) {
      if (p.t === 'line') { add(p.x1, p.y1, p.w / 2); add(p.x2, p.y2, p.w / 2); }
      else if (p.t === 'circle') add(p.cx, p.cy, p.r);
      else {
        const n = p.d.match(/-?\d+(\.\d+)?/g).map(Number);
        for (let k = 0; k < n.length; k += 2) add(n[k], n[k + 1], p.w / 2);
      }
    }
  }
  for (const p of trail || []) add(p.x, p.y, 2);
  const pad = 12;
  // def.floor === false: pohled shora nebo zepředu bez podlahy, postava se vycentruje i svisle
  const fl = def.floor !== false;
  const bottom = fl ? Math.max(y1, FLOOR) + 8 : y1 + pad;
  const w = Math.max(x1 - x0 + 2 * pad, (bottom - y0 + pad) * 1.5, 160);
  const h = w / 1.5;
  return { x: (x0 + x1) / 2 - w / 2, y: fl ? bottom - h : (y0 + y1) / 2 - h / 2, w, h };
}

// Rozběhne animaci v daném <svg>. Běží jen, když je vidět na obrazovce. Vrací funkci pro zastavení.
export function mountAnim(svg, id, opts = {}) {
  const def = ANIMS[id];
  if (!def) return () => {};
  const total = cycle(def);
  const trail = def.trail && Array.from({ length: 121 }, (_, i) => def.trail(paramsAt(def, (total * i) / 120)));
  const vb = fitBox(def, total, trail);
  svg.setAttribute('viewBox', [vb.x, vb.y, vb.w, vb.h].map(r1).join(' '));
  svg.classList.add('ani');
  svg.replaceChildren();
  if (def.floor !== false) svg.append(el('line', { class: 'floor', x1: r1(vb.x), y1: FLOOR + 0.5, x2: r1(vb.x + vb.w), y2: FLOOR + 0.5 }));
  if (def.mat) {
    // podložka: pod postavou, ale ne přes okraj výřezu
    const m0 = Math.max(def.mat[0], vb.x + 6);
    const m1 = Math.min(def.mat[1], vb.x + vb.w - 6);
    svg.append(el('rect', { class: 'mat', x: r1(m0), y: FLOOR - 1, width: r1(m1 - m0), height: 4, rx: 2 }));
  }
  if (trail) svg.append(el('path', { class: 'trail', d: `M${trail.map((p) => `${r1(p.x)} ${r1(p.y)}`).join('L')}` }));
  const g = el('g', {});
  svg.append(g);
  const nodes = [];
  const draw = (prims) => {
    prims.forEach((pr, i) => {
      let n = nodes[i];
      if (!n) {
        n = el(pr.t, {});
        g.append(n);
        nodes[i] = n;
      }
      n.setAttribute('class', pr.c);
      if (pr.t === 'line') {
        n.setAttribute('x1', r1(pr.x1)); n.setAttribute('y1', r1(pr.y1));
        n.setAttribute('x2', r1(pr.x2)); n.setAttribute('y2', r1(pr.y2));
      } else if (pr.t === 'circle') {
        n.setAttribute('cx', r1(pr.cx)); n.setAttribute('cy', r1(pr.cy)); n.setAttribute('r', pr.r);
      } else {
        n.setAttribute('d', pr.d);
      }
      if (pr.w) n.setAttribute('stroke-width', pr.w);
    });
  };
  let raf = 0;
  const loop = (now) => {
    draw(def.build(paramsAt(def, now % total)));
    raf = requestAnimationFrame(loop);
  };
  // opts.key: jen nehybná klíčová poloha (pro kontrolu kresby)
  if (opts.key != null) {
    draw(def.build(def.keys[Math.min(opts.key, def.keys.length - 1)].p));
    return () => {};
  }
  draw(def.build(paramsAt(def, performance.now() % total)));
  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) raf = requestAnimationFrame(loop);
  });
  io.observe(svg);
  return () => { cancelAnimationFrame(raf); io.disconnect(); };
}

// Kreslicí sada pro další animace: animace cviků (anim-cviky.js) se přidají do ANIMS přes Object.assign.
export const kit = { FLOOR, L, R, P, at, mix, off, footAt, legIK, legFK, armIK, armFK, figure, seg, circle };

// Popisek pod animací (např. „Pohled od hlavy“), nebo ''.
export const animCaption = (id) => ANIMS[id]?.caption || '';

// Po překreslení obrazovky: zastaví animace, které už nejsou na stránce, a rozběhne nové <svg data-anim>.
// Čas běží společně pro všechny, takže překreslení animaci neresetuje.
const running = new Map();
export function mountAll(root = document) {
  for (const [svg, stop] of running) if (!svg.isConnected) { stop(); running.delete(svg); }
  for (const svg of root.querySelectorAll('svg[data-anim]')) {
    if (!running.has(svg)) running.set(svg, mountAnim(svg, svg.dataset.anim));
  }
}
