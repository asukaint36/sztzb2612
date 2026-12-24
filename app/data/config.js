/**
 * 项目全局配置文件
 * 以后想调整起止年月、落日红晕强度、自动推近时间、360° 树冠半径、缩放范围、主题色等，
 * 只需要修改这一个文件即可。
 */

window.BANYAN = window.BANYAN || {};
window.BANYAN.CONFIG = {
  // 页面基础信息（开场文字与网页标题）
  meta: {
    title: '日落之前 · 素拓回忆录',
    startMonth: '2024.07',
    endMonth: '2026.12',
    monthsCount: 30,
    subtitle: '日落之前 · 素拓回忆录',
  },

  // 开场大屏全景与自动推近节奏
  intro: {
    // 首次进入全景后，欣赏流动云霞与水波多久自动推近进入 360° 树冠（毫秒）
    // 设为 0 表示停留在封面大树，由用户自己选择“步入榕树回忆”或打开“青鸟信匣”
    autoZoomDelayMs: 0,
    // 镜头推近过渡时长（毫秒）
    zoomTransitionMs: 1150,
  },

  // 场景与落日晕染配置
  scene: {
    // 橙红落日晕染层（不重新生图即可微调黄昏红晕情绪）
    sunsetGlow: {
      enabled: true,
      landscape: { x: 17.5, y: 30, radius: 56 },
      portrait: { x: 11.5, y: 35, radius: 60 },
      opacity: 0.2,
      blendMode: 'soft-light',
      colorInner: 'rgba(235, 86, 52, 0.92)',
      colorMid: 'rgba(232, 118, 72, 0.38)',
      colorOuter: 'rgba(232, 118, 72, 0)',
    },
  },

  // 360° 立体树冠环绕参数
  canopy3d: {
    // 相机透视焦距（越小透视越强，越大越接近柔和手绘长焦感）
    focalLength: 820,
    // 自由缩放范围（0.62 远景总览整圈树冠 ~ 2.35 贴面细看木牌）
    minZoom: 0.62,
    maxZoom: 2.35,
    defaultZoom: 1.0,
    // 点击某块木牌自动磁吸贴近时的目标缩放倍率
    focusZoom: 1.68,
    // 柔和仰俯角范围（像素纵向偏移，既能仰望顶枝又能俯看树洞）
    minPitch: -155,
    maxPitch: 155,
    // 惯性阻尼（越接近 1 滑行越久）
    inertiaFriction: 0.92,
    // 无操作时极缓慢的微风自转速度（度/秒，0 表示静止）
    idleSpinDegPerSec: 1.8,
    // 树冠 3 层环绕排布（共 30 块木牌：上层 8 + 中层 12 + 下层 10）
    rings: [
      { count: 8, radius: 330, yBase: -175, yJitter: 28, phaseOffsetDeg: 18 },
      { count: 12, radius: 445, yBase: -18, yJitter: 46, phaseOffsetDeg: 0 },
      { count: 10, radius: 390, yBase: 145, yJitter: 34, phaseOffsetDeg: 14 },
    ],
  },

  // 木牌样式参数
  tags: {
    // 三档大小缩放（小 / 中 / 大）
    scaleLevels: [0.9, 1.0, 1.1],
    // 随机静态偏转角度范围（度）
    maxRotateDeg: 5,
    // 摇摆周期范围（秒）
    swayDurationRange: [3.2, 5.0],
    // 牌面照片预留区域（相对 tag_front.png 裁切后尺寸的百分比，抠图后自动对齐）
    photoSlot: { x: 19, y: 27, width: 61, height: 39 },
  },

  // 青鸟自动彩蛋触发阈值（看过指定数量回忆，或停留达到指定秒数，哪个先到就自动飞来）
  easterEgg: {
    triggerViewedCount: 3,
    triggerStaySeconds: 20,
  },

  // 8 套国风柔和彩笺主题色（既有鲜明辨识度，又保持宣纸清雅易读）
  themes: {
    海棠红: {
      '--c-main': '#C45B63',
      '--c-bg': '#FCECE9',
      '--c-accent': '#E39A94',
      '--c-text': '#4D2D30',
    },
    天青: {
      '--c-main': '#4D8494',
      '--c-bg': '#E3F1F4',
      '--c-accent': '#8DBBC7',
      '--c-text': '#243E46',
    },
    松绿: {
      '--c-main': '#4E7B61',
      '--c-bg': '#E5F1E8',
      '--c-accent': '#90B59E',
      '--c-text': '#253B2E',
    },
    杏黄: {
      '--c-main': '#C4813E',
      '--c-bg': '#FBF0DC',
      '--c-accent': '#E3B67E',
      '--c-text': '#4E341A',
    },
    藕荷: {
      '--c-main': '#916E91',
      '--c-bg': '#F1E7F2',
      '--c-accent': '#C4A8C3',
      '--c-text': '#412E40',
    },
    黛蓝: {
      '--c-main': '#486284',
      '--c-bg': '#E4ECF6',
      '--c-accent': '#87A0BE',
      '--c-text': '#223042',
    },
    琥珀: {
      '--c-main': '#B0663A',
      '--c-bg': '#F7E8D8',
      '--c-accent': '#D89B72',
      '--c-text': '#482A17',
    },
    月白: {
      '--c-main': '#6A8194',
      '--c-bg': '#EDF2F7',
      '--c-accent': '#AAC0D0',
      '--c-text': '#2E3C48',
    },
  },
};
