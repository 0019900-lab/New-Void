'use strict';
/* VOID - batch 1: movement feel + physics. Units = tiles. */
const cv = document.getElementById('c'), ctx = cv.getContext('2d', { alpha: false });
let CW, CH, DPR, T, ready = false, tcache = null, tcPPT = 32, bgG = null, lowfx = false, dprCap = 1.5;
function resize() { DPR = Math.min(devicePixelRatio || 1, dprCap); CW = innerWidth; CH = innerHeight; cv.width = CW * DPR; cv.height = CH * DPR; T = CH / 12; bgG = null; if (ready) buildCache(); }
function perfChanged() { dprCap = opts.perf == 1 ? 2 : opts.perf == 2 ? 1 : 1.5; lowfx = opts.perf == 2; resize(); }
addEventListener('resize', resize); perfChanged();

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
  spikes: (x, v) => v == 1 ? [[x + 2, 9, 1, 1, '^'], [x + 5, 9, 1, 1, '^']] : v == 2 ? [[x + 3, 9, 3, 1, '^']] : [[x + 3, 9, 2, 1, '^']],
  pit: (x, v) => v == 1 ? [[x + 3, 10, 3, 1, '^']] : [[x + 3, 10, 4, 1, '^']],
  stairs: (x, v) => v == 1 ? [[x + 2, 8, 2, 2, '#'], [x + 4, 7, 2, 3, '#'], [x + 6, 6, 2, 4, '#']] : v == 2 ? [[x + 2, 8, 2, 2, '#'], [x + 5, 7, 3, 3, '#']] : [[x + 2, 8, 3, 2, '#'], [x + 5, 6, 3, 4, '#']],
  field: (x, v) => v == 1 ? [[x + 1, 9, 7, 1, '^'], [x + 1, 7, 2, 1, '#'], [x + 4, 7, 2, 1, '#'], [x + 7, 7, 1, 1, '#']] : [[x + 1, 9, 7, 1, '^'], [x + 2, 7, 2, 1, '#'], [x + 5, 7, 2, 1, '#']],
  dashgap: (x, v) => [[x, 9, 1, 1, 'D'], [x + 2, 10, v == 1 ? 6 : 7, 1, '^']],
  dashchain: x => [[x + 1, 10, 21, 1, '^'], [x + 1, 8, 2, 1, '#'], [x + 10, 8, 2, 1, '#'], [x + 19, 8, 2, 1, '#']],
  patrol: x => [[x + 1, 9, 1, 1, 'K'], [x + 7, 9, 1, 1, 'e']],
  guard: x => [[x + 1, 9, 1, 1, 'R'], [x + 5, 9, 1, 1, '^'], [x + 10, 9, 1, 1, 'k']],
  starpair: x => [[x + 3, 9, 1, 1, 'e'], [x + 9, 9, 1, 1, 'e']],
  cometzone: x => [[x + 3, 9, 2, 1, '^'], [x + 7, 5, 1, 1, 'm']],
  gauntlet: x => [[x + 2, 9, 1, 1, 'e'], [x + 6, 9, 2, 1, '^'], [x + 13, 9, 1, 1, 'k']],
  shieldwalk: x => [[x, 9, 1, 1, 'H'], [x + 3, 9, 7, 1, '^'], [x + 2, 6, 10, 1, '#']],
  sawrun: x => [[x, 9, 1, 1, 'T'], [x + 2, 1, 13, 2, '#'], [x + 4, 9, 1, 1, 'q'], [x + 7, 9, 1, 1, 'q'], [x + 10, 9, 1, 1, 'q']],
  blinkwall: (x, v) => v == 1 ? [[x, 9, 1, 1, 'W'], [x + 5, 1, 2, 9, '#']] : v == 2 ? [[x, 9, 1, 1, 'W'], [x + 6, 1, 3, 9, '#']] : [[x, 9, 1, 1, 'W'], [x + 5, 1, 3, 9, '#']],
  blinkpit: x => [[x + 2, 10, 9, 1, '^']],
  blinkmaze: (x, v) => v == 1 ? [[x + 4, 1, 1, 9, '#'], [x + 11, 1, 1, 9, '#'], [x + 8, 9, 1, 1, 'e']] : v == 2 ? [[x + 4, 1, 2, 9, '#'], [x + 11, 1, 2, 9, '#'], [x + 7, 9, 1, 1, 'e']] : [[x + 4, 1, 2, 9, '#'], [x + 11, 1, 2, 9, '#'], [x + 8, 9, 1, 1, 'e']],
  lift: x => [[x, 9, 1, 1, 'L'], [x + 2, 1, 3, 9, 'U'], [x + 5, 3, 5, 7, 'g']],
  crumble: (x, v) => [[x + 1, 10, 12, 1, '^'], [x + 2, 9, 1, 1, 'c'], [x + 5, v == 1 ? 8 : 9, 1, 1, 'c'], [x + 8, 9, 1, 1, 'c'], [x + 11, v == 1 ? 8 : 9, 1, 1, 'c']],
  wall: (x, v) => v == 1 ? [[x + 3, 6, 1, 4, '#'], [x + 4, 6, 3, 1, '#']] : [[x + 3, 5, 1, 5, '#'], [x + 4, 5, 3, 1, '#']],
  bounce: x => [[x, 9, 1, 1, 'B'], [x + 2, 9, 1, 1, 'b'], [x + 5, 5, 2, 5, 'g']],
  well: (x, v) => v == 1 ? [[x + 2, 10, 4, 1, '^'], [x + 9, 10, 3, 1, '^'], [x + 6, 10, 3, 1, '#'], [x + 7, 8, 1, 1, 'O']] : v == 2 ? [[x + 3, 10, 3, 1, '^'], [x + 8, 10, 4, 1, '^'], [x + 6, 10, 2, 1, '#'], [x + 7, 8, 1, 1, 'O']] : [[x + 2, 10, 4, 1, '^'], [x + 8, 10, 4, 1, '^'], [x + 6, 10, 2, 1, '#'], [x + 7, 8, 1, 1, 'O']],
  gauntlet2: x => [[x + 2, 9, 1, 1, 'e'], [x + 7, 9, 1, 1, 'e'], [x + 10, 9, 2, 1, '^'], [x + 15, 9, 1, 1, 'k'], [x + 19, 9, 1, 1, 'e']],
  sawrun2: x => [[x, 9, 1, 1, 'T'], [x + 2, 1, 19, 2, '#'], [x + 4, 9, 1, 1, 'q'], [x + 7, 9, 1, 1, 'q'], [x + 10, 9, 1, 1, 'q'], [x + 13, 9, 1, 1, 'q'], [x + 16, 9, 1, 1, 'q'], [x + 19, 9, 1, 1, 'q']],
  hopstones: x => [[x + 1, 10, 11, 1, '^'], [x + 2, 8, 2, 1, '#'], [x + 5, 7, 2, 1, '#'], [x + 8, 8, 2, 1, '#']],
  lowceil: x => [[x + 1, 6, 9, 1, '#'], [x + 3, 9, 2, 1, '^'], [x + 7, 9, 1, 1, '^']],
  bridge: x => [[x + 1, 10, 11, 1, '^'], [x + 2, 8, 3, 1, '#'], [x + 6, 8, 4, 1, '#'], [x + 7, 7, 1, 1, '^']],
  pillars: x => [[x + 2, 8, 1, 2, '#'], [x + 5, 7, 1, 3, '#'], [x + 8, 8, 1, 2, '#'], [x + 3, 9, 2, 1, '^'], [x + 6, 9, 2, 1, '^']],
  dashtower: x => [[x, 9, 1, 1, 'D'], [x + 2, 10, 8, 1, '^'], [x + 5, 8, 2, 1, '#']],
  skirmish: x => [[x + 2, 9, 1, 1, 'k'], [x + 6, 9, 1, 1, '^'], [x + 10, 9, 1, 1, 'e']],
  duelguard: x => [[x + 1, 9, 1, 1, 'k'], [x + 5, 9, 1, 1, 'e'], [x + 9, 9, 2, 1, '^'], [x + 13, 9, 1, 1, 'k']],
  sawrun3: x => [[x, 9, 1, 1, 'T'], [x + 2, 1, 15, 2, '#'], [x + 4, 9, 1, 1, 'q'], [x + 8, 9, 1, 1, 'q'], [x + 12, 9, 1, 1, 'q']],
  shieldwalk2: x => [[x, 9, 1, 1, 'H'], [x + 3, 9, 11, 1, '^'], [x + 2, 6, 14, 1, '#']],
  shieldwalk3: x => [[x, 9, 1, 1, 'H'], [x + 3, 9, 5, 1, '^'], [x + 9, 9, 5, 1, '^'], [x + 2, 6, 14, 1, '#']],
  blinkdouble: x => [[x, 9, 1, 1, 'W'], [x + 4, 1, 2, 9, '#'], [x + 9, 1, 2, 9, '#']],
  well2: (x, v) => [[x + 2, 10, 3, 1, '^'], [x + 9, 10, 3, 1, '^'], [x + 5, 10, 4, 1, '#'], [x + (v == 1 ? 6 : v == 2 ? 8 : 7), 8, 1, 1, 'O']],
  well3: (x, v) => [[x + 2, 10, 4, 1, '^'], [x + 8, 10, 4, 1, '^'], [x + 6, 10, 2, 1, '#'], [x + 7, 8, 1, 1, 'O'], [x + (v == 1 ? 4 : v == 2 ? 10 : 3), 8, 1, 1, '#']],

  // ---- NEW (v33): laser gates 'j' (vertical beam, on/off pulse; dash passes through), cosmic currents '>' '<' (push you sideways) ----
  laserhall: (x, v) => v == 1 ? [[x + 4, 1, 1, 9, 'j'], [x + 9, 1, 1, 9, 'j'], [x + 14, 1, 1, 9, 'j'], [x + 6, 10, 2, 1, '^'], [x + 11, 10, 2, 1, '^']] : [[x + 5, 1, 1, 9, 'j'], [x + 12, 1, 1, 9, 'j'], [x + 7, 10, 3, 1, '^'], [x + 15, 7, 3, 1, '#']],
  currentrun: (x, v) => v == 1 ? [[x + 1, 8, 16, 2, '>'], [x + 4, 10, 3, 1, '^'], [x + 12, 10, 3, 1, '^'], [x + 8, 7, 2, 1, '#']] : [[x + 1, 8, 16, 2, '>'], [x + 5, 10, 2, 1, '^'], [x + 11, 10, 2, 1, '^'], [x + 8, 7, 3, 1, '#'], [x + 9, 6, 1, 1, 'e']],
  counterflow: (x, v) => v == 1 ? [[x + 1, 8, 16, 2, '<'], [x + 5, 9, 1, 1, 'e'], [x + 9, 9, 1, 1, 'e'], [x + 13, 9, 1, 1, 'e']] : [[x + 1, 8, 16, 2, '<'], [x + 6, 9, 1, 1, 'e'], [x + 12, 9, 1, 1, 'e'], [x + 9, 10, 2, 1, '^']],
  laserblink: (x, v) => v == 1 ? [[x, 9, 1, 1, 'W'], [x + 4, 1, 3, 9, '#'], [x + 10, 1, 1, 9, 'j'], [x + 13, 1, 1, 9, 'j']] : [[x, 9, 1, 1, 'W'], [x + 5, 1, 2, 9, '#'], [x + 10, 1, 1, 9, 'j'], [x + 12, 7, 3, 1, '#'], [x + 13, 6, 1, 1, 'e']],
  skybridge: (x, v) => [[x + 1, 10, 19, 1, '^'], [x + 1, 8, 3, 1, '#'], [x + 7, v == 1 ? 7 : 8, 3, 1, '#'], [x + 13, 8, 3, 1, '#'], [x + 18, 8, 3, 1, '#'], [x + 5, 9, 1, 1, 'q'], [x + 11, 9, 1, 1, 'q']],
  lasergauntlet: (x, v) => v == 1 ? [4, 7, 10, 13, 16, 19].map(d => [x + d, 1, 1, 9, 'j']) : [4, 8, 12, 16, 20].map(d => [x + d, 1, 1, 9, 'j']),
  rooftop: (x, v) => [[x + 1, 10, 18, 1, '^'], [x + 2, 9, 1, 1, 'c'], [x + 5, v == 1 ? 8 : 9, 1, 1, 'c'], [x + 8, 9, 1, 1, 'c'], [x + 11, v == 1 ? 8 : 9, 1, 1, 'c'], [x + 14, 9, 1, 1, 'c'], [x + 17, 9, 1, 1, 'c'], [x + 8, 3, 1, 1, 'm'], [x + 15, 3, 1, 1, 'm']],
  skylift: x => [[x + 2, 2, 2, 8, 'U'], [x + 4, 4, 1, 6, 'g'], [x + 4, 3, 10, 1, '#'], [x + 9, 2, 1, 1, 'e'], [x + 5, 10, 9, 1, '^']], // v36: a dark-matter pillar blocks the ground path, so the wind lift to the star's bridge is the only way (spikes under the bridge)
  // ---- v35: vertical variety + breather ----
  terrace: (x, v) => v == 1 ? [[x + 2, 9, 2, 1, '#'], [x + 4, 8, 2, 1, '#'], [x + 6, 7, 2, 1, '#'], [x + 8, 6, 1, 1, '#'], [x + 9, 6, 4, 1, 'c'], [x + 10, 5, 1, 1, 'e'], [x + 13, 7, 2, 1, '#'], [x + 15, 8, 2, 1, '#'], [x + 9, 10, 5, 1, '^']] : [[x + 2, 9, 2, 1, '#'], [x + 4, 8, 2, 1, '#'], [x + 6, 7, 2, 1, '#'], [x + 8, 6, 1, 1, '#'], [x + 9, 6, 5, 1, 'c'], [x + 11, 5, 1, 1, 'e'], [x + 14, 7, 2, 1, '#'], [x + 16, 8, 1, 1, '#'], [x + 9, 10, 6, 1, '^']], // v36: the plateau under the star crumbles when you stand on it, with spikes below
  lowroof: (x, v) => [[x + 1, 1, 16, 6, '#'], [x + (v == 1 ? 5 : 4), 9, 1, 1, 'e'], [x + 8, 7, 1, 3, 'j'], [x + 13, 9, 1, 1, 'e'], [x + (v == 1 ? 11 : 10), 10, 2, 1, '^']],
  breather: x => [[x + 2, 9, 1, 1, 'b'], [x + 5, 6, 3, 4, 'g']], // v36: spring with clear sky above it, launching over a dark-matter pillar (no ceiling above the spring, no pointless platforms)
  cp: x => [[x + 2, 9, 1, 1, 'C']],
};
const PW = { spikes: 10, pit: 10, stairs: 12, field: 10, dashgap: 13, crumble: 14, wall: 10, bounce: 10, dashchain: 24, patrol: 14, guard: 14, starpair: 14, cometzone: 14, gauntlet: 16, shieldwalk: 14, sawrun: 16, blinkwall: 12, blinkpit: 15, blinkmaze: 18, lift: 12, well: 14, gauntlet2: 23, sawrun2: 22, hopstones: 13, lowceil: 11, bridge: 13, pillars: 12, dashtower: 13, skirmish: 14, duelguard: 16, sawrun3: 18, shieldwalk2: 17, shieldwalk3: 17, blinkdouble: 15, well2: 14, well3: 14, terrace: 17, lowroof: 18, breather: 10, laserhall: 18, currentrun: 18, counterflow: 18, laserblink: 16, skybridge: 21, lasergauntlet: 22, rooftop: 20, skylift: 16, cp: 6 };
// Variants: a piece that repeats inside one level is drawn with a different shape each time (same designed solution, so PNEED is unchanged). VAR = how many shapes a piece has.
const VAR = { spikes: 3, pit: 2, stairs: 3, field: 2, dashgap: 2, crumble: 2, wall: 2, terrace: 2, lowroof: 2, laserhall: 2, currentrun: 2, counterflow: 2, laserblink: 2, skybridge: 2, lasergauntlet: 2, rooftop: 2, blinkwall: 3, blinkmaze: 3, well: 3, well2: 3, well3: 3 };
// Anti-repetition: a piece that would repeat inside a level is swapped for an unused 'sibling' of the same kind (same required ability), so a level keeps meeting new things.
const GRP = [['spikes', 'pit', 'stairs', 'field', 'hopstones', 'lowceil'], ['crumble', 'wall', 'bounce', 'bridge', 'pillars'], ['dashgap', 'dashchain', 'dashtower'], ['patrol', 'guard', 'starpair', 'cometzone', 'gauntlet', 'skirmish', 'duelguard'], ['sawrun', 'sawrun2', 'sawrun3'], ['shieldwalk', 'shieldwalk2', 'shieldwalk3'], ['blinkwall', 'blinkpit', 'blinkmaze', 'blinkdouble'], ['well', 'well2', 'well3'], ['echogate', 'echorun']], GOF = {}; GRP.forEach(g => g.forEach(k => GOF[k] = g));
const MIRROR = ['well', 'well2', 'well3']; // symmetric pieces: every other copy is flipped left-right
function diversify(seq) {
  const used = {}, hist = [], out = [];
  seq.forEach((k0, i) => {
    let k = k0; if (k0 != 'cp') { const g = GOF[k0]; if (g && (used[k0] || 0) >= 1) { const c = g.filter(q => q != k0 && q != hist[hist.length - 1] && q != hist[hist.length - 2]).sort((a, b) => ((used[a] || 0) - (used[b] || 0)) || (((g.indexOf(a) + i) % g.length) - ((g.indexOf(b) + i) % g.length)))[0]; if (c && (used[c] || 0) < used[k0]) k = c; } used[k] = (used[k] || 0) + 1; hist.push(k); }
    out.push(k);
  });
  return out;
}
function runway(n, seq0, par) {
  const seq = diversify(seq0); let x = 6; const seen = {}; const r = [[2, 9, 1, 1, 'S']];
  let lc = 0; seq.forEach((k, i) => { if (k == 'cp' && (x - lc < 38 || seq.slice(i + 1).reduce((a, q) => a + PW[q], 0) < 26)) return; if (k == 'cp') lc = x; const c = seen[k] = (seen[k] || 0) + 1, nv = VAR[k] || 1, v = nv > 1 ? ((c - 1) + Math.floor((c - 1) / nv)) % nv : 0; let rc = PAT[k](x, v); if (MIRROR.includes(k) && c % 2 == 0) rc = rc.map(q => [x + PW[k] - (q[0] - x) - q[2], q[1], q[2], q[3], q[4]]); r.push(...rc); x += PW[k]; });
  r.push([x + 2, 9, 1, 1, 'G']); const w = x + 6; r.unshift([1, 10, w - 2, 1, '#']); return { n, w, h: 12, r, par, need: needOf(seq), seq };
}
function tower(name, n1, n2, n3, par, s1 = '', s2 = '') { // n1 ledge floors, n2 crumbling floors, n3 (odd) glass+bounce stages. s1/s2: per-floor modifiers: . plain, ^ spike, L pulsing laser across the shaft, > < cosmic current, e star on the ledge
  const H = 3 * (n1 + n2) + 5 * n3 + 5, L = i => H - 5 - 3 * i, r = [[2, H - 2, 2, 1, '^'], [1, H - 2, 1, 1, 'S']];
  const ledge = (right, y) => right ? [3, y, 2, 1, '#'] : [1, y, 2, 1, '#'];
  const mod = (m, y, right, i) => { if (m == '^') r.push(right ? [3, y - 1, 1, 1, '^'] : [2, y - 1, 1, 1, '^']); else if (m == 'L' && i > 0) r.push([1, y - 2, 4, 1, 'J']); else if (m == '>' || m == '<') r.push([1, y - 3, 4, 3, m]); else if (m == 'e') r.push([right ? 3 : 1, y - 1, 1, 1, 'e']); };
  for (let i = 0; i < n1; i++) { const y = L(i), right = i % 2 == 0; r.push(ledge(right, y)); mod(s1[i] === undefined ? (i % 3 == 2 ? '^' : '.') : s1[i], y, right, i); }
  r.push([1, L(n1 - 1) - 1, 1, 1, 'C']);
  for (let i = n1; i < n1 + n2; i++) { const y = L(i), right = i % 2 == 0; r.push(i == n1 ? ledge(right, y) : right ? [4, y, 1, 1, 'c'] : [1, y, 1, 1, 'c']); if (i > n1) { const m = s2[i - n1]; if (m == 'L' || m == '>' || m == '<') mod(m, y, right, i); } }
  const y0 = L(n1 + n2 - 1) - 3, gt = y0 - 5 * (n3 - 1) - 3, gh = 5 * (n3 - 1) + 7; r.push([0, gt, 1, gh, 'g'], [5, gt, 1, gh, 'g']);
  for (let k = 0; k < n3; k++) { const y = y0 - 5 * k, right = k % 2 == 0; r.push(ledge(right, y)); if (k < n3 - 1) r.push(right ? [4, y - 1, 1, 1, 'b'] : [1, y - 1, 1, 1, 'b']); else r.push([3, y - 1, 1, 1, 'G']); }
  r.push([3, y0 - 1, 1, 1, 'C'], [1, y0 + 2, 1, 1, 'B']); // one checkpoint after the first stage, one before the glass section (never back-to-back)
  return { n: name, w: 6, h: H, r, par };
}
const PNEED = { dashgap: ['dash', 'فجوات واسعة'], dashchain: ['dash', 'سلسلة فجوات'], patrol: ['dash', 'أعداء'], guard: ['dash', 'حرّاس'], starpair: ['dash', 'أعداء'], cometzone: ['dash', 'مذنّبات'], gauntlet: ['dash', 'أعداء'], gauntlet2: ['dash', 'أعداء'], sawrun2: ['time', 'مناشير'], shieldwalk: ['shield', 'ممر أشواك بسقف'], sawrun: ['time', 'مناشير'], blinkwall: ['blink', 'جدار سميك'], blinkmaze: ['blink', 'جدران متاهة'], blinkpit: ['blink', 'حفرة عريضة'], skirmish: ['dash', 'أعداء'], duelguard: ['dash', 'أعداء'], dashtower: ['dash', 'فجوات واسعة'], sawrun3: ['time', 'مناشير'], shieldwalk2: ['shield', 'ممر أشواك بسقف'], shieldwalk3: ['shield', 'ممر أشواك بسقف'], blinkdouble: ['blink', 'جدران متتالية'], counterflow: ['dash', 'تيار عكسي + أعداء'], laserblink: ['blink', 'جدار + ليزر'], skybridge: ['time', 'مناشير فوق حفرة'] };
// strict: every pattern has ONE designed solution among the 4 core actives. A level's need = union of them (must be <= 3, checked by auditLevels in ui.js). Passives are never required.
const needOf = seq => { const o = {}; for (const k of seq) { const g = PNEED[k]; if (!g) continue; const l = o[g[0]] = o[g[0]] || []; if (!l.includes(g[1])) l.push(g[1]); } return o; };
Object.assign(PAT, PZ.PAT); Object.assign(PW, PZ.PW); Object.assign(VAR, PZ.VAR); Object.assign(PNEED, PZ.PNEED); // echo gates + time doors (puzzle.js)
const LEVELS = [
  runway('أول خطوة', ['spikes', 'pit', 'cp', 'stairs', 'spikes', 'cp', 'bounce', 'wall', 'cp', 'field', 'pit'], 45),
  tower('التسلّق', 10, 10, 7, 100),
  runway('عبور الفراغ', ['spikes', 'dashgap', 'cp', 'wall', 'crumble', 'dashgap', 'stairs', 'cp', 'bounce', 'field', 'wall', 'cp', 'dashchain', 'crumble', 'dashgap', 'field'], 120),
  runway('حرّاس المجلس', ['patrol', 'cp', 'guard', 'dashgap', 'cp', 'cometzone', 'starpair', 'cp', 'gauntlet', 'bounce', 'cp', 'cometzone', 'guard', 'dashchain', 'cp', 'gauntlet', 'starpair'], 150),
  runway('قلب المجلس', ['shieldwalk', 'cp', 'gauntlet', 'cometzone', 'cp', 'guard', 'shieldwalk', 'cp', 'starpair', 'dashchain', 'cp', 'gauntlet', 'cometzone', 'shieldwalk', 'cp', 'guard', 'starpair', 'echogate', 'gauntlet'], 220),
  { n: 'رئيس المجلس', w: 32, h: 12, par: 90, r: [[1, 10, 30, 1, '#'], [5, 7, 4, 1, '#'], [23, 7, 4, 1, '#'], [14, 5, 4, 1, '#'], [2, 9, 1, 1, 'S'], [3, 9, 1, 1, 'Z'], [16, 3, 1, 1, 'X']] },
  runway('ساعة الكون', ['sawrun', 'cp', 'spikes', 'stairs', 'cp', 'guard', 'timedoor', 'cp', 'cometzone', 'dashchain', 'cp', 'timedoor', 'gauntlet'], 200),
  tower('برج الساعة', 8, 14, 5, 120, '..L.>^e<', '.L..>.L<..L.>.'),
  runway('عاصفة الزمن', ['gauntlet', 'sawrun', 'cp', 'bounce', 'shieldwalk', 'cp', 'sawrun', 'cometzone', 'starpair', 'cp', 'dashgap', 'timedoor', 'cp', 'gauntlet', 'guard', 'sawrun', 'shieldwalk'], 260),
  { n: 'ساعي الزمن', w: 32, h: 12, par: 100, r: [[1, 10, 30, 1, '#'], [4, 7, 3, 1, '#'], [25, 7, 3, 1, '#'], [11, 6, 3, 1, '#'], [18, 6, 3, 1, '#'], [2, 9, 1, 1, 'S'], [3, 9, 1, 1, 'V'], [16, 3, 1, 1, 'Y']] },
  runway('ثقب الدودة', ['blinkwall', 'laserhall', 'cp', 'blinkpit', 'currentrun', 'laserblink', 'cp', 'breather', 'blinkmaze', 'lowroof', 'cp', 'skylift', 'terrace', 'blinkdouble', 'echogate', 'cp', 'laserhall', 'rooftop', 'blinkwall', 'lasergauntlet', 'cp', 'breather', 'currentrun', 'blinkpit', 'echorun', 'laserblink'], 250),
  tower('برج الصدع', 12, 12, 9, 150, '..>.L^.<Le.>', '.L.<.>L.<.L>'),
  runway('صدع الأبعاد', ['timedoor', 'laserhall', 'cp', 'echorun', 'skylift', 'skybridge', 'cp', 'breather', 'blinkwall', 'terrace', 'cp', 'timedoor', 'lasergauntlet', 'blinkdouble', 'rooftop', 'cp', 'currentrun', 'laserblink', 'lowroof', 'timedoor', 'cp', 'echogate', 'blinkmaze', 'skybridge', 'breather', 'cp', 'lasergauntlet', 'laserhall'], 270),
  runway('بئر الجاذبية', ['well', 'laserhall', 'cp', 'well2', 'terrace', 'skylift', 'cp', 'echogate', 'well3', 'breather', 'cp', 'guard', 'well', 'rooftop', 'cp', 'duelguard', 'well2', 'lasergauntlet', 'cp', 'counterflow', 'well3', 'lowroof', 'echorun', 'cp', 'skirmish', 'well', 'currentrun', 'breather', 'cp', 'well2', 'laserhall', 'skylift', 'well3'], 320),
  runway('مدار الانهيار', ['well3', 'counterflow', 'cp', 'laserblink', 'echorun', 'rooftop', 'cp', 'well2', 'lowroof', 'timedoor', 'cp', 'blinkdouble', 'well', 'skylift', 'cp', 'lasergauntlet', 'breather', 'well3', 'cp', 'currentrun', 'timedoor', 'laserhall', 'echogate', 'cp', 'counterflow', 'well', 'blinkwall', 'terrace', 'cp', 'skybridge', 'laserblink', 'well2', 'rooftop', 'breather'], 330),
  { n: 'حارس الثقوب', w: 36, h: 12, par: 120, r: [[1, 10, 34, 1, '#'], [5, 7, 4, 1, '#'], [27, 7, 4, 1, '#'], [12, 6, 4, 1, '#'], [20, 6, 4, 1, '#'], [2, 9, 1, 1, 'S'], [3, 9, 1, 1, 'N'], [18, 3, 1, 1, 'A']] },
];

