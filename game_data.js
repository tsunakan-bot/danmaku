const SHOT_TYPES = [
  { name: "⛩️ 誘導型", color: "#ff7675", subColor: "#fd79a8", speed: 4.4, slowSpeed: 2.0, rate: 5, dmg: 14, mode: "homing" },
  { name: "⭐ 高火力", color: "#ffeaa7", subColor: "#74b9ff", speed: 4.9, slowSpeed: 2.2, rate: 4, dmg: 22, mode: "laser" },
  { name: "❄️ 拡散型", color: "#81ecec", subColor: "#55efc4", speed: 4.2, slowSpeed: 1.9, rate: 6, dmg: 12, mode: "spread" }
];

const STAGES = [
  {
    title: "Stage 1: 紅霧の湖", bgTop: "#1a0b2e", bgBottom: "#3d1238",
    midBossName: "湖の氷精・チルノ風", midBossHp: 520,
    bossName: "紅霧の吸血鬼・レミリア風", spellName: "紅符「スカーレット・輪舞曲」",
    bossHp: 1800, bossColor: "#ff4757"
  },
  {
    title: "Stage 2: 星屑の回廊", bgTop: "#09132e", bgBottom: "#1e2759",
    midBossName: "本の魔女・パチュリー風", midBossHp: 680,
    bossName: "星屑の魔法使い・マリス風", spellName: "星符「ギャラクシー・スパイラル」",
    bossHp: 2400, bossColor: "#feca57"
  },
  {
    title: "Stage 3: 永遠の満月楼", bgTop: "#140924", bgBottom: "#2c1654",
    midBossName: "狂気の月兎・ウドンゲ風", midBossHp: 850,
    bossName: "月の姫君・カグヤ風", spellName: "神宝「ブリリアント・ドラゴン弾」",
    bossHp: 3100, bossColor: "#a29bfe"
  }
];
