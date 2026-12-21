DanmakuStageManager.register({
  title: "Stage 2: 星屑の回廊（中級）",
  btnColor: "#8e44ad",
  bgTop: "#09132e", bgBottom: "#1e2759",
  fairyHp: 20, bigFairyHp: 260, bulletSpeed: 2.5,
  midBossName: "本の魔女・パチュリー風",
  midSpell: "火水符「フロギスティック・レイン」",
  midBossHp: 1000,
  bossName: "星屑の魔法使い・マリス風",
  spells: [
    "星符「ギャラクシー・スパイラル」",
    "魔符「スターダスト・レヴァリエ」",
    "恋符「マスタースパーク・改」"
  ],
  bossHp: 3600, bossColor: "#feca57",

  updateMidBossDanmaku(f, b) {
    if (b.phase === 0) {
      if (b.tick % 26 === 0) spawnCircleDanmaku(f, b.x, b.y, 14, 2.3, b.tick * 0.09, "#a29bfe", 4.2);
    } else {
      if (b.tick % 28 === 0) spawnCircleDanmaku(f, b.x, b.y, 14, 2.2, b.tick * 0.07, "#ff7675", 4.4);
      if (b.tick % 12 === 0) {
        f.eBullets.push({ x: 20 + Math.random() * (FW - 40), y: 20, vx: 0, vy: 2.6, r: 4.2, col: "#74b9ff", grazed: false });
      }
    }
  },

  updateBossDanmaku(f, b) {
    if (b.phase === 0) {
      if (b.tick % 10 === 0) spawnCircleDanmaku(f, b.x, b.y, 3, 2.5, b.tick * 0.17, "#feca57", 4.2);
      if (b.tick % 50 === 0) spawnAimedDanmaku(f, b.x, b.y, 5, 0.45, 3.0, "#74b9ff", 4.5);
    } else if (b.phase === 1) {
      if (b.tick % 7 === 0) {
        spawnCircleDanmaku(f, b.x, b.y, 3, 2.7, b.tick * 0.21, "#ffeaa7", 4.2);
        spawnCircleDanmaku(f, b.x, b.y, 3, 2.3, -b.tick * 0.18, "#74b9ff", 4.0);
      }
    } else if (b.phase === 2) {
      if (b.tick % 36 === 0) spawnAimedDanmaku(f, b.x, b.y, 7, 0.68, 3.3, "#feca57", 4.6);
      if (b.tick % 10 === 0) {
        f.eBullets.push({ x: Math.random() * FW, y: 15, vx: (Math.random() - 0.5) * 1.4, vy: 2.8, r: 4.0, col: "#81ecec", grazed: false });
      }
    } else {
      if (b.tick % 5 === 0) spawnAimedDanmaku(f, b.x, b.y, 3, 0.14, 4.2, "#ffeaa7", 5.2);
      if (b.tick % 30 === 0) spawnCircleDanmaku(f, b.x, b.y, 18, 2.4, b.tick * 0.09, "#ff7675", 4.2);
    }
  }
});
