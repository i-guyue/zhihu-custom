# 开发者指南

> 面向接手维护本项目的开发者，讲**项目怎么运转、怎么改**。
> 功能说明与使用见原作者仓库（链接在 `README.md`），版本变更见 `CHANGELOG.md` / `CHANGELOG_THIS.md`，fork 改动推导见 `MODIFICATIONS.md`。

## 重点速览（先看这 8 条）

1. **产物是根目录 `index.js`**，油猴加载的就是它，由 `npm run build` 自动生成——**不要手动复制 `dist/index.js`**。
2. **改配置 = 加类型 + 加默认值**：`config/types.ts` 加字段、`config/index.ts` 的 `CONFIG_DEFAULT` 加默认值，老用户启动自动补全，无需迁移脚本。
3. **所有开关变更汇聚 `fnChanger()`**（`components/fn-changer.ts`）：先存配置，再按 name 分派副作用。
4. **接口拦截是整个脚本的核心**：`index.ts` 改写 `window.fetch`，黑名单、导出、不感兴趣、评论区屏蔽全依赖它。
5. **样式注入走 `fnAppendStyle(id, css)`**，同名覆盖；视觉类受总开关 `sizeStyleEnabled` 控制，传空串即还原原生。
6. **知乎改版 = 哈希类名 `css-xxxxx` 失效**：优先用 `href` / `aria-label` / `data-za-*` / `:has()` 等稳定特征；用面板「诊断工具」页扫命中数定位。
7. **esbuild 不做类型检查**：改完跑 `npx tsc --noEmit`，并到浏览器实测，别只看构建成功。
8. **面板主题（`html[theme-dark]`）与知乎页面主题（`data-theme`）是两套**，别耦合。

---

## 一、技术栈与构建

- TypeScript（`src/`）+ `index.html` 模板 + LESS（`src/styles/`），esbuild 打包成单文件油猴脚本。
- 构建插件把 LESS 编译压缩、HTML 压缩后填进 `web-resources.ts` 的 `INNER_CSS` / `INNER_HTML`，并**剥离全部 TS 注释**（注释不进产物）。
- 存储：`localStorage` + GM `GM.setValue` 双写，按时间戳取新（`tools/storage.ts`）。

```bash
npm run dev     # 开发：watch + http://localhost:5555（默认 Windows）
npm run build   # 构建：生成根目录 index.js（默认 Windows）
# Linux/macOS 用 npm run dev:unix / npm run build:unix
```

调试：改 `src/` → `dev` → 油猴指向 `http://localhost:5555/index.js`（或每次 `build` 后更新脚本）→ 刷新知乎。

---

## 二、启动流程（`src/index.ts`）

`// @run-at document-start`，DOM 未成型，分两阶段等待：

```text
onDocumentStart（等 head）
  ├─ 注入 INNER_CSS（脚本自身样式）
  ├─ 读/补全配置并写回（旧主题键重置默认并清理，其余缺字段补默认）
  ├─ appendHiddenStyle() 注入隐藏规则
  ├─ myBackground / mySize / changeVideoStyle 初始化
  ├─ 改写 window.fetch 做接口拦截（受 fetchInterceptStatus 控制）
  └─ onBodyLoad（等 body）
       ├─ 解析 #js-initialData 预过滤首屏
       ├─ initHTML() 渲染面板 → initOperate() 绑事件 → echoData() 回填
       ├─ mySize.initAfterLoad() / myCustomStyle.init() 等
       └─ historyToChangePathname() 按路由挂页面功能
```

- 只在 `www.zhihu.com` / `zhuanlan.zhihu.com` 且非 iframe 运行（`misc/index.ts`）。
- **接口拦截**：改写 `window.fetch`（Safari 用 `unsafeWindow`），按 URL 正则分流推荐流/回答/评论/黑名单等接口，交给 `store` 和过滤模块；关闭会确认并刷新。
- **路由**：监听 `popstate` / `pushState` 调 `changeHistory()`；仅 hash 变化不重新初始化（面板 tab 用 hash 切换）。
- **快捷键**：`Shift + .` 面板、`Esc` 关弹窗、`o` 展开全文。

