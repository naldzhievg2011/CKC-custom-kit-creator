(function () {
  'use strict';
  var CKC = window.CKC;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var STORE_KEY = 'kitforge:v1';
  var state, ui = { view: 'front', selectedId: null, snap: true, scale: 2 };
  var counter = 0;

  function newId(p) { counter++; return (p || 'e') + Date.now().toString(36) + counter; }
  function esc(s) { return CKC.esc(s); }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ---------- colour helpers ---------- */
  function lum(hex) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function c(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
  }
  function contrast(hex) { return lum(hex) > 0.45 ? '#111111' : '#ffffff'; }
  function hslHex(h, s, l) {
    s /= 100; l /= 100;
    var a = s * Math.min(l, 1 - l);
    function f(n) { var k = (n + h / 30) % 12; var c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1); return Math.round(255 * c).toString(16).padStart(2, '0'); }
    return '#' + f(0) + f(8) + f(4);
  }

  /* ---------- state ---------- */
  function specialElements(key) {
    var sp = CKC.SPORTS[key], d = CKC.GARMENTS[sp.garment].defaults;
    function mk(o) { return Object.assign({ kind: 'text', role: 'number', rot: 0, opacity: 1, visible: true, arc: 0, part: 'shirt', anchor: null }, o); }
    var list = [
      mk({ id: 'name-back', role: 'name', side: 'back', x: 200, y: d.name.y, size: d.name.size, arc: d.name.arc }),
      mk({ id: 'num-back', role: 'number', side: 'back', x: 200, y: d.num.y, size: d.num.size }),
      mk({ id: 'num-front', role: 'number', side: 'front', x: 200, y: d.front.y, size: d.front.size, visible: !!sp.frontNumber })
    ];
    if (sp.shorts) {
      var sh = CKC.SHORTS[sp.shorts];
      list.push(mk({ id: 'num-shorts', role: 'number', side: 'front', part: 'shorts', x: 200 - sh.legX, y: Math.round(sh.top + (sh.ob - sh.top) * 0.5), size: Math.round(Math.min(54, (sh.ob - sh.top) * 0.4)) }));
    }
    return list;
  }

  function baseState() {
    return {
      v: 1, sport: 'football', team: 'My Club', bg: 'transparent',
      colors: { primary: '#d62828', secondary: '#ffffff', accent: '#111111', sleeves: '#111111', collar: '#111111', shorts: '#ffffff', shortsTrim: '#d62828', socks: '#d62828', socksTrim: '#ffffff' },
      pattern: { type: 'stripes', size: 26 },
      neck: 'round', sleeveMode: 'body', trims: { cuff: true, hem: false }, shading: true,
      shorts: { show: true, trim: 'stripe' }, socks: { show: true, pattern: 'cuff' },
      player: { name: 'PLAYER', number: '10', font: 'Oswald', color: '#ffffff', outline: '#111111', outlineW: 3, spacing: 1, upper: true },
      elements: specialElements('football')
    };
  }

  function mergeState(s) {
    var b = baseState();
    ['colors', 'pattern', 'trims', 'shorts', 'socks', 'player'].forEach(function (k) { Object.assign(b[k], s[k] || {}); });
    ['sport', 'team', 'bg', 'neck', 'sleeveMode', 'shading'].forEach(function (k) { if (s[k] !== undefined) b[k] = s[k]; });
    b.elements = Array.isArray(s.elements) ? s.elements.filter(function (e) { return e.kind !== 'image' || CKC.assets[e.assetId]; }) : specialElements(b.sport);
    return b;
  }

  function applySport(key) {
    var sp = CKC.SPORTS[key];
    state.sport = key; state.neck = sp.neck;
    state.shorts.show = !!sp.shorts; state.socks.show = !!sp.socks;
    var free = state.elements.filter(function (e) { return e.role === 'free'; });
    state.elements = specialElements(key).concat(free);
    var anchors = CKC.anchorsFor(key);
    free.forEach(function (e) {
      if (!e.anchor) return;
      var a = anchors.filter(function (x) { return x.k === e.anchor; })[0];
      if (a) { e.x = a.x; e.y = a.y; e.rot = a.rot; e.part = a.part; } else e.anchor = null;
    });
  }

  function getEl(id) { return state.elements.filter(function (e) { return e.id === id; })[0]; }
  function usedAssets() {
    var o = {};
    state.elements.forEach(function (e) { if (e.kind === 'image' && CKC.assets[e.assetId]) o[e.assetId] = CKC.assets[e.assetId]; });
    return o;
  }

  /* ---------- history + autosave ---------- */
  var hist = { stack: [], i: -1 }, saveT;
  function snap() { return JSON.stringify(state); }
  function resetHistory() { hist.stack = [snap()]; hist.i = 0; updateUndo(); }
  function commit() {
    var s = snap();
    if (hist.stack[hist.i] === s) return;
    hist.stack = hist.stack.slice(0, hist.i + 1); hist.stack.push(s);
    if (hist.stack.length > 60) hist.stack.shift();
    hist.i = hist.stack.length - 1;
    updateUndo();
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify({ state: state, assets: usedAssets() })); } catch (e) { /* storage full */ }
    }, 600);
  }
  function updateUndo() { $('#btn-undo').disabled = hist.i <= 0; $('#btn-redo').disabled = hist.i >= hist.stack.length - 1; }
  function jump(d) {
    var n = hist.i + d;
    if (n < 0 || n >= hist.stack.length) return;
    hist.i = n; state = JSON.parse(hist.stack[n]);
    if (ui.selectedId && !getEl(ui.selectedId)) ui.selectedId = null;
    updateUndo(); refreshAll();
  }

  /* ---------- stage ---------- */
  function renderStage() {
    var sides = ui.view === 'both' ? ['front', 'back'] : [ui.view];
    var host = $('#stage');
    host.innerHTML = sides.map(function (side) {
      var k = CKC.buildKit(state, side, { uid: 'v' + side[0], bg: state.bg, interactive: true, selectedId: ui.selectedId });
      return '<div class="kit"><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="' + k.vb.join(' ') +
        '" data-side="' + side + '" preserveAspectRatio="xMidYMid meet">' + k.inner + '</svg><span class="kit-label">' + side + '</span></div>';
    }).join('');
    host.classList.toggle('checker', state.bg === 'transparent');
  }
  function markSelection() {
    $$('#stage .el').forEach(function (g) { g.classList.toggle('sel', g.getAttribute('data-el') === ui.selectedId); });
  }
  function select(id) {
    ui.selectedId = id; markSelection(); renderLayers(); renderInspector();
  }

  var drag = null;
  function toSvg(svg, cx, cy) {
    var pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  $('#stage').addEventListener('pointerdown', function (e) {
    var svg = e.target.closest('svg'); if (!svg) return;
    var g = e.target.closest('[data-el]');
    if (!g) { if (ui.selectedId) select(null); return; }
    var el = getEl(g.getAttribute('data-el')); if (!el) return;
    e.preventDefault();
    if (ui.selectedId !== el.id) select(el.id);
    var p = toSvg(svg, e.clientX, e.clientY);
    drag = { id: el.id, side: svg.getAttribute('data-side'), sx: p.x, sy: p.y, ox: el.x, oy: el.y, moved: false };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var svg = $('#stage svg[data-side="' + drag.side + '"]'), el = getEl(drag.id);
    if (!svg || !el) return;
    var p = toSvg(svg, e.clientX, e.clientY);
    var nx = drag.ox + p.x - drag.sx, ny = drag.oy + p.y - drag.sy;
    if (ui.snap && Math.abs(nx - 200) < 5) nx = 200;
    el.x = Math.round(nx * 10) / 10; el.y = Math.round(ny * 10) / 10; el.anchor = null; drag.moved = true;
    var g = svg.querySelector('[data-el="' + el.id + '"]');
    if (g) g.setAttribute('transform', CKC.elTransform(el));
  });
  window.addEventListener('pointerup', function () {
    if (!drag) return;
    var moved = drag.moved; drag = null;
    if (moved) { commit(); renderInspector(); }
  });

  /* ---------- binding ---------- */
  function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, p, v) { var ks = p.split('.'), last = ks.pop(); ks.reduce(function (a, k) { return a[k]; }, o)[last] = v; }
  function rangeOut(t) { var l = t.closest('label'), o = l && l.querySelector('output'); if (o) o.textContent = t.value; }

  document.addEventListener('input', function (e) {
    var t = e.target, path = t.dataset && t.dataset.bind; if (!path) return;
    setPath(state, path, t.type === 'checkbox' ? t.checked : t.type === 'range' ? Number(t.value) : t.value);
    if (t.type === 'range') rangeOut(t);
    updateVisibility(); renderStage();
    if (/^player\./.test(path) || path === 'team') renderLayers();
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.bind) { renderPatternGrid(); commit(); }
    if (t.dataset && t.dataset.vis) {
      var el = getEl(t.dataset.vis); if (el) { el.visible = t.checked; renderStage(); renderLayers(); commit(); }
    }
  });

  function syncInputs() {
    $$('[data-bind]').forEach(function (el) {
      var v = getPath(state, el.dataset.bind);
      if (el.type === 'checkbox') el.checked = !!v;
      else if (v !== undefined && el.value !== String(v)) el.value = v;
      if (el.type === 'range') rangeOut(el);
    });
    $$('[data-vis]').forEach(function (el) {
      var e = getEl(el.dataset.vis); el.checked = !!(e && e.visible !== false); el.closest('label').hidden = !e;
    });
  }
  function updateVisibility() {
    var sp = CKC.SPORTS[state.sport];
    $$('[data-needs]').forEach(function (el) {
      var n = el.dataset.needs, show = true;
      if (n === 'shorts') show = !!sp.shorts; else if (n === 'socks') show = !!sp.socks; else if (n === 'sleeves') show = sp.garment !== 'tank';
      el.hidden = !show;
    });
  }

  /* ---------- static UI builders ---------- */
  function renderSportGrid() {
    $('#sport-grid').innerHTML = Object.keys(CKC.SPORTS).map(function (k) {
      var s = CKC.SPORTS[k];
      return '<button type="button" class="chip' + (state.sport === k ? ' on' : '') + '" data-sport="' + k + '"><span class="em">' + s.emoji + '</span>' + s.label + '</button>';
    }).join('');
  }
  function thumb(type, size, c1, c2, uid) {
    return '<svg viewBox="40 20 320 300" preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="400" height="440" fill="' + c1 + '"/>' + CKC.patternMarkup(type, size, c1, c2, uid) + '</svg>';
  }
  function renderPatternGrid() {
    var C = state.colors;
    $('#pattern-grid').innerHTML = CKC.PATTERNS.map(function (p) {
      return '<button type="button" class="pat' + (state.pattern.type === p.k ? ' on' : '') + '" data-pattern="' + p.k + '" title="' + p.label + '">' +
        thumb(p.k, p.k === 'checker' ? 50 : 40, C.primary, C.secondary, 'pt' + p.k) + '<span>' + p.label + '</span></button>';
    }).join('');
  }
  function renderPresetGrid() {
    $('#preset-grid').innerHTML = CKC.PRESETS.map(function (p, i) {
      return '<button type="button" class="pre" data-preset="' + i + '" title="' + esc(p.name) + '">' +
        thumb(p.pattern, p.pattern === 'checker' ? 50 : Math.max(24, p.size), p.colors.primary, p.colors.secondary, 'pr' + i) + '<span>' + esc(p.name) + '</span></button>';
    }).join('');
  }
  function fillFontSelects() {
    var opts = CKC.FONTS.map(function (f) { return '<option value="' + f.name + '">' + f.name + (f.tag ? ' (' + f.tag + ')' : '') + '</option>'; }).join('');
    $$('select.font-select').forEach(function (s) { s.innerHTML = opts; });
  }
  function loadGoogleFonts() {
    var fam = CKC.FONTS.map(function (f) { return 'family=' + f.q; }).join('&');
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + fam + '&display=swap';
    document.head.appendChild(l);
  }

  function applyPreset(p) {
    Object.assign(state.colors, p.colors); state.pattern.type = p.pattern; state.pattern.size = p.size;
    state.player.color = contrast(p.colors.primary); state.player.outline = contrast(state.player.color); state.player.outlineW = 3;
    refreshAll(); commit();
  }

  /* ---------- layers ---------- */
  function labelOf(el) {
    if (el.role === 'name') return 'Player name';
    if (el.role === 'number') return el.id === 'num-shorts' ? 'Number (shorts)' : el.side === 'front' ? 'Number (front)' : 'Number (back)';
    if (el.kind === 'image') return (CKC.assets[el.assetId] && CKC.assets[el.assetId].name) || 'Logo';
    return el.text || 'Text';
  }
  function renderLayers() {
    var host = $('#layer-list');
    var rows = state.elements.map(function (el, i) { return { el: el, i: i }; }).reverse();
    host.innerHTML = rows.map(function (r) {
      var el = r.el, a = el.kind === 'image' ? CKC.assets[el.assetId] : null;
      var th = a ? '<img alt="" src="' + a.src + '">' : '<b>' + (el.role === 'name' ? 'Aa' : el.role === 'number' ? '#' : 'T') + '</b>';
      return '<div class="layer' + (ui.selectedId === el.id ? ' on' : '') + '" data-id="' + el.id + '">' +
        '<input type="checkbox" class="lv" aria-label="Show layer"' + (el.visible !== false ? ' checked' : '') + '>' +
        '<span class="th">' + th + '</span><span class="ln">' + esc(labelOf(el)) + '</span>' +
        '<span class="sd">' + (el.side === 'front' ? 'Front' : 'Back') + '</span>' +
        '<button type="button" class="mini" data-act="up" aria-label="Move up">\u25B2</button>' +
        '<button type="button" class="mini" data-act="down" aria-label="Move down">\u25BC</button></div>';
    }).join('') || '<p class="note">No layers yet. Upload a logo or add a text sponsor.</p>';
  }
  $('#layer-list').addEventListener('click', function (e) {
    var row = e.target.closest('.layer'); if (!row) return;
    var id = row.dataset.id, i = state.elements.findIndex(function (x) { return x.id === id; });
    var act = e.target.dataset && e.target.dataset.act;
    if (e.target.classList.contains('lv')) return;
    if (act) {
      var j = act === 'up' ? i + 1 : i - 1;
      if (j >= 0 && j < state.elements.length) {
        var t = state.elements[i]; state.elements[i] = state.elements[j]; state.elements[j] = t;
        renderLayers(); renderStage(); commit();
      }
      return;
    }
    var el = state.elements[i];
    if (el && ui.view !== 'both' && ui.view !== el.side) { ui.view = el.side; syncView(); renderStage(); }
    select(id);
  });
  $('#layer-list').addEventListener('change', function (e) {
    if (!e.target.classList.contains('lv')) return;
    var el = getEl(e.target.closest('.layer').dataset.id);
    if (el) { el.visible = e.target.checked; syncInputs(); renderStage(); commit(); }
  });

  /* ---------- inspector ---------- */
  function slider(label, prop, min, max, step, val) {
    return '<label class="slider"><span>' + label + ' <output>' + val + '</output></span><input type="range" data-prop="' + prop + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>';
  }
  function renderInspector() {
    var host = $('#inspector'), el = getEl(ui.selectedId);
    if (!el) { host.innerHTML = '<p class="note">Select a layer, in the list or on the kit, to move, resize or rotate it.</p>'; return; }
    var isImg = el.kind === 'image', role = el.role, free = role === 'free';
    var anchors = CKC.anchorsFor(state.sport).filter(function (a) { return a.side === el.side; });
    var h = '<h4>' + esc(labelOf(el)) + '</h4>';
    h += '<label class="row2">Side<select data-prop="side"><option value="front"' + (el.side === 'front' ? ' selected' : '') + '>Front</option><option value="back"' + (el.side === 'back' ? ' selected' : '') + '>Back</option></select></label>';
    h += '<label class="row2">Position<select id="ins-anchor"><option value="">Custom (dragged)</option>' + anchors.map(function (a) {
      return '<option value="' + a.k + '"' + (el.anchor === a.k ? ' selected' : '') + '>' + a.label + '</option>';
    }).join('') + '</select></label>';
    h += isImg ? slider('Width', 'w', 8, 300, 1, el.w) : slider('Size', 'size', 8, 220, 1, el.size);
    h += slider('Rotation', 'rot', -180, 180, 1, el.rot || 0);
    h += slider('Opacity', 'opacity', 0.1, 1, 0.05, el.opacity == null ? 1 : el.opacity);
    if (isImg) h += '<label class="check"><input type="checkbox" data-prop="flip"' + (el.flip ? ' checked' : '') + '> Flip horizontally</label>';
    if (!isImg && (role === 'name' || free)) h += slider('Curve', 'arc', 0, 60, 1, el.arc || 0);
    if (free && !isImg) {
      h += '<label class="row2">Text<input type="text" data-prop="text" value="' + esc(el.text) + '"></label>' +
        '<label class="row2">Font<select class="font-select" data-prop="font"></select></label>' +
        '<div class="colors2"><label class="color"><input type="color" data-prop="color" value="' + el.color + '"><span>Fill</span></label>' +
        '<label class="color"><input type="color" data-prop="outline" value="' + el.outline + '"><span>Outline</span></label></div>' +
        slider('Outline width', 'outlineW', 0, 10, 0.5, el.outlineW) + slider('Letter spacing', 'spacing', 0, 20, 1, el.spacing);
    }
    if (!free) h += '<p class="note">Text and style come from the Name &amp; number tab.</p>';
    h += '<div class="row">' + (free ? '<button type="button" class="btn" data-ins="dup">Duplicate</button>' : '<button type="button" class="btn" data-ins="reset">Reset position</button>') +
      '<button type="button" class="btn" data-ins="other">Copy to ' + (el.side === 'front' ? 'back' : 'front') + '</button>' +
      (free ? '<button type="button" class="btn danger" data-ins="del">Delete</button>' : '') + '</div>';
    host.innerHTML = h;
    var fs = $('select.font-select', host);
    if (fs) { fs.innerHTML = CKC.FONTS.map(function (f) { return '<option value="' + f.name + '">' + f.name + '</option>'; }).join(''); fs.value = el.font; }
  }
  $('#inspector').addEventListener('input', function (e) {
    var t = e.target, prop = t.dataset.prop, el = getEl(ui.selectedId);
    if (!prop || !el) return;
    el[prop] = t.type === 'checkbox' ? t.checked : (t.type === 'range') ? Number(t.value) : t.value;
    if (t.type === 'range') rangeOut(t);
    if (prop === 'side') { el.anchor = null; }
    if (prop === 'rot' || prop === 'w' || prop === 'size') { /* keep anchor position */ }
    renderStage(); if (prop === 'text') renderLayers();
  });
  $('#inspector').addEventListener('change', function (e) {
    var t = e.target, el = getEl(ui.selectedId); if (!el) return;
    if (t.id === 'ins-anchor') {
      var a = CKC.anchorsFor(state.sport).filter(function (x) { return x.k === t.value && x.side === el.side; })[0];
      if (a) { el.x = a.x; el.y = a.y; el.rot = a.rot; el.part = a.part; el.anchor = a.k; }
      else el.anchor = null;
      renderStage(); renderInspector(); commit(); return;
    }
    if (t.dataset.prop === 'side') { if (ui.view !== 'both') { ui.view = el.side; syncView(); } renderStage(); renderLayers(); renderInspector(); }
    commit();
  });
  $('#inspector').addEventListener('click', function (e) {
    var act = e.target.dataset && e.target.dataset.ins, el = getEl(ui.selectedId);
    if (!act || !el) return;
    if (act === 'del') { removeEl(el.id); return; }
    if (act === 'reset') {
      var d = specialElements(state.sport).filter(function (x) { return x.id === el.id; })[0];
      if (d) { el.x = d.x; el.y = d.y; el.size = d.size; el.rot = 0; el.arc = d.arc; }
    } else {
      var c = JSON.parse(JSON.stringify(el));
      c.id = newId('e'); c.role = 'free';
      if (c.kind === 'text' && !c.font) { c.font = state.player.font; c.color = state.player.color; c.outline = state.player.outline; c.outlineW = state.player.outlineW; c.spacing = state.player.spacing; c.text = labelOf(el) === 'Player name' ? state.player.name : state.player.number; }
      if (act === 'dup') { c.x += 14; c.y += 14; c.anchor = null; }
      else { c.side = el.side === 'front' ? 'back' : 'front'; c.anchor = null; if (ui.view !== 'both') { ui.view = c.side; syncView(); } }
      state.elements.push(c); ui.selectedId = c.id;
    }
    renderStage(); renderLayers(); renderInspector(); commit();
  });
  function removeEl(id) {
    state.elements = state.elements.filter(function (x) { return x.id !== id; });
    ui.selectedId = null; renderStage(); renderLayers(); renderInspector(); commit();
  }

  /* ---------- adding logos, text, crests ---------- */
  var ROLES = {
    crest: { anchor: 'f-chest-r', box: [58, 58] }, maker: { anchor: 'f-chest-l', box: [46, 32] },
    sponsor: { anchor: 'f-chest-c', box: [150, 60] }, sleeve: { anchor: 'f-sleeve-l', box: [34, 34] },
    back: { anchor: 'b-low', box: [120, 48] }, shorts: { anchor: 'f-shorts-r', box: [44, 36] }
  };
  function findAnchor(key) {
    var list = CKC.anchorsFor(state.sport);
    return list.filter(function (a) { return a.k === key; })[0] || list.filter(function (a) { return a.k === 'f-chest-c'; })[0];
  }
  function placeNew(el, an) {
    el.side = an.side; el.x = an.x; el.y = an.y; el.rot = an.rot || 0; el.anchor = an.k; el.part = an.part;
    state.elements.push(el); ui.selectedId = el.id;
    if (ui.view !== 'both' && ui.view !== el.side) { ui.view = el.side; syncView(); }
  }
  function addImage(assetId, role) {
    var a = CKC.assets[assetId], r = ROLES[role] || ROLES.sponsor;
    var w = Math.round(Math.min(r.box[0], r.box[1] / a.ar));
    placeNew({ id: newId('e'), kind: 'image', role: 'free', assetId: assetId, w: w, opacity: 1, flip: false, visible: true }, findAnchor(r.anchor));
  }
  function readAsset(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = reject;
      fr.onload = function () {
        var img = new Image();
        img.onerror = reject;
        img.onload = function () {
          var src = fr.result, ar = 1;
          if (file.type === 'image/svg+xml') {
            ar = img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1;
          } else {
            var max = 640, sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
            var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            src = file.type === 'image/jpeg' ? c.toDataURL('image/jpeg', 0.9) : c.toDataURL('image/png');
            ar = c.height / c.width;
          }
          var id = newId('a'); CKC.assets[id] = { src: src, ar: ar || 1, name: file.name.replace(/\.[^.]+$/, '') };
          resolve(id);
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  $('#file-input').addEventListener('change', async function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    for (var i = 0; i < files.length; i++) {
      try { addImage(await readAsset(files[i]), $('#upload-role').value); }
      catch (err) { toast('Could not read ' + files[i].name); }
    }
    e.target.value = '';
    renderStage(); renderLayers(); renderInspector(); commit();
  });
  $('#btn-add-text').addEventListener('click', function () {
    placeNew({ id: newId('e'), kind: 'text', role: 'free', text: 'SPONSOR', font: 'Montserrat', color: state.player.color, outline: state.player.outline, outlineW: 0, spacing: 1, size: 26, arc: 0, rot: 0, opacity: 1, visible: true }, findAnchor('f-chest-c'));
    renderStage(); renderLayers(); renderInspector(); commit();
  });

  function crestSVG(o) {
    var c1 = o.c1, c2 = o.c2, c3 = o.c3, t = (o.initials || '').slice(0, 4).toUpperCase(), shape;
    if (o.shape === 'round') shape = '<circle cx="100" cy="100" r="90" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="10"/><circle cx="100" cy="100" r="68" fill="none" stroke="' + c2 + '" stroke-width="3"/>';
    else if (o.shape === 'diamond') shape = '<path d="M100 8 L192 100 L100 192 L8 100 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="10" stroke-linejoin="round"/>';
    else if (o.shape === 'star') shape = '<path d="M100 8 L125 72 L193 77 L141 120 L158 187 L100 150 L42 187 L59 120 L7 77 L75 72 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="8" stroke-linejoin="round"/>';
    else shape = '<path d="M22 18 H178 V98 C178 148 140 176 100 194 C60 176 22 148 22 98 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="10" stroke-linejoin="round"/><rect x="28" y="24" width="144" height="26" fill="' + c2 + '"/>';
    var size = [84, 84, 72, 56, 44][t.length] || 44, cy = (o.shape === 'shield' || o.shape === 'star') ? 118 : 100;
    var txt = t ? '<text x="100" y="' + (cy + size * 0.35) + '" text-anchor="middle" font-family="Arial Black, Impact, Arial, sans-serif" font-weight="900" font-size="' + size + '" fill="' + c3 + '">' + esc(t) + '</text>' : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">' + shape + txt + '</svg>';
  }
  function addCrest(o) {
    var id = newId('a');
    CKC.assets[id] = { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(crestSVG(o)), ar: 1, name: 'Crest ' + (o.initials || '') };
    addImage(id, 'crest');
  }
  $('#btn-crest-toggle').addEventListener('click', function () {
    var f = $('#crest-form'); f.hidden = !f.hidden;
    if (!f.hidden) { $('#crest-c1').value = state.colors.accent; $('#crest-c2').value = state.colors.secondary; $('#crest-c3').value = contrast(state.colors.accent); }
  });
  $('#btn-crest-add').addEventListener('click', function () {
    addCrest({ shape: $('#crest-shape').value, initials: $('#crest-text').value, c1: $('#crest-c1').value, c2: $('#crest-c2').value, c3: $('#crest-c3').value });
    renderStage(); renderLayers(); renderInspector(); commit();
  });

  /* ---------- grids and buttons ---------- */
  $('#sport-grid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sport]'); if (!b) return;
    applySport(b.dataset.sport); ui.selectedId = null; refreshAll(); commit();
  });
  $('#pattern-grid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pattern]'); if (!b) return;
    state.pattern.type = b.dataset.pattern; renderPatternGrid(); renderStage(); commit();
  });
  $('#preset-grid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-preset]'); if (b) applyPreset(CKC.PRESETS[Number(b.dataset.preset)]);
  });
  $('#btn-swap').addEventListener('click', function () {
    var c = state.colors, t = c.primary; c.primary = c.secondary; c.secondary = t; refreshAll(); commit();
  });
  $('#btn-random').addEventListener('click', function () {
    var h = Math.floor(Math.random() * 360), pats = CKC.PATTERNS, dark = '#14171f';
    var p = hslHex(h, 72, 44), s = Math.random() < 0.5 ? '#ffffff' : hslHex((h + 150 + Math.random() * 60) % 360, 80, 55), a = Math.random() < 0.5 ? dark : s;
    applyPreset({ pattern: pats[1 + Math.floor(Math.random() * (pats.length - 1))].k, size: 16 + Math.floor(Math.random() * 24),
      colors: { primary: p, secondary: s, accent: a, sleeves: a, collar: a, shorts: Math.random() < 0.5 ? '#ffffff' : dark, shortsTrim: s, socks: p, socksTrim: s } });
  });
  $('#btn-new').addEventListener('click', function () {
    if (!confirm('Start a new kit? Your current design will be cleared.')) return;
    loadFresh(); toast('New kit ready');
  });
  $$('.tab-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.tab-btn').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      $$('.tabpanel').forEach(function (p) { p.hidden = p.dataset.panel !== b.dataset.tab; });
    });
  });
  function syncView() { $$('#view-seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.view === ui.view); }); }
  $('#view-seg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; ui.view = b.dataset.view; syncView(); renderStage();
  });
  $('#snap').addEventListener('change', function (e) { ui.snap = e.target.checked; });
  $('#exp-scale').addEventListener('change', function (e) { ui.scale = Number(e.target.value); });
  $('#btn-undo').addEventListener('click', function () { jump(-1); });
  $('#btn-redo').addEventListener('click', function () { jump(1); });

  /* ---------- export / save / load ---------- */
  function slug(s) { return (s || '').toLowerCase().replace(/[^a-z0-9\u0400-\u04ff]+/g, '-').replace(/^-+|-+$/g, ''); }
  function fileName(view, ext) { return (slug(state.team) || 'kit') + '-' + state.sport + '-' + view + '.' + ext; }
  async function doExport(view, kind) {
    try {
      toast('Preparing export\u2026');
      var r = await CKC.buildExport(state, view, { scale: ui.scale });
      var blob = kind === 'svg' ? new Blob([r.svg], { type: 'image/svg+xml' }) : await CKC.svgToPNG(r.svg, r.w, r.h);
      CKC.download(blob, fileName(view, kind)); toast('Downloaded');
    } catch (err) { console.error(err); toast('Export failed. Try a smaller size.'); }
  }
  $('#btn-download').addEventListener('click', function () { doExport(ui.view, 'png'); });
  $('#btn-png').addEventListener('click', function () { doExport(ui.view === 'both' ? 'front' : ui.view, 'png'); });
  $('#btn-sheet').addEventListener('click', function () { doExport('both', 'png'); });
  $('#btn-svg').addEventListener('click', function () { doExport(ui.view === 'both' ? 'front' : ui.view, 'svg'); });
  $('#btn-save').addEventListener('click', function () {
    var data = JSON.stringify({ app: 'kitforge', version: 1, state: state, assets: usedAssets() });
    CKC.download(new Blob([data], { type: 'application/json' }), (slug(state.team) || 'kit') + '.kitforge.json'); toast('Project saved');
  });
  function loadProject(d) {
    if (!d || !d.state || !CKC.SPORTS[d.state.sport]) throw new Error('bad file');
    Object.keys(d.assets || {}).forEach(function (k) { CKC.assets[k] = d.assets[k]; });
    state = mergeState(d.state); ui.selectedId = null; resetHistory(); refreshAll();
  }
  $('#load-input').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () { try { loadProject(JSON.parse(r.result)); toast('Project loaded'); } catch (err) { toast('That is not a KitForge project file'); } };
    r.readAsText(f); e.target.value = '';
  });

  /* ---------- keyboard ---------- */
  var nudgeT;
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    var typing = tag === 'textarea' || tag === 'select' || (tag === 'input' && ['text', 'number', 'search'].indexOf(e.target.type) >= 0);
    if ((e.ctrlKey || e.metaKey) && !typing) {
      var k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); jump(e.shiftKey ? 1 : -1); return; }
      if (k === 'y') { e.preventDefault(); jump(1); return; }
    }
    if (typing) return;
    var el = getEl(ui.selectedId); if (!el) return;
    var step = e.shiftKey ? 10 : 1, moved = true;
    if (e.key === 'ArrowLeft') el.x -= step; else if (e.key === 'ArrowRight') el.x += step;
    else if (e.key === 'ArrowUp') el.y -= step; else if (e.key === 'ArrowDown') el.y += step;
    else moved = false;
    if (e.key === 'Delete' || e.key === 'Backspace') { if (el.role === 'free') { e.preventDefault(); removeEl(el.id); } return; }
    if (e.key === 'Escape') { select(null); return; }
    if (moved) { e.preventDefault(); el.anchor = null; renderStage(); clearTimeout(nudgeT); nudgeT = setTimeout(commit, 400); }
  });

  /* ---------- init ---------- */
  function refreshAll() {
    updateVisibility(); syncInputs(); renderSportGrid(); renderPatternGrid();
    renderLayers(); renderInspector(); syncView(); renderStage();
  }
  function loadFresh() {
    state = baseState();
    var C = state.colors;
    addCrest({ shape: 'shield', initials: 'FC', c1: C.accent, c2: C.secondary, c3: '#ffffff' });
    ui.selectedId = null; ui.view = 'front';
    resetHistory(); refreshAll(); commit();
  }
  function init() {
    loadGoogleFonts(); fillFontSelects(); renderPresetGrid();
    var loaded = false;
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) { loadProject(JSON.parse(raw)); loaded = true; }
    } catch (e) { loaded = false; }
    if (!loaded) loadFresh();
  }
  CKC.getState = function () { return state; };
  init();
})();
