// Uživatelské rozhraní aplikace Trénink.
import { EX, TEMPLATES, ROTATION, PATTERNS, EQUIPMENT, IMAGE_FILES } from './data.js';
import { state, save, saveSoon, replaceState, exportData, requestPersistence } from './store.js';
import {
  uid, fmtKg, getLoc, buildPlan, estimateMin, alternatives, makeItem, weekCount, improvements, equipmentGain,
} from './engine.js';
import { unlockAudio, unlockSpeech, tick, finalBeep, speak, keepAwake } from './audio.js';

export const APP_VERSION = '0.4.0';
const IMG_CACHE = 'trenink-img-v1';

const ui = {
  tab: 'home',
  homeLoc: null, // vybrané místo na úvodu (null = dlaždice s výběrem místa)
  view: state.active ? 'workout' : 'tabs',
  sheet: null,
  chosenTpl: null,
  historyId: null,
  finishedId: null,
  painJoint: null,
  painExclude: true,
  swapRemember: false,
  openLocs: new Set(),
  update: null,
};

// ---------- pomocné funkce ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const parseNum = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const parseIntSafe = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
const pad = (n) => String(n).padStart(2, '0');
function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
const fmtDay = (ts) => new Date(ts).toLocaleDateString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric' });
const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const ORD = ['První', 'Druhá', 'Třetí', 'Čtvrtá', 'Pátá', 'Šestá'];
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

