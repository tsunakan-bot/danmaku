function drawFieldEffects(f, st) {
  const grad = ctx.createLinearGradient(0, 0, 0, FH);
  grad.addColorStop(0, st.bgTop);
  grad.addColorStop(1, st.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FW, FH);

  if (f.boss && f.boss.isSpell) {
    ctx.save();
    ctx.translate(f.boss.x, f.boss.y);
    ctx.rotate(f.boss.tick * 0.02);
    ctx.strokeStyle = "rgba(255, 118, 117, 0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(-42, -42, 84, 84);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-42, -42, 84, 84);
    ctx.restore();
  }

  if (f.bombFlash > 0) {
    ctx.strokeStyle = "rgba(255, 234, 167, 0.85)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(f.px, f.py, (46 - f.bombFlash) * 11, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (f.spellCutin > 0 && f.spellCutinText) {
    const slideX = Math.max(0, (f.spellCutin - 115) * 16);
    ctx.fillStyle = "rgba(20, 5, 35, 0.85)";
    ctx.fillRect(10 + slideX, 155, FW - 20, 48);
    ctx.strokeStyle = "#ffeaa7";
    ctx.lineWidth = 2;
    ctx.strokeRect(10 + slideX, 155, FW - 20, 48);
    ctx.fillStyle = "#ff7675";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("✦ SPELL CARD ATTACK ✦", 22 + slideX, 172);
    ctx.fillStyle = "#ffeaa7";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(f.spellCutinText, 22 + slideX, 193);
  }
}

function drawField(f, ox, oy, scale, label) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(0, 0, FW, FH);
  ctx.clip();

  drawFieldEffects(f, DanmakuStageManager.get(gameState.stageIdx));

  for (const it of f.items) {
    ctx.fillStyle = "#ff4757";
    ctx.fillRect(it.x - 7, it.y - 7, 14, 14);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("P", it.x - 4, it.y + 4);
  }

  for (const b of f.pBullets) {
    ctx.fillStyle = b.col;
    ctx.fillRect(b.x - (b.w || 3) / 2, b.y - 8, b.w || 3, 14);
  }

  for (const e of f.enemies) {
    ctx.fillStyle = e.big ? "#fd79a8" : "#70a1ff";
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r || 12, 0, Math.PI * 2);
    ctx.fill();
  }

  if (f.boss) {
    ctx.fillStyle = f.boss.col;
    ctx.beginPath();
    ctx.arc(f.boss.x, f.boss.y, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(16, 44, FW - 32, 7);
    ctx.fillStyle = f.boss.isSpell ? "#ff4757" : "#ffeaa7";
    ctx.fillRect(16, 44, (FW - 32) * Math.max(0, f.boss.hp / f.boss.maxHp), 7);

    const stars = "★".repeat(Math.max(0, (f.boss.maxSpells || 1) - (f.boss.phase || 0)));
    ctx.fillStyle = f.boss.isSpell ? "#ff7675" : "#ffeaa7";
    ctx.font = "bold 11px sans-serif";
    const head = stars ? `[${stars}] ` : "";
    ctx.fillText(f.boss.isSpell ? `${head}スペル発動: ${f.boss.spell}` : `${head}${f.boss.name}`, 16, 65);
  }

  const sType = SHOT_TYPES.at(f.shotIdx) || SHOT_TYPES.at(0);
  ctx.fillStyle = sType.subColor;
  for (const op of getOptionPositions(f, f.isPlayer && gameState.slow)) {
    ctx.beginPath();
    ctx.arc(op.x, op.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (f.invuln === 0 || Math.floor(f.invuln / 4) % 2 === 0) {
    ctx.fillStyle = sType.color;
    ctx.beginPath();
    ctx.moveTo(f.px, f.py - 14);
    ctx.lineTo(f.px - 11, f.py + 11);
    ctx.lineTo(f.px + 11, f.py + 11);
    ctx.closePath();
    ctx.fill();
  }

  if (f.isPlayer && gameState.slow) {
    ctx.fillStyle = "#ff0000";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(f.px, f.py, 4.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const eb of f.eBullets) {
    ctx.fillStyle = eb.col;
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, eb.r * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, 0, FW, 38);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 12px sans-serif";
  ctx.fillText(`${label}  残機:${"♥".repeat(Math.max(0, f.hp))}`, 8, 15);
  ctx.fillStyle = f.power >= 1.0 ? "#ffeaa7" : "#aaa";
  ctx.fillText(`POWER: ${f.power.toFixed(2)} / 4.00 (霊撃1.00)`, 8, 31);
  ctx.fillStyle = "#81ecec";
  ctx.fillText(`SCORE:${f.score}`, FW - 115, 15);
  if (gameState.mode !== "story") {
    ctx.fillStyle = "#fd79a8";
    ctx.fillText(`ATK:${f.charge}%`, FW - 115, 31);
  }

  ctx.strokeStyle = "#6c5ce7";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, FW, FH);
  ctx.restore();
}
