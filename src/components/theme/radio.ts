import { CLASS_INPUT_CLICK } from '../../misc';

/** 主题卡片单选：页面背景配色与面板主题共用同一套视觉结构 */
export const radioBackground = (name: string, value: string | number, background: string, color: string, label: string, primary: string) =>
  `<label class="ctz-background-item">${
    `<input class="${CLASS_INPUT_CLICK}" name="${name}" type="radio" value="${value}"/>` +
    `<div class="ctz-background-item-div" style="background: ${primary || background};color: ${color}"></div>` +
    `<div class="ctz-background-item-border"></div>` +
    `<div class="ctz-background-item-name">${label}</div>`
  }</label>`;
