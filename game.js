'use strict';
/* VOID - batch 1: movement feel + physics. Units = tiles. */
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let CW, CH, DPR, T;
function resize() { DPR = Math.min(devicePixelRatio || 1, 2); CW = innerWidth; CH = innerHeight; cv.width = CW * DPR; cv.height = CH * DPR; T = CH / 12; }
addEventListener('resize', resize); resize();

// ---------- Tuning (tweak these to change the "feel") ----------
const GRAV = 55, FALL_MUL = 1.55, CUT_MUL = 2.6, APEX_MUL = .6, MAXFALL = 22;
const VMAX = 9, ACC = 70, DEC = 60, AIR = 50, AIR_DRAG = 12, JV = 19;
const COYOTE = .1, BUFFER = .1, WALL_SLIDE = 3.5, WALL_LOCK = .13;

// ---------- Levels: # solid, ^ spike, S start, G goal ----------
const box = (w, h, rs) => {
  const g = []; for (let y = 0; y < h; y++) { g.push([]); for (let x = 0; x < w; x++) g[y].push(x == 0 || y == 0 || x == w - 1 || y == h - 1 ? '#' : '.'); }
  for (const [x, y, a, b, c] of rs) for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) g[j][i] = c;
  return g;
};
const PAT = {
  spikes: x => [[x + 3, 9, 2, 1, '^']],
  pit: x => [[x + 3, 10, 4, 1, '^']],
  stairs: x => [[x + 2, 8, 3, 2, '#'], [x + 5, 6, 3, 4, '#']],
  field: x => [[x + 1, 9, 7, 1, '^'], [x + 2, 7, 2, 1, '#'], [x + 5, 7, 2, 1, '#']],
  dashgap: x => [[x, 9, 1, 1, 'D'], [x + 2, 10, 7, 1, '^']],
  dashchain: x => [[x + 1, 10, 21, 1, '^'], [x + 1, 8, 2, 1, '#'], [x + 10, 8, 2, 1, '#'], [x + 19, 8, 2, 1, '#']],
  patrol: x => [[x + 1, 9, 1, 1, 'K'], [x + 7, 9, 1, 1, 'e']],
  guard: x => [[x + 1, 9, 1, 1, 'R'], [x + 5, 9, 1, 1, '^'], [x + 10, 9, 1, 1, 'k']],
  starpair: x => [[x + 3, 9, 1, 1, 'e'], [x + 9, 9, 1, 1, 'e']],
  cometzone: x => [[x + 3, 9, 2, 1, '^'], [x + 7, 5, 1, 1, 'm']],
  gauntlet: x => [[x + 2, 9, 1, 1, 'e'], [x + 6, 9, 2, 1, '^'], [x + 13, 9, 1, 1, 'k']],
  shieldwalk: x => [[x, 9, 1, 1, 'H'], [x + 3, 9, 7, 1, '^'], [x + 2, 6, 10, 1, '#']],
  sawrun: x => [[x, 9, 1, 1, 'T'], [x + 2, 1, 12, 7, '#'], [x + 8, 9, 1, 1, 'w']],
  blinkwall: x => [[x, 9, 1, 1, 'W'], [x + 5, 1, 3, 9, '#']],
  blinkpit: x => [[x + 2, 10, 9, 1, '^']],
  blinkmaze: x => [[x + 4, 1, 2, 9, '#'], [x + 11, 1, 2, 9, '#'], [x + 8, 9, 1, 1, 'e']],
  lift: x => [[x, 9, 1, 1, 'L'], [x + 2, 1, 3, 9, 'U'], [x + 5, 3, 5, 7, 'g']],
  crumble: x => [[x + 1, 10, 12, 1, '^'], [x + 2, 9, 1, 1, 'c'], [x + 5, 9, 1, 1, 'c'], [x + 8, 9, 1, 1, 'c'], [x + 11, 9, 1, 1, 'c']],
  wall: x => [[x + 3, 5, 1, 5, '#'], [x + 4, 5, 3, 1, '#']],
  bounce: x => [[x, 9, 1, 1, 'B'], [x + 2, 9, 1, 1, 'b'], [x + 5, 5, 2, 5, 'g']],
  cp: x => [[x + 2, 9, 1, 1, 'C']],
};
const PW = { spikes: 10, pit: 10, stairs: 12, field: 10, dashgap: 13, crumble: 14, wall: 10, bounce: 10, dashchain: 24, patrol: 14, guard: 14, starpair: 14, cometzone: 14, gauntlet: 16, shieldwalk: 14, sawrun: 16, blinkwall: 12, blinkpit: 15, blinkmaze: 18, lift: 12, cp: 6 };
function runway(n, seq, par) {
  let x = 6; const r = [[2, 9, 1, 1, 'S']];
  let lc = 0; for (const k of seq) { if (k == 'cp' && x - lc < 38) continue; if (k == 'cp') lc = x; r.push(...PAT[k](x)); x += PW[k]; }
  r.push([x + 2, 9, 1, 1, 'G']); const w = x + 6; r.unshift([1, 10, w - 2, 1, '#']); return { n, w, h: 12, r, par };
}
function tower() {
  const H = 100, L = i => H - 5 - 3 * i, r = [[2, H - 2, 2, 1, '^'], [1, H - 2, 1, 1, 'S']];
  const ledge = (right, y) => right ? [3, y, 2, 1, '#'] : [1, y, 2, 1, '#'];
  for (let i = 0; i < 10; i++) { const y = L(i), right = i % 2 == 0; r.push(ledge(right, y)); if (i % 3 == 2) r.push(right ? [3, y - 1, 1, 1, '^'] : [2, y - 1, 1, 1, '^']); }
  r.push([1, L(9) - 1, 1, 1, 'C']);
  for (let i = 10; i < 20; i++) { const y = L(i), right = i % 2 == 0; r.push(i == 10 ? ledge(right, y) : right ? [4, y, 1, 1, 'c'] : [1, y, 1, 1, 'c']); }
  r.push([4, L(10) - 1, 1, 1, 'C']);
  const y0 = L(19) - 3; r.push([0, y0 - 33, 1, 37, 'g'], [5, y0 - 33, 1, 37, 'g']);
  for (let k = 0; k < 7; k++) {
    const y = y0 - 5 * k, right = k % 2 == 0; r.push(ledge(right, y));
    if (k < 6) r.push(right ? [4, y - 1, 1, 1, 'b'] : [1, y - 1, 1, 1, 'b']); else r.push([3, y - 1, 1, 1, 'G']);
  }
  r.push([3, y0 - 1, 1, 1, 'C'], [1, y0 + 2, 1, 1, 'B']);
  return { n: 'التسلّق', w: 6, h: H, r, par: 100 };
}
const LEVELS = [
  runway('أول خطوة', ['spikes', 'pit', 'cp', 'stairs', 'spikes', 'cp', 'bounce', 'wall', 'cp', 'field', 'pit'], 45),
  tower(),
  runway('عبور الفراغ', ['spikes', 'dashgap', 'cp', 'wall', 'crumble', 'dashgap', 'stairs', 'cp', 'bounce', 'field', 'wall', 'cp', 'dashchain', 'crumble', 'dashgap', 'field'], 120),
  runway('حرّاس المجلس', ['patrol', 'cp', 'guard', 'dashgap', 'cp', 'cometzone', 'starpair', 'cp', 'gauntlet', 'bounce', 'cp', 'cometzone', 'guard', 'dashchain', 'cp', 'gauntlet', 'starpair'], 150),
  runway('قلب المجلس', ['shieldwalk', 'cp', 'gauntlet', 'cometzone', 'cp', 'guard', 'shieldwalk', 'cp', 'starpair', 'dashchain', 'cp', 'gauntlet', 'cometzone', 'shieldwalk', 'cp', 'guard', 'starpair', 'crumble', 'gauntlet'], 220),
  { n: 'رئيس المجلس', w: 32, h: 12, par: 90, r: [[1, 10, 30, 1, '#'], [5, 7, 4, 1, '#'], [23, 7, 4, 1, '#'], [14, 5, 4, 1, '#'], [2, 9, 1, 1, 'S'], [3, 9, 1, 1, 'Z'], [16, 3, 1, 1, 'X']] },
  runway('ساعة الكون', ['sawrun', 'cp', 'spikes', 'stairs', 'cp', 'guard', 'sawrun', 'cp', 'cometzone', 'dashchain', 'cp', 'sawrun', 'gauntlet'], 200),
  runway('عاصفة الزمن', ['gauntlet', 'sawrun', 'cp', 'bounce', 'shieldwalk', 'cp', 'sawrun', 'cometzone', 'starpair', 'cp', 'dashgap', 'sawrun', 'cp', 'gauntlet', 'guard', 'sawrun', 'shieldwalk'], 260),
  { n: 'ساعي الزمن', w: 32, h: 12, par: 100, r: [[1, 10, 30, 1, '#'], [4, 7, 3, 1, '#'], [25, 7, 3, 1, '#'], [11, 6, 3, 1, '#'], [18, 6, 3, 1, '#'], [2, 9, 1, 1, 'S'], [3, 9, 1, 1, 'V'], [16, 3, 1, 1, 'Y']] },
  runway('ثقب الدودة', ['blinkwall', 'cp', 'blinkpit', 'lift', 'cp', 'blinkwall', 'sawrun', 'cp', 'blinkmaze', 'guard', 'cp', 'blinkpit', 'gauntlet', 'blinkwall'], 230),
  runway('صدع الأبعاد', ['blinkmaze', 'sawrun', 'cp', 'blinkpit', 'shieldwalk', 'cp', 'blinkwall', 'cometzone', 'starpair', 'cp', 'blinkmaze', 'lift', 'dashchain', 'cp', 'blinkpit', 'sawrun', 'blinkwall', 'gauntlet'], 300),
];

