// 關卡可通關檢查：在遊戲頁面載入後呼叫 solve(關卡索引)。移除敵人，搜尋各種按鍵組合。
window.solve = function (i, limit = 60000) {
  loadLevel(i);
  S.enemies = [];
  const dt = 1 / 120;
  const acts = [
    ['right'], ['left'], [], ['right', 'jump', '+jump'], ['left', 'jump', '+jump'], ['jump', '+jump'],
    ['right', 'jump'], ['left', 'jump'], ['jump'], ['+down'], ['+whip'], ['right', '+whip'], ['left', '+whip'],
    ['right', 'dash'], ['left', 'dash'],
  ];
  const key = () => {
    const p = S.p;
    return [Math.round(p.x / 20), Math.round(p.y / 20), Math.round(p.vy / 300), p.ground, p.rider,
      p.swing ? `${p.swing.b.x},${Math.round(p.swing.a * 4)},${Math.sign(p.swing.va)}` : '',
      S.blocks.map(b => +b.alive).join(''), S.doors.map(d => +d.open).join(''), (S.crumbles || []).map(c => c ? (c.gone > 0 ? 2 : c.time > 0 ? 1 : 0) : 0).join(''),
      (() => { const m = (LEVEL.movers || []).filter(m => Math.abs(m.x + (m.dx || 0) / 2 - p.x) < 380); return m.map(m => Math.floor(((S.t / m.period + (m.phase || 0)) % 1) * 8)).join(); })()].join('|');
  };
  const queue = [structuredClone(S)], seen = new Set(), got = new Set();
  let n = 0, done = false, far = [0, 999];
  while (queue.length && n < limit && !(done && got.size === LEVEL.treasures.length)) {
    // 多半從目前最前面 (或最高) 的狀態繼續，偶爾回頭找別條路
    let at = Math.floor(Math.random() * queue.length);
    if (n % 3) {
      const sc = s => s.p.x + (LEVEL.top ? -s.p.y * 3 : 0) + (s.p.ground ? 40 : 0);
      for (let j = 0; j < queue.length; j++) if (sc(queue[j]) > sc(queue[at])) at = j;
    }
    const base = queue.splice(at, 1)[0];
    n++;
    for (const a of acts) {
      S = structuredClone(base);
      for (const k in keys) keys[k] = false;
      for (const k of a) k[0] === '+' ? (pressed[k.slice(1)] = true) : (keys[k] = true);
      for (let f = 0; f < 24; f++) { step(dt); if (S.done) break; }
      S.treasures.forEach((t, j) => { if (!t.alive) got.add(j); });
      if (S.p.ground) { far[0] = Math.max(far[0], Math.round(S.p.x)); far[1] = Math.min(far[1], Math.round(S.p.y)); }
      if (S.done) { done = true; continue; }
      const k = key();
      if (!seen.has(k)) { seen.add(k); queue.push(structuredClone(S)); }
    }
  }
  for (const k in keys) keys[k] = false;
  loadLevel(i);
  return { level: i + 1, done, treasures: [...got].sort(), searched: n, far };
};
