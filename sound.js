// 音效與背景音樂，全部用 Web Audio 即時合成，不需要音檔。
// M：全部靜音 / N：只開關背景音樂。瀏覽器規定按下任一鍵之後才能出聲。

const Sound = { ctx: null, muted: false, music: true, step: 0, next: 0, last: {}, noise: null };

function unlockSound() {
  if (!Sound.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const a = Sound.ctx = new AC();
    Sound.out = a.createGain();
    Sound.out.gain.value = 0.5;
    Sound.out.connect(a.destination);
    Sound.noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = Sound.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(playMusic, 100);
  }
  if (Sound.ctx.state === 'suspended') Sound.ctx.resume();
}
addEventListener('keydown', e => {
  unlockSound();
  if (e.repeat) return;
  if (e.code === 'KeyM') { Sound.muted = !Sound.muted; if (Sound.out) Sound.out.gain.value = Sound.muted ? 0 : 0.5; }
  if (e.code === 'KeyN') Sound.music = !Sound.music;
});
addEventListener('pointerdown', unlockSound);

// 一個音：頻率從 from 滑到 to
function tone(from, to, dur, type = 'square', vol = 0.2, delay = 0) {
  const a = Sound.ctx, t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(Sound.out);
  o.start(t);
  o.stop(t + dur);
}
// 雜訊：爆破、撞擊、揮鞭用
function hiss(dur, freq, vol = 0.3, filter = 'lowpass', delay = 0) {
  const a = Sound.ctx, t = a.currentTime + delay;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = Sound.noise;
  f.type = filter;
  f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(Sound.out);
  s.start(t);
  s.stop(t + dur);
}
const melody = (notes, gap, dur, type, vol) => notes.forEach((n, i) => tone(n, n, dur, type, vol, i * gap));

const SOUNDS = {
  jump: () => tone(300, 620, 0.14, 'square', 0.12),
  spring: () => tone(220, 990, 0.3, 'triangle', 0.35),
  bead: () => { tone(1050, 1050, 0.06, 'square', 0.08); tone(1570, 1570, 0.1, 'square', 0.08, 0.05); },
  whip: () => hiss(0.12, 2500, 0.25, 'highpass'),
  grab: () => tone(500, 200, 0.15, 'triangle', 0.3),
  throw: () => { hiss(0.18, 1200, 0.25, 'bandpass'); tone(250, 600, 0.15, 'triangle', 0.15); },
  pull: () => { tone(180, 360, 0.25, 'sawtooth', 0.15); hiss(0.2, 500, 0.2, 'lowpass', 0.15); },
  swing: () => tone(400, 800, 0.12, 'triangle', 0.25),
  car: () => { tone(70, 220, 0.3, 'sawtooth', 0.2); tone(500, 500, 0.08, 'square', 0.1, 0.05); },
  impact: () => { hiss(0.18, 900, 0.5); tone(200, 50, 0.18, 'square', 0.25); },
  crash: () => { hiss(0.4, 1500, 0.6); tone(140, 35, 0.35, 'sawtooth', 0.35); hiss(0.2, 3000, 0.25, 'highpass', 0.08); },
  bump: () => { tone(120, 45, 0.2, 'triangle', 0.5); hiss(0.1, 400, 0.3); },
  glass: () => { hiss(0.35, 3500, 0.45, 'highpass'); melody([2100, 1700, 2600, 1300], 0.04, 0.12, 'triangle', 0.18); },
  chest: () => melody([523, 659, 784, 1047, 1319], 0.08, 0.2, 'square', 0.13),
  hurt: () => tone(500, 90, 0.35, 'sawtooth', 0.25),
  win: () => melody([523, 523, 659, 784, 659, 784, 1047], 0.13, 0.22, 'square', 0.15),
};

function sfx(name) {
  const a = Sound.ctx;
  if (!a || a.state !== 'running' || Sound.muted) return;
  if (a.currentTime - (Sound.last[name] ?? -1) < 0.05) return; // 同時太多只播一次
  Sound.last[name] = a.currentTime;
  SOUNDS[name]();
}

// 輕快的背景旋律 (0 是休止)，由低音配合
const TUNE = [523, 0, 659, 784, 880, 784, 659, 0, 587, 0, 698, 880, 784, 0, 523, 0,
              659, 0, 784, 1047, 880, 784, 659, 587, 523, 659, 587, 0, 523, 0, 0, 0];
const BASS = [131, 175, 147, 196, 165, 175, 196, 131];

function playMusic() {
  const a = Sound.ctx;
  if (a.state !== 'running' || !Sound.music || Sound.muted || document.hidden) { Sound.next = 0; return; }
  if (Sound.next < a.currentTime) Sound.next = a.currentTime + 0.05;
  while (Sound.next < a.currentTime + 0.25) {
    const i = Sound.step++, delay = Sound.next - a.currentTime;
    const n = TUNE[i % TUNE.length];
    if (n) tone(n, n, 0.18, 'triangle', 0.09, delay);
    if (i % 4 === 0) tone(BASS[(i / 4) % BASS.length], BASS[(i / 4) % BASS.length], 0.35, 'sine', 0.14, delay);
    Sound.next += 0.2;
  }
}
