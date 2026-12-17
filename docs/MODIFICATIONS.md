# 项目修改说明

> 对应 `docs/CHANGELOG_THIS.md` 的改动说明，按**当前最终实现**组织，记录架构、职责边界与关键约定，便于对照源码阅读。
> 日期：2026-12-17　范围：`src/`、`index.html`、构建产物 `index.js`

---

## 一、项目机制速览

| 机制 | 位置 | 作用 |
| --- | --- | --- |
| 配置存储 | `src/tools/storage.ts` 的 `myStorage` | 设置保存在 `pfConfig` 一个对象中；`getConfig()` 读、`updateConfigItem()` 写。开关的 `name` 即配置 key |
| 默认配置 | `src/config/index.ts` 的 `CONFIG_DEFAULT` | 启动时与已存配置合并，缺字段用默认值补齐；旧主题键在启动时重置并清理 |
| 类型声明 | `src/config/types.ts` 的 `IPfConfig` | 统一声明配置字段，新增配置需同时补类型与默认值 |
| 样式注入 | `src/tools/` 的 `fnAppendStyle(id, css)` | 按 id 创建/覆盖 `<style>` 标签，传空串即清除对应样式 |

面板链路：

```text
index.html（静态骨架）→ initHTML() 渲染动态开关 → initOperate() 事件委托
    ├─ fnChanger()  按开关 name 分发刷新
    └─ echoData()   打开面板时回填配置
    → 各业务模块 init() 注入 <style> 或页面按钮
```

隐藏模块的数据源是 `src/components/hidden/configs.ts` 的 `HIDDEN_ARRAY`：二级分组数组，每项含
`key / name / desc / content`，`content` 是二维数组，元素形如 `{ label, value, css, tooltip }`。
`HIDDEN_ARRAY_MORE` 用于「多个 key 全开才生效」的组合规则。

---

## 二、主题系统

### 1. 总体结构

主题分为两个互不耦合的域：

- **知乎页面主题**：控制知乎网页本身的配色，目标节点是 `html[data-theme]`，由 `theme/page/` 负责；属于视觉修改，受样式总开关 `sizeStyleEnabled` 及其子开关 `styleBackgroundEnabled` 控制。
- **脚本面板主题**：只控制脚本设置面板的外观，目标属性是 `html[theme-light]` / `html[theme-dark]`，由 `theme/panel/` 负责；始终生效，不受样式总开关影响。

共享的知乎主题读取与切换逻辑在 `theme/common.ts`：

- `isZhihuDark()`：以知乎 `html[data-theme="dark"]` 为唯一深浅依据。
- `onZhihuThemeChange()`：只注册一个 `MutationObserver`，监听 `data-theme` 变化并通知所有订阅方。
- `EThemeMode`：`浅色 / 深色 / 自动`，知乎外观主题与面板主题模式共用。
- `THEME_MODE_OPTIONS`：知乎外观主题选项「浅色 / 深色 / 跟随系统」。
- `PANEL_THEME_MODE_OPTIONS`：面板主题选项「浅色 / 深色 / 自动」。
- `getZhihuThemeMode()`：从知乎 Cookie `themeModeApp` 与 `themeApp` / `theme` 读取当前实际外观设置。
- `applyZhihuTheme()`：写入知乎主题 Cookie（`theme` / `themeApp` = `light|dark`，`themeModeApp` = `manual|system`），同步 `html[data-theme]`、`style.colorScheme`，并派发 `visibilitychange` / `focus` 事件通知知乎组件刷新。

`index.ts` 启动时依次执行 `myBackground.init()`、`initPanelTheme()`、`mySize.init()`，再通过 `checkThemeDarkOrLight()` 注册 `data-theme` 变化回调，刷新页面背景、面板主题与悬浮配色。

### 2. 页面主题

#### 2.1 页面主题模式（知乎外观）

`zhihuTheme` 控制知乎网页版外观主题：

