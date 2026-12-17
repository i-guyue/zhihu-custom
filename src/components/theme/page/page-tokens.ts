import { IPageThemeTokens } from './page-themes';

/**
 * 新版知乎页面配色：把页面主题方案的 token 转成知乎语义 CSS 变量覆盖样式。
 *
 * 背景：
 * - 新版知乎组件（侧栏/顶栏/卡片/输入框/浮层等）大多从 --MapUIFrame* / --GBK* / --MapText* 取色，
 *   覆盖这些变量即可整页统一换色，不依赖逐个旧选择器。
 * - 这些 --MapUIFrame* / --GBK* / --MapText* 是知乎在 CSS 中定义的「CSS 自定义属性名（CSS 变量名）」，
 *   不是 background-color / color / border-color 这类 CSS 声明属性名。
 *   知乎样式内部写的是类似 `background-color: var(--GBK10C)`、`color: var(--GBK02A)`、
 *   `border-color: var(--GBK09A)`，组件通过 var(--变量名) 把变量值用到背景、文字、边框等属性上。
 *   我们这里只改这些变量的「颜色值」，不改写任何 CSS 属性本身。
 * - 知乎在 html 上通过 --flag-light / --flag-dark 做明暗切换；浅色选择器只作用在
 *   html:not([data-theme='dark'])，深色选择器只作用在 html[data-theme='dark']，避免两套变量互相污染。
 * - --GBK* / --GBL* 是知乎旧组件仍在使用的别名（例如 --GBK99A: var(--MapUIFrame99A)），
 *   部分组件直接写 var(--MapUIFrame99A) / var(--MapText02A)，所以两套变量名都覆盖并加 !important，
 *   保证新注入样式压过知乎原始定义。
 */

type RGB = [number, number, number];

