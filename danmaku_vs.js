function checkAndSendVsAttack(attacker, targetField, isMyField) {
  if (attacker.charge < 50) return;
  const level = attacker.charge >= 100 ? 2 : 1;
  attacker.charge = 0;

  if (dmOnline && isMyField) {
    sendDmNet({ type: "attack", level });
  } else if (targetField) {
    spawnRivalAttack(targetField, level);
  }
}

function spawnRivalAttack(f, level) {
  const cx = 50 + Math.random() * (FW - 100);
  if (level === 1) {
    spawnCircleDanmaku(f, cx, 70, 14, 2.5, Math.random() * Math.PI, "#a29bfe", 4.5);
    spawnAimedDanmaku(f, cx, 70, 3, 0.35, 3.2, "#fd79a8", 4.8);
  } else {
    spawnCircleDanmaku(f, FW / 2, 85, 22, 2.3, 0, "#ffeaa7", 4.8);
    spawnCircleDanmaku(f, FW / 2, 85, 22, 3.1, 0.14, "#ff7675", 4.5);
    spawnAimedDanmaku(f, cx, 60, 5, 0.5, 3.6, "#55efc4", 5.0);
  }
}

function updateVsSpawner(f) {
  if (f.waveTimer % 55 === 0) {
    const x = 35 + Math.random() * (FW - 70);
    f.enemies.push({
      x, y: -15, vx: (Math.random() - 0.5) * 1.2, vy: 1.65,
      hp: 36, tick: 0, fireInt: 52, ways: 2, bSpeed: 2.6
    });
  }
}

function updateCpuAi(cpu) {
  let dangerX = 0, dangerY = 0;
  let nearCount = 0;
  for (const eb of cpu.eBullets) {
    const dx = cpu.px - eb.x;
    const dy = cpu.py - eb.y;
    const d = Math.hypot(dx, dy);
    if (d < 85 && d > 0.1) {
      dangerX += (dx / d) * (85 - d);
      dangerY += (dy / d) * (85 - d);
      if (d < 22) nearCount++;
    }
  }

  if (nearCount >= 3 && cpu.power >= 1.00) {
    triggerFujinBomb(cpu);
  }

  if (Math.hypot(dangerX, dangerY) > 2) {
    const ang = Math.atan2(dangerY, dangerX);
    cpu.px += Math.cos(ang) * 3.2;
    cpu.py += Math.sin(ang) * 2.4;
  } else {
    const targetX = cpu.enemies.length > 0 ? cpu.enemies.at(0).x : FW / 2 + Math.sin(cpu.waveTimer * 0.04) * 90;
    cpu.px += Math.sign(targetX - cpu.px) * 2.2;
    cpu.py += ((FH - 80) - cpu.py) * 0.08;
  }

  cpu.px = Math.max(18, Math.min(FW - 18, cpu.px));
  cpu.py = Math.max(FH * 0.45, Math.min(FH - 24, cpu.py));

  cpu.fireTick++;
  if (cpu.fireTick % 6 === 0) firePlayerShots(cpu);
}
