import { store } from '../store';
import { fnLog } from './dom';

/**
 * 调用知乎"不感兴趣"接口：用户屏蔽某条推荐时，除了本地隐藏，还要告诉知乎，
 * 减少同类内容再次推荐（否则换设备还会出现）。
 * 复用了拦截时缓存的请求头（带鉴权），但删掉几个会干扰本次请求的头。
 */
export const doFetchNotInterested = ({ id, type }: { id: string; type: string }) => {
  const nHeader = store.getFetchHeaders() as Record<string, string>;
  // 这几个头要么与本次请求体冲突（Content-Type），要么是压缩/鉴权残留，必须去掉
  delete nHeader['vod-authorization'];
  delete nHeader['content-encoding'];
  delete nHeader['Content-Type'];
  delete nHeader['content-type'];
  // +id：一元加号把字符串强制转成数字（类比 Java 的 Integer.parseInt()，但转失败得到 NaN 而不抛异常）。
  const idToNum = +id;
  // NaN = Not a Number，数字转换失败的特殊值；注意 NaN 不等于任何值（包括它自己），
  // 所以用 String() 转成字符串 "NaN" 来判断。
  if (String(idToNum) === 'NaN') {
    fnLog(`调用不感兴趣接口错误，id为NaN, 原ID：${id}`);
    return;
  }

  // fetch(url, options)：浏览器内置的网络请求函数（类比 Java 的 HttpClient），异步返回 Promise。
  //   options 里 body 是请求体，method 是 HTTP 方法，headers 是请求头。
  fetch('/api/v4/zrec-feedback/uninterested', {
    body: `scene_code=RECOMMEND&content_type=1&content_token=${id}&uninterested_type=less_similar&feed_deliver_type=Normal&desktop=true`,
    method: 'POST',
    // new Headers(...)：浏览器内置的 HTTP 请求头对象（类比一个 Map<String,String>）。
    headers: new Headers({
      ...nHeader,
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
    }),
  }).then((res) => res.json()); // .then：请求成功后解析响应为 JSON（res.json() 同样返回 Promise）
};

/**
 * 接口拦截的核心小工具：如果响应 URL 匹配正则，就把它的 JSON 交给回调处理。
 * 关键在 .clone()：Response 的 body 只能读一次，页面自己还要用这个响应，
 * 所以必须克隆一份来读 JSON，原响应原封不动还给页面（否则页面拿不到数据、白屏）。
 */
export const interceptionResponse = (res: Response, pathRegexp: RegExp, fn: (r: any) => void) => {
  // RegExp.test(str)：正则匹配字符串，返回 true/false（类比 Java 的 Pattern.matcher().find()）。
  //   res.url 是这次响应的完整请求地址。
  if (pathRegexp.test(res.url)) {
    res
      // clone()：复制一份响应。Response 的 body 是"一次性流"，读过就没了，
      //   而页面还要用原响应，所以克隆一份来读 JSON。
      .clone()
      // json()：把响应体解析成 JSON 对象，返回 Promise。
      .json()
      // then()：解析成功后把结果 r 交给回调 fn 处理。
      .then((r) => fn(r));
  }
};
