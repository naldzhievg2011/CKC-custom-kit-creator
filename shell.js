/* KitForge shell: the controls sheet, the dock and the segmented controls.
   Anything you can touch is driven by springs that start from the live value and inherit your velocity. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var app = $('.app'), panel = $('.panel'), head = $('.sheet-head'), title = $('#sheet-title'), root = document.documentElement;
  var small = window.matchMedia('(max-width: 900px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TITLES = { kit: 'Start', design: 'Design', player: 'Name & number', logos: 'Logos', export: 'Export' };

  /* ---- spring: critically damped by default, starts from where the value is and carries velocity ---- */
  function spring(st, target, velocity, response, damping, update, done) {
    cancelAnimationFrame(st.raf);
    if (reduce.matches) { st.x = target; st.v = 0; update(target); if (done) done(); return; }
    var w = 2 * Math.PI / response, z = damping, last = performance.now();
    st.v = velocity || 0;
    function step(now) {
      var dt = Math.min(0.032, (now - last) / 1000), n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n, i, a;
      last = now;
      for (i = 0; i < n; i++) { a = -w * w * (st.x - target) - 2 * z * w * st.v; st.v += a * h; st.x += st.v * h; }
      if (Math.abs(st.x - target) < 0.25 && Math.abs(st.v) < 3) { st.x = target; st.v = 0; update(target); if (done) done(); return; }
      update(st.x); st.raf = requestAnimationFrame(step);
    }
    st.raf = requestAnimationFrame(step);
  }
  function project(v, d) { d = d || 0.998; return (v / 1000) * d / (1 - d); }                       // where a flick would come to rest
  function rubber(over, dim, c) { c = c || 0.55; return (over * dim * c) / (dim + c * Math.abs(over)); } // progressive resistance past an edge

  /* ---- sheet: floating card on large screens, three-detent bottom sheet on small ones ---- */
  var sp = { x: 0, v: 0, raf: 0 }, H = 0, detents = [0, 0, 0], drag = null;
  function measure() {
    H = panel.offsetHeight;
    var half = Math.min(H, Math.round(window.innerHeight * 0.46));
    detents = [0, H - half, H];   // full, half, closed (y = how far the sheet is pushed down)
  }
  function apply(y) {
    panel.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
    root.style.setProperty('--sheet-visible', Math.max(0, H - y).toFixed(1) + 'px');
  }
  function goto(i, v) {
    measure(); var target = detents[i];
    app.dataset.sheet = i === 2 ? 'closed' : 'open'; panel.dataset.open = String(i !== 2);
    spring(sp, target, v || 0, 0.34, i === 1 || Math.abs(v || 0) < 400 ? 1 : 0.82, apply);
  }
  function nearest(y) { var b = 0, i; for (i = 1; i < 3; i++) if (Math.abs(detents[i] - y) < Math.abs(detents[b] - y)) b = i; return b; }
  function setOpen(o) {
    if (small.matches) { goto(o ? 1 : 2); return; }
    app.dataset.sheet = o ? 'open' : 'closed'; panel.dataset.open = String(o);
  }
  head.addEventListener('pointerdown', function (e) {
    if (!small.matches || e.target.closest('button')) return;
    head.setPointerCapture(e.pointerId); cancelAnimationFrame(sp.raf);
    drag = { y0: sp.x, startY: e.clientY, hist: [{ t: e.timeStamp, y: e.clientY }] };
  });
  head.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var raw = drag.y0 + (e.clientY - drag.startY);
    sp.x = raw < 0 ? -rubber(-raw, H) : raw > H ? H + rubber(raw - H, H) : raw;   // 1:1 inside the range, resistance beyond it
    apply(sp.x);
    drag.hist.push({ t: e.timeStamp, y: e.clientY }); while (drag.hist.length > 2 && e.timeStamp - drag.hist[0].t > 100) drag.hist.shift();
  });
  function release(e) {
    if (!drag) return;
    var a = drag.hist[0], b = drag.hist[drag.hist.length - 1], v = b.t > a.t ? (b.y - a.y) / (b.t - a.t) * 1000 : 0;
    drag = null;
    goto(nearest(sp.x + project(v)), v);          // land on the detent nearest where the flick is heading, keep the speed
  }
  head.addEventListener('pointerup', release); head.addEventListener('pointercancel', release);

  function layout() {
    if (small.matches) {
      measure(); var open = panel.dataset.open !== 'false'; sp.x = open ? detents[1] : detents[2]; apply(sp.x);
      app.dataset.sheet = open ? 'open' : 'closed';
    } else {
      panel.style.transform = ''; root.style.removeProperty('--sheet-visible');
      var o = app.dataset.sheet !== 'closed'; panel.dataset.open = String(o);
    }
  }
  small.addEventListener('change', layout); window.addEventListener('resize', function () { if (small.matches && !drag) { var i = nearest(sp.x); measure(); sp.x = detents[i]; apply(sp.x); } });

  /* ---- steps ---- */
  $$('.tab-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      title.textContent = TITLES[b.dataset.tab] || b.textContent;
      var sheet = $('.sheet-body'); if (sheet) sheet.scrollTop = 0;
      if (panel.dataset.open === 'false') setOpen(true);
    });
  });
  $('#sheet-close').addEventListener('click', function () { setOpen(false); });

  /* ---- segmented controls: the thumb slides, it doesn't jump ---- */
  function initSeg(seg) {
    if (seg.classList.contains('has-thumb')) return;
    var t = document.createElement('span'); t.className = 'thumb'; t.style.transition = 'none'; seg.insertBefore(t, seg.firstChild); seg.classList.add('has-thumb');
    function place() {
      var b = seg.querySelector('button.on') || seg.querySelector('button'); if (!b || !b.offsetWidth) return;
      t.style.width = b.offsetWidth + 'px'; t.style.height = b.offsetHeight + 'px'; t.style.transform = 'translate(' + b.offsetLeft + 'px,' + b.offsetTop + 'px)';
    }
    place();
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.style.transition = ''; }); });
    new MutationObserver(place).observe(seg, { subtree: true, attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', place);
    var d = seg.closest('details'); if (d) d.addEventListener('toggle', function () { t.style.transition = 'none'; place(); requestAnimationFrame(function () { t.style.transition = ''; }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  }
  function segs() { $$('.seg').forEach(initSeg); }
  segs(); document.addEventListener('DOMContentLoaded', segs); window.addEventListener('load', segs);

  /* start: open on large screens, half-open on small ones */
  panel.dataset.open = 'true'; app.dataset.sheet = 'open'; layout();
})();
