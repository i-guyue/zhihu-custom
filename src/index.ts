import { checkThemeDarkOrLight, initZhihuTheme, myBackground } from './components/theme/page';
import { initPanelTheme } from './components/theme/panel';
import { interceptResponseForBlocked, topBlockUser } from './components/black-list';
import { initBlockedWords } from './components/blocked-words';
import { canCopy, eventCopy } from './components/copy';
import { closeExtra, openChange } from './components/ctz-dialog';
import { myCtzTypeOperation } from './components/ctz-type-operate';
import { myCustomStyle } from './components/custom-style';
import { echoData } from './components/echo-data';
import { myFollowRemove } from './components/follow-remove';
import { appendHiddenStyle } from './components/hidden';
import { echoHistory } from './components/history';
import { keydownNextImage } from './components/image';
import { fnJustNumberInAction } from './components/just-number';
import { myListenAnswer } from './components/listen-answer';
import { closeCommentDialog, formatCommentAuthors } from './components/listen-comment';
import { myListenList } from './components/listen-list';
import { myListenSearchListItem } from './components/listen-search-list-item';
import { initOneClickInvitation } from './components/one-click-invitation';
import { myPageFilterSetting } from './components/page-filter-setting';
import { changeICO, changeTitle, myCachePageTitle } from './components/page-title';
import { myCollectionExport, printArticle, printPeopleAnswer, printPeopleArticles } from './components/print';
import { closeAllSelect } from './components/select';
import { changeSizeBeforeResize, mySize } from './components/size';
import { initSuspensionSwitch, suspensionPickupAttribute } from './components/suspension';
import { addArticleTime, addQuestionTime } from './components/time';
import { myListenUserHomeList } from './components/user-home';
import { changeVideoStyle, fixVideoAutoPlay, initVideoDownload } from './components/video';
import { fnReplaceZhidaToSearch } from './components/zhida-to-search';
import { CONFIG_DEFAULT } from './config';
import { initHistoryView } from './init/init-history-view';
import { appendHomeLink, initHTML } from './init/init-html/init-html';
import { initResizeObserver } from './init/init-observer-resize';
import { initOperate } from './init/init-operate';
import { doReadMore } from './init/init-top-event-listener';
import { needRedirect } from './init/redirect';
import { EXTRA_CLASS_HTML, HTML_HOOTS, ID_EXTRA_DIALOG } from './misc';
import { store } from './store';
import { dom, domById, domP, fnAppendStyle, fnLog, formatDataToHump, interceptionResponse, isSafari, mouseEventClick, myStorage, pathnameHasFn, throttle } from './tools';
import { IZhihuAnswerTarget } from './types/zhihu/zhihu-answer.type';
import { INNER_CSS } from './web-resources';

/**
 * 整个脚本的唯一入口（IIFE 立即执行，避免污染全局）。
 * 这里只做"总调度"：管启动时序、管接口拦截分流、管路由挂载、管全局事件。
 * 具体功能都不在这里，而在 components/ 里，本文件只在正确时机调用它们。
 */
