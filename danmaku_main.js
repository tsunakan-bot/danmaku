const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

let currentShotIdx = 0, myField = null, rivalField = null;
const gameState = { running: false, mode: "story", stageIdx: 0, slow: false, netSyncTick: 0 };

function selectShotType(idx) {
  currentShotIdx = idx;
  for (let i = 0; i < 3; i++) {
    const el = document.getElementById("shot-" + i);
    if (el) el.classList.toggle("active", i === idx);
  }
}

function startStoryMode(stageIdx) {
  cleanupDanmakuNet();
  gameState.mode = "story"; gameState.stageIdx = stageIdx; gameState.running = true;
  myField = createField(true, currentShotIdx);
  myField.clearTimer = 0;
  rivalField = null;
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("result-screen").style.display = "none";
  startBgm("stage");
}

function startCpuVersus() {
  cleanupDanmakuNet();
  gameState.mode = "cpu"; gameState.running = true;
  myField = createField(true, currentShotIdx);
  rivalField = createField(false, (currentShotIdx + 1) % 3);
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("result-screen").style.display = "none";
  startBgm("vs");
}

function startOnlineVersus(rivalShotIdx) {
  gameState.mode = "online"; gameState.running = true;
  myField = createField(true, currentShotIdx);
  rivalField = createField(false, rivalShotIdx);
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("result-screen").style.display = "none";
  startBgm("vs");
}

function finishGame(isWin, detailText) {
  gameState.running = false; stopBgm();
  document.getElementById("res-icon").textContent = isWin ? "🎉" : "💫";
  document.getElementById("res-title").textContent = isWin ? "STAGE CLEAR!" : "ピチュン… (GAME OVER)";
  document.getElementById("res-detail").textContent = detailText;
  document.getElementById("result-screen").style.display = "flex";
}

function backToMenu() {
  cleanupDanmakuNet(); stopBgm(); gameState.running = false;
  document.getElementById("result-screen").style.display = "none";
  document.getElementById("menu-screen").style.display = "flex";
  setDmStatus("通信待機中（4桁IDで友達と対戦）");
}

const keys = {};
window.addEventListener("keydown", e => {
  keys[e.code] = true;
  if (gameState.running && (e.code === "KeyX" || e.code === "Space")) triggerFujinBomb(myField);
});
window.addEventListener("keyup", e => { keys[e.code] = false; });

const padMove = document.getElementById("pad-move");
let padTouchId = null, padPrev = { x: 0, y: 0 };
padMove.addEventListener("touchstart", e => {
  initAudio();
  const t = e.changedTouches[0];
  padTouchId = t.identifier; padPrev = { x: t.clientX, y: t.clientY };
});
padMove.addEventListener("touchmove", e => {
  if (!gameState.running || !myField) return;
  for (const t of e.changedTouches) {
    if (t.identifier === padTouchId) {
      const mult = gameState.slow ? 0.55 : 1.15;
      myField.px = Math.max(14, Math.min(FW - 14, myField.px + (t.clientX - padPrev.x) * mult));
      myField.py = Math.max(24, Math.min(FH - 18, myField.py + (t.clientY - padPrev.y) * mult));
      padPrev = { x: t.clientX, y: t.clientY };
    }
  }
});
padMove.addEventListener("touchend", () => { padTouchId = null; });

const btnSlow = document.getElementById("btn-slow");
btnSlow.addEventListener("touchstart", e => { e.preventDefault(); gameState.slow = true; btnSlow.classList.add("active"); });
btnSlow.addEventListener("touchend", () => { gameState.slow = false; btnSlow.classList.remove("active"); });
document.getElementById("btn-bomb").addEventListener("touchstart", e => { e.preventDefault(); if (gameState.running && myField) triggerFujinBomb(myField); });

