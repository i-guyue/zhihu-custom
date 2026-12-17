import { dom, domById, myStorage } from '../tools';
import { INPUT_NAME_PAGE_THEME_DARK, INPUT_NAME_PAGE_THEME_LIGHT, INPUT_NAME_ZHIHU_THEME, changeZhihuTheme, myBackground } from './theme/page';
import { INPUT_NAME_PANEL_THEME_DARK, INPUT_NAME_PANEL_THEME_LIGHT, INPUT_NAME_PANEL_THEME_MODE, initPanelTheme } from './theme/panel';
import { changeReplaceBlockUserSwitchDisabled } from './black-list';
import { myCustomStyle } from './custom-style';
import { appendHiddenStyle } from './hidden';
import { previewGIF } from './image';
import { myListenList } from './listen-list';
import { changeICO, changeTitle } from './page-title';
import { mySize } from './size';
import { onChangeSuspensionSwitch, suspensionPickupAttribute } from './suspension';
import { addArticleTime, addQuestionTime } from './time';
import { changeVideoStyle } from './video';

/**
 * 配置项变更的"统一调度中心"。
 * 面板上所有控件的改动最终都汇聚到这里。流程固定三步：
 *   1. 先 updateConfigItem 把新值持久化到存储；
 *   2. 再按控件 name 判断这次改动需要触发什么副作用；
 *   3. 副作用由各功能模块自己读配置、重新注入样式或 DOM。
 * 这样新增一个开关时，通常只需加配置 + 面板项 + （如需即时生效）在这里加一个分支。
 */