const UNLOCK = [2, 4, 6, 9]; // level index where dash / shield / time / blink unlock
let scr = 'menu', attempts = [], cur = [], frameN = 0, echo = null, maxLv = 0, prog = {};
// ---------- State ----------
let G, W, H, lvl = 0, start = { x: 1, y: 1 }, goal = { x: 1, y: 1 };
let P, state = 'play', deadT = 0, winT = 0, hitstop = 0, shake = 0, time = 0, runT = 0, started = false;
let deaths = 0, lvlDeaths = 0, jb = 0, cy = 0, wt = 0, wdir = 0, lock = 0, hintT = 7;
const cam = { x: 0, y: 0 }, parts = [], trail = [], crumbs = [], dust = [], lit = new Set(), hints = [], cracks = [], en = [], orbs = [], hz = []; let boss = null; let curHint = null, shieldT = 0, shieldCD = 0, inv = 0, timeT = 0, timeCD = 0, blinkCD = 0, idle = 0, dashT = 0, dashCD = 0, canDash = true, dashDir = 1;
const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: .2 + Math.random() * .8 }));
try { const sv = JSON.parse(localStorage.getItem('void_save') || '{}'); deaths = +(sv.deaths || 0); prog = sv.prog || {}; maxLv = sv.maxLv || 0; } catch (e) { }
const save = () => { try { localStorage.setItem('void_save', JSON.stringify({ deaths, prog, maxLv })); } catch (e) { } };
const sprite = new Image(); sprite.src = 'void.png';

function load(i) {
  lvl = i; scr = 'game'; started = true; attempts = []; cur = []; echo = null; const L = LEVELS[i]; W = L.w; H = L.h; G = box(W, H, L.r); lvlDeaths = 0; runT = 0; state = 'play'; parts.length = 0; trail.length = 0; crumbs.length = 0; lit.clear(); idle = 0; hints.length = 0; cracks.length = 0; en.length = 0; orbs.length = 0; hz.length = 0; boss = null; goal = { x: -99, y: -99 };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = G[y][x];
    if (ch == 'S') { start = { x, y }; G[y][x] = '.'; }
    if (ch == 'G') { goal = { x, y }; G[y][x] = '.'; }
    if (ch == 'c') crumbs.push({ x, y, s: 0, t: 0 });
    if ('DBKRHZTWVL'.includes(ch)) { hints.push({ x, y, k: ch }); G[y][x] = '.'; }
    if (ch == 'X' || ch == 'Y') { boss = { x, y, hx: x + .5, hp: 6, cd: 2, tm: 0, inv: 0, warn: false, k: ch }; G[y][x] = '.'; }
    if ('emkw'.includes(ch)) { en.push({ t: ch, x: x + .1, y: y + .2, hx: x + .1, hy: y + .2, dir: -1, st: 0, tm: 0, cd: 1.2, vx: 0, vy: 0, dead: false, dAt: 0 }); G[y][x] = '.'; }
  }
  dust.length = 0; for (let k = 0; k < W * 1.2; k++) dust.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0 });
  spawn(); const cm = camTarget(); cam.x = cm.x; cam.y = cm.y; onLevelLoad(i);
}
function spawn() {
  P = { x: start.x + .1, y: start.y + .2, w: .8, h: .8, vx: 0, vy: 0, on: false, face: 1, sx: 1, sy: 1 };
  jb = 0; cy = 0; wt = 0; lock = 0; state = 'play'; dashT = 0; canDash = true;
  shieldT = 0; shieldCD = 0; inv = .5; timeT = 0; timeCD = 0; blinkCD = 0; hz.length = 0; if (boss) { boss.cd = 2.2; boss.inv = 0; } orbs.length = 0; for (const e of en) { if (e.dead && e.dAt >= lit.size) e.dead = false; e.x = e.hx; e.y = e.hy; e.st = 0; e.tm = 0; e.cd = 1.2; e.dir = -1; }
}

