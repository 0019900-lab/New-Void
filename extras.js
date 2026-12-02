'use strict';
/* VOID - personality layer (loaded BEFORE game.js; reads its globals at runtime). */
const pickRaw = a => { if (!a._b || !a._b.length) { a._b = a.map((_, i) => i); for (let i = a._b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a._b[i], a._b[j]] = [a._b[j], a._b[i]]; } } return a[a._b.pop()]; };
// Movie-quote lines (English movie lines + film-title jokes) are rare on purpose: at most once per ~5 minutes and only ~40% of the time they come up; otherwise another line from the same category is used.
const MOVIE = t => /[A-Za-z]{4,}/.test(t) || /شاهد ما شافش|غبي منه فيه|الهروب!|سبارتا/.test(t); let lastMovie = -1e9;
const pick = a => { let t = pickRaw(a); if (a._q && MOVIE(t)) { const now = performance.now(); if (now - lastMovie < 300000 || Math.random() < .6) { for (let i = 0; i < 8 && MOVIE(t); i++) t = pickRaw(a); } if (MOVIE(t)) lastMovie = now; } return t; };
function wrap(t, mw) { const l = []; let c = ''; for (const x of t.split(' ')) { const n = c ? c + ' ' + x : x; if (ctx.measureText(n).width > mw && c) { l.push(c); c = x; } else c = n; } l.push(c); return l; }

// ---------- Void's comments ----------
// ---------- Options / stats / sound / voice ----------
const opts = Object.assign({ snd: 1, vib: 1, talk: 0, perf: 0, tk: 1, bs: 1, hard: 0 }, (() => { try { return JSON.parse(localStorage.getItem('void_opts') || '{}'); } catch (e) { return {}; } })());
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
for (const k in Q) Q[k]._q = 1; const VID = new Map(); for (const k in Q) Q[k].forEach((t, i) => VID.set(t, k + '_' + String(i + 1).padStart(2, '0')));
const va = new Audio(); va.preload = 'auto';
const SIL = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA=';
function unlockAudio() { try { va.src = SIL; const p = va.play(); if (p && p.then) p.then(() => va.pause()).catch(() => { }); } catch (e) { } }
addEventListener('pointerdown', unlockAudio, { once: true }); addEventListener('pointerup', unlockAudio, { once: true }); // mobile blocks audio until a tap: one persistent <audio> element is unlocked by the first touch

/* ---------- Void's voice director ----------
   One speaker only. A line is NEVER cut by another: while Void is talking (or for ~1.6s after he stops) new normal lines are dropped,
   important ones (hi / system hints) wait in a 1-slot queue for up to 6s. Frequency = global gap + per-topic cooldown + random chance,
   plus a "pity" boost so that after ~35s of silence he is likelier to speak. Settings: opts.tk = how chatty (0 less / 1 normal / 2 more). */