function updateStoryProgress(f) {
  const st = DanmakuStageManager.get(gameState.stageIdx);
  const lv = gameState.stageIdx;

  // ステージボス撃破後の余韻カウント（残った弾が飛び続ける）
  if (f.clearTimer > 0) {
    f.clearTimer--;
    if (f.clearTimer <= 0) {
      finishGame(true, `${st.bossName} 撃破！ SCORE: ${f.score} / GRAZE: ${f.graze}`);
    }
    return;
  }

  if (!f.boss && f.waveTimer < 460) {
    if (f.waveTimer % 36 === 0) {
      const side = Math.random() < 0.5 ? 45 : FW - 45;
      f.enemies.push({ x: side, y: -15, vx: side < 180 ? 1.3 : -1.3, vy: 1.7, hp: st.fairyHp, tick: 0, fireInt: 46, ways: 1 + lv, bSpeed: st.bulletSpeed });
    }
  } else if (!f.boss && !f.midBossDone) {
    f.midBossDone = true;
    f.boss = {
      x: FW / 2, y: 110, hp: st.midBossHp, maxHp: st.midBossHp,
      name: "中ボス・" + st.midBossName, spell: st.midSpell,
      isMid: true, isSpell: false, phase: 0, maxSpells: 1, tick: 0, col: "#74b9ff"
    };
  } else if (!f.boss && f.midBossDone && f.waveTimer < 1020) {
    if (f.waveTimer % 34 === 0) {
      const rx = 50 + Math.random() * (FW - 100);
      const isBig = f.waveTimer % 136 === 0;
      f.enemies.push({
        x: rx, y: -18, vx: 0, vy: isBig ? 0.85 : 1.85,
        hp: isBig ? st.bigFairyHp : st.fairyHp + 4,
        r: isBig ? 20 : 12, big: isBig, circle: isBig,
        tick: 0, fireInt: isBig ? 48 : 42, ways: isBig ? 12 + lv * 2 : 2 + lv, bSpeed: st.bulletSpeed
      });
    }
  } else if (!f.boss && f.midBossDone) {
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
      if (nextPhase > b.phase) { b.phase = nextPhase; b.isSpell = true; playSe("item"); }
      if (st.updateMidBossDanmaku) st.updateMidBossDanmaku(f, b);
    } else {
      const nextPhase = ratio <= 0.25 ? 3 : ratio <= 0.50 ? 2 : ratio <= 0.75 ? 1 : 0;
      if (nextPhase > b.phase) {
        b.phase = nextPhase; b.isSpell = true; b.spell = st.spells.at(nextPhase - 1) || "";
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

function handleMyHit() {
  playSe("hit");
  myField.hp--; myField.invuln = 120; myField.eBullets.length = 0;
  if (myField.hp <= 0) {
    if (gameState.mode === "online") sendDmNet({ type: "lose" });
    finishGame(false, `SCORE: ${myField.score} / GRAZE: ${myField.graze}`);
  }
}

function mainLoop() {
  requestAnimationFrame(mainLoop);
  canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!gameState.running || !myField) return;

  if (keys["ShiftLeft"] || keys["ShiftRight"]) gameState.slow = true;
  else if (!btnSlow.classList.contains("active")) gameState.slow = false;

  const sType = SHOT_TYPES.at(myField.shotIdx) || SHOT_TYPES.at(0);
  const spd = gameState.slow ? sType.slowSpeed : sType.speed;
  if (keys["ArrowLeft"] || keys["KeyA"]) myField.px -= spd;
  if (keys["ArrowRight"] || keys["KeyD"]) myField.px += spd;
  if (keys["ArrowUp"] || keys["KeyW"]) myField.py -= spd;
  if (keys["ArrowDown"] || keys["KeyS"]) myField.py += spd;
  myField.px = Math.max(14, Math.min(FW - 14, myField.px));
  myField.py = Math.max(24, Math.min(FH - 18, myField.py));

  myField.fireTick++;
  if (myField.fireTick % sType.rate === 0) firePlayerShots(myField, gameState.slow);
  updateFieldPhysics(myField, gameState.slow, handleMyHit);

  if (gameState.mode === "story") {
    updateStoryProgress(myField);
    const scale = Math.min(canvas.width / FW, canvas.height / FH);
    drawField(myField, (canvas.width - FW * scale) / 2, (canvas.height - FH * scale) / 2, scale, "PLAYER");
  } else {
    updateVsSpawner(myField);
    checkAndSendVsAttack(myField, rivalField, true);
    if (gameState.mode === "cpu" && rivalField) {
      updateVsSpawner(rivalField); updateCpuAi(rivalField);
      updateFieldPhysics(rivalField, false, () => {
        rivalField.hp--; rivalField.invuln = 120; rivalField.eBullets.length = 0;
        if (rivalField.hp <= 0) finishGame(true, `CPUを撃破！ SCORE: ${myField.score}`);
      });
      checkAndSendVsAttack(rivalField, myField, false);
    } else if (gameState.mode === "online") {
      gameState.netSyncTick++;
      if (gameState.netSyncTick % 3 === 0) {
        sendDmNet({ type: "state", px: myField.px, py: myField.py, hp: myField.hp, charge: myField.charge, score: myField.score });
      }
    }
    const halfW = canvas.width / 2 - 4;
    const scale = Math.min(halfW / FW, canvas.height / FH);
    const oy = (canvas.height - FH * scale) / 2;
    drawField(myField, halfW - FW * scale + 2, oy, scale, "YOU");
    if (rivalField) drawField(rivalField, canvas.width / 2 + 2, oy, scale, gameState.mode === "cpu" ? "CPU" : "RIVAL");
  }
}

mainLoop();
