/**
 * =============================================================================
 * 粉紫炫彩玫瑰粒子动画 — HTML5 Canvas + 原生 JavaScript（无依赖）
 * -----------------------------------------------------------------------------
 * 侧视玫瑰花：多层椭圆花瓣 + 粗线段花茎 + 两片叶子；粒子在花冠/茎叶区域内
 * 及轮廓上生成，向外扩散。中心亮度抑制避免「一片死白」，保留花瓣层次。
 * 粒子类型：70% 爱心、30% 细长线条轨迹；拖尾 rgba(0,0,0,0.1)。
 * =============================================================================
 */
(function () {
  "use strict";

  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      var rr = Math.min(r, w / 2, h / 2);
      this.beginPath();
      this.moveTo(x + rr, y);
      this.arcTo(x + w, y, x + w, y + h, rr);
      this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr);
      this.arcTo(x, y, x + w, y, rr);
      this.closePath();
    };
  }

  var canvas = document.getElementById("rose-finale-canvas");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  var rafId = null;
  var isRunning = false;

  var canvasWidth = 0;
  var canvasHeight = 0;
  var dpr = 1;

  var bloomCx = 0;
  var bloomCy = 0;
  var metric = 0;

  var petalEllipses = [];
  var stem = { x1: 0, y1: 0, x2: 0, y2: 0, halfW: 0 };
  var leafEllipses = [];

  var TRAIL_ALPHA = 0.08;
  var PARTICLE_COUNT = 400;

  var PALETTE = ["#ea80b0", "#ff69b4", "#9370db"];
  var PALETTE_RGB = [
    { r: 234, g: 128, b: 176 },
    { r: 255, g: 105, b: 180 },
    { r: 147, g: 112, b: 219 },
  ];
  var HEART_RATIO = 0.7;

  var particles = [];
  var flowRibbons = [];
  var streaks = [];
  var timeMs = 0;

  var frameCount = 0;
  var updateInterval = 1;

  function pointInEllipse(px, py, ecx, ecy, rx, ry, rot) {
    var dx = px - ecx;
    var dy = py - ecy;
    var c = Math.cos(-rot);
    var s = Math.sin(-rot);
    var lx = dx * c - dy * s;
    var ly = dx * s + dy * c;
    return lx * lx / (rx * rx) + ly * ly / (ry * ry) <= 1;
  }

  function distPointToSegmentSquared(px, py, x1, y1, x2, y2) {
    var abx = x2 - x1;
    var aby = y2 - y1;
    var apx = px - x1;
    var apy = py - y1;
    var ab2 = abx * abx + aby * aby || 1;
    var t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / ab2));
    var qx = x1 + abx * t;
    var qy = y1 + aby * t;
    var dx = px - qx;
    var dy = py - qy;
    return dx * dx + dy * dy;
  }

  function pointInStem(px, py) {
    var half = stem.halfW;
    return distPointToSegmentSquared(px, py, stem.x1, stem.y1, stem.x2, stem.y2) <= half * half;
  }

  function pointInRose(px, py) {
    var i, e;
    for (i = 0; i < petalEllipses.length; i++) {
      e = petalEllipses[i];
      if (pointInEllipse(px, py, e.cx, e.cy, e.rx, e.ry, e.rot)) return true;
    }
    if (pointInStem(px, py)) return true;
    for (i = 0; i < leafEllipses.length; i++) {
      e = leafEllipses[i];
      if (pointInEllipse(px, py, e.cx, e.cy, e.rx, e.ry, e.rot)) return true;
    }
    return false;
  }

  function centerBrightnessCap(px, py) {
    var dx = px - bloomCx;
    var dy = py - bloomCy;
    var d = Math.sqrt(dx * dx + dy * dy);
    var r = metric * 0.13;
    var t = Math.min(1, d / r);
    return 0.28 + 0.72 * t * t;
  }

  function rebuildRoseGeometry() {
    var W = canvasWidth;
    var H = canvasHeight;
    metric = Math.min(W, H);

    bloomCx = W * 0.5;
    bloomCy = H * 0.34;

    var M = metric;

    var defs = [
      { ox: 0, oy: -0.065, rx: 0.078, ry: 0.118, rot: -0.22 },
      { ox: -0.072, oy: 0.02, rx: 0.062, ry: 0.095, rot: -0.95 },
      { ox: 0.072, oy: 0.02, rx: 0.062, ry: 0.095, rot: 0.95 },
      { ox: -0.045, oy: -0.095, rx: 0.055, ry: 0.088, rot: -0.5 },
      { ox: 0.045, oy: -0.095, rx: 0.055, ry: 0.088, rot: 0.5 },
      { ox: 0, oy: 0.045, rx: 0.068, ry: 0.072, rot: 0 },
      { ox: -0.095, oy: -0.04, rx: 0.048, ry: 0.078, rot: -1.05 },
      { ox: 0.095, oy: -0.04, rx: 0.048, ry: 0.078, rot: 1.05 },
      { ox: -0.025, oy: -0.125, rx: 0.045, ry: 0.068, rot: -0.35 },
      { ox: 0.025, oy: -0.125, rx: 0.045, ry: 0.068, rot: 0.35 },
    ];

    petalEllipses = defs.map(function (d) {
      return {
        cx: bloomCx + d.ox * M,
        cy: bloomCy + d.oy * M,
        rx: d.rx * M,
        ry: d.ry * M,
        rot: d.rot,
      };
    });

    stem.x1 = bloomCx + M * 0.012;
    stem.y1 = bloomCy + M * 0.07;
    stem.x2 = bloomCx + M * 0.018;
    stem.y2 = bloomCy + M * 0.42;
    stem.halfW = M * 0.018;

    leafEllipses = [
      { cx: bloomCx - M * 0.055, cy: bloomCy + M * 0.2, rx: M * 0.042, ry: M * 0.02, rot: -0.75 },
      { cx: bloomCx + M * 0.058, cy: bloomCy + M * 0.24, rx: M * 0.038, ry: M * 0.018, rot: 0.68 },
    ];
  }

  function sampleEllipseContour(ecx, ecy, rx, ry, rot) {
    var t = Math.random() * Math.PI * 2;
    var lx = rx * Math.cos(t);
    var ly = ry * Math.sin(t);
    var c = Math.cos(rot);
    var s = Math.sin(rot);
    var wx = ecx + lx * c - ly * s;
    var wy = ecy + lx * s + ly * c;
    return { x: wx, y: wy };
  }

  function sampleStemContour() {
    var u = Math.random();
    var px = stem.x1 + (stem.x2 - stem.x1) * u;
    var py = stem.y1 + (stem.y2 - stem.y1) * u;
    var nx = -(stem.y2 - stem.y1);
    var ny = stem.x2 - stem.x1;
    var nl = Math.sqrt(nx * nx + ny * ny) || 1;
    nx /= nl;
    ny /= nl;
    var side = Math.random() < 0.5 ? -1 : 1;
    var off = side * stem.halfW * (0.85 + Math.random() * 0.15);
    return { x: px + nx * off, y: py + ny * off };
  }

  function randomPointOnContour() {
    var r = Math.random();
    var e;
    if (r < 0.72) {
      e = petalEllipses[(Math.random() * petalEllipses.length) | 0];
      return sampleEllipseContour(e.cx, e.cy, e.rx, e.ry, e.rot);
    }
    if (r < 0.88) {
      return sampleStemContour();
    }
    e = leafEllipses[(Math.random() * leafEllipses.length) | 0];
    return sampleEllipseContour(e.cx, e.cy, e.rx, e.ry, e.rot);
  }

  function randomPointInFill() {
    var guard = 0;
    var px, py;
    do {
      px = Math.random() * canvasWidth;
      py = Math.random() * canvasHeight;
    } while (++guard < 80 && (!pointInRose(px, py) || Math.random() > centerBrightnessCap(px, py)));

    if (!pointInRose(px, py)) {
      return randomPointOnContour();
    }
    return { x: px, y: py };
  }

  function spawnPosition() {
    return Math.random() < 0.62 ? randomPointOnContour() : randomPointInFill();
  }

  function outwardVelocity(sx, sy) {
    var dx = sx - bloomCx;
    var dy = sy - bloomCy;
    var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    var nx = dx / d;
    var ny = dy / d;
    var tx = -ny;
    var ty = nx;
    var spd = 0.35 + Math.random() * 0.8;
    return {
      vx: nx * spd + tx * (Math.random() - 0.5) * 0.4 + (Math.random() - 0.5) * 0.06,
      vy: ny * spd + ty * (Math.random() - 0.5) * 0.4 + (Math.random() - 0.5) * 0.06,
    };
  }

  function pickColor() {
    var idx = (Math.random() * PALETTE_RGB.length) | 0;
    return PALETTE_RGB[idx];
  }

  function createParticle() {
    var pos = spawnPosition();
    var vel = outwardVelocity(pos.x, pos.y);
    var isLine = Math.random() >= HEART_RATIO;

    var rgb = pickColor();
    var base = {
      x: pos.x,
      y: pos.y,
      vx: vel.vx,
      vy: vel.vy,
      life: Math.random() * 0.25,
      lifeSpeed: 0.003 + Math.random() * 0.005,
      r: rgb.r,
      g: rgb.g,
      b: rgb.b,
      flickerPhase: Math.random() * Math.PI * 2,
    };

    if (isLine) {
      var ang = Math.atan2(vel.vy, vel.vx) + (Math.random() - 0.5) * 0.3;
      return Object.assign(base, {
        type: "line",
        lineLen: 8 + Math.random() * 20,
        lineW: 1 + Math.random() * 1.4,
        angle: ang,
      });
    }

    return Object.assign(base, {
      type: "heart",
      size: 3 + Math.random() * 4.5,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.05,
    });
  }

  function initParticles() {
    particles.length = 0;
    for (var i = 0; i < PARTICLE_COUNT; i++) {
      particles.push(createParticle());
    }
  }

  function initFlowRibbons() {
    flowRibbons.length = 0;
    for (var i = 0; i < 12; i++) {
      flowRibbons.push({
        phase: Math.random() * Math.PI * 2,
        speed: 0.008 + Math.random() * 0.012,
        amplitude: 28 + Math.random() * 70,
        centerY: Math.random() * canvasHeight,
        thickness: 1 + Math.random() * 1.8,
        hueSeed: Math.random(),
      });
    }
  }

  function initStreaks() {
    streaks.length = 0;
    var n = Math.min(32, Math.floor(canvasWidth / 35));
    for (var i = 0; i < n; i++) {
      streaks.push({
        x: Math.random() * canvasWidth - canvasWidth * 0.35,
        y: Math.random() * canvasHeight,
        length: 80 + Math.random() * 200,
        speed: 6 + Math.random() * 15,
        thickness: 1 + Math.random() * 1.8,
        alpha: 0.1 + Math.random() * 0.22,
        isPink: Math.random() > 0.4,
      });
    }
  }

  function drawFlowRibbons(now) {
    var i, ribbon, x, wave, y;
    for (i = 0; i < flowRibbons.length; i++) {
      ribbon = flowRibbons[i];
      ctx.beginPath();
      ctx.moveTo(-40, ribbon.centerY);
      for (x = 0; x <= canvasWidth + 50; x += 20) {
        wave = Math.sin(x * 0.007 + now * ribbon.speed + ribbon.phase) * ribbon.amplitude +
               Math.sin(x * 0.016 + ribbon.hueSeed * 500) * (ribbon.amplitude * 0.28);
        y = ribbon.centerY + wave;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(255, 150, 200, 0.3)";
      ctx.lineWidth = ribbon.thickness;
      ctx.globalAlpha = 0.45;
      ctx.shadowBlur = 12;
      ctx.shadowColor = "rgba(180, 100, 220, 0.4)";
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  function drawStreaks() {
    var i, s, x0;
    for (i = 0; i < streaks.length; i++) {
      s = streaks[i];
      s.x += s.speed;
      if (s.x > canvasWidth + s.length) s.x = -s.length - Math.random() * 150;
      x0 = s.x - s.length;
      ctx.fillStyle = s.isPink
        ? "rgba(255, 150, 180, " + s.alpha + ")"
        : "rgba(160, 130, 220, " + s.alpha + ")";
      ctx.globalAlpha = 0.6;
      ctx.fillRect(x0, s.y - s.thickness, s.length, s.thickness * 2);
    }
    ctx.globalAlpha = 1;
  }

  function ellipsePath(ecx, ecy, rx, ry, rot) {
    ctx.beginPath();
    if (typeof ctx.ellipse === "function") {
      ctx.ellipse(ecx, ecy, rx, ry, rot, 0, Math.PI * 2);
    } else {
      ctx.save();
      ctx.translate(ecx, ecy);
      ctx.rotate(rot);
      ctx.scale(rx, ry);
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.restore();
    }
  }

  function drawRoseOutlineGlow() {
    var i, e;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.strokeStyle = "rgba(255, 248, 252, 0.4)";
    ctx.lineWidth = 1.2;
    ctx.shadowBlur = 18;
    ctx.shadowColor = "rgba(255, 220, 235, 0.85)";
    for (i = 0; i < petalEllipses.length; i++) {
      e = petalEllipses[i];
      ellipsePath(e.cx, e.cy, e.rx, e.ry, e.rot);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(234, 128, 176, 0.25)";
    ctx.lineWidth = 2.8;
    ctx.shadowBlur = 22;
    ctx.shadowColor = "rgba(147, 112, 219, 0.55)";
    for (i = 0; i < petalEllipses.length; i++) {
      e = petalEllipses[i];
      ellipsePath(e.cx, e.cy, e.rx, e.ry, e.rot);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(stem.x1, stem.y1);
    ctx.lineTo(stem.x2, stem.y2);
    ctx.strokeStyle = "rgba(255, 245, 252, 0.45)";
    ctx.lineWidth = stem.halfW * 2;
    ctx.shadowBlur = 14;
    ctx.shadowColor = "rgba(255, 182, 210, 0.75)";
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 160, 200, 0.3)";
    ctx.lineWidth = stem.halfW * 2 + 3;
    ctx.shadowBlur = 20;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 252, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.shadowBlur = 12;
    ctx.shadowColor = "rgba(180, 255, 200, 0.3)";
    for (i = 0; i < leafEllipses.length; i++) {
      e = leafEllipses[i];
      ellipsePath(e.cx, e.cy, e.rx, e.ry, e.rot);
      ctx.stroke();
    }

    ctx.restore();
  }

  function fillHeartPath(scale) {
    ctx.beginPath();
    ctx.moveTo(0, 6 * scale);
    ctx.bezierCurveTo(-14 * scale, -10 * scale, -22 * scale, -6 * scale, -12 * scale, 4 * scale);
    ctx.bezierCurveTo(-6 * scale, 14 * scale, 0, 18 * scale, 0, 18 * scale);
    ctx.bezierCurveTo(0, 18 * scale, 6 * scale, 14 * scale, 12 * scale, 4 * scale);
    ctx.bezierCurveTo(22 * scale, -6 * scale, 14 * scale, -10 * scale, 0, 6 * scale);
    ctx.closePath();
  }

  function particleEnvelope(p, now) {
    var u = p.life;
    var inEdge = u < 0.1 ? u / 0.1 : 1;
    var outEdge = u > 0.85 ? (1 - u) / 0.15 : 1;
    var flicker = 0.7 + 0.3 * Math.sin(now * 0.006 + p.flickerPhase);
    return inEdge * outEdge * flicker;
  }

  function drawParticles(now) {
    var i, p, env, cap, a;
    var prev = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = "lighter";

    ctx.shadowBlur = 10;

    for (i = 0; i < particles.length; i++) {
      p = particles[i];
      env = particleEnvelope(p, now);
      cap = centerBrightnessCap(p.x, p.y);
      a = env * cap * 0.75;

      if (a <= 0.02) continue;

      ctx.fillStyle = "rgba(" + p.r + "," + p.g + "," + p.b + "," + a + ")";
      ctx.shadowColor = "rgba(" + p.r + "," + p.g + "," + p.b + ",0.6)";

      ctx.save();
      ctx.translate(p.x, p.y);

      if (p.type === "line") {
        ctx.rotate(p.angle);
        var hw = p.lineW * 0.5;
        var hl = p.lineLen * 0.5;
        ctx.beginPath();
        ctx.roundRect(-hl, -hw, p.lineLen, p.lineW, hw);
        ctx.fill();
      } else {
        ctx.rotate(p.rotation);
        fillHeartPath(Math.max(0.2, p.size * 0.12));
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = prev;
  }

  function updateParticles() {
    var i, p;

    for (i = 0; i < particles.length; i++) {
      p = particles[i];

      p.vx += (Math.random() - 0.5) * 0.04;
      p.vy += (Math.random() - 0.5) * 0.04;

      p.x += p.vx;
      p.y += p.vy;

      if (p.type === "heart") {
        p.rotation += p.spin;
      } else {
        var targetAng = Math.atan2(p.vy, p.vx);
        var da = targetAng - p.angle;
        if (da > Math.PI) da -= Math.PI * 2;
        if (da < -Math.PI) da += Math.PI * 2;
        p.angle += da * 0.18;
      }

      p.life += p.lifeSpeed;

      if (p.life >= 1 || p.x < -60 || p.x > canvasWidth + 60 || p.y < -60 || p.y > canvasHeight + 60) {
        particles[i] = createParticle();
      }
    }
  }

  function tick(now) {
    if (!isRunning) return;
    timeMs = now || performance.now();

    ctx.fillStyle = "rgba(0, 0, 0, " + TRAIL_ALPHA + ")";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    drawStreaks();
    drawFlowRibbons(timeMs);
    drawRoseOutlineGlow();

    if (++frameCount % updateInterval === 0) {
      updateParticles();
    }
    drawParticles(timeMs);

    rafId = requestAnimationFrame(tick);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;

    canvas.width = Math.floor(canvasWidth * dpr);
    canvas.height = Math.floor(canvasHeight * dpr);
    canvas.style.width = canvasWidth + "px";
    canvas.style.height = canvasHeight + "px";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    rebuildRoseGeometry();
    initFlowRibbons();
    initStreaks();
    if (isRunning) initParticles();
  }

  function start() {
    if (isRunning) return;
    isRunning = true;
    resize();
    initParticles();
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    isRunning = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (canvas.width > 0) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }

  window.addEventListener("rose-finale-start", start);
  window.addEventListener("rose-finale-stop", stop);

  window.addEventListener("resize", function () {
    if (isRunning) resize();
  }, { passive: true });
})();