// ---------- Input: floating analog (left half) + jump (right half) ----------
const inp = { sax: 0, jump: false, jp: false, dp: false, sp: false, tp: false, bp: false }, keys = {}; let stick = null; const jumpIds = new Set();
const press = () => { inp.jump = true; inp.jp = true; };
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); cv.setPointerCapture(e.pointerId);
  if (scr != 'game') return scrTap(e.clientX, e.clientY); if (comicOn()) return comicTap(e.clientX, e.clientY); if (e.clientX > CW - 64 && e.clientY < 64) { scr = 'map'; started = false; return; }
  if (e.clientX < CW / 2 && !stick) stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
  else { const k = btnHit(e.clientX, e.clientY); if (k >= 0) { inp[['dp', 'sp', 'tp', 'bp'][k]] = true; btnFlash[k] = 1; if (navigator.vibrate) navigator.vibrate(12); } else { jumpIds.add(e.pointerId); press(); } }
});
cv.addEventListener('pointermove', e => {
  if (!stick || e.pointerId != stick.id) return;
  const R = T * 1.6; stick.x = e.clientX; stick.y = e.clientY;
  const dx = stick.x - stick.ox;
  if (Math.abs(dx) > R) stick.ox = stick.x - Math.sign(dx) * R; // origin follows finger -> instant reversals
  const d = (stick.x - stick.ox) / R;
  inp.sax = Math.abs(d) < .18 ? 0 : Math.max(-1, Math.min(1, d));
});
const up = e => {
  if (stick && e.pointerId == stick.id) { stick = null; inp.sax = 0; }
  if (jumpIds.delete(e.pointerId) && !jumpIds.size) inp.jump = false;
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('keydown', e => {
  if (e.repeat) return; keys[e.code] = 1;
  if (['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyX'].includes(e.code)) press();
  if (e.code == 'KeyR') die(true); if (e.code == 'ShiftLeft' || e.code == 'KeyK') inp.dp = true; if (e.code == 'KeyL' || e.code == 'KeyE') inp.sp = true; if (e.code == 'KeyT' || e.code == 'KeyQ') inp.tp = true; if (e.code == 'KeyB' || e.code == 'KeyV') inp.bp = true;
});
addEventListener('keyup', e => { keys[e.code] = 0; if (['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyX'].includes(e.code)) inp.jump = jumpIds.size > 0; });
const kbAx = () => ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------- Physics ----------
const S = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= W || y >= H || '#bcg'.includes(G[y][x]); };
const Sw = (x, y) => S(x, y) && !(G[Math.floor(y)] && G[Math.floor(y)][Math.floor(x)] == 'g');
const approach = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);
function burst(x, y, n, col, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (.3 + Math.random()) * sp; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .5 + Math.random() * .5, c: col, s: .06 + Math.random() * .12 }); } }
function die(force) {
  if (state != 'play') return;
  if (!force && (shieldT > 0 || inv > 0)) { if (shieldT > 0) { shieldT = 0; shieldCD = 6; inv = 1; burst(P.x + .4, P.y + .4, 24, '#7fe9ff', 9); shake = .15; say(pick(Q.shield), 2.4); } return; }
  state = 'dead'; deadT = .55; deaths++; lvlDeaths++; save(); attempts.push(cur); cur = []; if (attempts.length > 40) attempts.shift(); if (navigator.vibrate) navigator.vibrate(35); for (const h of hints) if (Math.abs(P.x - h.x) < 9 && Math.abs(P.y - h.y) < 7) h.d = (h.d || 0) + 1; onDeath(); cracks.push({ x: P.x + .4, y: Math.min(P.y + .4, H - .6), a: Math.random() * 6.28 }); if (cracks.length > 150) cracks.shift();
  burst(P.x + .4, P.y + .4, 36, '#a66bff', 12); burst(P.x + .4, P.y + .4, 14, '#5ee7ff', 9); shake = .5; hitstop = .07;
}
function camTarget() {
  const vw = CW / T, vh = 12; let x = P.x + P.w / 2 - vw / 2 + P.vx * .1, y = P.y + P.h / 2 - vh / 2;
  x = W <= vw ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, x)); y = H <= vh ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, y));
  return { x, y };
}
function squash(sx, sy) { P.sx = sx; P.sy = sy; }

