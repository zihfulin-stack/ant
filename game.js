const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

// ===== 手感參數 =====
const GRAVITY = 1800, WALK = 230, CAR = 440, JUMP = 680, CHUTE_FALL = 90, WEIGHT_FALL = 900;
const ROPE_REACH = 190, WHIP_REACH = 110;

const keys = {}, pressed = {};
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyZ: 'jump', ArrowUp: 'jump',
  KeyX: 'whip', KeyJ: 'whip', ShiftLeft: 'dash', ShiftRight: 'dash', KeyR: 'restart', Enter: 'next',
};
addEventListener('keydown', e => {
  const n = /^(Digit|Numpad)([0-9])$/.exec(e.code);
  if (n) return goLevel((Number(n[2]) || 10) - 1);
  if (e.code === 'BracketLeft') return goLevel(levelIndex - 1);
  if (e.code === 'BracketRight') return goLevel(levelIndex + 1);
  const k = KEYMAP[e.code];
  if (!k) return;
  e.preventDefault();
  if (!e.repeat) pressed[k] = true;
  keys[k] = true;
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

let S, LEVEL, levelIndex = 0;
function loadLevel(i) {
  levelIndex = (i + LEVELS.length) % LEVELS.length;
  LEVEL = LEVELS[levelIndex];
  reset();
  if (typeof MENU !== 'undefined') {
    MENU.open = false;
    SAVE.last = levelIndex;
    writeSave();
  }
}
function reset() {
  S = {
    t: 0, count: 0, got: 0, done: false, camX: 0, camY: 0,
    p: {
      x: LEVEL.start.x, y: LEVEL.start.y, vx: 0, vy: 0, w: 28, h: 42, face: 1,
      ground: false, form: 'stand', car: false, weight: false, chute: false,
      hurt: 0, whip: 0, ball: false, swing: null, safe: { ...LEVEL.start },
      tap: { dir: 0, time: -9 }, jumping: false,
    },
    enemies: LEVEL.enemies.map(e => ({ y: 460, ...e, base: e.y ?? 460, dir: -1, alive: true })),
    beads: LEVEL.beads.map(b => ({ ...b, alive: true })),
    treasures: LEVEL.treasures.map(b => ({ ...b, alive: true })),
    blocks: LEVEL.blocks.map(b => ({ ...b, alive: true })),
    tabs: LEVEL.tabs.map(b => ({ ...b, pulled: false })),
    doors: LEVEL.doors.map(d => ({ ...d, open: false })),
    loose: [], shots: [], fx: [], shake: 0, boss: LEVEL.boss === 'purple' ? newBoss2() : LEVEL.boss ? newBoss() : null, crumbles: [],
  };
}

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const box = (o, w, h) => ({ x: o.x - w / 2, y: o.y - h, w, h });

function walls() {
  return [
    ...LEVEL.solids.map(([x, y, w, h]) => ({ x, y, w, h })),
    ...S.blocks.filter(b => b.alive),
    ...S.doors.filter(d => !d.open),
  ];
}

// 受傷不會死，只會掉珠子（可以撿回來）
function hurt(from) {
  const p = S.p;
  if (p.hurt > 0) return;
  p.hurt = 1.5;
  sfx('hurt');
  p.car = p.weight = false;
  p.swing = null;
  p.vx = (p.x < from ? -1 : 1) * 260;
  p.vy = -320;
  const lost = Math.min(S.count, 10);
  S.count -= lost;
  for (let i = 0; i < lost; i++)
    S.loose.push({ x: p.x, y: p.y - 20, vx: (i - lost / 2) * 45, vy: -400 - (i % 3) * 60, life: 4 });
}

function useWhip() {
  const p = S.p;
  if (p.ball) {
    p.ball = false;
    sfx('throw');
    S.shots.push({ x: p.x + p.face * 20, y: p.y - 24, vx: p.face * 600, life: 1.2 });
    return;
  }
  p.whip = 0.18;
  sfx('whip');

  // 1. 鈕扣（在頭上附近）
  const btn = LEVEL.buttons
    .map(b => ({ b, d: Math.hypot(b.x - p.x, b.y - (p.y - 30)) }))
    .filter(o => o.d < ROPE_REACH && o.b.y < p.y - 40)
    // 優先勾面向那一側的鈕扣
    .sort((a, c) => ((a.b.x - p.x) * p.face < 0) - ((c.b.x - p.x) * p.face < 0) || a.d - c.d)[0];
  if (btn) {
    const dx = p.x - btn.b.x, dy = p.y - 30 - btn.b.y;
    const len = Math.max(90, Math.min(150, btn.d));
    const a = Math.atan2(dx, dy);
    sfx('swing');
    p.swing = { b: btn.b, len, a, va: (p.vx * Math.cos(a) - p.vy * Math.sin(a)) / len };
    p.car = p.weight = false;
    p.whip = 0;
    return;
  }

  const reach = { x: p.face > 0 ? p.x : p.x - WHIP_REACH, y: p.y - 48, w: WHIP_REACH, h: 52 };
  // 2. 拉環
  for (const tab of S.tabs) {
    if (!tab.pulled && overlap(reach, { x: tab.x - 12, y: tab.y - 12, w: 24, h: 24 })) {
      tab.pulled = true;
      sfx('pull');
      S.doors[tab.opens].open = true;
      return;
    }
  }
  // 3. 敵人
  const foe = S.enemies.find(e => e.alive && overlap(reach, box(e, 30, 32)));
  if (foe) { foe.alive = false; p.ball = true; sfx('grab'); }
}

// 移動平台在時間 t 的位置
function moverAt(m, t) {
  const k = (1 - Math.cos((t / m.period + (m.phase || 0)) * Math.PI * 2)) / 2;
  return { x: m.x + (m.dx || 0) * k, y: m.y + (m.dy || 0) * k, w: m.w };
}

function movePlayer(dt) {
  const p = S.p;
  const solid = walls();

  // 站在移動平台上就跟著走
  if (p.rider != null) {
    const m = (LEVEL.movers || [])[p.rider];
    const a = moverAt(m, S.t - dt), b = moverAt(m, S.t);
    p.x += b.x - a.x;
    p.y += b.y - a.y;
  }
  const riding = p.rider;
  p.rider = null;

  p.x += p.vx * dt;
  for (const s of solid) {
    if (!overlap(box(p, p.w, p.h), s)) continue;
    if (p.car && s.by === 'car') { s.alive = false; FX.carCrash(s, Math.sign(p.vx) || p.face); continue; }
    if (p.car && Math.abs(p.vx) > 300) FX.carBump(p.x + Math.sign(p.vx) * 26, p.y - 24);
    p.x = p.vx > 0 ? s.x - p.w / 2 : s.x + s.w + p.w / 2;
    p.vx = 0;
  }

  const prevY = p.y;
  p.y += p.vy * dt;
  p.ground = false;
  for (const s of solid) {
    if (s.alive === false || !overlap(box(p, p.w, p.h), s)) continue;
    if (p.weight && s.by === 'weight') { s.alive = false; sfx('crash'); continue; }
    if (p.vy > 0) { p.y = s.y; p.ground = true; }
    else p.y = s.y + s.h + p.h;
    p.vy = 0;
  }
  if (p.vy >= 0) {
    for (const [x, y, w] of LEVEL.platforms) {
      if (p.x + p.w / 2 > x && p.x - p.w / 2 < x + w && prevY <= y && p.y >= y) {
        p.y = y; p.vy = 0; p.ground = true;
      }
    }
  }

  if (p.vy >= 0) {
    (LEVEL.movers || []).forEach((m, i) => {
      const now = moverAt(m, S.t), before = moverAt(m, S.t - dt);
      if (p.x + p.w / 2 > now.x && p.x - p.w / 2 < now.x + now.w
          && (riding === i || prevY <= before.y + 1) && p.y >= now.y - 1) {
        p.y = now.y; p.vy = 0; p.ground = true; p.rider = i;
      }
    });
    for (const s of LEVEL.springs || []) {
      if (p.x + p.w / 2 > s.x && p.x - p.w / 2 < s.x + s.w && prevY <= s.y && p.y >= s.y) {
        p.y = s.y; p.vy = -1000;
        sfx('spring'); p.ground = false; p.jumping = false; p.weight = false;
      }
    }
  }

  updateCrumbles(dt, p, prevY);

  // 記住最後踩到的穩固地面（左右腳都要踩著）
  if (p.ground) {
    const firm = x => LEVEL.solids.some(([sx, sy, sw]) => x > sx && x < sx + sw && sy === p.y);
    if (firm(p.x - 40) && firm(p.x + 40)) p.safe = { x: p.x, y: p.y };
  }
}

function updatePlayer(dt) {
  const p = S.p;
  p.hurt = Math.max(0, p.hurt - dt);
  p.whip = Math.max(0, p.whip - dt);

  if (pressed.whip && !p.swing) useWhip();
  else if (pressed.whip && p.swing) p.swing = null;

  const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);

  if (p.swing) {
    const w = p.swing;
    w.va += (-GRAVITY / w.len * Math.sin(w.a) + dir * 5) * dt;
    w.va *= 0.998;
    w.a += w.va * dt;
    p.x = w.b.x + Math.sin(w.a) * w.len;
    p.y = w.b.y + Math.cos(w.a) * w.len + 30;
    if (dir) p.face = dir;
    p.form = 'swing';
    p.ground = false;
    if (pressed.jump) {
      p.vx = Math.cos(w.a) * w.va * w.len + p.face * 160;
      p.vy = Math.min(-Math.sin(w.a) * w.va * w.len, -520);
      p.swing = null;
      p.jumping = false;
    }
    return;
  }

  // 連按兩下方向鍵 → 變車
  for (const [k, d] of [['left', -1], ['right', 1]]) {
    if (!pressed[k]) continue;
    if (p.tap.dir === d && S.t - p.tap.time < 0.3) p.car = true;
    p.tap = { dir: d, time: S.t };
  }
  if (keys.dash && dir) p.car = true;
  if (!dir || (p.car && dir !== p.face)) p.car = false;
  if (p.car && !S.wasCar) sfx('car');
  S.wasCar = p.car;
  if (p.car && p.ground && Math.random() < dt * 35) FX.dust(p.x, p.y, dir);
  if (dir) p.face = dir;

  const duck = p.ground && keys.down && !dir;
  const speed = duck ? 0 : p.car ? CAR : WALK;
  // 被打飛的瞬間不能操作
  if (p.hurt < 1.2) p.vx += (dir * speed - p.vx) * Math.min(1, dt * (standingOn(p, LEVEL.ice) ? 1.8 : p.ground ? 14 : 8));

  if (pressed.jump && p.ground) {
    sfx('jump');
    p.rider = null; p.vy = -JUMP; p.jumping = true; p.ground = false; }
  if (!keys.jump && p.jumping && p.vy < -250) p.vy = -250; // 短按跳比較低
  if (pressed.down && !p.ground) { p.weight = true; p.car = false; p.vx *= 0.3; }

  p.vy += GRAVITY * dt;
  p.chute = !p.ground && keys.jump && p.vy > 0 && !p.weight;
  if (p.chute) p.vy = Math.min(p.vy, CHUTE_FALL);
  if (p.weight) p.vy = WEIGHT_FALL;
  p.vy = Math.min(p.vy, WEIGHT_FALL);

  // 上升氣流：開降落傘就會往上飄
  const windy = (LEVEL.winds || []).some(w => p.x > w.x && p.x < w.x + w.w && p.y > w.y && p.y <= w.y + w.h);
  if (windy && keys.jump && !p.weight) {
    p.chute = true;
    p.jumping = false;
    p.rider = null;
    p.vy = Math.max(-260, Math.min(p.vy, CHUTE_FALL) - 2600 * dt);
  }

  const belt = standingOn(p, LEVEL.belts);
  if (belt) p.x += belt.speed * dt;
  movePlayer(dt);
  if (p.ground) { p.weight = false; p.jumping = false; }

  p.form = p.weight ? 'weight' : p.car ? 'car' : p.chute ? 'parachute'
    : !p.ground ? 'jump' : duck ? 'duck' : Math.abs(p.vx) > 30 ? 'run' : 'stand';
}

function update(dt) {
  if (pressed.restart) reset();
  updateFx(dt);
  if (S.done) { if (pressed.next) loadLevel(levelIndex + 1); return; }
  S.t += dt;
  const p = S.p;
  updatePlayer(dt);

  // 掉下去：拉回上一個地面
  if (p.y > (LEVEL.killY || 640) || p.y > p.safe.y + 700) {
    Object.assign(p, p.safe, { vx: 0, vy: 0, swing: null, rider: null, weight: false, car: false, hurt: 0 });
    S.count = Math.max(0, S.count - 5);
    p.hurt = 1;
  }

  const body = box(p, p.car ? 52 : p.w, p.h);

  for (const e of S.enemies) {
    if (!e.alive) continue;
    ENEMY_TYPES[LEVEL.theme].move(e, dt, S.t, p);
    if (!overlap(body, box(e, 26, 28))) continue;
    if (p.car || p.weight) {
      e.alive = false; S.count += 3;
      const side = p.car ? p.face : Math.sign(e.x - p.x) || 1;
      FX.impact(e.x, e.y - 20, p.car ? '撞飛！' : '砸中！');
      FX.knockout(e, side);
    }
    else hurt(e.x);
  }

  for (const s of S.shots) {
    s.x += s.vx * dt;
    s.life -= dt;
    const r = { x: s.x - 13, y: s.y - 13, w: 26, h: 26 };
    for (const e of S.enemies)
      if (e.alive && overlap(r, box(e, 30, 32))) {
        e.alive = false; S.count += 3;
        FX.impact(e.x, e.y - 20);
        FX.knockout(e, Math.sign(s.vx));
      }
    for (const w of walls())
      if (s.life > 0 && overlap(r, w)) {
        if (w.by === 'ball') { w.alive = false; FX.cageBreak(w.x + w.w / 2, w.y + w.h / 2); }
        else FX.impact(s.x + Math.sign(s.vx) * 10, s.y, '咚！');
        s.life = 0;
      }
  }
  if (S.boss) (S.boss.purple ? updateBoss2 : updateBoss)(dt, p, body);
  S.shots = S.shots.filter(s => s.life > 0);

  for (const b of S.beads)
    if (b.alive && overlap(body, { x: b.x - 9, y: b.y - 9, w: 18, h: 18 })) { b.alive = false; S.count++; sfx('bead'); }

  for (const b of S.loose) {
    b.life -= dt;
    b.vy += 1200 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    for (const [x, y, w, h] of LEVEL.solids)
      if (h < 200 || y > 0)
        if (b.vy > 0 && b.x > x && b.x < x + w && b.y > y - 7 && b.y < y + 20) {
          b.y = y - 7; b.vy *= -0.6; b.vx *= 0.8;
        }
    if (b.life < 3.5 && overlap(body, { x: b.x - 9, y: b.y - 9, w: 18, h: 18 })) { b.life = 0; S.count++; sfx('bead'); }
  }
  S.loose = S.loose.filter(b => b.life > 0);

  for (const t of S.treasures)
    if (t.alive && overlap(body, { x: t.x - 14, y: t.y - 14, w: 28, h: 28 })) { t.alive = false; S.got++; FX.chestBurst(t.x, t.y); }

  if (p.x >= LEVEL.goal.x && Math.abs(p.y - LEVEL.goal.y) < 150) { S.done = true; sfx('win'); }

  const target = Math.max(0, Math.min(LEVEL.width - canvas.width, p.x - canvas.width * 0.42));
  S.camX += (target - S.camX) * Math.min(1, dt * 8);
  const targetY = Math.max(LEVEL.top || 0, Math.min(LEVEL.bottom || 0, p.y - 340));
  S.camY += (targetY - S.camY) * Math.min(1, dt * 6);
}

// ===== 繪圖 =====
function at(x, y, fn) { ctx.save(); ctx.translate(x, y); fn(); ctx.restore(); }

function text(str, x, y, size = 16, align = 'center') {
  ctx.fillStyle = '#4a3b32';
  ctx.font = `bold ${size}px "Microsoft JhengHei", sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

// 寶物：發光的小寶箱，上面露出寶石和金幣，旁邊有閃光
function drawTreasure(t) {
  at(t.x, t.y + Math.sin(S.t * 3 + t.x) * 3, () => {
    ctx.scale(1.25, 1.25);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    glow.addColorStop(0, 'rgba(255,244,150,.95)');
    glow.addColorStop(1, 'rgba(255,220,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-34, -34, 68, 68);
    // 打開的箱蓋
    shape(ctx, '#a8581f', () => ctx.roundRect(-17, -18, 34, 13, [11, 11, 0, 0]));
    // 金幣與寶石
    for (const x of [-10, 9]) oval(ctx, x, -3, 6, 6, '#ffd43b');
    poly(ctx, [[-7, -9], [-3, -14], [5, -14], [9, -9], [1, 1]], '#ff4d6d');
    poly(ctx, [[-3, -14], [1, -9], [-7, -9]], '#ffc2d1', null);
    // 箱身與金邊
    shape(ctx, '#c9702b', () => ctx.roundRect(-18, -3, 36, 19, [2, 2, 5, 5]));
    shape(ctx, '#ffd43b', () => ctx.rect(-18, -3, 36, 5));
    for (const x of [-13, 9]) shape(ctx, '#ffd43b', () => ctx.rect(x, 2, 4, 14), INK, 1.5);
    shape(ctx, '#fff3bf', () => ctx.roundRect(-4, 1, 8, 9, 2), INK, 1.5);
    // 閃光星星
    [[-23, -15], [22, -19], [24, 9]].forEach(([x, y], i) => {
      const r = 7 * Math.max(0, Math.sin(S.t * 4 + i * 2.1));
      poly(ctx, [[x, y - r], [x + r / 4, y - r / 4], [x + r, y], [x + r / 4, y + r / 4],
        [x, y + r], [x - r / 4, y + r / 4], [x - r, y], [x - r / 4, y - r / 4]], '#fff', '#f08c00');
    });
  });
}

// 關住寶物的半透明牢籠：用毛線球打破
function drawCage(b) {
  shape(ctx, 'rgba(120,190,255,.38)', () => ctx.roundRect(b.x, b.y, b.w, b.h, 8), '#2b6c9e', 3);
  // 欄杆
  for (let x = b.x + b.w / 4; x < b.x + b.w - 4; x += b.w / 4)
    curve(ctx, [x, b.y + 2], [x, b.y + b.h / 2], [x, b.y + b.h - 2], 'rgba(43,108,158,.6)', 3);
  // 玻璃反光
  curve(ctx, [b.x + 7, b.y + b.h * 0.55], [b.x + 8, b.y + 8], [b.x + b.w * 0.5, b.y + 6], 'rgba(255,255,255,.85)', 4);
  // 鎖頭與提示
  const cx = b.x + b.w / 2, by = b.y + b.h;
  shape(ctx, null, () => ctx.arc(cx, by - 5, 6, Math.PI, 0), INK, 3);
  shape(ctx, '#ffd43b', () => ctx.roundRect(cx - 9, by - 5, 18, 14, 3));
  oval(ctx, cx, by + 2, 2, 2, INK, null);
  text('丟球打破', cx, b.y - 6, 14);
}

// 終點：金色拱門。判定位置在拱門正中央 (LEVEL.goal)
function drawGoal() {
  const { x, y } = LEVEL.goal;
  const R = 70, top = y - 105;          // 拱圈半徑、圓心高度
  // 門內的光
  const glow = ctx.createRadialGradient(x, y - 70, 5, x, y - 70, 120);
  glow.addColorStop(0, `rgba(255,250,200,${0.85 + Math.sin(S.t * 3) * 0.1})`);
  glow.addColorStop(1, 'rgba(255,215,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 120, y - 190, 240, 190);

  const arch = () => {
    ctx.beginPath(); ctx.moveTo(x - R, y); ctx.lineTo(x - R, top);
    ctx.arc(x, top, R, Math.PI, 0); ctx.lineTo(x + R, y);
  };
  ctx.lineCap = 'butt';
  for (const [color, width] of [['#8a5200', 28], ['#f5b301', 22], ['#ffd94a', 13], ['#fff6c2', 3]]) {
    arch(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  // 柱頭與底座
  for (const side of [-R, R]) {
    for (const [by, w, h] of [[top - 6, 36, 12], [y - 16, 40, 16]])
      shape(ctx, '#f5b301', () => ctx.roundRect(x + side - w / 2, by, w, h, 4), '#8a5200', 3);
  }
  // 拱圈上的寶石
  for (let i = 1; i < 6; i++) {
    const a = Math.PI + i * Math.PI / 6;
    oval(ctx, x + Math.cos(a) * R, top + Math.sin(a) * R, 5, 5, i === 3 ? '#ff4d6d' : '#74c0fc', '#8a5200');
  }
  // 頂端星星
  const star = (sx, sy, r, inner, fill = '#ffe066', edge = '#8a5200') => poly(ctx, Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * inner : r;
    return [sx + Math.cos(a) * d, sy + Math.sin(a) * d];
  }), fill, edge);
  star(x, top - R - 20, 22, 0.48);
  // 飄升的閃光
  for (let i = 0; i < 10; i++) {
    const k = (S.t * 0.4 + rnd(i)) % 1;
    star(x - 55 + rnd(i + 30) * 110, y - 10 - k * 140, 7 * Math.sin(k * Math.PI), 0.3, '#fff', null);
  }
  text('終點', x, top - R - 52, 20);
}

function draw() {
  const p = S.p;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const T = THEMES[LEVEL.theme];
  T.background(ctx, S.camX, S.t);
  ctx.save();
  ctx.translate(-Math.round(S.camX) + Math.sin(S.t * 90) * S.shake * 0.6, -Math.round(S.camY) + Math.cos(S.t * 70) * S.shake * 0.6);

  for (const s of LEVEL.signs) {
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.8;
    ctx.fillRect(s.x - 105, s.y ?? 150, 210, 30); ctx.globalAlpha = 1;
    text(s.text, s.x, (s.y ?? 150) + 21, 15);
  }

  drawProps(ctx, T, LEVEL.solids);
  for (const [x, y, w, h] of LEVEL.solids) TILES.ground(ctx, T, x, y, w, h);
  for (const [x, y, w] of LEVEL.platforms) TILES[T.platform](ctx, T, x, y, w);
  const label = { weight: '↓', car: '車', ball: '球' };
  for (const b of S.blocks) if (b.alive && b.by !== 'ball') {
    TILES.block(ctx, T, b);
    text(label[b.by], b.x + b.w / 2, b.y + b.h / 2 + 6);
  }
  for (const d of S.doors) if (!d.open) TILES.wall(ctx, T, d);
  for (const m of LEVEL.movers || []) {
    const a = moverAt(m, S.t);
    TILES[T.platform](ctx, T, a.x, a.y, a.w);
    text(m.dy ? '↕' : '↔', a.x + a.w / 2, a.y + 15, 16);
  }
  drawMechanics(ctx);
  for (const s of LEVEL.springs || []) TILES.spring(ctx, s);
  for (const w of LEVEL.winds || []) TILES.wind(ctx, w, S.t);
  for (const t of S.tabs) if (!t.pulled) {
    ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 4;
    line(ctx, [[t.x + 10, t.y], [LEVEL.doors[t.opens].x, t.y]]);
    circle(ctx, t.x, t.y, 11);
  }

  ctx.lineWidth = 4;
  for (const b of LEVEL.buttons) {
    ctx.strokeStyle = '#862e9c';
    circle(ctx, b.x, b.y, 16); circle(ctx, b.x - 5, b.y, 2); circle(ctx, b.x + 5, b.y, 2);
  }

  const bead = b => oval(ctx, b.x, b.y, 7, 7, '#ffd43b', '#a85d00');
  for (const b of S.beads) if (b.alive) bead(b);
  for (const b of S.loose) if (b.life > 1 || Math.floor(b.life * 12) % 2) bead(b);

  for (const t of S.treasures) if (t.alive) drawTreasure(t);
  for (const b of S.blocks) if (b.alive && b.by === 'ball') drawCage(b);

  drawGoal();

  for (const e of S.enemies) if (e.alive) {
    const type = ENEMY_TYPES[LEVEL.theme];
    at(e.x, e.y, () => { if (type.spin) { ctx.translate(0, -type.h / 2); ctx.rotate(S.t * type.spin * e.dir); ctx.translate(0, type.h / 2); } SKIN.enemy(ctx, S.t, e.dir, type.img, type.h); });
    if (e.angry) text('!', e.x, e.y - type.h - 4, 24);
  }
  if (S.boss) (S.boss.purple ? drawBoss2 : drawBoss)();
  for (const s of S.shots) at(s.x, s.y, () => SKIN.ball(ctx));

  // 毛線
  ctx.strokeStyle = '#d6336c'; ctx.lineWidth = 3;
  if (p.swing) line(ctx, [[p.x, p.y - 60], [p.swing.b.x, p.swing.b.y]]);
  if (p.whip > 0) {
    const len = WHIP_REACH * Math.sin((1 - p.whip / 0.18) * Math.PI);
    line(ctx, [[p.x, p.y - 20], [p.x + p.face * len, p.y - 22]]);
    circle(ctx, p.x + p.face * len, p.y - 22, 5);
  }
  if (p.hurt === 0 || Math.floor(p.hurt * 12) % 2 === 0)
    at(p.x, p.y, () => SKIN.player(ctx, S.done ? 'win' : p.hurt > 1 ? 'hurt' : p.form, S.t, p.face));
  if (p.ball) at(p.x, p.y - 96, () => SKIN.ball(ctx));
  drawFx(ctx);
  ctx.restore();

  if (LEVEL.dark) drawDarkness(ctx);
  ctx.fillStyle = 'rgba(255,250,235,0.85)';
  ctx.fillRect(10, 8, 190, 64);
  ctx.fillRect(340, 8, 280, 34);
  ctx.fillRect(700, 8, 250, 36);
  text(`${levelIndex + 1}. ${LEVEL.title || T.name}`, 480, 32, 20);
  text(`珠子 ${S.count}`, 20, 34, 22, 'left');
  text(`寶物 ${S.got} / ${S.treasures.length}`, 20, 62, 18, 'left');
  const m = LEVEL.medals;
  const next = S.count < m.bronze ? `銅牌 ${m.bronze}` : S.count < m.silver ? `銀牌 ${m.silver}`
    : S.count < m.gold ? `金牌 ${m.gold}` : '已達金牌';
  text(`下一目標：${next}`, 940, 34, 18, 'right');

  if (S.done) {
    ctx.fillStyle = 'rgba(253,246,227,0.92)';
    ctx.fillRect(230, 140, 500, 240);
    const medal = S.count >= m.gold ? '金牌' : S.count >= m.silver ? '銀牌' : S.count >= m.bronze ? '銅牌' : '無';
    text(LEVEL.boss ? (levelIndex === LEVELS.length - 1 ? '擊敗魔王！全破！' : '擊敗魔王！') : `第 ${levelIndex + 1} 關 過關！`, 480, 200, 34);
    text(`珠子 ${S.count}　獎牌：${medal}`, 480, 255, 24);
    text(`寶物 ${S.got} / ${S.treasures.length}　時間 ${S.t.toFixed(1)} 秒`, 480, 295, 20);
    text(levelIndex < LEVELS.length - 1 ? 'Enter 下一關　R 再玩一次　Esc 選關' : '全部完成！Enter 回第一關　Esc 選關', 480, 345, 18);
  }
}

function step(dt) {
  update(dt);
  if (S.done && !S.saved) { S.saved = true; recordClear(); }
  for (const k in pressed) delete pressed[k];
}

const startLevel = Number(new URLSearchParams(location.search).get('level'));
loadLevel((startLevel || 1) - 1);
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  if (MENU.open) {
    acc = 0;
    for (const k in pressed) delete pressed[k];
    drawMenu();
  } else {
    while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; }
    draw();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
