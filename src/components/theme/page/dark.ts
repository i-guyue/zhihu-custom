import { isZhihuDark, onZhihuThemeChange } from '../common';

/** 是否使用深色模式（跟随知乎当前 html[data-theme]） */
export const isDark = async () => isZhihuDark();

/** 监听知乎主题切换（不再强制改写知乎 data-theme） */
export const checkThemeDarkOrLight = (onChange: () => void) => {
  onZhihuThemeChange(onChange);
};
