'use strict';
/* VOID - UI layer (loaded after extras.js, before game.js).
   Everything is drawn on the canvas with ONE button kit: a button fires when the finger is LIFTED on the same button it was pressed on,
   and every screen change locks input for ~0.3s -> no more "back" tapping the button that appears under the finger.
   Back: on-screen back buttons, horizontal swipe on any menu, Esc, and the phone's own back gesture (History API). In a level back = pause. */
const PAL = { fg: '#e9ddff', dim: '#b9a5e8', acc: '#b07cff', cy: '#5ee7ff', gold: '#ffd36b', pink: '#ff6b8f' };
const BOSS = [5, 9, 15], TOWERS = [1, 7, 11], WORLDS = [['المجلس', 0, 5], ['الزمن', 6, 9], ['الأبعاد', 10, 15]];
const UI = { items: [], down: null, lock: 0, sx: 0, sy: 0, st: 0, scrT: 0 };
let rp = null, res = null, sel = -1, setFrom = 'menu', afterEnd = null, hdrTaps = 0, resumeT = 0;

// ---------- navigation ----------
let histD = 0, histExp = 0;
function histSync() { try { if (scr != 'menu' && !histD) { history.pushState({ v: 1 }, ''); histD = 1; } else if (scr == 'menu' && histD) { histD = 0; histExp++; history.back(); } } catch (e) { } }
function setScr(s) { scr = s; UI.items = []; UI.down = null; UI.lock = performance.now() + 280; UI.scrT = performance.now(); if (ready) histSync(); }
function backAction() {
  if (scr == 'game') { if (comicOn()) { comic = null; return true; } openSettings('game'); return true; } // back during a level = pause, never quit
  if (scr == 'settings') { if (setFrom == 'game') resumeGame(); else showMenu(); return true; }
  if (scr == 'map' || scr == 'ach' || scr == 'slots') { showMenu(); return true; }
  if (scr == 'loadout') { setScr('map'); return true; }
  if (scr == 'result') { setScr('map'); return true; }
  if (scr == 'ending') { comicDone(); return true; }
  if (scr == 'replay') { toResult(); return true; }
  return false;
}
addEventListener('popstate', () => { if (histExp > 0) { histExp--; return; } histD = 0; backAction(); histSync(); });
function showMenu() { stopVoice(); started = false; setScr('menu'); }
function openSettings(from) { setFrom = from; started = false; stick = null; inp.sax = 0; inp.jump = false; jumpIds.clear(); setScr('settings'); }
function resumeGame() { setScr('game'); started = true; resumeT = .9; }
function openAch() { started = false; setScr('ach'); }
function openSlots() { started = false; setScr('slots'); }
function toResult() { setScr('result'); res.t0 = performance.now() / 1000; }

