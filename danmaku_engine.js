const FW = 360, FH = 600;

function createField(isPlayer, shotIdx) {
  return {
    isPlayer, shotIdx, px: FW / 2, py: FH - 75,
    hp: 3, power: 2.00, score: 0, graze: 0, charge: 0,
    invuln: 0, bombFlash: 0, fireTick: 0,
    pBullets: [], eBullets: [], enemies: [], items: [],
    boss: null, midBossDone: false, waveTimer: 0
  };
}

function triggerFujinBomb(f) {
  if (f.power < 1.00 || f.bombFlash > 0) return false;
  f.power = Math.max(0, Math.round((f.power - 1.00) * 100) / 100);
  f.invuln = 150;
  f.bombFlash = 45;
  if (f.isPlayer) playSe("bomb");
  f.score += f.eBullets.length * 50;
  f.eBullets.length = 0;
  if (f.boss) f.boss.hp -= 280;
  for (let i = f.enemies.length - 1; i >= 0; i--) f.enemies.at(i).hp -= 140;
  return true;
}

function firePlayerShots(f) {
  if (f.isPlayer && f.fireTick % 10 === 0) playSe("shot");
  const st = SHOT_TYPES.at(f.shotIdx) || SHOT_TYPES.at(0);
  const lv = Math.floor(f.power);

  if (st.mode === "homing") {
    f.pBullets.push({ x: f.px - 7, y: f.py - 12, vx: 0, vy: -11, dmg: st.dmg, col: st.color, homing: false });
    f.pBullets.push({ x: f.px + 7, y: f.py - 12, vx: 0, vy: -11, dmg: st.dmg, col: st.color, homing: false });
    if (lv >= 1) {
      f.pBullets.push({ x: f.px - 18, y: f.py, vx: -1.8, vy: -9.5, dmg: st.dmg * 0.7, col: st.subColor, homing: true });
      f.pBullets.push({ x: f.px + 18, y: f.py, vx:  1.8, vy: -9.5, dmg: st.dmg * 0.7, col: st.subColor, homing: true });
    }
    if (lv >= 3) {
      f.pBullets.push({ x: f.px - 28, y: f.py + 4, vx: -3.2, vy: -8.5, dmg: st.dmg * 0.7, col: st.subColor, homing: true });
      f.pBullets.push({ x: f.px + 28, y: f.py + 4, vx:  3.2, vy: -8.5, dmg: st.dmg * 0.7, col: st.subColor, homing: true });
    }
  } else if (st.mode === "laser") {
    f.pBullets.push({ x: f.px, y: f.py - 16, vx: 0, vy: -13, dmg: st.dmg * (1 + lv * 0.15), col: st.color, w: 6 + lv * 2 });
    if (lv >= 2) {
      f.pBullets.push({ x: f.px - 15, y: f.py - 6, vx: 0, vy: -12, dmg: st.dmg * 0.55, col: st.subColor, w: 4 });
      f.pBullets.push({ x: f.px + 15, y: f.py - 6, vx: 0, vy: -12, dmg: st.dmg * 0.55, col: st.subColor, w: 4 });
    }
  } else {
    const spreadCount = 3 + Math.min(4, lv);
    for (let i = 0; i < spreadCount; i++) {
      const ang = -Math.PI / 2 + (i - (spreadCount - 1) / 2) * 0.11;
      f.pBullets.push({ x: f.px, y: f.py - 10, vx: Math.cos(ang) * 10.5, vy: Math.sin(ang) * 10.5, dmg: st.dmg, col: i % 2 === 0 ? st.color : st.subColor });
    }
  }
}

function spawnCircleDanmaku(f, x, y, count, speed, baseAng, col, r = 4.2) {
  for (let i = 0; i < count; i++) {
    const a = baseAng + (Math.PI * 2 * i) / count;
    f.eBullets.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r, col, grazed: false });
  }
}

function spawnAimedDanmaku(f, x, y, ways, spread, speed, col, r = 4.5) {
  const base = Math.atan2(f.py - y, f.px - x);
  for (let i = 0; i < ways; i++) {
    const off = ways === 1 ? 0 : (i / (ways - 1) - 0.5) * spread;
    f.eBullets.push({ x, y, vx: Math.cos(base + off) * speed, vy: Math.sin(base + off) * speed, r, col, grazed: false });
  }
}