function update(dt) {
  if (comicOn()) return; talkUpdate(dt);
  time += dt; if (hintT > 0) hintT -= dt;
  if (shake > 0) shake -= dt;
  if (hitstop > 0) { hitstop -= dt; return; }
  for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 20 * dt; q.l -= dt; }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].l <= 0) parts.splice(i, 1);
  if (state == 'dead') { if ((deadT -= dt) <= 0) spawn(); return; }
  if (state == 'win') { if ((winT -= dt) <= 0) endLevel(); return; }
  runT += dt; const p = P; if ((frameN++ % 3) == 0) cur.push([p.x, p.y, p.face]);
  const ax = inp.sax || kbAx(); if (ax) p.face = Math.sign(ax);
  if (inp.jp) { jb = BUFFER; inp.jp = false; } else jb -= dt;

  const wl = Sw(p.x - .06, p.y + .2) || Sw(p.x - .06, p.y + p.h - .2), wr = Sw(p.x + p.w + .06, p.y + .2) || Sw(p.x + p.w + .06, p.y + p.h - .2);
  const wd = wl ? -1 : wr ? 1 : 0;
  if (wd && !p.on) { wt = .1; wdir = wd; } else wt -= dt;
  lock -= dt; cy = p.on ? COYOTE : cy - dt;

  // horizontal
  let rate = p.on ? (ax ? ACC : DEC) : (ax ? AIR : AIR_DRAG);
  if (ax && Math.sign(ax) != Math.sign(p.vx) && p.vx) rate *= 1.8;
  if (lock <= 0) p.vx = approach(p.vx, ax * VMAX, rate * dt);

  // jump / wall jump
  if (jb > 0) {
    if (cy > 0) { p.vy = -JV; cy = 0; jb = 0; p.on = false; squash(.7, 1.3); burst(p.x + .4, p.y + .8, 6, '#8f6bff', 3); }
    else if (wt > 0) { p.vx = -wdir * VMAX * (ax * wdir > 0 ? .5 : .95); p.vy = -JV * .95; lock = WALL_LOCK; wt = 0; jb = 0; p.face = -wdir; squash(.75, 1.25); tip('wall'); burst(p.x + (wdir > 0 ? .8 : 0), p.y + .4, 8, '#5ee7ff', 4); }
  }
  // gravity: heavier on the way down, cut when jump released, floaty apex
  let g = GRAV;
  if (p.vy > 0) g *= FALL_MUL; else if (!inp.jump) g *= CUT_MUL; else if (p.vy > -2.5) g *= APEX_MUL;
  p.vy = Math.min(p.vy + g * dt, MAXFALL);
  { const ty = Math.floor(p.y + .4), lt = G[ty] && G[ty][Math.floor(p.x + .4)]; if (lt == 'U') p.vy = p.vy > -8 ? Math.max(p.vy - 140 * dt, -8) : p.vy; }
  if (wd && !p.on && p.vy > 0 && ax * wd > 0) p.vy = Math.min(p.vy, WALL_SLIDE);

  // dash (Spaghettification): unlocked from level 2, one per air-time, recharges on ground/wall
  if (shieldT > 0 && (shieldT -= dt) <= 0) shieldCD = 6; inv -= dt; shieldCD -= dt;
  if (timeT > 0 && (timeT -= dt) <= 0) timeCD = 8; timeCD -= dt;
  if (inp.sp) { inp.sp = false; if (lvl >= UNLOCK[1] && shieldCD <= 0 && shieldT <= 0) { shieldT = 4; burst(p.x + .4, p.y + .4, 14, '#7fe9ff', 6); } }
  if (inp.tp) { inp.tp = false; if (lvl >= UNLOCK[2] && timeCD <= 0 && timeT <= 0) { timeT = 3; burst(p.x + .4, p.y + .4, 18, '#b79cff', 7); say(pick(Q.time), 2.4); } }
  blinkCD -= dt; if (inp.bp) { inp.bp = false; if (lvl >= UNLOCK[3] && blinkCD <= 0) doBlink(); }
  if (p.on || wd) canDash = true; dashCD -= dt;
  if (inp.dp) { inp.dp = false; if (lvl >= UNLOCK[0] && canDash && dashCD <= 0 && dashT <= 0) { dashT = .16; canDash = false; dashCD = .35; dashDir = ax ? Math.sign(ax) : p.face; p.face = dashDir; squash(1.6, .55); shake = .15; burst(p.x + .4, p.y + .4, 12, '#5ee7ff', 8); tip('dash'); } }
  if (dashT > 0) { dashT -= dt; p.vx = dashDir * 24; p.vy = 0; trail.push({ x: p.x, y: p.y, a: .8 }); if (dashT <= 0) p.vx = dashDir * VMAX * 1.2; }
  // move X
  p.x += p.vx * dt;
  for (let ty = Math.floor(p.y + .01); ty <= Math.floor(p.y + p.h - .01); ty++)
    for (let tx = Math.floor(p.x); tx <= Math.floor(p.x + p.w); tx++) if (S(tx, ty)) {
      if (p.vx > 0) p.x = tx - p.w - .0001; else if (p.vx < 0) p.x = tx + 1 + .0001; p.vx = 0;
    }
  // move Y
  const was = p.on, lv = p.vy; p.y += p.vy * dt; p.on = false;
  for (let ty = Math.floor(p.y); ty <= Math.floor(p.y + p.h); ty++)
    for (let tx = Math.floor(p.x + .01); tx <= Math.floor(p.x + p.w - .01); tx++) if (S(tx, ty)) {
      if (p.vy > 0) { p.y = ty - p.h - .0001; p.on = true; p.vy = 0; } else if (p.vy < 0) { p.y = ty + 1 + .0001; p.vy = 0; }
    }
  if (p.on && !was && lv > 6) { squash(1.3, .7); burst(p.x + .4, p.y + .8, 5, '#8f6bff', 3); }
  p.sx += (1 - p.sx) * Math.min(1, dt * 14); p.sy += (1 - p.sy) * Math.min(1, dt * 14);

  // world interaction: bounce pads, crumbling floor, checkpoints, dust pulled by gravity
  if (p.on) {
    const bx = Math.floor(p.x + .4), by = Math.floor(p.y + p.h + .1), t = G[by] && G[by][bx];
    if (t == 'b') { p.vy = -25.5; p.on = false; squash(.6, 1.4); burst(p.x + .4, p.y + .8, 10, '#5ee7ff', 5); tip('bounce'); }
    if (t == 'c') { const k = crumbs.find(q => q.x == bx && q.y == by); if (k && !k.s) { k.s = 1; k.t = .4; tip('crumble'); } }
  }
  for (const k of crumbs) {
    if (!k.s) continue; k.t -= timeT > 0 ? dt * .35 : dt; if (k.t > 0) continue;
    if (k.s == 1) { G[k.y][k.x] = '.'; k.s = 2; k.t = 2; burst(k.x + .5, k.y + .5, 8, '#7a5a9a', 4); }
    else if (p.x < k.x + 1 && p.x + p.w > k.x && p.y < k.y + 1 && p.y + p.h > k.y) k.t = .3; else { G[k.y][k.x] = 'c'; k.s = 0; }
  }
  for (let ty = Math.floor(p.y); ty <= Math.floor(p.y + p.h); ty++) for (let tx = Math.floor(p.x); tx <= Math.floor(p.x + p.w); tx++)
    if (G[ty] && G[ty][tx] == 'C' && !lit.has(tx + ',' + ty)) { lit.add(tx + ',' + ty); start = { x: tx, y: ty }; burst(tx + .5, ty + .5, 16, '#7dffb0', 6); tip('cp'); }
  for (let ty = Math.floor(p.y) - 1; ty <= Math.floor(p.y) + 1; ty++) for (let tx = Math.floor(p.x) - 2; tx <= Math.floor(p.x) + 3; tx++) if (G[ty] && G[ty][tx] == '^') tip('spike');
  for (const d of dust) {
    const dx = p.x + .4 - d.x, dy = p.y + .4 - d.y, r2 = dx * dx + dy * dy + .5;
    if (r2 < 30) { d.vx += dx / r2 * 12 * dt; d.vy += dy / r2 * 12 * dt; } d.vx *= .98; d.vy *= .98; d.x += d.vx * dt; d.y += d.vy * dt;
    if (r2 < .6) { d.x = Math.random() * W; d.y = Math.random() * H; d.vx = d.vy = 0; }
  }
  updEnemies(timeT > 0 ? dt * .35 : dt);
  curHint = hints.find(h => (h.d || 0) >= 3 && Math.abs(p.x - h.x) < 6 && Math.abs(p.y - h.y) < 6) || null;
  idle = (ax || inp.jump || !p.on) ? 0 : idle + dt;
  if (echo && (echo.t += dt) > 1.6) echo = null;
  if (idle > 3.5 && !echo) { echo = { x: p.x + (p.face > 0 ? -1.5 : 1.5), y: p.y, t: 0 }; say(pick(Q.echo), 2.6); idle = -5; }
  // hazards + goal
  for (let ty = Math.floor(p.y); ty <= Math.floor(p.y + p.h); ty++) for (let tx = Math.floor(p.x); tx <= Math.floor(p.x + p.w); tx++) {
    if (ty < 0 || tx < 0 || ty >= H || tx >= W) continue;
    if (G[ty][tx] == '^' && p.x + .1 < tx + .8 && p.x + p.w - .1 > tx + .2 && p.y + p.h - .1 > ty + .5 && p.y + .1 < ty + 1) die();
  }
  if (state == 'play' && Math.abs(p.x + .4 - goal.x - .5) < .6 && Math.abs(p.y + .4 - goal.y - .5) < .7) { state = 'win'; winT = 1.8; onWin(); burst(goal.x + .5, goal.y + .5, 40, '#5ee7ff', 10); }
  if (state == 'play' && p.y > H + 2) die(true);

  if (Math.abs(p.vx) > 7 || p.vy > 14 || p.vy < -14) trail.push({ x: p.x, y: p.y, a: .5 });
  for (const t of trail) t.a -= dt * 3; while (trail.length && trail[0].a <= 0) trail.shift();
  const c = camTarget(); cam.x += (c.x - cam.x) * .12; cam.y += (c.y - cam.y) * .12;
}

