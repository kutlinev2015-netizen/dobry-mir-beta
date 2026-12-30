/* Звук DOBROCARD CITY: всё синтезируется WebAudio (файлов и лицензий нет).
   Город (шум, птицы, проезжающие машины), шаги, двигатель по скорости, сигнал, клики, музыка-радио. */
let ctx = null, master, musicBus, sfxBus, ambBus, eng = null, on = localStorage.getItem('dc_snd') !== '0', radio = localStorage.getItem('dc_radio') !== '0';
const now = () => ctx.currentTime;

function noiseBuf(sec = 2, brown = false) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  return b;
}
let WHITE, BROWN;

export function start() {               /* вызывать по первому касанию: браузеры запрещают звук до действия игрока */
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = on ? .9 : 0; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = radio ? .32 : 0; musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = .9; sfxBus.connect(master);
  ambBus = ctx.createGain(); ambBus.gain.value = .55; ambBus.connect(master);
  WHITE = noiseBuf(2); BROWN = noiseBuf(4, true);
  /* гул города: коричневый шум через низкочастотный фильтр */
  const n = ctx.createBufferSource(); n.buffer = BROWN; n.loop = true; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
  const g = ctx.createGain(); g.gain.value = .5; n.connect(lp).connect(g).connect(ambBus); n.start();
  setInterval(ambientTick, 1000); music();
}
export function setOn(v) { on = v; localStorage.setItem('dc_snd', v ? '1' : '0'); if (master) master.gain.setTargetAtTime(v ? .9 : 0, now(), .1); }
export function isOn() { return on; }
export function setRadio(v) { radio = v; localStorage.setItem('dc_radio', v ? '1' : '0'); if (musicBus) musicBus.gain.setTargetAtTime(v ? .32 : 0, now(), .3); }
export function isRadio() { return radio; }
let night = false; export function setNightAudio(v) { night = v; }

function ambientTick() {
  if (!ctx || !on) return;
  if (Math.random() < .35) passBy();
  if (!night && Math.random() < .3) bird();
}
function passBy() {                     /* машина проезжает мимо: шум, полоса фильтра «наезжает» и уходит */
  const s = ctx.createBufferSource(); s.buffer = WHITE; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; const g = ctx.createGain(), p = ctx.createStereoPanner();
  const t = now(), d = 2.5 + Math.random() * 2, dir = Math.random() < .5 ? -1 : 1;
  f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + d / 2); f.frequency.linearRampToValueAtTime(250, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12 + Math.random() * .08, t + d / 2); g.gain.linearRampToValueAtTime(0, t + d);
  p.pan.setValueAtTime(-dir, t); p.pan.linearRampToValueAtTime(dir, t + d);
  s.connect(f).connect(g).connect(p).connect(ambBus); s.start(t, Math.random()); s.stop(t + d);
}
function bird() {
  const t = now() + Math.random() * .5, n = 2 + Math.floor(Math.random() * 4), base = 2600 + Math.random() * 1500, p = ctx.createStereoPanner(); p.pan.value = Math.random() * 2 - 1; p.connect(ambBus);
  for (let i = 0; i < n; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), a = t + i * .13;
    o.frequency.setValueAtTime(base, a); o.frequency.exponentialRampToValueAtTime(base * 1.5, a + .06); o.frequency.exponentialRampToValueAtTime(base * .9, a + .1);
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.05, a + .01); g.gain.exponentialRampToValueAtTime(.001, a + .11); o.connect(g).connect(p); o.start(a); o.stop(a + .12); }
}

export function step(run) {             /* шаг по плитке */
  if (!ctx || !on) return; const t = now(), s = ctx.createBufferSource(); s.buffer = WHITE; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 300; f.Q.value = 2;
  const g = ctx.createGain(); g.gain.setValueAtTime(run ? .32 : .22, t); g.gain.exponentialRampToValueAtTime(.001, t + .08);
  s.connect(f).connect(g).connect(sfxBus); s.start(t, Math.random()); s.stop(t + .09);
}
export function click() { if (!ctx || !on) return; const t = now(), o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g).connect(sfxBus); o.start(t); o.stop(t + .06); }
export function coin() { if (!ctx || !on) return; const t = now(); [988, 1319].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.06, t + i * .09); g.gain.exponentialRampToValueAtTime(.001, t + i * .09 + .25); o.connect(g).connect(sfxBus); o.start(t + i * .09); o.stop(t + i * .09 + .26); }); }
export function horn() { if (!ctx || !on) return; const t = now(); [415, 523].forEach(f => { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 1800;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.setValueAtTime(.12, t + .45); g.gain.linearRampToValueAtTime(0, t + .5); o.connect(lp).connect(g).connect(sfxBus); o.start(t); o.stop(t + .52); }); }
export function door() { if (!ctx || !on) return; const t = now(), s = ctx.createBufferSource(); s.buffer = BROWN; const g = ctx.createGain(); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); s.connect(g).connect(sfxBus); s.start(t); s.stop(t + .2); }

