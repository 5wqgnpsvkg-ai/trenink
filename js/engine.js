// Logika: výběr cviků podle místa a omezení, sestavení tréninku, návrh váhy.
import { EX, EXERCISES, TEMPLATES, EQUIPMENT, sideAcc } from './data.js';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const round = (n) => Math.round(n * 100) / 100;
export const fmtKg = (n) => (n == null || n === '' ? '' : String(round(n)).replace('.', ','));
const fill = (n, v) => Array.from({ length: n }, () => v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function getLoc(st, id) {
  return st.locations.find((l) => l.id === id) || st.locations[0];
}

export function hasEq(loc, eq) {
  return loc.equipment.includes(eq) || (eq === 'db_light' && loc.equipment.includes('db'));
}

export function available(ex, loc) {
  return ex.req.every((r) => hasEq(loc, r));
}

export function allowed(ex, st) {
  const r = st.settings.restrictions;
  if (r.shoulder && (ex.sh || 0) >= 2) return false;
  if (r.back && (ex.bk || 0) >= 2) return false;
  return !st.excluded.includes(ex.id);
}

// Co by věc na tomhle místě přidala (nápověda u vybavení v Nastavení).
//   { count } nové cviky | { blocked: 'rameno'|'kříž'|'vyřazené' } | { needs: [krátké názvy] }
export function equipmentGain(st, loc, eqId) {
  const withEq = { ...loc, equipment: [...loc.equipment, eqId] };
  const newly = EXERCISES.filter((e) => !available(e, loc) && available(e, withEq));
  const ok = newly.filter((e) => allowed(e, st));
  if (ok.length) return { count: ok.length };
  if (newly.length) {
    const r = st.settings.restrictions;
    if (r.shoulder && newly.some((e) => (e.sh || 0) >= 2)) return { blocked: 'rameno' };
    if (r.back && newly.some((e) => (e.bk || 0) >= 2)) return { blocked: 'kříž' };
    return { blocked: 'vyřazené' };
  }
  const miss = new Set(EXERCISES.filter((e) => e.req.includes(eqId)).flatMap((e) => e.req.filter((x) => !hasEq(withEq, x))));
  return { count: 0, needs: EQUIPMENT.filter((q) => miss.has(q.id)).map((q) => q.short) };
}

function penalty(ex, st) {
  const r = st.settings.restrictions;
  return (r.shoulder ? ex.sh || 0 : 0) + (r.back ? ex.bk || 0 : 0);
}

// Cviky daného vzoru, které jdou na tomto místě udělat, seřazené od nejvhodnějšího.
export function ranked(pattern, loc, st) {
  return EXERCISES
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => e.p === pattern && available(e, loc) && allowed(e, st))
    .sort((a, b) => penalty(a.e, st) - penalty(b.e, st) || a.i - b.i)
    .map(({ e }) => e);
}

export function histKey(ex, locId) {
  return ex.machine ? `${ex.id}@${locId}` : ex.id;
}

export function lastPerf(st, key) {
  for (const w of st.workouts) {
    const it = w.items.find((i) => i.key === key && i.sets.some((s) => s.done));
    if (it) return { date: w.start, sets: it.sets.filter((s) => s.done) };
  }
  return null;
}

