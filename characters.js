// 角色外觀全部在這個檔案。圖片放在 img/，由 tools/cut.py 從 art/ 的角色圖組裁出。
// 每個函式都以「腳底中央」為原點 (0,0)，往上是負的 y。
// 判定大小寫在 game.js，換圖不會影響手感。

function line(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
}
function circle(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}

function load(name) {
  const im = new Image();
  im.src = `img/${name}.png`;
  return im;
}
const IMG = Object.fromEntries([
  'hero_stand', 'hero_jump', 'hero_fly', 'hero_dash', 'hero_dive', 'hero_duck', 'hero_hurt', 'hero_win',
  'orange_enemy', 'orange_ball', 'orange_hopper', 'orange_spiky', 'orange_leaper', 'orange_flyer', 'orange_boss', 'orange_dizzy', 'orange_dead', 'orange_bloom', 'orange_lance', 'orange_roll', 'orange_stalker', 'orange_plump',
].map(n => [n, load(n)]));

// 依指定高度畫圖，底部中央對齊 (0, bottom)
function sprite(ctx, name, height, bottom = 0) {
  const im = IMG[name];
  if (!im.naturalWidth) return; // 還沒載入完
  const w = im.naturalWidth * height / im.naturalHeight;
  ctx.drawImage(im, -w / 2, bottom - height, w, height);
}

// 每個姿勢用哪張圖、畫多高
const POSES = {
  stand: ['hero_stand', 82], run: ['hero_stand', 82], jump: ['hero_jump', 70],
  parachute: ['hero_fly', 76], swing: ['hero_jump', 70], car: ['hero_dash', 64],
  weight: ['hero_dive', 66], duck: ['hero_duck', 38], hurt: ['hero_hurt', 70], win: ['hero_win', 86],
};

const SKIN = {
  // form: POSES 裡的名稱；t: 經過秒數；face: 1 朝右、-1 朝左
  player(ctx, form, t, face) {
    ctx.scale(face, 1);
    if (form === 'run') {          // 只有一張圖，用彈跳和傾斜做出跑步感
      ctx.translate(0, -Math.abs(Math.sin(t * 14)) * 5);
      ctx.rotate(0.12 + Math.sin(t * 14) * 0.06);
    } else if (form === 'stand') {
      ctx.scale(1, 1 + Math.sin(t * 3) * 0.02);
    }
    sprite(ctx, ...POSES[form]);
  },

  enemy(ctx, t, face, img, height) {
    ctx.scale(img === 'orange_spiky' ? face : -face, 1);   // 尖刺兵原圖朝右
    ctx.rotate(Math.sin(t * 8) * 0.08);
    sprite(ctx, img, height);
  },

  // 敵人被毛線鞭抓住後變成的球（原點在球心）
  ball(ctx) {
    sprite(ctx, 'orange_ball', 28, 14);
  },
};
