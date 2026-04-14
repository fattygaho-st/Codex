(function () {
  class ParticleWarpIntro {
    constructor(options = {}) {
      this.container = options.container;
      this.duration = options.duration ?? null;
      this.fadeDuration = options.fadeDuration ?? 500;
      this.particleCount = options.particleCount ?? 74;
      this.speed = options.speed ?? 0.0075;
      this.backgroundAlpha = options.backgroundAlpha ?? 0.16;
      this.allowSkip = options.allowSkip ?? true;
      this.onComplete = options.onComplete ?? (() => {});
      this.onProgress = options.onProgress ?? (() => {});
      this.running = false;
      this.rafId = null;
      this.startTime = 0;
      this.lastTime = 0;

      if (!this.container) {
        throw new Error("ParticleWarpIntro requires a container");
      }

      this.canvas = document.createElement("canvas");
      this.canvas.className = options.canvasClassName || "particle-warp-canvas";
      this.ctx = this.canvas.getContext("2d");
      this.container.appendChild(this.canvas);

      this.handleResize = this.handleResize.bind(this);
      this.tick = this.tick.bind(this);
      this.handlePointerDown = this.handlePointerDown.bind(this);

      this.particles = [];
      this.backgroundStars = [];
      this.handleResize();
      this.seedParticles();

      window.addEventListener("resize", this.handleResize);
      if (this.allowSkip) {
        this.container.addEventListener("pointerdown", this.handlePointerDown);
      }
    }

    seedParticles() {
      this.particles = Array.from({ length: this.particleCount }, (_, index) => this.createParticle(index, true));
    }

    createParticle(index = 0, randomizeZ = false) {
      const angle = Math.random() * Math.PI * 2;
      const sparkle = Math.random();
      const family = index % 7;
      return {
        angle,
        baseAlpha: 0.5 + sparkle * 0.42,
        thickness:
          family <= 0
            ? 1.6 + sparkle * 1.55
            : family <= 3
              ? 1.18 + sparkle * 1.14
              : 0.72 + sparkle * 0.84,
        family,
        delay: randomizeZ
          ? family <= 3
            ? Math.random() * 2.55
            : Math.random() * 1.65
          : family <= 3
            ? 0.62 + Math.random() * 0.94
            : 0.26 + Math.random() * 0.62,
        life: 0,
        speed:
          family <= 0
            ? 0.46 + Math.random() * 0.22
            : family <= 3
              ? 0.34 + Math.random() * 0.18
              : 0.24 + Math.random() * 0.14,
        maxRadius:
          family <= 0
            ? 1.22 + Math.random() * 0.32
            : family <= 3
              ? 1.02 + Math.random() * 0.22
              : 0.92 + Math.random() * 0.2,
        dotSize: 0.7 + Math.random() * 1.7
      };
    }

    handleResize() {
      const rect = this.container.getBoundingClientRect();
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.cx = this.width / 2;
      this.cy = this.height / 2;
      this.focal = Math.min(this.width, this.height) * 0.64;
      this.spawnRadius = Math.min(this.width, this.height) * 0.5;
      this.tunnelRadius = Math.min(this.width, this.height) * 0.28;
      this.seedBackgroundStars();
    }

    seedBackgroundStars() {
      const count = Math.max(120, Math.round((this.width * this.height) / 9800));
      this.backgroundStars = Array.from({ length: count }, () => ({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 0.2 + Math.random() * 1,
        alpha: 0.08 + Math.random() * 0.22,
        blur: 0.6 + Math.random() * 4.8
      }));
    }

    handlePointerDown() {
      this.finish(true);
    }

    play() {
      if (this.running) return;
      this.running = true;
      this.startTime = performance.now();
      this.lastTime = this.startTime;
      this.container.style.opacity = "1";
      this.rafId = requestAnimationFrame(this.tick);
    }

    tick(now) {
      if (!this.running) return;
      const dt = Math.min(40, now - this.lastTime);
      this.lastTime = now;
      const elapsed = now - this.startTime;
      const progress = this.duration ? Math.min(1, elapsed / this.duration) : Math.min(1, elapsed / 2600);
      const eased = 1 - Math.pow(1 - progress, 2.6);

      this.drawFrame(now, dt, eased);
      this.onProgress(eased);

      if (this.duration && progress >= 1) {
        this.finish(false);
        return;
      }

      this.rafId = requestAnimationFrame(this.tick);
    }

    drawFrame(now, dt, progress) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      const time = now * 0.00018;

      ctx.fillStyle = `rgba(0, 0, 0, ${this.backgroundAlpha})`;
      ctx.fillRect(0, 0, this.width, this.height);

      const deepSpace = ctx.createRadialGradient(
        this.cx,
        this.cy * 0.94,
        this.tunnelRadius * 0.12,
        this.cx,
        this.cy,
        Math.max(this.width, this.height) * 0.86
      );
      deepSpace.addColorStop(0, "rgba(14,20,34,0.2)");
      deepSpace.addColorStop(0.32, "rgba(7,11,20,0.18)");
      deepSpace.addColorStop(0.68, "rgba(2,4,9,0.12)");
      deepSpace.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = deepSpace;
      ctx.fillRect(0, 0, this.width, this.height);

      const abyss = ctx.createRadialGradient(
        this.cx,
        this.cy,
        this.tunnelRadius * 0.22,
        this.cx,
        this.cy,
        Math.max(this.width, this.height) * 0.98
      );
      abyss.addColorStop(0, "rgba(0,0,0,0)");
      abyss.addColorStop(0.56, "rgba(0,0,0,0.12)");
      abyss.addColorStop(1, "rgba(0,0,0,0.34)");
      ctx.fillStyle = abyss;
      ctx.fillRect(0, 0, this.width, this.height);

      for (const star of this.backgroundStars) {
        ctx.save();
        ctx.filter = `blur(${star.blur}px)`;
        ctx.fillStyle = `rgba(255,255,255,${star.alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const upperWash = ctx.createLinearGradient(0, 0, 0, this.height * 0.34);
      upperWash.addColorStop(0, "rgba(4, 20, 24, 0.5)");
      upperWash.addColorStop(0.3, "rgba(8, 58, 58, 0.34)");
      upperWash.addColorStop(0.7, "rgba(12, 82, 84, 0.14)");
      upperWash.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = upperWash;
      ctx.fillRect(0, 0, this.width, this.height * 0.3);

      const buildMistLayer = (config) => {
        const ridge = [];
        const base = [];
        for (let x = -this.width * 0.08; x <= this.width * 1.08; x += 12) {
          const progressX = (x + this.width * 0.08) / (this.width * 1.16);
          const topY =
            config.baseY +
            Math.sin(x * 0.0021 + config.phase) * config.waveA +
            Math.sin(x * 0.0058 + config.phase * 1.24) * config.waveB +
            Math.sin(x * 0.0106 + config.phase * 0.68) * config.waveC +
            Math.exp(-Math.pow(progressX - config.bumpA, 2) / config.bumpSpreadA) * config.bumpHeightA -
            Math.exp(-Math.pow(progressX - config.bumpB, 2) / config.bumpSpreadB) * config.bumpHeightB;
          const depth =
            config.depth *
            (0.86 + (Math.sin(x * 0.0104 + config.phase * 1.06) * 0.5 + 0.5) * 0.26) +
            Math.sin(x * 0.018 + config.phase * 1.52) * this.height * 0.004;
          ridge.push({ x, y: topY });
          base.push({ x, y: topY + depth });
        }
        return { ridge, base };
      };

      const mistLayers = [
        {
          baseY: this.height * 0.096,
          waveA: this.height * 0.011,
          waveB: this.height * 0.006,
          waveC: this.height * 0.0034,
          depth: this.height * 0.048,
          blobWidth: this.width * 0.18,
          blobHeight: this.height * 0.042,
          phase: time * 0.32,
          bumpA: 0.62,
          bumpSpreadA: 0.12,
          bumpHeightA: this.height * 0.022,
          bumpB: 0.16,
          bumpSpreadB: 0.026,
          bumpHeightB: this.height * 0.012,
          blur: 182,
          topColor: "rgba(112, 232, 206, 0.12)",
          midColor: "rgba(60, 176, 172, 0.082)",
          lowColor: "rgba(28, 86, 126, 0.022)"
        },
        {
          baseY: this.height * 0.116,
          waveA: this.height * 0.008,
          waveB: this.height * 0.0048,
          waveC: this.height * 0.0028,
          depth: this.height * 0.036,
          blobWidth: this.width * 0.15,
          blobHeight: this.height * 0.034,
          phase: time * 0.44 + 1.8,
          bumpA: 0.72,
          bumpSpreadA: 0.09,
          bumpHeightA: this.height * 0.015,
          bumpB: 0.32,
          bumpSpreadB: 0.045,
          bumpHeightB: this.height * 0.008,
          blur: 162,
          topColor: "rgba(98, 214, 212, 0.088)",
          midColor: "rgba(54, 148, 170, 0.062)",
          lowColor: "rgba(22, 70, 102, 0.018)"
        }
      ];

      for (const layer of mistLayers) {
        const cloud = buildMistLayer(layer);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < cloud.ridge.length; i += 2) {
          const ridgePoint = cloud.ridge[i];
          const basePoint = cloud.base[i];
          const depth = basePoint.y - ridgePoint.y;
          const driftX = Math.sin(i * 0.37 + layer.phase) * this.width * 0.012;
          const driftY = Math.cos(i * 0.24 + layer.phase) * this.height * 0.006;
          const centerX = ridgePoint.x + driftX;
          const centerY = ridgePoint.y + depth * (0.4 + (Math.sin(i * 0.42 + layer.phase) * 0.5 + 0.5) * 0.18) + driftY;
          const rx = layer.blobWidth * (0.82 + (Math.sin(i * 0.31 + layer.phase * 1.2) * 0.5 + 0.5) * 0.36);
          const ry = layer.blobHeight * (0.74 + (Math.cos(i * 0.28 + layer.phase * 0.9) * 0.5 + 0.5) * 0.34);

          const grad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, rx);
          grad.addColorStop(0, layer.topColor);
          grad.addColorStop(0.34, layer.midColor);
          grad.addColorStop(0.72, layer.lowColor);
          grad.addColorStop(1, "rgba(255,255,255,0)");

          ctx.save();
          ctx.filter = `blur(${layer.blur}px)`;
          ctx.translate(centerX, centerY);
          ctx.rotate(Math.sin(i * 0.22 + layer.phase) * 0.24);
          ctx.scale(1, ry / rx);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      const transitionPatches = [
        { x: this.width * 0.16, y: this.height * 0.12, r: this.width * 0.18, alpha: 0.03, tint: "80, 198, 184" },
        { x: this.width * 0.48, y: this.height * 0.14, r: this.width * 0.24, alpha: 0.026, tint: "64, 170, 176" },
        { x: this.width * 0.82, y: this.height * 0.13, r: this.width * 0.18, alpha: 0.024, tint: "58, 148, 170" }
      ];

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const patch of transitionPatches) {
        const grad = ctx.createRadialGradient(patch.x, patch.y, 0, patch.x, patch.y, patch.r);
        grad.addColorStop(0, `rgba(${patch.tint},${patch.alpha})`);
        grad.addColorStop(0.42, `rgba(${patch.tint},${patch.alpha * 0.56})`);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.save();
        ctx.filter = `blur(${this.height * 0.15}px)`;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(patch.x, patch.y, patch.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      const glowPatches = [
        { x: this.width * 0.1, y: this.height * 0.078, r: this.width * 0.15, alpha: 0.074, tint: "98, 234, 202" },
        { x: this.width * 0.42, y: this.height * 0.092, r: this.width * 0.2, alpha: 0.062, tint: "86, 214, 208" },
        { x: this.width * 0.74, y: this.height * 0.104, r: this.width * 0.18, alpha: 0.07, tint: "92, 198, 214" }
      ];

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const patch of glowPatches) {
        const driftX = Math.sin(time * 0.34 + patch.x * 0.002) * this.width * 0.01;
        const driftY = Math.cos(time * 0.28 + patch.y * 0.01) * this.height * 0.006;
        const grad = ctx.createRadialGradient(
          patch.x + driftX,
          patch.y + driftY,
          0,
          patch.x + driftX,
          patch.y + driftY,
          patch.r
        );
        grad.addColorStop(0, `rgba(${patch.tint},${patch.alpha})`);
        grad.addColorStop(0.4, `rgba(${patch.tint},${patch.alpha * 0.56})`);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.save();
        ctx.filter = `blur(${this.height * 0.1}px)`;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(patch.x + driftX, patch.y + driftY, patch.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.filter = `blur(${this.height * 0.072}px)`;
      const edgeGlow = ctx.createLinearGradient(0, this.height * 0.07, 0, this.height * 0.15);
      edgeGlow.addColorStop(0, "rgba(140, 244, 220, 0)");
      edgeGlow.addColorStop(0.42, "rgba(92, 208, 194, 0.024)");
      edgeGlow.addColorStop(0.76, "rgba(42, 126, 168, 0.016)");
      edgeGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = edgeGlow;
      ctx.fillRect(0, this.height * 0.05, this.width, this.height * 0.11);
      ctx.restore();

      const clusterX = this.cx;
      const clusterY = this.cy;

      const stageA = Math.min(1, progress / 0.42);
      const stageB = progress <= 0.42 ? 0 : Math.min(1, (progress - 0.42) / 0.24);
      const stageC = progress <= 0.72 ? 0 : Math.min(1, (progress - 0.72) / 0.28);

      const tunnelGrad = ctx.createRadialGradient(this.cx, this.cy, this.tunnelRadius * 0.06, this.cx, this.cy, this.tunnelRadius * (1.18 + stageC * 0.42));
      tunnelGrad.addColorStop(0, "rgba(255,255,255,0.02)");
      tunnelGrad.addColorStop(0.45, "rgba(255,255,255,0.012)");
      tunnelGrad.addColorStop(0.7, "rgba(255,255,255,0.004)");
      tunnelGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = tunnelGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      const speedBoost = 0.02 + stageA * 0.06 + stageB * 0.3 + stageC * 1.02;

      for (const particle of this.particles) {
        particle.life += this.speed * particle.speed * speedBoost * (dt / 16.67);

        let t = particle.life - particle.delay;
        if (t <= 0) continue;
        if (t >= 1) {
          Object.assign(particle, this.createParticle(particle.family, false));
          continue;
        }

        const eased = Math.pow(t, 2.55);
        const radius = eased * this.spawnRadius * particle.maxRadius;
        const backtrack =
          particle.family <= 0
            ? 0.05 + stageB * 0.03 + stageC * 0.07
            : particle.family <= 3
              ? 0.032 + stageB * 0.02 + stageC * 0.04
              : 0.02 + stageC * 0.025;
        const prevT = Math.max(0, t - backtrack);
        const prevEased = Math.pow(prevT, 2.55);
        const prevRadius = prevEased * this.spawnRadius * particle.maxRadius;

        const renderBeforeX = clusterX + Math.cos(particle.angle) * prevRadius;
        const renderBeforeY = clusterY + Math.sin(particle.angle) * prevRadius;
        const renderAfterX = clusterX + Math.cos(particle.angle) * radius;
        const renderAfterY = clusterY + Math.sin(particle.angle) * radius;
        const dx = renderAfterX - renderBeforeX;
        const dy = renderAfterY - renderBeforeY;
        const streak = Math.hypot(dx, dy);
        const depth = Math.min(1, eased);
        const nearBoost = Math.pow(depth, 1.8);
        const alpha = Math.min(1, particle.baseAlpha * (0.52 + t * 0.28 + stageC * 0.08));
        const isLineParticle = particle.family <= 3;
        const lineWidth =
          particle.family <= 0
            ? Math.min(7.4, particle.thickness * (0.38 + streak * 0.04 + stageB * 0.08 + stageC * 0.11 + nearBoost * 0.24))
            : particle.family <= 3
              ? Math.min(5.2, particle.thickness * (0.3 + streak * 0.03 + stageB * 0.06 + stageC * 0.075 + nearBoost * 0.16))
              : Math.min(3.6, particle.thickness * (0.18 + streak * 0.016 + stageC * 0.042 + nearBoost * 0.08));
        const tail =
          particle.family <= 0
            ? stageB * 0.12 + stageC * 0.22 + nearBoost * 0.22
            : particle.family <= 3
              ? stageB * 0.08 + stageC * 0.14 + nearBoost * 0.16
              : stageB * 0.04 + stageC * 0.1;
        const tailX = renderAfterX - dx * tail;
        const tailY = renderAfterY - dy * tail;
        const shouldDrawLine =
          particle.family <= 0
            ? t > 0.14 && stageA > 0.12 && streak > 0.08
            : particle.family <= 3
              ? t > 0.22 && stageB > 0.02 && streak > 0.12
              : t > 0.46 && stageC > 0.1 && streak > 0.18;

        if (isLineParticle && shouldDrawLine) {
          const blurPx =
            particle.family <= 0
              ? 11 + nearBoost * 16
              : 8 + nearBoost * 12;
          ctx.beginPath();
          ctx.save();
          ctx.filter = `blur(${blurPx}px)`;
          ctx.shadowBlur = particle.family <= 0 ? 30 + nearBoost * 34 : 22 + nearBoost * 26;
          ctx.shadowColor = "rgba(255,255,255,0.98)";
          ctx.lineCap = "round";
          ctx.lineWidth = lineWidth;
          ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, alpha * (
            particle.family <= 0
              ? 0.48 + streak * 0.028 + stageB * 0.058 + stageC * 0.044 + nearBoost * 0.08
              : particle.family <= 3
                ? 0.38 + streak * 0.022 + stageB * 0.044 + stageC * 0.032 + nearBoost * 0.06
                : 0.3 + streak * 0.016 + stageC * 0.024
          ))})`;
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(renderAfterX, renderAfterY);
          ctx.stroke();
          ctx.restore();
        }

        if (!isLineParticle) {
          ctx.save();
          const blurPx = 10 + nearBoost * 14;
          ctx.filter = `blur(${blurPx}px)`;
          ctx.shadowBlur = 34 + nearBoost * 38;
          ctx.shadowColor = "rgba(255,255,255,0.98)";
          const radius = Math.min(5.6, particle.dotSize + t * 0.26 + nearBoost * 1.02);
          const dotGrad = ctx.createRadialGradient(
            renderAfterX,
            renderAfterY,
            0,
            renderAfterX,
            renderAfterY,
            radius
          );
          dotGrad.addColorStop(0, `rgba(255,255,255,${Math.min(1, alpha * 1.48)})`);
          dotGrad.addColorStop(0.44, `rgba(255,255,255,${Math.min(1, alpha * 1.08)})`);
          dotGrad.addColorStop(0.84, `rgba(255,255,255,${Math.min(1, alpha * 0.48)})`);
          dotGrad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.beginPath();
          ctx.fillStyle = dotGrad;
          ctx.arc(renderAfterX, renderAfterY, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.beginPath();
      ctx.shadowBlur = 320;
      ctx.shadowColor = "rgba(255,255,255,0.95)";
      ctx.fillStyle = `rgba(255,255,255,${0.96 + stageA * 0.18 + stageB * 0.18 + stageC * 0.14})`;
      ctx.arc(clusterX, clusterY, 1.95 + stageB * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      const vignette = ctx.createRadialGradient(this.cx, this.cy, this.tunnelRadius * 0.45, this.cx, this.cy, this.width * 0.72);
      vignette.addColorStop(0, "rgba(0,0,0,0)");
      vignette.addColorStop(0.58, "rgba(0,0,0,0.08)");
      vignette.addColorStop(1, "rgba(0,0,0,0.4)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    finish(immediate) {
      if (!this.running) return;
      this.running = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);

      const complete = () => {
        this.onComplete();
      };

      if (immediate) {
        this.container.style.opacity = "0";
        setTimeout(complete, 20);
        return;
      }

      this.container.style.transition = `opacity ${this.fadeDuration}ms ease`;
      this.container.style.opacity = "0";
      setTimeout(complete, this.fadeDuration);
    }

    destroy() {
      this.running = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.handleResize);
      this.container.removeEventListener("pointerdown", this.handlePointerDown);
      this.canvas.remove();
    }
  }

  window.ParticleWarpIntro = ParticleWarpIntro;
})();
