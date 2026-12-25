/**
 * 温柔古风毛毡钢琴独奏（原创旋律，100% 无版权风险）
 * - 若 assets/scene/ 下放了 bgm.mp3 / bgm.m4a，优先播放真实音频文件；
 * - 否则默认演奏这段原创古风五声音阶慢板毛毡钢琴（带真实钢琴多泛音衰减 + 温暖空灵混响，轻柔不刺耳）；
 * - 首次触摸/点击页面自动淡入，右上角一键开关；播放回忆视频时自动避让暂停。
 */
(function () {
  window.BANYAN = window.BANYAN || {};

  // 音名转频率（A4 = 440Hz）
  const NOTE_MAP = {
    C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4,
    F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
  };

  function noteToFreq(note) {
    const m = /^([A-G][#b]?)(\d)$/.exec(note);
    if (!m) return 0;
    const midi = (Number(m[2]) + 1) * 12 + NOTE_MAP[m[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // 原创古风慢板五声钢琴曲（约 32 拍一循环，每拍 0.72 秒，留白舒缓、温暖怀旧）
  // 格式：[起始拍, 音名, 力度(0~1), 延音拍数]
  const BEAT_SEC = 0.72;
  const LOOP_BEATS = 32;
  const SCORE = [
    // 第一句：Em9（风起黄昏）
    [0.0, 'E3', 0.34, 4.5], [0.5, 'B3', 0.24, 3.8], [1.0, 'G4', 0.26, 3.2],
    [0.0, 'B4', 0.42, 2.6], [2.0, 'D5', 0.38, 1.5], [3.0, 'E5', 0.46, 2.4],
    [4.0, 'C3', 0.34, 4.5], [4.5, 'G3', 0.24, 3.8], [5.0, 'E4', 0.25, 3.2],
    [4.5, 'D5', 0.36, 1.6], [6.0, 'B4', 0.4,  2.4], [7.0, 'A4', 0.34, 1.8],

    // 第二句：Gmaj7 -> Dsus4（榕树长影）
    [8.0,  'G2', 0.34, 4.5], [8.5,  'D3', 0.24, 3.8], [9.0,  'B3', 0.24, 3.2],
    [8.0,  'G4', 0.4,  2.2], [10.0, 'A4', 0.36, 1.4], [11.0, 'B4', 0.44, 2.2],
    [12.0, 'D3', 0.34, 4.5], [12.5, 'A3', 0.24, 3.8], [13.0, 'F#4', 0.22, 3.0],
    [12.5, 'D5', 0.4,  2.0], [14.5, 'A4', 0.34, 2.6],

    // 第三句：Em7 -> Cmaj7（拾光轻叹）
    [16.0, 'E3', 0.34, 4.5], [16.5, 'B3', 0.24, 3.8], [17.0, 'G4', 0.25, 3.2],
    [16.0, 'E5', 0.44, 1.8], [17.5, 'G5', 0.38, 1.6], [19.0, 'E5', 0.36, 1.6],
    [20.0, 'C3', 0.34, 4.5], [20.5, 'G3', 0.24, 3.8], [21.0, 'E4', 0.24, 3.2],
    [20.0, 'D5', 0.42, 2.2], [22.0, 'B4', 0.38, 1.8], [23.0, 'G4', 0.34, 1.8],

    // 第四句：Am7 -> D -> Em（落日余韵，留白收尾）
    [24.0, 'A2', 0.34, 4.2], [24.5, 'E3', 0.24, 3.5], [25.0, 'C4', 0.22, 3.0],
    [24.0, 'A4', 0.38, 1.8], [25.5, 'B4', 0.36, 1.4], [26.5, 'D5', 0.4,  1.8],
    [28.0, 'D3', 0.32, 4.2], [28.5, 'A3', 0.22, 3.6], [29.0, 'E4', 0.22, 3.2],
    [28.0, 'B4', 0.38, 2.4], [30.0, 'A4', 0.3,  2.6],
  ];

  class BgmPlayer {
    constructor(btnEl) {
      this.btnEl = btnEl;
      this.audioUrl =
        (window.BANYAN.ASSETS_MANIFEST && window.BANYAN.ASSETS_MANIFEST.bgm) || '';

      this.enabled = true;
      this.started = false;
      this.videoPaused = false;
      this.isPlaying = false;

      this.htmlAudio = null;
      this.ctx = null;
      this.masterGain = null;
      this.reverbNode = null;
      this.schedulerTimer = 0;
      this.nextLoopStartTime = 0;

      this.bindEvents();
      this.updateButtonUI();
    }

    bindEvents() {
      if (this.btnEl) {
        this.btnEl.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggle();
        });
      }

      const unlock = () => {
        if (!this.started && this.enabled && !this.videoPaused) {
          this.start();
        }
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('touchstart', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      };
      window.addEventListener('pointerdown', unlock, true);
      window.addEventListener('touchstart', unlock, true);
      window.addEventListener('keydown', unlock, true);

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.pauseInternal();
        } else if (this.started && this.enabled && !this.videoPaused) {
          this.resumeInternal();
        }
      });
    }

    toggle() {
      if (!this.started) {
        this.enabled = true;
        this.start();
        return;
      }
      this.enabled = !this.enabled;
      if (this.enabled && !this.videoPaused) {
        this.resumeInternal();
      } else {
        this.pauseInternal();
      }
      this.updateButtonUI();
    }

    setVideoPlaying(isVideoPlaying) {
      this.videoPaused = Boolean(isVideoPlaying);
      if (!this.started || !this.enabled) return;
      if (this.videoPaused) {
        this.pauseInternal();
      } else {
        this.resumeInternal();
      }
      this.updateButtonUI();
    }

    start() {
      this.started = true;
      if (this.audioUrl) {
        this.startHtmlAudio();
      } else {
        this.startPiano();
      }
      this.updateButtonUI();
    }

    startHtmlAudio() {
      if (!this.htmlAudio) {
        const audio = new Audio(this.audioUrl);
        audio.loop = true;
        audio.preload = 'auto';
        audio.volume = 0.35;
        this.htmlAudio = audio;
      }
      this.htmlAudio
        .play()
        .then(() => {
          this.isPlaying = true;
          this.updateButtonUI();
        })
        .catch(() => {
          this.audioUrl = '';
          this.startPiano();
        });
    }

    /** 生成温暖柔和的大厅混响脉冲响应（让钢琴声自然空灵，绝无干涩电子味） */
    createReverbImpulse(ctx, seconds = 2.6, decay = 2.8) {
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const buf = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, decay);
          const white = (Math.random() * 2 - 1) * env;
          // 柔和低通，模拟木质琴房温暖反射
          lp = lp * 0.72 + white * 0.28;
          data[i] = lp;
        }
      }
      return buf;
    }

    initAudioGraph() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      if (this.ctx) return true;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      // 温暖毛毡钢琴总线：直达声 + 柔和琴房混响
      this.pianoBus = this.ctx.createGain();
      this.pianoBus.gain.setValueAtTime(1.0, this.ctx.currentTime);

      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.setValueAtTime(0.68, this.ctx.currentTime);

      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.setValueAtTime(0.42, this.ctx.currentTime);

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createReverbImpulse(this.ctx, 2.6, 2.8);

      this.toneFilter = this.ctx.createBiquadFilter();
      this.toneFilter.type = 'lowpass';
      this.toneFilter.frequency.setValueAtTime(1900, this.ctx.currentTime);
      this.toneFilter.Q.setValueAtTime(0.5, this.ctx.currentTime);

      this.pianoBus.connect(this.toneFilter);
      this.toneFilter.connect(this.dryGain);
      this.toneFilter.connect(this.reverbNode);
      this.reverbNode.connect(this.wetGain);

      this.dryGain.connect(this.masterGain);
      this.wetGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      return true;
    }

    startPiano() {
      if (!this.initAudioGraph()) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      // 极轻柔的音量，做安静的背景衬托
      this.masterGain.gain.linearRampToValueAtTime(0.18, now + 1.4);

      this.isPlaying = true;
      this.nextLoopStartTime = now + 0.15;
      this.scheduleOneLoop(this.nextLoopStartTime);
      this.nextLoopStartTime += LOOP_BEATS * BEAT_SEC;

      this.startScheduler();
      this.updateButtonUI();
    }

    startScheduler() {
      if (this.schedulerTimer) {
        window.clearInterval(this.schedulerTimer);
      }
      this.schedulerTimer = window.setInterval(() => {
        if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
        // 提前 2 秒排下一轮乐句，无缝循环
        if (this.ctx.currentTime + 2.0 >= this.nextLoopStartTime) {
          this.scheduleOneLoop(this.nextLoopStartTime);
          this.nextLoopStartTime += LOOP_BEATS * BEAT_SEC;
        }
      }, 600);
    }

    scheduleOneLoop(baseTime) {
      for (const [beat, note, vel, durBeats] of SCORE) {
        const freq = noteToFreq(note);
        if (!freq) continue;
        // 加入极细微的人性化时值与力度波动，像真人轻弹
        const humanJitter = (Math.random() - 0.5) * 0.025;
        const startT = baseTime + beat * BEAT_SEC + humanJitter;
        const durSec = durBeats * BEAT_SEC;
        this.triggerFeltPianoNote(freq, startT, durSec, vel * (0.94 + Math.random() * 0.12));
      }
    }

    /** 单音毛毡钢琴物理近似：双弦微拍频 + 快速衰减泛音 + 极轻木槌触键 */
    triggerFeltPianoNote(freq, startTime, duration, velocity) {
      if (!this.ctx || !this.pianoBus) return;
      const ctx = this.ctx;
      const safeStart = Math.max(ctx.currentTime + 0.01, startTime);

      // 4 组谐波（高次谐波衰减比基频快得多，还原真实原声钢琴）
      const partials = [
        { ratio: 1.0,    detune: -1.4, amp: 0.62, decay: duration * 1.05 },
        { ratio: 1.0,    detune:  1.4, amp: 0.52, decay: duration * 1.0 },
        { ratio: 2.0,    detune:  0.8, amp: 0.24, decay: duration * 0.55 },
        { ratio: 3.002,  detune: -0.6, amp: 0.09, decay: duration * 0.32 },
        { ratio: 4.006,  detune:  0.4, amp: 0.03, decay: duration * 0.18 },
      ];

      const noteGain = ctx.createGain();
      noteGain.gain.setValueAtTime(velocity, safeStart);
      noteGain.connect(this.pianoBus);

      for (const p of partials) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * p.ratio, safeStart);
        osc.detune.setValueAtTime(p.detune, safeStart);

        const peak = p.amp * 0.28;
        g.gain.setValueAtTime(0.0001, safeStart);
        // 温暖毛毡钢琴的柔和起音（14ms）
        g.gain.linearRampToValueAtTime(peak, safeStart + 0.014);
        g.gain.exponentialRampToValueAtTime(peak * 0.38, safeStart + Math.min(0.45, p.decay * 0.35));
        g.gain.exponentialRampToValueAtTime(0.0001, safeStart + Math.max(0.25, p.decay));

        osc.connect(g);
        g.connect(noteGain);
        osc.start(safeStart);
        osc.stop(safeStart + Math.max(0.3, p.decay) + 0.05);
      }
    }

    pauseInternal() {
      this.isPlaying = false;
      if (this.htmlAudio) {
        try {
          this.htmlAudio.pause();
        } catch {
          // 忽略
        }
      }
      if (this.schedulerTimer) {
        window.clearInterval(this.schedulerTimer);
        this.schedulerTimer = 0;
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      }
      this.updateButtonUI();
    }

    resumeInternal() {
      if (this.audioUrl && this.htmlAudio) {
        this.htmlAudio
          .play()
          .then(() => {
            this.isPlaying = true;
            this.updateButtonUI();
          })
          .catch(() => {});
        return;
      }
      if (this.ctx && this.masterGain) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.linearRampToValueAtTime(0.18, now + 0.9);
        this.isPlaying = true;
        if (now >= this.nextLoopStartTime - 0.5) {
          this.nextLoopStartTime = now + 0.15;
          this.scheduleOneLoop(this.nextLoopStartTime);
          this.nextLoopStartTime += LOOP_BEATS * BEAT_SEC;
        }
        this.startScheduler();
        this.updateButtonUI();
      } else {
        this.startPiano();
      }
    }

    updateButtonUI() {
      if (!this.btnEl) return;
      const active = this.isPlaying && this.enabled && !this.videoPaused;
      this.btnEl.classList.toggle('is-playing', active);
      this.btnEl.classList.toggle('is-muted', !this.enabled);
      this.btnEl.setAttribute('aria-label', active ? '关闭背景音乐' : '开启背景音乐');
      this.btnEl.title = active ? '点击静音背景音乐' : '点击开启舒缓钢琴音乐';
    }
  }

  window.BANYAN.BgmPlayer = BgmPlayer;
})();
