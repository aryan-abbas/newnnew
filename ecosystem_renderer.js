class EcosystemRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.time = 0;
    this.dreamMode = false;
    this.night = null;
    this.particles = [];
    this.trees = [];
    this.creatures = [];
    this.flora = [];
    this.clouds = [];
    this.stars = [];
    this.animationId = null;
    this.hoverTarget = null;

    this._resize();
    window.addEventListener('resize', () => this._resize());
    canvas.addEventListener('mousemove', (e) => this._onMouseMove(e));
    canvas.addEventListener('mouseleave', () => this._onMouseLeave());
  }

  _resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.night) this._buildScene();
  }

  setNight(night) {
    this.night = night;
    this._buildScene();
    if (!this.animationId) this._loop();
  }

  _buildScene() {
    const n = this.night;
    const w = this.width;
    const h = this.height;
    const ground = h * 0.72;

    this.trees = [];
    const treeCount = Math.round(3 + n.deepPct * 28);
    for (let i = 0; i < treeCount; i++) {
      const x = 30 + Math.random() * (w - 60);
      const maxH = 50 + n.deepPct * 150;
      const treeH = 30 + Math.random() * maxH;
      const trunkW = 4 + Math.random() * 6;
      this.trees.push({
        x,
        y: ground + Math.random() * 20,
        height: treeH,
        trunkW,
        canopyR: trunkW * 2.5 + Math.random() * 15,
        phase: Math.random() * Math.PI * 2,
        type: Math.random() > 0.5 ? 'pine' : 'round',
      });
    }
    this.trees.sort((a, b) => a.y - b.y);

    this.creatures = [];
    const creatureCount = Math.round(2 + n.remPct * 18);
    for (let i = 0; i < creatureCount; i++) {
      this.creatures.push({
        x: 40 + Math.random() * (w - 80),
        y: ground - 60 - Math.random() * (h * 0.35),
        radius: 3 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.3 + Math.random() * 0.8,
        dx: (Math.random() - 0.5) * 0.4,
        dy: (Math.random() - 0.5) * 0.2,
        hue: 250 + Math.random() * 60,
      });
    }

    this.flora = [];
    const floraCount = Math.round(5 + n.lightPct * 30);
    for (let i = 0; i < floraCount; i++) {
      this.flora.push({
        x: 20 + Math.random() * (w - 40),
        y: ground + Math.random() * (h - ground - 20),
        size: 3 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        hue: 40 + Math.random() * 30,
        type: Math.random() > 0.6 ? 'flower' : 'grass',
      });
    }

    this.clouds = [];
    if (n.distNorm > 0.15) {
      const cloudCount = Math.round(2 + n.distNorm * 8);
      for (let i = 0; i < cloudCount; i++) {
        this.clouds.push({
          x: Math.random() * w,
          y: 30 + Math.random() * (h * 0.25),
          w: 80 + Math.random() * 150 * n.distNorm,
          h: 30 + Math.random() * 40 * n.distNorm,
          speed: 0.15 + Math.random() * 0.4 * n.distNorm,
          opacity: 0.15 + n.distNorm * 0.5,
          lightning: n.distNorm > 0.5 && Math.random() > 0.5,
          lightTimer: 0,
        });
      }
    }

    this.stars = [];
    const starCount = 40 + Math.round((1 - n.distNorm) * 80);
    for (let i = 0; i < starCount; i++) {
      this.stars.push({
        x: Math.random() * w,
        y: Math.random() * (ground - 40),
        size: 0.5 + Math.random() * 2,
        phase: Math.random() * Math.PI * 2,
        twinkle: 0.5 + Math.random() * 0.5,
      });
    }

    this.particles = [];
  }

  _loop() {
    this.time += 0.016;
    this._draw();
    this.animationId = requestAnimationFrame(() => this._loop());
  }

  _draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const n = this.night;
    if (!n) return;

    const ground = h * 0.72;
    const t = this.time;

    ctx.clearRect(0, 0, w, h);
    this._drawSky(ctx, w, h, ground, n, t);
    this._drawStars(ctx, t);
    this._drawMoon(ctx, w, n);
    this._drawClouds(ctx, w, n, t);
    this._drawTerrain(ctx, w, h, ground, n, t);
    this._drawFlora(ctx, t);
    this._drawTrees(ctx, ground, t);
    this._drawCreatures(ctx, w, h, ground, t);

    if (this.dreamMode) {
      this._drawDreamOverlay(ctx, w, h, t);
    }
  }

  _drawSky(ctx, w, h, ground, n, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, ground);

    const distFactor = n.distNorm;
    if (this.dreamMode) {
      grad.addColorStop(0, '#05061a');
      grad.addColorStop(0.5, '#0c1033');
      grad.addColorStop(1, '#151a40');
    } else if (distFactor > 0.6) {
      grad.addColorStop(0, '#0f0a1a');
      grad.addColorStop(0.5, '#1a1028');
      grad.addColorStop(1, '#1e1530');
    } else {
      grad.addColorStop(0, '#070b18');
      grad.addColorStop(0.5, '#0d1428');
      grad.addColorStop(1, '#121e38');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  _drawStars(ctx, t) {
    for (const s of this.stars) {
      const alpha = 0.3 + Math.sin(t * s.twinkle + s.phase) * 0.3;
      ctx.fillStyle = `rgba(255, 255, 240, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawMoon(ctx, w, n) {
    const moonX = w * 0.82;
    const moonY = 60;
    const moonR = 22 + (1 - n.distNorm) * 12;

    const glow = ctx.createRadialGradient(moonX, moonY, moonR * 0.5, moonX, moonY, moonR * 4);
    glow.addColorStop(0, 'rgba(200, 210, 255, 0.15)');
    glow.addColorStop(1, 'rgba(200, 210, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moonX - moonR * 4, moonY - moonR * 4, moonR * 8, moonR * 8);

    ctx.fillStyle = 'rgba(220, 225, 245, 0.9)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(200, 205, 230, 0.3)';
    ctx.beginPath();
    ctx.arc(moonX - 5, moonY - 4, moonR * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(moonX + 7, moonY + 6, moonR * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawClouds(ctx, w, n, t) {
    for (const c of this.clouds) {
      c.x += c.speed;
      if (c.x > w + c.w) c.x = -c.w;

      ctx.save();
      ctx.globalAlpha = c.opacity;

      const stormR = n.distNorm > 0.4 ? 20 : 0;
      const stormG = n.distNorm > 0.4 ? 15 : 0;

      ctx.fillStyle = `rgb(${40 + stormR}, ${35 + stormG}, ${55})`;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w / 2, c.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(c.x - c.w * 0.25, c.y + 5, c.w * 0.3, c.h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(c.x + c.w * 0.2, c.y - 3, c.w * 0.35, c.h * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      if (c.lightning) {
        c.lightTimer -= 0.016;
        if (c.lightTimer <= 0 && Math.random() < 0.003) {
          c.lightTimer = 0.08 + Math.random() * 0.1;
        }
        if (c.lightTimer > 0) {
          ctx.globalAlpha = 0.7;
          ctx.strokeStyle = '#ffe4b5';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          let lx = c.x + (Math.random() - 0.5) * c.w * 0.4;
          let ly = c.y + c.h / 2;
          ctx.moveTo(lx, ly);
          for (let s = 0; s < 4; s++) {
            lx += (Math.random() - 0.5) * 20;
            ly += 12 + Math.random() * 18;
            ctx.lineTo(lx, ly);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  _drawTerrain(ctx, w, h, ground, n, t) {
    const smoothness = n.hrvNorm;

    ctx.save();
    const terrainGrad = ctx.createLinearGradient(0, ground - 20, 0, h);
    terrainGrad.addColorStop(0, 'rgba(15, 30, 20, 1)');
    terrainGrad.addColorStop(0.3, 'rgba(12, 25, 18, 1)');
    terrainGrad.addColorStop(1, 'rgba(8, 18, 12, 1)');
    ctx.fillStyle = terrainGrad;

    ctx.beginPath();
    ctx.moveTo(0, ground);
    const segments = 60;
    for (let i = 0; i <= segments; i++) {
      const x = (i / segments) * w;
      const roughness = (1 - smoothness) * 25;
      const y = ground +
        Math.sin(x * 0.01 + t * 0.1) * (5 + roughness * 0.5) +
        Math.sin(x * 0.03 + 1.5) * roughness * 0.3 +
        Math.sin(x * 0.005) * 15;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    if (smoothness > 0.5) {
      const streamGrad = ctx.createLinearGradient(0, 0, w, 0);
      streamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      streamGrad.addColorStop(0.3, `rgba(56, 189, 248, ${smoothness * 0.15})`);
      streamGrad.addColorStop(0.7, `rgba(56, 189, 248, ${smoothness * 0.15})`);
      streamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = streamGrad;
      ctx.beginPath();
      const streamY = ground + 30;
      ctx.moveTo(0, streamY);
      for (let i = 0; i <= segments; i++) {
        const x = (i / segments) * w;
        const y = streamY + Math.sin(x * 0.02 + t * 0.5) * 3;
        ctx.lineTo(x, y);
      }
      for (let i = segments; i >= 0; i--) {
        const x = (i / segments) * w;
        const y = streamY + 6 + Math.sin(x * 0.02 + t * 0.5 + 0.5) * 2;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  _drawTrees(ctx, ground, t) {
    for (const tree of this.trees) {
      const sway = Math.sin(t * 0.5 + tree.phase) * 3;
      const baseX = tree.x;
      const baseY = tree.y;
      const topX = baseX + sway;
      const topY = baseY - tree.height;

      ctx.strokeStyle = 'rgba(60, 45, 30, 0.9)';
      ctx.lineWidth = tree.trunkW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(baseX + sway * 0.5, baseY - tree.height * 0.5, topX, topY);
      ctx.stroke();

      if (tree.type === 'pine') {
        this._drawPine(ctx, topX, topY, tree, sway, t);
      } else {
        this._drawRoundTree(ctx, topX, topY, tree, t);
      }
    }
  }

  _drawPine(ctx, tx, ty, tree, sway, t) {
    const layers = 3;
    const canopy = tree.canopyR;
    for (let l = 0; l < layers; l++) {
      const ly = ty + l * canopy * 0.6;
      const lw = canopy * (0.5 + l * 0.3);
      const breath = Math.sin(t * 0.3 + tree.phase + l) * 2;

      ctx.fillStyle = `rgba(20, ${120 + l * 20}, ${60 + l * 15}, 0.85)`;
      ctx.beginPath();
      ctx.moveTo(tx, ly - canopy * 0.5);
      ctx.lineTo(tx - lw + breath, ly + canopy * 0.3);
      ctx.lineTo(tx + lw + breath, ly + canopy * 0.3);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawRoundTree(ctx, tx, ty, tree, t) {
    const r = tree.canopyR;
    const breath = Math.sin(t * 0.4 + tree.phase) * 2;

    const glow = this.ctx.createRadialGradient(tx, ty, r * 0.2, tx, ty, r + breath);
    glow.addColorStop(0, 'rgba(30, 160, 80, 0.9)');
    glow.addColorStop(0.7, 'rgba(20, 120, 55, 0.7)');
    glow.addColorStop(1, 'rgba(10, 80, 35, 0)');

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tx, ty, r + breath, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(45, 212, 160, 0.15)';
    ctx.beginPath();
    ctx.arc(tx - r * 0.2, ty - r * 0.2, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawCreatures(ctx, w, h, ground, t) {
    for (const c of this.creatures) {
      c.x += Math.sin(t * c.speed + c.phase) * c.dx;
      c.y += Math.cos(t * c.speed * 0.7 + c.phase) * c.dy;

      if (c.x < 20) c.x = 20;
      if (c.x > w - 20) c.x = w - 20;
      if (c.y < 40) c.y = 40;
      if (c.y > ground - 20) c.y = ground - 20;

      const pulse = 0.7 + Math.sin(t * 2 + c.phase) * 0.3;
      const r = c.radius * pulse;

      const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 5);
      glow.addColorStop(0, `hsla(${c.hue}, 80%, 75%, 0.6)`);
      glow.addColorStop(0.3, `hsla(${c.hue}, 70%, 60%, 0.2)`);
      glow.addColorStop(1, `hsla(${c.hue}, 60%, 50%, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(c.x - r * 5, c.y - r * 5, r * 10, r * 10);

      ctx.fillStyle = `hsla(${c.hue}, 80%, 80%, ${0.8 * pulse})`;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();

      if (this.dreamMode) {
        const trail = ctx.createRadialGradient(c.x, c.y, r, c.x, c.y, r * 8);
        trail.addColorStop(0, `hsla(${c.hue}, 80%, 75%, 0.15)`);
        trail.addColorStop(1, `hsla(${c.hue}, 60%, 50%, 0)`);
        ctx.fillStyle = trail;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawFlora(ctx, t) {
    for (const f of this.flora) {
      const sway = Math.sin(t * 0.8 + f.phase) * 3;

      if (f.type === 'flower') {
        const petalR = f.size * 0.6;
        const glow = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, petalR * 3);
        glow.addColorStop(0, `hsla(${f.hue}, 90%, 65%, 0.4)`);
        glow.addColorStop(1, `hsla(${f.hue}, 80%, 55%, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(f.x, f.y, petalR * 3, 0, Math.PI * 2);
        ctx.fill();

        for (let p = 0; p < 5; p++) {
          const angle = (p / 5) * Math.PI * 2 + t * 0.2;
          const px = f.x + Math.cos(angle) * petalR;
          const py = f.y + Math.sin(angle) * petalR;
          ctx.fillStyle = `hsla(${f.hue}, 85%, 60%, 0.7)`;
          ctx.beginPath();
          ctx.arc(px, py, f.size * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `hsla(${f.hue + 20}, 90%, 75%, 0.9)`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size * 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = `hsla(${100 + f.hue * 0.3}, 50%, 35%, 0.6)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.quadraticCurveTo(f.x + sway, f.y - f.size * 0.6, f.x + sway * 1.2, f.y - f.size);
        ctx.stroke();
      }
    }
  }

  _drawDreamOverlay(ctx, w, h, t) {
    if (this.particles.length < 60) {
      this.particles.push({
        x: Math.random() * w,
        y: h + 10,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.3 - Math.random() * 0.6,
        size: 1 + Math.random() * 3,
        alpha: 0.3 + Math.random() * 0.5,
        hue: 200 + Math.random() * 80,
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx + Math.sin(t + p.y * 0.01) * 0.3;
      p.y += p.vy;
      p.alpha -= 0.001;
      if (p.y < -10 || p.alpha <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `hsla(${p.hue}, 70%, 70%, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    const vignette = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.7);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(5,6,20,0.4)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  }

  _onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let found = null;

    for (const c of this.creatures) {
      const dx = mx - c.x;
      const dy = my - c.y;
      if (Math.sqrt(dx * dx + dy * dy) < c.radius * 4) {
        found = { type: 'creature', x: c.x, y: c.y, data: c };
        break;
      }
    }

    if (!found) {
      for (const t of this.trees) {
        const dx = mx - t.x;
        const dy = my - (t.y - t.height * 0.5);
        if (Math.abs(dx) < t.canopyR * 1.5 && Math.abs(dy) < t.height * 0.6) {
          found = { type: 'tree', x: t.x, y: t.y - t.height, data: t };
          break;
        }
      }
    }

    if (!found) {
      for (const cl of this.clouds) {
        const dx = mx - cl.x;
        const dy = my - cl.y;
        if (Math.abs(dx) < cl.w / 2 && Math.abs(dy) < cl.h) {
          found = { type: 'cloud', x: cl.x, y: cl.y, data: cl };
          break;
        }
      }
    }

    this.hoverTarget = found;
    this._updateTooltip(found, e);
  }

  _onMouseLeave() {
    this.hoverTarget = null;
    const tip = document.getElementById('tooltip');
    tip.classList.add('hidden');
  }

  _updateTooltip(target, e) {
    const tip = document.getElementById('tooltip');
    if (!target || !this.night) {
      tip.classList.add('hidden');
      return;
    }

    const n = this.night;
    let html = '';
    if (target.type === 'creature') {
      html = `<strong>Glowing Creature</strong><br>Represents REM sleep (${SleepData.formatMinutes(n.rem)}). More creatures = richer dream cycles.`;
    } else if (target.type === 'tree') {
      html = `<strong>Forest Tree</strong><br>Represents deep sleep (${SleepData.formatMinutes(n.deepSleep)}). Taller, denser forests = more restorative rest.`;
    } else if (target.type === 'cloud') {
      html = `<strong>Storm Cloud</strong><br>Represents disturbances (${n.disturbances} wake-ups). More storms = more disrupted sleep.`;
    }

    tip.innerHTML = html;
    tip.classList.remove('hidden');

    const rect = this.canvas.parentElement.getBoundingClientRect();
    let tx = e.clientX - rect.left + 14;
    let ty = e.clientY - rect.top - 10;
    if (tx + 220 > rect.width) tx = tx - 240;
    if (ty < 10) ty = 10;
    tip.style.left = tx + 'px';
    tip.style.top = ty + 'px';
  }

  setDreamMode(enabled) {
    this.dreamMode = enabled;
    this.particles = [];
  }

  destroy() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
  }
}
