/**
 * 主入口控制器（全站沉浸黄昏古榕树主画面）
 * - 点击底部「长日将尽，回首」或轻触树冠 -> 枝头拂落花瓣与金光 -> 透明画框随机展开一条回忆（洗牌不重复）
 * - 轻触树下湖面 -> 落点荡开金色柔光涟漪 -> 透明画框随机展开一条回忆
 * - 点击左侧落日太阳（无文字隐藏入口） -> 横向全部回忆时光画廊
 * - 点击大树树洞（克制流光溢彩，唯一看信入口） -> 私密信匣
 */
(function () {
  const {
    CONFIG,
    ASSETS_MANIFEST,
    LivingScene,
    AtmosphereParticles,
    BgmPlayer,
    MemoryGallery,
    LetterBox,
  } = window.BANYAN || {};

  if (!CONFIG || !ASSETS_MANIFEST) {
    console.error('配置文件或资源清单未加载，请先运行 python tools/build.py');
    return;
  }

  const STORAGE_VIEWED_KEY = 'banyan_viewed_memories_v2';

  const overviewArtBoxEl = document.getElementById('overview-art-box');
  const livingCanvasEl = document.getElementById('living-canvas');
  const bgBlurWebpEl = document.getElementById('bg-blur-webp');
  const bgBlurImgEl = document.getElementById('bg-blur-img');
  const bgMainWebpEl = document.getElementById('bg-main-webp');
  const bgMainImgEl = document.getElementById('bg-main-img');
  const sunsetGlowEl = document.getElementById('sunset-glow');
  const overviewHoleGlowEl = document.getElementById('overview-hole-glow');
  const sunHotspotEl = document.getElementById('overview-sun-hotspot');
  const canopyHotspotEl = document.getElementById('overview-canopy-hotspot');
  const waterHotspotEl = document.getElementById('overview-water-hotspot');
  const captionSubtitleEl = document.getElementById('caption-subtitle');
  const btnEnterRandomEl = document.getElementById('btn-enter-canopy');

  const allModalEl = document.getElementById('all-memories-modal');
  const allTrackEl = document.getElementById('all-memories-track');

  let currentBgKey = '';
  let triggerLockTimer = 0;
  let allMemoriesOpen = false;

  const livingScene = new LivingScene(livingCanvasEl);

  /** 构建回忆列表（直接使用用户现有全部文件夹，不改名不合并） */
  function buildMemoryList() {
    const palettes = [
      'linear-gradient(150deg, #d87e70 0%, #f0bb9c 60%, #f8dec3 100%)',
      'linear-gradient(150deg, #628e9a 0%, #a2c5cc 60%, #dae9eb 100%)',
      'linear-gradient(150deg, #678a71 0%, #a8c3ac 60%, #dfeade 100%)',
      'linear-gradient(150deg, #ce9154 0%, #e9c292 60%, #f7e6cb 100%)',
      'linear-gradient(150deg, #9a7b9a 0%, #cab2ca 60%, #e9dde8 100%)',
      'linear-gradient(150deg, #576f8f 0%, #91a7c2 60%, #cfd9e7 100%)',
    ];
    const realList = window.BANYAN.MEMORIES_DATA;
    if (!Array.isArray(realList) || !realList.length) {
      return [];
    }
    return realList.map((real, i) => ({
      index: i,
      key: real.key,
      year: real.year || 0,
      month: real.month || 0,
      shortLabel: real.shortLabel || real.key,
      fullTitle: real.fullTitle || real.key,
      subtitle: real.subtitle || '',
      palette: palettes[i % palettes.length],
      text: real.text || '',
      photos:
        real.photos && real.photos.length
          ? real.photos
          : [{ bg: palettes[i % palettes.length], title: real.fullTitle || real.key }],
    }));
  }

  /** Fisher-Yates 洗牌不重复随机队列 */
  class ShuffleDeck {
    constructor(count) {
      this.count = count;
      this.queue = [];
      this.lastIndex = -1;
    }

    refill() {
      this.queue = [];
      for (let i = 0; i < this.count; i++) {
        this.queue.push(i);
      }
      for (let i = this.queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = this.queue[i];
        this.queue[i] = this.queue[j];
        this.queue[j] = tmp;
      }
      // 避免新一轮第一条正好和上一轮最后一条重复
      if (this.queue.length > 1 && this.queue[0] === this.lastIndex) {
        const swapIdx = 1 + Math.floor(Math.random() * (this.queue.length - 1));
        const tmp = this.queue[0];
        this.queue[0] = this.queue[swapIdx];
        this.queue[swapIdx] = tmp;
      }
    }

    next() {
      if (this.count <= 0) return -1;
      if (!this.queue.length) {
        this.refill();
      }
      const idx = this.queue.shift();
      this.lastIndex = idx;
      return idx;
    }
  }

  function loadViewedSet() {
    try {
      const raw = localStorage.getItem(STORAGE_VIEWED_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  function saveViewedSet(set) {
    try {
      localStorage.setItem(STORAGE_VIEWED_KEY, JSON.stringify([...set]));
    } catch {
      // 忽略无痕模式
    }
  }

  function preventNativeZoom() {
    document.addEventListener(
      'gesturestart',
      (e) => {
        e.preventDefault();
      },
      { passive: false }
    );
    document.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length > 1) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
  }

  function updateOverviewLayout() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isPortrait = vh > vw;

    const { landscape, portrait } = ASSETS_MANIFEST.backgrounds || {};
    let selectedKey = isPortrait ? 'portrait' : 'landscape';
    let selectedAsset = isPortrait ? portrait : landscape;

    if (!selectedAsset) {
      selectedKey = isPortrait ? 'landscape' : 'portrait';
      selectedAsset = isPortrait ? landscape : portrait;
    }
    if (!selectedAsset) return;

    if (currentBgKey !== selectedKey) {
      currentBgKey = selectedKey;
      bgMainWebpEl.srcset = selectedAsset.webp;
      bgMainImgEl.src = selectedAsset.jpg;
      bgBlurWebpEl.srcset = selectedAsset.webp;
      bgBlurImgEl.src = selectedAsset.jpg;
    }

    const imgRatio = selectedAsset.width / selectedAsset.height;
    const viewRatio = vw / vh;

    overviewArtBoxEl.classList.remove('has-side-feather', 'has-vertical-feather');

    let boxW = vw;
    let boxH = vh;
    if (viewRatio > imgRatio + 0.02) {
      boxH = vh;
      boxW = vh * imgRatio;
      overviewArtBoxEl.classList.add('has-side-feather');
    } else if (viewRatio < imgRatio - 0.02) {
      boxW = vw;
      boxH = vw / imgRatio;
      overviewArtBoxEl.classList.add('has-vertical-feather');
    }

    overviewArtBoxEl.style.width = `${Math.ceil(boxW)}px`;
    overviewArtBoxEl.style.height = `${Math.ceil(boxH)}px`;

    livingScene.setLayout(boxW, boxH, selectedKey);

    const glow = CONFIG.scene.sunsetGlow;
    const sunPos = selectedKey === 'portrait' ? glow.portrait : glow.landscape;
    if (glow && glow.enabled && sunPos) {
      sunsetGlowEl.style.background = `radial-gradient(circle at ${sunPos.x}% ${sunPos.y}%, ${
        glow.colorInner
      } 0%, ${glow.colorMid} ${sunPos.radius * 0.55}%, ${glow.colorOuter} ${sunPos.radius}%)`;
      sunsetGlowEl.style.mixBlendMode = glow.blendMode || 'soft-light';
      sunsetGlowEl.style.opacity = String(glow.opacity ?? 0.2);
    }

    // 精准对齐四大自然交互热区（与横/竖屏原画 1:1 贴合）
    if (selectedKey === 'portrait') {
      overviewHoleGlowEl.style.left = '42.8%';
      overviewHoleGlowEl.style.top = '50.2%';
      if (sunHotspotEl) {
        sunHotspotEl.style.left = `${sunPos ? sunPos.x : 11.5}%`;
        sunHotspotEl.style.top = `${sunPos ? sunPos.y : 35}%`;
      }
      if (canopyHotspotEl) {
        canopyHotspotEl.style.left = '20%';
        canopyHotspotEl.style.top = '10%';
        canopyHotspotEl.style.width = '76%';
        canopyHotspotEl.style.height = '37%';
      }
      if (waterHotspotEl) {
        waterHotspotEl.style.left = '0%';
        waterHotspotEl.style.top = '53%';
        waterHotspotEl.style.width = '100%';
        waterHotspotEl.style.height = '47%';
      }
    } else {
      overviewHoleGlowEl.style.left = '43.2%';
      overviewHoleGlowEl.style.top = '60.5%';
      if (sunHotspotEl) {
        sunHotspotEl.style.left = `${sunPos ? sunPos.x : 17.5}%`;
        sunHotspotEl.style.top = `${sunPos ? sunPos.y : 30}%`;
      }
      if (canopyHotspotEl) {
        canopyHotspotEl.style.left = '24%';
        canopyHotspotEl.style.top = '5%';
        canopyHotspotEl.style.width = '70%';
        canopyHotspotEl.style.height = '51%';
      }
      if (waterHotspotEl) {
        waterHotspotEl.style.left = '0%';
        waterHotspotEl.style.top = '66.5%';
        waterHotspotEl.style.width = '100%';
        waterHotspotEl.style.height = '33.5%';
      }
    }
  }

  function safePushState(state) {
    try {
      if (window.location.protocol !== 'file:') {
        history.pushState(state, '');
      }
    } catch {
      // 忽略 file:// 协议限制
    }
  }

  function init() {
    document.title = CONFIG.meta.title;
    captionSubtitleEl.textContent = CONFIG.meta.subtitle;

    preventNativeZoom();
    updateOverviewLayout();
    livingScene.start();

    window.addEventListener('resize', updateOverviewLayout, { passive: true });
    window.addEventListener('orientationchange', () => {
      setTimeout(updateOverviewLayout, 120);
    });

    const particles = new AtmosphereParticles(document.getElementById('particles-canvas'));
    particles.start();

    if (BgmPlayer) {
      window.BANYAN.bgmPlayer = new BgmPlayer(document.getElementById('btn-bgm-toggle'));
    }

    const memories = buildMemoryList();
    const deck = new ShuffleDeck(memories.length);
    const viewedSet = loadViewedSet();

    // 初始化私密信匣（唯一入口：点击树洞）
    const letterBox = new LetterBox({
      modalEl: document.getElementById('letter-modal'),
      onClose: () => {},
    });

    // 初始化透明描金画框（支持多照滑动 + 视频播放 + 再拾一段随机切换）
    const gallery = new MemoryGallery({
      modalEl: document.getElementById('memory-gallery'),
      frameEl: document.getElementById('gallery-frame'),
      viewportEl: document.getElementById('gallery-viewport'),
      photoCurrentEl: document.getElementById('gallery-photo-current'),
      photoExitEl: document.getElementById('gallery-photo-exit'),
      sheenEl: document.getElementById('gallery-sheen'),
      sealPageEl: document.getElementById('gallery-seal-page'),
      dotsEl: document.getElementById('gallery-dots'),
      prevPhotoBtn: document.getElementById('btn-photo-prev'),
      nextPhotoBtn: document.getElementById('btn-photo-next'),
      dateEl: document.getElementById('gallery-date'),
      subtitleEl: document.getElementById('gallery-subtitle'),
      textEl: document.getElementById('gallery-text'),
      prevMonthBtn: null,
      nextMonthBtn: null,
      randomNextBtn: document.getElementById('btn-gallery-random'),
      onRandomNext: () => {
        const nextIdx = deck.next();
        if (nextIdx >= 0) {
          markViewed(nextIdx);
          gallery.open(nextIdx, { showRandomBtn: true });
        }
      },
      onClose: () => {},
    });

    gallery.setMonths(memories);

    function markViewed(idx) {
      const m = memories[idx];
      if (!m) return;
      viewedSet.add(m.key);
      saveViewedSet(viewedSet);
      if (allTrackEl) {
        const card = allTrackEl.querySelector(`[data-mem-index="${idx}"]`);
        if (card) card.classList.add('is-viewed');
      }
    }

    function openMemoryByIndex(idx, { showRandomBtn = true, push = true } = {}) {
      if (idx < 0 || !memories[idx]) return;
      markViewed(idx);
      gallery.open(idx, { showRandomBtn });
      if (push) {
        safePushState({ layer: 'gallery', idx });
      }
    }

    /** 触发随机回忆（树冠拂花 / 湖面涟漪），先展现约 0.42 秒自然动效再优雅展卷 */
    function triggerRandomMemory(kind, normX, normY) {
      if (!memories.length || gallery.isOpen || letterBox.isOpen || allMemoriesOpen) return;
      if (triggerLockTimer) return;

      if (kind === 'water') {
        livingScene.spawnWaterRipple(normX, normY);
      } else {
        livingScene.burstCanopyPetals(normX, normY);
      }

      triggerLockTimer = window.setTimeout(() => {
        triggerLockTimer = 0;
        const idx = deck.next();
        openMemoryByIndex(idx, { showRandomBtn: true, push: true });
      }, 420);
    }

    // ---------- 横向全部回忆画廊（点击左侧太阳唤出） ----------
    function renderAllMemoriesTrack() {
      if (!allTrackEl) return;
      allTrackEl.innerHTML = '';
      memories.forEach((m, idx) => {
        const first = m.photos && m.photos[0];
        const cover = first && (first.thumb || first.poster || first.src);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'all-mem-card' + (viewedSet.has(m.key) ? ' is-viewed' : '');
        card.dataset.memIndex = String(idx);

        const mediaCount = m.photos ? m.photos.length : 0;
        const hasVideo = m.photos && m.photos.some((p) => p.type === 'video');
        const badgeText = hasVideo ? `${mediaCount} 项 · 含视频` : `${mediaCount} 张`;

        card.innerHTML = `
          <div class="all-mem-card__media" style="background:${m.palette};">
            ${
              cover
                ? `<img src="${cover}" alt="${m.subtitle || m.fullTitle}" loading="lazy" draggable="false" />`
                : ''
            }
            <span class="all-mem-card__badge">${badgeText}</span>
          </div>
          <div class="all-mem-card__meta">
            ${m.subtitle ? `<strong class="all-mem-card__title">${m.subtitle}</strong>` : ''}
            <span class="all-mem-card__date">${m.fullTitle}</span>
          </div>
        `;

        card.addEventListener('click', (e) => {
          e.stopPropagation();
          openMemoryByIndex(idx, { showRandomBtn: true, push: true });
        });
        allTrackEl.appendChild(card);
      });
    }

    function openAllMemories() {
      if (!allModalEl || allMemoriesOpen) return;
      if (!allTrackEl.childElementCount) {
        renderAllMemoriesTrack();
      }
      allMemoriesOpen = true;
      allModalEl.classList.add('is-open');
      allModalEl.setAttribute('aria-hidden', 'false');
      safePushState({ layer: 'all-memories' });
    }

    function closeAllMemories() {
      if (!allModalEl || !allMemoriesOpen) return;
      allMemoriesOpen = false;
      allModalEl.classList.remove('is-open');
      allModalEl.setAttribute('aria-hidden', 'true');
    }

    // 电脑端在横向轨道上用鼠标滚轮时自动转为横向平滑滚动
    if (allTrackEl) {
      allTrackEl.addEventListener(
        'wheel',
        (e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            allTrackEl.scrollLeft += e.deltaY * 1.15;
          }
        },
        { passive: false }
      );
    }

    if (allModalEl) {
      allModalEl.querySelectorAll('[data-close-all-memories]').forEach((el) => {
        el.addEventListener('click', () => closeAllMemories());
      });
    }

    // ---------- 绑定四大自然交互 ----------
    // 1. 底部唯一按钮「长日将尽，回首」-> 树冠拂落花瓣金光 + 随机回忆
    if (btnEnterRandomEl) {
      btnEnterRandomEl.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerRandomMemory('canopy', 0.52, 0.34);
      });
    }

    // 2. 轻触树冠 -> 从点击处枝头拂落花瓣金光 + 随机回忆
    if (canopyHotspotEl) {
      canopyHotspotEl.addEventListener('click', (e) => {
        e.stopPropagation();
        const rect = overviewArtBoxEl.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
        triggerRandomMemory('canopy', nx, ny);
      });
    }

    // 3. 轻触树下湖面 -> 落点荡开金色涟漪 + 随机回忆
    if (waterHotspotEl) {
      waterHotspotEl.addEventListener('click', (e) => {
        e.stopPropagation();
        const rect = overviewArtBoxEl.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
        triggerRandomMemory('water', nx, ny);
      });
    }

    // 4. 点击左侧落日太阳 -> 泛起极轻日晕 + 打开横向全部回忆
    if (sunHotspotEl) {
      sunHotspotEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (gallery.isOpen || letterBox.isOpen || allMemoriesOpen) return;
        livingScene.spawnSunHalo();
        window.setTimeout(() => {
          openAllMemories();
        }, 220);
      });
    }

    // 5. 点击大树树洞 -> 唯一入口打开私密信匣
    if (overviewHoleGlowEl) {
      overviewHoleGlowEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (gallery.isOpen || allMemoriesOpen) return;
        letterBox.open();
        safePushState({ layer: 'letters' });
      });
    }

    // 键盘 ESC 逐层退出
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (gallery.isOpen) {
          gallery.close();
        } else if (allMemoriesOpen) {
          closeAllMemories();
        } else if (letterBox.isOpen) {
          letterBox.close();
        }
      }
    });

    // 手机物理返回键 / 微信侧滑逐层退回
    window.addEventListener('popstate', () => {
      if (letterBox.isOpen) {
        letterBox.handleBackStep();
      } else if (gallery.isOpen) {
        gallery.close();
      } else if (allMemoriesOpen) {
        closeAllMemories();
      }
    });
  }

  init();
})();
