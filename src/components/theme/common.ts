/** 知乎页面当前主题：以知乎自身的 html[data-theme] 为唯一依据 */
export const isZhihuDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

const themeListeners: Array<() => void> = [];
let themeObserver: MutationObserver | undefined;

/** 监听知乎 html[data-theme] 变化：只注册一个 MutationObserver，多处可订阅 */
export const onZhihuThemeChange = (callback: () => void) => {
  themeListeners.push(callback);
  if (themeObserver) return;
  const elementHTML = document.documentElement;
  if (!elementHTML) return;
  let prevDark = isZhihuDark();
  themeObserver = new MutationObserver(() => {
    const dark = isZhihuDark();
    if (dark === prevDark) return;
    prevDark = dark;
    themeListeners.forEach((fn) => fn());
  });
  themeObserver.observe(elementHTML, { attributes: true, attributeFilter: ['data-theme'] });
};

/**
 * 主题模式（知乎外观主题与面板主题模式共用）：
 * 浅色 / 深色 / 自动（知乎外观显示为「跟随系统」，面板主题显示为「自动」）
 */
export enum EThemeMode {
  浅色,
  深色,
  自动,
}

/** 知乎外观主题单选项配置（与知乎「设置 → 外观」一致：浅色 / 深色 / 跟随系统） */
export const THEME_MODE_OPTIONS = [
  { label: '浅色', value: EThemeMode.浅色, background: '#fff', color: '#69696e' },
  { label: '深色', value: EThemeMode.深色, background: '#000', color: '#fff' },
  { label: '跟随系统', value: EThemeMode.自动, background: 'linear-gradient(to right, #fff, #000)', color: '#000' },
];

/** 面板主题模式单选项配置（浅色 / 深色 / 自动） */
export const PANEL_THEME_MODE_OPTIONS = [
  { label: '浅色', value: EThemeMode.浅色, background: '#fff', color: '#69696e' },
  { label: '深色', value: EThemeMode.深色, background: '#000', color: '#fff' },
  { label: '自动', value: EThemeMode.自动, background: 'linear-gradient(to right, #fff, #000)', color: '#000' },
];

/** 系统当前是否深色 */
export const isSystemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

/** 读取 Cookie（知乎主题 Cookie 挂在 .zhihu.com 域下） */
const getCookieValue = (name: string) => {
  const target = document.cookie.split('; ').find((item) => item.startsWith(`${name}=`));
  return target ? decodeURIComponent(target.slice(name.length + 1)) : '';
};

/** 写入知乎主题相关 Cookie（Path=/、Domain=.zhihu.com，跨 www / zhuanlan 生效） */
const setZhihuCookie = (name: string, value: string) => {
  document.cookie = `${name}=${value}; Path=/; Domain=.zhihu.com; Max-Age=31536000; SameSite=Lax; Secure`;
};

/** 读取知乎当前外观主题设置：浅色 / 深色 / 跟随系统 */
export const getZhihuThemeMode = (): EThemeMode => {
  const mode = getCookieValue('themeModeApp');
  const themeCookie = getCookieValue('themeApp') || getCookieValue('theme');
  if (mode === 'system') return EThemeMode.自动;
  if (mode === 'manual' || themeCookie) {
    const theme = themeCookie || document.documentElement.getAttribute('data-theme') || 'light';
    return theme === 'dark' ? EThemeMode.深色 : EThemeMode.浅色;
  }
  return EThemeMode.自动;
};

/**
 * 切换知乎网页版主题（与知乎「设置 → 外观」等效）：
 * 写入知乎自身的主题 Cookie 持久化，并立即同步 data-theme、colorScheme 与页面事件。
 */
export const applyZhihuTheme = (zhihuTheme: EThemeMode) => {
  const mode = zhihuTheme === undefined ? EThemeMode.自动 : +zhihuTheme;
  const dark = mode === EThemeMode.深色 || (mode === EThemeMode.自动 && isSystemDark());
  const value = dark ? 'dark' : 'light';
  setZhihuCookie('theme', value);
  setZhihuCookie('themeApp', value);
  setZhihuCookie('themeModeApp', mode === EThemeMode.自动 ? 'system' : 'manual');

  const root = document.documentElement;
  root.setAttribute('data-theme', value);
  root.style.colorScheme = value;
  if (document.visibilityState === 'visible') {
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    window.dispatchEvent(new FocusEvent('focus'));
  }
};
