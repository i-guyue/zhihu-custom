import { myStorage } from '../../../tools';
import { EThemeMode, applyZhihuTheme, getZhihuThemeMode, isSystemDark, isZhihuDark } from '../common';

/** 初始化知乎主题跟随系统监听（仅当前设置为「跟随系统」时响应系统深浅色变化） */
export const initZhihuTheme = () => {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystemChange = () => {
    if (+getZhihuThemeMode() === +EThemeMode.自动) {
      applyZhihuTheme(EThemeMode.自动);
    }
  };
  media.addEventListener ? media.addEventListener('change', onSystemChange) : media.addListener(onSystemChange);

  // 若当前为「跟随系统」且页面主题与系统不一致（例如上次关闭后系统主题变了），同步修正一次
  if (+getZhihuThemeMode() === +EThemeMode.自动 && isZhihuDark() !== isSystemDark()) {
    applyZhihuTheme(EThemeMode.自动);
  }
};

/** 面板中切换知乎外观主题：读取刚保存的配置并应用到知乎网页版主题 */
export const changeZhihuTheme = async () => {
  const { zhihuTheme = EThemeMode.自动 } = await myStorage.getConfig();
  applyZhihuTheme(zhihuTheme);
};
