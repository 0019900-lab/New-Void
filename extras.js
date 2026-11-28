'use strict';
/* VOID - personality layer (loaded BEFORE game.js; reads its globals at runtime). */
const pick = a => { if (!a._b || !a._b.length) { a._b = a.map((_, i) => i); for (let i = a._b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a._b[i], a._b[j]] = [a._b[j], a._b[i]]; } } return a[a._b.pop()]; };
function wrap(t, mw) { const l = []; let c = ''; for (const x of t.split(' ')) { const n = c ? c + ' ' + x : x; if (ctx.measureText(n).width > mw && c) { l.push(c); c = x; } else c = n; } l.push(c); return l; }

// ---------- Void's comments ----------
// ---------- Options / stats / sound / voice ----------
const opts = Object.assign({ snd: 1, vib: 1, talk: 0, perf: 0 }, (() => { try { return JSON.parse(localStorage.getItem('void_opts') || '{}'); } catch (e) { return {}; } })());
const saveOpts = () => { try { localStorage.setItem('void_opts', JSON.stringify(opts)); } catch (e) { } };
const vib = p => { if (opts.vib && navigator.vibrate) navigator.vibrate(p); };
let stats = { kills: 0, pokes: 0, ab: {} }, ach = {}, AC = null, pd = {}; // pd = deaths in the current (unfinished) run of each level, kept across exits/re-entries
const SFX = { jump: [300, 620, .1, 'square', .03], die: [420, 50, .4, 'sawtooth', .06], dash: [900, 200, .14, 'sawtooth', .04], kill: [500, 950, .12, 'triangle', .06], cp: [500, 1000, .25, 'sine', .07], win: [400, 1300, .5, 'sine', .07], bounce: [200, 900, .2, 'sine', .06], shield: [300, 700, .2, 'sine', .06], blink: [1200, 300, .15, 'triangle', .05], time: [600, 150, .4, 'sine', .06], boom: [200, 30, .9, 'sawtooth', .12] };
function sfx(k) {
  if (!opts.snd || !SFX[k]) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state == 'suspended') AC.resume();
    const [f0, f1, d, ty, v] = SFX[k], o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = ty; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d);
  } catch (e) { }
}
const VID = new Map(); for (const k in Q) Q[k].forEach((t, i) => VID.set(t, k + '_' + String(i + 1).padStart(2, '0')));
const va = new Audio(); va.preload = 'auto'; let vTok = 0;
const SIL = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA=';
function unlockAudio() { try { va.src = SIL; const p = va.play(); if (p && p.then) p.then(() => va.pause()).catch(() => { }); } catch (e) { } }
addEventListener('pointerdown', unlockAudio, { once: true }); // one persistent <audio> element, unlocked by the first tap (mobile blocks new Audio().play() otherwise = silent lines)
let lastEcho = -1e9; const voiceBusy = () => !va.ended && !va.paused && !va.error && va.src && va.src.indexOf('voice/') > -1;
let bub = null; const tips = new Set();
// talk: 0 = text bubbles, 1 = voice-over (voice/<id>.mp3, falls back to text if file missing), 2 = off. force = system hints always show as text.
// Voice never overlaps or cuts itself: one channel; a new low-priority line is dropped while one is playing, a high-priority line (hi) waits in a 1-slot queue.
Q.echo.shift(); // first echo line mentions '3 seconds' - doesn't fit a long idle
let vq = null;
function playVoice(t, d, id) { const tok = ++vTok, show = () => { }; /* text only if the audio truly failed, never together with sound */ try { va.onerror = show; va.volume = 1; va.src = 'voice/' + id + '.mp3'; const pr = va.play(); if (pr && pr.catch) pr.catch(show); } catch (e) { show(); } }
function voicePump() { if (vq && !voiceBusy()) { if (performance.now() - vq.at < 5000) playVoice(vq.t, vq.d, vq.id); vq = null; } }
function stopVoice() { vq = null; if (va.paused) return; const a = va; let v = 1; const iv = setInterval(() => { v -= .2; if (v <= 0) { clearInterval(iv); a.pause(); } else a.volume = v; }, 40); } // soft fade-out, never an abrupt cut
function say(t, d = 2.6, force, hi) {
  if (!force && opts.talk == 2) return;
  if (force && opts.talk == 1) { toastQ.push(['n', t, '', 'ℹ️ تنبيه']); return; } // system hints never show as a bubble while voice-over is selected
  const id = VID.get(t);
  if (!force && opts.talk == 1 && opts.snd && id) { if (voiceBusy()) { if (hi) vq = { t, d, id, at: performance.now() }; return; } playVoice(t, d, id); return; }
  if (opts.talk == 1) return; // voice mode: never a bubble next to the voice
  bub = { t, d };
}
// Anti-spam: global cooldown between Void's comments, random chance, and each hint shown at most twice per session (then rarely).
let lastChat = 0; const tipN = {};
function chat(cat, prob = 1, d = 2.6, gap = 14) { if (opts.talk == 2 || echo || vq || performance.now() - lastChat < gap * 1000 || voiceBusy() || (bub && bub.d > 1) || Math.random() > prob) return; lastChat = performance.now(); say(pick(Q[cat]), d); }
function tip(k) { if (echo || vq || tips.has(k) || (bub && bub.d > 1) || voiceBusy() || performance.now() - lastChat < 12000) return; tips.add(k); tipN[k] = (tipN[k] || 0) + 1; if (tipN[k] > 2 && Math.random() > .2) return; lastChat = performance.now(); say(pick(Q[k])); }
function talkUpdate(dt) { voicePump(); if (bub && (bub.d -= dt) <= 0) bub = null; }
function onDeath() { sfx('die'); echo = null; if (deaths == 1) unlock('d1'); if (deaths >= 50) unlock('d50'); if (deaths >= 200) unlock('d200'); if (boss) { chat('bossretry', .5, 3, 10); return; } const m = { 5: 'm5', 10: 'm10', 20: 'm20', 40: 'm40' }[lvlDeaths]; if (m) { lastChat = performance.now(); say(pick(Q[m]), 3, 0, 1); return; } chat('die', lvlDeaths == 1 ? .7 : .22, 3, 15); }
function onWin() { sfx('win'); if (!lvlDeaths) unlock('clean'); if (!lvlDeaths) say(pick(runT < LEVELS[lvl].par ? Q.fast : Q.clean), 3, 0, 1); }
function drawBubble(text, x, y) {
  const f = Math.max(13, T * .36); ctx.font = `bold ${f}px system-ui`; const ls = wrap(text, Math.min(CW * .5, T * 9)), w = Math.max(...ls.map(l => ctx.measureText(l).width)) + f * 1.2, h = ls.length * f * 1.3 + f * .8;
  const bx = Math.max(8, Math.min(CW - w - 8, x - w / 2)), by = Math.max(40, y - h - f * 1.2);
  ctx.fillStyle = '#fff6d8'; ctx.strokeStyle = '#2a1458'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(bx, by, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 8, by + h - 1); ctx.lineTo(x, by + h + f * .8); ctx.lineTo(x + 8, by + h - 1); ctx.fill();
  ctx.fillStyle = '#2a1458'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ls.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + f * .4 + (i + .5) * f * 1.3));
}
function renderTalk() { if (!bub) return; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = Math.min(1, bub.d * 4); drawBubble(bub.t, (P.x + .4 - cam.x) * T, (P.y - .9 - cam.y) * T); ctx.globalAlpha = 1; }

