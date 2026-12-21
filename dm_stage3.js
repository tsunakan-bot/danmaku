DanmakuStageManager.register({
  title: "Stage 3: 永遠の満月楼（上級）",
  btnColor: "#2c3e50",
  bgTop: "#140924", bgBottom: "#2c1654",
  fairyHp: 24, bigFairyHp: 340, bulletSpeed: 2.9,
  midBossName: "狂気の月兎・ウドンゲ風",
  midSpell: "波符「赤眼催眠（マインドシェイカー）」",
  midBossHp: 3000,
  bossName: "月の姫君・カグヤ風",
  spells: [
    "神宝「ブリリアント・ドラゴン弾」",
    "神宝「ブディスト・ダイアモンド」",
    "永夜「蓬莱の玉の枝 -夢色の郷-」"
  ],
  bossHp: 11500, bossColor: "#a29bfe",

  updateMidBossDanmaku(f, b) {
    if (b.phase === 0) {
      if (b.tick % 22 === 0) spawnCircleDanmaku(f, b.x, b.y, 16, 2.6, b.tick * 0.1, "#fd79a8", 4.2);
    } else {
      if (b.tick % 26 === 0) {
        spawnCircleDanmaku(f, b.x, b.y, 18, 3.1, b.tick * 0.08, "#ff4757", 4.3);
        spawnCircleDanmaku(f, b.x, b.y, 18, 1.9, b.tick * 0.08 + 0.15, "#a29bfe", 4.3);
      }
    }
  },

  updateBossDanmaku(f, b) {
    const cols = ["#ff7675", "#ffeaa7", "#55efc4", "#74b9ff", "#a29bfe"];
    if (b.phase === 0) {
      if (b.tick % 20 === 0) spawnCircleDanmaku(f, b.x, b.y, 20, 2.6, b.tick * 0.09, "#a29bfe", 4.4);
      if (b.tick % 38 === 0) spawnAimedDanmaku(f, b.x, b.y, 5, 0.35, 3.5, "#fd79a8", 4.6);
    } else if (b.phase === 1) {
      if (b.tick % 16 === 0) {
        const c = cols.at(Math.floor(b.tick / 16) % cols.length);
        spawnCircleDanmaku(f, b.x, b.y, 22, 2.7, b.tick * 0.07, c, 4.5);
        spawnCircleDanmaku(f, b.x, b.y, 14, 3.4, -b.tick * 0.09, "#ffffff", 3.8);
      }
    } else if (b.phase === 2) {
      if (b.tick % 9 === 0) {
        spawnCircleDanmaku(f, b.x, b.y, 4, 3.0, b.tick * 0.16, "#81ecec", 4.2);
        spawnCircleDanmaku(f, b.x, b.y, 4, 3.0, -b.tick * 0.16, "#ffeaa7", 4.2);
      }
      if (b.tick % 34 === 0) spawnAimedDanmaku(f, b.x, b.y, 5, 0.26, 4.0, "#ff4757", 4.6);
    } else {
      if (b.tick % 14 === 0) {
        const c = cols.at(Math.floor(b.tick / 14) % cols.length);
        spawnCircleDanmaku(f, b.x, b.y, 24, 2.8, Math.sin(b.tick * 0.05) * 1.5, c, 4.4);
      }
      if (b.tick % 32 === 0) spawnAimedDanmaku(f, b.x, b.y, 7, 0.42, 3.7, "#ffffff", 4.5);
    }
  }
});
