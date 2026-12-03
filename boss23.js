'use strict';
/* BOSS 2 - the Time-Keeper "ساعي الزمن" and BOSS 3 - the Keeper of Holes "حارس الثقوب" (v46).
   Same philosophy as boss 1: the ARENA is the weapon and damage is earned (windows + the gold orb), never "more HP / faster orbs".
   Boss 2: clock hands sweep the arena like a jump-rope, his orbs REPLAY YOUR OWN PATH from the last seconds (stand still = get hit),
           a pendulum swings across the floor. Slow-time (your ability) slows ALL of it. When the hands snap to 12 the face is open.
   Boss 3: he blinks between 3 spots; he is only open for a moment after arriving. Floor portals carry YOU up beside him
           (dash in!), a gravity well bends the orbs in phase 2, the floor collapses in phase 3 so portals become the only way. */
const slowK = () => (typeof timeT !== 'undefined' && timeT > 0 ? .35 : 1); // game time is scaled while slow-time is on; windows must count REAL seconds
const B2 = (() => {
  const hard = () => (typeof opts !== 'undefined' && opts.hard ? 1 : 0);
  const CFG = () => hard() ? { w: .95, pend: 1.7, vuln: 1.5, echo: 2.4, warn: .9, gold: 5.2 } : { w: .78, pend: 1.35, vuln: 2.0, echo: 2.8, warn: 1.2, gold: 4.6 };
  const FY = () => { const m = Math.floor(W / 2); let y = H - 1; while (y > 0 && G[y][m] !== '#') y--; while (y > 0 && G[y - 1][m] === '#') y--; return y; };
  const ease = (v, to, k) => v + (to - v) * Math.min(1, k), L = 12.5;
  function reset(b) { b.j = { t: -1.4, step: 0, ph: 0, vuln: 0, hands: [], arm: 0, pt: -1, hist: [], hacc: 0, said: {}, fy: FY(), lastP: 0 }; b.low = 0; b.vuln = 0; for (let i = orbs.length - 1; i >= 0; i--) if (orbs[i].bad || orbs[i].gold) orbs.splice(i, 1); }
  const talk = (b, k, txt) => { if (!b.j.said[k]) { b.j.said[k] = 1; try { say(txt, 3, 1); } catch (e) { } } };
  function hands(b, n, px, py, cx, cy) {
    const C = CFG(), a0 = Math.atan2(py - cy, px - cx) + Math.PI, hs = [];
    for (let i = 0; i < n; i++) hs.push({ a: a0 + i * 6.2832 / n, w: n === 2 ? (i ? -C.w * .75 : C.w) : n === 3 ? C.w * .8 : C.w });
    b.j.hands = hs; b.j.arm = 1; // 1 = warning (thin dotted line), 2 = armed (lethal)
  }
  function echoVolley(b, nGold, nBad, cx, cy, px, py) {
    const C = CFG(), h = b.j.hist, a = Math.atan2(py - cy, px - cx);
    for (let k = 0; k < nBad; k++) { // each echo orb replays the path you walked 0.7s / 1.4s / ... apart: standing still or repeating yourself gets you caught
      const from = Math.max(0, h.length - 1 - Math.round((C.echo + k * .5) / .08)), pts = h.slice(from).map(q => ({ x: q.x, y: q.y }));
      if (pts.length > 3) orbs.push({ x: cx, y: cy, vx: 0, vy: 0, rf: false, bad: true, echo: true, trail: pts, ti: 0, o: b });
    }
    for (let k = 0; k < nGold; k++) { const an = a + (k ? .3 : -.12); orbs.push({ x: cx, y: cy, vx: Math.cos(an) * C.gold, vy: Math.sin(an) * C.gold, rf: false, gold: true, o: b }); }
  }
  function openVuln(b) { const j = b.j; j.arm = 3; j.pt = -1; for (const h of j.hands) h.a = -1.5708; j.vuln = CFG().vuln - (j.ph === 3 ? .3 : 0); try { sfx('cp'); } catch (e) { } burst(b.x + .4, b.y + .4, 18, '#ffd36b', 8); talk(b, 'v', 'العقارب على الـ١٢! الوش مفتوح، اندفع!'); }
  const SEQ = {
    1: { len: 12.8, s: [[0, (b, j, C, px, py, cx, cy) => hands(b, 1, px, py, cx, cy)], [1.2, (b, j) => { j.arm = 2; }], [3, (b, j, C, px, py, cx, cy) => echoVolley(b, 1, 2, cx, cy, px, py)], [6.5, (b, j, C, px, py, cx, cy) => echoVolley(b, 1, 2, cx, cy, px, py)], [9.9, (b, j) => { j.arm = 0; }], [10.3, (b) => openVuln(b)]] },
    2: { len: 13.8, s: [[0, (b, j, C, px, py, cx, cy) => { hands(b, 2, px, py, cx, cy); j.pt = 0; }], [1.2, (b, j) => { j.arm = 2; }], [3.2, (b, j, C, px, py, cx, cy) => echoVolley(b, 1, 3, cx, cy, px, py)], [7, (b, j, C, px, py, cx, cy) => echoVolley(b, 1, 3, cx, cy, px, py)], [10.4, (b, j) => { j.arm = 0; j.pt = -1; }], [10.8, (b) => openVuln(b)]] },
    3: { len: 14, s: [[0, (b, j, C, px, py, cx, cy) => { hands(b, 3, px, py, cx, cy); j.pt = 0; }], [1.2, (b, j) => { j.arm = 2; }], [2.8, (b, j, C, px, py, cx, cy) => echoVolley(b, 2, 3, cx, cy, px, py)], [6.6, (b, j, C, px, py, cx, cy) => echoVolley(b, 1, 3, cx, cy, px, py)], [10.4, (b, j) => { j.arm = 0; j.pt = -1; }], [10.8, (b) => openVuln(b)]] }
  };
  function update(b, dt, ph, px, py, cx, cy) {
    for (let i = orbs.length - 1; i >= 0; i--) if (orbs[i].gone) orbs.splice(i, 1); // clear orbs flagged by onHit (never splice the orb list while the game is looping over it)
    if (!b.j) reset(b); const j = b.j, C = CFG(); j.fy = j.fy || FY();
    j.hacc += dt; if (j.hacc >= .08) { j.hacc = 0; j.hist.push({ x: px, y: py }); if (j.hist.length > 70) j.hist.shift(); } // your recent path
    for (const o of orbs) if (o.trail) { // echo orbs follow the recorded path
      const t = o.trail[o.ti]; if (!t) { o.trail = null; continue; } const dx = t.x - o.x, dy = t.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < .45) { o.ti++; if (o.ti >= o.trail.length) { o.trail = null; continue; } }
      o.vx = dx / d * 8.2; o.vy = dy / d * 8.2;
    }
    if (b.tr > 0) { j.t = -1.3; j.step = 0; j.arm = 0; j.pt = -1; b.low = ease(b.low, 0, dt * 3); return; }
    if (j.ph !== ph) { j.ph = ph; j.t = -1.4; j.step = 0; j.arm = 0; j.pt = -1; if (ph === 2) talk(b, 'p2', 'البندول بيعدّي على الأرض! اقفز، أو بطّئ الزمن.'); if (ph === 3) talk(b, 'p3', 'التلات عقارب! دوّر على الفراغ بينهم.'); }
    j.t += dt; const S = SEQ[ph];
    while (j.step < S.s.length && j.t >= S.s[j.step][0]) { S.s[j.step][1](b, j, C, px, py, cx, cy); j.step++; }
    if (j.t >= S.len) { j.t = 0; j.step = 0; }
    j.vuln = Math.max(0, j.vuln - dt / slowK()); b.vuln = j.vuln; b.low = ease(b.low, j.vuln > 0 ? 1 : 0, dt * 4);
    if (j.arm === 1 || j.arm === 2) for (const h of j.hands) h.a += h.w * dt;
    if (j.pt >= 0) j.pt += dt;
    // lethal: armed hands (jump over / slip through the gap; dashing is safe), pendulum bob on the floor
    if (state === 'play' && dashT <= 0) {
      const qx = px, qy = py;
      if (j.arm === 2) for (const h of j.hands) { const ex = cx + Math.cos(h.a) * L, ey = cy + Math.sin(h.a) * L, vx = ex - cx, vy = ey - cy, u = Math.max(0, Math.min(1, ((qx - cx) * vx + (qy - cy) * vy) / (vx * vx + vy * vy))); if (Math.hypot(qx - (cx + vx * u), qy - (cy + vy * u)) < .38 && u > .08) { die(); break; } }
      if (j.pt >= 0 && j.pt > 1) { const bx = bobX(j); if (Math.abs(qx - bx) < .8 && qy > j.fy - 1.5) die(); }
    }
  }
  const bobX = j => W / 2 + Math.sin(j.pt * 1.3 * CFG().pend / 1.35) * (W / 2 - 4);
  function can(b, src, o) { if (!b.j) return false; if (src === 'orb') return !!(o && o.gold); return b.j.vuln > 0; }
  function onHit(b) { const j = b.j; j.vuln = 0; b.vuln = 0; j.t = -1.3; j.step = 0; j.arm = 0; j.pt = -1; for (const o of orbs) if (o.bad) { burst(o.x, o.y, 6, '#ff9a5a', 4); o.gone = true; } }
  function draw(c) {
    const b = boss; if (!b || b.k !== 'Y' || !b.j) return; const j = b.j, now = performance.now() / 1000, cx = b.x + .4, cy = b.y + .4;
    for (const o of orbs) if (o.trail && o.trail.length - o.ti > 1) { c.save(); c.strokeStyle = 'rgba(183,156,255,.28)'; c.lineWidth = .05; c.setLineDash([.12, .14]); c.beginPath(); c.moveTo(o.x, o.y); for (let i = o.ti; i < o.trail.length; i += 2) c.lineTo(o.trail[i].x, o.trail[i].y); c.stroke(); c.restore(); } // the echo's route is drawn: you can read it
    if (j.arm >= 1) for (const h of j.hands) {
      const ex = cx + Math.cos(h.a) * L, ey = cy + Math.sin(h.a) * L; c.save();
      if (j.arm === 1) { c.strokeStyle = 'rgba(255,138,61,.5)'; c.lineWidth = .06; c.setLineDash([.18, .18]); c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke(); }
      else if (j.arm === 2) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,138,61,.5)'; c.lineWidth = .34; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = 'rgba(255,240,200,.95)'; c.lineWidth = .1; c.stroke(); c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(ex, ey, .26, 0, 6.283); c.fill(); }
      else { c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,211,107,.7)'; c.lineWidth = .12; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 2.6); c.stroke(); }
      c.restore();
    }
    if (j.pt > 0) { const bx = bobX(j), by = j.fy - .55, a = Math.min(1, j.pt); c.save(); c.globalAlpha = a; c.strokeStyle = 'rgba(200,162,74,.8)'; c.lineWidth = .06; c.beginPath(); c.moveTo(cx, cy); c.lineTo(bx, by - .5); c.stroke(); c.fillStyle = '#c8a24a'; c.beginPath(); c.arc(bx, by, .62, 0, 6.283); c.fill(); c.strokeStyle = '#ffd36b'; c.lineWidth = .07; c.stroke(); c.fillStyle = j.pt > 1 ? '#ff8a3d' : 'rgba(255,138,61,.4)'; c.beginPath(); c.arc(bx, by, .26, 0, 6.283); c.fill(); c.restore(); }
    if (j.vuln > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const r = 1.7 + Math.sin(now * 9) * .12, k = Math.min(1, j.vuln * 2); c.strokeStyle = `rgba(255,211,107,${.8 * k})`; c.lineWidth = .1; c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.stroke(); c.restore(); }
  }
  return { reset, update, can, onHit, draw };
})();