function updateFieldPhysics(f, isSlow, onPlayerHit) {
  if (f.invuln > 0) f.invuln--;
  if (f.bombFlash > 0) f.bombFlash--;
  f.waveTimer++;

  for (let i = f.pBullets.length - 1; i >= 0; i--) {
    const b = f.pBullets.at(i);
    if (b.homing) {
      const target = f.boss || (f.enemies.length > 0 ? f.enemies.at(0) : null);
      if (target) {
        const ang = Math.atan2(target.y - b.y, target.x - b.x);
        b.vx = b.vx * 0.85 + Math.cos(ang) * 10.5 * 0.15;
        b.vy = b.vy * 0.85 + Math.sin(ang) * 10.5 * 0.15;
      }
    }
    b.x += b.vx; b.y += b.vy;
    if (b.y < -20 || b.x < -20 || b.x > FW + 20) f.pBullets.splice(i, 1);
  }

  for (let i = f.enemies.length - 1; i >= 0; i--) {
    const e = f.enemies.at(i);
    e.x += e.vx; e.y += e.vy; e.tick++;
    if (e.tick % e.fireInt === 0 && e.y < FH * 0.68) {
      if (e.circle) spawnCircleDanmaku(f, e.x, e.y, e.ways || 10, e.bSpeed || 2.3, e.tick * 0.1, "#ffeaa7", 4.2);
      else spawnAimedDanmaku(f, e.x, e.y, e.ways || 1, 0.28, e.bSpeed || 2.8, "#ff7675", 4.2);
    }
    for (let j = f.pBullets.length - 1; j >= 0; j--) {
      const b = f.pBullets.at(j);
      if (Math.hypot(b.x - e.x, b.y - e.y) < (e.r || 16)) {
        e.hp -= b.dmg; f.pBullets.splice(j, 1);
        if (e.hp <= 0) break;
      }
    }
    if (e.hp <= 0) {
      f.score += e.big ? 1200 : 300;
      f.charge = Math.min(100, f.charge + 18);
      const dropNum = e.big ? 3 : 1;
      for (let d = 0; d < dropNum; d++) f.items.push({ x: e.x + (d - 1) * 10, y: e.y, vy: -1.8 });
      f.enemies.splice(i, 1);
    } else if (e.y > FH + 30 || e.x < -30 || e.x > FW + 30) {
      f.enemies.splice(i, 1);
    }
  }

  for (let i = f.items.length - 1; i >= 0; i--) {
    const it = f.items.at(i);
    it.vy = Math.min(2.6, it.vy + 0.08);
    if (f.py < 130) {
      const ang = Math.atan2(f.py - it.y, f.px - it.x);
      it.x += Math.cos(ang) * 7.5; it.y += Math.sin(ang) * 7.5;
    } else {
      it.y += it.vy;
    }
    if (Math.hypot(it.x - f.px, it.y - f.py) < 24) {
      f.power = Math.min(4.00, Math.round((f.power + 0.15) * 100) / 100);
      f.score += 100;
      if (f.isPlayer) playSe("item");
      f.items.splice(i, 1);
    } else if (it.y > FH + 20) {
      f.items.splice(i, 1);
    }
  }

  for (let i = f.eBullets.length - 1; i >= 0; i--) {
    const eb = f.eBullets.at(i);
    eb.x += eb.vx; eb.y += eb.vy;
    if (eb.x < -25 || eb.x > FW + 25 || eb.y < -25 || eb.y > FH + 25) {
      f.eBullets.splice(i, 1); continue;
    }
    const dist = Math.hypot(eb.x - f.px, eb.y - f.py);
    if (!eb.grazed && dist < 20.0 + eb.r && f.invuln === 0) {
      eb.grazed = true; f.graze++; f.score += 50; f.charge = Math.min(100, f.charge + 4);
      if (f.isPlayer) playSe("graze");
    }
    if (f.invuln === 0 && dist < 3.2 + eb.r * 0.65) {
      f.eBullets.splice(i, 1); onPlayerHit(); break;
    }
  }
}