- 浅色 / 深色：调用 `applyZhihuTheme()` 写入知乎 Cookie 并同步 `data-theme`。
- 跟随系统（`EThemeMode.自动`）：`initZhihuTheme()` 监听 `matchMedia('(prefers-color-scheme: dark)')`，系统深浅变化时重新应用主题；启动时若知乎当前主题与系统不一致也会同步一次。
- 打开面板时，`echoData()` 对 `INPUT_NAME_ZHIHU_THEME` 单选使用 `getZhihuThemeMode()` 回填，保证面板显示与知乎实际设置一致。

#### 2.2 页面配色方案

页面配色方案定义在 `theme/page/page-themes.ts`，浅色、深色各自独立设计、数量一致（各 7 套）：

| 类别 | 枚举与数据 | 方案 |
| --- | --- | --- |
| 浅色 | `EPageThemeLight` / `PAGE_THEME_LIGHT` | 知乎默认 / 雾蓝 / 暮紫 / 琥珀 / 海盐 / 云灰 / 豆沙 |
| 深色 | `EPageThemeDark` / `PAGE_THEME_DARK` | 知乎原生 / 石墨黑 / 深海蓝 / 墨绿 / 暖炭 / 暗紫 / 纯黑 OLED |

每套方案由 `IPageThemeScheme` 描述，含 10 个 token（`IPageThemeTokens`）：

| token | 角色 |
| --- | --- |
| `page` | 页面最外层 wash 底色 |
| `surface` | 主表面：侧栏、顶栏、卡片、主容器 |
| `secondary` | 次级表面：输入框、搜索框、控件/hover |
| `elevated` | 浮层表面：菜单、弹窗、Tooltip |
| `border` | 常规边框/分隔线 |
| `borderStrong` | 强调边框/控件描边 |
| `text` | 主文字 |
| `sub` | 次级文字 |
| `muted` | 弱文字/占位 |
| `accent` | 强调色：选中态、主按钮、链接 |

配置字段为 `pageThemeLight` / `pageThemeDark`。第 0 套（`EPageThemeLight.知乎默认` / `EPageThemeDark.知乎原生`）对应 `myBackground.light()/dark()` 返回空串，不注入任何覆盖，保持知乎原生外观。

#### 2.3 新版知乎 CSS 变量覆盖

`theme/page/page-tokens.ts` 的 `buildZhihuThemeVars(tokens, mode)` 把方案 token 转成知乎语义 CSS 变量覆盖，浅色选择器为 `html:not([data-theme='dark'])`，深色选择器为 `html[data-theme='dark']`：

| 方案 token | 覆盖的 CSS 变量（及别名） | 作用 |
| --- | --- | --- |
| `page` | `--MapUIFrame10C` / `--GBK10C` | 页面最外层 wash |
| `surface` | `--MapUIFrame99A` / `--GBK99A` | 主表面（侧栏/顶栏/卡片/主容器） |
| `secondary` | `--MapUIFrame10A` / `--GBK10A` | 次级表面（输入框/搜索框/控件/hover） |
| `elevated` | `--MapUIFrame99C` / `--GBK99C` | 浮层表面（菜单/弹窗/Tooltip） |
| `border` | `--MapUIFrame09A` / `09B` / `09C` 及 `--GBK09A/09B/09C` | 边框、分隔线 |
| `borderStrong` | `--MapUIFrame08A` / `--GBK08A` | 强调边框、输入框边线、禁用态描边 |
| `text` | `--MapText02A` / `--GBK02A` | 主文字 |
| `sub` | `--MapText03A` / `04A` 及 `--GBK03A/04A` | 次级文字 |
| `muted` | `--MapText05A` / `06A` 及 `--GBK05A/06A` | 弱文字 |
| `muted` 与 `surface` 混合 | `--MapText07A` / `--GBK07A/07B` | 禁用/最弱文字（向主表面色混合 55%） |
| `accent` | `--MapInfo` / `--MapBrand` / `--MapBrandAlt` / `--MapLink` 及 `--GBL01A` / `--GBL07A` | 强调色、链接与交互高亮 |

