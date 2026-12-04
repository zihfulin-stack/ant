// 五個關卡的背景與物件套件，全部用程式繪製。
// 裝飾物 (props) 以「底部中央」為原點，沒有碰撞判定。

const INK = '#3a2a1e';

function shape(c, fill, path, stroke = INK, lw = 2.5) {
  c.beginPath(); path();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
const oval = (c, x, y, rx, ry, fill, stroke, rot = 0) =>
  shape(c, fill, () => c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2), stroke);
const poly = (c, pts, fill, stroke) =>
  shape(c, fill, () => { pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }, stroke);
const curve = (c, a, ctrl, b, color, lw) =>
  shape(c, null, () => { c.moveTo(...a); c.quadraticCurveTo(...ctrl, ...b); }, color, lw);
// 固定的假亂數，讓每次畫面一樣
const rnd = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };

// ===== 裝飾物 =====
const PROPS = {
  grass(c) { for (let i = -3; i <= 3; i++) curve(c, [i * 4, 0], [i * 5, -18], [i * 9, -30 + Math.abs(i) * 4], '#4c8c2b', 4); },
  flower(c) {
    curve(c, [0, 0], [6, -20], [0, -38], '#4c8c2b', 4);
    for (let i = 0; i < 5; i++) oval(c, Math.cos(i * 1.256) * 8, -40 + Math.sin(i * 1.256) * 8, 7, 7, '#fff4f8');
    oval(c, 0, -40, 5, 5, '#ffc933');
  },
  fern(c) {
    for (const d of [-1, 1]) {
      curve(c, [0, 0], [d * 10, -50], [d * 40, -48], '#2f7d46', 3);
      for (let i = 1; i < 6; i++) oval(c, d * i * 7, -i * 11 + i * i * 0.4, 9, 4, '#4faa5c', INK, d * 0.6);
    }
  },
  mushroom(c) {
    shape(c, '#f6ead2', () => c.rect(-7, -26, 14, 26));
    shape(c, '#d9483b', () => { c.ellipse(0, -24, 24, 20, 0, Math.PI, 0); c.closePath(); });
    for (const [x, y] of [[-12, -31], [2, -38], [13, -29]]) oval(c, x, y, 4, 3, '#fff', null);
  },
  stump(c) {
    poly(c, [[-24, 0], [-18, -34], [18, -34], [26, 0]], '#8a5a36');
    oval(c, 0, -34, 18, 7, '#dcb27a'); oval(c, 0, -34, 9, 3.5, null, '#8a5a36');
  },
  acorn(c) {
    oval(c, 0, -11, 10, 12, '#c98a3e');
    shape(c, '#7a4f28', () => { c.ellipse(0, -18, 12, 8, 0, Math.PI, 0); c.closePath(); });
    curve(c, [0, -25], [1, -30], [5, -31], INK, 3);
  },
  pebble(c) { oval(c, -10, -8, 14, 9, '#a9a49b'); oval(c, 10, -6, 10, 7, '#c4beb2'); },
  root(c) {
    curve(c, [-30, 0], [-10, -46], [12, -6], '#9c6b46', 9);
    curve(c, [-6, -24], [20, -40], [32, 0], '#9c6b46', 5);
  },
  egg(c) { for (const [x, y] of [[-13, -8], [1, -9], [15, -8], [-5, -20], [9, -20]]) oval(c, x, y, 7, 10, '#fff6dc', '#b79a6a'); },
  crystal(c) {
    poly(c, [[-14, 0], [-10, -26], [-2, 0]], '#8fe3e8'); poly(c, [[-5, 0], [3, -40], [11, 0]], '#b6f2f4');
    poly(c, [[8, 0], [17, -22], [20, 0]], '#6fcbd6');
  },
  reed(c) {
    for (const [x, h] of [[-10, 52], [2, 70], [13, 44]]) {
      curve(c, [x, 0], [x + 4, -h / 2], [x, -h], '#5d8c3a', 3);
      oval(c, x, -h, 4, 11, '#8a5a36');
    }
  },
  dew(c) {
    curve(c, [-18, 0], [-4, -22], [20, -20], '#4c8c2b', 5);
    shape(c, '#bfe9ff', () => { c.moveTo(12, -42); c.quadraticCurveTo(28, -20, 12, -20); c.quadraticCurveTo(-4, -20, 12, -42); }, '#3d8fc2');
  },
  leaves(c) {
    for (const [x, r, f] of [[-12, -0.7, '#5fae45'], [10, 0.6, '#7cc653']]) {
      oval(c, x, -16, 9, 19, f, INK, r); curve(c, [0, 0], [x / 2, -10], [x * 1.6, -26], '#2f6b2a', 2);
    }
  },
  aphid(c) {
    oval(c, 0, -11, 14, 10, '#b9e26a'); oval(c, 13, -15, 7, 7, '#b9e26a'); oval(c, 15, -17, 1.5, 1.5, INK, null);
    for (const x of [-8, 0, 8]) curve(c, [x, -4], [x - 2, -2], [x - 4, 0], INK, 2);
    oval(c, -17, -17, 4, 5, '#ffd45c');
  },
};