---

## 三、目录结构（完整）

```text
zhihu-custom/
├── index.js                      构建产物（油猴加载这个，勿手改）
├── package.json / tsconfig.json  依赖 / TS 配置
├── pnpm-lock.yaml                依赖锁文件
├── README.md                     本仓库说明（fork 用法 + 改动）
├── docs/                         本仓库文档
│   ├── CHANGELOG.md              版本变更（发版脚本生成，只含 fork 段 + 原作者链接）
│   ├── CHANGELOG_THIS.md         待发布草稿（发版脚本的输入）
│   ├── DEVELOPMENT.md            本文件，开发者指南
│   └── MODIFICATIONS.md          fork 逐模块改动推导
├── build-config/                 构建与发版脚本
│   ├── esbuild.build.js          构建入口（dev / build，Unix 用 :unix）
│   ├── esbuild.plugins.js        envLoad 填资源+剥离注释 / envEnd 写根目录 index.js
│   ├── server-tp.js              本地调试服务（localhost:5555）
│   ├── auto-tag.js               发版：改版本号+拼 CHANGELOG+build+git tag/push
│   └── public/
│       ├── CHANGELOG_MENU.md     更新日志图标表头
│       └── CHANGELOG_LIST.md     历史列表（现为原作者链接，不再存原文）
├── static/                       截图 png（README 用）
├── src/
│   ├── index.ts                  唯一入口：启动时序/接口拦截/路由/全局事件
│   ├── index.html                面板静态骨架（菜单、各 #CTZ_xxx 容器）
│   ├── web-resources.ts          INNER_CSS / INNER_HTML 占位（构建时填入）
│   ├── misc/index.ts             全局常量（域名白名单、class、面板 id）
│   ├── config/
│   │   ├── types.ts              IPfConfig 及各类配置类型
│   │   └── index.ts              CONFIG_DEFAULT / CONFIG_SIMPLE 默认值
│   ├── store/index.ts            运行时内存状态（单例，bind(this)）
│   ├── tools/                    通用工具（index.ts 统一导出）
│   │   ├── index.ts              统一导出
│   │   ├── storage.ts            myStorage：localStorage+GM 双写、时间戳取新
│   │   ├── dom.ts                dom/domA/domById/domC/fnAppendStyle 等
│   │   ├── fetch.ts              doFetchNotInterested / interceptionResponse
│   │   ├── browser.ts            isSafari 等环境判断
│   │   ├── do-window-resize.ts   窗口尺寸变化
│   │   ├── format-data-to-hump.ts 数据驼峰化
│   │   ├── import-file.ts        文件导入
│   │   ├── math-for-my-listens.ts 监听相关计算
│   │   ├── message.ts            提示消息
│   │   ├── mouse-event-click.ts  模拟点击
│   │   ├── pathname-fn.ts        pathnameHasFn 按路由分发
│   │   ├── percent.ts            百分比计算
│   │   ├── scroll-stop-on.ts     滚动锁
│   │   ├── throttle.ts           节流
│   │   └── time.ts               时间格式化
│   ├── init/
│   │   ├── init-html/
│   │   │   ├── init-html.ts      initHTML：渲染各 tab
│   │   │   ├── common-html.ts    通用表单控件生成
│   │   │   ├── types.ts          开关项类型
│   │   │   └── configs/          静态开关数组
│   │   │       ├── index.ts      统一导出
│   │   │       ├── basic-show.ts 显示修改开关
│   │   │       ├── default-function.ts 默认功能说明
│   │   │       ├── filter.ts     内容过滤开关
│   │   │       └── high-performance.ts 高性能开关
│   │   ├── init-operate.ts       面板事件委托（点击/change → 处理函数）
│   │   ├── init-history-view.ts  历史记录视图
│   │   ├── init-image-preview.ts 图片预览
│   │   ├── init-observer-resize.ts resize 观察
│   │   ├── init-top-event-listener.ts 顶部事件（阅读更多等）
│   │   └── redirect.ts           外链重定向
│   ├── components/               功能模块（一目录/文件一类）
│   │   ├── index.ts 起各单文件模块见下方平铺
│   │   ├── theme/                主题代码（按界面拆分，互不混放）
│   │   │   ├── common.ts         共享：知乎主题读取/监听（isZhihuDark / onZhihuThemeChange）、EThemeMode / THEME_MODE_OPTIONS / PANEL_THEME_MODE_OPTIONS / applyZhihuTheme / getZhihuThemeMode
│   │   │   ├── radio.ts          共享：主题单选卡片 markup
│   │   │   ├── page/             知乎页面主题
│   │   │   │   ├── background.ts 页面背景着色（init / light / dark，仅注入新版 CSS 变量覆盖）
│   │   │   │   ├── page-themes.ts 页面主题 7 套浅色 + 7 套深色方案（独立 token）
│   │   │   │   ├── dark.ts       页面 isDark（跟随知乎 html[data-theme]）/ checkThemeDarkOrLight 监听
│   │   │   │   ├── highlight.ts  原创内容高亮色
│   │   │   │   ├── page-tokens.ts 新版知乎 CSS 变量覆盖（--MapUIFrame* / --GBK* / --MapText* / --MapInfo）按 token 生成
│   │   │   │   ├── theme-color.ts 页面悬浮模块主题背景色计算
│   │   │   │   ├── zhihu-theme.ts 切换知乎主题（Cookie + data-theme）/ 跟随系统监听
│   │   │   │   ├── create-html.ts 页面「背景配色」设置（页面主题浅色/深色/跟随系统 + 色板 + 说明文字）
│   │   │   │   ├── types.ts      页面主题色板/模式输入 name 常量
│   │   │   │   └── index.ts
│   │   │   └── panel/            脚本面板主题
│   │   │       ├── theme.ts      initPanelTheme（自动跟随知乎 / 浅色/深色固定面板，写 theme-dark/theme-light + 面板色板）
│   │   │       ├── panel-themes.ts 面板主题 8 套浅色 + 8 套深色色板（EPanelThemeLight/Dark、PANEL_THEME_LIGHT/DARK）
│   │   │       ├── create-html.ts 面板主题浅色/深色/自动 + 浅/深色主题色板设置
│   │   │       ├── types.ts      INPUT_NAME_PANEL_THEME_MODE / LIGHT / DARK
│   │   │       └── index.ts
│   │   ├── black-list/           黑名单（do-fetch/intercept-response/operate/update/create-html/add-block-button/user-home-blocked-user/types/index）
│   │   ├── hidden/               隐藏模块（configs 选择器数据 / append-style / create-html / check-invalid 规则体检 / types / index）
│   │   ├── size/                 尺寸（my-size / create-html / size-change-before-resize / index）
│   │   ├── ctz-dialog/           面板（menu 左侧 tab+锚点 / open 开关 / index）
│   │   ├── listen-list/          推荐流监听+高性能（listen / processing-data / recommend-high-performance / index）
│   │   ├── listen-answer/        回答列表监听（listen / index）
│   │   ├── list-position/        列表定位（recommend-close-position / index）
│   │   ├── page-title/           标题与图标（change / cache / buttons-operate / create-html / index）
│   │   ├── select/               下拉选择（config / create-html / echo / index）
│   │   ├── suspension/           悬浮（move / suspension-pickup / suspension-header / change-suspension-switch / init-cache-header / store / index）
│   │   ├── user-home/            用户主页监听（listen / index）
│   │   ├── video/                视频（download / fix-auto-play / change-style / index）
│   │   ├── copy/                 复制（index）
│   │   ├── just-number/          操作栏仅数字（index）
│   │   ├── not-interested/       「不感兴趣」（index）
│   │   ├── vote/                 赞同（index）
│   │   ├── fn-changer.ts         配置变更统一调度中心
│   │   ├── echo-data.ts          打开面板回填配置
│   │   ├── toggle-all.ts         隐藏模块分组一键开关
│   │   ├── diagnose.ts           选择器诊断工具（面板「诊断工具」页）
│   │   ├── listen-comment.ts     评论区屏蔽/按钮
│   │   ├── listen-search-list-item.ts 搜索列表项监听
│   │   ├── blocked-words.ts      屏蔽词
│   │   ├── ctz-type-operate.ts   类别标签操作
│   │   ├── custom-style.ts       自定义 CSS
│   │   ├── fetch-intercept-status-change.ts 接口拦截状态显示
│   │   ├── follow-remove.ts      关注快速取消
│   │   ├── history.ts            缓存历史
│   │   ├── image.ts              图片预览快捷键
│   │   ├── link.ts               购物链接处理
│   │   ├── one-click-invitation.ts 一键邀请
│   │   ├── page-filter-setting.ts 页面过滤设置
│   │   ├── preview.ts            预览弹窗
│   │   ├── print.ts              PDF 导出
│   │   └── zhida-to-search.ts    知乎直达改搜索
│   ├── styles/                   LESS（index.less 汇总入口）
│   │   ├── index.less            汇总（@import 全部）
│   │   ├── common.less           通用 mixin（Hover / Active 等）
│   │   ├── theme/                主题样式（按界面拆分）
│   │   │   ├── tokens.less       基础颜色变量
│   │   │   ├── panel.less        面板主题（BackgroundLight / BackgroundDark / theme-dark / theme-light / 面板主题单选）
│   │   │   └── page.less         页面主题（注入到知乎页面的 .ctz-button data-theme 配色）
│   │   ├── button.less / dialog.less / form.less / title.less / switch.less
│   │   ├── checkbox.less / radio.less / range.less / select.less / tooltip.less
│   │   ├── change-zhihu.less     知乎页面样式修改
│   │   ├── setting-background.less / setting-default.less / setting-block-words.less
│   │   ├── blocked-users.less    黑名单控件
│   │   ├── check-invalid.less    失效检测+诊断结果区
│   │   └── fetch-intercept.less  接口拦截关闭态样式
│   └── types/                    知乎接口数据类型
│       ├── common.type.ts / global.d.ts
│       └── zhihu/                js-initialData / answer / articles / recommend / zhihu（+ index）
```

