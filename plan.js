/* ===== «ابدأ مذاكرة من الآن» — ماسح تحديد المستوى + توليد خطة مخصصة ===== */
(function () {
  'use strict';

  var STORE = 'golden-guide-plan-v1';
  var EXAM = new Date('2027-01-16T09:00:00+02:00');
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAYNAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  var BRANCHES = {
    tabir: { name: 'التعبير', grade: 7, tab: 't-tabir' },
    qira:  { name: 'القراءة', grade: 11, tab: 't-qira' },
    nusus: { name: 'النصوص', grade: 10, tab: 't-nusus' },
    nahw:  { name: 'النحو',   grade: 8,  tab: 't-nahw' },
    khat:  { name: 'الخط',    grade: 2,  tab: 't-khat' },
    imla:  { name: 'الإملاء', grade: 2,  tab: 't-imla' }
  };
  var ORDER = ['qira', 'nusus', 'nahw', 'tabir', 'khat', 'imla'];

  var QUESTIONS = [
    { id: 'level', n: 1, q: 'كيف تصف مستواك الحالي في اللغة العربية؟', type: 'single', required: true, opts: [
      { v: 'beginner',      t: 'مبتدئ', d: ' بدأت المراجعة متأخرًا أو الأساس غير متين' },
      { v: 'intermediate',  t: 'متوسط', d: 'المنهج واضح لي لكني أخطئ في الفخاخ' },
      { v: 'advanced',      t: 'متقدم', d: 'أراجع وأريد ضبط التفاصيل وسرعة الإجابة' }
    ]},
    { id: 'branches', n: 2, q: 'ما الفروع التي تجدها الأصعب؟', type: 'multi',
      hint: 'اختر فرعًا واحدًا أو أكثر — أو اتركها فارغة وسأحدّد أولويتك وفق مستواك',
      opts: ORDER.map(function (k) { return { v: k, t: BRANCHES[k].name, d: 'وزن الدرجة في الورقة: ' + BRANCHES[k].grade }; }) },
    { id: 'daily', n: 3, q: 'كم وقتًا تستطيع تخصيصه يوميًا للغة العربية؟', type: 'single', required: true, opts: [
      { v: '40',  t: '30–45 دقيقة',   d: 'وقت مضغوط — سنركّز على الأهم أولًا' },
      { v: '75',  t: '60–90 دقيقة',   d: 'المعدل الموصى به في خطة الإنقاذ' },
      { v: '120', t: 'ساعتان أو أكثر', d: 'وقت وفير — محاكاة أكثف ونتيجة أسرع' }
    ]},
    { id: 'models', n: 4, q: 'هل سبق لك حل نماذج بوكليت كاملة؟', type: 'single', required: true, opts: [
      { v: '0', t: 'لا — أول مرة',      d: 'سنبدأ بنموذج واحد للتعوّد ثم نزيد' },
      { v: '1', t: 'مرة أو مرتين',      d: 'أساس جيد — نوسّع الممارسة بانتظام' },
      { v: '3', t: '3 نماذج أو أكثر',   d: 'ممتاز — سنركّز على السرعة والمراجعة' }
    ]}
  ];

  var answers = null;
  var els = {};

  /* ---------- أدوات ---------- */
  function daysLeft() {
    return Math.ceil((EXAM.getTime() - Date.now()) / 86400000);
  }
  function fmtDate(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  function fmtRange(a, b) {
    if (a.getMonth() === b.getMonth()) return a.getDate() + '–' + b.getDate() + ' ' + MONTHS[b.getMonth()];
    return fmtDate(a) + ' — ' + fmtDate(b);
  }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function startOfToday() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function svg(path, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
  }
  var IC = {
    bolt: '<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    cal: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 17h10v4H7z"/>',
    edit: '<path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };

  /* ---------- تحديد الأولويات ---------- */
  function pickWeak(a) {
    if (a.branches && a.branches.length) return a.branches.slice();
    if (a.level === 'beginner') return ['nahw', 'imla', 'tabir'];
    if (a.level === 'intermediate') return ['nahw', 'imla'];
    return ['qira', 'nusus']; // متقدم: ركّز على الأعلى درجة لضمان الكاملة
  }
  function levelName(v) {
    return v === 'beginner' ? 'مبتدئ' : v === 'advanced' ? 'متقدم' : 'متوسط';
  }

  /* ---------- توليد المراحل ---------- */
  function buildPhases(a, weak, days) {
    var today = startOfToday();
    var last = new Date(EXAM.getTime()); last.setHours(0, 0, 0, 0);
    last = addDays(last, -1); // 15 يناير ليلة الامتحان
    var span = Math.max(1, Math.round((last - today) / 86400000)); // أيام فعلية حتى 15 يناير
    var phases = [];

    var nightTask = {
      title: 'ليلة الامتحان — الجمعة 15 يناير',
      tasks: [
        'مراجعة «دفتر الأخطاء المتكررة» فقط — بلا أي مصدر جديد',
        'خرائط المشتقات الستة + جدول فخاخ النحو + قواعد الإملاء الأربع',
        'تجهيز الحقيبة (القلمان + بطاقة الجلوس) ثم نوم مبكر 7–8 ساعات'
      ],
      note: 'الجدول الكامل لفترات اليوم في قسم «لوحة إنجاز ليلة الامتحان».',
      goto: '#s3'
    };

    if (days >= 20) {
      var p1 = Math.max(4, Math.round(span * 0.30));
      var p2 = Math.round(span * 0.30);
      var p3 = Math.max(2, span - p1 - p2 - 1);
      phases = [
        { title: 'التأسيس: المشتقات والثوابت', from: 0, to: p1 - 1,
          tasks: [
            'خريطة المشتقات الستة حفظًا وتطبيقًا (اسم الفاعل أولًا)',
            'جدول أخطر فخاخ النحو — حل قطع قصيرة يوميًا',
            'قواعد الإملاء الأربع (الألف اللينة والهمزات)',
            'افتح «دفتر الأخطاء» وسجّل كل خطأ من اليوم الأول'
          ],
          note: a.level === 'beginner' ? 'أنت مبتدئ: خصص أول ' + p1 + ' يومًا للأساس فقط — لا تسرع إلى النماذج قبل تثبيت المشتقات.' : 'الأساس أولًا: خطأ المشتقات يكلفك 8 درجات كاملة.',
          goto: '#s2' },
        { title: 'فروعك الأصعب أولًا', from: p1, to: p1 + p2 - 1,
          tasks: [
            'تركيز مكثف على: ' + weak.map(function (k) { return BRANCHES[k].name; }).join('، '),
            'حفظ نصوص المنهج الستة (الصداقة، خير جليس، تحية للشباب، تاج الفضائل، اصنع بيدك مجدك)',
            'قوالب التعبير: التقرير الصحفي + النص الإقناعي 3 فقرات',
            'ورشة خط النسخ والرقعة: 5 جمل يوميًا'
          ],
          note: 'قاعدة 20/80: الفروع التي تجدها صعبة تحمل الدرجات الكبرى في خطتك.',
          goto: '#s2' },
        { title: 'المحاكاة الفعلية بالمؤقت', from: p1 + p2, to: p1 + p2 + p3,
          tasks: [
            a.models === '0' ? 'ابدأ بنموذج واحد فقط للتعوّد على الزمن، ثم ازد' : (a.models === '1' ? 'نماذج بوكليت كاملة يوميًا بالمؤقت (9:00–11:30 تخيلًا)' : 'نماذج يومية مع تركيز على سرعة الإجابة والمراجعة'),
            'تصحيح فوري وتسجيل كل خطأ في «دفتر الأخطاء المتكررة»',
            'تدريب تقسيم الوقت: قراءة 25 + نصوص 25 + نحو 25 + تعبير 30'
          ],
          note: 'الدرجة في البروفة مؤشر لوقتك لا حكم على مستواك.',
          goto: '#s3' },
        Object.assign({ from: span - 1, to: span - 1 }, nightTask)
      ];
    } else if (days >= 8) {
      var q1 = Math.max(2, Math.round(span * 0.40));
      var q2 = Math.max(2, span - q1 - 1);
      phases = [
        { title: 'تركيز 20/80 على الدرجات الكبرى', from: 0, to: q1 - 1,
          tasks: [
            'الأولوية: ' + weak.map(function (k) { return BRANCHES[k].name; }).join('، ') + ' (وفق وزن درجاتها)',
            'المشتقات + الفخاخ + الإملاء: مراجعة الجداول في هذا الدليل',
            'قوالب التعبير والخط — حفظ وتطبيق قصير يوميًا'
          ],
          note: 'الوقت محدود: ' + days + ' يومًا فقط — نبدأ من الأعلى عائدًا ولا نبدأ من الصفر.',
          goto: '#s2' },
        { title: 'محاكاة يومية + تصحيح', from: q1, to: q1 + q2 - 1,
          tasks: [
            'نموذج بوكليت كامل كل يوم بالمؤقت أو نصفان في اليوم عند ضيق الوقت',
            'تصحيح فوري + مراجعة أخطاء اليوم قبل النوم',
            'إغلاق «دفتر الأخطاء» تدريجيًا: كل خطأ مكتوب لا يتكرر'
          ],
          note: 'المراجعة من دفترك أهم من أي مصدر جديد.',
          goto: '#s3' },
        Object.assign({ from: span - 1, to: span - 1 }, nightTask)
      ];
    } else {
      /* الطوارئ: الترتيب الثابت من زر الإنقاذ — يومًا بيوم */
      var seq = [
        { t: 'المشتقات وفخاخ النحو — 8 درجات', k: ['احفظ جدول المشتقات الستة وجدول الفخاخ', 'حل 6 قطع نحو من النماذج الاسترشادية'], goto: '#s2' },
        { t: 'الدرجات المضمونة — 11 درجة', k: ['قوالب التعبير: التقرير + الإقناع 3 فقرات', 'قواعد الخط (نسخ ورقعة) + جدول الإملاء المختصر'], goto: '#s2' },
        { t: 'النصوص والقراءة — 21 درجة', k: ['راجع نصوص المنهج الستة', 'علاقات الجمل + الحقيقة والرأي + العاطفة + سر الجمال'], goto: '#s2' },
        { t: 'المحاكاة الفعلية', k: ['حل نماذج بوكليت كاملة بزمن حقيقي', 'تصحيح فوري للأخطاء'], goto: '#s3' }
      ];
      var total = Math.max(1, span);
      var cursor = 0;
      for (var i = 0; i < seq.length && cursor < total - 1; i++) {
        var take = Math.max(1, Math.floor((total - 1) / (seq.length - i)));
        if (i === seq.length - 1) take = total - 1 - cursor;
        var end = Math.min(total - 2, cursor + take - 1);
        if (end < cursor) break;
        phases.push({ title: seq[i].t, from: cursor, to: end, tasks: seq[i].k, goto: seq[i].goto,
          note: i === 0 ? 'خطة الطوارئ بقاعدة 20/80 — الترتيب ثابت لا يُغيَّر.' : '' });
        cursor = end + 1;
      }
      phases.push(Object.assign({ from: total - 1, to: total - 1 }, nightTask));
    }

    /* تحويل فترات الأيام إلى تواريخ */
    var start = addDays(today, 1); // يبدأ غدًا
    phases.forEach(function (p) {
      p.range = fmtRange(addDays(start, p.from), addDays(start, p.to));
      p.len = (p.to - p.from + 1);
    });
    return phases;
  }

  /* ---------- جدول اليوم النموذجي ---------- */
  function buildDaily(a, weak, days) {
    var daily = parseInt(a.daily, 10);
    var reserve = Math.max(5, Math.round(daily * 0.10)); // دفتر الأخطاء والمراجعة
    var pool = daily - reserve;
    var weights = {};
    ORDER.forEach(function (k) {
      var w = BRANCHES[k].grade;
      if (weak.indexOf(k) !== -1) w = w * 2.6;
      if (days < 8 && (k === 'khat' || k === 'imla')) w = w * 1.4; // طوارئ: الإملاء والخط سريعو الربح
      weights[k] = w;
    });
    var sum = ORDER.reduce(function (s, k) { return s + weights[k]; }, 0);
    var rows = ORDER.map(function (k) {
      var min = Math.max(2, Math.round(pool * weights[k] / sum));
      return { key: k, name: BRANCHES[k].name, min: min, weak: weak.indexOf(k) !== -1, tab: BRANCHES[k].tab };
    }).sort(function (x, y) { return y.min - x.min; });
    /* موازنة المجموع على pool */
    var diff = pool - rows.reduce(function (s, r) { return s + r.min; }, 0);
    rows[0].min = Math.max(2, rows[0].min + diff);
    rows.push({ key: '_rev', name: 'دفتر الأخطاء', min: reserve, weak: false, tab: null, isRev: true });
    return rows;
  }

  /* ---------- أول خطوات اليوم ---------- */
  function firstSteps(a, weak, dailyRows, days) {
    var top = weak[0];
    var topRow = dailyRows.filter(function (r) { return r.key === top; })[0] || dailyRows[0];
    var steps = [
      'ابدأ اليوم بـ<b>' + topRow.name + '</b> لمدة <b>' + topRow.min + ' دقيقة</b> وفق الجدول أدناه — أهم فرع لديك حاليًا.',
      'افتح <b>دفتر الأخطاء</b> (ورقة جديدة اليوم) واكتب فيه كل خطأ تقابله — من اليوم حتى 14 يناير.',
      days < 8
        ? 'اختم يومك بـ<b>10 دقائق مراجعة</b> لجدول الفخاخ + قواعد الإملاء — ثم غدًا نكمل الترتيب.'
        : 'اختم يومك بـ<b>10 دقائق مراجعة</b> لدفتر الأخطاء وتسجيل ما تعلمته.'
    ];
    return steps;
  }

  /* ---------- بناء كامل الخطة ---------- */
  function buildPlan(a) {
    var days = daysLeft();
    var weak = pickWeak(a);
    var phases = days > 0 ? buildPhases(a, weak, days) : [];
    var dailyRows = buildDaily(a, weak, Math.max(1, days));
    return {
      days: days, weak: weak, phases: phases,
      daily: dailyRows, first: firstSteps(a, weak, dailyRows, days),
      dailyMin: parseInt(a.daily, 10),
      level: a.level, models: a.models
    };
  }

  /* ---------- عرض النافذة ---------- */
  function ensureModal() {
    if (els.overlay) return els.overlay;
    var ov = el('div', 'plan-overlay');
    ov.innerHTML =
      '<div class="plan-modal" role="dialog" aria-modal="true" aria-label="خطتك المخصصة">' +
        '<div class="plan-head">' +
          '<h3>' + svg(IC.bolt, 2.2) + ' خطة مذاكرة مخصصة لك</h3>' +
          '<p>مبنية على إجاباتك + الوقت المتبقي فعلًا حتى لجنة السبت 16 يناير 2027م</p>' +
          '<button class="x" type="button" aria-label="إغلاق">✕</button>' +
          '<div class="plan-steps"><span class="st on" data-st="1">1 · تحديد المستوى</span><span class="st" data-st="2">2 · خطتك</span></div>' +
        '</div>' +
        '<div class="plan-body"></div>' +
      '</div>';
    document.body.appendChild(ov);
    els.overlay = ov;
    els.body = ov.querySelector('.plan-body');
    ov.querySelector('.x').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('open')) close(); });
    return ov;
  }

  function setStep(n) {
    els.overlay.querySelectorAll('.plan-steps .st').forEach(function (s) {
      s.classList.toggle('on', +s.dataset.st === n);
    });
  }

  function open() {
    ensureModal();
    els.overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    document.body.classList.add('plan-open');
    if (answers) renderPlan(answers); else renderQuestions();
  }
  function close() {
    if (!els.overlay) return;
    els.overlay.classList.remove('open');
    document.body.style.overflow = '';
    document.body.classList.remove('plan-open');
  }

  /* ---------- شاشة الأسئلة ---------- */
  function renderQuestions() {
    setStep(1);
    var h = '';
    QUESTIONS.forEach(function (q) {
      h += '<div class="pq"><div class="qt"><span class="n">' + q.n + '</span> ' + q.q + '</div>';
      if (q.hint) h += '<div class="hint">' + q.hint + '</div>';
      h += '<div class="popts" data-q="' + q.id + '" data-type="' + q.type + '">';
      q.opts.forEach(function (o) {
        var sel = answers && (
          q.type === 'multi' ? (answers[q.id] || []).indexOf(o.v) !== -1 : answers[q.id] === o.v);
        h += '<button type="button" class="popt' + (sel ? ' sel' : '') + '" data-v="' + o.v + '">' +
             '<b>' + o.t + '</b><small>' + o.d + '</small></button>';
      });
      h += '</div></div>';
    });
    h += '<div class="plan-warn" id="planWarn">أكمل الأسئلة المطلوبة (المستوى، الوقت، النماذج) أولًا ✓</div>';
    h += '<button class="plan-go" id="planGo" type="button">' + svg(IC.target, 2.2) + ' أنشئ خطتي الآن</button>';
    els.body.innerHTML = h;

    els.body.querySelectorAll('.popts').forEach(function (box) {
      box.addEventListener('click', function (e) {
        var btn = e.target.closest('.popt');
        if (!btn) return;
        if (box.dataset.type === 'single') {
          box.querySelectorAll('.popt').forEach(function (b) { b.classList.remove('sel'); });
          btn.classList.add('sel');
        } else {
          btn.classList.toggle('sel');
        }
        document.getElementById('planWarn').classList.remove('show');
      });
    });
    document.getElementById('planGo').addEventListener('click', function () {
      var a = {};
      var ok = true;
      els.body.querySelectorAll('.popts').forEach(function (box) {
        var id = box.dataset.q;
        var sels = Array.prototype.map.call(box.querySelectorAll('.popt.sel'), function (b) { return b.dataset.v; });
        if (box.dataset.type === 'multi') { a[id] = sels; return; }
        a[id] = sels[0] || null;
        var q = QUESTIONS.filter(function (x) { return x.id === id; })[0];
        if (q.required && !a[id]) ok = false;
      });
      if (!ok) { document.getElementById('planWarn').classList.add('show'); return; }
      answers = a;
      try { localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) {}
      renderPlan(a);
    });
    els.body.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- شاشة الخطة ---------- */
  function renderPlan(a) {
    setStep(2);
    var p = buildPlan(a);
    var h = '';

    if (p.days <= 0) {
      h = '<div class="pnote-end" style="font-size:17px; padding:26px;">انطلقت اللجنة اليوم — بالتوفيق! 🌙<br>راجع «دفتر الأخطاء» وارتاح.</div>' +
          '<div class="plan-actions"><button class="pa linkx" data-act="again" type="button">إغلاق</button></div>';
      els.body.innerHTML = h;
      bindActions();
      return;
    }

    h += '<div class="pchips">' +
      '<span class="pchip warm">' + svg(IC.cal) + ' ' + p.days + ' يومًا متبقية حتى الامتحان</span>' +
      '<span class="pchip">' + svg(IC.clock) + ' ' + p.dailyMin + ' دقيقة يوميًا</span>' +
      '<span class="pchip">' + svg(IC.list) + ' ' + p.phases.length + ' مراحل مرتّبة بالتاريخ</span>' +
      '<span class="pchip warm">' + svg(IC.target) + ' أولويتك: ' + p.weak.map(function (k) { return BRANCHES[k].name; }).join('، ') + '</span>' +
      '<span class="pchip">مستواك: ' + levelName(p.level) + '</span>' +
    '</div>';

    h += '<div class="psec-t"><span class="ic">' + svg(IC.cal) + '</span> مراحل خطتك بالتواريخ</div>';
    p.phases.forEach(function (ph, i) {
      var color = i === p.phases.length - 1 ? '#C08552' : (i === 0 ? '#3E5C50' : '#4E7B6A');
      h += '<div class="pph" style="--pc:' + color + '">' +
        '<span class="pr">' + ph.range + ' · ' + ph.len + ' يوم' + (ph.len > 2 ? 'ات' : '') + '</span>' +
        '<div class="pt">' + ph.title + '</div><ul>' +
        ph.tasks.map(function (t) { return '<li>' + t + '</li>'; }).join('') +
        '</ul>' + (ph.note ? '<div class="pn">💡 ' + ph.note + '</div>' : '') + '</div>';
    });

    h += '<div class="psec-t"><span class="ic">' + svg(IC.clock) + '</span> جدول اليوم النموذجي — ' + p.dailyMin + ' دقيقة</div>';
    var maxMin = Math.max.apply(null, p.daily.map(function (r) { return r.min; }));
    h += '<div class="pday">' + p.daily.map(function (r) {
      return '<div class="pday-row' + (r.weak ? ' weak' : '') + '">' +
        '<span class="pn2">' + r.name + (r.weak ? '<span class="wtag">أولوية</span>' : '') + '</span>' +
        '<span class="track2"><span class="fill2" style="--bv:' + (r.weak ? '#C08552' : '#4E7B6A') + '" data-w="' + Math.round(r.min / maxMin * 100) + '"></span></span>' +
        '<span class="mv">' + r.min + ' د</span></div>';
    }).join('') + '</div>';

    h += '<div class="psec-t"><span class="ic">' + svg(IC.bolt) + '</span> ابدأ الآن — أول خطوات اليوم</div>';
    h += '<div class="pfirst"><ol>' + p.first.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol></div>';

    h += '<div class="pnote-end">خطتك مبنية على الدليل الذهبي نفسه — كل مرحلة مرتبطة بأقسامه. ' +
         'الالتزام بها ' + (p.days >= 20 ? 'من اليوم الأول' : 'من اليوم') + ' = الدرجة النهائية <b>40/40</b> في المتناول بإذن الله.</div>';

    h += '<div class="pgoto">' +
      '<button data-goto="s3" type="button">📅 خطة الأسابيع</button>' +
      '<button data-goto="s2" data-tab="' + (BRANCHES[p.weak[0]].tab) + '" type="button">📚 تبويب ' + BRANCHES[p.weak[0]].name + '</button>' +
      '<button data-goto="s4" type="button">⏱ خط زمني اللجنة</button>' +
    '</div>';

    h += '<div class="plan-actions">' +
      '<button class="pa primary" data-act="print" type="button">' + svg(IC.print) + ' اطبع خطتي / PDF</button>' +
      '<button class="pa ghost" data-act="again" type="button">' + svg(IC.edit) + ' تعديل الإجابات</button>' +
      '<button class="pa linkx" data-act="close" type="button">إغلاق</button>' +
    '</div>';

    els.body.innerHTML = h;
    /* تحريك الأشرطة */
    requestAnimationFrame(function () {
      setTimeout(function () {
        els.body.querySelectorAll('.fill2').forEach(function (f) { f.style.width = f.dataset.w + '%'; });
      }, 120);
    });
    bindActions();
    els.body.scrollIntoView({ block: 'nearest' });
  }

  function bindActions() {
    els.body.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.dataset.act;
        if (act === 'print') window.print();
        else if (act === 'again') { answers = null; try { localStorage.removeItem(STORE); } catch (e) {} renderQuestions(); }
        else close();
      });
    });
    els.body.querySelectorAll('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () {
        var sec = document.getElementById(b.dataset.goto);
        if (!sec) return;
        if (b.dataset.tab) {
          var tabBtn = document.querySelector('.tab[data-tab="' + b.dataset.tab + '"]');
          if (tabBtn) tabBtn.click();
        }
        close();
        setTimeout(function () {
          var y = sec.getBoundingClientRect().top + window.scrollY - 74;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }, 220);
      });
    });
  }

  /* ---------- الإقلاع ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('startPlan');
    if (!btn) return;
    try {
      var saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (saved && saved.level) answers = saved;
    } catch (e) {}
    btn.addEventListener('click', open);
  });
})();
