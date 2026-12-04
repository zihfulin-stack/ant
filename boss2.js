// 第 12 關魔王「紫晶女王」：空中撒晶石 → 俯衝橫掃 → 落地喘氣 (主要反擊時機)

const PURPLE_HP = 10;
const PURPLE = 'hue-rotate(235deg) saturate(1.2)';

function newBoss2() {
  return { x: 760, y: 220, hp: PURPLE_HP, max: PURPLE_HP, state: 'rain', timer: 3, safe: 0, waves: [], drops: [], spawn: 1, drop: 0.8, dir: -1, purple: true };
}

function updateBoss2(dt, p, body) {
  const b = S.boss;
  const rage = b.hp <= PURPLE_HP / 2 ? 1.35 : 1;
  b.safe = Math.max(0, b.safe - dt);
  b.timer -= dt;

  if (b.state === 'rain') {                      // 在空中追著玩家丟晶石
    b.x += Math.max(-130, Math.min(130, p.x - b.x)) * dt * rage;
    b.y += (230 - b.y) * Math.min(1, dt * 3);
    b.drop -= dt;
    if (b.drop <= 0) {
      b.drops.push({ x: p.x + (Math.random() - 0.5) * 160, y: -20, wait: 0.55 });
      b.drop = 0.65 / rage;
    }
    if (b.timer <= 0) { b.state = 'warn'; b.timer = 0.9 / rage; b.dir = b.x > 480 ? -1 : 1; }
  } else if (b.state === 'warn') {               // 移到場邊預告
    b.x += ((b.dir < 0 ? 880 : 80) - b.x) * Math.min(1, dt * 6);
    b.y += (455 - b.y) * Math.min(1, dt * 6);
    if (b.timer <= 0) b.state = 'swoop';
  } else if (b.state === 'swoop') {              // 貼地橫掃，跳到葉台上躲
    b.x += b.dir * 430 * rage * dt;
    b.y = 455;
    if ((b.dir < 0 && b.x <= 90) || (b.dir > 0 && b.x >= 870)) { b.state = 'rest'; b.timer = 3 / rage; }
  } else if (b.state === 'rest') {
    b.y = 460;
    if (b.timer <= 0) { b.state = 'rain'; b.timer = 4; }
  }
  b.x = Math.max(70, Math.min(890, b.x));

  for (const d of b.drops) {
    if (d.wait > 0) { d.wait -= dt; continue; }
    d.y += 420 * rage * dt;
    if (overlap(body, { x: d.x - 11, y: d.y - 16, w: 22, h: 32 })) { hurt(d.x); d.y = 999; }
    else if (d.y > 448) { spray('shard', d.x, 450, 6, 180, ['#da77f2', '#eebefa'], 9, { g: 800 }); d.y = 999; }
  }
  b.drops = b.drops.filter(d => d.y < 900);

  S.enemies = S.enemies.filter(e => e.alive);
  if (!S.enemies.length && !p.ball && !S.shots.length) {
    b.spawn -= dt;
    if (b.spawn <= 0) {
      const x = p.x < 480 ? 800 : 160;
      S.enemies.push({ x, y: 460, base: 460, min: 80, max: 880, dir: x < 480 ? 1 : -1, alive: true });
      b.spawn = 1.2;
    }
  }

  const r = bossBox(b);
  for (const s of S.shots)
    if (s.life > 0 && overlap({ x: s.x - 13, y: s.y - 13, w: 26, h: 26 }, r)) { s.life = 0; FX.impact(s.x, s.y, '命中！'); hitBoss(); }

  if (overlap(body, r)) {
    if (p.weight) { hitBoss(); p.weight = false; p.vy = -620; p.vx = p.x < b.x ? -300 : 300; }
    else if (b.safe <= 0 && b.state !== 'rest') hurt(b.x);
  }
}

function drawBoss2() {
  const b = S.boss;
  const gem = (x, y) => poly(ctx, [[x, y - 17], [x + 11, y], [x, y + 17], [x - 11, y]], '#da77f2');
  for (const d of b.drops) {
    if (d.wait > 0) oval(ctx, d.x, 456, 18, 5, 'rgba(218,119,242,.55)', null);   // 落點預告
    else gem(d.x, d.y);
  }
  if (b.hp > 0 && (b.safe === 0 || Math.floor(b.safe * 12) % 2 === 0)) {
    at(b.x + (b.state === 'warn' ? Math.sin(S.t * 60) * 4 : 0), b.y, () => {
      ctx.filter = PURPLE;
      sprite(ctx, 'orange_boss', 160);
      ctx.filter = 'none';
    });
    if (b.state === 'warn') text('俯衝！', b.x, b.y - 170, 22);
    if (b.state === 'rest') text('呼…呼…', b.x, b.y - 170, 20);
  }
  ctx.fillStyle = 'rgba(255,250,235,0.9)';
  ctx.fillRect(330, 48, 300, 22);
  ctx.fillStyle = '#ae3ec9';
  ctx.fillRect(334, 52, 292 * Math.max(0, b.hp) / PURPLE_HP, 14);
}