export const fnChanger = async (ev: HTMLInputElement) => {
  // 这些 name 对应尺寸/字体类配置，改动后只需让 mySize 重算 CSS 即可。
  // 单独列一个表是为了和下面 ob 映射表区分：它们走同一类副作用。
  const doCssVersion = [
    'questionTitleTag',
    'listTitleTagQuestion',
    'listTitleTagArticle',
    'listTitleTagVideo',
    'listTitleTagPin',
    'fixedListItemMore',
    // 'linkShopping',
    'highlightListItem',
    'zoomImageSize',
    // 'zoomImageHeight',
    'zoomImageHeightSize',
    'versionHome',
    'versionAnswer',
    'versionArticle',
    'versionHomePercent',
    'versionAnswerPercent',
    'versionArticlePercent',
    'versionUserHome',
    'versionUserHomePercent',
    'versionCollection',
    'versionCollectionPercent',
    'fontSizeForListTitle',
    'fontSizeForAnswerTitle',
    'fontSizeForArticleTitle',
    'fontSizeForList',
    'fontSizeForAnswer',
    'fontSizeForArticle',
    'contentLineHeight',
    // 'zoomListVideoType',
    'zoomListVideoSize',
    'commitModalSizeSameVersion',
  ];
  const { name, value, checked, type } = ev;
  // 主题相关的一组开关共用一个副作用：重算尺寸、重建配色、重启列表监听、同步深色态
  const changeBackground = () => {
    mySize.change();
    myBackground.init();
    myListenList.restart();
  };
  /**
   * 样式总开关变更：统一刷新所有会注入视觉样式的模块。
   *
   * 各模块（mySize / myBackground / myCustomStyle / changeVideoStyle）都是
   * 「自己读一次配置再决定注入什么」，总开关本身不会触发它们重算，
   * 因此切换时必须逐一调用一次；模块内部已各自判断 sizeStyleEnabled，
   * 关闭时都会注入空串，从而一次性清掉之前注入的全部视觉样式。
   * 隐藏样式（appendHiddenStyle）与脚本按钮不受此开关影响，无需刷新。
   */
  const changeStyleEnabled = async () => {
    mySize.change();
    await myBackground.init();
    const config = await myStorage.getConfig();
    myCustomStyle.change(config.customizeCss || '');
    changeVideoStyle();
  };

  const rangeChoosePercent = () => {
    const rangeName = name.replace('IsPercent', '');
    const rangeNamePercent = `${rangeName}Percent`;
    const domRange = dom(`.ctz-range-${rangeName}`);
    const domRangePercent = dom(`.ctz-range-${rangeNamePercent}`);
    if (domRange && domRangePercent) {
      domRange.style.display = checked ? 'none' : 'flex';
      domRangePercent.style.display = !checked ? 'none' : 'flex';
    }
    mySize.change();
  };

  /**
   * name → 副作用的映射表。特殊开关（不属于 hidden/* 也不属于尺寸类）在这里登记处理函数。
   * 比如换标题图标要调 changeICO、动图弹窗要调 previewGIF。
   */
  const ob: Record<string, Function> = {
    sizeStyleEnabled: changeStyleEnabled,
    // 7 个视觉子开关：各模块内部已判断自己的子开关，这里统一走全量刷新即可。
    // 全量刷新是幂等的（每个模块都是「读配置→注入对应 CSS」），不会互相干扰。
    styleWidthEnabled: changeStyleEnabled,
    styleFontEnabled: changeStyleEnabled,
    styleImageEnabled: changeStyleEnabled,
    styleListVideoEnabled: changeStyleEnabled,
    styleBackgroundEnabled: changeStyleEnabled,
    styleCustomCssEnabled: changeStyleEnabled,
    styleVideoEnabled: changeStyleEnabled,
    [INPUT_NAME_ZHIHU_THEME]: changeZhihuTheme,
    [INPUT_NAME_PAGE_THEME_LIGHT]: changeBackground,
    [INPUT_NAME_PAGE_THEME_DARK]: changeBackground,
    [INPUT_NAME_PANEL_THEME_MODE]: () => initPanelTheme(),
    [INPUT_NAME_PANEL_THEME_LIGHT]: () => initPanelTheme(),
    [INPUT_NAME_PANEL_THEME_DARK]: () => initPanelTheme(),
    colorText1: changeBackground,
    backgroundHighlightOriginal: changeBackground,
    // suspensionHomeTab: () => {
    //   mySize.change();
    //   changeSuspensionTab();
    // },
    // suspensionFind: () => suspensionHeader('suspensionFind'),
    // suspensionSearch: () => suspensionHeader('suspensionSearch'),
    // suspensionUser: () => suspensionHeader('suspensionUser'),
    titleIco: changeICO,
    showGIFinDialog: previewGIF,
    questionCreatedAndModifiedTime: addQuestionTime,
    highlightOriginal: () => myListenList.restart(),
    listOutPutNotInterested: () => myListenList.restart(),
    articleCreateTimeToTop: addArticleTime,
    versionHomeIsPercent: rangeChoosePercent,
    versionAnswerIsPercent: rangeChoosePercent,
    versionArticleIsPercent: rangeChoosePercent,
    versionUserHomeIsPercent: rangeChoosePercent,
    versionCollectionIsPercent: rangeChoosePercent,
    // zoomImageType: () => {
    //   mySize.change();
    //   initImagePreview();
    // },
    globalTitleRemoveMessage: changeTitle,
    suspensionPickUp: suspensionPickupAttribute,
    suspensionPickupRight: suspensionPickupAttribute,
    // videoInAnswerArticle: () => {
    //   changeVideoStyle();
    //   myListenList.restart();
    //   myListenAnswer.restart();
    // },
    // homeContentOpen: () => {
    //   myListenUserHomeList.restart();
    // },
    topVote: () => {
      appendHiddenStyle();
    },
    suspensionSwitch: onChangeSuspensionSwitch,
    suspensionSwitchFollow: onChangeSuspensionSwitch,
    suspensionSwitchDefault: onChangeSuspensionSwitch,
    suspensionSwitchHot: onChangeSuspensionSwitch,
    suspensionSwitchColumnSquare: onChangeSuspensionSwitch,
    suspensionSwitchRingFeeds: onChangeSuspensionSwitch,
  };

  // 接口拦截是唯一"必须刷新页面"的开关：fetch 只在脚本启动时改写一次，
  // 运行时改不了，所以确认后写值并 reload。取消则把勾选状态改回去。
  if (name === 'fetchInterceptStatus') {
    if (
      // confirm(msg)：浏览器弹出的确认框，点"确定"返回 true、"取消"返回 false
      //   （类比 Java Swing 的 JOptionPane.showConfirmDialog()）。\n 是换行符。
      confirm(
        !checked
          ? '关闭接口拦截，确认后将刷新页面。\n「黑名单设置；外置不感兴趣；快速屏蔽用户；回答、文章和收藏夹导出」功能将不可用。'
          : '开启接口拦截，确认后将刷新页面。\n如遇到知乎页面无法显示数据的情况请尝试关闭接口拦截。'
      )
    ) {
      await myStorage.updateConfigItem('fetchInterceptStatus', checked);
      // location.reload()：重新加载当前页面（类比刷新浏览器，等价于按 F5）
      window.location.reload();
    } else {
      ev.checked = !checked;
    }
    return;
  }

  // 第一步（所有分支共用）：把新值存起来。checkbox 取 checked，其它取 value
  await myStorage.updateConfigItem(name, type === 'checkbox' ? checked : value);

  // 第二步：按 name 分派副作用，下面按"特殊 → hidden → 尺寸 → 映射表"的优先级判断
  // 屏蔽用户开关打开时，联动禁用另一个与其互斥的开关
  if (name === 'replaceBlockUserContentWithStar') {
    changeReplaceBlockUserSwitchDisabled(checked);
  }

  // 滑块类控件：把当前数值实时显示在旁边的标签上
  if (type === 'range') {
    const nodeName = domById(name);
    nodeName && (nodeName.innerText = value);
  }

  // hidden 开头的开关 → 重新生成并注入隐藏样式。
  // /^hidden/ 是正则：^ 表示字符串开头，整体意思是"name 以 hidden 开头"。
  if (/^hidden/.test(name)) {
    appendHiddenStyle();
    return;
  }
  // 尺寸/字体类 → 只需 mySize 重算 CSS
  if (doCssVersion.includes(name)) {
    mySize.change();
    return;
  }
  // 其余特殊开关 → 查映射表，调对应处理函数
  ob[name] && ob[name]();
};
