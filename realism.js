/* KitForge realism: knit texture, soft cloth folds, volume lighting, stitching and ribbed collars.
   Wraps CKC.buildKit, so the stage, PNG/SVG export and the 3D view all get it. Load after render.js and extras.js. */
(function (g) {
  'use strict';
  var CKC = g.CKC, orig = CKC.buildKit;

  function overlayDefs(u, H, bottom) {
    var R = 'x="-30" y="-30" width="460" height="' + H + '" filterUnits="userSpaceOnUse"';
    return '<filter id="' + u + '-fold" ' + R + ' color-interpolation-filters="sRGB">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.010 0.022" numOctaves="3" seed="7" result="n"/>' +
        '<feDiffuseLighting in="n" surfaceScale="8" diffuseConstant="1.3" lighting-color="#fff"><feDistantLight azimuth="235" elevation="55"/></feDiffuseLighting></filter>' +
      '<filter id="' + u + '-grain" ' + R + ' color-interpolation-filters="sRGB">' +
        '<feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="3"/>' +
        '<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.35"/></filter>' +
      '<pattern id="' + u + '-mesh" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2" cy="2" r="0.95" fill="#000" fill-opacity=".15"/></pattern>' +
      '<pattern id="' + u + '-rib" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="1.4" height="3" fill="#000" fill-opacity=".38"/></pattern>' +
      '<radialGradient id="' + u + '-hl" gradientUnits="userSpaceOnUse" cx="190" cy="130" r="190"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + u + '-low" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + bottom + '"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>';
  }

  function texture(u, H, flat, clip) {
    var r = 'x="-30" y="-30" width="460" height="' + H + '" clip-path="url(#' + clip + ')"';
    return '<rect ' + r + ' filter="url(#' + u + '-fold)" style="mix-blend-mode:multiply" opacity="' + (flat ? .28 : .4) + '"/>' +
      '<rect ' + r + ' fill="url(#' + u + '-mesh)" style="mix-blend-mode:multiply"/>' +
      '<rect ' + r + ' filter="url(#' + u + '-grain)" opacity=".16"/>' +
      '<rect ' + r + ' fill="url(#' + u + '-hl)" style="mix-blend-mode:soft-light"/>' +
      '<rect ' + r + ' fill="url(#' + u + '-low)"/>';
  }

  function stitch(d, w) { return '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="' + (w || 1.1) + '" stroke-dasharray="4 3" stroke-linecap="round"/>'; }

  CKC.buildKit = function (state, side, opts) {
    opts = opts || {};
    var u = opts.uid || 'k', plain = Object.assign({}, state, { elements: [] });
    var base = orig(plain, side, opts), full = orig(state, side, opts);
    var kit = base.inner, els = full.inner.indexOf(kit) === 0 ? full.inner.slice(kit.length) : '';
    if (!els && full.inner !== kit) return full; // unexpected shape, keep the plain render

    var cut = kit.lastIndexOf('</g>'), bottom = Number(base.vb[3]) - 46, H = bottom + 150;
    var sp = CKC.SPORTS[state.sport], gm = CKC.GARMENTS[sp.garment], x = '';

    // the three garment pieces, each clipped to its own outline
    var shirtExtra = '';
    if (state.trims && state.trims.hem) shirtExtra += stitch(gm.hemPath);
    if (state.trims && state.trims.cuff) gm.cuffs.forEach(function (d) { shirtExtra += stitch(d); });
    var back = side === 'back', collar = gm.collar(state.neck, back), cw = state.neck === 'polo' ? 14 : 18;
    shirtExtra += '<path d="' + collar + '" fill="none" stroke="url(#' + u + '-rib)" stroke-width="' + cw + '" stroke-linejoin="round"/>' + stitch(collar, 1);

    x += texture(u, H, false, u + '-shirt') + '<g clip-path="url(#' + u + '-shirt)">' + shirtExtra + '</g>';
    if (kit.indexOf('id="' + u + '-sh"') >= 0) x += texture(u, H, true, u + '-sh');
    [0, 1].forEach(function (i) { if (kit.indexOf('id="' + u + '-sock' + i + '"') >= 0) x += texture(u, H, true, u + '-sock' + i); });

    // new patterns (the original renderer does not know them): paint after the base colour
    var type = state.pattern && state.pattern.type;
    if (CKC.EXTRA_PATTERNS && CKC.EXTRA_PATTERNS[type]) {
      var re = new RegExp('(<g clip-path="url\\(#' + u + '-shirt\\)"><rect [^>]*/>)');
      var pat = CKC.patternMarkup(type, state.pattern.size, state.colors.primary, state.colors.secondary, u);
      kit = kit.replace(re, function (m) { return m + pat; });
      cut = kit.lastIndexOf('</g>');
    }

    var inner = kit.slice(0, cut).replace('<defs>', '<defs>' + overlayDefs(u, H, bottom)) + x + kit.slice(cut) + els;
    return { inner: inner, vb: base.vb };
  };

  function syncBg() {
    var st = document.getElementById('stage'), sel = document.querySelector('select[data-bind="bg"]'), c = document.querySelector('input[data-bind="colors.primary"]');
    if (!st || !sel) return;
    if (st.dataset.bg !== sel.value) st.dataset.bg = sel.value;
    if (c && st.style.getPropertyValue('--team') !== c.value) st.style.setProperty('--team', c.value);
  }
  function watch() {
    var st = document.getElementById('stage'); if (!st) return;
    new MutationObserver(syncBg).observe(st, { childList: true }); syncBg();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})(window);
