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
  myField.spellCutin = 0;
  myField.spellCutinText = "";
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
  setDmStatus("通信待機中（4桁ID対戦）");
}

const keys = {};
window.addEventListener("keydown", e => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  keys[e.code] = true;
  if (gameState.running && e.code === "KeyX") {
    triggerFujinBomb(myField);
  }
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

  // Shiftキーで低速モード
  if (keys["ShiftLeft"] || keys["ShiftRight"]) gameState.slow = true;
  else if (!btnSlow.classList.contains("active")) gameState.slow = false;

  // 矢印キーで移動（斜め移動も等速補正）
  const sType = SHOT_TYPES.at(myField.shotIdx) || SHOT_TYPES.at(0);
  const spd = gameState.slow ? sType.slowSpeed : sType.speed;
  let mx = 0, my = 0;
  if (keys["ArrowLeft"])  mx -= 1;
  if (keys["ArrowRight"]) mx += 1;
  if (keys["ArrowUp"])    my -= 1;
  if (keys["ArrowDown"])  my += 1;
  if (mx !== 0 && my !== 0) { mx *= 0.7071; my *= 0.7071; }
  myField.px = Math.max(14, Math.min(FW - 14, myField.px + mx * spd));
  myField.py = Math.max(24, Math.min(FH - 18, myField.py + my * spd));

  // PCはZキー押下中のみ発射、スマホは自動発射
  myField.fireTick++;
  const canFire = IS_PC_ENV ? Boolean(keys["KeyZ"]) : true;
  if (canFire && myField.fireTick % sType.rate === 0) {
    firePlayerShots(myField, gameState.slow);
  }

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
