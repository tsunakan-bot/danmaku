const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

let currentShotIdx = 0;
let myField = null;
let rivalField = null;

const gameState = {
  running: false,
  mode: "story",
  stageIdx: 0,
  slow: false,
  netSyncTick: 0
};

function selectShotType(idx) {
  currentShotIdx = idx;
  for (let i = 0; i < 3; i++) {
    const el = document.getElementById("shot-" + i);
    if (el) el.classList.toggle("active", i === idx);
  }
}

function startStoryMode(stageIdx) {
  cleanupDanmakuNet();
  gameState.mode = "story";
  gameState.stageIdx = stageIdx;
  gameState.running = true;
  myField = createField(true, currentShotIdx);
  rivalField = null;
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("result-screen").style.display = "none";
}

function startCpuVersus() {
  cleanupDanmakuNet();
  gameState.mode = "cpu";
  gameState.running = true;
  myField = createField(true, currentShotIdx);
  rivalField = createField(false, (currentShotIdx + 1) % 3);
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("result-screen").style.display = "none";
}

function startOnlineVersus(rivalShotIdx) {
  gameState.mode = "online";
  gameState.running = true;
  myField = createField(true, currentShotIdx);
  rivalField = createField(false, rivalShotIdx);
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("result-screen").style.display = "none";
}

function finishGame(isWin, detailText) {
  gameState.running = false;
  document.getElementById("res-icon").textContent = isWin ? "🎉" : "💫";
  document.getElementById("res-title").textContent = isWin ? "VICTORY / CLEAR!" : "ピチュン… (GAME OVER)";
  document.getElementById("res-detail").textContent = detailText;
  document.getElementById("result-screen").style.display = "flex";
}

function backToMenu() {
  cleanupDanmakuNet();
  gameState.running = false;
  document.getElementById("result-screen").style.display = "none";
  document.getElementById("menu-screen").style.display = "flex";
  setDmStatus("通信待機中（4桁IDで友達と対戦）");
}

const keys = {};
window.addEventListener("keydown", e => {
  keys[e.code] = true;
  if (gameState.running && (e.code === "KeyX" || e.code === "Space")) {
    triggerFujinBomb(myField);
  }
});
window.addEventListener("keyup", e => { keys[e.code] = false; });

const padMove = document.getElementById("pad-move");
let padTouchId = null, padPrev = { x: 0, y: 0 };
padMove.addEventListener("touchstart", e => {
  const t = e.changedTouches[0];
  padTouchId = t.identifier;
  padPrev = { x: t.clientX, y: t.clientY };
});
padMove.addEventListener("touchmove", e => {
  if (!gameState.running || !myField) return;
  for (const t of e.changedTouches) {
    if (t.identifier === padTouchId) {
      const dx = t.clientX - padPrev.x;
      const dy = t.clientY - padPrev.y;
      padPrev = { x: t.clientX, y: t.clientY };
      const mult = gameState.slow ? 0.55 : 1.15;
      myField.px = Math.max(14, Math.min(FW - 14, myField.px + dx * mult));
      myField.py = Math.max(24, Math.min(FH - 18, myField.py + dy * mult));
    }
  }
});
padMove.addEventListener("touchend", () => { padTouchId = null; });

const btnSlow = document.getElementById("btn-slow");
btnSlow.addEventListener("touchstart", e => { e.preventDefault(); gameState.slow = true; btnSlow.classList.add("active"); });
btnSlow.addEventListener("touchend", () => { gameState.slow = false; btnSlow.classList.remove("active"); });
document.getElementById("btn-bomb").addEventListener("touchstart", e => {
  e.preventDefault();
  if (gameState.running && myField) triggerFujinBomb(myField);
});

function updateStoryProgress(f) {
  const st = STAGES.at(gameState.stageIdx) || STAGES.at(0);
  if (!f.boss && f.waveTimer < 720) {
    if (f.waveTimer % 50 === 0) {
      const side = Math.random() < 0.5 ? 50 : FW - 50;
      f.enemies.push({ x: side, y: -15, vx: side < 180 ? 1.1 : -1.1, vy: 1.5, hp: 40, tick: 0, fireInt: 45, ways: 3, bSpeed: 2.7 });
    }
  } else if (!f.boss) {
    f.eBullets.length = 0;
    f.boss = { x: FW / 2, y: 115, hp: st.bossHp, maxHp: st.bossHp, tick: 0, name: st.bossName, spell: st.spellName, col: st.bossColor };
  }

  if (f.boss) {
    const b = f.boss;
    b.tick++;
    b.x = FW / 2 + Math.sin(b.tick * 0.025) * 95;

    if (b.tick % 24 === 0) {
      spawnCircleDanmaku(f, b.x, b.y, 16, 2.4, b.tick * 0.08, "#ff7675", 4.5);
    }
    if (b.tick % 55 === 0) {
      spawnAimedDanmaku(f, b.x, b.y, 5, 0.45, 3.3, "#74b9ff", 4.8);
    }

    for (let i = f.pBullets.length - 1; i >= 0; i--) {
      const pb = f.pBullets.at(i);
      if (Math.hypot(pb.x - b.x, pb.y - b.y) < 26) {
        b.hp -= pb.dmg;
        f.score += 20;
        f.pBullets.splice(i, 1);
      }
    }

    if (b.hp <= 0) {
      f.score += 5000;
      finishGame(true, `${st.spellName} 撃破！ SCORE: ${f.score} / GRAZE: ${f.graze}`);
    }
  }
}

function handleMyHit() {
  myField.hp--;
  myField.invuln = 120;
  myField.eBullets.length = 0;
  if (myField.hp <= 0) {
    if (gameState.mode === "online") sendDmNet({ type: "lose" });
    finishGame(false, `SCORE: ${myField.score} / GRAZE: ${myField.graze}`);
  }
}

function mainLoop() {
  requestAnimationFrame(mainLoop);
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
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
  if (myField.fireTick % sType.rate === 0) firePlayerShots(myField);

  updateFieldPhysics(myField, gameState.slow, handleMyHit);

  if (gameState.mode === "story") {
    updateStoryProgress(myField);
    const scale = Math.min(canvas.width / FW, canvas.height / FH);
    const ox = (canvas.width - FW * scale) / 2;
    const oy = (canvas.height - FH * scale) / 2;
    drawField(myField, ox, oy, scale, "PLAYER");
  } else {
    updateVsSpawner(myField);
    checkAndSendVsAttack(myField, rivalField, true);

    if (gameState.mode === "cpu" && rivalField) {
      updateVsSpawner(rivalField);
      updateCpuAi(rivalField);
      updateFieldPhysics(rivalField, false, () => {
        rivalField.hp--;
        rivalField.invuln = 120;
        rivalField.eBullets.length = 0;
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
    const leftX = halfW - FW * scale + 2;
    const rightX = canvas.width / 2 + 2;

    drawField(myField, leftX, oy, scale, "YOU");
    if (rivalField) drawField(rivalField, rightX, oy, scale, gameState.mode === "cpu" ? "CPU" : "RIVAL");
  }
}

mainLoop();
