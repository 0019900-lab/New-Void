'use strict';
/* VOID - sprite animation layer (approved 16-frame sheets in anim/*.webp, 4x4 grid of 256px frames; fx sheets are 4x2 / 8 frames).
   paPick(p) chooses the right animation + frame for the player; menuVoid() draws the menu Void (idle variants / eyes follow the finger / poke). */
const ANIM = {}, afx = [], dfx = [], pa = { wasOn: true, fall: 0, land: -9, take: -9, sp0: -9, win0: -9, dOn: false, rd: 0 };
const bnc = {}; // bounce-pad press times (spring animation)
let pokeT0 = -9; const ANIM_ERR = [], VS = 1.8, VCY = VS * .42 - .06, WALL_SHIFT = .4 - .3 * VS; // VS = drawn size of Void in tiles (hitbox unchanged); VCY = body-centre height above the feet; WALL_SHIFT = body offset so the cling pose touches the wall
const META = {"ac":[126.13090643935979,133.85718235382586],"s":{"idle":{"k":1.0,"c":[[126.0,133.8],[126.0,133.8],[126.1,133.9],[126.2,133.8],[126.0,133.9],[126.1,133.9],[126.1,133.9],[126.2,133.9],[126.1,134.0],[126.1,133.9],[126.1,133.9],[126.1,133.9],[126.2,133.2],[126.8,133.4],[126.1,133.5],[126.2,133.5]]},"idle_alt":{"k":0.964,"c":[[125.2,131.4],[125.1,131.3],[125.1,131.3],[125.0,131.3],[125.2,131.1],[125.1,131.1],[125.1,131.3],[125.1,131.1],[125.1,131.2],[125.1,131.3],[125.1,131.3],[125.1,131.3],[125.2,131.1],[125.2,131.2],[125.1,131.0],[125.1,131.0]]},"look":{"k":1.0,"c":[[126.6,134.9],[126.4,134.7],[127.1,131.2],[126.0,134.9],[125.4,134.8],[126.4,135.3],[126.7,134.9],[126.1,135.1],[126.6,134.8],[126.5,134.6],[126.8,134.6],[126.2,134.6],[126.6,134.1],[126.5,134.2],[126.7,134.4],[126.1,134.3]]},"run":{"k":1.086,"c":[[132.6,131.8],[131.8,132.5],[130.9,133.3],[130.6,133.5],[130.8,133.4],[130.9,133.3],[130.7,133.5],[132.2,132.8],[134.5,133.8],[134.1,134.0],[134.3,133.9],[131.0,133.1],[131.3,133.5],[131.3,133.3],[131.2,133.2],[132.8,131.5]]},"wall":{"k":0.941,"c":[[133.5,130.4],[133.1,127.9],[132.8,127.9],[137.5,126.5],[136.8,127.8],[137.7,124.7],[136.7,126.3],[138.7,125.2],[138.1,125.0],[138.1,125.7],[139.0,125.5],[139.7,125.1],[138.6,124.9],[131.2,130.2],[130.8,129.7],[131.1,129.3]]},"jump":{"k":1.049,"c":null}}}; // per-frame centroid + per-sheet scale: keeps Void the same size/position across animations and removes frame jitter

