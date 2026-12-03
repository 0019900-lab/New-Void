'use strict';
/* PUZZLE TILES (v44): 'P' echo rune, 'F' echo gate, 'Q' time door.
   - Stand on a rune for half a second: Void leaves an ECHO that holds every echo gate open for a limited time. Race the clock.
   - A time door is solid unless the time ability is active (3s slow-time) - the level around it is built so you must use time to get through.
   Loaded BEFORE game.js: the segment tables below are merged into PAT / PW / VAR / PNEED / GRP right before LEVELS is built. */
const PZ = (() => {
  const hard = () => (typeof opts !== 'undefined' && opts.hard ? 1 : 0), LIFE = () => hard() ? 6 : 8.5;
  let runes = [], echoes = [], tdG = 0, said = false, charge = {}, doors = [], ins = new Set(), tipD = {};
  try { said = localStorage.getItem('void_pz') === '1'; } catch (e) { }
  const key = (x, y) => x + ',' + y;
  const gameP = () => (typeof P !== 'undefined' ? P : null);

  // ---------- segment library (x = left edge, floor row is 10) ----------
  const PAT = {
    echogate: (x, v) => v == 1
      ? [[x + 1, 9, 1, 1, 'P'], [x + 3, 10, 10, 1, '^'], [x + 4, 8, 1, 1, 'c'], [x + 7, 8, 1, 1, 'c'], [x + 10, 8, 1, 1, 'c'], [x + 14, 1, 1, 9, 'F']]
      : [[x + 1, 9, 1, 1, 'P'], [x + 3, 10, 9, 1, '^'], [x + 4, 8, 2, 1, '#'], [x + 8, 8, 2, 1, '#'], [x + 13, 1, 1, 9, 'F']],
    echorun: (x, v) => v == 1
      ? [[x + 1, 9, 1, 1, 'P'], [x + 3, 10, 14, 1, '^'], [x + 4, 8, 1, 1, 'c'], [x + 7, 7, 1, 1, 'c'], [x + 10, 8, 1, 1, 'c'], [x + 13, 7, 1, 1, 'c'], [x + 18, 1, 1, 9, 'F']]
      : [[x + 1, 9, 1, 1, 'P'], [x + 3, 10, 11, 1, '^'], [x + 5, 8, 2, 1, '#'], [x + 9, 8, 2, 1, '#'], [x + 14, 1, 1, 9, 'F']],
    timedoor: (x, v) => v == 1
      ? [[x, 9, 1, 1, 'T'], [x + 3, 9, 1, 1, 'q'], [x + 6, 9, 1, 1, 'q'], [x + 10, 1, 1, 9, 'Q']]
      : v == 2 ? [[x, 9, 1, 1, 'T'], [x + 4, 1, 1, 9, 'Q'], [x + 7, 9, 1, 1, 'q'], [x + 11, 1, 1, 9, 'Q']]
        : [[x, 9, 1, 1, 'T'], [x + 4, 9, 1, 1, 'q'], [x + 8, 1, 1, 9, 'Q']]  // first copy in a level = the gentlest: one saw, one door
  };
  const PW = { echogate: 17, echorun: 20, timedoor: 14 }, VAR = { echogate: 2, echorun: 2, timedoor: 3 }, PNEED = { timedoor: ['time', 'أبواب الزمن'] };

  // ---------- state ----------
  function reset() { // new level
    runes = []; echoes = []; tdG = 0; charge = {}; doors = []; ins = new Set(); tipD = {};
    if (typeof G === 'undefined' || !G) return; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (G[y][x] === 'P') runes.push({ x, y }); if (G[y][x] === 'F' || G[y][x] === 'Q') doors.push({ x, y, ch: G[y][x] }); }
  }
  function restart() { echoes = []; charge = {}; tdG = 0; } // after a death
  const active = ch => ch === 'Q' ? (typeof timeT !== 'undefined' && timeT > 0) || tdG > 0 : echoes.length > 0;
  function open(ch, x, y) { // called by S() for every F / Q tile: closed = solid. The ONLY exception: Void was already standing inside it when it closed (never crush him).
    return active(ch) || ins.has(x + ',' + y);
  }
  function update(dt) {
    if (typeof timeT !== 'undefined') tdG = timeT > 0 ? .55 : Math.max(0, tdG - dt);
    const p = gameP(); if (!p || typeof state !== 'undefined' && state !== 'play') return;
    ins.clear(); for (const d of doors) { if (p.x < d.x + 1 && p.x + p.w > d.x && p.y < d.y + 1 && p.y + p.h > d.y) ins.add(d.x + ',' + d.y); } // tiles Void already overlaps THIS frame
    for (const d of doors) { const k = d.ch; if (tipD[k] || active(k)) continue; if (Math.abs(p.x + .4 - d.x - .5) < 1.3 && p.y + p.h > d.y && p.y < d.y + 1) { tipD[k] = 1; try { say(k === 'Q' ? 'الباب ده مقفول بالزمن... يفتح بس وقت قدرة الزمن.' : 'البوابة دي بتفتح بصدى! دوّر على الرنين.', 3.4, 1); } catch (er) { } } }
    for (let i = echoes.length - 1; i >= 0; i--) { const e = echoes[i]; e.t -= dt; if (e.t <= 0) { echoes.splice(i, 1); try { sfx('time'); } catch (er) { } } }
    for (const r of runes) {
      const k = key(r.x, r.y), has = echoes.some(e => e.k === k), on = p.on && Math.abs(p.x + p.w / 2 - (r.x + .5)) < .55 && p.y + p.h > r.y + .55 && p.y + p.h < r.y + 1.25;
      if (!said && !on && Math.abs(p.x - r.x) < 5 && Math.abs(p.y - r.y) < 4) { said = true; try { localStorage.setItem('void_pz', '1'); say('اقف على الرنين نص ثانية... هيسيب صدى يسند البوابة، بس لوقت محدود.', 4.2, 1); } catch (er) { } }
      if (on && !has) { charge[k] = (charge[k] || 0) + dt; if (charge[k] >= .55) { charge[k] = 0; echoes.push({ k, x: r.x + .5, y: r.y + 1, t: LIFE(), life: LIFE() }); try { sfx('blink'); } catch (er) { } burst(r.x + .5, r.y + .5, 22, '#5ee7ff', 8); } }
      else charge[k] = Math.max(0, (charge[k] || 0) - dt * 2);
    }
  }

  // ---------- drawing ----------
  function drawTile(c, ch, x, y, t) {
    if (ch === 'P') {
      const k = key(x, y), e = echoes.find(q => q.k === k), ch2 = charge[k] || 0;
      c.save(); c.fillStyle = 'rgba(14,8,40,.95)'; c.beginPath(); c.ellipse(x + .5, y + .94, .46, .1, 0, 0, 6.283); c.fill();
      c.strokeStyle = e ? 'rgba(94,231,255,.95)' : 'rgba(176,124,255,.7)'; c.lineWidth = .06; c.beginPath(); c.ellipse(x + .5, y + .94, .4, .085, 0, 0, 6.283); c.stroke();
      c.globalCompositeOperation = 'lighter';
      if (ch2 > 0) { c.strokeStyle = 'rgba(94,231,255,.9)'; c.lineWidth = .08; c.beginPath(); c.ellipse(x + .5, y + .94, .4, .085, 0, 0, Math.min(1, ch2 / .55) * 6.283); c.stroke(); }
      const g = c.createRadialGradient(x + .5, y + .6, 0, x + .5, y + .6, .55); g.addColorStop(0, e ? 'rgba(94,231,255,.35)' : 'rgba(176,124,255,.22)'); g.addColorStop(1, 'rgba(94,231,255,0)'); c.fillStyle = g; c.fillRect(x - .1, y, 1.2, 1);
      c.fillStyle = e ? '#bff6ff' : '#b79cff'; for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.1; c.globalAlpha = .6; c.fillRect(x + .5 + Math.cos(a) * .22 - .02, y + .55 - ((t * .5 + i * .33) % 1) * .5, .04, .04); }
      c.restore(); return;
    }
    const on = active(ch);
    if (ch === 'F') {
      c.save(); if (on) { c.strokeStyle = 'rgba(94,231,255,.16)'; c.lineWidth = .04; c.setLineDash([.08, .16]); c.beginPath(); c.moveTo(x + .5, y); c.lineTo(x + .5, y + 1); c.stroke(); }
      else { const f = .55 + .25 * Math.sin(t * 9 + y * 1.7); c.fillStyle = 'rgba(94,231,255,.1)'; c.fillRect(x + .28, y, .44, 1); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(94,231,255,${f})`; c.lineWidth = .07; c.beginPath(); c.moveTo(x + .5, y); c.lineTo(x + .5, y + 1); c.stroke(); c.strokeStyle = 'rgba(176,124,255,.35)'; c.lineWidth = .03; c.beginPath(); c.moveTo(x + .3, y); c.lineTo(x + .3, y + 1); c.moveTo(x + .7, y); c.lineTo(x + .7, y + 1); c.stroke(); c.fillStyle = `rgba(190,246,255,${f})`; c.beginPath(); c.moveTo(x + .5, y + .38); c.lineTo(x + .62, y + .5); c.lineTo(x + .5, y + .62); c.lineTo(x + .38, y + .5); c.closePath(); c.fill(); }
      c.restore(); return;
    }
    if (ch === 'Q') {
      c.save();
      if (on) { c.strokeStyle = 'rgba(183,156,255,.28)'; c.lineWidth = .04; c.setLineDash([.1, .12]); c.strokeRect(x + .14, y + .04, .72, .92); c.fillStyle = 'rgba(255,211,107,.5)'; c.fillRect(x + .5 + Math.sin(t * 2 + y) * .2, y + 1 - ((t * .6 + y * .31) % 1), .04, .04); }
      else { const rdy = typeof timeCD !== 'undefined' && timeCD <= 0; c.fillStyle = '#1d1440'; c.fillRect(x + .1, y, .8, 1); if (rdy) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(183,156,255,${.12 + .1 * Math.sin(t * 4)})`; c.fillRect(x + .05, y, .9, 1); c.globalCompositeOperation = 'source-over'; } c.strokeStyle = '#c8a24a'; c.lineWidth = .06; c.strokeRect(x + .13, y + .03, .74, .94); c.strokeStyle = 'rgba(183,156,255,.9)'; c.lineWidth = .04; c.beginPath(); c.arc(x + .5, y + .5, .2, 0, 6.283); c.stroke(); const a = t * 1.3 + y; c.beginPath(); c.moveTo(x + .5, y + .5); c.lineTo(x + .5 + Math.cos(a) * .16, y + .5 + Math.sin(a) * .16); c.moveTo(x + .5, y + .5); c.lineTo(x + .5 + Math.cos(a * .2) * .1, y + .5 + Math.sin(a * .2) * .1); c.stroke(); }
      c.restore();
    }
  }
  function drawEcho(c) {
    const now = performance.now() / 1000;
    for (const e of echoes) {
      const k = e.t / e.life, fl = e.t < 2 ? (Math.sin(now * 22) > 0 ? 1 : .45) : 1, bob = Math.sin(now * 3 + e.x) * .04, cx = e.x, cy = e.y - .55 + bob;
      c.save(); c.globalAlpha = .85 * fl; const g = c.createRadialGradient(cx, cy, .05, cx, cy, .75); g.addColorStop(0, 'rgba(94,231,255,.5)'); g.addColorStop(1, 'rgba(94,231,255,0)'); c.fillStyle = g; c.fillRect(cx - .8, cy - .8, 1.6, 1.6);
      c.fillStyle = '#06020f'; c.beginPath(); c.arc(cx, cy, .4, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(94,231,255,.9)'; c.lineWidth = .05; c.stroke();
      c.fillStyle = '#bff6ff'; c.beginPath(); c.ellipse(cx - .14, cy - .04, .07, .1, 0, 0, 6.283); c.ellipse(cx + .14, cy - .04, .07, .1, 0, 0, 6.283); c.fill();
      c.strokeStyle = 'rgba(183,156,255,.85)'; c.lineWidth = .04; c.beginPath(); c.ellipse(cx, cy + .02, .56, .15, -.25, 0, 6.283); c.stroke();
      c.strokeStyle = k > .3 ? 'rgba(94,231,255,.9)' : 'rgba(255,90,110,.95)'; c.lineWidth = .07; c.beginPath(); c.arc(cx, cy, .62, -1.5708, -1.5708 + k * 6.283); c.stroke(); c.restore();
    }
  }
  return { PAT, PW, VAR, PNEED, reset, restart, update, open, drawTile, drawEcho };
})();
