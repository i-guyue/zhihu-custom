import { dom } from '../../../tools';
import { THEME_MODE_OPTIONS } from '../common';
import { IPageThemeScheme, PAGE_THEME_DARK, PAGE_THEME_LIGHT } from './page-themes';
import { radioBackground } from '../radio';
import { INPUT_NAME_PAGE_THEME_DARK, INPUT_NAME_PAGE_THEME_LIGHT, INPUT_NAME_ZHIHU_THEME } from './types';

/** 添加页面「背景配色」选择元素（知乎外观主题 + 页面浅/深色配色各自独立方案） */
export const createHTMLBackgroundSetting = (domMain: HTMLElement) => {
  const themeToRadio = (o: Record<string, IPageThemeScheme>, name: string, color: string) =>
    Object.keys(o)
      .map((key) => radioBackground(name, key, o[key].tokens.page, color, o[key].name, o[key].tokens.accent))
      .join('');

  dom('.ctz-set-background', domMain)!.innerHTML =
    `<div class="ctz-form-box-item">${
      `<div>页面主题</div>` +
      `<div id="CTZ_PAGE_THEME_MODE">${THEME_MODE_OPTIONS.map((i) => radioBackground(INPUT_NAME_ZHIHU_THEME, i.value, i.background, i.color, i.label, i.background)).join('')}</div>`
    }</div>` +
    `<div class="ctz-form-box-item">${`<div class="ctz-theme-desc">页面主题与知乎「设置 → 外观」一致：切换会保存为知乎主题；脚本设置面板的深浅可跟随知乎。下面的浅色/深色主题配色各自独立配置。</div>`}</div>` +
    `<div class="ctz-form-box-item">${`<div>浅色主题</div>` + `<div id="CTZ_PAGE_THEME_LIGHT">${themeToRadio(PAGE_THEME_LIGHT as unknown as Record<string, IPageThemeScheme>, INPUT_NAME_PAGE_THEME_LIGHT, '#000')}</div>`}</div>` +
    `<div class="ctz-form-box-item">${`<div>深色主题</div>` + `<div id="CTZ_PAGE_THEME_DARK">${themeToRadio(PAGE_THEME_DARK as unknown as Record<string, IPageThemeScheme>, INPUT_NAME_PAGE_THEME_DARK, '#f7f9f9')}</div>`}</div>`;
};
