/* ============================================================================
   Custom pointer — a small glowing dot that flows smoothly toward the real
   cursor position (eased every frame, not snapped per mousemove event, so
   motion reads as fluid rather than stepped), leaving a short wake of
   fading particles behind it. Desktop/fine-pointer only, and bails on
   prefers-reduced-motion like every other decorative layer on this site.
   ========================================================================== */
(function () {
  "use strict";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  document.documentElement.classList.add("has-custom-cursor");

  var dot = document.createElement("div");
  dot.id = "cursorDot";
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);

  var canvas = document.createElement("canvas");
  canvas.id = "cursorTrail";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");

  var W, H, DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  var mx = W / 2, my = H / 2, dx = mx, dy = my;
  var moved = false;

  // the trail is one continuous path through recent raw pointer positions —
  // not independent spawned blobs — so it reads as a smooth line, not noise
  var TRAIL_MS = 260;
  var points = [];
  var trailDirty = false;

  window.addEventListener(
    "mousemove",
    function (e) {
      mx = e.clientX;
      my = e.clientY;
      moved = true;
      var last = points[points.length - 1];
      if (!last || Math.hypot(mx - last.x, my - last.y) > 2) {
        points.push({ x: mx, y: my, t: performance.now() });
      }
    },
    { passive: true }
  );

  function color() {
    return getComputedStyle(document.documentElement).getPropertyValue("--fg").trim() || "#f0f2f0";
  }
  var fg = color();
  window.addEventListener("gp-theme-change", function () { fg = color(); });

  function frame() {
    requestAnimationFrame(frame);
    if (!moved || document.hidden) return;

    // ease the dot toward the raw pointer position every frame — this is
    // what makes the motion read as fluid rather than a series of jumps
    dx += (mx - dx) * 0.6;
    dy += (my - dy) * 0.6;
    dot.style.transform = "translate3d(" + (dx - 4) + "px," + (dy - 4) + "px,0)";

    var now = performance.now();
    while (points.length && now - points[0].t > TRAIL_MS) points.shift();

    if (!points.length) {
      if (trailDirty) { ctx.clearRect(0, 0, W, H); trailDirty = false; }
      return; // idle: nothing to repaint
    }
    trailDirty = true;
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // group segments into a few age buckets: one path + one stroke per bucket
    // instead of one per segment, and a cached colour string per bucket
    var B = 5, n = points.length;
    for (var b = 0; b < B; b++) {
      var started = false, tm = 0;
      for (var i = 1; i < n; i++) {
        var t = 1 - (now - points[i].t) / TRAIL_MS;
        if (Math.min(B - 1, Math.max(0, (t * B) | 0)) !== b) continue;
        if (!started) { ctx.beginPath(); started = true; }
        ctx.moveTo(points[i - 1].x, points[i - 1].y);
        ctx.lineTo(points[i].x, points[i].y);
        tm = t;
      }
      if (!started) continue;
      var q = (b + 0.5) / B;
      ctx.strokeStyle = bucketColor(b, q);
      ctx.lineWidth = 2.5 + q * 6;
      ctx.stroke();
    }
  }

  var bcFg = "", bc = [];
  function bucketColor(b, q) {
    if (bcFg !== fg) { bcFg = fg; bc = []; }
    return bc[b] || (bc[b] = hexToRgba(fg, q * 0.5));
  }

  function hexToRgba(hex, a) {
    var c = hex.replace("#", "");
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    var num = parseInt(c, 16);
    return "rgba(" + ((num >> 16) & 255) + "," + ((num >> 8) & 255) + "," + (num & 255) + "," + a + ")";
  }

  requestAnimationFrame(frame);
})();
