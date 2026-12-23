// Zvuk (pípnutí), hlas a nezhasínání displeje.
let ctx = null;

export function unlockAudio() {
  try {
    // Hudba ve sluchátkách se nemá zastavit – zvuky aplikace se jen přimíchají.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    const b = ctx.createBuffer(1, 1, 22050);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start(0);
  } catch (e) {
    console.warn('Audio nejde odemknout', e);
  }
}

function tone(freq, dur, vol = 0.6, delay = 0) {
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const tick = () => tone(660, 0.09, 0.4);
export const finalBeep = () => { tone(880, 0.14); tone(1320, 0.4, 0.7, 0.16); };
// Začátek cviku po přípravném odpočtu: dvě krátká vysoká pípnutí (jinak než konec).
export const startBeep = () => { tone(1175, 0.1, 0.6); tone(1175, 0.22, 0.7, 0.14); };

let csVoice = null;
function findVoice() {
  if (!('speechSynthesis' in window)) return null;
  csVoice = speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith('cs')) || null;
  return csVoice;
}
if ('speechSynthesis' in window) {
  findVoice();
  speechSynthesis.addEventListener?.('voiceschanged', findVoice);
}

export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'cs-CZ';
    if (csVoice || findVoice()) u.voice = csVoice;
    u.rate = 1;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch (e) {
    console.warn('Hlas nejde', e);
  }
}

// iOS pustí hlas jen poprvé po ťuknutí – proto „tichá“ věta při startu tréninku.
export function unlockSpeech() {
  if (!('speechSynthesis' in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  } catch { /* nic */ }
}

let lock = null;
let wantAwake = false;

export async function keepAwake(on) {
  wantAwake = on;
  try {
    if (on && 'wakeLock' in navigator && !lock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch (e) {
    console.warn('Wake lock nejde', e);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wantAwake) keepAwake(true);
});