// ---------- Rendering ----------
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, '#0b0620'); bg.addColorStop(1, '#1d0c3f'); ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);
  for (const s of stars) { const x = ((s.x * CW - cam.x * T * s.z * .3) % CW + CW) % CW, y = ((s.y * CH - cam.y * T * s.z * .3) % CH + CH) % CH; ctx.fillStyle = `rgba(200,180,255,${.25 + s.z * .5})`; ctx.fillRect(x, y, 1 + s.z * 1.5, 1 + s.z * 1.5); }
  const sx = shake > 0 ? (Math.random() - .5) * shake * .5 : 0, sy = shake > 0 ? (Math.random() - .5) * shake * .5 : 0;
  ctx.setTransform(DPR * T, 0, 0, DPR * T, (-cam.x + sx) * T * DPR, (-cam.y + sy) * T * DPR);
  const vw = CW / T;
  for (let y = Math.max(0, Math.floor(cam.y)); y <= Math.min(H - 1, Math.ceil(cam.y + 12)); y++) for (let x = Math.max(0, Math.floor(cam.x)); x <= Math.min(W - 1, Math.ceil(cam.x + vw)); x++) {
    const c = G[y][x];
    if (c == '#') {
      ctx.fillStyle = '#1a0e3b'; ctx.fillRect(x, y, 1, 1); ctx.fillStyle = 'rgba(120,80,255,.08)'; ctx.fillRect(x + .12, y + .12, .76, .76); ctx.fillStyle = '#6a3fd6';
      if (!S(x, y - 1)) ctx.fillRect(x, y, 1, .08); if (!S(x - 1, y)) ctx.fillRect(x, y, .05, 1); if (!S(x + 1, y)) ctx.fillRect(x + .95, y, .05, 1); if (!S(x, y + 1)) ctx.fillRect(x, y + .95, 1, .05);
    } else if (c == 'U') { ctx.fillStyle = 'rgba(94,231,255,.1)'; ctx.fillRect(x, y, 1, 1); ctx.fillStyle = 'rgba(190,245,255,.6)'; const o = (time * 2 + y * .37 + x * .21) % 1; ctx.fillRect(x + .45, y + 1 - o, .1, .25);
    } else if (c == 'g') { ctx.fillStyle = '#12082a'; ctx.fillRect(x, y, 1, 1); ctx.strokeStyle = 'rgba(214,120,255,.75)'; ctx.lineWidth = .04; ctx.strokeRect(x + .06, y + .06, .88, .88); const sw = time * 1.5 + x * .7 + y * .5; ctx.beginPath(); ctx.arc(x + .5, y + .5, .22, sw, sw + 4); ctx.stroke(); ctx.fillStyle = 'rgba(214,120,255,.6)'; ctx.fillRect(x + .48 + Math.cos(sw) * .3, y + .48 + Math.sin(sw) * .3, .05, .05);
    } else if (c == 'b') { ctx.fillStyle = '#0e6f86'; ctx.fillRect(x + .1, y + .75, .8, .25); ctx.fillStyle = '#5ee7ff'; ctx.fillRect(x + .05, y + .6 + Math.sin(time * 8) * .03, .9, .15);
    } else if (c == 'c') { const k = crumbs.find(q => q.x == x && q.y == y), sh = k && k.s == 1 ? (Math.random() - .5) * .08 : 0; ctx.fillStyle = '#3b2250'; ctx.fillRect(x + sh, y, 1, 1); ctx.strokeStyle = '#a77bd6'; ctx.lineWidth = .04; ctx.strokeRect(x + .06 + sh, y + .06, .88, .88); ctx.beginPath(); ctx.moveTo(x + .3, y + .1); ctx.lineTo(x + .5, y + .5); ctx.lineTo(x + .35, y + .9); ctx.stroke();
    } else if (c == 'C') {
      const on = lit.has(x + ',' + y), a0 = time * (on ? 2 : .6); ctx.save(); ctx.translate(x + .5, y + .5);
      const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, .9); gl.addColorStop(0, on ? 'rgba(125,255,200,.7)' : 'rgba(150,110,255,.4)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.fillRect(-.9, -.9, 1.8, 1.8);
      ctx.fillStyle = on ? '#c8fff0' : '#c9b6ff'; for (let arm = 0; arm < 2; arm++) for (let k = 1; k < 14; k++) { const r = k * .035, a = a0 + arm * 3.14159 + k * .45; ctx.fillRect(Math.cos(a) * r * 1.4 - .02, Math.sin(a) * r * .9 - .02, .04, .04); }
      ctx.restore();
    } else if (c == '^') {
      ctx.beginPath(); ctx.moveTo(x + .1, y + 1); ctx.lineTo(x + .5, y + .42); ctx.lineTo(x + .9, y + 1); ctx.closePath(); ctx.fillStyle = '#ff4f93'; ctx.fill(); ctx.strokeStyle = '#ffd0e6'; ctx.lineWidth = .04; ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(190,160,255,.6)'; for (const d of dust) ctx.fillRect(d.x, d.y, .05, .05);
  for (const k of cracks) { ctx.strokeStyle = `rgba(190,130,255,${.55 + Math.sin(time * 3 + k.a) * .25})`; ctx.lineWidth = .045; ctx.beginPath(); for (let j = 0; j < 4; j++) { const a = k.a + j * 1.57 + (j % 2) * .4, l = .28 + (j * 37 % 5) * .06; ctx.moveTo(k.x, k.y); ctx.lineTo(k.x + Math.cos(a) * l * .5 + .04, k.y + Math.sin(a) * l * .5 - .04); ctx.lineTo(k.x + Math.cos(a + .3) * l, k.y + Math.sin(a + .3) * l); } ctx.stroke(); ctx.fillStyle = 'rgba(94,231,255,.7)'; ctx.fillRect(k.x - .03, k.y - .03, .06, .06); }
  // goal portal
  ctx.save(); ctx.translate(goal.x + .5, goal.y + .5); const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, .7); gg.addColorStop(0, 'rgba(94,231,255,.9)'); gg.addColorStop(1, 'rgba(94,231,255,0)'); ctx.fillStyle = gg; ctx.fillRect(-.8, -.8, 1.6, 1.6);
  ctx.rotate(time * 2.5); ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = .06; ctx.setLineDash([.25, .18]); ctx.beginPath(); ctx.arc(0, 0, .38, 0, 6.283); ctx.stroke(); ctx.restore(); ctx.setLineDash([]);
  drawEnemies();
  // trail + player
  for (const t of trail) { ctx.fillStyle = `rgba(140,100,255,${t.a * .5})`; ctx.beginPath(); ctx.arc(t.x + .4, t.y + .4, .4, 0, 6.283); ctx.fill(); }
  if (state != 'dead' && scr == 'game') {
    const p = P, cx = p.x + p.w / 2, cyy = p.y + p.h / 2, glow = ctx.createRadialGradient(cx, cyy, .1, cx, cyy, 1.1); glow.addColorStop(0, 'rgba(110,70,255,.45)'); glow.addColorStop(1, 'rgba(110,70,255,0)'); ctx.fillStyle = glow; ctx.fillRect(cx - 1.1, cyy - 1.1, 2.2, 2.2);
    ctx.save(); ctx.translate(cx, p.y + p.h); ctx.rotate(Math.max(-1, Math.min(1, p.vx / VMAX)) * .22); ctx.scale(p.sx * p.face, p.sy);
    if (sprite.complete && sprite.naturalWidth) ctx.drawImage(sprite, -.75, -1.5 + .12, 1.5, 1.5 * sprite.naturalHeight / sprite.naturalWidth);
    else { ctx.fillStyle = '#05010f'; ctx.beginPath(); ctx.arc(0, -.4, .4, 0, 6.283); ctx.fill(); ctx.fillStyle = '#5ee7ff'; ctx.fillRect(-.2, -.5, .12, .16); ctx.fillRect(.08, -.5, .12, .16); }
    ctx.restore();
  }
  for (const q of parts) { ctx.globalAlpha = Math.max(0, q.l * 1.6); ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, q.s, q.s); } ctx.globalAlpha = 1;

  // HUD
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); const f = Math.max(14, T * .42); ctx.font = `bold ${f}px system-ui`; ctx.textBaseline = 'top'; ctx.fillStyle = '#e9ddff';
  ctx.textAlign = 'left'; ctx.fillText(`☠ ${deaths}   (${lvlDeaths})`, 14, 10);
  ctx.textAlign = 'center'; ctx.fillText(`${lvl + 1}. ${LEVELS[lvl].n}`, CW / 2, 10);
  ctx.textAlign = 'right'; ctx.fillText(runT.toFixed(2) + 's', CW - 64, 10); ctx.fillText('☰', CW - 18, 10);
  if (hintT > 0 && lvl == 0 && started) { ctx.globalAlpha = Math.min(1, hintT); ctx.textAlign = 'center'; ctx.font = `${f * .9}px system-ui`; ctx.fillText('اسحب على الشمال للحركة • اضغط على اليمين للقفز • الحيطة = قفز حيطة', CW / 2, CH - f * 2); ctx.globalAlpha = 1; }
  if (stick) { const R = T * 1.6; ctx.strokeStyle = 'rgba(190,160,255,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(stick.ox, stick.oy, R, 0, 6.283); ctx.stroke(); ctx.fillStyle = 'rgba(150,110,255,.5)'; ctx.beginPath(); ctx.arc(Math.max(stick.ox - R, Math.min(stick.ox + R, stick.x)), stick.oy, R * .4, 0, 6.283); ctx.fill(); }
  if (curHint && state == 'play') { const txt = ({ D: 'الفجوة أوسع من القفزة: اقفز واضغط ⚡ في الهوا', B: 'النطّاطة بتطيّرك أعلى من أي قفزة. وجدار المادة المظلمة مش بيتسلّق.', K: 'الاندفاعة ⚡ بتمزّق الأعداء وبتتشحن تاني بعد كل ضربة', R: 'اندفع ⚡ في الكرة الحمرا: بترجع على الحارس وتقتله', H: 'الدرع 🛡️ بيمتص ضربة واحدة (4 ثواني) وبعدها بتعدّي بأمان ثانية', Z: 'ارجّع كراته بالاندفاعة ⚡ على الزعيم — 6 ضربات. الدرع 🛡️ بيحميك', T: 'المنشار أسرع منك: اضغط ⏳ يبطّئ الزمن حواليه 3 ثواني وإنت بتتحرك عادي', W: 'اضغط ✦ تفتح نفق دودي وتعدّي جدار رفيع (لحد 5 خانات)', V: 'الساعة بترمي حلقات كرات: بطّئ الزمن ⏳ واندفع ⚡ في كرة، ترجع عليه', L: 'الريح الصاعدة بترفعك. اتحرك يمين فوق جدار المادة المظلمة' })[curHint.k]; ctx.font = `bold ${f}px system-ui`; const tw = ctx.measureText(txt).width + f * 2; ctx.fillStyle = 'rgba(20,10,50,.88)'; ctx.strokeStyle = '#5ee7ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(CW / 2 - tw / 2, CH - f * 3.2, tw, f * 2, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, CW / 2, CH - f * 2.2); }
  if (scr == 'game') drawBtns();
  if (boss) { const bw = Math.min(CW * .4, 260); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(CW / 2 - bw / 2, 10 + f * 1.4, bw, 10); ctx.fillStyle = '#ff4f6d'; ctx.fillRect(CW / 2 - bw / 2, 10 + f * 1.4, bw * boss.hp / 6, 10); }
  if (timeT > 0) { ctx.fillStyle = 'rgba(70,50,160,.2)'; ctx.fillRect(0, 0, CW, CH); }
  if (state == 'win' && scr == 'game') { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${f * 2}px system-ui`; ctx.fillStyle = '#bff6ff'; ctx.fillText('✓ المرحلة خلصت!', CW / 2, CH / 2); }
  if (scr == 'menu') menuRender(); else if (scr == 'map') mapRender(); else if (scr == 'replay') replayRender(); else if (scr == 'result') resultRender(); else if (comicOn()) comicRender(); else renderTalk();
}

function doBlink() { // wormhole blink: teleport up to 5 tiles (through thin walls) to the farthest free spot
  const p = P, d = inp.sax ? Math.sign(inp.sax) : (kbAx() || p.face), ok = x => !S(x + .05, p.y + .05) && !S(x + p.w - .05, p.y + .05) && !S(x + .05, p.y + p.h - .05) && !S(x + p.w - .05, p.y + p.h - .05);
  for (let k = 5; k >= 1; k -= .25) {
    const nx = p.x + d * k;
    if (ok(nx)) { burst(p.x + .4, p.y + .4, 16, '#b79cff', 6); p.x = nx; burst(p.x + .4, p.y + .4, 16, '#5ee7ff', 6); p.face = d; inv = Math.max(inv, .2); blinkCD = 1.2; squash(.6, 1.3); say(pick(Q.blink), 2.2); return; }
  }
}
function hurtBoss() {
  const b = boss, cx = b.x + .4, cy = b.y + .4; b.hp--; b.inv = .9; burst(cx, cy, 30, '#ffd36b', 12); shake = .4; hitstop = .1;
  if (b.hp <= 0) { boss = null; hz.length = 0; orbs.length = 0; burst(cx, cy, 90, '#ffd36b', 16); burst(cx, cy, 40, '#ff4f6d', 12); state = 'win'; winT = 2.4; say(pick(b.k == 'Y' ? Q.bossdie2 : Q.bossdie), 4); } else say(pick(Q.boss), 2.2);
}
function killEn(e) { e.dead = true; e.dAt = lit.size; burst(e.x + .4, e.y + .4, 22, e.t == 'k' ? '#ff6b6b' : '#ffd36b', 9); shake = .22; hitstop = .06; canDash = true; dashCD = 0; tip('kill'); }
function updEnemies(dt) {
  const p = P, px = p.x + .4, py = p.y + .4;
  if (boss && state == 'play') { // boss: hovers, fires orb fans (reflect them with dash), floor spikes in later phases
    const b = boss; b.tm += dt; b.inv -= dt; const ph = b.hp > 4 ? 1 : b.hp > 2 ? 2 : 3;
    b.x = b.hx + Math.sin(b.tm * (.5 + ph * .15)) * 8 - .4; b.y = 3 + Math.sin(b.tm * 1.3) * .5 - .4;
    const cx = b.x + .4, cy = b.y + .4; b.cd -= dt; b.warn = b.cd < .5;
    if (b.cd <= 0) {
      b.cd = [0, 2.6, 2.3, 2][ph]; const n = [0, 1, 3, 5][ph], a = Math.atan2(py - cy, px - cx);
      if (b.k == 'Y') { const m = 6 + ph * 2, sp = 4.2 + ph * .6; for (let k = 0; k < m; k++) { const an = b.tm + k * 6.283 / m; orbs.push({ x: cx, y: cy, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, rf: false, o: b }); } }
      else for (let k = 0; k < n; k++) { const an = a + (k - (n - 1) / 2) * .35; orbs.push({ x: cx, y: cy, vx: Math.cos(an) * 6.2, vy: Math.sin(an) * 6.2, rf: false, o: b }); }
      if (ph > 1) hz.push({ x: Math.max(1, Math.min(28 - ph, px - 2.5)), w: 3 + ph, t: 1.7 });
    }
    if (b.inv <= 0 && Math.hypot(px - cx, py - cy) < 1.2) { if (dashT > 0) hurtBoss(); else die(); }
  }
  for (let i = hz.length - 1; i >= 0; i--) { const h = hz[i]; h.t -= dt; if (h.t < .8 && h.t > 0 && state == 'play' && p.y + p.h > 9.55 && p.x + p.w > h.x && p.x < h.x + h.w) die(); if (h.t <= -.2) hz.splice(i, 1); }
  for (const e of en) {
    if (e.dead) continue; let ex = e.x + .4, ey = e.y + .4;
    if (Math.abs(ex - px) < 11 && Math.abs(ey - py) < 8) tip('enemy');
    if (e.t == 'e') { // star: patrols a short range, turns at walls/edges
      const nx = e.x + e.dir * 2.4 * dt, fx = e.dir > 0 ? nx + .85 : nx - .05;
      if (S(fx, e.y + .4) || !S(fx, e.y + 1.1) || Math.abs(nx - e.hx) > 4) e.dir = -e.dir; else e.x = nx;
    } else if (e.t == 'k') { // guard: telegraphs, then shoots a slow orb
      e.cd -= dt;
      if (Math.abs(ex - px) < 14 && Math.abs(ey - py) < 6) {
        if (e.cd < .45) e.st = 1;
        if (e.cd <= 0) { e.cd = 2.4; e.st = 0; const dx = px - ex, dy = py - ey, d = Math.hypot(dx, dy) || 1; orbs.push({ x: ex, y: ey, vx: dx / d * 6.5, vy: dy / d * 6.5, rf: false, o: e }); }
      } else e.st = 0;
    } else if (e.t == 'w') { e.x += e.dir * 7 * dt; if (Math.abs(e.x - e.hx) > 5) e.dir = -e.dir;
    } else { // comet: bob -> red warning line -> dive -> return
      e.tm += dt;
      if (e.st == 0) { e.x = e.hx; e.y = e.hy + Math.sin(e.tm * 3) * .25; e.cd -= dt; if (e.cd <= 0 && Math.abs(ex - px) < 9 && Math.abs(ey - py) < 6) { e.st = 1; e.tm = 0; } }
      else if (e.st == 1) { const dx = px - ex, dy = py - ey, d = Math.hypot(dx, dy) || 1; e.vx = dx / d; e.vy = dy / d; if (e.tm > .7) { e.st = 2; e.tm = 0; } }
      else if (e.st == 2) { e.x += e.vx * 15 * dt; e.y += e.vy * 15 * dt; if (e.tm > .7 || S(e.x + .4, e.y + .4)) { e.st = 3; e.tm = 0; } }
      else { const dx = e.hx - e.x, dy = e.hy - e.y, d = Math.hypot(dx, dy); if (d < .2) { e.st = 0; e.cd = 1.6; } else { e.x += dx / d * 5 * dt; e.y += dy / d * 5 * dt; } }
    }
    ex = e.x + .4; ey = e.y + .4;
    if (state == 'play' && Math.hypot(ex - px, ey - py) < (e.t == 'w' ? 1.35 : .62)) { if (dashT > 0 && e.t != 'w') killEn(e); else die(); }
  }
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i]; o.x += o.vx * dt; o.y += o.vy * dt; let rm = S(o.x, o.y) || Math.abs(o.x - px) > 30;
    if (o.rf && o.o && !o.o.dead) { const dx = o.o.x + .4 - o.x, dy = o.o.y + .4 - o.y, d = Math.hypot(dx, dy) || 1; o.vx = dx / d * 14; o.vy = dy / d * 14; }
    if (boss && o.rf && boss.inv <= 0 && Math.hypot(o.x - boss.x - .4, o.y - boss.y - .4) < 1.3) { hurtBoss(); rm = true; }
    if (!rm && !o.rf && state == 'play' && Math.hypot(o.x - px, o.y - py) < .6) {
      if (dashT > 0) { o.rf = true; const dx = o.o.x + .4 - o.x, dy = o.o.y + .4 - o.y, d = Math.hypot(dx, dy) || 1; o.vx = dx / d * 14; o.vy = dy / d * 14; burst(o.x, o.y, 10, '#5ee7ff', 6); canDash = true; dashCD = 0; tip('reflect'); } else { die(); rm = true; }
    }
    if (!rm && o.rf) for (const e of en) if (!e.dead && Math.hypot(o.x - e.x - .4, o.y - e.y - .4) < .7) { killEn(e); rm = true; break; }
    if (rm) orbs.splice(i, 1);
  }
}
function drawEnemies() {
  if (echo && sprite.complete) { ctx.globalAlpha = Math.sin(Math.min(1, echo.t / 1.6) * Math.PI) * .6; ctx.drawImage(sprite, echo.x + .4 - .75, echo.y + .92 - 1.5 + Math.sin(time * 12) * .04, 1.5, 1.5 * sprite.naturalHeight / sprite.naturalWidth); ctx.globalAlpha = 1; }
  if (shieldT > 0 && state != 'dead') { const cx = P.x + .4, cy = P.y + .4, bl = shieldT < 1 ? .5 + .5 * Math.sin(time * 30) : 1, g = ctx.createRadialGradient(cx, cy, .3, cx, cy, .95); g.addColorStop(0, 'rgba(127,233,255,.05)'); g.addColorStop(1, 'rgba(127,233,255,.45)'); ctx.globalAlpha = bl; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, .95, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = .05; ctx.stroke(); ctx.globalAlpha = 1; }
  if (boss) {
    ctx.save(); ctx.translate(boss.x + .4, boss.y + .4); ctx.globalAlpha = boss.inv > 0 && Math.sin(time * 40) > 0 ? .35 : 1;
    ctx.fillStyle = boss.k == 'Y' ? '#252a55' : '#1a0b33'; ctx.beginPath(); ctx.arc(0, 0, 1.1, 0, 6.283); ctx.fill();
    if (boss.k == 'Y') { ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = .08; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(time * 3) * .9, Math.sin(time * 3) * .9); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(time * .5) * .6, Math.sin(time * .5) * .6); ctx.stroke(); } ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = .1; ctx.stroke();
    ctx.fillStyle = '#ffd36b'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * .3 - .12, -1.05); ctx.lineTo(k * .3, -1.5 + Math.abs(k) * .12); ctx.lineTo(k * .3 + .12, -1.05); ctx.fill(); }
    ctx.fillStyle = boss.warn ? '#fff' : '#ff4f6d'; for (const ex of [-.35, .35]) { ctx.beginPath(); ctx.arc(ex, -.1, boss.warn ? .3 : .22, 0, 6.283); ctx.fill(); } ctx.restore();
  }
  for (const e of en) {
    if (e.dead) continue; ctx.save(); ctx.translate(e.x + .4, e.y + .4);
    if (e.t == 'e') { ctx.rotate(time * 2); ctx.fillStyle = '#ffd36b'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? .22 : .46, a = k * .6283; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#7a3b00'; ctx.beginPath(); ctx.arc(0, 0, .12, 0, 6.283); ctx.fill(); }
    else if (e.t == 'k') { ctx.fillStyle = '#2b1a4d'; ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = .05; ctx.beginPath(); ctx.roundRect(-.4, -.4, .8, .8, .15); ctx.fill(); ctx.stroke(); ctx.fillStyle = e.st ? '#fff' : '#ff6b6b'; ctx.beginPath(); ctx.arc(0, -.05, e.st ? .22 : .14, 0, 6.283); ctx.fill(); }
    else if (e.t == 'w') { ctx.rotate(time * 8); ctx.fillStyle = '#d9d2ff'; ctx.beginPath(); for (let k = 0; k < 24; k++) { const r = k % 2 ? .85 : 1.15, a = k * .2618; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#6b3fd6'; ctx.beginPath(); ctx.arc(0, 0, .35, 0, 6.283); ctx.fill(); }
    else {
      if (e.st == 1) { ctx.strokeStyle = 'rgba(255,90,90,.7)'; ctx.lineWidth = .05; ctx.setLineDash([.15, .12]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(e.vx * 9, e.vy * 9); ctx.stroke(); ctx.setLineDash([]); }
      if (e.st == 2) { ctx.fillStyle = 'rgba(255,150,80,.35)'; ctx.beginPath(); ctx.moveTo(-e.vy * .35, e.vx * .35); ctx.lineTo(-e.vx * 1.6, -e.vy * 1.6); ctx.lineTo(e.vy * .35, -e.vx * .35); ctx.fill(); }
      ctx.fillStyle = '#ff9a4d'; ctx.beginPath(); ctx.arc(0, 0, .38, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }
  for (const o of orbs) { ctx.fillStyle = o.rf ? 'rgba(94,231,255,.3)' : 'rgba(255,90,90,.3)'; ctx.beginPath(); ctx.arc(o.x, o.y, .38, 0, 6.283); ctx.fill(); ctx.fillStyle = o.rf ? '#5ee7ff' : '#ff5a5a'; ctx.beginPath(); ctx.arc(o.x, o.y, .22, 0, 6.283); ctx.fill(); }
  for (const h of hz) { if (h.t > .8) { ctx.fillStyle = 'rgba(255,70,100,.3)'; ctx.fillRect(h.x, 9.6, h.w, .4); } else { ctx.fillStyle = '#ff4f93'; for (let i = 0; i < h.w; i++) { ctx.beginPath(); ctx.moveTo(h.x + i + .1, 10); ctx.lineTo(h.x + i + .5, 9.45); ctx.lineTo(h.x + i + .9, 10); ctx.fill(); } } }
}

const BTN = [[1.6, 4.2, '⚡'], [4.2, 1.6, '🛡️'], [4.2, 4.2, '⏳'], [1.6, 1.6, '✦']], btnFlash = [0, 0, 0, 0];
const BP = k => ({ x: CW - T * BTN[k][0], y: CH - T * BTN[k][1] });
function btnHit(x, y) { for (let k = 0; k < 4; k++) { if (lvl < UNLOCK[k]) continue; const b = BP(k); if (Math.hypot(x - b.x, y - b.y) < T * 1.15) return k; } return -1; }
function drawBtns() {
  const rdy = [canDash && dashCD <= 0, shieldCD <= 0 && shieldT <= 0, timeCD <= 0 && timeT <= 0, blinkCD <= 0], col = ['#5ee7ff', '#7fe9ff', '#b79cff', '#e0a8ff'];
  for (let k = 0; k < 4; k++) {
    if (lvl < UNLOCK[k]) continue; const b = BP(k), f = btnFlash[k] = Math.max(0, btnFlash[k] - .08);
    ctx.globalAlpha = rdy[k] ? .9 : .3; ctx.fillStyle = f > 0 ? col[k] : 'rgba(30,20,70,.85)'; ctx.strokeStyle = col[k]; ctx.lineWidth = 3 + f * 3; ctx.beginPath(); ctx.arc(b.x, b.y, T * (.9 + f * .25), 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = rdy[k] ? 1 : .4; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${T * .75}px system-ui`; ctx.fillText(BTN[k][2], b.x, b.y);
  }
  ctx.globalAlpha = 1;
}

// ---------- Loop / PWA ----------
let last = 0, acc = 0;
function frame(t) { acc += Math.min((t - last) / 1000, .1); last = t; while (acc >= 1 / 60) { if (started) update(1 / 60); acc -= 1 / 60; } render(); requestAnimationFrame(frame); }
load(0); scr = 'menu'; started = false; requestAnimationFrame(frame);
document.getElementById('play').onclick = async () => {
  document.getElementById('menu').style.display = 'none'; scr = 'map'; started = false;
  try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (e) { }
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
