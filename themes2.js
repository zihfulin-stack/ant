// 第 7~11 關的背景、物件套件與敵人

Object.assign(PROPS, {
  strawberry(c) {
    shape(c, '#f03e3e', () => { c.moveTo(0, 0); c.bezierCurveTo(-26, -16, -18, -38, 0, -30); c.bezierCurveTo(18, -38, 26, -16, 0, 0); });
    poly(c, [[-10, -31], [0, -40], [10, -31], [0, -27]], '#51cf66');
    for (const [x, y] of [[-8, -22], [6, -24], [0, -14], [8, -15]]) oval(c, x, y, 1.5, 2, '#ffe066', null);
  },
  cup(c) { poly(c, [[-14, 0], [-19, -36], [19, -36], [14, 0]], '#74c0fc'); curve(c, [17, -30], [34, -22], [15, -10], '#1c7ed6', 5); curve(c, [2, -36], [8, -52], [20, -54], '#f06595', 4); },
  jar(c) {
    shape(c, 'rgba(255,255,255,.7)', () => c.roundRect(-18, -42, 36, 42, 8));
    shape(c, '#ffa94d', () => c.roundRect(-15, -28, 30, 25, 5), null);
    shape(c, '#e8590c', () => c.roundRect(-20, -52, 40, 11, 3));
  },
  spoon(c) { curve(c, [-24, -2], [0, -14], [20, -30], '#adb5bd', 6); oval(c, 25, -34, 11, 8, '#ced4da', INK, -0.6); },
  cactus(c) {
    shape(c, '#37b24d', () => c.roundRect(-9, -52, 18, 52, 9));
    shape(c, '#37b24d', () => c.roundRect(-25, -38, 14, 22, 7)); shape(c, '#37b24d', () => c.roundRect(11, -46, 14, 22, 7));
    oval(c, 0, -54, 5, 5, '#ff8fab');
  },
  shell(c) { shape(c, '#ffd8c2', () => { c.ellipse(0, -2, 20, 22, 0, Math.PI, 0); c.closePath(); }); for (const x of [-12, -4, 4, 12]) curve(c, [0, -3], [x * 0.7, -12], [x, -20], '#c9795b', 2); },
  glowcap(c) {
    oval(c, 0, -26, 30, 24, 'rgba(120,255,220,.25)', null);
    shape(c, '#dee2e6', () => c.rect(-5, -24, 10, 24));
    shape(c, '#63e6be', () => { c.ellipse(0, -22, 19, 16, 0, Math.PI, 0); c.closePath(); });
  },
  snowman(c) {
    oval(c, 0, -15, 17, 15, '#fff'); oval(c, 0, -37, 12, 11, '#fff');
    oval(c, -4, -39, 1.5, 1.5, INK, null); oval(c, 5, -39, 1.5, 1.5, INK, null);
    poly(c, [[0, -36], [14, -34], [0, -33]], '#ff922b');
  },
  pine(c) {
    shape(c, '#7a4f28', () => c.rect(-4, -10, 8, 10));
    for (let i = 0; i < 3; i++) poly(c, [[-22 + i * 5, -9 - i * 15], [0, -33 - i * 15], [22 - i * 5, -9 - i * 15]], '#2b8a5e');
  },
});

