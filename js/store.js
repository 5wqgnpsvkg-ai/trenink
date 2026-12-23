// Stav aplikace a jeho uložení v telefonu (localStorage).
import { DEFAULT_LOCATIONS } from './data.js';

const KEY = 'trenink:v1';
export const DATA_VERSION = 1;

export function defaults() {
  return {
    version: DATA_VERSION,
    createdAt: Date.now(),
    settings: {
      beep: true,
      voice: false,
      restrictions: { shoulder: true, back: true, bp: true },
      installHintHidden: false,
      theme: 'dark', // 'dark' | 'light' | 'auto' (podle telefonu)
    },
    locations: JSON.parse(JSON.stringify(DEFAULT_LOCATIONS)),
    lastLocId: 'gym_cz',
    nextIdx: 0, // index do ROTATION (A, B, C)
    workouts: [], // nejnovější první
    active: null, // rozdělaný trénink
    excluded: [], // id cviků, které už nenabízet
    replacements: {}, // { locId: { puvodniId: noveId } }
    body: [], // { id, date, weight, waist }
  };
}

function merge(base, saved) {
  const out = { ...base, ...saved };
  out.settings = { ...base.settings, ...(saved.settings || {}) };
  out.settings.restrictions = { ...base.settings.restrictions, ...((saved.settings || {}).restrictions || {}) };
  delete out.settings.weeklyGoal; // týdenní cíl zrušen v 0.7.1, ve starších datech a zálohách zůstal
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(defaults(), JSON.parse(raw));
  } catch (e) {
    console.error('Načtení dat selhalo', e);
  }
  return defaults();
}

export const state = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Uložení dat selhalo', e);
  }
}

let timer = null;
export function saveSoon() {
  clearTimeout(timer);
  timer = setTimeout(save, 400);
}

// Nahradí celý stav (obnova ze zálohy).
export function replaceState(data) {
  const next = merge(defaults(), data);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, next);
  save();
}

export function exportData() {
  return JSON.stringify({ app: 'trenink', exportedAt: new Date().toISOString(), ...state }, null, 1);
}

// Požádá prohlížeč, aby data nemazal při nedostatku místa.
export function requestPersistence() {
  try { navigator.storage?.persist?.(); } catch { /* nic */ }
}
