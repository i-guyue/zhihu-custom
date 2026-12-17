import { dom, myStorage } from '../../../tools';
import { EThemeMode, isZhihuDark } from '../common';
import { EPanelThemeDark, EPanelThemeLight } from './panel-themes';

/** 只刷新面板主题属性：自动跟随知乎当前主题；浅色/深色固定面板模式；配色取面板自己的色板 */
export const initPanelTheme = async () => {
  const domHTML = dom('html');
  if (!domHTML) return;
  const {
    panelThemeMode = EThemeMode.自动,
    panelThemeLight = EPanelThemeLight.默认,
    panelThemeDark = EPanelThemeDark.深色一,
  } = await myStorage.getConfig();
  const panelDark = +panelThemeMode === +EThemeMode.自动 ? isZhihuDark() : +panelThemeMode === +EThemeMode.深色;
  if (panelDark) {
    domHTML.setAttribute('theme-dark', `${panelThemeDark}`);
    domHTML.removeAttribute('theme-light');
  } else {
    domHTML.setAttribute('theme-light', `${panelThemeLight}`);
    domHTML.removeAttribute('theme-dark');
  }
};
