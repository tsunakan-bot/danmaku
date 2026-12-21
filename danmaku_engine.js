const FW = 360, FH = 600;

// パソコン環境（マウス・キーボード操作）かどうかを自動判定
const IS_PC_ENV = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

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
  if (f.boss) f.boss.hp -= 180;
  for (let i = f.enemies.length - 1; i >= 0; i--) f.enemies.at(i).hp -= 120;
  return true;
}

function getOptionPositions(f, isSlow) {
  const count = Math.min(4, Math.floor(f.power));
  const res = [];
  const spread = isSlow ? 14 : 24;
  for (let i = 0; i < count; i++) {
    const off = i - (count - 1) / 2;
    res.push({ x: f.px + off * spread, y: f.py + (isSlow ? -10 : 4) });
  }
  return res;
}

function firePlayerShots(f, isSlow = false) {
  if (f.isPlayer && f.fireTick % 10 === 0) playSe("shot");
  const st = SHOT_TYPES.at(f.shotIdx) || SHOT_TYPES.at(0);
  const opts = getOptionPositions(f, isSlow);

  f.pBullets.push({ x: f.px - 6, y: f.py - 12, vx: 0, vy: -12, dmg: st.dmg, col: st.color, w: st.mode === "laser" ? 5 : 3 });
  f.pBullets.push({ x: f.px + 6, y: f.py - 12, vx: 0, vy: -12, dmg: st.dmg, col: st.color, w: st.mode === "laser" ? 5 : 3 });

  opts.forEach((op, idx) => {
    if (st.mode === "homing") {
      const ang = -Math.PI / 2 + (idx - (opts.length - 1) / 2) * (isSlow ? 0.12 : 0.32);
      f.pBullets.push({ x: op.x, y: op.y, vx: Math.cos(ang) * 8.5, vy: Math.sin(ang) * 8.5, dmg: st.subDmg, col: st.subColor, homing: true });
    } else if (st.mode === "laser") {
      f.pBullets.push({ x: op.x, y: op.y - 8, vx: 0, vy: -13.5, dmg: st.subDmg, col: st.subColor, w: 4 });
    } else {
      const ang = -Math.PI / 2 + (idx - (opts.length - 1) / 2) * (isSlow ? 0.05 : 0.16);
      f.pBullets.push({ x: op.x, y: op.y - 6, vx: Math.cos(ang) * 11, vy: Math.sin(ang) * 11, dmg: st.subDmg, col: st.subColor });
    }
  });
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
      if (target && target.y < b.y) {
        const ang = Math.atan2(target.y - b.y, target.x - b.x);
        b.vx = b.vx * 0.93 + Math.cos(ang) * 9.5 * 0.07;
        b.vy = b.vy * 0.93 + Math.sin(ang) * 9.5 * 0.07;
      }
    }
    b.x += b.vx; b.y += b.vy;
    if (b.y < -20 || b.x < -20 || b.x > FW + 20) f.pBullets.splice(i, 1);
  }

  for (let i = f.enemies.length - 1; i >= 0; i--) {
    const e = f.enemies.at(i);
    e.x += e.vx; e.y += e.vy; e.tick++;
    if (e.tick % e.fireInt === 0 && e.y < FH * 0.68) {
      if (e.circle) spawnCircleDanmaku(f, e.x, e.y, e.ways || 10, e.bSpeed || 2.2, e.tick * 0.1, "#ffeaa7", 4.2);
      else spawnAimedDanmaku(f, e.x, e.y, e.ways || 1, 0.28, e.bSpeed || 2.5, "#ff7675", 4.2);
    }
    for (let j = f.pBullets.length - 1; j >= 0; j--) {
      const b = f.pBullets.at(j);
      if (Math.hypot(b.x - e.x, b.y - e.y) < (e.r || 16)) {
        e.hp -= b.dmg; f.pBullets.splice(j, 1);
        if (e.hp <= 0) break;
      }
    }
    if (e.hp <= 0) {
      f.score += e.big ? 1500 : 300;
      f.charge = Math.min(100, f.charge + 18);
      const dropNum = e.big ? 4 : 1;
      for (let d = 0; d < dropNum; d++) f.items.push({ x: e.x + (d - 1.5) * 9, y: e.y, vy: -1.8 });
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
      it.x += Math.cos(ang) * 8.0; it.y += Math.sin(ang) * 8.0;
    } else {
      it.y += it.vy;
    }
    if (Math.hypot(it.x - f.px, it.y - f.py) < 24) {
      f.power = Math.min(4.00, Math.round((f.power + 0.10) * 100) / 100);
      f.score += 100;
      if (f.isPlayer) playSe("item");
      f.items.splice(i, 1);
    } else if (it.y > FH + 20) {
      f.items.splice(i, 1);
    }
  }

  // PC環境の場合はすべての敵弾スピードを0.75倍に減速（オンライン対戦時は公平性のため等倍）
  const bulletSpeedMult = (IS_PC_ENV && gameState.mode !== "online") ? 0.75 : 1.0;

  for (let i = f.eBullets.length - 1; i >= 0; i--) {
    const eb = f.eBullets.at(i);
    eb.x += eb.vx * bulletSpeedMult;
    eb.y += eb.vy * bulletSpeedMult;
    if (eb.x < -25 || eb.x > FW + 25 || eb.y < -25 || eb.y > FH + 25) {
      f.eBullets.splice(i, 1); continue;
    }
    const dist = Math.hypot(eb.x - f.px, eb.y - f.py);
    if (!eb.grazed && dist < 20.0 + eb.r && f.invuln === 0) {
      eb.grazed = true; f.graze++; f.score += 50; f.charge = Math.min(100, f.charge + 4);
      if (f.isPlayer) playSe("graze");
    }
    if (f.invuln === 0 && dist < 3.0 + eb.r * 0.65) {
      f.eBullets.splice(i, 1); onPlayerHit(); break;
    }
  }
}