---

## 四、配置与面板机制（改动最多）

**配置读写**：类型集中在 `IPfConfig`（`config/types.ts`），默认值在 `CONFIG_DEFAULT`（`config/index.ts`）。`myStorage` 同时写 localStorage 和 GM，每条带时间戳，取较新一份并回同步。常用 API：`getConfig()` / `updateConfigItem(key, value)` / `updateConfig(obj)`。启动用 `{...CONFIG_DEFAULT, ...savedConfig}` 补全。

**面板渲染**：`initHTML()` 以 `INNER_HTML` 为骨架填充各 tab。静态开关来自 `init-html/configs/*.ts` 的 `{label, value}` 数组，用 `createHTMLFormBoxSwitch()` 生成；隐藏模块由 `hidden/create-html.ts` 按 `HIDDEN_ARRAY` 分组渲染（每组顶部一键开关）；尺寸/主题/黑名单各有自己的 create-html。

左侧主 tab 由 `index.html` 的 `#CTZ_DIALOG_MENU` 提供，`ctz-dialog/menu.ts` 负责：hash 切换对应 `#CTZ_xxx` 容器；`data-also` 让一个菜单项显示多个容器；右侧锚点导航从当前容器所有 `.ctz-title` 生成（多项自动换行）。

**开关变更调度（`fn-changer.ts`）**：所有变更汇聚 `fnChanger(ev)`——先 `updateConfigItem` 持久化，再按 name 分派副作用：`/^hidden/` → `appendHiddenStyle()`；尺寸字体类 → `mySize.change()`；特殊项走 `ob` 映射表；`fetchInterceptStatus` 确认后刷新。事件在 `initOperate()` 绑定：`onclick` 先拦 `.ctz-group-toggle`，再处理 `ctz-i`；`onchange` 处理 `ctz-i-change`。

