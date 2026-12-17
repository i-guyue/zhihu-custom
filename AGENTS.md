# zhihu-custom 维护约定（所有 Agent 通用）

本仓库是油猴脚本 fork（基于 `liuyubing233/zhihu-custom`），知乎频繁改版会导致选择器（尤其 `css-xxxxx` 哈希类名）失效。所有 Agent 在修改本项目代码时，必须遵守以下约定。

## 第一原则（最高优先级，任何改动前先遵守）

1. **最小改动**：只替换确认变化的类名/选择器字符串，保留调用结构、参数、映射表和分支。diff 越小越好。
2. **先诊断后改**：不要凭猜测改。先拿到"当前真实 DOM 的选择器命中情况"，确定到底是哪一段变了，再只改那一段。
3. **不强行兼容**：禁止通过改写整个函数、新增冗长兜底链、堆砌多版本判断来"让功能无论如何都工作"。这类改动掩盖问题、增加维护成本，且引入未经验证的假设。
4. **命中 0 ≠ 规则失效/机制废弃**：某选择器命中 0 可能只是"当前页面没展示该内容"或"该场景未触发"（如子评论未展开、广告未投放）。不得据此删除机制或兜底。
5. **改代码前先确认**：任何源码修改（含加注释）先给方案、经用户明确同意再动手。

## 何时触发

- 用户说"某功能失效了""知乎又更新了""XX 不显示了""隐藏规则失效"。
- 诊断显示某选择器命中数为 0。
- 涉及 `hidden/configs.ts` 的选择器、`listen-comment.ts` 的评论选择器、`theme/page/background.ts` 的着色选择器。
- 新增/修改配置项、面板开关、菜单。

## 改法流程

### 第 1 步：读文档与历史，理解机制

- `docs/DEVELOPMENT.md`：重点速览、启动流程、配置与面板机制、改版适配约定、常见改动速查。
- `docs/MODIFICATIONS.md`：逐模块改动推导，尤其"选择器约定"一节。
- `docs/CHANGELOG_THIS.md`：待发布改动。

### 第 2 步：诊断，找到变化点

优先用脚本内置的**「诊断工具」页**：打开面板 → 诊断工具 → 展开对应页面/评论区 → 点"开始诊断"，读取扫描出的命中数与真实 class 继承链。

登录态页面执行不了 JS（`javascript:` 和快捷键被拦）。如需更细的诊断，用模板生成脚本让用户手动跑一次，结果 POST 回本机；历史生成器在 `.workbuddy/gen_diag.js`（gitignore）。

区分：
- 全局容器类（如评论容器 `.css-18ld3w0`）命中数 > 0 → 容器没变，问题在内部某一层。
- 核心链命中 > 0 但外层前缀命中 0 → 只换外层前缀（历史上 commentBoxClass 从 `.css-jp43l4` → `.css-ivj5f8` 就是这种情况）。
- 其它页面规则在本页 MISS → 正常，别删。

### 第 3 步：只替换变化的字符串

- 换类名：只改那一处字符串（如默认值、选择器常量），保留参数、调用、分支、映射表原样。
- 对照历史类名变迁写注释（`docs/DEVELOPMENT.md` 的适配章节），方便下次维护。
- 优先用稳定特征替代哈希：`href`（带容器限定）/ `aria-label` / `data-za-*` / 语义类名 / `:has()`；确实无稳定特征才用 `css-xxxxx`。

### 第 4 步：验证（缺一不可）

1. `npm run build`（默认面向 Windows；Linux/macOS 用 `npm run build:unix`）。
2. **核对源码、暂存区、产物三处的实际字符串**——不要只看哈希。历史上出现过源码未落盘、产物未同步导致"改了却没生效"。确认根目录 `index.js` 里是新类名、旧类名 0 处。
3. `npx tsc --noEmit` 自查类型（esbuild 不做类型检查）。
4. 浏览器实测：油猴更新 → 刷新知乎 → 验证功能。

## 常规改动速查

| 改动 | 位置与要点 |
| --- | --- |
| 新增隐藏开关 | `hidden/configs.ts` 加 `{label,value,css}` + `config/types.ts` 加字段；隐藏项说明写 tooltip |
| 新增普通开关 | `init-html/configs/*.ts` / `index.html` 加控件 + 类型 + `CONFIG_DEFAULT` 默认值；需即时生效再在 `fn-changer.ts` 加分派 |
| 改配置逻辑 | 类型在 `config/types.ts`，默认值在 `config/index.ts`；新增字段只需加默认值，启动自动补全老用户 |
| 调整尺寸/字体 | `size/my-size.ts`，确认在 `fn-changer.ts` 的 `doCssVersion` 列表里 |
| 适配知乎改版 | 按上面"改法流程"，只换选择器字符串；`hidden/configs.ts` + `theme/page/background.ts` 是高频区 |
| 加面板 tab | `index.html` 加 `#CTZ_xxx` 容器和菜单项 + `init-operate.ts` 事件 + `ctz-dialog/menu.ts` |
| 发布版本 | 改 `package.json` version → `docs/CHANGELOG_THIS.md` 写条目 → `npm run build`；发版脚本 `build-config/auto-tag.js` 拼接 CHANGELOG 并 git tag/push |

## 关键约束（踩过坑）

- 产物是根目录 `index.js`，由构建脚本自动生成，**不要手动 `cp dist/index.js index.js`**。
- 样式注入统一 `fnAppendStyle(id, css)`；视觉类受总开关 `sizeStyleEnabled` 控制，传空串还原原生。脚本 UI 样式（`CTZ_STYLE`）与隐藏屏蔽（`CTZ_STYLE_HIDDEN`）始终注入。
- 面板主题（`html[theme-dark]`，脚本 UI）与知乎页面主题（`data-theme`）是两套，勿耦合。
- 隐藏规则 DOM 顺序被 `toggle-all.ts` 的 `getGroupSwitches()` 依赖，调整渲染结构要同步改。
- `fn-changer.ts` 是开关变更统一调度：先存配置再按 name 分派副作用。
- 接口拦截（`index.ts` 改写 `window.fetch`）是黑名单、导出、不感兴趣、评论区屏蔽的共同前置。
- 文档分工：用户功能见原作者仓库；本仓库 `README.md` 只讲 fork 用法与改动；`docs/` 放开发者文档；CHANGELOG 只留 fork 段，原作者历史用链接。

## 资源

详细机制见 `docs/DEVELOPMENT.md`（重点速览 + 完整目录结构）与 `docs/MODIFICATIONS.md`（逐模块推导）。本文件只规定"怎么改"的决策规则，具体文件路径与机制说明以那两份文档为准。
