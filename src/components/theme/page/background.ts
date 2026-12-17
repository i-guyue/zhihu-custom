import { fnAppendStyle, fnReturnStr, myStorage } from '../../../tools';
import { isDark } from './dark';
import { EPageThemeDark, EPageThemeLight, PAGE_THEME_DARK, PAGE_THEME_LIGHT } from './page-themes';
import { buildZhihuThemeVars } from './page-tokens';

/** 修改知乎页面主题的 css（新版知乎 CSS 变量覆盖） */
export const myBackground = {
  /** 初始化（仅处理知乎页面样式，面板主题由 components/theme/panel 独立负责） */
  init: async function () {
    const config = await myStorage.getConfig();
    const { pageThemeDark = EPageThemeDark.知乎原生, pageThemeLight = EPageThemeLight.知乎默认, colorText1 } = config;
    const useDark = await isDark();

    /**
     * 知乎页面配色注入（CTZ_STYLE_BACKGROUND）属于视觉修改，受样式总开关控制。
     * 页面主题跟随知乎当前 data-theme：深色用 pageThemeDark 方案、浅色用 pageThemeLight 方案；
     * 对应方案选第 0 套（知乎默认 / 知乎原生）时不注入样式。关闭时注入空串清掉旧样式；
     * 面板主题属性 theme-dark/theme-light 由 panel 模块独立写入，不受总开关影响。
     */
    if (!config.sizeStyleEnabled || config.styleBackgroundEnabled === false) {
      fnAppendStyle('CTZ_STYLE_BACKGROUND', '');
      return;
    }

    const background = useDark ? this.dark(pageThemeDark) : this.light(pageThemeLight);
    fnAppendStyle(
      'CTZ_STYLE_BACKGROUND',
      background + fnReturnStr(`.ContentItem-title, body{color: ${colorText1}!important;}`, !!colorText1),
    );
  },
  /** 浅色模式：把浅色方案的完整 token 覆盖到知乎新版语义 CSS 变量 */
  light: function (pageThemeLight: EPageThemeLight) {
    if (+pageThemeLight === +EPageThemeLight.知乎默认) return '';
    const scheme = PAGE_THEME_LIGHT[pageThemeLight];
    if (!scheme) return '';
    return buildZhihuThemeVars(scheme.tokens, 'light');
  },
  /** 黑暗模式：把深色方案的完整 token 覆盖到知乎新版语义 CSS 变量 */
  dark: function (pageThemeDark: EPageThemeDark) {
    if (+pageThemeDark === +EPageThemeDark.知乎原生) return '';
    const scheme = PAGE_THEME_DARK[pageThemeDark];
    if (!scheme) return '';
    return buildZhihuThemeVars(scheme.tokens, 'dark');
  },
};
