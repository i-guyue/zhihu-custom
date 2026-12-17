import { onExportBlack, onImportBlack, onSyncBlackList, onSyncRemoveBlockedUsers } from '../components/black-list';
import { onChangeMenu, onChangeRightTitleAnchor, onScrollRightTitleAnchor, openChange } from '../components/ctz-dialog';
import { myCustomStyle } from '../components/custom-style';
import { fnChanger } from '../components/fn-changer';
import { renderDiagnose } from '../components/diagnose';
import { echoHistory } from '../components/history';
import { buttonConfirmPageTitle, buttonResetPageTitle } from '../components/page-title';
import { myPreview } from '../components/preview';
import { toggleHiddenGroup } from '../components/toggle-all';
import { moveAndOpen } from '../components/suspension/move';
import { CONFIG_DEFAULT, CONFIG_SIMPLE } from '../config';
import { IKeyofHistory } from '../config/types';
import { CLASS_INPUT_CHANGE, CLASS_INPUT_CLICK } from '../misc';
import { dom, domA, domById, domC, formatTime, inputImportFile, myStorage } from '../tools';
import { initRootEvent } from './init-top-event-listener';

/**
 * 给设置面板绑定所有事件。用"事件委托"：不在每个控件上单独绑，
 * 而是在面板根节点上统一监听 click / change，再根据目标元素的 class/name 分派。
 * 好处：面板内容是动态渲染的，委托不用在每次渲染后重新绑定。
 */
export const initOperate = () => {
  const nodeContent = domById('CTZ_DIALOG')!;
  // click 处理：按钮、点击型开关、分组开关、重置按钮
  nodeContent.onclick = (e) => {
    const target = e.target as HTMLInputElement;
    // 隐藏模块分组一键开关带 ctz-i 类，会命中下面的 CLASS_INPUT_CLICK 分支，
    // 但它没有 name、也不对应单个配置项，需优先拦截走批量切换逻辑。
    if (target.classList.contains('ctz-group-toggle')) {
      toggleHiddenGroup(target.dataset.group || '', target.checked);
      return;
    }
    if (target.classList.contains(CLASS_INPUT_CLICK)) {
      fnChanger(target);
      return;
    }

    if (target.classList.contains('ctz-reset-font-size')) {
      // 字体大小重置
      const inputName = target.name.replace('reset-', '');
      const nodeInput = dom(`[name="${inputName}"]`) as HTMLInputElement;
      nodeInput.value = '';
      fnChanger(nodeInput);
      return;
    }

    // 普通按钮：按 name 查 myButtonOperation 表执行对应操作（导出/重置/同步黑名单等）
    if (target.classList.contains('ctz-button')) {
      myButtonOperation[target.name] && myButtonOperation[target.name]();
      return;
    }
  };

  // change 处理：滑块、下拉、输入框等"值改变"型控件，统一交给 fnChanger
  nodeContent.onchange = (e) => {
    const target = e.target as HTMLInputElement;
    if (target.classList.contains(CLASS_INPUT_CHANGE)) {
      fnChanger(target);
      return;
    }
  };

  dom('#CTZ_DIALOG_MENU')!.onclick = onChangeMenu;
  dom('#CTZ_DIALOG_RIGHT_ANCHOR')!.onclick = onChangeRightTitleAnchor;
  dom('#CTZ_DIALOG_MAIN')!.onscroll = onScrollRightTitleAnchor;
  domA('.ctz-preview').forEach((item) => {
    item.onclick = function () {
      myPreview.hide(this);
    };
  });

  domA('[name="button_history_clear"]').forEach((item) => {
    item.onclick = async (event) => {
      const prevHistory = await myStorage.getHistory();
      const target = event.target as HTMLElement;
      const dataId = target.getAttribute('data-id') as IKeyofHistory;
      const isClear = confirm(`是否清空${target.innerText}`);
      if (!isClear) return;
      prevHistory[dataId] = [];
      await myStorage.updateHistory(prevHistory);
      echoHistory();
    };
  });

  moveAndOpen();
  initRootEvent();

  dom('input[name="searchInZhihu"]')!.onchange = function (e) {
    const domInput = e.target as HTMLInputElement;
    const value = domInput.value;
    if (value) {
      // window.open(url)：在新标签页打开网址（类比 Java 里调用浏览器打开链接）
      window.open(`https://www.zhihu.com/search?q=${value}`);
    }
  };

  // 配置导入
  inputImportFile(dom('.ctz-input-config-import') as HTMLInputElement, async (oFREvent) => {
    // FileReader 读文件是异步的，结果在 event.target.result 里（类似 Java NIO 读完拿内容）
    let config = oFREvent.target ? oFREvent.target.result : '';
    // typeof x === 'string'：判断 x 是不是字符串类型（类比 Java 的 instanceof String）
    if (typeof config === 'string') {
      // JSON.parse：把配置文件里的 JSON 字符串转成 JS 对象（见 storage.ts 的同名注释）
      const nConfig = JSON.parse(config);
      await myStorage.updateConfig(nConfig);
      // 300ms 后再刷新，给存储写入留点时间
      setTimeout(() => {
        location.reload();
      }, 300);
    }
  });
  // 黑名单配置导入
  inputImportFile(dom('.ctz-input-import-black') as HTMLInputElement, onImportBlack);
};