LEVELS[5].need = { dash: ['الزعيم'] }; LEVELS[9].need = { dash: ['الزعيم'] }; LEVELS[15].need = { dash: ['الزعيم'] };
const UNLOCK = [2, 4, 6, 10]; // level index where dash / shield / time / blink unlock
let F = null, wcur = [], wroute = [], repW = null, repK = -1; const bncEv = [];
let scr = 'menu', attempts = [], route = [], cur = [], frameN = 0, echo = null, maxLv = 0, prog = {};
// ---------- State ----------
let G, W, H, lvl = 0, start = { x: 1, y: 1 }, goal = { x: 1, y: 1 };
let P, state = 'play', deadT = 0, winT = 0, hitstop = 0, shake = 0, time = 0, runT = 0, started = false;
let wsp = 0, deaths = 0, lvlDeaths = 0, jb = 0, cy = 0, wt = 0, wdir = 0, lock = 0, hintT = 7;
const cam = { x: 0, y: 0 }, parts = [], trail = [], crumbs = [], dust = [], lit = new Set(), hints = [], cracks = [], en = [], orbs = [], hz = [], wells = []; let boss = null, mh = null, mhCD = 0; let curHint = null, shieldT = 0, shieldCD = 0, inv = 0, timeT = 0, timeCD = 0, blinkCD = 0, idle = 0, dashT = 0, dashCD = 0, canDash = true, dashDir = 1, dj = false, gCD = 0, pCD = 0, iCD = 0, slowT = 0;
const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: .2 + Math.random() * .8 }));
// ---------- Save slots (named games): each has its own deaths / stars / progress / achievements ----------
let slot = ''; const SLOTS_KEY = 'void_slots', DEF_SLOT = 'اللاعب', slotKey = n => 'void_save_' + n;
const readSlots = () => { try { return JSON.parse(localStorage.getItem(SLOTS_KEY) || '[]'); } catch (e) { return []; } };
function applySave(sv) {
  deaths = +(sv.deaths || 0); prog = sv.prog || {}; maxLv = sv.maxLv || 0; stats = Object.assign({ kills: 0, pokes: 0, ab: {} }, sv.st || {}); ach = sv.ac || {}; pd = sv.pd || {}; LO = sv.lo || []; LP = sv.lp || []; RW = sv.rw || {};
  if (!sv.v && Object.keys(prog).length) { const mv = i => i < 7 ? i : i < 10 ? i + 1 : i + 2, np = {}; for (const k in prog) np[mv(+k)] = prog[k]; prog = np; maxLv = mv(maxLv); } // levels were inserted: shift old progress
}
function loadSlot(n) { slot = n; try { localStorage.setItem('void_slot', n); } catch (e) { } let sv = {}; try { sv = JSON.parse(localStorage.getItem(slotKey(n)) || '{}'); } catch (e) { } applySave(sv); const pb = document.getElementById('play'); if (pb) pb.textContent = 'ابدأ — ' + n; }
const save = () => { try { localStorage.setItem(slotKey(slot), JSON.stringify({ v: 2, deaths, prog, maxLv, st: stats, ac: ach, pd, lo: LO, lp: LP, rw: RW })); } catch (e) { } };
function newSlot(n) { const l = readSlots(); if (!l.includes(n)) { l.push(n); try { localStorage.setItem(SLOTS_KEY, JSON.stringify(l)); } catch (e) { } } try { localStorage.setItem(slotKey(n), '{"v":2}'); } catch (e) { } loadSlot(n); }
function delSlot(n) { let l = readSlots().filter(x => x != n); if (!l.length) l = [DEF_SLOT]; try { localStorage.setItem(SLOTS_KEY, JSON.stringify(l)); localStorage.removeItem(slotKey(n)); } catch (e) { } if (n == slot) loadSlot(l[0]); }
(() => { let l = readSlots(); if (!l.length) { l = [DEF_SLOT]; try { const old = localStorage.getItem('void_save'); if (old) localStorage.setItem(slotKey(DEF_SLOT), old); localStorage.setItem(SLOTS_KEY, JSON.stringify(l)); } catch (e) { } } let c = ''; try { c = localStorage.getItem('void_slot'); } catch (e) { } loadSlot(l.includes(c) ? c : l[0]); })();
const sprite = new Image(); sprite.src = 'void.png';

