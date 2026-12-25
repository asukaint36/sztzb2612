/**
 * 榕树之下 · 第一人称宏大 360° 落日漫游引擎
 * 空间升级：
 * - 你站在广阔天地的正中央（第一人称全景环视），30 块手绘木牌疏朗错落地分布在你四周整圈 360° 视野里；
 * - 同一画面内只舒展浮现约 5~7 块木牌（分近/中/远三层景深），绝不扎堆挡落日；
 * - 左右拨动画面时，一侧木牌缓缓隐出视野，另一侧不断有新月份木牌带着轻风摇摆与细红绳浮现进来，探索感拉满！
 * - 自由拖动 360° + 惯性滑行 + 双指/滚轮拉近拉远 + 点木牌自动丝滑转正贴近；
 * - 支持真实照片封面（由 tools/build.py 自动生成 memories.js）与青鸟彩蛋触发。
 */
(function () {
  window.BANYAN = window.BANYAN || {};

  const DEG2RAD = Math.PI / 180;
  const STORAGE_VIEWED_KEY = 'banyan_viewed_months_v1';
  const STORAGE_BIRD_KEY = 'banyan_bird_triggered_v1';

  const CN_MONTHS = [
    '一月', '二月', '三月', '四月', '五月', '六月',
    '七月', '八月', '九月', '十月', '十一月', '十二月',
  ];

  function normalizeAngle(deg) {
    return (((deg + 180) % 360) + 360) % 360 - 180;
  }

  /** 生成 30 个月默认占位数据（会与用户真实 memories.js 按月份自动合并覆盖） */
  function buildMergedMonths(CONFIG) {
    const palettes = [
      ['linear-gradient(150deg, #d87e70 0%, #f0bb9c 60%, #f8dec3 100%)', 'linear-gradient(150deg, #c66873 0%, #eca59b 100%)', 'linear-gradient(150deg, #bc7b5e 0%, #e9c2a0 100%)'],
      ['linear-gradient(150deg, #628e9a 0%, #a2c5cc 60%, #dae9eb 100%)', 'linear-gradient(150deg, #52768c 0%, #92b3c6 100%)', 'linear-gradient(150deg, #779ba4 0%, #c9dfe2 100%)'],
      ['linear-gradient(150deg, #678a71 0%, #a8c3ac 60%, #dfeade 100%)', 'linear-gradient(150deg, #577861 0%, #98b8a0 100%)', 'linear-gradient(150deg, #82a080 0%, #cddcc7 100%)'],
      ['linear-gradient(150deg, #ce9154 0%, #e9c292 60%, #f7e6cb 100%)', 'linear-gradient(150deg, #b97945 0%, #e2ad80 100%)', 'linear-gradient(150deg, #d6a169 0%, #f1d7b3 100%)'],
      ['linear-gradient(150deg, #9a7b9a 0%, #cab2ca 60%, #e9dde8 100%)', 'linear-gradient(150deg, #816587 0%, #b89dbb 100%)', 'linear-gradient(150deg, #aa8aa3 0%, #ddc6d7 100%)'],
      ['linear-gradient(150deg, #576f8f 0%, #91a7c2 60%, #cfd9e7 100%)', 'linear-gradient(150deg, #465d7b 0%, #829ab7 100%)', 'linear-gradient(150deg, #6b829f 0%, #b6c7db 100%)'],
    ];
    const seasons = ['盛夏', '初秋', '深秋', '初冬', '冬日', '新春', '春分', '暮春', '初夏'];
    const subCaptions = [
      '落日映过窗台的那一刻',
      '一起并肩忙完后的晚风',
      '留在相册角落里的温柔瞬间',
    ];

    const realList = window.BANYAN.MEMORIES_DATA;
    // 若已生成真实回忆数据（按用户现有文件夹逐个生成木牌），直接使用，不强行限定 30 个月
    if (Array.isArray(realList) && realList.length > 0) {
      return realList.map((real, i) => {
        const pSet = palettes[i % palettes.length];
        const season = seasons[i % seasons.length];
        const y = real.year || 0;
        const m = real.month || 0;
        const shortLabel = real.shortLabel || real.key;
        const fullTitle = real.fullTitle || real.key;
        return {
          index: i,
          key: real.key,
          year: y,
          month: m,
          shortLabel,
          cnMonth: m > 0 ? CN_MONTHS[m - 1] || `${m}月` : shortLabel.slice(0, 4),
          fullTitle,
          subtitle: real.subtitle || '',
          seasonTag: season,
          palette: pSet[0],
          text: real.text || '',
          photos:
            real.photos && real.photos.length
              ? real.photos
              : [{ bg: pSet[0], title: subCaptions[0] }],
        };
      });
    }

    const realMap = new Map();
    const [startY, startM] = CONFIG.meta.startMonth.split('.').map(Number);
    const list = [];
    for (let i = 0; i < CONFIG.meta.monthsCount; i++) {
      const totalM = startY * 12 + (startM - 1) + i;
      const y = Math.floor(totalM / 12);
      const m = (totalM % 12) + 1;
      const key = `${y}-${String(m).padStart(2, '0')}`;
      const pSet = palettes[i % palettes.length];
      const season = seasons[i % seasons.length];
      const real = realMap.get(key);

      list.push({
        index: i,
        key,
        year: y,
        month: m,
        shortLabel: `${y} · ${String(m).padStart(2, '0')}`,
        cnMonth: CN_MONTHS[m - 1] || `${m}月`,
        fullTitle: `${y} 年 ${m} 月`,
        subtitle: (real && real.subtitle) || `${season}记事`,
        seasonTag: season,
        palette: pSet[0],
        text:
          (real && real.text) ||
          `这里是 ${y} 年 ${m} 月的回忆。把照片放进 assets/photos/${key}/ 并在 private/回忆表.csv 写下那段话，双击更新素材即可呈现真实照片。`,
        photos:
          real && real.photos && real.photos.length
            ? real.photos
            : [
                { bg: pSet[0], title: subCaptions[0] },
                { bg: pSet[1], title: subCaptions[1] },
                { bg: pSet[2], title: subCaptions[2] },
              ],
      });
    }
    return list;
  }

  class Canopy3DScene {
    constructor({
      layerEl,
      skyCanvas,
      tagsRingEl,
      backSilEl,
      frontSilEl,
      birdFlightEl,
      birdToastEl,
      letterPortalEl,
      statusEl,
      particles,
      onOpenMemory,
      onOpenLetters,
    }) {
      this.CONFIG = window.BANYAN.CONFIG;
      this.ASSETS_MANIFEST = window.BANYAN.ASSETS_MANIFEST;

      this.layerEl = layerEl;
      this.skyCanvas = skyCanvas;
      this.skyCtx = skyCanvas.getContext('2d');
      this.tagsRingEl = tagsRingEl;
      this.backSilEl = backSilEl;
      this.frontSilEl = frontSilEl;
      this.birdFlightEl = birdFlightEl;
      this.birdToastEl = birdToastEl;
      this.letterPortalEl = letterPortalEl;
      this.statusEl = statusEl;
      this.particles = particles;
      this.onOpenMemory = onOpenMemory;
      this.onOpenLetters = onOpenLetters;

      this.active = false;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.vw = window.innerWidth;
      this.vh = window.innerHeight;

      this.yaw = 0;
      this.pitch = 0;
      this.zoom = this.CONFIG.canopy3d.defaultZoom;

      this.velYaw = 0;
      this.velPitch = 0;

      this.focusTarget = null;
      this.focusedIndex = -1;

      this.pointers = new Map();
      this.isDragging = false;
      this.dragMoved = false;
      this.lastSingleX = 0;
      this.lastSingleY = 0;
      this.pinchStartDist = 0;
      this.pinchStartZoom = 1;
      this.lastUserInteractTs = 0;

      // 加载去树原画落日美景图用于 360° 无缝环绕渲染
      this.panoImg = new Image();
      this.panoReady = false;
      const sunsetBg =
        this.ASSETS_MANIFEST &&
        this.ASSETS_MANIFEST.backgrounds &&
        this.ASSETS_MANIFEST.backgrounds.canopySunset;
      this.panoImg.onload = () => {
        this.panoReady = true;
      };
      this.panoImg.src =
        (sunsetBg && (sunsetBg.webp || sunsetBg.jpg)) ||
        'app/dist/scene/canopy_sunset_bg.webp';

      // 360° 柔和飘动云霭
      this.skyClouds = [
        { deg: -40, y: 0.16, w: 0.34, h: 0.08, speed: 1.5, color: [255, 208, 162], alpha: 0.18 },
        { deg: 35, y: 0.24, w: 0.3, h: 0.075, speed: 1.0, color: [246, 152, 138], alpha: 0.16 },
        { deg: 140, y: 0.19, w: 0.38, h: 0.09, speed: 1.3, color: [228, 168, 194], alpha: 0.15 },
        { deg: 245, y: 0.15, w: 0.35, h: 0.08, speed: 1.2, color: [255, 192, 154], alpha: 0.17 },
      ];

      // 湖面动态金光波纹
      this.waterRipples = [];
      for (let i = 0; i < 24; i++) {
        const depth = (i + 0.4) / 24;
        this.waterRipples.push({
          offset: Math.random() * 1200,
          depth,
          speed: 14 + depth * 24,
          phase: Math.random() * Math.PI * 2,
          isGold: i % 3 !== 0,
        });
      }

      this.months = buildMergedMonths(this.CONFIG);
      this.viewedSet = this.loadViewedSet();
      this.birdTriggeredEver = this.loadBirdTriggered();
      this.birdFlownThisVisit = false;
      this.pendingBirdFlight = false;
      this.overlayBlocked = false;
      this.tagItems = [];
      this.birdAnimating = false;
      this.staySeconds = 0;

      if (this.birdTriggeredEver && this.letterPortalEl) {
        this.letterPortalEl.classList.add('is-awakened');
      }

      this.buildSilhouettes();
      this.buildTags();
      this.resize();
      this.bindEvents();

      this.lastFrameTs = performance.now();
      this.rafLoop(this.lastFrameTs);
    }

    loadViewedSet() {
      try {
        const raw = localStorage.getItem(STORAGE_VIEWED_KEY);
        return new Set(raw ? JSON.parse(raw) : []);
      } catch {
        return new Set();
      }
    }

    loadBirdTriggered() {
      try {
        return localStorage.getItem(STORAGE_BIRD_KEY) === '1';
      } catch {
        return false;
      }
    }

    markMonthViewed(index) {
      const item = this.tagItems[index];
      if (!item) return;
      this.viewedSet.add(item.data.key);
      item.el.classList.add('is-viewed');
      try {
        localStorage.setItem(STORAGE_VIEWED_KEY, JSON.stringify([...this.viewedSet]));
      } catch {
        // 忽略无痕模式
      }
      const threshold = (this.CONFIG.easterEgg && this.CONFIG.easterEgg.triggerViewedCount) || 3;
      if (!this.birdFlownThisVisit && this.viewedSet.size >= threshold) {
        this.requestAutoBirdFlight();
      }
    }

    /** 标记当前是否有画框/信匣遮挡画面：关闭遮挡后若有待飞青鸟，立刻优雅起飞 */
    setOverlayOpen(isOpen) {
      this.overlayBlocked = isOpen;
      if (!isOpen && this.pendingBirdFlight && this.active && !this.birdFlownThisVisit) {
        this.pendingBirdFlight = false;
        window.setTimeout(() => {
          if (!this.overlayBlocked && this.active && !this.birdFlownThisVisit) {
            this.triggerBirdEasterEgg();
          }
        }, 420);
      }
    }

    requestAutoBirdFlight() {
      if (this.birdFlownThisVisit || this.birdAnimating) return;
      if (this.overlayBlocked) {
        this.pendingBirdFlight = true;
        return;
      }
      this.triggerBirdEasterEgg();
    }

    triggerBirdEasterEgg() {
      this.birdFlownThisVisit = true;
      this.birdTriggeredEver = true;
      try {
        localStorage.setItem(STORAGE_BIRD_KEY, '1');
      } catch {
        // 忽略
      }
      this.playBluebirdFlight();
    }

    setActive(isActive) {
      this.active = isActive;
      this.layerEl.setAttribute('aria-hidden', String(!isActive));
      if (isActive) {
        this.lastUserInteractTs = performance.now();
        this.renderFrame(0.016, performance.now() * 0.001);
      }
    }

    resize() {
      this.vw = window.innerWidth;
      this.vh = window.innerHeight;
      this.skyCanvas.width = Math.floor(this.vw * this.dpr);
      this.skyCanvas.height = Math.floor(this.vh * this.dpr);
      this.skyCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    buildSilhouettes() {
      this.backSilEl.innerHTML = `
        <svg viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;">
          <defs>
            <linearGradient id="vineTopSoft" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#3c222d" stop-opacity="0.44"/>
              <stop offset="100%" stop-color="#3c222d" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <path d="M0,0 L280,0 Q185,52 90,70 Q36,84 0,104 Z" fill="#3b202b" opacity="0.32"/>
          <path d="M1200,0 L920,0 Q1015,54 1110,72 Q1165,86 1200,108 Z" fill="#3b202b" opacity="0.32"/>
          <g stroke="url(#vineTopSoft)" stroke-width="2" fill="none" stroke-linecap="round">
            <path d="M96,42 Q88,180 102,320"/>
            <path d="M142,36 Q152,160 138,265"/>
            <path d="M1088,46 Q1098,185 1082,325"/>
            <path d="M1044,38 Q1034,150 1048,255"/>
          </g>
        </svg>
      `;
      this.frontSilEl.innerHTML = '';
    }

    /**
     * 第一人称宏大全景分布：
     * 30 块木牌均匀疏朗地分布在整圈 360°（每块间隔 12°），
     * 按近 / 中 / 远三层真实景深（depthLayer）与错落高度（yFrac）悬挂在天幕下，
     * 拨动视野时自然从一侧出现、另一侧隐去，彻底告别“小转盘”拥挤感！
     */
    buildTags() {
      const tagAssets = (this.ASSETS_MANIFEST && this.ASSETS_MANIFEST.tags) || {};
      const frontUrl = (tagAssets.front && tagAssets.front.webp) || 'app/dist/scene/tag_front.webp';
      const leftUrl = (tagAssets.left && tagAssets.left.webp) || frontUrl;
      const rightUrl = (tagAssets.right && tagAssets.right.webp) || frontUrl;
      const sideUrl = (tagAssets.side && tagAssets.side.webp) || rightUrl;

      this.spriteUrls = { front: frontUrl, left: leftUrl, right: rightUrl, side: sideUrl };

      const { swayDurationRange } = this.CONFIG.tags;
      // 三层景深：近景（清晰大方、视差快）、中景（温润舒展）、远景（小巧轻柔融入霞光）
      const depthConfigs = [
        { scale: 1.06, parallax: 1.18, opacityMax: 1.0, zBase: 70, yRange: [-0.14, 0.1] },
        { scale: 0.88, parallax: 0.96, opacityMax: 0.94, zBase: 46, yRange: [-0.24, 0.04] },
        { scale: 0.72, parallax: 0.78, opacityMax: 0.78, zBase: 24, yRange: [-0.30, -0.04] },
      ];

      this.tagsRingEl.innerHTML = '';
      this.tagItems = [];

      const total = this.months.length;
      const stepDeg = 360 / total; // 30 块 -> 每 12° 一块，单屏 ~68° 视野里恰好舒展出现 5~6 块！

      this.months.forEach((data, i) => {
        const pseudo = Math.sin((i + 1) * 12.9898) * 43758.5453;
        const frac = pseudo - Math.floor(pseudo);
        const pseudo2 = Math.sin((i + 1) * 78.233) * 19341.123;
        const frac2 = pseudo2 - Math.floor(pseudo2);

        // 交替错开三层景深，让相邻月份高低远近绝不打架、极其耐看
        const depthIdx = [0, 2, 1, 0, 1, 2][i % 6];
        const dc = depthConfigs[depthIdx];

        const angleDeg = (i * stepDeg + (frac - 0.5) * 3.8) % 360;
        const yFrac = dc.yRange[0] + frac2 * (dc.yRange[1] - dc.yRange[0]);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `wish-tag wish-tag--depth-${depthIdx}`;
        if (this.viewedSet.has(data.key)) {
          btn.classList.add('is-viewed');
        }
        btn.dataset.index = String(i);
        btn.dataset.angleSprite = 'front';
        btn.setAttribute('aria-label', `${data.fullTitle}回忆木牌`);

        const swayDur =
          swayDurationRange[0] + frac * (swayDurationRange[1] - swayDurationRange[0]);
        const swayDelay = -frac2 * 4.5;
        const swayAmp = 2.0 + frac * 2.2;

        btn.style.setProperty('--sway-dur', `${swayDur.toFixed(2)}s`);
        btn.style.setProperty('--sway-delay', `${swayDelay.toFixed(2)}s`);
        btn.style.setProperty('--sway-amp', `${swayAmp.toFixed(2)}deg`);

        const firstPhoto = data.photos && data.photos[0];
        const coverSrc = firstPhoto && (firstPhoto.thumb || firstPhoto.src);
        const slotHtml = coverSrc
          ? `<img class="wish-tag__cover-img" src="${coverSrc}" alt="" draggable="false" />`
          : `<span class="wish-tag__vertical-month">${data.cnMonth}</span>
             <span class="wish-tag__mini-seal">忆</span>`;

        const ropeGradId = `ropeGrad_${i}`;
        btn.innerHTML = `
          <div class="wish-tag__sway">
            <svg class="wish-tag__sky-string" viewBox="0 0 198 420" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="${ropeGradId}" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stop-color="#b43426" stop-opacity="1" />
                  <stop offset="28%" stop-color="#a83024" stop-opacity="0.92" />
                  <stop offset="68%" stop-color="#9e322a" stop-opacity="0.45" />
                  <stop offset="100%" stop-color="#9e322a" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path d="M 84.5 420 C 82 355, 86 285, 99 225 L 99 0" fill="none" stroke="url(#${ropeGradId})" stroke-width="6.2" stroke-linecap="round" />
              <path d="M 112.5 420 C 115 355, 111 285, 99 225 L 99 0" fill="none" stroke="url(#${ropeGradId})" stroke-width="6.2" stroke-linecap="round" />
            </svg>
            <img class="wish-tag__img" src="${frontUrl}" alt="" draggable="false" />
            <div class="wish-tag__photo-slot" style="background:${data.palette};">
              ${slotHtml}
            </div>
            <span class="wish-tag__label">${data.shortLabel}</span>
          </div>
        `;

        const imgEl = btn.querySelector('.wish-tag__img');
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.dragMoved) return;
          this.handleTagClick(i);
        });

        this.tagsRingEl.appendChild(btn);
        this.tagItems.push({
          index: i,
          angleDeg,
          yFrac,
          depthCfg: dc,
          data,
          el: btn,
          imgEl,
          currentSpriteKey: 'front',
        });
      });
    }

    handleTagClick(index) {
      const item = this.tagItems[index];
      if (!item) return;

      if (this.focusedIndex === index) {
        this.markMonthViewed(index);
        if (this.onOpenMemory) {
          this.onOpenMemory(index);
        }
        return;
      }

      this.focusOnIndex(index);
    }

    focusOnIndex(index) {
      const item = this.tagItems[index];
      if (!item) return;

      this.tagItems.forEach((it) => it.el.classList.remove('is-focused'));
      item.el.classList.add('is-focused');
      this.focusedIndex = index;

      const delta = normalizeAngle(item.angleDeg - this.yaw);
      const targetYaw = this.yaw + delta;
      const targetPitch = Math.max(
        this.CONFIG.canopy3d.minPitch,
        Math.min(this.CONFIG.canopy3d.maxPitch, -item.yFrac * this.vh * 0.55)
      );

      this.focusTarget = {
        index,
        yaw: targetYaw,
        pitch: targetPitch,
        zoom: 1.38,
      };
      this.velYaw = 0;
      this.velPitch = 0;
      this.lastUserInteractTs = performance.now();

      this.updateStatusText(`已贴近 ${item.data.fullTitle} · 再点一次展开画框，点空白处继续探索`);
    }

    clearFocus(restoreZoom = false) {
      if (this.focusedIndex >= 0 && this.tagItems[this.focusedIndex]) {
        this.tagItems[this.focusedIndex].el.classList.remove('is-focused');
      }
      this.focusedIndex = -1;
      this.focusTarget = restoreZoom
        ? {
            index: -1,
            yaw: this.yaw,
            pitch: 0,
            zoom: this.CONFIG.canopy3d.defaultZoom,
          }
        : null;
      this.updateStatusText('左右拨动 360° 探索落日回忆 · 双指或滚轮缩放 · 点木牌细看');
    }

    zoomBy(factor) {
      this.focusTarget = null;
      this.lastUserInteractTs = performance.now();
      this.zoom = Math.max(
        this.CONFIG.canopy3d.minZoom,
        Math.min(this.CONFIG.canopy3d.maxZoom, this.zoom * factor)
      );
    }

    updateStatusText(text) {
      if (this.statusEl) {
        this.statusEl.textContent = text;
      }
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize(), { passive: true });

      const el = this.layerEl;

      el.addEventListener('pointerdown', (e) => {
        if (!this.active) return;
        if (e.target.closest('.canopy-hud') || e.target.closest('.letter-portal')) return;

        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this.lastUserInteractTs = performance.now();
        this.dragMoved = false;

        if (this.pointers.size === 1) {
          this.isDragging = true;
          this.lastSingleX = e.clientX;
          this.lastSingleY = e.clientY;
          this.velYaw = 0;
          this.velPitch = 0;
          this.focusTarget = null;
          el.classList.add('is-dragging');
        } else if (this.pointers.size === 2) {
          this.isDragging = false;
          this.focusTarget = null;
          const pts = [...this.pointers.values()];
          this.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          this.pinchStartZoom = this.zoom;
        }
      });

      window.addEventListener('pointermove', (e) => {
        if (!this.active || !this.pointers.has(e.pointerId)) return;
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this.lastUserInteractTs = performance.now();

        if (this.pointers.size === 1 && this.isDragging) {
          const dx = e.clientX - this.lastSingleX;
          const dy = e.clientY - this.lastSingleY;
          this.lastSingleX = e.clientX;
          this.lastSingleY = e.clientY;

          if (Math.hypot(dx, dy) > 3) {
            this.dragMoved = true;
            if (this.focusedIndex >= 0) {
              this.clearFocus(false);
            }
          }

          // 第一人称环视灵敏度：拨动顺手丝滑，探索感极佳
          const sensitivity = 0.14 / Math.sqrt(this.zoom);
          const deltaYaw = -dx * sensitivity;
          this.yaw += deltaYaw;
          this.pitch = Math.max(
            this.CONFIG.canopy3d.minPitch,
            Math.min(this.CONFIG.canopy3d.maxPitch, this.pitch + dy * 0.55)
          );
          this.velYaw = deltaYaw;
          this.velPitch = dy * 0.4;
          if (this.particles) this.particles.nudgeByYawDelta(deltaYaw * 1.4);
        } else if (this.pointers.size === 2) {
          this.dragMoved = true;
          const pts = [...this.pointers.values()];
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.pinchStartDist > 8) {
            const ratio = dist / this.pinchStartDist;
            this.zoom = Math.max(
              this.CONFIG.canopy3d.minZoom,
              Math.min(this.CONFIG.canopy3d.maxZoom, this.pinchStartZoom * ratio)
            );
          }
        }
      });

      const endPointer = (e) => {
        if (!this.pointers.has(e.pointerId)) return;
        this.pointers.delete(e.pointerId);
        if (this.pointers.size === 0) {
          this.isDragging = false;
          el.classList.remove('is-dragging');
        } else if (this.pointers.size === 1) {
          const [pt] = this.pointers.values();
          this.lastSingleX = pt.x;
          this.lastSingleY = pt.y;
          this.isDragging = true;
        }
      };

      window.addEventListener('pointerup', endPointer);
      window.addEventListener('pointercancel', endPointer);

      el.addEventListener('click', (e) => {
        if (!this.active || this.dragMoved) return;
        if (
          e.target.closest('.wish-tag') ||
          e.target.closest('.canopy-hud') ||
          e.target.closest('.letter-portal')
        ) {
          return;
        }
        if (this.focusedIndex >= 0) {
          this.clearFocus(true);
        }
      });

      el.addEventListener(
        'wheel',
        (e) => {
          if (!this.active) return;
          e.preventDefault();
          this.focusTarget = null;
          this.lastUserInteractTs = performance.now();
          const factor = e.deltaY > 0 ? 0.91 : 1.1;
          this.zoom = Math.max(
            this.CONFIG.canopy3d.minZoom,
            Math.min(this.CONFIG.canopy3d.maxZoom, this.zoom * factor)
          );
        },
        { passive: false }
      );

      if (this.letterPortalEl) {
        this.letterPortalEl.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.onOpenLetters) this.onOpenLetters();
        });
      }
    }

    /**
     * 电影级 3D 纵深青鸟飞掠镜头（约 4.8 秒）：
     * 1. 破霞入画：从左远方落日深处由小变大展翅飞进屏幕；
     * 2. 掠过眼前：迎面大近景轻盈滑翔过视野中央，同时撒下暖金星尘点亮右下角「青鸟信匣」；
     * 3. 振翅远去：折翼向右上方远空晚霞越飞越小，温柔消融在落日云海里。
     */
    playBluebirdFlight() {
      if (this.birdAnimating || !this.birdFlightEl) return;
      this.birdAnimating = true;
      this.birdFlightEl.classList.add('is-flying');

      const startTime = performance.now();
      const duration = 4800;
      const w = this.vw;
      const h = this.vh;

      // 两段无缝拼接的优雅三维弧线：
      // 段 A（0 ~ 0.48）：左远方晚霞 -> 画面中央偏左前方（大近景迎面掠过）
      const a0 = { x: -w * 0.14, y: h * 0.34 };
      const a1 = { x: w * 0.14, y: h * 0.56 };
      const a2 = { x: w * 0.36, y: h * 0.46 };
      const mid = { x: w * 0.52, y: h * 0.44 };

      // 段 B（0.48 ~ 1.0）：视野中央近景 -> 优雅盘旋上扬 -> 飞向右上方遥远天际
      const b1 = { x: w * 0.7, y: h * 0.42 };
      const b2 = { x: w * 0.86, y: h * 0.24 };
      const b3 = { x: w * 0.96, y: h * 0.11 };

      const evalCubic = (p0, p1, p2, p3, t) => {
        const u = 1 - t;
        return {
          x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
          y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
        };
      };

      let prevX = a0.x;
      let prevY = a0.y;
      let awakenedNotified = false;
      let lastTrailTs = 0;

      const step = (now) => {
        const tRaw = Math.min((now - startTime) / duration, 1);

        let pos;
        let scale;
        let opacity = 1;

        if (tRaw <= 0.48) {
          // 破霞飞近眼前：先轻快入画，到眼前略微放缓滑翔（电影慢镜感）
          const u = tRaw / 0.48;
          const eased = 1 - Math.pow(1 - u, 2.1);
          pos = evalCubic(a0, a1, a2, mid, eased);
          scale = 0.34 + eased * 1.48; // 0.34 -> 1.82（清晰大近景掠过眼前！）
          opacity = u < 0.15 ? u / 0.15 : 1;
        } else {
          // 振翅向远方天际飞去：由大近景丝滑缩小，远去消失在晚霞深处
          const u = (tRaw - 0.48) / 0.52;
          const eased = u * u * (3 - 2 * u);
          pos = evalCubic(mid, b1, b2, b3, eased);
          scale = 1.82 * Math.pow(1 - eased, 1.35) + 0.14; // 1.82 -> 0.14
          opacity = u > 0.72 ? Math.max(0, 1 - (u - 0.72) / 0.28) : 1;
        }

        // 在青鸟掠过眼前最高光时刻（tRaw ≈ 0.48），点亮右下角青鸟信匣并弹出温柔小字！
        if (!awakenedNotified && tRaw >= 0.46) {
          awakenedNotified = true;
          if (this.letterPortalEl) {
            this.letterPortalEl.classList.add('is-awakened');
          }
          if (this.birdToastEl) {
            this.birdToastEl.classList.add('is-visible');
            setTimeout(() => this.birdToastEl.classList.remove('is-visible'), 4200);
          }
        }

        const dx = pos.x - prevX;
        const dy = pos.y - prevY;
        prevX = pos.x;
        prevY = pos.y;

        // 原图青鸟朝左飞，向右飞时水平翻转朝右；机翼随爬升/俯冲柔和倾斜
        const facingRight = dx >= -0.05 ? -1 : 1;
        const rawTilt = Math.atan2(dy, Math.abs(dx) + 0.5) * (180 / Math.PI);
        const tilt = Math.max(-24, Math.min(20, rawTilt * 0.55));
        // 轻微上下振翅浮沉
        const bobY = Math.sin(tRaw * Math.PI * 12) * (5 * Math.min(scale, 1.2));

        // 实时撒下暖金翎羽星尘尾迹
        if (this.particles && now - lastTrailTs > 36 && opacity > 0.2) {
          lastTrailTs = now;
          this.particles.emitBirdTrail(pos.x, pos.y + bobY, scale > 1.1 ? 3 : 1);
        }

        const renderX = pos.x - 64;
        const renderY = pos.y + bobY - 52;
        this.birdFlightEl.style.opacity = opacity.toFixed(3);
        this.birdFlightEl.style.transform = `translate3d(${renderX.toFixed(1)}px, ${renderY.toFixed(
          1
        )}px, 0) scale(${(scale * facingRight).toFixed(3)}, ${scale.toFixed(3)}) rotate(${(
          tilt * facingRight
        ).toFixed(1)}deg)`;

        if (tRaw < 1) {
          requestAnimationFrame(step);
        } else {
          this.birdFlightEl.classList.remove('is-flying');
          this.birdFlightEl.style.opacity = '0';
          this.birdAnimating = false;
        }
      };

      requestAnimationFrame(step);
    }

    /** 绘制原画去树版 360° 无缝落日美景 + 流动晚霞云霭 + 粼粼湖面波光 */
    draw360SunsetBackdrop(t, dt) {
      const ctx = this.skyCtx;
      const w = this.vw;
      const h = this.vh;

      if (this.panoReady) {
        // 随着缩放（拉近/拉远）背景天幕也做极柔和的远景微缩放，增强真实空间感
        const bgZoom = 1.12 + (this.zoom - 1) * 0.08;
        const drawH = h * bgZoom;
        const tileW = Math.max(
          w * 1.4,
          drawH * (this.panoImg.naturalWidth / this.panoImg.naturalHeight)
        );
        const yOffset = (h - drawH) * 0.5 + this.pitch * 0.22;

        const normYaw = ((this.yaw % 360) + 360) % 360;
        const shiftX = -((normYaw / 360) * tileW);

        let startX = shiftX % tileW;
        if (startX > 0) startX -= tileW;
        for (let x = startX; x < w; x += tileW) {
          ctx.drawImage(this.panoImg, x, yOffset, tileW + 1, drawH);
        }
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#5a3a56');
        g.addColorStop(0.5, '#d8856c');
        g.addColorStop(1, '#4c384e');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // 叠加柔和流动水彩云霭
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const c of this.skyClouds) {
        c.deg = (c.deg + c.speed * dt) % 360;
        const rel = normalizeAngle(c.deg - this.yaw);
        if (Math.abs(rel) > 105) continue;
        const cx = w * 0.5 + (rel / 72) * w * 0.68;
        const cy = h * c.y + this.pitch * 0.16 + Math.sin(t * 0.45 + c.deg) * 6;
        const rx = w * c.w;
        const ry = h * c.h;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / Math.max(1, rx));
        const cg = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        cg.addColorStop(0, `rgba(${c.color[0]}, ${c.color[1]}, ${c.color[2]}, ${c.alpha})`);
        cg.addColorStop(1, `rgba(${c.color[0]}, ${c.color[1]}, ${c.color[2]}, 0)`);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 叠加湖面区域粼粼流淌的落日水光波纹
      const waterTop = h * 0.65 + this.pitch * 0.22;
      if (waterTop < h) {
        const waterH = h - waterTop;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, waterTop, w, waterH);
        ctx.clip();
        ctx.globalCompositeOperation = 'screen';

        for (const r of this.waterRipples) {
          const wy = waterTop + r.depth * waterH * 0.94 + Math.cos(t * 1.1 + r.phase) * 1.3;
          const span = w + 180;
          const wx = (((r.offset + t * r.speed - this.yaw * 5.2) % span) + span) % span - 90;
          const shimmer = 0.5 + 0.5 * Math.sin(t * 2.0 + r.phase);
          const halfW = (24 + r.depth * 62) * (0.7 + 0.3 * shimmer);
          const a = (r.isGold ? 0.28 : 0.16) * (0.4 + 0.6 * shimmer);

          const rg = ctx.createLinearGradient(wx - halfW, wy, wx + halfW, wy);
          rg.addColorStop(0, 'rgba(255, 224, 168, 0)');
          rg.addColorStop(
            0.5,
            r.isGold
              ? `rgba(255, 238, 192, ${a.toFixed(3)})`
              : `rgba(248, 194, 186, ${a.toFixed(3)})`
          );
          rg.addColorStop(1, 'rgba(255, 224, 168, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.ellipse(wx, wy, halfW, 1.1 + r.depth * 2.1, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    renderFrame(dt, t) {
      if (!this.active) return;

      const now = performance.now();

      if (!this.birdFlownThisVisit && !this.overlayBlocked) {
        this.staySeconds += dt;
        const limit = (this.CONFIG.easterEgg && this.CONFIG.easterEgg.triggerStaySeconds) || 20;
        if (this.staySeconds >= limit) {
          this.requestAutoBirdFlight();
        }
      }

      if (this.focusTarget) {
        const ease = 1 - Math.exp(-7.5 * dt);
        const prevYaw = this.yaw;
        this.yaw += (this.focusTarget.yaw - this.yaw) * ease;
        this.pitch += (this.focusTarget.pitch - this.pitch) * ease;
        this.zoom += (this.focusTarget.zoom - this.zoom) * ease;
        if (this.particles) this.particles.nudgeByYawDelta((this.yaw - prevYaw) * 1.4);

        if (
          Math.abs(this.focusTarget.yaw - this.yaw) < 0.08 &&
          Math.abs(this.focusTarget.zoom - this.zoom) < 0.004 &&
          this.focusTarget.index === -1
        ) {
          this.focusTarget = null;
        }
      } else if (!this.isDragging && this.pointers.size === 0) {
        if (Math.abs(this.velYaw) > 0.012 || Math.abs(this.velPitch) > 0.05) {
          const friction = Math.pow(this.CONFIG.canopy3d.inertiaFriction, dt * 60);
          this.yaw += this.velYaw;
          this.pitch = Math.max(
            this.CONFIG.canopy3d.minPitch,
            Math.min(this.CONFIG.canopy3d.maxPitch, this.pitch + this.velPitch)
          );
          if (this.particles) this.particles.nudgeByYawDelta(this.velYaw * 1.4);
          this.velYaw *= friction;
          this.velPitch *= friction;
        } else if (
          this.focusedIndex < 0 &&
          this.CONFIG.canopy3d.idleSpinDegPerSec > 0 &&
          now - this.lastUserInteractTs > 4500
        ) {
          const step = this.CONFIG.canopy3d.idleSpinDegPerSec * 0.55 * dt;
          this.yaw += step;
          if (this.particles) this.particles.nudgeByYawDelta(step * 1.4);
        }
      }

      // 1. 绘制 360° 原画落日美景 + 流云 + 水波
      this.draw360SunsetBackdrop(t, dt);

      // 2. 顶部极淡气根视差
      const backShift = -Math.sin(this.yaw * DEG2RAD) * 18;
      this.backSilEl.style.transform = `translate3d(${backShift.toFixed(1)}px, ${(
        this.pitch * 0.14
      ).toFixed(1)}px, 0)`;

      // 3. 第一人称宏大 360° 视野投影：
      // 视角宽（halfFovDeg）随 zoom 平滑缩放：拉远视野更阔（看到更多牌），拉近视野聚焦（眼前的牌放大清晰）
      const isPortrait = this.vh > this.vw;
      const baseHalfFov = isPortrait ? 31 : 44; // 手机单屏约 62° 视野（5~6块牌），电脑约 88° 视野（7~8块牌）
      const halfFov = baseHalfFov / Math.pow(this.zoom, 0.72);
      const fadeMargin = halfFov + 14;
      const responsiveScale = isPortrait ? Math.min(1.05, this.vw / 380) : Math.min(1.18, this.vh / 720);

      for (const item of this.tagItems) {
        const relDeg = normalizeAngle(item.angleDeg - this.yaw);
        const absRel = Math.abs(relDeg);

        // 超出当前视野扇区一定范围后自然隐藏消失（零重绘浪费，探索感极强！）
        if (absRel > fadeMargin) {
          if (item.el.style.display !== 'none') {
            item.el.style.display = 'none';
          }
          continue;
        }
        if (item.el.style.display === 'none') {
          item.el.style.display = '';
        }

        const dc = item.depthCfg;
        // 水平位置：以人眼为圆心的宽阔弧面投影（乘上近/中/远景视差倍率，产生绝妙的层次错动！）
        const normX = (relDeg / halfFov) * dc.parallax;
        const screenX = normX * (this.vw * 0.52);

        // 轻微球面弧度下垂：视线边缘的木牌微微抬升/舒展，呈现宏大穹顶弧感
        const arcLift = Math.cos(Math.min(Math.PI * 0.48, (absRel / fadeMargin) * Math.PI * 0.45));
        const screenY =
          item.yFrac * this.vh * (0.88 + this.zoom * 0.14) +
          this.pitch * (0.52 + dc.parallax * 0.25) -
          (1 - arcLift) * 34;

        // 靠近视野中央的牌自然更饱满，靠近边缘时柔和缩小淡出
        const edgeFade =
          absRel <= halfFov * 0.82
            ? 1
            : Math.max(0, 1 - (absRel - halfFov * 0.82) / (fadeMargin - halfFov * 0.82));
        const visualScale =
          dc.scale *
          responsiveScale *
          Math.pow(this.zoom, 0.78) *
          (0.88 + 0.12 * arcLift);
        const opacity = dc.opacityMax * Math.pow(edgeFade, 1.35);

        // 根据视线水平偏角智能切换你画的 正面 / 微左 / 微右 / 侧视 透明木牌！
        let spriteKey = 'front';
        if (absRel >= 13 && absRel < 34) {
          spriteKey = relDeg < 0 ? 'left' : 'right';
        } else if (absRel >= 34) {
          spriteKey = 'side';
        }
        if (item.currentSpriteKey !== spriteKey) {
          item.currentSpriteKey = spriteKey;
          item.imgEl.src = this.spriteUrls[spriteKey];
          item.el.dataset.angleSprite = spriteKey;
        }

        const zIndex = Math.round(dc.zBase + arcLift * 14);
        item.el.style.zIndex = String(zIndex);
        item.el.style.opacity = opacity.toFixed(3);
        item.el.style.pointerEvents = opacity > 0.35 ? 'auto' : 'none';
        item.el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(
          1
        )}px, 0) scale(${visualScale.toFixed(3)})`;
      }
    }

    rafLoop(now) {
      const dt = Math.min((now - this.lastFrameTs) / 1000, 0.05);
      this.lastFrameTs = now;
      if (this.active) {
        this.renderFrame(dt, now * 0.001);
      }
      requestAnimationFrame((t) => this.rafLoop(t));
    }
  }

  window.BANYAN.Canopy3DScene = Canopy3DScene;
})();
