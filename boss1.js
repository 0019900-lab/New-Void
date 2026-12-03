'use strict';
/* BOSS 1 - the Council President, "الحكم" (v43).
   The arena is the weapon. Damage is EARNED, not farmed:
   - only the GOLD orb of a volley can be reflected (red orbs must be dodged or dashed through);
   - dashing into the boss / the mini-hole only hurt him inside a vulnerability window, which opens after he finishes a verdict;
   - phase 1: guilty floor zones + volleys. phase 2: falling chandeliers that leave bounce pads, the crown lowers after the gavel.
   - phase 3: the floor collapses to a small central platform, zone waves sweep it, windows get shorter.
   Normal / Hard (opts.hard) change the RULES layer (more zones, shorter warnings, smaller platform), not the boss HP. */
const B1 = (() => {
  const hard = () => (typeof opts !== 'undefined' && opts.hard ? 1 : 0);
  const CFG = () => hard() ? { warn: .75, zones: 3, chand: 2, plat: 6, gold: 5.4, vuln: 1.5 } : { warn: 1.0, zones: 2, chand: 1, plat: 8, gold: 4.6, vuln: 1.9 };
  const FY = () => { const m = Math.floor(W / 2); let y = H - 1; while (y > 0 && G[y][m] !== '#') y--; while (y > 0 && G[y - 1][m] === '#') y--; return y; }; // top row of the arena floor (works whether or not there is a border row under it)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (v, to, k) => v + (to - v) * Math.min(1, k);

  function restore(b) { const j = b.j; if (j && j.rm && j.rm.length) { for (const r of j.rm) G[r.y][r.x] = r.c; j.rm.length = 0; buildCache(); } if (j && j.pads) { for (const p of j.pads) if (G[p.y] && G[p.y][p.x] === 'b') G[p.y][p.x] = '.'; j.pads.length = 0; } }
  function reset(b) { restore(b); b.j = { t: -1.4, step: 0, ph: 0, vuln: 0, ch: [], pads: [], rm: [], col: [], fy: FY(), said: {} }; b.low = 0; b.vuln = 0; for (let i = orbs.length - 1; i >= 0; i--) if (orbs[i].bad || orbs[i].gold) orbs.splice(i, 1); }
  const talk = (b, k, txt) => { if (!b.j.said[k]) { b.j.said[k] = 1; try { say(txt, 3, 1); } catch (e) { } } };

  // ---- building blocks ----
  function zone(b, x, w, extra) { const C = CFG(); hz.push({ x: clamp(x, 1, W - 1 - w), w, t: 1.8 - (1 - C.warn) + (extra || 0) }); }
  function verdict(b, n, px) { // guilty zones: one under you, the others spread so there is always a safe lane
    const lane = px < W / 2 ? 1 : -1; zone(b, px - 1.5, 3); if (n > 1) zone(b, px + lane * 8 - 1.5, 3, .2); if (n > 2) zone(b, px - lane * 7 - 1.5, 3, .4);
  }
  function volley(b, nGold, nRed, cx, cy, px, py) {
    const C = CFG(), a = Math.atan2(py - cy, px - cx);
    for (let k = 0; k < nGold; k++) { const an = a + (nGold > 1 ? (k ? .32 : -.32) : 0); orbs.push({ x: cx, y: cy, vx: Math.cos(an) * C.gold, vy: Math.sin(an) * C.gold, rf: false, gold: true, o: b }); }
    for (let k = 0; k < nRed; k++) { const an = a + (k - (nRed - 1) / 2) * .5 + (nGold > 1 ? 0 : .0); orbs.push({ x: cx, y: cy, vx: Math.cos(an) * 6, vy: Math.sin(an) * 6, rf: false, bad: true, o: b }); }
  }
  function chandelier(b, n, px, lo, hi) {
    const j = b.j, C = CFG(); for (let i = 0; i < n; i++) { const x = clamp(px + (i ? -1 : 1) * (i ? 5 : 3.5), lo, hi); j.ch.push({ x, y: -1.5, t: 1.1 - (1 - C.warn) * .3 + i * .45, st: 0 }); }
  }
  function openVuln(b) { const j = b.j; j.vuln = CFG().vuln; try { sfx('cp'); } catch (e) { } burst(b.x + .4, b.y + .4, 18, '#ffd36b', 8); talk(b, 'v', 'التاج نزل! اندفع فيه دلوقتي!'); }
  function startCollapse(b) {
    const j = b.j, C = CFG(), mid = W / 2, half = C.plat / 2; j.col = [];
    for (let x = 1; x < W - 1; x++) { if (x >= mid - half && x < mid + half) continue; j.col.push({ x, t: 1.1 + (Math.abs(x - mid) > 0 ? (W - Math.abs(x - mid)) * .06 : 0) }); }
    j.col.sort((a, c) => a.t - c.t); talk(b, 'c', 'الأرضية بتروح! خليك على المنصة اللي في النص.');
  }

  // ---- phase timelines: [time, action] ----
  const SEQ = {
    1: { len: 7.4, s: [[0, (b, j, C, px) => verdict(b, C.zones, px)], [1.1, (b, j, C, px, py, cx, cy) => volley(b, 1, 2, cx, cy, px, py)], [4.1, (b, j, C, px) => verdict(b, C.zones - 1, px)], [5.2, (b, j, C, px, py, cx, cy) => volley(b, 1, hard() ? 4 : 3, cx, cy, px, py)]] },
    2: { len: 9, s: [[0, (b, j, C, px) => chandelier(b, C.chand, px, 2, W - 2)], [1.6, (b, j, C, px) => verdict(b, 1, px)], [2.6, (b, j, C, px, py, cx, cy) => volley(b, 1, 3, cx, cy, px, py)], [5, (b, j) => { zone(b, b.x - 6, 3); zone(b, b.x + 4, 3); }], [7, (b) => openVuln(b)]] },
    3: { len: 9.6, s: [[0, (b, j, C, px) => { const m = W / 2, s = px < m ? -1 : 1; for (let i = 0; i < 3; i++) zone(b, m + s * (2 - i * 2.2) - 1.2, 2.4, i * .5); }], [1.6, (b, j, C, px, py, cx, cy) => volley(b, 2, 2, cx, cy, px, py)], [4.6, (b, j, C, px) => chandelier(b, C.chand, px, W / 2 - CFG().plat / 2 + 1, W / 2 + CFG().plat / 2 - 1)], [6, (b, j, C, px) => { zone(b, px - 1.5, 2.6); zone(b, W - px - 1.3, 2.6, .3); }], [7.6, (b) => openVuln(b)]] }
  };

  function update(b, dt, ph, px, py, cx, cy) {
    for (let i = orbs.length - 1; i >= 0; i--) if (orbs[i].gone) orbs.splice(i, 1); // clear orbs flagged by onHit (never splice the orb list while the game is looping over it)
    if (!b.j) reset(b); const j = b.j, C = CFG(); j.fy = j.fy || FY();
    if (b.tr > 0) { j.t = -1.3; j.step = 0; b.low = ease(b.low, 0, dt * 3); return; }
    if (j.ph !== ph) { j.ph = ph; j.t = -1.4; j.step = 0; if (ph === 2) talk(b, 'p2', 'الثريات بتقع! كل واحدة بتسيب نطّاطة توصلك للتاج.'); if (ph === 3 && !j.col.length && !j.rm.length) startCollapse(b); }
    j.t += dt; const S = SEQ[ph];
    while (j.step < S.s.length && j.t >= S.s[j.step][0]) { S.s[j.step][1](b, j, C, px, py, cx, cy); j.step++; }
    if (j.t >= S.len) { j.t = 0; j.step = 0; }
    j.vuln = Math.max(0, j.vuln - dt / (typeof timeT !== 'undefined' && timeT > 0 ? .35 : 1)); // windows count REAL seconds, slow-time can't stretch them b.vuln = j.vuln; b.low = ease(b.low, j.vuln > 0 ? 1 : 0, dt * 4);
    // chandeliers
    const fy = j.fy;
    if (j.rm.length && state === 'play' && P.y + P.h > fy + 1.2) die(); // fell into the collapsed pit (the bottom edge of the map is solid, so we kill explicitly)
    for (let i = j.ch.length - 1; i >= 0; i--) { const c = j.ch[i];
      if (c.st === 0) { c.t -= dt; if (c.t <= 0) c.st = 1; }
      else if (c.st === 1) { c.y += 24 * dt; if (Math.abs(px - c.x) < .95 && Math.abs(py - c.y) < 1) die(); if (c.y >= fy - .6) { c.st = 2; c.t = .5; shake = Math.max(shake, .35); burst(c.x, fy - .3, 26, '#ffd36b', 9); try { sfx('boom'); } catch (e) { } const tx = Math.round(c.x - .5); if (G[fy - 1] && G[fy - 1][tx] === '.') { G[fy - 1][tx] = 'b'; j.pads.push({ x: tx, y: fy - 1, t: 9 }); } } }
      else { c.t -= dt; if (c.t <= 0) j.ch.splice(i, 1); } }
    for (let i = j.pads.length - 1; i >= 0; i--) { const p = j.pads[i]; p.t -= dt; if (p.t <= 0) { if (G[p.y][p.x] === 'b') G[p.y][p.x] = '.'; j.pads.splice(i, 1); } }
    // floor collapse (phase 3), column by column
    if (j.col.length) { let dirty = false; for (let i = j.col.length - 1; i >= 0; i--) { const c = j.col[i]; c.t -= dt; if (c.t <= 0) { for (let y = fy; y < H; y++) if (G[y][c.x] === '#') { j.rm.push({ x: c.x, y, c: '#' }); G[y][c.x] = '.'; } burst(c.x + .5, fy + .3, 8, '#ff4f6d', 5); dirty = true; j.col.splice(i, 1); } } if (dirty) { buildCache(); shake = Math.max(shake, .12); } }
  }
  function can(b, src, o) { if (!b.j) return false; if (src === 'orb') return !!(o && o.gold); return b.j.vuln > 0; } // dash / mini-hole need the window
  function onHit(b) { const j = b.j; j.vuln = 0; b.vuln = 0; j.t = -1.3; j.step = 0; for (const o of orbs) if (o.bad) { burst(o.x, o.y, 6, '#ff5a5a', 4); o.gone = true; } hz.length = 0; j.ch.length = 0; }

  function draw(c) {
    const b = boss; if (!b || b.k !== 'X' || !b.j) return; const j = b.j, now = performance.now() / 1000;
    for (const h of j.ch) { // warning shadow on the floor, then the falling chandelier
      if (h.st === 0) { const a = .25 + .35 * (1 - Math.max(0, h.t) / 1.2); c.save(); c.fillStyle = `rgba(255,80,110,${a})`; c.beginPath(); c.ellipse(h.x, j.fy - .05, 1.0, .18, 0, 0, 6.283); c.fill(); c.strokeStyle = `rgba(255,211,107,${a})`; c.lineWidth = .05; c.setLineDash([.25, .2]); c.beginPath(); c.moveTo(h.x, 0); c.lineTo(h.x, j.fy - .1); c.stroke(); c.restore(); }
      else if (h.st === 1) { c.save(); c.translate(h.x, h.y); c.strokeStyle = '#c8a24a'; c.lineWidth = .06; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, -.5); c.stroke(); c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(-.9, .3); c.lineTo(.9, .3); c.lineTo(.55, -.45); c.lineTo(-.55, -.45); c.closePath(); c.fill(); c.fillStyle = '#b07cff'; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * .32 - .1, .3); c.lineTo(k * .32 + .1, .3); c.lineTo(k * .32, .75); c.closePath(); c.fill(); } c.restore(); }
    }
    if (j.vuln > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const r = 1.7 + Math.sin(now * 9) * .12, k = Math.min(1, j.vuln * 2); c.strokeStyle = `rgba(255,211,107,${.8 * k})`; c.lineWidth = .1; c.beginPath(); c.arc(b.x + .4, b.y + .4, r, 0, 6.283); c.stroke(); c.strokeStyle = `rgba(255,255,255,${.5 * k})`; c.lineWidth = .04; c.beginPath(); c.arc(b.x + .4, b.y + .4, r + .22, 0, 6.283); c.stroke(); c.restore(); }
    for (const p of j.pads) if (p.t < 2 && Math.sin(now * 20) > 0) { c.save(); c.globalAlpha = .6; c.fillStyle = '#fff'; c.fillRect(p.x + .1, p.y + .2, .8, .8); c.restore(); } // a pad about to vanish blinks
  }
  return { reset, update, can, onHit, draw };
})();
