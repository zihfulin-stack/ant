// 第 7~11 關與第 12 關魔王。新機關：
// belts 輸送帶、ice 冰面、crumbles 會崩落的踏板、dark 黑暗視野

Object.assign(CHUNK, {
  // --- 野餐：蛋糕塔 ---
  cake(L, x, y) {
    ground(L, x, y, 1000);
    [[220, 90], [350, 180], [480, 270], [610, 150]].forEach(([dx, h]) => {
      L.solids.push([x + dx, y - h, 130, h]);
      beads(L, x + dx + 18, y - h - 30, 4);
    });
    L.treasures.push({ x: x + 545, y: y - 340 });
    L.enemies.push(foe(x + 120, x + 60, x + 190, y), foe(x + 850, x + 780, x + 960, y));
    return 1000;
  },
  // --- 野餐：果凍跳台 ---
  jelly(L, x, y) {
    ground(L, x, y, 220);
    [0, 1, 2].forEach(i => {
      L.springs.push({ x: x + 330 + i * 280, y: y + 10 - (i % 2) * 60, w: 110 });
      beads(L, x + 350 + i * 280, y - 230 - (i % 2) * 40, 3, 30);
    });
    ground(L, x + 1160, y, 240);
    return 1400;
  },
  // --- 廚房：順向與逆向輸送帶 ---
  belt(L, x, y) {
    ground(L, x, y, 200);
    for (const [dx, speed] of [[200, -130], [630, 150]]) {
      ground(L, x + dx, y, 300);
      L.belts.push({ x: x + dx, y, w: 300, speed });
      beads(L, x + dx + 40, y - 30, 8);
    }
    ground(L, x + 1070, y, 230);
    L.enemies.push(foe(x + 1180, x + 1100, x + 1270, y));
    return 1300;
  },
  // --- 廚房：輸送帶爬櫥櫃 ---
  beltStairs(L, x, y) {
    ground(L, x, y, 1100);
    [[200, 90], [450, 180], [700, 100]].forEach(([dx, h], i) => {
      L.solids.push([x + dx, y - h, 200, 30]);
      L.belts.push({ x: x + dx, y: y - h, w: 200, speed: i % 2 ? 120 : -100 });
      beads(L, x + dx + 30, y - h - 30, 5);
    });
    L.treasures.push({ x: x + 550, y: y - 260 });
    L.enemies.push(foe(x + 500, x + 280, x + 800, y), foe(x + 960, x + 910, x + 1060, y));
    return 1100;
  },
  // --- 沙丘：連續崩落踏板 ---
  crumble(L, x, y) {
    ground(L, x, y, 200);
    for (let i = 0; i < 5; i++) {
      L.crumbles.push({ x: x + 280 + i * 200, y: y - (i % 2) * 50, w: 120 });
      beads(L, x + 310 + i * 200, y - 40 - (i % 2) * 50, 3);
    }
    ground(L, x + 1270, y, 230);
    return 1500;
  },
  // --- 沙丘：踩崩落石往上拿寶物 ---
  crumbleUp(L, x, y) {
    ground(L, x, y, 1000);
    [[180, 90], [370, 180], [560, 270]].forEach(([dx, h]) => L.crumbles.push({ x: x + dx, y: y - h, w: 140 }));
    L.treasures.push({ x: x + 630, y: y - 320 });
    beads(L, x + 200, y - 30, 14);
    L.enemies.push(foe(x + 500, x + 200, x + 560, y), foe(x + 800, x + 700, x + 960, y));
    return 1000;
  },
  // --- 雪地：冰面滑道 ---
  slide(L, x, y) {
    ground(L, x, y, 1100);
    L.ice.push({ x: x + 100, y, w: 900 });
    for (const dx of [330, 700]) L.platforms.push([x + dx, y - 110, 150]);
    beads(L, x + 150, y - 30, 24); beads(L, x + 340, y - 140, 4); beads(L, x + 710, y - 140, 4);
    L.enemies.push(foe(x + 500, x + 300, x + 620, y), foe(x + 850, x + 720, x + 980, y));
    return 1100;
  },
  // --- 雪地：冰上跳坑 ---
  iceGaps(L, x, y) {
    ground(L, x, y, 260);
    for (const dx of [380, 770]) {
      ground(L, x + dx, y, 270);
      L.ice.push({ x: x + dx, y, w: 270 });
      beads(L, x + dx + 60, y - 30, 5);
    }
    ground(L, x + 1160, y, 240);
    beads(L, x + 265, y - 80, 4, 50);
    return 1400;
  },
});

// 依路段清單蓋出一關
function buildWorld(theme, names, extra = {}) {
  const L = {
    theme, solids: [], platforms: [], blocks: [], tabs: [], doors: [], buttons: [], enemies: [], beads: [],
    treasures: [], signs: [], springs: [], movers: [], winds: [], belts: [], ice: [], crumbles: [],
    marks: [], start: { x: 80, y: 460 }, top: 0, bottom: 0, ...extra,
  };
  ground(L, 0, 460, 600);
  beads(L, 200, 430, 8);
  let x = 600;
  L.marks.push({ x: 500, y: 460 });
  for (const name of names) {
    x += CHUNK[name](L, x, 460);
    L.marks.push({ x: x - 100, y: 460, name });
  }
  ground(L, x, 460, 600);
  L.goal = { x: x + 350, y: 460 };
  L.width = x + 600;
  L.solids.push([-40, -600, 40, 1400], [L.width, -600, 40, 1400]);
  const n = L.beads.length;
  L.medals = { bronze: Math.round(n * 0.4), silver: Math.round(n * 0.65), gold: Math.round(n * 0.9) };
  return L;
}

