import { dom } from '../../../tools';
import { PANEL_THEME_MODE_OPTIONS } from '../common';
import { PANEL_THEME_DARK, PANEL_THEME_LIGHT } from './panel-themes';
import { radioBackground } from '../radio';
import { INPUT_NAME_PANEL_THEME_DARK, INPUT_NAME_PANEL_THEME_LIGHT, INPUT_NAME_PANEL_THEME_MODE } from './types';

/** 添加独立的面板主题配色元素（面板浅色/深色/自动模式 + 浅/深模式下的面板色板） */
export const createHTMLPanelThemeSetting = (domMain: HTMLElement) => {
  const node = dom('#CTZ_PANEL_THEME_SETTING', domMain);
  if (!node) return;
  const themeToRadio = (o: Record<string, any>, name: string, color: string) =>
    Object.keys(o)
      .map((key) => radioBackground(name, key, o[key].background, color, o[key].name, o[key].primary))
      .join('');

  node.innerHTML =
    `<div class="ctz-form-box-item">${
      `<div>面板主题</div>` +
      `<div id="CTZ_PANEL_THEME_RADIO">${PANEL_THEME_MODE_OPTIONS.map((i) =>
        radioBackground(INPUT_NAME_PANEL_THEME_MODE, i.value, i.background, i.color, i.label, i.background),
      ).join('')}</div>`
    }</div>` +
    `<div class="ctz-form-box-item">${`<div class="ctz-theme-desc">自动：面板深浅跟随知乎当前主题；浅色/深色：面板固定为对应模式。下面分别设置浅色/深色模式下的面板配色，不会修改知乎页面。</div>`}</div>` +
    `<div class="ctz-form-box-item">${`<div>浅色主题</div>` + `<div id="CTZ_PANEL_THEME_LIGHT">${themeToRadio(PANEL_THEME_LIGHT as unknown as Record<string, any>, INPUT_NAME_PANEL_THEME_LIGHT, '#000')}</div>`}</div>` +
    `<div class="ctz-form-box-item">${`<div>深色主题</div>` + `<div id="CTZ_PANEL_THEME_DARK">${themeToRadio(PANEL_THEME_DARK as unknown as Record<string, any>, INPUT_NAME_PANEL_THEME_DARK, '#f7f9f9')}</div>`}</div>`;
};
