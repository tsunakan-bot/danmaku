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
  myField = createField(true, currentShotIdx); rivalField = null;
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
  const st = STAGES.at(gameState.stageIdx) || STAGES.at(0);
  const lv = gameState.stageIdx;

  if (!f.boss && f.waveTimer < 480) {
    if (f.waveTimer % 46 === 0) {
      const side = Math.random() < 0.5 ? 45 : FW - 45;
      f.enemies.push({ x: side, y: -15, vx: side < 180 ? 1.2 : -1.2, vy: 1.6, hp: 38 + lv * 12, tick: 0, fireInt: 45, ways: 2 + lv, bSpeed: 2.6 + lv * 0.25 });
    }
  } else if (!f.boss && !f.midBossDone) {
    f.midBossDone = true; f.eBullets.length = 0;
    f.boss = { x: FW / 2, y: 110, hp: st.midBossHp, maxHp: st.midBossHp, name: st.midBossName, isMid: true, tick: 0 };
  } else if (f.boss && f.boss.isMid) {
    f.boss.tick++;
    if (f.boss.tick % 32 === 0) spawnCircleDanmaku(f, f.boss.x, f.boss.y, 14 + lv * 3, 2.2 + lv * 0.2, f.boss.tick * 0.08, "#81ecec", 4.2);
    if (f.boss.hp <= 0) {
      f.score += 2500;
      for (let d = -1; d <= 1; d++) f.items.push({ x: f.boss.x + d * 18, y: f.boss.y, vy: -1.5 });
      f.boss = null; f.eBullets.length = 0; f.waveTimer = 481;
    }
  } else if (!f.boss && f.waveTimer >= 481 && f.waveTimer < 960) {
    if (f.waveTimer % 42 === 0) {
      f.enemies.push({ x: Math.random() * (FW - 60) + 30, y: -15, vx: 0, vy: 1.8, hp: 45 + lv * 15, tick: 0, fireInt: 40, big: true, ways: 3 + lv, bSpeed: 2.9 + lv * 0.2 });
    }
  } else if (!f.boss && f.waveTimer >= 960) {
    f.eBullets.length = 0;
    f.boss = { x: FW / 2, y: 115, hp: st.bossHp, maxHp: st.bossHp, name: st.bossName, spell: st.spellName, isMid: false, tick: 0 };
    startBgm("boss");
  } else if (f.boss && !f.boss.isMid) {
    f.boss.tick++;
    f.boss.x = FW / 2 + Math.sin(f.boss.tick * 0.035) * 85;
    if (f.boss.tick % 24 === 0) spawnAimedDanmaku(f, f.boss.x, f.boss.y, 5 + lv * 2, 0.42, 3.1 + lv * 0.3, st.bossColor, 4.5);
    if (f.boss.tick % 58 === 0) spawnCircleDanmaku(f, f.boss.x, f.boss.y, 18 + lv * 4, 2.5 + lv * 0.2, f.boss.tick * 0.05, "#ffeaa7", 4.5);
    if (f.boss.hp <= 0) {
      finishGame(true, `STAGE ${gameState.stageIdx + 1} CLEAR! SCORE: ${f.score} / GRAZE: ${f.graze}`);
    }
  }
}

function handlePlayerHit() {
  if (myField.invuln > 0) return;
  if (myField.power >= 1.00) {
    triggerFujinBomb(myField);
  } else {
    myField.hp--;
    myField.invuln = 120;
    playSe("hit");
    if (myField.hp <= 0) {
      finishGame(false, `SCORE: ${myField.score} / GRAZE: ${myField.graze}`);
    }
  }
}

function gameLoop() {
  if (gameState.running && myField) {
    gameState.slow = keys["ShiftLeft"] || keys["ShiftRight"];
    const spd = gameState.slow ? 2.1 : 4.4;
    let dx = 0, dy = 0;
    if (keys["ArrowLeft"] || keys["KeyA"]) dx -= 1;
    if (keys["ArrowRight"] || keys["KeyD"]) dx += 1;
    if (keys["ArrowUp"] || keys["KeyW"]) dy -= 1;
    if (keys["ArrowDown"] || keys["KeyS"]) dy += 1;
    if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
    myField.px = Math.max(14, Math.min(FW - 14, myField.px + dx * spd));
    myField.py = Math.max(24, Math.min(FH - 18, myField.py + dy * spd));

    myField.fireTick++;
    if (myField.fireTick % 5 === 0) firePlayerShots(myField);

    updateFieldPhysics(myField, gameState.slow, handlePlayerHit);
    if (gameState.mode === "story") updateStoryProgress(myField);

    if (rivalField) {
      if (gameState.mode === "cpu") {
        rivalField.px = FW / 2 + Math.sin(performance.now() * 0.002) * 70;
        rivalField.fireTick++;
        if (rivalField.fireTick % 6 === 0) firePlayerShots(rivalField);
        updateFieldPhysics(rivalField, false, () => {});
        if (myField.charge >= 100) {
          myField.charge = 0;
          spawnCircleDanmaku(rivalField, rivalField.px, rivalField.py, 16, 2.7, 0, "#ff7675", 4.3);
        }
        if (rivalField.charge >= 100) {
          rivalField.charge = 0;
          spawnCircleDanmaku(myField, myField.px, myField.py, 16, 2.7, 0, "#ff7675", 4.3);
        }
      } else if (gameState.mode === "online") {
        gameState.netSyncTick++;
        if (gameState.netSyncTick % 6 === 0) sendDanmakuNetState();
        updateFieldPhysics(rivalField, false, () => {});
      }
    }
  }

  drawGameScene();
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
