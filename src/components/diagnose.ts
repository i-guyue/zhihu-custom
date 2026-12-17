import { dom } from '../tools';

/**
 * 选择器诊断工具。
 * 知乎改版会更换动态哈希类名（css-xxxxx），导致依赖这些类名的功能「看似开着、实则失效」。
 * 本模块把各功能依赖的关键选择器集中登记，打开面板点一下即可扫描命中情况，
 * 结果以纯文本展示并可复制给开发者，避免每次都要在控制台手动跑诊断脚本。
 */

/** 一个待扫描的选择器分组 */
interface IDiagnoseGroup {
  /** 分组标题 */
  title: string;
  /** 该组功能依赖的选择器列表（注释说明用途） */
  selectors: { label: string; selector: string }[];
}

/**
 * 关键选择器清单。新增功能若依赖易变的哈希类名，应在这里登记，
 * 这样知乎改版后一眼能看出哪个功能的选择器失效。
 */
const DIAGNOSE_GROUPS: IDiagnoseGroup[] = [
  {
    title: '评论区（屏蔽用户 / 隐藏 / 替换 ***）',
    selectors: [
      { label: '页面评论容器', selector: '.css-18ld3w0' },
      { label: '弹窗评论容器', selector: '.css-16zdamy' },
      { label: '用户框核心链', selector: '.css-1bklfe6 .css-z0cc58 .css-swj9d4' },
      { label: '用户框旧链', selector: '.css-14nvvry .css-swj9d4' },
      { label: '单个用户', selector: '.css-1tww9qq' },
      { label: '用户主页链接', selector: '.css-1gomreu a' },
      { label: '评论正文', selector: '.CommentContent' },
      { label: '评论加载中', selector: '.css-1t6pvna' },
    ],
  },
  {
    title: '页面容器（路由 / 各功能挂载点）',
    selectors: [
      { label: '首页信息流', selector: '#TopstoryContent' },
      { label: '问答页', selector: '.QuestionPage' },
      { label: '文章页', selector: '.Post-Main' },
      { label: '用户主页', selector: '.Profile-mainColumn' },
      { label: '搜索页', selector: '#SearchMain' },
      { label: '收藏夹', selector: '.Collections-container' },
    ],
  },
];

/** 安全统计选择器命中数：非法/不支持的选择器返回 -1 */
const countMatched = (selector: string): number => {
  try {
    return document.querySelectorAll(selector).length;
  } catch {
    return -1;
  }
};

/** 抓取某元素向上的 class 继承链（纯文本，便于复制排查） */
const classChain = (root: HTMLElement, seedSelector: string, label: string, maxDepth = 7): string[] => {
  const lines = [`[${label}]`];
  const seed = root.querySelector(seedSelector) as HTMLElement | null;
  if (!seed) {
    lines.push('  未找到');
    return lines;
  }
  let node: HTMLElement | null = seed;
  let depth = 0;
  while (node && depth < maxDepth) {
    const cls = Array.from(node.classList || []).join('.');
    const dataId = node.getAttribute('data-id') || '';
    lines.push(`  ${'  '.repeat(depth)}${node.tagName.toLowerCase()}${cls ? '.' + cls : ''}${dataId ? ` [data-id=${dataId}]` : ''}`);
    node = node.parentElement;
    depth++;
  }
  return lines;
};

/** 执行诊断，返回可直接展示/复制的纯文本 */
export const buildDiagnoseText = (): string => {
  const lines: string[] = [];
  lines.push('===== 知乎修改器 · 选择器诊断 =====');
  lines.push(`页面: ${location.href}`);
  lines.push(`时间: ${new Date().toLocaleString()}`);
  lines.push('');

  DIAGNOSE_GROUPS.forEach((group) => {
    lines.push(`===== ${group.title} =====`);
    group.selectors.forEach(({ label, selector }) => {
      const n = countMatched(selector);
      const flag = n === 0 ? '  << 命中 0，可能失效' : n < 0 ? '  << 选择器不被支持' : '';
      lines.push(`${label}: ${n}  (${selector})${flag}`);
    });
    lines.push('');
  });

  // 评论区真实 DOM 结构：命中 0 时尤其有用，能直接看到最新类名
  const commentBox = (document.querySelector('.css-18ld3w0') || document.querySelector('.css-16zdamy')) as HTMLElement | null;
  lines.push('===== 评论区真实 DOM 结构 =====');
  if (commentBox) {
    lines.push(...classChain(commentBox, '.CommentContent', '评论正文向上'));
    lines.push(...classChain(commentBox, 'a[href*="/people/"]', '用户链接向上'));
  } else {
    lines.push('未找到评论区容器（请先展开评论区再诊断）');
  }
  lines.push('');

  // 页面全部 css-xxxxx 类名（去重 + 示例文本），供开发者对照改版
  lines.push('===== 页面 css-xxxxx 类名（去重）=====');
  const cssMap = new Map<string, string>();
  document.querySelectorAll('[class]').forEach((el) => {
    Array.from(el.classList)
      .filter((c) => /^css-/.test(c))
      .forEach((c) => {
        if (!cssMap.has(c)) {
          const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30);
          cssMap.set(c, text);
        }
      });
  });
  cssMap.forEach((text, cls) => lines.push(`${cls}  =>  ${text}`));

  return lines.join('\n');
};

/** 渲染诊断结果到面板（纯文本 pre，保留换行、方便选中复制） */
export const renderDiagnose = () => {
  const box = dom('#CTZ_DIAGNOSE_RESULT');
  if (!box) return;
  box.innerHTML = `<pre class="ctz-diagnose-pre">${buildDiagnoseText()}</pre>`;
};