说明：

- key 是 CSS 自定义属性名（CSS 变量名），不是 `background-color` / `color` 等 CSS 属性名；变量最终影响哪个属性取决于知乎组件中 `var(--变量名)` 的使用位置。
- 所有变量声明带 `!important`，同时覆盖知乎新版语义名与 `--GBK*` / `--GBL*` 旧别名。
- 除变量覆盖外，额外为 `body`、`#root`、`header.LeanAppHeaderBar` 设置 `background-color: tokens.surface !important` 兜底，避免首页顶部栏/根容器残留原生色条。
- 知乎遮罩黑、反白文字、状态色（成功/警告等）不在覆盖范围内，保持知乎默认。
- 旧版 `NAME_BACKGROUND_*` / `DARK_NAME_COLOR_*` 选择器白名单着色方式已移除，页面配色只通过 CSS 变量注入。
- 页面配色样式由 `myBackground.init()` 注入 `CTZ_STYLE_BACKGROUND`；总开关关闭或 `styleBackgroundEnabled === false` 时注入空串还原原生；`colorText1` 作为独立文字颜色项单独拼接 `.ContentItem-title, body{color: ...}`。

### 3. 面板主题

面板主题由 `panelThemeMode` 控制：

- 浅色 / 深色：面板固定为对应模式。
- 自动（默认）：跟随 `isZhihuDark()` 的当前值。
- `initPanelTheme()` 根据模式写入 `html[theme-light]` 或 `html[theme-dark]` 属性，值为面板色板索引（`panelThemeLight` / `panelThemeDark`）。

面板色板定义在 `theme/panel/panel-themes.ts`：

| 类别 | 枚举与数据 | 数量 |
| --- | --- | --- |
| 浅色 | `EPanelThemeLight` / `PANEL_THEME_LIGHT` | 8 套（默认 / 红 / 黄 / 绿 / 灰 / 紫 / 橙 / 浅橙） |
| 深色 | `EPanelThemeDark` / `PANEL_THEME_DARK` | 8 套（默认 / 深色一 / 深色二 / 深色三 / 高对比度蓝 / 高对比度红 / 高对比度绿 / 纯黑） |

`styles/theme/panel.less` 中的 `BackgroundLight` / `BackgroundDark` 按色板的 `background` / `background2` 替换面板主表面、卡片、控件表面与强调色；面板浅色模式显式设置深色文字，避免知乎深色页面下继承白色文字。面板控件（按钮、下拉、单选框、屏蔽词标签、黑名单条目/菜单）的深色样式都集中在面板主题 Mixin 中，以 `#CTZ_DIALOG` 等面板 ID 限定作用域，不误伤页面元素，也不依赖样式总开关。

### 4. 主题命名与配置清理

全局统一命名：

| 语义 | 配置 key | 枚举/数据 | 输入常量 |
| --- | --- | --- | --- |
| 知乎外观主题 | `zhihuTheme` | `EThemeMode`、`THEME_MODE_OPTIONS` | `INPUT_NAME_ZHIHU_THEME` |
| 页面浅/深色配色 | `pageThemeLight` / `pageThemeDark` | `EPageThemeLight/Dark`、`PAGE_THEME_LIGHT/DARK` | `INPUT_NAME_PAGE_THEME_LIGHT/DARK` |
| 面板主题模式 | `panelThemeMode` | `EThemeMode`、`PANEL_THEME_MODE_OPTIONS` | `INPUT_NAME_PANEL_THEME_MODE` |
| 面板浅/深色配色 | `panelThemeLight` / `panelThemeDark` | `EPanelThemeLight/Dark`、`PANEL_THEME_LIGHT/DARK` | `INPUT_NAME_PANEL_THEME_LIGHT/DARK` |

