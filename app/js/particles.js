/**
 * 漫天轻舞的海棠花瓣 + 温暖呼吸金色光尘（全屏覆盖全景与 360° 树冠）
 * 升级特点：
 * - 花瓣采用水彩海棠花瓣真实轮廓 + 3D 翻滚缩放感 + S 形随风飘落轨迹；
 * - 金色光尘轻缓上升与闪烁，清晰灵动又绝不杂乱，手机微信流畅 60fps。
 */
(function () {
  window.BANYAN = window.BANYAN || {};

  class AtmosphereParticles {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.particles = [];
      this.trailSparks = [];
      this.width = 0;
      this.height = 0;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.rafId = 0;
      this.lastTs = 0;

      this.resize();
      this.seed();
      window.addEventListener('resize', () => this.resize(), { passive: true });
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    seed() {
      this.particles = [];
      // 14 片立体翻飞的海棠花瓣 + 18 粒温暖的黄昏金色光尘
      const petalColors = [
        ['#f8b8b4', '#e87f82'],
        ['#fbd0c6', '#eb9694'],
        ['#f5a4a2', '#d96c74'],
      ];
      for (let i = 0; i < 32; i++) {
        const isPetal = i < 14;
        this.particles.push({
          type: isPetal ? 'petal' : 'dust',
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          size: isPetal ? 6.5 + Math.random() * 6.5 : 2.0 + Math.random() * 2.8,
          vx: isPetal ? -16 - Math.random() * 24 : -4 - Math.random() * 10,
          vy: isPetal ? 18 + Math.random() * 26 : -8 - Math.random() * 12,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 1.8,
          flipSpeed: 1.4 + Math.random() * 1.8,
          depth: 0.45 + Math.random() * 0.95,
          alpha: isPetal ? 0.58 + Math.random() * 0.34 : 0.4 + Math.random() * 0.48,
          palette: petalColors[i % petalColors.length],
        });
      }
    }

    /** 跟随 360° 绕树旋转施加轻微水平视差偏移 */
    nudgeByYawDelta(deltaDeg) {
      for (const p of this.particles) {
        p.x -= deltaDeg * 2.5 * p.depth;
      }
      for (const s of this.trailSparks) {
        s.x -= deltaDeg * 2.0;
      }
    }

    /** 青鸟飞掠时洒下温暖金色翎羽星尘尾迹 */
    emitBirdTrail(x, y, count = 2) {
      for (let i = 0; i < count; i++) {
        if (this.trailSparks.length > 90) this.trailSparks.shift();
        this.trailSparks.push({
          x: x + (Math.random() - 0.5) * 26,
          y: y + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 24,
          vy: 8 + Math.random() * 20,
          size: 1.8 + Math.random() * 2.8,
          life: 1.0,
          decay: 0.75 + Math.random() * 0.65,
        });
      }
    }

    start() {
      if (this.rafId) return;
      this.lastTs = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this.lastTs) / 1000, 0.05);
        this.lastTs = now;
        this.updateAndDraw(dt, now * 0.001);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    updateAndDraw(dt, t) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      for (const p of this.particles) {
        const windSway = Math.sin(t * 1.15 + p.phase) * (p.type === 'petal' ? 18 : 7);
        p.x += (p.vx + windSway) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        // 柔和边界循环
        if (p.x < -36) p.x = this.width + 30;
        if (p.x > this.width + 36) p.x = -30;
        if (p.y > this.height + 36) {
          p.y = -24;
          p.x = Math.random() * this.width;
        }
        if (p.y < -36) {
          p.y = this.height + 24;
          p.x = Math.random() * this.width;
        }

        ctx.save();
        ctx.translate(p.x, p.y);

        if (p.type === 'petal') {
          // 模拟花瓣在风中 3D 翻滚压扁的姿态
          const flip = 0.42 + 0.58 * Math.abs(Math.cos(t * p.flipSpeed + p.phase));
          ctx.rotate(p.rot);
          ctx.scale(1, flip);
          ctx.globalAlpha = p.alpha;

          const s = p.size;
          const grad = ctx.createLinearGradient(-s, -s * 0.4, s, s * 0.5);
          grad.addColorStop(0, p.palette[0]);
          grad.addColorStop(1, p.palette[1]);
          ctx.fillStyle = grad;

          // 绘制微弯柔美的海棠花瓣形状
          ctx.beginPath();
          ctx.moveTo(-s, 0);
          ctx.bezierCurveTo(-s * 0.4, -s * 0.85, s * 0.75, -s * 0.72, s, 0);
          ctx.bezierCurveTo(s * 0.65, s * 0.75, -s * 0.45, s * 0.62, -s, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          // 温柔呼吸的黄昏金色萤光微尘
          const twinkle = 0.55 + 0.45 * Math.sin(t * 2.4 + p.phase);
          const a = p.alpha * twinkle;
          const r = p.size * 3.1;
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
          g.addColorStop(0, `rgba(255, 248, 212, ${a.toFixed(3)})`);
          g.addColorStop(0.4, `rgba(255, 206, 134, ${(a * 0.52).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 178, 108, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // 绘制青鸟掠过时撒下的暖金星尘尾迹
      for (let i = this.trailSparks.length - 1; i >= 0; i--) {
        const s = this.trailSparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= s.decay * dt;
        if (s.life <= 0) {
          this.trailSparks.splice(i, 1);
          continue;
        }
        const a = Math.pow(s.life, 1.3) * 0.85;
        const r = s.size * (1.8 + s.life * 1.4);
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
        g.addColorStop(0, `rgba(255, 250, 224, ${a.toFixed(3)})`);
        g.addColorStop(0.45, `rgba(255, 206, 134, ${(a * 0.55).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 180, 110, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  window.BANYAN.AtmosphereParticles = AtmosphereParticles;
})();
