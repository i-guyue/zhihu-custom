import { store } from '../../store';
import { dom, message } from '../../tools';
import { IJsInitialDataUsersAnSENI } from '../../types/zhihu';
import { BLOCKED_USER_LIST_TYPE, IBlockedUser, isZhihuBlockListFullResponse } from './types';
import { removeItemAfterBlock, updateItemAfterBlock } from './update';

/**
 * 拦截知乎的"屏蔽/取消屏蔽用户"接口，把用户本地黑名单和知乎黑名单保持同步。
 * 为什么需要 opt：要靠 opt.method 区分是 POST（屏蔽）还是 DELETE（取消屏蔽）。
 * 这个拦截只在个人主页生效（那里才有明确的"当前用户是谁"的上下文）。
 */
export const interceptResponseForBlocked = async (res: Response, opt?: RequestInit) => {
  if (/\/api\/v4\/members\/[^/]+\/actions\/block/.test(res.url)) {
    if (dom('.ProfileHeader-contentFooter .MemberButtonGroup')) {
      // 个人主页中
      const jsInitData = store.getJsInitialData();
      let userInfo: IBlockedUser | undefined = undefined;
      try {
        const currentUserInfo = jsInitData!.initialState!.entities.users;
        // Object.entries(obj)：转成 [[key, value], ...] 数组（类比 Java 的 map.entrySet()）。
        // forEach(fn)：遍历数组每项调用 fn（类比 Java 的 list.forEach()）。
        // [key, value] 是把每项解构出来的写法。value as Xxx 是 TypeScript 的类型断言（不改运行时，只告诉编译器类型）。
        Object.entries(currentUserInfo).forEach(([key, value]) => {
          // location.pathname：当前网址的路径部分（见 index.ts 开头对 location 的注释）。
          // includes(key)：字符串/数组是否包含某值（类比 Java 的 String.contains()）。
          if ((value as IJsInitialDataUsersAnSENI).name && location.pathname.includes(key)) {
            const { id, name, urlToken } = value as IJsInitialDataUsersAnSENI;
            userInfo = { id, name, urlToken };
          }
        });
      } catch {}
      if (opt && userInfo) {
        if (opt.method === 'POST') {
          // res.ok：Response 对象的属性，HTTP 状态码 200~299 时为 true（请求成功）。
          if (res.ok) {
            // 知乎屏蔽成功，记入"知乎黑名单"
            updateItemAfterBlock(userInfo, BLOCKED_USER_LIST_TYPE.zhihu);
          } else if (await isZhihuBlockListFullResponse(res)) {
            // 知乎黑名单满了（接口返回特定提示），退而求其次记入"本地黑名单"，仍能达到屏蔽效果
            updateItemAfterBlock(userInfo, BLOCKED_USER_LIST_TYPE.local);
            message('知乎黑名单已满，已添加至本地黑名单');
          }
        }
        // 取消屏蔽：只在知乎侧成功时，把它从本地记录的知乎黑名单里移除
        opt.method === 'DELETE' && res.ok && removeItemAfterBlock(userInfo, BLOCKED_USER_LIST_TYPE.zhihu);
      }
    }
  }
};