LEVELS.push(
  buildWorld('picnic', ['jelly', 'cake', 'pits', 'jelly', 'chest', 'cake', 'swing', 'jelly', 'dash', 'cake'],
    { signs: [{ x: 420, text: '踩果凍彈高高' }] }),
  buildWorld('kitchen', ['belt', 'gate', 'beltStairs', 'belt', 'dash', 'beltStairs', 'chest', 'belt', 'hole', 'beltStairs'],
    { signs: [{ x: 420, text: '輸送帶會推著你走' }] }),
  buildWorld('sand', ['crumble', 'mounds', 'crumbleUp', 'updraft', 'crumble', 'hole', 'crumbleUp', 'crumble', 'chest'],
    { signs: [{ x: 420, text: '裂開的石板踩了會掉' }] }),
  buildWorld('night', ['steps', 'lift', 'gate', 'springs', 'mounds', 'ferry', 'hole', 'swing', 'highway', 'chest'],
    { dark: true, signs: [{ x: 420, text: '黑暗中只看得到身邊' }] }),
  buildWorld('snow', ['slide', 'iceGaps', 'dash', 'slide', 'chest', 'iceGaps', 'swing', 'hole', 'slide', 'crumbleUp', 'iceGaps'],
    { signs: [{ x: 420, text: '冰面很滑，提早煞車' }] }),
  {
    theme: 'night', title: '魔王：紫晶女王', boss: 'purple', width: 960,
    start: { x: 120, y: 460 }, goal: { x: 99999, y: 460 },
    solids: [[-40, -600, 40, 1400], [960, -600, 40, 1400], [0, 460, 960, 100]],
    platforms: [[90, 345, 180], [390, 270, 180], [690, 345, 180]],
    blocks: [], tabs: [], doors: [], buttons: [], enemies: [], beads: [], treasures: [],
    springs: [], movers: [], winds: [],
    signs: [{ x: 480, y: 90, text: '等她落地喘氣時反擊' }],
    medals: { bronze: 10, silver: 25, gold: 40 },
  },
);

// ===== 新機關 =====
const onTop = (p, s) => p.x + p.w / 2 > s.x && p.x - p.w / 2 < s.x + s.w;
const standingOn = (p, list) => p.ground && (list || []).find(s => Math.abs(p.y - s.y) < 1 && onTop(p, s));

// 崩落踏板：踩上 0.6 秒後掉落，2.5 秒後長回來
function updateCrumbles(dt, p, prevY) {
  (LEVEL.crumbles || []).forEach((c, i) => {
    const st = S.crumbles[i] || (S.crumbles[i] = { time: 0, gone: 0 });
    if (st.gone > 0) {
      st.gone -= dt;
      if (st.gone <= 0) st.time = 0;
      return;
    }
    if (p.vy >= 0 && onTop(p, c) && prevY <= c.y + 0.5 && p.y >= c.y) {
      p.y = c.y; p.vy = 0; p.ground = true;
      st.time = Math.max(st.time, dt);
    }
    if (st.time > 0) {
      st.time += dt;
      if (st.time > 0.6) { st.gone = 2.5; sfx('bump'); spray('shard', c.x + c.w / 2, c.y + 8, 8, 160, ['#e3a857', '#a86f2c'], 10, { g: 900 }); }
    }
  });
}

function drawMechanics(c) {
  for (const b of LEVEL.belts || []) {
    shape(c, '#343a40', () => c.roundRect(b.x, b.y, b.w, 16, 8));
    const off = ((S.t * b.speed) % 34 + 34) % 34, d = Math.sign(b.speed) * 6;
    for (let px = b.x + 8 + off; px < b.x + b.w - 14; px += 34) curve(c, [px, b.y + 3], [px + d * 2, b.y + 8], [px, b.y + 13], '#ffd43b', 3);
  }
  for (const s of LEVEL.ice || []) {
    shape(c, 'rgba(165,216,255,.85)', () => c.roundRect(s.x, s.y - 1, s.w, 13, 5), '#4dabf7', 2);
    for (let px = s.x + 20; px < s.x + s.w - 30; px += 90) curve(c, [px, s.y + 8], [px + 10, s.y + 5], [px + 24, s.y + 3], '#fff', 3);
  }
  (LEVEL.crumbles || []).forEach((k, i) => {
    const st = S.crumbles[i];
    if (st && st.gone > 0) return;
    const shake = st && st.time > 0 ? Math.sin(S.t * 70) * 3 : 0;
    TILES.sandstone(c, null, k.x + shake, k.y, k.w);
  });
}

// 黑暗視野：以玩家為中心的光圈
function drawDarkness(c) {
  const x = S.p.x - S.camX, y = S.p.y - 40 - S.camY;
  const g = c.createRadialGradient(x, y, 110, x, y, 380);
  g.addColorStop(0, 'rgba(5,8,25,0)');
  g.addColorStop(1, 'rgba(5,8,25,.88)');
  c.fillStyle = g;
  c.fillRect(0, 0, 960, 540);
}
