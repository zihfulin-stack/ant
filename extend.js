// 各關後半段 (每關約多一分鐘)。每個路段：起點和終點都是高度 y 的地面，回傳路段寬度。
// 想縮短或重排，改最下面 EXTRA 的清單即可。

const ground = (L, x, y, w) => L.solids.push([x, y, w, 100]);
const beads = (L, ...a) => L.beads.push(...row(...a));

const CHUNK = {
  // 高低葉台
  steps(L, x, y) {
    ground(L, x, y, 800);
    L.platforms.push([x + 140, y - 100, 140], [x + 330, y - 190, 140], [x + 540, y - 110, 140]);
    beads(L, x + 150, y - 130, 4); beads(L, x + 340, y - 220, 4); beads(L, x + 550, y - 140, 4); beads(L, x + 150, y - 30, 10);
    L.enemies.push(foe(x + 420, x + 260, x + 520, y), foe(x + 700, x + 620, x + 760, y));
    return 800;
  },
  // 三連坑
  pits(L, x, y) {
    for (let i = 0; i < 3; i++) {
      ground(L, x + i * 390, y, 250);
      beads(L, x + i * 390 + 256, y - 80, 5, 50);
    }
    ground(L, x + 1170, y, 200);
    L.enemies.push(foe(x + 520, x + 450, x + 590, y), foe(x + 900, x + 830, x + 970, y));
    return 1370;
  },
  // 撞牆長廊
  dash(L, x, y) {
    ground(L, x, y, 900);
    for (const bx of [380, 660]) L.blocks.push({ x: x + bx, y: y - 120, w: 40, h: 120, by: 'car' });
    beads(L, x + 80, y - 30, 8); beads(L, x + 450, y - 30, 6); beads(L, x + 730, y - 30, 5);
    L.enemies.push(foe(x + 540, x + 450, x + 620, y));
    return 900;
  },
  // 鈕扣大坑
  swing(L, x, y) {
    ground(L, x, y, 220);
    for (const bx of [320, 520]) L.buttons.push({ x: x + bx, y: y - 210 });
    beads(L, x + 290, y - 90, 3, 20); beads(L, x + 390, y - 130, 3, 20); beads(L, x + 500, y - 90, 3, 20);
    ground(L, x + 660, y, 260);
    return 920;
  },
  // 重錘寶物洞
  hole(L, x, y) {
    L.solids.push([x, y, 300, 100], [x + 300, y + 70, 100, 30], [x + 400, y, 300, 100]);
    L.blocks.push({ x: x + 300, y, w: 100, h: 20, by: 'weight' });
    L.treasures.push({ x: x + 350, y: y + 40 });
    beads(L, x + 80, y - 30, 6); beads(L, x + 450, y - 30, 6);
    L.enemies.push(foe(x + 180, x + 80, x + 270, y), foe(x + 550, x + 440, x + 660, y));
    return 700;
  },
  // 丟球寶箱
  chest(L, x, y) {
    ground(L, x, y, 700);
    L.platforms.push([x + 240, y - 115, 170]);
    L.blocks.push({ x: x + 340, y: y - 170, w: 60, h: 55, by: 'ball' });
    L.treasures.push({ x: x + 370, y: y - 140 });
    L.enemies.push(foe(x + 540, x + 450, x + 650, y));
    beads(L, x + 250, y - 30, 8);
    return 700;
  },
  // 彈跳菇過深谷
  springs(L, x, y) {
    ground(L, x, y, 200);
    for (let i = 0; i < 4; i++) {
      L.springs.push({ x: x + 320 + i * 250, y: y + 20, w: 110 });
      beads(L, x + 340 + i * 250, y - 190, 3, 30);
    }
    ground(L, x + 1310, y, 220);
    return 1530;
  },
  // 彈上高處長木，再跳下來
  highway(L, x, y) {
    ground(L, x, y, 1200);
    L.springs.push({ x: x + 120, y: y - 20, w: 100 });
    L.solids.push([x + 300, y - 220, 650, 40]);
    beads(L, x + 330, y - 250, 18); beads(L, x + 340, y - 30, 14);
    L.treasures.push({ x: x + 900, y: y - 290 });
    L.enemies.push(foe(x + 600, x + 420, x + 800, y - 220), foe(x + 700, x + 450, x + 950, y));
    return 1200;
  },
  // 拉環開門 (拉環在門前)
  gate(L, x, y) {
    ground(L, x, y, 700);
    L.tabs.push({ x: x + 330, y: y - 40, opens: L.doors.length });
    L.doors.push({ x: x + 420, y: y - 600, w: 36, h: 600 });
    beads(L, x + 80, y - 30, 6); beads(L, x + 500, y - 30, 5);
    L.enemies.push(foe(x + 160, x + 80, x + 280, y));
    return 700;
  },
  // 土丘隧道起伏
  mounds(L, x, y) {
    ground(L, x, y, 1100);
    for (const [bx, h] of [[200, 70], [450, 140], [700, 80]]) {
      L.solids.push([x + bx, y - h, 110, h]);
      beads(L, x + bx + 10, y - h - 30, 3);
    }
    L.enemies.push(foe(x + 370, x + 330, x + 430, y), foe(x + 900, x + 830, x + 1050, y));
    return 1100;
  },
  // 橫向荷葉連跳
  ferry(L, x, y) {
    ground(L, x, y, 200);
    L.movers.push({ x: x + 230, y, w: 130, dx: 230, period: 4.5 }, { x: x + 640, y, w: 130, dx: 230, period: 4.5, phase: 0.5 });
    beads(L, x + 260, y - 40, 8); beads(L, x + 670, y - 40, 8);
    ground(L, x + 1050, y, 220);
    L.enemies.push(foe(x + 590, x + 590, x + 590, y + 140));
    return 1270;
  },
  // 升降荷葉上高岩
  lift(L, x, y) {
    ground(L, x, y, 200);
    L.movers.push({ x: x + 260, y: y - 10, w: 120, dy: -180, period: 4 });
    L.solids.push([x + 440, y - 180, 280, 40]);
    L.treasures.push({ x: x + 320, y: y - 270 });
    beads(L, x + 460, y - 210, 8);
    L.movers.push({ x: x + 780, y: y - 90, w: 120, dx: 120, period: 4 });
    ground(L, x + 1080, y, 220);
    L.enemies.push(foe(x + 580, x + 480, x + 680, y - 180));
    return 1300;
  },
  // 乘風上樹枝再滑下來
  updraft(L, x, y) {
    ground(L, x, y, 320);
    L.winds.push({ x: x + 180, y: y - 360, w: 140, h: 360 });
    L.solids.push([x + 360, y - 280, 360, 30]);
    beads(L, x + 245, y - 260, 1); beads(L, x + 245, y - 180, 1); beads(L, x + 245, y - 100, 1);
    beads(L, x + 380, y - 310, 10);
    L.treasures.push({ x: x + 690, y: y - 330 });
    beads(L, x + 760, y - 180, 5);
    ground(L, x + 940, y, 280);
    L.enemies.push(foe(x + 540, x + 420, x + 660, y - 280), foe(x + 830, x + 750, x + 920, y - 60));
    return 1220;
  },
};