/** 解析 #rgb / #rrggbb 颜色为 [r, g, b] */
const parseHex = (hex: string): RGB => {
  let h = (hex || '#ffffff').trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** [r, g, b] 转 #rrggbb */
const toHex = (rgb: RGB) =>
  '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

/** 两色混合：weight 为 b 的占比（0~1），用于从现有 token 派生弱化文字色 */
const mixColor = (a: string, b: string, weight: number): string => {
  const ca = parseHex(a);
  const cb = parseHex(b);
  return toHex([0, 1, 2].map((i) => ca[i] * (1 - weight) + cb[i] * weight) as RGB);
};

/**
 * 根据页面主题方案的完整 token 生成知乎新版主题变量覆盖样式。
 *
 * 参数 tokens 就是 page-themes.ts 里每套浅色/深色方案定义的 10 个颜色字段：
 * page / surface / secondary / elevated / border / borderStrong / text / sub / muted / accent。
 * 这些字段与知乎变量的对应关系见下方 vars 表；不在此表中的知乎变量（如遮罩黑、反白、状态色）
 * 保持知乎默认。
 */
export const buildZhihuThemeVars = (tokens: IPageThemeTokens, mode: 'light' | 'dark') => {
  // 知乎的弱文字/禁用文字变量比 muted 再淡一档，这里由 muted 向主表面色混合派生
  const textFaint = mixColor(tokens.muted, tokens.surface, 0.55);

  /**
   * 主题变量表（最终会生成形如 `--MapUIFrame10C:#xxxxxx!important;` 的 CSS 自定义属性声明）：
   * - key：CSS 变量名（CSS 自定义属性名，以 -- 开头），由知乎前端样式定义并被组件用 var() 引用；
   *   不是 CSS 属性名：这里不是 `background-color` / `border-color`，而是 `--MapUIFrame10C` 这类变量名。
   *   每个语义角色同时写两组变量名：
   *   --MapUIFrameXX / --MapTextXX / --MapInfo 等：知乎新版语义变量名（部分新组件直接引用）；
   *   --GBKXX / --GBLXX：知乎旧别名（例如 --GBK99A: var(--MapUIFrame99A)，大量组件仍通过它取值）。
   * - value：赋给该 CSS 变量的颜色值（#rrggbb），不是完整的 CSS 声明；
   *   能影响背景还是文字/边框取决于知乎组件里 `var(--变量名)` 写在哪个属性上。
   */
  const vars: Record<string, string> = {
    // CSS 变量名：--MapUIFrame10C（别名 --GBK10C）｜变量值：tokens.page（页面最外层 wash）
    // 用途：body 等页面最底层的背景色（组件通常写在 background/background-color 上）
    '--MapUIFrame10C': tokens.page,
    '--GBK10C': tokens.page,
    // CSS 变量名：--MapUIFrame99A（别名 --GBK99A）｜变量值：tokens.surface（主表面）
    // 用途：侧栏、顶栏、信息流卡片、问题/回答主容器等大面积区域背景色
    '--MapUIFrame99A': tokens.surface,
    '--GBK99A': tokens.surface,
    // CSS 变量名：--MapUIFrame10A（别名 --GBK10A）｜变量值：tokens.secondary（次级表面）
    // 用途：搜索框、输入框、表单控件、hover/选中态等控件底色
    '--MapUIFrame10A': tokens.secondary,
    '--GBK10A': tokens.secondary,
    // CSS 变量名：--MapUIFrame99C（别名 --GBK99C）｜变量值：tokens.elevated（浮层表面）
    // 用途：下拉菜单、Popover、Tooltip、弹窗等悬浮容器背景色
    '--MapUIFrame99C': tokens.elevated,
    '--GBK99C': tokens.elevated,
    // CSS 变量名：--MapUIFrame09A / 09B / 09C（别名 --GBK09A/09B/09C）｜变量值：tokens.border
    // 用途：卡片描边、表单边框、列表分隔线等边线（09B/09C 为较弱/较深分隔，统一用 border 保证色系一致）
    '--MapUIFrame09A': tokens.border,
    '--GBK09A': tokens.border,
    '--MapUIFrame09B': tokens.border,
    '--GBK09B': tokens.border,
    '--MapUIFrame09C': tokens.border,
    '--GBK09C': tokens.border,
    // CSS 变量名：--MapUIFrame08A（别名 --GBK08A）｜变量值：tokens.borderStrong（强调边框）
    // 用途：输入框边线、控件分隔、禁用态描边等较明显的边框
    '--MapUIFrame08A': tokens.borderStrong,
    '--GBK08A': tokens.borderStrong,
    // CSS 变量名：--MapText02A（别名 --GBK02A）｜变量值：tokens.text（主文字）
    // 用途：标题、正文等主要文字颜色（组件写在 color 属性上）
    '--MapText02A': tokens.text,
    '--GBK02A': tokens.text,
    // CSS 变量名：--MapText03A / 04A（别名 --GBK03A/04A）｜变量值：tokens.sub（次级文字）
    // 用途：辅助说明、作者名、正文次级信息等文字颜色
    '--MapText03A': tokens.sub,
    '--GBK03A': tokens.sub,
    '--MapText04A': tokens.sub,
    '--GBK04A': tokens.sub,
    // CSS 变量名：--MapText05A / 06A（别名 --GBK05A/06A）｜变量值：tokens.muted（弱文字）
    // 用途：时间、计数、占位提示、次要标签等弱化文字颜色
    '--MapText05A': tokens.muted,
    '--GBK05A': tokens.muted,
    '--MapText06A': tokens.muted,
    '--GBK06A': tokens.muted,
    // CSS 变量名：--MapText07A（别名 --GBK07A/07B）｜变量值：textFaint（禁用/最弱文字）
    // 用途：禁用态文字或极弱提示文字，由 muted 向主表面色混合得到
    '--MapText07A': textFaint,
    '--GBK07A': textFaint,
    '--GBK07B': textFaint,
    // CSS 变量名：--MapInfo / --MapBrand / --MapBrandAlt / --MapLink（别名 --GBL01A/--GBL07A）
    // 变量值：tokens.accent（强调色）
    // 用途：选中态、主按钮、品牌标记、链接与交互高亮等；组件写在 color / background-color / border-color 上
    '--MapInfo': tokens.accent,
    '--GBL01A': tokens.accent,
    '--MapBrand': tokens.accent,
    '--MapBrandAlt': tokens.accent,
    '--MapLink': tokens.accent,
    '--GBL07A': tokens.accent,
  };

  // 浅色模式只作用于非 dark 的 html；深色模式只在 html[data-theme='dark'] 下覆盖，避免两套变量互相污染
  const selector = mode === 'light' ? "html:not([data-theme='dark'])" : "html[data-theme='dark']";
  // 每条声明都是 CSS 自定义属性（变量名: 颜色值），不是 background-color: xxx；加 !important 确保压过知乎原生变量定义
  const varsCss = `${selector}{${Object.entries(vars)
    .map(([name, value]) => `${name}:${value}!important;`)
    .join('')}}`;
  // 兜底：首页根容器/顶部导航部分区域直接写死了默认背景色或走私有样式，不读取上面的语义变量，补充根级覆盖
  const fallbackCss =
    `${selector} body,${selector} #root,${selector} header.LeanAppHeaderBar` +
    `{background-color:${tokens.surface}!important;}`;
  return varsCss + fallbackCss;
};
