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
  startBgm("stage");
}

function startCpuVersus() {
  cleanupDanmakuNet();
  gameState.mode = "cpu";
  gameState.running = true;
  myField = createField(true, currentShotIdx);
  rivalField = createField(false, (currentShotIdx + 1) % 3);
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("result-screen").style.display = "none";
  startBgm("vs");
}

function startOnlineVersus(rivalShotIdx) {
  gameState.mode = "online";
  gameState.running = true;
  myField = createField(true, currentShotIdx);
  rivalField = createField(false, rivalShotIdx);
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("result-screen").style.display = "none";
  startBgm("vs");
}

function finishGame(isWin, detailText) {
  gameState.running = false;
  stopBgm();
  document.getElementById("res-icon").textContent = isWin ? "🎉" : "💫";
  document.getElementById("res-title").textContent = isWin ? "STAGE CLEAR!" : "ピチュン… (GAME OVER)";
  document.getElementById("res-detail").textContent = detailText;
  document.getElementById("result-screen").style.display = "flex";
}

function backToMenu() {
  cleanupDanmakuNet();
  stopBgm();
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
  initAudio();
  const t = e.changedTouches[0];
  padTouchId = t.identifier;
  padPrev = { x: t.clientX, y: t.clientY };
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
document.getElementById("btn-bomb").addEventListener("touchstart", e => {
  e.preventDefault();
  if (gameState.running && myField) triggerFujinBomb(myField);
});

function updateStoryProgress(f) {
  const st = STAGES.at(gameState.stageIdx) || STAGES.at(0);
  const lv = gameState.stageIdx;

  // 1. 道中前半
  if (!f.boss && f.waveTimer < 480) {
    if (f.waveTimer % 46 === 0) {
      const side = Math.random() < 0.5 ? 45 : FW - 45;
      f.enemies.push({ x: side, y: -15, vx: side < 180 ? 1.2 : -1.2, vy: 1.6, hp: 38 + lv * 12, tick: 0, fireInt: 45, ways: 2 + lv, bSpeed: 2.6 + lv * 0.25 });
    }
  }
  // 2. 中ボス出現
  else if (!f.boss && !f.midBossDone) {
    f.midBossDone = true;
    f.eBullets.length = 0;
    f.boss = { x: FW / 2, y: 110, hp: st.midBossHp, maxHp: st.midBossHp, tick: 0, isMid: true, spell: "中ボス・" + st.midBossName, col: "#74b9ff" };
  }
  // 3. 道中後半（大妖精＆編隊ラッシュ）
  else if (!f.boss && f.midBossDone && f.waveTimer < 1050) {
    if (f.waveTimer % 40 === 0) {
      const rx = 50 + Math.random() * (FW - 100);
      const isBig = f.waveTimer % 120 === 0;
      f.enemies.push({
        x: rx, y: -18, vx: 0, vy: isBig ? 0.9 : 1.8,
        hp: isBig ? 130 + lv * 30 : 42 + lv * 10,
        r: isBig ? 20 : 14, big: isBig, circle: isBig,
        tick: 0, fireInt: isBig ? 48 : 42, ways: isBig ? 12 : 3, bSpeed: 2.5 + lv * 0.2
      });
    }
  }
  // 4. ステージボス出現＆ボスBGM切替
  else if (!f.boss && f.midBossDone) {
    f.eBullets.length = 0;
    startBgm("boss");
    f.boss = { x: FW / 2, y: 115, hp: st.bossHp, maxHp: st.bossHp, tick: 0, isMid: false, spell: st.spellName, col: st.bossColor };
  }

  if (f.boss) {
    const b = f.boss;
    b.tick++;
    b.x = FW / 2 + Math.sin(b.tick * 0.025) * 95;

    if (b.isMid) {
      if (b.tick % 32 === 0) spawnCircleDanmaku(f, b.x, b.y, 12 + lv * 3, 2.3, b.tick * 0.1, "#74b9ff", 4.2);
    } else {
      if (b.tick % 22 === 0) spawnCircleDanmaku(f, b.x, b.y, 16 + lv * 4, 2.4 + lv * 0.15, b.tick * 0.08, "#ff7675", 4.5);
      if (b.tick % 50 === 0) spawnAimedDanmaku(f, b.x, b.y, 5 + lv, 0.45, 3.2 + lv * 0.2, "#ffeaa7", 4.8);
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
      if (b.isMid) {
        f.score += 2000;
        f.eBullets.length = 0;
        for (let k = -2; k <= 2; k++) f.items.push({ x: b.x + k * 14, y: b.y, vy: -2.2 });
        f.boss = null;
      } else {
        f.score += 5000;
        finishGame(true, `${st.spellName} 撃破！ SCORE: ${f.score} / GRAZE: ${f.graze}`);
      }
    }
  }
}

function handleMyHit() {
  playSe("hit");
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