**回填（`echo-data.ts`）**：每次打开面板调 `echoData()` 把配置写回控件，最后 `echoHiddenGroupToggle()` 回填分组开关状态。

> 新增开关三步：加类型 + 默认值 + 面板项；需即时生效时再在 `fnChanger` 加分派分支。

---

## 五、样式注入约定

统一 `fnAppendStyle(styleId, cssText)`，同名覆盖：

| styleId | 来源 | 受 `sizeStyleEnabled` 控制 |
| --- | --- | --- |
| `CTZ_STYLE` | `INNER_CSS`（脚本自身 UI） | 否，始终注入 |
| `CTZ_STYLE_HIDDEN` | 隐藏规则 | 否，屏蔽始终生效 |
| `CTZ_STYLE_BACKGROUND` | 主题配色 | **是** |
| `CTZ_STYLE_CUSTOM` | 自定义 CSS | **是** |
| `CTZ_STYLE_VIDEO` | 视频样式 | **是** |

总开关关闭时后三者注入空串、页面还原原生；配置值保留，重开即恢复。脚本按钮和隐藏屏蔽不受影响。

---

## 六、知乎改版适配（最频繁）

隐藏规则依赖 `css-xxxxx` 哈希类名，每次发版都可能变。约定：

1. **优先稳定标识**：`href` / `aria-label` / `data-za-*` / 语义类名，其次 `:has()`，最后哈希类名。
2. **按 href 匹配必带容器限定**（如 `aside a[href="..."]`），否则误伤正文同名链接。
3. **区分"当前页无此元素"与"规则失效"**：其它页规则在本页 MISS 属正常，别据此删。
4. **诊断**：登录态页面执行不了 JS（`javascript:` 和快捷键被拦）——用面板「诊断工具」页扫描命中数；历史生成器 `.workbuddy/gen_diag.js`（gitignore）。
5. **最小改动**：只替换变化的类名字符串，保留选择器和调用结构；别因为命中 0 就删机制。

