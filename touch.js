// 手機／平板的浮動觸控按鈕。只在觸控裝置出現；電腦上加 ?touch=1 可以預覽。

(() => {
  const forced = new URLSearchParams(location.search).has('touch');
  let enabled = false;

  const css = document.createElement('style');
  css.textContent = `
    body.touch{overflow:hidden;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
    body.touch p{display:none}
    html:has(body.touch),body.touch,body.touch *{touch-action:none}
    body.touch canvas{width:min(100vw,calc(100vh * 16 / 9));width:min(100vw,calc(100dvh * 16 / 9));margin:0 auto;touch-action:none}
    #pad,#rotate{display:none}
    body.touch #pad{display:block}
    .tbtn{position:fixed;display:flex;align-items:center;justify-content:center;border-radius:50%;
      width:var(--s);height:var(--s);font:bold calc(var(--s) * .38) "Microsoft JhengHei",sans-serif;color:#4a3b32;
      background:rgba(255,250,235,.55);border:3px solid rgba(74,59,50,.55);touch-action:none;z-index:10;
      -webkit-tap-highlight-color:transparent;--s:clamp(54px,17vmin,96px)}
    .tbtn.on{background:rgba(255,212,59,.85);transform:scale(.93)}
    .tbtn.small{--s:clamp(36px,10vmin,52px);top:17%}
    .tbtn.wide{width:auto;height:auto;padding:12px 26px;border-radius:30px;font-size:18px;bottom:6%;background:rgba(255,212,59,.92)}
    @media (orientation:portrait){
      body.touch.playing #rotate{display:flex;position:fixed;inset:0;z-index:20;background:#3b3346;color:#fff;
        align-items:center;justify-content:center;font:bold 22px "Microsoft JhengHei",sans-serif;text-align:center;flex-direction:column}
    }`;
  document.head.appendChild(css);

  const L = 'env(safe-area-inset-left, 0px)', R = 'env(safe-area-inset-right, 0px)', B = 'env(safe-area-inset-bottom, 0px)';
  const unit = 'clamp(54px,17vmin,96px)';
  const pad = document.createElement('div');
  pad.id = 'pad';
  document.body.appendChild(pad);

  function button(label, name, cls, style) {
    const el = document.createElement('div');
    el.className = 'tbtn ' + cls;
    el.textContent = label;
    el.dataset.btn = name;
    el.setAttribute('role', 'button');
    el.style.cssText = style;
    pad.appendChild(el);
    return el;
  }
  const bottom = n => `bottom:calc(${B} + ${n});`;
  const play = [
    button('◀', 'left', '', `left:calc(${L} + 12px);` + bottom(`${unit} * .9`)),
    button('▶', 'right', '', `left:calc(${L} + 22px + ${unit});` + bottom(`${unit} * .9`)),
    button('▼', 'down', '', `left:calc(${L} + 17px + ${unit} * .5);` + bottom('4px')),
    button('跳', 'jump', '', `right:calc(${R} + 14px);` + bottom(`${unit} * .3`)),
    button('鞭', 'whip', '', `right:calc(${R} + 24px + ${unit});` + bottom('8px')),
    button('☰', 'menu', 'small', `right:calc(${R} + 8px);`),
    button('♪', 'mute', 'small', `right:calc(${R} + 14px + clamp(36px,10vmin,52px));`),
  ];
  const again = button('重玩', 'restart', 'wide', 'right:52%;');
  const next = button('下一關', 'next', 'wide', 'left:52%;');

  const rotate = document.createElement('div');
  rotate.id = 'rotate';
  rotate.innerHTML = '<div style="font-size:60px">⟳</div><div>請把手機轉成橫向</div>';
  document.body.appendChild(rotate);

  // 支援多指同時按，也能從 ◀ 直接滑到 ▶
  const fingers = new Map();          // pointerId → 按鈕名稱
  const GAME_KEYS = ['left', 'right', 'down', 'jump', 'whip', 'restart', 'next'];
  const under = e => document.elementFromPoint(e.clientX, e.clientY)?.dataset?.btn || null;

  function apply() {
    const held = new Set(fingers.values());
    for (const k of GAME_KEYS) {
      const el = pad.querySelector(`[data-btn="${k}"]`);
      const now = held.has(k), was = el.classList.contains('on');
      if (now === was) continue;
      el.classList.toggle('on', now);
      keys[k] = now;
      if (now) pressed[k] = true;
    }
  }

  addEventListener('pointerdown', e => {
    const name = e.target.dataset?.btn;
    if (!name) return;
    e.preventDefault();
    if (name === 'menu') openMenu();
    else if (name === 'mute') {
      Sound.muted = !Sound.muted;
      if (Sound.out) Sound.out.gain.value = Sound.muted ? 0 : 0.5;
      e.target.classList.toggle('on', Sound.muted);
    } else {
      fingers.set(e.pointerId, name);
      apply();
    }
  });
  addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, under(e));
    apply();
  });
  const lift = e => { if (fingers.delete(e.pointerId)) apply(); };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  addEventListener('contextmenu', e => { if (enabled) e.preventDefault(); });
  addEventListener('touchend', unlockSound);   // iOS 要在手指放開時才能開聲音

  // 擋掉連點放大與雙指縮放 (iPad 的 Safari 會忽略 viewport 的禁止縮放設定)
  const block = e => { if (enabled && e.cancelable) e.preventDefault(); };
  for (const type of ['dblclick', 'gesturestart', 'gesturechange', 'touchmove'])
    document.addEventListener(type, block, { passive: false });
  for (const type of ['touchstart', 'touchend'])   // 只擋遊戲按鈕，選關卡片仍可點
    pad.addEventListener(type, block, { passive: false });
  let lastTap = 0;
  document.addEventListener('touchend', e => {      // 按鈕以外的地方快速連點
    if (e.timeStamp - lastTap < 350) block(e);
    lastTap = e.timeStamp;
  }, { passive: false });

  function enable() {
    enabled = true;
    document.body.classList.add('touch');
  }
  if (forced || matchMedia('(pointer: coarse)').matches) enable();
  else addEventListener('touchstart', enable, { once: true });

  // 依畫面狀態切換顯示的按鈕
  function sync() {
    if (enabled) {
      const playing = !MENU.open, done = playing && S.done;
      document.body.classList.toggle('playing', playing);
      for (const el of play) el.style.display = playing && !done ? '' : 'none';
      again.style.display = next.style.display = done ? '' : 'none';
      if (MENU.open && fingers.size) { fingers.clear(); apply(); }
    }
    requestAnimationFrame(sync);
  }
  sync();
})();
