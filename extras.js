'use strict';
/* VOID - personality layer (loaded BEFORE game.js; reads its globals at runtime). */
const pick = a => a[Math.floor(Math.random() * a.length)];
function wrap(t, mw) { const l = []; let c = ''; for (const x of t.split(' ')) { const n = c ? c + ' ' + x : x; if (ctx.measureText(n).width > mw && c) { l.push(c); c = x; } else c = n; } l.push(c); return l; }

// ---------- Void's comments ----------
const Q = {
  die: ['ده كان مقصود. طبعًا.', 'المسمار ده شخصي معايا.', 'سجّلوها: محاولة استكشافية.', 'أنا بلعت نجمة الصبح، وده اللي ليّا؟', 'مفيش حد شاف. تمام.', 'الجاذبية بتاعتي بتشتغل على كل حاجة إلا قراراتي.', 'ثانية، بسخّن.'],
  m5: ['خمسة؟ الكون بيعدّ وأنا بتظاهر إني مش واخد بالي.'], m10: ['عشرة. المسمار مش هيتحرك لوحده، لازم أكون أنا.'],
  m20: ['لو ثقب أسود مات عشرين مرة، هل لسه ثقب أسود ولا مجرد حفرة؟'], m40: ['أنا مش بموت. أنا بجمع بيانات... كتير.'],
  fast: ['نضيف وسريع. كنت محتاج كاميرا.', 'من غير خدش. عادي لكائن كوني.', 'ده كان سهل. أنا بس بتواضع.'],
  clean: ['من غير موت. هستنى التصفيق.', 'ولا موتة. حد يبلّغ المسمار.'],
  idle: ['أنا واقف عشان الإطلالة. مش تعبان.', 'الكون بيتمدد وأنا لسه هنا.', 'لو سبتني كده هتحوّلني متحف.', 'بتفكر؟ أنا كمان. في حاجات أبشع.'],
  spike: ['ده شكله مسمار. وده شكله مشكلة.', 'المسامير ثابتة. أنا اللي بتحرك. ظلم.'], wall: ['بتسلّق حيطان. أنا إيه، بطل أكشن؟'],
  bounce: ['نطّة مجانية. الحياة أحيانًا كريمة.'], crumble: ['الأرض دي واثقة في نفسها أكتر من اللازم.'], blink: ['فتحت نفق. الجدار لسه بيفكر.', 'المسافة وهم. وأنا خبير.'],
  time: ['الزمن أبطأ. أنا بس فاضل بنفس السرعة.', 'مش بوقف الزمن. بقنعه يستنى.'],
  boss: ['ضربة موجعة. بس لسه مش كفاية للتاج.', 'الزعيم اتخدش. هيقول إنه اتجاهل.', 'ده اسمه ارتداد. بأدب.'], bossdie: ['الختم التاني في جيبي. المجلس يتفضل يطبع رخصة جديدة.'],
  shield: ['الدرع اشتغل. أنا مبهور من نفسي.', 'ضربة امتصّيتها. وإنت؟ تعبت؟', 'مش وقته أموت. عندي جدول.'],
  kill: ['تمزّق. بدون ضغينة.', 'سوري، كنت في طريقي.', 'ده اللي بيحصل لما تقف في الطريق.'], reflect: ['رجّعتلك هديتك.', 'شكرًا على الكرة. كريمة جدًا.', 'الارتداد: فن كوني قديم.'],
  enemy: ['ده شكله عدو. أو ديكور عدواني.', 'المجلس بعتلي ترحيب. بالأسلوب الصعب.'],
  dash: ['ده مش هروب. ده انتقال استراتيجي.', 'اندفاعة. مصطلح علمي لـ "جريت بسرعة".'],
  cp: ['علم. أنا رسميًا بقيت صاحب وطن.'],
};
let bub = null; const tips = new Set();
function say(t, d = 2.6) { bub = { t, d }; }
function tip(k) { if (tips.has(k) || (bub && bub.d > 1)) return; tips.add(k); say(pick(Q[k])); }
function talkUpdate(dt) { if (bub && (bub.d -= dt) <= 0) bub = null; }
function onDeath() { const m = { 5: 'm5', 10: 'm10', 20: 'm20', 40: 'm40' }[lvlDeaths]; say(m ? Q[m][0] : pick(Q.die), 3); }
function onWin() { if (!lvlDeaths) say(pick(runT < LEVELS[lvl].par ? Q.fast : Q.clean), 3); }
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
  [{ e: '🌌', c: 'في آخر المجرة عاش فويد: أصغر ثقب أسود، وأكترهم غرورًا.', s: 1 }, { e: '🌙', c: 'في يوم بلع قمر مش بتاعه. القمر كان تحت الضمان.', s: 1.2 }, { e: '⚖️', c: 'المجلس الكوني سحب منه الجاذبية. دلوقتي لازم يمشي. وهو معندوش رجلين.', s: .8 }],
  [{ e: '📜', c: 'شروط المجلس: ارجع ثلاثة أختام، وهنرجّعلك قوتك.', s: 1 }, { e: '🏯', c: 'الختم الأول في برج الغرور العالي. اللي بناه نسي السلالم.', s: .8 }, { e: '🧗', c: 'فويد هيتسلّق. الحاجة الوحيدة اللي مش في سيرته الذاتية.', s: 1.1 }],
  [{ e: '🕳️', c: 'الختم التاني ورا فراغ طويل مليان فخاخ.', s: 1 }, { e: '⚠️', c: 'على كل فخ لافتة: "الاستسلام متاح مجانًا".', s: .9 }, { e: '😐', c: 'فويد رفض العرض. بلطف أقل من اللازم.', s: 1.2 }],
  [{ e: '👁️', c: 'الختم التاني محروس. حرّاس المجلس بيتحركوا بالأوامر. فويد بيتحرك بالمزاج.', s: 1 }, { e: '☄️', c: 'ومعاهم مذنّبات مدرّبة. كلها تعرف اسمه، ولا واحد بيحبه.', s: .9 }, { e: '💥', c: 'فويد اكتشف إن الاندفاعة مش للهروب بس. هي كمان بتمزّق.', s: 1.2 }],
  [{ e: '🛡️', c: 'الختم التالت في قلب المجلس. وهما حطّوا لافتة: "ممنوع الدخول".', s: 1 }, { e: '🧿', c: 'فويد لقى درع قديم من أيام كان بيبلع المجرات. كان تحت الضمان برضه.', s: 1.1 }, { e: '🌐', c: 'الدرع بيستحمل ضربة واحدة. فويد بيستحمل أكتر، بس مش بيحب يعترف.', s: .9 }],
  [{ e: '👑', c: 'رئيس المجلس نزل بنفسه. بتاج، وبجدول مواعيد رسمي.', s: 1 }, { e: '⚖️', c: 'قال لفويد: استسلم. فويد فكّر لثانية. ثانية كاملة.', s: 1 }, { e: '🔥', c: 'اتفقوا إن الخلاف يتحل بطريقة حضارية: كرات نار.', s: 1.2 }],
  [{ e: '⏳', c: 'العالم التاني: مجرة الساعات. هنا الوقت مش بيمشي، بيجري ورا اللي يتأخر.', s: 1 }, { e: '⚙️', c: 'مناشير كونية بتروح وتيجي بجدول صارم. ومفيش عندها إجازات.', s: .9 }, { e: '🕳️', c: 'فويد اكتشف إن الثقب الأسود بيشوّه الزمن. أخيرًا حاجة تستاهل الغرور.', s: 1.2 }],
  [{ e: '🌪️', c: 'الختم الرابع جوّه عاصفة زمن. كل حاجة فيها أسرع من اللازم.', s: 1 }, { e: '⚡', c: 'المناشير بقت أكتر، والمسافات أقصر، والصبر أقل.', s: .9 }, { e: '📞', c: 'فويد بيحتفظ بقائمة شكاوى للمجلس. القائمة بقت أطول من المرحلة.', s: 1.1 }],
  [{ e: '🌀', c: 'العالم التالت: ثقوب دودية. المجلس بنى جدران، ونسي إن فويد أصله ثقب.', s: 1 }, { e: '🧱', c: 'الجدار سمكه ثلاث خانات. فويد شاف فيه فرصة، مش عقبة.', s: 1 }, { e: '✨', c: 'النفق الدودي: بيفتحه بين خانتين، ويقفله قبل ما حد يسأل.', s: 1.2 }],
  [{ e: '🕳️', c: 'الختم الخامس في آخر العالم. وبينه وبين فويد: كل حاجة بتكرهه.', s: 1 }, { e: '📊', c: 'فويد حسب احتمالات النجاة. الحسابات اتفقت على سؤال واحد: إزاي لسه عايش؟', s: .9 }, { e: '😈', c: 'قرر يكمل. مش شجاعة. عناد كوني.', s: 1.2 }],
];
let comic = null; const comicOn = () => !!comic && started;
function onLevelLoad(i) { bub = null; tips.clear(); comic = { i, p: 0, t: performance.now() }; if (i == 2) say('قدرة جديدة: الاندفاعة! الزر ⚡ على اليمين.', 5); if (i == 4) say('قدرة جديدة: الدرع الفقاعي! الزر 🛡️ على اليمين.', 5); if (i == 6) say('قدرة جديدة: تمدد الزمن! الزر ⏳ على اليمين.', 5); if (i == 8) say('قدرة جديدة: النفق الدودي! الزر ✦ فوق زر الاندفاعة.', 5); }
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
  mp.x = x; mp.y = y; mp.t = performance.now() / 1000; const R = Math.min(CW, CH) * .26;
  if (Math.hypot(x - CW / 2, y - CH * .52) > R * 1.1) return;
  pokes++; sq = 1; const now = mp.t;
  if (pokes % 5 == 0) { spin = 1; menuBub = { t: 'طعم الإصبع... مقبول.', u: now + 2.8 }; } else menuBub = { t: pick(MQ), u: now + 2.3 };
}
function menuRender() {
  const now = performance.now() / 1000; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(10,6,24,.9)'; ctx.fillRect(0, 0, CW, CH);
  const cx = CW / 2, cy = CH * .52, R = Math.min(CW, CH) * .26; let lx, ly;
  if (now - mp.t < 3) { lx = Math.max(-1, Math.min(1, (mp.x - cx) / (CW * .4))); ly = Math.max(-1, Math.min(1, (mp.y - cy) / (CH * .4))); } else { lx = Math.sin(now * .6); ly = Math.cos(now * .4) * .4; }
  sq = Math.max(0, sq - .035); spin = Math.max(0, spin - .022);
  if (!menuBub && now > nextQ) { menuBub = { t: pick(MI), u: now + 2.6 }; nextQ = now + 8; } if (menuBub && now > menuBub.u) menuBub = null;
  const glow = ctx.createRadialGradient(cx, cy, R * .3, cx, cy, R * 1.6); glow.addColorStop(0, 'rgba(120,70,255,.5)'); glow.addColorStop(1, 'rgba(120,70,255,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, CW, CH);
  const s = sq * Math.cos((1 - sq) * 14), blink = (now % 3.7) < .12 ? .82 : 1;
  ctx.save(); ctx.translate(cx + lx * R * .12, cy + ly * R * .08 + Math.sin(now * 2) * R * .04); ctx.rotate(lx * .1 + (1 - spin) * 6.283); ctx.scale(1 + s * .3, (1 - s * .3) * blink);
  if (sprite.complete) { const w = R * 2, h = w * sprite.naturalHeight / sprite.naturalWidth; ctx.drawImage(sprite, -w / 2, -h / 2, w, h); } ctx.restore();
  if (menuBub) { ctx.globalAlpha = Math.min(1, (menuBub.u - now) * 3); drawBubble(menuBub.t, cx, cy - R * 1.05); ctx.globalAlpha = 1; }
}
