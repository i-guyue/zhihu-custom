import { IBlockedUser } from '../components/black-list';
import { EVideoInAnswerArticle } from '../components/select';
import { myStorage } from '../tools';
import { IJsInitialData, IZhihuAnswerTarget, IZhihuRecommendItem, IZhihuUserInfo } from '../types/zhihu';

/** 回答需要移除的ID和移除信息 */
interface IRecommendRemoved {
  id: string;
  message: string;
}

/**
 * 运行时内存状态（单例，全脚本共享）。
 * 注意和 myStorage 的区别：这里存的是"当前页面运行期间的临时数据"（接口返回的列表、
 * 被屏蔽的 id、请求头等），刷新页面就没了；myStorage 才是持久化的用户配置/历史。
 * 构造函数里给所有方法 bind(this)，是因为这些方法常被当回调传递（如 fetch 拦截里），
 * 不绑定会丢 this。
 */
class Store {
  // 被屏蔽内容的 id 缓存上限，超过就淘汰最旧的，防止无限增长吃内存
  static readonly MAX_REMOVE_CACHE = 2000;
  /** 用户信息 */
  userInfo: IZhihuUserInfo | undefined = undefined;
  /** 上一个请求带鉴权的 Headers，供脚本主动调接口时复用 */
  prevFetchHeaders: HeadersInit = {};
  /** 推荐流中被过滤掉的项（数组形式，供 DOM 查询时快速判断） */
  removeRecommends: IRecommendRemoved[] = [];
  /** 同上，但用 Map 存 id→原因，便于去重和按插入顺序淘汰 */
  removeRecommendMap = new Map<string, string>();
  /** 评论区作者信息集合 */
  commendAuthors: IBlockedUser[] = [];
  /** 当前用户主页的回答内容（导出功能用） */
  userAnswers: any[] = [];
  userAnswersRequestUrl = '';
  /** 当前用户主页的文章内容（导出功能用） */
  userArticle: any[] = [];
  userArticleRequestUrl = '';
  /** 回答列表里被过滤掉的项 */
  removeAnswers: IRecommendRemoved[] = [];
  /** 同上，Map 形式去重 */
  removeAnswerMap = new Map<string, string>();
  /** 页面首屏数据，取自 #js-initialData */
  jsInitialData: IJsInitialData | undefined = undefined;

  constructor() {
    // bind(this)：把方法里的 this 永久绑定为本实例（类比 Java 里没有直接对应，但可理解为"固定方法归属"）。
    //   JS 的方法被当回调传给别人时，this 会丢失指向；这里逐一 bind，保证回调里 this 仍是 store。
    this.setUserInfo = this.setUserInfo.bind(this);
    this.getUserInfo = this.getUserInfo.bind(this);
    this.setFetchHeaders = this.setFetchHeaders.bind(this);
    this.getFetchHeaders = this.getFetchHeaders.bind(this);
    this.findRemoveRecommends = this.findRemoveRecommends.bind(this);
    this.getRemoveRecommends = this.getRemoveRecommends.bind(this);
    this.setUserAnswer = this.setUserAnswer.bind(this);
    this.getUserAnswer = this.getUserAnswer.bind(this);
    this.getUserAnswerRequestUrl = this.getUserAnswerRequestUrl.bind(this);
    this.setUserArticle = this.setUserArticle.bind(this);
    this.getUserArticle = this.getUserArticle.bind(this);
    this.getUserArticleRequestUrl = this.getUserArticleRequestUrl.bind(this);
    this.setCommentAuthors = this.setCommentAuthors.bind(this);
    this.getCommentAuthors = this.getCommentAuthors.bind(this);
    this.findRemoveAnswers = this.findRemoveAnswers.bind(this);
    this.getRemoveAnswers = this.getRemoveAnswers.bind(this);
    this.setJsInitialData = this.setJsInitialData.bind(this);
    this.getJsInitialData = this.getJsInitialData.bind(this);
  }

  setUserInfo(inner: IZhihuUserInfo) {
    this.userInfo = inner;
  }
  getUserInfo() {
    return this.userInfo;
  }

  setFetchHeaders(headers: HeadersInit) {
    this.prevFetchHeaders = headers;
  }
  getFetchHeaders() {
    return this.prevFetchHeaders;
  }