// ===== 背景零件（畫面座標） =====
function sky(c, top, bottom) {
  const g = c.createLinearGradient(0, 0, 0, 540);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(0, 0, 960, 540);
}
// 依鏡頭位移重複排列，speed 越小看起來越遠
function layer(cam, speed, gap, fn) {
  const off = cam * speed;
  for (let i = Math.floor(off / gap) - 2; i * gap - off < 960 + gap * 2; i++) fn(i * gap - off + rnd(i) * gap * 0.5, i);
}
function trunks(c, cam, speed, gap, color, width) {
  layer(cam, speed, gap, (x, i) => {
    const w = width * (0.7 + rnd(i + 3) * 0.7);
    poly(c, [[x - w, 540], [x - w / 2, 380], [x - w / 2, 0], [x + w / 2, 0], [x + w / 2, 380], [x + w, 540]], color, null);
  });
}
function canopy(c, cam, speed, color, y) {
  layer(cam, speed, 90, (x, i) => oval(c, x, y + rnd(i + 7) * 30, 85, 55, color, null));
}
function bushes(c, cam, speed, color, y) {
  layer(cam, speed, 110, (x, i) => oval(c, x, y + rnd(i + 11) * 40, 100, 70, color, null));
}

// ===== 五個主題 =====
const THEMES = {
  meadow: {
    name: '森林草地', ground: '#7a5234', top: '#78b843', platform: 'leaf',
    props: ['grass', 'flower', 'grass', 'fern', 'acorn', 'pebble'],
    wall: '#8a6a45', crate: { weight: '#c9975b', car: '#b9774a', ball: '#e8c36a' },
    background(c, cam, t) {
      sky(c, '#aee0f2', '#e9f6c9');
      trunks(c, cam, 0.15, 150, '#a9cba0', 34);
      canopy(c, cam, 0.2, '#98c489', 0);
      trunks(c, cam, 0.4, 330, '#7d9a68', 58);
      bushes(c, cam, 0.5, '#8dbb67', 480);
      canopy(c, cam, 0.55, '#5f9a4c', -30);
    },
  },
  log: {
    name: '蘑菇倒木林', ground: '#5d4030', top: '#6f8f3c', platform: 'mushroom',
    props: ['mushroom', 'stump', 'fern', 'mushroom', 'acorn', 'grass'],
    wall: '#74503a', crate: { weight: '#a87c52', car: '#9b6a4b', ball: '#d8a95f' },
    background(c, cam, t) {
      sky(c, '#4d6e63', '#c9cf9b');
      trunks(c, cam, 0.15, 130, '#5f7a63', 40);
      layer(cam, 0.3, 300, (x, i) => {
        const h = 130 + rnd(i + 2) * 120;
        shape(c, '#cdbfa0', () => c.rect(x - 14, 480 - h, 28, h), null);
        shape(c, i % 2 ? '#b8685a' : '#c99555', () => { c.ellipse(x, 485 - h, 80, 55, 0, Math.PI, 0); c.closePath(); }, null);
      });
      bushes(c, cam, 0.5, '#4f6a45', 500);
      canopy(c, cam, 0.5, '#2f4a3c', -20);
    },
  },
  nest: {
    name: '地下蟻穴', ground: '#6b4128', top: '#a8713f', platform: 'soil',
    props: ['egg', 'pebble', 'root', 'crystal', 'pebble', 'mushroom'],
    wall: '#8b5a35', crate: { weight: '#c08a55', car: '#a9663c', ball: '#e2b873' },
    background(c, cam, t) {
      sky(c, '#2c1a14', '#5a3420');
      layer(cam, 0.2, 230, (x, i) => oval(c, x, 180 + rnd(i + 5) * 220, 120, 70, '#6e432a', null));
      layer(cam, 0.35, 260, (x, i) => {
        curve(c, [x - 160, 300 + rnd(i) * 120], [x, 190], [x + 170, 330], '#432618', 38);
        oval(c, x + 20, 240 + rnd(i + 9) * 60, 5, 5, '#ffdc8a', null);
      });
      layer(cam, 0.6, 140, (x, i) => curve(c, [x, 0], [x + 30, 40], [x - 5, 60 + rnd(i) * 110], '#9a7048', 5));
    },
  },
  creek: {
    name: '溪邊露水', ground: '#6d6a55', top: '#8fc46a', platform: 'lily',
    props: ['reed', 'dew', 'pebble', 'grass', 'reed', 'flower'],
    wall: '#857f6b', crate: { weight: '#b9b2a0', car: '#a89a70', ball: '#9fd3dd' },
    background(c, cam, t) {
      sky(c, '#cdeeff', '#eafaf0');
      bushes(c, cam, 0.15, '#a5d2a6', 330);
      trunks(c, cam, 0.25, 300, '#8fae8c', 24);
      c.fillStyle = '#6fc0dc'; c.fillRect(0, 370, 960, 170);
      layer(cam, 0.5, 120, (x, i) => {
        const y = 400 + (i & 3) * 34, s = Math.sin(t * 2 + i) * 8;
        curve(c, [x + s, y], [x + 25 + s, y - 9], [x + 50 + s, y], '#d9f4ff', 3);
      });
      canopy(c, cam, 0.5, '#79ad6a', -40);
    },
  },
  canopy: {
    name: '樹梢蜜露', ground: '#8a5c38', top: '#9a7048', platform: 'branch',
    props: ['leaves', 'aphid', 'leaves', 'flower', 'leaves', 'acorn'],
    wall: '#7c5232', crate: { weight: '#c9975b', car: '#a6703f', ball: '#ffd45c' },
    background(c, cam, t) {
      sky(c, '#f7a46a', '#ffe9a8');
      oval(c, 760, 130, 55, 55, '#fff3c4', null);
      bushes(c, cam, 0.12, '#c3b968', 430);
      layer(cam, 0.35, 380, (x, i) => curve(c, [x - 220, 340 + rnd(i) * 100], [x, 250], [x + 240, 200 + rnd(i + 4) * 90], '#a97a52', 20));
      bushes(c, cam, 0.5, '#88a64a', 520);
      canopy(c, cam, 0.55, '#6f9440', -35);
    },
  },
};