/**
 * 面板按钮的操作表：按钮的 name 作为 key，值是点击后执行的函数。
 * 配合上面 onclick 里的 myButtonOperation[target.name]() 实现"数据驱动"的按钮绑定。
 */
const myButtonOperation: Record<string, Function> = {
  // 选择器诊断：扫描关键功能依赖的选择器命中情况，结果展示在面板中供复制
  runDiagnose: () => renderDiagnose(),
  // 导出配置
  configExport: async () => {
    const config = (await myStorage.get('pfConfig', true)) || '{}';
    const dateNumber = +new Date();
    const link = domC('a', {
      href: 'data:text/csv;charset=utf-8,\ufeff' + encodeURIComponent(config),
      download: `知乎编辑器配置-${formatTime(dateNumber, 'YYYYMMDD-HHmmss')}-${dateNumber}.txt`,
    });
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },
  // 清空配置
  configRemove: async () => {
    await myStorage.remove('pfConfig');
  },
  // 恢复默认配置：会覆盖当前配置，所以先确认，恢复后刷新让所有模块重读配置
  configReset: async function () {
    const isUse = confirm('是否启恢复默认配置？\n该功能会覆盖当前配置，建议先将配置导出保存');
    if (!isUse) return;
    await myStorage.updateConfig(CONFIG_DEFAULT);
    setTimeout(() => {
      location.reload();
    }, 300);
  },
  // 自定义样式
  styleCustom: async function () {
    const nodeText = dom('[name="textStyleCustom"]') as HTMLInputElement;
    const value = nodeText ? nodeText.value : '';
    await myStorage.updateConfigItem('customizeCss', value);
    myCustomStyle.change(value);
  },
  // 确认更改网页标题
  buttonConfirmTitle: buttonConfirmPageTitle,
  // 还原网页标题
  buttonResetTitle: buttonResetPageTitle,
  // 导入配置
  configImport: () => {
    dom('.ctz-input-config-import')!.click();
  },
  // 关闭修改器弹窗
  dialogClose: openChange,
  // 放大缩小修改器弹窗
  dialogBig: () => {
    const nodeDialog = domById('CTZ_DIALOG')!;
    const isHeight = nodeDialog.style.height === '100vh';
    nodeDialog.style.height = isHeight ? '' : '100vh';
    dom(`button[name="dialogBig"]`)!.innerText = isHeight ? '⇵' : '-';
  },
  // 极简模式：用 CONFIG_SIMPLE 覆盖当前配置（只合并不删除），再刷新页面生效
  useSimple: async () => {
    const isUse = confirm('是否启用极简模式？\n该功能会覆盖当前配置，建议先将配置导出保存');
    if (!isUse) return;
    const prevConfig = await myStorage.getConfig(true);
    await myStorage.updateConfig({
      ...prevConfig,
      ...CONFIG_SIMPLE,
    });
    setTimeout(() => {
      location.reload();
    }, 300);
  },
  // 同步黑名单
  syncBlack: () => onSyncBlackList(0),
  // 清空黑名单列表
  syncBlackRemove: onSyncRemoveBlockedUsers,
  // 黑名单部分配置导出
  exportBlackConfig: onExportBlack,
  // 黑名单部分配置导入
  importBlackConfig: () => {
    dom('.ctz-input-import-black')!.click();
  },
  buttonSearchInZhihu: () => {
    const domInput = dom('[name="searchInZhihu"]') as HTMLInputElement;
    const value = domInput.value;
    if (value) {
      window.open(`https://www.zhihu.com/search?q=${value}`);
    }
  },
};
