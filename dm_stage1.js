DanmakuStageManager.register({
  title: "Stage 1: 紅霧の湖（初級）",
  btnColor: "#c0392b",
  bgTop: "#1a0b2e", bgBottom: "#3d1238",
  fairyHp: 16, bigFairyHp: 200, bulletSpeed: 2.0,
  midBossName: "湖の氷精・チルノ風",
  midSpell: "氷符「アイシクルフォール」",
  midBossHp: 1800,
  bossName: "紅霧の吸血鬼・レミリア風",
  spells: [
    "紅符「スカーレット・輪舞曲」",
    "神槍「スピア・ザ・グングニル」",
    "紅魔「スカーレット・デビル」"
  ],
  bossHp: 6800, bossColor: "#ff4757",

  updateMidBossDanmaku(f, b) {
    if (b.phase === 0) {
      if (b.tick % 32 === 0) spawnCircleDanmaku(f, b.x, b.y, 12, 2.0, b.tick * 0.08, "#74b9ff", 4.2);
    } else {
      if (b.tick % 18 === 0) {
        spawnAimedDanmaku(f, b.x - 45, b.y + 10, 3, 0.5, 2.3, "#81ecec", 4.2);
        spawnAimedDanmaku(f, b.x + 45, b.y + 10, 3, 0.5, 2.3, "#81ecec", 4.2);
      }
    }
  },

  updateBossDanmaku(f, b) {
    if (b.phase === 0) {
      if (b.tick % 30 === 0) spawnCircleDanmaku(f, b.x, b.y, 14, 2.0, b.tick * 0.06, "#ff7675", 4.4);
      if (b.tick % 60 === 0) spawnAimedDanmaku(f, b.x, b.y, 3, 0.3, 2.5, "#ffeaa7", 4.5);
    } else if (b.phase === 1) {
      if (b.tick % 24 === 0) {
        spawnCircleDanmaku(f, b.x, b.y, 18, 2.2, b.tick * 0.08, "#ff4757", 4.5);
        spawnCircleDanmaku(f, b.x, b.y, 10, 1.6, -b.tick * 0.08, "#fd79a8", 4.2);
      }
    } else if (b.phase === 2) {
      if (b.tick % 28 === 0) spawnAimedDanmaku(f, b.x, b.y, 5, 0.22, 3.6, "#ff4757", 4.8);
      if (b.tick % 45 === 0) spawnCircleDanmaku(f, b.x, b.y, 12, 1.8, b.tick * 0.1, "#ffeaa7", 4.0);
    } else {
      if (b.tick % 18 === 0) spawnCircleDanmaku(f, b.x, b.y, 20, 2.4, b.tick * 0.11, "#ff4757", 4.4);
      if (b.tick % 42 === 0) spawnAimedDanmaku(f, b.x, b.y, 5, 0.45, 2.9, "#ffffff", 4.5);
    }
  }
});
