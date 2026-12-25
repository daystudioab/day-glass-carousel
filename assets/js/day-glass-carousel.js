/*!
 * DAY Glass Carousel v1.4.0
 * Diagonal WebGL carousel with a glass exit effect.
 * (c) DAY Studio AB – https://studioday.se
 */
(function () {
  'use strict';

  var DEG = Math.PI / 180;
  var FORMATS = { '4:5': 0.8, '2:3': 2 / 3, '3:4': 0.75, '1:1': 1, '4:3': 4 / 3, '3:2': 1.5, '16:9': 16 / 9 };
  var LONGEST = 1.7; // A very wide or tall image is made smaller, never cropped: longest side, in card sizes.
  var FADE = 450; // How long an image takes to come up when it has loaded, in ms.
  var SIZES = { s: 0.2, m: 0.26, l: 0.34 };
  var TONES = ['#D8D4CC', '#2C2E30', '#BDB7AC', '#E6E3DC', '#9C968C', '#CFC9BF', '#5E5A55', '#C4BDB2'];

  var DEFAULTS = {
    glass: { strength: 1, flare: 1, haze: 1, style: 'smooth', start: 0.55 },
    glitch: { mode: 'off', strength: 1, start: 0.7, rate: 0.5, tempo: 12, block: 36, split: 1 },
    motion: { mode: 'step', speed: 1, playing: true, reverse: false },
    layout: {
      scale: 1, gap: -8, tilt: 20, growth: 0.35, jitter: 1, curve: 0, stack: 'entering',
      responsive: { desktop: { direction: 'down', angle: 40, ox: 0, oy: 0, scale: 1 } }
    },
    stage: { radius: 0 },
    video: { max: 3, maxMobile: 2 },
    font: 'Space Grotesk'
  };

  /* ------------------------------------------------------------------ */
  /* Helpers                                                            */
  /* ------------------------------------------------------------------ */

  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function num(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }

  function merge(base, over) {
    var out = {}, k;
    for (k in base) out[k] = base[k];
    if (over) for (k in over) {
      if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') out[k] = merge(base[k], over[k]);
      else if (over[k] !== undefined && over[k] !== null && over[k] !== '') out[k] = over[k];
    }
    return out;
  }

  function parseColor(str, fallback) {
    var m;
    str = (str || '').trim();
    if ((m = str.match(/^#([0-9a-f]{3})$/i))) str = '#' + m[1].split('').map(function (c) { return c + c; }).join('');
    if ((m = str.match(/^#([0-9a-f]{6})/i))) {
      var n = parseInt(m[1], 16);
      return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
    }
    if ((m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i))) return [m[1] / 255, m[2] / 255, m[3] / 255];
    return fallback;
  }

  function luminance(hex) { var c = parseColor(hex, [0.5, 0.5, 0.5]); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h));
    return c;
  }

  function isMobile() { return window.matchMedia('(max-width: 767px)').matches; }
  function reducedMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ------------------------------------------------------------------ */
  /* Shaders                                                            */
  /* ------------------------------------------------------------------ */

  var VS_CARD = [
    'attribute vec2 aPos;',
    'uniform vec2 uRes; uniform vec2 uCenter; uniform vec2 uSize; uniform float uRot;',
    'varying vec2 vLocal;',
    'void main(){',
    '  vec2 local = aPos * (uSize + 4.0);',
    '  float c = cos(uRot), s = sin(uRot);',
    '  vec2 p = vec2(c*local.x - s*local.y, s*local.x + c*local.y) + uCenter;',
    '  vLocal = local;',
    '  vec2 clip = p / uRes * 2.0 - 1.0;',
    '  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FS_CARD = [
    'precision highp float;',
    'uniform sampler2D uTex; uniform vec2 uSize; uniform vec2 uUvScale; uniform float uRadius; uniform float uOpacity;',
    'varying vec2 vLocal;',
    'float sdRB(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }',
    'void main(){',
    '  float d = sdRB(vLocal, uSize * 0.5, uRadius);',
    '  float a = clamp(0.5 - d, 0.0, 1.0) * uOpacity;',
    '  vec2 uv = clamp((vLocal / uSize) * uUvScale + 0.5, 0.0, 1.0);',
    '  vec4 c = texture2D(uTex, uv);',
    // Textures are premultiplied, so soft edges in transparent images blend without a dark rim.
    '  gl_FragColor = c * a;',
    '}'
  ].join('\n');

  var VS_POST = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main(){ vUv = aPos + 0.5; gl_Position = vec4(aPos * 2.0, 0.0, 1.0); }'
  ].join('\n');

  // Screen-space glass pass. Its strength grows towards both ends of the band,
  // so cards trail off into a chromatic glass flare as they leave and re-enter
  // the frame. Output is premultiplied and transparent: the site shows through.
  var FS_POST = [
    'precision highp float;',
    'uniform sampler2D uScene;',
    'uniform vec2 uRes; uniform vec2 uDir; uniform vec2 uCenter; uniform float uTPos; uniform float uTNeg; uniform float uUnit;',
    'uniform float uStrength; uniform float uFlare; uniform float uHaze; uniform float uStart; uniform float uStepped;',
    // Glitch: x = strength, y = where it starts, z = how often, w = block size in px.
    'uniform vec4 uGlitch; uniform vec3 uGMode; uniform float uTick;',
    'varying vec2 vUv;',
    'float h1(float n){ return fract(sin(n * 127.1 + 311.7) * 43758.5453); }',
    'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'vec4 S(vec2 px){',
    '  vec2 uv = vec2(px.x / uRes.x, 1.0 - px.y / uRes.y);',
    '  vec2 ins = step(vec2(0.0), uv) * step(uv, vec2(1.0));',
    '  return texture2D(uScene, uv) * ins.x * ins.y;',
    '}',
    'void main(){',
    '  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;',
    '  vec2 p = px - uCenter;',
    '  float da = dot(p, uDir);',
    '  float d = da >= 0.0 ? da / uTPos : da / uTNeg;',
    '  float e = smoothstep(uStart, 1.08, abs(d)) * uStrength;',
    // Glitch, only towards the two ends of the band. It comes in short bursts,
    // with a faint residue between them, and holds each state for one tick.
    '  vec2 gOff = vec2(0.0); vec2 gSplit = vec2(0.0); float gCut = 1.0;',
    '  float ge = smoothstep(uGlitch.y, 1.05, abs(d)) * uGlitch.x;',
    '  if (ge > 0.002) {',
    '    float burst = step(1.0 - uGlitch.z, h1(uTick * 0.37 + 5.0));',
    '    float amp = ge * mix(0.12, 1.0, burst);',
    '    float bs = max(uGlitch.w, 4.0);',
    '    if (uGMode.x > 0.5) {',
    // RGB: thin horizontal slices slide sideways and the colour channels part.
    '      float slice = floor(px.y / (bs * 0.45));',
    '      float pick = step(1.0 - 0.55 * amp, h2(vec2(slice, uTick)));',
    '      float slide = (h2(vec2(slice + 17.0, uTick)) * 2.0 - 1.0) * pick;',
    '      gOff.x += slide * amp * uUnit * 0.09;',
    '      gSplit = vec2(1.0, 0.15 * (h1(uTick) - 0.5)) * amp * uUnit * 0.016 * uGMode.z * (0.4 + 0.6 * pick);',
    '    }',
    '    if (uGMode.y > 0.5) {',
    // Blocks: a grid where some cells jump, some turn to coarse pixels and a few drop out.
    '      vec2 cell = floor(px / vec2(bs * 1.7, bs));',
    '      float r = h2(cell + vec2(uTick * 1.3, uTick * 0.7));',
    '      float on = step(1.0 - 0.5 * amp, r);',
    '      vec2 jump = vec2(h2(cell + uTick + 3.0), h2(cell + uTick + 9.0)) - 0.5;',
    '      gOff += jump * vec2(2.4, 0.5) * bs * on;',
    '      float coarse = max(bs * 0.22, 3.0);',
    '      vec2 snapped = (floor((px + gOff) / coarse) + 0.5) * coarse - px;',
    '      gOff = mix(gOff, snapped, on * step(0.5, h2(cell + uTick + 21.0)));',
    '      gCut = 1.0 - on * step(0.86, h2(cell + uTick + 33.0));',
    '    }',
    '  }',
    '  vec2 q = px + gOff;',
    '  vec4 col;',
    '  if (ge > 0.002) {',
    '    vec4 r = S(q + gSplit); vec4 g = S(q); vec4 b = S(q - gSplit);',
    '    col = vec4(r.r, g.g, b.b, max(g.a, max(r.a, b.a)));',
    '  } else {',
    '    col = texture2D(uScene, vUv);',
    '  }',
    '  if (e > 0.002) {',
    '    vec2 outward = uDir * sign(da);',
    '    float len = e * (0.55 + 0.45 * e) * uFlare * uUnit * 0.42;',
    '    float ca = 0.05 + uHaze * 0.11;',
    '    vec4 acc = vec4(0.0); float wSum = 0.0;',
    '    for (int i = 0; i < TAPS; i++) {',
    '      float t = float(i) / float(TAPS - 1);',
    '      float ts = mix(t, floor(t * 6.0 + 0.5) / 6.0, uStepped);',
    '      float w = mix(exp(-2.4 * t), 1.0 - 0.55 * t, uStepped);',
    '      vec2 o = -outward * len * ts;',
    '      vec4 r = S(q + o * (1.0 - ca) + gSplit);',
    '      vec4 g = S(q + o);',
    '      vec4 b = S(q + o * (1.0 + ca) - gSplit);',
    '      acc += vec4(r.r, g.g, b.b, (r.a + g.a + b.a) / 3.0) * w;',
    '      wSum += w;',
    '    }',
    '    acc /= wSum;',
    '    float a = clamp(acc.a * 1.3, 0.0, 1.0);',
    '    vec3 rgb = acc.a > 0.0001 ? clamp(acc.rgb / acc.a, 0.0, 1.0) : vec3(0.0);',
    '    vec4 smear = vec4(rgb * a, a);',
    '    smear.rgb = mix(smear.rgb, vec3(smear.a), 0.1 * uHaze * e);',
    '    smear *= 1.0 - 0.5 * smoothstep(0.75, 1.5, e);',
    '    col = mix(col, smear, smoothstep(0.0, 0.3, e));',
    '  }',
    '  gl_FragColor = col * gCut;',
    '}'
  ].join('\n');

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function program(gl, vs, fs, names) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {};
    names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
    return { p: p, u: u };
  }

  /* ------------------------------------------------------------------ */
  /* Card textures (placeholder, text, image, video)                    */
  /* ------------------------------------------------------------------ */

  function drawPlaceholder(item, w, h, font) {
    var c = makeCanvas(w, h), x = c.getContext('2d');
    var tone = item.tone;
    x.fillStyle = tone; x.fillRect(0, 0, c.width, c.height);
    var g = x.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.08)');
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    var ink = luminance(tone) > 0.5 ? 'rgba(44,46,48,0.55)' : 'rgba(236,236,233,0.6)';
    var pad = Math.min(c.width, c.height) * 0.07, fs = Math.max(10, Math.min(c.width, c.height) * 0.05);
    x.fillStyle = ink; x.textBaseline = 'top';
    x.font = '500 ' + fs + 'px "' + font + '", system-ui, sans-serif';
    x.fillText(String(item.index + 1).padStart(2, '0'), pad, pad);
    x.textBaseline = 'alphabetic';
    x.fillText(item.format + ' · ' + item.size.toUpperCase(), pad, c.height - pad);
    return c;
  }

  function wrapLines(x, text, maxW) {
    var out = [];
    text.split(/\n/).forEach(function (para) {
      var words = para.split(/\s+/).filter(Boolean), line = '';
      if (!words.length) { out.push(''); return; }
      words.forEach(function (w) {
        var t = line ? line + ' ' + w : w;
        if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      });
      out.push(line);
    });
    return out;
  }

  function drawTextCard(item, w, h, font) {
    var c = makeCanvas(w, h), x = c.getContext('2d');
    var W = c.width, H = c.height, m = Math.min(W, H), pad = m * 0.08;
    x.fillStyle = item.bg || '#FF8888'; x.fillRect(0, 0, W, H);
    x.fillStyle = item.color || '#2C2E30';
    var fam = '"' + font + '", system-ui, sans-serif';
    if (item.line) {
      var ls = Math.max(9, m * 0.045);
      x.font = '500 ' + ls + 'px ' + fam;
      x.textBaseline = 'top';
      if ('letterSpacing' in x) x.letterSpacing = (ls * 0.08) + 'px';
      x.fillText(item.line.toUpperCase(), pad, pad);
      if ('letterSpacing' in x) x.letterSpacing = '0px';
    }
    var head = item.headline || '';
    if (head) {
      var size = m * 0.2, lines, lh;
      for (var i = 0; i < 40; i++) {
        x.font = '500 ' + size + 'px ' + fam;
        lines = wrapLines(x, head, W - pad * 2);
        lh = size * 1.02;
        var widest = Math.max.apply(null, lines.map(function (l) { return x.measureText(l).width; }));
        if (widest <= W - pad * 2 && lines.length * lh <= H * 0.62) break;
        size *= 0.93;
      }
      if ('letterSpacing' in x) x.letterSpacing = (-size * 0.02) + 'px';
      x.textBaseline = 'alphabetic';
      var y = H - pad - (lines.length - 1) * lh;
      lines.forEach(function (l, k) { x.fillText(l, pad, y + k * lh); });
    }
    return c;
  }

  function downscale(src, sw, sh, maxSide, vector) {
    var k = maxSide / Math.max(sw, sh);
    if (!vector) k = Math.min(1, k); // SVG has no pixels of its own and may be drawn larger.
    if (k >= 1 && src instanceof HTMLCanvasElement) return src;
    var c = makeCanvas(sw * k, sh * k), x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  /* ------------------------------------------------------------------ */
  /* Carousel                                                           */
  /* ------------------------------------------------------------------ */

  function Carousel(root) {
    this.root = root;
    var cfg = {};
    try { cfg = JSON.parse(root.getAttribute('data-config') || '{}'); } catch (e) { cfg = {}; }
    this.cfg = merge(DEFAULTS, cfg);
    this.canvas = root.querySelector('.dgc__canvas');
    this.list = root.querySelector('.dgc__items');
    this.items = this.readItems();
    this.offset = 0; this.phase = 0; this.stepIndex = 0;
    this.running = false; this.visible = true; this.destroyed = false;
    this.lastT = 0; this.videoCheck = 0;
    this.frame = this.frame.bind(this);

    if (!this.items.length) return;

    var self = this, staticMode = reducedMotion();
    if (!staticMode && this.initGL()) {
      root.classList.add('dgc--gl');
      this.observe();
      this.measure();
      this.loadTextures();
      this.start();
    } else {
      root.classList.add('dgc--static');
      this.observeStatic();
      this.items.forEach(function (it) {
        if (!it.auto || !it.img) return;
        var took = function () { self.setRatio(it, it.img.naturalWidth, it.img.naturalHeight); };
        if (it.img.complete) took(); else it.img.addEventListener('load', took, { once: true });
      });
      this.layoutStatic();
    }
  }

  Carousel.prototype.readItems = function () {
    var self = this, items = [];
    if (!this.list) return items;
    Array.prototype.forEach.call(this.list.children, function (li, i) {
      var type = li.getAttribute('data-type') || 'placeholder';
      var it = {
        index: i, li: li, type: type,
        size: SIZES[li.getAttribute('data-size')] ? li.getAttribute('data-size') : 'm',
        format: FORMATS[li.getAttribute('data-format')] ? li.getAttribute('data-format') : '4:5',
        auto: li.getAttribute('data-format') === 'auto', ratio: num(li.getAttribute('data-ratio'), 0),
        tone: li.getAttribute('data-tone') || TONES[i % TONES.length],
        tex: null, texW: 1, texH: 1, source: null, ready: false
      };
      if (type === 'image') {
        it.img = li.querySelector('img');
        if (!it.img || !(it.img.currentSrc || it.img.src)) it.type = 'placeholder';
      } else if (type === 'video') {
        var v = li.querySelector('video');
        it.videoSrc = v ? (v.getAttribute('data-src') || v.getAttribute('src') || '') : '';
        it.poster = v ? v.getAttribute('poster') || '' : '';
        if (!it.videoSrc) it.type = 'placeholder';
      } else if (type === 'text') {
        it.headline = li.getAttribute('data-headline') || '';
        it.line = li.getAttribute('data-line') || '';
        it.bg = li.getAttribute('data-bg') || '#FF8888';
        it.color = li.getAttribute('data-color') || '#2C2E30';
      }
      items.push(it);
    });
    return items;
  };

  /*
   * A card that follows its image takes the image's own proportions. The server sends them along;
   * when it does not know them, they come with the file, and the band is laid out again.
   */
  Carousel.prototype.setRatio = function (it, w, h) {
    if (!it.auto || !w || !h || Math.abs(w / h - it.ratio) < 0.01 * (it.ratio || 1)) return;
    it.ratio = w / h;
    if (!this.w) return;
    if (this.gl) { this.layout(); if (!this.running) this.draw(); } else this.layoutStatic();
  };

  Carousel.prototype.initGL = function () {
    if (!this.canvas) return false;
    var opts = { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' };
    var gl = this.canvas.getContext('webgl2', opts);
    this.gl2 = !!gl;
    if (!gl) gl = this.canvas.getContext('webgl', opts) || this.canvas.getContext('experimental-webgl', opts);
    if (!gl) return false;
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    try {
      this.pCard = program(gl, VS_CARD, FS_CARD, ['uRes', 'uCenter', 'uSize', 'uRot', 'uTex', 'uUvScale', 'uRadius', 'uOpacity']);
      var postNames = ['uScene', 'uRes', 'uDir', 'uCenter', 'uTPos', 'uTNeg', 'uUnit', 'uStrength', 'uFlare', 'uHaze', 'uStart', 'uStepped', 'uGlitch', 'uGMode', 'uTick'];
      // Two builds of the glass pass: the full one, and a lighter one for phones and slow devices.
      this.pPostLite = program(gl, VS_POST, '#define TAPS 8\n' + FS_POST, postNames);
      this.pPost = program(gl, VS_POST, '#define TAPS 18\n' + FS_POST, ['uScene', 'uRes', 'uDir', 'uCenter', 'uTPos', 'uTNeg', 'uUnit', 'uStrength', 'uFlare', 'uHaze', 'uStart', 'uStepped', 'uGlitch', 'uGMode', 'uTick']);
    } catch (e) {
      if (window.console) console.warn('[DAY Glass Carousel] WebGL fallback:', e);
      return false;
    }
    this.gl = gl;
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.fbo = gl.createFramebuffer();
    this.fboTex = this.newTexture();
    var self = this;
    this.canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.stop(); }, false);
    return true;
  };

  Carousel.prototype.newTexture = function () {
    var gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 200, 200, 255]));
    return t;
  };

  Carousel.prototype.upload = function (it, source, w, h) {
    var gl = this.gl;
    if (!gl) return;
    if (!it.tex) it.tex = this.newTexture();
    gl.bindTexture(gl.TEXTURE_2D, it.tex);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      if (this.gl2) {
        // Mipmaps keep images and video crisp when they are drawn smaller than their pixels.
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      }
      it.texW = w; it.texH = h; it.ready = true;
      return true;
    } catch (e) {
      // Cross-origin media without CORS headers cannot be used as a texture.
      if (window.console) console.warn('[DAY Glass Carousel] Could not use media as texture:', e);
      return false;
    }
  };

  /* Max card side in device px, used to size textures sensibly. */
  Carousel.prototype.texSide = function (it) {
    return clamp(Math.max(it.w, it.h) * this.dpr * (1 + num(this.cfg.layout.growth, 0.35)) * 1.25, 64, this.maxTex || 2048);
  };

  Carousel.prototype.cardCanvasSize = function (it) {
    var side = this.texSide(it), a = it.w / it.h;
    return a >= 1 ? [side, side / a] : [side * a, side];
  };

  Carousel.prototype.renderGenerated = function (it) {
    var sz = this.cardCanvasSize(it), c;
    if (it.type === 'text') c = drawTextCard(it, sz[0], sz[1], this.cfg.font);
    else c = drawPlaceholder(it, sz[0], sz[1], this.cfg.font);
    this.upload(it, c, c.width, c.height);
    it.genKey = Math.round(sz[0]) + 'x' + Math.round(sz[1]);
  };

  Carousel.prototype.loadImage = function (it, img, cb) {
    var self = this;
    function done() {
      if (self.destroyed || !img.naturalWidth) return;
      self.setRatio(it, img.naturalWidth, img.naturalHeight);
      it.builtSide = self.texSide(it);
      it.srcImg = img;
      var c = downscale(img, img.naturalWidth, img.naturalHeight, it.builtSide, /\.svg($|[?#])/i.test(img.currentSrc || img.src));
      if (self.upload(it, c, c.width, c.height) && cb) cb();
    }
    if (img.complete && img.naturalWidth) done();
    else { img.addEventListener('load', done, { once: true }); }
  };

  Carousel.prototype.loadTextures = function () {
    var self = this;
    var fontReady = document.fonts && document.fonts.load
      ? Promise.race([
          document.fonts.load('500 40px "' + this.cfg.font + '"'),
          new Promise(function (r) { setTimeout(r, 1500); })
        ]).catch(function () {})
      : Promise.resolve();

    this.items.forEach(function (it) {
      if (it.type === 'image') {
        // Nothing is drawn until the image is here: a plate would show through a transparent one.
        self.loadImage(it, it.img, function () { if (!it.shownAt) { it.shownAt = performance.now(); if (!self.running) self.draw(); } });
      } else if (it.type === 'video') {
        self.renderGenerated(it);
        if (it.poster) {
          var p = new Image();
          if (!self.sameOrigin(it.poster)) p.crossOrigin = 'anonymous';
          p.src = it.poster;
          self.loadImage(it, p);
        }
        self.setupVideo(it);
      } else {
        self.renderGenerated(it);
      }
    });
    // Re-draw generated cards once the brand font is available.
    fontReady.then(function () {
      if (self.destroyed) return;
      self.items.forEach(function (it) { if (it.type === 'text' || it.type === 'placeholder') self.renderGenerated(it); });
    });
  };

  Carousel.prototype.sameOrigin = function (url) {
    try { return new URL(url, location.href).origin === location.origin; } catch (e) { return true; }
  };

  Carousel.prototype.setupVideo = function (it) {
    if (!this.videoBox) {
      this.videoBox = document.createElement('div');
      this.videoBox.className = 'dgc__videobox';
      this.videoBox.setAttribute('aria-hidden', 'true');
      this.root.appendChild(this.videoBox);
    }
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.preload = 'metadata';
    if (!this.sameOrigin(it.videoSrc)) v.crossOrigin = 'anonymous';
    v.src = it.videoSrc;
    this.videoBox.appendChild(v);
    it.video = v; it.videoFrame = false; it.playing = false;
    var self = this;
    v.addEventListener('loadedmetadata', function () { if (!self.destroyed) self.setRatio(it, v.videoWidth, v.videoHeight); });
    if ('requestVideoFrameCallback' in v) {
      var onFrame = function () { it.videoFrame = true; if (!self.destroyed) v.requestVideoFrameCallback(onFrame); };
      v.requestVideoFrameCallback(onFrame);
    }
  };

  Carousel.prototype.observe = function () {
    var self = this;
    if (window.ResizeObserver) {
      this.ro = new ResizeObserver(function () { self.measure(); });
      this.ro.observe(this.root);
    } else {
      this.onResize = function () { self.measure(); };
      window.addEventListener('resize', this.onResize);
    }
    if (window.IntersectionObserver) {
      this.io = new IntersectionObserver(function (entries) {
        self.visible = entries[0].isIntersecting;
        if (self.visible) self.start(); else self.stop();
      }, { threshold: 0 });
      this.io.observe(this.root);
    }
    this.onVis = function () { if (document.hidden) self.stop(); else if (self.visible) self.start(); };
    document.addEventListener('visibilitychange', this.onVis);
  };

  /*
   * Keeps the motion smooth on slow devices. It times the frames in short windows and,
   * when a window averages under about 48 frames a second, steps the quality down once:
   * a smaller drawing surface and the lighter glass. Two steps at most. It never steps
   * back up, so the picture does not flip between two qualities.
   */
  Carousel.prototype.watchPace = function (ms) {
    if (!this.gl || this.paceDone) return;
    if (ms <= 0 || ms > 400) { this.paceN = 0; this.paceSum = 0; return; } // First frame, or the tab was away.
    this.paceSkip = (this.paceSkip || 0) + 1;
    if (this.paceSkip <= 12) return; // Loading images and compiling shaders make the first frames slow.
    this.paceN = (this.paceN || 0) + 1; this.paceSum = (this.paceSum || 0) + ms;
    if (this.paceN < 45 && !(this.paceN >= 8 && this.paceSum >= 1200)) return; // 45 frames, or 1.2 s on a slow device.
    var avg = this.paceSum / this.paceN;
    this.paceN = 0; this.paceSum = 0;
    if (avg > 21) {
      this.quality = (this.quality || 0) + 1;
      this.paceSkip = 0;
      this.measure();
      if (this.quality >= 2) this.paceDone = true;
    } else {
      this.paceGood = (this.paceGood || 0) + 1;
      if (this.paceGood >= 4) this.paceDone = true; // Steady for a few seconds: stop measuring.
    }
  };

  Carousel.prototype.measure = function () {
    var r = this.root.getBoundingClientRect();
    var w = Math.max(1, r.width), h = Math.max(1, r.height);
    var mobile = isMobile();
    // Phones draw at 1.5x at most: the edges are flare and motion, where the extra pixels do not show.
    var dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    dpr = Math.max(1, Math.min(dpr, Math.sqrt((mobile ? 4e6 : 10e6) / (w * h))));
    // A device that cannot keep up gets a smaller drawing surface (see watchPace).
    // Never below the screen's own pixel grid on a sharp screen, so it softens but does not blur.
    dpr = Math.max((window.devicePixelRatio || 1) >= 2 ? 1 : 0.75, dpr * [1, 0.8, 0.67][this.quality || 0]);
    var device = this.device();
    var changed = w !== this.w || h !== this.h || dpr !== this.dpr || device !== this.deviceName;
    this.w = w; this.h = h; this.dpr = dpr; this.mobile = mobile; this.deviceName = device;
    if (this.gl && !this.maxTex) this.maxTex = Math.min(4096, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE));
    if (!changed && this.instances) return;
    this.layout();
    if (this.gl) {
      var gl = this.gl;
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
      gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.canvas.width, this.canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      // Generated cards depend on card size: redraw when it changed noticeably.
      var self = this;
      clearTimeout(this.regenTimer);
      this.regenTimer = setTimeout(function () {
        if (self.destroyed) return;
        self.items.forEach(function (it) {
          if (!it.tex) return;
          // Images: rebuild when the card got noticeably larger (resize, zoom, other screen).
          if (it.srcImg && !it.playing && self.texSide(it) > (it.builtSide || 0) * 1.2) { self.loadImage(it, it.srcImg); return; }
          if (it.type !== 'text' && it.type !== 'placeholder') return;
          var sz = self.cardCanvasSize(it);
          if (it.genKey !== Math.round(sz[0]) + 'x' + Math.round(sz[1])) self.renderGenerated(it);
        });
      }, 200);
      if (!this.running) this.draw();
    }
  };

  /* Elementor breakpoint the carousel is shown at. */
  Carousel.prototype.device = function () {
    var mob = 767, tab = 1024, vw = window.innerWidth;
    try {
      var bp = window.elementorFrontend && elementorFrontend.config.responsive.activeBreakpoints;
      if (bp && bp.mobile) mob = bp.mobile.value;
      if (bp && bp.tablet) tab = bp.tablet.value;
    } catch (e) {}
    return vw <= mob ? 'mobile' : (vw <= tab ? 'tablet' : 'desktop');
  };

  /* Direction, offset and card scale for the current breakpoint (mobile inherits tablet inherits desktop). */
  Carousel.prototype.resp = function () {
    var R = this.cfg.layout.responsive || {}, d = R.desktop || {}, t = merge(d, R.tablet || {}), m = merge(t, R.mobile || {});
    return this.deviceName === 'mobile' ? m : (this.deviceName === 'tablet' ? t : d);
  };

  /* Card sizes, the band and the conveyor slots. */
  Carousel.prototype.layout = function () {
    var W = this.w, H = this.h, L = this.cfg.layout, R = this.resp();
    var auto = clamp(Math.atan2(H, W), 34 * DEG, 52 * DEG), ang;
    switch (R.direction) {
      case 'up': ang = -auto; break;
      case 'horizontal': ang = 0; break;
      case 'vertical': ang = 90 * DEG; break;
      case 'custom': ang = clamp(num(R.angle, 40), -90, 90) * DEG; break;
      default: ang = auto;
    }
    var dir = [Math.cos(ang), Math.sin(ang)];
    if (Math.abs(dir[0]) < 1e-4) dir[0] = 0;
    if (Math.abs(dir[1]) < 1e-4) dir[1] = 0;
    var cx = W / 2 + num(R.ox, 0) / 100 * W, cy = H / 2 + num(R.oy, 0) / 100 * H;
    // Distance from the band's centre to the frame edge, forwards and backwards.
    function reach(sx, sy) {
      var t = Infinity;
      if (sx * dir[0] > 0) t = Math.min(t, (sx > 0 ? W - cx : cx) / Math.abs(dir[0]));
      if (sy * dir[1] > 0) t = Math.min(t, (sy > 0 ? H - cy : cy) / Math.abs(dir[1]));
      return Math.max(t === Infinity ? Math.max(W, H) / 2 : t, Math.min(W, H) * 0.2);
    }
    var tPos = reach(dir[0], dir[1]), tNeg = reach(-dir[0], -dir[1]);
    var tEdge = Math.max(tPos, tNeg);
    var unit = Math.min(H, W * 1.2) * num(L.scale, 1) * num(R.scale, 1);
    var gap = num(L.gap, -8) / 100 * unit;
    var maxDim = 0;

    this.items.forEach(function (it) {
      var a = it.auto && it.ratio ? it.ratio : FORMATS[it.format], s = SIZES[it.size] * unit;
      if (it.auto) s *= Math.min(1, LONGEST / Math.max(Math.sqrt(a), 1 / Math.sqrt(a)));
      it.w = s * Math.sqrt(a); it.h = s / Math.sqrt(a);
      it.ext = Math.abs(it.w * dir[0]) + Math.abs(it.h * dir[1]);
      maxDim = Math.max(maxDim, it.w, it.h);
    });

    // Repeat the list until the conveyor is longer than the visible diagonal.
    var need = 2 * (tEdge + maxDim * (1 + num(L.growth, 0.35))) + unit;
    var inst = [], pos = 0, rep = 0, n = this.items.length;
    while (rep < 40) {
      for (var i = 0; i < n; i++) {
        var it = this.items[i];
        if (inst.length) pos += inst[inst.length - 1].item.ext / 2 + gap + it.ext / 2;
        var seed = rep * 97 + i + 1;
        inst.push({ item: it, pos: pos, jit: (hash(seed) * 2 - 1), rj: (hash(seed + 13.7) * 2 - 1) });
      }
      rep++;
      var total = pos + inst[inst.length - 1].item.ext / 2 + gap + inst[0].item.ext / 2;
      if (total >= need) break;
    }
    this.loopLen = total;
    this.instances = inst;
    this.dir = dir; this.unit = unit; this.tEdge = tEdge; this.tPos = tPos; this.tNeg = tNeg;
    this.cx = cx; this.cy = cy; this.maxDim = maxDim; this.tiltSign = ang < -1e-4 ? -1 : 1;

    // Keep the same card centred when the layout changes.
    var k = ((this.stepIndex % inst.length) + inst.length) % inst.length;
    this.stepIndex = k;
    this.offset = inst[k].pos;
  };

  /* Position of one card instance for the current offset. */
  Carousel.prototype.place = function (ins) {
    var L = this.cfg.layout, Ltot = this.loopLen;
    var s = this.cfg.motion.reverse ? this.offset - ins.pos : ins.pos - this.offset;
    s = ((s + Ltot / 2) % Ltot + Ltot) % Ltot - Ltot / 2;
    var u = s / (s >= 0 ? this.tPos : this.tNeg), au = Math.min(Math.abs(u), 1.5);
    var grow = 1 + num(L.growth, 0.35) * au * au;
    var spread = s * (1 + num(L.growth, 0.35) * 0.35 * au * au);
    var jit = num(L.jitter, 1);
    var perp = [-this.dir[1], this.dir[0]];
    var po = ins.jit * this.unit * 0.035 * jit - num(L.curve, 0) * this.unit * 0.9 * Math.min(u * u, 2.25);
    return {
      s: s, u: u,
      x: this.cx + this.dir[0] * spread + perp[0] * po,
      y: this.cy + this.dir[1] * spread + perp[1] * po,
      rot: this.tiltSign * num(L.tilt, 20) * DEG * Math.pow(au, 1.25) + ins.rj * 2.5 * DEG * jit,
      scale: grow
    };
  };

  Carousel.prototype.start = function () {
    if (this.running || this.destroyed || !this.gl) return;
    this.running = true; this.lastT = 0;
    this.raf = requestAnimationFrame(this.frame);
  };

  Carousel.prototype.stop = function () {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.items) this.items.forEach(function (it) { if (it.video && !it.video.paused) { it.video.pause(); it.playing = false; } });
  };

  Carousel.prototype.frame = function (t) {
    if (!this.running) return;
    if (!this.root.isConnected) { this.destroy(); return; }
    var raw = this.lastT ? t - this.lastT : 0;
    var dt = this.lastT ? Math.min(0.05, raw / 1000) : 0;
    this.lastT = t;
    this.watchPace(raw);
    this.advance(dt);
    this.manageVideos(t);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  Carousel.prototype.advance = function (dt) {
    var M = this.cfg.motion;
    if (!M.playing || !dt) return;
    var speed = clamp(num(M.speed, 1), 0.05, 5);
    var inst = this.instances, n = inst.length, Ltot = this.loopLen;
    if (M.mode === 'continuous') {
      this.offset += dt * speed * this.unit * 0.22;
      if (this.offset > Ltot * 1000) this.offset -= Ltot * 1000;
      return;
    }
    var cycle = 1.55, move = 0.52; // seconds at 1x; share of the cycle spent moving
    this.phase += dt * speed / cycle;
    while (this.phase >= 1) { this.phase -= 1; this.stepIndex++; }
    var k = this.stepIndex % n, lap = Math.floor(this.stepIndex / n) % 1000;
    var a = inst[k].pos + lap * Ltot;
    var b = (k + 1 < n ? inst[k + 1].pos : Ltot + inst[0].pos) + lap * Ltot;
    this.offset = a + (b - a) * ease(clamp(this.phase / move, 0, 1));
  };

  /* Play only the few videos that are on screen and closest to the centre. */
  Carousel.prototype.manageVideos = function (t) {
    if (t - this.videoCheck < 400) return;
    this.videoCheck = t;
    var max = this.mobile ? num(this.cfg.video.maxMobile, 1) : num(this.cfg.video.max, 3);
    var best = {}, self = this;
    this.instances.forEach(function (ins) {
      if (!ins.item.video) return;
      var pl = self.place(ins), s = Math.abs(pl.s);
      if (Math.abs(pl.u) > 1.05 + ins.item.ext / 2 / self.tEdge) return;
      if (!(ins.item.index in best) || s < best[ins.item.index]) best[ins.item.index] = s;
    });
    var wanted = Object.keys(best).sort(function (a, b) { return best[a] - best[b]; }).slice(0, Math.max(0, max));
    this.items.forEach(function (it) {
      if (!it.video) return;
      var on = wanted.indexOf(String(it.index)) !== -1;
      if (on && !it.playing) {
        it.playing = true;
        if (it.video.preload !== 'auto') it.video.preload = 'auto';
        var pr = it.video.play();
        if (pr && pr.catch) pr.catch(function () { it.playing = false; });
      } else if (!on && it.playing) {
        it.video.pause(); it.playing = false;
      }
    });
  };

  Carousel.prototype.draw = function () {
    var gl = this.gl;
    if (!gl || !this.instances) return;
    var dpr = this.dpr, cw = this.canvas.width, ch = this.canvas.height;
    var self = this, cfg = this.cfg;

    // Fresh video frames.
    this.frameNo = (this.frameNo || 0) + 1;
    this.items.forEach(function (it) {
      var v = it.video;
      if (!v || !it.playing || v.readyState < 2) return;
      var fresh = 'requestVideoFrameCallback' in v ? it.videoFrame : (self.frameNo % 2 === 0);
      if (!fresh) return;
      it.videoFrame = false;
      // Draw the frame into a card-sized canvas: smaller upload, and mipmaps stay cheap.
      var side = self.texSide(it), k = Math.min(1, side / Math.max(v.videoWidth, v.videoHeight));
      var vw = Math.max(2, Math.round(v.videoWidth * k)), vh = Math.max(2, Math.round(v.videoHeight * k));
      if (!it.vcanvas || it.vcanvas.width !== vw || it.vcanvas.height !== vh) {
        it.vcanvas = makeCanvas(vw, vh);
        it.vctx = it.vcanvas.getContext('2d');
        it.vctx.imageSmoothingEnabled = true; it.vctx.imageSmoothingQuality = 'high';
      }
      it.vctx.drawImage(v, 0, 0, vw, vh);
      self.upload(it, it.vcanvas, vw, vh);
    });

    // Cards → offscreen buffer, in a fixed order along the band, so two cards never swap which one is on top.
    var list = [], limit = this.maxDim * 1.6;
    this.instances.forEach(function (ins) {
      var p = self.place(ins);
      if (Math.abs(p.s) <= (p.s >= 0 ? self.tPos : self.tNeg) * 1.25 + limit) { p.ins = ins; list.push(p); }
    });
    // Without reverse, cards enter at the high end of s and leave at the low end.
    var front = (cfg.layout.stack === 'leaving' ? -1 : 1) * (cfg.motion.reverse ? -1 : 1);
    list.sort(function (a, b) { return (a.s - b.s) * front; });

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var P = this.pCard;
    gl.useProgram(P.p);
    gl.uniform2f(P.u.uRes, cw, ch);
    gl.uniform1i(P.u.uTex, 0);
    gl.uniform1f(P.u.uOpacity, 1);
    gl.activeTexture(gl.TEXTURE0);
    var radius = num(cfg.stage.radius, 0) * dpr;
    list.forEach(function (p) {
      var it = p.ins.item;
      if (!it.tex) return;
      var w = it.w * p.scale * dpr, h = it.h * p.scale * dpr;
      var ca = it.w / it.h, ta = it.texW / it.texH;
      var sx = 1, sy = 1;
      if (ta > ca) sx = ca / ta; else sy = ta / ca;
      gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.uniform1f(P.u.uOpacity, it.shownAt && self.running ? clamp((performance.now() - it.shownAt) / FADE, 0, 1) : 1);
      gl.uniform2f(P.u.uCenter, p.x * dpr, p.y * dpr);
      gl.uniform2f(P.u.uSize, w, h);
      gl.uniform1f(P.u.uRot, p.rot);
      gl.uniform2f(P.u.uUvScale, sx, sy);
      gl.uniform1f(P.u.uRadius, Math.min(radius * p.scale, Math.min(w, h) / 2));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });

    // Glass pass → screen.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    var Q = (this.mobile || this.quality) && this.pPostLite ? this.pPostLite : this.pPost, G = cfg.glass;
    gl.useProgram(Q.p);
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.uniform1i(Q.u.uScene, 0);
    gl.uniform2f(Q.u.uRes, cw, ch);
    gl.uniform2f(Q.u.uDir, this.dir[0], this.dir[1]);
    gl.uniform2f(Q.u.uCenter, this.cx * dpr, this.cy * dpr);
    gl.uniform1f(Q.u.uTPos, this.tPos * dpr);
    gl.uniform1f(Q.u.uTNeg, this.tNeg * dpr);
    gl.uniform1f(Q.u.uUnit, this.unit * dpr);
    gl.uniform1f(Q.u.uStrength, clamp(num(G.strength, 1), 0, 3));
    gl.uniform1f(Q.u.uFlare, clamp(num(G.flare, 1), 0, 3));
    gl.uniform1f(Q.u.uHaze, clamp(num(G.haze, 1), 0, 3));
    gl.uniform1f(Q.u.uStart, clamp(num(G.start, 0.55), 0.1, 0.95));
    gl.uniform1f(Q.u.uStepped, G.style === 'stepped' ? 1 : 0);
    var X = cfg.glitch || {}, gm = X.mode;
    var gOn = gm === 'rgb' || gm === 'blocks' || gm === 'both';
    gl.uniform4f(Q.u.uGlitch,
      gOn ? clamp(num(X.strength, 1), 0, 3) : 0,
      clamp(num(X.start, 0.7), 0.1, 0.98),
      clamp(num(X.rate, 0.5), 0, 1),
      clamp(num(X.block, 36), 4, 240) * dpr);
    gl.uniform3f(Q.u.uGMode, gm === 'rgb' || gm === 'both' ? 1 : 0, gm === 'blocks' || gm === 'both' ? 1 : 0, clamp(num(X.split, 1), 0, 3));
    // The glitch holds each state for one tick, so it reads as digital steps, not as noise.
    gl.uniform1f(Q.u.uTick, Math.floor((this.lastT || 0) / 1000 * clamp(num(X.tempo, 12), 1, 60)) % 4096);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  /* ------------------------------------------------------------------ */
  /* Static fallback (reduced motion or no WebGL)                       */
  /* ------------------------------------------------------------------ */

  Carousel.prototype.observeStatic = function () {
    var self = this;
    if (window.ResizeObserver) {
      this.ro = new ResizeObserver(function () { self.layoutStatic(); });
      this.ro.observe(this.root);
    }
  };

  Carousel.prototype.layoutStatic = function () {
    var r = this.root.getBoundingClientRect();
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.layout();
    var self = this, used = {};
    var radius = num(this.cfg.stage.radius, 0);
    // One element per item: use the instance closest to the centre.
    this.instances.forEach(function (ins) {
      var p = self.place(ins), idx = ins.item.index;
      if (!used[idx] || Math.abs(p.s) < Math.abs(used[idx].s)) { p.ins = ins; used[idx] = p; }
    });
    this.items.forEach(function (it) {
      var p = used[it.index], li = it.li;
      if (!p || Math.abs(p.u) > 1 + it.ext / self.tEdge) { li.style.display = 'none'; return; }
      li.style.display = '';
      li.style.width = (it.w * p.scale) + 'px';
      li.style.height = (it.h * p.scale) + 'px';
      li.style.left = (p.x - it.w * p.scale / 2) + 'px';
      li.style.top = (p.y - it.h * p.scale / 2) + 'px';
      li.style.transform = 'rotate(' + (p.rot / DEG).toFixed(2) + 'deg)';
      li.style.zIndex = String(1000 + Math.round(p.s / 10) * (self.cfg.layout.stack === 'leaving' ? -1 : 1) * (self.cfg.motion.reverse ? -1 : 1));
      li.style.borderRadius = radius ? radius + 'px' : '';
      if (it.type === 'placeholder') li.style.background = it.tone;
    });
  };

  Carousel.prototype.destroy = function () {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stop();
    if (this.ro) this.ro.disconnect();
    if (this.io) this.io.disconnect();
    if (this.onResize) window.removeEventListener('resize', this.onResize);
    if (this.onVis) document.removeEventListener('visibilitychange', this.onVis);
    if (this.items) this.items.forEach(function (it) {
      if (it.video) { it.video.pause(); it.video.removeAttribute('src'); it.video.load(); }
    });
    if (this.gl) { var ext = this.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    if (this.root) this.root.__dgc = null;
  };

  /* ------------------------------------------------------------------ */
  /* Boot                                                               */
  /* ------------------------------------------------------------------ */

  var registry = [];

  function init(el) {
    // Clean up instances whose markup was replaced (Elementor editor re-renders).
    registry = registry.filter(function (c) {
      if (c.root && c.root.isConnected && !c.destroyed) return true;
      c.destroy(); return false;
    });
    if (!el || el.__dgc) return el && el.__dgc;
    el.__dgc = new Carousel(el);
    registry.push(el.__dgc);
    return el.__dgc;
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('.dgc'), init);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // Elementor editor and lazy-rendered sections.
  window.addEventListener('elementor/frontend/init', function () {
    if (!window.elementorFrontend || !window.elementorFrontend.hooks) return;
    window.elementorFrontend.hooks.addAction('frontend/element_ready/day-glass-carousel.default', function ($scope) {
      var scope = $scope && $scope[0] ? $scope[0] : $scope;
      if (scope && scope.querySelector) init(scope.querySelector('.dgc'));
    });
  });

  /* Change settings on a running carousel, e.g. set(el, { glitch: { mode: 'rgb', strength: 1.4 } }). */
  function set(el, over) {
    var c = el && el.__dgc;
    if (!c) return;
    c.cfg = merge(c.cfg, over);
    if (!c.running) c.draw();
  }

  window.DAYGlassCarousel = { init: init, boot: boot, set: set };
})();