改完：`npm run build`（Unix 用 `npm run build:unix`）→ 油猴更新 → 刷新知乎验证。

---

## 七、常见改动速查

| 想做的事 | 改哪里 |
| --- | --- |
| 新增隐藏开关 | `hidden/configs.ts` 加 `{label, value, css}` + `config/types.ts` 加字段 |
| 新增普通开关 | `init-html/configs/*.ts` / `index.html` 加控件 + 类型/默认值 + `fn-changer.ts` 分派 |
| 调整尺寸样式 | `size/my-size.ts`，确认在 `fn-changer.ts` 的 `doCssVersion` 列表里 |
| 适配知乎改版 | `hidden/configs.ts` 选择器 + `theme/page/background.ts` 着色选择器 |
| 加面板 tab | `index.html` 加容器和菜单项 + `init-operate.ts` 事件 + `ctz-dialog/menu.ts` |
| 改页面主题/背景配色 | `theme/page/`（background.ts / dark.ts / highlight.ts / types.ts）+ `styles/theme/page.less` |
| 改面板主题 | `theme/panel/`（theme.ts / create-html.ts）+ `styles/theme/panel.less` |
| 发布版本 | 改 `package.json` version → `docs/CHANGELOG_THIS.md` 写条目 → `npm run build` |

---

## 八、注意事项

- esbuild 不做类型检查，类型错误不阻断构建；改完 `npx tsc --noEmit` 自查。
- 面板深色样式依赖 `html[theme-dark]`（`styles/theme/panel.less`），与知乎页面主题（`data-theme`，`styles/theme/page.less`）是两套，勿耦合；面板深浅与页面都跟随知乎当前 `html[data-theme]`，配置里不再有主题模式项。
- 隐藏规则的 DOM 顺序被 `toggle-all.ts` 的 `getGroupSwitches()` 依赖，调整渲染结构要同步改。
- 用户功能说明见原作者仓库（链接在 `README.md`），本仓库 README 只记录 fork 改动与用法。