let lastEcho = -1e9, lastChat = 0, gapUntil = 0, wasBusy = false, vq = null, bub = null; const tips = new Set(), tipN = {}, catAt = {};
const nowMs = () => performance.now();
const voiceBusy = () => !va.ended && !va.paused && !va.error && va.src && va.src.indexOf('voice/') > -1;
const talkBusy = () => voiceBusy() || !!(bub && bub.d > 0) || nowMs() < gapUntil;
const TK = () => [.6, 1, 1.5][opts.tk == null ? 1 : opts.tk];
function playVoice(t, d, id) { const show = () => { }; /* voice-over mode never shows a bubble, even if the file is missing or blocked */ try { va.onerror = show; va.volume = 1; va.src = 'voice/' + id + '.mp3'; const pr = va.play(); if (pr && pr.catch) pr.catch(show); } catch (e) { show(); } }
function begin(t, d, id, force) { lastChat = nowMs(); if (opts.talk == 1) { if (opts.snd && id) playVoice(t, d, id); return; } bub = { t, d }; } // voice-over = audio only, never a bubble
function say(t, d = 2.6, force, hi) {
  if (!force && opts.talk == 2) return;
  if (force && opts.talk == 1) { toastQ.push(['n', t, '', 'ℹ️ تنبيه']); return; } // system hints never show as a bubble while voice-over is selected
  const id = VID.get(t);
  if (talkBusy()) { if (hi || force) vq = { t, d, id, force, at: nowMs() }; return; }
  begin(t, d, id, force);
}
function voicePump() { if (vq && !talkBusy()) { const q = vq; vq = null; if (nowMs() - q.at < 6000) begin(q.t, q.d, q.id, q.force); } }
function stopVoice() { vq = null; if (va.paused) return; const a = va; let v = 1; const iv = setInterval(() => { v -= .2; if (v <= 0) { clearInterval(iv); a.pause(); } else a.volume = v; }, 40); } // soft fade-out, never an abrupt cut
function chat(cat, prob = 1, d = 2.6, gap = 12) {
  if (opts.talk == 2 || echo || vq || talkBusy()) return false;
  const now = nowMs(), since = (now - lastChat) / 1000, k = TK();
  if (since < Math.max(gap, 14) / k || (catAt[cat] && now - catAt[cat] < 25000 / k)) return false;
  if (Math.random() > Math.min(1, prob * k + Math.max(0, Math.min(.6, (since - 35) / 50)))) return false;
  catAt[cat] = now; say(pick(Q[cat]), d); return true;
}
function tip(k) { // first-time hints: at most twice per session, then rarely
  if (opts.talk == 2 || echo || vq || tips.has(k) || talkBusy() || nowMs() - lastChat < 14000 / TK()) return;
  tips.add(k); const n = tipN[k] = (tipN[k] || 0) + 1; if (n > 2 && Math.random() > .15) return; say(pick(Q[k]));
}
function talkUpdate(dt) { if (bub && (bub.d -= dt) <= 0) bub = null; const b = voiceBusy() || !!bub; if (wasBusy && !b) gapUntil = nowMs() + 1600; wasBusy = b; voicePump(); }
function onDeath() {
  sfx('die'); echo = null; if (deaths == 1) unlock('d1'); if (deaths >= 50) unlock('d50'); if (deaths >= 200) unlock('d200');
  if (boss) { chat('bossretry', .55, 3, 8); return; }
  const m = { 5: 'm5', 10: 'm10', 20: 'm20', 40: 'm40' }[lvlDeaths]; if (m) { say(pick(Q[m]), 3.2, 0, 1); return; }
  chat('die', lvlDeaths <= 2 ? .8 : .45, 3, 9);
}
function onWin() { sfx('win'); if (!lvlDeaths) unlock('clean'); if (!lvlDeaths) say(pick(runT < LEVELS[lvl].par ? Q.fast : Q.clean), 3, 0, 1); }
function drawBubble(text, x, y) {
  const f = Math.max(13, T * .36); ctx.font = `bold ${f}px system-ui`; ctx.direction = 'rtl'; const ls = wrap(text, Math.min(CW * .5, T * 9)), w = Math.max(...ls.map(l => ctx.measureText(l).width)) + f * 1.5, h = ls.length * f * 1.35 + f * .9;
  const bx = Math.max(8, Math.min(CW - w - 8, x - w / 2)), by = Math.max(46, y - h - f * 1.1), tx = Math.max(bx + 18, Math.min(bx + w - 18, x));
  ctx.beginPath(); ctx.roundRect(bx, by, w, h, 14); ctx.fillStyle = 'rgba(20,10,48,.94)'; ctx.fill(); ctx.strokeStyle = 'rgba(176,124,255,.95)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx - 9, by + h - 1); ctx.lineTo(tx, by + h + f * .8); ctx.lineTo(tx + 9, by + h - 1); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ls.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + f * .45 + (i + .5) * f * 1.35));
}
function renderTalk() { if (!bub || opts.talk == 1) return; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = Math.min(1, bub.d * 4); drawBubble(bub.t, (P.x + .4 - cam.x) * T, (P.y - .9 - cam.y) * T); ctx.globalAlpha = 1; }

