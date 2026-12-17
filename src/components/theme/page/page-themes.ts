/**
 * 知乎页面主题色板（与面板主题色板独立）。
 *
 * 每个方案提供完整 token：页面 wash / 主表面 / 次级表面 / 浮层 / 边框 / 强边框 / 三级文字 / 强调色。
 * 浅色与深色各自独立设计、数量一致（各 7 套，含第 0 套「知乎默认 / 知乎原生」），
 * 不再像旧版那样把同一色相硬套到浅色和深色上。
 *
 * 设计依据：
 * - 表面层级与文字对比参考知乎现网 CSS 变量（--MapUIFrame10C/99A/10A/99C、--MapText02A~07A）；
 * - 对比度满足 WCAG 2.2（正文 >= 4.5:1，本项目正文普遍 >= 16:1、弱文字 >= 5:1）；
 * - 背景使用低色度（OKLCH C 约 0.004~0.047），强调色使用高色度（C 约 0.12~0.18），
 *   色相只负责记忆点，大面积背景保持接近中性。
 */
export interface IPageThemeTokens {
  /** 页面最外层 wash 底色（--MapUIFrame10C） */
  page: string;
  /** 主表面：侧栏、顶栏、卡片、主容器（--MapUIFrame99A） */
  surface: string;
  /** 次级表面：输入框、搜索框、hover/选中控件（--MapUIFrame10A） */
  secondary: string;
  /** 浮层表面：菜单、弹窗、Tooltip（--MapUIFrame99C） */
  elevated: string;
  /** 常规边框/分隔线（--MapUIFrame09A/09B/09C） */
  border: string;
  /** 强调边框/控件描边（--MapUIFrame08A） */
  borderStrong: string;
  /** 主文字（--MapText02A） */
  text: string;
  /** 次级文字（--MapText03A/04A） */
  sub: string;
  /** 弱文字/占位（--MapText05A/06A） */
  muted: string;
  /** 强调色：选中态、主按钮、链接（--MapInfo / --MapBrand / --MapLink） */
  accent: string;
}

export interface IPageThemeScheme {
  name: string;
  desc: string;
  tokens: IPageThemeTokens;
}

/** 页面浅色主题方案（独立设计与深色方案一一独立，不按色相绑定） */
export enum EPageThemeLight {
  知乎默认 = 0,
  雾蓝 = 1,
  暮紫 = 2,
  琥珀 = 3,
  海盐 = 4,
  云灰 = 5,
  豆沙 = 6,
}

/** 页面深色主题方案（独立设计，不沿用浅色色相） */
export enum EPageThemeDark {
  知乎原生 = 0,
  石墨黑 = 1,
  深海蓝 = 2,
  墨绿 = 3,
  暖炭 = 4,
  暗紫 = 5,
  纯黑 = 6,
}

export const PAGE_THEME_LIGHT: Record<EPageThemeLight, IPageThemeScheme> = {
  [EPageThemeLight.知乎默认]: {
    name: '知乎默认',
    desc: '知乎原生浅色，不覆盖任何主题变量',
    tokens: {
      page: '#f4f6f9',
      surface: '#ffffff',
      secondary: '#f8f8fa',
      elevated: '#ffffff',
      border: '#ebeced',
      borderStrong: '#c4c7ce',
      text: '#191b1f',
      sub: '#535861',
      muted: '#81858f',
      accent: '#1772f6',
    },
  },
  [EPageThemeLight.雾蓝]: {
    name: '雾蓝',
    desc: '雾面蓝白纸感，低对比层级',
    tokens: {
      page: '#f3f6f9',
      surface: '#fbfdff',
      secondary: '#eaf0f5',
      elevated: '#ffffff',
      border: '#d9e3ed',
      borderStrong: '#acbccc',
      text: '#17202a',
      sub: '#4c5b6b',
      muted: '#7a8998',
      accent: '#36719f',
    },
  },
  [EPageThemeLight.暮紫]: {
    name: '暮紫',
    desc: '灰紫暮色纸面，安静克制',
    tokens: {
      page: '#f6f4f8',
      surface: '#fdfbff',
      secondary: '#f0ecf5',
      elevated: '#ffffff',
      border: '#e4dcea',
      borderStrong: '#bcafc7',
      text: '#1f1a25',
      sub: '#574f61',
      muted: '#867d90',
      accent: '#7c50b0',
    },
  },
  [EPageThemeLight.琥珀]: {
    name: '琥珀',
    desc: '暖棕琥珀纸感，柔和暖调',
    tokens: {
      page: '#f9f4ee',
      surface: '#fffcf7',
      secondary: '#f6ede2',
      elevated: '#ffffff',
      border: '#ebddcc',
      borderStrong: '#cdb69a',
      text: '#241d15',
      sub: '#625445',
      muted: '#917f69',
      accent: '#a9611c',
    },
  },
  [EPageThemeLight.海盐]: {
    name: '海盐',
    desc: '清透青蓝纸感，清爽通透',
    tokens: {
      page: '#f2f7f8',
      surface: '#fafeff',
      secondary: '#e8f2f4',
      elevated: '#ffffff',
      border: '#d4e4e8',
      borderStrong: '#a7c2c8',
      text: '#142023',
      sub: '#486066',
      muted: '#738b91',
      accent: '#1a7c8f',
    },
  },
  [EPageThemeLight.云灰]: {
    name: '云灰',
    desc: '中性冷灰纸感，百搭耐看',
    tokens: {
      page: '#f3f5f7',
      surface: '#fcfdfe',
      secondary: '#edf0f4',
      elevated: '#ffffff',
      border: '#dde3ea',
      borderStrong: '#b4bfcb',
      text: '#1a2028',
      sub: '#4f5b6a',
      muted: '#7d8897',
      accent: '#4f6a87',
    },
  },
  [EPageThemeLight.豆沙]: {
    name: '豆沙',
    desc: '柔和豆沙粉，低饱和暖调',
    tokens: {
      page: '#f8f3f4',
      surface: '#fffbfc',
      secondary: '#f5eaed',
      elevated: '#ffffff',
      border: '#ead9de',
      borderStrong: '#ceb2ba',
      text: '#261c1f',
      sub: '#625157',
      muted: '#907c83',
      accent: '#aa4d65',
    },
  },
};

