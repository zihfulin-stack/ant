// 每一關的專屬敵人：外觀 + 行為。關卡主題 (theme) 決定用哪一種。
// e.x/e.y 是腳底位置；e.base 是出生高度；e.min/e.max 是巡邏範圍

function patrol(e, speed, dt) {
  e.x += e.dir * speed * dt;
  if (e.x < e.min) e.dir = 1;
  if (e.x > e.max) e.dir = -1;
}

const ENEMY_TYPES = {
  // 1 森林草地：慢慢走
  meadow: { img: 'orange_enemy', h: 62, move: (e, dt) => patrol(e, 60, dt) },

  // 2 蘑菇倒木林：嫩葉跳跳兵，邊走邊跳
  log: {
    img: 'orange_hopper', h: 62,
    move(e, dt, t) {
      patrol(e, 70, dt);
      e.y = e.base - Math.max(0, Math.sin(t * 3.5 + e.min)) * 90;
    },
  },

  // 3 地下蟻穴：尖刺衝鋒兵，發現玩家就加速衝過來
  nest: {
    img: 'orange_spiky', h: 42,
    move(e, dt, t, p) {
      e.angry = Math.abs(p.y - e.y) < 60 && Math.abs(p.x - e.x) < 260;
      if (e.angry) e.dir = p.x < e.x ? -1 : 1;
      e.x = Math.max(e.min, Math.min(e.max, e.x + e.dir * (e.angry ? 170 : 40) * dt));
      if (!e.angry && (e.x <= e.min || e.x >= e.max)) e.dir = e.x <= e.min ? 1 : -1;
    },
  },

  // 4 溪邊露水：葉帽彈跳兵，定時往上竄 (水裡的會突然跳出水面)
  creek: {
    img: 'orange_leaper', h: 48,
    move(e, dt, t) {
      const height = e.base > 500 ? 330 : 120;
      e.y = e.base - Math.max(0, Math.sin(t * 1.8 + e.x / 100)) * height;
    },
  },

  // 5 樹梢蜜露：飛翼兵，上下飄著巡邏
  canopy: {
    img: 'orange_flyer', h: 66,
    move(e, dt, t) {
      patrol(e, 90, dt);
      e.y = e.base - 36 - Math.sin(t * 2.5 + e.min) * 34;
    },
  },
};