Object.assign(THEMES, {
  picnic: {
    name: '野餐天地', ground: '#c92a2a', top: '#ffe3e3', platform: 'cookie',
    props: ['strawberry', 'cup', 'flower', 'strawberry', 'grass', 'jar'], wall: '#d9a066',
    crate: { weight: '#ffd8a8', car: '#faa2c1', ball: '#ffe066' },
    background(c, cam) {
      sky(c, '#a5d8ff', '#fff9db');
      bushes(c, cam, 0.15, '#b2f2bb', 430);
      layer(cam, 0.3, 360, (x, i) => {          // 巨大的籃子與蘋果
        if (i % 2) { shape(c, '#d9b382', () => c.roundRect(x - 80, 330, 160, 150, 20), null); curve(c, [x - 60, 335], [x, 220], [x + 60, 335], '#c99a63', 16); }
        else { oval(c, x, 390, 80, 75, '#ffa8a8', null); curve(c, [x, 320], [x + 4, 290], [x + 24, 282], '#a9825a', 9); }
      });
      bushes(c, cam, 0.55, '#8ce99a', 520);
    },
  },
  kitchen: {
    name: '深夜廚房', ground: '#868e96', top: '#ced4da', platform: 'shelf',
    props: ['jar', 'cup', 'spoon', 'jar', 'strawberry', 'spoon'], wall: '#adb5bd',
    crate: { weight: '#ffe8cc', car: '#e599f7', ball: '#99e9f2' },
    background(c, cam) {
      sky(c, '#fff4e6', '#ffe8cc');
      layer(cam, 0.12, 90, x => curve(c, [x, 0], [x, 270], [x, 540], '#f4d9bd', 3));
      for (let y = 60; y < 540; y += 90) curve(c, [0, y], [480, y], [960, y], '#f4d9bd', 3);
      layer(cam, 0.35, 330, (x, i) => {
        shape(c, '#d0bfae', () => c.rect(x - 100, 210, 200, 14), null);
        for (let k = 0; k < 3; k++) shape(c, ['#b5d8cc', '#f2c4b0', '#c5cbe9'][(i + k) & 1 ? k : 2 - k], () => c.roundRect(x - 85 + k * 62, 150 + k % 2 * 14, 46, 60 - k % 2 * 14, 8), null);
      });
      layer(cam, 0.55, 420, x => { oval(c, x, 520, 130, 90, '#c9b8a8', null); });
    },
  },
  sand: {
    name: '沙丘遺跡', ground: '#d9a441', top: '#ffe08a', platform: 'sandstone',
    props: ['cactus', 'shell', 'pebble', 'cactus', 'root', 'shell'], wall: '#c08a3e',
    crate: { weight: '#e8c07a', car: '#d9875b', ball: '#8fd3d1' },
    background(c, cam) {
      sky(c, '#ffd8a8', '#fff3bf');
      oval(c, 170, 110, 48, 48, '#fff9db', null);
      layer(cam, 0.12, 420, x => poly(c, [[x - 190, 440], [x, 200], [x + 190, 440]], '#eebf74', null));
      bushes(c, cam, 0.3, '#f4c96b', 470);
      layer(cam, 0.45, 520, x => { for (const dx of [-40, 40]) shape(c, '#d3a45c', () => c.rect(x + dx - 14, 270, 28, 220), null); shape(c, '#d3a45c', () => c.rect(x - 70, 250, 140, 26), null); });
      bushes(c, cam, 0.65, '#e6b252', 530);
    },
  },
  night: {
    name: '螢火夜林', ground: '#2b2d42', top: '#3d6b5c', platform: 'glowleaf',
    props: ['glowcap', 'fern', 'glowcap', 'stump', 'crystal', 'grass'], wall: '#3a3f5c',
    crate: { weight: '#8d7ab8', car: '#a8657a', ball: '#c9b458' },
    background(c, cam, t) {
      sky(c, '#0b1033', '#28446b');
      oval(c, 780, 100, 38, 38, '#fff9db', null); oval(c, 765, 90, 34, 34, '#0f163d', null);
      trunks(c, cam, 0.2, 170, '#16264a', 34);
      trunks(c, cam, 0.45, 330, '#0f1b36', 52);
      bushes(c, cam, 0.55, '#10243a', 510);
      layer(cam, 0.7, 70, (x, i) => oval(c, x + Math.sin(t + i) * 20, 150 + rnd(i) * 270 + Math.cos(t * 1.3 + i) * 14, 3, 3, '#e9fd8a', null));
    },
  },
  snow: {
    name: '霜雪花園', ground: '#6c8ebf', top: '#ffffff', platform: 'snowcap',
    props: ['pine', 'snowman', 'crystal', 'pine', 'pebble', 'pine'], wall: '#91a7d0',
    crate: { weight: '#d0ebff', car: '#bac8ff', ball: '#fcc2d7' },
    background(c, cam, t) {
      sky(c, '#bac8ff', '#f1f3ff');
      layer(cam, 0.12, 340, x => { poly(c, [[x - 230, 480], [x, 170], [x + 230, 480]], '#a5b4e0', null); poly(c, [[x - 59, 250], [x, 170], [x + 59, 250], [x + 15, 235], [x - 18, 262]], '#fff', null); });
      bushes(c, cam, 0.35, '#dbe4ff', 490);
      layer(cam, 0.5, 190, x => poly(c, [[x - 50, 470], [x, 300], [x + 50, 470]], '#8ea3cf', null));
      layer(cam, 0.8, 55, (x, i) => oval(c, x + Math.sin(t + i) * 12, (rnd(i) * 540 + t * 45) % 540, 3, 3, '#fff', null));
    },
  },
});

