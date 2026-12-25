/**
 * 东方描金透光画框 · 多图回忆展馆（Gallery）
 * 设计原则：
 * - 高通透、大尺寸照片展示 + 背景柔和虚化；
 * - 独创《大鱼海棠》东方双层描金画框 + 四角回纹角饰 + 朱红印章页码（与现代卡片画廊彻底区隔，绝不撞设计）；
 * - 支持每个木牌 1~N 张照片：手指左右滑、点击左右流云箭、底部海棠花瓣点、键盘左右键均可切换；
 * - 独创「宣纸拂光换帧」切换动效：暖金光影轻扫，旧照微缩隐去，新照轻展定格入框。
 */
(function () {
  window.BANYAN = window.BANYAN || {};

  const CN_NUM = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];

  function toChineseIndex(n) {
    return CN_NUM[n - 1] || String(n);
  }

  class MemoryGallery {
    constructor({
      modalEl,
      frameEl,
      viewportEl,
      photoCurrentEl,
      photoExitEl,
      sheenEl,
      sealPageEl,
      dotsEl,
      prevPhotoBtn,
      nextPhotoBtn,
      dateEl,
      subtitleEl,
      textEl,
      prevMonthBtn,
      nextMonthBtn,
      randomNextBtn,
      onMonthChange,
      onRandomNext,
      onClose,
    }) {
      this.modalEl = modalEl;
      this.frameEl = frameEl;
      this.viewportEl = viewportEl;
      this.photoCurrentEl = photoCurrentEl;
      this.photoExitEl = photoExitEl;
      this.sheenEl = sheenEl;
      this.sealPageEl = sealPageEl;
      this.dotsEl = dotsEl;
      this.prevPhotoBtn = prevPhotoBtn;
      this.nextPhotoBtn = nextPhotoBtn;
      this.dateEl = dateEl;
      this.subtitleEl = subtitleEl;
      this.textEl = textEl;
      this.prevMonthBtn = prevMonthBtn;
      this.nextMonthBtn = nextMonthBtn;
      this.randomNextBtn = randomNextBtn;
      this.onMonthChange = onMonthChange;
      this.onRandomNext = onRandomNext;
      this.onClose = onClose;

      this.isOpen = false;
      this.monthList = [];
      this.monthIdx = -1;
      this.photoIdx = 0;
      this.isAnimating = false;
      this.preloadedUrls = new Set();

      // 触摸左右滑动状态
      this.touchStartX = 0;
      this.touchStartY = 0;
      this.swiping = false;

      this.bindEvents();
    }

    setMonths(list) {
      this.monthList = list || [];
    }

    open(monthIdx, options = {}) {
      if (!this.monthList[monthIdx]) return;
      this.pauseAllVideos();
      this.monthIdx = monthIdx;
      this.photoIdx = 0;
      const wasOpen = this.isOpen;
      this.isOpen = true;

      if (this.randomNextBtn) {
        const showRandom = options.showRandomBtn !== false;
        this.randomNextBtn.style.display = showRandom ? '' : 'none';
      }

      this.renderMonth(wasOpen);
      if (!wasOpen) {
        this.modalEl.classList.add('is-open');
        this.modalEl.setAttribute('aria-hidden', 'false');
      }
    }

    pauseAllVideos() {
      this.modalEl.querySelectorAll('video').forEach((v) => {
        try {
          v.pause();
        } catch {
          // 忽略
        }
      });
      if (window.BANYAN && window.BANYAN.bgmPlayer) {
        window.BANYAN.bgmPlayer.setVideoPlaying(false);
      }
    }

    close() {
      if (!this.isOpen) return;
      this.pauseAllVideos();
      this.isOpen = false;
      this.modalEl.classList.remove('is-open');
      this.modalEl.setAttribute('aria-hidden', 'true');
      if (this.onClose) this.onClose();
    }

    renderMonth(animateMonth = false) {
      const m = this.monthList[this.monthIdx];
      if (!m) return;

      this.dateEl.textContent = m.fullTitle;
      this.subtitleEl.textContent = m.subtitle || '';
      this.subtitleEl.style.display = this.subtitleEl.textContent ? '' : 'none';
      this.textEl.textContent = m.text || '';
      this.textEl.style.display = this.textEl.textContent ? '' : 'none';

      const photos = m.photos && m.photos.length ? m.photos : [];
      const multi = photos.length > 1;
      this.frameEl.classList.toggle('is-multi-photo', multi);
      this.prevPhotoBtn.style.display = multi ? '' : 'none';
      this.nextPhotoBtn.style.display = multi ? '' : 'none';
      this.dotsEl.style.display = multi ? '' : 'none';

      // 渲染底部海棠花瓣进度点
      this.dotsEl.innerHTML = '';
      if (multi) {
        photos.forEach((_, i) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'petal-dot' + (i === this.photoIdx ? ' is-active' : '');
          dot.setAttribute('aria-label', `第 ${i + 1} 张照片`);
          dot.addEventListener('click', (e) => {
            e.stopPropagation();
            if (i !== this.photoIdx) {
              this.goToPhoto(i, i > this.photoIdx ? 1 : -1);
            }
          });
          this.dotsEl.appendChild(dot);
        });
      }

      this.applyPhotoContent(this.photoCurrentEl, photos[this.photoIdx], m, this.photoIdx);
      this.updateSeal(photos.length);
      this.preloadAdjacentPhotos(photos, this.photoIdx);

      if (animateMonth) {
        this.triggerSheen();
      }
    }

    /** 后台静默预加载当前回忆里的相邻照片（不预载视频，不占首屏带宽） */
    preloadAdjacentPhotos(photos, currentIdx) {
      if (!Array.isArray(photos) || photos.length <= 1) return;
      const total = photos.length;
      const candidates = [
        (currentIdx + 1) % total,
        (currentIdx - 1 + total) % total,
        (currentIdx + 2) % total,
      ];
      candidates.forEach((i) => {
        const item = photos[i];
        if (!item || item.type === 'video' || !item.src) return;
        if (this.preloadedUrls.has(item.src)) return;
        this.preloadedUrls.add(item.src);
        const img = new Image();
        img.decoding = 'async';
        img.src = item.src;
      });
    }

    /** 支持真实照片、视频或诗意国风示例占位画面 */
    applyPhotoContent(slotEl, photoItem, monthData, idx) {
      slotEl.innerHTML = '';
      if (photoItem && photoItem.type === 'video' && photoItem.src) {
        const video = document.createElement('video');
        video.className = 'gallery-video';
        video.src = photoItem.src;
        if (photoItem.poster) {
          video.poster = photoItem.poster;
        }
        video.controls = true;
        video.preload = 'metadata';
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.setAttribute('x5-playsinline', '');
        video.setAttribute('x5-video-player-type', 'h5');
        video.addEventListener('play', () => {
          if (window.BANYAN && window.BANYAN.bgmPlayer) {
            window.BANYAN.bgmPlayer.setVideoPlaying(true);
          }
        });
        video.addEventListener('pause', () => {
          if (window.BANYAN && window.BANYAN.bgmPlayer) {
            window.BANYAN.bgmPlayer.setVideoPlaying(false);
          }
        });
        video.addEventListener('ended', () => {
          if (window.BANYAN && window.BANYAN.bgmPlayer) {
            window.BANYAN.bgmPlayer.setVideoPlaying(false);
          }
        });
        slotEl.appendChild(video);
      } else if (photoItem && photoItem.src) {
        const img = document.createElement('img');
        img.className = 'gallery-photo-img';
        img.src = photoItem.src;
        img.alt = photoItem.caption || monthData.fullTitle;
        img.draggable = false;
        slotEl.appendChild(img);
      } else {
        const demo = photoItem || {};
        const wrap = document.createElement('div');
        wrap.className = 'gallery-photo-demo';
        wrap.style.background = demo.bg || monthData.palette;
        wrap.innerHTML = `
          <div class="gallery-photo-demo__glow"></div>
          <span class="gallery-photo-demo__tag">${monthData.shortLabel} · 第 ${toChineseIndex(idx + 1)} 帧</span>
          <strong class="gallery-photo-demo__caption">${demo.title || monthData.seasonTag + '的记忆片段'}</strong>
          <small class="gallery-photo-demo__hint">把照片放入 assets/photos/${monthData.key}/ 后，这里将自动呈现高清实景</small>
        `;
        slotEl.appendChild(wrap);
      }
    }

    updateSeal(total) {
      if (total <= 1) {
        this.sealPageEl.textContent = '壹';
      } else {
        this.sealPageEl.textContent = `${toChineseIndex(this.photoIdx + 1)} / ${toChineseIndex(total)}`;
      }
    }

    triggerSheen() {
      if (!this.sheenEl) return;
      this.sheenEl.classList.remove('is-sweeping');
      void this.sheenEl.offsetWidth;
      this.sheenEl.classList.add('is-sweeping');
    }

    /** 独创「宣纸拂光换帧」多图切换动效 */
    goToPhoto(nextIdx, dir = 1) {
      const m = this.monthList[this.monthIdx];
      if (!m || !m.photos || m.photos.length <= 1 || this.isAnimating) return;

      const total = m.photos.length;
      const targetIdx = (nextIdx + total) % total;
      if (targetIdx === this.photoIdx) return;

      this.isAnimating = true;
      this.pauseAllVideos();
      const prevIdx = this.photoIdx;
      this.photoIdx = targetIdx;

      // 1. 将当前帧复制到退场层并执行轻柔向侧淡隐
      this.applyPhotoContent(this.photoExitEl, m.photos[prevIdx], m, prevIdx);
      this.photoExitEl.className = 'gallery-slide gallery-slide--exit';
      this.photoExitEl.classList.add(dir > 0 ? 'exit-to-left' : 'exit-to-right');

      // 2. 新帧以东方展卷微光视角平滑定格入框
      this.applyPhotoContent(this.photoCurrentEl, m.photos[targetIdx], m, targetIdx);
      this.photoCurrentEl.className = 'gallery-slide gallery-slide--current';
      void this.photoCurrentEl.offsetWidth;
      this.photoCurrentEl.classList.add(dir > 0 ? 'enter-from-right' : 'enter-from-left');

      // 3. 拂过一道柔和暖金宣纸折光
      this.triggerSheen();

      // 4. 更新花瓣进度点与右下朱印
      this.dotsEl.querySelectorAll('.petal-dot').forEach((d, i) => {
        d.classList.toggle('is-active', i === targetIdx);
      });
      this.updateSeal(total);
      this.preloadAdjacentPhotos(m.photos, targetIdx);

      window.setTimeout(() => {
        this.photoExitEl.className = 'gallery-slide gallery-slide--exit';
        this.photoExitEl.innerHTML = '';
        this.photoCurrentEl.classList.remove('enter-from-right', 'enter-from-left');
        this.isAnimating = false;
      }, 460);
    }

    switchMonth(delta) {
      if (!this.monthList.length) return;
      this.pauseAllVideos();
      this.monthIdx = (this.monthIdx + delta + this.monthList.length) % this.monthList.length;
      this.photoIdx = 0;
      this.renderMonth(true);
      if (this.onMonthChange) {
        this.onMonthChange(this.monthIdx);
      }
    }

    bindEvents() {
      this.modalEl.querySelectorAll('[data-close-gallery]').forEach((el) => {
        el.addEventListener('click', () => this.close());
      });

      this.prevPhotoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.goToPhoto(this.photoIdx - 1, -1);
      });

      this.nextPhotoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.goToPhoto(this.photoIdx + 1, 1);
      });

      if (this.prevMonthBtn) {
        this.prevMonthBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.switchMonth(-1);
        });
      }

      if (this.nextMonthBtn) {
        this.nextMonthBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.switchMonth(1);
        });
      }

      if (this.randomNextBtn) {
        this.randomNextBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.onRandomNext) {
            this.onRandomNext();
          }
        });
      }

      // 手指在画框内左右滑动切换照片（点在视频进度条/播放器上时不拦截拖动）
      this.viewportEl.addEventListener(
        'pointerdown',
        (e) => {
          if (e.target && e.target.closest && e.target.closest('video')) {
            this.swiping = false;
            return;
          }
          this.swiping = true;
          this.touchStartX = e.clientX;
          this.touchStartY = e.clientY;
        },
        { passive: true }
      );

      this.viewportEl.addEventListener('pointerup', (e) => {
        if (!this.swiping) return;
        this.swiping = false;
        const dx = e.clientX - this.touchStartX;
        const dy = e.clientY - this.touchStartY;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          this.goToPhoto(this.photoIdx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
        }
      });

      this.viewportEl.addEventListener('pointercancel', () => {
        this.swiping = false;
      });

      // 键盘方向键切换与 ESC 关闭
      window.addEventListener('keydown', (e) => {
        if (!this.isOpen) return;
        if (e.key === 'Escape') {
          this.close();
        } else if (e.key === 'ArrowRight') {
          this.goToPhoto(this.photoIdx + 1, 1);
        } else if (e.key === 'ArrowLeft') {
          this.goToPhoto(this.photoIdx - 1, -1);
        }
      });
    }
  }

  window.BANYAN.MemoryGallery = MemoryGallery;
})();
