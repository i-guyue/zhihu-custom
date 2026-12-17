import { isDark } from './dark';
import { EPageThemeDark, EPageThemeLight, PAGE_THEME_DARK, PAGE_THEME_LIGHT } from './page-themes';

/**
 * 获取页面悬浮模块（列表切换 tab / 顶部悬浮标题）的背景色：
 * 按知乎页面当前浅/深主题，从对应的浅色主题/深色主题方案取主表面色。
 */
export const getPageThemeBackground = async (pageThemeDark: EPageThemeDark, pageThemeLight: EPageThemeLight) => {
  const dark = await isDark();
  if (dark) {
    const scheme = PAGE_THEME_DARK[pageThemeDark] || PAGE_THEME_DARK[EPageThemeDark.知乎原生];
    return scheme.tokens.surface;
  }
  const scheme = PAGE_THEME_LIGHT[pageThemeLight] || PAGE_THEME_LIGHT[EPageThemeLight.知乎默认];
  return scheme.tokens.surface;
};