DOM id 对应统一为 `CTZ_PAGE_THEME_MODE` / `CTZ_PAGE_THEME_LIGHT` / `CTZ_PAGE_THEME_DARK` 与 `CTZ_PANEL_THEME_RADIO` / `CTZ_PANEL_THEME_LIGHT` / `CTZ_PANEL_THEME_DARK`。

旧主题配置不做值迁移：启动时若检测到旧键 `theme` / `themeLight` / `themeDark` / `panelTheme`，将六个主题相关配置恢复为默认值（`zhihuTheme = 自动`、`pageThemeLight = 知乎默认`、`pageThemeDark = 知乎原生`、`panelThemeMode = 自动`、`panelThemeLight = 默认`、`panelThemeDark = 深色一`），并删除旧键。

### 5. 主题代码与样式布局

```text
components/theme/
  common.ts                 共享主题检测、模式枚举、选项、知乎主题读取/切换
  radio.ts                  共用单选卡片 markup
  page/
    background.ts           页面配色注入入口 myBackground.init/light/dark
    page-themes.ts          页面 7 浅 + 7 深方案与完整 token
    page-tokens.ts          方案 token → 知乎 CSS 变量覆盖
    dark.ts                 页面 isDark / checkThemeDarkOrLight
    highlight.ts            原创内容高亮底色
    theme-color.ts          悬浮模块页面主题背景色
    zhihu-theme.ts          知乎外观主题切换 / 跟随系统监听
    create-html.ts          页面「背景配色」设置 UI
    types.ts                页面输入常量
  panel/
    theme.ts                initPanelTheme
    panel-themes.ts         面板 8 浅 + 8 深色板
    create-html.ts          面板主题设置 UI
    types.ts                面板输入常量

styles/theme/
  tokens.less               主题公共变量
  panel.less                面板按钮/下拉/单选框/黑名单/屏蔽词等主题样式
  page.less                 页面注入按钮的浅/深色样式
```

页面注入按钮（导出回答 / 屏蔽用户 / 获取回答链接等）由 `styles/theme/page.less` 按 `html[data-theme]` 驱动，默认浅色、`data-theme=dark` 覆盖，主按钮使用知乎蓝 `#0066ff`；通过 `:not(#CTZ_DIALOG *, #CTZ_EXTRA_OUTPUT_DIALOG *)` 排除设置面板，面板按钮由 `panel.less` 独立控制。页面按钮样式位于始终注入的 `INNER_CSS`，与样式总开关解耦。

### 6. 左侧菜单作用域

`#CTZ_DIALOG_MENU` 用不可点击的分组标题（`.ctz-menu-group`）分为两组：

- 「修改知乎页面」：外观样式 / 显示修改 / 界面清理 / 内容过滤 / 悬浮增强 / 数据记录
- 「脚本面板」：面板主题 / 脚本设置 / 诊断工具

页面项保持原样式，面板项带 `data-scope="panel"` 并在右侧显示「面板」小标签。菜单迭代选择器统一为 `#CTZ_DIALOG_MENU>div[data-href]`（`menu.ts` 的 `initMenu` / `fnChangeMenu` / `createHTMLRightTitle`），分组标题不参与菜单切换。

---

## 三、样式总开关与分项开关

- **总开关** `sizeStyleEnabled`（默认 `false`）：关闭后背景/主题、版心与字体尺寸、自定义 CSS、视频样式均不注入，知乎页面保持原生；配置值保留，重新打开立即恢复。脚本 UI 按钮和隐藏/过滤规则继续生效。
- **7 个视觉分项**（默认全开）：`styleWidthEnabled` / `styleFontEnabled` / `styleImageEnabled` / `styleListVideoEnabled` / `styleBackgroundEnabled` / `styleCustomCssEnabled` / `styleVideoEnabled`。各模块注入前判断对应开关；`fn-changer.ts` 的 `changeStyleEnabled` 统一调用各模块刷新（模块幂等）。UI 上开关位于各功能块标题行右侧（`.ctz-title-with-switch`）。
- 总开关标题使用 `.ctz-title-multiline`，长说明可换行不裁切。

