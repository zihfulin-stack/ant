// 特效。S.fx 是粒子清單，S.shake 是畫面震動剩餘強度。只有外觀，不影響判定。

const rand = (a, b) => a + Math.random() * (b - a);

// 往四面八方噴出粒子
function spray(kind, x, y, n, speed, colors, size, extra = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(-0.3, 0.3), v = rand(speed * 0.4, speed);
    S.fx.push({
      kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, t: 0, life: rand(0.4, 0.8),
      rot: rand(0, 6), spin: rand(-12, 12), size: rand(size * 0.6, size), color: colors[i % colors.length], ...extra,
    });
  }
}
const one = (kind, x, y, life, o = {}) => S.fx.push({ kind, x, y, vx: 0, vy: 0, g: 0, t: 0, rot: 0, spin: 0, life, ...o });

const FX = {
  // 牢籠被打破：閃光、衝擊圈、玻璃碎片、金幣噴發
  cageBreak(x, y) {
    sfx('glass');
    one('flash', x, y, 0.25, { size: 90 });
    one('ring', x, y, 0.45, { size: 120, color: '#ffffff' });
    spray('shard', x, y, 18, 420, ['#a5d8ff', '#d0ebff', '#4dabf7'], 16, { g: 900 });
    spray('coin', x, y, 10, 300, ['#ffd43b'], 8, { g: 900 });
    spray('star', x, y, 8, 260, ['#fff3bf', '#ffd43b'], 11);
    one('word', x, y - 40, 0.8, { text: '啪啷！', vy: -40 });
    S.shake = 10;
  },
  // 拿到寶箱：木片、寶石、金幣一起炸開
  chestBurst(x, y) {
    sfx('chest');
    one('flash', x, y, 0.3, { size: 70 });
    one('ring', x, y, 0.5, { size: 100, color: '#ffd43b' });
    spray('shard', x, y, 8, 300, ['#c9702b', '#a8581f'], 14, { g: 900 });
    spray('coin', x, y, 14, 380, ['#ffd43b', '#fab005'], 8, { g: 900 });
    spray('shard', x, y, 5, 300, ['#ff4d6d', '#ff8fa3'], 10, { g: 700 });
    spray('star', x, y, 12, 220, ['#ffffff', '#ffe066'], 12);
    one('word', x, y - 40, 1, { text: '寶物 GET！', vy: -50 });
    S.shake = 6;
  },
  // 毛線球撞到東西
  impact(x, y, word = '砰！', sound = 'impact') {
    sfx(sound);
    one('boom', x, y, 0.22, { size: 38 });
    one('ring', x, y, 0.3, { size: 60, color: '#ffffff' });
    spray('star', x, y, 7, 300, ['#ffe066', '#ffffff'], 10);
    spray('dot', x, y, 10, 260, ['#ff922b', '#ffd8a8'], 6, { g: 600 });
    one('word', x, y - 34, 0.5, { text: word, vy: -50 });
    S.shake = Math.max(S.shake, 7);
  },
  // 開車撞破牆：整面碎塊往前飛
  carCrash(b, dir) {
    sfx('crash');
    const x = b.x + b.w / 2, y = b.y + b.h / 2, color = THEMES[LEVEL.theme].crate.car;
    one('flash', x, y, 0.2, { size: 70 });
    one('boom', x, y, 0.28, { size: 60 });
    one('ring', x, y, 0.4, { size: 110, color: '#ffffff' });
    for (let i = 0; i < 18; i++)
      S.fx.push({ kind: 'shard', x: x + rand(-b.w / 2, b.w / 2), y: b.y + rand(0, b.h), vx: dir * rand(120, 520), vy: rand(-480, 60),
        g: 1100, t: 0, life: rand(0.6, 1), rot: rand(0, 6), spin: rand(-15, 15), size: rand(8, 20), color });
    spray('dot', x, y, 14, 260, ['#d9c3a0', '#f1e3c6'], 14);
    one('word', x, y - 60, 0.8, { text: '轟！', vy: -40 });
    S.shake = 14;
  },
  // 開車撞上撞不破的東西
  carBump(x, y) {
    this.impact(x, y, '叩！', 'bump');
    spray('dot', x, y + 14, 8, 160, ['#d9c3a0'], 12);
  },
  // 開車時輪胎揚起的塵土
  dust(x, y, dir) {
    S.fx.push({ kind: 'dot', x: x - dir * 30, y: y - 6, vx: -dir * rand(40, 130), vy: rand(-80, -10),
      g: 0, t: 0, life: rand(0.25, 0.45), rot: 0, spin: 0, size: rand(7, 15), color: '#e8d8b8' });
  },
  // 敵人死亡：暈眩圖彈飛 → 落地換成倒地圖 → 慢慢淡出
  knockout(e, dir) {
    const type = ENEMY_TYPES[LEVEL.theme];
    one('body', e.x, e.y - 20, 1.4, {
      img: 'orange_dizzy', size: 50, vx: dir * 150, vy: -330, g: 1300, spin: dir * 7,
      floor: e.base > 500 ? null : e.base,          // 水裡的敵人沒有地面可躺
      corpse: 'orange_dead', corpseSize: 36, fadeFrom: 0.2,
    });
  },
  // 魔王倒下：原地傾倒、下沉、淡出
  bossDeath(b) {
    one('body', b.x, b.y - 90, 2.5, { filter: b.purple ? PURPLE : 'none', img: 'orange_boss', size: 180, vy: 25, spin: 0.35, fadeFrom: 0.2 });
    spray('star', b.x, b.y - 90, 20, 360, ['#ffe066', '#ffffff'], 16);
    S.shake = 14;
  },
};