export function lastText(ex, last) {
  if (!last) return '';
  const d = new Date(last.date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' });
  let s;
  if (ex.load === 'weight') {
    const sameW = last.sets.every((x) => x.w === last.sets[0].w);
    s = sameW
      ? `${fmtKg(last.sets[0].w)} kg × ${last.sets.map((x) => x.r).join(', ')}`
      : last.sets.map((x) => `${fmtKg(x.w)}×${x.r}`).join(', ');
  } else if (ex.load === 'reps') s = `${last.sets.map((x) => x.r).join(', ')} opak.`;
  else if (ex.load === 'time') s = `${last.sets.map((x) => x.t).join(', ')} s`;
  else s = 'hotovo';
  return `Minule (${d}): ${s}`;
}

// Návrh na dnešek podle minulého výkonu („dvojitá progrese“).
export function suggest(ex, last, n) {
  if (ex.load === 'duration') return { msg: '' };
  const [lo, hi] = ex.reps;
  const side = ex.perSide ? ` na každou ${sideAcc(ex)}` : '';
  if (!last) {
    if (ex.load === 'weight')
      return { w: null, reps: fill(n, Math.round((lo + hi) / 2)), first: true,
        msg: `Poprvé: zvol váhu, se kterou dáš asi ${hi} opakování${side} a 2 bys ještě zvládl.` };
    if (ex.load === 'reps')
      return { reps: fill(n, lo), first: true, msg: `Poprvé: ${lo}–${hi} opakování${side}, ne do úplného vyčerpání.` };
    return { t: fill(n, lo), first: true, msg: `Poprvé: zkus výdrž ${lo}–${hi} s${side}.` };
  }
  const done = last.sets;
  const prev = (i) => done[Math.min(i, done.length - 1)] || {};

  if (ex.load === 'weight') {
    const w = done[0]?.w ?? null;
    const allTop = w != null && done.length >= n && done.every((s) => (s.r || 0) >= hi && (s.w || 0) >= w);
    if (allTop) {
      const nw = round(w + ex.inc);
      return { w: nw, reps: fill(n, lo), up: true,
        msg: `Minule všechny série na ${hi} opakování. Přidej na ${fmtKg(nw)} kg a začni zase od ${lo} opakování.` };
    }
    const anyLow = done.some((s) => (s.r || 0) < lo);
    return {
      w,
      reps: Array.from({ length: n }, (_, i) => clamp((prev(i).r || lo) + 1, lo, hi)),
      msg: w == null ? 'Zapiš váhu, se kterou cvičíš.'
        : anyLow ? `Zůstaň na ${fmtKg(w)} kg a zkus dostat každou sérii aspoň na ${lo} opakování.`
        : `Zůstaň na ${fmtKg(w)} kg a zkus v každé sérii o 1 opakování víc. Až dáš všechny série na ${hi}, přidáš váhu.`,
    };
  }
  if (ex.load === 'reps') {
    const allTop = done.length >= n && done.every((s) => (s.r || 0) >= hi);
    return {
      reps: Array.from({ length: n }, (_, i) => Math.max(lo, (prev(i).r || lo) + 1)),
      msg: allTop
        ? `Zvládáš horní hranici (${hi}). Zkus těžší variantu přes „Vyměnit“${ex.req.includes('band') ? ' nebo víc napni gumu' : ''}.`
        : `Zkus v každé sérii o 1 opakování víc.`,
    };
  }
  // time
  return {
    t: Array.from({ length: n }, (_, i) => (prev(i).t || lo) + 5),
    msg: 'Zkus každou výdrž o 5 s delší.',
  };
}

// Kroky rozcvičky pro dané místo: s podložkou nebo bez, v kratším tréninku bez kroků s pri 2.
export function warmSteps(st, ex, locId, mat) {
  const loc = getLoc(st, locId);
  const long = loc.minutes >= 45;
  return ex.blocks
    .filter((b) => b.mat == null || b.mat === mat)
    .flatMap((b) => b.steps.filter((s) => long || (s.pri || 1) < 2).map((s) => ({ ...s, st: b.st })));
}
const stepsEst = (steps) => steps.reduce((a, s) => a + (s.sec || s.est || 30), 0);

// Nastaví (nebo po přepnutí podložky přepočítá) kroky rozcvičky; hotové kroky zůstanou hotové.
export function setWarmSteps(st, it, locId, mat) {
  const ex = EX[it.exId];
  const doneIds = new Set((it.steps || []).filter((s, i) => it.sd?.[i]).map((s) => s.id));
  it.mat = mat;
  it.steps = warmSteps(st, ex, locId, mat);
  it.sd = it.steps.map((s) => doneIds.has(s.id));
  const first = it.sd.indexOf(false);
  it.si = first === -1 ? it.steps.length - 1 : first;
  it.est = stepsEst(it.steps);
}

// Pauza mezi sériemi i před dalším cvikem nejvýš 1 min (22. 12.: 2 min byly moc). V pauze jde přidat +15 s.
export const MAX_REST = 60;

export function makeItem(st, ex, locId, opts = {}) {
  const loc = getLoc(st, locId);
  const n = ex.load === 'duration' ? 1 : opts.sets || 3;
  const key = histKey(ex, locId);
  const last = lastPerf(st, key);
  const sug = suggest(ex, last, n);
  const sets = Array.from({ length: n }, (_, i) => {
    if (ex.blocks) return { done: false };
    if (ex.load === 'duration') return { t: ex.duration, done: false };
    if (ex.load === 'time') return { t: sug.t[i], done: false };
    return { w: ex.load === 'weight' ? sug.w : undefined, r: sug.reps[i], done: false };
  });
  const rest = ex.load === 'duration' ? 0 : Math.min(ex.rest, MAX_REST);
  const it = {
    uid: uid(),
    exId: ex.id,
    key,
    p: ex.p,
    rest,
    // Předpis pro záznam a export: kolik sérií, jaký rozsah, jaká pauza.
    plan: ex.load === 'duration' ? { sets: 1, dur: ex.duration ?? null } : { sets: n, reps: [...ex.reps], rest },
    sug: { msg: sug.msg, up: !!sug.up, first: !!sug.first, last: lastText(ex, last) },
    sets,
    sel: null,
    note: null,
    timer: ex.load === 'duration' && !ex.blocks ? { left: ex.duration, endAt: null, started: false } : null,
  };
  if (ex.blocks) setWarmSteps(st, it, locId, loc.mat !== false);
  return it;
}

function pickFor(slot, loc, st, used) {
  let list = ranked(slot.p, loc, st);
  let v = slot.v || 0;
  if (!list.length && slot.alt) {
    list = ranked(slot.alt, loc, st);
    v = slot.altV || 0;
  }
  list = list.filter((e) => !used.has(e.id));
  if (!list.length) return null;
  let ex = list[Math.min(v, list.length - 1)];
  const repId = st.replacements[loc.id]?.[ex.id];
  const rep = repId && EX[repId];
  if (rep && available(rep, loc) && allowed(rep, st) && !used.has(rep.id)) ex = rep;
  return ex;
}

export function maxPri(loc) {
  return loc.minutes >= 60 ? 3 : loc.minutes >= 45 ? 2 : 1;
}

export function buildPlan(st, tplKey, locId) {
  const loc = getLoc(st, locId);
  const tpl = TEMPLATES[tplKey];
  const used = new Set();
  const items = [];
  for (const slot of tpl.slots) {
    if (slot.pri > maxPri(loc)) continue;
    const ex = pickFor(slot, loc, st, used);
    if (!ex) continue;
    used.add(ex.id);
    items.push(makeItem(st, ex, loc.id, { sets: slot.sets }));
  }
  return items;
}

// Odhad délky v minutách.
export function estimateMin(items) {
  let s = 0;
  for (const it of items) {
    const ex = EX[it.exId];
    if (ex.blocks) { s += it.est || 0; continue; }
    if (ex.load === 'duration') { s += ex.duration; continue; }
    const work = ex.perSide ? 70 : 40;
    s += it.sets.length * (work + it.rest) + 45;
  }
  return Math.round(s / 60);
}

// Náhradní cviky pro výměnu. joint: 'sh' | 'bk' | null (bolest).
export function alternatives(st, item, locId, joint = null) {
  const loc = getLoc(st, locId);
  const cur = EX[item.exId];
  const inWorkout = new Set((st.active?.items || []).map((i) => i.exId));
  let list = ranked(cur.p, loc, st);
  if (cur.p === 'pull_v' || cur.p === 'pull_h') list = [...ranked('pull_h', loc, st), ...ranked('pull_v', loc, st)];
  list = list.filter((e, i, a) => a.indexOf(e) === i && e.id !== cur.id);
  if (joint) list = list.filter((e) => (e[joint] || 0) < (cur[joint] || 0) || (e[joint] || 0) === 0);
  return list.map((e) => ({ ex: e, inWorkout: inWorkout.has(e.id) }));
}

export function weekCount(st) {
  const d = new Date();
  const day = (d.getDay() + 6) % 7; // po = 0
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day).getTime();
  return st.workouts.filter((w) => w.start >= monday).length;
}