function load(i) {
  lvl = i; EQ = eqFor(i); if (ready) setScr('game'); else scr = 'game'; started = true; resumeT = 0; attempts = []; route = []; cur = []; echo = null; const L = LEVELS[i]; W = L.w; H = L.h; G = box(W, H, L.r); buildFlow(L); wcur = []; wroute = []; repW = null; repK = -1; bncEv.length = 0; lvlDeaths = pd[i] || 0; runT = 0; state = 'play'; parts.length = 0; trail.length = 0; crumbs.length = 0; lit.clear(); idle = 0; hints.length = 0; cracks.length = 0; en.length = 0; orbs.length = 0; hz.length = 0; wells.length = 0; boss = null; mh = null; PZ.reset(); mseed = null; mhCD = 0; goal = { x: -99, y: -99 };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = G[y][x];
    if (ch == '>' || ch == '<' || ch == 'U') G[y][x] = '.';
    if (ch == 'S') { start = { x, y }; G[y][x] = '.'; }
    if (ch == 'G') { goal = { x, y }; G[y][x] = '.'; }
    if (ch == 'c') crumbs.push({ x, y, s: 0, t: 0 });
    if ('DBKRHZTWVLNO'.includes(ch)) { hints.push({ x, y, k: ch }); if (ch == 'O') wells.push({ x: x + .5, y: y + .5 }); G[y][x] = '.'; }
    if (ch == 'X' || ch == 'Y' || ch == 'A') { boss = { x, y, hx: x + .5, hp: 6, cd: 2, tm: 0, inv: 0, warn: false, k: ch, ai: 1, tp: 2.4 }; G[y][x] = '.'; }
    if ('emkwqjJ'.includes(ch)) { let hh = 1, ww = 1; if (ch == 'j') while (G[y + hh] && G[y + hh][x] == 'j') { G[y + hh][x] = '.'; hh++; } if (ch == 'J') while (G[y][x + ww] == 'J') { G[y][x + ww] = '.'; ww++; } en.push({ t: ch, x: x + .1, y: y + .2, hx: x + .1, hy: y + .2, dir: -1, st: 0, tm: 0, cd: 1.2, vx: 0, vy: 0, dead: false, dAt: 0, ph: Math.PI, h: hh, w: ww, o: ((x * .61 + y * .37) % 1) * 3 }); G[y][x] = '.'; }
  }
  dust.length = 0; for (let k = 0; k < W * 1.2; k++) dust.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0 });
  flash = 0; buildCache(); spawn(); const cm = camTarget(); cam.x = cm.x; cam.y = cm.y; onLevelLoad(i);
}
function spawn() {
  P = { x: start.x + .1, y: start.y + .2, w: .8, h: .8, vx: 0, vy: 0, on: false, face: 1, sx: 1, sy: 1 };
  jb = 0; cy = 0; wt = 0; lock = 0; state = 'play'; pa.sp0 = performance.now() / 1000; dashT = 0; canDash = true; dj = false; gCD = 0; pCD = 0; iCD = 0; slowT = 0;
  shieldT = 0; shieldCD = 0; inv = .5; timeT = 0; timeCD = 0; blinkCD = 0; mh = null; mseed = null; mhCD = 0; hz.length = 0; PZ.restart(); if (boss) { boss.cd = 2.2; boss.tp = 2.4; boss.ai = 1; boss.inv = 0; boss.hp = boss.ck ? 3 : 6; if (BM[boss.k]) BM[boss.k].reset(boss); } // dying to the boss: restart from full health, or from half health once the middle checkpoint was reached
  orbs.length = 0; for (const e of en) { if (e.dead && e.dAt >= lit.size) e.dead = false; e.x = e.hx; e.y = e.hy; e.st = 0; e.tm = 0; e.cd = 1.2; e.dir = -1; if (e.t == 'q') { e.ph = Math.PI; e.y = e.hy - 5; } }
}

// ---------- Input: floating analog (left half) + jump (right half) ----------
const inp = { sax: 0, jump: false, jp: false, dp: false, sp: false, tp: false, bp: false }, keys = {}; let stick = null; const jumpIds = new Set();
const press = () => { inp.jump = true; inp.jp = true; };
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); cv.setPointerCapture(e.pointerId);
  if (scr != 'game') return uiDown(e.clientX, e.clientY); if (newAb) { if (performance.now() - newAb.t0 > 600) { seenAb(newAb.k, 1); newAb = null; } return; } if (comicOn()) return comicTap(e.clientX, e.clientY); if (pauseHit(e.clientX, e.clientY)) { openSettings('game'); return; }
  if (e.clientX < CW / 2 && !stick) stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
  else { const k = btnHit(e.clientX, e.clientY); if (k >= 0) { inp[AB[actList()[k]].key] = true; btnFlash[k] = 1; vib(12); } else { jumpIds.add(e.pointerId); press(); } }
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
  if (scr != 'game') { uiUp(e.clientX, e.clientY, e.type == 'pointercancel'); return; }
  if (stick && e.pointerId == stick.id) { stick = null; inp.sax = 0; }
  if (jumpIds.delete(e.pointerId) && !jumpIds.size) inp.jump = false;
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('keydown', e => {
  if (e.repeat) return; keys[e.code] = 1; if (scr != 'game') return;
  if (e.code == 'KeyP' || e.code == 'Escape') { e.preventDefault(); if (!newAb && !comicOn()) openSettings('game'); return; }
  if (['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyX'].includes(e.code)) press();
  if (e.code == 'KeyR') die(true); if (e.code == 'ShiftLeft' || e.code == 'KeyK') inp.dp = true; if (e.code == 'KeyL' || e.code == 'KeyE') inp.sp = true; if (e.code == 'KeyT' || e.code == 'KeyQ') inp.tp = true; if (e.code == 'KeyB' || e.code == 'KeyV') inp.bp = true; if (e.code == 'KeyN' || e.code == 'KeyG') inp.hp = true;
});
addEventListener('keyup', e => { keys[e.code] = 0; if (['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyX'].includes(e.code)) inp.jump = jumpIds.size > 0; });
const kbAx = () => ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------- Physics ----------
const S = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= W || y >= H || '#bcg'.includes(G[y][x]) || ((G[y][x] == 'F' || G[y][x] == 'Q') && !PZ.open(G[y][x], x, y)); };
const Sw = (x, y) => S(x, y) && !(G[Math.floor(y)] && G[Math.floor(y)][Math.floor(x)] == 'g');
const approach = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);
function burst(x, y, n, col, sp) { n = Math.max(2, Math.round(n * .6)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (.3 + Math.random()) * sp; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .5 + Math.random() * .5, c: col, s: .035 + Math.random() * .065 }); } }
function die(force) {
  if (state != 'play') return;
  if (!force && (shieldT > 0 || inv > 0)) { if (shieldT > 0) { shieldT = 0; shieldCD = 6; inv = 1; burst(P.x + .4, P.y + .4, 24, '#7fe9ff', 9); shake = .15; chat('shield', .35, 2.4, 10); } return; }
  
  state = 'dead'; deadT = .8; deaths++; lvlDeaths++; pd[lvl] = lvlDeaths; save(); attempts.push({ n: route.length, s: cur }); cur = []; wcur = []; if (attempts.length > 40) attempts.shift(); vib(35); for (const h of hints) if (Math.abs(P.x - h.x) < 9 && Math.abs(P.y - h.y) < 7) h.d = (h.d || 0) + 1; onDeath(); cracks.push({ x: P.x + .4, y: Math.min(P.y + .4, H - .6), a: Math.random() * 6.28 }); if (cracks.length > 150) cracks.shift();
  burst(P.x + .4, P.y + .4, 36, '#a66bff', 12); burst(P.x + .4, P.y + .4, 14, '#5ee7ff', 9); shake = .5; hitstop = .07;
}
function camTarget() {
  const vw = CW / T, vh = 12; let x = P.x + P.w / 2 - vw / 2 + P.vx * .1, y = P.y + P.h / 2 - vh / 2;
  x = W <= vw ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, x)); y = H <= vh ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, y));
  return { x, y };
}
function squash(sx, sy) { P.sx = sx; P.sy = sy; }

