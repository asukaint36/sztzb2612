/**
 * 青鸟信匣 & 专属悄悄话系统（LetterBox）
 * 完整实现交接文档 2.5 & 2.6 全部仪式感体验：
 * 1. 树洞信匣：高透国风宣纸磨砂弹层，按拼音排序头像网格 + 固定 1 封免答题公开信；
 * 2. 专属问题解锁：答案自动规范化（去空格/全角转半角/转小写/去标点）+ SHA-256 哈希比对；
 *    - 答错 2 次显示温馨提示；
 *    - 答错 4 次额外显示“去微信问问我😉”；
 *    - 已解锁记录在 localStorage，下次免答题直达；
 * 3. 拆信仪式感：TA 的 8 套国风主题色立体信封 + 头像火漆封泥 → 点击裂开抽信；
 * 4. 专属海棠花笺信纸：共用无水印 paper.webp 底图 + TA 主题色细描金框 + 角落云纹 + 正文背后 6% 淡头像水印 + 逐段温柔淡入 + 右下角头像朱印！
 */
(function () {
  window.BANYAN = window.BANYAN || {};

  const STORAGE_UNLOCKED_KEY = 'banyan_unlocked_letters_v1';
  const STORAGE_PUBLIC_READ_KEY = 'banyan_public_read_v1';

  /** 规范化用户输入与标准答案：去空格、全角转半角、英文小写、去常见标点 */
  function normalizeAnswer(str) {
    if (!str) return '';
    let s = String(str).trim();
    // 全角转半角
    s = s.replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
    s = s.replace(/\u3000/g, '');
    // 去所有空白字符与中英文常见标点
    s = s.replace(/[\s，。！？、,.!?；;：:“”"'（）()《》【】\[\]—\-·…~～]/g, '');
    return s.toLowerCase();
  }

  /** 计算 SHA-256（兼容 file:// 非 HTTPS 环境的纯 JS 兜底） */
  async function sha256Hex(text) {
    if (window.crypto && window.crypto.subtle) {
      try {
        const buf = new TextEncoder().encode(text);
        const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
        return [...new Uint8Array(hashBuf)].map((b) => b.toString(16).padStart(2, '0')).join('');
      } catch {
        // 某些浏览器在 file:// 下禁用 crypto.subtle，自动走下方纯 JS SHA-256
      }
    }
    return pureJsSha256(text);
  }

  /** 轻量化纯 JS SHA-256 实现（确保 file:// 双击本地测试也能 100% 精准哈希验证！） */
  function pureJsSha256(ascii) {
    const bytes = new TextEncoder().encode(ascii);
    const words = [];
    for (let i = 0; i < bytes.length; i++) {
      words[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
    }
    const bitLen = bytes.length * 8;
    words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
    words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;

    const H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const W = new Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let i = 0; i < words.length; i += 16) {
      for (let t = 0; t < 16; t++) W[t] = words[i + t] | 0;
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
        const s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }

  /** 还原混淆后的信件正文（倒序 Base64 -> UTF-8） */
  function decodeLetterBody(encoded) {
    if (!encoded) return [];
    try {
      const b64 = encoded.split('').reverse().join('');
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const text = new TextDecoder('utf-8').decode(bytes);
      return text
        .split(/\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean);
    } catch {
      return [encoded];
    }
  }

  /** 可爱动物头像库（24 种软萌动物，绝不含蛇，按人稳定随机分配不重样） */
  const CUTE_ANIMALS = [
    { emoji: '🐱', bg1: '#fff6ea', bg2: '#f6d8b5', stroke: '#c48146' }, // 橘猫
    { emoji: '🐰', bg1: '#fff5f7', bg2: '#f4d3dc', stroke: '#c46b82' }, // 小白兔
    { emoji: '🐶', bg1: '#fcf6ec', bg2: '#eed6b8', stroke: '#b37a4c' }, // 柴犬
    { emoji: '🦊', bg1: '#fff4ec', bg2: '#f5ccb0', stroke: '#c86a42' }, // 小狐狸
    { emoji: '🐼', bg1: '#f5f8f6', bg2: '#d8e3dd', stroke: '#546b60' }, // 大熊猫
    { emoji: '🐻', bg1: '#faf3eb', bg2: '#e4cbb4', stroke: '#986949' }, // 小熊
    { emoji: '🐨', bg1: '#f3f7f9', bg2: '#d2dfe6', stroke: '#5d7c8c' }, // 考拉
    { emoji: '🐹', bg1: '#fff7ee', bg2: '#f7dcc0', stroke: '#c4884d' }, // 仓鼠
    { emoji: '🐧', bg1: '#f2f7fb', bg2: '#cfe0ef', stroke: '#527392' }, // 小企鹅
    { emoji: '🦌', bg1: '#fbf4ec', bg2: '#ebd2b8', stroke: '#a8744c' }, // 小鹿
    { emoji: '🐑', bg1: '#fbf8f3', bg2: '#eae0d0', stroke: '#8f7d68' }, // 小绵羊
    { emoji: '🐥', bg1: '#fffbe9', bg2: '#f7e6a8', stroke: '#c49836' }, // 小黄鸭/小鸡
    { emoji: '🦔', bg1: '#f9f3ee', bg2: '#e2d0c0', stroke: '#8e6f58' }, // 小刺猬
    { emoji: '🦝', bg1: '#f4f5f7', bg2: '#d5dbe2', stroke: '#5f6c7b' }, // 小浣熊
    { emoji: '🦭', bg1: '#f2f8fa', bg2: '#cfe3ea', stroke: '#56808e' }, // 小海豹
    { emoji: '🦦', bg1: '#f9f4ee', bg2: '#e3cfba', stroke: '#946f50' }, // 小海獭
    { emoji: '🐦', bg1: '#f1f8fa', bg2: '#c9e3ea', stroke: '#4d8294' }, // 小青鸟
    { emoji: '🐷', bg1: '#fff4f5', bg2: '#f6d2d7', stroke: '#c77280' }, // 小粉猪
    { emoji: '🐘', bg1: '#f3f6fa', bg2: '#d2dceb', stroke: '#5c7291' }, // 小象
    { emoji: '🐳', bg1: '#f0f7fc', bg2: '#c7dff2', stroke: '#4b7ba4' }, // 小鲸鱼
    { emoji: '🐬', bg1: '#eff8fc', bg2: '#c4e3f2', stroke: '#4683a2' }, // 小海豚
    { emoji: '🦉', bg1: '#f8f4f9', bg2: '#dfd2e3', stroke: '#7f648a' }, // 小猫头鹰
    { emoji: '🐿️', bg1: '#fcf4ec', bg2: '#edd0b6', stroke: '#b07244' }, // 小松鼠
    { emoji: '🐝', bg1: '#fffbea', bg2: '#f7e5ab', stroke: '#b88f30' }, // 小蜜蜂
  ];

  function makeAnimalAvatarDataUri(animal) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <radialGradient id="ag" cx="35%" cy="28%" r="74%">
          <stop offset="0%" stop-color="${animal.bg1}"/>
          <stop offset="100%" stop-color="${animal.bg2}"/>
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#ag)" stroke="${animal.stroke}" stroke-width="2.4"/>
      <circle cx="60" cy="60" r="49" fill="none" stroke="${animal.stroke}" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.55"/>
      <text x="60" y="76" text-anchor="middle" font-size="50" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">${animal.emoji}</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  /** 根据名单稳定洗牌，给每位未设头像的同学随机分一只不重样的可爱动物（不含蛇） */
  function pickUniqueAnimals(count, seed = 2026) {
    const pool = CUTE_ANIMALS.slice();
    let s = seed;
    for (let i = pool.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (i + 1);
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const res = [];
    for (let i = 0; i < count; i++) {
      res.push(pool[i % pool.length]);
    }
    return res;
  }

  /** 生成精致水彩国风占位头像（公开信等文字徽章使用） */
  function makeBadgeSvgDataUri(symbol, bg1, bg2, stroke) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <radialGradient id="g" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#g)" stroke="${stroke}" stroke-width="2.5"/>
      <circle cx="60" cy="60" r="49" fill="none" stroke="${stroke}" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.65"/>
      <text x="60" y="72" text-anchor="middle" font-size="38" fill="${stroke}" font-family="KaiTi, STKaiti, serif">${symbol}</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  /** 默认示例数据（当用户还未填写 private/名单表.csv 时用于完整体验青鸟私密对话流程） */
  function getFallbackLetters() {
    return {
      isDemo: true,
      publicLetter: {
        id: '_public',
        name: '此去经年',
        theme: '海棠红',
        avatar: makeBadgeSvgDataUri('笺', '#fdf4f0', '#f3d8d1', '#b44e57'),
        paragraphs: [
          '见字如晤：',
          '如果你顺着落日和青鸟找到了这处树洞，谢谢你愿意停下来，听我把这三十个月的故事再讲一遍。',
          '从初来乍到的手忙脚乱，到后来一起熬过的夜、赶过的稿、笑出眼泪的庆功晚饭——那些看似普通的片段，被时光串起来，成了我大学里最亮的一段路。',
          '山高水长，往后在各自的四季里，也要常联系呀。',
          '—— 离职前夜的留言（正式版会自动读取 private/letters/_public.txt）',
        ],
      },
      personal: [
        {
          id: 'demo_aqing',
          name: '示例·阿青',
          pinyin: 'aqing',
          mascot: '青瓷盏',
          theme: '天青',
          avatar: makeBadgeSvgDataUri('青', '#f0f7f8', '#cde2e7', '#4a7a88'),
          question: '（示例测试题）我们一起看落日时，树洞里的信是谁衔来的？',
          // 答案：青鸟
          demoPlainAnswers: ['青鸟', '小青鸟', '鸟'],
          hint: '提示：刚才飞过屏幕的那只蓝色小鸟（输入“青鸟”试试看）',
          paragraphs: [
            '阿青展信佳：',
            '你答对啦！这就是专属私密对话解锁后的海棠花笺效果。',
            '你会看到整张信纸用的是你刚画的无水印宣纸海棠底图，外框染上了专属的「天青」主题色，正文背后有极淡的头像水印，右下角盖着专属朱印。',
            '以后你在 private/名单表.csv 填好每位朋友的名字和专属小问题，并把信写进 private/letters/，大家就能在这里拆开只属于自己的悄悄话了。',
            '—— 你的朋友',
          ],
        },
        {
          id: 'demo_qinghe',
          name: '示例·清禾',
          pinyin: 'qinghe',
          mascot: '小绿萝',
          theme: '松绿',
          avatar: makeBadgeSvgDataUri('禾', '#f2f7f3', '#cfe2d5', '#4b745a'),
          question: '（示例测试题）我们在部门一共一起走过了多少个月？',
          demoPlainAnswers: ['30', '30个月', '三十', '三十个月'],
          hint: '提示：开场标题上的数字（输入“30”试试看）',
          paragraphs: [
            '清禾：',
            '这是一封「松绿」主题色的专属回信。每个人的主题色都会自动联动信封颜色、火漆封泥与花笺边框。',
            '记得第一次一起布置活动现场，忙到天黑却一点也不觉得累。祝你接下来的每一季都如松风清朗，自在生风。',
            '—— 你的朋友',
          ],
        },
        {
          id: 'demo_xiaoju',
          name: '示例·小橘',
          pinyin: 'xiaoju',
          mascot: '橘猫',
          theme: '杏黄',
          avatar: makeBadgeSvgDataUri('橘', '#fdf7ee', '#f3dcba', '#b87636'),
          question: '（示例测试题）我们第一次一起熬夜是在准备什么活动？',
          demoPlainAnswers: ['迎新晚会', '迎新', '做迎新晚会'],
          hint: '提示：和开学初的舞台有关（输入“迎新晚会”试试看）',
          paragraphs: [
            '亲爱的小橘：',
            '这是「杏黄」主题色的悄悄话示例。解锁一次后会自动记住在手机里，下次再点开不用重复答题。',
            '谢谢你总在我快撑不住的时候递来一杯热奶茶，那段并肩发光的日子，我会记很久很久。',
            '—— 你的朋友',
          ],
        },
      ],
    };
  }

  class LetterBox {
    constructor({ modalEl, onClose }) {
      this.CONFIG = window.BANYAN.CONFIG;
      this.ASSETS_MANIFEST = window.BANYAN.ASSETS_MANIFEST;
      this.modalEl = modalEl;
      this.onClose = onClose;

      this.data = this.normalizeLettersData(window.BANYAN.LETTERS_DATA || getFallbackLetters());
      this.unlockedSet = this.loadUnlocked();
      this.publicRead = this.loadPublicRead();
      this.justUnlockedPersonal = false;
      this.publicOpenTs = 0;
      this.wrongCounts = new Map();
      this.isOpen = false;
      this.currentView = 'grid'; // 'grid' | 'quiz' | 'envelope' | 'paper'
      this.activeLetter = null;

      this.viewGridEl = modalEl.querySelector('#letter-view-grid');
      this.viewQuizEl = modalEl.querySelector('#letter-view-quiz');
      this.viewEnvEl = modalEl.querySelector('#letter-view-envelope');
      this.viewPaperEl = modalEl.querySelector('#letter-view-paper');

      this.personalSectionEl = modalEl.querySelector('#letter-personal-section');
      this.gridListEl = modalEl.querySelector('#letter-grid-list');
      this.paperScrollEl = modalEl.querySelector('.paper-content-scroll');
      this.demoBannerEl = modalEl.querySelector('#letter-demo-banner');
      this.publicBtnEl = modalEl.querySelector('#btn-open-public-letter');

      this.quizAvatarEl = modalEl.querySelector('#quiz-avatar');
      this.quizNameEl = modalEl.querySelector('#quiz-name');
      this.quizQuestionEl = modalEl.querySelector('#quiz-question');
      this.quizInputEl = modalEl.querySelector('#quiz-input');
      this.quizSubmitEl = modalEl.querySelector('#quiz-submit');
      this.quizFeedbackEl = modalEl.querySelector('#quiz-feedback');
      this.quizHintEl = modalEl.querySelector('#quiz-hint');

      this.envCardEl = modalEl.querySelector('#envelope-card');
      this.envToEl = modalEl.querySelector('#envelope-to');
      this.envSealBtnEl = modalEl.querySelector('#envelope-seal-btn');
      this.envSealImgEl = modalEl.querySelector('#envelope-seal-img');

      this.paperSheetEl = modalEl.querySelector('#paper-sheet');
      this.paperBgEl = modalEl.querySelector('#paper-bg-img');
      this.paperWatermarkEl = modalEl.querySelector('#paper-watermark-img');
      this.paperTitleEl = modalEl.querySelector('#paper-title');
      this.paperBodyEl = modalEl.querySelector('#paper-body');
      this.paperStampImgEl = modalEl.querySelector('#paper-stamp-img');

      this.bindEvents();
      this.applyPaperAsset();
    }

    /** 若某位好友未放自定义头像，自动分配一只不重样的可爱动物圆徽（绝不含蛇） */
    normalizeLettersData(raw) {
      const themes = this.CONFIG.themes || {};
      const fallbackBadge = (label, themeName) => {
        const t = themes[themeName] || themes['海棠红'] || { '--c-main': '#c45b63', '--c-bg': '#fbf3f1', '--c-accent': '#e39a94' };
        const ch = (label || '笺').trim().slice(-1);
        return makeBadgeSvgDataUri(ch, t['--c-bg'], t['--c-accent'], t['--c-main']);
      };
      if (raw.publicLetter && !raw.publicLetter.avatar) {
        raw.publicLetter.avatar = fallbackBadge('笺', raw.publicLetter.theme || '海棠红');
      }
      if (Array.isArray(raw.personal)) {
        const animals = pickUniqueAnimals(raw.personal.length);
        raw.personal.forEach((p, idx) => {
          if (!p.avatar) {
            p.avatar = makeAnimalAvatarDataUri(animals[idx]);
          }
        });
      }
      return raw;
    }

    applyPaperAsset() {
      const paper = this.ASSETS_MANIFEST && this.ASSETS_MANIFEST.paper;
      if (paper && this.paperBgEl) {
        this.paperBgEl.src = paper.webp || paper.jpg;
      }
    }

    loadUnlocked() {
      try {
        const raw = localStorage.getItem(STORAGE_UNLOCKED_KEY);
        return new Set(raw ? JSON.parse(raw) : []);
      } catch {
        return new Set();
      }
    }

    loadPublicRead() {
      try {
        return localStorage.getItem(STORAGE_PUBLIC_READ_KEY) === '1';
      } catch {
        return false;
      }
    }

    markPublicRead() {
      if (this.publicRead) return;
      this.publicRead = true;
      this.justUnlockedPersonal = true;
      try {
        localStorage.setItem(STORAGE_PUBLIC_READ_KEY, '1');
      } catch {
        // 忽略隐私模式
      }
    }

    saveUnlocked(id) {
      this.unlockedSet.add(id);
      try {
        localStorage.setItem(STORAGE_UNLOCKED_KEY, JSON.stringify([...this.unlockedSet]));
      } catch {
        // 忽略隐私模式
      }
    }

    applyThemeVars(themeName) {
      const themes = this.CONFIG.themes || {};
      const t = themes[themeName] || themes['海棠红'];
      if (!t) return;
      Object.entries(t).forEach(([k, v]) => {
        this.modalEl.style.setProperty(k, v);
      });
    }

    open() {
      this.isOpen = true;
      this.renderGrid();
      this.showView('grid');
      this.modalEl.classList.add('is-open');
      this.modalEl.setAttribute('aria-hidden', 'false');
    }

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.modalEl.classList.remove('is-open');
      this.modalEl.setAttribute('aria-hidden', 'true');
      if (this.onClose) this.onClose();
    }

    showView(view) {
      this.currentView = view;
      this.viewGridEl.hidden = view !== 'grid';
      this.viewQuizEl.hidden = view !== 'quiz';
      this.viewEnvEl.hidden = view !== 'envelope';
      this.viewPaperEl.hidden = view !== 'paper';
    }

    renderGrid() {
      if (this.demoBannerEl) {
        this.demoBannerEl.hidden = !this.data.isDemo;
      }

      // 必须先读完公开信后，各自的信（一隅私语）才温柔浮现
      const canShowPersonal = !this.data.publicLetter || this.publicRead;
      if (this.personalSectionEl) {
        this.personalSectionEl.hidden = !canShowPersonal;
        this.personalSectionEl.classList.remove('is-revealing');
      }

      this.gridListEl.innerHTML = '';
      if (!canShowPersonal) {
        return;
      }

      const list = [...(this.data.personal || [])].sort((a, b) =>
        (a.pinyin || a.name).localeCompare(b.pinyin || b.name, 'en')
      );

      const shouldAnimateReveal = this.justUnlockedPersonal;
      this.justUnlockedPersonal = false;

      if (shouldAnimateReveal && this.personalSectionEl) {
        void this.personalSectionEl.offsetWidth;
        this.personalSectionEl.classList.add('is-revealing');
      }

      list.forEach((person, idx) => {
        const unlocked = this.unlockedSet.has(person.id);
        const card = document.createElement('button');
        card.type = 'button';
        card.className =
          'letter-avatar-item' +
          (unlocked ? ' is-unlocked' : '') +
          (shouldAnimateReveal ? ' is-emerging' : '');
        if (shouldAnimateReveal) {
          card.style.animationDelay = `${0.16 + idx * 0.055}s`;
        }
        card.innerHTML = `
          <div class="letter-avatar-ring">
            <img src="${person.avatar}" alt="${person.name}" draggable="false" />
            ${unlocked ? '<span class="wax-badge">已拆</span>' : ''}
          </div>
          <span class="letter-avatar-name">${person.name}</span>
        `;
        card.addEventListener('click', () => this.selectPerson(person));
        this.gridListEl.appendChild(card);
      });
    }

    selectPublicLetter() {
      const pub = this.data.publicLetter;
      if (!pub) return;
      this.activeLetter = pub;
      this.applyThemeVars(pub.theme || '海棠红');
      this.openEnvelopeStage(pub);
    }

    selectPerson(person) {
      this.activeLetter = person;
      this.applyThemeVars(person.theme || '海棠红');

      // 已经解锁过的信直接看花笺，无需重复答题
      if (this.unlockedSet.has(person.id)) {
        this.openPaperStage(person);
        return;
      }

      // 进入专属问题解锁界面
      this.quizAvatarEl.src = person.avatar;
      this.quizNameEl.textContent = `致 · ${person.name}`;
      this.quizQuestionEl.textContent = person.question;
      this.quizInputEl.value = '';
      this.quizFeedbackEl.textContent = '';
      this.quizHintEl.hidden = true;
      this.quizHintEl.textContent = '';

      const wrong = this.wrongCounts.get(person.id) || 0;
      if (wrong >= 2 && person.hint) {
        this.quizHintEl.hidden = false;
        this.quizHintEl.textContent = person.hint;
      }

      this.showView('quiz');
      setTimeout(() => this.quizInputEl.focus(), 120);
    }

    async verifyAnswer() {
      const person = this.activeLetter;
      if (!person) return;

      const normInput = normalizeAnswer(this.quizInputEl.value);
      if (!normInput) {
        this.quizFeedbackEl.textContent = '先写下你的回答再开启吧～';
        return;
      }

      let matched = false;
      if (person.answerHashes && person.answerHashes.length) {
        const inputHash = await sha256Hex(normInput);
        matched = person.answerHashes.includes(inputHash);
      } else if (person.demoPlainAnswers) {
        const expected = person.demoPlainAnswers.map(normalizeAnswer);
        matched = expected.includes(normInput);
      }

      if (matched) {
        this.saveUnlocked(person.id);
        this.quizFeedbackEl.textContent = '';
        this.openEnvelopeStage(person);
      } else {
        const nextWrong = (this.wrongCounts.get(person.id) || 0) + 1;
        this.wrongCounts.set(person.id, nextWrong);
        if (nextWrong >= 4) {
          this.quizFeedbackEl.textContent = '还是差一点点，去微信问问我😉';
        } else {
          this.quizFeedbackEl.textContent = '好像差了一点点，再想想我们的共同回忆～';
        }
        if (nextWrong >= 2 && person.hint) {
          this.quizHintEl.hidden = false;
          this.quizHintEl.textContent = person.hint;
        }
        this.quizInputEl.classList.remove('is-shake');
        void this.quizInputEl.offsetWidth;
        this.quizInputEl.classList.add('is-shake');
      }
    }

    /** 主题色火漆信封拆信仪式 */
    openEnvelopeStage(letter) {
      this.envCardEl.classList.remove('is-opening');
      this.envToEl.textContent = letter.id === '_public' ? letter.name : `致 · ${letter.name}`;
      this.envSealImgEl.src = letter.avatar;
      this.showView('envelope');
    }

    crackSealAndOpen() {
      if (!this.activeLetter) return;
      this.envCardEl.classList.add('is-opening');
      window.setTimeout(() => {
        this.openPaperStage(this.activeLetter);
      }, 650);
    }

    /** 展示无水印海棠花笺专属信纸（逐段温柔淡入，信纸内不放头像保持干净雅致） */
    openPaperStage(letter) {
      this.paperTitleEl.textContent =
        letter.id === '_public' ? letter.name : `致 ${letter.name}`;
      if (this.paperWatermarkEl) this.paperWatermarkEl.style.display = 'none';
      if (this.paperStampImgEl) this.paperStampImgEl.style.display = 'none';

      const paragraphs = letter.paragraphs || decodeLetterBody(letter.encodedBody);
      this.paperBodyEl.innerHTML = '';
      const total = paragraphs.length;
      paragraphs.forEach((text, i) => {
        const p = document.createElement('p');
        let cls = 'paper-para';
        const isFirstSalutation =
          i === 0 && total > 1 && (/[：:]$/.test(text) || text.length <= 14);
        const isSignLine =
          /^(——|—|--)/.test(text) ||
          (i >= total - 2 && total > 2 && /^\d{4}\s*[年./-]/.test(text));
        if (isFirstSalutation) {
          cls += ' paper-para--salutation';
        } else if (isSignLine) {
          cls += ' paper-para--sign';
        }
        p.className = cls;
        p.style.animationDelay = `${0.15 + i * 0.18}s`;
        p.textContent = text;
        this.paperBodyEl.appendChild(p);
      });

      if (this.paperScrollEl) {
        this.paperScrollEl.scrollTop = 0;
      }

      // 若正在首次阅读公开信，在信末放一枚轻柔的收信按钮，读完返回时浮现每个人的专属信
      if (letter.id === '_public') {
        this.publicOpenTs = Date.now();
        if (!this.publicRead) {
          const footer = document.createElement('div');
          footer.className = 'paper-finish-wrap';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'paper-finish-btn';
          btn.textContent = '合上信笺，往树洞深处';
          btn.addEventListener('click', () => {
            this.markPublicRead();
            this.renderGrid();
            this.showView('grid');
          });
          footer.appendChild(btn);
          this.paperBodyEl.appendChild(footer);
        }
      }

      this.showView('paper');
    }

    returnToGridFromView() {
      // 若从公开信返回，只要已打开超过 1.2 秒或已滚到底部，即视为读完并解锁个人信件
      if (
        this.currentView === 'paper' &&
        this.activeLetter &&
        this.activeLetter.id === '_public' &&
        !this.publicRead
      ) {
        const stayedEnough = Date.now() - this.publicOpenTs >= 1200;
        const scrolledBottom =
          !this.paperScrollEl ||
          this.paperScrollEl.scrollHeight - this.paperScrollEl.clientHeight <= 24 ||
          this.paperScrollEl.scrollTop + this.paperScrollEl.clientHeight >=
            this.paperScrollEl.scrollHeight - 60;
        if (stayedEnough || scrolledBottom) {
          this.markPublicRead();
        }
      }
      this.renderGrid();
      this.showView('grid');
    }

    handleBackStep() {
      if (this.currentView === 'grid') {
        this.close();
      } else {
        this.returnToGridFromView();
      }
    }

    bindEvents() {
      this.modalEl.querySelectorAll('[data-close-letters]').forEach((el) => {
        el.addEventListener('click', () => {
          if (
            this.currentView === 'paper' &&
            this.activeLetter &&
            this.activeLetter.id === '_public' &&
            !this.publicRead &&
            Date.now() - this.publicOpenTs >= 1500
          ) {
            this.markPublicRead();
          }
          this.close();
        });
      });

      this.modalEl.querySelectorAll('[data-back-letter-grid]').forEach((el) => {
        el.addEventListener('click', () => {
          this.returnToGridFromView();
        });
      });

      this.publicBtnEl.addEventListener('click', () => this.selectPublicLetter());
      this.quizSubmitEl.addEventListener('click', () => this.verifyAnswer());
      this.quizInputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.verifyAnswer();
      });

      this.envSealBtnEl.addEventListener('click', () => this.crackSealAndOpen());
    }
  }

  window.BANYAN.LetterBox = LetterBox;
})();
