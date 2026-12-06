(function (g) {
  'use strict';
  var CKC = g.CKC;
  CKC.assets = CKC.assets || {};

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  CKC.esc = esc;

  /* ---------- patterns (drawn in the secondary colour over the main colour) ---------- */
  function patternMarkup(type, s, c1, c2, uid) {
    var W = 420, H = 440, o = '', i, k, f = 'fill="' + c2 + '"';
    s = Number(s) || 26;
    switch (type) {
      case 'hoops':
        for (i = 24; i < H; i += s * 2) o += '<rect x="-20" y="' + i + '" width="' + (W + 40) + '" height="' + s + '" ' + f + '/>';
        break;
      case 'stripes':
        var K = Math.ceil(240 / (s * 2)) + 1;
        for (k = -K; k <= K; k++) o += '<rect x="' + (200 + k * s * 2 - s / 2) + '" y="-20" width="' + s + '" height="' + (H + 40) + '" ' + f + '/>';
        break;
      case 'pinstripe':
        var p = Math.max(8, Math.round(s / 2)), KP = Math.ceil(240 / p);
        for (k = -KP; k <= KP; k++) o += '<rect x="' + (200 + k * p - 1) + '" y="-20" width="2" height="' + (H + 40) + '" ' + f + '/>';
        break;
      case 'halves':
        o = '<rect x="200" y="-20" width="240" height="' + (H + 40) + '" ' + f + '/>';
        break;
      case 'quarters':
        o = '<rect x="-20" y="-20" width="220" height="210" ' + f + '/><rect x="200" y="190" width="240" height="' + H + '" ' + f + '/>';
        break;
      case 'sash':
        o = '<line x1="10" y1="-10" x2="390" y2="380" stroke="' + c2 + '" stroke-width="' + (s * 2.4) + '"/>';
        break;
      case 'chevron':
        for (i = 0; i < 5; i++) {
          var y = 70 + i * s * 2.1;
          o += '<polyline points="20,' + y + ' 200,' + (y + 90) + ' 380,' + y + '" fill="none" stroke="' + c2 + '" stroke-width="' + s + '" stroke-linejoin="miter"/>';
        }
        break;
      case 'band':
        o = '<rect x="-20" y="' + (150 - s * 0.8) + '" width="' + (W + 40) + '" height="' + (s * 1.6) + '" ' + f + '/>';
        break;
      case 'center':
        o = '<rect x="' + (200 - s * 0.7) + '" y="-20" width="' + (s * 1.4) + '" height="' + (H + 40) + '" ' + f + '/>';
        break;
      case 'panels':
        o = '<rect x="-20" y="-20" width="125" height="' + (H + 40) + '" ' + f + '/><rect x="295" y="-20" width="125" height="' + (H + 40) + '" ' + f + '/>';
        break;
      case 'yoke':
        o = '<path d="M-20,-20 H420 V' + (60 + s) + ' L200,' + (130 + s) + ' L-20,' + (60 + s) + ' Z" ' + f + '/>';
        break;
      case 'checker':
        var sq = Math.max(14, s), r, c;
        for (r = 0; r * sq < H; r++) for (c = 0; c * sq < W; c++) {
          if ((r + c) % 2 === 0) o += '<rect x="' + (c * sq - 10) + '" y="' + (r * sq) + '" width="' + sq + '" height="' + sq + '" ' + f + '/>';
        }
        break;
      case 'diagonal':
        o = '<g transform="rotate(-35 200 200)">';
        for (i = -280; i < 720; i += s * 2) o += '<rect x="-300" y="' + i + '" width="1000" height="' + s + '" ' + f + '/>';
        o += '</g>';
        break;
      case 'gradient':
        o = '<defs><linearGradient id="' + uid + '-pg" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="' + c2 + '" stop-opacity="0"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
            '<rect x="-20" y="-20" width="460" height="480" fill="url(#' + uid + '-pg)"/>';
        break;
      default:
        o = '';
    }
    return o;
  }
  CKC.patternMarkup = patternMarkup;

  /* ---------- background ---------- */
  CKC.bgMarkup = function (bg, uid, x, y, w, h, colors) {
    if (!bg || bg === 'transparent') return '';
    var rect = function (fill) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>'; };
    if (bg === 'light') return rect('#ffffff');
    var a, b;
    if (bg === 'studio') { a = '#f5f7fb'; b = '#c9d2df'; }
    else if (bg === 'dark') { a = '#1d2638'; b = '#0a0e16'; }
    else { a = colors.primary; b = colors.primary; }
    var out = '<defs><linearGradient id="' + uid + '-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>' +
      '<linearGradient id="' + uid + '-bgo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient></defs>';
    out += rect('url(#' + uid + '-bg)');
    if (bg === 'team') out += rect('url(#' + uid + '-bgo)');
    return out;
  };

  CKC.elTransform = function (el) {
    return 'translate(' + el.x + ' ' + el.y + ') rotate(' + (el.rot || 0) + ')' + (el.flip ? ' scale(-1 1)' : '');
  };

  var FOLDS = '<path d="M120,200 Q138,260 126,318" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="14" stroke-linecap="round"/>' +
    '<path d="M280,200 Q262,260 274,318" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="14" stroke-linecap="round"/>' +
    '<path d="M200,110 Q206,220 200,330" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="46"/>';

  /* ---------- elements (logos, text, name, number) ---------- */
  function elementMarkup(el, state, uid, selected, interactive) {
    var P = state.player, inner = '', bw = 0, bh = 0, text;
    if (el.kind === 'image') {
      var a = CKC.assets[el.assetId];
      if (!a) return '';
      bw = el.w; bh = el.w * a.ar;
      inner = '<image href="' + a.src + '" x="' + (-bw / 2) + '" y="' + (-bh / 2) + '" width="' + bw + '" height="' + bh + '" preserveAspectRatio="xMidYMid meet"/>';
    } else {
      var isRole = el.role === 'name' || el.role === 'number';
      var st = isRole ? P : el;
      text = el.role === 'name' ? P.name : el.role === 'number' ? P.number : el.text;
      text = text == null ? '' : String(text);
      if (el.role === 'name' && P.upper) text = text.toUpperCase();
      if (!text) return '';
      var f = CKC.fontByName(st.font);
      var sp = Number(st.spacing) || 0, ow = Number(st.outlineW) || 0, size = el.size;
      var attrs = 'font-family="' + esc(CKC.fontStack(f.name)) + '" font-weight="' + f.w + '" font-size="' + size + '" fill="' + st.color + '"' +
        (ow > 0 ? ' stroke="' + st.outline + '" stroke-width="' + ow + '" stroke-linejoin="round" paint-order="stroke"' : '') +
        (sp ? ' letter-spacing="' + sp + '"' : '');
      bw = Math.max(size * 0.5, text.length * (size * 0.58 + sp));
      bh = size * 1.15;
      var arc = Number(el.arc) || 0;
      if (arc > 0) {
        var R = Math.max(bw / 2 + 12, 60), pid = uid + '-arc-' + el.id;
        inner = '<defs><path id="' + pid + '" d="M' + (-R) + ',' + arc + ' Q0,' + (-arc) + ' ' + R + ',' + arc + '"/></defs>' +
          '<text ' + attrs + ' text-anchor="middle" dy="0.35em"><textPath href="#' + pid + '" xlink:href="#' + pid + '" startOffset="50%">' + esc(text) + '</textPath></text>';
        bh += arc;
      } else {
        inner = '<text ' + attrs + ' text-anchor="middle" dy="0.35em" x="0" y="0">' + esc(text) + '</text>';
      }
    }
    var out = '<g' + (interactive ? ' data-el="' + el.id + '" class="el' + (selected ? ' sel' : '') + '"' : '') +
      ' transform="' + CKC.elTransform(el) + '"' + (el.opacity != null && el.opacity < 1 ? ' opacity="' + el.opacity + '"' : '') + '>';
    if (interactive) {
      out += '<rect x="' + (-bw / 2 - 4) + '" y="' + (-bh / 2 - 4) + '" width="' + (bw + 8) + '" height="' + (bh + 8) + '" fill="transparent"/>';
    }
    out += inner;
    if (interactive) {
      out += '<rect class="selbox" x="' + (-bw / 2 - 6) + '" y="' + (-bh / 2 - 6) + '" width="' + (bw + 12) + '" height="' + (bh + 12) + '" fill="none" stroke="#2f5bff" stroke-width="1.6" stroke-dasharray="5 4" pointer-events="none"/>';
    }
    return out + '</g>';
  }

  /* ---------- the whole kit for one side ---------- */
  CKC.buildKit = function (state, side, opts) {
    opts = opts || {};
    var uid = opts.uid || 'k', back = side === 'back', interactive = !!opts.interactive;
    var sp = CKC.SPORTS[state.sport], gm = CKC.GARMENTS[sp.garment], C = state.colors;
    var showShorts = !!(sp.shorts && state.shorts.show);
    var showSocks = !!(sp.socks && state.socks.show);
    var sh = showShorts ? CKC.SHORTS[sp.shorts] : null;
    var bottom = gm.hem, sockT = sh ? sh.bottom - 14 : gm.hem - 10, sockH = 140;
    if (sh) bottom = Math.max(bottom, sh.bottom);
    if (showSocks) bottom = Math.max(bottom, sockT + sockH + 12);
    var PAD = 26, vb = [-PAD, -PAD + 6, 400 + PAD * 2, bottom + PAD * 2 - 6];
    var H = bottom + 60;

    var defs = '<linearGradient id="' + uid + '-shade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="0">' +
      '<stop offset="0" stop-color="#000" stop-opacity=".30"/><stop offset=".2" stop-color="#000" stop-opacity="0"/>' +
      '<stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".30"/></linearGradient>' +
      '<filter id="' + uid + '-ds" x="-20%" y="-10%" width="140%" height="130%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#000" flood-opacity=".28"/></filter>';
    var shadeRect = state.shading ? '<rect x="-30" y="-30" width="460" height="' + H + '" fill="url(#' + uid + '-shade)"/>' : '';

    /* socks */
    var socks = '';
    if (showSocks) {
      var T = sockT, B = T + sockH, sp2 = state.socks.pattern;
      var paths = [
        'M124,' + T + ' L188,' + T + ' L184,' + B + ' Q154,' + (B + 10) + ' 126,' + B + ' Z',
        'M276,' + T + ' L212,' + T + ' L216,' + B + ' Q246,' + (B + 10) + ' 274,' + B + ' Z'
      ];
      paths.forEach(function (d, i) {
        var id = uid + '-sock' + i;
        defs += '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>';
        socks += '<g clip-path="url(#' + id + ')"><rect x="100" y="' + (T - 4) + '" width="200" height="' + (sockH + 30) + '" fill="' + C.socks + '"/>';
        if (sp2 === 'cuff' || sp2 === 'hoops') socks += '<rect x="100" y="' + T + '" width="200" height="16" fill="' + C.socksTrim + '"/>';
        if (sp2 === 'hoops') socks += '<rect x="100" y="' + (T + 46) + '" width="200" height="9" fill="' + C.socksTrim + '"/><rect x="100" y="' + (T + 66) + '" width="200" height="9" fill="' + C.socksTrim + '"/>';
        if (sp2 === 'band') socks += '<rect x="100" y="' + (T + 52) + '" width="200" height="26" fill="' + C.socksTrim + '"/>';
        if (state.shading) socks += '<rect x="-30" y="-30" width="460" height="' + H + '" fill="url(#' + uid + '-shade)"/>';
        socks += '</g><path d="' + d + '" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.4" stroke-linejoin="round"/>';
      });
    }

    /* shorts */
    var shorts = '';
    if (sh) {
      defs += '<clipPath id="' + uid + '-sh"><path d="' + sh.path + '"/></clipPath>';
      var tr = state.shorts.trim;
      shorts += '<g clip-path="url(#' + uid + '-sh)"><rect x="60" y="' + (sh.top - 4) + '" width="280" height="' + (sh.bottom - sh.top + 20) + '" fill="' + C.shorts + '"/>';
      if (tr === 'band' || tr === 'both') shorts += '<rect x="60" y="' + sh.top + '" width="280" height="16" fill="' + C.shortsTrim + '"/>';
      if (tr === 'stripe' || tr === 'both') {
        shorts += '<polygon points="' + sh.lt + ',' + sh.top + ' ' + (sh.lt + 16) + ',' + sh.top + ' ' + (sh.lb + 16) + ',' + (sh.ob + 6) + ' ' + sh.lb + ',' + (sh.ob + 6) + '" fill="' + C.shortsTrim + '"/>' +
          '<polygon points="' + (sh.rt - 16) + ',' + sh.top + ' ' + sh.rt + ',' + sh.top + ' ' + sh.rb + ',' + (sh.ob + 6) + ' ' + (sh.rb - 16) + ',' + (sh.ob + 6) + '" fill="' + C.shortsTrim + '"/>';
      }
      shorts += '<path d="M200,' + sh.top + ' L200,' + sh.crotch + '" stroke="#000" stroke-opacity=".2" stroke-width="1.4"/>';
      if (state.shading) shorts += '<rect x="-30" y="-30" width="460" height="' + H + '" fill="url(#' + uid + '-shade)"/>';
      shorts += '</g><path d="' + sh.path + '" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.4" stroke-linejoin="round"/>';
    }

    /* shirt */
    var body = gm.body(state.neck, back);
    defs += '<clipPath id="' + uid + '-shirt"><path d="' + body + '"/></clipPath>';
    var shirt = '<g clip-path="url(#' + uid + '-shirt)"><rect x="-30" y="-30" width="460" height="' + (gm.hem + 60) + '" fill="' + C.primary + '"/>';
    shirt += patternMarkup(state.pattern.type, state.pattern.size, C.primary, C.secondary, uid);
    var sc = null;
    if (gm.sleeveL) {
      if (state.sleeveMode === 'secondary') sc = C.secondary;
      else if (state.sleeveMode === 'accent') sc = C.accent;
      else if (state.sleeveMode === 'custom') sc = C.sleeves;
    }
    if (sc) shirt += '<path d="' + gm.sleeveL + '" fill="' + sc + '"/><path d="' + gm.sleeveR + '" fill="' + sc + '"/>';
    if (state.trims.hem) shirt += '<path d="' + gm.hemPath + '" fill="none" stroke="' + C.accent + '" stroke-width="18"/>';
    if (state.trims.cuff) gm.cuffs.forEach(function (d) { shirt += '<path d="' + d + '" fill="none" stroke="' + C.accent + '" stroke-width="18"/>'; });
    shirt += '<path d="' + gm.collar(state.neck, back) + '" fill="none" stroke="' + C.collar + '" stroke-width="' + (state.neck === 'polo' ? 14 : 18) + '" stroke-linejoin="round"/>';
    if (sp.zip && !back) {
      shirt += '<path d="M200,54 L200,' + (gm.hem + 10) + '" stroke="' + C.accent + '" stroke-width="3"/><rect x="196" y="52" width="8" height="18" rx="3" fill="' + C.accent + '"/>';
    }
    if (state.shading) shirt += shadeRect + FOLDS;
    shirt += '</g><path d="' + body + '" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1.6" stroke-linejoin="round"/>';
    if (state.neck === 'polo' && sp.garment !== 'tank') {
      if (back) {
        shirt += '<path d="M148,24 Q200,56 252,24 L254,38 Q200,72 146,38 Z" fill="' + C.collar + '" stroke="#000" stroke-opacity=".3"/>';
      } else {
        shirt += '<path d="M148,22 L204,72 L188,94 L134,42 Z" fill="' + C.collar + '" stroke="#000" stroke-opacity=".3"/>' +
          '<path d="M252,22 L196,72 L212,94 L266,42 Z" fill="' + C.collar + '" stroke="#000" stroke-opacity=".3"/>' +
          '<path d="M194,70 L206,70 L206,126 L194,126 Z" fill="' + C.collar + '" stroke="#000" stroke-opacity=".3"/>' +
          '<circle cx="200" cy="90" r="2.6" fill="#fff" fill-opacity=".75"/><circle cx="200" cy="110" r="2.6" fill="#fff" fill-opacity=".75"/>';
      }
    }

    /* layers on top */
    var els = '';
    state.elements.forEach(function (el) {
      if (el.side !== side || el.visible === false) return;
      if (el.part === 'shorts' && !showShorts) return;
      els += elementMarkup(el, state, uid, interactive && opts.selectedId === el.id, interactive);
    });

    var hasBg = opts.bg && opts.bg !== 'transparent';
    var inner = '<defs>' + defs + '</defs>' +
      CKC.bgMarkup(opts.bg, uid, vb[0], vb[1], vb[2], vb[3], C) +
      '<g' + (hasBg ? ' filter="url(#' + uid + '-ds)"' : '') + '>' + socks + shorts + shirt + '</g>' + els;
    return { inner: inner, vb: vb };
  };

  CKC.usedFonts = function (state, view) {
    var seen = {}, out = [];
    state.elements.forEach(function (el) {
      if (el.kind !== 'text' || el.visible === false) return;
      if (view !== 'both' && el.side !== view) return;
      var n = (el.role === 'name' || el.role === 'number') ? state.player.font : el.font;
      var f = CKC.fontByName(n);
      if (!seen[f.name]) { seen[f.name] = 1; out.push(f); }
    });
    return out;
  };
})(window);