let newAb = null, newAbPend = null;
function seenAb(k, set) { try { const s = JSON.parse(localStorage.getItem('void_seen_ab') || '{}'); if (set) { s[k] = 1; localStorage.setItem('void_seen_ab', JSON.stringify(s)); } return !!s[k]; } catch (er) { return false; } }
function drawAbCard() { // 'new ability acquired' card: pauses the game until tapped, says how Void got it
  if (!newAb) return; const a = AB[newAb.k], age = Math.min(1, (performance.now() - newAb.t0) / 450), cx = CW / 2, f = Math.max(14, CH * .04);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.save(); ctx.fillStyle = 'rgba(6,2,20,' + (.82 * age) + ')'; ctx.fillRect(0, 0, CW, CH); ctx.globalAlpha = age;
  const g = ctx.createRadialGradient(cx, CH * .34, 5, cx, CH * .34, CH * .4); g.addColorStop(0, a.col + '88'); g.addColorStop(1, a.col + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
  txt('✦ قدرة جديدة اكتسبتها ✦', cx, CH * .12, f * 1.3, PAL.gold); ctx.font = (CH * .17 * (1 + (1 - age) * .5)) + 'px system-ui'; ctx.direction = 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; if (!abIc(newAb.k, cx, CH * .34, CH * .17 * (1 + (1 - age) * .5))) ctx.fillText(a.i, cx, CH * .34); ctx.direction = 'rtl';
  txt(a.n, cx, CH * .54, f * 1.7, a.col); txt(a.how, cx, CH * .64, f * .95, '#e9ddff', 'center', false); txt(a.d, cx, CH * .72, f * .85, PAL.dim, 'center', false); txt('اضغط للمتابعة', cx, CH * .9, f * .9, PAL.fg, 'center', false); ctx.restore();
}
function lookTarget(p) { // nearest enemy / boss / orb / well / spike to look at
  const px = p.x + .4, py = p.y + .4; let best = null, bd = 64; const t = (x, y) => { const d = (x - px) * (x - px) + (y - py) * (y - py); if (d < bd) { bd = d; best = [x, y]; } };
  for (const e of en) if (!e.dead) t(e.x + .4, e.y + .4); if (boss && !boss.dead && !boss.gone) t(boss.x + .4, boss.y + .4); for (const o of orbs) if (!o.rf) t(o.x, o.y); for (const w of wells) t(w.x, w.y);
  const x0 = Math.floor(px) - 6, y0 = Math.floor(py) - 3; for (let y = y0; y <= y0 + 7; y++) if (G[y]) for (let x = x0; x <= x0 + 12; x++) if (G[y][x] == '^') t(x + .5, y + .7);
  return best ? { x: best[0] - px, y: best[1] - py } : null;
}
function update(dt) {
  if (!newAb && newAbPend && !comicOn() && state == 'play') { newAb = { k: newAbPend, t0: performance.now() }; newAbPend = null; } if (newAb) return;
  if (comicOn()) return; talkUpdate(dt); if (resumeT > 0) { resumeT -= dt; return; }
  time += dt; if (hintT > 0) hintT -= dt;
  if (shake > 0) shake -= dt;
  if (hitstop > 0) { hitstop -= dt; return; }
  for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 20 * dt; q.l -= dt; }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].l <= 0) parts.splice(i, 1);
  if (state == 'dead') { if ((deadT -= dt) <= 0) spawn(); return; }
  if (state == 'win') { if (boss && boss.dead) { try { bossFx(dt); } catch (er) { console.error(er); if (!boss.boom) { boss.boom = 1; boss.gone = 1; flash = 1; } } if (!boss.boom) winT = Math.max(winT, .8); } if (flash > 0) flash -= dt * 1.4; if ((winT -= dt) <= 0) endLevel(); return; }
  runT += dt; const p = P; if ((frameN++ % 2) == 0) { cur.push([p.x, p.y, p.face, pa.cur ? pa.cur[0] : 'idle', pa.cur ? pa.cur[1] : 0, pa.cur && pa.cur[2] || 0, (dashT > 0 ? 1 : 0) | (shieldT > 0 ? 2 : 0) | (timeT > 0 ? 4 : 0) | (mh ? 8 : 0) | (performance.now() / 1000 - (pa.tp0 || -9) < .4 ? 16 : 0)]); wcur.push(snapW()); }
  const ax = inp.sax || kbAx(); if (ax) p.face = Math.sign(ax);
  if (inp.jp) { jb = BUFFER; inp.jp = false; } else jb -= dt;

  const wl = Sw(p.x - .06, p.y + .2) || Sw(p.x - .06, p.y + p.h - .2), wr = Sw(p.x + p.w + .06, p.y + .2) || Sw(p.x + p.w + .06, p.y + p.h - .2);
  const wd = wl ? -1 : wr ? 1 : 0;
  if (wd && !p.on) { wt = has('cling') ? .24 : .1; wdir = wd; } else wt -= dt;
  lock -= dt; cy = p.on ? COYOTE : cy - dt;
  if (wd && !p.on && p.vy > .5 && state == 'play') { wsp -= dt; if (wsp <= 0) { wsp = .035; parts.push({ x: wd > 0 ? p.x + p.w : p.x, y: p.y + .15 + Math.random() * .55, vx: -wd * (1 + Math.random() * 2.5), vy: -1 + Math.random() * 3, l: .35 + Math.random() * .3, c: Math.random() < .5 ? '#ffb347' : '#ffe9a8', s: .05 + Math.random() * .06 }); } } else wsp = 0;

  // horizontal
  let rate = p.on ? (ax ? ACC : DEC) : (ax ? AIR : AIR_DRAG);
  if (ax && Math.sign(ax) != Math.sign(p.vx) && p.vx) rate *= 1.8;
  const ct = F[Math.floor(p.y + .4)] && F[Math.floor(p.y + .4)][Math.floor(p.x + .4)], curV = ct == '>' ? 5.5 : ct == '<' ? -5.5 : 0; // cosmic current pushes sideways
  if (lock <= 0) p.vx = approach(p.vx, ax * VMAX + curV, rate * dt);

  // jump / wall jump
  if (jb > 0) {
    if (cy > 0) { p.vy = -JV; cy = 0; jb = 0; p.on = false; squash(.7, 1.3); sfx('jump'); burst(p.x + .4, p.y + .8, 6, '#8f6bff', 3); }
    else if (wt > 0) { p.vx = -wdir * VMAX * (ax * wdir > 0 ? .5 : .95); p.vy = -JV * .95; lock = WALL_LOCK; wt = 0; jb = 0; p.face = -wdir; squash(.75, 1.25); tip('wall'); sfx('jump'); burst(p.x + (wdir > 0 ? .8 : 0), p.y + .4, 8, '#5ee7ff', 4); }
    else if (has('djump') && !dj && !p.on && !wd) { p.vy = -JV * .92; dj = true; jb = 0; squash(.75, 1.25); sfx('jump'); tip('djump'); burst(p.x + .4, p.y + .8, 10, '#9dffb0', 5); } // passive double jump
  }
  // gravity: heavier on the way down, cut when jump released, floaty apex
  let g = GRAV;
  if (p.vy > 0) g *= FALL_MUL; else if (!inp.jump) g *= CUT_MUL; else if (p.vy > -2.5) g *= APEX_MUL;
  p.vy = Math.min(p.vy + g * dt, MAXFALL); if (has('glide') && inp.jump && p.vy > 4.5 && dashT <= 0) p.vy = 4.5;
  for (const w of wells) { const dx = w.x - p.x - .4, dy = w.y - p.y - .4, d = Math.hypot(dx, dy); if (d < 5) tip('well'); if (d < .42) die(); else if (d < 4.6) { const a = 44 * (1 - d / 4.6) * dt; p.vx += dx / d * a; p.vy += dy / d * a; } } // gravity wells pull toward their centre; the centre kills
  { const ty = Math.floor(p.y + .4), lt = F[ty] && F[ty][Math.floor(p.x + .4)]; if (lt == 'U') p.vy = p.vy > -8 ? Math.max(p.vy - 140 * dt, -8) : p.vy; }
  if (wd && !p.on && p.vy > 1 && Math.random() < .55) parts.push({ x: wd > 0 ? p.x + p.w : p.x, y: p.y + p.h * (.45 + Math.random() * .5), vx: -wd * (1 + Math.random() * 3.5), vy: -Math.random() * 2.5, l: .25 + Math.random() * .25, c: Math.random() < .5 ? '#ffd36b' : '#5ee7ff', s: .05 + Math.random() * .07 }); // friction sparks: from the touching point, on the wall side, thrown away from the wall
  if (wd && !p.on && p.vy > 0 && ax * wd > 0) p.vy = Math.min(p.vy, has('cling') ? 1.8 : WALL_SLIDE);

  // dash (Spaghettification): unlocked from level 2, one per air-time, recharges on ground/wall
  if (shieldT > 0 && (shieldT -= dt) <= 0) shieldCD = 6; inv -= dt; shieldCD -= dt; gCD -= dt; pCD -= dt; iCD -= dt; if (slowT > 0) slowT -= dt;
  if (timeT > 0 && (timeT -= dt) <= 0) timeCD = has('recharge') ? 5 : 8; timeCD -= dt;
  if (inp.sp) { inp.sp = false; if (has('shield') && shieldCD <= 0 && shieldT <= 0) { shieldT = 4; sfx('shield'); abil('s'); burst(p.x + .4, p.y + .4, 14, '#7fe9ff', 6); } }
  if (inp.tp) { inp.tp = false; if (has('time') && timeCD <= 0 && timeT <= 0) { timeT = 3; sfx('time'); abil('t'); burst(p.x + .4, p.y + .4, 18, '#b79cff', 7); chat('time', .35, 2.4, 10); } }
  blinkCD -= dt; if (inp.bp) { inp.bp = false; if (has('blink') && blinkCD <= 0) doBlink(); }
  mhCD -= dt; if (inp.hp) { inp.hp = false; if (has('minihole') && mhCD <= 0 && !mh && !mseed) openMH(); } updMH(dt);
  if (p.on || wd) { canDash = true; dj = false; } dashCD -= dt;
  if (inp.dp) { inp.dp = false; if (has('dash') && canDash && dashCD <= 0 && dashT <= 0) { dashT = .16; canDash = false; dashCD = .35; dashDir = ax ? Math.sign(ax) : p.face; p.face = dashDir; squash(1.6, .55); shake = .15; burst(p.x + .4, p.y + .4, 12, '#5ee7ff', 8); tip('dash'); sfx('dash'); abil('d'); } }
  if (dashT > 0) { dashT -= dt; p.vx = dashDir * 24; p.vy = 0; if (dashT <= 0) p.vx = dashDir * VMAX * 1.2; }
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
    if (t == 'b') { bnc[bx + ',' + by] = performance.now(); bncEv.push([bx, by]); SKIN.fxAdd('bounce', bx + .5, by + .06, 1); p.vy = -25.5; p.on = false; squash(.6, 1.4); tip('bounce'); sfx('bounce'); }
    if (t == 'c') { const k = crumbs.find(q => q.x == bx && q.y == by); if (k && !k.s) { k.s = 1; k.t = .4; tip('crumble'); } }
  }
  for (const k of crumbs) {
    if (!k.s) continue; k.t -= timeT > 0 ? dt * .35 : dt; if (k.t > 0) continue;
    if (k.s == 1) { G[k.y][k.x] = '.'; k.s = 2; k.t = 2; burst(k.x + .5, k.y + .5, 8, '#7a5a9a', 4); }
    else if (p.x < k.x + 1 && p.x + p.w > k.x && p.y < k.y + 1 && p.y + p.h > k.y) k.t = .3; else { G[k.y][k.x] = 'c'; k.s = 0; }
  }
  for (let ty = Math.floor(p.y); ty <= Math.floor(p.y + p.h); ty++) for (let tx = Math.floor(p.x); tx <= Math.floor(p.x + p.w); tx++)
    if (G[ty] && G[ty][tx] == 'C' && !lit.has(tx + ',' + ty)) { lit.add(tx + ',' + ty); SKIN.fxAdd('cp', tx + .5, ty + .5, .9); route.push(...cur); cur = []; wroute = wroute.concat(wcur); wcur = []; start = { x: tx, y: ty }; burst(tx + .5, ty + .5, 16, '#7dffb0', 6); tip('cp'); sfx('cp'); }
  for (let ty = Math.floor(p.y) - 1; ty <= Math.floor(p.y) + 1; ty++) for (let tx = Math.floor(p.x) - 2; tx <= Math.floor(p.x) + 3; tx++) if (G[ty] && G[ty][tx] == '^') tip('spike');
  for (const d of dust) {
    const dx = p.x + .4 - d.x, dy = p.y + .4 - d.y, r2 = dx * dx + dy * dy + .5;
    if (r2 < 30) { d.vx += dx / r2 * 12 * dt; d.vy += dy / r2 * 12 * dt; } d.vx *= .98; d.vy *= .98; d.x += d.vx * dt; d.y += d.vy * dt;
    if (r2 < .6) { d.x = Math.random() * W; d.y = Math.random() * H; d.vx = d.vy = 0; }
  }
  PZ.update(dt); passives(); updEnemies(timeT > 0 ? dt * .35 : slowT > 0 ? dt * .4 : dt);
  curHint = hints.find(h => (h.d || 0) >= 3 && Math.abs(p.x - h.x) < 6 && Math.abs(p.y - h.y) < 6) || null;
  idle = (ax || inp.jump || !p.on) ? 0 : idle + dt;
  if (echo) { // event-driven: Void's clone waits until its line has fully finished (and nobody else is talking) before leaving
    const e = echo, spk = () => talkBusy() || vq, done = () => performance.now() - e.sp > 500 && !spk(); e.t += dt;
    if (e.st == 0) { if (e.t > .7 && !spk()) { e.st = 1; e.sp = performance.now(); lastChat = e.sp; say(pick(Q.echo), 2.6); } else if (e.t > 10) { e.st = 3; e.lt = e.t; } }
    else if (e.st == 1 && (done() || e.t > 14)) { if (Math.random() < .6) { e.st = 2; e.sp = performance.now(); say(pick(Q.echobye), 2.2); } else { e.st = 3; e.lt = e.t; } }
    else if (e.st == 2 && (done() || e.t > 18)) { e.st = 3; e.lt = e.t; }
    if (e.lt != null && e.t > e.lt + 1.1) echo = null;
  }
  if (idle > 20 && !echo && !talkBusy() && !vq && Math.random() < .5) { say(pick(IDLE_SELF), 3.4); IDB.sq = performance.now() / 1000; IDB.ns = IDB.sq + 14; idle = 8; } // half the time Void himself comments (on himself or on you)
  else if (idle > 20 && !echo && !talkBusy() && !vq) { let sd = p.face > 0 ? -1 : 1, rx = p.x + .4 + sd * 1.7; if (S(rx, p.y + .4)) { sd = -sd; rx = p.x + .4 + sd * 1.7; } if (!S(rx, p.y + .4)) { echo = { rx, fy: p.y + p.h, sd, t: 0, st: 0, lt: null, sp: 0 }; unlock('echo'); lastEcho = performance.now(); idle = 0; } }
  // hazards + goal
  for (let ty = Math.floor(p.y); ty <= Math.floor(p.y + p.h); ty++) for (let tx = Math.floor(p.x); tx <= Math.floor(p.x + p.w); tx++) {
    if (ty < 0 || tx < 0 || ty >= H || tx >= W) continue;
    if (G[ty][tx] == '^' && p.x + .1 < tx + .8 && p.x + p.w - .1 > tx + .2 && p.y + p.h - .1 > ty + .5 && p.y + .1 < ty + 1) die();
  }
  if (state == 'play' && Math.abs(p.x + .4 - goal.x - .5) < .6 && Math.abs(p.y + .4 - goal.y - .5) < .7) { state = 'win'; winT = 1.8; onWin(); burst(goal.x + .5, goal.y + .5, 40, '#5ee7ff', 10); }
  if (state == 'play' && p.y > H + 2) die(true);

  if (dashT <= 0 && (Math.abs(p.vx) > 7 || p.vy > 14 || p.vy < -14)) trail.push({ x: p.x, y: p.y, a: .5 });
  for (const t of trail) t.a -= dt * 3; while (trail.length && trail[0].a <= 0) trail.shift();
  const c = camTarget(); cam.x += (c.x - cam.x) * .12; cam.y += (c.y - cam.y) * .12;
}