let toastTimer = null;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  dumbbell: svg('<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>'),
  list: svg('<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
  body: svg('<circle cx="12" cy="4.5" r="2"/><path d="M12 7v7M7 9.5h10M9 21l3-7 3 7"/>'),
  sliders: svg('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  play: svg('<path d="M7 5l12 7-12 7z" fill="currentColor"/>'),
  pause: svg('<path d="M8 5v14M16 5v14"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  swap: svg('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'),
  alert: svg('<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5h.01"/>'),
  left: svg('<path d="M15 5l-7 7 7 7"/>'),
  right: svg('<path d="M9 5l7 7-7 7"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  trash: svg('<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
  walk: svg('<circle cx="13" cy="4.5" r="1.8"/><path d="M13 8.5l-1.5 6 3 3V21M11.5 14.5L9 21M13 8.5l-3 2.5-1.5 3M13 8.5l2 3.5 3 1"/>'),
  house: svg('<path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>'),
  pin: svg('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
};
// Ikona místa na úvodní dlaždici.
const locIcon = (l) => (l.id === 'home' ? I.house : l.id === 'gym_cz' ? I.dumbbell : I.pin);

// ---------- trénink: stav ----------
const act = () => state.active;
const curItem = () => act()?.items[act().cur];
const itemDone = (it) => it.skipped || it.sets.every((s) => s.done);
function activeSetIdx(it) {
  if (it.sel != null) return it.sel;
  const i = it.sets.findIndex((s) => !s.done);
  return i === -1 ? null : i;
}
function nextUndone(a, from) {
  for (let i = from + 1; i < a.items.length; i++) if (!itemDone(a.items[i])) return i;
  for (let i = 0; i < from; i++) if (!itemDone(a.items[i])) return i;
  return null;
}
function setText(ex, s) {
  if (ex.load === 'weight') return `${s.w == null ? '–' : fmtKg(s.w)} kg × ${s.r ?? '–'}`;
  if (ex.load === 'reps') return `${s.r ?? '–'} opak.${ex.perSide ? ' / strana' : ''}`;
  if (ex.load === 'time') return `${s.t ?? '–'} s${ex.perSide ? ' / strana' : ''}`;
  return s.done ? 'hotovo' : '';
}

function startWorkout() {
  const tpl = ui.chosenTpl || ROTATION[state.nextIdx % ROTATION.length];
  const locId = state.lastLocId;
  const items = buildPlan(state, tpl, locId);
  state.active = { id: uid(), start: Date.now(), locId, tpl, items, cur: 0, rest: null, setTimer: null };
  unlockAudio();
  unlockSpeech();
  keepAwake(true);
  requestPersistence();
  ui.view = 'workout';
  save();
  render();
  window.scrollTo(0, 0);
}

function goTo(i) {
  const a = act();
  a.cur = Math.max(0, Math.min(a.items.length - 1, i));
  a.setTimer = null;
  save();
  render();
  window.scrollTo(0, 0);
}

function startRest(sec, next, say) {
  const a = act();
  if (!sec) { a.rest = null; return; }
  a.rest = { endAt: Date.now() + sec * 1000, total: sec, next, say, lastTick: null };
}

function endRest(withSound) {
  const a = act();
  if (!a?.rest) return;
  if (withSound && state.settings.beep) finalBeep();
  const say = a.rest.say;
  a.rest = null;
  if (withSound && state.settings.voice && say) setTimeout(() => speak(say), state.settings.beep ? 600 : 0);
  save();
  render();
}

function completeSet() {
  const a = act();
  const it = curItem();
  const ex = EX[it.exId];
  const i = activeSetIdx(it);
  if (i == null) return;
  const s = it.sets[i];
  if (ex.load === 'weight' && s.w == null) return toast('Zadej váhu');
  if ((ex.load === 'weight' || ex.load === 'reps') && !(s.r > 0)) return toast('Zadej počet opakování');
  if (ex.load === 'time' && !(s.t > 0)) return toast('Zadej počet sekund');
  const wasDone = s.done;
  s.done = true;
  it.sel = null;
  a.setTimer = null;
  if (ex.load === 'weight') it.sets.forEach((x, j) => { if (j > i && !x.done) x.w = s.w; });
  if (wasDone) { save(); render(); return; }

  const ni = activeSetIdx(it);
  if (ni != null) {
    startRest(it.rest, `Další: ${ni + 1}. série z ${it.sets.length} · ${setText(ex, it.sets[ni])}`,
      `Konec pauzy. ${ORD[ni] || ''} série, ${ex.name}.`);
  } else {
    const nx = nextUndone(a, a.cur);
    if (nx != null) {
      a.cur = nx;
      const nex = EX[a.items[nx].exId];
      if (nex.load !== 'duration') startRest(it.rest, `Další cvik: ${nex.name}`, `Konec pauzy. Další cvik: ${nex.name}.`);
      window.scrollTo(0, 0);
    }
  }
  save();
  render();
}

function doSwap(newId, { remember = false, pain = null } = {}) {
  const a = act();
  const it = curItem();
  const ex = EX[newId];
  const anyDone = it.sets.some((s) => s.done);
  const remaining = it.sets.filter((s) => !s.done).length || it.sets.length;
  const ni = makeItem(state, ex, a.locId, { sets: remaining });
  ni.origId = it.origId || it.exId;
  if (pain) it.pain = pain;
  if (anyDone) {
    it.sets = it.sets.filter((s) => s.done);
    it.sel = null;
    a.items.splice(a.cur + 1, 0, ni);
    a.cur += 1;
  } else {
    a.items[a.cur] = ni;
  }
  if (remember) {
    state.replacements[a.locId] = state.replacements[a.locId] || {};
    state.replacements[a.locId][ni.origId] = newId;
  }
  a.setTimer = null;
  ui.sheet = null;
  save();
  render();
  window.scrollTo(0, 0);
  toast(`Vyměněno: ${ex.name}${remember ? ' (zapamatováno)' : ''}`);
}

// „Bez skákání“: všechno se švihadlem, co v tréninku ještě není hotové, nahradí tichou variantou (chůze na místě).
function noJump() {
  const a = act();
  let n = 0;
  a.items = a.items.map((it) => {
    const ex = EX[it.exId];
    const q = ex.quiet && EX[ex.quiet];
    if (!q || it.sets.some((s) => s.done) || a.items.some((x) => x.exId === q.id)) return it;
    const ni = makeItem(state, q, a.locId);
    ni.origId = it.origId || it.exId;
    n++;
    return ni;
  });
  a.setTimer = null;
  save();
  render();
  window.scrollTo(0, 0);
  toast(n > 1 ? 'Bez skákání: rozcvička i kardio jsou teď chůze na místě' : 'Bez skákání: místo švihadla chůze na místě');
}

function excludeCurrent() {
  const id = curItem().exId;
  if (!state.excluded.includes(id)) state.excluded.push(id);
}

function finishWorkout() {
  const a = act();
  const items = a.items
    .filter((it) => it.sets.some((s) => s.done))
    .map((it) => ({
      exId: it.exId, key: it.key, p: it.p, pain: it.pain || null,
      sets: it.sets.filter((s) => s.done).map(({ w, r, t }) => ({ w, r, t, done: true })),
    }));
  ui.sheet = null;
  keepAwake(false);
  if (!items.length) {
    state.active = null;
    ui.view = 'tabs';
    save();
    render();
    return;
  }
  const rec = {
    id: a.id, start: a.start, end: Date.now(), locId: a.locId,
    locName: getLoc(state, a.locId).name, tpl: a.tpl, items,
  };
  state.workouts.unshift(rec);
  state.nextIdx = (ROTATION.indexOf(a.tpl) + 1) % ROTATION.length;
  state.active = null;
  ui.chosenTpl = null;
  ui.view = 'finish';
  ui.finishedId = rec.id;
  save();
  render();
  window.scrollTo(0, 0);
}

function discardWorkout() {
  state.active = null;
  ui.sheet = null;
  ui.view = 'tabs';
  keepAwake(false);
  save();
  render();
}

const countSets = (w) => w.items.reduce((n, it) => n + (EX[it.exId]?.load === 'duration' ? 0 : it.sets.length), 0);
const volume = (w) => w.items.reduce((v, it) => {
  const ex = EX[it.exId];
  if (ex?.load !== 'weight') return v;
  return v + it.sets.reduce((a, s) => a + (s.w || 0) * (s.r || 0) * (ex.perHand ? 2 : 1), 0);
}, 0);

const statsMinSets = (w, mins) => {
  const n = countSets(w);
  return `<div class="stat"><b>${mins}</b><span>${plural(mins, 'minuta', 'minuty', 'minut')}</span></div>
      <div class="stat"><b>${n}</b><span>${plural(n, 'série', 'série', 'sérií')}</span></div>`;
};

// ---------- obrazovky ----------
function render() {
  const root = $('#app');
  if (ui.view === 'workout' && state.active) root.innerHTML = viewWorkout();
  else if (ui.view === 'finish') root.innerHTML = viewFinish();
  else { ui.view = 'tabs'; root.innerHTML = viewTabs(); }
  $('#sheet').innerHTML = ui.sheet ? sheetHtml() : '';
  document.body.classList.toggle('noscroll', !!ui.sheet || !!(ui.view === 'workout' && state.active?.rest));
  loop();
}

function viewTabs() {
  const views = { home: viewHome, history: ui.historyId ? viewHistoryDetail : viewHistory, body: viewBody, settings: viewSettings };
  const tab = (id, label, icon) => `<button class="${ui.tab === id ? 'on' : ''}" data-a="nav" data-tab="${id}">${icon}<span>${label}</span></button>`;
  return `<div class="page">${views[ui.tab]()}</div>
  <nav class="tabbar">${tab('home', 'Trénink', I.dumbbell)}${tab('history', 'Historie', I.list)}${tab('body', 'Tělo', I.body)}${tab('settings', 'Nastavení', I.sliders)}</nav>`;
}

function planLabel(it) {
  const ex = EX[it.exId];
  if (ex.load === 'duration') return `${Math.round(ex.duration / 60)} min`;
  return `${it.sets.length}× ${ex.reps[0]}–${ex.reps[1]}${ex.load === 'time' ? ' s' : ''}`;
}

// Rozdělaný trénink: na úvodu i u vybraného místa.
function resumeCard() {
  const a = state.active;
  if (!a) return '';
  const doneSets = a.items.reduce((n, it) => n + it.sets.filter((s) => s.done).length, 0);
  return `<section class="card resume"><div class="eyebrow">Rozdělaný trénink</div>
      <div><b>${TEMPLATES[a.tpl].name}</b> · ${esc(getLoc(state, a.locId).name)} · ${doneSets} sérií hotovo</div>
      <div class="row2"><button class="btn primary" data-a="resume">${I.play} Pokračovat</button><button class="btn" data-a="discardActive">Zahodit</button></div></section>`;
}

// Úvod: velká dlaždice pro každé místo. Klepnutím se otevře plán tréninku pro to místo.
function viewHome() {
  if (ui.homeLoc) return viewPlan();
  const tplKey = ui.chosenTpl || ROTATION[state.nextIdx % ROTATION.length];
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;

  let h = `<header class="top"><h1>Kam jdeš cvičit?</h1><div class="sub">${new Date().toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' })}</div></header>`;

  if (ui.update) h += `<section class="card notice"><b>Je tu nová verze aplikace.</b><button class="btn primary" data-a="applyUpdate">Aktualizovat</button></section>`;
  if (isIOS && !standalone && !state.settings.installHintHidden)
    h += `<section class="card notice"><div><b>Přidej si aplikaci na plochu</b><div class="small muted">V Safari ťukni na <b>Sdílet</b> (čtverec se šipkou) → <b>Přidat na plochu</b>. Pak poběží jako normální aplikace i offline.</div></div><button class="icon-btn" data-a="hideInstall" aria-label="Skrýt">${I.x}</button></section>`;
  h += resumeCard();

  h += `<div class="tiles">${state.locations.map((l) => {
    const mins = estimateMin(buildPlan(state, tplKey, l.id));
    const last = state.workouts.find((w) => w.locId === l.id);
    return `<button class="tile" data-a="openLoc" data-id="${l.id}">
      <span class="tile-ic">${locIcon(l)}</span>
      <span class="tile-go">${I.right}</span>
      <span class="tile-txt"><span class="tile-name">${esc(l.name)}</span>
        <span class="tile-sub">${TEMPLATES[tplKey].name} · ≈ ${mins} min</span>
        ${last ? `<span class="tile-sub">Naposledy ${fmtDay(last.start)}</span>` : ''}</span>
    </button>`;
  }).join('')}</div>`;
  return h;
}

// Plán tréninku pro vybrané místo.
function viewPlan() {
  const nextKey = ROTATION[state.nextIdx % ROTATION.length];
  const tplKey = ui.chosenTpl || nextKey;
  const tpl = TEMPLATES[tplKey];
  const loc = getLoc(state, ui.homeLoc);
  const items = buildPlan(state, tplKey, loc.id);
  const a = state.active;

  return `<button class="back" data-a="backHome">${I.left} Kam jdeš cvičit</button>
    <header class="top"><h1>${esc(loc.name)}</h1></header>
    ${resumeCard()}
    <section class="card hero">
      <div class="eyebrow">${tplKey === nextKey ? 'Další na řadě' : 'Vybraný trénink'}</div>
      <div class="hero-row"><div><div class="hero-title">${tpl.name}</div><div class="muted">${tpl.focus}</div></div>
        <div class="seg">${ROTATION.map((k) => `<button class="${k === tplKey ? 'on' : ''}" data-a="pickTpl" data-k="${k}">${k}</button>`).join('')}</div></div>
      <ol class="plan-list">${items.map((it) => `<li><span>${esc(EX[it.exId].name)}</span><span class="muted">${planLabel(it)}</span></li>`).join('')}</ol>
      <div class="muted small">≈ ${estimateMin(items)} min · ${items.length} ${plural(items.length, 'položka', 'položky', 'položek')}</div>
      <button class="btn primary big" data-a="start" ${a ? 'disabled' : ''}>${I.play} Začít trénink</button>
    </section>`;
}

// Kolik tréninků tento týden (v Historii).
function weekCard() {
  const wc = weekCount(state);
  const goal = state.settings.weeklyGoal;
  return `<section class="card"><div class="split"><div><div class="label tight">Tento týden</div><b class="big-num">${wc}</b> <span class="muted">z ${goal} tréninků</span></div>
    <div class="week-dots">${Array.from({ length: Math.max(goal, wc) }, (_, i) => `<i class="${i < wc ? 'on' : ''}"></i>`).join('')}</div></div></section>`;
}

function exNotes(ex) {
  const r = state.settings.restrictions;
  const n = [];
  if (r.shoulder && ex.sh === 1) n.push('Rameno: cvič jen v rozsahu, kde nic nebolí.');
  if (r.back && ex.bk === 1) n.push('Kříž: záda drž rovná, váhu raději menší.');
  if (r.bp && ex.load === 'weight') n.push('Při námaze vydechuj, nezadržuj dech.');
  return n.map((t) => `<div class="note">${I.alert}<span>${t}</span></div>`).join('');
}

function stepper(field, val, label, mode) {
  return `<div class="stepper">
    <button class="step" data-a="step" data-f="${field}" data-d="-1" aria-label="Méně">${I.minus}</button>
    <div class="step-val"><input data-in="${field}" value="${esc(val ?? '')}" inputmode="${mode}" ${mode === 'numeric' ? 'pattern="[0-9]*"' : ''} placeholder="–" autocomplete="off"><span>${label}</span></div>
    <button class="step" data-a="step" data-f="${field}" data-d="1" aria-label="Více">${I.plus}</button></div>`;
}

function viewWorkout() {
  const a = act();
  const it = curItem();
  const ex = EX[it.exId];
  const tpl = TEMPLATES[a.tpl];
  const allDone = a.items.every(itemDone);
  const isLast = a.cur === a.items.length - 1;
  const n = it.sets.length;

  let body = '';
  if (allDone) body += `<section class="card all-done"><b>Všechno odcvičeno 💪</b><div class="small muted">Ulož trénink, ať se ti započítá.</div><button class="btn primary big" data-a="endSave">${I.check} Dokončit a uložit</button></section>`;

  if (ex.load === 'duration') {
    const t = it.timer;
    const done = it.sets[0].done;
    const left = t.endAt ? Math.ceil((t.endAt - Date.now()) / 1000) : t.left;
    body += `<div class="ex-pat">${PATTERNS[ex.p]} · ${a.cur + 1} z ${a.items.length}</div>
      <h2 class="ex-name">${esc(ex.name)}</h2>
      ${exImgs(ex)}
      <div class="big-timer" data-tick="dur">${fmtTime(left)}</div>
      ${stepList(ex)}
      ${done
        ? `<div class="done-msg">${I.check} Hotovo</div>${!allDone ? `<button class="btn primary big" data-a="nextEx">Pokračovat ${I.right}</button>` : ''}`
        : `<div class="row2"><button class="btn big" data-a="durToggle">${t.endAt ? `${I.pause} Pauza` : `${I.play} ${t.left < ex.duration ? 'Pokračovat' : 'Start'}`}</button>
           <button class="btn primary big" data-a="durDone">${I.check} Hotovo</button></div>`}
      <div class="ex-actions ${ex.quiet && !done ? '' : 'one'}"><button class="btn" data-a="swapOpen">${I.swap}<span>Vyměnit</span></button>
        ${ex.quiet && !done ? `<button class="btn" data-a="noJump">${I.walk}<span>Bez skákání</span></button>` : ''}</div>`;
  } else {
    const ai = activeSetIdx(it);
    const [lo, hi] = ex.reps;
    const unit = ex.load === 'time' ? 's' : 'opak.';
    const imgs = exImgs(ex);
    const rows = it.sets.map((s, i) => {
      if (i !== ai) {
        return `<button class="set-row ${s.done ? 'done' : ''}" data-a="selSet" data-i="${i}">
          <span class="n">${s.done ? I.check : i + 1}</span><span>${setText(ex, s)}</span></button>`;
      }
      const st = a.setTimer && a.setTimer.uid === it.uid && a.setTimer.i === i ? a.setTimer : null;
      let ctl = '';
      if (ex.load === 'weight') ctl += stepper('w', s.w == null ? '' : fmtKg(s.w), `kg${ex.perHand ? ' / jednoručka' : ''}`, 'decimal');
      if (ex.load === 'time') {
        ctl += stepper('t', s.t, `sekund${ex.perSide ? ' / strana' : ''}`, 'numeric');
        ctl += st
          ? `<div class="big-timer small-t" data-tick="settimer">${fmtTime(Math.ceil((st.endAt - Date.now()) / 1000))}</div><button class="btn big" data-a="setTimerStop">Stop (uložit čas)</button>`
          : `<button class="btn big" data-a="setTimerStart">${I.play} Odpočet ${s.t} s</button>`;
      } else {
        ctl += stepper('r', s.r, `opakování${ex.perSide ? ' / strana' : ''}`, 'numeric');
      }
      return `<div class="set-edit"><div class="set-edit-title">${i + 1}. série z ${n}${s.done ? ' · úprava' : ''}</div>${ctl}
        <button class="btn primary big" data-a="setDone">${I.check} ${s.done ? 'Uložit změnu' : 'Série hotová'}</button></div>`;
    }).join('');

    body += `<div class="ex-pat first">${PATTERNS[ex.p]} · ${a.cur + 1} z ${a.items.length}</div>
      <h2 class="ex-name">${esc(ex.name)}</h2>
      <div class="ex-meta">${n} ${plural(n, 'série', 'série', 'sérií')} · ${lo}–${hi} ${unit}${ex.perSide ? ' na stranu' : ''} · pauza ${fmtTime(it.rest)}</div>
      ${imgs}
      ${ex.cues.length ? `<div class="cues"><div class="label">Technika</div><ul>${ex.cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
      ${exNotes(ex)}
      ${it.sug.msg ? `<div class="sug ${it.sug.up ? 'up' : ''}">${it.sug.last ? `<div class="last">${esc(it.sug.last)}</div>` : ''}<div class="msg">${esc(it.sug.msg)}</div></div>` : ''}
      <div class="sets">${rows}</div>
      ${ai == null && !allDone ? `<div class="done-msg">${I.check} Cvik hotový</div><button class="btn primary big" data-a="nextEx">Další cvik ${I.right}</button>` : ''}
      <div class="ex-actions">
        <button class="btn" data-a="swapOpen">${I.swap}<span>Vyměnit</span></button>
        <button class="btn warn" data-a="painOpen">${I.alert}<span>Bolí to</span></button>
      </div>`;
  }

  let rest = '';
  if (a.rest) {
    const left = Math.max(0, Math.ceil((a.rest.endAt - Date.now()) / 1000));
    const C = 2 * Math.PI * 54;
    rest = `<div class="rest"><div class="rest-inner">
      <div class="eyebrow">Pauza</div>
      <div class="ring-wrap"><svg class="ring" viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="54"/>
        <circle class="ring-fg" data-tick="ring" cx="60" cy="60" r="54" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - left / a.rest.total)}"/></svg>
        <div class="rest-time" data-tick="rest">${fmtTime(left)}</div></div>
      <div class="row2"><button class="btn" data-a="restAdd" data-d="-15">−15 s</button><button class="btn" data-a="restAdd" data-d="15">+15 s</button></div>
      <div class="rest-next">${esc(a.rest.next)}</div>
      ${state.settings.restrictions.bp ? '<div class="small muted mt">Dýchej zhluboka a uvolni ramena.</div>' : ''}
      <button class="btn primary big" data-a="restSkip">Přeskočit pauzu</button>
    </div></div>`;
  }

  return `<header class="wk-top">
      <button class="icon-btn" data-a="endOpen" aria-label="Ukončit">${I.x}</button>
      <div class="wk-title"><b>${tpl.name}</b><span data-tick="elapsed">${fmtTime((Date.now() - a.start) / 1000)}</span></div>
      <button class="icon-btn" data-a="overview" aria-label="Přehled">${I.menu}</button>
    </header>
    <div class="progress">${a.items.map((x, i) => `<i class="${itemDone(x) ? 'done' : ''} ${i === a.cur ? 'cur' : ''}"></i>`).join('')}</div>
    <main class="wk-body">${body}</main>
    <footer class="wk-nav">
      <button class="btn" data-a="prevEx" ${a.cur === 0 ? 'disabled' : ''}>${I.left} Předchozí</button>
      <button class="btn" data-a="nextEx">${isLast ? 'Dokončit' : `Další ${I.right}`}</button>
    </footer>${rest}`;
}

function viewFinish() {
  const w = state.workouts.find((x) => x.id === ui.finishedId);
  if (!w) { ui.view = 'tabs'; return viewTabs(); }
  const imp = improvements(state, w);
  const nk = ROTATION[state.nextIdx % ROTATION.length];
  const mins = Math.round((w.end - w.start) / 60000);
  return `<div class="page finish">
    <div class="finish-emoji">🎉</div>
    <h1>Hotovo!</h1>
    <p class="muted">${TEMPLATES[w.tpl].name} · ${esc(w.locName)}</p>
    <div class="stats">
      ${statsMinSets(w, mins)}
      <div class="stat"><b>${Math.round(volume(w)).toLocaleString('cs-CZ')}</b><span>kg celkem</span></div>
    </div>
    ${imp.length
      ? `<section class="card"><h2 class="h2">Zlepšení oproti minule</h2><ul class="imp">${imp.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`
      : `<section class="card muted">Každý odcvičený trénink se počítá. Pravidelnost je důležitější než rekordy.</section>`}
    <section class="card"><div class="label tight">Příště</div><b>${TEMPLATES[nk].name}</b> <span class="muted">· ${TEMPLATES[nk].focus}</span></section>
    <button class="btn primary big" data-a="finishClose">Zpět na začátek</button>
  </div>`;
}

function viewHistory() {
  let h = `<header class="top"><h1>Historie</h1></header>${weekCard()}`;
  if (!state.workouts.length) return h + `<section class="card muted">Zatím tu nic není. Každý uložený trénink se objeví tady.</section>`;
  let month = '';
  for (const w of state.workouts) {
    const m = new Date(w.start).toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' });
    if (m !== month) { month = m; h += `<div class="label">${m}</div>`; }
    const mins = Math.round((w.end - w.start) / 60000);
    const pain = w.items.some((i) => i.pain);
    h += `<button class="hist" data-a="openWorkout" data-id="${w.id}">
      <div><b>${fmtDay(w.start)}</b> · ${TEMPLATES[w.tpl]?.name || ''}${pain ? ' <span class="badge">bolest</span>' : ''}
      <div class="small muted">${esc(w.locName)} · ${mins} min · ${countSets(w)} sérií</div></div>${I.right}</button>`;
  }
  return h;
}

function viewHistoryDetail() {
  const w = state.workouts.find((x) => x.id === ui.historyId);
  if (!w) { ui.historyId = null; return viewHistory(); }
  const mins = Math.round((w.end - w.start) / 60000);
  const PAIN = { sh: 'bolelo rameno', bk: 'bolel kříž', other: 'bolest' };
  return `<button class="back" data-a="backHistory">${I.left} Historie</button>
    <header class="top"><h1>${TEMPLATES[w.tpl]?.name || ''}</h1><div class="sub">${new Date(w.start).toLocaleString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</div></header>
    <div class="stats">
      ${statsMinSets(w, mins)}
      <div class="stat"><b>${Math.round(volume(w)).toLocaleString('cs-CZ')}</b><span>kg celkem</span></div>
    </div>
    <section class="card">
      <div class="small muted">${esc(w.locName)}</div>
      ${w.items.map((it) => {
        const ex = EX[it.exId];
        if (!ex) return '';
        return `<div class="list-row col"><b>${esc(ex.name)}${it.pain ? ` <span class="badge">${PAIN[it.pain] || 'bolest'}</span>` : ''}</b>
          <span class="muted">${ex.load === 'duration' ? 'hotovo' : it.sets.map((s) => setText(ex, s)).join(' · ')}</span></div>`;
      }).join('')}
    </section>
    <button class="btn danger" data-a="delWorkout" data-id="${w.id}">${I.trash} Smazat trénink</button>`;
}

function viewBody() {
  const entries = [...state.body].sort((a, b) => b.date.localeCompare(a.date));
  const withW = entries.filter((e) => e.weight != null);
  const withP = entries.filter((e) => e.waist != null);
  const diff = (list, f, unit) => {
    if (list.length < 2) return '';
    const d = list[0][f] - list[list.length - 1][f];
    return `<div class="stat"><b>${d > 0 ? '+' : ''}${fmtKg(d)}</b><span>${unit} od začátku</span></div>`;
  };
  return `<header class="top"><h1>Tělo</h1><div class="sub">Váha a obvod pasu</div></header>
    <section class="card">
      <div class="grid2">
        <label class="field"><span>Váha (kg)</span><input class="inp" id="bWeight" inputmode="decimal" placeholder="např. 99,5"></label>
        <label class="field"><span>Pas (cm)</span><input class="inp" id="bWaist" inputmode="decimal" placeholder="např. 104"></label>
      </div>
      <label class="field mt"><span>Datum</span><input class="inp" id="bDate" type="date" value="${todayIso()}"></label>
      <button class="btn primary big" data-a="bodyAdd">Uložit záznam</button>
      <p class="small muted">Tip: měř se 1× týdně ráno nalačno. Pas měř ve výšce pupku. Při nabírání svalů a pálení tuku se váha může hýbat pomalu, pas ukáže víc.</p>
    </section>
    ${withW.length >= 2 || withP.length >= 2 ? `<div class="stats two">${diff(withW, 'weight', 'kg')}${diff(withP, 'waist', 'cm pas')}</div>` : ''}
    ${entries.length ? `<section class="card">${entries.map((e) => `<div class="list-row">
        <span>${new Date(e.date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' })}</span>
        <span>${e.weight != null ? `<b>${fmtKg(e.weight)} kg</b>` : ''}${e.weight != null && e.waist != null ? ' · ' : ''}${e.waist != null ? `${fmtKg(e.waist)} cm` : ''}</span>
        <button class="icon-btn sm" data-a="bodyDel" data-id="${e.id}" aria-label="Smazat">${I.trash}</button></div>`).join('')}</section>` : ''}`;
}

function switchRow(key, on, title, desc) {
  return `<label class="switch-row"><div><div>${title}</div>${desc ? `<div class="small muted">${desc}</div>` : ''}</div>
    <input type="checkbox" class="switch" data-chg="${key}" ${on ? 'checked' : ''}></label>`;
}

function viewSettings() {
  const s = state.settings;
  const r = s.restrictions;
  const nextKey = ROTATION[state.nextIdx % ROTATION.length];
  const reps = Object.entries(state.replacements).flatMap(([locId, map]) =>
    Object.entries(map).map(([from, to]) => ({ locId, from, to })));
  return `<header class="top"><h1>Nastavení</h1></header>
    <section class="card"><h2 class="h2">Zdravotní omezení</h2>
      ${switchRow('r.shoulder', r.shoulder, 'Pravé rameno', 'Žádné cviky nad hlavu, přednost šetrným variantám')}
      ${switchRow('r.back', r.back, 'Kříž', 'Bez cviků, které hodně zatěžují bedra')}
      ${switchRow('r.bp', r.bp, 'Vysoký tlak', 'Připomínka dýchání u cviků se zátěží')}
    </section>
    <section class="card"><h2 class="h2">Zvuk</h2>
      ${switchRow('s.beep', s.beep, 'Pípnutí na konci pauzy', 'Tři krátká pípnutí a jeden dlouhý tón')}
      ${switchRow('s.voice', s.voice, 'Hlasové hlášení', 'Např. „Konec pauzy. Druhá série, Legpress.“')}
      <button class="btn mt" data-a="testSound">Vyzkoušet zvuk</button>
    </section>
    <section class="card"><h2 class="h2">Vzhled</h2>
      <div class="chips mt">${[['dark', 'Tmavý'], ['light', 'Světlý'], ['auto', 'Podle telefonu']].map(([k, label]) =>
        `<button class="chip ${s.theme === k ? 'on' : ''}" data-a="setTheme" data-t="${k}">${label}</button>`).join('')}</div>
      <p class="small muted">„Podle telefonu“ se přepíná podle světlého a tmavého režimu iPhonu.</p>
    </section>
    <section class="card"><h2 class="h2">Plán</h2>
      <div class="label">Další trénink v pořadí</div>
      <div class="chips">${ROTATION.map((k) => `<button class="chip ${k === nextKey ? 'on' : ''}" data-a="setNext" data-k="${k}">${TEMPLATES[k].name}</button>`).join('')}</div>
      <div class="label">Cíl tréninků za týden</div>
      <div class="chips">${[2, 3, 4, 5].map((g) => `<button class="chip ${g === s.weeklyGoal ? 'on' : ''}" data-a="setGoal" data-g="${g}">${g}×</button>`).join('')}</div>
    </section>
    <section class="card"><h2 class="h2">Místa a vybavení</h2>
      ${state.locations.map((l) => `<details class="loc" data-loc="${l.id}" ${ui.openLocs.has(l.id) ? 'open' : ''}>
        <summary><span>${esc(l.name)}</span><span class="small muted">${l.minutes} min · ${l.equipment.length} ${plural(l.equipment.length, 'věc', 'věci', 'věcí')}</span></summary>
        <label class="field"><span>Název</span><input class="inp" data-inloc="name" data-id="${l.id}" value="${esc(l.name)}"></label>
        <label class="field mt"><span>Délka tréninku</span><select class="inp" data-chg="locMin" data-id="${l.id}">
          ${[30, 45, 60].map((m) => `<option value="${m}" ${m === l.minutes ? 'selected' : ''}>${m} min</option>`).join('')}</select></label>
        <div class="label">Vybavení</div>
        <p class="small muted">Zaškrtni, co tu máš. Až něco dokoupíš, stačí to zaškrtnout a cviky se samy přidají do plánu. Vlastní váha, židle, stůl a dveře se počítají vždy.</p>
        ${[...new Set(EQUIPMENT.map((e) => e.g))].map((g) => `<div class="eq-group">${g}</div>
          ${EQUIPMENT.filter((e) => e.g === g).map((e) => eqRow(l, e)).join('')}`).join('')}
        ${state.locations.length > 1 ? `<button class="btn danger mt" data-a="delLoc" data-id="${l.id}">${I.trash} Smazat místo</button>` : ''}
      </details>`).join('')}
      <button class="btn mt" data-a="addLoc">${I.plus} Přidat místo</button>
    </section>
    ${state.excluded.length ? `<section class="card"><h2 class="h2">Vyřazené cviky</h2>
      ${state.excluded.map((id) => `<div class="list-row"><span>${esc(EX[id]?.name || id)}</span><button class="btn sm" data-a="unexclude" data-id="${id}">Vrátit</button></div>`).join('')}</section>` : ''}
    ${reps.length ? `<section class="card"><h2 class="h2">Zapamatované výměny</h2>
      ${reps.map((x) => `<div class="list-row"><span class="small"><b>${esc(getLoc(state, x.locId).name)}:</b> ${esc(EX[x.from]?.name)} → ${esc(EX[x.to]?.name)}</span>
        <button class="btn sm" data-a="clearRep" data-loc="${x.locId}" data-from="${x.from}">Zrušit</button></div>`).join('')}</section>` : ''}
    <section class="card"><h2 class="h2">Záloha dat</h2>
      <p class="small muted">Data jsou uložená jen v tomhle telefonu. Zálohu ulož do iCloud Drive: Zálohovat → Uložit do Souborů → iCloud Drive.</p>
      ${s.lastBackup ? `<p class="small">Poslední záloha: ${new Date(s.lastBackup).toLocaleDateString('cs-CZ')}</p>` : ''}
      <div class="row2"><button class="btn" data-a="backup">Zálohovat</button><button class="btn" data-a="restorePick">Obnovit ze zálohy</button></div>
    </section>
    <p class="small muted center">Trénink ${APP_VERSION} · obrázky cviků: free-exercise-db (Unlicense); bird dog – konečná poloha: Funkcinės Terapijos Centras, <a href="https://www.pexels.com/photo/20860617/" target="_blank" rel="noopener">Pexels</a></p>`;
}

// Obrázky cviku (start / konec), klepnutím se zvětší.
function exImgs(ex) {
  if (!ex.img) return '';
  return `<button class="ex-imgs" data-a="zoomImg" aria-label="Zvětšit obrázky">${ex.img.map((src, i) => `<figure><img src="${src}" alt="${i ? 'Konečná poloha' : 'Výchozí poloha'}"><figcaption>${i ? 'Konec' : 'Start'}</figcaption></figure>`).join('')}</button>
    ${ex.imgNote ? `<div class="img-note">${esc(ex.imgNote)}</div>` : ''}`;
}

// Kroky rozcvičky / kardia; u kroků s obrázkem náhled, klepnutím se zvětší.
function stepList(ex) {
  const withImg = ex.steps.some((s) => s.imgs);
  return `<ol class="steps ${withImg ? 'with-img' : ''}">${ex.steps.map((s, i) => (s.imgs
    ? `<li><button class="step-thumb" data-a="zoomStep" data-i="${i}" aria-label="Zvětšit obrázek"><img src="${s.imgs[s.f ?? 1]}" alt=""></button>
        <span>${esc(s.t)}${s.note ? `<span class="step-note">${esc(s.note)}</span>` : ''}</span></li>`
    : `<li><span class="step-no"></span><span>${esc(s.t)}</span></li>`)).join('')}</ol>`;
}

// Řádek vybavení: u nezaškrtnutých ukáže, co by věc přidala.
function eqRow(l, e) {
  const on = l.equipment.includes(e.id);
  let hint = '';
  if (!on) {
    const g = equipmentGain(state, l, e.id);
    if (g.count) hint = `<span class="eq-hint plus">+${g.count} ${plural(g.count, 'cvik', 'cviky', 'cviků')}</span>`;
    else if (g.blocked === 'rameno') hint = '<span class="eq-hint">teď nic, kvůli rameni</span>';
    else if (g.blocked === 'kříž') hint = '<span class="eq-hint">teď nic, kvůli kříži</span>';
    else if (g.blocked) hint = '<span class="eq-hint">teď nic</span>';
    else if (g.needs?.length) hint = `<span class="eq-hint">spolu s: ${g.needs.join(' / ')}</span>`;
  }
  return `<label class="check"><input type="checkbox" data-chg="eq" data-id="${l.id}" data-eq="${e.id}" ${on ? 'checked' : ''}><span class="grow">${e.name}</span>${hint}</label>`;
}

function badges(ex) {
  const r = state.settings.restrictions;
  let b = '';
  if (r.shoulder && ex.sh === 1) b += '<span class="badge">rameno opatrně</span>';
  if (r.back && ex.bk === 1) b += '<span class="badge">kříž opatrně</span>';
  return b ? `<span class="badges">${b}</span>` : '';
}

function sheetHtml() {
  const s = ui.sheet;
  const a = act();
  let b = '';
  if (s.type === 'swap') {
    const it = curItem();
    const alts = alternatives(state, it, a.locId);
    b = `<h3>Vyměnit cvik</h3><p class="small muted">Stroj obsazený nebo chceš jinou variantu? Vyber náhradu:</p>
      ${alts.length ? alts.map(({ ex, inWorkout }) => `<button class="opt" data-a="swapPick" data-id="${ex.id}"><span>${esc(ex.name)}${inWorkout ? ' <span class="small muted">(už v tréninku)</span>' : ''}</span>${badges(ex)}</button>`).join('')
        : '<p class="muted">Na tomhle místě nemám jinou variantu. Zkus zaškrtnout víc vybavení v Nastavení.</p>'}
      <label class="check"><input type="checkbox" data-chg="swapRemember" ${ui.swapRemember ? 'checked' : ''}> Pamatovat si pro „${esc(getLoc(state, a.locId).name)}“</label>
      <button class="btn big" data-a="closeSheet">Zpět</button>`;
  } else if (s.type === 'pain') {
    const it = curItem();
    const ex = EX[it.exId];
    if (!ui.painJoint) {
      b = `<h3>Co tě bolí?</h3><p class="small muted">Cvik hned přeruš. Najdu ti šetrnější náhradu.</p>
        <button class="opt" data-a="painJoint" data-j="sh">Rameno</button>
        <button class="opt" data-a="painJoint" data-j="bk">Kříž / záda</button>
        <button class="opt" data-a="painJoint" data-j="other">Něco jiného</button>
        <button class="btn big" data-a="closeSheet">Zpět</button>`;
    } else {
      const alts = alternatives(state, it, a.locId, ui.painJoint === 'other' ? null : ui.painJoint);
      b = `<h3>Šetrnější náhrada</h3>
        <div class="note">${I.alert}<span>Bolest je signál přestat. Když neodezní nebo se vrací, zajdi k lékaři nebo fyzioterapeutovi.</span></div>
        ${alts.length ? alts.map(({ ex: e, inWorkout }) => `<button class="opt" data-a="painPick" data-id="${e.id}"><span>${esc(e.name)}${inWorkout ? ' <span class="small muted">(už v tréninku)</span>' : ''}</span>${badges(e)}</button>`).join('')
          : '<p class="muted">Na tomhle místě nemám vhodnou náhradu.</p>'}
        <label class="check"><input type="checkbox" data-chg="painExclude" ${ui.painExclude ? 'checked' : ''}> „${esc(ex.name)}“ už nenabízet</label>
        <button class="btn big" data-a="painSkip">Jen tento cvik vynechat</button>`;
    }
  } else if (s.type === 'end') {
    const done = a.items.reduce((n, it) => n + it.sets.filter((x) => x.done).length, 0);
    const total = a.items.reduce((n, it) => n + it.sets.length, 0);
    b = `<h3>Ukončit trénink?</h3><p class="muted">Hotovo ${done} z ${total} ${plural(total, 'série', 'sérií', 'sérií')}.</p>
      ${done ? `<button class="btn primary big" data-a="endSave">${I.check} Uložit a ukončit</button>` : ''}
      <button class="btn big" data-a="closeSheet">Pokračovat v tréninku</button>
      <button class="btn big danger" data-a="endDiscard">Zahodit trénink</button>`;
  } else if (s.type === 'overview') {
    b = `<h3>Přehled tréninku</h3>${a.items.map((it, i) => {
      const ex = EX[it.exId];
      const d = it.sets.filter((x) => x.done).length;
      const st = it.skipped ? 'vynecháno' : itemDone(it) ? '✓' : `${d}/${it.sets.length}`;
      return `<button class="opt ${i === a.cur ? 'cur' : ''}" data-a="gotoEx" data-i="${i}"><span>${i + 1}. ${esc(ex.name)}</span><span class="small muted">${st}</span></button>`;
    }).join('')}<button class="btn big" data-a="closeSheet">Zavřít</button>`;
  } else if (s.type === 'img') {
    const ex = EX[curItem().exId];
    // Obrázky celého cviku, nebo jednoho kroku rozcvičky (s.step).
    const st = s.step != null ? ex.steps[s.step] : null;
    const imgs = st ? st.imgs : ex.img;
    const note = st ? st.note : ex.imgNote;
    b = `<h3>${esc(st ? st.t : ex.name)}</h3>
      ${imgs.map((src, i) => `<figure class="zoom"><img src="${src}" alt=""><figcaption>${i ? 'Konečná poloha' : 'Výchozí poloha'}</figcaption></figure>`).join('')}
      ${note ? `<div class="img-note">${esc(note)}</div>` : ''}
      <button class="btn big" data-a="closeSheet">Zavřít</button>`;
  } else if (s.type === 'confirm') {
    b = `<h3>${esc(s.title)}</h3>${s.text ? `<p class="muted">${esc(s.text)}</p>` : ''}
      <button class="btn big ${s.danger ? 'danger' : 'primary'}" data-a="confirmOk">${esc(s.okLabel || 'OK')}</button>
      <button class="btn big" data-a="closeSheet">Zpět</button>`;
  }
  return `<div class="sheet-bg" data-a="sheetBg"><div class="sheet"><div class="grab"></div>${b}</div></div>`;
}

const confirmSheet = (title, text, okLabel, ok, danger = true) => {
  ui.sheet = { type: 'confirm', title, text, okLabel, ok, danger };
  render();
};

// ---------- akce ----------
const actions = {
  nav(el) { ui.tab = el.dataset.tab; ui.historyId = null; ui.homeLoc = null; render(); window.scrollTo(0, 0); },
  pickTpl(el) { ui.chosenTpl = el.dataset.k; render(); },
  openLoc(el) { state.lastLocId = el.dataset.id; ui.homeLoc = el.dataset.id; save(); render(); window.scrollTo(0, 0); },
  backHome() { ui.homeLoc = null; render(); window.scrollTo(0, 0); },
  start() { startWorkout(); },
  resume() { ui.view = 'workout'; unlockAudio(); unlockSpeech(); keepAwake(true); render(); window.scrollTo(0, 0); },
  discardActive() { confirmSheet('Zahodit rozdělaný trénink?', 'Odcvičené série se neuloží.', 'Zahodit', discardWorkout); },
  hideInstall() { state.settings.installHintHidden = true; save(); render(); },
  applyUpdate() { ui.update?.postMessage('skipWaiting'); },

  step(el) {
    const it = curItem();
    const ex = EX[it.exId];
    const i = activeSetIdx(it);
    if (i == null) return;
    const s = it.sets[i];
    const d = Number(el.dataset.d);
    const f = el.dataset.f;
    if (f === 'w') s.w = Math.max(0, Math.round(((s.w ?? 0) + d * ex.inc) * 100) / 100);
    if (f === 'r') s.r = Math.max(0, (s.r ?? 0) + d);
    if (f === 't') s.t = Math.max(0, (s.t ?? 0) + d * 5);
    saveSoon();
    const inp = document.querySelector(`[data-in="${f}"]`);
    if (inp) inp.value = f === 'w' ? fmtKg(s.w) : s[f];
    if (f === 't') { const btn = document.querySelector('[data-a="setTimerStart"]'); if (btn) btn.innerHTML = `${I.play} Odpočet ${s.t} s`; }
  },
  selSet(el) { const it = curItem(); const i = Number(el.dataset.i); it.sel = activeSetIdx(it) === i ? null : i; act().setTimer = null; render(); },
  setDone() { completeSet(); },
  prevEx() { goTo(act().cur - 1); },
  nextEx() {
    const a = act();
    if (a.cur >= a.items.length - 1) { ui.sheet = { type: 'end' }; render(); return; }
    goTo(a.cur + 1);
  },
  gotoEx(el) { ui.sheet = null; goTo(Number(el.dataset.i)); },
  overview() { ui.sheet = { type: 'overview' }; render(); },
  zoomImg() { ui.sheet = { type: 'img' }; render(); },
  noJump() { noJump(); },
  zoomStep(el) { ui.sheet = { type: 'img', step: Number(el.dataset.i) }; render(); },

  swapOpen() { ui.sheet = { type: 'swap' }; ui.swapRemember = false; render(); },
  swapPick(el) { doSwap(el.dataset.id, { remember: ui.swapRemember }); },
  painOpen() { ui.sheet = { type: 'pain' }; ui.painJoint = null; ui.painExclude = true; render(); },
  painJoint(el) { ui.painJoint = el.dataset.j; render(); },
  painPick(el) {
    if (ui.painExclude) excludeCurrent();
    doSwap(el.dataset.id, { pain: ui.painJoint });
    if (ui.painExclude) toast('Cvik už nenabídnu. Vrátit ho jde v Nastavení.');
  },
  painSkip() {
    const a = act();
    const it = curItem();
    if (ui.painExclude) excludeCurrent();
    it.pain = ui.painJoint;
    it.skipped = true;
    it.sel = null;
    ui.sheet = null;
    const nx = nextUndone(a, a.cur);
    if (nx != null) goTo(nx); else { save(); render(); }
    toast(ui.painExclude ? 'Vynecháno a už ho nenabídnu.' : 'Cvik vynechán.');
  },

  restSkip() { endRest(false); },
  restAdd(el) {
    const r = act().rest;
    if (!r) return;
    r.endAt = Math.max(Date.now() + 1000, r.endAt + Number(el.dataset.d) * 1000);
    r.total = Math.max(r.total, Math.ceil((r.endAt - Date.now()) / 1000));
    r.lastTick = null;
    save();
    loop();
  },

  durToggle() {
    const t = curItem().timer;
    if (t.endAt) { t.left = Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000)); t.endAt = null; }
    else { t.endAt = Date.now() + t.left * 1000; t.lastTick = null; }
    save();
    render();
  },
  durDone() {
    const a = act();
    const it = curItem();
    it.timer.endAt = null;
    it.sets[0].done = true;
    const nx = nextUndone(a, a.cur);
    if (nx != null) goTo(nx); else { save(); render(); }
  },
  setTimerStart() {
    const it = curItem();
    const i = activeSetIdx(it);
    const s = it.sets[i];
    if (!(s.t > 0)) return toast('Nastav počet sekund');
    act().setTimer = { uid: it.uid, i, endAt: Date.now() + s.t * 1000, total: s.t, startedAt: Date.now(), lastTick: null };
    save();
    render();
  },
  setTimerStop() {
    const a = act();
    const st = a.setTimer;
    if (!st) return;
    const it = curItem();
    it.sets[st.i].t = Math.max(1, Math.round((Date.now() - st.startedAt) / 1000));
    completeSet();
  },

  endOpen() { ui.sheet = { type: 'end' }; render(); },
  endSave() { finishWorkout(); },
  endDiscard() { confirmSheet('Opravdu zahodit?', 'Odcvičené série se neuloží.', 'Zahodit trénink', discardWorkout); },
  finishClose() { ui.view = 'tabs'; ui.tab = 'home'; ui.homeLoc = null; render(); window.scrollTo(0, 0); },
  closeSheet() { ui.sheet = null; render(); },
  sheetBg(el, e) { if (e.target === el) { ui.sheet = null; render(); } },
  confirmOk() { const fn = ui.sheet?.ok; ui.sheet = null; fn?.(); render(); },

  openWorkout(el) { ui.historyId = el.dataset.id; render(); window.scrollTo(0, 0); },
  backHistory() { ui.historyId = null; render(); },
  delWorkout(el) {
    const id = el.dataset.id;
    confirmSheet('Smazat trénink?', 'Tohle nejde vrátit.', 'Smazat', () => {
      state.workouts = state.workouts.filter((w) => w.id !== id);
      ui.historyId = null;
      save();
    });
  },

  bodyAdd() {
    const weight = parseNum($('#bWeight').value);
    const waist = parseNum($('#bWaist').value);
    const date = $('#bDate').value || todayIso();
    if (weight == null && waist == null) return toast('Vyplň váhu nebo pas');
    state.body.push({ id: uid(), date, weight, waist });
    save();
    render();
    toast('Uloženo');
  },
  bodyDel(el) {
    const id = el.dataset.id;
    confirmSheet('Smazat záznam?', '', 'Smazat', () => { state.body = state.body.filter((e) => e.id !== id); save(); });
  },

  testSound() {
    unlockAudio();
    unlockSpeech();
    tick();
    setTimeout(tick, 1000);
    setTimeout(tick, 2000);
    setTimeout(finalBeep, 3000);
    if (state.settings.voice) setTimeout(() => speak('Konec pauzy. Druhá série, Legpress.'), 3700);
  },
  setNext(el) { state.nextIdx = ROTATION.indexOf(el.dataset.k); ui.chosenTpl = null; save(); render(); },
  setGoal(el) { state.settings.weeklyGoal = Number(el.dataset.g); save(); render(); },
  setTheme(el) { state.settings.theme = el.dataset.t; save(); applyTheme(); render(); },
  addLoc() {
    const id = uid();
    state.locations.push({ id, name: 'Nové místo', minutes: 30, equipment: [] });
    ui.openLocs.add(id);
    save();
    render();
  },
  delLoc(el) {
    const id = el.dataset.id;
    const l = getLoc(state, id);
    confirmSheet(`Smazat „${l.name}“?`, 'Historie tréninků zůstane.', 'Smazat', () => {
      state.locations = state.locations.filter((x) => x.id !== id);
      delete state.replacements[id];
      if (state.lastLocId === id) state.lastLocId = state.locations[0].id;
      save();
    });
  },
  unexclude(el) { state.excluded = state.excluded.filter((x) => x !== el.dataset.id); save(); render(); },
  clearRep(el) { delete state.replacements[el.dataset.loc]?.[el.dataset.from]; save(); render(); },
  backup() { doBackup(); },
  restorePick() { $('#restoreFile').click(); },
};

document.addEventListener('click', (e) => {
  if (state.active) { unlockAudio(); keepAwake(true); }
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.a];
  if (fn) fn(el, e);
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.in && state.active) {
    const it = curItem();
    const i = activeSetIdx(it);
    if (i == null) return;
    const s = it.sets[i];
    const f = el.dataset.in;
    if (f === 'w') s.w = parseNum(el.value);
    else s[f] = parseIntSafe(el.value);
    saveSoon();
  } else if (el.dataset.inloc) {
    const l = getLoc(state, el.dataset.id);
    l.name = el.value.trim() || 'Místo';
    saveSoon();
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  const k = el.dataset.chg;
  if (!k) return;
  const r = state.settings.restrictions;
  if (k === 'r.shoulder') r.shoulder = el.checked;
  else if (k === 'r.back') r.back = el.checked;
  else if (k === 'r.bp') r.bp = el.checked;
  else if (k === 's.beep') state.settings.beep = el.checked;
  else if (k === 's.voice') { state.settings.voice = el.checked; if (el.checked) { unlockSpeech(); speak('Hlasové hlášení zapnuto.'); } }
  else if (k === 'swapRemember') ui.swapRemember = el.checked;
  else if (k === 'painExclude') ui.painExclude = el.checked;
  else if (k === 'locMin') getLoc(state, el.dataset.id).minutes = Number(el.value);
  else if (k === 'eq') {
    const l = getLoc(state, el.dataset.id);
    const eq = el.dataset.eq;
    l.equipment = el.checked ? [...new Set([...l.equipment, eq])] : l.equipment.filter((x) => x !== eq);
  }
  save();
  // Nápovědy u vybavení závisí na tom, co je zaškrtnuté, a na omezeních.
  if (k === 'eq' || k === 'r.shoulder' || k === 'r.back') render();
});

document.addEventListener('toggle', (e) => {
  const d = e.target;
  if (d.matches?.('details.loc')) { if (d.open) ui.openLocs.add(d.dataset.loc); else ui.openLocs.delete(d.dataset.loc); }
}, true);

// ---------- záloha ----------
async function doBackup() {
  const json = exportData();
  const name = `trenink-zaloha-${todayIso()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  const done = () => { state.settings.lastBackup = Date.now(); save(); render(); };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Záloha tréninků' });
      return done();
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  done();
}

$('#restoreFile').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (data.app !== 'trenink' || !Array.isArray(data.workouts)) throw new Error('format');
    const when = data.exportedAt ? new Date(data.exportedAt).toLocaleDateString('cs-CZ') : '?';
    confirmSheet(`Obnovit zálohu z ${when}?`, `Obsahuje ${data.workouts.length} tréninků. Současná data v telefonu se přepíšou.`, 'Obnovit', () => {
      delete data.app;
      delete data.exportedAt;
      data.active = null;
      replaceState(data);
      ui.view = 'tabs';
      toast('Záloha obnovena');
    });
  } catch {
    toast('Tohle není záloha z aplikace Trénink');
  }
});

// ---------- časomíra ----------
function setTick(name, text) {
  const el = document.querySelector(`[data-tick="${name}"]`);
  if (el && el.textContent !== text) el.textContent = text;
}

function countdownBeeps(obj, left) {
  if (state.settings.beep && left <= 3 && left >= 1 && obj.lastTick !== left) {
    obj.lastTick = left;
    tick();
  }
}

function loop() {
  const a = state.active;
  if (!a || ui.view !== 'workout') return;
  const now = Date.now();
  setTick('elapsed', fmtTime((now - a.start) / 1000));

  if (a.rest) {
    const left = Math.ceil((a.rest.endAt - now) / 1000);
    if (left <= 0) { endRest(now - a.rest.endAt < 5000); return; }
    setTick('rest', fmtTime(left));
    const ring = document.querySelector('[data-tick="ring"]');
    if (ring) {
      const C = 2 * Math.PI * 54;
      ring.setAttribute('stroke-dashoffset', String(C * (1 - Math.min(1, left / a.rest.total))));
    }
    countdownBeeps(a.rest, left);
  }

  const it = a.items[a.cur];
  if (it?.timer?.endAt) {
    const left = Math.ceil((it.timer.endAt - now) / 1000);
    if (left <= 0) {
      const fresh = now - it.timer.endAt < 5000;
      it.timer.endAt = null;
      it.timer.left = 0;
      it.sets[0].done = true;
      if (fresh && state.settings.beep) finalBeep();
      if (fresh && state.settings.voice) speak('Hotovo.');
      save();
      render();
      return;
    }
    setTick('dur', fmtTime(left));
    countdownBeeps(it.timer, left);
  }

  if (a.setTimer) {
    const st = a.setTimer;
    const left = Math.ceil((st.endAt - now) / 1000);
    if (left <= 0) {
      const fresh = now - st.endAt < 5000;
      if (fresh && state.settings.beep) finalBeep();
      const tgt = a.items.find((x) => x.uid === st.uid);
      if (tgt) tgt.sets[st.i].t = st.total;
      completeSet();
      return;
    }
    setTick('settimer', fmtTime(left));
    countdownBeeps(st, left);
  }
}
setInterval(loop, 250);

// ---------- offline režim (service worker) ----------
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!isLocal || location.search.includes('sw=1'))) {
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const offer = (w) => { ui.update = w; if (ui.view === 'tabs' && ui.tab === 'home') render(); };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
      });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch((e) => console.warn('SW registrace selhala', e));
  // Všechny obrázky cviků předem do paměti, ať jsou k dispozici i bez signálu.
  navigator.serviceWorker.ready.then(async () => {
    try {
      const cache = await caches.open(IMG_CACHE);
      const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
      const missing = IMAGE_FILES.filter((f) => !have.has(new URL(f, location.href).pathname));
      if (missing.length) await cache.addAll(missing);
    } catch (e) {
      console.warn('Obrázky se nepodařilo uložit offline', e);
    }
  });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });
}

// ---------- barevný režim ----------
const lightMq = window.matchMedia('(prefers-color-scheme: light)');
function applyTheme() {
  const t = state.settings.theme === 'auto' ? (lightMq.matches ? 'light' : 'dark') : state.settings.theme;
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#f2f2f2' : '#000000');
}
lightMq.addEventListener?.('change', () => { if (state.settings.theme === 'auto') applyTheme(); });
applyTheme();

render();