/* двигатель: два осциллятора + шум, высота и фильтр зависят от скорости и газа */
export function engine(onCar, speed = 0, gas = 0) {
  if (!ctx) return;
  if (onCar && !eng) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), ns = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; lp.type = 'lowpass'; lp.Q.value = 3; g.gain.value = 0;
    ns.buffer = BROWN; ns.loop = true; nf.type = 'lowpass'; nf.frequency.value = 500; ng.gain.value = 0;
    o1.connect(lp); o2.connect(lp); lp.connect(g).connect(sfxBus); ns.connect(nf).connect(ng).connect(sfxBus); o1.start(); o2.start(); ns.start();
    eng = { o1, o2, lp, g, ng }; door();
  }
  if (!onCar && eng) { const e = eng; eng = null; e.g.gain.setTargetAtTime(0, now(), .1); e.ng.gain.setTargetAtTime(0, now(), .1); setTimeout(() => { e.o1.stop(); e.o2.stop(); }, 600); door(); return; }
  if (!eng) return;
  const v = Math.abs(speed), gear = v < 8 ? v / 8 : v < 16 ? (v - 8) / 8 : (v - 16) / 10, rpm = 32 + gear * 46 + gas * 10;   /* «переключение передач» */
  const t = now(); eng.o1.frequency.setTargetAtTime(rpm, t, .08); eng.o2.frequency.setTargetAtTime(rpm * 1.5, t, .08);
  eng.lp.frequency.setTargetAtTime(380 + rpm * 9 + gas * 600, t, .08); eng.g.gain.setTargetAtTime(on ? .07 + gas * .06 : 0, t, .1); eng.ng.gain.setTargetAtTime(on ? .04 + v * .012 : 0, t, .2);
}

/* музыка-радио: спокойный лоу-фай, Am–F–C–G, 84 BPM, с пэдом, басом и тихими ударными */
function music() {
  const BPM = 84, beat = 60 / BPM, CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12); let next = now() + .2, bar = 0;
  const rev = ctx.createConvolver(); const ir = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
  rev.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .35; rev.connect(wet).connect(musicBus);
  const tone = (f, t, d, type, vol, cut, toRev = true) => { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = type; o.frequency.value = f; o.detune.value = (Math.random() - .5) * 12; lp.type = 'lowpass'; lp.frequency.value = cut;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.3, d * .3)); g.gain.setTargetAtTime(0, t + d * .7, d * .2); o.connect(lp).connect(g); g.connect(musicBus); if (toRev) g.connect(rev); o.start(t); o.stop(t + d + .5); };
  const drum = (t, kick) => { if (kick) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(musicBus); o.start(t); o.stop(t + .32); }
    else { const s = ctx.createBufferSource(); s.buffer = WHITE; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const g = ctx.createGain(); g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); s.connect(f).connect(g).connect(musicBus); s.start(t, Math.random()); s.stop(t + .06); } };
  setInterval(() => {
    while (next < now() + 1.2) {
      const ch = CH[bar % 4], t = next;
      ch.forEach(m => tone(mtof(m), t, beat * 4, 'sawtooth', .025, 900));                  /* пэд */
      tone(mtof(ch[0] - 24), t, beat * 1.8, 'triangle', .14, 400, false); tone(mtof(ch[0] - 24), t + beat * 2, beat * 1.8, 'triangle', .12, 400, false);   /* бас */
      for (let i = 0; i < 8; i++) { if (Math.random() < .55) tone(mtof(ch[i % 3] + 12 + (i % 2 ? 12 : 0)), t + i * beat / 2, beat * .6, 'sine', .035, 3000); }   /* мелодия-арпеджио */
      for (let i = 0; i < 4; i++) { drum(t + i * beat, i % 2 === 0); drum(t + i * beat + beat / 2, false); }
      next += beat * 4; bar++;
    }
  }, 400);
}