  /**
   * 扫描推荐流数据，把命中屏蔽规则的项记入 Map。
   * 注意这里只是"登记 id"，并不直接删 DOM —— 真正隐藏内容的是监听器在处理新增节点时查这个 Map。
   * 这样接口数据和页面渲染解耦：不管内容是通过接口还是首屏直出，都先登记，再由 DOM 层统一过滤。
   */
  async findRemoveRecommends(recommends: IZhihuRecommendItem[]) {
    const { removeAnonymousQuestion, removeFromYanxuan, videoInAnswerArticle } = await myStorage.getConfig();
    for (const item of recommends) {
      const target = item.target;
      if (!target) continue;
      let message = '';
      // 盐选专栏回答
      if (removeFromYanxuan && target.paid_info) {
        message = '选自盐选专栏的回答';
      }
      // 匿名用户的提问（作者存在但没有 id）
      if (removeAnonymousQuestion && target.question && target.question.author && !target.question.author.id) {
        message = '匿名用户的提问';
      }

      // 视频回答：配置为隐藏视频时命中
      if (videoInAnswerArticle === EVideoInAnswerArticle.隐藏视频 && target.attachment && target.attachment.video) {
        message = '已删除一条视频回答';
      }

      if (message) {
        // String(x)：把值转成字符串（类比 Java 的 String.valueOf()）。知乎 id 可能是数字，这里统一成字符串当 key。
        // Map.set(key, value)：存一个键值对（类比 Java 的 map.put()）；同一个 key 再 set 会覆盖旧值，天然去重。
        const id = String(item.target.id);
        this.removeRecommendMap.set(id, message);
      }
    }
    this.syncRemoveRecommends();
  }
  getRemoveRecommends() {
    return this.removeRecommends;
  }

  setUserAnswer(data: any[], requestUrl = '') {
    this.userAnswers = data;
    if (requestUrl) {
      this.userAnswersRequestUrl = requestUrl;
    }
  }
  getUserAnswer() {
    return this.userAnswers;
  }
  getUserAnswerRequestUrl() {
    return this.userAnswersRequestUrl;
  }
  setUserArticle(data: any[], requestUrl = '') {
    this.userArticle = data;
    if (requestUrl) {
      this.userArticleRequestUrl = requestUrl;
    }
  }
  getUserArticle() {
    return this.userArticle;
  }
  getUserArticleRequestUrl() {
    return this.userArticleRequestUrl;
  }
  async setCommentAuthors(authors: IBlockedUser[]) {
    this.commendAuthors = authors;
  }
  getCommentAuthors() {
    return this.commendAuthors;
  }

  async findRemoveAnswers(answers: IZhihuAnswerTarget[]) {
    const { removeFromYanxuan, videoInAnswerArticle } = await myStorage.getConfig();
    for (const item of answers) {
      let message = '';
      if (removeFromYanxuan && item.answerType === 'paid' && item.labelInfo) {
        message = '已删除一条选自盐选专栏的回答';
      }

      if (videoInAnswerArticle === EVideoInAnswerArticle.隐藏视频 && item.attachment && item.attachment.video) {
        message = '已删除一条视频回答';
      }

      if (message) {
        this.removeAnswerMap.set(String(item.id), message);
      }
    }
    this.syncRemoveAnswers();
  }
  getRemoveAnswers() {
    return this.removeAnswers;
  }

  setJsInitialData(data: IJsInitialData) {
    this.jsInitialData = data;
  }
  getJsInitialData() {
    return this.jsInitialData;
  }

  /**
   * 把 Map 同步成数组。Map 按插入顺序迭代，超上限时从头删最旧的（近似 FIFO）。
   * 之所以要数组：DOM 过滤层用 includes/some 查 id 更方便，而 Map 用于写入时去重。
   */
  syncRemoveRecommends() {
    const overflow = this.removeRecommendMap.size - Store.MAX_REMOVE_CACHE;
    if (overflow > 0) {
      // Map.keys()：返回一个迭代器（类比 Java 的 Iterator），next() 取下一个元素，
      //   next().value 是当前值，next().done 为 true 表示取完了。这里从头取最旧的 overflow 个删掉。
      const keys = this.removeRecommendMap.keys();
      for (let i = 0; i < overflow; i++) {
        const key = keys.next().value;
        if (key === undefined) break;
        this.removeRecommendMap.delete(key);
      }
    }
    // entries()：返回 [key, value] 对的迭代器（类比 Java 的 map.entrySet()）。
    // Array.from(...)：把迭代器转成真数组。map(([id, message]) => ...)：遍历数组，
    //   [id, message] 是把每项的 [key, value] 解构出来的写法，返回新对象 { id, message }。
    this.removeRecommends = Array.from(this.removeRecommendMap.entries()).map(([id, message]) => ({ id, message }));
  }

  /** 同 syncRemoveRecommends，针对回答列表 */
  syncRemoveAnswers() {
    const overflow = this.removeAnswerMap.size - Store.MAX_REMOVE_CACHE;
    if (overflow > 0) {
      const keys = this.removeAnswerMap.keys();
      for (let i = 0; i < overflow; i++) {
        const key = keys.next().value;
        if (key === undefined) break;
        this.removeAnswerMap.delete(key);
      }
    }
    this.removeAnswers = Array.from(this.removeAnswerMap.entries()).map(([id, message]) => ({ id, message }));
  }
}

export const store = new Store();