---

## 四、隐藏与内容过滤

### 1. 规则数据与分组

全部隐藏项在 `hidden/configs.ts`，按页面/功能分为 8 个二级分组；每项通过 `tooltip` 说明屏蔽对象，由 `createHiddenItemHTML` 渲染为 `.ctz-hidden-item-desc`。

每个二级分组顶部提供一键开关（`toggle-all.ts`）：批量写回该组所有 `hiddenXxx` 配置项，不新增存储字段；开关状态由「该组是否全部开启」推导。

### 2. 关注页写作区与想法

- `hiddenWriteArea` 对应 CSS `.Topstory .WriteArea{display:none;}`，隐藏关注页顶部「分享此刻的想法」写作区。
- 「关注列表高亮原创内容」（`highlightOriginal`，默认开启）只作用于回答/文章等原创条目；`PinItem` 想法不参与整卡高亮（条件中排除 `isTip`），因此隐藏写作区后首条想法卡片不会出现背景色与边框；自定义 `backgroundHighlightOriginal` 仍优先使用。

### 3. 失效检测

`hidden/check-invalid.ts` 在打开面板时检查当前页面已开启的隐藏规则：

- 展开已开启的 `HIDDEN_ARRAY` 项与 keys 全开的 `HIDDEN_ARRAY_MORE` 组合项；
- 只提取 `display:none` / `visibility:hidden` / `font-size:0` / `height:0` 等隐藏意图选择器，忽略布局修正块；
- `PAGE_TYPES` + `detectCurrentPages` 限制只检查当前页面适用规则；
- 广告等条件展示规则由 `isConditionalRule` 计入「跳过」，不计为失效；
- 同一规则多个选择器命中任意一个即有效；`:has()` 不兼容时按有效处理；无失效显示绿色概要，有失效显示红色概要及明细。

### 4. 新版知乎结构适配

- 顶部栏容器使用 `header.LeanAppHeaderBar`；顶部三项「关注/推荐/热榜」按 `header.LeanAppHeaderBar a[href=...]` 匹配。
- 左侧竖排导航按 `aside a[href="https://..."]` 匹配，链接使用完整绝对 URL。
- 看山入口使用稳定类名 `.KanshanCornerButton`。
- 问题头部使用 `.PageHeader`、`[data-za=QuestionDescription]`、`FollowButton`、`WriteAnswerButton`、`QuestionButtonGroup-invite`、`.Tag:has(a.TopicLink)` 等稳定特征。
- 创作中心补 `.Topstory .CreatorEntrance`；盐选作者平台补 `.New-KfeCollection-CreateSaltCard`；话题浏览/讨论量补 `.TopicMetaCard-voteCard`。
- 推荐关注用 `.Card:has(> div > button):has(a[href*="/people/"])` 匹配，避免误伤写想法卡。
- 右侧栏 5 项（创作中心/盐言作者平台/推荐关注/知乎指南/大家都在搜）全部隐藏时，组合规则同时隐藏 `[data-za-detail-view-path-module="RightSideBar"]` 容器并设置 `.Topstory-mainColumn{margin:0 auto;}`，避免空白占位。
- 评论用户信息容器、问题头部等类名链同步更新。

**选择器约定**：优先使用 `href`（带容器限定）/ `aria-label` / `data-za-*` / 语义类名 / `:has()` 等稳定特征；`css-xxxxx` 是打包哈希类名，仅在无稳定特征时使用。按 `href` 匹配必须限定容器（如 `aside`、`header.LeanAppHeaderBar`），避免误伤正文同名链接。

### 5. 二级 tab 定位

`ctz-dialog/menu.ts` 的 `getTitleOffsetTop` 在测量前临时将 `.ctz-title` 设为 `static`，读取完毕立即还原，确保分组标题为 `sticky` 时仍能拿到稳定的文档流偏移，点击任意二级 tab 都能正确定位。

