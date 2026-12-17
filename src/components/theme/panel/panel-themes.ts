/**
 * 面板主题色板（只影响脚本设置面板，与知乎页面主题色板独立）。
 * 8 个浅色 + 8 个深色选项，由 styles/theme/panel.less 的 [theme-light]/[theme-dark] 使用。
 */
export enum EPanelThemeLight {
  默认 = 0,
  红 = 1,
  黄 = 2,
  绿 = 3,
  灰 = 4,
  紫 = 5,
  橙 = 6,
  浅橙 = 7,
}

export enum EPanelThemeDark {
  默认 = 0,
  深色一 = 1,
  深色二 = 2,
  深色三 = 3,
  高对比度蓝 = 4,
  高对比度红 = 5,
  高对比度绿 = 6,
  纯黑 = 7,
}

export interface IPanelThemeValue {
  /** 名称 */
  name: string;
  /** 背景色 */
  background: string;
  /** 第二背景色 */
  background2: string;
  /** 主题色 */
  primary: string;
}

export type IPanelThemeConfigLight = Record<EPanelThemeLight, IPanelThemeValue>;
export type IPanelThemeConfigDark = Record<EPanelThemeDark, IPanelThemeValue>;

/** 面板浅色模式配色选项 */
export const PANEL_THEME_LIGHT: IPanelThemeConfigLight = {
  [EPanelThemeLight.默认]: { name: '默认', background: '#ffffff', background2: '', primary: 'rgb(0, 122, 255)' },
  [EPanelThemeLight.黄]: { name: '黄', background: '#faf9de', background2: '#fdfdf2', primary: 'rgb(160, 90, 0)' },
  [EPanelThemeLight.绿]: { name: '绿', background: '#cce8cf', background2: '#e5f1e7', primary: 'rgb(0, 125, 27)' },
  [EPanelThemeLight.灰]: { name: '灰', background: '#eaeaef', background2: '#f3f3f5', primary: 'rgb(142, 142, 147)' },
  [EPanelThemeLight.紫]: { name: '紫', background: '#e9ebfe', background2: '#f2f3fb', primary: 'rgb(175, 82, 222)' },
  [EPanelThemeLight.橙]: { name: '橙', background: '#FFD39B', background2: '#ffe4c4', primary: 'rgb(201, 52, 0)' },
  [EPanelThemeLight.浅橙]: { name: '浅橙', background: '#ffe4c4', background2: '#fff4e7', primary: 'rgb(255, 159, 10)' },
  [EPanelThemeLight.红]: { name: '红', background: '#ffd6d4', background2: '#f8ebeb', primary: 'rgb(255, 59, 48)' },
};

/** 面板深色模式配色选项 */
export const PANEL_THEME_DARK: IPanelThemeConfigDark = {
  [EPanelThemeDark.默认]: { name: '默认', background: '#121212', background2: '#333333', primary: '#121212' },
  [EPanelThemeDark.深色一]: { name: '深色一', background: '#15202b', background2: '#38444d', primary: '#15202b' },
  [EPanelThemeDark.深色二]: { name: '深色二', background: '#1f1f1f', background2: '#303030', primary: '#1f1f1f' },
  [EPanelThemeDark.深色三]: { name: '深色三', background: '#272822', background2: '#383932', primary: '#272822' },
  [EPanelThemeDark.高对比度蓝]: { name: '高对比度蓝', background: '#1c0c59', background2: '#191970', primary: '#1c0c59' },
  [EPanelThemeDark.高对比度红]: { name: '高对比度红', background: '#570D0D', background2: '#8B0000', primary: '#570D0D' },
  [EPanelThemeDark.高对比度绿]: { name: '高对比度绿', background: '#093333', background2: '#0c403f', primary: '#093333' },
  [EPanelThemeDark.纯黑]: { name: '纯黑', background: '#202123', background2: '#000000', primary: '#121212' },
};
