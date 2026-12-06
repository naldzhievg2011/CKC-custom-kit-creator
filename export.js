(function (g) {
  'use strict';
  var CKC = g.CKC;
  var fontCache = {};

  function b64(buf) {
    var bytes = new Uint8Array(buf), s = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(s);
  }

  // Fetches the Google Fonts CSS and inlines the latin + cyrillic font files so exports look right everywhere.
  async function fontCSS(font) {
    if (fontCache[font.name]) return fontCache[font.name];
    var out = '';
    try {
      var css = await (await fetch('https://fonts.googleapis.com/css2?family=' + font.q + '&display=swap')).text();
      var blocks = css.split('/*').slice(1);
      for (var i = 0; i < blocks.length; i++) {
        var b = '/*' + blocks[i];
        var m0 = b.match(/^\/\*\s*([\w-]+)\s*\*\//);
        var label = m0 ? m0[1] : '';
        if (['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'].indexOf(label) < 0) continue;
        var m = b.match(/url\((https:[^)]+)\)/);
        if (!m) continue;
        var buf = await (await fetch(m[1])).arrayBuffer();
        out += b.replace(m[1], 'data:font/woff2;base64,' + b64(buf)) + '\n';
      }
    } catch (e) {
      console.warn('Could not embed font', font.name, e);
      return '';
    }
    fontCache[font.name] = out;
    return out;
  }

  var NS = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';

  CKC.buildExport = async function (state, view, opts) {
    var scale = (opts && opts.scale) || 2;
    var bg = state.bg === 'transparent' ? null : state.bg;
    var css = '', fonts = CKC.usedFonts(state, view);
    for (var i = 0; i < fonts.length; i++) css += await fontCSS(fonts[i]);
    var style = css ? '<style><![CDATA[' + css + ']]></style>' : '';

    if (view !== 'both') {
      var k = CKC.buildKit(state, view, { uid: 'x', bg: bg });
      var w = Math.round(k.vb[2] * scale), h = Math.round(k.vb[3] * scale);
      return { svg: '<svg ' + NS + ' width="' + w + '" height="' + h + '" viewBox="' + k.vb.join(' ') + '">' + style + k.inner + '</svg>', w: w, h: h };
    }

    var f = CKC.buildKit(state, 'front', { uid: 'xf' });
    var b = CKC.buildKit(state, 'back', { uid: 'xb' });
    var kw = f.vb[2], kh = f.vb[3], cap = 48, W = kw * 2, H = kh + cap;
    var dark = bg === 'dark' || bg === 'team';
    var title = (state.team ? state.team + ' \u2014 ' : '') + CKC.SPORTS[state.sport].label;
    var svg = '<svg ' + NS + ' width="' + Math.round(W * scale) + '" height="' + Math.round(H * scale) + '" viewBox="0 0 ' + W + ' ' + H + '">' + style +
      CKC.bgMarkup(bg, 'xs', 0, 0, W, H, state.colors) +
      '<svg x="0" y="0" width="' + kw + '" height="' + kh + '" viewBox="' + f.vb.join(' ') + '">' + f.inner + '</svg>' +
      '<svg x="' + kw + '" y="0" width="' + kw + '" height="' + kh + '" viewBox="' + b.vb.join(' ') + '">' + b.inner + '</svg>' +
      '<text x="' + (W / 2) + '" y="' + (kh + 30) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700" fill="' + (dark ? '#ffffff' : '#1f2937') + '">' + CKC.esc(title) + '</text></svg>';
    return { svg: svg, w: Math.round(W * scale), h: Math.round(H * scale) };
  };

  CKC.svgToPNG = function (svg, w, h) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        c.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error('PNG failed')); }, 'image/png');
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Could not render SVG')); };
      img.src = url;
    });
  };

  CKC.download = function (blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };
})(window);