// ===== 地形套件（世界座標） =====
const TILES = {
  ground(c, T, x, y, w, h) {
    shape(c, T.ground, () => c.rect(x, y, w, h));
    for (let i = 0; i < w / 38; i++)
      oval(c, x + 14 + i * 38, y + 28 + rnd(i + x) * Math.max(8, h - 42), 5, 4, 'rgba(0,0,0,.2)', null);
    shape(c, T.top, () => {
      c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + 10);
      for (let px = x + w; px > x; px -= 20) c.quadraticCurveTo(px - 5, y + 22, Math.max(x, px - 20), y + 10);
      c.closePath();
    });
  },
  leaf(c, T, x, y, w) {
    shape(c, '#69b046', () => { c.moveTo(x, y); c.lineTo(x + w, y); c.quadraticCurveTo(x + w / 2, y + 38, x, y); });
    curve(c, [x + 4, y + 3], [x + w / 2, y + 12], [x + w - 4, y + 3], '#d4ee9c', 3);
  },
  mushroom(c, T, x, y, w) {
    shape(c, '#eadbbb', () => c.rect(x + w / 2 - 10, y + 12, 20, 34));
    shape(c, '#c9573f', () => c.roundRect(x, y, w, 20, [4, 4, 14, 14]));
    for (let px = x + 18; px < x + w - 8; px += 30) oval(c, px, y + 8, 6, 4, '#fff1e0', null);
  },
  soil(c, T, x, y, w) {
    shape(c, '#a9714a', () => c.roundRect(x, y, w, 20, 9));
    for (let px = x + 14; px < x + w - 6; px += 24) oval(c, px, y + 11, 5, 4, '#7d4f30', null);
  },
  lily(c, T, x, y, w) {
    shape(c, '#3f9d63', () => c.roundRect(x, y, w, 15, 8));
    curve(c, [x + w / 2, y + 2], [x + w * 0.7, y + 5], [x + w - 6, y + 9], '#bfe8a8', 3);
    oval(c, x + 18, y - 5, 9, 6, '#ffb6d2');
  },
  branch(c, T, x, y, w) {
    shape(c, '#946039', () => c.roundRect(x, y, w, 18, 9));
    curve(c, [x + 12, y + 7], [x + w / 2, y + 12], [x + w - 14, y + 8], '#5f3a20', 2);
    oval(c, x + w - 4, y + 22, 14, 7, '#6fa53f', INK, 0.6);
  },
  spring(c, s) {
    shape(c, '#f6ead2', () => c.rect(s.x + s.w / 2 - 14, s.y + 12, 28, 30));
    shape(c, '#ff6f91', () => c.roundRect(s.x, s.y, s.w, 18, [16, 16, 4, 4]));
    for (let x = s.x + 18; x < s.x + s.w - 8; x += 28) oval(c, x, s.y + 8, 7, 4, '#fff', null);
  },
  wind(c, w, t) {
    for (let i = 0; i < 14; i++) {
      const x = w.x + 15 + rnd(i) * (w.w - 30);
      const y = w.y + w.h - ((t * 150 + rnd(i + 20) * w.h) % w.h);
      curve(c, [x, y + 28], [x + 14, y + 14], [x, y], 'rgba(255,255,255,.85)', 3);
    }
  },
  block(c, T, b) {
    shape(c, T.crate[b.by], () => c.roundRect(b.x, b.y, b.w, b.h, 6));
    curve(c, [b.x + 6, b.y + 6], [b.x + b.w / 2, b.y + b.h * 0.4], [b.x + b.w - 8, b.y + b.h - 5], 'rgba(58,42,30,.4)', 2);
  },
  wall(c, T, d) {
    shape(c, T.wall, () => c.rect(d.x, d.y, d.w, d.h));
    for (let y = d.y + 20; y < d.y + d.h - 10; y += 34) curve(c, [d.x + 3, y], [d.x + d.w / 2, y + 16], [d.x + d.w - 3, y + 4], INK, 3);
  },
};

function drawProps(c, T, solids) {
  for (const [x, y, w, h] of solids) {
    if (h < 90 || y < 100) continue; // 只裝飾主要地面
    for (let px = x + 45, i = Math.round(x / 10); px < x + w - 35; px += 130 + rnd(i) * 90, i++) {
      c.save(); c.translate(px, y + 2);
      PROPS[T.props[i % T.props.length]](c);
      c.restore();
    }
  }
}
