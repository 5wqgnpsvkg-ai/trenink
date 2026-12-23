// Export historie tréninků do samostatného souboru (JSON) pro pozdější vyhodnocení, např. pomocí AI.
// Na rozdíl od zálohy (ta je pro obnovu aplikace) je export čitelný: české názvy, jednotky v názvech polí,
// časy v místním čase, null = nezadáno, 0 = skutečně zadaná nula.
import { EX, TEMPLATES, PATTERNS, ROTATION, EQUIPMENT } from './data.js';
import { buildPlan } from './engine.js';

export const EXPORT_FORMAT = 'trenink-export';
export const EXPORT_VERSION = 1;

const pad = (n) => String(n).padStart(2, '0');

// Místní čas s posunem vůči UTC, např. 2026-12-22T17:02:13+01:00
export function localIso(ts) {
  if (ts == null) return null;
  const d = new Date(ts);
  const off = -d.getTimezoneOffset();
  const a = Math.abs(off);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    + `${off >= 0 ? '+' : '-'}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
}
const localDate = (ts) => localIso(ts).slice(0, 10);

// Doba v sekundách → h:mm:ss
export function hms(sec) {
  if (sec == null) return null;
  sec = Math.max(0, Math.round(sec));
  return `${Math.floor(sec / 3600)}:${pad(Math.floor((sec % 3600) / 60))}:${pad(sec % 60)}`;
}

// Hodnota, nebo null když nebyla zadaná. Nula zůstává nulou.
const val = (v) => (v === undefined || v === null || v === '' || (typeof v === 'number' && !Number.isFinite(v)) ? null : v);

export const workoutSec = (w) => w.durationSec ?? (w.end && w.start ? Math.round((w.end - w.start) / 1000) : null);

const LOAD = { weight: 'váha × opakování', reps: 'opakování', time: 'výdrž v sekundách', duration: 'doba' };
const PAIN = { sh: 'rameno', bk: 'kříž / záda', other: 'jiná bolest' };
const DAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];

export function itemStatus(it) {
  const done = (it.sets || []).filter((s) => s.done).length;
  if (it.skipped) return 'vynecháno';
  // Rozcvička: podle odškrtnutých kroků (i když ji člověk ukončil dřív tlačítkem „Celá hotová“).
  if (it.steps?.length) {
    const k = it.steps.filter((s) => s.done).length;
    if (k === it.steps.length) return 'hotovo';
    return k || done ? 'částečně' : 'neodcvičeno';
  }
  if (!done) return 'neodcvičeno';
  const planned = it.plan?.sets;
  if (planned && done < planned) return 'částečně';
  return 'hotovo';
}

function exportItem(it, i) {
  const ex = EX[it.exId];
  const done = (it.sets || []).filter((s) => s.done);
  const out = {
    poradi: i + 1,
    cvik: it.name || ex?.name || it.exId,
    id: it.exId,
    skupina: PATTERNS[it.p] ?? null,
  };

  if (ex?.blocks || it.p === 'warmup') {
    out.typ = 'rozcvička';
    out.stav = itemStatus(it);
    if (it.steps) {
      out.rozcvicka = {
        s_podlozkou: val(it.mat),
        kroku_hotovo: it.steps.filter((s) => s.done).length,
        kroku_celkem: it.steps.length,
        kroky: it.steps.map((s) => ({ stanoviste: s.st, krok: s.t, hotovo: !!s.done })),
      };
    }
  } else if (ex?.load === 'duration') {
    out.typ = 'doba';
    out.stav = itemStatus(it);
    out.planovana_doba_s = val(it.plan?.dur ?? ex.duration);
    // Kolik doopravdy běžel časovač. null = cvik odškrtnutý bez časovače (nebo starší záznam).
    out.odmerena_doba_s = val(it.measured);
  } else {
    out.typ = LOAD[ex?.load] || null;
    out.na_kazdou_stranu = !!ex?.perSide;
    if (ex?.perSide) {
      out.strana = ex.side;
      out.strany_stridave = !!ex.alt;
    }
    if (ex?.perHand) out.vaha_je_na_jednu_jednorucku = true;
    const unitKey = ex?.load === 'time' ? 'sekund' : 'opakovani';
    out.predpis = {
      serie: val(it.plan?.sets),
      [`${unitKey}_min`]: val(it.plan?.reps?.[0] ?? ex?.reps?.[0]),
      [`${unitKey}_max`]: val(it.plan?.reps?.[1] ?? ex?.reps?.[1]),
      pauza_s: val(it.plan?.rest),
    };
    out.stav = itemStatus(it);
    out.serie = done.map((s, j) => {
      if (ex?.load === 'weight') return { serie: j + 1, vaha_kg: val(s.w), opakovani: val(s.r) };
      if (ex?.load === 'time') return { serie: j + 1, sekundy: val(s.t) };
      return { serie: j + 1, opakovani: val(s.r) };
    });
  }

  out.bolest = it.pain ? PAIN[it.pain] || 'bolest' : null;
  out.nahrada_za = it.origId && it.origId !== it.exId ? EX[it.origId]?.name || it.origId : null;
  if (it.swapPain) out.duvod_nahrady = `bolest: ${PAIN[it.swapPain] || 'jiná'}`;
  out.poznamka = val(it.note);
  return out;
}

function exportWatch(w) {
  const x = w.watch;
  if (!x) return null;
  return {
    aktivita: 'Tradiční silový trénink',
    doba_s: val(x.durationSec),
    doba: hms(val(x.durationSec)),
    aktivni_kcal: val(x.activeKcal),
    celkove_kcal: val(x.totalKcal),
    prumerna_tf_tepu_min: val(x.avgHr),
    max_tf_tepu_min: val(x.maxHr),
  };
}

function exportWorkout(w) {
  const sec = workoutSec(w);
  const tpl = TEMPLATES[w.tpl];
  return {
    datum: localDate(w.start),
    den: DAYS[new Date(w.start).getDay()],
    zacatek: localIso(w.start),
    konec: localIso(w.end),
    skutecna_doba_s: sec,
    skutecna_doba: hms(sec),
    misto: w.locName ?? null,
    trenink: w.tpl ?? null,
    trenink_nazev: tpl?.name ?? null,
    zamereni: tpl?.focus ?? null,
    poznamka: val(w.note),
    apple_watch: exportWatch(w),
    souhrn: {
      cviku: w.items.length,
      hotovych_serii: w.items.reduce((n, it) => n + (EX[it.exId]?.load === 'duration' ? 0 : (it.sets || []).filter((s) => s.done).length), 0),
      vynechane_nebo_neodcvicene: w.items.filter((it) => ['vynecháno', 'neodcvičeno'].includes(itemStatus(it))).map((it) => it.name || EX[it.exId]?.name || it.exId),
      s_bolesti: w.items.filter((it) => it.pain).map((it) => it.name || EX[it.exId]?.name || it.exId),
    },
    cviky: w.items.map(exportItem),
    verze_aplikace: w.appVersion ?? null,
  };
}

function exportPlan(state) {
  return state.locations.map((l) => ({
    misto: l.name,
    delka_treninku_min: l.minutes,
    rozcvicka_s_podlozkou: l.mat !== false,
    vybaveni: l.equipment.map((id) => EQUIPMENT.find((e) => e.id === id)?.name || id),
    treninky: ROTATION.map((k) => ({
      trenink: k,
      nazev: TEMPLATES[k].name,
      zamereni: TEMPLATES[k].focus,
      cviky: buildPlan(state, k, l.id).map((it) => {
        const ex = EX[it.exId];
        if (ex.load === 'duration') return { cvik: ex.name, doba_min: Math.round((ex.blocks ? it.est : ex.duration) / 60) };
        return {
          cvik: ex.name,
          serie: it.sets.length,
          [ex.load === 'time' ? 'sekundy' : 'opakovani']: `${ex.reps[0]}–${ex.reps[1]}`,
          na_kazdou_stranu: !!ex.perSide,
          pauza_s: it.rest,
        };
      }),
    })),
  }));
}

export function buildExport(state, appVersion) {
  const r = state.settings.restrictions;
  const ws = [...state.workouts].sort((a, b) => a.start - b.start);
  const data = {
    format: EXPORT_FORMAT,
    verze_formatu: EXPORT_VERSION,
    aplikace: `Trénink ${appVersion}`,
    exportovano: localIso(Date.now()),
    popis: {
      ucel: 'Historie tréninků z osobní aplikace Trénink k vyhodnocení vývoje, problémů a úprav plánu.',
      hodnoty: 'null = údaj nebyl zadán (nebo ho starší verze aplikace neukládala). 0 = skutečně zadaná nula.',
      casy: 'Časy jsou v místním čase s posunem vůči UTC. Doby jsou v sekundách (pole končící _s) a pro čtení i jako h:mm:ss.',
      skutecna_doba: 'Měří aplikace: od spuštění tréninku do jeho ukončení, včetně rozcvičky, pauz a závěrečné části. Starší záznamy mají dobu dopočtenou ze začátku a konce.',
      apple_watch: 'Ručně přepsané údaje z Apple Watch (aktivita Tradiční silový trénink). null = trénink bez přepsaných údajů. Doba podle hodinek je vedená odděleně od skutečné doby z aplikace.',
      serie: 'Jen odcvičené série. vaha_kg u jednoruček = váha jedné jednoručky, u strojů a kladky = nastavená váha.',
      jednostranne_cviky: 'Když je na_kazdou_stranu true, opakování (nebo sekundy) platí pro každou stranu zvlášť a jedna série = obě strany (u strany_stridave se strany střídají v rámci série).',
      predpis: 'Plán cviku pro daný den: počet sérií, rozsah opakování (u výdrží sekund) a pauza mezi sériemi. Starší záznamy (před verzí 0.5) počet předepsaných sérií neznají.',
      stav: 'hotovo = všechny předepsané série; částečně = jen některé; vynecháno = přeskočeno (často kvůli bolesti); neodcvičeno = nezačato.',
      bolest: 'Uživatel během cviku označil bolest tlačítkem „Bolí to“. Je to jeho pozorování, ne diagnóza.',
      poznamky: 'Vlastní poznámky uživatele ke cviku nebo k celému tréninku (pocit, bolest, technika, nastavení stroje).',
    },
    uzivatel: {
      omezeni: [
        r.shoulder && 'Pravé rameno: bez cviků nad hlavu, přednost šetrným variantám',
        r.back && 'Kříž: bez cviků, které hodně zatěžují bedra',
        r.bp && 'Vysoký tlak: nezadržovat dech při námaze',
      ].filter(Boolean),
      vyrazene_cviky: state.excluded.map((id) => EX[id]?.name || id),
      zapamatovane_vymeny: Object.entries(state.replacements).flatMap(([locId, map]) =>
        Object.entries(map).map(([from, to]) => ({
          misto: state.locations.find((l) => l.id === locId)?.name || locId,
          misto_cviku: EX[from]?.name || from,
          cvici_se: EX[to]?.name || to,
        }))),
    },
    souhrn: {
      pocet_treninku: ws.length,
      od: ws.length ? localDate(ws[0].start) : null,
      do: ws.length ? localDate(ws[ws.length - 1].start) : null,
    },
    treninky: ws.map(exportWorkout),
    telo: [...state.body].sort((a, b) => a.date.localeCompare(b.date)).map((e) => ({
      datum: e.date, vaha_kg: val(e.weight), pas_cm: val(e.waist),
    })),
    aktualni_plan: exportPlan(state),
  };
  return JSON.stringify(data, null, 2);
}