const B3 = (() => {
  const hard = () => (typeof opts !== 'undefined' && opts.hard ? 1 : 0);
  const CFG = () => hard() ? { open: 1.7, stay: 4.8, plat: 6, gold: 5.4 } : { open: 2.4, stay: 5.8, plat: 8, gold: 4.6 };
  const FY = () => { const m = Math.floor(W / 2); let y = H - 1; while (y > 0 && G[y][m] !== '#') y--; while (y > 0 && G[y - 1][m] === '#') y--; return y; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function restore(b) { const j = b.j; if (!j) return; if (j.rm && j.rm.length) { for (const r of j.rm) G[r.y][r.x] = r.c; j.rm.length = 0; buildCache(); } if (j.well) { const i = wells.indexOf(j.well); if (i >= 0) wells.splice(i, 1); j.well = null; } }
  function reset(b) { restore(b); b.j = { t: 0, ph: 0, open: 0, portals: [], pcd: 0, prevTs: 0, rm: [], col: [], said: {}, fy: FY(), vol: 0, well: null }; b.vuln = 0; for (let i = orbs.length - 1; i >= 0; i--) if (orbs[i].bad || orbs[i].gold) orbs.splice(i, 1); }
  const talk = (b, k, txt) => { if (!b.j.said[k]) { b.j.said[k] = 1; try { say(txt, 3, 1); } catch (e) { } } };
  function volley(b, nGold, nBad, cx, cy, px, py) {
    const C = CFG(), a = Math.atan2(py - cy, px - cx);
    for (let k = 0; k < nGold; k++) { const an = a + (nGold > 1 ? (k ? .32 : -.32) : 0); orbs.push({ x: cx, y: cy, vx: Math.cos(an) * C.gold, vy: Math.sin(an) * C.gold, rf: false, gold: true, o: b }); }
    for (let k = 0; k < nBad; k++) { const an = a + (k - (nBad - 1) / 2) * .5; orbs.push({ x: cx, y: cy, vx: Math.cos(an) * 6, vy: Math.sin(an) * 6, rf: false, bad: true, o: b }); }
  }
  function portal(b, px, py, cx, cy) { // entry on the floor near you, exit up beside the boss
    const j = b.j, side = cx < W / 2 ? 1 : -1, ax = clamp(px + (px < cx ? 3.5 : -3.5), 2.5, W - 2.5), bx = clamp(cx + side * 2.3, 2.5, W - 2.5);
    j.portals = [{ ax, ay: j.fy - 1, bx, by: cy + 1.5, t: CFG().stay + 1 }];
  }
  function startCollapse(b) {
    const j = b.j, C = CFG(), mid = W / 2, half = C.plat / 2; j.col = [];
    for (let x = 1; x < W - 1; x++) { if (x >= mid - half && x < mid + half) continue; j.col.push({ x, t: 1.1 + (W - Math.abs(x - mid)) * .06 }); }
    j.col.sort((a, c) => a.t - c.t); talk(b, 'c', 'الأرضية بتروح! البوابة هي الطريق الوحيد ليه.');
  }
  function update(b, dt, ph, px, py, cx, cy) {
    for (let i = orbs.length - 1; i >= 0; i--) if (orbs[i].gone) orbs.splice(i, 1); // clear orbs flagged by onHit (never splice the orb list while the game is looping over it)
    if (!b.j) reset(b); const j = b.j, C = CFG(), fy = j.fy;
    if (j.ph !== ph) { j.ph = ph; if (ph === 2) { talk(b, 'p2', 'بئر جاذبية! بيحني الكرات... وبيشدّك.'); if (!j.well) { j.well = { x: W / 2 + .5, y: 6.5 }; wells.push(j.well); } } if (ph === 3) { if (j.well) { const i = wells.indexOf(j.well); if (i >= 0) wells.splice(i, 1); j.well = null; } if (!j.col.length && !j.rm.length) startCollapse(b); } }
    if (b.ts === 2 && j.prevTs !== 2) { // he has just arrived: the window opens, a portal appears, the attack clock restarts
      j.open = C.open; j.t = 0; j.vol = 0; b.tp = C.stay; portal(b, px, py, cx, cy); talk(b, 'o', 'اتفتح! ادخل البوابة من الأرض واندفع فيه.'); try { sfx('cp'); } catch (e) { } burst(cx, cy, 16, '#ffd36b', 7);
    }
    if (b.ts === 1 && j.prevTs !== 1) { j.portals.length = 0; j.open = 0; } j.prevTs = b.ts;
    j.t += dt; if (b.ts === 0 && b.tr <= 0) { const T = [[.9, 1, 2], [3, 1, ph > 1 ? 3 : 2]][j.vol]; if (T && j.t >= T[0]) { volley(b, T[1], T[2], cx, cy, px, py); j.vol++; } }
    j.open = Math.max(0, j.open - dt / slowK()); b.vuln = j.open;
    j.pcd = Math.max(0, j.pcd - dt);
    if (j.rm.length && state === 'play' && P.y + P.h > fy + 1.2) die(); // fell into the collapsed pit
    for (let i = j.portals.length - 1; i >= 0; i--) { const q = j.portals[i]; q.t -= dt; if (q.t <= 0) { j.portals.splice(i, 1); continue; }
      if (j.pcd <= 0 && state === 'play' && Math.abs(px - q.ax - .5) < .6 && Math.abs(py - q.ay - .4) < 1.1) { P.x = q.bx - .4 + .5; P.y = q.by - .4; P.vy = Math.min(P.vy || 0, -5); if (typeof canDash !== 'undefined') { canDash = true; dashCD = 0; } j.pcd = .9; burst(q.ax + .5, q.ay + .6, 14, '#5ee7ff', 7); burst(q.bx + .5, q.by, 14, '#ff3fb4', 7); try { sfx('blink'); } catch (e) { } } }
    if (j.col.length) { let dirty = false; for (let i = j.col.length - 1; i >= 0; i--) { const c = j.col[i]; c.t -= dt; if (c.t <= 0) { for (let y = fy; y < H; y++) if (G[y][c.x] === '#') { j.rm.push({ x: c.x, y, c: '#' }); G[y][c.x] = '.'; } burst(c.x + .5, fy + .3, 8, '#ff3fb4', 5); dirty = true; j.col.splice(i, 1); } } if (dirty) { buildCache(); shake = Math.max(shake, .12); } }
  }
  function can(b, src, o) { if (!b.j) return false; if (src === 'orb') return !!(o && o.gold) && b.j.open > 0; return b.j.open > 0; }
  function onHit(b) { const j = b.j; j.open = 0; b.vuln = 0; j.portals.length = 0; b.tp = .3; for (const o of orbs) if (o.bad) { burst(o.x, o.y, 6, '#ff3fb4', 4); o.gone = true; } }
  function draw(c) {
    const b = boss; if (!b || b.k !== 'A' || !b.j) return; const j = b.j, now = performance.now() / 1000;
    for (const q of j.portals) for (const [x, y, col] of [[q.ax + .5, q.ay + .1, '94,231,255'], [q.bx + .5, q.by, '255,63,180']]) {
      const k = Math.min(1, q.t * 2); c.save(); c.translate(x, y); c.globalAlpha = k; c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, 0, .1, 0, 0, 1); g.addColorStop(0, `rgba(${col},.45)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(-1, -1.2, 2, 2.4);
      c.strokeStyle = `rgba(${col},.95)`; c.lineWidth = .08; c.beginPath(); c.ellipse(0, 0, .5, 1, 0, 0, 6.283); c.stroke(); c.setLineDash([.2, .2]); c.lineDashOffset = -now * 2; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .04; c.beginPath(); c.ellipse(0, 0, .32, .72, 0, 0, 6.283); c.stroke(); c.restore();
    }
    if (j.open > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const cx = b.x + .4, cy = b.y + .4, r = 1.7 + Math.sin(now * 9) * .12, k = Math.min(1, j.open * 2); c.strokeStyle = `rgba(255,211,107,${.8 * k})`; c.lineWidth = .1; c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.stroke(); c.restore(); }
  }
  return { reset, update, can, onHit, draw };
})();
const BM = { X: B1, Y: B2, A: B3 }; // boss kind -> battle module
