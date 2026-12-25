/**
 * 全景活画引擎（LivingScene）
 * 精准贴合在原画之上，让静态手绘水彩瞬间变成《大鱼海棠》动画电影长镜头：
 * 1. 天空区域：多层柔和半透明水彩晚霞云霭缓缓流淌、呼吸聚散；
 * 2. 落日方向：数束温暖的丁达尔金红斜光穿透树梢轻轻摇曳呼吸；
 * 3. 湖面区域：数十道粼粼波动的落日金色与海棠粉水波涟漪缓缓荡漾，加湖面轻雾袅袅；
 * 4. 零外部素材依赖，极轻量化 Canvas，手机微信 60fps 流畅运行。
 */
(function () {
  window.BANYAN = window.BANYAN || {};

  class LivingScene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.mode = 'landscape'; // 'landscape' | 'portrait'
      this.active = true;
      this.w = 1;
      this.h = 1;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.rafId = 0;

      // 初始化飘动的柔和云霭团
      this.clouds = [
        { rx: 0.12, ry: 0.16, rw: 0.34, rh: 0.085, speed: 0.0085, color: [255, 198, 158], alpha: 0.22, phase: 0.2 },
        { rx: 0.58, ry: 0.11, rw: 0.42, rh: 0.095, speed: 0.0062, color: [244, 148, 134], alpha: 0.2, phase: 1.7 },
        { rx: 0.84, ry: 0.24, rw: 0.32, rh: 0.075, speed: 0.0105, color: [255, 224, 176], alpha: 0.19, phase: 3.1 },
        { rx: 0.32, ry: 0.29, rw: 0.28, rh: 0.068, speed: 0.0072, color: [232, 134, 142], alpha: 0.17, phase: 4.5 },
        { rx: 0.72, ry: 0.36, rw: 0.36, rh: 0.065, speed: 0.0055, color: [214, 160, 194], alpha: 0.16, phase: 2.3 },
      ];

      // 初始化湖面粼粼波光涟漪（42 条大小远近错落的水光丝）
      this.ripples = [];
      for (let i = 0; i < 42; i++) {
        // 越靠近水岸线越细密，越靠近画面底部越宽阔（透视感）
        const depth = Math.pow(i / 42, 1.15); // 0(远岸) ~ 1(近岸)
        const nearSun = i % 3 !== 0; // 更多金色涟漪集中在落日倒影一侧
        this.ripples.push({
          rx: nearSun ? 0.04 + Math.random() * 0.48 : 0.06 + Math.random() * 0.88,
          depth,
          len: 0.025 + depth * 0.085 + Math.random() * 0.03,
          thick: 1.0 + depth * 2.4,
          speed: (0.004 + depth * 0.01) * (Math.random() > 0.35 ? 1 : -0.6),
          phase: Math.random() * Math.PI * 2,
          freq: 1.4 + Math.random() * 2.0,
          isGold: nearSun,
        });
      }

      // 初始化贴水面的柔和雾气带
      this.mists = [
        { rx: 0.22, rw: 0.46, speed: 0.007, alpha: 0.14, phase: 0.4 },
        { rx: 0.68, rw: 0.52, speed: -0.0055, alpha: 0.12, phase: 2.6 },
      ];

      // 初始化树冠间游动的金色萤火光点（让大树生机盎然、不再空荡）
      this.fireflies = [];
      for (let i = 0; i < 28; i++) {
        this.fireflies.push({
          rx: 0.18 + Math.random() * 0.68,
          ry: 0.14 + Math.random() * 0.44,
          r: 1.4 + Math.random() * 2.6,
          vx: (Math.random() - 0.5) * 0.012,
          vy: -0.004 - Math.random() * 0.008,
          phase: Math.random() * Math.PI * 2,
          freq: 1.2 + Math.random() * 2.0,
          isWarm: i % 4 !== 0,
        });
      }

      // 初始化从大树枝头缓缓飘落的海棠花瓣
      this.petals = [];
      for (let i = 0; i < 16; i++) {
        this.petals.push({
          rx: 0.15 + Math.random() * 0.72,
          ry: Math.random() * 0.85,
          size: 3.5 + Math.random() * 4.5,
          vx: 0.012 + Math.random() * 0.016,
          vy: 0.022 + Math.random() * 0.024,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 1.4,
          swayPhase: Math.random() * Math.PI * 2,
          alpha: 0.55 + Math.random() * 0.35,
        });
      }

      // 交互触发的瞬时特效：落花阵、湖面金色涟漪、太阳微晕
      this.burstPetals = [];
      this.clickRipples = [];
      this.sunHalos = [];
    }

    /** 轻触树冠或主按钮：一阵柔和的海棠花瓣与金色光尘从枝头拂落 */
    burstCanopyPetals(normX = 0.52, normY = 0.34) {
      for (let i = 0; i < 20; i++) {
        const isGold = i % 3 === 0;
        const spreadX = (Math.random() - 0.5) * 0.34;
        const spreadY = (Math.random() - 0.5) * 0.16;
        this.burstPetals.push({
          rx: Math.min(0.92, Math.max(0.1, normX + spreadX)),
          ry: Math.min(0.55, Math.max(0.08, normY + spreadY)),
          vx: 0.018 + (Math.random() - 0.35) * 0.045,
          vy: 0.038 + Math.random() * 0.055,
          size: isGold ? 2.2 + Math.random() * 2.4 : 4.2 + Math.random() * 4.8,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 2.6,
          age: 0,
          life: 1.5 + Math.random() * 0.9,
          isGold,
        });
      }
    }

    /** 轻触树下湖面：落点荡开几圈金色柔光水波涟漪 */
    spawnWaterRipple(normX = 0.5, normY = 0.78) {
      for (let k = 0; k < 3; k++) {
        this.clickRipples.push({
          rx: normX,
          ry: normY,
          age: -k * 0.14,
          life: 1.25 + k * 0.15,
          maxRad: 84 + k * 28,
        });
      }
    }

    /** 点击左侧落日：泛起一圈极轻柔的日晕反馈 */
    spawnSunHalo() {
      this.sunHalos.push({
        age: 0,
        life: 0.95,
      });
    }

    setLayout(width, height, orientationKey) {
      this.mode = orientationKey === 'portrait' ? 'portrait' : 'landscape';
      this.w = Math.max(1, Math.round(width));
      this.h = Math.max(1, Math.round(height));
      this.canvas.width = Math.floor(this.w * this.dpr);
      this.canvas.height = Math.floor(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    setActive(flag) {
      this.active = flag;
    }

    start() {
      if (this.rafId) return;
      let lastTs = performance.now();
      const loop = (now) => {
        const dt = Math.min((now - lastTs) / 1000, 0.05);
        lastTs = now;
        if (this.active) {
          this.draw(now * 0.001, dt);
        }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    draw(t, dt) {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      ctx.clearRect(0, 0, w, h);

      const isPortrait = this.mode === 'portrait';
      const sunX = w * (isPortrait ? 0.115 : 0.175);
      const sunY = h * (isPortrait ? 0.35 : 0.30);
      const skyBottom = h * (isPortrait ? 0.42 : 0.54);
      const waterTop = h * (isPortrait ? 0.525 : 0.665);
      const waterH = h - waterTop;

      // ---------- 1. 流动的黄昏水彩云霭（仅限天空区域） ----------
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, skyBottom + 30);
      ctx.clip();
      ctx.globalCompositeOperation = 'screen';

      for (const c of this.clouds) {
        c.rx += c.speed * dt;
        if (c.rx > 1.28) c.rx = -0.28;

        const cx = c.rx * w;
        const cy = c.ry * skyBottom + Math.sin(t * 0.45 + c.phase) * 5;
        const rx = c.rw * w * (0.94 + 0.06 * Math.sin(t * 0.5 + c.phase));
        const ry = c.rh * h;
        const a = c.alpha * (0.76 + 0.24 * Math.sin(t * 0.65 + c.phase));

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / Math.max(1, rx));
        const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        g.addColorStop(0, `rgba(${c.color[0]}, ${c.color[1]}, ${c.color[2]}, ${a.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(${c.color[0]}, ${c.color[1]}, ${c.color[2]}, ${(a * 0.42).toFixed(3)})`);
        g.addColorStop(1, `rgba(${c.color[0]}, ${c.color[1]}, ${c.color[2]}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // ---------- 2. 温暖的丁达尔落日斜光柱（穿透古榕树梢轻晃呼吸） ----------
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const beams = [
        { angle: 0.46, spread: 0.11, len: 0.72, alpha: 0.14, phase: 0.2 },
        { angle: 0.64, spread: 0.14, len: 0.66, alpha: 0.12, phase: 1.9 },
        { angle: 0.86, spread: 0.09, len: 0.55, alpha: 0.11, phase: 3.4 },
      ];
      const maxDim = Math.max(w, h);
      for (const b of beams) {
        const sway = Math.sin(t * 0.55 + b.phase) * 0.035;
        const breath = 0.65 + 0.35 * Math.sin(t * 0.9 + b.phase);
        const a = b.alpha * breath;
        const a1 = b.angle + sway - b.spread * 0.5;
        const a2 = b.angle + sway + b.spread * 0.5;
        const L = maxDim * b.len;

        const g = ctx.createLinearGradient(
          sunX,
          sunY,
          sunX + Math.cos(b.angle) * L,
          sunY + Math.sin(b.angle) * L
        );
        g.addColorStop(0, `rgba(255, 224, 158, ${(a * 1.15).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(255, 168, 108, ${(a * 0.6).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 148, 98, 0)');

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(sunX, sunY);
        ctx.lineTo(sunX + Math.cos(a1) * L, sunY + Math.sin(a1) * L);
        ctx.lineTo(sunX + Math.cos(a2) * L, sunY + Math.sin(a2) * L);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // ---------- 3. 湖面粼粼波光涟漪与倒影起伏（精准落在湖面区域） ----------
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, waterTop - 6, w, waterH + 6);
      ctx.clip();

      // 3a. 贴近水岸的袅袅柔和暮雾
      ctx.globalCompositeOperation = 'screen';
      for (const m of this.mists) {
        m.rx += m.speed * dt;
        if (m.rx > 1.35) m.rx = -0.35;
        if (m.rx < -0.35) m.rx = 1.35;
        const mx = m.rx * w;
        const my = waterTop + waterH * 0.06;
        const mw = m.rw * w;
        const mh = waterH * 0.14;
        const a = m.alpha * (0.75 + 0.25 * Math.sin(t * 0.7 + m.phase));
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(1, mh / Math.max(1, mw));
        const mg = ctx.createRadialGradient(0, 0, mw * 0.05, 0, 0, mw);
        mg.addColorStop(0, `rgba(255, 232, 206, ${a.toFixed(3)})`);
        mg.addColorStop(1, 'rgba(255, 232, 206, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(0, 0, mw, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3b. 随波摇曳的落日水光波纹
      for (const r of this.ripples) {
        r.rx += r.speed * dt;
        if (r.rx > 1.12) r.rx = -0.12;
        if (r.rx < -0.12) r.rx = 1.12;

        const shimmer = 0.5 + 0.5 * Math.sin(t * r.freq + r.phase);
        const waveShiftX = Math.sin(t * 1.3 + r.phase) * (3 + r.depth * 7);
        const y = waterTop + r.depth * waterH * 0.94 + Math.cos(t * 1.1 + r.phase) * 1.4;
        const halfLen = r.len * w * (0.65 + 0.35 * shimmer);
        const x = r.rx * w + waveShiftX;
        const a = (r.isGold ? 0.34 : 0.2) * (0.35 + 0.65 * shimmer);

        const rg = ctx.createLinearGradient(x - halfLen, y, x + halfLen, y);
        if (r.isGold) {
          rg.addColorStop(0, 'rgba(255, 224, 158, 0)');
          rg.addColorStop(0.32, `rgba(255, 214, 144, ${(a * 0.85).toFixed(3)})`);
          rg.addColorStop(0.5, `rgba(255, 246, 208, ${a.toFixed(3)})`);
          rg.addColorStop(0.68, `rgba(255, 186, 126, ${(a * 0.85).toFixed(3)})`);
          rg.addColorStop(1, 'rgba(255, 186, 126, 0)');
        } else {
          rg.addColorStop(0, 'rgba(246, 178, 174, 0)');
          rg.addColorStop(0.5, `rgba(250, 198, 188, ${a.toFixed(3)})`);
          rg.addColorStop(1, 'rgba(246, 178, 174, 0)');
        }

        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.ellipse(x, y, halfLen, r.thick * (0.75 + 0.3 * shimmer), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3c. 湖面柔和扩散的微光波圈（偶发，像落花触水）
      for (let k = 0; k < 2; k++) {
        const cycle = (t * 0.28 + k * 0.5) % 1;
        const ringAlpha = Math.sin(cycle * Math.PI) * 0.24;
        const rx = w * (k === 0 ? 0.26 : 0.68);
        const ry = waterTop + waterH * (k === 0 ? 0.38 : 0.56);
        const radX = (14 + cycle * 66) * (w / 1000 + 0.45);
        const radY = radX * 0.22;

        ctx.strokeStyle = `rgba(255, 232, 194, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(rx, ry, radX, radY, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();

      // ---------- 4. 树冠间游动闪烁的金色萤火光点 ----------
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const f of this.fireflies) {
        f.rx += (f.vx + Math.sin(t * 0.7 + f.phase) * 0.004) * dt;
        f.ry += f.vy * dt;
        if (f.ry < 0.08) {
          f.ry = 0.58;
          f.rx = 0.2 + Math.random() * 0.64;
        }
        if (f.rx < 0.06) f.rx = 0.92;
        if (f.rx > 0.94) f.rx = 0.08;

        const pulse = 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(t * f.freq + f.phase));
        const fx = f.rx * w;
        const fy = f.ry * h;
        const rad = f.r * (0.85 + 0.35 * pulse);

        const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, rad * 3.8);
        if (f.isWarm) {
          fg.addColorStop(0, `rgba(255, 246, 206, ${(0.95 * pulse).toFixed(3)})`);
          fg.addColorStop(0.35, `rgba(255, 198, 122, ${(0.52 * pulse).toFixed(3)})`);
          fg.addColorStop(1, 'rgba(255, 170, 96, 0)');
        } else {
          fg.addColorStop(0, `rgba(255, 232, 224, ${(0.9 * pulse).toFixed(3)})`);
          fg.addColorStop(0.35, `rgba(244, 152, 148, ${(0.45 * pulse).toFixed(3)})`);
          fg.addColorStop(1, 'rgba(244, 152, 148, 0)');
        }
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, rad * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // ---------- 5. 从古榕枝头随风飘落的海棠花瓣 ----------
      ctx.save();
      for (const p of this.petals) {
        p.rx += (p.vx + Math.sin(t * 1.1 + p.swayPhase) * 0.008) * dt;
        p.ry += p.vy * dt;
        p.rot += p.vrot * dt;

        if (p.ry > 0.96 || p.rx > 1.06) {
          p.rx = 0.16 + Math.random() * 0.62;
          p.ry = 0.12 + Math.random() * 0.22;
        }

        const px = p.rx * w;
        const py = p.ry * h;
        const fade = p.ry > 0.8 ? Math.max(0, (0.96 - p.ry) / 0.16) : 1;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.58 + 0.35 * Math.sin(t * 2.2 + p.swayPhase));
        ctx.fillStyle = `rgba(252, 194, 186, ${(p.alpha * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.5, p.size * 0.75, p.size * 0.7, 0, p.size);
        ctx.bezierCurveTo(-p.size * 0.75, p.size * 0.7, -p.size * 0.85, -p.size * 0.5, 0, -p.size);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // ---------- 6. 点击触发：树冠拂落花瓣与金光阵 ----------
      if (this.burstPetals.length) {
        ctx.save();
        for (let i = this.burstPetals.length - 1; i >= 0; i--) {
          const b = this.burstPetals[i];
          b.age += dt;
          if (b.age >= b.life) {
            this.burstPetals.splice(i, 1);
            continue;
          }
          b.rx += (b.vx + Math.sin(t * 2.4 + b.rot) * 0.012) * dt;
          b.ry += b.vy * dt;
          b.rot += b.vrot * dt;

          const p = b.age / b.life;
          const fade = p < 0.15 ? p / 0.15 : Math.max(0, 1 - (p - 0.15) / 0.85);
          const bx = b.rx * w;
          const by = b.ry * h;

          if (b.isGold) {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const gg = ctx.createRadialGradient(bx, by, 0, bx, by, b.size * 3.6);
            gg.addColorStop(0, `rgba(255, 244, 198, ${(0.92 * fade).toFixed(3)})`);
            gg.addColorStop(0.45, `rgba(255, 192, 118, ${(0.45 * fade).toFixed(3)})`);
            gg.addColorStop(1, 'rgba(255, 170, 96, 0)');
            ctx.fillStyle = gg;
            ctx.beginPath();
            ctx.arc(bx, by, b.size * 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(b.rot);
            ctx.scale(1, 0.55 + 0.35 * Math.sin(t * 3.0 + b.rot));
            ctx.fillStyle = `rgba(255, 198, 188, ${(0.88 * fade).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(0, -b.size);
            ctx.bezierCurveTo(b.size * 0.85, -b.size * 0.5, b.size * 0.75, b.size * 0.7, 0, b.size);
            ctx.bezierCurveTo(-b.size * 0.75, b.size * 0.7, -b.size * 0.85, -b.size * 0.5, 0, -b.size);
            ctx.fill();
            ctx.restore();
          }
        }
        ctx.restore();
      }

      // ---------- 7. 点击触发：湖面金色柔光涟漪 ----------
      if (this.clickRipples.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = this.clickRipples.length - 1; i >= 0; i--) {
          const r = this.clickRipples[i];
          r.age += dt;
          if (r.age < 0) continue;
          if (r.age >= r.life) {
            this.clickRipples.splice(i, 1);
            continue;
          }
          const prog = r.age / r.life;
          const eased = 1 - Math.pow(1 - prog, 2.2);
          const alpha = Math.sin(prog * Math.PI) * 0.65;
          const radX = (10 + eased * r.maxRad) * (w / 1000 + 0.45);
          const radY = radX * 0.28;
          const rx = r.rx * w;
          const ry = r.ry * h;

          ctx.strokeStyle = `rgba(255, 224, 158, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.8 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.ellipse(rx, ry, radX, radY, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // ---------- 8. 点击触发：落日极轻日晕 ----------
      if (this.sunHalos.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = this.sunHalos.length - 1; i >= 0; i--) {
          const sh = this.sunHalos[i];
          sh.age += dt;
          if (sh.age >= sh.life) {
            this.sunHalos.splice(i, 1);
            continue;
          }
          const prog = sh.age / sh.life;
          const alpha = Math.sin(prog * Math.PI) * 0.36;
          const rad = (24 + prog * 96) * (w / 1000 + 0.45);
          ctx.strokeStyle = `rgba(255, 220, 170, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(sunX, sunY, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  window.BANYAN.LivingScene = LivingScene;
})();