// ---------- input for canvas screens ----------
function uiHit(x, y) { for (let i = UI.items.length - 1; i >= 0; i--) { const b = UI.items[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; } return null; }
function uiDown(x, y) { UI.sx = x; UI.sy = y; UI.st = performance.now(); mp.x = x; mp.y = y; mp.t = UI.st / 1000; UI.down = UI.st < UI.lock ? null : uiHit(x, y); }
function uiUp(x, y, cancel) {
  const now = performance.now(), dx = x - UI.sx, dy = y - UI.sy, dn = UI.down; UI.down = null; if (cancel) return;
  if (Math.abs(dx) > Math.max(70, CW * .1) && Math.abs(dx) > Math.abs(dy) * 1.6 && now - UI.st < 900) { backAction(); return; } // horizontal swipe = back
  if (now < UI.lock) return;
  if (scr == 'replay') return toResult();
  if (scr == 'ending') return comicTap(x, y);
  const b = uiHit(x, y);
  if (dn && b && b.key == dn.key) { vib(8); b.fn(); } else if (!dn && !b && scr == 'menu') menuTap(x, y);
}
addEventListener('keydown', e => { if (e.code == 'Escape') backAction(); });

// ---------- drawing helpers ----------
const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
function txt(s, x, y, size, col = PAL.fg, align = 'center', bold = true, dir = 'rtl') { ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.direction = dir; ctx.fillStyle = col; ctx.fillText(s, x, y); }
function fitTxt(s, x, y, w, size, col, align, bold) { ctx.font = `${bold === false ? '' : 'bold '}${size}px system-ui`; while (size > 10 && ctx.measureText(s).width > w) { size--; ctx.font = `${bold === false ? '' : 'bold '}${size}px system-ui`; } txt(s, x, y, size, col, align, bold); }
function panel(x, y, w, h, r = 16, a = .7) { rr(x, y, w, h, r); ctx.fillStyle = `rgba(24,12,58,${a})`; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(176,124,255,.4)'; ctx.stroke(); }
function pill(x, y, w, h) { rr(x, y, w, h, h / 2); ctx.fillStyle = 'rgba(16,8,40,.62)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(176,124,255,.35)'; ctx.stroke(); }
function uiBtn(x, y, w, h, label, fn, o = {}) {
  const key = label + '|' + (x | 0) + ',' + (y | 0); UI.items.push({ x, y, w, h, fn, key });
  const dn = UI.down && UI.down.key == key, col = o.danger ? PAL.pink : o.primary ? PAL.cy : PAL.acc, r = Math.min(18, h * .3);
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); if (dn) ctx.scale(.96, .96);
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  if (o.primary) { g.addColorStop(0, '#7b4dff'); g.addColorStop(1, '#4421b5'); } else if (o.danger) { g.addColorStop(0, 'rgba(120,30,70,.85)'); g.addColorStop(1, 'rgba(70,16,45,.9)'); } else { g.addColorStop(0, 'rgba(66,38,140,.82)'); g.addColorStop(1, 'rgba(34,18,84,.9)'); }
  if (o.primary && !lowfx) { rr(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, r + 3); ctx.strokeStyle = 'rgba(94,231,255,.18)'; ctx.lineWidth = 5; ctx.stroke(); }
  rr(-w / 2, -h / 2, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = o.primary ? 2.4 : 1.6; ctx.strokeStyle = dn ? '#fff' : col; ctx.stroke();
  if (dn) { rr(-w / 2, -h / 2, w, h, r); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill(); }
  if (label) fitTxt(label, 0, 1, w - 16, Math.min(22, h * .42), '#fff', 'center');
  ctx.restore();
}

// ---------- cosmic backdrop (menus, map, settings...) ----------
const cosS = Array.from({ length: 130 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), p: Math.random() * 6.28 })); let cosG = null, cosKey = '', shoot = { on: 0, t: 0, t0: 0, x: 0, y: 0 };
const NEB = [[.2, .3, .6, 'rgba(120,64,255,.26)', .13, .09], [.82, .72, .55, 'rgba(40,170,255,.15)', .1, .12], [.55, .08, .45, 'rgba(255,80,170,.10)', .08, .1]];
function drawCosmos(now) {
  const key = CW + 'x' + CH; if (key != cosKey) { cosKey = key; cosG = ctx.createLinearGradient(0, 0, 0, CH); cosG.addColorStop(0, '#060214'); cosG.addColorStop(.55, '#120833'); cosG.addColorStop(1, '#0a0420'); }
  ctx.fillStyle = cosG; ctx.fillRect(0, 0, CW, CH);
  if (!lowfx) NEB.forEach(([bx, by, r, col, sx, sy], i) => { const x = CW * (bx + Math.sin(now * sx + i) * .06), y = CH * (by + Math.cos(now * sy + i * 2) * .08), R = Math.max(CW, CH) * r, g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); });
  const n = lowfx ? 60 : cosS.length; ctx.fillStyle = '#d6caff';
  for (let i = 0; i < n; i++) { const s = cosS[i], x = (s.x * CW + now * (3 + s.z * 12)) % CW, sz = .7 + s.z * 1.7; ctx.globalAlpha = .2 + .6 * s.z * (.55 + .45 * Math.sin(now * (1 + s.z * 2) + s.p)); ctx.fillRect(x, s.y * CH, sz, sz); }
  ctx.globalAlpha = 1;
  if (!lowfx) { if (!shoot.on && now > shoot.t) shoot = { on: 1, t: 0, t0: now, x: Math.random() * CW * .6, y: Math.random() * CH * .4 }; if (shoot.on) { const k = (now - shoot.t0) / .9; if (k > 1) { shoot.on = 0; shoot.t = now + 5 + Math.random() * 5; } else { const x = shoot.x + k * CW * .3, y = shoot.y + k * CH * .25, g = ctx.createLinearGradient(x, y, x - 70, y - 46); g.addColorStop(0, `rgba(220,210,255,${1 - k})`); g.addColorStop(1, 'rgba(220,210,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 70, y - 46); ctx.stroke(); } } }
}
function screenVeil() { const k = Math.min(1, (performance.now() - UI.scrT) / 300); if (k < 1) { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = `rgba(10,6,24,${(1 - k) * (1 - k)})`; ctx.fillRect(0, 0, CW, CH); } }
function renderScreen() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.direction = 'rtl'; ctx.globalAlpha = 1; drawCosmos(performance.now() / 1000); UI.items = [];
  const f = { menu: menuRender, map: mapRender, settings: settingsRender, ach: achRender, slots: slotsRender, result: resultRender, ending: comicRender, loadout: loadoutRender }[scr]; if (f) f();
  screenVeil(); drawToast();
}

// ---------- main menu ----------
const mp = { x: 0, y: 0, t: -99 }; let pokes = 0, menuBub = null, spin = 0, sq = 0, nextQ = 0;
const MQ = ['أنا ثقب أسود، مش زرار.', 'بتلمس كائن بيبلع مجرات. شجاع.', 'إيدك لسه موجودة؟ حظك حلو.', 'كفاية. بتدغدغ أفق الحدث.', 'الإصبع ده تأمين على الحياة؟'];
const MI = ['أنا هنا. اتفضل. اهتم.', 'بقالي ساعة مستني حد يدوس «ابدأ».', 'الاستعراض الكوني بيبدأ بحضرتك.'];
addEventListener('pointermove', e => { mp.x = e.clientX; mp.y = e.clientY; mp.t = performance.now() / 1000; });
const menuGeo = () => ({ cx: CW * .27, cy: CH * .57, R: Math.min(CW * .19, CH * .27) });
function menuTap(x, y) {
  const { cx, cy, R } = menuGeo(); if (Math.hypot(x - cx, y - cy) > R * 1.15) return;
  pokes++; sq = 1; stats.pokes++; if (stats.pokes >= 10) unlock('poke'); const now = performance.now() / 1000;
  if (pokes % 5 == 0) { spin = 1; menuBub = { t: 'طعم الإصبع... مقبول.', u: now + 2.8 }; } else menuBub = { t: pick(MQ), u: now + 2.3 };
}
function startPlay() { setScr('map'); try { const d = document.documentElement; if (d.requestFullscreen) d.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => { }); } catch (e) { } }
function menuRender() {
  const now = performance.now() / 1000, { cx, cy, R } = menuGeo(); let lx, ly;
  if (now - mp.t < 3) { lx = Math.max(-1, Math.min(1, (mp.x - cx) / (CW * .4))); ly = Math.max(-1, Math.min(1, (mp.y - cy) / (CH * .4))); } else { lx = Math.sin(now * .6); ly = Math.cos(now * .4) * .4; }
  sq = Math.max(0, sq - .035); spin = Math.max(0, spin - .022);
  if (!menuBub && now > nextQ) { menuBub = { t: pick(MI), u: now + 2.6 }; nextQ = now + 22; } if (menuBub && now > menuBub.u) menuBub = null;
  // title
  const ts = Math.min(CH * .15, 62), sp = ts * .32; ctx.font = `bold ${ts}px system-ui`; ctx.direction = 'ltr'; const ch = [...'VOID'], ws = ch.map(c => ctx.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0) + sp * 3; let tx = CW / 2 - tw / 2;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.shadowColor = '#8a4dff'; ctx.shadowBlur = lowfx ? 0 : 26; ctx.fillStyle = '#f1e8ff'; ch.forEach((c, i) => { ctx.fillText(c, tx, CH * .13); tx += ws[i] + sp; }); ctx.shadowBlur = 0; ctx.direction = 'rtl';
  // Void
  const glow = ctx.createRadialGradient(cx, cy, R * .3, cx, cy, R * 1.7); glow.addColorStop(0, 'rgba(120,70,255,.5)'); glow.addColorStop(1, 'rgba(120,70,255,0)'); ctx.fillStyle = glow; ctx.fillRect(cx - R * 1.8, cy - R * 1.8, R * 3.6, R * 3.6);
  const s = sq * Math.cos((1 - sq) * 14), blink = (now % 3.7) < .12 ? .82 : 1;
  ctx.save(); ctx.translate(cx + lx * R * .12, cy + ly * R * .08 + Math.sin(now * 2) * R * .04); ctx.rotate(lx * .1 + (1 - spin) * 6.283); ctx.scale(1 + s * .3, (1 - s * .3) * blink);
  if (sprite.complete && sprite.naturalWidth) { const w = R * 2, h = w * sprite.naturalHeight / sprite.naturalWidth; ctx.drawImage(sprite, -w / 2, -h / 2, w, h); } ctx.restore();
  if (menuBub) { ctx.globalAlpha = Math.min(1, (menuBub.u - now) * 3); drawBubble(menuBub.t, cx, cy - R * 1.05); ctx.globalAlpha = 1; }
  // buttons (right column)
  const w = Math.min(CW * .4, 340), x = CW * .73 - w / 2, ph = CH * .19, gap = 8, sw = (w - gap * 2) / 3, sh = CH * .12;
  uiBtn(x, CH * .3, w, ph, '', startPlay, { primary: 1 }); txt('▶  ابدأ', x + w / 2, CH * .3 + ph * .38, ph * .36, '#fff'); fitTxt('ملف: ' + slot, x + w / 2, CH * .3 + ph * .75, w - 30, ph * .2, '#cfe9ff', 'center', false);
  uiBtn(x, CH * .54, sw, sh, '🏆 الإنجازات', openAch); uiBtn(x + sw + gap, CH * .54, sw, sh, '💾 الملفات', openSlots); uiBtn(x + (sw + gap) * 2, CH * .54, sw, sh, '⚙️ الإعدادات', () => openSettings('menu'));
  let stars = 0; for (const k in prog) stars += prog[k].s || 0;
  txt(`★ ${stars}   •   ☠ ${deaths}`, x + w / 2, CH * .72, Math.max(13, CH * .04), PAL.gold, 'center', true, 'ltr');
  txt('اسحب على الشمال للحركة • اضغط على اليمين للقفز', x + w / 2, CH * .8, Math.max(11, CH * .033), PAL.dim, 'center', false);
}

// ---------- level map ----------
function mapRender() {
  const now = performance.now() / 1000, n = LEVELS.length, pad = CW * .06, step = (CW - pad * 2) / (n - 1), r = Math.min(CH * .062, step * .38), amp = CH * .1, cy0 = CH * .34, hh = CH * .1;
  if (sel < 0 || sel > maxLv) sel = Math.min(maxLv, n - 1);
  UI.items.push({ x: CW * .3, y: 0, w: CW * .4, h: CH * .13, key: 'hdr', fn: () => { if (++hdrTaps >= 5) { hdrTaps = 0; maxLv = n - 1; save(); toastQ.push(['n', 'كل المراحل اتفتحت للتجربة', '', '🔓 وضع التجربة']); } } });
  txt('خريطة الكون', CW / 2, CH * .08, Math.max(18, CH * .06), PAL.fg);
  pill(14, CH * .035, Math.max(90, CW * .13), hh * .8); txt(`☠ ${deaths}`, 14 + Math.max(90, CW * .13) / 2, CH * .035 + hh * .4, Math.max(14, CH * .042), PAL.fg, 'center', true, 'ltr');
  const bw = Math.min(140, CW * .18); uiBtn(CW - bw - 12, CH * .03, bw, hh * .85, 'الرئيسية', showMenu);
  const pos = i => ({ x: pad + i * step, y: cy0 + (i % 2 ? -amp : amp) });
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < n - 1; i++) { const a = pos(i), b = pos(i + 1), on = i < maxLv; ctx.strokeStyle = on ? 'rgba(176,124,255,.95)' : 'rgba(110,100,160,.4)'; ctx.lineWidth = r * (on ? .3 : .2); if (!on) ctx.setLineDash([r * .4, r * .4]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); }
  for (const [nm, a, b] of WORLDS) { if (b >= n) continue; const x0 = pos(a).x - r, x1 = pos(b).x + r, y = CH * .6; ctx.strokeStyle = 'rgba(176,124,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y - 5); ctx.lineTo(x0, y); ctx.lineTo(x1, y); ctx.lineTo(x1, y - 5); ctx.stroke(); txt('العالم ' + (WORLDS.findIndex(w => w[0] == nm) + 1) + ' — ' + nm, (x0 + x1) / 2, y + 12, Math.max(11, CH * .032), PAL.dim, 'center', false); }
  for (let i = 0; i < n; i++) {
    const p = pos(i), open = i <= maxLv, boss = BOSS.includes(i), sv = prog[i] ? prog[i].s : 0, up = i % 2 == 1, key = 'n' + i, dn = UI.down && UI.down.key == key;
    if (i == sel && !lowfx) { const g = ctx.createRadialGradient(p.x, p.y, r * .5, p.x, p.y, r * 2.2); g.addColorStop(0, boss ? 'rgba(255,107,143,.45)' : 'rgba(176,124,255,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - r * 2.2, p.y - r * 2.2, r * 4.4, r * 4.4); }
    ctx.fillStyle = open ? (boss ? '#5a1a3a' : sv ? '#2f2a8a' : '#3a1d7a') : '#1b1530'; ctx.strokeStyle = open ? (boss ? '#ff6b8f' : sv ? PAL.cy : PAL.acc) : '#3a3358'; ctx.lineWidth = i == sel ? 4 + Math.sin(now * 5) * 1.2 : 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * (dn ? .92 : 1), 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.direction = 'ltr'; ctx.font = `bold ${r * (open && !boss ? .85 : .95)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(open ? (boss ? '👑' : i + 1) : '🔒', p.x, p.y + 1); ctx.direction = 'rtl';
    if (open) { ctx.font = `${r * .55}px system-ui`; ctx.fillStyle = PAL.gold; ctx.fillText('★'.repeat(sv) + '☆'.repeat(3 - sv), p.x, p.y + (up ? -r * 1.55 : r * 1.55)); UI.items.push({ x: p.x - r * 1.3, y: p.y - r * 1.3, w: r * 2.6, h: r * 2.6, key, fn: () => { if (sel == i) enterLevel(i); else { sel = i; sfx('bounce'); } } }); }
  }
  const L = LEVELS[sel], sv = prog[sel], f = Math.max(14, CH * .046);
  panel(CW * .22, CH * .68, CW * .56, CH * .17, 14); txt('\u200F' + (sel + 1) + ' — ' + L.n + (BOSS.includes(sel) ? '  👑' : ''), CW / 2, CH * .725, f, PAL.fg);
  txt(sv ? `أفضل وقت ${sv.t.toFixed(1)} ث   •   الهدف ${L.par} ث   •   ${'★'.repeat(sv.s)}` : `الهدف ${L.par} ث`, CW / 2, CH * .795, f * .75, '#cdbfff', 'center', false);
  const w = Math.min(CW * .3, 280); uiBtn(CW / 2 - w / 2, CH * .87, w, CH * .105, '▶  العب', () => enterLevel(sel), { primary: 1 });
}

// ---------- settings / pause ----------
function settingsRender() {
  const f = Math.max(15, CH * .05); txt(setFrom == 'game' ? 'إيقاف مؤقت' : 'الإعدادات', CW / 2, CH * .08, f * 1.3, PAL.fg);
  if (setFrom == 'game') txt('\u200F' + (lvl + 1) + ' — ' + LEVELS[lvl].n, CW / 2, CH * .15, f * .75, PAL.dim, 'center', false);
  const on = v => v ? 'شغّال' : 'مقفول', rows = [
    ['الصوت (مؤثرات + تعليق)', () => on(opts.snd), () => opts.snd ^= 1, () => !!opts.snd], ['الاهتزاز', () => on(opts.vib), () => opts.vib ^= 1, () => !!opts.vib],
    ['كومنتات فويد', () => ['فقاعات كلام', 'تعليق صوتي', 'من غير كومنتات'][opts.talk], () => { opts.talk = (opts.talk + 1) % 3; stopVoice(); bub = null; }],
    ['كمية كلام فويد', () => ['قليل', 'عادي', 'كتير'][opts.tk], () => opts.tk = (opts.tk + 1) % 3],
    ['حجم أزرار القدرات', () => ['صغير', 'عادي', 'كبير'][opts.bs], () => opts.bs = (opts.bs + 1) % 3], ['الأداء (الرسوم)', () => ['تلقائي', 'جودة عالية', 'موفّر'][opts.perf], () => { opts.perf = (opts.perf + 1) % 3; perfChanged(); }]];
  const cw = Math.min(CW * .45, 400), gap = CW * .03, x0 = (CW - (cw * 2 + gap)) / 2, rh = CH * .125, y0 = CH * (setFrom == 'game' ? .22 : .18), pitch = CH * .155;
  rows.forEach((r, i) => {
    const c = i % 2, x = x0 + (1 - c) * (cw + gap), y = y0 + Math.floor(i / 2) * pitch;
    uiBtn(x, y, cw, rh, '', () => { r[2](); saveOpts(); });
    fitTxt(r[0], x + cw - 16, y + rh / 2, cw * .55, f * .8, PAL.fg, 'right');
    if (r[3]) { const on = r[3](), sx = x + 16, sy = y + rh / 2; rr(sx, sy - 11, 40, 22, 11); ctx.fillStyle = on ? 'rgba(94,231,255,.35)' : 'rgba(255,255,255,.12)'; ctx.fill(); ctx.strokeStyle = on ? PAL.cy : '#6a5f99'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.beginPath(); ctx.arc(on ? sx + 29 : sx + 11, sy, 7.5, 0, 6.283); ctx.fillStyle = on ? PAL.cy : '#8a80b8'; ctx.fill(); }
    else fitTxt(r[1](), x + 16, y + rh / 2, cw * .36, f * .8, PAL.cy, 'left');
  });
  const bw = Math.min(CW * .27, 250), by = CH * .8, bh = CH * .125;
  if (setFrom == 'game') { uiBtn(CW / 2 - bw * 1.55, by, bw, bh, 'كمّل ▶', resumeGame, { primary: 1 }); uiBtn(CW / 2 - bw / 2, by, bw, bh, 'المراحل', () => { stopVoice(); setScr('map'); }); uiBtn(CW / 2 + bw * .55, by, bw, bh, 'القائمة الرئيسية', showMenu); }
  else uiBtn(CW / 2 - bw / 2, by, bw, bh, 'رجوع', showMenu);
}

// ---------- achievements + toast ----------
const ACH = [['d1', 'أول موتة', 'مبروك، دخلت النادي'], ['d50', '50 موتة', 'الحمد لله على السلامة'], ['d200', '200 موتة', 'صاحب المكان'], ['l1', 'أول خطوة', 'خلّص المرحلة الأولى'], ['clean', 'نضيف', 'خلّص مرحلة من غير ولا موتة'], ['star3', '3 نجوم', 'خلّص مرحلة بتقييم كامل'], ['k10', 'جزّار الأجرام', 'مزّق 10 أعداء'], ['refl', 'رجّعتلك الكورة', 'رجّع كرة عدو عليه'], ['abil', 'عدّة كاملة', 'استخدم القدرات الأربعة'], ['echo', 'وقفة تأمل', 'خلّي نسخة المستقبل تتريق عليك'], ['poke', 'دغدغة كونية', 'دوس على فويد 10 مرات'], ['boss1', 'كسرت التاج', 'اهزم رئيس المجلس'], ['boss2', 'الوقت وقف', 'اهزم ساعي الزمن'], ['boss3', 'مفتاح الأبواب', 'اهزم حارس الثقوب'], ['tower', 'فوق السحاب', 'خلّص مرحلة تسلّق'], ['end', 'خلّصت الكون', 'خلّص آخر مرحلة']];
let toastQ = [], toast = null;
function unlock(id) { if (ach[id]) return; ach[id] = Date.now(); const a = ACH.find(x => x[0] == id); if (a) toastQ.push(a); save(); }
function abil(k) { stats.ab[k] = 1; if (stats.ab.d && stats.ab.s && stats.ab.t && stats.ab.b) unlock('abil'); }
function onKill() { stats.kills++; if (stats.kills >= 10) unlock('k10'); sfx('kill'); }
function drawToast() {
  const now = performance.now(); if (!toast && toastQ.length) toast = { a: toastQ.shift(), t0: now }; if (!toast) return;
  const age = (now - toast.t0) / 1000; if (age > 3.2) { toast = null; return; }
  const k = Math.min(1, age * 4, (3.2 - age) * 4), f = Math.max(12, CH * .04), w = toast.a[3] ? Math.min(CW * .85, 640) : Math.min(CW * .6, 380), h = f * 3, y = -h + k * (h + 10);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); rr((CW - w) / 2, y, w, h, 14); ctx.fillStyle = 'rgba(30,16,70,.96)'; ctx.fill(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2; ctx.stroke();
  txt(toast.a[3] || '🏆 إنجاز جديد', CW / 2, y + h * .3, f * .85, PAL.gold); txt(toast.a[1], CW / 2, y + h * .68, f * (toast.a[3] ? .8 : 1), '#fff');
}
function achRender() {
  const got = ACH.filter(a => ach[a[0]]).length, cols = 4, gap = CW * .016, cw = (CW - gap * (cols + 1)) / cols, ch = CH * .15, st = CH * .165, y0 = CH * .15;
  txt(`الإنجازات  ${got}/${ACH.length}`, CW / 2, CH * .075, Math.max(18, CH * .06), PAL.fg);
  ACH.forEach((a, i) => {
    const on = !!ach[a[0]], c = cols - 1 - (i % cols), x = gap + c * (cw + gap), y = y0 + Math.floor(i / cols) * st;
    rr(x, y, cw, ch, 12); ctx.fillStyle = on ? 'rgba(58,29,122,.85)' : 'rgba(23,17,43,.75)'; ctx.fill(); ctx.strokeStyle = on ? PAL.gold : '#3a3358'; ctx.lineWidth = on ? 2 : 1.5; ctx.stroke();
    ctx.globalAlpha = on ? 1 : .5; fitTxt((on ? '🏆 ' : '🔒 ') + a[1], x + cw / 2, y + ch * .33, cw - 14, Math.min(16, ch * .28), on ? PAL.gold : '#cdbfff', 'center'); fitTxt(a[2], x + cw / 2, y + ch * .7, cw - 14, Math.min(12, ch * .22), PAL.fg, 'center', false); ctx.globalAlpha = 1;
  });
  const bw = Math.min(CW * .27, 250); uiBtn(CW / 2 - bw / 2, CH * .86, bw, CH * .105, 'رجوع', showMenu);
}

// ---------- results / replay / end of level ----------
function endLevel() {
  const par = LEVELS[lvl].par, st = runT <= par ? 3 : runT <= par * 1.6 ? 2 : 1, old = prog[lvl] || { s: 0, t: 1e9 };
  prog[lvl] = { s: Math.max(old.s, st), t: Math.min(old.t, runT) }; maxLv = Math.max(maxLv, Math.min(lvl + 1, LEVELS.length - 1)); save();
  if (lvl == 0) unlock('l1'); if (st == 3) unlock('star3'); if (TOWERS.includes(lvl)) unlock('tower'); if (lvl == LEVELS.length - 1) unlock('end'); delete pd[lvl];
  attempts.push({ n: route.length, s: cur }); res = { st, t: runT, d: lvlDeaths, tot: deaths, i: lvl, best: runT <= old.t, t0: 0 }; rp = { t: 0, l: 0 }; started = false;
  const next = () => { if (attempts.length > 1) setScr('replay'); else toResult(); };
  if (lvl == LEVELS.length - 1) { afterEnd = next; comic = { i: COMICS.length - 1, p: 0, t: performance.now(), end: true }; setScr('ending'); } else next();
}
function resultRender() {
  const now = performance.now() / 1000, f = CH * .06;
  panel(CW * .12, CH * .06, CW * .76, CH * .66, 20); txt(`${LEVELS[res.i].n} — خلصت!`, CW / 2, CH * .15, f * 1.2, PAL.fg);
  for (let k = 0; k < 3; k++) { const on = k < res.st, a = Math.min(1, Math.max(0, (now - res.t0 - k * .35) * 4)); ctx.globalAlpha = a; ctx.font = `${f * 3.2 * (on ? 1 + (1 - a) * .6 : 1)}px system-ui`; ctx.fillStyle = on ? PAL.gold : '#3a3358'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', CW / 2 + (k - 1) * f * 3.4, CH * .37); }
  ctx.globalAlpha = 1; txt(`الوقت ${res.t.toFixed(1)} ث${res.best ? ' (رقم جديد!)' : ''}   •   الهدف ${LEVELS[res.i].par} ث`, CW / 2, CH * .54, f * .75, '#cdbfff', 'center', false);
  txt(`موتاتك في المرحلة دي: ${res.d}   •   إجمالي موتاتك: ${res.tot}`, CW / 2, CH * .63, f * .72, '#ffb3c9', 'center', false);
  const w = Math.min(CW * .25, 240), h = CH * .12, y = CH * .8;
  uiBtn(CW / 2 - w * 1.6, y, w, h, 'المراحل', () => setScr('map')); uiBtn(CW / 2 - w / 2, y, w, h, 'إعادة', () => load(res.i)); if (res.i + 1 < LEVELS.length) uiBtn(CW / 2 + w * .6, y, w, h, 'التالية ▶', () => enterLevel(res.i + 1), { primary: 1 });
}
function replayRender() {
  const now = performance.now() / 1000, dt = Math.min(.1, now - (rp.l || now)); rp.l = now; rp.t += dt;
  const len = a => a.n + a.s.length, fr = (a, ix) => { ix = Math.min(ix, len(a) - 1); return ix < a.n ? route[ix] : a.s[ix - a.n]; };
  const win = attempts[attempts.length - 1], spd = Math.max(1, len(win) / 20 / 22), ix = Math.floor(rp.t * spd * 20), asp = sprite.naturalHeight / sprite.naturalWidth;
  ctx.setTransform(DPR * T, 0, 0, DPR * T, -cam.x * T * DPR, -cam.y * T * DPR);
  attempts.forEach((a, k) => {
    if (!len(a)) return; const g = fr(a, ix), isW = k == attempts.length - 1;
    if (ix >= len(a) - 1 && !isW) { ctx.strokeStyle = 'rgba(255,120,170,.7)'; ctx.lineWidth = .06; ctx.beginPath(); ctx.moveTo(g[0] + .2, g[1] + .2); ctx.lineTo(g[0] + .6, g[1] + .6); ctx.moveTo(g[0] + .6, g[1] + .2); ctx.lineTo(g[0] + .2, g[1] + .6); ctx.stroke(); return; }
    ctx.globalAlpha = isW ? 1 : .28; ctx.drawImage(sprite, g[0] + .4 - .75, g[1] + .8 - 1.5 + .12, 1.5, 1.5 * asp);
  });
  ctx.globalAlpha = 1; const g = fr(win, ix), vw = CW / T;
  cam.x += ((W <= vw ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, g[0] - vw / 2))) - cam.x) * .15; cam.y += ((H <= 12 ? (H - 12) / 2 : Math.max(0, Math.min(H - 12, g[1] - 6))) - cam.y) * .15;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); const s = `كل محاولاتك مع بعض (${attempts.length}) — الأشباح هي موتاتك السابقة`; ctx.font = `bold ${Math.max(14, CH * .042)}px system-ui`; const pw = ctx.measureText(s).width + 40; pill(CW / 2 - pw / 2, 8, pw, Math.max(30, CH * .09));
  txt(s, CW / 2, 8 + Math.max(30, CH * .09) / 2, Math.max(14, CH * .042), PAL.fg); txt('اضغط للتخطي', CW / 2, CH - 24, 14, PAL.dim, 'center', false);
  if (ix > len(win) + 20) toResult();
}

// ---------- save slots ----------
function slotInfo(n) { let sv = {}; try { sv = JSON.parse(localStorage.getItem(slotKey(n)) || '{}'); } catch (er) { } let st = 0, lv = 0; for (const k in (sv.prog || {})) { st += sv.prog[k].s || 0; lv++; } return { d: +(sv.deaths || 0), st, lv }; }
function slotsRender() {
  const f = Math.max(15, CH * .05); txt('ملفات اللعب', CW / 2, CH * .08, f * 1.3, PAL.fg);
  const l = readSlots(), rh = CH * .11, w = Math.min(CW * .86, 720), x = (CW - w) / 2;
  l.slice(0, 5).forEach((n, i) => {
    const y = CH * .15 + i * rh * 1.1, inf = slotInfo(n), on = n == slot;
    uiBtn(x + w * .2, y, w * .8, rh, '', () => { loadSlot(n); showMenu(); });
    if (on) { rr(x + w * .2, y, w * .8, rh, 14); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.5; ctx.stroke(); }
    fitTxt(n + (on ? '  ✓' : ''), x + w - 16, y + rh * .33, w * .5, f * .9, '#fff', 'right'); fitTxt(`★ ${inf.st}  •  مراحل ${inf.lv}  •  ☠ ${inf.d}`, x + w - 16, y + rh * .71, w * .6, f * .68, '#cdbfff', 'right', false);
    uiBtn(x, y, w * .18, rh, 'مسح', () => { if (confirm('تمسح ملف "' + n + '" نهائيًا؟')) delSlot(n); }, { danger: 1 });
  });
  const bw = Math.min(CW * .26, 240), by = CH * .8, bh = CH * .12;
  uiBtn(CW / 2 - bw * 1.1, by, bw, bh, 'لعبة جديدة', () => { if (readSlots().length >= 5) { alert('أقصى عدد 5 ملفات. امسح ملف الأول.'); return; } const n = (prompt('اسم اللعبة الجديدة:') || '').trim().slice(0, 16); if (!n) return; if (readSlots().includes(n)) { alert('الاسم ده موجود. اختار اسم تاني.'); return; } newSlot(n); showMenu(); }, { primary: 1 });
  uiBtn(CW / 2 + bw * .1, by, bw, bh, 'رجوع', showMenu);
}

// ---------- in-game HUD + ability buttons ----------
function drawHUD() {
  const m = Math.max(10, CW * .016), hh = Math.max(32, T * 1.05), fs = Math.max(13, T * .42), r = hh * .52;
  ctx.direction = 'ltr'; pill(m, m, hh * 3.1, hh * 1.25); txt(`☠ ${lvlDeaths}`, m + hh * .3, m + hh * .42, fs * 1.05, PAL.fg, 'left', true, 'ltr'); txt('إجمالي ' + deaths, m + hh * .3, m + hh * .95, fs * .6, PAL.dim, 'left', false, 'rtl');
  const px = CW - m - r, py = m + r; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.283); ctx.fillStyle = 'rgba(16,8,40,.62)'; ctx.fill(); ctx.strokeStyle = 'rgba(176,124,255,.5)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = PAL.fg; ctx.fillRect(px - r * .32, py - r * .38, r * .2, r * .76); ctx.fillRect(px + r * .12, py - r * .38, r * .2, r * .76);
  const tw = hh * 2.5; pill(px - r - 8 - tw, m + r - hh * .45, tw, hh * .9); txt(runT.toFixed(2) + 's', px - r - 8 - tw / 2, m + r, fs, PAL.fg, 'center', true, 'ltr');
  const t = '\u200F' + (lvl + 1) + ' — ' + LEVELS[lvl].n; ctx.font = `bold ${fs}px system-ui`; ctx.direction = 'rtl'; const w = ctx.measureText(t).width + fs * 2; pill(CW / 2 - w / 2, m, w, hh * .9); txt(t, CW / 2, m + hh * .45, fs, PAL.fg);
  ctx.direction = 'rtl';
}
function drawBossBar() {
  const bw = Math.min(CW * .4, 280), x = CW / 2 - bw / 2, y = Math.max(10, CW * .016) + Math.max(32, T * 1.05) * .9 + 8, gap = 4, sw = (bw - gap * 5) / 6;
  for (let i = 0; i < 6; i++) { rr(x + i * (sw + gap), y, sw, 9, 4); ctx.fillStyle = i < boss.hp ? '#ff4f6d' : 'rgba(255,255,255,.14)'; ctx.fill(); }
}
function drawResume() { const n = Math.ceil(resumeT / .3), k = 1 - ((resumeT / .3) % 1 || 1); ctx.fillStyle = 'rgba(10,6,24,.35)'; ctx.fillRect(0, 0, CW, CH); txt(String(n), CW / 2, CH / 2, CH * .22 * (1 + (1 - k) * .3), '#fff', 'center', true, 'ltr'); }
// ---------- abilities registry + loadout (pick 3 slots out of everything unlocked; each level lists what it needs) ----------
const SLOTS = 3;
const AB = { // add a new ability = add a row here + its effect in game.js (passive ones have no button/key)
  dash: { n: 'الاندفاعة', i: '⚡', col: '#5ee7ff', u: 2, key: 'dp', d: 'اندفاعة سريعة بتمزّق الأعداء وبترجّع الكرات. مرة واحدة في الهوا وبتتشحن على الأرض أو الحيطة.' },
  shield: { n: 'الدرع الفقاعي', i: '🛡️', col: '#7fe9ff', u: 4, key: 'sp', d: 'بيمتص ضربة واحدة وبعدها ثانية أمان. مدته 4 ث وراحته 6 ث.' },
  time: { n: 'تمدد الزمن', i: '⏳', col: '#b79cff', u: 6, key: 'tp', d: 'بيبطّئ الأعداء والفخاخ والمناشير لـ 3 ث وإنت بتتحرك عادي. راحته 8 ث.' },
  djump: { n: 'القفزة المزدوجة', i: '🪽', col: '#9dffb0', u: 8, key: null, passive: 1, d: 'سلبية (من غير زرار): قفزة تانية في الهوا، وبتتجدد لما تلمس الأرض أو حيطة.' },
  blink: { n: 'النفق الدودي', i: '✦', col: '#e0a8ff', u: 10, key: 'bp', d: 'انتقال لحد 5 خانات وبيعدّي الجدران الرفيعة. راحته 1.2 ث.' },
};
const ABK = Object.keys(AB); let EQ = [], LO = [], LD = null;
const has = k => EQ.includes(k), actList = () => EQ.filter(k => !AB[k].passive), poolFor = i => ABK.filter(k => AB[k].u <= i);
const reqOf = i => (LEVELS[i].req || []).map(g => g.filter(k => AB[k].u <= i)).filter(g => g.length), missOf = (i, eq) => reqOf(i).filter(g => !g.some(k => eq.includes(k)));
function eqFor(i) { const pool = poolFor(i); if (pool.length <= SLOTS) return pool; const e = LO.filter((k, j) => pool.includes(k) && LO.indexOf(k) == j).slice(0, SLOTS); for (const k of pool) if (e.length < SLOTS && !e.includes(k)) e.push(k); return e; }
function autoEq(i) { const pool = poolFor(i), n = Math.min(SLOTS, pool.length), G = reqOf(i), R = LEVELS[i].rec || []; let best = null, bs = -1; const go = (st, cur) => { if (cur.length == n) { const sc = G.filter(g => g.some(k => cur.includes(k))).length * 100 + cur.filter(k => LO.includes(k)).length * 5 + cur.filter(k => R.includes(k)).length * 2; if (sc > bs) { bs = sc; best = cur.slice(); } return; } for (let j = st; j < pool.length; j++) { cur.push(pool[j]); go(j + 1, cur); cur.pop(); } }; go(0, []); return (best || []).sort((x, y) => (LO.indexOf(x) + 99 * !LO.includes(x)) - (LO.indexOf(y) + 99 * !LO.includes(y))); } // best set of 3: satisfies the most requirement groups, then keeps your choices
function enterLevel(i) { if (poolFor(i).length <= SLOTS) load(i); else { LO = eqFor(i); LD = { i, sel: LO.length - 1, warn: 0, info: LO[0] || null }; started = false; setScr('loadout'); } }
function loadoutRender() {
  const i = LD.i, L = LEVELS[i], pool = poolFor(i), need = reqOf(i), bad = missOf(i, LO), f = Math.max(13, CH * .04);
  txt('جهّز قدراتك', CW / 2, CH * .06, Math.max(18, CH * .055)); txt('\u200F' + (i + 1) + ' — ' + L.n + (BOSS.includes(i) ? '  👑' : ''), CW / 2, CH * .12, f * .95, PAL.dim, 'center', false);
  const ry = CH * .16, rh = CH * .15; panel(CW * .05, ry, CW * .9, rh, 12, .6);
  if (!need.length) txt('المرحلة دي مش بتحتاج قدرة بعينها — جهّز اللي تحبه', CW / 2, ry + rh * .45, f * .85, PAL.dim, 'center', false);
  else { const n = need.length, g = 8, cw = (CW * .9 - 16 - g * (n - 1)) / n; need.forEach((grp, j) => { const ok = grp.some(k => LO.includes(k)), x = CW * .05 + 8 + (n - 1 - j) * (cw + g); rr(x, ry + rh * .1, cw, rh * .55, 10); ctx.fillStyle = ok ? 'rgba(40,160,110,.28)' : 'rgba(200,50,90,.32)'; ctx.fill(); ctx.strokeStyle = ok ? '#5dffb0' : PAL.pink; ctx.lineWidth = 1.5; ctx.stroke(); fitTxt((ok ? '✓ ' : '✗ ') + (grp.length > 2 ? grp.map(k => AB[k].i).join(' ') + ' (أي واحدة)' : grp.map(k => AB[k].i + ' ' + AB[k].n).join('  أو  ')), x + cw / 2, ry + rh * .375, cw - 12, f * .85, '#fff'); }); }
  if (need.length || L.rec) txt(L.rec ? 'بننصحك كمان بـ: ' + L.rec.filter(k => AB[k].u <= i).map(k => AB[k].i + ' ' + AB[k].n).join('  •  ') : 'المطلوب: واحدة من كل مجموعة', CW / 2, ry + rh * .84, f * .72, '#cdbfff', 'center', false);
  const sy = CH * .34, sh = CH * .21, sw = Math.min(CW * .26, 220), gp = CW * .025, sx0 = CW / 2 - (sw * 3 + gp * 2) / 2;
  for (let s = 0; s < SLOTS; s++) {
    const k = LO[s], x = sx0 + (SLOTS - 1 - s) * (sw + gp), on = LD.sel == s; uiBtn(x, sy, sw, sh, '', () => { LD.sel = s; if (LO[s]) LD.info = LO[s]; });
    rr(x, sy, sw, sh, 16); ctx.fillStyle = k ? 'rgba(20,10,50,.55)' : 'rgba(0,0,0,.25)'; ctx.fill(); if (on) { ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3; ctx.stroke(); }
    txt(String(s + 1), x + sw - 18, sy + 16, f * .8, PAL.dim, 'center', true, 'ltr');
    if (k) { txt(AB[k].i, x + sw / 2, sy + sh * .4, sh * .38, '#fff', 'center', false, 'ltr'); fitTxt(AB[k].n + (AB[k].passive ? ' (سلبية)' : ''), x + sw / 2, sy + sh * .8, sw - 14, f * .85, AB[k].col); } else txt('＋ خانة فاضية', x + sw / 2, sy + sh / 2, f * .85, PAL.dim, 'center', false);
  }
  const py = CH * .585, ph = CH * .16, pw = Math.min(CW * .17, 150), pg = 10, px0 = CW / 2 - (pw * pool.length + pg * (pool.length - 1)) / 2;
  pool.forEach((k, j) => {
    const x = px0 + (pool.length - 1 - j) * (pw + pg), eq = LO.includes(k);
    uiBtn(x, py, pw, ph, '', () => { LD.info = k; LD.warn = 0; if (eq) { LO.splice(LO.indexOf(k), 1); LD.sel = Math.min(LD.sel, LO.length); } else if (LO.length < SLOTS) { LO.push(k); LD.sel = LO.length - 1; } else { LO[LD.sel >= 0 && LD.sel < SLOTS ? LD.sel : SLOTS - 1] = k; } sfx('bounce'); });
    rr(x, py, pw, ph, 14); ctx.strokeStyle = AB[k].col; ctx.lineWidth = eq ? 3 : 1.2; ctx.globalAlpha = eq ? 1 : .55; ctx.stroke(); ctx.globalAlpha = 1;
    txt(AB[k].i, x + pw / 2, py + ph * .34, ph * .34, '#fff', 'center', false, 'ltr'); fitTxt(AB[k].n, x + pw / 2, py + ph * .68, pw - 10, f * .72, '#fff'); txt(eq ? '✓ مجهّزة' : AB[k].passive ? 'سلبية' : '', x + pw / 2, py + ph * .9, f * .6, PAL.cy, 'center', true);
  });
  if (LD.warn && bad.length) fitTxt('⚠️ ناقصك: ' + bad.map(g => g.map(k => AB[k].n).join(' أو ')).join(' + ') + ' — المرحلة دي صعبة أوي من غيرها', CW / 2, CH * .8, CW * .9, f * .85, PAL.pink);
  else if (LD.info) fitTxt(AB[LD.info].n + ' — ' + AB[LD.info].d, CW / 2, CH * .8, CW * .92, f * .8, '#e9ddff', 'center', false);
  const bw = Math.min(CW * .27, 250), by = CH * .865, bh = CH * .11;
  uiBtn(CW / 2 - bw / 2, by, bw, bh, bad.length ? (LD.warn ? 'ابدأ برضو ▶' : 'ابدأ ▶') : 'ابدأ ▶', () => { if (bad.length && !LD.warn) { LD.warn = 1; sfx('die'); vib(30); return; } save(); load(i); }, bad.length ? (LD.warn ? { danger: 1 } : {}) : { primary: 1 });
  uiBtn(CW / 2 + bw * .6, by, bw, bh, '✨ ظبّط تلقائي', () => { LO = autoEq(i); LD.sel = LO.length - 1; LD.warn = 0; sfx('cp'); }); uiBtn(CW / 2 - bw * 1.6, by, bw, bh, 'رجوع', () => setScr('map'));
}

const btnFlash = [0, 0, 0, 0];
function BP(k) { const s = [.85, 1, 1.18][opts.bs == null ? 1 : opts.bs], r = T * .8 * s, pitch = r * 2 + T * .3; return { x: CW - Math.max(10, CW * .018) - r - T * .15, y: CH - T * .45 - r - k * pitch, r }; }
function btnHit(x, y) { let best = -1, bd = 1e9; actList().forEach((_, k) => { const b = BP(k), d = Math.hypot(x - b.x, y - b.y); if (d < b.r * 1.3 && d < bd) { bd = d; best = k; } }); return best; }
function drawBtns() {
  const st = { dash: [canDash ? Math.max(0, Math.min(1, 1 - dashCD / .35)) : 0, dashT > 0, canDash && dashCD <= 0], shield: [shieldT > 0 ? shieldT / 4 : shieldCD > 0 ? 1 - shieldCD / 6 : 1, shieldT > 0, shieldCD <= 0 && shieldT <= 0], time: [timeT > 0 ? timeT / 3 : timeCD > 0 ? 1 - timeCD / 8 : 1, timeT > 0, timeCD <= 0 && timeT <= 0], blink: [blinkCD > 0 ? 1 - blinkCD / 1.2 : 1, false, blinkCD <= 0] }, A = actList();
  A.forEach((id, k) => {
    const [fr, act, rdy] = st[id], b = BP(k), f = btnFlash[k] = Math.max(0, btnFlash[k] - .08), col = AB[id].col;
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1 + f * .12), 0, 6.283); ctx.fillStyle = f > 0 ? 'rgba(150,120,255,.55)' : 'rgba(22,12,56,.6)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(190,160,255,.22)'; ctx.stroke();
    ctx.lineWidth = 3.2 + f * 2; ctx.strokeStyle = act ? '#fff' : col; ctx.globalAlpha = rdy || act ? 1 : .8; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + 6.2832 * Math.max(.001, Math.min(1, fr))); ctx.stroke();
    ctx.globalAlpha = rdy || act ? 1 : .42; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr'; ctx.font = `${b.r * .95}px system-ui`; ctx.fillText(AB[id].i, b.x, b.y + 1); ctx.direction = 'rtl';
  });
  if (has('djump')) { const b = BP(A.length), r = b.r * .6; ctx.globalAlpha = dj ? .35 : 1; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, 6.283); ctx.fillStyle = 'rgba(22,12,56,.6)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = AB.djump.col; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr'; ctx.font = `${r * 1.05}px system-ui`; ctx.fillText(AB.djump.i, b.x, b.y + 1); ctx.direction = 'rtl'; }
  ctx.globalAlpha = 1;
}
