import { isDark } from './dark';
import { EPageThemeDark, EPageThemeLight, PAGE_THEME_DARK, PAGE_THEME_LIGHT } from './page-themes';

/** 原创内容颜色高亮设置（按浅/深色页面主题方案取高亮底色） */
export const doHighlightOriginal = async (
  backgroundHighlightOriginal = '',
  pageThemeDark: EPageThemeDark,
  pageThemeLight: EPageThemeLight,
) => {
  if (backgroundHighlightOriginal) return `background: ${backgroundHighlightOriginal}!important;`;
  if (await isDark()) {
    const scheme = PAGE_THEME_DARK[pageThemeDark] || PAGE_THEME_DARK[EPageThemeDark.知乎原生];
    return `background: ${scheme.tokens.elevated}!important;`;
  }
  if (+pageThemeLight === +EPageThemeLight.知乎默认) return 'background: rgb(251,248,241)!important;';
  const scheme = PAGE_THEME_LIGHT[pageThemeLight] || PAGE_THEME_LIGHT[EPageThemeLight.知乎默认];
  return `background: ${scheme.tokens.secondary}!important;`;
};