// ---------- Story: 3-panel comic before each level (the last entry is the ending, shown after the final boss) ----------
const cm = (a, b, c, s = [1, 1, 1]) => [a, b, c].map((p, i) => ({ e: p[0], c: p[1], s: s[i] }));
const COMICS = [
  cm(['🌌', 'فويد ثقب أسود صغير وذوقه كبير. بيبلع نجوم وكواكب، وأحيانًا الريموت اللي بيدوّر عليه.'], ['🌙', 'في ليلة بلع قمر كامل. طلع القمر ملك المجلس الكوني، وعليه ضمان وفاتورة.'], ['⚖️', 'المجلس سحب رخصة الجاذبية. دلوقتي فويد لازم يمشي على رجله... اللي هو معندوش رجل.'], [1, 1.2, .8]),
  cm(['📜', 'عرض المجلس: اجمع الأختام الخمسة ونرجّعلك الرخصة. فويد وافق قبل ما يقرأ البنود.'], ['🏯', 'الختم الأول فوق برج عالي. اللي بناه نسي السلالم... أو فويد بلعها زمان. محدش متأكد.'], ['🧗', 'أول تمرين رياضي في تاريخ الثقوب السودا. المدرب: الغيظ.'], [1, .8, 1.1]),
  cm(['🕳️', 'الفراغ ده كان كوكب. سكانه علّقوا لافتة: «فويد ممنوع الدخول». ولافتة تانية: «بجد».'], ['⚠️', 'الفخاخ متظبطة على مقاسه بالمللي. واضح إن حد كان مستنيه بقاله سنين.'], ['💨', 'فويد اكتشف الاندفاعة: وسيلة هروب سريعة، ووسيلة عتاب عنيفة.'], [1, .9, 1.2]),
  cm(['👁️', 'الحرّاس عندهم أوامر واضحة: ماتسيبوش فويد يقرّب من أي حاجة بيحبها.'], ['☄️', 'المذنّبات اتدرّبت على اسمه. وكلها بتجري بنفس الحماس... ناحيته.'], ['💥', 'فويد: أنا ما بلعتش حد قصدًا! الحارس: بلعت مطعمنا بالزباين.'], [1, .9, 1.2]),
  cm(['🛡️', 'على بوابة القلب لافتة: ممنوع الدخول لمن بياكل كل حاجة. فويد دخل من الباب اللي جنبها.'], ['🧿', 'لقى درع قديم من أيام كان بيبلع المجرّات. كان تحت الضمان برضه.'], ['🌐', 'الدرع بيستحمل ضربة واحدة. فويد بيستحمل أكتر، بس مش بيحب يعترف.'], [1, 1.1, .9]),
  cm(['👑', 'رئيس المجلس نزل بنفسه. بتاج، وبروتوكول، وجدول مواعيد مدته ٣ ثواني.'], ['⚖️', 'قاله: استسلم. فويد فكّر ثانية كاملة. الرئيس استنى. الثانية خلصت.'], ['🔥', 'اتفقوا إن الخلاف يتحل بطريقة حضارية: كرات نار.'], [1, 1, 1.2]),
  cm(['⏳', 'العالم التاني: مجرّة الساعات. الوقت هنا مش بيمشي، بيجري ورا اللي يتأخر.'], ['⚙️', 'مناشير كونية بتروح وتيجي بجدول صارم. مفيش إجازات، ومفيش رحمة، ومفيش واي فاي.'], ['🕳️', 'فويد اكتشف إن الثقب الأسود بيلخبط الزمن. أخيرًا ميزة تستاهل الغرور.'], [1, .9, 1.2]),
  cm(['🕰️', 'برج الساعة: كل دور فيه عقرب أكبر من اللي قبله. وفويد داخل من غير ما يسأل مين ساكن فوق.'], ['🪜', 'الدرج متبني بالمقلوب، ومنصاته بتتفتت أول ما تحس بوزن الغرور.'], ['🧗', 'فويد قرر يطلع. مش علشان الإنجاز... علشان يعرف مين اللي بيرمي الأشواك.'], [1, .9, 1.2]),
  cm(['🌪️', 'جوّه عاصفة زمن كل حاجة أسرع من اللازم، وأحقد من اللازم.'], ['⚡', 'المناشير زادت، والمسافات قصرت، وصبر فويد خلص من بدري.'], ['📞', 'فويد عنده قائمة شكاوى للمجلس. القائمة بقت أطول من المرحلة.'], [1, .9, 1.1]),
  cm(['🕰️', 'ساعي الزمن: المجلس عيّنه حارس العالم التاني. لأنه عمره ما اتأخر.'], ['⭕', 'بيرمي كراته حلقات كاملة. وبيسمّي ده «تنظيم».'], ['⏳', 'فويد عنده خطة بسيطة: يبطّئ الوقت، ويرجّع الحلقة على صاحبها.'], [1, .9, 1.2]),
  cm(['🌀', 'العالم التالت: ثقوب دودية. المجلس بنى جدران، ونسي إن فويد أصله ثقب.'], ['🧱', 'الجدار سمكه ثلاث خانات. فويد شاف فيه فرصة، مش عقبة.'], ['✨', 'النفق الدودي: بيفتحه بين خانتين، ويقفله قبل ما حد يسأل.'], [1, 1, 1.2]),
  cm(['🌌', 'برج الصدع: كل دور فيه شق في الزمكان، والشقوق دي بتبص لفويد بتحدّي.'], ['🧪', 'الجدران من مادة مظلمة. حتى فويد بيحترمها.'], ['🚀', 'آخر صعود قبل النهاية. والجاذبية المرة دي في صف فويد... تقريبًا.'], [1, .9, 1.2]),
  cm(['🕳️', 'الختم الأخير ورا آخر صدع. وبينه وبين فويد كل حاجة كرهته على مدار ١٢ مرحلة.'], ['📊', 'فويد حسب احتمالات النجاة. الحسابات كلها سألت سؤال واحد: إزاي لسه عايش؟'], ['😈', 'قرر يكمل. مش شجاعة. عناد كوني.'], [1, .9, 1.2]),
  cm(['🌀', 'المجلس جرّب آخر سلاح: آبار جاذبية. تخلّي فويد يحس إن حد بيسحبه.'], ['🧲', 'البئر بيشدّه ناحيته، وفويد بيشدّ ناحية الباب. أول خناقة جاذبية مع حد بمقاسه.'], ['🛰️', 'القاعدة الذهبية: ماتقربش من النص. النص هو الجزء اللي بيحب يقابلك.'], [1, 1, 1]),
  cm(['🌑', 'المدار بيلف بسرعة. المناشير في صف، والآبار في صف، وفويد في النص... كالعادة.'], ['📡', 'المجلس بعت بلاغ لكل الحرّاس: الثقب الصغير وصل. ابتسموا للكاميرات.'], ['🥁', 'فويد سمع الإيقاع: اندفاع، نفق، درع، وصلاة صغيرة.'], [1, .9, 1.2]),
  cm(['🚪', 'ورا آخر ثقب دودي: حارس الثقوب. الوحيد اللي يعرف كل الطرق... وبيقفلها.'], ['🌠', 'بيختفي من مكان ويظهر في مكان تاني، ومعاه هدية: كرات. كتير.'], ['🎯', 'فويد: ده الختم الأخير. الحارس: ده تصريح الدخول. الاتنين غلطانين.'], [1, 1, 1.2]),
  cm(['🏆', 'الختم الأخير اتفتح. المجلس كله اتجمّع في قاعة واحدة، وكلهم شكلهم محتاج ينام.'], ['⚖️', 'الرئيس سلّمه الرخصة: جاذبيتك رجعت. بس القمر لسه في المطبخ... بيتحاسب.'], ['🕳️', 'فويد ابتسم. مش علشان كسب. علشان لقى في الرخصة بند جديد: ممنوع بلع الرخصة.'], [1, 1, 1.3]),
];
let comic = null; const comicOn = () => !!comic && started;
function onLevelLoad(i) { newAbPend = null; for (const k of ABK) if (!AB[k].passive && AB[k].u == i && !seenAb(k)) newAbPend = k; bub = null; tips.clear(); comic = { i, p: 0, t: performance.now() }; if (i == UNLOCK[0]) say('قدرة جديدة: الاندفاعة! الزر ⚡ على اليمين.', 5, 1); if (i == UNLOCK[1]) say('قدرة جديدة: الدرع الفقاعي! الزر 🛡️ على اليمين.', 5, 1); if (i == UNLOCK[2]) say('قدرة جديدة: تمدد الزمن! الزر ⏳ على اليمين.', 5, 1); if (i == UNLOCK[3]) say('قدرة جديدة: النفق الدودي! الزر ✦ على اليمين.', 5, 1); if (i == AB.minihole.u) say('قدرة جديدة: ثقب مصغّر 🌀! اختارها من التجهيز، بتبلع الكرات والأعداء.', 5, 1); }
function comicDone() { const end = comic && comic.end; comic = null; if (end && afterEnd) { const f = afterEnd; afterEnd = null; f(); } }
function comicTap(x, y) { if (!comic) return; if ((x > CW - 110 && y < 60) || comic.p >= 2) comicDone(); else { comic.p++; comic.t = performance.now(); } }
function comicRender() {
  if (!comic) return; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.direction = 'rtl'; ctx.fillStyle = 'rgba(8,4,20,.96)'; ctx.fillRect(0, 0, CW, CH);
  const pw = CW * .29, ph = CH * .66, gap = CW * .02, x0 = (CW - (pw * 3 + gap * 2)) / 2, y0 = CH * .17, now = performance.now();
  COMICS[comic.i].forEach((pn, k) => {
    if (k > comic.p) return;
    const age = k == comic.p ? Math.min(1, (now - comic.t) / 300) : 1, sc = .8 + .2 * (1 - Math.pow(1 - age, 3));
    ctx.save(); ctx.translate(x0 + k * (pw + gap) + pw / 2, y0 + ph / 2); ctx.rotate((k - 1) * .02); ctx.scale(sc, sc); ctx.globalAlpha = age;
    const g = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2); g.addColorStop(0, ['#2b1466', '#14304f', '#3b1442'][k]); g.addColorStop(1, '#0a0618'); ctx.fillStyle = g; ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.strokeStyle = '#f0e6ff'; ctx.lineWidth = 4; ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
    ctx.font = `${ph * .24}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pn.e, -pw * .2, -ph * .16 + Math.sin(now / 400 + k) * 4);
    if (sprite.complete) { const sw = pw * .42 * pn.s, sh = sw * sprite.naturalHeight / sprite.naturalWidth; ctx.drawImage(sprite, pw * .08, -ph * .02 - sh / 2 + Math.sin(now / 300 + k) * 5, sw, sh); }
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-pw / 2, ph * .14, pw, ph * .36); ctx.fillStyle = '#2a1458'; ctx.font = `bold ${Math.max(12, ph * .06)}px system-ui`;
    wrap(pn.c, pw * .9).forEach((l, j, a) => ctx.fillText(l, 0, ph * .32 + (j - (a.length - 1) / 2) * ph * .078));
    ctx.restore();
  });
  ctx.globalAlpha = 1; ctx.fillStyle = '#b9a5e8'; ctx.font = '14px system-ui'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillText('تخطي ▸', CW - 16, 22); ctx.textAlign = 'center'; ctx.fillText(comic.p < 2 ? 'اضغط للتالي' : comic.end ? 'اضغط للمتابعة' : 'اضغط للبدء', CW / 2, CH - 22);
}
