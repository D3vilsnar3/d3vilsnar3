/**
 * GenArt — procedural canvas art for d3vilsnar3.com
 * 19 unique project types + ambient background
 * Usage:
 *   GenArt.mount(container, type, { seed })
 *   GenArt.background(container)
 */
(function () {
  'use strict';

  /* ── Seeded PRNG (mulberry32) ── */
  function prng(seed) {
    var s = seed | 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ── Read CSS custom properties ── */
  function palette(el) {
    var s = getComputedStyle(el);
    return {
      acc: s.getPropertyValue('--acc').trim() || '#ff3b30',
      dim: s.getPropertyValue('--dim').trim() || '#8a8883',
      fg:  s.getPropertyValue('--fg').trim()  || '#e8e6e1',
      bg:  s.getPropertyValue('--bg').trim()  || '#050505',
    };
  }

  /* Live palettes: refreshed in place when the site theme changes */
  var _pals = [];
  function livePalette(el) {
    var pal = palette(el);
    _pals.push({ el: el, pal: pal });
    return pal;
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('themechange', function () {
      // wait one frame so the new [data-theme] custom properties are computed
      requestAnimationFrame(function () {
        _pals.forEach(function (p) { var n = palette(p.el); for (var k in n) p.pal[k] = n[k]; });
      });
    });
  }

  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ── Reduced motion check ── */
  var _reducedMotion = (typeof window !== 'undefined' && window.matchMedia)
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

  /* ── Shared constants ── */
  var MAX_DPR = 1.5;

  /* ── Canvas setup ── */
  function createCanvas(container, isBackground) {
    var canvas = document.createElement('canvas');
    if (isBackground) {
      canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;';
    } else {
      canvas.style.cssText = 'display:block;width:100%;height:100%;';
    }
    container.appendChild(canvas);
    return canvas;
  }

  function sizeCanvas(canvas, isBackground) {
    var dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    var w, h;
    if (isBackground) {
      w = window.innerWidth;
      h = window.innerHeight;
    } else {
      var rect = canvas.parentElement.getBoundingClientRect();
      w = Math.round(rect.width);
      h = Math.round(rect.height);
    }
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h, ctx: ctx, dpr: dpr };
  }

  /* ── IntersectionObserver for pausing ── */
  function observeVisibility(canvas, cb) {
    if (typeof IntersectionObserver === 'undefined') { cb(true); return; }
    var obs = new IntersectionObserver(function (entries) {
      cb(entries[0].isIntersecting);
    }, { threshold: 0.05 });
    obs.observe(canvas);
    return obs;
  }

  /* ── Animation runner ── */
  function runAnimation(canvas, isBackground, initFn, drawFn, pal, rng) {
    var dims = sizeCanvas(canvas, isBackground);
    var state = initFn(dims, pal, rng);
    var visible = true;
    var raf = null;

    function resize() {
      dims = sizeCanvas(canvas, isBackground);
      if (state.onResize) state.onResize(dims);
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      drawFn(dims, pal, state, ts);
    }

    // Draw one static frame
    drawFn(dims, pal, state, 0);

    if (!_reducedMotion) {
      raf = requestAnimationFrame(loop);
    }

    observeVisibility(canvas, function (v) { visible = v; });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 200);
    });

    return canvas;
  }

  /* ══════════════════════════════════════════
     TYPE 1: thali — circular plate with bowls
     ══════════════════════════════════════════ */
  function thaliInit(dims, pal, rng) {
    var bowls = [];
    var count = 5 + Math.floor(rng() * 2);
    for (var i = 0; i < count; i++) {
      bowls.push({
        angle: (Math.PI * 2 * i) / count + rng() * 0.2,
        fill: rng(),
        speed: 0.0003 + rng() * 0.0004,
        size: 0.12 + rng() * 0.05,
      });
    }
    return { bowls: bowls, rotation: 0 };
  }

  function thaliDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var cx = w / 2, cy = h / 2;
    var r = Math.min(w, h) * 0.38;

    state.rotation += 0.0003;

    // Plate outer
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(pal.dim, 0.3);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner ring
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(pal.dim, 0.15);
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Bowls
    for (var i = 0; i < state.bowls.length; i++) {
      var b = state.bowls[i];
      var a = b.angle + state.rotation;
      var bx = cx + Math.cos(a) * r * 0.6;
      var by = cy + Math.sin(a) * r * 0.6;
      var br = r * b.size;

      b.fill += b.speed;
      if (b.fill > 1) b.fill = 0;

      // Bowl outline
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(pal.dim, 0.4);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Fill arc
      if (b.fill > 0) {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.arc(bx, by, br * 0.85, -Math.PI / 2, -Math.PI / 2 + b.fill * Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = rgba(b.fill > 0.8 ? pal.acc : pal.dim, 0.15 + b.fill * 0.15);
        ctx.fill();
      }
    }

    // Center circle (rice/main)
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(pal.dim, 0.25);
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  /* ══════════════════════════════════════════
     TYPE 2: marketplace — price bars + scan line
     ══════════════════════════════════════════ */
  function marketplaceInit() {
    return { phase: 0, scanPhase: 0 };
  }

  function marketplaceDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var barW = w * 0.06;
    var margin = w * 0.08;

    state.phase += 0.001;
    var t = (Math.sin(state.phase) + 1) / 2;

    var lx = margin + t * w * 0.3;
    var rx = w - margin - t * w * 0.3;

    // Left bar (seller)
    ctx.fillStyle = rgba(pal.dim, 0.35);
    ctx.fillRect(lx - barW / 2, h * 0.15, barW, h * 0.7);

    // Right bar (buyer)
    ctx.fillStyle = rgba(pal.fg, 0.25);
    ctx.fillRect(rx - barW / 2, h * 0.15, barW, h * 0.7);

    // Price ticks
    for (var i = 0; i < 5; i++) {
      var y = h * 0.2 + i * h * 0.12;
      ctx.fillStyle = rgba(pal.dim, 0.15);
      ctx.fillRect(lx + barW / 2 + 3, y, 8, 1);
      ctx.fillRect(rx - barW / 2 - 11, y, 8, 1);
    }

    // Scan line
    state.scanPhase += 0.008;
    if (state.scanPhase > Math.PI * 2) state.scanPhase -= Math.PI * 2;
    var scanY = h * 0.1 + (Math.sin(state.scanPhase) + 1) / 2 * h * 0.8;

    ctx.beginPath();
    ctx.moveTo(margin, scanY);
    ctx.lineTo(w - margin, scanY);
    ctx.strokeStyle = rgba(pal.acc, 0.12 + Math.abs(Math.sin(state.scanPhase)) * 0.1);
    ctx.lineWidth = 1;
    ctx.stroke();

    // Convergence dot
    ctx.beginPath();
    ctx.arc((lx + rx) / 2, h / 2, 3, 0, Math.PI * 2);
    ctx.fillStyle = rgba(pal.acc, 0.15 + t * 0.25);
    ctx.fill();
  }

  /* ══════════════════════════════════════════
     TYPE 3: sportscapture — ball trajectory arc
     ══════════════════════════════════════════ */
  function sportscaptureInit(dims, pal, rng) {
    var cps = [];
    var count = 6 + Math.floor(rng() * 3);
    for (var i = 0; i < count; i++) {
      cps.push({ pass: rng() > 0.25 });
    }
    return { progress: 0, checkpoints: cps, speed: 0.003 };
  }

  function sportscaptureDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var margin = w * 0.1;
    var arcW = w - margin * 2;
    var baseY = h * 0.75;
    var peakY = h * 0.2;

    state.progress += state.speed;
    if (state.progress > 1.3) state.progress = 0;

    var drawn = Math.min(state.progress, 1);
    var steps = 60;

    // Arc
    ctx.beginPath();
    for (var i = 0; i <= steps * drawn; i++) {
      var t = i / steps;
      var x = margin + t * arcW;
      var y = baseY - Math.sin(t * Math.PI) * (baseY - peakY);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba(pal.dim, 0.4);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Checkpoints
    var cp = state.checkpoints;
    for (var j = 0; j < cp.length; j++) {
      var ct = (j + 1) / (cp.length + 1);
      if (ct > drawn) break;
      var cx = margin + ct * arcW;
      var cy = baseY - Math.sin(ct * Math.PI) * (baseY - peakY);
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = cp[j].pass ? rgba('#4a4', 0.6) : rgba(pal.acc, 0.6);
      ctx.fill();
    }

    // Ball
    if (drawn < 1) {
      var bx = margin + drawn * arcW;
      var by = baseY - Math.sin(drawn * Math.PI) * (baseY - peakY);
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.fg, 0.7);
      ctx.fill();
    }
  }

  /* ══════════════════════════════════════════
     TYPE 4: launchmonitor — gradient descent
     ══════════════════════════════════════════ */
  function launchmonitorInit(dims, pal, rng) {
    var pts = [];
    for (var i = 0; i < 20; i++) {
      pts.push({ x: rng(), y: rng(), ox: rng() });
    }
    return { points: pts, phase: 0 };
  }

  function launchmonitorDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = Math.min(w, h) * 0.08;

    state.phase += 0.002;
    if (state.phase > 1) state.phase = 0;
    var t = state.phase;

    // Best-fit curve (quadratic)
    ctx.beginPath();
    for (var i = 0; i <= 50; i++) {
      var px = i / 50;
      var py = 0.8 - 0.6 * px + 0.3 * px * px;
      var sx = m + px * (w - 2 * m);
      var sy = m + py * (h - 2 * m);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = rgba(pal.dim, 0.1 + t * 0.3);
    ctx.lineWidth = 1;
    ctx.stroke();

    // Points converging
    for (var j = 0; j < state.points.length; j++) {
      var p = state.points[j];
      var curveY = 0.8 - 0.6 * p.ox + 0.3 * p.ox * p.ox;
      var px2 = lerp(p.x, p.ox, t);
      var py2 = lerp(p.y, curveY, t);

      ctx.beginPath();
      ctx.arc(m + px2 * (w - 2 * m), m + py2 * (h - 2 * m), 2.5, 0, Math.PI * 2);
      ctx.fillStyle = rgba(t > 0.8 ? pal.acc : pal.fg, 0.25 + t * 0.3);
      ctx.fill();
    }
  }

  /* ══════════════════════════════════════════
     TYPE 5: tournamentdata — growing tree
     ══════════════════════════════════════════ */
  function tournamentdataInit(dims, pal, rng) {
    var nodes = [{ x: 0.5, y: 0.08, parent: -1 }];
    var maxDepth = 4;

    function addChildren(idx, depth) {
      if (depth >= maxDepth) return;
      var parent = nodes[idx];
      var count = 2 + Math.floor(rng() * 2);
      var spread = 0.4 / Math.pow(2, depth);
      for (var i = 0; i < count; i++) {
        var cx = parent.x - spread + (spread * 2 * i) / (count - 1 || 1);
        nodes.push({ x: cx, y: 0.08 + (depth + 1) * 0.2, parent: idx });
        addChildren(nodes.length - 1, depth + 1);
      }
    }
    addChildren(0, 0);
    return { nodes: nodes, revealed: 1, timer: 0 };
  }

  function tournamentdataDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = w * 0.05;

    state.timer += 0.015;
    if (state.timer > 1) {
      state.timer = 0;
      if (state.revealed < state.nodes.length) state.revealed++;
      else state.revealed = 1;
    }

    for (var i = 0; i < state.revealed && i < state.nodes.length; i++) {
      var n = state.nodes[i];
      var x = m + n.x * (w - 2 * m);
      var y = m + n.y * (h - 2 * m);

      if (n.parent >= 0) {
        var p = state.nodes[n.parent];
        var px = m + p.x * (w - 2 * m);
        var py = m + p.y * (h - 2 * m);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.strokeStyle = rgba(pal.dim, 0.25);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      var isNew = i === state.revealed - 1;
      ctx.beginPath();
      ctx.arc(x, y, isNew ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fillStyle = rgba(isNew ? pal.acc : pal.fg, isNew ? 0.6 : 0.3);
      ctx.fill();
    }
  }

  /* ══════════════════════════════════════════
     TYPE 6: networkautomator — connection grid
     ══════════════════════════════════════════ */
  function networkautomatorInit(dims, pal, rng) {
    var cols = 5, rows = 4;
    var nodes = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        nodes.push({ x: (c + 0.5) / cols, y: (r + 0.5) / rows, connected: false });
      }
    }
    nodes[Math.floor(rng() * nodes.length)].connected = true;
    return { nodes: nodes, connections: [], lastConnect: 0, pulses: [] };
  }

  function networkautomatorDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = w * 0.1;

    // Add connection every ~2s
    if (ts - state.lastConnect > 2000) {
      state.lastConnect = ts;
      var connected = [], unconnected = [];
      for (var k = 0; k < state.nodes.length; k++) {
        if (state.nodes[k].connected) connected.push(state.nodes[k]);
        else unconnected.push(state.nodes[k]);
      }
      if (unconnected.length > 0 && connected.length > 0) {
        var from = connected[Math.floor(Math.random() * connected.length)];
        var best = null, bestD = Infinity;
        for (var u = 0; u < unconnected.length; u++) {
          var d = Math.hypot(unconnected[u].x - from.x, unconnected[u].y - from.y);
          if (d < bestD) { bestD = d; best = unconnected[u]; }
        }
        if (best) {
          best.connected = true;
          state.connections.push({ from: from, to: best });
          state.pulses.push({ from: from, to: best, t: 0 });
        }
      } else if (unconnected.length === 0) {
        for (var k2 = 0; k2 < state.nodes.length; k2++) state.nodes[k2].connected = false;
        state.nodes[0].connected = true;
        state.connections = [];
        state.pulses = [];
      }
    }

    // Connection lines
    for (var ci = 0; ci < state.connections.length; ci++) {
      var c = state.connections[ci];
      ctx.beginPath();
      ctx.moveTo(m + c.from.x * (w - 2 * m), m + c.from.y * (h - 2 * m));
      ctx.lineTo(m + c.to.x * (w - 2 * m), m + c.to.y * (h - 2 * m));
      ctx.strokeStyle = rgba(pal.dim, 0.2);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Pulses
    var livePulses = [];
    for (var pi = 0; pi < state.pulses.length; pi++) {
      var p = state.pulses[pi];
      p.t += 0.015;
      if (p.t > 1) continue;
      livePulses.push(p);
      var px = lerp(m + p.from.x * (w - 2 * m), m + p.to.x * (w - 2 * m), p.t);
      var py = lerp(m + p.from.y * (h - 2 * m), m + p.to.y * (h - 2 * m), p.t);
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.acc, 0.6 * (1 - p.t));
      ctx.fill();
    }
    state.pulses = livePulses;

    // Nodes
    for (var ni = 0; ni < state.nodes.length; ni++) {
      var nd = state.nodes[ni];
      var nx = m + nd.x * (w - 2 * m);
      var ny = m + nd.y * (h - 2 * m);
      ctx.beginPath();
      ctx.arc(nx, ny, nd.connected ? 5 : 4, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(nd.connected ? pal.fg : pal.dim, nd.connected ? 0.5 : 0.25);
      ctx.lineWidth = 1;
      ctx.stroke();
      if (nd.connected) {
        ctx.beginPath();
        ctx.arc(nx, ny, 2, 0, Math.PI * 2);
        ctx.fillStyle = rgba(pal.fg, 0.4);
        ctx.fill();
      }
    }
  }

  /* ══════════════════════════════════════════
     TYPE 7: scrapingfleet — crawler dots on grid
     ══════════════════════════════════════════ */
  function scrapingfleetInit(dims, pal, rng) {
    var gridCols = 12, gridRows = 8;
    var dots = [];
    for (var r = 0; r < gridRows; r++) {
      for (var c = 0; c < gridCols; c++) {
        dots.push({ x: (c + 0.5) / gridCols, y: (r + 0.5) / gridRows });
      }
    }
    var crawlers = [];
    for (var i = 0; i < 5; i++) {
      crawlers.push({
        x: rng(), y: rng(),
        dx: (rng() - 0.5) * 0.003,
        dy: (rng() - 0.5) * 0.003,
        trail: [],
      });
    }
    return { dots: dots, crawlers: crawlers };
  }

  function scrapingfleetDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = w * 0.06;
    var iw = w - 2 * m, ih = h - 2 * m;

    // Grid dots
    for (var di = 0; di < state.dots.length; di++) {
      var d = state.dots[di];
      ctx.beginPath();
      ctx.arc(m + d.x * iw, m + d.y * ih, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.dim, 0.15);
      ctx.fill();
    }

    // Crawlers
    for (var ci = 0; ci < state.crawlers.length; ci++) {
      var cr = state.crawlers[ci];
      cr.x += cr.dx;
      cr.y += cr.dy;
      if (cr.x < 0 || cr.x > 1) cr.dx *= -1;
      if (cr.y < 0 || cr.y > 1) cr.dy *= -1;
      cr.x = Math.max(0, Math.min(1, cr.x));
      cr.y = Math.max(0, Math.min(1, cr.y));

      cr.trail.push({ x: cr.x, y: cr.y });
      if (cr.trail.length > 40) cr.trail.shift();

      // Trail
      for (var ti = 1; ti < cr.trail.length; ti++) {
        var a = (ti / cr.trail.length) * 0.3;
        ctx.beginPath();
        ctx.moveTo(m + cr.trail[ti - 1].x * iw, m + cr.trail[ti - 1].y * ih);
        ctx.lineTo(m + cr.trail[ti].x * iw, m + cr.trail[ti].y * ih);
        ctx.strokeStyle = rgba(ci === 0 ? pal.acc : pal.dim, a);
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Head
      ctx.beginPath();
      ctx.arc(m + cr.x * iw, m + cr.y * ih, 3, 0, Math.PI * 2);
      ctx.fillStyle = rgba(ci === 0 ? pal.acc : pal.fg, 0.6);
      ctx.fill();
    }
  }

  /* ══════════════════════════════════════════
     TYPE 8: podengine — hub + satellites
     ══════════════════════════════════════════ */
  function podengineInit(dims, pal, rng) {
    var count = 6 + Math.floor(rng() * 3);
    var sats = [];
    for (var i = 0; i < count; i++) {
      sats.push({
        angle: (Math.PI * 2 * i) / count,
        radius: 0.25 + rng() * 0.15,
        speed: 0.001 + rng() * 0.002,
        size: 3 + rng() * 2,
      });
    }
    return { satellites: sats, pulses: [], lastPulse: 0 };
  }

  function podengineDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var cx = w / 2, cy = h / 2;
    var scale = Math.min(w, h);

    // Hub
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = rgba(pal.fg, 0.4);
    ctx.fill();

    // Spawn pulse every ~3s
    if (ts - state.lastPulse > 3000 && state.satellites.length > 0) {
      state.lastPulse = ts;
      state.pulses.push({ target: Math.floor(Math.random() * state.satellites.length), t: 0 });
    }

    // Satellites
    for (var i = 0; i < state.satellites.length; i++) {
      var s = state.satellites[i];
      s.angle += s.speed;
      var sx = cx + Math.cos(s.angle) * s.radius * scale;
      var sy = cy + Math.sin(s.angle) * s.radius * scale;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx, sy);
      ctx.strokeStyle = rgba(pal.dim, 0.1);
      ctx.lineWidth = 0.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.dim, 0.35);
      ctx.fill();
    }

    // Pulses
    var live = [];
    for (var pi = 0; pi < state.pulses.length; pi++) {
      var p = state.pulses[pi];
      p.t += 0.02;
      if (p.t > 1) continue;
      live.push(p);
      var sat = state.satellites[p.target];
      var px = lerp(cx, cx + Math.cos(sat.angle) * sat.radius * scale, p.t);
      var py = lerp(cy, cy + Math.sin(sat.angle) * sat.radius * scale, p.t);
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.acc, 0.5 * (1 - p.t));
      ctx.fill();
    }
    state.pulses = live;
  }

  /* ══════════════════════════════════════════
     TYPE 9: brandcontent — 3-stage pipeline
     ══════════════════════════════════════════ */
  function brandcontentInit(dims, pal, rng) {
    var particles = [];
    for (var i = 0; i < 8; i++) {
      particles.push({ x: -0.05 - rng() * 0.3, shape: 0 });
    }
    return { particles: particles };
  }

  function brandcontentDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = w * 0.08;
    var iw = w - 2 * m;
    var cy = h / 2;

    // 3 stage gates
    var gates = [0.3, 0.6, 0.9];
    var sizes = [
      [iw * 0.08, h * 0.15],
      [iw * 0.1, iw * 0.1],
      [iw * 0.12, h * 0.2],
    ];

    for (var g = 0; g < gates.length; g++) {
      var gx = m + gates[g] * iw;
      ctx.strokeStyle = rgba(pal.dim, 0.25);
      ctx.lineWidth = 1;
      ctx.strokeRect(gx - sizes[g][0] / 2, cy - sizes[g][1] / 2, sizes[g][0], sizes[g][1]);
    }

    // Flow line
    ctx.beginPath();
    ctx.moveTo(m, cy);
    ctx.lineTo(m + iw, cy);
    ctx.strokeStyle = rgba(pal.dim, 0.1);
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Particles
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];
      p.x += 0.002;
      if (p.x > 1.1) { p.x = -0.1; p.shape = 0; }

      if (p.x > gates[2]) p.shape = 2;
      else if (p.x > gates[1]) p.shape = 1;
      else if (p.x > gates[0]) p.shape = 0;

      var px = m + p.x * iw;
      var py = cy + Math.sin(p.x * 10) * h * 0.05;

      ctx.fillStyle = rgba(p.shape === 2 ? pal.acc : pal.fg, 0.4);
      if (p.shape === 0) {
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 1) {
        ctx.fillRect(px - 3, py - 3, 6, 6);
      } else {
        ctx.fillRect(px - 4, py - 5, 8, 10);
      }
    }
  }

  /* ══════════════════════════════════════════
     TYPE 10: callminutes — scrolling waveform
     ══════════════════════════════════════════ */
  function callminutesInit(dims, pal, rng) {
    var samples = [];
    for (var i = 0; i < 120; i++) {
      samples.push({ amp: rng() * 0.8 + 0.1, speaker: Math.floor(rng() * 2) });
    }
    return { samples: samples, offset: 0 };
  }

  function callminutesDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var cy = h / 2;
    var barW = w / 40;
    var maxH = h * 0.35;

    state.offset += 0.3;
    if (state.offset >= barW) {
      state.offset -= barW;
      state.samples.push({ amp: Math.random() * 0.8 + 0.1, speaker: Math.floor(Math.random() * 2) });
      if (state.samples.length > 120) state.samples.shift();
    }

    var count = Math.ceil(w / barW) + 2;
    var startIdx = Math.max(0, state.samples.length - count);

    for (var i = 0; i < count && startIdx + i < state.samples.length; i++) {
      var s = state.samples[startIdx + i];
      var x = i * barW - state.offset;
      var bh = s.amp * maxH;
      ctx.fillStyle = rgba(s.speaker === 0 ? pal.dim : pal.fg, 0.35);
      ctx.fillRect(x, cy - bh, barW - 1, bh * 2);
    }

    // Center line
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.strokeStyle = rgba(pal.dim, 0.1);
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  /* ══════════════════════════════════════════
     TYPE 11: deeplistening — sonar rings
     ══════════════════════════════════════════ */
  function deeplisteningInit() {
    return { rings: [0, 0.25, 0.5, 0.75] };
  }

  function deeplisteningDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var cx = w / 2, cy = h / 2;
    var maxR = Math.min(w, h) * 0.45;

    for (var i = 0; i < state.rings.length; i++) {
      state.rings[i] += 0.002;
      if (state.rings[i] > 1) state.rings[i] = 0;

      var r = state.rings[i];
      var radius = r * maxR;
      var alpha = (1 - r) * 0.35;

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(i === 0 ? pal.acc : pal.dim, alpha);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Center
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = rgba(pal.fg, 0.5);
    ctx.fill();
  }

  /* ══════════════════════════════════════════
     TYPE 12: cipbot — rising chat bubbles
     ══════════════════════════════════════════ */
  function cipbotInit(dims, pal, rng) {
    var bubbles = [];
    for (var i = 0; i < 8; i++) {
      bubbles.push({
        y: rng(),
        side: i % 2,
        width: 0.3 + rng() * 0.25,
        height: 0.06 + rng() * 0.04,
      });
    }
    return { bubbles: bubbles };
  }

  function cipbotDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = w * 0.08;

    for (var i = 0; i < state.bubbles.length; i++) {
      var b = state.bubbles[i];
      b.y -= 0.001;
      if (b.y < -0.15) {
        b.y = 1.1;
        b.side = Math.random() > 0.5 ? 1 : 0;
        b.width = 0.3 + Math.random() * 0.25;
      }

      var by = b.y * h;
      var bw = b.width * (w - 2 * m);
      var bh = b.height * h;
      var bx = b.side === 0 ? m : w - m - bw;

      var alpha = 1;
      if (b.y > 0.9) alpha = (1 - b.y) * 10;
      if (b.y < 0.1) alpha = b.y * 10;
      alpha = Math.max(0, Math.min(1, alpha)) * 0.3;

      var r = Math.min(bh / 2, 6);
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.lineTo(bx + bw - r, by);
      ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
      ctx.lineTo(bx + bw, by + bh - r);
      ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
      ctx.lineTo(bx + r, by + bh);
      ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
      ctx.lineTo(bx, by + r);
      ctx.quadraticCurveTo(bx, by, bx + r, by);
      ctx.closePath();
      ctx.strokeStyle = rgba(b.side === 0 ? pal.dim : pal.fg, alpha);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Text placeholder line
      if (alpha > 0.1) {
        ctx.fillStyle = rgba(pal.dim, alpha * 0.5);
        ctx.fillRect(bx + 6, by + bh * 0.35, bw * 0.6, 1.5);
      }
    }
  }

  /* ══════════════════════════════════════════
     TYPE 13: trajectusivr — phone tree
     ══════════════════════════════════════════ */
  function trajectusivrInit(dims, pal, rng) {
    var nodes = [{ x: 0.5, y: 0.1, children: [] }];
    var paths = [];
    var childCount = 3;

    for (var i = 0; i < childCount; i++) {
      var cx = 0.15 + (i * 0.7) / (childCount - 1);
      var ci = nodes.length;
      nodes[0].children.push(ci);
      nodes.push({ x: cx, y: 0.4, children: [] });
      var leafCount = 2 + Math.floor(rng() * 2);
      for (var j = 0; j < leafCount; j++) {
        var lx = cx - 0.08 + (j * 0.16) / (leafCount - 1 || 1);
        var li = nodes.length;
        nodes[ci].children.push(li);
        nodes.push({ x: lx, y: 0.65 + rng() * 0.15, children: [] });
      }
    }

    function buildPaths(idx, path) {
      var newPath = path.concat([idx]);
      if (nodes[idx].children.length === 0) {
        paths.push(newPath);
      } else {
        for (var k = 0; k < nodes[idx].children.length; k++) {
          buildPaths(nodes[idx].children[k], newPath);
        }
      }
    }
    buildPaths(0, []);

    return { nodes: nodes, paths: paths, currentPath: 0, pathProgress: 0 };
  }

  function trajectusivrDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = w * 0.1;
    var iw = w - 2 * m, ih = h - 2 * m;

    // Edges
    for (var ni = 0; ni < state.nodes.length; ni++) {
      var n = state.nodes[ni];
      for (var ci = 0; ci < n.children.length; ci++) {
        var c = state.nodes[n.children[ci]];
        ctx.beginPath();
        ctx.moveTo(m + n.x * iw, m + n.y * ih);
        ctx.lineTo(m + c.x * iw, m + c.y * ih);
        ctx.strokeStyle = rgba(pal.dim, 0.2);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    // Nodes
    for (var ni2 = 0; ni2 < state.nodes.length; ni2++) {
      var nd = state.nodes[ni2];
      ctx.beginPath();
      ctx.arc(m + nd.x * iw, m + nd.y * ih, 3, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.dim, 0.35);
      ctx.fill();
    }

    // Traveling dot
    state.pathProgress += 0.005;
    var path = state.paths[state.currentPath];
    var totalSegs = path.length - 1;

    if (state.pathProgress >= 1) {
      state.pathProgress = 0;
      state.currentPath = (state.currentPath + 1) % state.paths.length;
    } else if (totalSegs > 0) {
      var globalT = state.pathProgress * totalSegs;
      var seg = Math.min(Math.floor(globalT), totalSegs - 1);
      var segT = globalT - seg;
      var from = state.nodes[path[seg]];
      var to = state.nodes[path[Math.min(seg + 1, path.length - 1)]];
      var dx = m + lerp(from.x, to.x, segT) * iw;
      var dy = m + lerp(from.y, to.y, segT) * ih;

      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.acc, 0.7);
      ctx.fill();
    }
  }

  /* ══════════════════════════════════════════
     TYPE 14: coglide — funnel filter
     ══════════════════════════════════════════ */
  function coglideInit(dims, pal, rng) {
    var particles = [];
    for (var i = 0; i < 12; i++) {
      particles.push({
        x: -0.1 - rng() * 0.4,
        y: 0.2 + rng() * 0.6,
        sorted: false,
        row: Math.floor(rng() * 3),
      });
    }
    return { particles: particles };
  }

  function coglideDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = w * 0.06;
    var funnelX = 0.5;
    var fw = w - 2 * m;

    // Funnel
    var fcx = m + funnelX * fw;
    ctx.beginPath();
    ctx.moveTo(fcx - 25, h * 0.15);
    ctx.lineTo(fcx - 5, h * 0.5);
    ctx.lineTo(fcx - 5, h * 0.85);
    ctx.strokeStyle = rgba(pal.dim, 0.25);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(fcx + 25, h * 0.15);
    ctx.lineTo(fcx + 5, h * 0.5);
    ctx.lineTo(fcx + 5, h * 0.85);
    ctx.stroke();

    // Particles
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];

      if (p.x < funnelX) {
        p.x += 0.002;
        var convergence = Math.max(0, (p.x - 0.3) / 0.2);
        p.y = lerp(p.y, 0.5, convergence * 0.01);
      } else if (!p.sorted) {
        p.sorted = true;
      }

      if (p.sorted) {
        p.x += 0.0015;
        var targetY = 0.3 + p.row * 0.2;
        p.y = lerp(p.y, targetY, 0.02);
      }

      if (p.x > 1.1) {
        p.x = -0.15;
        p.y = 0.2 + Math.random() * 0.6;
        p.sorted = false;
        p.row = Math.floor(Math.random() * 3);
      }

      var px = m + p.x * fw;
      var py = p.y * h;

      // Diamond shape
      ctx.beginPath();
      ctx.moveTo(px, py - 3);
      ctx.lineTo(px + 4, py);
      ctx.lineTo(px, py + 3);
      ctx.lineTo(px - 4, py);
      ctx.closePath();
      ctx.fillStyle = rgba(p.sorted ? pal.fg : pal.dim, 0.4);
      ctx.fill();
    }
  }

  /* ══════════════════════════════════════════
     TYPE 15: emotyx — thermal grid
     ══════════════════════════════════════════ */
  function emotyxInit(dims, pal, rng) {
    var cols = 8, rows = 8;
    var cells = [];
    for (var i = 0; i < cols * rows; i++) {
      cells.push({ brightness: rng(), target: rng() });
    }
    return { cells: cells, cols: cols, rows: rows };
  }

  function emotyxDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = Math.min(w, h) * 0.08;
    var cellW = (w - 2 * m) / state.cols;
    var cellH = (h - 2 * m) / state.rows;
    var gap = 2;

    for (var i = 0; i < state.cells.length; i++) {
      var cell = state.cells[i];
      cell.brightness = lerp(cell.brightness, cell.target, 0.01);
      if (Math.abs(cell.brightness - cell.target) < 0.02) {
        cell.target = Math.random();
      }

      var c = i % state.cols;
      var r = Math.floor(i / state.cols);
      var x = m + c * cellW + gap / 2;
      var y = m + r * cellH + gap / 2;

      var b = cell.brightness;
      var color = b > 0.85 ? pal.acc : (b > 0.5 ? pal.fg : pal.dim);
      var alpha = 0.08 + b * 0.3;

      ctx.fillStyle = rgba(color, alpha);
      ctx.fillRect(x, y, cellW - gap, cellH - gap);
    }
  }

  /* ══════════════════════════════════════════
     TYPE 16: attendance — register grid
     ══════════════════════════════════════════ */
  function attendanceInit(dims, pal, rng) {
    var cols = 7, rows = 5;
    var cells = [];
    for (var i = 0; i < cols * rows; i++) {
      cells.push({ checked: false, fillProgress: 0 });
    }
    var order = [];
    for (var j = 0; j < cells.length; j++) order.push(j);
    for (var k = order.length - 1; k > 0; k--) {
      var idx = Math.floor(rng() * (k + 1));
      var tmp = order[k]; order[k] = order[idx]; order[idx] = tmp;
    }
    return { cells: cells, cols: cols, rows: rows, order: order, currentIdx: 0, timer: 0 };
  }

  function attendanceDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = Math.min(w, h) * 0.1;
    var cellW = (w - 2 * m) / state.cols;
    var cellH = (h - 2 * m) / state.rows;
    var gap = 3;

    state.timer += 0.008;
    if (state.timer > 1) {
      state.timer = 0;
      if (state.currentIdx < state.order.length) {
        state.cells[state.order[state.currentIdx]].checked = true;
        state.currentIdx++;
      } else {
        for (var r = 0; r < state.cells.length; r++) {
          state.cells[r].checked = false;
          state.cells[r].fillProgress = 0;
        }
        state.currentIdx = 0;
      }
    }

    for (var i = 0; i < state.cells.length; i++) {
      var cell = state.cells[i];
      var c = i % state.cols;
      var row = Math.floor(i / state.cols);
      var x = m + c * cellW + gap / 2;
      var y = m + row * cellH + gap / 2;
      var sw = cellW - gap;
      var sh = cellH - gap;

      ctx.strokeStyle = rgba(pal.dim, 0.2);
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x, y, sw, sh);

      if (cell.checked) {
        cell.fillProgress = Math.min(1, cell.fillProgress + 0.03);
        ctx.fillStyle = rgba(pal.fg, 0.15 * cell.fillProgress);
        ctx.fillRect(x, y, sw, sh);

        if (cell.fillProgress > 0.5) {
          var ca = (cell.fillProgress - 0.5) * 2;
          ctx.beginPath();
          ctx.moveTo(x + sw * 0.25, y + sh * 0.5);
          ctx.lineTo(x + sw * 0.45, y + sh * 0.7);
          ctx.lineTo(x + sw * 0.75, y + sh * 0.3);
          ctx.strokeStyle = rgba(pal.fg, 0.4 * ca);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }
  }

  /* ══════════════════════════════════════════
     TYPE 17: otherprojects — constellation
     ══════════════════════════════════════════ */
  function otherprojectsInit(dims, pal, rng) {
    var stars = [];
    for (var i = 0; i < 30; i++) {
      stars.push({
        x: rng(), y: rng(),
        size: 1 + rng() * 2.5,
        twinklePhase: rng() * Math.PI * 2,
        twinkleSpeed: 0.005 + rng() * 0.01,
      });
    }
    return { stars: stars };
  }

  function otherprojectsDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = w * 0.05;
    var iw = w - 2 * m, ih = h - 2 * m;

    var connDist = 0.25;
    for (var i = 0; i < state.stars.length; i++) {
      for (var j = i + 1; j < state.stars.length; j++) {
        var a = state.stars[i], b = state.stars[j];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < connDist) {
          ctx.beginPath();
          ctx.moveTo(m + a.x * iw, m + a.y * ih);
          ctx.lineTo(m + b.x * iw, m + b.y * ih);
          ctx.strokeStyle = rgba(pal.dim, 0.1 * (1 - d / connDist));
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    for (var k = 0; k < state.stars.length; k++) {
      var s = state.stars[k];
      s.twinklePhase += s.twinkleSpeed;
      var twinkle = (Math.sin(s.twinklePhase) + 1) / 2;
      ctx.beginPath();
      ctx.arc(m + s.x * iw, m + s.y * ih, s.size, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.fg, 0.2 + twinkle * 0.4);
      ctx.fill();
    }
  }

  /* ══════════════════════════════════════════
     TYPE 18: moneywer — sorting bars to buckets
     ══════════════════════════════════════════ */
  function moneywerInit(dims, pal, rng) {
    var buckets = 4;
    var bars = [];
    for (var i = 0; i < 6; i++) {
      bars.push({
        x: rng(),
        y: -rng() * 0.3,
        height: 0.05 + rng() * 0.1,
        bucket: Math.floor(rng() * buckets),
        falling: true,
        settled: false,
      });
    }
    return { bars: bars, buckets: buckets, spawnTimer: 0 };
  }

  function moneywerDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = w * 0.06;
    var iw = w - 2 * m;
    var bucketY = h * 0.78;
    var bucketW = iw / state.buckets;

    // Bucket outlines
    for (var bi = 0; bi < state.buckets; bi++) {
      ctx.strokeStyle = rgba(pal.dim, 0.2);
      ctx.lineWidth = 0.8;
      ctx.strokeRect(m + bi * bucketW + 4, bucketY, bucketW - 8, h * 0.18);
    }

    // Bars
    for (var i = 0; i < state.bars.length; i++) {
      var bar = state.bars[i];
      var targetX = (bar.bucket + 0.5) / state.buckets;

      if (bar.falling) {
        bar.y += 0.003;
        bar.x = lerp(bar.x, targetX, 0.015);
        if (bar.y > 0.78) {
          bar.y = 0.78;
          bar.falling = false;
          bar.settled = true;
        }
      }

      var px = m + bar.x * iw;
      var py = bar.y * h;
      ctx.fillStyle = rgba(bar.settled ? pal.fg : pal.dim, bar.settled ? 0.3 : 0.4);
      ctx.fillRect(px - 4, py, 8, bar.height * h);
    }

    // Reset when all settled
    state.spawnTimer += 0.005;
    if (state.spawnTimer > 1) {
      state.spawnTimer = 0;
      var allSettled = true;
      for (var j = 0; j < state.bars.length; j++) {
        if (!state.bars[j].settled) { allSettled = false; break; }
      }
      if (allSettled) {
        state.bars = [];
        for (var k = 0; k < 6; k++) {
          state.bars.push({
            x: Math.random(),
            y: -Math.random() * 0.3,
            height: 0.05 + Math.random() * 0.1,
            bucket: Math.floor(Math.random() * state.buckets),
            falling: true,
            settled: false,
          });
        }
      }
    }
  }

  /* ══════════════════════════════════════════
     TYPE 19: homesystems — network topology
     ══════════════════════════════════════════ */
  function homesystemsInit() {
    var nodes = [
      { x: 0.5, y: 0.2 },
      { x: 0.2, y: 0.5 },
      { x: 0.8, y: 0.5 },
      { x: 0.35, y: 0.8 },
      { x: 0.65, y: 0.8 },
    ];
    var edges = [[0,1],[0,2],[1,3],[2,4],[1,2],[3,4]];
    return { nodes: nodes, edges: edges, packets: [], lastSpawn: 0 };
  }

  function homesystemsDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var m = Math.min(w, h) * 0.1;
    var iw = w - 2 * m, ih = h - 2 * m;

    // Spawn packets
    if (ts - state.lastSpawn > 800) {
      state.lastSpawn = ts;
      var edge = state.edges[Math.floor(Math.random() * state.edges.length)];
      var dir = Math.random() > 0.5 ? 1 : 0;
      state.packets.push({ from: edge[dir], to: edge[1 - dir], t: 0 });
    }

    // Edges
    for (var ei = 0; ei < state.edges.length; ei++) {
      var e = state.edges[ei];
      var a = state.nodes[e[0]], b = state.nodes[e[1]];
      ctx.beginPath();
      ctx.moveTo(m + a.x * iw, m + a.y * ih);
      ctx.lineTo(m + b.x * iw, m + b.y * ih);
      ctx.strokeStyle = rgba(pal.dim, 0.2);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Nodes
    for (var ni = 0; ni < state.nodes.length; ni++) {
      var n = state.nodes[ni];
      ctx.beginPath();
      ctx.arc(m + n.x * iw, m + n.y * ih, 5, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.dim, 0.3);
      ctx.fill();
      ctx.strokeStyle = rgba(pal.fg, 0.3);
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Packets
    var live = [];
    for (var pi = 0; pi < state.packets.length; pi++) {
      var p = state.packets[pi];
      p.t += 0.012;
      if (p.t > 1) continue;
      live.push(p);
      var fa = state.nodes[p.from], fb = state.nodes[p.to];
      var px = lerp(fa.x, fb.x, p.t);
      var py = lerp(fa.y, fb.y, p.t);
      ctx.beginPath();
      ctx.arc(m + px * iw, m + py * ih, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.acc, 0.6 * (1 - p.t * 0.5));
      ctx.fill();
    }
    state.packets = live;
    if (state.packets.length > 15) state.packets = state.packets.slice(-15);
  }

  /* ══════════════════════════════════════════
     BACKGROUND — sparse plexus
     ══════════════════════════════════════════ */
  function bgInit(dims, pal, rng) {
    var count = Math.floor(Math.min(dims.w, dims.h) * 0.04);
    count = Math.max(20, Math.min(count, 60));
    var dots = [];
    for (var i = 0; i < count; i++) {
      dots.push({
        x: rng() * dims.w,
        y: rng() * dims.h,
        vx: (rng() - 0.5) * 0.15,
        vy: (rng() - 0.5) * 0.15,
      });
    }
    return {
      dots: dots,
      onResize: function (d) {
        for (var i = 0; i < dots.length; i++) {
          if (dots[i].x > d.w) dots[i].x = rng() * d.w;
          if (dots[i].y > d.h) dots[i].y = rng() * d.h;
        }
      },
    };
  }

  function bgDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var dots = state.dots;
    var connDist = Math.min(w, h) * 0.15;

    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      d.x += d.vx;
      d.y += d.vy;
      if (d.x < 0 || d.x > w) d.vx *= -1;
      if (d.y < 0 || d.y > h) d.vy *= -1;
      d.x = Math.max(0, Math.min(w, d.x));
      d.y = Math.max(0, Math.min(h, d.y));
    }

    // Connection lines
    for (var i2 = 0; i2 < dots.length; i2++) {
      for (var j = i2 + 1; j < dots.length; j++) {
        var dx = dots[i2].x - dots[j].x;
        var dy = dots[i2].y - dots[j].y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < connDist) {
          var alpha = (1 - dist / connDist) * 0.07;
          ctx.beginPath();
          ctx.moveTo(dots[i2].x, dots[i2].y);
          ctx.lineTo(dots[j].x, dots[j].y);
          ctx.strokeStyle = rgba(pal.dim, alpha);
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    // Dots
    for (var k = 0; k < dots.length; k++) {
      ctx.beginPath();
      ctx.arc(dots[k].x, dots[k].y, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.dim, 0.1);
      ctx.fill();
    }
  }

  /* ══════════════════════════════════════════
     TYPE 20: ripple — news dots ripple out, top 10 rise into a ranked list
     ══════════════════════════════════════════ */
  function rippleInit(dims, pal, rng) {
    var items = [];
    for (var i = 0; i < 26; i++) items.push({ x: 0.06 + rng() * 0.5, y: 0.1 + rng() * 0.8, score: rng(), born: rng() * 4000 });
    return { items: items, t0: null };
  }
  function rippleDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    if (state.t0 === null) state.t0 = ts;
    var cyc = ((ts - state.t0) % 7000) / 7000;           // 7s cycle
    var ranked = state.items.slice().sort(function (a, b) { return b.score - a.score; });
    var top = ranked.slice(0, 10);
    var listX = w * 0.68, rowH = h * 0.072, listY = h * 0.14;
    // list frame
    ctx.strokeStyle = rgba(pal.dim, 0.25); ctx.lineWidth = 1;
    ctx.strokeRect(listX - 8, listY - 10, w * 0.28, rowH * 10 + 14);
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i], rank = top.indexOf(it);
      var px = it.x * w, py = it.y * h;
      // ripples
      var ph = ((ts + it.born) % 2400) / 2400;
      ctx.strokeStyle = rgba(rank >= 0 ? pal.acc : pal.dim, (1 - ph) * (rank >= 0 ? 0.5 : 0.22));
      ctx.beginPath(); ctx.arc(px, py, 2 + ph * Math.min(w, h) * 0.09, 0, Math.PI * 2); ctx.stroke();
      if (rank >= 0) {
        var k = Math.max(0, Math.min(1, (cyc - 0.25 - rank * 0.035) / 0.25));
        k = k * k * (3 - 2 * k);
        var tx = listX + 4, ty = listY + rank * rowH + rowH * 0.45;
        var cx = lerp(px, tx, k), cy = lerp(py, ty, k);
        ctx.fillStyle = rgba(pal.acc, 0.9); ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2); ctx.fill();
        if (k > 0.98) {
          ctx.fillStyle = rgba(pal.fg, 0.5);
          ctx.fillRect(tx + 9, ty - 1.5, (w * 0.2) * (0.4 + it.score * 0.6), 3);
        }
      } else {
        ctx.fillStyle = rgba(pal.dim, 0.55); ctx.beginPath(); ctx.arc(px, py, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (cyc > 0.97) for (var j = 0; j < state.items.length; j++) state.items[j].score = Math.random();
  }

  /* ══════════════════════════════════════════
     TYPE 21: scrivener — one short line unfolds into a written page
     ══════════════════════════════════════════ */
  function scrivenerInit(dims, pal, rng) {
    var lines = [];
    for (var i = 0; i < 14; i++) lines.push(0.55 + rng() * 0.45);
    return { lines: lines, t0: null };
  }
  function scrivenerDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    if (state.t0 === null) state.t0 = ts;
    var t = ((ts - state.t0) % 9000) / 9000;
    var m = w * 0.08;
    // the short post (left card)
    var cw = w * 0.26, ch = h * 0.22, cx = m, cy = h * 0.39;
    ctx.strokeStyle = rgba(pal.dim, 0.45); ctx.lineWidth = 1; ctx.strokeRect(cx, cy, cw, ch);
    ctx.fillStyle = rgba(pal.fg, 0.55);
    for (var a = 0; a < 3; a++) ctx.fillRect(cx + 8, cy + 10 + a * ch * 0.25, (cw - 16) * (a === 2 ? 0.55 : 1), 2.5);
    // page (right)
    var px = w * 0.46, py = h * 0.1, pw = w * 0.46, ph = h * 0.8;
    ctx.strokeStyle = rgba(pal.dim, 0.35); ctx.strokeRect(px, py, pw, ph);
    // flow connector
    ctx.strokeStyle = rgba(pal.acc, 0.6); ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(cx + cw, cy + ch / 2); ctx.lineTo(px, cy + ch / 2); ctx.stroke(); ctx.setLineDash([]);
    var flow = (ts / 900) % 1;
    ctx.fillStyle = pal.acc; ctx.beginPath(); ctx.arc(lerp(cx + cw, px, flow), cy + ch / 2, 2.5, 0, Math.PI * 2); ctx.fill();
    // typed lines
    var total = state.lines.length, prog = Math.min(1, t / 0.8) * total;
    var lh = (ph - 24) / total;
    for (var i = 0; i < total; i++) {
      var f = Math.max(0, Math.min(1, prog - i));
      if (f <= 0) break;
      var para = (i === 4 || i === 9);
      var lw = (pw - 24) * state.lines[i] * f * (para ? 0.45 : 1);
      ctx.fillStyle = rgba(pal.fg, 0.42); ctx.fillRect(px + 12, py + 14 + i * lh, lw, 2.5);
      if (f < 1) { ctx.fillStyle = pal.acc; ctx.fillRect(px + 12 + lw + 2, py + 10 + i * lh, 2, 10); }
    }
    // anti-slop sweep: a scan line strikes out a word
    if (t > 0.82) {
      var sy = py + 14 + ((t - 0.82) / 0.18) * (ph - 28);
      ctx.strokeStyle = rgba(pal.acc, 0.5); ctx.beginPath(); ctx.moveTo(px + 4, sy); ctx.lineTo(px + pw - 4, sy); ctx.stroke();
    }
  }

  /* ══════════════════════════════════════════
     TYPE 22: herald — a vault of notes, queries in, answers out, OS switch
     ══════════════════════════════════════════ */
  function heraldInit(dims, pal, rng) {
    var notes = [];
    for (var i = 0; i < 18; i++) notes.push({ a: rng() * Math.PI * 2, r: 0.18 + rng() * 0.16, s: (rng() - 0.5) * 0.0004 });
    return { notes: notes, q: [], last: 0, os: 0, osT: 0 };
  }
  function heraldDraw(dims, pal, state, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h;
    ctx.clearRect(0, 0, w, h);
    var cx = w * 0.42, cy = h * 0.5, R = Math.min(w, h);
    // vault ring of notes
    ctx.strokeStyle = rgba(pal.dim, 0.2); ctx.beginPath(); ctx.arc(cx, cy, R * 0.36, 0, Math.PI * 2); ctx.stroke();
    for (var i = 0; i < state.notes.length; i++) {
      var n = state.notes[i]; n.a += n.s * 16;
      var nx = cx + Math.cos(n.a) * n.r * R, ny = cy + Math.sin(n.a) * n.r * R;
      ctx.strokeStyle = rgba(pal.fg, 0.35); ctx.strokeRect(nx - 4, ny - 5, 8, 10);
      n.x = nx; n.y = ny;
    }
    // core
    ctx.fillStyle = pal.acc; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
    // queries: come in from the left, touch a note, go back out
    if (ts - state.last > 1100) { state.last = ts; state.q.push({ t: 0, n: Math.floor(Math.random() * state.notes.length) }); }
    for (var q = state.q.length - 1; q >= 0; q--) {
      var Q = state.q[q]; Q.t += 0.012;
      var note = state.notes[Q.n], sx = 0, sy = h * 0.5;
      var x, y;
      if (Q.t < 0.5) { var k = Q.t / 0.5; x = lerp(sx, cx, k); y = lerp(sy, cy, k); }
      else if (Q.t < 0.75) { var k2 = (Q.t - 0.5) / 0.25; x = lerp(cx, note.x, k2); y = lerp(cy, note.y, k2);
        ctx.strokeStyle = rgba(pal.acc, 0.4); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(note.x, note.y); ctx.stroke(); }
      else { var k3 = (Q.t - 0.75) / 0.25; x = lerp(note.x, sx, k3); y = lerp(note.y, sy, k3); }
      ctx.fillStyle = Q.t < 0.5 ? rgba(pal.dim, 0.8) : pal.acc;
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      if (Q.t >= 1) state.q.splice(q, 1);
    }
    // OS switch: two screens, the lit one flips every few seconds
    if (ts - state.osT > 4200) { state.osT = ts; state.os = 1 - state.os; }
    var bx = w * 0.8, bw = w * 0.13, bh = h * 0.16;
    for (var s = 0; s < 2; s++) {
      var by = h * (0.3 + s * 0.24);
      var on = s === state.os;
      ctx.strokeStyle = rgba(on ? pal.acc : pal.dim, on ? 0.9 : 0.3); ctx.strokeRect(bx, by, bw, bh);
      if (on) { ctx.fillStyle = rgba(pal.acc, 0.12); ctx.fillRect(bx, by, bw, bh); }
      ctx.fillStyle = rgba(pal.fg, on ? 0.6 : 0.2); ctx.fillRect(bx + 6, by + bh - 7, bw * (s ? 0.35 : 0.55), 2);
    }
    ctx.strokeStyle = rgba(pal.dim, 0.3); ctx.setLineDash([2, 4]);
    ctx.beginPath(); ctx.moveTo(cx + R * 0.36, cy); ctx.lineTo(bx, h * (0.38 + state.os * 0.24)); ctx.stroke(); ctx.setLineDash([]);
  }


  /* ══════════════════════════════════════════
     FIDGET: pinfield — a pin-screen that ripples (2D wave sim); drag, drop, rain, modes
     ══════════════════════════════════════════ */
  function pinfieldInit(dims, pal, rng) {
    var st = { S: 14, mode: 0, rain: false, mx: -1, my: -1, down: false, lx: -1, ly: -1, e: 0, rng: rng };
    var cv = dims.ctx.canvas, panel = cv.closest('.fidget-panel');
    cv.style.touchAction = 'none';
    st.grid = function (d) {
      st.cols = Math.max(4, Math.floor(d.w / st.S) + 1); st.rows = Math.max(4, Math.floor(d.h / st.S) + 1);
      var n = st.cols * st.rows; st.a = new Float32Array(n); st.b = new Float32Array(n);
    };
    st.grid(dims);
    st.poke = function (x, y, amt, rad) {
      var cx = Math.round(x / st.S), cy = Math.round(y / st.S), R = rad || 2;
      for (var j = -R; j <= R; j++) for (var i = -R; i <= R; i++) {
        var gx = cx + i, gy = cy + j; if (gx < 1 || gy < 1 || gx >= st.cols - 1 || gy >= st.rows - 1) continue;
        var f = 1 - Math.hypot(i, j) / (R + 1); if (f > 0) st.a[gy * st.cols + gx] += amt * f;
      }
    };
    function pos(e) { var r = cv.getBoundingClientRect(); st.mx = e.clientX - r.left; st.my = e.clientY - r.top; }
    cv.addEventListener('pointermove', function (e) { pos(e);
      if (st.lx >= 0) { var sp = Math.min(30, Math.hypot(st.mx - st.lx, st.my - st.ly)); st.poke(st.mx, st.my, (st.down ? 0.22 : 0.07) * sp, st.down ? 2 : 1); }
      st.lx = st.mx; st.ly = st.my; });
    cv.addEventListener('pointerleave', function () { st.lx = st.ly = -1; st.down = false; });
    cv.addEventListener('pointerdown', function (e) { pos(e); st.down = true; st.poke(st.mx, st.my, 9, 3); });
    window.addEventListener('pointerup', function () { st.down = false; });
    var MODES = ['dots', 'dashes', 'bars'];
    if (panel) panel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pf]'); if (!b) return; var k = b.getAttribute('data-pf');
      if (k === 'rain') { st.rain = !st.rain; b.classList.toggle('on', st.rain); }
      else if (k === 'mode') { st.mode = (st.mode + 1) % 3; b.textContent = 'mode: ' + MODES[st.mode]; }
      else if (k === 'calm') { st.a.fill(0); st.b.fill(0); }
    });
    st.stat = panel ? panel.querySelector('.pf-stat') : null;
    st.onResize = function (d) { st.grid(d); };
    // a couple of opening drops so it is alive on load
    st.poke(dims.w * 0.3, dims.h * 0.4, 8, 3); st.poke(dims.w * 0.72, dims.h * 0.62, 6, 2);
    return st;
  }
  function pinfieldDraw(dims, pal, st, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h, C = st.cols, Rw = st.rows, a = st.a, b = st.b, S = st.S;
    if (st.rain && st.rng() < 0.12) st.poke(st.rng() * w, st.rng() * h, 3 + st.rng() * 5, 1 + (st.rng() * 2 | 0));
    // wave step: b = (neighbours/2 - b) * damping, then swap
    var E = 0;
    for (var y = 1; y < Rw - 1; y++) for (var x = 1; x < C - 1; x++) {
      var i = y * C + x;
      var v = ((a[i - 1] + a[i + 1] + a[i - C] + a[i + C]) * 0.5 - b[i]) * 0.982;
      b[i] = v; E += v < 0 ? -v : v;
    }
    st.a = b; st.b = a; a = st.a;
    ctx.clearRect(0, 0, w, h);
    var ox = (w - (C - 1) * S) / 2, oy = (h - (Rw - 1) * S) / 2;
    for (var yy = 0; yy < Rw; yy++) for (var xx = 0; xx < C; xx++) {
      var k = yy * C + xx, z = a[k], az = Math.min(1, Math.abs(z) / 6);
      var px = ox + xx * S, py = oy + yy * S;
      if (st.mode === 0) {
        ctx.fillStyle = rgba(az > 0.35 ? pal.acc : pal.fg, 0.22 + az * 0.78);
        var r = 0.9 + az * 4.2; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.2832); ctx.fill();
      } else if (st.mode === 1) {
        var gx = (xx > 0 && xx < C - 1) ? a[k + 1] - a[k - 1] : 0, gy = (yy > 0 && yy < Rw - 1) ? a[k + C] - a[k - C] : 0;
        var ang = Math.atan2(gy, gx), L = 2 + az * 7;
        ctx.strokeStyle = rgba(az > 0.35 ? pal.acc : pal.fg, 0.3 + az * 0.7); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px - Math.cos(ang) * L, py - Math.sin(ang) * L); ctx.lineTo(px + Math.cos(ang) * L, py + Math.sin(ang) * L); ctx.stroke();
      } else {
        var hgt = Math.max(1, Math.min(S - 2, Math.abs(z) * 2.2));
        ctx.fillStyle = rgba(z > 0 ? pal.fg : pal.acc, 0.25 + az * 0.75);
        ctx.fillRect(px - 2, py - hgt / 2, 4, hgt);
      }
    }
    st.f = (st.f || 0) + 1;
    if (st.stat && st.f % 12 === 0) { var lvl = E / (C * Rw); st.stat.textContent = lvl < 0.02 ? 'idle' : 'energy ' + Math.min(99, Math.round(lvl * 40)) + '%'; }
  }

  /* ══════════════════════════════════════════
     FIDGET: plexus — drifting nodes, pointer is a probe, click to scatter
     ══════════════════════════════════════════ */
  function plexusInit(dims, pal, rng) {
    var N = 70, nodes = [];
    for (var i = 0; i < N; i++) nodes.push({ x: rng() * dims.w, y: rng() * dims.h, vx: (rng() - 0.5) * 0.4, vy: (rng() - 0.5) * 0.4 });
    var st = { nodes: nodes, mx: -1e4, my: -1e4, down: false, pulse: null };
    var cv = dims.ctx.canvas;
    cv.style.touchAction = 'none';
    function pos(e) { var r = cv.getBoundingClientRect(); st.mx = e.clientX - r.left; st.my = e.clientY - r.top; }
    cv.addEventListener('pointermove', pos);
    cv.addEventListener('pointerleave', function () { st.mx = st.my = -1e4; st.down = false; });
    cv.addEventListener('pointerdown', function (e) { pos(e); st.down = true; st.pulse = { x: st.mx, y: st.my, r: 0 };
      for (var i = 0; i < st.nodes.length; i++) { var n = st.nodes[i], dx = n.x - st.mx, dy = n.y - st.my, d = Math.hypot(dx, dy) || 1;
        var f = Math.max(0, 1 - d / 220) * 7; n.vx += dx / d * f; n.vy += dy / d * f; } });
    window.addEventListener('pointerup', function () { st.down = false; });
    st.onResize = function (d) { for (var i = 0; i < st.nodes.length; i++) { st.nodes[i].x = Math.min(st.nodes[i].x, d.w); st.nodes[i].y = Math.min(st.nodes[i].y, d.h); } };
    return st;
  }
  function plexusDraw(dims, pal, st, ts) {
    var ctx = dims.ctx, w = dims.w, h = dims.h, nodes = st.nodes;
    ctx.clearRect(0, 0, w, h);
    var LINK = Math.min(w, h) * 0.22, PROBE = 130;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var dx = st.mx - n.x, dy = st.my - n.y, d = Math.hypot(dx, dy);
      if (d < PROBE && d > 1) { var f = st.down ? 0.06 : -0.025; n.vx += dx / d * f * (1 - d / PROBE) * 6; n.vy += dy / d * f * (1 - d / PROBE) * 6; }
      n.vx *= 0.975; n.vy *= 0.975;
      var sp = Math.hypot(n.vx, n.vy); if (sp < 0.15) { n.vx += (Math.random() - 0.5) * 0.05; n.vy += (Math.random() - 0.5) * 0.05; }
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > w) { n.vx *= -1; n.x = Math.max(0, Math.min(w, n.x)); }
      if (n.y < 0 || n.y > h) { n.vy *= -1; n.y = Math.max(0, Math.min(h, n.y)); }
    }
    ctx.lineWidth = 1;
    for (var a = 0; a < nodes.length; a++) for (var b = a + 1; b < nodes.length; b++) {
      var A = nodes[a], B = nodes[b], dd = Math.hypot(A.x - B.x, A.y - B.y);
      if (dd < LINK) { ctx.strokeStyle = rgba(pal.fg, (1 - dd / LINK) * 0.32); ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); }
    }
    for (var k = 0; k < nodes.length; k++) {
      var N = nodes[k], pd = Math.hypot(st.mx - N.x, st.my - N.y), near = pd < PROBE;
      if (near) { ctx.strokeStyle = rgba(pal.acc, (1 - pd / PROBE) * 0.8); ctx.beginPath(); ctx.moveTo(st.mx, st.my); ctx.lineTo(N.x, N.y); ctx.stroke(); }
      ctx.fillStyle = near ? pal.acc : rgba(pal.fg, 0.7);
      ctx.beginPath(); ctx.arc(N.x, N.y, near ? 2.6 : 1.8, 0, Math.PI * 2); ctx.fill();
    }
    if (st.pulse) { st.pulse.r += 6; ctx.strokeStyle = rgba(pal.acc, Math.max(0, 1 - st.pulse.r / 240));
      ctx.beginPath(); ctx.arc(st.pulse.x, st.pulse.y, st.pulse.r, 0, Math.PI * 2); ctx.stroke(); if (st.pulse.r > 240) st.pulse = null; }
    if (st.mx > -1e3) { ctx.strokeStyle = rgba(pal.acc, 0.35); ctx.beginPath(); ctx.arc(st.mx, st.my, PROBE, 0, Math.PI * 2); ctx.stroke(); }
  }

  /* ══════════════════════════════════════════
     TYPE REGISTRY
     ══════════════════════════════════════════ */
  var types = {
    thali:            { init: thaliInit,            draw: thaliDraw },
    marketplace:      { init: marketplaceInit,      draw: marketplaceDraw },
    sportscapture:    { init: sportscaptureInit,    draw: sportscaptureDraw },
    launchmonitor:    { init: launchmonitorInit,     draw: launchmonitorDraw },
    tournamentdata:   { init: tournamentdataInit,    draw: tournamentdataDraw },
    networkautomator: { init: networkautomatorInit,  draw: networkautomatorDraw },
    scrapingfleet:    { init: scrapingfleetInit,     draw: scrapingfleetDraw },
    podengine:        { init: podengineInit,         draw: podengineDraw },
    brandcontent:     { init: brandcontentInit,      draw: brandcontentDraw },
    callminutes:      { init: callminutesInit,       draw: callminutesDraw },
    deeplistening:    { init: deeplisteningInit,     draw: deeplisteningDraw },
    cipbot:           { init: cipbotInit,            draw: cipbotDraw },
    trajectusivr:     { init: trajectusivrInit,      draw: trajectusivrDraw },
    coglide:          { init: coglideInit,           draw: coglideDraw },
    emotyx:           { init: emotyxInit,            draw: emotyxDraw },
    attendance:       { init: attendanceInit,        draw: attendanceDraw },
    otherprojects:    { init: otherprojectsInit,     draw: otherprojectsDraw },
    moneywer:         { init: moneywerInit,          draw: moneywerDraw },
    homesystems:      { init: homesystemsInit,       draw: homesystemsDraw },
    ripple:           { init: rippleInit,            draw: rippleDraw },
    scrivener:        { init: scrivenerInit,         draw: scrivenerDraw },
    herald:           { init: heraldInit,            draw: heraldDraw },
    plexus:           { init: plexusInit,            draw: plexusDraw },
    pinfield:         { init: pinfieldInit,          draw: pinfieldDraw },
  };

  /* ══════════════════════════════════════════
     PUBLIC API
     ══════════════════════════════════════════ */
  window.GenArt = {
    mount: function (container, type, opts) {
      opts = opts || {};
      var t = types[type];
      if (!t) {
        console.warn('[GenArt] Unknown type: ' + type);
        return null;
      }
      var seed = opts.seed != null ? opts.seed : 42;
      var rng = prng(seed);
      var pal = livePalette(container);
      var canvas = createCanvas(container, false);
      return runAnimation(canvas, false, t.init, t.draw, pal, rng);
    },

    background: function (container) {
      var rng = prng(7);
      var pal = livePalette(container);
      var canvas = createCanvas(container, true);
      return runAnimation(canvas, true, bgInit, bgDraw, pal, rng);
    },

    types: Object.keys(types),
  };
})();