// ---------- Rendering ----------
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (scr != 'game' && scr != 'replay') return renderScreen();
  if (scr == 'replay') replayApply();
  SKIN.tick();
  if (!SKIN.bg()) {
  if (!bgG) { bgG = ctx.createLinearGradient(0, 0, 0, CH); bgG.addColorStop(0, '#0b0620'); bgG.addColorStop(1, '#1d0c3f'); } ctx.fillStyle = bgG; ctx.fillRect(0, 0, CW, CH);
  for (const s of stars) { const x = ((s.x * CW - cam.x * T * s.z * .3) % CW + CW) % CW, y = ((s.y * CH - cam.y * T * s.z * .3) % CH + CH) % CH; ctx.fillStyle = s.c || (s.c = `rgba(200,180,255,${.25 + s.z * .5})`); ctx.fillRect(x, y, 1 + s.z * 1.5, 1 + s.z * 1.5); }
  }
  const sx = shake > 0 ? (Math.random() - .5) * shake * .5 : 0, sy = shake > 0 ? (Math.random() - .5) * shake * .5 : 0;
  ctx.setTransform(DPR * T, 0, 0, DPR * T, (-cam.x + sx) * T * DPR, (-cam.y + sy) * T * DPR);
  const vw = CW / T;
  const X0 = Math.max(0, Math.floor(cam.x)), X1 = Math.min(W, Math.ceil(cam.x + vw) + 1), Y0 = Math.max(0, Math.floor(cam.y)), Y1 = Math.min(H, Math.ceil(cam.y + 12) + 1);
  if (tcache && X1 > X0 && Y1 > Y0) ctx.drawImage(tcache, X0 * tcPPT, Y0 * tcPPT, (X1 - X0) * tcPPT, (Y1 - Y0) * tcPPT, X0, Y0, X1 - X0, Y1 - Y0); // walls + spikes are pre-rendered once per level
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    { const fc = F && F[y] && F[y][x]; if (fc) flowDraw(fc, x, y); }
    const c = G[y][x]; if (c == '.' || c == '#' || c == '^') continue;
    if (c == '>' || c == '<') { const d = c == '>' ? 1 : -1; ctx.fillStyle = 'rgba(94,231,255,.09)'; ctx.fillRect(x, y, 1, 1); ctx.strokeStyle = 'rgba(190,245,255,.65)'; ctx.lineWidth = .07; const o = ((time * 1.4 * d + x * .37 + y * .21) % 1 + 1) % 1; ctx.beginPath(); ctx.moveTo(x + .3 + o * .4 - d * .1, y + .3); ctx.lineTo(x + .3 + o * .4 + d * .12, y + .5); ctx.lineTo(x + .3 + o * .4 - d * .1, y + .7); ctx.stroke(); }
    else if (c == 'P' || c == 'F' || c == 'Q') PZ.drawTile(ctx, c, x, y, time);
    else if (c == 'U' && SKIN.lift(ctx, x, y, time)) { }
    else if (c == 'U') { ctx.fillStyle = 'rgba(94,231,255,.1)'; ctx.fillRect(x, y, 1, 1); ctx.fillStyle = 'rgba(190,245,255,.6)'; const o = (time * 2 + y * .37 + x * .21) % 1; ctx.fillRect(x + .45, y + 1 - o, .1, .25);
    } else if (c == 'g' && SKIN.dm(ctx, x, y)) {
    } else if (c == 'g') { ctx.fillStyle = '#12082a'; ctx.fillRect(x, y, 1, 1); ctx.strokeStyle = 'rgba(214,120,255,.75)'; ctx.lineWidth = .04; ctx.strokeRect(x + .06, y + .06, .88, .88); const sw = time * 1.5 + x * .7 + y * .5; ctx.beginPath(); ctx.arc(x + .5, y + .5, .22, sw, sw + 4); ctx.stroke(); ctx.fillStyle = 'rgba(214,120,255,.6)'; ctx.fillRect(x + .48 + Math.cos(sw) * .3, y + .48 + Math.sin(sw) * .3, .05, .05);
    } else if (c == 'b') { const t0 = bnc[x + ',' + y], ag = t0 ? (performance.now() - t0) / 1000 : 9, cp = ag < .07 ? ag / .07 * .34 : ag < .22 ? .34 - (ag - .07) / .15 * .5 : ag < .45 ? -.16 * (1 - (ag - .22) / .23) : 0; // spring: plate top = tile top (Void touches it), compresses on press, overshoots, settles
      if (SKIN.spring(ctx, x, y, cp)) continue;
      const top = y + cp + .2, bot = y + .8; ctx.fillStyle = '#0e6f86'; ctx.fillRect(x + .1, bot, .8, .2); ctx.strokeStyle = '#2fb8d6'; ctx.lineWidth = .07; ctx.beginPath(); ctx.moveTo(x + .25, bot); for (let k = 1; k <= 4; k++) ctx.lineTo(x + (k % 2 ? .75 : .25), bot + (top - bot) * k / 4); ctx.stroke(); ctx.fillStyle = '#5ee7ff'; ctx.fillRect(x + .05, y + cp, .9, .2); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x + .12, y + cp + .03, .76, .05);
    } else if (c == 'c' && SKIN.crumble(ctx, x, y)) {
    } else if (c == 'c') { const k = crumbs.find(q => q.x == x && q.y == y), sh = k && k.s == 1 ? (Math.random() - .5) * .08 : 0; ctx.fillStyle = '#3b2250'; ctx.fillRect(x + sh, y, 1, 1); ctx.strokeStyle = '#a77bd6'; ctx.lineWidth = .04; ctx.strokeRect(x + .06 + sh, y + .06, .88, .88); ctx.beginPath(); ctx.moveTo(x + .3, y + .1); ctx.lineTo(x + .5, y + .5); ctx.lineTo(x + .35, y + .9); ctx.stroke();
    } else if (c == 'C') {
      const on = lit.has(x + ',' + y), a0 = time * (on ? 2 : .6); if (SKIN.checkpoint(ctx, x, y, on, time)) continue; ctx.save(); ctx.translate(x + .5, y + .5);
      if (!lowfx) { const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, .9); gl.addColorStop(0, on ? 'rgba(125,255,200,.7)' : 'rgba(150,110,255,.4)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.fillRect(-.9, -.9, 1.8, 1.8); }
      ctx.fillStyle = on ? '#c8fff0' : '#c9b6ff'; for (let arm = 0; arm < 2; arm++) for (let k = 1; k < 14; k++) { const r = k * .035, a = a0 + arm * 3.14159 + k * .45; ctx.fillRect(Math.cos(a) * r * 1.4 - .02, Math.sin(a) * r * .9 - .02, .04, .04); }
      ctx.restore();
    }
  }
  if (!lowfx) { ctx.fillStyle = 'rgba(190,160,255,.6)'; for (const d of dust) ctx.fillRect(d.x, d.y, .05, .05); }
  for (const k of cracks) { if (k.x < cam.x - 1 || k.x > cam.x + vw + 1 || k.y < cam.y - 1 || k.y > cam.y + 13) continue; ctx.strokeStyle = `rgba(190,130,255,${.55 + Math.sin(time * 3 + k.a) * .25})`; ctx.lineWidth = .045; ctx.beginPath(); for (let j = 0; j < 4; j++) { const a = k.a + j * 1.57 + (j % 2) * .4, l = .28 + (j * 37 % 5) * .06; ctx.moveTo(k.x, k.y); ctx.lineTo(k.x + Math.cos(a) * l * .5 + .04, k.y + Math.sin(a) * l * .5 - .04); ctx.lineTo(k.x + Math.cos(a + .3) * l, k.y + Math.sin(a + .3) * l); } ctx.stroke(); ctx.fillStyle = 'rgba(94,231,255,.7)'; ctx.fillRect(k.x - .03, k.y - .03, .06, .06); }
  // goal portal
  if (!SKIN.goal(ctx, goal, time)) {
  ctx.save(); ctx.translate(goal.x + .5, goal.y + .5); const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, .7); gg.addColorStop(0, 'rgba(94,231,255,.9)'); gg.addColorStop(1, 'rgba(94,231,255,0)'); ctx.fillStyle = gg; ctx.fillRect(-.8, -.8, 1.6, 1.6);
  ctx.rotate(time * 2.5); ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = .06; ctx.setLineDash([.25, .18]); ctx.beginPath(); ctx.arc(0, 0, .38, 0, 6.283); ctx.stroke(); ctx.restore(); ctx.setLineDash([]);
  }
  for (const w of wells) { if (w.x < cam.x - 5 || w.x > cam.x + vw + 5) continue; ctx.save(); ctx.translate(w.x, w.y); if (!lowfx) { const g = ctx.createRadialGradient(0, 0, .2, 0, 0, 4); g.addColorStop(0, 'rgba(120,60,255,.3)'); g.addColorStop(1, 'rgba(120,60,255,0)'); ctx.fillStyle = g; ctx.fillRect(-4, -4, 8, 8); } ctx.strokeStyle = 'rgba(190,150,255,.4)'; ctx.lineWidth = .04; for (let k = 0; k < 3; k++) { const ph = (time * .7 + k / 3) % 1, r = 4 - ph * 3.4; ctx.globalAlpha = Math.min(1, ph * 3) * (1 - ph) * .9; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke(); } ctx.globalAlpha = 1; ctx.rotate(time * 2); ctx.fillStyle = '#05010f'; ctx.beginPath(); ctx.arc(0, 0, .42, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#b79cff'; ctx.lineWidth = .08; ctx.beginPath(); ctx.arc(0, 0, .5, 0, 4.2); ctx.stroke(); ctx.strokeStyle = '#5ee7ff'; ctx.beginPath(); ctx.arc(0, 0, .62, 3, 5.6); ctx.stroke(); ctx.restore(); }
  drawEnemies();
  if (boss && BM[boss.k]) BM[boss.k].draw(ctx);
  PZ.drawEcho(ctx);
  // trail + player
  if (trail.length) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#b79cff'; for (const t of trail) { ctx.globalAlpha = Math.min(1, t.a) * .5; glint(ctx, t.x + .4, t.y + .45, .05 + t.a * .05); } ctx.restore(); }
  drawDashBeam();
  if (scr == 'game') {
    const p = P, cx = p.x + p.w / 2, cyy = p.y + .8 - VCY, glow = ctx.createRadialGradient(cx, cyy, .1, cx, cyy, .95); glow.addColorStop(0, 'rgba(110,70,255,.28)'); glow.addColorStop(1, 'rgba(110,70,255,0)'); if (!lowfx && state != 'dead') { ctx.fillStyle = glow; ctx.fillRect(cx - .95, cyy - .95, 1.9, 1.9); }
    ctx.save(); ctx.translate(cx, p.y + p.h); ctx.rotate(Math.max(-1, Math.min(1, p.vx / VMAX)) * .12); const [an, af, fl] = paPick(p); pa.cur = [an, af, fl]; let lk = null; if ((an == 'idle' || an == 'idle_alt') && state == 'play' && aOK('body') && aOK('eyes') && aOK('ring')) { lk = lookTarget(p); if (lk && Math.abs(lk.x) > .6) p.face = lk.x < 0 ? -1 : 1; } const big = 1, sq = an == 'run' || an == 'idle' || an == 'idle_alt' || an == 'look' ? 0 : .5;
    let rs = 1; if (an == 'respawn') { const t = Math.min(1, pa.rsT || 0), c1 = 1.7, e = 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); rs = .55 + .45 * e; ctx.globalAlpha = Math.min(1, t * 3.5); }
    let tsx = 1, tsy = 1; const ta = performance.now() / 1000 - (pa.tp0 || -9); if (ta < .34 && state == 'play') { if (ta < .05) ctx.globalAlpha = 0; else { const u = Math.min(1, (ta - .05) / .26), k = Math.pow(1 - u, 2.2), wob = Math.sin(u * 14) * .08 * (1 - u); tsx = 1 + 1.1 * k + wob; tsy = 1 - .55 * k - wob; ctx.globalAlpha = Math.min(1, (ta - .05) / .05); } }
    ctx.scale((1 + (p.sx - 1) * sq) * p.face * big * rs * tsx, (1 + (p.sy - 1) * sq) * big * rs * tsy); if (fl) ctx.scale(fl * p.face, 1); if (an == 'wall') ctx.translate(WALL_SHIFT, 0);
    if (an == 'run') ctx.translate(0, -Math.abs(Math.sin((pa.rp || 0) * Math.PI / 8)) * .07);
    if (drawDashBody(ctx, an)) { } else if ((an == 'idle' || an == 'idle_alt') && aOK('body') && aOK('eyes') && aOK('ring') && drawIdleVoid(ctx, -VS * .4926, -VCY - VS * .5229, VS, IDB, lk ? Math.abs(lk.x) / (Math.hypot(lk.x, lk.y) || 1) : 0, lk ? lk.y / (Math.hypot(lk.x, lk.y) || 1) : 0, !!lk)) { } else if (aDraw(ctx, an, af, -VS * .4926, -VCY - VS * .5229, VS, VS)) { } else if (sprite.complete && sprite.naturalWidth) ctx.drawImage(sprite, -.75, -1.5 + .12, 1.5, 1.5 * sprite.naturalHeight / sprite.naturalWidth);
    else { ctx.fillStyle = '#05010f'; ctx.beginPath(); ctx.arc(0, -.4, .4, 0, 6.283); ctx.fill(); ctx.fillStyle = '#5ee7ff'; ctx.fillRect(-.2, -.5, .12, .16); ctx.fillRect(.08, -.5, .12, .16); }
    ctx.globalAlpha = 1; ctx.restore();
    if (state != 'dead') drawTimeFx(cx, cyy, time);
  }
  drawFx();
  SKIN.fxDraw(ctx);
  drawParts();

  // HUD
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); const f = Math.max(14, T * .42); ctx.font = `bold ${f}px system-ui`; ctx.textBaseline = 'top'; ctx.fillStyle = '#e9ddff';
  if (scr != 'replay') drawHUD();
  if (hintT > 0 && lvl == 0 && started) { ctx.globalAlpha = Math.min(1, hintT); ctx.textAlign = 'center'; ctx.font = `${f * .9}px system-ui`; ctx.fillText('اسحب على الشمال للحركة • اضغط على اليمين للقفز • الحيطة = قفز حيطة', CW / 2, CH - f * 2); ctx.globalAlpha = 1; }
  if (stick) { const R = T * 1.6; ctx.strokeStyle = 'rgba(190,160,255,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(stick.ox, stick.oy, R, 0, 6.283); ctx.stroke(); ctx.fillStyle = 'rgba(150,110,255,.5)'; ctx.beginPath(); ctx.arc(Math.max(stick.ox - R, Math.min(stick.ox + R, stick.x)), stick.oy, R * .4, 0, 6.283); ctx.fill(); }
  if (curHint && state == 'play') { const txt = ({ D: 'الفجوة أوسع من القفزة: اقفز واضغط ⚡ في الهوا', B: 'النطّاطة بتطيّرك أعلى من أي قفزة. وجدار المادة المظلمة مش بيتسلّق.', K: 'الاندفاعة ⚡ بتمزّق الأعداء وبتتشحن تاني بعد كل ضربة', R: 'اندفع ⚡ في الكرة الحمرا: بترجع على الحارس وتقتله', H: 'الدرع 🛡️ بيمتص ضربة واحدة (4 ثواني) وبعدها بتعدّي بأمان ثانية', Z: 'ارجّع كراته بالاندفاعة ⚡ على الزعيم — 6 ضربات. الدرع 🛡️ بيحميك', T: 'المناشير أسرع منك وبتطلع وتنزل مع بعض: اضغط ⏳ وعدّي وهي بطيئة (3 ثواني)', W: 'اضغط ✦ تفتح نفق دودي وتعدّي جدار رفيع (لحد 5 خانات)', V: 'الساعة بترمي حلقات كرات: بطّئ الزمن ⏳ واندفع ⚡ في كرة، ترجع عليه', L: 'الريح الصاعدة بترفعك. اتحرك يمين فوق جدار المادة المظلمة', O: 'بئر جاذبية: بيسحبك ناحيته، ومركزه بيبلعك. خليك بعيد عن النص', N: 'الحارس بيتنقل بين 3 أماكن ويرمي مراوح كرات: اندفع ⚡ في كرة ترجع عليه، أو اعبر بالنفق ✦' })[curHint.k]; ctx.font = `bold ${f}px system-ui`; const tw = ctx.measureText(txt).width + f * 2; ctx.fillStyle = 'rgba(20,10,50,.88)'; ctx.strokeStyle = '#5ee7ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(CW / 2 - tw / 2, CH - f * 3.2, tw, f * 2, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, CW / 2, CH - f * 2.2); }
  if (scr == 'game') drawBtns();
  if (boss) drawBossBar();
  if (slowT > 0) { ctx.fillStyle = 'rgba(120,100,255,.12)'; ctx.fillRect(0, 0, CW, CH); }
  if (timeT > 0) { ctx.fillStyle = 'rgba(70,50,160,.2)'; ctx.fillRect(0, 0, CW, CH); }
  if (state == 'win' && scr == 'game' && (!boss || winT < 1.4)) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${f * 2}px system-ui`; ctx.fillStyle = '#bff6ff'; ctx.fillText('✓ المرحلة خلصت!', CW / 2, CH / 2); }
  if (resumeT > 0 && scr == 'game') drawResume();
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, flash)})`; ctx.fillRect(0, 0, CW, CH); }
  if (scr == 'replay') replayRender(); else if (comicOn()) comicRender(); else renderTalk(); drawAbCard();
  drawToast();
}

