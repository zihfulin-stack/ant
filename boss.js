// 第 6 關：橘色大魔王。用毛線球丟中牠，或跳起用重錘砸牠。

const BOSS_HP = 8;

LEVELS.push({
  theme: 'meadow', title: '魔王：橘色大王', boss: true, width: 960,
  start: { x: 120, y: 460 }, goal: { x: 99999, y: 460 },
  solids: [[-40, -600, 40, 1400], [960, -600, 40, 1400], [0, 460, 960, 100]],
  platforms: [[100, 340, 170], [690, 340, 170]],
  blocks: [], tabs: [], doors: [], buttons: [], enemies: [], beads: [], treasures: [],
  springs: [], movers: [], winds: [],
  signs: [{ x: 480, y: 90, text: '抓小兵丟魔王，或用重錘砸牠' }],
  medals: { bronze: 10, silver: 20, gold: 30 },
});

function newBoss() {
  return { x: 760, y: 460, vx: 0, vy: 0, dir: -1, hp: BOSS_HP, max: BOSS_HP, state: 'wait', timer: 2, safe: 0, waves: [], spawn: 1, turn: 0 };
}

const bossBox = b => ({ x: b.x - 52, y: b.y - 150, w: 104, h: 150 });

function hitBoss() {
  const b = S.boss;
  if (b.safe > 0 || b.hp <= 0) return;
  b.hp--;
  b.safe = 1.2;
  S.count += 5;
  if (b.hp <= 0) { S.done = true; sfx('win'); FX.bossDeath(b); b.waves = []; S.enemies = []; }
}

function updateBoss(dt, p, body) {
  const b = S.boss;
  const rage = b.hp <= BOSS_HP / 2 ? 1.4 : 1;   // 血量過半後變快
  b.safe = Math.max(0, b.safe - dt);
  b.timer -= dt;

  if (b.state === 'wait') {
    b.dir = p.x < b.x ? -1 : 1;
    b.x += b.dir * 55 * rage * dt;
    if (b.timer <= 0) {                          // 輪流使用衝撞和跳壓
      b.turn++;
      b.state = b.turn % 2 ? 'warnCharge' : 'warnJump';
      b.timer = 0.7 / rage;
    }
  } else if (b.state === 'warnCharge' && b.timer <= 0) {
    b.state = 'charge';
  } else if (b.state === 'charge') {
    b.x += b.dir * 360 * rage * dt;
    if (b.x < 70 || b.x > 890) { b.state = 'wait'; b.timer = 2 / rage; }
  } else if (b.state === 'warnJump' && b.timer <= 0) {
    b.state = 'jump';
    b.vy = -850;
    b.vx = (p.x - b.x) / 0.95;
  } else if (b.state === 'jump') {
    b.vy += 1800 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= 460) {                            // 落地產生左右兩道衝擊波
      b.y = 460;
      b.state = 'wait';
      b.timer = 2.2 / rage;
      b.waves.push({ x: b.x - 40, dir: -1 }, { x: b.x + 40, dir: 1 });
    }
  }
  b.x = Math.max(70, Math.min(890, b.x));

  for (const w of b.waves) {
    w.x += w.dir * 300 * rage * dt;
    if (overlap(body, { x: w.x - 14, y: 434, w: 28, h: 26 })) hurt(w.x);
  }
  b.waves = b.waves.filter(w => w.x > -20 && w.x < 980);

  // 沒有小兵也沒有手上的球時，補一隻小兵當彈藥
  S.enemies = S.enemies.filter(e => e.alive);
  if (!S.enemies.length && !p.ball && !S.shots.length) {
    b.spawn -= dt;
    if (b.spawn <= 0) {
      const x = p.x < 480 ? 800 : 160;
      S.enemies.push({ x, y: 460, base: 460, min: 80, max: 880, dir: x < 480 ? 1 : -1, alive: true });
      b.spawn = 1.5;
    }
  }

  const r = bossBox(b);
  for (const s of S.shots)
    if (s.life > 0 && overlap({ x: s.x - 13, y: s.y - 13, w: 26, h: 26 }, r)) { s.life = 0; FX.impact(s.x, s.y, '命中！'); hitBoss(); }

  if (overlap(body, r)) {
    if (p.weight) { hitBoss(); p.weight = false; p.vy = -620; p.vx = p.x < b.x ? -300 : 300; }
    else if (b.safe <= 0) hurt(b.x);
  }
}

function drawBoss() {
  const b = S.boss;
  for (const w of b.waves)
    poly(ctx, [[w.x - 16, 460], [w.x, 432], [w.x + 16, 460]], '#ffd43b');
  if (b.hp > 0 && (b.safe === 0 || Math.floor(b.safe * 12) % 2 === 0)) {
    const warn = b.state === 'warnCharge' || b.state === 'warnJump';
    at(b.x + (warn ? Math.sin(S.t * 60) * 4 : 0), b.y, () => sprite(ctx, 'orange_boss', 180));
    if (warn) text(b.state === 'warnCharge' ? '衝撞！' : '跳壓！', b.x, b.y - 190, 22);
  }
  ctx.fillStyle = 'rgba(255,250,235,0.9)';
  ctx.fillRect(330, 48, 300, 22);
  ctx.fillStyle = '#f76707';
  ctx.fillRect(334, 52, 292 * Math.max(0, b.hp) / BOSS_HP, 14);
}