(function () {
  // 外链重定向页不需要任何功能，直接交还控制权（needRedirect 内部会做跳转）
  if (needRedirect()) return;

  // 在油猴菜单里注册一个"设置"入口，点它就能打开配置抽屉
  GM_registerMenuCommand('⚙️ 设置', () => {
    openChange();
  });

  // performance.now()：浏览器内置的高精度计时器，返回"从页面打开到此刻"的毫秒数（带小数）。
  //   类比 Java 的 System.nanoTime()（都是单调时钟，不受系统时间调整影响），只是单位为毫秒。
  //   这里记下起点 T0，结尾 L248 再取一次相减，就得到整个脚本的加载耗时。
  const T0 = performance.now();
  // location：浏览器内置的"当前页面网址"对象，可直接读，无需自己解析 URL。
  //   类比 Java 里一个封装了当前 URL 的对象。下面解构出最常用的四段：
  //   hostname = 域名，如 "www.zhihu.com"
  //   href     = 完整网址，如 "https://www.zhihu.com/question/123"
  //   pathname = 路径部分，如 "/question/123"（不含域名和查询参数）
  //   hash     = # 后面的片段，如 "#CTZ_VERSION"（面板的 tab 切换就靠它）
  const { hostname, href, pathname, hash } = location;
  // 把 store 的方法解构出来，后面调用时少写一长串 "store."
  const { setFetchHeaders, getFetchHeaders, findRemoveRecommends, setUserAnswer, setUserArticle, setUserInfo, findRemoveAnswers, setJsInitialData } = store;

  /**
   * 启动阶段一：在 document-start 时执行，此时连 head 都可能还没生成。
   * 所以这里每 100ms 轮询一次，等到 head 出现才继续。
   */
  async function onDocumentStart() {
    // window：浏览器里的"全局对象"，所有全局函数/变量都挂在它上面（类比 Java 的静态全局作用域）。
    //   window.frameElement：如果当前页面嵌在 iframe 里，它指向那个 <iframe> 标签，否则为 null。
    //   这里用它判断"是不是在 iframe 中"，是就跳过，避免脚本重复注入。
    if (!HTML_HOOTS.includes(hostname) || window.frameElement) return;
    // document：代表当前页面整个 DOM 文档树的根对象（类比 Java 里解析 HTML 得到的 Document 对象）。
    //   document.head 就是 <head> 标签节点，此时 DOM 未成型它可能还不存在。
    // setTimeout(fn, ms)：浏览器定时器，ms 毫秒后执行一次 fn（类比 Java 的 Timer 只跑一次）。
    //   这里等 100ms 后重新调用本函数轮询，注意 setTimeout 后要 return 退出本轮。
    if (!document.head) {
      setTimeout(onDocumentStart, 100);
      return;
    }

    // 视频自动播放修复要尽可能早（在页面脚本绑定前），所以放在阶段一最前面
    fixVideoAutoPlay();
    // 注入脚本自己的 UI 样式。INNER_CSS 是构建时由插件填进来的真实 CSS
    fnAppendStyle('CTZ_STYLE', INNER_CSS);

    // 读取配置：首次安装（没有配置或缺少关键字段）用默认值，老用户则用"默认值打底 + 已存值覆盖"
    let config = await myStorage.getConfig();
    if (!config || config.fetchInterceptStatus === undefined) {
      fnLog('欢迎使用，初始化中...');
      config = CONFIG_DEFAULT;
    } else {
      const savedConfig = config;
      config = {
        ...CONFIG_DEFAULT,
        ...savedConfig,
      };
      // 字段迁移：旧版一个 questionTitleTag 开关控制四种标签，新版拆成四个独立开关。
      // 老用户没存过新字段时，用旧值补齐，避免升级后设置被悄悄重置。
      ['listTitleTagQuestion', 'listTitleTagArticle', 'listTitleTagVideo', 'listTitleTagPin'].forEach((key) => {
        if (savedConfig[key] === undefined && typeof savedConfig.questionTitleTag === 'boolean') {
          config[key] = savedConfig.questionTitleTag;
        }
      });
      // 主题配置统一新命名：检测到旧键就把主题相关配置重置为默认值，并清掉旧键
      const legacyThemeKeys = ['theme', 'themeLight', 'themeDark', 'panelTheme'];
      const legacySaved = savedConfig as unknown as Record<string, unknown>;
      if (legacyThemeKeys.some((key) => legacySaved[key] !== undefined)) {
        config = {
          ...config,
          zhihuTheme: CONFIG_DEFAULT.zhihuTheme,
          pageThemeLight: CONFIG_DEFAULT.pageThemeLight,
          pageThemeDark: CONFIG_DEFAULT.pageThemeDark,
          panelThemeMode: CONFIG_DEFAULT.panelThemeMode,
          panelThemeLight: CONFIG_DEFAULT.panelThemeLight,
          panelThemeDark: CONFIG_DEFAULT.panelThemeDark,
        };
      }
      legacyThemeKeys.forEach((key) => delete (config as unknown as Record<string, unknown>)[key]);
    }
    // 把补全/迁移后的配置写回存储（false = 不刷新时间戳）
    await myStorage.updateConfig(config, false);

    // 这些是"越早越好"的初始化：历史记录、隐藏规则、主题、尺寸、视频样式
    initHistoryView();
    appendHiddenStyle();
    myBackground.init();
    initPanelTheme();
    mySize.init();
    // 监听知乎自身主题切换：页面背景色板、面板主题色板、悬浮模块主题色同步刷新
    checkThemeDarkOrLight(() => {
      myBackground.init();
      initPanelTheme();
      mySize.change();
    });
    initZhihuTheme();
    changeVideoStyle();

    // 给 <html> 打上站点标记（zhihu / zhuanlan），供 CSS 选择器区分页面。
    // classList：某个元素的 class 属性集合，.add() 追加一个类名（类比 Java 操作一个 Set<String>）。
    // 末尾的 A ? X : Y 是三元运算符：条件 A 成立取 X，否则取 Y（Java 里也有同样的三元表达式）。
    dom('html')!.classList.add(/www\.zhihu\.com\/column/.test(href) ? 'zhuanlan' : EXTRA_CLASS_HTML[hostname]);

    // ===== 接口拦截：整个脚本最核心的机制 =====
    // 原理：知乎页面用 fetch 拉数据。我们"包住"原始 fetch——
    // 让请求照常发出，拿到响应后偷看/过滤数据，再把响应原样交还页面。
    // 页面以为拿到的是原数据，其实已经被我们处理过了。
    const { fetchInterceptStatus } = config;
    if (fetchInterceptStatus) {
      fnLog('已开启接口拦截');
      const prevHeaders = getFetchHeaders();
      // fetch：浏览器内置的发网络请求的函数（类比 Java 的 HttpClient），返回 Promise。
      // 必须先存下原始 fetch，否则在重写后的 fetch 里调用自己会无限递归。
      const originFetch = fetch;
      // unsafeWindow：油猴提供的"页面真实 window"。油猴脚本默认在沙箱里，直接改 window.fetch
      //   改的是沙箱的副本，影响不到页面；要拦截页面请求得改真实 window，即 unsafeWindow。
      // Safari 不支持 unsafeWindow，只能退回 window。
      const myWindow = isSafari ? window : unsafeWindow;
      // 下面把 myWindow.fetch 替换成我们自己的函数：签名沿用 (url, opt)，返回一个 Promise
      myWindow.fetch = (url: any, opt) => {
        // 把页面这次请求带的 headers（含鉴权信息）存起来。
        // 脚本之后主动调接口（如"不感兴趣"）时要复用，否则知乎返回 401。
        if (opt && opt.headers) {
          setFetchHeaders({
            ...prevHeaders,
            ...opt.headers,
          });
        }

        // 请求照常发出，只在响应回来时插入我们的处理逻辑。
        // .then(fn)：Promise（异步结果）的回调方法，请求成功后把响应 res 交给 fn。
        //   类比 Java 的 CompletableFuture.thenApply()：异步完成后执行下一步。
        return originFetch(url, opt).then((res) => {
          // 用 URL 正则判断数据类型，分流给对应模块：
          // 推荐流 —— 通知监听器"数据到了"，再按屏蔽规则过滤
          interceptionResponse(res, /\/api\/v3\/feed\/topstory\/recommend/, (r) => {
            myListenList.dataLoad();
            findRemoveRecommends(r.data);
          });
          // 关注流 —— 只需通知监听器重载
          interceptionResponse(res, /\/api\/v3\/moments/, (r) => {
            myListenList.dataLoad();
          });

          // 用户主页的回答 / 文章 —— 存入 store，供导出等功能使用
          interceptionResponse(res, /\api\/v4\/members\/[^/]+\/answers/, (r) => setUserAnswer(r.data, res.url));
          interceptionResponse(res, /\api\/v4\/members\/[^/]+\/articles/, (r) => setUserArticle(r.data, res.url));
          // 个人信息 —— 存起来并在侧栏追加主页链接
          interceptionResponse(res, /\/api\/v4\/me\?/, (r) => {
            setUserInfo(r);
            appendHomeLink();
          });
          // 评论 —— 格式化评论作者，供评论区屏蔽使用
          interceptionResponse(res, /\/api\/v4\/comment_v5/, (r) => formatCommentAuthors(r.data));
          // 回答列表 —— 通知监听器，把驼峰化后的回答交给屏蔽规则过滤
          interceptionResponse(res, /\/api\/v4\/questions\/[^/]+\/feeds/, (r) => {
            myListenAnswer.dataLoad();
            const answerTargets = r.data.map((i: any) => formatDataToHump(i.target));
            findRemoveAnswers(answerTargets);
          });
          // 黑名单的屏蔽/取消屏蔽接口 —— 需要 opt 才能判断是 POST 还是 DELETE
          interceptResponseForBlocked(res, opt);

          // 必须原样返回响应，否则页面拿不到数据、白屏
          return res;
        });
      };
    }

    // 阶段一做完，进入阶段二（等 body）
    onBodyLoad();
  }
  onDocumentStart();

  /**
   * 启动阶段二：等 document.body 出现后执行，同样每 100ms 轮询。
   * 到这里 DOM 骨架已成型，可以渲染面板、绑定事件、操作页面元素。
   */
  const onBodyLoad = async () => {
    // body 还没生成，下一轮再来
    if (!document.body) {
      setTimeout(onBodyLoad, 100);
      return;
    }

    if (HTML_HOOTS.includes(hostname) && !window.frameElement) {
      // 首屏数据预过滤：知乎把首屏内容塞在 #js-initialData 里。
      // 这些数据是服务端直出的，不走 fetch，所以拦截不到——必须在这里单独过滤一遍，
      // 否则首屏会漏出本该屏蔽的推荐和回答。
      try {
        // JSON.parse(str)：把 JSON 格式的字符串转成 JS 对象（类比 Java 的 ObjectMapper.readValue()）。
        // innerText：元素的可见文本内容。这里读 <script id=js-initialData> 里的文本再解析成对象。
        // try/catch：和 Java 一样，出错时跳到 catch，这里空 catch 表示"解析失败就算了，不影响后续"。
        const JsData = JSON.parse(domById('js-initialData') ? domById('js-initialData')!.innerText : '{}');
        setJsInitialData(JsData);
        // 首屏推荐流
        try {
          const prevRecommend = JsData.initialState.topstory.recommend.serverPayloadOrigin.data;
          findRemoveRecommends(prevRecommend || []);
        } catch {}

        // 首屏回答数据
        try {
          const prevAnswers = JsData.initialState.entities.answers;
          // Object.values(obj)：取对象所有的值组成数组（类比 Java 的 map.values()）。
          //   answers 是 { id1: 回答1, id2: 回答2 } 这种结构，这里只要值不要 key。
          const answerTargets: IZhihuAnswerTarget[] = Object.values(prevAnswers);
          // && 短路：左边为 0（空数组）就不执行右边（Java 里 && 同样是短路求值）。
          answerTargets.length && findRemoveAnswers(answerTargets);
        } catch {}
      } catch {}
      const { removeTopAD } = await myStorage.getConfig();
      // 面板三步曲，顺序不能乱：先渲染 DOM → 再绑事件 → 最后把配置值回填到控件上
      initHTML();
      initSuspensionSwitch();
      initOperate();
      myCachePageTitle.set(document.title);
      // 以下设置都依赖面板 DOM，必须在 initHTML 之后执行
      echoData();
      changeICO();
      changeTitle();
      // changeSuspensionTab();
      suspensionPickupAttribute();
      mySize.initAfterLoad();
      myCustomStyle.init();
      initBlockedWords();
      initResizeObserver();
      myCtzTypeOperation.init();
      echoHistory();
      // initCacheHeader();
      changeSizeBeforeResize();

      if (removeTopAD) {
        setTimeout(() => {
          mouseEventClick(dom('svg.css-1p094v5'));
        }, 300);
      }
    }

    historyToChangePathname();

    if (hostname === 'zhuanlan.zhihu.com') {
      addArticleTime();
      const nodeArticle = dom('.Post-content');
      if (nodeArticle) {
        printArticle(nodeArticle);
        initVideoDownload(nodeArticle);
      }
    }

    // 模板字符串：反引号 ` 包裹，${} 里可嵌入表达式（类比 Java 的 String.format 拼接）。
    // 这里用结尾的 performance.now() 减去开头 T0，算出毫秒差；/10 再 /100 换算成秒并保留两位小数。
    fnLog(`加载完毕, 加载时长: ${Math.floor((performance.now() - T0) / 10) / 100}s, 可使用 shift + . 或点击左侧眼睛按钮唤起修改器弹窗`);
  };

  /**
   * 按当前页面路径挂载"页面专属功能"（如问题页的一键邀请、收藏夹的导出）。
   * 每次初始化和路由切换都会调用，是"按页面分发功能"的总入口。
   */
  const historyToChangePathname = () => {
    pathnameHasFn({
      question: () => {
        addQuestionTime();
        initOneClickInvitation();
      },
      filter: () => myPageFilterSetting.init(),
      collection: () => myCollectionExport.init(),
      following: () => myFollowRemove.init(),
      answers: () => {
        throttle(printPeopleAnswer)();
      },
      posts: () => {
        throttle(printPeopleArticles)();
      },
      people: topBlockUser,
      org: topBlockUser,
    });
  };

  // 记住上一次的 hash 和路径，用来判断这次变化是不是"真的换页了"
  let prevHash = hash;
  let prevPathname = pathname;
  /**
   * 知乎是 SPA，切页面不刷新。路由变化时手动重新挂载页面功能。
   * 监听的是 popstate 和自定义 pushState 事件（原生 pushState 不触发事件，知乎改写时会派发）。
   */
  const changeHistory = () => {
    // location.hash / location.pathname：见开头对 location 的注释（hash 是 # 后片段，pathname 是路径）。
    // 只有 hash 变、路径没变 —— 那是面板自己的 tab 切换，不算换页，忽略
    if (location.hash !== prevHash && prevPathname === location.pathname) return;
    prevHash = location.hash;
    prevPathname = location.pathname;
    // 真换页了：重新挂载该页面的功能
    historyToChangePathname();
    // 并重置四个内容监听器，否则它们会记住上一页的遍历位置，导致新页面内容处理不到
    myListenList.reset();
    myListenSearchListItem.reset();
    myListenAnswer.reset();
    myListenUserHomeList.reset();
  };
  // addEventListener(事件名, 回调)：给 window 注册事件监听，事件发生时就调回调
  //   （类比 Java GUI 的 button.addActionListener()）。
  // popstate：浏览器前进/后退时触发；pushState：知乎 SPA 切页时自己派发的自定义事件。
  // throttle(fn)：项目自带的节流工具，避免高频事件把 changeHistory 调用太多次。
  window.addEventListener('popstate', throttle(changeHistory));
  window.addEventListener('pushState', throttle(changeHistory));

  // load：页面所有资源（图片/脚本等）加载完成时触发一次
  window.addEventListener('load', () => {
    // 如果存在登录弹窗则移除
    const nodeSignModal = dom('.signFlowModal');
    const nodeSignClose = nodeSignModal && (nodeSignModal.querySelector('.Modal-closeButton') as HTMLButtonElement);
    nodeSignClose && nodeSignClose.click();

    if (hostname === 'zhuanlan.zhihu.com') {
      setTimeout(() => {
        initVideoDownload(dom('.Post-content'));
        fnReplaceZhidaToSearch();
      }, 500);
    }

    pathnameHasFn({
      zvideo: () => {
        setTimeout(() => {
          initVideoDownload(dom('.ZVideo-mainColumn'));
        }, 500);
      },
    });
  });

  // 监听页面滚动：滚动时列表会懒加载出新内容，需要重新处理"赞同数只显示数字"和复制链接
  // 用 throttle 节流，避免高频触发拖慢页面
  window.addEventListener(
    'scroll',
    throttle(() => {
      fnJustNumberInAction();
      canCopy();
    })
  );

  // window.addEventListener('keyup', async (event) => {
  //   if (event.key === 'o') {
  //     myRecommendClosePosition.doPosition(document.activeElement as HTMLElement);
  //   }
  // });

  // 全局快捷键：每次按键都读一次配置，因为快捷键本身可以被用户开关
  window.addEventListener('keydown', async (event) => {
    const config = await myStorage.getConfig();
    const { hotKey, keyEscCloseCommentDialog } = config;
    if (hotKey) {
      // Shift + . 在键盘上产生 '>'（中文输入法下可能是 '》'），用来唤起/关闭面板
      if (event.key === '>' || event.key === '》') {
        openChange();
      }
    }

    // esc 关闭弹窗
    if (event.key === 'Escape') {
      // event：事件对象，.key 是按下的键名。keydown 事件每按一次键触发一次。
      // dataset：元素上所有 data-xxx 属性的集合，data-status 对应 dataset.status
      //   （类比 Java 从一个 Map 里按 key 取值）。这里读面板的开关状态。
      if (domById(ID_EXTRA_DIALOG)!.dataset.status === 'open') {
        closeExtra();
      } else if (domById('CTZ_OPEN_CLOSE')!.getAttribute('data-close') === '0') {
        // getAttribute('data-close')：读元素的 HTML 属性，等价于上面的 dataset.close
        openChange();
      }

      keyEscCloseCommentDialog && closeCommentDialog();
    }

    if (event.key === 'o') {
      // document.activeElement：当前获得焦点（正在交互）的元素，如正在输入的文本框。
      //   类比 Java GUI 里"当前获得焦点的组件"。
      const currentDom = document.activeElement;
      currentDom && doReadMore(currentDom as HTMLElement);
      // myRecommendClosePosition.savePosition(currentDom as HTMLElement);
      // myRecommendClosePosition.doPosition(document.activeElement as HTMLElement);
    }

    keydownNextImage(event);
  });

  // 复制代码块删除版权信息
  window.addEventListener('copy', function (event) {
    eventCopy(event);
  });

  // click：点击任意位置时触发。注意这里监听的是 document（整个页面），不是面板内部。
  document.addEventListener('click', function (event) {
    // event.target：实际被点击的那个元素（可能是最里层的 span，而不是外层 button）。
    const target = event.target as HTMLElement;
    // 如果不是下拉选择则关闭所有
    if (!target.classList.contains('ctz-select') && !domP(target, 'class', 'ctz-select')) {
      closeAllSelect();
    }
  });
})();