function drawWall(c, x, y) { // solid wall: clearly lighter than the background, hatched, bright rim on every exposed edge
  c.fillStyle = '#2c1a66'; c.fillRect(x, y, 1, 1); c.fillStyle = 'rgba(160,120,255,.14)'; c.fillRect(x + .08, y + .08, .84, .84);
  c.strokeStyle = 'rgba(190,150,255,.2)'; c.lineWidth = .05; c.beginPath(); c.moveTo(x, y + 1); c.lineTo(x + 1, y); c.moveTo(x, y + .5); c.lineTo(x + .5, y); c.moveTo(x + .5, y + 1); c.lineTo(x + 1, y + .5); c.stroke();
  c.fillStyle = '#a07bff'; if (!S(x, y - 1)) c.fillRect(x, y, 1, .1); if (!S(x - 1, y)) c.fillRect(x, y, .08, 1); if (!S(x + 1, y)) c.fillRect(x + .92, y, .08, 1); if (!S(x, y + 1)) c.fillRect(x, y + .92, 1, .08);
}
function buildFlow(L) { // wind / currents live on their own layer, so stars, saws, crumbling tiles etc. standing inside them never punch holes in the flow
  F = []; for (let y = 0; y < H; y++) F.push(new Array(W).fill(''));
  for (const [x, y, a, b, c] of L.r) if (c == '>' || c == '<' || c == 'U') for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) if (F[j] && i < W) F[j][i] = c;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G[y][x] == '#' || G[y][x] == 'g') F[y][x] = '';
}
function flowDraw(c, x, y) {
  if (c == 'U') { ctx.fillStyle = 'rgba(94,231,255,.1)'; ctx.fillRect(x, y, 1, 1); ctx.fillStyle = 'rgba(190,245,255,.6)'; const o = (time * 2 + y * .37 + x * .21) % 1; ctx.fillRect(x + .45, y + 1 - o, .1, .25); return; }
  const d = c == '>' ? 1 : -1; ctx.fillStyle = 'rgba(94,231,255,.09)'; ctx.fillRect(x, y, 1, 1); ctx.strokeStyle = 'rgba(190,245,255,.65)'; ctx.lineWidth = .07; const o = ((time * 1.4 * d + x * .37 + y * .21) % 1 + 1) % 1; ctx.beginPath(); ctx.moveTo(x + .3 + o * .4 - d * .1, y + .3); ctx.lineTo(x + .3 + o * .4 + d * .12, y + .5); ctx.lineTo(x + .3 + o * .4 - d * .1, y + .7); ctx.stroke();
}
// ---- replay: world snapshots recorded at the same 30 Hz as Void's own path, so the replay shows exactly what happened (obstacles, lasers, orbs, boss, crumbling tiles, springs) ----
function snapW() {
  const px = P.x, py = P.y, E = []; for (let i = 0; i < en.length; i++) { const e = en[i]; if (Math.abs(e.x - px) < 15 && Math.abs(e.y - py) < 15) E.push([i, e.x, e.y, e.dead ? 1 : 0, e.on ? 1 : 0, e.warn ? 1 : 0, e.st || 0, e.vx || 0, e.vy || 0]); }
  const C = []; for (const k of crumbs) if (k.s) C.push([k.x, k.y, k.s]);
  return { E: E.length ? E : 0, C: C.length ? C : 0, O: orbs.length ? orbs.map(o => [o.x, o.y, o.rf ? 1 : 0]) : 0, H: hz.length ? hz.map(h => [h.x, h.w, h.t]) : 0, K: bncEv.length ? bncEv.splice(0) : 0,
    B: boss ? [boss.x, boss.y, boss.tr || 0, boss.sc == null ? 1 : boss.sc, boss.inv || 0, boss.warn ? 1 : 0, boss.dead ? 1 : 0, boss.hp] : 0, M: mh ? { x: mh.x, y: mh.y, t: mh.t, a: mh.a, bit: mh.bit } : 0, S: mseed ? Object.assign({}, mseed) : 0 };
}
function replayApply() {
  if (!repW || !repW.length || !rp) return; const i = Math.max(0, Math.min(repW.length - 1, Math.floor(rp.t * 30))), s = repW[i]; if (!s) return;
  for (const e of en) { e.x = e.hx; e.y = e.hy; e.dead = false; e.on = false; e.warn = false; e.st = 0; if (e.t == 'q') e.y = e.hy - 5; }
  if (s.E) for (const r of s.E) { const e = en[r[0]]; if (e) { e.x = r[1]; e.y = r[2]; e.dead = !!r[3]; e.on = !!r[4]; e.warn = !!r[5]; e.st = r[6]; e.vx = r[7]; e.vy = r[8]; } }
  for (const k of crumbs) { k.s = 0; G[k.y][k.x] = 'c'; } if (s.C) for (const r of s.C) { const k = crumbs.find(q => q.x == r[0] && q.y == r[1]); if (k) { k.s = r[2]; if (r[2] == 2) G[k.y][k.x] = '.'; } }
  orbs.length = 0; if (s.O) for (const r of s.O) orbs.push({ x: r[0], y: r[1], vx: 0, vy: 0, rf: !!r[2] });
  hz.length = 0; if (s.H) for (const r of s.H) hz.push({ x: r[0], w: r[1], t: r[2] });
  if (boss) { if (s.B) { const b = s.B; boss.gone = 0; boss.x = b[0]; boss.y = b[1]; boss.tr = b[2]; boss.sc = b[3]; boss.inv = b[4]; boss.warn = !!b[5]; boss.dead = !!b[6]; boss.hp = b[7]; } else boss.gone = 1; }
  mh = s.M || null; mseed = s.S || null;
  if (i != repK) { if (s.K) for (const r of s.K) bnc[r[0] + ',' + r[1]] = performance.now(); repK = i; }
}
function drawSpike(c, x, y) { c.beginPath(); c.moveTo(x + .1, y + 1); c.lineTo(x + .5, y + .42); c.lineTo(x + .9, y + 1); c.closePath(); c.fillStyle = '#ff4f93'; c.fill(); c.strokeStyle = '#ffd0e6'; c.lineWidth = .04; c.stroke(); }
function buildCache() {
  if (!G) return; tcPPT = Math.max(16, Math.min(48, Math.ceil(T * DPR), Math.floor(15000 / W), Math.floor(15000 / H)));
  tcache = document.createElement('canvas'); tcache.width = W * tcPPT; tcache.height = H * tcPPT; const c = tcache.getContext('2d'); c.scale(tcPPT, tcPPT);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = G[y][x]; if (ch == '#') { if (!SKIN.wall(c, x, y, G, W, H)) drawWall(c, x, y); } else if (ch == '^') { if (x > 0 && G[y][x - 1] == '^') continue; let n = 1; while (x + n < W && G[y][x + n] == '^') n++; if (!SKIN.spikeRun(c, x, y, n)) for (let k = 0; k < n; k++) if (!SKIN.spike(c, x + k, y)) drawSpike(c, x + k, y); } }
}
let mseed = null; // thrown seed of the mini black hole
function openMH() { // Void spits a dark seed from his own body; it flies in an arc and opens the hole where it lands / hits something
  const p = P; mseed = { x: p.x + .4 + p.face * .45, y: p.y + .5, vx: p.face * 15, vy: -4.2, t: 0 }; mhCD = has('recharge') ? 4 : 6; squash(1.35, .72); burst(mseed.x, mseed.y, 16, '#c58cff', 7); shake = Math.max(shake, .1); sfx('time'); abil('h');
}
function openHole(x, y) { mh = { x, y, t: 1.8, a: 0, bit: 0 }; burst(x, y, 26, '#c58cff', 8); burst(x, y, 14, '#5ee7ff', 6); shake = Math.max(shake, .2); sfx('boom'); }
function updMH(dt) {
  if (mseed) {
    mseed.t += dt; mseed.vy += 9 * dt; const nx = mseed.x + mseed.vx * dt, ny = mseed.y + mseed.vy * dt; let hit = S(nx, ny) || mseed.t > .8 || Math.abs(nx - P.x) > 10;
    for (const e of en) if (!e.dead && Math.hypot(nx - e.x - .4, ny - e.y - .4) < .85) hit = true;
    for (const o of orbs) if (!o.rf && Math.hypot(nx - o.x, ny - o.y) < .6) hit = true;
    if (boss && !boss.dead && Math.hypot(nx - boss.x - .4, ny - boss.y - .4) < 1.4) hit = true;
    if (hit) { const x = mseed.x, y = mseed.y; mseed = null; openHole(x, y); } else { parts.push({ x: mseed.x, y: mseed.y, vx: (Math.random() - .5) * 2, vy: (Math.random() - .5) * 2, l: .35, c: Math.random() < .5 ? '#c58cff' : '#5ee7ff', s: .08 }); mseed.x = nx; mseed.y = ny; }
  }
  if (!mh) return; mh.a += dt; mh.t -= dt; const R = 3.2;
  for (let i = orbs.length - 1; i >= 0; i--) { const o = orbs[i]; if (o.rf) continue; const dx = mh.x - o.x, dy = mh.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < R) { const f = (R + 3 - d) * 1.5; o.x += dx / d * f * dt; o.y += dy / d * f * dt; } if (d < .8) { burst(o.x, o.y, 8, '#c58cff', 4); orbs.splice(i, 1); } }
  for (const e of en) { if (e.dead || e.t == 'q' || e.t == 'w') continue; const ex = e.x + .4, ey = e.y + .4, dx = mh.x - ex, dy = mh.y - ey, d = Math.hypot(dx, dy) || 1; if (d < R && e.t != 'k') { const nx = e.x + dx / d * 6 * dt, ny = e.y + dy / d * 6 * dt; if (!S(nx + .4, ey)) e.x = nx; if (e.t != 'e' && e.t != 'm' && !S(ex, ny + .4)) e.y = ny; } if (d < .9) { e.dead = true; e.dAt = lit.size; burst(ex, ey, 22, '#c58cff', 8); shake = Math.max(shake, .15); onKill(); } }
  if (boss && !boss.dead && !mh.bit && boss.inv <= 0 && Math.hypot(boss.x + .4 - mh.x, boss.y + .4 - mh.y) < 1.5) { mh.bit = 1; hurtBoss('hole'); }
  if (mh.t <= 0) { burst(mh.x, mh.y, 34, '#5ee7ff', 10); mh = null; }
}
function drawMH() {
  const low = typeof lowfx !== 'undefined' && lowfx;
  if (mseed) { ctx.save(); ctx.translate(mseed.x, mseed.y); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, .05, 0, 0, .7); g.addColorStop(0, 'rgba(197,140,255,.9)'); g.addColorStop(1, 'rgba(197,140,255,0)'); ctx.fillStyle = g; ctx.fillRect(-.7, -.7, 1.4, 1.4); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#03000a'; ctx.beginPath(); ctx.arc(0, 0, .2, 0, 6.283); ctx.fill(); ctx.rotate(time * 14); ctx.strokeStyle = '#e8d2ff'; ctx.lineWidth = .05; ctx.beginPath(); ctx.arc(0, 0, .27, 0, 4); ctx.stroke(); ctx.restore(); }
  if (!mh) return; const t = mh.a, s = Math.min(1, t / .22) * Math.min(1, mh.t / .3), R = 5.2;
  ctx.save(); ctx.translate(mh.x, mh.y); ctx.scale(.62, .62);
  if (!low) { const g = ctx.createRadialGradient(0, 0, .3, 0, 0, R); g.addColorStop(0, 'rgba(2,0,10,' + (.55 * s) + ')'); g.addColorStop(.5, 'rgba(70,20,150,' + (.22 * s) + ')'); g.addColorStop(1, 'rgba(70,20,150,0)'); ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2); }
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) { const ph = (t * 1.1 + k / 4) % 1, r = R * (1 - ph) * s; ctx.globalAlpha = Math.sin(ph * 3.1416) * .6; ctx.strokeStyle = k & 1 ? '#5ee7ff' : '#c58cff'; ctx.lineWidth = .06 * (1 - ph) + .02; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke(); }
  const N = low ? 12 : 34; for (let i = 0; i < N; i++) { const ph = (t * .75 + i / N) % 1, r = (R * .95 * Math.pow(1 - ph, 1.3) + .5) * s, an = i * 2.4 + ph * 7 + t * 1.5, sz = .1 * (1 - ph) + .03; ctx.globalAlpha = Math.min(1, ph * 6) * (1 - ph * .3); ctx.fillStyle = i % 3 == 0 ? '#5ee7ff' : i % 3 == 1 ? '#e8d2ff' : '#a66bff'; ctx.fillRect(Math.cos(an) * r - sz / 2, Math.sin(an) * r * .8 - sz / 2, sz, sz); }
  ctx.globalAlpha = 1; ctx.save(); ctx.rotate(t * 1.4); for (let k = 0; k < 3; k++) { ctx.strokeStyle = ['#e8d2ff', '#9b6bff', '#5ee7ff'][k]; ctx.globalAlpha = .8 - k * .15; ctx.lineWidth = .09 - k * .02; ctx.beginPath(); ctx.ellipse(0, 0, (1.25 + k * .22) * s, (.42 + k * .1) * s, 0, 0, 6.283); ctx.stroke(); } ctx.restore();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = '#02000a'; ctx.beginPath(); ctx.arc(0, 0, .62 * s, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = .045; ctx.beginPath(); ctx.arc(0, 0, .64 * s, 0, 6.283); ctx.stroke();
  if (t < .3) { const k = t / .3; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = .14 * (1 - k) + .02; ctx.beginPath(); ctx.arc(0, 0, k * 4.2, 0, 6.283); ctx.stroke(); }
  ctx.restore();
}
function doBlink() { // wormhole blink: teleport up to 5 tiles (through thin walls) to the farthest free spot
  const p = P, d = inp.sax ? Math.sign(inp.sax) : (kbAx() || p.face), ok = x => !S(x + .05, p.y + .05) && !S(x + p.w - .05, p.y + .05) && !S(x + .05, p.y + p.h - .05) && !S(x + p.w - .05, p.y + p.h - .05);
  for (let k = 5; k >= 1; k -= .25) {
    const nx = p.x + d * k;
    if (ok(nx)) { const ox = p.x + .4, cy = p.y + .8 - VCY; burst(ox, cy, 22, '#b79cff', 7); p.x = nx; teleFx(ox, p.x + .4, cy, p.y + p.h, pa.cur ? { an: pa.cur[0], af: pa.cur[1], face: p.face } : null); pa.tp0 = performance.now() / 1000; burst(p.x + .4, cy, 26, '#5ee7ff', 9); shake = Math.max(shake, .12); p.vy *= .5; p.face = d; inv = Math.max(inv, .2); blinkCD = has('recharge') ? .7 : 1.2; sfx('blink'); abil('b'); chat('blink', .3, 2.2, 10); return; }
  }
}
let flash = 0;
function bossFx(dt) { // boss death: cracking + chain bursts, then a big explosion, white flash and shake
  const b = boss, cx = b.x + .4, cy = b.y + .4; b.dy += dt; if (b.boom) return;
  if (Math.random() < dt * 16) { burst(cx + (Math.random() - .5) * 2.2, cy + (Math.random() - .5) * 2.2, 12, ['#ffd36b', '#ff4f6d', '#fff'][Math.random() * 3 | 0], 9); sfx('kill'); vib(15); }
  shake = Math.max(shake, .25 + b.dy * .15);
  if (b.dy > 2.2) { b.boom = 1; b.gone = 1; burst(cx, cy, 140, '#ffd36b', 18); burst(cx, cy, 70, '#ff4f6d', 14); burst(cx, cy, 40, '#fff', 20); shake = 1.4; flash = 1; winT = Math.max(winT, 1.8); sfx('boom'); try { vib([60, 30, 140]); say(pick(Q.bossboom), 2.6, 0, 1); } catch (er) { } }
}
const IDLE_SELF = ['أنا واقف بشكل شيك. الشيك مش بيتحرك.', 'بقالك فترة واقف... بتحسب الحركة الجاية ولا الواي فاي فصل؟', 'أنا ثقب أسود، وبصراحة أحلى واحد في المنطقة دي.', 'لو بتفكر، فكّر بصوت عالي. أنا بسمع.', 'إيدك نامت؟ حرّكها. أنا مش هعيّط.', 'أنا بعمل رياضة تأمل. إنت بتعمل إيه؟', 'شوف جمالي ده. ماتحرّكش، أنا بتصوّر.', 'حاسس إن أنا بقيت ديكور في المرحلة دي.', 'إنت لعبت كويس لحد دلوقتي. ماتبوّظهاش بالوقوفة دي.', 'أنا مش زهقان. أنا بس بتفرج على زهقك.', 'كل ما تقف أكتر، أنا بحلو أكتر. خليك.', 'ممكن نعمل اتفاق؟ إنت تتحرك وأنا أبطّل أتريق.'];
function hurtBoss(src, o) {
  if (boss && BM[boss.k] && !BM[boss.k].can(boss, src, o)) return; // boss 1: damage must be earned (gold orb, or a vulnerability window)
  const b = boss, cx = b.x + .4, cy = b.y + .4; b.hp--; b.inv = BM[b.k] ? 1.6 : .9; if (BM[b.k]) BM[b.k].onHit(b); burst(cx, cy, 30, '#ffd36b', 12); shake = .4; hitstop = .1;
  if (b.hp == 3 && !b.ck) { b.ck = 1; sfx('cp'); burst(cx, cy, 24, '#7dffb0', 8); say('نقطة حفظ: وصلت لنص صحة الزعيم. لو متّ هترجع من هنا.', 3.4, 1); }
  if (b.hp <= 0) { b.dead = true; b.dy = 0; b.boom = 0; hz.length = 0; orbs.length = 0; state = 'win'; winT = 4.6; shake = .6; hitstop = .25; unlock(b.k == 'A' ? 'boss3' : b.k == 'Y' ? 'boss2' : 'boss1'); say(pick(b.k == 'A' ? Q.bossdie3 : b.k == 'Y' ? Q.bossdie2 : Q.bossdie), 3.2, 0, 1); } else chat('boss', .3, 2.2, 8);
}
function passives() { // auto passives with their own cooldowns: pulse (repel/kill what comes close) + instinct (brief slow-mo near danger)
  const p = P, px = p.x + .4, py = p.y + .4, near = (x, y, r) => Math.hypot(x - px, y - py) < r;
  if (has('pulse') && pCD <= 0) {
    let hit = orbs.some(o => !o.rf && !o.bad && o.o && near(o.x, o.y, 2.2)) || en.some(e => !e.dead && e.t != 'q' && e.t != 'w' && near(e.x + .4, e.y + .4, 1.8));
    if (hit) { pCD = 9; for (const o of orbs) if (!o.rf && !o.bad && o.o && near(o.x, o.y, 3.2)) { reflectOrb(o); } for (const e of en) if (!e.dead && e.t != 'q' && e.t != 'w' && near(e.x + .4, e.y + .4, 2.6)) killEn(e); burst(px, py, 30, '#ff9ad5', 11); shake = .2; sfx('boom'); chat('reflect', .4, 2.4, 10); }
  }
  if (has('instinct') && iCD <= 0 && slowT <= 0 && timeT <= 0) {
    if (orbs.some(o => !o.rf && near(o.x, o.y, 1.7)) || en.some(e => !e.dead && near(e.x + .4, e.y + .4, e.t == 'q' || e.t == 'w' ? 2.4 : 1.5)) || (boss && near(boss.x + .4, boss.y + .4, 2.2))) { slowT = .6; iCD = 10; burst(px, py, 14, '#b7a6ff', 6); sfx('time'); }
  }
}
function killEn(e) { SKIN.fxAdd('pop', e.x + .4, e.y + .4); e.dead = true; e.dAt = lit.size; burst(e.x + .4, e.y + .4, 22, e.t == 'k' ? '#ff6b6b' : '#ffd36b', 9); shake = .22; hitstop = .06; canDash = true; dashCD = 0; tip('kill'); onKill(); }
function updEnemies(dt) {
  const p = P, px = p.x + .4, py = p.y + .4;
  if (boss && state == 'play') { // boss: hovers, fires orb fans (reflect them with dash), floor spikes in later phases
    const b = boss; b.tm += dt; b.inv -= dt; const ph = b.hp > 4 ? 1 : b.hp > 2 ? 2 : 3;
    if (b.ph0 == null) b.ph0 = ph; if (ph != b.ph0) { if (ph > b.ph0) { b.tr = 1; b.cd = Math.max(b.cd, 1.2); burst(b.x + .4, b.y + .4, 36, '#ff4f6d', 9); burst(b.x + .4, b.y + .4, 24, '#ffd36b', 12); shake = Math.max(shake, .4); sfx('boom'); } b.ph0 = ph; } // phase change: the boss is not a teleporter, so it powers up in place (slows, pulses, shockwave) and then comes back faster
    b.tr = Math.max(0, (b.tr || 0) - dt); if (b.tr > 0 && Math.random() < dt * 30) { const a = Math.random() * 6.283; parts.push({ x: b.x + .4 + Math.cos(a) * 2.2, y: b.y + .4 + Math.sin(a) * 2.2, vx: -Math.cos(a) * 5, vy: -Math.sin(a) * 5, l: .45, c: '#ff8aa6', s: .1 }); }
    if (b.k == 'A') { // the only boss with a real teleport: shrinks into a rift, reappears (scale-pop) in a new spot; harmless while it is vanishing/appearing
      const AX = [6, W / 2, W - 6], pos = () => { b.x = AX[b.ai] - .4 + Math.sin(b.tm * 2) * .6; b.y = 3 + Math.sin(b.tm * 1.3) * .5 - .4; }; b.tp -= dt; if (b.ts == null) { b.ts = 0; b.sc = 1; } pos();
      if (b.ts == 0 && b.tp <= 0 && !(b.tr > 0)) { b.ts = 1; b.tt = 0; afx.push({ k: 'fx_tp', x: b.x + .4, y: b.y + .4, d: 0, t0: performance.now() / 1000, dur: .5, s: 4 }); burst(b.x + .4, b.y + .4, 24, '#b79cff', 8); sfx('blink'); }
      else if (b.ts == 1) { b.tt += dt; b.sc = Math.max(0, 1 - b.tt / .2); if (b.tt >= .2) { const o = b.ai; while (b.ai == o) b.ai = Math.random() * 3 | 0; pos(); b.ts = 2; b.tt = 0; b.tp = [0, 3.4, 3, 2.6][ph]; b.cd = Math.min(b.cd, .9); afx.push({ k: 'fx_tp', x: b.x + .4, y: b.y + .4, d: 0, t0: performance.now() / 1000, dur: .5, s: 4 }); burst(b.x + .4, b.y + .4, 24, '#5ee7ff', 8); sfx('blink'); } }
      else if (b.ts == 2) { b.tt += dt; const u = Math.min(1, b.tt / .3); b.sc = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2); if (u >= 1) { b.ts = 0; b.sc = 1; } }
    }
    else { b.sp = (b.sp || 0) + dt * (.5 + ph * .15) * (b.tr > 0 ? .12 : 1); b.x = b.hx + Math.sin(b.sp) * 8 - .4; b.y = 3 + Math.sin(b.tm * 1.3) * .5 - .4 + (b.low || 0) * 2.8; }
    const cx = b.x + .4, cy = b.y + .4; b.cd -= dt; b.warn = b.cd < .5 || b.tr > 0;
    if (BM[b.k]) BM[b.k].update(b, dt, ph, px, py, cx, cy);
    else if (b.cd <= 0 && !(b.ts > 0)) {
      b.cd = [0, 2.6, 2.3, 2][ph]; const n = (b.k == 'A' ? [0, 3, 5, 7] : [0, 1, 3, 5])[ph], a = Math.atan2(py - cy, px - cx);
      if (b.k == 'Y') { const m = 6 + ph * 2, sp = 4.2 + ph * .6; for (let k = 0; k < m; k++) { const an = b.tm + k * 6.283 / m; orbs.push({ x: cx, y: cy, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, rf: false, o: b }); } }
      else for (let k = 0; k < n; k++) { const an = a + (k - (n - 1) / 2) * (b.k == 'A' ? .27 : .35); orbs.push({ x: cx, y: cy, vx: Math.cos(an) * 6.2, vy: Math.sin(an) * 6.2, rf: false, o: b }); }
      if (ph > 1) hz.push({ x: Math.max(1, Math.min(W - 4 - ph, px - 2.5)), w: 3 + ph, t: 1.7 });
    }
    if (b.inv <= 0 && (b.sc == null || b.sc > .6) && Math.hypot(px - cx, py - cy) < 1.2) { if (dashT > 0) hurtBoss('dash'); else die(); }
  }
  for (let i = hz.length - 1; i >= 0; i--) { const h = hz[i]; h.t -= dt; if (h.t < .8 && h.t > 0 && state == 'play' && p.y + p.h > 9.55 && p.x + p.w > h.x && p.x < h.x + h.w) die(); if (h.t <= -.2) hz.splice(i, 1); }
  for (const e of en) {
    if (e.dead) continue; let ex = e.x + .4, ey = e.y + .4;
    if (e.t == 'j' || e.t == 'J') { e.tm += dt; const c = (e.tm + e.o) % 3; e.on = c > 1.4; e.warn = c > 1 && !e.on; const hit = e.t == 'J' ? (px > e.x - .1 && px < e.x - .1 + e.w && Math.abs(py - (e.y + .3)) < .5) : (Math.abs(px - ex) < .52 && py > e.y - .1 && py < e.y + e.h + .1); if (e.on && state == 'play' && dashT <= 0 && hit) die(); continue; } // laser: 1.4s off (last .4s flickers), 1.6s on. A dash passes through it
    if (Math.abs(ex - px) < 11 && Math.abs(ey - py) < 8) tip(e.t == 'q' ? 'saw' : 'enemy');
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
    } else if (e.t == 'q') { e.ph += dt * 4; e.y = e.hy - 5 * (1 - Math.cos(e.ph)) / 2; // vertical saw: all in phase, fast; slow time opens a long safe window
    } else { // comet: bob -> red warning line -> dive -> return
      e.tm += dt;
      if (e.st == 0) { e.x = e.hx; e.y = e.hy + Math.sin(e.tm * 3) * .25; e.cd -= dt; if (e.cd <= 0 && Math.abs(ex - px) < 9 && Math.abs(ey - py) < 6) { e.st = 1; e.tm = 0; } }
      else if (e.st == 1) { const dx = px - ex, dy = py - ey, d = Math.hypot(dx, dy) || 1; e.vx = dx / d; e.vy = dy / d; if (e.tm > .7) { e.st = 2; e.tm = 0; } }
      else if (e.st == 2) { e.x += e.vx * 15 * dt; e.y += e.vy * 15 * dt; if (e.tm > .7 || S(e.x + .4, e.y + .4)) { e.st = 3; e.tm = 0; } }
      else { const dx = e.hx - e.x, dy = e.hy - e.y, d = Math.hypot(dx, dy); if (d < .2) { e.st = 0; e.cd = 1.6; } else { e.x += dx / d * 5 * dt; e.y += dy / d * 5 * dt; } }
    }
    ex = e.x + .4; ey = e.y + .4;
    if (state == 'play' && Math.hypot(ex - px, ey - py) < (e.t == 'w' || e.t == 'q' ? 1.35 : .62)) { if (dashT > 0 && e.t != 'w' && e.t != 'q') killEn(e); else die(); }
  }
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i]; o.x += o.vx * dt; o.y += o.vy * dt; let rm = S(o.x, o.y) || Math.abs(o.x - px) > 30;
    if (o.rf) { const T = o.o && !o.o.dead ? o.o : (boss && !boss.dead ? boss : null); if (T) { const dx = T.x + .4 - o.x, dy = T.y + .4 - o.y, d = Math.hypot(dx, dy) || 1; o.vx = dx / d * 16; o.vy = dy / d * 16; } else { const d = Math.hypot(o.vx, o.vy) || 1; o.vx = o.vx / d * 16; o.vy = o.vy / d * 16; } }
    if (boss && o.rf && boss.inv <= 0 && Math.hypot(o.x - boss.x - .4, o.y - boss.y - .4) < 1.3) { hurtBoss('orb', o); rm = true; }
    if (!rm && !o.rf && state == 'play') { // swept test (the orb can never tunnel through Void between frames), centred on the visible body
      const bx = px, by = py - .12, sx = o.x - o.vx * dt, sy = o.y - o.vy * dt, vx = o.x - sx, vy = o.y - sy, L2 = vx * vx + vy * vy || 1e-6, tt = Math.max(0, Math.min(1, ((bx - sx) * vx + (by - sy) * vy) / L2)), dd = Math.hypot(sx + vx * tt - bx, sy + vy * tt - by);
      if (dd < (dashT > 0 ? 1.15 : .7)) {
        if (o.bad) { if (dashT > 0) { burst(o.x, o.y, 10, '#ff5a5a', 6); rm = true; } else { die(); rm = true; } } else if (dashT > 0) reflectOrb(o); else { die(); rm = true; }
      }
    }
    if (!rm && o.rf) for (const e of en) if (!e.dead && e.t != 'q' && e.t != 'w' && Math.hypot(o.x - e.x - .4, o.y - e.y - .4) < .7) { killEn(e); rm = true; break; }
    if (o.rf && !lowfx) { (o.tr = o.tr || []).push(o.x, o.y); if (o.tr.length > 20) o.tr.splice(0, 2); }
    if (rm) { if (o.rf) { burst(o.x, o.y, 14, '#5ee7ff', 7); ringFx(o.x, o.y, '#5ee7ff', .3, 1.2, .35); } orbs.splice(i, 1); }
  }
}
const rings = []; let rfT = -9;
function ringFx(x, y, col, r0, r1, dur) { rings.push({ x, y, col, r0, r1, dur, t0: performance.now() / 1000 }); }
function reflectOrb(o) { // the big 'I smacked it back' moment: freeze, flash, shockwave ring, sparks, screen punch, orb rockets back with a comet tail
  o.rf = true; const T = o.o && !o.o.dead ? o.o : boss && !boss.dead ? boss : null, dx = T ? T.x + .4 - o.x : -o.vx, dy = T ? T.y + .4 - o.y : -o.vy, d = Math.hypot(dx, dy) || 1; o.vx = dx / d * 16; o.vy = dy / d * 16; o.rt = performance.now(); o.tr = [];
  hitstop = Math.max(hitstop, .13); shake = Math.max(shake, .38); vib([30, 20, 40]); rfT = performance.now();
  burst(o.x, o.y, 34, '#ffffff', 12); burst(o.x, o.y, 24, '#5ee7ff', 10); burst(o.x, o.y, 16, '#ffd36b', 8); ringFx(o.x, o.y, '#ffffff', .2, 2.4, .32); ringFx(o.x, o.y, '#5ee7ff', .1, 3.4, .5); ringFx(o.x, o.y, '#ff9ad5', .1, 1.6, .24);
  canDash = true; dashCD = 0; tip('reflect'); unlock('refl'); sfx('kill'); sfx('boom'); chat('reflect', .4, 2.4, 10);
}
function drawEnemies() {
  drawMH();
  if (echo) { // approved echo animation: the clone steps out of a spacetime rift, smirks while talking, then steps back in (rift closes)
    const e = echo, t = e.t, f = e.lt != null ? 10 + Math.min(5, Math.floor((t - e.lt) / 1.1 * 6)) : t < .6 ? Math.floor(t / .6 * 3) : 3 + Math.floor(t * 8) % 7;
    ctx.save(); ctx.translate(e.rx, e.fy); ctx.scale(e.sd == -1 ? 1 : -1, 1); aDraw(ctx, 'echo', f, -.62, -VCY - VS * .5229, VS, VS); ctx.restore();
  }
  if (shieldT > 0 && state != 'dead') drawShield(P.x + .4, P.y + .8 - VCY, time);
  if (boss && !boss.gone) {
    ctx.save(); const tr = boss.tr || 0, jt = boss.dead ? .3 : tr > 0 ? .14 : 0; ctx.translate(boss.x + .4 + (Math.random() - .5) * jt, boss.y + .4 + (Math.random() - .5) * jt);
    if (tr > 0) { const k = 1 - tr; ctx.strokeStyle = 'rgba(255,120,150,' + (tr * .8) + ')'; ctx.lineWidth = .12 * tr + .02; ctx.beginPath(); ctx.arc(0, 0, 1.2 + k * 4.5, 0, 6.283); ctx.stroke(); ctx.strokeStyle = 'rgba(255,214,107,' + (tr * .6) + ')'; ctx.beginPath(); ctx.arc(0, 0, 1.2 + k * 2.6, 0, 6.283); ctx.stroke(); }
    const bsc = (boss.sc == null ? 1 : boss.sc) * (1 + Math.sin((1 - tr) * 3.1416) * .25 * (tr > 0 ? 1 : 0)); ctx.scale(bsc, bsc); ctx.globalAlpha = boss.inv > 0 && Math.sin(time * 40) > 0 ? .35 : 1;
    if (!SKIN.boss(ctx, boss, time)) {
    ctx.fillStyle = boss.k == 'Y' ? '#252a55' : boss.k == 'A' ? '#0f2e4a' : '#1a0b33'; ctx.beginPath(); ctx.arc(0, 0, 1.1, 0, 6.283); ctx.fill();
    if (boss.k == 'Y') { ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = .08; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(time * 3) * .9, Math.sin(time * 3) * .9); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(time * .5) * .6, Math.sin(time * .5) * .6); ctx.stroke(); } if (boss.k == 'A') { ctx.strokeStyle = '#5ee7ff'; ctx.lineWidth = .08; ctx.setLineDash([.2, .15]); ctx.beginPath(); ctx.arc(0, 0, .85, time * 2, time * 2 + 5); ctx.stroke(); ctx.setLineDash([]); } ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = .1; ctx.stroke();
    ctx.fillStyle = '#ffd36b'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * .3 - .12, -1.05); ctx.lineTo(k * .3, -1.5 + Math.abs(k) * .12); ctx.lineTo(k * .3 + .12, -1.05); ctx.fill(); }
    ctx.fillStyle = boss.warn ? '#fff' : '#ff4f6d'; for (const ex of [-.35, .35]) { ctx.beginPath(); ctx.arc(ex, -.1, boss.warn ? .3 : .22, 0, 6.283); ctx.fill(); } }
    ctx.restore();
  }
  for (const e of en) {
    if (e.dead) continue; if (e.t == 'J') { const x0 = e.x - .1, x1 = x0 + e.w, cy = e.y + .3; ctx.fillStyle = '#7a5cff'; ctx.fillRect(x0 - .05, cy - .22, .2, .44); ctx.fillRect(x1 - .15, cy - .22, .2, .44); ctx.fillStyle = e.on ? '#ff4f6d' : '#b6a0ff'; ctx.fillRect(x0 + .1, cy - .1, .1, .2); ctx.fillRect(x1 - .2, cy - .1, .1, .2);
      if (e.on) { ctx.fillStyle = 'rgba(255,79,109,.28)'; ctx.fillRect(x0 + .2, cy - .24, e.w - .4, .48); ctx.fillStyle = '#ffe0e8'; ctx.fillRect(x0 + .2, cy - .07 + Math.sin(time * 60) * .02, e.w - .4, .14); } else if (e.warn && Math.sin(time * 38) > 0) { ctx.fillStyle = 'rgba(255,120,150,.55)'; ctx.fillRect(x0 + .2, cy - .03, e.w - .4, .06); } else { ctx.fillStyle = 'rgba(160,140,255,.22)'; ctx.fillRect(x0 + .2, cy - .02, e.w - .4, .04); } continue; }
    if (e.t == 'j') { const bx = e.x + .4, y0 = e.y, y1 = e.y + e.h; ctx.fillStyle = '#7a5cff'; ctx.fillRect(bx - .22, y0 - .12, .44, .2); ctx.fillRect(bx - .22, y1 - .08, .44, .2); ctx.fillStyle = e.on ? '#ff4f6d' : '#b6a0ff'; ctx.fillRect(bx - .1, y0 - .05, .2, .1); ctx.fillRect(bx - .1, y1 - .05, .2, .1);
      if (e.on) { ctx.fillStyle = 'rgba(255,79,109,.28)'; ctx.fillRect(bx - .24, y0, .48, e.h); ctx.fillStyle = '#ffe0e8'; ctx.fillRect(bx - .07 + Math.sin(time * 60) * .02, y0, .14, e.h); } else if (e.warn && Math.sin(time * 38) > 0) { ctx.fillStyle = 'rgba(255,120,150,.55)'; ctx.fillRect(bx - .03, y0, .06, e.h); } else { ctx.fillStyle = 'rgba(160,140,255,.22)'; ctx.fillRect(bx - .02, y0, .04, e.h); } continue; }
    if (e.t == 'q') { ctx.strokeStyle = 'rgba(176,124,255,.35)'; ctx.lineWidth = .08; ctx.beginPath(); ctx.moveTo(e.x + .4, e.hy - 5 + .4); ctx.lineTo(e.x + .4, e.hy + .4); ctx.stroke(); } ctx.save(); ctx.translate(e.x + .4, e.y + .4);
    if (e.t == 'e') { ctx.rotate(time * 2); ctx.fillStyle = '#ffd36b'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? .22 : .46, a = k * .6283; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#7a3b00'; ctx.beginPath(); ctx.arc(0, 0, .12, 0, 6.283); ctx.fill(); }
    else if (e.t == 'k') { ctx.fillStyle = '#2b1a4d'; ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = .05; ctx.beginPath(); ctx.roundRect(-.4, -.4, .8, .8, .15); ctx.fill(); ctx.stroke(); ctx.fillStyle = e.st ? '#fff' : '#ff6b6b'; ctx.beginPath(); ctx.arc(0, -.05, e.st ? .22 : .14, 0, 6.283); ctx.fill(); }
    else if ((e.t == 'w' || e.t == 'q') && SKIN.saw(ctx, e, time)) { }
    else if (e.t == 'w' || e.t == 'q') { ctx.rotate(time * 8); ctx.fillStyle = '#d9d2ff'; ctx.beginPath(); for (let k = 0; k < 24; k++) { const r = k % 2 ? .85 : 1.15, a = k * .2618; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#6b3fd6'; ctx.beginPath(); ctx.arc(0, 0, .35, 0, 6.283); ctx.fill(); }
    else if (e.t == 'm' && SKIN.comet(ctx, e, time)) { }
    else {
      if (e.st == 1) { ctx.strokeStyle = 'rgba(255,90,90,.7)'; ctx.lineWidth = .05; ctx.setLineDash([.15, .12]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(e.vx * 9, e.vy * 9); ctx.stroke(); ctx.setLineDash([]); }
      if (e.st == 2) { ctx.fillStyle = 'rgba(255,150,80,.35)'; ctx.beginPath(); ctx.moveTo(-e.vy * .35, e.vx * .35); ctx.lineTo(-e.vx * 1.6, -e.vy * 1.6); ctx.lineTo(e.vy * .35, -e.vx * .35); ctx.fill(); }
      ctx.fillStyle = '#ff9a4d'; ctx.beginPath(); ctx.arc(0, 0, .38, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }
  for (const o of orbs) {
    if (o.rf && o.tr) for (let k = 0; k < o.tr.length; k += 2) { const u = k / o.tr.length; ctx.globalAlpha = u * .55; ctx.fillStyle = '#5ee7ff'; ctx.beginPath(); ctx.arc(o.tr[k], o.tr[k + 1], .05 + u * .22, 0, 6.283); ctx.fill(); } ctx.globalAlpha = 1;
    const pu = 1 + Math.sin(performance.now() / 70 + o.x) * .1, c1 = o.rf ? '94,231,255' : o.gold ? '255,211,107' : o.bad ? '255,60,90' : '255,90,90';
    ctx.fillStyle = `rgba(${c1},.18)`; ctx.beginPath(); ctx.arc(o.x, o.y, (o.rf ? .62 : o.gold ? .75 : .5) * pu, 0, 6.283); ctx.fill(); ctx.fillStyle = `rgba(${c1},.38)`; ctx.beginPath(); ctx.arc(o.x, o.y, .36 * pu, 0, 6.283); ctx.fill();
    ctx.fillStyle = o.rf ? '#5ee7ff' : o.gold ? '#ffd36b' : '#ff5a5a'; ctx.beginPath(); ctx.arc(o.x, o.y, .22, 0, 6.283); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(o.x, o.y, .1, 0, 6.283); ctx.fill();
  }
  { const nw = performance.now() / 1000; for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i], a = (nw - r.t0) / r.dur; if (a >= 1) { rings.splice(i, 1); continue; } const rad = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - a, 3)); ctx.save(); ctx.globalAlpha = 1 - a; ctx.strokeStyle = r.col; ctx.lineWidth = .16 * (1 - a) + .02; ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, 6.283); ctx.stroke(); ctx.lineWidth = .05; ctx.beginPath(); for (let k = 0; k < 12; k++) { const an = k * .5236 + r.t0; ctx.moveTo(r.x + Math.cos(an) * rad * .7, r.y + Math.sin(an) * rad * .7); ctx.lineTo(r.x + Math.cos(an) * (rad + .5 * (1 - a)), r.y + Math.sin(an) * (rad + .5 * (1 - a))); } ctx.stroke(); ctx.restore(); } }
  for (const h of hz) { if (SKIN.hz(ctx, h)) continue; if (h.t > .8) { ctx.fillStyle = 'rgba(255,70,100,.3)'; ctx.fillRect(h.x, 9.6, h.w, .4); } else { ctx.fillStyle = '#ff4f93'; for (let i = 0; i < h.w; i++) { ctx.beginPath(); ctx.moveTo(h.x + i + .1, 10); ctx.lineTo(h.x + i + .5, 9.45); ctx.lineTo(h.x + i + .9, 10); ctx.fill(); } } }
}

