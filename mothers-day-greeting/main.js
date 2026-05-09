(function () {
  "use strict";

  const canvas = document.getElementById("flow-canvas");
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let particles = [];
  let flowLines = [];
  let shootingStars = [];
  let animationId = null;

  const COLORS = [
    "rgba(255, 107, 157, ",
    "rgba(255, 213, 111, ",
    "rgba(179, 102, 255, ",
    "rgba(255, 255, 255, ",
  ];

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
    initFlowLines();
    shootingStars = [];
  }

  function initParticles() {
    const w = width;
    const h = height;
    const count = Math.min(200, Math.floor((w * h) / 9000));
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2.4 + 0.35,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.42 - 0.18,
        alpha: Math.random() * 0.5 + 0.22,
        hue: Math.floor(Math.random() * 4),
        pulse: Math.random() * Math.PI * 2,
      });
    }
  }

  function initFlowLines() {
    const w = width;
    const h = height;
    flowLines = [];
    const segments = 11;
    for (let s = 0; s < segments; s++) {
      const pts = [];
      const baseY = (h / segments) * s + Math.random() * 50;
      for (let i = 0; i < 14; i++) {
        pts.push({
          x: (w / 13) * i + Math.sin(i * 0.75 + s) * 36,
          y: baseY + Math.cos(i * 0.48 + s * 2) * 28,
        });
      }
      flowLines.push({
        pts,
        phase: Math.random() * Math.PI * 2,
        speed: 0.007 + Math.random() * 0.014,
        opacity: 0.07 + Math.random() * 0.07,
      });
    }
  }

  function maybeSpawnStar(time) {
    if (Math.random() > 0.012) return;
    shootingStars.push({
      x: Math.random() * width,
      y: -20,
      len: 80 + Math.random() * 120,
      speed: 10 + Math.random() * 16,
      angle: Math.PI * 0.55 + Math.random() * 0.25,
      life: 1,
      w: 1.2 + Math.random() * 0.8,
    });
  }

  function drawShootingStars() {
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const s = shootingStars[i];
      const dx = Math.cos(s.angle) * s.speed;
      const dy = Math.sin(s.angle) * s.speed;
      s.x += dx;
      s.y += dy;
      s.life -= 0.008;

      const gx = s.x - Math.cos(s.angle) * s.len;
      const gy = s.y - Math.sin(s.angle) * s.len;
      const g = ctx.createLinearGradient(gx, gy, s.x, s.y);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.45, "rgba(255,213,111,0.55)");
      g.addColorStop(1, "rgba(255,107,157,0.95)");

      ctx.beginPath();
      ctx.strokeStyle = g;
      ctx.lineWidth = s.w;
      ctx.lineCap = "round";
      ctx.moveTo(gx, gy);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      if (s.life <= 0 || s.x > width + 100 || s.y > height + 100) {
        shootingStars.splice(i, 1);
      }
    }
  }

  function drawFlowLines(time) {
    const w = width;
    const h = height;
    flowLines.forEach((line, idx) => {
      ctx.beginPath();
      const shift = Math.sin(time * line.speed + line.phase) * 48;
      ctx.moveTo(line.pts[0].x + shift, line.pts[0].y);
      for (let i = 1; i < line.pts.length; i++) {
        const p = line.pts[i];
        const wave = Math.sin(time * 0.0011 + i * 0.38 + idx) * 24;
        ctx.lineTo(p.x + shift + wave, p.y + ((time * 0.018 + idx * 14) % (h * 0.35)));
      }
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "rgba(255, 107, 157, " + line.opacity + ")");
      grad.addColorStop(0.45, "rgba(179, 102, 255, " + line.opacity * 0.85 + ")");
      grad.addColorStop(1, "rgba(255, 213, 111, " + line.opacity * 0.65 + ")");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.35;
      ctx.stroke();
    });
  }

  function tick(time) {
    const w = width;
    const h = height;
    ctx.clearRect(0, 0, w, h);

    drawFlowLines(time);
    maybeSpawnStar(time);
    drawShootingStars();

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.pulse += 0.022;
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10;
      if (p.y > h + 10) p.y = -10;

      const alpha = p.alpha + Math.sin(p.pulse) * 0.14;
      const colorBase = COLORS[p.hue % COLORS.length];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + Math.sin(p.pulse) * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = colorBase + Math.max(0.12, Math.min(0.95, alpha)) + ")";
      ctx.fill();
    });

    animationId = requestAnimationFrame(tick);
  }

  window.addEventListener("resize", () => {
    cancelAnimationFrame(animationId);
    resize();
    animationId = requestAnimationFrame(tick);
  });

  resize();
  animationId = requestAnimationFrame(tick);

  /* ---------- 翻页 ---------- */
  const deck = document.getElementById("deck");
  const slides = deck ? Array.from(deck.querySelectorAll(".slide")) : [];
  const counterEl = document.getElementById("deck-counter");
  const btnPrev = document.getElementById("deck-prev");
  const btnNext = document.getElementById("deck-next");
  const dotsEl = document.getElementById("deck-dots");
  let slideIndex = 0;

  function labelForSlide(slide) {
    const lab = slide.getAttribute("aria-label");
    return lab || "";
  }

  function renderDots() {
    if (!dotsEl) return;
    dotsEl.innerHTML = "";
    slides.forEach((slide, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "deck-dot" + (i === slideIndex ? " is-active" : "");
      b.setAttribute("aria-label", "第 " + (i + 1) + " 页：" + labelForSlide(slide));
      b.setAttribute("aria-current", i === slideIndex ? "true" : "false");
      b.addEventListener("click", () => goToSlide(i));
      dotsEl.appendChild(b);
    });
  }

  function updateFinaleMode(activeSlide) {
    const isFinale = activeSlide.classList.contains("slide-finale");
    document.body.classList.toggle("deck-finale", isFinale);
    if (isFinale) {
      window.dispatchEvent(new Event("rose-finale-start"));
    } else {
      window.dispatchEvent(new Event("rose-finale-stop"));
    }
  }

  function goToSlide(nextIndex) {
    const max = slides.length - 1;
    const wasOnPhotoPage = slideIndex === 7;
    slideIndex = Math.max(0, Math.min(max, nextIndex));
    slides.forEach((s, i) => {
      s.classList.toggle("is-active", i === slideIndex);
      s.setAttribute("aria-hidden", i === slideIndex ? "false" : "true");
    });
    if (counterEl) {
      counterEl.textContent = slideIndex + 1 + " / " + slides.length;
    }
    if (btnPrev) btnPrev.disabled = slideIndex === 0;
    if (btnNext) {
      btnNext.disabled = slideIndex === max;
      const nl = btnNext.querySelector(".deck-next-label");
      if (nl) nl.textContent = slideIndex === max ? "已是最后一页" : "下一页";
      btnNext.setAttribute("aria-label", slideIndex === max ? "已是最后一页" : "下一页");
    }
    renderDots();
    updateFinaleMode(slides[slideIndex]);
    
    if (slideIndex === 7 && !wasOnPhotoPage) {
      startPhotoSlideshow();
    } else if (wasOnPhotoPage && slideIndex !== 7) {
      stopPhotoSlideshow();
    }
  }

  /* Photos Slideshow */
  const photoFrames = document.querySelectorAll(".photo-frame");
  let currentPhotoIndex = 0;
  let photoInterval = null;

  function startPhotoSlideshow() {
    if (photoFrames.length === 0) return;
    currentPhotoIndex = 0;
    showPhoto(0);
    photoInterval = setInterval(() => {
      nextPhoto();
    }, 3500);
  }

  function stopPhotoSlideshow() {
    if (photoInterval) {
      clearInterval(photoInterval);
      photoInterval = null;
    }
    photoFrames.forEach(frame => {
      frame.classList.remove("visible", "fade-out");
    });
  }

  function showPhoto(index) {
    photoFrames.forEach((frame, i) => {
      frame.classList.remove("visible", "fade-out");
      if (i < index) {
        frame.style.opacity = "0";
      }
    });
    if (index < photoFrames.length) {
      photoFrames[index].classList.add("visible");
    }
  }

  function nextPhoto() {
    const currentFrame = photoFrames[currentPhotoIndex];
    if (currentFrame) {
      currentFrame.classList.remove("visible");
      currentFrame.classList.add("fade-out");
    }
    currentPhotoIndex++;
    if (currentPhotoIndex >= photoFrames.length) {
      currentPhotoIndex = 0;
    }
    setTimeout(() => {
      if (photoFrames[currentPhotoIndex]) {
        photoFrames[currentPhotoIndex].classList.remove("fade-out");
        photoFrames[currentPhotoIndex].classList.add("visible");
      }
    }, 600);
  }

  if (slides.length && btnPrev && btnNext) {
    slides.forEach((s, i) => s.setAttribute("aria-hidden", i === 0 ? "false" : "true"));
    btnPrev.addEventListener("click", () => goToSlide(slideIndex - 1));
    btnNext.addEventListener("click", () => goToSlide(slideIndex + 1));
    document.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        goToSlide(slideIndex + 1);
      }
      if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goToSlide(slideIndex - 1);
      }
    });
    renderDots();
    goToSlide(0);
  }

  /* Burst — confetti */
  const burstBtn = document.getElementById("burst-btn");
  const confettiRoot = document.getElementById("confetti-root");

  function spawnConfetti(intensity) {
    if (!confettiRoot) return;
    const colors = ["#ff6b9d", "#ffd56f", "#b366ff", "#ffffff", "#ff8fab", "#e8b4ff", "#ff44aa", "#dda0ff"];
    const emojis = ["💖", "💗", "💕", "✨", "🌸", "💮", "⭐"];
    const waves = intensity === "big" ? 4 : 2;
    const basePerWave = intensity === "big" ? 52 : 28;

    function spawnWave() {
      const n = basePerWave + Math.floor(Math.random() * 28);
      for (let i = 0; i < n; i++) {
        const el = document.createElement("span");
        const t = Math.random();
        let extra = "";
        if (t < 0.32) extra = "confetti--ribbon";
        else if (t < 0.52) extra = "confetti--spark";
        else if (t < 0.66) extra = "confetti--ring";
        else if (t < 0.78) extra = "confetti--stream";
        else extra = "confetti--emoji";

        el.className = "confetti-piece " + extra;
        const c = colors[Math.floor(Math.random() * colors.length)];
        const c2 = colors[Math.floor(Math.random() * colors.length)];
        el.style.setProperty("--c", c);
        el.style.setProperty("--c2", c2);
        const drift = (Math.random() - 0.5) * 220;
        el.style.setProperty("--dx", drift + "px");
        el.style.setProperty("--dy", 88 + Math.random() * 42 + "vh");
        el.style.setProperty("--rot", 540 + Math.floor(Math.random() * 1080) + "deg");
        el.style.setProperty("--dur", (2.5 + Math.random() * 2.8).toFixed(2) + "s");
        el.style.left = 38 + Math.random() * 24 + "%";
        el.style.top = 6 + Math.random() * 18 + "%";
        el.style.animationDelay = Math.random() * 0.15 + "s";

        if (extra === "confetti--emoji") {
          el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
          el.style.fontSize = 14 + Math.floor(Math.random() * 18) + "px";
          el.style.lineHeight = "1";
          el.style.filter = "drop-shadow(0 0 12px " + c + ")";
        }
        if (extra === "confetti--stream") {
          el.style.setProperty("--dx", drift * 1.2 + "px");
          el.style.setProperty("--dy", 95 + Math.random() * 30 + "vh");
        }

        confettiRoot.appendChild(el);
        setTimeout(() => el.remove(), 7200);
      }
    }

    for (let w = 0; w < waves; w++) {
      setTimeout(spawnWave, w * 130);
    }
  }

  if (burstBtn) {
    burstBtn.addEventListener("click", () => spawnConfetti("big"));
  }

  document.querySelectorAll(".wish-card").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll(".wish-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        card.click();
      }
    });
  });

  /* Hero glow parallax — only when slide 0 active */
  const heroGlow = document.querySelector(".hero .hero-glow:not(.hero-glow-2)");
  const heroGlow2 = document.querySelector(".hero .hero-glow-2");
  if (window.matchMedia("(min-width: 900px)").matches) {
    document.addEventListener(
      "mousemove",
      (e) => {
        if (slideIndex !== 0) return;
        const x = (e.clientX / window.innerWidth - 0.5) * 50;
        const y = (e.clientY / window.innerHeight - 0.5) * 50;
        if (heroGlow) heroGlow.style.transform = `translate(${x}px, ${y}px)`;
        if (heroGlow2) heroGlow2.style.transform = `translate(${x * -0.6}px, ${y * -0.5}px)`;
      },
      { passive: true }
    );
  }

  const bgMusic = document.getElementById("bg-music");
  const musicBtn = document.getElementById("music-btn");
  const musicIcon = document.getElementById("music-icon");
  let isMusicPlaying = false;
  let musicStarted = false;

  function startMusic() {
    if (musicStarted) return;
    musicStarted = true;
    bgMusic.play().catch(() => {});
    musicIcon.textContent = "🔊";
    musicBtn.classList.add("is-playing");
    isMusicPlaying = true;
  }

  document.addEventListener("click", startMusic, { once: true });
  document.addEventListener("touchstart", startMusic, { once: true });
  document.addEventListener("keydown", startMusic, { once: true });

  if (musicBtn && bgMusic) {
    musicBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (isMusicPlaying) {
        bgMusic.pause();
        musicIcon.textContent = "🔇";
        musicBtn.classList.remove("is-playing");
      } else {
        bgMusic.play().catch(() => {});
        musicIcon.textContent = "🔊";
        musicBtn.classList.add("is-playing");
      }
      isMusicPlaying = !isMusicPlaying;
    });
  }
})();
