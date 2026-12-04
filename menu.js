// 選關畫面與存檔 (存在瀏覽器的 localStorage)

const SAVE_KEY = 'yarnAdventureSave1';
const MEDAL_NAME = ['', '銅', '銀', '金'];

const blankSave = () => ({ levels: {}, unlockAll: false, last: 0 });
function loadSave() {
  try { return { ...blankSave(), ...JSON.parse(localStorage.getItem(SAVE_KEY)) }; }
  catch { return blankSave(); }
}
let SAVE = loadSave();
function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch { /* 無痕模式等情況就不存 */ }
}

const unlocked = i => SAVE.unlockAll || i === 0 || !!(SAVE.levels[i - 1] || SAVE.levels[i]);

// 過關時記錄：每個項目各自保留最好成績
function recordClear() {
  const old = SAVE.levels[levelIndex] || { beads: 0, medal: 0, treasures: 0, time: null };
  const m = LEVEL.medals;
  const medal = LEVEL.boss ? 0 : S.count >= m.gold ? 3 : S.count >= m.silver ? 2 : S.count >= m.bronze ? 1 : 0;
  SAVE.levels[levelIndex] = {
    beads: Math.max(old.beads, S.count),
    medal: Math.max(old.medal, medal),
    treasures: Math.max(old.treasures, S.got),
    time: old.time == null ? S.t : Math.min(old.time, S.t),
  };
  writeSave();
}

const MENU = { open: !startLevel, cursor: Math.min(SAVE.last, LEVELS.length - 1), confirmClear: 0, message: '' };

function openMenu() {
  MENU.open = true;
  MENU.cursor = levelIndex;
  MENU.message = '';
}
function goLevel(i) {
  i = (i + LEVELS.length) % LEVELS.length;
  if (!unlocked(i)) {
    MENU.cursor = i;
    MENU.message = `第 ${i + 1} 關還沒解鎖，先通過第 ${i} 關`;
    MENU.open = true;
    return;
  }
  loadLevel(i);
}

const card = i => ({ x: 42 + (i % 4) * 224, y: 86 + Math.floor(i / 4) * 128, w: 204, h: 112 });
const BUTTONS = [
  { x: 250, y: 478, w: 210, h: 38, label: () => SAVE.unlockAll ? '恢復逐關解鎖 (U)' : '全部解鎖 (U)', run: toggleUnlock },
  { x: 500, y: 478, w: 210, h: 38, label: () => MENU.confirmClear > Date.now() ? '再按一次確認清除' : '清除存檔', run: clearSave },
];
function toggleUnlock() { SAVE.unlockAll = !SAVE.unlockAll; MENU.message = ''; writeSave(); }
function clearSave() {
  if (MENU.confirmClear > Date.now()) {
    SAVE = blankSave(); writeSave();
    MENU.cursor = 0; MENU.confirmClear = 0; MENU.message = '存檔已清除';
  } else MENU.confirmClear = Date.now() + 3000;
}

function drawMenu() {
  const g = ctx;
  sky(g, '#aee0f2', '#e9f6c9');
  bushes(g, 0, 0, '#8dbb67', 500);
  canopy(g, 0, 0, '#5f9a4c', -45);
  g.fillStyle = 'rgba(255,250,235,.92)';
  g.fillRect(330, 24, 300, 48);
  text('選擇關卡', 480, 58, 28);

  LEVELS.forEach((L, i) => {
    const c = card(i), open = unlocked(i), rec = SAVE.levels[i], T = THEMES[L.theme];
    shape(g, !open ? '#b8b2a7' : L.boss ? '#ffe3e3' : '#fffaeb', () => g.roundRect(c.x, c.y, c.w, c.h, 12));
    if (i === MENU.cursor) shape(g, null, () => g.roundRect(c.x - 5, c.y - 5, c.w + 10, c.h + 10, 15), '#f59f00', 6);
    // 色條代表場景
    shape(g, open ? T.top : '#8d877d', () => g.roundRect(c.x + 8, c.y + 8, c.w - 16, 10, 5), null);
    text(`第 ${i + 1} 關`, c.x + c.w / 2, c.y + 40, 18);
    text(open ? (L.title || T.name).replace('魔王：', '★ ') : '尚未解鎖', c.x + c.w / 2, c.y + 64, 17);
    if (!rec) { if (open) text('未通關', c.x + c.w / 2, c.y + 94, 14); return; }
    if (L.boss) text(`已擊敗　${rec.time.toFixed(0)} 秒`, c.x + c.w / 2, c.y + 94, 14);
    else {
      text(`獎牌 ${MEDAL_NAME[rec.medal] || '無'}　寶物 ${rec.treasures}/${L.treasures.length}`, c.x + c.w / 2, c.y + 86, 14);
      text(`珠子 ${rec.beads}　${rec.time.toFixed(0)} 秒`, c.x + c.w / 2, c.y + 104, 13);
    }
  });

  for (const b of BUTTONS) {
    shape(g, '#fffaeb', () => g.roundRect(b.x, b.y, b.w, b.h, 10));
    text(b.label(), b.x + b.w / 2, b.y + 25, 16);
  }
  text(MENU.message || '方向鍵選擇，Enter 開始，也可以用滑鼠點選　(遊戲中按 Esc 回到這裡)', 480, 534, 15);
}

addEventListener('keydown', e => {
  if (e.code === 'Escape') { if (!MENU.open) openMenu(); return; }
  if (!MENU.open || e.repeat && e.code === 'Enter') return;
  const move = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -4, KeyW: -4, ArrowDown: 4, KeyS: 4 }[e.code];
  if (move) {
    MENU.cursor = (MENU.cursor + move + LEVELS.length) % LEVELS.length;
    MENU.message = '';
  } else if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    goLevel(MENU.cursor);
    for (const k in pressed) delete pressed[k];   // 避免選關的按鍵帶進遊戲
  } else if (e.code === 'KeyU') toggleUnlock();
});

canvas.addEventListener('click', e => {
  if (!MENU.open) return;
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
  const inside = b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  const i = LEVELS.findIndex((_, i) => inside(card(i)));
  if (i >= 0) { MENU.cursor = i; goLevel(i); }
  else BUTTONS.find(inside)?.run();
});
