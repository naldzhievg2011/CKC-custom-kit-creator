/* KitForge 3D view.
   Takes the kit the person designed (front and back artwork, logos, names and numbers included),
   inflates it into a 3D shell with three.js and lets them spin it, zoom and save an image.
   Needs three.js r128 + OrbitControls (loaded from index.html). Does not change any other file's behaviour. */
(function (g) {
  'use strict';
  var CKC = g.CKC = g.CKC || {};
  CKC.assets = CKC.assets || {};

  var STORE_KEY = 'kitforge:v1';
  var H_UNITS = 4;        // kit height in scene units
  var DEPTH = 0.34;       // how far the fabric puffs out on each side
  var RADIUS = 0.32;      // distance from the edge over which it rounds off
  var EDGE_PX = 2;        // flat band at the very edge so front and back close up
  var MASK_H = 240;       // resolution of the silhouette used to shape the 3D body

  /* ---------- pure helpers (also used by tests) ---------- */

  // mask: Uint8Array, 1 inside the kit. Returns chamfer distance to the nearest outside pixel (3 units per pixel).
  function distanceField(mask, w, h) {
    var n = w * h, d = new Float32Array(n), i, x, y, v;
    for (i = 0; i < n; i++) d[i] = mask[i] ? 1e9 : 0;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        i = y * w + x; if (!d[i]) continue; v = d[i];
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) v = Math.min(v, 3);
        if (x > 0) v = Math.min(v, d[i - 1] + 3);
        if (y > 0) {
          v = Math.min(v, d[i - w] + 3);
          if (x > 0) v = Math.min(v, d[i - w - 1] + 4);
          if (x < w - 1) v = Math.min(v, d[i - w + 1] + 4);
        }
        d[i] = v;
      }
    }
    for (y = h - 1; y >= 0; y--) {
      for (x = w - 1; x >= 0; x--) {
        i = y * w + x; if (!d[i]) continue; v = d[i];
        if (x < w - 1) v = Math.min(v, d[i + 1] + 3);
        if (y < h - 1) {
          v = Math.min(v, d[i + w] + 3);
          if (x < w - 1) v = Math.min(v, d[i + w + 1] + 4);
          if (x > 0) v = Math.min(v, d[i + w - 1] + 4);
        }
        d[i] = v;
      }
    }
    return d;
  }

  function blur(a, w, h) {
    var out = new Float32Array(a.length), x, y, dx, dy, s, c, xx, yy;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        s = 0; c = 0;
        for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) {
          xx = x + dx; yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          s += a[yy * w + xx]; c++;
        }
        out[y * w + x] = s / c;
      }
    }
    return out;
  }

  // Turns an alpha mask into a height field: 0 at the silhouette, rising to DEPTH towards the middle.
  function heightField(mask, w, h) {
    var d = distanceField(mask, w, h), pxUnit = H_UNITS / h, z = new Float32Array(w * h), i, dist, t;
    for (i = 0; i < z.length; i++) {
      if (!mask[i]) { z[i] = 0; continue; }
      dist = Math.max(0, d[i] / 3 - EDGE_PX) * pxUnit;
      t = Math.min(1, dist / RADIUS);
      z[i] = DEPTH * (1 - (1 - t) * (1 - t));
    }
    z = blur(blur(z, w, h), w, h);
    return { w: w, h: h, z: z };
  }

  function sample(f, u, v) {
    var fx = Math.min(Math.max(u, 0), 1) * (f.w - 1), fy = (1 - Math.min(Math.max(v, 0), 1)) * (f.h - 1);
    var x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(x0 + 1, f.w - 1), y1 = Math.min(y0 + 1, f.h - 1);
    var tx = fx - x0, ty = fy - y0, z = f.z;
    var a = z[y0 * f.w + x0] * (1 - tx) + z[y0 * f.w + x1] * tx;
    var b = z[y1 * f.w + x0] * (1 - tx) + z[y1 * f.w + x1] * tx;
    return a * (1 - ty) + b * ty;
  }

  CKC.k3d = { distanceField: distanceField, heightField: heightField, sample: sample };

  if (typeof document === 'undefined') return; // loaded by a test, no page

  /* ---------- page code ---------- */

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var session = 0, live = null;

  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function slug(s) { return (s || '').toLowerCase().replace(/[^a-z0-9\u0400-\u04ff]+/g, '-').replace(/^-+|-+$/g, ''); }

  function readState() {
    try {
      if (typeof CKC.getState === 'function') { var s = CKC.getState(); if (s) return JSON.parse(JSON.stringify(s)); }
    } catch (e) { /* fall through */ }
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.state) {
          Object.keys(d.assets || {}).forEach(function (k) { if (!CKC.assets[k]) CKC.assets[k] = d.assets[k]; });
          return d.state;
        }
      }
    } catch (e2) { /* storage blocked */ }
    return null;
  }

  function loadImage(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image failed')); };
      img.src = url;
    });
  }

  async function sideImage(state, side) {
    var s = JSON.parse(JSON.stringify(state));
    s.bg = 'transparent';
    var r = await CKC.buildExport(s, side, { scale: 2 });
    return loadImage(await CKC.svgToPNG(r.svg, r.w, r.h));
  }

  function maskOf(img, mw, mh) {
    var c = document.createElement('canvas'); c.width = mw; c.height = mh;
    var ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, mw, mh);
    var px = ctx.getImageData(0, 0, mw, mh).data, m = new Uint8Array(mw * mh);
    for (var i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] > 127 ? 1 : 0;
    return m;
  }

  /* ---------- overlay ---------- */

  function injectCSS() {
    var st = document.createElement('style');
    st.textContent =
      '#v3d{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;color:#fff;' +
      'background:radial-gradient(ellipse at 50% 35%,#2b3a63 0%,#17203a 55%,#0b1020 100%)}' +
      '#v3d[hidden]{display:none}' +
      '.v3d-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top))}' +
      '.v3d-title{font-weight:700;font-size:16px}' +
      '.v3d-sub{color:#aab4d4;font-size:13px;flex:1;min-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.v3d-btns{display:flex;gap:6px;flex-wrap:wrap}' +
      '.v3d-btns button{border:1px solid #3b4767;background:transparent;color:#fff;border-radius:8px;padding:7px 12px;font-weight:600;cursor:pointer;font:inherit}' +
      '.v3d-btns button:hover{border-color:#aab4d4}' +
      '.v3d-btns button.on{background:#2f5bff;border-color:#2f5bff}' +
      '.v3d-btns button:disabled{opacity:.4;cursor:default}' +
      '.v3d-stage{position:relative;flex:1;min-height:0}' +
      '.v3d-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}' +
      '.v3d-stage canvas:active{cursor:grabbing}' +
      '.v3d-msg{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px;color:#cfd6ee;pointer-events:none}' +
      '.v3d-msg[hidden]{display:none}' +
      '.v3d-hint{margin:0;padding:8px 14px calc(10px + env(safe-area-inset-bottom));text-align:center;color:#8f9bc0;font-size:12px}';
    document.head.appendChild(st);
  }

  function buildOverlay() {
    var o = document.createElement('div');
    o.id = 'v3d'; o.hidden = true; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', '3D view of your kit');
    o.innerHTML =
      '<div class="v3d-bar"><span class="v3d-title">3D view</span><span class="v3d-sub"></span>' +
      '<div class="v3d-btns">' +
      '<button type="button" data-v="front">Front</button><button type="button" data-v="side">Side</button><button type="button" data-v="back">Back</button>' +
      '<button type="button" id="v3d-spin" class="on" aria-pressed="true">Auto-rotate</button>' +
      '<button type="button" id="v3d-save">Save image</button>' +
      '<button type="button" id="v3d-close">Close</button></div></div>' +
      '<div class="v3d-stage"><div class="v3d-msg"></div></div>' +
      '<p class="v3d-hint">Drag to rotate. Scroll or pinch to zoom. Changes you make in the designer show up when you reopen this view.</p>';
    document.body.appendChild(o);
    return o;
  }

  var overlay, msgEl, stageEl, spinBtn;

  function say(text) { msgEl.textContent = text; msgEl.hidden = !text; }

  function dispose() {
    session++;
    if (!live) return;
    var L = live; live = null;
    cancelAnimationFrame(L.raf);
    if (L.ro) L.ro.disconnect();
    if (L.controls) L.controls.dispose();
    L.disposables.forEach(function (d) { try { d.dispose(); } catch (e) { /* ignore */ } });
    try { L.renderer.dispose(); L.renderer.forceContextLoss(); } catch (e2) { /* ignore */ }
    if (L.renderer.domElement.parentNode) L.renderer.domElement.parentNode.removeChild(L.renderer.domElement);
  }

  function close() { dispose(); overlay.hidden = true; document.body.style.overflow = ''; }

  function setSpin(on) {
    if (live && live.controls) live.controls.autoRotate = on;
    spinBtn.classList.toggle('on', on); spinBtn.setAttribute('aria-pressed', on);
  }

  function viewFrom(name) {
    if (!live) return;
    var az = name === 'back' ? Math.PI : name === 'side' ? Math.PI / 2 : 0;
    var d = live.camera.position.length();
    live.camera.position.set(Math.sin(az) * d, d * 0.06, Math.cos(az) * d);
    live.controls.update();
    setSpin(false);
  }

  async function open() {
    if (!g.THREE || !g.THREE.OrbitControls) { toast('The 3D view needs the three.js library. Check your internet connection and reload.'); return; }
    var THREE = g.THREE, token = ++session;
    dispose(); session = token;
    overlay.hidden = false; document.body.style.overflow = 'hidden';
    $('.v3d-sub', overlay).textContent = '';
    setSpin(true); say('Building your 3D kit\u2026');
    try {
      await wait(750); // lets the designer finish its autosave of the latest edits
      if (token !== session) return;
      var state = readState();
      if (!state || !CKC.SPORTS[state.sport]) throw new Error('Could not read the current design.');
      $('.v3d-sub', overlay).textContent = (state.team ? state.team + ' \u00b7 ' : '') + CKC.SPORTS[state.sport].label;

      var imgs = await Promise.all([sideImage(state, 'front'), sideImage(state, 'back')]);
      if (token !== session) return;

      var renderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); }
      catch (e) { throw new Error('Your browser could not start 3D graphics (WebGL).'); }
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.setPixelRatio(Math.min(g.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      stageEl.appendChild(renderer.domElement);

      var disposables = [], aspect = imgs[0].naturalWidth / imgs[0].naturalHeight, wU = H_UNITS * aspect;
      var mh = MASK_H, mw = Math.round(MASK_H * aspect);
      var field = heightField(maskOf(imgs[0], mw, mh), mw, mh);
      var aniso = renderer.capabilities.getMaxAnisotropy();

      function tex(img) {
        var t = new THREE.Texture(img);
        t.encoding = THREE.sRGBEncoding; t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
        disposables.push(t); return t;
      }
      function shell(img, mirror) {
        var sx = Math.min(240, Math.round(wU * 60)), sy = Math.round(sx / aspect);
        var geo = new THREE.PlaneGeometry(wU, H_UNITS, sx, sy), pos = geo.attributes.position, uv = geo.attributes.uv;
        for (var i = 0; i < pos.count; i++) pos.setZ(i, sample(field, mirror ? 1 - uv.getX(i) : uv.getX(i), uv.getY(i)));
        pos.needsUpdate = true; geo.computeVertexNormals();
        var mat = new THREE.MeshStandardMaterial({ map: tex(img), alphaTest: 0.5, roughness: 0.88, metalness: 0 });
        disposables.push(geo, mat);
        return new THREE.Mesh(geo, mat);
      }

      var scene = new THREE.Scene(), group = new THREE.Group();
      var front = shell(imgs[0], false), back = shell(imgs[1], true);
      back.rotation.y = Math.PI;
      group.add(front, back); scene.add(group);

      // soft floor shadow
      var sc = document.createElement('canvas'); sc.width = sc.height = 128;
      var sctx = sc.getContext('2d'), grad = sctx.createRadialGradient(64, 64, 4, 64, 64, 64);
      grad.addColorStop(0, 'rgba(0,0,0,0.45)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = grad; sctx.fillRect(0, 0, 128, 128);
      var shT = new THREE.CanvasTexture(sc), shG = new THREE.PlaneGeometry(wU * 1.1, 1.6), shM = new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false });
      var shadow = new THREE.Mesh(shG, shM); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -H_UNITS / 2 - 0.05;
      scene.add(shadow); disposables.push(shT, shG, shM);

      scene.add(new THREE.HemisphereLight(0xffffff, 0x8a96b8, 0.95));
      var key = new THREE.DirectionalLight(0xffffff, 0.85); key.position.set(3, 5, 7); scene.add(key);
      var rim = new THREE.DirectionalLight(0xffffff, 0.55); rim.position.set(-4, 3, -7); scene.add(rim);

      var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      var controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false; controls.enableKeys = false;
      controls.minPolarAngle = 0.5; controls.maxPolarAngle = 2.3; controls.autoRotate = true; controls.autoRotateSpeed = 1.6;

      var L = live = { renderer: renderer, camera: camera, controls: controls, disposables: disposables, raf: 0, ro: null, scene: scene, state: state };

      function resize() {
        var w = stageEl.clientWidth || 1, h = stageEl.clientHeight || 1, a = w / h, v = THREE.MathUtils.degToRad(camera.fov);
        renderer.setSize(w, h, false); camera.aspect = a; camera.updateProjectionMatrix();
        var dV = (H_UNITS * 1.3 / 2) / Math.tan(v / 2), dH = (wU * 1.25 / 2) / (Math.tan(v / 2) * a), d = Math.max(dV, dH);
        controls.minDistance = d * 0.45; controls.maxDistance = d * 2.2;
        if (!L.placed) { camera.position.set(Math.sin(0.5) * d, d * 0.08, Math.cos(0.5) * d); L.placed = true; }
        controls.update();
      }
      resize();
      if (g.ResizeObserver) { L.ro = new ResizeObserver(resize); L.ro.observe(stageEl); }

      say('');
      (function loop() {
        if (live !== L) return;
        L.raf = requestAnimationFrame(loop);
        controls.update(); renderer.render(scene, camera);
      })();
    } catch (err) {
      console.error(err);
      if (token === session) say((err && err.message) ? err.message : 'Could not build the 3D view.');
    }
  }

  function save() {
    if (!live) return;
    live.renderer.render(live.scene, live.camera);
    live.renderer.domElement.toBlob(function (b) {
      if (!b) { toast('Could not save the image'); return; }
      CKC.download(b, (slug(live.state.team) || 'kit') + '-' + live.state.sport + '-3d.png'); toast('Downloaded');
    }, 'image/png');
  }

  function init() {
    injectCSS();
    overlay = buildOverlay(); msgEl = $('.v3d-msg', overlay); stageEl = $('.v3d-stage', overlay); spinBtn = $('#v3d-spin', overlay);
    var bar = $('.top-actions');
    if (bar) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'btn-3d'; b.className = 'btn ghost'; b.textContent = '3D view'; b.title = 'See your kit in 3D';
      var dl = $('#btn-download'); bar.insertBefore(b, dl || null);
      b.addEventListener('click', open);
    }
    $('#v3d-close', overlay).addEventListener('click', close);
    $('#v3d-save', overlay).addEventListener('click', save);
    spinBtn.addEventListener('click', function () { setSpin(!(live && live.controls.autoRotate)); });
    overlay.addEventListener('click', function (e) { var v = e.target.dataset && e.target.dataset.v; if (v) viewFrom(v); });
    // keep the designer's keyboard shortcuts (arrows nudge, Delete removes) from firing behind the 3D view
    g.addEventListener('keydown', function (e) {
      if (overlay.hidden) return;
      if (e.key === 'Escape') { close(); e.stopPropagation(); return; }
      if (/^(Arrow|Delete|Backspace)/.test(e.key) || ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key))) e.stopPropagation();
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
