// Efek suara disintesis dengan Web Audio — tanpa file audio, jadi tidak menambah ukuran unduhan.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let hum: { osc: OscillatorNode; gain: GainNode; filter: BiquadFilterNode } | null = null;
let on = false;
let lastBucket = -1;

const KEY = 'nexus-sound';
export const savedSoundPref = (): boolean => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
const save = (v: boolean) => { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* abaikan */ } };

/** Harus dipanggil dari aksi pengguna (klik), karena browser memblokir audio otomatis. */
export function initAudio(enabled: boolean) {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startHum();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  setSound(enabled);
}

function startHum() {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator(); const filter = ctx.createBiquadFilter(); const gain = ctx.createGain();
  osc.type = 'sawtooth'; osc.frequency.value = 90; filter.type = 'lowpass'; filter.frequency.value = 420; gain.gain.value = 0;
  osc.connect(filter); filter.connect(gain); gain.connect(master); osc.start();
  hum = { osc, gain, filter };
  // dengung ambient sangat pelan
  const amb = ctx.createOscillator(); const ag = ctx.createGain(); const lf = ctx.createBiquadFilter();
  amb.type = 'triangle'; amb.frequency.value = 55; lf.type = 'lowpass'; lf.frequency.value = 180; ag.gain.value = 0.05;
  amb.connect(lf); lf.connect(ag); ag.connect(master); amb.start();
  ambGain = ag;
}
let ambGain: GainNode | null = null;

export function setSound(v: boolean) {
  on = v; save(v);
  if (master && ctx) master.gain.setTargetAtTime(v ? 0.55 : 0, ctx.currentTime, 0.05);
}
export const isSoundOn = () => on;

function tone(freq: number, dur: number, type: OscillatorType, vol: number, to?: number, delay = 0) {
  if (!ctx || !master || !on) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  hover: () => tone(1500, 0.05, 'sine', 0.05),
  click: () => tone(1100, 0.07, 'square', 0.06, 700),
  blip: (i = 0) => tone(520 + i * 90, 0.12, 'triangle', 0.08, 900 + i * 90),
  boot: () => { tone(110, 0.9, 'sawtooth', 0.05, 440); tone(330, 0.6, 'sine', 0.07, 990, 0.15); },
  arrive: () => { tone(880, 0.14, 'sine', 0.09); tone(1320, 0.22, 'sine', 0.07, undefined, 0.09); },
  open: () => tone(260, 0.22, 'triangle', 0.08, 880),
  close: () => tone(700, 0.18, 'triangle', 0.07, 240),
  whoosh: () => {
    if (!ctx || !master || !noise || !on) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.35);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.45);
  },
};

/** Dengung mesin robot saat berjalan; speed 0 = senyap. Dipanggil tiap frame, jadi dikuantisasi. */
export function setMoving(speed: number) {
  if (!ctx || !hum) return;
  const bucket = Math.round(speed * 2);
  if (bucket === lastBucket) return;
  lastBucket = bucket;
  const t = ctx.currentTime;
  hum.gain.gain.setTargetAtTime(Math.min(speed / 5, 1) * 0.05, t, 0.08);
  hum.osc.frequency.setTargetAtTime(80 + speed * 22, t, 0.08);
}
export const setAmbientLevel = (v: number) => { if (ambGain && ctx) ambGain.gain.setTargetAtTime(v, ctx.currentTime, 0.2); };