---

## 五、设置面板与菜单

**主菜单 7 项**：

| 菜单 | 内容 |
| --- | --- |
| 外观样式 | 宽度 / 字体 / 图片 / 列表视频 / 视频显示 / 背景配色 / 自定义 CSS |
| 显示修改 | 标题类别 / 高亮 / 时间 / 按钮 / 购物链接 / 收起展开 |
| 界面清理 | 隐藏模块（8 组） |
| 内容过滤 | 屏蔽内容 + 黑名单 |
| 悬浮增强 | 悬浮模块 + 高性能 |
| 数据记录 | 推荐列表缓存 + 浏览历史 |
| 脚本设置 | 接口拦截 / 快捷键 / 配置导入导出 / 关于链接 |

- **多容器菜单**（`ctz-dialog/menu.ts`）：菜单用 `data-also` 列出附属容器，`getMenuContentIds()` 汇总主容器与附属容器，`fnChangeMenu` 按 id 列表控制显隐；`getCurrentTitleList()` 汇总同组所有 `.ctz-title` 供锚点导航，旧 hash 保持有效。
- **锚点导航**（`#CTZ_DIALOG_RIGHT_ANCHOR`）：`flex-wrap: wrap` + `overflow: visible`，项多时自动折行；`getTitleText` 优先取 `.ctz-title-text`，不把标题右侧开关计入锚点名。
- **面板布局**：版本号位于左侧菜单底部（`#CTZ_DIALOG_LEFT` 末尾），关闭与缩放按钮位于右侧标题栏 `#CTZ_RIGHT_BUTTONS`；事件通过 `name` 委托、版本号全局查询。

---

## 六、文档与产物

- `docs/CHANGELOG_THIS.md`：本次改动说明；`docs/DEVELOPMENT.md`：开发者指南；本文件：架构与模块实现说明。
- 根目录 `index.js` 是构建产物，由 `npm run build` 生成（`build-config/esbuild.plugins.js` 的 `envEnd` 插件读取 `dist/index.js` 并写入根目录）。`dist/` 被 gitignore。`envLoad` 插件打包时剥离 TS 注释、压缩 LESS/HTML。
- `npm run build` 默认面向 Windows；Linux/macOS 用 `npm run build:unix`。

---

## 七、验收与边界

### 验收场景

| 场景 | 结果 |
| --- | --- |
| 页面主题切换 | 浅色 / 深色 / 跟随系统写入知乎 Cookie 并立即生效，刷新保持；跟随系统响应系统变化 |
| 页面配色方案 | 浅色 7 套、深色 7 套均可切换；自定义方案下顶部栏、侧栏、卡片、浮层、文字、强调色统一；知乎默认/原生不注入覆盖 |
| 面板主题 | 浅/深/自动模式正常；自动跟随知乎当前主题；面板固定模式不受知乎主题影响 |
| 样式总开关 | 关闭后页面还原原生，配置值保留；打开立即恢复 |
| 分项开关 | 默认全开；关闭单项只停止对应 CSS |
| 隐藏写作区 | 关注页顶部写作区隐藏后首条想法无多余背景/边框 |
| 隐藏与失效检测 | 8 组规则、分组一键开关、条件规则跳过、失效明细展示正常 |
| 菜单与锚点 | 7 个菜单归属正确，锚点折行且滚动定位准确 |
| 构建 | `npm run build` 成功，产物包含关键改动 |

### 已知边界

1. 跨页面规则未在所有页面验证：其他页面中的选择器在首页 MISS 属于正常；判断规则是否失效需在对应页面运行诊断。
2. 少量 `css-xxxxx` 哈希类名无稳定特征可替代，知乎改版后需按选择器约定更新。
3. 构建不做 TypeScript 类型检查，修改后使用 `npx tsc --noEmit` 自查并刷新页面实测。