// ---------- Loop / PWA ----------
let errN = 0, last = 0, acc = 0, fa = 0, fc = 0;
function frame(t) {
  if (last) { const d = t - last; if (d < 250) { fa += d; if (++fc >= 90) { const av = fa / fc; fa = fc = 0; if (opts.perf == 0 && av > 24) { if (dprCap > 1) { dprCap = Math.max(1, dprCap - .25); resize(); } else lowfx = true; } } } } // auto quality: lower resolution, then effects, if FPS drops
  acc += Math.min((t - last) / 1000, .1); last = t; while (acc >= 1 / 60) { if (started) { try { update(1 / 60); } catch (er) { console.error(er); if (state == 'win' && !(boss && boss.dead && ++errN < 90)) winT = 0; } } acc -= 1 / 60; } try { voicePump(); } catch (er) { } try { render(); } catch (er) { console.error(er); } requestAnimationFrame(frame); }
auditLevels(); load(0); ready = true; scr = 'menu'; started = false; requestAnimationFrame(frame);
if ('serviceWorker' in navigator) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => { }); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && scr != 'game') location.reload(); }); }

function drawParts() { // particles are energy streaks + sparkles (Void is a black hole - no square pixels)
  if (!parts.length) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const q of parts) {
    const a = Math.max(0, Math.min(1, q.l * 1.6)); if (a <= 0) continue; const c = q.c || '#c9b6ff', s = q.s || .1, sp = Math.hypot(q.vx || 0, q.vy || 0);
    ctx.globalAlpha = a; ctx.fillStyle = c; ctx.strokeStyle = c;
    if (sp > 1.2) { ctx.lineWidth = s * .55; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * .05, q.y - q.vy * .05); ctx.stroke(); }
    if (s > .09 && !lowfx) glint(ctx, q.x, q.y, s * .8); else { ctx.beginPath(); ctx.arc(q.x, q.y, s * .55, 0, 6.283); ctx.fill(); }
  }
  ctx.restore();
}
