'use strict';
/* VOID - skin layer (v39). Draws the new hand-painted art (assets/*) through the AS loader.
   Every function returns false when its image is not loaded yet, so game.js / ui.js keep their old code-drawn look as a fallback. */
const SK = (() => {
  const nowS = () => performance.now() / 1000;
  const wd = () => (lvl <= 5 ? 1 : lvl <= 9 ? 2 : 3);              // world of the current level
  const isBossLv = () => lvl === 5 || lvl === 9 || lvl === 15;
  const isTower = () => lvl === 1 || lvl === 7 || lvl === 11;
  const g = p => AS.get(p);
  const SC = {}; // pre-scaled copies (halving steps = clean downscale, no shimmer)
  function scaled(p, w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const k = p + '|' + w + 'x' + h; if (SC[k]) return SC[k];
    const im = g(p); if (!im) return null; let src = im, cw = im.naturalWidth || im.width, ch = im.naturalHeight || im.height;
    while (cw / 2 >= w && ch / 2 >= h) { const c = document.createElement('canvas'); c.width = Math.round(cw / 2); c.height = Math.round(ch / 2); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); src = c; cw = c.width; ch = c.height; }
    const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); return SC[k] = o;
  }

  // ---------- layout helpers: measure the real (alpha) bounds of a sheet cell so every sprite can be anchored to the ground / tile top exactly ----------
  const BB = {};
  function bbox(p, i, n) {
    const k = p + '|' + i; if (BB[k]) return BB[k]; const im = g(p); if (!im) return null; const cw = im.width / n, c = document.createElement('canvas'); c.width = 64; c.height = Math.max(1, Math.round(64 * im.height / cw));
    const x = c.getContext('2d'); x.drawImage(im, i * cw, 0, cw, im.height, 0, 0, c.width, c.height); let d; try { d = x.getImageData(0, 0, c.width, c.height).data; } catch (e) { return BB[k] = { l: 0, t: 0, r: 1, b: 1 }; }
    let l = c.width, r = 0, t = c.height, b = 0; for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if (d[(yy * c.width + xx) * 4 + 3] > 40) { if (xx < l) l = xx; if (xx > r) r = xx; if (yy < t) t = yy; if (yy > b) b = yy; }
    if (r < l) return BB[k] = { l: 0, t: 0, r: 1, b: 1 }; return BB[k] = { l: l / c.width, r: (r + 1) / c.width, t: t / c.height, b: (b + 1) / c.height };
  }
  // spike strips are cut into whole spikes (valley to valley) so a row of spikes never starts or ends with a half spike
  const SPC = {};
  function spikeCells(p) {
    if (SPC[p]) return SPC[p]; const im = g(p); if (!im) return null; const W0 = im.width, H0 = im.height, cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
    let d; try { d = x.getImageData(0, 0, W0, H0).data; } catch (e) { return SPC[p] = []; }
    const top = new Float32Array(W0); for (let xx = 0; xx < W0; xx++) { let t = H0; for (let yy = 0; yy < H0; yy++) if (d[(yy * W0 + xx) * 4 + 3] > 40) { t = yy; break; } top[xx] = t; }
    const sm = new Float32Array(W0); for (let xx = 0; xx < W0; xx++) { let s = 0, n = 0; for (let k = -4; k <= 4; k++) { const q = xx + k; if (q >= 0 && q < W0) { s += top[q]; n++; } } sm[xx] = s / n; }
    const R = Math.max(8, Math.round(W0 * .016)), v = []; for (let xx = R; xx < W0 - R; xx++) { let mx = -1, mn = 1e9; for (let k = -R; k <= R; k++) { const q = sm[xx + k]; if (q > mx) mx = q; if (q < mn) mn = q; } let mn3 = 1e9; for (let k = -R * 3; k <= R * 3; k++) { const q = xx + k; if (q >= 0 && q < W0 && sm[q] < mn3) mn3 = sm[q]; } if (sm[xx] >= mx && sm[xx] - mn3 > H0 * .1 && (!v.length || xx - v[v.length - 1] > R)) v.push(xx); }
    const cells = []; for (let i = 0; i + 1 < v.length; i++) if (v[i + 1] - v[i] >= W0 * .04) cells.push([v[i], v[i + 1]]);
    return SPC[p] = cells.length >= 3 ? { cells, H0 } : [];
  }
  function spikeRun(c, x, y, n) {
    const p = 'tiles/spike_w' + wd() + '.webp', im = g(p); if (!im) { rebuildNeed = true; return false; } const sc = spikeCells(p); if (!sc || !sc.cells) return false;
    const cells = sc.cells, H0 = sc.H0, avg = cells.reduce((s, q) => s + q[1] - q[0], 0) / cells.length, m = Math.max(2, Math.round(n / (avg * (.4 / avg)))), seq = []; let acc = 0, i = (x * 7 + y * 3) % cells.length;
    for (let k = 0; k < m; k++) { const q = cells[i % cells.length]; seq.push(q); acc += q[1] - q[0]; i++; }
    const f = n / acc; let dx = x; for (const q of seq) { const w = (q[1] - q[0]) * f, h = Math.min(1.12, H0 * f); c.drawImage(im, q[0], 0, q[1] - q[0], H0, dx, y + 1 - h, w, h); dx += w; } return true;
  }
  // rebuild the pre-rendered wall layer once the wall sheet finishes loading
  let rebuildNeed = false, rebuildKey = '';
  function tick() { if (!rebuildNeed) return; const p = 'tiles/wall_w' + wd() + '.webp'; if (g(p) && rebuildKey !== p + tcPPT) { rebuildKey = p + tcPPT; rebuildNeed = false; try { buildCache(); } catch (e) { } } }

  // ---------- backgrounds ----------
  function layer(p, par, ox, oy, alpha) { // horizontal parallax, mirrored tiling hides seams
    const im = g(p); if (!im) return false; const ih = CH * 1.08, iw = ih * im.width / im.height; let x0 = -((ox * par) % (iw * 2)); if (x0 > 0) x0 -= iw * 2;
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    for (let k = 0, x = x0; x < CW && k < 12; k++, x += iw) { const flip = (Math.round((x - x0) / iw) & 1) === 1; ctx.save(); if (flip) { ctx.translate(x + iw, 0); ctx.scale(-1, 1); ctx.drawImage(im, 0, oy, iw, ih); } else ctx.drawImage(im, x, oy, iw, ih); ctx.restore(); }
    ctx.globalAlpha = 1; return true;
  }
  function vlayer(p, par, oy, alpha) { // tower shaft: scrolls vertically
    const im = g(p); if (!im) return false; const iw = CW * 1.05, ih = iw * im.height / im.width; let y0 = -((oy * par) % (ih * 2)); if (y0 > 0) y0 -= ih * 2;
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    for (let k = 0, y = y0; y < CH && k < 12; k++, y += ih) { const flip = (Math.round((y - y0) / ih) & 1) === 1; ctx.save(); if (flip) { ctx.translate(0, y + ih); ctx.scale(1, -1); ctx.drawImage(im, -CW * .025, 0, iw, ih); } else ctx.drawImage(im, -CW * .025, y, iw, ih); ctx.restore(); }
    ctx.globalAlpha = 1; return true;
  }
  function bg() {
    const w = wd(), cx = cam.x * T, cy = cam.y * T, boss3 = isBossLv();
    if (boss3) { const b = 'bg/b' + w + '_', far = (w === 1 && boss && boss.hp <= 2 && g('bg/b1_far_red.webp')) ? 'bg/b1_far_red.webp' : b + 'far.webp';
      if (!layer(far, .05, cx, 0)) return false; layer(b + 'mid.webp', .25, cx, 0); if (w === 2) layer('bg/b2_gears.webp', .1, cx + nowS() * 14, CH * .1, .35); if (w === 3) layer('bg/b3_cracks.webp', .35, cx, CH * .62, .55); layer(b + 'near.webp', .55, cx, 0); return true; }
    if (isTower()) { const p = w === 1 ? 'bg/w1_far.webp' : 'bg/tower_w' + w + '.webp'; if (!vlayer(p, .22, cy)) return false; return true; }
    if (!layer('bg/w' + w + '_far.webp', .08, cx, 0)) return false;
    layer('bg/w' + w + '_mid.webp', .28, cx, 0); if (w === 2) layer('bg/w2_gears.webp', .2, cx + nowS() * 10, CH * .05, .3); layer('bg/w' + w + '_near.webp', .55, cx, 0); return true;
  }
  function overlayFog() { // foreground mist for worlds 2/3, drawn after the world (cheap, one image)
    if (!(wd() > 1) || isTower() || (typeof lowfx !== 'undefined' && lowfx)) return; const im = g('bg/fog_w' + wd() + '.webp'); if (!im) return;
    ctx.save(); ctx.globalAlpha = .38; const h = CH * .35, w2 = h * im.width / im.height, off = -((nowS() * 6 + cam.x * T * .8) % w2); for (let x = off; x < CW; x += w2) ctx.drawImage(im, x, CH - h, w2 + 1, h); ctx.restore();
  }
  function menuBg(now) {
    const a = g('bg/menu_far.webp'); if (!a) return false; const ih = CH, iw = ih * a.width / a.height;
    ctx.drawImage(a, CW / 2 - iw / 2, 0, iw, ih); const m = g('bg/menu_mid.webp'), n = g('bg/menu_near.webp');
    const drift = (im, sp, al) => { if (!im) return; const w2 = ih * im.width / im.height, off = -((now * sp) % w2); ctx.globalAlpha = al; for (let x = off; x < CW; x += w2) ctx.drawImage(im, x, 0, w2 + 1, ih); ctx.globalAlpha = 1; };
    drift(m, 6, .9); drift(n, 14, .95); ctx.fillStyle = 'rgba(8,4,20,.28)'; ctx.fillRect(0, 0, CW, CH); return true;
  }

  // ---------- tiles ----------
  function wall(c, x, y, Gr, wl, ht) {
    const p = 'tiles/wall_w' + wd() + '.webp', pp = tcPPT, sh = scaled(p, pp * 4, pp * 4); if (!sh) { rebuildNeed = true; return false; }
    const so = (xx, yy) => yy < 0 || xx < 0 || yy >= ht || xx >= wl || Gr[yy][xx] === '#';
    const i = (so(x, y - 1) ? 0 : 1) | (so(x + 1, y) ? 0 : 2) | (so(x, y + 1) ? 0 : 4) | (so(x - 1, y) ? 0 : 8); // bit set = that side is exposed
    c.drawImage(sh, (i & 3) * pp, (i >> 2) * pp, pp, pp, x - .004, y - .004, 1.008, 1.008); return true;
  }
  function spike(c, x, y) {
    const p = 'tiles/spike_w' + wd() + '.webp', im = g(p); if (!im) { rebuildNeed = true; return false; }
    const pp = tcPPT, sh = scaled(p, pp * 3, pp * 3 * im.height / im.width), th = sh.height, tw = sh.width / 3, h = th / tw; // one tile = 1/3 of the strip
    c.drawImage(sh, (x % 3) * tw, 0, tw, th, x, y + 1 - h, 1, h); return true;
  }
  function dm(c, x, y) { const sh = scaled('tiles/dm.webp', Math.ceil(T), Math.ceil(T)); if (!sh) return false; c.drawImage(sh, x - .004, y - .004, 1.008, 1.008); return true; }
  function crumble(c, x, y) {
    const pth = 'tiles/crumble_w' + wd() + '.webp', im = g(pth); if (!im) return false; const k = crumbs.find(q => q.x === x && q.y === y), st = !k || !k.s ? 0 : (k.t > .2 ? 1 : 2), cw = im.width / 3, bb = bbox(pth, 0, 3) || { l: 0, r: 1, t: 0, b: 1 };
    const w = 1.22 / (bb.r - bb.l), h = w * im.height / cw, sh = st === 1 ? Math.sin(nowS() * 70) * .02 : 0; c.drawImage(im, st * cw, 0, cw, im.height, x + .5 - w * (bb.l + bb.r) / 2 + sh, y - h * bb.t + (st === 2 ? (.2 - Math.max(0, k.t)) * 1.5 : 0), w, h); return true;
  }
  function spring(c, x, y, cp) {
    const pth = 'tiles/bounce.webp', im = g(pth); if (!im) return false; const ext = cp < -.04, cw = im.width / 2, b0 = bbox(pth, 0, 2) || { l: 0, r: 1, t: 0, b: 1 }, b1 = bbox(pth, 1, 2) || b0, w = 1.3 / (b0.r - b0.l), h = 1 / (b0.b - b0.t), bb = ext ? b1 : b0;
    c.drawImage(im, (ext ? 1 : 0) * cw, 0, cw, im.height, x + .5 - w * (bb.l + bb.r) / 2, y + 1 - h * bb.b + (ext ? 0 : Math.max(0, cp) * .5), w, h); return true;
  }
  function checkpoint(c, x, y, on, t) {
    const im = g('tiles/checkpoint.webp'); if (!im) return false; const cw = im.width / 2, s = 1.5 + (on ? Math.sin(t * 3) * .05 : 0);
    c.save(); c.translate(x + .5, y + .5); c.rotate(t * (on ? .5 : .15)); c.drawImage(im, (on ? 1 : 0) * cw, 0, cw, im.height, -s / 2, -s / 2, s, s * im.height / cw); c.restore(); return true;
  }
  function goal(c, gl, t) {
    const pth = 'tiles/goal.webp', im = g(pth); if (!im) return false; const open = !(boss && !boss.gone && !boss.dead && isBossLv()), cw = im.width / 2, bb = bbox(pth, open ? 1 : 0, 2) || { l: 0, r: 1, t: 0, b: 1 }, w = 1.35 / (bb.r - bb.l), h = w * im.height / cw, ox = -w * (bb.l + bb.r) / 2, oy = 1 - h * bb.b - 1; // feet of the frame exactly on the floor line
    c.save(); c.translate(gl.x + .5, gl.y + 1); if (open) { const gs = 1.18, cy = -h + h * (bb.t + bb.b) / 2; c.globalCompositeOperation = 'lighter'; c.globalAlpha = .3 + Math.sin(t * 3) * .1; c.drawImage(im, cw, 0, cw, im.height, ox * gs, cy - h * gs / 2, w * gs, h * gs); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    c.drawImage(im, (open ? 1 : 0) * cw, 0, cw, im.height, ox, oy, w, h); c.restore(); return true;
  }
  function lift(c, x, y, t) { const im = g('tiles/lift.webp'); if (!im) return false; const f = Math.floor(t * 10) & 3, ch = im.height / 4; c.save(); c.globalAlpha = .7; c.drawImage(im, 0, f * ch, im.width, ch, x + .1, y, .8, 1); c.restore(); return true; }

  // ---------- enemies ----------
  function saw(c, e, t) { const im = g('en/saw.webp'); if (!im) return false; const f = Math.floor(t * 18) & 7, cw = im.width / 4, ch = im.height / 2, s = 2.3; c.drawImage(im, (f & 3) * cw, (f >> 2) * ch, cw, ch, -s / 2, -s / 2, s, s); return true; }
  function comet(c, e, t) {
    const im = g('en/comet.webp'); if (!im) return false; const lunge = e.st === 2, face = lunge ? (e.vx < 0 ? -1 : 1) : ((typeof P !== 'undefined' && P.x < e.x) ? -1 : 1);
    let f = Math.floor(t * 10) & 7; if (e.st === 1) f = 8 + (Math.floor(t * 16) & 1); else if (lunge) f = 11;
    const cw = im.width / 4, s = lunge ? 2.3 : 1.9; c.save(); c.scale(face, 1); if (lunge) c.rotate(Math.atan2(e.vy || 0, Math.abs(e.vx || 1)) * .6); c.drawImage(im, (f & 3) * cw, (f >> 2) * cw, cw, cw, -s * .5, -s * .5, s, s); c.restore(); return true;
  }

  // ---------- bosses ----------
  const BS = { k: null, last: 'idle', t0: 0, deadT: 0, inv0: -9, warn0: -9, tr0: -9, prevInv: 0, prevWarn: false, prevTr: 0 };
  function sheetF(c, p, f, s, flip) { const im = g(p); if (!im) return false; const cw = im.width / 4; f = Math.max(0, Math.min(15, f | 0)); c.save(); if (flip) c.scale(-1, 1); c.drawImage(im, (f & 3) * cw, (f >> 2) * cw, cw, cw, -s / 2, -s / 2, s, s); c.restore(); return true; }
  function boss_(c, b, t) {
    const n = b.k === 'Y' ? 2 : b.k === 'A' ? 3 : 1, pf = 'boss/b' + n + '_', now = nowS(), S = 4.4;
    if (BS.k !== b) { BS.k = b; BS.t0 = now; BS.inv0 = BS.warn0 = BS.tr0 = -9; BS.prevInv = 0; BS.prevWarn = false; BS.prevTr = 0; BS.deadT = 0; }
    if ((b.inv || 0) > 0 && !(BS.prevInv > 0)) BS.inv0 = now; BS.prevInv = b.inv || 0;
    if (b.warn && !BS.prevWarn) BS.warn0 = now; BS.prevWarn = !!b.warn;
    if ((b.tr || 0) > 0 && !(BS.prevTr > 0)) BS.tr0 = now; BS.prevTr = b.tr || 0;
    const since = now - BS.t0;
    let p, f;
    if (b.dead) { if (!BS.deadT) BS.deadT = now; const d = (now - BS.deadT) * 12; if (d < 16) { p = pf + 'defeat_1.webp'; f = d; } else { p = pf + 'defeat_2.webp'; f = Math.min(15, d - 16); } }
    else if (since < 1.3 && !b.warn) { p = pf + 'intro.webp'; f = since * 12; }
    else if (b.tr > 0 || now - BS.tr0 < 1.1) { p = pf + (b.hp <= 2 ? 'phase3.webp' : 'phase2.webp'); f = (now - BS.tr0) * 14; }
    else if (now - BS.inv0 < .9 && (b.inv || 0) > 0) { p = pf + 'hurt.webp'; f = (now - BS.inv0) * 18; }
    else if (b.warn || now - BS.warn0 < .9) { p = pf + (hz.length ? 'attack_b.webp' : 'attack_a.webp'); f = (now - BS.warn0) * 14; }
    else { p = pf + 'intro.webp'; f = 13 + ((now * 5) % 3) | 0; } // idle: the settled end of the intro, breathing in code
    if (!g(p)) return false;
    const br = 1 + Math.sin(now * 2.2) * .018, bob = Math.sin(now * 1.6) * .08;
    c.save(); c.translate(0, bob); c.scale(br, 1 / br);
    if (b.dead) c.globalAlpha = 1; sheetF(c, p, f, S, false); c.restore();
    if (g(pf + 'boom.webp') && b.dead && !b.gone) { c.save(); c.globalCompositeOperation = 'lighter'; sheetF(c, pf + 'boom.webp', ((now - BS.deadT) * 10) % 16, S * 1.2); c.restore(); }
    return true;
  }
  function emblem(x, y, s) { const im = g('boss/b' + (boss && boss.k === 'Y' ? 2 : boss && boss.k === 'A' ? 3 : 1) + '_emblem.webp'); if (!im) return false; ctx.drawImage(im, x - s / 2, y - s / 2, s, s); return true; }
  let lvlSeen = -1, lvlT0 = 0;
  function bossTitle() {
    if (lvlSeen !== lvl) { lvlSeen = lvl; lvlT0 = nowS(); } const dt = nowS() - lvlT0; if (dt > 3.2 || !boss) return;
    const im = g('boss/b' + (boss.k === 'Y' ? 2 : boss.k === 'A' ? 3 : 1) + '_title.webp'); if (!im) return; const w = Math.min(CW * .62, 760), h = w * im.height / im.width, a = Math.min(1, dt * 2, (3.2 - dt) * 2);
    ctx.save(); ctx.globalAlpha = a; ctx.drawImage(im, CW / 2 - w / 2, CH * .3 - h / 2, w, h); ctx.restore();
  }
  function hz_(c, h) { // boss floor spikes: warning decal, then the spike burst
    const w = wd(), pop = g('boss/b' + w + '_spike_pop.webp'), warn = g('boss/b' + w + '_spike_warn.webp'); if (!pop || !warn) return false;
    const y = (typeof H !== 'undefined' ? H : 12) - 1;
    if (h.t > .8) { c.save(); c.globalAlpha = .55 + Math.sin(nowS() * 30) * .25; c.drawImage(warn, h.x, y + .55, h.w, .45); c.restore(); }
    else { const k = Math.min(1, (.8 - h.t) / .25), n = Math.max(1, Math.round(h.w / 1.2)), sw = h.w / n; for (let i = 0; i < n; i++) c.drawImage(pop, h.x + i * sw - sw * .15, y + 1 - 1.5 * k, sw * 1.3, 1.5 * k); }
    return true;
  }

  // ---------- effects ----------
  const FXL = [];
  const FXD = { pop: ['fx/enemy_pop.webp', 2.2, .5], bounce: ['fx/bounce.webp', 1.9, .5, .74], cp: ['fx/checkpoint_fx.webp', 3.2, .9], star: ['fx/star_burst.webp', 2.4, .6], bite: ['fx/minihole_bite.webp', 2.4, .6], recharge: ['fx/recharge.webp', 2.6, .7], boom: ['fx/death_crack.webp', 2.4, .6] };
  function fxAdd(k, x, y, sc) { const d = FXD[k]; if (!d || FXL.length > 24) return; FXL.push({ k, x, y, s: (sc || 1) * d[1], t0: nowS(), dur: d[2], an: d[3] }); }
  function fxDraw(c) {
    const now = nowS(); for (let i = FXL.length - 1; i >= 0; i--) { const q = FXL[i], k = (now - q.t0) / q.dur; if (k >= 1) { FXL.splice(i, 1); continue; } const d = FXD[q.k], im = g(d[0]); if (!im) continue; const n = q.k === 'boom' ? 2 : 4, cw = im.width / n, ch = im.height / n, f = Math.min(n * n - 1, Math.floor(k * n * n));
      c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(im, (f % n) * cw, ((f / n) | 0) * ch, cw, ch, q.x - q.s / 2, q.an != null ? q.y - q.s * q.an : q.y - q.s / 2, q.s, q.s); c.restore(); }
  }

  // ---------- Void abilities overlays ----------
  function shield(cx, cy, t) {
    const im = g('void/shield.webp'); if (!im) return false; const f = Math.floor(t * 14) & 15, cw = im.width / 4, s = 2.5 * (1 + Math.sin(t * 3) * .02), bl = shieldT < 1 ? .55 + .45 * Math.sin(t * 30) : 1;
    ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = bl; ctx.drawImage(im, (f & 3) * cw, (f >> 2) * cw, cw, cw, -s / 2, -s / 2, s, s); ctx.restore(); return true;
  }
  function timefx(cx, cy, t) {
    const im = g('void/time.webp'); if (!(timeT > 0) || !im) return false; const f = Math.floor(t * 8) & 15, cw = im.width / 4, s = 3.4, fade = Math.min(1, timeT * 2.5, (3 - timeT) * 6 + .2);
    ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = fade * .9; ctx.drawImage(im, (f & 3) * cw, (f >> 2) * cw, cw, cw, -s / 2, -s / 2, s, s); ctx.restore(); return true;
  }

  // ---------- UI ----------
  function plate(p, x, y, w, h) { const im = g(p); if (!im) return false; const a = im.width / im.height; let dw = w, dh = w / a; if (dh > h) { dh = h; dw = h * a; } ctx.drawImage(im, x, y + (h - dh) / 2, dw, dh); return true; }
  function badge(id, on, x, y, s) { const im = g('badges/' + id + (on ? '' : '_l') + '.webp') || (!on ? null : null); if (!im) return false; ctx.drawImage(im, x - s / 2, y - s / 2, s, s); return true; }
  function star(on, x, y, s) { const im = g('ui/star_' + (on ? 'filled' : 'empty') + '.webp'); if (!im) return false; ctx.drawImage(im, x - s / 2, y - s / 2, s, s); return true; }
  return { spikeRun, tick, bg, overlayFog, menuBg, wall, spike, dm, crumble, spring, checkpoint, goal, lift, saw, comet, boss: boss_, emblem, bossTitle, hz: hz_, fxAdd, fxDraw, shield, timefx, plate, badge, star };
})();
