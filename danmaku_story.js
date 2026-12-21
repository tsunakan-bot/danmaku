// 連なり編隊（5〜6体が一定間隔で同じルートを列になって飛来）
function spawnFairyTrain(f, count, startX, vx, vy, hp, ways, bSpeed) {
  for (let i = 0; i < count; i++) {
    f.enemies.push({
      x: startX - vx * i * 18,
      y: -15 - vy * i * 18,
      vx, vy, hp, tick: -i * 10, fireInt: 52, ways, bSpeed
    });
  }
}

function updateStoryProgress(f) {
  const st = DanmakuStageManager.get(gameState.stageIdx);
  const lv = gameState.stageIdx;
  if (f.spellCutin > 0) f.spellCutin--;

  if (f.clearTimer > 0) {
    f.clearTimer--;
    if (f.clearTimer <= 0) {
      finishGame(true, `${st.bossName} 撃破！ SCORE: ${f.score} / GRAZE: ${f.graze}`);
    }
    return;
  }

  // 1. 道中前半：連なり妖精編隊
  if (!f.boss && f.waveTimer < 520) {
    if (f.waveTimer % 125 === 20) {
      const fromLeft = (Math.floor(f.waveTimer / 125) % 2 === 0);
      spawnFairyTrain(f, 6, fromLeft ? 45 : FW - 45, fromLeft ? 1.15 : -1.15, 1.85, st.fairyHp, 1 + lv, st.bulletSpeed);
    }
  }
  // 2. 中ボス出現（通常→1スペル）
  else if (!f.boss && !f.midBossDone) {
    f.midBossDone = true;
    f.boss = {
      x: FW / 2, y: 110, hp: st.midBossHp, maxHp: st.midBossHp,
      name: "中ボス・" + st.midBossName, spell: st.midSpell,
      isMid: true, isSpell: false, phase: 0, maxSpells: 1, tick: 0, col: "#74b9ff"
    };
  }
  // 3. 道中後半：連なり編隊＋大妖精
  else if (!f.boss && f.midBossDone && f.waveTimer < 1100) {
    if (f.waveTimer % 130 === 30) {
      const fromLeft = (Math.floor(f.waveTimer / 130) % 2 === 0);
      spawnFairyTrain(f, 5, fromLeft ? 55 : FW - 55, fromLeft ? 1.0 : -1.0, 1.95, st.fairyHp + 4, 2 + lv, st.bulletSpeed);
      f.enemies.push({
        x: FW / 2 + (fromLeft ? -50 : 50), y: -20, vx: 0, vy: 0.85,
        hp: st.bigFairyHp, r: 20, big: true, circle: true,
        tick: 0, fireInt: 48, ways: 12 + lv * 2, bSpeed: st.bulletSpeed
      });
    }
  }
  // 4. ステージボス出現（通常→3種類のスペル）
  else if (!f.boss && f.midBossDone) {
    startBgm("boss");
    f.boss = {
      x: FW / 2, y: 115, hp: st.bossHp, maxHp: st.bossHp,
      name: st.bossName, spell: "",
      isMid: false, isSpell: false, phase: 0, maxSpells: 3, tick: 0, col: st.bossColor
    };
  }

  if (f.boss) {
    const b = f.boss;
    b.tick++;
    b.x = FW / 2 + Math.sin(b.tick * 0.025) * 90;
    const ratio = b.hp / b.maxHp;

    if (b.isMid) {
      const nextPhase = ratio <= 0.50 ? 1 : 0;
      if (nextPhase > b.phase) {
        b.phase = nextPhase; b.isSpell = true;
        f.spellCutin = 135; f.spellCutinText = b.spell;
        playSe("item");
      }
      if (st.updateMidBossDanmaku) st.updateMidBossDanmaku(f, b);
    } else {
      const nextPhase = ratio <= 0.25 ? 3 : ratio <= 0.50 ? 2 : ratio <= 0.75 ? 1 : 0;
      if (nextPhase > b.phase) {
        b.phase = nextPhase; b.isSpell = true; b.spell = st.spells.at(nextPhase - 1) || "";
        f.spellCutin = 135; f.spellCutinText = b.spell;
        playSe("item");
      }
      if (st.updateBossDanmaku) st.updateBossDanmaku(f, b);
    }

    for (let i = f.pBullets.length - 1; i >= 0; i--) {
      const pb = f.pBullets.at(i);
      if (Math.hypot(pb.x - b.x, pb.y - b.y) < 26) {
        b.hp -= pb.dmg; f.score += 20; f.pBullets.splice(i, 1);
      }
    }

    if (b.hp <= 0) {
      if (b.isMid) {
        f.score += 2500;
        for (let k = -2; k <= 2; k++) f.items.push({ x: b.x + k * 14, y: b.y, vy: -2.0 });
        f.boss = null;
      } else {
        f.score += 5000;
        for (let k = -3; k <= 3; k++) f.items.push({ x: b.x + k * 14, y: b.y, vy: -2.2 });
        f.boss = null;
        f.clearTimer = 95;
      }
    }
  }
}