// ---------- Story: 3-panel comic before each level ----------
const COMICS = [
  [{ e: '🌌', c: 'فويد ثقب أسود صغير وذوقه كبير. بيبلع أي حاجة قدامه: نجوم، كواكب، وأحيانًا الريموت.', s: 1 }, { e: '🌙', c: 'في يوم بلع قمر كامل. طلع القمر تابع للمجلس الكوني، وعليه ضمان وفاتورة.', s: 1.2 }, { e: '⚖️', c: 'المجلس سحب منه رخصة الجاذبية. دلوقتي لازم يمشي على رجله... اللي هو معندوش رجل.', s: .8 }],
  [{ e: '📜', c: 'الشرط: خمس أختام من خمس مناطق، والمجلس يرجّعله جاذبيته. وفويد وافق قبل ما يقرأ البنود.', s: 1 }, { e: '🏯', c: 'الختم الأول في برج عالي. اللي بناه نسي السلالم، أو فويد بلعها قبل كده. محدش متأكد.', s: .8 }, { e: '🧗', c: 'فويد هيتسلّق. أول تمرين رياضي في تاريخ الثقوب السودا.', s: 1.1 }],
  [{ e: '🕳️', c: 'الفراغ ده كان كوكب زمان. بس سكانه علّقوا لافتة: "فويد ممنوع الدخول".', s: 1 }, { e: '⚠️', c: 'الفخاخ كلها متظبطة على مقاسه. واضح إن حد كان مستنيه من بدري.', s: .9 }, { e: '💨', c: 'فويد اكتشف الاندفاعة: وسيلة هروب سريعة، ووسيلة عتاب عنيفة.', s: 1.2 }],
  [{ e: '👁️', c: 'الحرّاس عندهم أوامر واضحة: ماتسيبوش فويد يقرّب من أي حاجة بيحبها.', s: 1 }, { e: '☄️', c: 'المذنّبات اتدرّبت على اسمه. وكلها بتجري بنفس الحماس.', s: .9 }, { e: '💥', c: 'فويد بيدافع عن نفسه: ما بلعتش حد قصدًا. الحرس بيرد: بلعت مطعمنا بالزباين.', s: 1.2 }],
  [{ e: '🛡️', c: 'الختم التالت في قلب المجلس. على البوابة: ممنوع الدخول لمن يأكل كل حاجة.', s: 1 }, { e: '🧿', c: 'فويد لقى درع قديم من أيام كان بيبلع المجرات. كان تحت الضمان برضه.', s: 1.1 }, { e: '🌐', c: 'الدرع بيستحمل ضربة واحدة. فويد بيستحمل أكتر، بس مش بيحب يعترف.', s: .9 }],
  [{ e: '👑', c: 'رئيس المجلس نزل بنفسه. بتاج، وبجدول مواعيد رسمي.', s: 1 }, { e: '⚖️', c: 'قال لفويد: استسلم. فويد فكّر ثانية. ثانية كاملة.', s: 1 }, { e: '🔥', c: 'اتفقوا إن الخلاف يتحل بطريقة حضارية: كرات نار.', s: 1.2 }],
  [{ e: '⏳', c: 'العالم التاني: مجرة الساعات. هنا الوقت مش بيمشي، بيجري ورا اللي يتأخر.', s: 1 }, { e: '⚙️', c: 'مناشير كونية بتروح وتيجي بجدول صارم. ومفيش عندها إجازات ولا رحمة.', s: .9 }, { e: '🕳️', c: 'فويد اكتشف إن الثقب الأسود بيشوّه الزمن. أخيرًا ميزة تستاهل الغرور.', s: 1.2 }],
  [{ e: '🌪️', c: 'الختم الرابع جوّه عاصفة زمن. كل حاجة فيها أسرع من اللازم، وأحقد من اللازم.', s: 1 }, { e: '⚡', c: 'المناشير زادت، والمسافات قصرت، وصبر فويد خلص من بدري.', s: .9 }, { e: '📞', c: 'فويد عنده قائمة شكاوى للمجلس. القائمة بقت أطول من المرحلة.', s: 1.1 }],
  [{ e: '🕰️', c: 'ساعي الزمن: المجلس عيّنه حارس العالم التاني. لأنه عمره ما اتأخر.', s: 1 }, { e: '⭕', c: 'بيرمي كراته حلقات كاملة. وبيسمّي ده "تنظيم".', s: .9 }, { e: '⏳', c: 'فويد عنده خطة بسيطة: يبطّئ الوقت، ويرجّع الحلقة على صاحبها.', s: 1.2 }],
  [{ e: '🌀', c: 'العالم التالت: ثقوب دودية. المجلس بنى جدران، ونسي إن فويد أصله ثقب.', s: 1 }, { e: '🧱', c: 'الجدار سمكه ثلاث خانات. فويد شاف فيه فرصة، مش عقبة.', s: 1 }, { e: '✨', c: 'النفق الدودي: بيفتحه بين خانتين، ويقفله قبل ما حد يسأل.', s: 1.2 }],
  [{ e: '🕳️', c: 'الختم الخامس في آخر العالم. وبينه وبين فويد: كل حاجة بتكرهه.', s: 1 }, { e: '📊', c: 'فويد حسب احتمالات النجاة. الحسابات اتفقت على سؤال واحد: إزاي لسه عايش؟', s: .9 }, { e: '😈', c: 'قرر يكمل. مش شجاعة. عناد كوني.', s: 1.2 }],
];
COMICS.splice(7, 0, [{ e: '🕰️', c: 'برج الساعة: كل دور فيه عقرب أكبر من اللي قبله. وفويد داخل من غير ما يسأل مين ساكن فوق.', s: 1 }, { e: '🪜', c: 'الدرج اتبنى بالمقلوب، ومنصاته بتتفتت أول ما تحس بوزن الغرور.', s: .9 }, { e: '🧗', c: 'فويد قرر يطلع. مش علشان الإنجاز... علشان يعرف مين اللي بيرمي الأشواك.', s: 1.2 }]);
COMICS.splice(11, 0, [{ e: '🌌', c: 'برج الصدع: كل دور فيه شق في الزمكان، والشقوق دي بتبص لفويد بتحدّي.', s: 1 }, { e: '🧪', c: 'الجدران من مادة مظلمة. حتى فويد بيحترمها.', s: .9 }, { e: '🚀', c: 'آخر صعود قبل النهاية. والجاذبية المرة دي في صف فويد... تقريبًا.', s: 1.2 }]);
let comic = null; const comicOn = () => !!comic && started;
function onLevelLoad(i) { bub = null; tips.clear(); comic = { i, p: 0, t: performance.now() }; if (i == UNLOCK[0]) say('قدرة جديدة: الاندفاعة! الزر ⚡ على اليمين.', 5, 1); if (i == UNLOCK[1]) say('قدرة جديدة: الدرع الفقاعي! الزر 🛡️ على اليمين.', 5, 1); if (i == UNLOCK[2]) say('قدرة جديدة: تمدد الزمن! الزر ⏳ على اليمين.', 5, 1); if (i == UNLOCK[3]) say('قدرة جديدة: النفق الدودي! الزر ✦ فوق زر الاندفاعة.', 5, 1); }
function comicTap(x, y) { if ((x > CW - 90 && y < 56) || comic.p >= 2) comic = null; else { comic.p++; comic.t = performance.now(); } }
function comicRender() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(8,4,20,.97)'; ctx.fillRect(0, 0, CW, CH);
  const pw = CW * .29, ph = CH * .66, gap = CW * .02, x0 = (CW - (pw * 3 + gap * 2)) / 2, y0 = CH * .17, now = performance.now();
  COMICS[comic.i].forEach((pn, k) => {
    if (k > comic.p) return;
    const age = k == comic.p ? Math.min(1, (now - comic.t) / 300) : 1, sc = .8 + .2 * (1 - Math.pow(1 - age, 3));
    ctx.save(); ctx.translate(x0 + k * (pw + gap) + pw / 2, y0 + ph / 2); ctx.rotate((k - 1) * .02); ctx.scale(sc, sc); ctx.globalAlpha = age;
    const g = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2); g.addColorStop(0, ['#2b1466', '#14304f', '#3b1442'][k]); g.addColorStop(1, '#0a0618'); ctx.fillStyle = g; ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.strokeStyle = '#f0e6ff'; ctx.lineWidth = 4; ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
    ctx.font = `${ph * .24}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pn.e, -pw * .2, -ph * .16 + Math.sin(now / 400 + k) * 4);
    if (sprite.complete) { const sw = pw * .42 * pn.s, sh = sw * sprite.naturalHeight / sprite.naturalWidth; ctx.drawImage(sprite, pw * .08, -ph * .02 - sh / 2 + Math.sin(now / 300 + k) * 5, sw, sh); }
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-pw / 2, ph * .16, pw, ph * .34); ctx.fillStyle = '#2a1458'; ctx.font = `bold ${Math.max(12, ph * .062)}px system-ui`;
    wrap(pn.c, pw * .9).forEach((l, j, a) => ctx.fillText(l, 0, ph * .33 + (j - (a.length - 1) / 2) * ph * .08));
    ctx.restore();
  });
  ctx.fillStyle = '#b9a5e8'; ctx.font = '14px system-ui'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillText('تخطي ▸', CW - 16, 22); ctx.textAlign = 'center'; ctx.fillText(comic.p < 2 ? 'اضغط للتالي' : 'اضغط للبدء', CW / 2, CH - 22);
}

// ---------- Main menu: Void stands in front, looks around, reacts to taps ----------
const mp = { x: 0, y: 0, t: -99 }; let pokes = 0, menuBub = null, spin = 0, sq = 0, nextQ = 0;
const MQ = ['أنا ثقب أسود، مش زرار.', 'بتلمس كائن بيبلع مجرات. شجاع.', 'إيدك لسه موجودة؟ حظك حلو.', 'كفاية. بتدغدغ أفق الحدث.', 'الإصبع ده تأمين على الحياة؟'];
const MI = ['أنا هنا. اتفضل. اهتم.', 'بقالي ساعة مستني حد يدوس "ابدأ".', 'الاستعراض الكوني بيبدأ بحضرتك.'];
addEventListener('pointermove', e => { mp.x = e.clientX; mp.y = e.clientY; mp.t = performance.now() / 1000; });
function menuTap(x, y) {
  mp.x = x; mp.y = y; mp.t = performance.now() / 1000; const R = Math.min(CW, CH) * .21;
  if (Math.hypot(x - CW / 2, y - CH * .5) > R * 1.1) return;
  pokes++; sq = 1; stats.pokes++; if (stats.pokes >= 10) unlock('poke'); const now = mp.t;
  if (pokes % 5 == 0) { spin = 1; menuBub = { t: 'طعم الإصبع... مقبول.', u: now + 2.8 }; } else menuBub = { t: pick(MQ), u: now + 2.3 };
}
function menuRender() {
  const now = performance.now() / 1000; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(10,6,24,.9)'; ctx.fillRect(0, 0, CW, CH);
  const cx = CW / 2, cy = CH * .5, R = Math.min(CW, CH) * .21; let lx, ly;
  if (now - mp.t < 3) { lx = Math.max(-1, Math.min(1, (mp.x - cx) / (CW * .4))); ly = Math.max(-1, Math.min(1, (mp.y - cy) / (CH * .4))); } else { lx = Math.sin(now * .6); ly = Math.cos(now * .4) * .4; }
  sq = Math.max(0, sq - .035); spin = Math.max(0, spin - .022);
  if (!menuBub && now > nextQ) { menuBub = { t: pick(MI), u: now + 2.6 }; nextQ = now + 22; } if (menuBub && now > menuBub.u) menuBub = null;
  const glow = ctx.createRadialGradient(cx, cy, R * .3, cx, cy, R * 1.6); glow.addColorStop(0, 'rgba(120,70,255,.5)'); glow.addColorStop(1, 'rgba(120,70,255,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, CW, CH);
  const s = sq * Math.cos((1 - sq) * 14), blink = (now % 3.7) < .12 ? .82 : 1;
  ctx.save(); ctx.translate(cx + lx * R * .12, cy + ly * R * .08 + Math.sin(now * 2) * R * .04); ctx.rotate(lx * .1 + (1 - spin) * 6.283); ctx.scale(1 + s * .3, (1 - s * .3) * blink);
  if (sprite.complete) { const w = R * 2, h = w * sprite.naturalHeight / sprite.naturalWidth; ctx.drawImage(sprite, -w / 2, -h / 2, w, h); } ctx.restore();
  if (menuBub) { ctx.globalAlpha = Math.min(1, (menuBub.u - now) * 3); drawBubble(menuBub.t, cx, cy - R * 1.05); ctx.globalAlpha = 1; }
}

// ---------- Screens: level map, replay of all attempts, result with stars ----------
const BOSS = [5, 9], TOWERS = [1, 7, 11]; let btns = [], rp = null, res = null, hdrTaps = 0;
function uiBtn(x, y, w, h, txt, fn) { ctx.fillStyle = '#2a1458'; ctx.strokeStyle = '#b07cff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.min(20, h * .42)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + w / 2, y + h / 2); btns.push({ x, y, w, h, fn }); }
function toResult() { scr = 'result'; res.t0 = performance.now() / 1000; }
function scrTap(x, y) {
  if (scr == 'menu') return menuTap(x, y);
  if (scr == 'replay') return toResult();
  if (scr == 'map' && y < CH * .12 && x > CW * .3 && x < CW * .7 && ++hdrTaps >= 5) { maxLv = LEVELS.length - 1; save(); return; }
  for (const b of btns) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.fn();
}
function endLevel() {
  const par = LEVELS[lvl].par, st = runT <= par ? 3 : runT <= par * 1.6 ? 2 : 1, old = prog[lvl] || { s: 0, t: 1e9 };
  prog[lvl] = { s: Math.max(old.s, st), t: Math.min(old.t, runT) }; maxLv = Math.max(maxLv, Math.min(lvl + 1, LEVELS.length - 1)); save();
  if (lvl == 0) unlock('l1'); if (st == 3) unlock('star3'); if (TOWERS.includes(lvl)) unlock('tower'); if (lvl == LEVELS.length - 1) unlock('end'); delete pd[lvl]; attempts.push({ n: route.length, s: cur }); res = { st, t: runT, d: lvlDeaths, tot: deaths, i: lvl, best: runT <= old.t, t0: 0 }; rp = { t: 0, l: 0 }; started = false;
  if (attempts.length > 1) scr = 'replay'; else toResult();
}
let sel = -1;
function mapRender() {
  btns = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(8,4,22,.97)'; ctx.fillRect(0, 0, CW, CH);
  const now = performance.now() / 1000, n = LEVELS.length, pad = CW * .07, step = (CW - pad * 2) / (n - 1), r = Math.min(CH * .06, step * .36), amp = CH * .12, cy0 = CH * .4;
  if (sel < 0 || sel > maxLv) sel = maxLv;
  ctx.fillStyle = '#e9ddff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.font = `bold ${Math.max(18, CH * .06)}px system-ui`; ctx.fillText('خريطة الكون', CW / 2, CH * .08);
  ctx.font = `${Math.max(12, CH * .035)}px system-ui`; ctx.textAlign = 'left'; ctx.direction = 'ltr'; ctx.fillText(`☠ ${deaths}`, 16, CH * .08); ctx.direction = 'rtl';
  uiBtn(CW - Math.min(130, CW * .18) - 12, CH * .03, Math.min(130, CW * .18), CH * .1, 'الرئيسية', () => showMenu());
  const pos = i => ({ x: pad + i * step, y: cy0 + (i % 2 ? -amp : amp) });
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < n - 1; i++) { const a = pos(i), b = pos(i + 1), on = i < maxLv; ctx.strokeStyle = on ? 'rgba(176,124,255,.95)' : 'rgba(90,80,130,.45)'; ctx.lineWidth = r * (on ? .3 : .22); if (!on) ctx.setLineDash([r * .4, r * .4]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); }
  ctx.textAlign = 'center';
  for (let i = 0; i < n; i++) {
    const p = pos(i), open = i <= maxLv, boss = BOSS.includes(i), sv = prog[i] ? prog[i].s : 0, up = i % 2 == 1;
    ctx.fillStyle = open ? (boss ? '#5a1a3a' : '#3a1d7a') : '#1b1530'; ctx.strokeStyle = open ? (boss ? '#ff6b8f' : '#b07cff') : '#3a3358'; ctx.lineWidth = i == sel ? 4 + Math.sin(now * 5) * 1.5 : 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `bold ${r * (open && !boss ? .85 : .95)}px system-ui`; ctx.direction = 'ltr'; ctx.fillText(open ? (boss ? '👑' : i + 1) : '🔒', p.x, p.y + 1); ctx.direction = 'rtl';
    if (open) { ctx.font = `${r * .55}px system-ui`; ctx.fillStyle = '#ffd36b'; ctx.fillText('★'.repeat(sv) + '☆'.repeat(3 - sv), p.x, p.y + (up ? -r * 1.5 : r * 1.5)); btns.push({ x: p.x - r * 1.2, y: p.y - r * 1.2, w: r * 2.4, h: r * 2.4, fn: () => { if (sel == i) load(i); else sel = i; } }); }
  }
  const L = LEVELS[sel], sv = prog[sel], f = Math.max(14, CH * .045);
  ctx.fillStyle = '#e9ddff'; ctx.font = `bold ${f}px system-ui`; ctx.fillText('\u200F' + (sel + 1) + ' — ' + L.n + (BOSS.includes(sel) ? '  👑' : ''), CW / 2, CH * .76);
  ctx.font = `${f * .8}px system-ui`; ctx.fillStyle = '#cdbfff'; ctx.fillText(sv ? `أفضل وقت ${sv.t.toFixed(1)} ث  •  الهدف ${L.par} ث` : `الهدف ${L.par} ث`, CW / 2, CH * .82);
  const w = Math.min(CW * .3, 280); uiBtn(CW / 2 - w / 2, CH * .87, w, CH * .1, 'العب ▶', () => load(sel));
}
// ---------- Settings (pause) + Achievements ----------
let setFrom = 'menu';
const menuEl = () => document.getElementById('menu');
function showMenu() { stopVoice(); const pb = document.getElementById('play'); if (pb) pb.textContent = 'ابدأ — ' + slot; menuEl().style.display = 'flex'; scr = 'menu'; started = false; }
function openSettings(from) { setFrom = from; scr = 'settings'; started = false; stick = null; inp.sax = 0; inp.jump = false; jumpIds.clear(); menuEl().style.display = 'none'; }
function openAch() { scr = 'ach'; started = false; menuEl().style.display = 'none'; }
function settingsRender() {
  btns = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(8,4,22,.97)'; ctx.fillRect(0, 0, CW, CH);
  const f = Math.max(15, CH * .05); ctx.fillStyle = '#e9ddff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${f * 1.3}px system-ui`; ctx.fillText('الإعدادات', CW / 2, CH * .08);
  const rows = [['الصوت (مؤثرات + تعليق)', () => opts.snd ? 'شغّال' : 'مقفول', () => opts.snd ^= 1], ['الاهتزاز', () => opts.vib ? 'شغّال' : 'مقفول', () => opts.vib ^= 1], ['كومنتات فويد', () => ['فقاعات كلام', 'تعليق صوتي', 'من غير كومنتات'][opts.talk], () => { opts.talk = (opts.talk + 1) % 3; stopVoice(); bub = null; }], ['الأداء (الرسوم)', () => ['تلقائي', 'جودة عالية', 'موفّر'][opts.perf], () => { opts.perf = (opts.perf + 1) % 3; perfChanged(); }]];
  const rh = CH * .105, w = Math.min(CW * .84, 680), x = (CW - w) / 2;
  rows.forEach((r, i) => { const y = CH * .16 + i * rh * 1.15; ctx.fillStyle = '#e9ddff'; ctx.font = `${f * .85}px system-ui`; ctx.textAlign = 'right'; ctx.fillText(r[0], x + w, y + rh / 2); uiBtn(x, y, w * .42, rh, r[1](), () => { r[2](); saveOpts(); }); });
  const bw = Math.min(CW * .26, 240), by = CH * .76, bh = CH * .12;
  if (setFrom == 'game') { uiBtn(CW / 2 - bw * 1.6, by, bw, bh, 'كمّل', () => { scr = 'game'; started = true; }); uiBtn(CW / 2 - bw / 2, by, bw, bh, 'المراحل', () => { scr = 'map'; }); uiBtn(CW / 2 + bw * .6, by, bw, bh, 'القائمة الرئيسية', () => showMenu()); }
  else uiBtn(CW / 2 - bw / 2, by, bw, bh, 'رجوع', () => showMenu());
}
const ACH = [['d1', 'أول موتة', 'مبروك، دخلت النادي'], ['d50', '50 موتة', 'الحمد لله على السلامة'], ['d200', '200 موتة', 'صاحب المكان'], ['l1', 'أول خطوة', 'خلّص المرحلة الأولى'], ['clean', 'نضيف', 'خلّص مرحلة من غير ولا موتة'], ['star3', '3 نجوم', 'خلّص مرحلة بتقييم كامل'], ['k10', 'جزّار الأجرام', 'مزّق 10 أعداء'], ['refl', 'رجّعتلك الكورة', 'رجّع كرة عدو عليه'], ['abil', 'عدّة كاملة', 'استخدم القدرات الأربعة'], ['echo', 'وقفة تأمل', 'خلّي نسخة المستقبل تتريق عليك'], ['poke', 'دغدغة كونية', 'دوس على فويد 10 مرات'], ['boss1', 'كسرت التاج', 'اهزم رئيس المجلس'], ['boss2', 'الوقت وقف', 'اهزم ساعي الزمن'], ['tower', 'فوق السحاب', 'خلّص مرحلة تسلّق'], ['end', 'خلّصت الكون', 'خلّص آخر مرحلة']];
let toastQ = [], toast = null;
function unlock(id) { if (ach[id]) return; ach[id] = Date.now(); const a = ACH.find(x => x[0] == id); if (a) toastQ.push(a); save(); }
function abil(k) { stats.ab[k] = 1; if (stats.ab.d && stats.ab.s && stats.ab.t && stats.ab.b) unlock('abil'); }
function onKill() { stats.kills++; if (stats.kills >= 10) unlock('k10'); sfx('kill'); }
function drawToast() {
  const now = performance.now(); if (!toast && toastQ.length) toast = { a: toastQ.shift(), t0: now }; if (!toast) return;
  const age = (now - toast.t0) / 1000; if (age > 3.2) { toast = null; return; }
  const k = Math.min(1, age * 4, (3.2 - age) * 4), f = Math.max(12, CH * .04), w = toast.a[3] ? Math.min(CW * .85, 640) : Math.min(CW * .6, 380), h = f * 3, y = -h + k * (h + 10);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(30,16,70,.96)'; ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect((CW - w) / 2, y, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd36b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${f * .85}px system-ui`; ctx.fillText(toast.a[3] || '🏆 إنجاز جديد', CW / 2, y + h * .3); ctx.fillStyle = '#fff'; ctx.font = `bold ${f * (toast.a[3] ? .8 : 1)}px system-ui`; ctx.fillText(toast.a[1], CW / 2, y + h * .68);
}
function achRender() {
  btns = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(8,4,22,.97)'; ctx.fillRect(0, 0, CW, CH);
  const got = ACH.filter(a => ach[a[0]]).length; ctx.fillStyle = '#e9ddff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${Math.max(18, CH * .06)}px system-ui`; ctx.fillText(`الإنجازات  ${got}/${ACH.length}`, CW / 2, CH * .08);
  const cols = 3, gap = CW * .02, cw = (CW - gap * (cols + 1)) / cols, ch = CH * .115, st = CH * .127;
  ACH.forEach((a, i) => {
    const on = !!ach[a[0]], c = cols - 1 - (i % cols), x = gap + c * (cw + gap), y = CH * .15 + Math.floor(i / cols) * st;
    ctx.fillStyle = on ? '#3a1d7a' : '#17112b'; ctx.strokeStyle = on ? '#ffd36b' : '#3a3358'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 10); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = on ? 1 : .5; ctx.fillStyle = on ? '#ffd36b' : '#cdbfff'; ctx.font = `bold ${Math.min(15, ch * .3)}px system-ui`; ctx.fillText((on ? '🏆 ' : '🔒 ') + a[1], x + cw / 2, y + ch * .32); ctx.fillStyle = '#e9ddff'; ctx.font = `${Math.min(12, ch * .24)}px system-ui`; ctx.fillText(a[2], x + cw / 2, y + ch * .7); ctx.globalAlpha = 1;
  });
  const bw = Math.min(CW * .26, 240); uiBtn(CW / 2 - bw / 2, CH * .84, bw, CH * .11, 'رجوع', () => showMenu());
}
function resultRender() {
  btns = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(8,4,22,.95)'; ctx.fillRect(0, 0, CW, CH);
  const now = performance.now() / 1000, f = CH * .06; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e9ddff'; ctx.font = `bold ${f * 1.2}px system-ui`; ctx.fillText(`${LEVELS[res.i].n} — خلصت!`, CW / 2, CH * .15);
  for (let k = 0; k < 3; k++) { const on = k < res.st, a = Math.min(1, Math.max(0, (now - res.t0 - k * .35) * 4)); ctx.globalAlpha = a; ctx.font = `${f * 3.2 * (on ? 1 + (1 - a) * .6 : 1)}px system-ui`; ctx.fillStyle = on ? '#ffd36b' : '#3a3358'; ctx.fillText('★', CW / 2 + (k - 1) * f * 3.4, CH * .38); }
  ctx.globalAlpha = 1; ctx.font = `${f * .75}px system-ui`; ctx.fillStyle = '#cdbfff'; ctx.fillText(`الوقت ${res.t.toFixed(1)} ث${res.best ? ' (رقم جديد!)' : ''}   •   الهدف ${LEVELS[res.i].par} ث`, CW / 2, CH * .55); ctx.fillStyle = '#ffb3c9'; ctx.fillText(`موتاتك في المرحلة دي من أولها: ${res.d}   •   إجمالي موتاتك في اللعبة: ${res.tot}`, CW / 2, CH * .64);
  const w = Math.min(CW * .25, 240), h = CH * .12, y = CH * .74;
  uiBtn(CW / 2 - w * 1.6, y, w, h, 'المراحل', () => { scr = 'map'; }); uiBtn(CW / 2 - w / 2, y, w, h, 'إعادة', () => load(res.i)); if (res.i + 1 < LEVELS.length) uiBtn(CW / 2 + w * .6, y, w, h, 'التالية ▶', () => load(res.i + 1));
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
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#e9ddff'; ctx.font = `bold ${Math.max(14, CH * .045)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(`كل محاولاتك مع بعض من أول المرحلة (${attempts.length}) — الأشباح هي موتاتك السابقة`, CW / 2, 14); ctx.font = '14px system-ui'; ctx.fillText('اضغط للتخطي', CW / 2, CH - 30);
  if (ix > len(win) + 20) toResult();
}

