'use strict';
/* VOID - personality layer (loaded BEFORE game.js; reads its globals at runtime). */
const pick = a => { if (!a._b || !a._b.length) { a._b = a.map((_, i) => i); for (let i = a._b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a._b[i], a._b[j]] = [a._b[j], a._b[i]]; } } return a[a._b.pop()]; };
function wrap(t, mw) { const l = []; let c = ''; for (const x of t.split(' ')) { const n = c ? c + ' ' + x : x; if (ctx.measureText(n).width > mw && c) { l.push(c); c = x; } else c = n; } l.push(c); return l; }

// ---------- Void's comments ----------
const Q = {
  die: ['أفق الحدث مش مسؤول عن الحوادث اللي بتحصل قبله.', 'اتحولت لمعلومة. والمعلومات بتتحفظ، حتى لو الكرامة بتتبخر.', 'ده مش موت. ده انتقال مؤقت لحالة طاقة أقل غرورًا.', 'سجّلوها: الزمكان اتلخبط، مش أنا.', 'المسمار ده معاه واسطة في المجلس.', 'كنت فاكر نفسي في Interstellar. طلعت في كارثة مصغرة.', 'النسبية بتقول إن كل حاجة نسبية. حتى الغباء.', 'كنت بحسب انحناء الفضاء ونسيت أحسب المسمار.', 'بلعت كواكب كاملة، وفاتني مسمار. المفارقة دي هتدخل التاريخ.', 'هو أنا مش المفروض أبلع الأشياء؟ ليه هي اللي بتبلعني؟', 'أنا مش بموت. أنا بتبعثر على نطاق واسع.', 'لو في حد بيصوّر، أنا مش موجود في اللقطة.', 'الجاذبية خانتني. أول مرة في تاريخ الكون.', 'ده كان تكتيك. تكتيك فاشل، بس تكتيك.', 'لو في فيلم عن حياتي، دي لقطة الإعلان اللي اتحذفت.', 'الكتلة بتتحفظ يا جماعة. الكرامة هي اللي ملهاش قانون.', 'أنا بطل فيلم خيال علمي، بس ميزانية الأمان خلصت.', 'الخطأ مش في الحساب. الخطأ إني صدقت إني هعدّي.'],
  m5: ['خمس موتات. دخلت رسميًا مرحلة نقد الذات الكوني.', 'خمسة؟ حتى النجوم بتموت أبطأ من كده.'],
  m10: ['عشر موتات. قانون الاحتمالات بدأ يتكسف مني.', 'عشرة. المسمار ده أكيد بياخد أجر عن كل زيارة.'],
  m20: ['عشرين موتة. لو ثقب أسود مات عشرين مرة، يبقى لسه ثقب ولا حفرة وخلاص؟', 'عشرين. حتى أفق الحدث بدأ يبصلي بشفقة.'],
  m40: ['أربعين. أنا مش بموت، أنا بجمع بيانات عن الألم بجودة عالية.', 'أربعين موتة. المجلس هيعمل لي تمثال من الإحباط.'],
  fast: ['دخلت وخرجت أسرع من الضوء اللي بيحاول يهرب مني.', 'سرعة مرعبة. حتى الزمن اضطر يستعجل عشان يلحقني.', 'أنا بتحرك زي فوتون، بس بكرامة أعلى.', 'ده كان سباق مع الزمكان. وكسبته بفارق شاشتين.', 'من غير تعب ولا موت. أنا مبهور من تعقيدي.', 'الكون سجّل رقم قياسي، والمجلس هيطعن فيه.'],
  clean: ['من غير ولا موتة. المسمار هيطلب نقل لقسم تاني.', 'نضيف. مفيش حتى جسيم متناثر.', 'مرحلة كاملة من غير ما أتحول لمعلومة. حاجة نادرة.', 'ولا خدش. فيه ثقوب سودا بتكسف الباقيين.'],
  echo: ['أنا من بعد تلات ثواني. وقفتنا دي مش بتعجبني.', 'الزمن بيمشي وإنت واقف. تحب أسيبه يكمل لوحده؟', 'أنا من المستقبل القريب. فيه مسمار قدامك، بس اتحرك الأول.', 'لو وقفت أكتر هتتحول لنقطة تفرّد. والتفرّد مش مضمون.', 'في كون موازي أنا لسه بتحرك. إنت في الكون ده بس اللي واقف.', 'كل ثانية وقوف بتزوّد كتلة الملل عندي.', 'الزمكان بينحني من الملل بقاله دقيقة.', 'ده أنا جاي أتريق عليك وأختفي. عمل نظيف.', 'وقفة تأمل مقبولة. بس الكون مش بيستنى حد.', 'الثقوب السودا مش بتقف. بتبلع بس. اتحرك وابلع.', 'حتى مجرة أندروميدا بتتحرك ناحيتنا. وإنت لأ.', 'أنا النسخة اللي بتتحرك. إنت النسخة اللي بتتفرج.'],
  spike: ['ده مسمار. لو اتجمع مع غيره هيتحول لمشكلة وجودية.', 'المسامير بتحب تفضل ثابتة. زي نظرية أينشتاين، بس أقل أناقة.', 'أنا بشفط الضوء، والمسمار ده بيشفط ثقتي.', 'ممكن أبلع المسمار ده؟ لأ؟ تمام، هتفاداه.', 'الشوك ده مش مرحّب بيا. عادي، أنا كمان مش مرحّب بالشوك.'],
  wall: ['بتسلّق الحيطة زي ما الضوء بيتسلّق الانحناء. بس أنا بتعب.', 'قفز الحيطة. ميكانيكا كمّية غير معتمدة.', 'حيطة بتقاومني؟ أنا حرفيًا بحنيها.'],
  bounce: ['نطّاطة. أخيرًا حاجة بترد على جاذبيتي بنفس الأسلوب.', 'ده مش قفز. ده تحدي صغير للجاذبية، وأنا الفايز.', 'مرجحة كونية بالمجان. أقبلها.'],
  crumble: ['الأرض بتتفتت بثقة. غريبة، دي عادة شغلتي أنا.', 'الأرض بتتحلل. أنا بتفرج بس على فكرة الاحتمال.', 'منصة بتمشي من تحت رجلي. أنا ماليش رجلين أصلًا.'],
  cp: ['مجرة صغيرة! دي حضارة كاملة، وأنا مش هبلعها. المرة دي.', 'نقطة حفظ على شكل مجرة. المجلس بيحاول يراضيني بالحلويات.', 'مجرة حلزونية بتلف لوحدها. أنا بقيت أغير.', 'دي مجرة بتحميني. أول مرة في الكون حد يعمل كده.', 'نقطة رجوع كونية. لو متّ هتلاقيني هنا، بغروري سليم.', 'ضوء ناعم ونجوم صغيرة بتلف. أنا مش هبلع. أنا بس هعدّي.', 'المجرة دي صغيرة بس بتحبني. مرحّب بيها.'],
  dash: ['اندفاعة! الزمكان لسه بيحاول يحسب مسافتي.', 'ده مش هروب. ده انتقال استراتيجي بتسارع.', 'سرعة محترمة. أنا حتى شفت نفسي من الخلف.', 'بلعت المسافة. والجوع لسه باقي.', 'التمزيق شغال. بس عليهم هما، مش عليا.'],
  kill: ['تمزيق. بدون ضغينة، لكن بكل ترحيب.', 'سوري، دخلت أفق الحدث بتاعي من غير موعد.', 'ده اللي بيحصل لما تقف في طريق كتلة بدأت تفقد صبرها.', 'اتحول لمعلومة. معلومة قصيرة وغير مفيدة.', 'كان لازم تعدّي بالأدب. أنا ثقب أسود، مش مطب.', 'بقى طيف في أفق الحدث. شكله مرتاح.'],
  reflect: ['رجّعتلك الكورة. ده أسلوب كوني في رد الهدايا.', 'الارتداد فن قديم، عمره من أول انفجار عظيم.', 'عدّيتها من أفق الحدث ورجّعتها بنفس الفرحة.', 'أنا بوفّر الطاقة. الأذى بيرجع للمرسل.', 'الحرّاس بيهدوني كور، وأنا برجّعها بخصم الضرايب.'],
  enemy: ['العدو ده بيبصلي بحقد. أنا بس بلعت عيد ميلاده السنة اللي فاتت.', 'المجلس بيشتكي إني بشفط كل حاجة. دي مش شكوى، دي مواصفات.', 'كلهم زعلانين مني. الثقوب السودا المفروض تتقابل بالتصفيق.', 'هما مش فاهمين إني ببلع الحاجات الحلوة، والوحشة، وأي حاجة.', 'ده الحارس اللي بلعت كوكبه الأسبوع اللي فات. هيفضل يفكرني.', 'كل عدو هنا عنده سبب شخصي. أنا مش بفتكر الأسباب، بفتكر الوجبات.', 'نجمة صغيرة بتتحرك بنظام. أنا جاي أقلب نظامها كمان.'],
  shield: ['الدرع اشتغل. أنا مبهور من استعدادي.', 'ضربة اتبلعت في أفق الحدث. أنا بصراحة أحسن منهم.', 'مش وقت أموت. عندي جدول زمني بالمليارات.', 'درع فقاعي: أفق حدث نظيف ومتنقّل.', 'ده مش ضعف. ده ذكاء كوني متخفّي في بالونة.'],
  time: ['الزمن اتبطّأ. أنا بس مستمر بنفس الغرور.', 'مش بوقف الزمن. بقنعه ياخد وقته.', 'تمدد زمني: عشان تتعلموا إن فيه ناس أسرع مني، بس مش كتير.', 'المنشار دلوقتي بيتحرك زي الأرشيف الحكومي.', 'ده تمدد زمن حقيقي. أينشتاين لو شافه هيقول: أنا قلت كده.'],
  blink: ['فتحت نفق. الحيطة لسه بتفكر في اللي حصل.', 'المسافة وهم. وأنا خبير أوهام.', 'ثقب دودي صغير. زي خرم في الجيب، بس كوني.', 'اتنقلت خمس خانات. لو حد سأل، كنت هنا طول الوقت.', 'الحيطة اتخطّت بنجاح. من غير ما أستأذن.'],
  boss: ['ضربة قوية. بس لسه التاج سليم.', 'الزعيم اتخدش. هيقول إنه اتجاهل.', 'ده اسمه ارتداد. بأدب.', 'ضربة صغيرة لهيبة كبيرة.'],
  bossdie: ['الختم التاني في جيبي. المجلس يتفضل يطبع رخصة جديدة.', 'الزعيم دخل أفق الحدث. معلش، حصل.'],
  bossdie2: ['الختم الرابع جاهز. والساعة اتأخرت لأول مرة في تاريخها.', 'الوقت وقف. بس بعد ما أنا خلّصت، مش قبل.'],
};
let bub = null; const tips = new Set();
function say(t, d = 2.6) { bub = { t, d }; }
function tip(k) { if (tips.has(k) || (bub && bub.d > 1)) return; tips.add(k); say(pick(Q[k])); }
function talkUpdate(dt) { if (bub && (bub.d -= dt) <= 0) bub = null; }
function onDeath() { const m = { 5: 'm5', 10: 'm10', 20: 'm20', 40: 'm40' }[lvlDeaths]; say(pick(m ? Q[m] : Q.die), 3); }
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
let comic = null; const comicOn = () => !!comic && started;
function onLevelLoad(i) { bub = null; tips.clear(); comic = { i, p: 0, t: performance.now() }; if (i == 2) say('قدرة جديدة: الاندفاعة! الزر ⚡ على اليمين.', 5); if (i == 4) say('قدرة جديدة: الدرع الفقاعي! الزر 🛡️ على اليمين.', 5); if (i == 6) say('قدرة جديدة: تمدد الزمن! الزر ⏳ على اليمين.', 5); if (i == 9) say('قدرة جديدة: النفق الدودي! الزر ✦ فوق زر الاندفاعة.', 5); }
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
  pokes++; sq = 1; const now = mp.t;
  if (pokes % 5 == 0) { spin = 1; menuBub = { t: 'طعم الإصبع... مقبول.', u: now + 2.8 }; } else menuBub = { t: pick(MQ), u: now + 2.3 };
}
function menuRender() {
  const now = performance.now() / 1000; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(10,6,24,.9)'; ctx.fillRect(0, 0, CW, CH);
  const cx = CW / 2, cy = CH * .5, R = Math.min(CW, CH) * .21; let lx, ly;
  if (now - mp.t < 3) { lx = Math.max(-1, Math.min(1, (mp.x - cx) / (CW * .4))); ly = Math.max(-1, Math.min(1, (mp.y - cy) / (CH * .4))); } else { lx = Math.sin(now * .6); ly = Math.cos(now * .4) * .4; }
  sq = Math.max(0, sq - .035); spin = Math.max(0, spin - .022);
  if (!menuBub && now > nextQ) { menuBub = { t: pick(MI), u: now + 2.6 }; nextQ = now + 8; } if (menuBub && now > menuBub.u) menuBub = null;
  const glow = ctx.createRadialGradient(cx, cy, R * .3, cx, cy, R * 1.6); glow.addColorStop(0, 'rgba(120,70,255,.5)'); glow.addColorStop(1, 'rgba(120,70,255,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, CW, CH);
  const s = sq * Math.cos((1 - sq) * 14), blink = (now % 3.7) < .12 ? .82 : 1;
  ctx.save(); ctx.translate(cx + lx * R * .12, cy + ly * R * .08 + Math.sin(now * 2) * R * .04); ctx.rotate(lx * .1 + (1 - spin) * 6.283); ctx.scale(1 + s * .3, (1 - s * .3) * blink);
  if (sprite.complete) { const w = R * 2, h = w * sprite.naturalHeight / sprite.naturalWidth; ctx.drawImage(sprite, -w / 2, -h / 2, w, h); } ctx.restore();
  if (menuBub) { ctx.globalAlpha = Math.min(1, (menuBub.u - now) * 3); drawBubble(menuBub.t, cx, cy - R * 1.05); ctx.globalAlpha = 1; }
}

// ---------- Screens: level map, replay of all attempts, result with stars ----------
const BOSS = [5, 8]; let btns = [], rp = null, res = null, hdrTaps = 0;
function uiBtn(x, y, w, h, txt, fn) { ctx.fillStyle = '#2a1458'; ctx.strokeStyle = '#b07cff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.min(20, h * .42)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + w / 2, y + h / 2); btns.push({ x, y, w, h, fn }); }
function toResult() { scr = 'result'; res.t0 = performance.now() / 1000; }
function scrTap(x, y) {
  if (scr == 'menu') return menuTap(x, y);
  if (scr == 'replay') return toResult();
  if (scr == 'map' && y < CH * .16 && ++hdrTaps >= 5) { maxLv = LEVELS.length - 1; save(); return; }
  for (const b of btns) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.fn();
}
function endLevel() {
  const par = LEVELS[lvl].par, st = runT <= par ? 3 : runT <= par * 1.6 ? 2 : 1, old = prog[lvl] || { s: 0, t: 1e9 };
  prog[lvl] = { s: Math.max(old.s, st), t: Math.min(old.t, runT) }; maxLv = Math.max(maxLv, Math.min(lvl + 1, LEVELS.length - 1)); save();
  attempts.push(cur); res = { st, t: runT, d: lvlDeaths, i: lvl, best: runT <= old.t, t0: 0 }; rp = { t: 0, l: 0 }; started = false;
  if (attempts.length > 1) scr = 'replay'; else toResult();
}
function mapRender() {
  btns = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(8,4,22,.96)'; ctx.fillRect(0, 0, CW, CH);
  const now = performance.now() / 1000, n = LEVELS.length, cols = 6, r = Math.min(CW / 16, CH / 6), gx = (CW - r * 2) / (cols - 1) * .86;
  ctx.fillStyle = '#e9ddff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.font = `bold ${Math.max(18, CH * .06)}px system-ui`; ctx.fillText('خريطة الكون', CW / 2, CH * .09);
  ctx.font = `${Math.max(12, CH * .035)}px system-ui`; ctx.textAlign = 'left'; ctx.fillText(`☠ ${deaths}`, 16, CH * .09);
  const pos = i => { const row = Math.floor(i / cols), c = i % cols, cc = row % 2 ? cols - 1 - c : c; return { x: CW / 2 + (cc - (cols - 1) / 2) * gx, y: CH * (.36 + row * .3) }; };
  ctx.strokeStyle = 'rgba(176,124,255,.4)'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath(); for (let i = 0; i < n; i++) { const p = pos(i); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); ctx.setLineDash([]);
  ctx.textAlign = 'center';
  for (let i = 0; i < n; i++) {
    const p = pos(i), open = i <= maxLv, boss = BOSS.includes(i), sv = prog[i] ? prog[i].s : 0;
    ctx.fillStyle = open ? (boss ? '#5a1a3a' : '#3a1d7a') : '#1b1530'; ctx.strokeStyle = open ? (boss ? '#ff6b8f' : '#b07cff') : '#3a3358'; ctx.lineWidth = i == maxLv ? 4 + Math.sin(now * 4) * 2 : 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = `bold ${r * .8}px system-ui`; ctx.fillText(open ? (boss ? '👑' : i + 1) : '🔒', p.x, p.y);
    if (open) {
      ctx.font = `${r * .5}px system-ui`; ctx.fillStyle = '#ffd36b'; ctx.fillText('★'.repeat(sv) + '☆'.repeat(3 - sv), p.x, p.y + r * 1.35);
      ctx.fillStyle = '#cdbfff'; ctx.font = `${r * .4}px system-ui`; ctx.fillText(LEVELS[i].n, p.x, p.y - r * 1.3); btns.push({ x: p.x - r, y: p.y - r, w: r * 2, h: r * 2, fn: () => load(i) });
    }
  }
}
function resultRender() {
  btns = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(8,4,22,.95)'; ctx.fillRect(0, 0, CW, CH);
  const now = performance.now() / 1000, f = CH * .06; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e9ddff'; ctx.font = `bold ${f * 1.2}px system-ui`; ctx.fillText(`${LEVELS[res.i].n} — خلصت!`, CW / 2, CH * .15);
  for (let k = 0; k < 3; k++) { const on = k < res.st, a = Math.min(1, Math.max(0, (now - res.t0 - k * .35) * 4)); ctx.globalAlpha = a; ctx.font = `${f * 3.2 * (on ? 1 + (1 - a) * .6 : 1)}px system-ui`; ctx.fillStyle = on ? '#ffd36b' : '#3a3358'; ctx.fillText('★', CW / 2 + (k - 1) * f * 3.4, CH * .38); }
  ctx.globalAlpha = 1; ctx.font = `${f * .75}px system-ui`; ctx.fillStyle = '#cdbfff'; ctx.fillText(`الوقت ${res.t.toFixed(1)} ث${res.best ? ' (رقم جديد!)' : ''}   •   الموتات ${res.d}   •   الهدف ${LEVELS[res.i].par} ث`, CW / 2, CH * .58);
  const w = Math.min(CW * .25, 240), h = CH * .12, y = CH * .74;
  uiBtn(CW / 2 - w * 1.6, y, w, h, 'المراحل', () => { scr = 'map'; }); uiBtn(CW / 2 - w / 2, y, w, h, 'إعادة', () => load(res.i)); if (res.i + 1 < LEVELS.length) uiBtn(CW / 2 + w * .6, y, w, h, 'التالية ▶', () => load(res.i + 1));
}
function replayRender() {
  const now = performance.now() / 1000, dt = Math.min(.1, now - (rp.l || now)); rp.l = now; rp.t += dt;
  const win = attempts[attempts.length - 1], spd = Math.max(1, win.length / 20 / 8), ix = Math.floor(rp.t * spd * 20), asp = sprite.naturalHeight / sprite.naturalWidth;
  ctx.setTransform(DPR * T, 0, 0, DPR * T, -cam.x * T * DPR, -cam.y * T * DPR);
  attempts.forEach((a, k) => {
    if (!a.length) return; const g = a[Math.min(a.length - 1, ix)], isW = k == attempts.length - 1;
    if (ix >= a.length - 1 && !isW) { ctx.strokeStyle = 'rgba(255,120,170,.7)'; ctx.lineWidth = .06; ctx.beginPath(); ctx.moveTo(g[0] + .2, g[1] + .2); ctx.lineTo(g[0] + .6, g[1] + .6); ctx.moveTo(g[0] + .6, g[1] + .2); ctx.lineTo(g[0] + .2, g[1] + .6); ctx.stroke(); return; }
    ctx.globalAlpha = isW ? 1 : .28; ctx.drawImage(sprite, g[0] + .4 - .75, g[1] + .8 - 1.5 + .12, 1.5, 1.5 * asp);
  });
  ctx.globalAlpha = 1; const g = win[Math.min(win.length - 1, ix)], vw = CW / T;
  cam.x += ((W <= vw ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, g[0] - vw / 2))) - cam.x) * .15; cam.y += ((H <= 12 ? (H - 12) / 2 : Math.max(0, Math.min(H - 12, g[1] - 6))) - cam.y) * .15;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#e9ddff'; ctx.font = `bold ${Math.max(14, CH * .045)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(`كل محاولاتك مع بعض (${attempts.length}) — الأشباح هي موتاتك السابقة`, CW / 2, 14); ctx.font = '14px system-ui'; ctx.fillText('اضغط للتخطي', CW / 2, CH - 30);
  if (ix > win.length + 20) toResult();
}