// 每關的後半段清單：以該關的特色機關為主
const EXTRA = {
  meadow: ['steps', 'pits', 'hole', 'swing', 'dash', 'chest', 'steps', 'pits', 'swing'],
  log:    ['springs', 'highway', 'dash', 'steps', 'springs', 'chest', 'highway', 'pits'],
  nest:   ['mounds', 'gate', 'hole', 'dash', 'mounds', 'gate', 'chest', 'hole', 'dash'],
  creek:  ['ferry', 'lift', 'swing', 'ferry', 'pits', 'lift', 'swing'],
  canopy: ['updraft', 'swing', 'springs', 'ferry', 'updraft', 'lift', 'swing'],
};

for (const L of LEVELS) {
  for (const k of ['springs', 'movers', 'winds']) L[k] = [...(L[k] || [])];
  // 移除原本的右側邊界，從原終點地面接下去
  L.solids = L.solids.filter(([x]) => x !== L.width);
  const y = L.goal.y;
  let x = L.width;
  L.marks = [{ x: x - 200, y }];
  for (const name of EXTRA[L.theme]) {
    x += CHUNK[name](L, x, y);
    L.marks.push({ x: x - 100, y, name });
  }
  ground(L, x, y, 500);
  L.goal = { x: x + 300, y };
  L.width = x + 500;
  L.solids.push([L.width, (L.top || 0) - 600, 40, (L.bottom || 0) - (L.top || 0) + 1400]);
  const n = L.beads.length;
  L.medals = { bronze: Math.round(n * 0.4), silver: Math.round(n * 0.65), gold: Math.round(n * 0.9) };
}