// Porovnání s minulým výkonem pro souhrn po tréninku.
export function improvements(st, workout) {
  const out = [];
  const older = { ...st, workouts: st.workouts.filter((w) => w.id !== workout.id && w.start < workout.start) };
  for (const it of workout.items) {
    const ex = EX[it.exId];
    if (!ex || ex.load === 'duration') continue;
    const done = it.sets.filter((s) => s.done);
    const last = lastPerf(older, it.key);
    if (!done.length || !last) continue;
    if (ex.load === 'weight') {
      const wNow = Math.max(...done.map((s) => s.w || 0));
      const wPrev = Math.max(...last.sets.map((s) => s.w || 0));
      if (wNow > wPrev) { out.push(`${ex.name}: +${fmtKg(wNow - wPrev)} kg`); continue; }
      if (wNow === wPrev) {
        const d = done.reduce((a, s) => a + (s.r || 0), 0) - last.sets.reduce((a, s) => a + (s.r || 0), 0);
        if (d > 0) out.push(`${ex.name}: +${d} opak.`);
      }
    } else if (ex.load === 'reps') {
      const d = done.reduce((a, s) => a + (s.r || 0), 0) - last.sets.reduce((a, s) => a + (s.r || 0), 0);
      if (d > 0) out.push(`${ex.name}: +${d} opak.`);
    } else if (ex.load === 'time') {
      const d = done.reduce((a, s) => a + (s.t || 0), 0) - last.sets.reduce((a, s) => a + (s.t || 0), 0);
      if (d > 0) out.push(`${ex.name}: +${d} s`);
    }
  }
  return out;
}