Object.assign(TILES, {
  cookie(c, T, x, y, w) {
    shape(c, '#e0a458', () => c.roundRect(x, y, w, 20, 10));
    for (let px = x + 16; px < x + w - 8; px += 27) oval(c, px, y + 10, 5, 4, '#6b3f1d', null);
  },
  shelf(c, T, x, y, w) {
    shape(c, '#b08968', () => c.roundRect(x, y, w, 14, 3));
    for (const px of [x + 14, x + w - 14]) poly(c, [[px - 7, y + 14], [px + 7, y + 14], [px, y + 30]], '#868e96');
  },
  sandstone(c, T, x, y, w) {
    shape(c, '#e3a857', () => c.roundRect(x, y, w, 19, 4));
    for (let px = x + 30; px < x + w - 10; px += 36) curve(c, [px, y + 2], [px - 5, y + 10], [px + 2, y + 17], '#a86f2c', 2);
  },
  glowleaf(c, T, x, y, w) {
    oval(c, x + w / 2, y + 10, w / 2 + 8, 18, 'rgba(120,255,220,.22)', null);
    TILES.leaf(c, T, x, y, w);
  },
  snowcap(c, T, x, y, w) {
    shape(c, '#74c0fc', () => c.roundRect(x, y + 4, w, 16, 6));
    shape(c, '#fff', () => c.roundRect(x - 3, y, w + 6, 10, 6));
    for (let px = x + 18; px < x + w - 8; px += 34) poly(c, [[px - 5, y + 20], [px + 5, y + 20], [px, y + 33]], '#d0ebff');
  },
});

Object.assign(ENEMY_TYPES, {
  // 7 野餐：花束兵，走一走停下來搖晃
  picnic: { img: 'orange_bloom', h: 70, move(e, dt, t) { if (Math.sin(t * 2.2 + e.min) > -0.3) patrol(e, 95, dt); } },
  // 8 廚房：長矛兵，蓄力後突刺
  kitchen: {
    img: 'orange_lance', h: 62,
    move(e, dt, t) {
      const k = (t * 0.7 + e.min / 500) % 1;
      e.angry = k > 0.55 && k < 0.75;
      patrol(e, e.angry ? 0 : k >= 0.75 ? 230 : 30, dt);
    },
  },
  // 9 沙丘：滾滾兵，高速來回滾
  sand: { img: 'orange_roll', h: 46, spin: 9, move: (e, dt) => patrol(e, 185, dt) },
  // 10 夜林：夜遊兵，飄在空中慢慢追過來
  night: {
    img: 'orange_stalker', h: 58,
    move(e, dt, t, p) {
      const near = Math.abs(p.x - e.x) < 300 && Math.abs(p.y - e.base) < 150;
      if (near) e.dir = p.x < e.x ? -1 : 1;
      patrol(e, near ? 80 : 30, dt);
      e.y = e.base - 14 - Math.sin(t * 3 + e.min) * 14;
    },
  },
  // 11 雪地：圓滾兵，在冰上忽快忽慢滑行
  snow: { img: 'orange_plump', h: 48, move: (e, dt, t) => patrol(e, 40 + Math.abs(Math.sin(t * 1.5 + e.min)) * 200, dt) },
});
