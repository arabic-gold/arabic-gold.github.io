/* الدليل الذهبي — موقع تفاعلي */
(function () {
  'use strict';

  var STORE_KEY = 'golden-guide-arabic-tasks-v1';

  /* ---------- الإنجاز: مهام قابلة للتأشير مع حفظ محلي ---------- */
  function loadTasks() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; }
    catch (e) { return []; }
  }
  function saveTasks(list) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) {}
  }
  var checked = new Set(loadTasks());

  function totalTasks() {
    return document.querySelectorAll('input.task-ck').length;
  }

  function refreshProgress() {
    // شريط كل أسبوع
    document.querySelectorAll('[data-week]').forEach(function (card) {
      var wk = card.getAttribute('data-week');
      var cks = card.querySelectorAll('input.task-ck');
      var done = card.querySelectorAll('input.task-ck:checked').length;
      var fill = card.querySelector('.week-fill');
      var label = card.querySelector('.week-count');
      if (fill) fill.style.width = (cks.length ? (done / cks.length) * 100 : 0) + '%';
      var unit = wk && wk.charAt(0) === 'w' ? (cks.length === 5 ? 'أيام' : 'أيام') : 'مهام';
      if (label) label.textContent = 'أُنجز ' + done + ' من ' + cks.length + ' ' + unit;
      card.classList.toggle('week-done', done === cks.length && cks.length > 0);
    });
    // شريط عام
    var total = totalTasks();
    var done = document.querySelectorAll('input.task-ck:checked').length;
    var badge = document.getElementById('taskBadge');
    if (badge) badge.innerHTML = 'إنجازك <b>' + done + '/' + total + '</b>';
    var gfill = document.getElementById('globalFill');
    if (gfill) gfill.style.width = (total ? (done / total) * 100 : 0) + '%';
    saveTasks(Array.from(checked));
  }

  document.addEventListener('change', function (e) {
    var ck = e.target;
    if (!ck.classList || !ck.classList.contains('task-ck')) return;
    if (ck.checked) checked.add(ck.dataset.task); else checked.delete(ck.dataset.task);
    refreshProgress();
  });

  function restore() {
    document.querySelectorAll('input.task-ck').forEach(function (ck) {
      ck.checked = checked.has(ck.dataset.task);
    });
    refreshProgress();
  }

  var resetBtn = document.getElementById('resetTasks');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    if (!confirm('هل تريد تصفير كل علامات الإنجاز؟')) return;
    checked.clear(); restore();
  });

  /* ---------- العدّ التنازلي للامتحان ---------- */
  var EXAM = new Date('2027-01-16T09:00:00+02:00').getTime();
  function tickCountdown() {
    var now = Date.now();
    var diff = EXAM - now;
    var el = document.getElementById('countdown');
    if (!el) return;
    if (diff <= 0) {
      el.innerHTML = '<div class="cd-live">انطلقت اللجنة — بالتوفيق!</div>';
      return;
    }
    var d = Math.floor(diff / 86400000);
    var h = Math.floor((diff % 86400000) / 3600000);
    var m = Math.floor((diff % 3600000) / 60000);
    var s = Math.floor((diff % 60000) / 1000);
    el.innerHTML =
      cell(d, 'يومًا') + cell(h, 'ساعة') + cell(m, 'دقيقة') + cell(s, 'ثانية');
  }
  function cell(v, label) {
    return '<div class="cd-cell"><span class="v">' + (v < 10 ? '0' + v : v) + '</span><span class="k">' + label + '</span></div>';
  }

  /* ---------- تبويبات الفروع ---------- */
  function initTabs() {
    var bar = document.querySelector('.tabs');
    if (!bar) return;
    var btns = bar.querySelectorAll('.tab');
    var panels = document.querySelectorAll('.tab-panel');
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        btns.forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        panels.forEach(function (p) { p.classList.remove('active'); });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        var t = document.getElementById(btn.dataset.tab);
        if (t) { t.classList.add('active'); t.classList.add('flash'); setTimeout(function () { t.classList.remove('flash'); }, 600); }
      });
    });
  }

  /* ---------- الظهور التدريجي + تفعيل الرسوم ---------- */
  function initReveal() {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          if (en.target.classList.contains('donut-card')) animateDonut(en.target);
          if (en.target.classList.contains('kpi')) animateCount(en.target);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.25 });
    document.querySelectorAll('.reveal, .donut-card, .kpi').forEach(function (el) { io.observe(el); });
  }

  function animateDonut(card) {
    card.querySelectorAll('circle[data-dash]').forEach(function (c, i) {
      setTimeout(function () { c.style.strokeDasharray = c.getAttribute('data-dash') + ' 999'; }, i * 220);
    });
  }

  function animateCount(kpi) {
    var num = kpi.querySelector('.num');
    if (!num || num.dataset.counted) return;
    num.dataset.counted = '1';
    var target = parseFloat(num.dataset.value || '0');
    var dec = (num.dataset.dec === '1');
    var start = performance.now(), dur = 1100;
    function step(t) {
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var v = target * eased;
      num.firstChild.nodeValue = dec ? v.toFixed(1) : Math.round(v);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- شريط التمرير + تنشيط القسم + الأعلى ---------- */
  function initScroll() {
    var prog = document.getElementById('scrollBar');
    var links = Array.from(document.querySelectorAll('.nav-links a'));
    var sections = [];
    var seen = {};
    links.forEach(function (a) {
      var h = a.getAttribute('href');
      if (seen[h]) return;
      var s = document.querySelector(h);
      if (s) { seen[h] = true; sections.push(s); }
    });

    function onScroll() {
      var st = window.scrollY || document.documentElement.scrollTop;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (prog) prog.style.width = (h > 0 ? (st / h) * 100 : 0) + '%';
      document.querySelector('.nav').classList.toggle('scrolled', st > 10);
      var topBtn = document.getElementById('toTop');
      if (topBtn) topBtn.classList.toggle('show', st > 600);

      var cur = sections[0] || null;
      sections.forEach(function (s) { if (s.getBoundingClientRect().top <= 140) cur = s; });
      var curId = cur ? '#' + cur.id : '';
      links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === curId); });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var t = document.querySelector(a.getAttribute('href'));
        if (!t) return;
        e.preventDefault();
        var y = t.getBoundingClientRect().top + window.scrollY - 74;
        window.scrollTo({ top: y, behavior: 'smooth' });
      });
    });

    var topBtn = document.getElementById('toTop');
    if (topBtn) topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ---------- الطباعة: فتح كل شيء قبل الطباعة ---------- */
  function initPrint() {
    var reopened = [];
    window.addEventListener('beforeprint', function () {
      reopened = [];
      document.querySelectorAll('details.acc').forEach(function (d) {
        if (!d.open) { d.open = true; reopened.push(d); }
      });
      document.body.classList.add('printing');
    });
    window.addEventListener('afterprint', function () {
      reopened.forEach(function (d) { d.open = false; });
      document.body.classList.remove('printing');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    restore();
    initTabs();
    initReveal();
    initScroll();
    initPrint();
    tickCountdown();
    setInterval(tickCountdown, 1000);
  });
})();
