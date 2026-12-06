(function (g) {
  'use strict';
  var CKC = g.CKC = g.CKC || {};
  CKC.APP_NAME = 'KitForge';

  CKC.FONTS = [
    { name: 'Oswald', q: 'Oswald:wght@700', w: 700, tag: 'Cyrillic' },
    { name: 'Bebas Neue', q: 'Bebas+Neue', w: 400 },
    { name: 'Anton', q: 'Anton', w: 400 },
    { name: 'Teko', q: 'Teko:wght@700', w: 700 },
    { name: 'Russo One', q: 'Russo+One', w: 400, tag: 'Cyrillic' },
    { name: 'Roboto Condensed', q: 'Roboto+Condensed:wght@700', w: 700, tag: 'Cyrillic' },
    { name: 'Montserrat', q: 'Montserrat:wght@800', w: 800, tag: 'Cyrillic' },
    { name: 'Rubik', q: 'Rubik:wght@800', w: 800, tag: 'Cyrillic' },
    { name: 'Exo 2', q: 'Exo+2:wght@800', w: 800, tag: 'Cyrillic' },
    { name: 'Black Ops One', q: 'Black+Ops+One', w: 400 },
    { name: 'Bangers', q: 'Bangers', w: 400 },
    { name: 'Staatliches', q: 'Staatliches', w: 400 },
    { name: 'Orbitron', q: 'Orbitron:wght@800', w: 800 },
    { name: 'Playfair Display', q: 'Playfair+Display:wght@800', w: 800, tag: 'Cyrillic' }
  ];
  CKC.fontByName = function (n) {
    for (var i = 0; i < CKC.FONTS.length; i++) if (CKC.FONTS[i].name === n) return CKC.FONTS[i];
    return CKC.FONTS[0];
  };
  CKC.fontStack = function (n) { return "'" + n + "','Impact','Arial Black',sans-serif"; };

  CKC.SPORTS = {
    football:   { label: 'Football',   emoji: '\u26BD', garment: 'tee',  neck: 'round', shorts: 'football', socks: true,  frontNumber: false },
    basketball: { label: 'Basketball', emoji: '\uD83C\uDFC0', garment: 'tank', neck: 'round', shorts: 'basket',   socks: false, frontNumber: true },
    volleyball: { label: 'Volleyball', emoji: '\uD83C\uDFD0', garment: 'tee',  neck: 'vneck', shorts: 'volley',   socks: false, frontNumber: true },
    rugby:      { label: 'Rugby',      emoji: '\uD83C\uDFC9', garment: 'tee',  neck: 'polo',  shorts: 'football', socks: true,  frontNumber: false },
    hockey:     { label: 'Ice hockey', emoji: '\uD83C\uDFD2', garment: 'long', neck: 'vneck', shorts: 'wide',     socks: true,  frontNumber: false },
    cycling:    { label: 'Cycling',    emoji: '\uD83D\uDEB4', garment: 'tee',  neck: 'round', shorts: 'tight',    socks: false, frontNumber: false, zip: true },
    esports:    { label: 'Esports',    emoji: '\uD83C\uDFAE', garment: 'long', neck: 'polo',  shorts: null,       socks: false, frontNumber: false }
  };

  // legX = offset of each leg centre from the middle
  CKC.SHORTS = {
    football: { top: 316, bottom: 436, ob: 430, lt: 112, lb: 90, rt: 288, rb: 310, legX: 50, crotch: 380,
      path: 'M112,316 L288,316 L310,430 L212,436 L200,380 L188,436 L90,430 Z' },
    basket:   { top: 316, bottom: 486, ob: 480, lt: 104, lb: 76, rt: 296, rb: 324, legX: 56, crotch: 392,
      path: 'M104,316 L296,316 L324,480 L214,486 L200,392 L186,486 L76,480 Z' },
    volley:   { top: 316, bottom: 396, ob: 392, lt: 114, lb: 100, rt: 286, rb: 300, legX: 48, crotch: 356,
      path: 'M114,316 L286,316 L300,392 L210,396 L200,356 L190,396 L100,392 Z' },
    tight:    { top: 316, bottom: 454, ob: 450, lt: 118, lb: 102, rt: 282, rb: 298, legX: 48, crotch: 390,
      path: 'M118,316 L282,316 L298,450 L208,454 L200,390 L192,454 L102,450 Z' },
    wide:     { top: 330, bottom: 476, ob: 470, lt: 104, lb: 74, rt: 296, rb: 326, legX: 58, crotch: 400,
      path: 'M104,330 L296,330 L326,470 L214,476 L200,400 L186,476 L74,470 Z' }
  };

  CKC.GARMENTS = {
    tee: {
      hem: 338,
      neckSeg: function (n, b) {
        if (n === 'vneck') return b ? 'Q200,46 150,26' : 'L200,86 L150,26';
        if (n === 'polo') return b ? 'Q200,42 150,26' : 'Q200,64 150,26';
        return b ? 'Q200,46 150,26' : 'Q200,82 150,26';
      },
      body: function (n, b) {
        return 'M150,26 L72,52 L14,148 L64,182 L100,140 L100,322 Q200,338 300,322 L300,140 L336,182 L386,148 L328,52 L250,26 ' + this.neckSeg(n, b) + ' Z';
      },
      collar: function (n, b) { return 'M250,26 ' + this.neckSeg(n, b); },
      sleeveL: 'M124,35 L72,52 L14,148 L64,182 L100,140 Z',
      sleeveR: 'M276,35 L328,52 L386,148 L336,182 L300,140 Z',
      cuffs: ['M14,148 L64,182', 'M386,148 L336,182'],
      hemPath: 'M100,322 Q200,338 300,322',
      defaults: { name: { y: 92, size: 28, arc: 12 }, num: { y: 195, size: 128 }, front: { y: 168, size: 70 } },
      front: [
        { k: 'f-chest-r', label: 'Chest \u00B7 right (crest side)', x: 252, y: 100, rot: 0 },
        { k: 'f-chest-l', label: 'Chest \u00B7 left', x: 148, y: 100, rot: 0 },
        { k: 'f-chest-c', label: 'Chest \u00B7 centre', x: 200, y: 168, rot: 0 },
        { k: 'f-chest-low', label: 'Chest \u00B7 lower', x: 200, y: 250, rot: 0 }
      ],
      back: [
        { k: 'b-top', label: 'Back \u00B7 upper', x: 200, y: 58, rot: 0 },
        { k: 'b-low', label: 'Back \u00B7 below number', x: 200, y: 285, rot: 0 }
      ],
      sleeves: [
        { k: 'sleeve-l', label: 'Sleeve \u00B7 left', x: 60, y: 118, rot: 30 },
        { k: 'sleeve-r', label: 'Sleeve \u00B7 right', x: 340, y: 118, rot: -30 }
      ]
    },
    tank: {
      hem: 348,
      neckSeg: function (n, b) {
        if (n === 'vneck') return b ? 'Q200,50 240,24' : 'L200,94 L240,24';
        return b ? 'Q200,52 240,24' : 'Q200,90 240,24';
      },
      body: function (n, b) {
        return 'M112,24 L160,24 ' + this.neckSeg(n, b) + ' L288,24 Q294,122 324,150 L324,332 Q200,348 76,332 L76,150 Q106,122 112,24 Z';
      },
      collar: function (n, b) { return 'M160,24 ' + this.neckSeg(n, b); },
      sleeveL: null, sleeveR: null,
      cuffs: ['M112,24 Q106,122 76,150', 'M288,24 Q294,122 324,150'],
      hemPath: 'M76,332 Q200,348 324,332',
      defaults: { name: { y: 92, size: 26, arc: 10 }, num: { y: 200, size: 130 }, front: { y: 185, size: 100 } },
      front: [
        { k: 'f-chest-r', label: 'Chest \u00B7 right', x: 248, y: 112, rot: 0 },
        { k: 'f-chest-l', label: 'Chest \u00B7 left', x: 152, y: 112, rot: 0 },
        { k: 'f-chest-c', label: 'Chest \u00B7 centre', x: 200, y: 180, rot: 0 },
        { k: 'f-chest-low', label: 'Chest \u00B7 lower', x: 200, y: 262, rot: 0 }
      ],
      back: [
        { k: 'b-top', label: 'Back \u00B7 upper', x: 200, y: 62, rot: 0 },
        { k: 'b-low', label: 'Back \u00B7 below number', x: 200, y: 290, rot: 0 }
      ],
      sleeves: []
    },
    long: {
      hem: 358,
      neckSeg: function (n, b) {
        if (n === 'vneck') return b ? 'Q200,46 150,26' : 'L200,86 L150,26';
        if (n === 'polo') return b ? 'Q200,42 150,26' : 'Q200,64 150,26';
        return b ? 'Q200,46 150,26' : 'Q200,82 150,26';
      },
      body: function (n, b) {
        return 'M150,26 L72,52 L8,314 L66,332 L98,178 L96,342 Q200,358 304,342 L302,178 L334,332 L392,314 L328,52 L250,26 ' + this.neckSeg(n, b) + ' Z';
      },
      collar: function (n, b) { return 'M250,26 ' + this.neckSeg(n, b); },
      sleeveL: 'M124,35 L72,52 L8,314 L66,332 L98,178 Z',
      sleeveR: 'M276,35 L328,52 L392,314 L334,332 L302,178 Z',
      cuffs: ['M8,314 L66,332', 'M392,314 L334,332'],
      hemPath: 'M96,342 Q200,358 304,342',
      defaults: { name: { y: 98, size: 28, arc: 12 }, num: { y: 210, size: 130 }, front: { y: 195, size: 80 } },
      front: [
        { k: 'f-chest-r', label: 'Chest \u00B7 right', x: 254, y: 112, rot: 0 },
        { k: 'f-chest-l', label: 'Chest \u00B7 left', x: 146, y: 112, rot: 0 },
        { k: 'f-chest-c', label: 'Chest \u00B7 centre', x: 200, y: 190, rot: 0 },
        { k: 'f-chest-low', label: 'Chest \u00B7 lower', x: 200, y: 275, rot: 0 }
      ],
      back: [
        { k: 'b-top', label: 'Back \u00B7 upper', x: 200, y: 66, rot: 0 },
        { k: 'b-low', label: 'Back \u00B7 below number', x: 200, y: 300, rot: 0 }
      ],
      sleeves: [
        { k: 'sleeve-l', label: 'Sleeve \u00B7 left', x: 62, y: 215, rot: 14 },
        { k: 'sleeve-r', label: 'Sleeve \u00B7 right', x: 338, y: 215, rot: -14 }
      ]
    }
  };

  CKC.anchorsFor = function (sportKey) {
    var sp = CKC.SPORTS[sportKey], gm = CKC.GARMENTS[sp.garment], list = [];
    function add(a, side, part, key) {
      list.push({ k: key || a.k, label: a.label, x: a.x, y: a.y, rot: a.rot || 0, side: side, part: part });
    }
    gm.front.forEach(function (a) { add(a, 'front', 'shirt'); });
    gm.back.forEach(function (a) { add(a, 'back', 'shirt'); });
    (gm.sleeves || []).forEach(function (a) {
      add(a, 'front', 'shirt', 'f-' + a.k);
      add(a, 'back', 'shirt', 'b-' + a.k);
    });
    if (sp.shorts) {
      var sh = CKC.SHORTS[sp.shorts];
      var yLeg = Math.round(sh.top + (sh.ob - sh.top) * 0.45);
      ['front', 'back'].forEach(function (side) {
        var p = side === 'front' ? 'f' : 'b';
        list.push({ k: p + '-shorts-l', label: 'Shorts \u00B7 left leg', x: 200 - sh.legX, y: yLeg, rot: 0, side: side, part: 'shorts' });
        list.push({ k: p + '-shorts-r', label: 'Shorts \u00B7 right leg', x: 200 + sh.legX, y: yLeg, rot: 0, side: side, part: 'shorts' });
        list.push({ k: p + '-waist', label: 'Shorts \u00B7 waistband', x: 200, y: sh.top + 26, rot: 0, side: side, part: 'shorts' });
      });
    }
    return list;
  };

  CKC.PATTERNS = [
    { k: 'solid', label: 'Solid' }, { k: 'hoops', label: 'Hoops' }, { k: 'stripes', label: 'Stripes' },
    { k: 'pinstripe', label: 'Pinstripe' }, { k: 'halves', label: 'Halves' }, { k: 'quarters', label: 'Quarters' },
    { k: 'sash', label: 'Sash' }, { k: 'chevron', label: 'Chevron' }, { k: 'band', label: 'Band' },
    { k: 'center', label: 'Centre stripe' }, { k: 'panels', label: 'Side panels' }, { k: 'yoke', label: 'Yoke' },
    { k: 'checker', label: 'Check' }, { k: 'diagonal', label: 'Diagonal' }, { k: 'gradient', label: 'Fade' }
  ];

  function P(name, p, s, a, pattern, size, sh, shT, so, soT) {
    return { name: name, pattern: pattern, size: size,
      colors: { primary: p, secondary: s, accent: a, sleeves: a, collar: a, shorts: sh, shortsTrim: shT, socks: so, socksTrim: soT } };
  }
  CKC.PRESETS = [
    P('Classic Red', '#d62828', '#ffffff', '#111111', 'stripes', 26, '#ffffff', '#d62828', '#d62828', '#ffffff'),
    P('Royal Hoops', '#1d4ed8', '#ffffff', '#0b1f5c', 'hoops', 24, '#ffffff', '#1d4ed8', '#1d4ed8', '#ffffff'),
    P('Black & Gold', '#111827', '#f5b700', '#f5b700', 'chevron', 14, '#111827', '#f5b700', '#111827', '#f5b700'),
    P('Emerald Halves', '#0f9d58', '#ffffff', '#065f3b', 'halves', 30, '#ffffff', '#0f9d58', '#0f9d58', '#ffffff'),
    P('Sky Blue', '#7dd3fc', '#ffffff', '#0b3b6f', 'solid', 26, '#ffffff', '#7dd3fc', '#7dd3fc', '#ffffff'),
    P('Sunset Fade', '#ff6b35', '#7c1fa0', '#2b0a3d', 'gradient', 26, '#2b0a3d', '#ff6b35', '#ff6b35', '#2b0a3d'),
    P('Purple Sash', '#6d28d9', '#fde047', '#fde047', 'sash', 22, '#ffffff', '#6d28d9', '#6d28d9', '#fde047'),
    P('Navy Pinstripe', '#1e293b', '#e2e8f0', '#e2e8f0', 'pinstripe', 20, '#1e293b', '#e2e8f0', '#1e293b', '#e2e8f0'),
    P('Citrus Slash', '#facc15', '#111111', '#111111', 'diagonal', 16, '#111111', '#facc15', '#facc15', '#111111'),
    P('Carbon Yoke', '#1f2937', '#ef4444', '#ef4444', 'yoke', 26, '#1f2937', '#ef4444', '#1f2937', '#ef4444'),
    P('Claret & Blue', '#7a1f3d', '#1e3a8a', '#facc15', 'quarters', 30, '#1e3a8a', '#facc15', '#7a1f3d', '#1e3a8a'),
    P('Mint Check', '#ecfdf5', '#10b981', '#065f46', 'checker', 22, '#065f46', '#10b981', '#ecfdf5', '#10b981')
  ];
})(window);