(function () {
  const L = (k, n, c) => { const im = new Image(); im.onerror = () => { ANIM_ERR.push(k); console.warn('anim missing: anim/' + k + '.webp'); }; im.src = 'anim/' + k + '.webp'; ANIM[k] = { im, n, c }; };
  ['idle', 'idle_alt', 'look', 'run', 'jump', 'wall', 'poke', 'death', 'respawn', 'win', 'echo'].forEach(k => L(k, 16, 4)); L('fx_dash', 8, 4); L('fx_dash2', 15, 4); L('fx_rift', 8, 4); L('fx_tp', 16, 4); L('fx_bolt', 8, 4);
  ['body', 'eyes', 'ring'].forEach(k => L(k, 1, 1));
})();
const aOK = k => { const a = ANIM[k]; return !!(a && a.im.complete && a.im.naturalWidth); };
const OUTL = { on: true, keys: /^(idle|idle_alt|look|run|jump|wall|poke|death|respawn|win|body)$/ }; // thin lilac outline around Void so he separates from any background
function outlineOf(a) { if (a.ol !== undefined) return a.ol; try { const cv = document.createElement('canvas'); cv.width = a.im.naturalWidth; cv.height = a.im.naturalHeight; const x = cv.getContext('2d'); x.drawImage(a.im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#c9a8ff'; x.fillRect(0, 0, cv.width, cv.height); return a.ol = cv; } catch (e) { return a.ol = null; } }
function aDraw(c, k, f, x, y, w, h) {
  if (!aOK(k)) return false; const a = ANIM[k], fw = a.im.naturalWidth / a.c, fh = a.im.naturalHeight / Math.ceil(a.n / a.c); f = Math.max(0, Math.min(a.n - 1, f | 0));
  const m = META.s[k];
  if (m) { const kk = m.k, cc = m.c && m.c[f], sx = cc ? cc[0] : META.ac[0], sy = cc ? cc[1] : META.ac[1]; const X = x + META.ac[0] * w / 256 - sx * kk * w / 256, Y = y + META.ac[1] * h / 256 - sy * kk * h / 256; x = X; y = Y; w *= kk; h *= kk; }
  if (OUTL.on && !(typeof lowfx !== 'undefined' && lowfx) && c === ctx && OUTL.keys.test(k)) { const oc = outlineOf(a); if (oc) { const o = w * .012, sx0 = (f % a.c) * fw, sy0 = ((f / a.c) | 0) * fh; c.save(); c.globalAlpha *= .55; for (let i = 0; i < 8; i++) { const an = i * .7854; c.drawImage(oc, sx0, sy0, fw, fh, x + Math.cos(an) * o, y + Math.sin(an) * o, w, h); } c.restore(); } }
  c.drawImage(a.im, (f % a.c) * fw, ((f / a.c) | 0) * fh, fw, fh, x, y, w, h); return true;
}
function drawLook(c, lk) { // Void layered from body + eyes + ring so the eyes can turn toward the nearest enemy/hazard (already flipped to face it)
  const x = -VS * .4926, y = -VCY - VS * .5229, d = Math.hypot(lk.x, lk.y) || 1; pa.lx = (pa.lx || 0) + (Math.abs(lk.x) / d - (pa.lx || 0)) * .25; pa.ly = (pa.ly || 0) + (lk.y / d - (pa.ly || 0)) * .25;
  const bob = Math.sin(performance.now() / 1000 * 2.2) * VS * .012; c.save(); c.translate(0, bob); aDraw(c, 'body', 0, x, y, VS, VS); c.save(); c.translate(pa.lx * VS * .07, pa.ly * VS * .05); aDraw(c, 'eyes', 0, x, y, VS, VS); c.restore(); const ok = aDraw(c, 'ring', 0, x, y, VS, VS); c.restore(); return ok;
}
const WALLF = [3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15]; // wall-cling frames without the thin wall-line artifact
function paPick(p) {
  const now = performance.now() / 1000, on = !!p.on; pa.iw = pa.ion; pa.ion = false;
  if (pa.wasOn && !on && p.vy < 0) pa.take = now;
  if (!on) pa.fall = Math.max(pa.fall, p.vy); else { if (!pa.wasOn && pa.fall > 5) pa.land = now; pa.fall = 0; }
  pa.wasOn = on;
  if (dashT > 0 && !pa.dOn) { pa.dOn = true; pa.dS = now; dfx.push({ x0: p.x + .4, x1: p.x + .4, y: p.y + p.h - VCY, d: dashDir || 1, t0: now, live: true }); } else if (dashT <= 0) { pa.dOn = false; for (const e of dfx) if (e.live) { e.live = false; e.tEnd = now; } }
  for (const e of dfx) if (e.live) { e.x1 = p.x + .4; e.y = p.y + p.h - VCY; }
  if (state == 'dead') return ['death', Math.min(15, Math.floor((1 - deadT / .8) * 16))];
  if (state == 'win') { if (now - pa.win0 > 5) pa.win0 = now; return ['win', Math.min(15, Math.floor((now - pa.win0) / 1.5 * 16))]; } pa.win0 = -9;
  if (pa.sp0 !== pa.spSeen) { pa.spSeen = pa.sp0; afx.push(aOK('fx_dash2') ? { k: 'fx_dash2', f0: 9, nf: 6, x: p.x + .4, y: p.y + .8 - VCY, d: 0, t0: now + .18, dur: .6, s: 3.6 } : { k: 'fx_rift', x: p.x + .4, y: p.y + .3, d: 0, t0: now, dur: .65, s: 3.4 * VS / 2.6 }); }
  if (dashT > 0) { const dt = Math.min(.05, now - (pa.dl || now)); pa.dl = now; pa.rp = (pa.rp || 0) + dt * 26; return ['run', Math.floor(pa.rp) % 16]; } pa.dl = 0;
  if (now - pa.sp0 < .8) { pa.rsT = (now - pa.sp0) / .8; return ['respawn', Math.min(15, Math.floor(pa.rsT * 16))]; } pa.rsT = 1;
  if (!on && wt > 0 && p.vy > .5) return ['wall', WALLF[Math.floor(now * 12) % WALLF.length], wdir > 0 ? 1 : -1]; // sheet has the sparks on the right = wall on the right
  if (!on) {
    if (now - pa.take < .09) return ['jump', 2];
    const v = p.vy; return ['jump', v < -12 ? 3 : v < -6 ? 4 : v < -1.5 ? 5 : v < 1.5 ? 6 : v < 7 ? 8 : v < 13 ? 9 : 10];
  }
  if (now - pa.land < .3) return ['jump', 11 + Math.min(4, Math.floor((now - pa.land) / .3 * 5))];
  if (Math.abs(p.vx) > .8) { const dt = Math.min(.05, now - (pa.rl || now)); pa.rl = now; pa.rp = (pa.rp || 0) + dt * (10 + Math.abs(p.vx) / VMAX * 12); return ['run', Math.floor(pa.rp) % 16]; } pa.rl = 0;
  pa.ion = true; if (!pa.iw) pa.is = now; const e = now - pa.is, ph = e % 26; // plain idle; the alt (look-around) variant plays once every ~26s of standing, never back-to-back
  const cy = (e + 8) % 10; return ['idle', cy < 2 ? Math.floor(cy * 8) : 0]; // calm hold; the 2s look-around/blink sequence only every 10s
}
const tfx = [];
function teleFx(x0, x1, y, fy, g) { tfx.push({ x0, x1, y, fy, g, t0: performance.now() / 1000 }); }
function drawTele() { // wormhole blink: vertical rift opens at the start and the end, a lightning tear links them, Void's ghost is squeezed into the start rift
  const now = performance.now() / 1000;
  for (let i = tfx.length - 1; i >= 0; i--) {
    const e = tfx[i], a = now - e.t0; if (a > .5) { tfx.splice(i, 1); continue; }
    ctx.save();
    if (a < .26 && aOK('fx_bolt')) { const f = 2 + Math.min(5, Math.floor(a / .26 * 6)), len = Math.abs(e.x1 - e.x0) + 3.4, th = 2.4; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a < .16 ? 1 : (.26 - a) / .1; ctx.translate((e.x0 + e.x1) / 2, e.y); ctx.rotate(1.5708); aDraw(ctx, 'fx_bolt', f, -th / 2, -len / 2, th, len); ctx.restore(); ctx.save(); }
    for (const [x, dl] of [[e.x0, 0], [e.x1, .05]]) { const u = a - dl; if (u < 0 || u > .34 || !aOK('fx_tp')) continue; const f = u < .13 ? u / .13 * 8 : 8 + (u - .13) / .21 * 7; ctx.globalAlpha = 1; aDraw(ctx, 'fx_tp', Math.min(14, f), x - 1.6, e.y - 1.6, 3.2, 3.2); }
    if (e.g && a < .13) { const u = a / .13, s = 1 - u * u; ctx.globalAlpha = 1 - u * .5; ctx.translate(e.x0, e.y); ctx.scale(e.g.face * (1 + .9 * u) * s, (1 - .75 * u) * s); aDraw(ctx, e.g.an, e.g.af, -VS * .4926, -VS * .5229, VS, VS); }
    ctx.restore();
  }
}
function drawFx() { // one-shot effects (dash streak, wormhole rift) in world space
  const now = performance.now() / 1000; drawTele();
  for (let i = afx.length - 1; i >= 0; i--) {
    const f = afx[i], a = now - f.t0; if (a > f.dur) { afx.splice(i, 1); continue; } if (a < 0) continue;
    ctx.save(); ctx.translate((f.follow ? P.x + .4 : f.x) - (f.d || 0) * f.s * .3, f.follow ? P.y + .4 : f.y); ctx.scale(f.d < 0 ? -1 : 1, 1); aDraw(ctx, f.k, f.nf ? f.f0 + a / f.dur * f.nf : a / f.dur * ANIM[f.k].n, -f.s / 2, -f.s / 2, f.s, f.s); ctx.restore();
  }
}
function menuVoid(R, lx, ly, now, fingerNear) { // returns true if drawn
  const w = R * 2.9, x = -w / 2; if (ANIM_ERR.length) { ctx.fillStyle = '#ff6b6b'; ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('⚠ ملفات anim/ ناقصة: ' + ANIM_ERR.join(','), 0, R * 1.3); }
  if (now - pokeT0 < 1.3) return aDraw(ctx, 'poke', (now - pokeT0) / 1.3 * 16, x, x, w, w);
  if (aOK('body') && aOK('eyes') && aOK('ring')) return drawIdleVoid(ctx, x, x, w, IDM, lx, ly, !!fingerNear);
  return aDraw(ctx, 'idle', 0, x, x, w, w);
}

function drawDashBeam() { drawDashSheet(); }
function glint(c, x, y, s) { c.beginPath(); c.moveTo(x, y - s * 2); c.quadraticCurveTo(x, y, x + s * 2, y); c.quadraticCurveTo(x, y, x, y + s * 2); c.quadraticCurveTo(x, y, x - s * 2, y); c.quadraticCurveTo(x, y, x, y - s * 2); c.fill(); } // 4-point sparkle (caller sets fillStyle/alpha) - used instead of square pixels
function drawDashSheet() { // energy beam that grows out of Void's own body (zero width at the centre, swells right behind the body, tapers away) + soft energy burst at the end. No hard edges, no rings.
  const now = performance.now() / 1000, low = typeof lowfx !== 'undefined' && lowfx, N = 24;
  for (let i = dfx.length - 1; i >= 0; i--) {
    const e = dfx[i], age = now - e.t0, ea = e.live ? 0 : now - (e.tEnd || e.t0); if (age > 2 || (!e.live && ea > .5)) { dfx.splice(i, 1); continue; }
    const d = e.d, y = e.y, head = e.x1, retract = e.live ? 0 : Math.min(1, ea / .3), fade = e.live ? 1 : Math.max(0, 1 - ea / .38), L = (Math.abs(e.x1 - e.x0) + 1.2) * (1 - retract * .85) + .3, th = 1.0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (fade > 0) {
      const tx = head - d * L, g = ctx.createLinearGradient(head, 0, tx, 0); g.addColorStop(0, 'rgba(235,252,255,' + (.9 * fade) + ')'); g.addColorStop(.3, 'rgba(94,231,255,' + (.6 * fade) + ')'); g.addColorStop(.7, 'rgba(140,100,255,' + (.2 * fade) + ')'); g.addColorStop(1, 'rgba(140,100,255,0)');
      const hw = u => th / 2 * Math.sin(Math.min(1, u / .22) * 1.5708) * Math.pow(1 - u, 1.25), shape = k => { ctx.beginPath(); for (let j = 0; j <= N; j++) { const u = j / N; ctx.lineTo(head - d * u * L, y - hw(u) * k); } for (let j = N; j >= 0; j--) { const u = j / N; ctx.lineTo(head - d * u * L, y + hw(u) * k); } ctx.closePath(); };
      if (!low) { ctx.globalAlpha = .32; ctx.fillStyle = g; shape(1.9); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = g; shape(1); ctx.fill();
      const S = [[0, .13, .2, '150,235,255', 1], [2.1, .17, .13, '120,200,255', .9], [4.2, .14, .13, '190,140,255', .85]];
      for (const [ph, amp, w0, col, a0] of (low ? S.slice(0, 1) : S)) {
        let px = head, py = y;
        for (let k = 1; k <= N; k++) {
          const u = k / N, x = head - d * u * L, env = Math.sin(Math.min(1, u * 4) * 1.5708) * (1 - u * .35), yy = y + Math.sin(u * L * 6.5 - now * 36 + ph) * amp * env, q = Math.pow(1 - u, .9);
          ctx.globalAlpha = a0 * fade * Math.pow(1 - u, 1.1) * Math.min(1, u * 8); ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = w0 * q + .006; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, yy); ctx.stroke(); px = x; py = yy;
        }
      }
      if (!low) { ctx.lineWidth = .03; for (let j = 0; j < 4; j++) { const oy = (j < 2 ? -1 : 1) * (.2 + (j & 1) * .14), ln = L * (.45 + ((j * 37) % 5) / 5 * .5), sx = head - d * .5, ex = sx - d * ln, gg = ctx.createLinearGradient(sx, 0, ex, 0); gg.addColorStop(0, 'rgba(210,248,255,0)'); gg.addColorStop(.15, 'rgba(210,248,255,' + (.7 * fade) + ')'); gg.addColorStop(1, 'rgba(210,248,255,0)'); ctx.strokeStyle = gg; ctx.globalAlpha = 1; ctx.beginPath(); ctx.moveTo(sx, y + oy); ctx.lineTo(ex, y + oy); ctx.stroke(); } }
    }
    const rA = Math.min(1, age / .2); if (rA < 1) { const R = .35 + rA * 1.1, gg = ctx.createRadialGradient(e.x0, y, 0, e.x0, y, R); gg.addColorStop(0, 'rgba(190,245,255,' + (.55 * (1 - rA)) + ')'); gg.addColorStop(1, 'rgba(94,231,255,0)'); ctx.globalAlpha = 1; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(e.x0, y, R, 0, 6.283); ctx.fill(); } // soft start flash (was a hollow ring)
    if (!e.live && ea < .42) { // end: energy bloom + tapered rays + sparkles (procedural, replaces the sheet frames that showed hard-edged blocks)
      const u = ea / .42, R = .3 + u * 1.6, gg = ctx.createRadialGradient(e.x1, y, 0, e.x1, y, R); gg.addColorStop(0, 'rgba(235,252,255,' + (.7 * (1 - u)) + ')'); gg.addColorStop(.5, 'rgba(94,231,255,' + (.35 * (1 - u)) + ')'); gg.addColorStop(1, 'rgba(140,100,255,0)'); ctx.globalAlpha = 1; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(e.x1, y, R, 0, 6.283); ctx.fill();
      if (!low) { for (let j = 0; j < 8; j++) { const an = j * .7854 + .3, r0 = .25 + u * .5, r1 = r0 + (.5 + (j & 1) * .35) * (1 - u * .5); ctx.strokeStyle = 'rgba(210,248,255,' + (.7 * (1 - u)) + ')'; ctx.lineWidth = .05 * (1 - u) + .01; ctx.beginPath(); ctx.moveTo(e.x1 + Math.cos(an) * r0, y + Math.sin(an) * r0); ctx.lineTo(e.x1 + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.stroke(); }
        for (let j = 0; j < 6; j++) { const an = j * 1.047 + .6, r = .4 + u * (.9 + (j % 3) * .35); ctx.globalAlpha = (1 - u) * .9; ctx.fillStyle = j & 1 ? '#bff6ff' : '#d9c4ff'; glint(ctx, e.x1 + Math.cos(an) * r, y + Math.sin(an) * r, .05 + .03 * (j % 2)); } }
    }
    ctx.restore();
  }
}
function drawDashBeamProc() { // procedural dash: a tapered energy beam that streams out of Void's own body (no second Void)
  const now = performance.now() / 1000, low = typeof lowfx !== 'undefined' && lowfx, LIFE = .42;
  for (let i = dfx.length - 1; i >= 0; i--) {
    const e = dfx[i], age = now - e.t0; if ((!e.live && age > LIFE) || age > 2) { dfx.splice(i, 1); continue; }
    const k = e.live ? 1 : Math.max(0, 1 - (age - .1) / (LIFE - .1)), d = e.d, head = e.x1 - d * .15, tail = e.x0 - d * .9, y = e.y, th = .9 * (.5 + .5 * k);
    if (k <= 0) continue;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(head, 0, tail, 0); g.addColorStop(0, 'rgba(235,252,255,' + (1 * k) + ')'); g.addColorStop(.3, 'rgba(94,231,255,' + (.8 * k) + ')'); g.addColorStop(.75, 'rgba(150,100,255,' + (.22 * k) + ')'); g.addColorStop(1, 'rgba(150,100,255,0)');
    if (!low) { ctx.globalAlpha = .35; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(head, y - th * .95); ctx.lineTo(tail, y); ctx.lineTo(head, y + th * .95); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(head, y - th / 2); ctx.lineTo(tail, y - .02); ctx.lineTo(tail, y + .02); ctx.lineTo(head, y + th / 2); ctx.closePath(); ctx.fill();
    if (!low) { ctx.lineWidth = .035; for (let j = 0; j < 5; j++) { const oy = (j - 2) * .17 + Math.sin(e.t0 * 50 + j * 2.3) * .03, ln = .5 + ((j * 37) % 5) / 5 * .5; ctx.strokeStyle = (j & 1) ? 'rgba(190,245,255,' + (.7 * k) + ')' : 'rgba(170,130,255,' + (.6 * k) + ')'; ctx.beginPath(); ctx.moveTo(head - d * .1, y + oy); ctx.lineTo(head - d * (Math.abs(e.x1 - e.x0) + .9) * ln, y + oy); ctx.stroke(); } }
    const rA = Math.min(1, age / .22); if (rA < 1) { ctx.strokeStyle = 'rgba(160,240,255,' + (.8 * (1 - rA)) + ')'; ctx.lineWidth = .07 * (1 - rA) + .01; ctx.beginPath(); ctx.ellipse(e.x0, y, .25 + rA * .7, .45 + rA * .9, 0, 0, 6.283); ctx.stroke(); }
    ctx.restore();
  }
}

const FDH = [[139.5, 138.3], [149, 130], [160, 132.3], [161, 129.9], [160, 127.3], [153, 124.1]]; // head anchor per original fx_dash frame (stretched-face frames)
const SC = 1.5;
function drawDashBody(c, an) { // Void's own stretched dash frames (original fx_dash sheet); held ~.1s past the dash so the stretch is readable
  if (!aOK('fx_dash') || pa.dS == null || an == 'death' || an == 'respawn' || an == 'win') return false;
  const age = performance.now() / 1000 - pa.dS; if (age > .28) return false;
  const f = age < .02 ? 0 : age < .045 ? 1 : age < .1 ? 2 : age < .16 ? 3 : age < .22 ? 4 : 5, h = FDH[f], im = ANIM.fx_dash.im, fw = im.naturalWidth / 4, fh = im.naturalHeight / 2;
  c.drawImage(im, (f % 4) * fw, ((f / 4) | 0) * fh, fw, fh, -SC * VS * h[0] / 256, -VCY - SC * VS * h[1] / 256, SC * VS, SC * VS); return true;
}
function drawShield(cx, cy, t) { // bubble shield centred on Void's body: rim, rotating glints, specular, orbiting sparks, activation pulse
  if (SKIN.shield(cx, cy, t)) return;
  const low = typeof lowfx !== 'undefined' && lowfx, R = 1.0 * (1 + Math.sin(t * 3) * .025), age = 4 - shieldT, bl = shieldT < 1 ? .55 + .45 * Math.sin(t * 30) : 1;
  ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = bl;
  const g = ctx.createRadialGradient(0, 0, R * .25, 0, 0, R); g.addColorStop(0, 'rgba(127,233,255,0)'); g.addColorStop(.65, 'rgba(127,233,255,.08)'); g.addColorStop(.92, 'rgba(127,233,255,.34)'); g.addColorStop(1, 'rgba(215,250,255,.6)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(190,246,255,.85)'; ctx.lineWidth = .045; ctx.stroke();
  if (!low) {
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) { const a0 = t * 1.7 + i * 3.14159; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = .06; ctx.beginPath(); ctx.arc(0, 0, R * .97, a0, a0 + .9); ctx.stroke(); ctx.strokeStyle = 'rgba(140,230,255,.45)'; ctx.lineWidth = .03; ctx.beginPath(); ctx.arc(0, 0, R * .88, -a0 * .7, -a0 * .7 + 1.4); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = .05; ctx.beginPath(); ctx.arc(0, 0, R * .8, -2.55, -2.0); ctx.stroke(); ctx.lineWidth = .035; ctx.beginPath(); ctx.arc(0, 0, R * .8, -1.8, -1.65); ctx.stroke();
    for (let i = 0; i < 5; i++) { const an = t * .9 + i * 1.2566, tw = .5 + .5 * Math.sin(t * 6 + i * 2), sx = Math.cos(an) * R * .97, sy = Math.sin(an) * R * .97, s = .035 + .03 * tw; ctx.fillStyle = 'rgba(235,252,255,' + (.5 + .5 * tw) + ')'; ctx.beginPath(); ctx.moveTo(sx, sy - s * 1.8); ctx.lineTo(sx + s, sy); ctx.lineTo(sx, sy + s * 1.8); ctx.lineTo(sx - s, sy); ctx.closePath(); ctx.fill(); }
  }
  if (age < .45) { const k = age / .45; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = .08 * (1 - k) + .02; ctx.beginPath(); ctx.arc(0, 0, R * (.5 + 1.2 * k), 0, 6.283); ctx.stroke(); }
  ctx.restore();
}
function drawTimeFx(cx, cy, t) { // slow-time: clock ring + hands, ripples and drifting sand around Void
  if (SKIN.timefx(cx, cy, t)) return;
  if (!(timeT > 0)) return; const low = typeof lowfx !== 'undefined' && lowfx, age = 3 - timeT, fade = Math.min(1, timeT * 2.5, age * 6 + .2), R = .98;
  ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = fade; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(217,194,255,.8)'; ctx.lineWidth = .035; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i * .5236 - t * .35, big = i % 3 == 0, r0 = R - (big ? .14 : .08), r1 = R; ctx.strokeStyle = big ? 'rgba(255,211,107,.95)' : 'rgba(217,194,255,.7)'; ctx.lineWidth = big ? .05 : .03; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
  const ha = -t * .8 - 1.57, hb = -t * .1 - 1.57; ctx.strokeStyle = 'rgba(255,225,140,.95)'; ctx.lineWidth = .05; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ha) * R * .8, Math.sin(ha) * R * .8); ctx.stroke(); ctx.lineWidth = .06; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(hb) * R * .5, Math.sin(hb) * R * .5); ctx.stroke();
  if (!low) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2; i++) { const ph = (t * .55 + i * .5) % 1; ctx.globalAlpha = fade * (1 - ph) * .7; ctx.strokeStyle = 'rgba(160,120,255,1)'; ctx.lineWidth = .05 * (1 - ph) + .01; ctx.beginPath(); ctx.arc(0, 0, R * (.55 + ph * 1.1), 0, 6.283); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { const ph = (t * .3 + i / 9) % 1, x = Math.sin(i * 2.4 + t * .8) * .55, y = .85 - ph * 1.7; ctx.globalAlpha = fade * Math.sin(ph * 3.1416) * .9; ctx.fillStyle = i % 2 ? '#ffe08a' : '#d9c2ff'; ctx.fillRect(x - .025, y - .025, .05, .05); }
    if (age < .5) { const k = age / .5; ctx.globalAlpha = (1 - k) * .9; ctx.strokeStyle = '#e8dcff'; ctx.lineWidth = .1 * (1 - k) + .02; ctx.beginPath(); ctx.arc(0, 0, .6 + k * 3, 0, 6.283); ctx.stroke(); }
  }
  ctx.restore();
}

// ---------- procedural idle Void: built from the body / eyes / ring pieces (breathing, bobbing ring, blinking, glancing around, happy squints) ----------
const IDB = {}, IDM = {};
function drawIdleVoid(c, x, y, w, st, tx, ty, hasT) {
  const now = performance.now() / 1000;
  if (!st.i) { st.i = 1; st.nb = now + 1.2; st.bl = -1; st.ng = now + 1.4; st.tgx = 0; st.tgy = 0; st.gx = 0; st.gy = 0; st.ns = now + 9; st.sq = -1; st.last = now; st.dbl = false; }
  const dt = Math.min(.05, Math.max(0, now - st.last)); st.last = now;
  if (hasT) { st.tgx = Math.max(-1, Math.min(1, tx)); st.tgy = Math.max(-1, Math.min(1, ty)); st.ng = now + .9; }
  else if (now > st.ng) { const r = Math.random(); st.tgx = r < .22 ? 0 : (Math.random() < .5 ? -1 : 1) * (.55 + Math.random() * .45); st.tgy = r < .22 ? 0 : (Math.random() - .6) * .9; st.ng = now + 1 + Math.random() * 2.8; if (Math.random() < .3) st.nb = Math.min(st.nb, now + .12 + Math.random() * .25); }
  const k = 1 - Math.pow(.0002, dt); st.gx += (st.tgx - st.gx) * k; st.gy += (st.tgy - st.gy) * k;
  if (st.bl < 0 && now > st.nb) { st.bl = now; st.nb = now + 2 + Math.random() * 3.4; st.dbl = Math.random() < .22; }
  let bl = 0; if (st.bl >= 0) { const u = (now - st.bl) / .17; if (u >= 1) { st.bl = -1; if (st.dbl) { st.dbl = false; st.nb = now + .1; } } else bl = Math.sin(u * Math.PI); }
  if (st.sq < 0 && now > st.ns) { st.sq = now; st.ns = now + 12 + Math.random() * 10; }
  let sq = 0; if (st.sq >= 0) { const u = (now - st.sq) / 1.2; if (u >= 1) st.sq = -1; else sq = Math.sin(Math.min(1, u * 1.15) * Math.PI); }
  const bob = Math.sin(now * 2.1) * w * .012, br = 1 + Math.sin(now * 2.1 + .6) * .012;
  c.save(); c.translate(x + w * .5, y + w * .8); c.scale(1 - (br - 1) * .6, br); c.translate(-(x + w * .5), -(y + w * .8) + bob);
  c.save(); c.translate(st.gx * w * .008, st.gy * w * .006); aDraw(c, 'body', 0, x, y, w, w); c.restore();
  const ex = x + w * .516, ey = y + w * .482, sy = (1 - bl * .94) * (1 - sq * .5), sx = 1 + sq * .05 + bl * .03;
  c.save(); c.translate(ex + st.gx * w * .07, ey + st.gy * w * .05 - sq * w * .012); c.scale(sx, Math.max(.05, sy)); c.translate(-ex, -ey); aDraw(c, 'eyes', 0, x, y, w, w); c.restore();
  c.save(); c.translate(x + w * .5 + Math.sin(now * 1.7) * w * .006, y + w * .5 + Math.cos(now * 2.3) * w * .005); c.rotate(Math.sin(now * 1.1) * .045 + st.gx * .03); c.translate(-(x + w * .5), -(y + w * .5)); aDraw(c, 'ring', 0, x, y, w, w); c.restore();
  c.restore(); return true;
}