// ---------- Save slots screen: named games, new game, delete ----------
function openSlots() { scr = 'slots'; started = false; menuEl().style.display = 'none'; }
function slotInfo(n) { let sv = {}; try { sv = JSON.parse(localStorage.getItem(slotKey(n)) || '{}'); } catch (er) { } let st = 0, lv = 0; for (const k in (sv.prog || {})) { st += sv.prog[k].s || 0; lv++; } return { d: +(sv.deaths || 0), st, lv }; }
function slotsRender() {
  btns = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(8,4,22,.97)'; ctx.fillRect(0, 0, CW, CH);
  const f = Math.max(15, CH * .05); ctx.fillStyle = '#e9ddff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${f * 1.3}px system-ui`; ctx.fillText('ملفات اللعب', CW / 2, CH * .08);
  const l = readSlots(), rh = CH * .11, w = Math.min(CW * .86, 720), x = (CW - w) / 2;
  l.slice(0, 5).forEach((n, i) => {
    const y = CH * .15 + i * rh * 1.1, inf = slotInfo(n), on = n == slot;
    ctx.fillStyle = on ? '#3a1d7a' : '#1b1236'; ctx.strokeStyle = on ? '#ffd36b' : '#5a4a99'; ctx.lineWidth = on ? 3 : 2; ctx.beginPath(); ctx.roundRect(x, y, w, rh, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `bold ${f * .9}px system-ui`; ctx.textAlign = 'right'; ctx.fillText(n + (on ? '  ✓' : ''), x + w - 16, y + rh * .33);
    ctx.font = `${f * .68}px system-ui`; ctx.fillStyle = '#cdbfff'; ctx.fillText(`★ ${inf.st}  •  مراحل ${inf.lv}  •  ☠ ${inf.d}`, x + w - 16, y + rh * .72);
    btns.push({ x: x + w * .2, y, w: w * .8, h: rh, fn: () => { loadSlot(n); showMenu(); } });
    uiBtn(x + 8, y + rh * .14, w * .16, rh * .72, 'مسح', () => { if (confirm('تمسح ملف "' + n + '" نهائيًا؟')) delSlot(n); });
  });
  const bw = Math.min(CW * .26, 240), by = CH * .8, bh = CH * .12;
  uiBtn(CW / 2 - bw * 1.1, by, bw, bh, 'لعبة جديدة', () => { if (readSlots().length >= 5) { alert('أقصى عدد 5 ملفات. امسح ملف الأول.'); return; } const n = (prompt('اسم اللعبة الجديدة:') || '').trim().slice(0, 16); if (!n) return; if (readSlots().includes(n)) { alert('الاسم ده موجود. اختار اسم تاني.'); return; } newSlot(n); showMenu(); });
  uiBtn(CW / 2 + bw * .1, by, bw, bh, 'رجوع', () => showMenu());
}