function updateFx(dt) {
  S.shake = Math.max(0, S.shake - dt * 30);
  for (const f of S.fx) {
    f.t += dt;
    f.vy += f.g * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.rot += f.spin * dt;
    if (f.corpse && f.floor != null && f.vy > 0 && f.y >= f.floor - 20) {   // 落地
      Object.assign(f, {
        img: f.corpse, size: f.corpseSize, y: f.floor - f.corpseSize / 2, floor: null, corpse: null,
        vx: 0, vy: 0, g: 0, spin: 0, rot: 0, t: 0, life: 1.8, fadeFrom: 0.25,
      });
    }
  }
  S.fx = S.fx.filter(f => f.t < f.life);
}

function burstShape(c, r, inner, points) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = i * Math.PI / points, d = i % 2 ? r * inner : r;
    c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  c.closePath();
}

function drawFx(c) {
  for (const f of S.fx) {
    const k = f.t / f.life;             // 0 → 1
    c.save();
    c.translate(f.x, f.y);
    c.globalAlpha = Math.min(1, (1 - k) * 2);
    if (f.kind === 'flash') {
      c.fillStyle = '#fffbe0';
      c.beginPath(); c.arc(0, 0, f.size * (0.4 + k), 0, Math.PI * 2); c.fill();
    } else if (f.kind === 'ring') {
      c.strokeStyle = f.color; c.lineWidth = 8 * (1 - k) + 1;
      c.beginPath(); c.arc(0, 0, f.size * Math.sqrt(k), 0, Math.PI * 2); c.stroke();
    } else if (f.kind === 'word') {
      c.font = 'bold 24px "Microsoft JhengHei", sans-serif'; c.textAlign = 'center';
      c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(f.text, 0, 0);
      c.fillStyle = '#d9480f'; c.fillText(f.text, 0, 0);
    } else if (f.kind === 'body') {
      // 前段完整顯示，之後線性淡出
      c.globalAlpha = Math.min(1, (1 - k) / (1 - f.fadeFrom));
      c.filter = f.filter || 'none';
      c.rotate(f.rot); sprite(c, f.img, f.size, f.size / 2);
    } else {
      c.rotate(f.rot);
      c.fillStyle = f.color || '#ffd43b'; c.strokeStyle = '#8a4b00'; c.lineWidth = 1.5;
      if (f.kind === 'boom') { c.fillStyle = '#ffd43b'; burstShape(c, f.size * (0.6 + k * 0.7), 0.5, 9); }
      else if (f.kind === 'star') burstShape(c, f.size, 0.45, 5);
      else if (f.kind === 'shard') {
        c.beginPath(); c.moveTo(0, -f.size); c.lineTo(f.size * 0.7, f.size * 0.5); c.lineTo(-f.size * 0.5, f.size * 0.3); c.closePath();
      } else if (f.kind === 'coin') {
        c.beginPath(); c.ellipse(0, 0, f.size * Math.max(0.25, Math.abs(Math.cos(f.t * 12))), f.size, 0, 0, Math.PI * 2);
      } else { c.beginPath(); c.arc(0, 0, f.size / 2, 0, Math.PI * 2); }
      c.fill(); c.stroke();
    }
    c.restore();
  }
}
