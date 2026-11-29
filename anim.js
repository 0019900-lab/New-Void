'use strict';
/* VOID - sprite animation layer (approved 16-frame sheets in anim/*.webp, 4x4 grid of 256px frames; fx sheets are 4x2 / 8 frames).
   paPick(p) chooses the right animation + frame for the player; menuVoid() draws the menu Void (idle variants / eyes follow the finger / poke). */
const ANIM = {}, afx = [], pa = { wasOn: true, fall: 0, land: -9, take: -9, sp0: -9, win0: -9, dOn: false, rd: 0 };
let pokeT0 = -9;
(function () {
  const L = (k, n, c) => { const im = new Image(); im.src = 'anim/' + k + '.webp'; ANIM[k] = { im, n, c }; };
  ['idle', 'idle_alt', 'look', 'run', 'jump', 'wall', 'poke', 'death', 'respawn', 'win', 'echo'].forEach(k => L(k, 16, 4)); L('fx_dash', 8, 4); L('fx_rift', 8, 4);
  ['body', 'eyes', 'ring'].forEach(k => L(k, 1, 1));
})();
const aOK = k => { const a = ANIM[k]; return !!(a && a.im.complete && a.im.naturalWidth); };
function aDraw(c, k, f, x, y, w, h) {
  if (!aOK(k)) return false; const a = ANIM[k], fw = a.im.naturalWidth / a.c, fh = a.im.naturalHeight / Math.ceil(a.n / a.c); f = Math.max(0, Math.min(a.n - 1, f | 0));
  c.drawImage(a.im, (f % a.c) * fw, ((f / a.c) | 0) * fh, fw, fh, x, y, w, h); return true;
}
const WALLF = [3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15]; // wall-cling frames without the thin wall-line artifact
function paPick(p) {
  const now = performance.now() / 1000, on = !!p.on;
  if (pa.wasOn && !on && p.vy < 0) pa.take = now;
  if (!on) pa.fall = Math.max(pa.fall, p.vy); else { if (!pa.wasOn && pa.fall > 5) pa.land = now; pa.fall = 0; }
  pa.wasOn = on;
  if (dashT > 0 && !pa.dOn) { pa.dOn = true; afx.push({ k: 'fx_dash', x: p.x + .4, y: p.y + .4, d: dashDir || 1, t0: now, dur: .34, s: 3.4 }); } else if (dashT <= 0) pa.dOn = false;
  if (state == 'dead') return ['death', Math.min(15, Math.floor((1 - deadT / .8) * 16))];
  if (state == 'win') { if (now - pa.win0 > 5) pa.win0 = now; return ['win', Math.min(15, Math.floor((now - pa.win0) / 1.5 * 16))]; } pa.win0 = -9;
  if (now - pa.sp0 < .7) return ['respawn', Math.min(15, Math.floor((now - pa.sp0) / .7 * 16))];
  if (!on && wt > 0 && p.vy > .5) return ['wall', WALLF[Math.floor(now * 12) % WALLF.length], wdir > 0 ? -1 : 1];
  if (!on) {
    if (now - pa.take < .09) return ['jump', 2];
    const v = p.vy; return ['jump', v < -12 ? 3 : v < -6 ? 4 : v < -1.5 ? 5 : v < 1.5 ? 6 : v < 7 ? 8 : v < 13 ? 9 : 10];
  }
  if (now - pa.land < .3) return ['jump', 11 + Math.min(4, Math.floor((now - pa.land) / .3 * 5))];
  if (Math.abs(p.vx) > .8) return ['run', Math.floor(now * (11 + Math.abs(p.vx) / VMAX * 9)) % 16];
  const f = now * 12, cyc = Math.floor(f / 16), v = (cyc * 7919) % 5; // idle with an occasional alt / look-around cycle
  return [v == 0 ? 'idle_alt' : v == 1 ? 'look' : 'idle', Math.floor(f) % 16];
}
function drawFx() { // one-shot effects (dash streak, wormhole rift) in world space
  const now = performance.now() / 1000;
  for (let i = afx.length - 1; i >= 0; i--) {
    const f = afx[i], a = now - f.t0; if (a > f.dur) { afx.splice(i, 1); continue; }
    ctx.save(); ctx.translate(f.x - (f.d || 0) * f.s * .3, f.y); ctx.scale(f.d < 0 ? -1 : 1, 1); aDraw(ctx, f.k, a / f.dur * ANIM[f.k].n, -f.s / 2, -f.s / 2, f.s, f.s); ctx.restore();
  }
}
function menuVoid(R, lx, ly, now, fingerNear) { // returns true if drawn
  const w = R * 2.15, x = -w / 2;
  if (now - pokeT0 < 1.3) return aDraw(ctx, 'poke', (now - pokeT0) / 1.3 * 16, x, x, w, w);
  if (fingerNear && aOK('body') && aOK('eyes') && aOK('ring')) { // eyes follow the finger
    aDraw(ctx, 'body', 0, x, x, w, w); ctx.save(); ctx.translate(lx * R * .13, ly * R * .09); aDraw(ctx, 'eyes', 0, x, x, w, w); ctx.restore(); return aDraw(ctx, 'ring', 0, x, x, w, w);
  }
  const f = now * 12, cyc = Math.floor(f / 16), v = (cyc * 7919) % 5; return aDraw(ctx, v == 0 ? 'idle_alt' : v == 1 ? 'look' : 'idle', Math.floor(f) % 16, x, x, w, w);
}
