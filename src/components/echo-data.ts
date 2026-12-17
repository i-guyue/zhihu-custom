import { CLASS_INPUT_CHANGE, CLASS_INPUT_CLICK } from '../misc';
import { dom, domA, domById, myStorage } from '../tools';
import { changeReplaceBlockUserSwitchDisabled, echoBlockedContent } from './black-list';
import { getZhihuThemeMode } from './theme/common';
import { INPUT_NAME_ZHIHU_THEME } from './theme/page';
import { echoHiddenGroupToggle } from './toggle-all';
import { echoMySelect } from './select';
import { VERSION_RANGE_HAVE_PERCENT } from './size';

/**
 * 把持久化配置回填到面板控件上，每次打开面板都会调用，保证控件显示的是最新值。
 * 做法是按控件 type 分派不同回填逻辑（radio/checkbox/text/number/range），
 * 遍历所有带 ctz-i / ctz-i-change 类的控件逐个处理。
 */
export const echoData = async () => {
  // force=true：真读一次存储，不拿缓存，避免显示过期配置
  const config = await myStorage.getConfig(true);
  // 少数控件的显示值 ≠ 存储值（如网页标题默认显示当前标题），单独特判
  const textSameName: Record<string, Function> = {
    globalTitle: (e: HTMLInputElement) => (e.value = config.globalTitle || document.title),
    customizeCss: (e: HTMLInputElement) => (e.value = config.customizeCss || ''),
  };
  const echoText = (even: HTMLInputElement) => (textSameName[even.name] ? textSameName[even.name](even) : (even.value = config[even.name] || ''));
  // 这个表按控件 type 分派回填方式（类比 Java 用 Map<类型, 处理函数> 做策略分派）
  const echo: Record<string, Function> = {
    // hasOwnProperty(key)：对象自己有没有这个属性（类比 Java 的 map.containsKey()）。
    // 一串 && 是短路求值：前面都成立才执行最后的赋值（even.checked = true）。
    // 知乎外观主题单选项的显示值以知乎当前实际主题设置为准，避免外部修改知乎设置后显示不同步。
    radio: (even: HTMLInputElement) => {
      const current = even.name === INPUT_NAME_ZHIHU_THEME ? getZhihuThemeMode() : config[even.name];
      return config.hasOwnProperty(even.name) && String(even.value) === String(current) && (even.checked = true);
    },
    // || false：取配置值，若为假值（undefined 等）则用 false 兜底
    checkbox: (even: HTMLInputElement) => (even.checked = config[even.name] || false),
    text: echoText,
    number: echoText,
    range: (even: HTMLInputElement) => {
      const nValue = config[even.name];
      const nodeRange = dom(`[name="${even.name}"]`) as HTMLInputElement;
      const min = nodeRange && nodeRange.min;
      // isNaN(x)：判断 x 是不是 NaN（非数字）。+nValue 把值强制转成数字。
      // 存的值无效（NaN 或非正数）时回退到滑块最小值
      const rangeNum = isNaN(+nValue) || !(+nValue > 0) ? min : nValue;
      even.value = rangeNum;
      // 同步更新滑块旁边显示数值的标签
      const nodeNewOne = domById(even.name);
      nodeNewOne && (nodeNewOne.innerText = rangeNum);
    },
  };
  const doEcho = (item: HTMLInputElement) => {
    echo[item.type] && echo[item.type](item);
  };
  const nodeArrInputClick = domA(`.${CLASS_INPUT_CLICK}`);
  for (let i = 0, len = nodeArrInputClick.length; i < len; i++) {
    doEcho(nodeArrInputClick[i] as HTMLInputElement);
  }
  const nodeArrInputChange = domA(`.${CLASS_INPUT_CHANGE}`);
  for (let i = 0, len = nodeArrInputChange.length; i < len; i++) {
    doEcho(nodeArrInputChange[i] as HTMLInputElement);
  }

  echo.text(dom('[name="globalTitle"]'));

  VERSION_RANGE_HAVE_PERCENT.forEach((item) => {
    const isPercent = config[`${item.value}IsPercent`];
    const domRange = dom(`.ctz-range-${item.value}`);
    const domRangePercent = dom(`.ctz-range-${item.value}Percent`);
    if (domRange && domRangePercent) {
      domRange.style.display = isPercent ? 'none' : 'flex';
      domRangePercent.style.display = !isPercent ? 'none' : 'flex';
    }
  });

  // 回填自定义下拉框（组件库式控件，type 处理不到）
  echoMySelect();
  // 屏蔽用户开关会联动禁用另一个开关，回填时也要同步这个禁用态
  changeReplaceBlockUserSwitchDisabled(config.replaceBlockUserContentWithStar);
  // 回填（渲染）黑名单内容应在 echoData 中设置，保证每次打开弹窗都是最新内容
  echoBlockedContent(document.body);
  // 隐藏模块分组一键开关不落库，其状态由该组各隐藏项开关推导；
  // 必须等上面所有 checkbox 回填完成后再计算，故放在最后。
  echoHiddenGroupToggle();
};