export const PAGE_THEME_DARK: Record<EPageThemeDark, IPageThemeScheme> = {
  [EPageThemeDark.知乎原生]: {
    name: '知乎原生',
    desc: '官方深色基线：纯黑页面 + #191b1f 主表面',
    tokens: {
      page: '#000000',
      surface: '#191b1f',
      secondary: '#212429',
      elevated: '#282b30',
      border: '#2b2f36',
      borderStrong: '#3d434c',
      text: '#ffffff',
      sub: '#c2c6cf',
      muted: '#9196a1',
      accent: '#558eff',
    },
  },
  [EPageThemeDark.石墨黑]: {
    name: '石墨黑',
    desc: '中性偏冷石墨底，层级清晰耐看',
    tokens: {
      page: '#0e1014',
      surface: '#1c2027',
      secondary: '#262b34',
      elevated: '#313844',
      border: '#3a424f',
      borderStrong: '#566273',
      text: '#f6f7f9',
      sub: '#c8cdd5',
      muted: '#8d95a1',
      accent: '#4f9bff',
    },
  },
  [EPageThemeDark.深海蓝]: {
    name: '深海蓝',
    desc: '克制的深海蓝，冷调科技感',
    tokens: {
      page: '#070b12',
      surface: '#101823',
      secondary: '#172231',
      elevated: '#1f2d40',
      border: '#28374c',
      borderStrong: '#3f5876',
      text: '#eef4fb',
      sub: '#bcc9d9',
      muted: '#8496ab',
      accent: '#5aa2ff',
    },
  },
  [EPageThemeDark.墨绿]: {
    name: '墨绿',
    desc: '自然低饱和墨绿，安静护眼',
    tokens: {
      page: '#070d0b',
      surface: '#101815',
      secondary: '#17221e',
      elevated: '#1f2e28',
      border: '#283b33',
      borderStrong: '#3f5c4f',
      text: '#eef7f2',
      sub: '#bfd1c7',
      muted: '#84998e',
      accent: '#4ec08a',
    },
  },
  [EPageThemeDark.暖炭]: {
    name: '暖炭',
    desc: '咖啡炭黑配暖杏强调，暖调夜读',
    tokens: {
      page: '#0d0a08',
      surface: '#181412',
      secondary: '#221d19',
      elevated: '#2c2520',
      border: '#382f28',
      borderStrong: '#57483b',
      text: '#f7f1ea',
      sub: '#d0c2b5',
      muted: '#978879',
      accent: '#f0a35e',
    },
  },
  [EPageThemeDark.暗紫]: {
    name: '暗紫',
    desc: '深茄紫黑底，低光氛围',
    tokens: {
      page: '#0b0911',
      surface: '#161221',
      secondary: '#1f192d',
      elevated: '#29213a',
      border: '#342a49',
      borderStrong: '#534270',
      text: '#f4effc',
      sub: '#c9bddb',
      muted: '#9184a5',
      accent: '#b48cff',
    },
  },
  [EPageThemeDark.纯黑]: {
    name: '纯黑 OLED',
    desc: '纯黑页面 + 深灰卡片，高对比极简',
    tokens: {
      page: '#000000',
      surface: '#101113',
      secondary: '#181a1d',
      elevated: '#22252a',
      border: '#2c2f35',
      borderStrong: '#484d56',
      text: '#fafafa',
      sub: '#c6c9cf',
      muted: '#8d929b',
      accent: '#4c9aff',
    },
  },
};
