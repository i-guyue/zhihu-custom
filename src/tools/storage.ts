import { SAVE_HISTORY_NUMBER } from '../config';
import { IPfConfig, IPfHistory } from '../config/types';

/**
 * 存储层：localStorage + GM.setValue 双写。
 * 为什么双写：油猴脚本在 zhihu.com 各子域（www / zhuanlan）下运行环境不同，localStorage 不互通，
 * 而 GM 存储是跨域共享的。双写保证各处配置一致。
 * 冲突解决：每条数据带时间戳 t，读取时取较新的一份，并回同步到旧的那一侧。
 * 另加一层内存缓存，避免每次都去读存储（尤其是 GM.getValue 是异步的）。
 */
const memoryRawCache: Record<string, string | undefined> = {};
let configCacheRaw = '';
let configCache: IPfConfig | undefined = undefined;
let historyCacheRaw = '';
let historyCache: IPfHistory | undefined = undefined;

// JSON.parse：把 JSON 字符串还原成 JS 对象（类比 Java 的 ObjectMapper.readValue()）。
// try/catch：解析失败（字符串不是合法 JSON）时返回 undefined，不让异常中断脚本。
const parseStorageData = (raw: string) => {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

const updateRawCache = (name: string, raw: string) => {
  memoryRawCache[name] = raw;
  if (name === 'pfConfig') {
    configCacheRaw = raw;
    configCache = parseStorageData(raw) || {};
  }
  if (name === 'pfHistory') {
    historyCacheRaw = raw;
    historyCache = parseStorageData(raw) || { list: [], view: [] };
  }
};

// localStorage：浏览器自带的"本地存储"，按 key-value 存字符串，刷新/关页都不丢
//   （类比 Java 的 Properties 文件，但由浏览器管理、按域名隔离）。
//   注意只能存字符串，所以对象要先 JSON.stringify 转成字符串再存。
const syncRawStorage = async (name: string, raw: string, gmRaw: string, localRaw: string) => {
  if (!raw) return;
  if (localRaw !== raw) {
    localStorage.setItem(name, raw); // setItem(key, value)：写入一个键值对
  }
  if (gmRaw !== raw) {
    await GM.setValue(name, raw);
  }
};

// storage 事件：当"同一个网站的其它标签页"改了 localStorage 时触发（当前页自己改不触发）。
//   事件对象里 event.key 是被改的键，event.newValue 是新值。用来同步本页的内存缓存。
window.addEventListener('storage', (event) => {
  if (!event.key || !['pfConfig', 'pfHistory'].includes(event.key)) return;
  updateRawCache(event.key, event.newValue || '');
});

/** 使用 localStorage + GM 存储，解决跨域存储配置不同的问题 */
export const myStorage = {
  set: async function (name: string, value: Record<string, any>, refreshTimestamp = true) {
    // ...value：展开运算符，把 value 的字段浅拷贝一份（类比 Java 复制一个 Map 再改）。
    const nextValue = { ...value };
    if (refreshTimestamp || !nextValue.t) {
      // +new Date()：Date 对象前加一元 + 强制转成数字，得到毫秒时间戳（类比 Java 的 System.currentTimeMillis()）。
      nextValue.t = +new Date();
    }
    // JSON.stringify：把 JS 对象转成 JSON 字符串（类比 ObjectMapper.writeValueAsString()），因为 localStorage 只能存字符串。
    const v = JSON.stringify(nextValue);
    updateRawCache(name, v);
    localStorage.setItem(name, v);
    await GM.setValue(name, v);
  },
  remove: async function (name: string) {
    updateRawCache(name, '');
    localStorage.removeItem(name);
    await GM.deleteValue(name);
  },
  /**
   * 读取的冲突解决逻辑：
   * - 先看内存缓存，且和 localStorage 一致就直接返回（force=true 跳过缓存真读）
   * - 否则同时取 localStorage 和 GM 两份，都解析出时间戳
   * - 哪边新用哪边，并把新的那份回写同步到旧的一边（syncRawStorage）
   */
  get: async function (name: string, force = false) {
    const configLocal = localStorage.getItem(name) || '';
    if (!force && memoryRawCache[name] !== undefined && memoryRawCache[name] === configLocal) return memoryRawCache[name] as string;

    const gmValue = await GM.getValue(name);
    const config = typeof gmValue === 'string' ? gmValue : gmValue ? JSON.stringify(gmValue) : '';
    const cParse = parseStorageData(config);
    const cLParse = parseStorageData(configLocal);
    if (!cParse && !cLParse) {
      updateRawCache(name, '');
      return '';
    }
    if (!cParse) {
      updateRawCache(name, configLocal);
      await syncRawStorage(name, configLocal, config, configLocal);
      return configLocal;
    }
    if (!cLParse) {
      updateRawCache(name, config);
      await syncRawStorage(name, config, config, configLocal);
      return config;
    }
    const nextRaw = cParse.t < cLParse.t ? configLocal : config;
    updateRawCache(name, nextRaw);
    await syncRawStorage(name, nextRaw, config, configLocal);
    return nextRaw;
  },
  getConfig: async function (force = false): Promise<IPfConfig> {
    const nConfig = await this.get('pfConfig', force);
    if (!force && configCache && nConfig === configCacheRaw) return configCache;
    configCacheRaw = nConfig || '';
    configCache = (parseStorageData(configCacheRaw) as IPfConfig) || {};
    return configCache;
  },
  getHistory: async function (force = false): Promise<IPfHistory> {
    const nHistory = await myStorage.get('pfHistory', force);
    if (!force && historyCache && nHistory === historyCacheRaw) return historyCache;
    historyCacheRaw = nHistory || '';
    historyCache = (parseStorageData(historyCacheRaw) as IPfHistory) || { list: [], view: [] };
    return historyCache;
  },
  /**
   * 修改配置中的单个值或一批值。
   * 注意这里强制 getConfig(true) 真读一次最新配置再改，避免用旧缓存覆盖掉别的改动。
   */
  updateConfigItem: async function (key: string | Record<string, any>, value?: any) {
    const config = await this.getConfig(true);
    if (typeof key === 'string') {
      config[key] = value;
    } else {
      // for...in：遍历对象的所有 key（类比 Java 遍历 map.keySet()）。
      //   itemKey 是字符串类型的键，用 config[itemKey] 取值。
      for (let itemKey in key) {
        config[itemKey] = key[itemKey];
      }
    }
    await this.updateConfig(config);
  },
  /** 更新配置 */
  updateConfig: async function (params: IPfConfig, refreshTimestamp = true) {
    await this.set('pfConfig', params, refreshTimestamp);
  },
  updateHistoryItem: async function (key: 'list' | 'view', params: string[]) {
    const pfHistory = await this.getHistory();
    pfHistory[key] = params.slice(0, SAVE_HISTORY_NUMBER);
    await this.set('pfHistory', pfHistory);
  },
  updateHistory: async function (value: IPfHistory) {
    await this.set('pfHistory', value);
  },
};
