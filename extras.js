/* KitForge extras: 16 more patterns, 20 more quick styles, and a colour library.
   Load after render.js and before app.js. */
(function (g) {
  'use strict';
  var CKC = g.CKC;

  /* ---------- patterns: each draws in colour c2 over the main colour, in a 420 x 440 box ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var W = 420, H = 440;
  function rect(x, y, w, h, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; }

  var EXTRA = {
    dots: function (s, c1, c2) { var o = '', r = Math.max(3, s / 4), st = Math.max(12, s * .75), x, y, row = 0; for (y = 0; y < H; y += st, row++) for (x = (row % 2) * st / 2; x < W; x += st) o += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c2 + '"/>'; return o; },
    zigzag: function (s, c1, c2) { var o = '', y, x, p, n; for (y = 20; y < H; y += s * 2.4) { p = ''; for (x = -20, n = 0; x <= W + 20; x += s, n++) p += x + ',' + (y + (n % 2 ? s * .6 : 0)) + ' '; o += '<polyline points="' + p + '" fill="none" stroke="' + c2 + '" stroke-width="' + s * .5 + '" stroke-linejoin="miter"/>'; } return o; },
    diamonds: function (s, c1, c2) { var o = '', d = Math.max(20, s * 1.6), r, c; for (r = -1; r < H / d + 1; r++) for (c = -1; c < W / d + 1; c++) if ((r + c) % 2 === 0) { var cx = c * d, cy = r * d; o += '<polygon points="' + cx + ',' + (cy - d / 2) + ' ' + (cx + d / 2) + ',' + cy + ' ' + cx + ',' + (cy + d / 2) + ' ' + (cx - d / 2) + ',' + cy + '" fill="' + c2 + '"/>'; } return o; },
    cross: function (s, c1, c2) { return rect(200 - s * .8, -20, s * 1.6, H + 40, c2) + rect(-20, 120 - s * .8, W + 40, s * 1.6, c2); },
    waves: function (s, c1, c2) { var o = '', y, x, p; for (y = 10; y < H + 30; y += s * 1.8) { p = 'M-20,' + y; for (x = -20; x < W + 40; x += 60) p += ' q15,' + -s * .7 + ' 30,0 t30,0'; o += '<path d="' + p + '" fill="none" stroke="' + c2 + '" stroke-width="' + s * .55 + '"/>'; } return o; },
    honeycomb: function (s, c1, c2) { var o = '', r = Math.max(12, s * .9), w = Math.sqrt(3) * r, row, c, cx, cy, i, p; for (row = -1; row < H / (r * 1.5) + 1; row++) for (c = -1; c < W / w + 1; c++) { cx = c * w + (row % 2 ? w / 2 : 0); cy = row * r * 1.5; p = ''; for (i = 0; i < 6; i++) p += (cx + r * .88 * Math.cos(Math.PI / 3 * i + Math.PI / 6)).toFixed(1) + ',' + (cy + r * .88 * Math.sin(Math.PI / 3 * i + Math.PI / 6)).toFixed(1) + ' '; o += '<polygon points="' + p + '" fill="none" stroke="' + c2 + '" stroke-width="' + Math.max(2, s / 8) + '"/>'; } return o; },
    camo: function (s, c1, c2) { var R = rng(11), o = '', i, n = 46, a, b; for (i = 0; i < n; i++) { a = R() * W; b = R() * H; var rx = s * (.9 + R() * 1.4), ry = s * (.5 + R() * .9); o += '<ellipse cx="' + a.toFixed(0) + '" cy="' + b.toFixed(0) + '" rx="' + rx.toFixed(0) + '" ry="' + ry.toFixed(0) + '" transform="rotate(' + (R() * 180).toFixed(0) + ' ' + a.toFixed(0) + ' ' + b.toFixed(0) + ')" fill="' + c2 + '" fill-opacity="' + (.85 + R() * .15).toFixed(2) + '"/>'; } return o; },
    shards: function (s, c1, c2) { var R = rng(5), o = '', i, x, y, k = Math.max(26, s * 2.2); for (y = -k; y < H + k; y += k) for (x = -k; x < W + k; x += k) { if (R() < .5) continue; o += '<polygon points="' + x + ',' + y + ' ' + (x + k * (.6 + R() * .8)).toFixed(0) + ',' + (y + k * R()).toFixed(0) + ' ' + (x + k * R()).toFixed(0) + ',' + (y + k * (.7 + R() * .6)).toFixed(0) + '" fill="' + c2 + '" fill-opacity="' + (.35 + R() * .65).toFixed(2) + '"/>'; } return o; },
    barcode: function (s, c1, c2) { var R = rng(21), o = '', x = -10, w; while (x < W) { w = 2 + R() * s * .6; if (R() < .6) o += rect(x.toFixed(1), -20, w.toFixed(1), H + 40, c2); x += w + 2 + R() * s * .4; } return o; },
    pixels: function (s, c1, c2) { var R = rng(9), o = '', q = Math.max(10, s * .6), x, y; for (y = 0; y < H; y += q) for (x = -10; x < W; x += q) if (R() < Math.max(0, 1 - y / H) * 1.1 - .1) o += rect(x, y, q - 1, q - 1, c2); return o; },
    sunburst: function (s, c1, c2) { var o = '', n = Math.max(10, Math.round(500 / (s + 8))) * 2, i, a1, a2, R = 700; for (i = 0; i < n; i += 2) { a1 = Math.PI * 2 * i / n; a2 = Math.PI * 2 * (i + 1) / n; o += '<polygon points="200,120 ' + (200 + R * Math.cos(a1)).toFixed(0) + ',' + (120 + R * Math.sin(a1)).toFixed(0) + ' ' + (200 + R * Math.cos(a2)).toFixed(0) + ',' + (120 + R * Math.sin(a2)).toFixed(0) + '" fill="' + c2 + '"/>'; } return o; },
    triangles: function (s, c1, c2) { var o = '', t = Math.max(26, s * 2), r, c, x, y; for (r = -1; r < H / t + 1; r++) for (c = -1; c < W / t + 1; c++) { x = c * t + (r % 2 ? t / 2 : 0); y = r * t; o += '<polygon points="' + x + ',' + (y + t) + ' ' + (x + t / 2) + ',' + y + ' ' + (x + t) + ',' + (y + t) + '" fill="' + c2 + '"/>'; } return o; },
    vee: function (s, c1, c2) { return '<polyline points="-20,10 200,' + (150 + s) + ' 420,10" fill="none" stroke="' + c2 + '" stroke-width="' + s * 2.2 + '" stroke-linejoin="miter"/>'; },
    diagHalf: function (s, c1, c2) { return '<polygon points="-20,' + H + ' ' + (W + 20) + ',-20 ' + (W + 20) + ',' + H + '" fill="' + c2 + '"/>'; },
    doubleHoops: function (s, c1, c2) { var o = '', y; for (y = 18; y < H; y += s * 2.6) o += rect(-20, y, W + 40, s, c2) + rect(-20, y + s * 1.25, W + 40, Math.max(3, s / 4), c2); return o; },
    fadeSide: function (s, c1, c2, uid) { return '<defs><linearGradient id="' + uid + '-pf" x1="0" y1="0" x2="1" y2="0"><stop offset=".15" stop-color="' + c2 + '" stop-opacity="0"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' + rect(-20, -20, 460, 480, 'url(#' + uid + '-pf)'); }
  };
  var LABELS = { dots: 'Dots', zigzag: 'Zigzag', diamonds: 'Harlequin', cross: 'Cross', waves: 'Waves', honeycomb: 'Honeycomb', camo: 'Camo', shards: 'Shards', barcode: 'Barcode', pixels: 'Pixel fade', sunburst: 'Sunburst', triangles: 'Triangles', vee: 'Big V', diagHalf: 'Diagonal half', doubleHoops: 'Double hoops', fadeSide: 'Side fade' };
  Object.keys(EXTRA).forEach(function (k) { CKC.PATTERNS.push({ k: k, label: LABELS[k] }); });

  var origPattern = CKC.patternMarkup;
  CKC.patternMarkup = function (type, s, c1, c2, uid) {
    return EXTRA[type] ? EXTRA[type](Number(s) || 26, c1, c2, uid) : origPattern(type, s, c1, c2, uid);
  };
  CKC.EXTRA_PATTERNS = EXTRA;

  /* ---------- quick styles ---------- */
  function P(name, p, s, a, pattern, size, sh, shT, so, soT) {
    return { name: name, pattern: pattern, size: size, colors: { primary: p, secondary: s, accent: a, sleeves: a, collar: a, shorts: sh, shortsTrim: shT, socks: so, socksTrim: soT } };
  }
  [
    P('Night Blue', '#0b1f5c', '#38bdf8', '#38bdf8', 'sunburst', 18, '#0b1f5c', '#38bdf8', '#0b1f5c', '#38bdf8'),
    P('Volt Camo', '#111827', '#a3e635', '#a3e635', 'camo', 22, '#111827', '#a3e635', '#111827', '#a3e635'),
    P('Terracotta', '#c2410c', '#fed7aa', '#431407', 'waves', 16, '#431407', '#fed7aa', '#c2410c', '#fed7aa'),
    P('Pink Pixel', '#be185d', '#fbcfe8', '#fbcfe8', 'pixels', 28, '#ffffff', '#be185d', '#be185d', '#fbcfe8'),
    P('Harlequin', '#ffffff', '#111111', '#dc2626', 'diamonds', 26, '#111111', '#ffffff', '#ffffff', '#111111'),
    P('Teal Shards', '#0f766e', '#99f6e4', '#042f2e', 'shards', 24, '#042f2e', '#99f6e4', '#0f766e', '#99f6e4'),
    P('Gold Double', '#1e293b', '#fbbf24', '#fbbf24', 'doubleHoops', 14, '#1e293b', '#fbbf24', '#1e293b', '#fbbf24'),
    P('Crimson Cross', '#ffffff', '#b91c1c', '#b91c1c', 'cross', 26, '#b91c1c', '#ffffff', '#ffffff', '#b91c1c'),
    P('Graphite Dots', '#374151', '#9ca3af', '#f3f4f6', 'dots', 22, '#111827', '#9ca3af', '#374151', '#f3f4f6'),
    P('Lime Zigzag', '#365314', '#bef264', '#bef264', 'zigzag', 18, '#1a2e05', '#bef264', '#365314', '#bef264'),
    P('Ice Honeycomb', '#e0f2fe', '#0284c7', '#075985', 'honeycomb', 22, '#075985', '#e0f2fe', '#e0f2fe', '#0284c7'),
    P('Orange Fade', '#111111', '#f97316', '#f97316', 'fadeSide', 26, '#111111', '#f97316', '#111111', '#f97316'),
    P('Violet Vee', '#4c1d95', '#ddd6fe', '#ddd6fe', 'vee', 18, '#4c1d95', '#ddd6fe', '#4c1d95', '#ddd6fe'),
    P('Barcode Black', '#0a0a0a', '#e5e5e5', '#e5e5e5', 'barcode', 16, '#0a0a0a', '#e5e5e5', '#0a0a0a', '#e5e5e5'),
    P('Maroon Triangles', '#7f1d1d', '#fca5a5', '#fde68a', 'triangles', 22, '#7f1d1d', '#fde68a', '#7f1d1d', '#fde68a'),
    P('Forest Half', '#14532d', '#f0fdf4', '#f0fdf4', 'diagHalf', 20, '#f0fdf4', '#14532d', '#14532d', '#f0fdf4'),
    P('Sand & Navy', '#e7d9b8', '#1e3a8a', '#1e3a8a', 'pinstripe', 18, '#1e3a8a', '#e7d9b8', '#e7d9b8', '#1e3a8a'),
    P('Coral Reef', '#fb7185', '#fff1f2', '#9f1239', 'stripes', 20, '#9f1239', '#fff1f2', '#fb7185', '#fff1f2'),
    P('Silver Chevron', '#cbd5e1', '#0f172a', '#0f172a', 'chevron', 14, '#0f172a', '#cbd5e1', '#cbd5e1', '#0f172a'),
    P('Ocean Gradient', '#0369a1', '#082f49', '#fde047', 'gradient', 26, '#082f49', '#fde047', '#0369a1', '#fde047')
  ].forEach(function (p) { CKC.PRESETS.push(p); });

  /* ---------- colour library ---------- */
  var SWATCHES = [
    ['Reds', ['#7f1d1d', '#b91c1c', '#dc2626', '#ef4444', '#f87171', '#be123c', '#fb7185', '#fecdd3']],
    ['Oranges and yellows', ['#7c2d12', '#c2410c', '#f97316', '#fb923c', '#f59e0b', '#fbbf24', '#facc15', '#fef08a']],
    ['Greens', ['#052e16', '#14532d', '#15803d', '#16a34a', '#4ade80', '#a3e635', '#0f766e', '#2dd4bf']],
    ['Blues', ['#0b1f5c', '#1e3a8a', '#1d4ed8', '#2563eb', '#0284c7', '#38bdf8', '#7dd3fc', '#bae6fd']],
    ['Purples and pinks', ['#2e1065', '#4c1d95', '#6d28d9', '#8b5cf6', '#be185d', '#ec4899', '#f9a8d4', '#e879f9']],
    ['Neutrals', ['#000000', '#111827', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#f3f4f6', '#ffffff']],
    ['Earth and metal', ['#431407', '#78350f', '#a16207', '#d4a017', '#e7d9b8', '#c0c0c0', '#b08d57', '#4b5563']]
  ];
  var TARGETS = [['Main', 'colors.primary'], ['Pattern', 'colors.secondary'], ['Trim', 'colors.accent'], ['Collar', 'colors.collar'], ['Sleeves', 'colors.sleeves'], ['Shorts', 'colors.shorts'], ['Socks', 'colors.socks']];

  function initLibrary() {
    var anchor = document.querySelector('[data-panel="design"] .colors');
    if (!anchor) return;
    var wrap = document.createElement('div'); wrap.className = 'library';
    var cur = 'colors.primary';
    wrap.innerHTML = '<details><summary>Colour library <span>56 colours</span></summary><div class="seg lib-target" role="tablist" aria-label="Apply colour to">' +
      TARGETS.map(function (t, i) { return '<button type="button" data-target="' + t[1] + '"' + (i === 0 ? ' class="on"' : '') + '>' + t[0] + '</button>'; }).join('') + '</div>' +
      SWATCHES.map(function (grp) { return '<p class="lib-name">' + grp[0] + '</p><div class="swatches">' + grp[1].map(function (c) { return '<button type="button" class="sw" style="--c:' + c + '" data-hex="' + c + '" aria-label="' + c + '" title="' + c + '"></button>'; }).join('') + '</div>'; }).join('') + '</details>';
    anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    wrap.addEventListener('click', function (e) {
      var t = e.target.closest('[data-target]'), s = e.target.closest('[data-hex]');
      if (t) { cur = t.dataset.target; [].forEach.call(wrap.querySelectorAll('[data-target]'), function (b) { b.classList.toggle('on', b === t); }); }
      if (s) {
        var input = document.querySelector('input[data-bind="' + cur + '"]'); if (!input) return;
        input.value = s.dataset.hex;
        input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  }
  CKC.initColourLibrary = initLibrary;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLibrary); else initLibrary();
})(window);
