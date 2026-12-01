(function () {
  'use strict';

  var QS = window.LEARN_QUESTIONS || [];
  var LEARNING = 'windows怎么安装opencode tui';

  var CHATS = [
    { t: '周报怎么写显得有产出', q: '这周感觉自己没干什么，周报怎么写', a: '周报的重点不是罗列动作，而是让阅读的人看到结果和下一步。\n### 可以按这个结构\n- 本周完成：写结果，不写「参与了」。\n- 数据变化：能量化就量化，比如接口耗时、转化率。\n- 问题与风险：需要谁配合，什么时候要。\n- 下周计划：只写三件最重要的事。\n如果确实没有产出，就写清楚在推进什么、卡在哪、需要什么支持，比硬凑内容更可信。' },
    { t: '正则提取手机号', q: '想从一段文本里把手机号提取出来，正则怎么写', a: '国内手机号可以用 `1[3-9]\\d{9}`。\n如果文本里混着别的数字，前后加边界更稳：\n```\n(?<!\\d)1[3-9]\\d{9}(?!\\d)\n```\n真实业务还要考虑号段变化和输入里的空格、短横线，必要时先清洗再匹配。' },
    { t: '杭州两天怎么安排', q: '周末去杭州玩两天，怎么安排比较顺', a: '两天建议一天西湖，一天灵隐寺加龙井村，别贪多。\n### 第一天\n- 上午断桥、白堤，走到孤山。\n- 下午苏堤、花港观鱼。\n- 傍晚去湖滨看日落。\n### 第二天\n- 早上去灵隐寺，尽量赶开门。\n- 中午龙井村吃饭喝茶。\n- 下午返程。\n西湖边周末人多，能走路就别打车，地铁加共享单车更省时间。' },
    { t: 'Excel 合并多张表', q: 'Excel 里怎么把十几张结构一样的表合成一张', a: '如果表头完全一致，用 Power Query 最省事：数据 → 获取数据 → 从文件 → 从文件夹，合并后自动追加。\n临时处理也可以直接复制粘贴，或者用 `VSTACK` 把多个区域纵向拼起来。\n关键是列名和顺序要统一，否则合并后会出现错列。' },
    { t: 'PPT 排版技巧', q: '做汇报 PPT 有什么排版技巧', a: '先定结构再排版，比一上来挑模板有效。\n- 一页只讲一个结论，标题直接写结论。\n- 正文控制在一屏能读完，字号不小于 18。\n- 颜色不超过三种，强调只留一个重点。\n- 图表优先于大段文字。\n模板选干净的就行，别用太多装饰和动画。' },
    { t: '租房合同注意什么', q: '第一次租房，合同里要注意哪些条款', a: '重点看钱、退和修三件事。\n- 押金怎么退，什么情况会扣。\n- 提前退租的违约金怎么算。\n- 家电损坏谁负责维修。\n- 水电燃气是民用还是商用价格。\n签约前拍照留底，把房屋现状写进合同附件，转账备注写「房租」。' },
    { t: '给娃取名字', q: '给小孩取名有什么思路', a: '可以先定一个方向，再从方向里挑字。\n- 从诗词里取，注意不要用太生僻的字。\n- 从家族字辈里取，兼顾读音。\n- 把姓和名连起来多读几遍，避免谐音。\n最后用输入法打一下，看看会不会总被联想成别的词。' },
    { t: '五一自驾去哪人少', q: '五一自驾，想找人少一点的地方', a: '五一热门景区基本都挤，思路是避开核心景点，选周边小城。\n- 车程控制在三小时以内，减少堵车消耗。\n- 住县城或小镇，景点选非网红的那几个。\n- 早上早出发，午饭提前或延后。\n提前看高速拥堵预测，能错峰就错峰。' },
    { t: '露营装备清单', q: '第一次露营需要准备什么', a: '先租一次再决定买什么，能省不少钱。\n### 基础装备\n- 帐篷、防潮垫、睡袋。\n- 折叠桌、椅子、照明。\n- 炉具和餐具，注意营地是否允许明火。\n- 防晒、防蚊、垃圾袋。\n第一次别去太偏的地方，选有厕所和水源的成熟营地。' },
    { t: '英文邮件写得客气', q: '给外国同事写邮件，怎么表达得客气一点', a: '客气主要靠句式和铺垫，不是堆 please。\n- 开头：Hope you are doing well.\n- 提请求：Would it be possible for you to ...?\n- 催进度：Just following up on ...\n- 结尾：Thanks for your help.\n句子短一点，一件事一封邮件，比长邮件更显得专业。' },
    { t: '一周三练怎么安排', q: '一周只能去三次健身房，怎么安排', a: '三次训练可以按推、拉、腿来分，或者全身训练各一次。\n- 每次先做复合动作，再做孤立动作。\n- 每个动作三到四组，留一点余力。\n- 两次训练之间至少隔一天。\n睡眠和饮食比多练一组更重要，别一上来就上大重量。' },
    { t: '路由器老是断网', q: '家里 WiFi 总是断，可能是什么原因', a: '先分清是宽带断了还是 WiFi 断了。\n### 排查顺序\n- 看光猫指示灯，LOS 红灯是线路问题。\n- 有线直连是否正常，排除运营商。\n- 路由器位置是否被墙和金属挡住。\n- 2.4G 和 5G 分开连，减少干扰。\n用了几年没重启的路由器，先恢复出厂再重新配置试试。' },
    { t: '体检报告指标偏高', q: '体检报告有几项指标偏高，严重吗', a: '单项轻度偏高不一定有问题，先看趋势和组合。\n- 血脂、尿酸、转氨酶这类指标受饮食和作息影响大。\n- 对比前几年的报告，看是偶发还是持续。\n- 有症状或明显超标，去医院复查，别只看体检结论。\n体检报告只是筛查，不能替代诊断。' },
    { t: '手机套餐怎么选', q: '手机套餐怎么选比较划算', a: '先把用量看清楚，再选套餐。\n- 查近三个月流量和通话的实际使用量。\n- 注意套餐外流量单价和限速规则。\n- 宽带和手机号绑定通常更便宜。\n不要只看首月优惠，算一年总价。' },
    { t: '春节回家抢票', q: '春节回家的票怎么抢成功率高一点', a: '提前看好放票时间，把乘车人信息先填好。\n- 用候补功能，比反复刷新靠谱。\n- 分段买票，长区间没票可以拆成两段。\n- 关注临客和夜间车次。\n- 接受换乘，成功率会高很多。\n别把希望放在第三方加速包上。' },
    { t: '油车还是电车', q: '买车选油车还是电车', a: '先看用车场景，不用先看参数。\n- 有固定车位能装充电桩、市区通勤多，电车更省。\n- 经常跑长途、没有充电条件，油车或混动更省心。\n- 北方冬天要注意续航打折。\n把保险、保养、折旧一起算，别只比电价和油价。' },
    { t: '搬家怎么打包', q: '搬家怎么打包不容易碎', a: '分三类打包：衣物、日用品、易碎品。\n- 易碎品用气泡膜，箱子里留空隙。\n- 每个箱子外面写房间和物品清单。\n- 证件、充电器、洗漱用品单独一个箱，最后装车。\n重物放小箱，书别装太满。' },
    { t: '周末电影推荐', q: '周末想在家看两部电影，有推荐吗', a: '看你想要什么情绪。\n- 想放松：选节奏轻的喜剧或动画。\n- 想投入：选悬疑或剧情片，最好一次看完。\n- 想陪家人：选口碑稳定的家庭片。\n别一次排太多，两部刚好，中间留点休息时间。' },
    { t: '简历怎么改', q: '简历投出去没什么回应，怎么改', a: '先让简历和岗位对上。\n- 项目写清楚你负责什么、怎么做的、结果如何。\n- 技术栈放在显眼位置，别藏在段落里。\n- 一页能放下就一页，删掉无关经历。\n- 量化结果，但别编数字。\n投之前对着 JD 改关键词，比海投有效。' },
    { t: 'Spring Bean 生命周期', q: 'Spring Bean 的生命周期是怎样的？', a: '先说结论：单例 Bean 的生命周期由容器完整托管，核心可以记成「实例化 → 属性填充 → 初始化 → 使用 → 销毁」。\n### 关键阶段\n- 实例化：反射调用构造器创建对象。\n- 属性填充：注入依赖，处理循环依赖时可能提前暴露三级缓存。\n- 初始化：执行 `Aware` 回调、`BeanPostProcessor#before`、`afterPropertiesSet`、自定义 `init-method`。\n- 销毁：容器关闭时执行 `DisposableBean` 和 `destroy-method`。\n### 容易忽略的点\n`BeanPostProcessor` 在初始化前后各执行一次，AOP 代理通常就在 `postProcessAfterInitialization` 阶段生成。' },
    { t: 'MySQL 索引失效场景', q: 'MySQL 索引在哪些情况下会失效？', a: '索引失效不是「索引没用」，而是优化器判断走索引成本更高，或者 SQL 写法让索引无法被有效利用。\n### 常见场景\n- 在索引列上做函数或运算，例如 `where date(create_time) = 2026-01-01`。\n- 隐式类型转换，字符串列用数字比较。\n- 前导模糊匹配 `like %abc`。\n- 联合索引不满足最左前缀。\n- `or` 连接的两列没有都建索引。\n排查时优先看 `explain` 的 `type`、`key`、`rows` 和 `Extra`，不要只凭感觉。' },
    { t: 'Redis 缓存穿透与雪崩', q: '缓存穿透、击穿和雪崩分别怎么处理？', a: '这三个问题经常一起问，但成因不同。\n### 缓存穿透\n请求的数据在缓存和数据库都不存在，压力直接打到数据库。常用方案是缓存空值、布隆过滤器、参数校验。\n### 缓存击穿\n单个热点 key 过期瞬间被大量并发访问，可以用互斥锁或逻辑过期。\n### 缓存雪崩\n大量 key 在同一时间过期，或者 Redis 整体不可用。解决思路是过期时间加随机值、热点数据永不过期、集群高可用和降级限流。' },
    { t: 'JVM 内存区域划分', q: 'JVM 运行时数据区是怎么划分的？', a: '以 HotSpot 为例，运行时数据区可以分为线程私有和线程共享两类。\n### 线程私有\n- 程序计数器：记录当前字节码执行位置。\n- 虚拟机栈：方法调用对应的栈帧。\n- 本地方法栈：服务 native 方法。\n### 线程共享\n- 堆：对象实例的主要存放区域，也是 GC 的主战场。\n- 方法区：JDK 8 之后由元空间实现，存放类元信息、常量、静态变量等。\n另外还有直接内存，不属于运行时数据区，但 NIO 会用到。' },
    { t: 'ThreadLocal 内存泄漏', q: 'ThreadLocal 为什么会有内存泄漏风险？', a: '`ThreadLocal` 本身不会泄漏，问题出在 `ThreadLocalMap` 的 Entry 对 key 是弱引用、对 value 是强引用。\n当 ThreadLocal 对象被回收后，key 变成 null，但 value 仍被线程强引用。线程池里的线程长期存活，这些 value 就堆积起来。\n### 正确做法\n- 使用完在 `finally` 里调用 `remove()`。\n- 不要用静态 ThreadLocal 存大对象。\n- 线程池场景尤其要注意清理。' },
    { t: 'Kafka 消息重复消费', q: 'Kafka 为什么会重复消费，怎么解决？', a: 'Kafka 只保证分区内有序，默认语义是 at least once，所以重复消费无法完全避免，消费端必须做幂等。\n### 常见原因\n- 消费者处理完消息但 offset 未提交就重启。\n- rebalance 导致分区重新分配。\n- 网络超时后重试。\n### 处理方式\n用业务唯一键做去重表，或者让操作本身幂等，例如 `update ... where status = 0`。不要只依赖 offset。' },
    { t: 'HashMap 扩容机制', q: 'HashMap 的扩容过程是怎样的？', a: 'HashMap 默认容量 16，负载因子 0.75，元素数量超过阈值就扩容为原来的 2 倍。\nJDK 8 扩容时不再重新计算 hash，而是利用容量是 2 的幂这个特点，把节点分成低位链和高位链：`(e.hash & oldCap) == 0` 留在原位置，否则移动到「原位置 + oldCap」。\n这样既避免了 JDK 7 头插法形成的循环链，也减少了重新哈希的开销。' },
    { t: '线程池参数怎么配', q: '线程池的核心参数应该怎么设置？', a: '参数没有万能公式，要从任务类型和下游容量倒推。\n### 核心参数\n- `corePoolSize` / `maximumPoolSize`：常驻线程和最大线程。\n- `workQueue`：排队策略，`LinkedBlockingQueue` 容易把最大线程数架空。\n- `keepAliveTime`：非核心线程空闲回收时间。\n- 拒绝策略：决定了过载时是丢弃、抛异常还是由调用线程执行。\nCPU 密集型可以接近核数，IO 密集型可以适当放大，但一定要压测，并给队列和线程数设上限。' },
    { t: 'Docker 镜像分层原理', q: 'Docker 镜像为什么要分层？', a: '镜像由一层层只读文件系统叠加而成，每条 `RUN`、`COPY`、`ADD` 都会产生新层。\n容器启动时在最上面加一个可写层，写时复制，所以容器删除后数据也会丢失。\n### 优化建议\n- 把变化少的指令放前面，充分利用构建缓存。\n- 合并 `RUN` 减少层数。\n- 用多阶段构建减小最终镜像体积。' },
    { t: 'HTTPS 到底解决了什么', q: 'HTTPS 到底解决了什么问题？', a: 'HTTP 是明文传输，HTTPS 在 HTTP 和 TCP 之间加了 TLS。\nTLS 主要解决三件事：加密、身份认证、完整性校验。\n握手阶段通过非对称加密协商出对称密钥，后续数据传输用对称加密，兼顾安全和性能。\nHTTPS 并不是绝对安全，它依赖证书体系和客户端信任链。' },
    { t: '线上 CPU 飙高怎么查', q: 'Linux 上 CPU 飙高怎么定位？', a: '排查顺序是「定位进程 → 定位线程 → 定位代码」。\n- `top` 找到高 CPU 进程。\n- `top -Hp` 找到高 CPU 线程。\n- 把线程 id 转成十六进制，用 `jstack` 找对应栈。\n如果是 Java 应用，还要结合 GC 日志判断是不是频繁 Full GC。\n不要一上来就重启，先留现场。' }
  ];

  var TITLES = [LEARNING].concat(CHATS.map(function (c) { return c.t; }));

  var visible = document.querySelector('.ds-virtual-list-visible-items');
  var items = document.querySelector('.ds-virtual-list-items');
  var scroller = document.querySelector('.ds-virtual-list');
  var userTpl = document.querySelector('[data-virtual-list-item-key="1"]').cloneNode(true);
  var aiTpl = document.querySelector('[data-virtual-list-item-key="2"]').cloneNode(true);
  var codeTpl = aiTpl.querySelector('.md-code-block');
  var input = document.querySelector('textarea._27c9245');
  var inputMirror = document.querySelector('.b13855df');
  var sendBtn = document.querySelector('._52c986b');
  var attachBtn = document.querySelector('.f02f0e25');
  var attachInput = attachBtn ? attachBtn.querySelector('input[type="file"]') : null;
  if (attachInput) {
    attachInput.style.display = 'none';
    attachInput.addEventListener('change', onFilesPicked);
  }
  var sider = document.querySelector('.dc04ec1d');
  var collapseBtn = document.querySelector('._7d1f5e2');
  var shareBtn = document.querySelector('._57370c5');
  var titleNodes = document.querySelectorAll('.d00ed9c9, .e37a04e4');
  var state = { view: 'learning', phase: 'idle', qIndex: 2 };
  var SELFTEST = location.search.indexOf('selftest=1') !== -1;
  var chatApi = window.DisguiseChat;
  var chat = {
    summaries: [],
    activeId: null,
    session: null,
    cache: {},
    streaming: {},
    pendingQuote: null,
    pendingFiles: [],
    uploading: 0,
    learningAt: 0,
    menuEl: null,
    removed: {}
  };
  var LEARNING_KEY = 'disguise-learning-updated';
  var DISGUISE_PATH = (function () {
    var i = location.pathname.indexOf('/disguise');
    return i === -1 ? '/disguise' : location.pathname.slice(i).replace(/\/+$/, '') || '/disguise';
  })();
  var review = {
    ready: false,
    loading: false,
    pending: null,
    cards: [],
    card: null,
    emptyNotified: false,
    clientId: 'disguise-' + Math.random().toString(36).slice(2, 12)
  };

  // 站点可能部署在子路径（如 /dev-learn/disguise/），接口要跟着前缀走
  var BASE = (function () {
    var i = location.pathname.indexOf('/disguise');
    return i === -1 ? '/' : location.pathname.slice(0, i + 1);
  })();

  function apiUrl(url) {
    return BASE + url.replace(/^\//, '');
  }

  // 未登录时不展示任何本地假数据：直接去登录页，并把伪装学习页地址带回去
  var redirectingToLogin = false;

  function redirectToLogin() {
    if (redirectingToLogin) return;
    redirectingToLogin = true;
    var back = location.pathname + location.search + location.hash;
    location.replace(BASE + 'admin/login?redirect=' + encodeURIComponent(back));
  }

  // 失败时带上 status 与后端错误码，评分 409（卡片排队过期）需要单独处理
  function apiRequest(url, options) {
    return fetch(apiUrl(url), options).then(function (r) {
      if (r.ok) {
        if (r.status === 204) return null;
        var type = r.headers.get('content-type') || '';
        return type.indexOf('json') === -1 ? null : r.json();
      }
      if (r.status === 401) redirectToLogin();
      return r.json().catch(function () { return {}; }).then(function (data) {
        var info = (data && data.error) || {};
        var err = new Error(info.message || 'http ' + r.status);
        err.status = r.status;
        err.code = info.code || '';
        throw err;
      });
    });
  }

  function apiGet(url) {
    return apiRequest(url, { credentials: 'same-origin' });
  }

  function apiPost(url, body) {
    return apiRequest(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  function apiSend(method, url, body) {
    var options = { method: method, credentials: 'same-origin' };
    if (body !== undefined) {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(body);
    }
    return apiRequest(url, options);
  }

  if (chatApi) chatApi.onUnauthorized(redirectToLogin);

  // 页面打开后登录态仍可能过期；交互前先确认登录态，避免继续用缓存或本地假题
  function ensureAuth() {
    return apiGet('/api/admin/auth/me').then(function (data) {
      if (data && data.authenticated) return true;
      redirectToLogin();
      return false;
    });
  }

  function loadQueue() {
    if (review.loading) return review.pending;
    review.loading = true;
    review.pending = apiGet('/api/review/queue?limit=5').then(function (data) {
      review.cards = data.cards || [];
      review.card = review.cards[0] || null;
      review.ready = true;
    }).catch(function () {
      review.ready = false;
    }).then(function () {
      review.loading = false;
    });
    return review.pending;
  }

  // 服务端只给卡片 30 分钟排队时间，超时评分会返回 409。
  // 重新取一次队列即可那张卡续期；找到就返回，没找到说明已被别处处理或已过期。
  function reloadCard(cardId) {
    return apiGet('/api/review/queue?limit=20').then(function (data) {
      review.ready = true;
      review.cards = data.cards || [];
      var found = null;
      review.cards.forEach(function (item) {
        if (item.cardId === cardId) found = item;
      });
      if (found) review.card = found;
      return found;
    }).catch(function () {
      return null;
    });
  }

  function cardTitle(card) {
    if (!card) return '';
    return card.question ? card.question.title : card.qid;
  }

  function notice(text) {
    append(aiNode('<p class="ds-markdown-paragraph">' + esc(text) + '</p>', false));
  }

  function notifyEmpty() {
    if (!review.ready || review.emptyNotified) return;
    review.emptyNotified = true;
    notice('今天的复习已经全部完成了，明天再来吧。');
  }

  var DEMO = [
    { me: true, text: 'windows怎么安装opencode tui' },
    { me: false, text: '在 Windows 上安装 OpenCode 的 TUI（终端界面）主要有以下几种方式。其中，**官方最推荐使用 WSL（Windows Subsystem for Linux）**，因为它能提供最佳的性能和完整的功能兼容性。\n### 方式一：通过 WSL 安装（官方推荐）\n这是在 Windows 上获得最完整、最稳定体验的方式。\n1. **安装 WSL**：如果尚未安装，请以管理员身份打开 PowerShell，运行 `wsl --install`，然后根据提示重启电脑。\n2. **进入 WSL 终端**：在开始菜单中打开安装好的 Linux 发行版（如 Ubuntu），或直接在终端输入 `wsl` 进入。\n3. **运行安装脚本**：在 WSL 终端中执行官方的一键安装脚本：\n```bash\ncurl -fsSL https://opencode.ai/install | bash\n```\n### 方式二：通过 npm 安装\n此方式需要你的 Windows 系统已安装 Node.js。\n```bash\nnpm install -g opencode-ai@latest\n```\n同样，安装后通过 `opencode` 命令启动。\n### 需要注意\n- **Bun 安装方式暂不完善**：官方文档指出，在 Windows 上通过 Bun 安装 OpenCode 的支持目前仍在开发中，因此暂时不推荐使用该方法。\n- **桌面版是另一种选择**：OpenCode 也提供了独立的桌面应用程序（.exe 安装包），其功能与 TUI 版完全一致。如果你更习惯图形化操作而非命令行，可以直接从官方 Releases 页面下载安装桌面版。\n安装完成后，首次运行 `opencode` 进入 TUI，通常需要输入 `/connect` 命令来连接 AI 模型提供商并配置你的 API 密钥。' },
    { me: true, text: '行，我先把 WSL 装上试试' },
    { me: false, text: '好，装完在 WSL 里运行 `opencode` 就行。需要继续看后面的配置，点输入框左边的附件，我按顺序往下讲。' }
  ];

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function inline(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  // 复制到剪贴板：非安全上下文（http + 局域网 IP）没有 navigator.clipboard，退回 execCommand。
  function copyText(text, done) {
    function finish(ok) { if (done) done(ok); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { finish(true); }, function () { finish(legacyCopy(text)); });
      return;
    }
    finish(legacyCopy(text));
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  function codeBlock(text, lang) {
    if (!codeTpl) return '<pre><code>' + esc(text) + '</code></pre>';
    var node = codeTpl.cloneNode(true);
    var pre = node.querySelector('pre');
    if (pre) pre.innerHTML = text.split('\n').map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('\n');
    var label = node.querySelector('.d813de27');
    if (label) label.textContent = lang || 'text';
    // 模板里的复制按钮是 DeepSeek 自己的 div.ds-button，没有点击逻辑，补上标记交给事件委托
    var copyLabel = node.querySelector('.code-info-button-text');
    var copyBtn = copyLabel && copyLabel.closest ? copyLabel.closest('.ds-button') : null;
    if (copyBtn) copyBtn.setAttribute('data-code-copy', '');
    return node.outerHTML;
  }

  function md(src) {
    var lines = String(src).split('\n'), out = [], para = [], list = null, code = null;
    function flushPara() {
      if (para.length) { out.push('<p class="ds-markdown-paragraph">' + inline(para.join(' ')) + '</p>'); para = []; }
    }
    function flushList() {
      if (list) { out.push('<' + list.tag + '>' + list.items.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</' + list.tag + '>'); list = null; }
    }
    function pushItem(tag, text) {
      flushPara();
      if (!list || list.tag !== tag) { flushList(); list = { tag: tag, items: [] }; }
      list.items.push(text);
    }
    lines.forEach(function (line) {
      if (code) {
        if (/^```/.test(line)) { out.push(codeBlock(code.lines.join('\n'), code.lang)); code = null; }
        else code.lines.push(line);
        return;
      }
      if (/^```/.test(line)) { flushPara(); flushList(); code = { lang: line.replace(/^```/, '').trim(), lines: [] }; return; }
      if (/^###\s+/.test(line)) { flushPara(); flushList(); out.push('<h3>' + inline(line.replace(/^###\s+/, '')) + '</h3>'); return; }
      if (/^-\s+/.test(line)) { pushItem('ul', line.replace(/^-\s+/, '')); return; }
      if (/^\d+\.\s+/.test(line)) { pushItem('ol', line.replace(/^\d+\.\s+/, '')); return; }
      if (!line.trim()) { flushPara(); flushList(); return; }
      flushList(); para.push(line);
    });
    flushPara(); flushList();
    if (code) out.push(codeBlock(code.lines.join('\n'), code.lang));
    return out.join('');
  }

  function tagTips(root, labels) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.ds-button'), function (b, i) {
      if (labels[i]) b.setAttribute('data-tip', labels[i]);
    });
  }

  function userNode(text) {
    var node = userTpl.cloneNode(true);
    node.removeAttribute('data-virtual-list-item-key');
    node.classList.add('disguise-user-msg');
    node.setAttribute('data-nav-title', text);
    node.querySelector('.ds-collapsible-text span').textContent = text;
    var actions = node.querySelector('._11d6b3a');
    if (actions) {
      tagTips(actions, ['复制', '编辑']);
      var buttons = actions.querySelectorAll('.ds-button');
      if (buttons[0]) {
        buttons[0].style.cursor = 'pointer';
        buttons[0].addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          copyText(text);
        });
      }
      if (buttons[1]) buttons[1].style.cursor = 'pointer';
    }
    return node;
  }

  function disclaimerNode() {
    var p = document.createElement('p');
    p.className = 'disguise-disclaimer';
    p.textContent = '本回答由 AI 生成，内容仅供参考，请仔细甄别';
    return p;
  }

  // ---- 搜索结果侧栏 ----
  // 每题笔记伪装成一条网页搜索结果：入口是官方引用胶囊（N 个网页），
  // 桌面端作为主列兄弟节点把聊天区挤窄，窄屏与移动端变成底部弹层。
  var SITES = [
    { name: 'CSDN', color: '#fc5531' },
    { name: '博客园', color: '#2b6698' },
    { name: '知乎', color: '#1772f6' },
    { name: '掘金', color: '#1e80ff' },
    { name: 'InfoQ', color: '#0b64c4' },
    { name: '开源中国', color: '#11a75c' },
    { name: '简书', color: '#ea6f5a' },
    { name: 'SegmentFault', color: '#009a61' },
    { name: 'DBAplus', color: '#2f6fdb' },
    { name: '阿里云', color: '#ff6a00' }
  ];
  var CLOSE_ICON =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M14.1871 13.1265L13.1265 14.1872L1.81275 2.87347L2.87341 1.81281L14.1871 13.1265Z" fill="currentColor"/>' +
    '<path d="M13.1265 1.81282L14.1871 2.87348L2.8734 14.1872L1.81274 13.1265L13.1265 1.81282Z" fill="currentColor"/>' +
    '</svg>';
  var CHEVRON_ICON =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M3.5 6L8 10.5L12.5 6" stroke="currentColor" stroke-width="1.4" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var searchMask = document.createElement('div');
  searchMask.className = 'disguise-search-mask';
  var searchPanel = document.createElement('div');
  searchPanel.className = 'disguise-search _519be07 _233f913';
  searchPanel.style.display = 'none';
  searchPanel.setAttribute('aria-hidden', 'true');
  searchPanel.innerHTML =
    '<div class="_26c5bc2 disguise-search-inner">' +
    '<div class="_2c74d7a">' +
    '<div class="_560dc64"></div>' +
    '<div role="heading">搜索结果</div>' +
    '<div class="f59a0d3b"></div>' +
    '<div role="button" tabindex="0" aria-label="关闭搜索结果" ' +
    'class="ds-button ds-button--iconLabelTertiary ds-button--icon ds-button--capsule ds-button--m ' +
    'ds-button--icon-relative-m _5d271a3 disguise-search-close">' +
    '<div class="ds-button__background"></div>' +
    '<div class="ds-button__icon ds-button__icon--last-child">' + CLOSE_ICON + '</div>' +
    '</div></div>' +
    '<div class="disguise-search-body"><div class="_223dd7b"></div></div>' +
    '</div>';
  (document.querySelector('.c3ecdb44') || document.body).appendChild(searchPanel);
  document.body.appendChild(searchMask);

  var searchOpen = false;
  var searchOwner = null;
  var searchTimer = 0;

  function siteAt(index) {
    return SITES[Math.abs(index) % SITES.length];
  }

  function siteIcon(site, className) {
    var icon = document.createElement('div');
    icon.className = className + ' site_logo_back disguise-site-icon';
    icon.style.background = site.color;
    var letter = document.createElement('span');
    letter.textContent = site.name.charAt(0);
    icon.appendChild(letter);
    return icon;
  }

  function fakeDate(index) {
    var y = 2023 + (index % 4);
    var m = ((index * 7 + 3) % 12) + 1;
    var d = ((index * 13 + 5) % 27) + 1;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return y + '/' + pad(m) + '/' + pad(d);
  }

  function resultTitle(card, total, index) {
    var base = (card && card.question && card.question.title) || '面试题整理';
    if (total <= 1) return base + ' - 面试题解析';
    return base + '（' + (index + 1) + '） - 面试题解析';
  }

  function plainText(html) {
    var tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return (tmp.textContent || '').replace(/\s+/g, ' ').trim();
  }

  // 笔记默认收起：只留标题与一行摘要，点标题展开详情；同时只展开一条，点别的会收起上一条
  function renderSearch(notes, card) {
    var list = searchPanel.querySelector('._223dd7b');
    list.innerHTML = '';
    notes.forEach(function (note, i) {
      var site = siteAt(i * 5 + notes.length);
      var item = document.createElement('div');
      item.className = 'c64652fe disguise-search-item';
      var box = document.createElement('div');
      box.className = 'c2da4a0a _3583d04';
      var meta = document.createElement('div');
      meta.className = '_1fd914b';
      meta.appendChild(siteIcon(site, 'fc7d1f08'));
      var name = document.createElement('span');
      name.className = '_9efb180';
      name.textContent = site.name;
      meta.appendChild(name);
      var sep = document.createElement('div');
      sep.className = '_4b30747';
      meta.appendChild(sep);
      var date = document.createElement('span');
      date.className = 'd79666ac';
      date.textContent = fakeDate(i);
      meta.appendChild(date);
      var cite = document.createElement('span');
      cite.className = 'ds-markdown-cite _230d79f';
      cite.textContent = String(i + 1);
      meta.appendChild(cite);

      var title = document.createElement('div');
      title.className = '_8d3001c search-view-card__title';
      title.textContent = resultTitle(card, notes.length, i);

      var head = document.createElement('div');
      head.className = 'disguise-search-head';
      head.setAttribute('role', 'button');
      head.setAttribute('tabindex', '0');
      head.setAttribute('aria-expanded', 'false');
      head.setAttribute('aria-label', '展开：' + title.textContent);
      var titleRow = document.createElement('div');
      titleRow.className = 'disguise-search-title-row';
      var chevron = document.createElement('span');
      chevron.className = 'disguise-search-chevron';
      chevron.setAttribute('aria-hidden', 'true');
      chevron.innerHTML = CHEVRON_ICON;
      titleRow.appendChild(title);
      titleRow.appendChild(chevron);

      var previewText =
        note.kind === 'markdown'
          ? plainText(note.html)
          : '内容整理自 PDF 原文截图，包含完整题目、答案要点与示例。';
      var preview = document.createElement('div');
      preview.className = 'disguise-search-preview';
      preview.textContent = previewText || '点击展开查看完整内容';

      head.appendChild(meta);
      head.appendChild(titleRow);
      head.appendChild(preview);
      box.appendChild(head);

      var detail = document.createElement('div');
      detail.className = 'disguise-search-detail';
      if (note.kind === 'markdown') {
        var body = document.createElement('div');
        body.className =
          'd153a905 search-view-card__snippet disguise-search-md ds-assistant-message-main-content';
        body.innerHTML = note.html || '';
        detail.appendChild(body);
      } else {
        (note.files || []).forEach(function (file) {
          var shot = document.createElement('img');
          shot.className = 'disguise-search-shot';
          shot.loading = 'lazy';
          shot.src = file.file;
          shot.alt = '原文截图';
          if (file.width) shot.width = file.width;
          if (file.height) shot.height = file.height;
          detail.appendChild(shot);
        });
      }
      box.appendChild(detail);

      function setOpen(open) {
        item.classList.toggle('is-expanded', open);
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
        head.setAttribute('aria-label', (open ? '收起：' : '展开：') + title.textContent);
      }
      function toggle() {
        var open = !item.classList.contains('is-expanded');
        Array.prototype.forEach.call(
          list.querySelectorAll('.disguise-search-item.is-expanded'),
          function (other) {
            other.classList.remove('is-expanded');
            var otherHead = other.querySelector('.disguise-search-head');
            if (!otherHead) return;
            otherHead.setAttribute('aria-expanded', 'false');
            var otherTitle = otherHead.querySelector('.search-view-card__title');
            if (otherTitle) otherHead.setAttribute('aria-label', '展开：' + otherTitle.textContent);
          }
        );
        setOpen(open);
      }
      head.addEventListener('click', toggle);
      head.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        toggle();
      });

      item.appendChild(box);
      list.appendChild(item);
    });
    list.scrollTop = 0;
  }

  // 真实对话的网页来源：条目结构对齐官方「搜索结果」卡片（站点、日期、编号、标题、摘要）
  function renderSourceCards(sources) {
    var list = searchPanel.querySelector('._223dd7b');
    list.innerHTML = '';
    sources.forEach(function (source) {
      var item = document.createElement('a');
      item.className = 'disguise-source';
      item.href = source.url;
      item.target = '_blank';
      item.rel = 'noreferrer';
      var meta = document.createElement('div');
      meta.className = 'disguise-source-meta';
      meta.appendChild(siteLogoNode(source, 'disguise-source-logo'));
      if (source.siteName) {
        var site = document.createElement('span');
        site.className = 'disguise-source-site';
        site.textContent = source.siteName;
        meta.appendChild(site);
      }
      var date = dateText(source.publishedAt);
      if (date) {
        if (source.siteName) {
          var sep = document.createElement('span');
          sep.className = 'disguise-source-sep';
          meta.appendChild(sep);
        }
        var published = document.createElement('span');
        published.className = 'disguise-source-date';
        published.textContent = date;
        meta.appendChild(published);
      }
      var index = document.createElement('span');
      index.className = 'disguise-source-index';
      index.textContent = String(source.index);
      meta.appendChild(index);
      var title = document.createElement('div');
      title.className = 'disguise-source-title';
      title.textContent = source.title;
      item.appendChild(meta);
      item.appendChild(title);
      if (source.snippet) {
        var snippet = document.createElement('div');
        snippet.className = 'disguise-source-snippet';
        snippet.textContent = source.snippet;
        item.appendChild(snippet);
      }
      list.appendChild(item);
    });
    list.scrollTop = 0;
  }

  function openSources(sources, owner) {
    if (!sources || !sources.length) return;
    openSearchPanel(function () { renderSourceCards(sources); }, owner);
  }

  function openSearchPanel(render, owner) {
    render();
    searchOwner = owner || null;
    if (searchOpen) return;
    searchOpen = true;
    // 侧栏打开后聊天列被挤窄，右侧快速跳转会压到侧栏上，先收起
    document.body.classList.add('disguise-search-open');
    searchPanel.style.display = 'flex';
    searchPanel.setAttribute('aria-hidden', 'false');
    searchMask.classList.add('is-open');
    window.clearTimeout(searchTimer);
    void searchPanel.offsetWidth;
    searchPanel.classList.add('_4771b62');
    searchTimer = window.setTimeout(function () {
      searchPanel.classList.remove('_4771b62');
      searchPanel.classList.add('_27fc06b');
    }, 210);
  }

  function openSearch(notes, card, owner) {
    openSearchPanel(function () { renderSearch(notes, card); }, owner);
  }

  function closeSearch() {
    if (!searchOpen) return;
    searchOpen = false;
    searchOwner = null;
    document.body.classList.remove('disguise-search-open');
    searchMask.classList.remove('is-open');
    searchPanel.setAttribute('aria-hidden', 'true');
    searchPanel.classList.remove('_4771b62');
    searchPanel.classList.remove('_27fc06b');
    searchPanel.classList.add('_6c15980');
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(function () {
      if (searchOpen) return;
      searchPanel.style.display = 'none';
      searchPanel.classList.remove('_6c15980');
    }, 220);
  }

  function appendSources(node, notes, card) {
    if (!notes || !notes.length) return;
    var content = node.querySelector('.ds-assistant-message-main-content');
    if (!content) return;
    var entry = document.createElement('div');
    entry.className = 'f93f59e4 disguise-sources';
    entry.setAttribute('role', 'button');
    entry.setAttribute('tabindex', '0');
    entry.setAttribute('aria-label', notes.length + ' 个网页');
    var logos = document.createElement('div');
    logos.className = '_287b564';
    var shown = Math.min(4, notes.length);
    for (var i = 0; i < shown; i++) {
      logos.appendChild(siteIcon(siteAt(i * 3 + notes.length), '_8e95474'));
    }
    var label = document.createElement('span');
    label.className = '_669a677';
    label.textContent = notes.length + ' 个网页';
    entry.appendChild(logos);
    entry.appendChild(label);
    function toggle(e) {
      e.preventDefault();
      e.stopPropagation();
      if (searchOpen && searchOwner === entry) closeSearch();
      else openSearch(notes, card, entry);
    }
    entry.addEventListener('click', toggle);
    entry.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') toggle(e);
    });
    content.appendChild(entry);
  }

  searchPanel.querySelector('.disguise-search-close').addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    closeSearch();
  });
  searchMask.addEventListener('click', function () {
    closeSearch();
  });

  // 桌面端点笔记截图放大查看；移动端保留系统手势缩放，不额外拦截
  var zoom = document.createElement('div');
  zoom.className = 'disguise-zoom';
  zoom.setAttribute('role', 'dialog');
  zoom.setAttribute('aria-modal', 'true');
  zoom.setAttribute('aria-hidden', 'true');
  zoom.innerHTML =
    '<img class="disguise-zoom-img" alt="">' +
    '<div role="button" tabindex="0" aria-label="关闭大图" class="disguise-zoom-close">' + CLOSE_ICON + '</div>';
  document.body.appendChild(zoom);

  function openZoom(src, alt) {
    if (!src) return;
    var img = zoom.querySelector('.disguise-zoom-img');
    img.src = src;
    img.alt = alt || '笔记截图';
    zoom.classList.add('is-open');
    zoom.setAttribute('aria-hidden', 'false');
  }

  function closeZoom() {
    if (!zoom.classList.contains('is-open')) return false;
    zoom.classList.remove('is-open');
    zoom.setAttribute('aria-hidden', 'true');
    return true;
  }

  zoom.addEventListener('click', closeZoom);
  searchPanel.addEventListener('click', function (e) {
    var shot = e.target && e.target.closest ? e.target.closest('.disguise-search-shot') : null;
    if (!shot) return;
    if (!window.matchMedia('(min-width:1024px)').matches) return;
    openZoom(shot.currentSrc || shot.src, shot.alt);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (closeZoom()) return;
    closeSearch();
  });

  function aiNode(html, rate, labels, card, streaming, notes) {
    var node = aiTpl.cloneNode(true);
    node.removeAttribute('data-virtual-list-item-key');
    var root = node.querySelector('._74c0879');
    var content = node.querySelector('.ds-assistant-message-main-content');
    var bar = node.querySelector('._0a3d93b');
    Array.prototype.slice.call(root.children).forEach(function (child) {
      if (child !== content && child !== bar) child.remove();
    });
    var sources = node.querySelector('.f93f59e4');
    if (sources) sources.remove();
    content.innerHTML = html;
    // 流式输出时免责声明与底部操作栏等整段说完再出现
    if (!streaming) {
      content.appendChild(disclaimerNode());
      appendSources(node, notes, card);
    }
    if (!bar) return node;
    bar.style.display = streaming ? 'none' : 'flex';
    var group = bar.querySelector('._965abe9');
    if (group) group.style.opacity = '1';
    if (!rate) {
      tagTips(bar, ['复制', '重新生成', '点赞', '点踩', '朗读', '分享']);
      return node;
    }
    bar.setAttribute('data-rated', '0');
    var buttons = bar.querySelectorAll('.ds-button');
    // 评分只绑定前四个按钮；第五个改成撤销，最后一个可跳到题目编辑页
    var rateTips = ['忘记', '模糊', '记得', '简单'];
    [].slice.call(buttons, 0, 4).forEach(function (b, i) {
      var tip = rateTips[i] + (labels && labels[i] ? ' · 下次 ' + labels[i] : '');
      b.setAttribute('data-rate', String(i + 1));
      b.setAttribute('data-tip', tip);
      b.setAttribute('aria-label', tip);
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        selectRate(node, i);
      });
    });
    if (buttons[4]) {
      // 图标沿用原来的「朗读」，悬停提示改成「撤销」，点击实际是撤销评分
      buttons[4].setAttribute('data-tip', '撤销');
      buttons[4].setAttribute('aria-label', '撤销');
      buttons[4].style.cursor = 'pointer';
      buttons[4].addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        undoRate(node);
      });
    }
    if (buttons[5] && card && card.qid) {
      var editTip = '编辑这道题（新标签页打开）';
      buttons[5].setAttribute('data-tip', editTip);
      buttons[5].setAttribute('aria-label', editTip);
      buttons[5].style.cursor = 'pointer';
      buttons[5].addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        window.open(editUrl(card.qid), '_blank', 'noopener');
      });
    }
    return node;
  }

  function finishStream(node, notes, card) {
    var content = node.querySelector('.ds-assistant-message-main-content');
    if (content && !content.querySelector('.disguise-disclaimer')) content.appendChild(disclaimerNode());
    appendSources(node, notes, card);
    var bar = node.querySelector('._0a3d93b');
    if (bar) bar.style.display = 'flex';
  }

  // QID 形如 <topicId>/<题号>，题库后台按 /admin/study?tab=bank&topic=&qid= 直接打开编辑器
  function editUrl(qid) {
    var parts = String(qid).split('/');
    var topicId = parts.shift() || '';
    return BASE + 'admin/study?tab=bank&topic=' + encodeURIComponent(topicId) +
      '&qid=' + encodeURIComponent(parts.join('/'));
  }

  function selectRate(node, index) {
    var bar = node.querySelector('._0a3d93b');
    if (!bar) return;
    if (bar.getAttribute('data-rated') === '1') return;
    var buttons = bar.querySelectorAll('.ds-button');
    var card = review.ready ? review.card : null;
    // 撤销后重新评分时，当前卡必须还是这条回答对应的那张卡，
    // 否则评分会被写到别的题上：直接拒绝。
    var barCard = Number(bar.getAttribute('data-card-id') || 0);
    if (barCard && (!card || card.cardId !== barCard)) {
      resetRateBar(bar);
      notice('这张卡已经重新排队，请点输入框左边的附件重新抽题。');
      return;
    }
    // 撤销后 phase 已回到 idle，但队列里仍是同一张卡时允许直接重评
    if (state.phase !== 'answered' && !(barCard && card && card.cardId === barCard)) return;
    Array.prototype.forEach.call(buttons, function (b, i) {
      b.classList.toggle('is-rated', i === index);
    });
    if (!card) {
      // 只有自测模式会走到本地题；正常页面没有卡片时不能假装评分成功
      if (!SELFTEST) {
        resetRateBar(bar);
        notice('这张卡已经失效，请点输入框左边的附件重新抽题。');
        return;
      }
      bar.setAttribute('data-rated', '1');
      bar.setAttribute('data-rating', 'local');
      state.phase = 'idle';
      state.qIndex = (state.qIndex + 1) % QS.length;
      syncSend();
      return;
    }
    bar.setAttribute('data-rated', '1');
    bar.setAttribute('data-rating', 'pending');
    submitRating(bar, card, index + 1);
  }

  function resetRateBar(bar) {
    bar.setAttribute('data-rated', '0');
    bar.removeAttribute('data-rating');
    bar.removeAttribute('data-undo-token');
    bar.removeAttribute('data-undoing');
    Array.prototype.forEach.call(bar.querySelectorAll('.ds-button'), function (b) {
      b.classList.remove('is-rated');
    });
  }

  // 撤销只对「服务端已确认」的最近一次评分生效：
  // 没评分、评分请求还在路上、或者已经抽了下一题，点击一律不做任何事，避免重复写学习记录。
  function undoRate(node) {
    var bar = node.querySelector('._0a3d93b');
    if (!bar) return;
    if (bar.getAttribute('data-undoing') === '1') return;
    // 本地示例题（接口不可用时）没有写任何数据，撤销只复位选中状态
    if (bar.getAttribute('data-rating') === 'local') {
      resetRateBar(bar);
      return;
    }
    if (bar.getAttribute('data-rating') !== 'done') return;
    if (state.phase !== 'idle') return;
    var token = bar.getAttribute('data-undo-token');
    var cardId = Number(bar.getAttribute('data-card-id') || 0);
    if (!token) return;
    bar.setAttribute('data-undoing', '1');
    apiPost('/api/review/undo', { token: token, clientId: review.clientId })
      .then(function () {
        // token 一次性，先失效再改界面，防止连点重复提交
        bar.removeAttribute('data-undo-token');
        bar.removeAttribute('data-undoing');
        resetRateBar(bar);
        review.emptyNotified = false;
        // 撤销后这张卡会被重新排期（可能立刻到期，也可能几分钟后），
        // 与复习页一致：重新取一次队列；队列里还有这张卡就继续用它，否则用第一张。
        return loadQueue().then(function () {
          var found = null;
          if (review.ready) {
            review.cards.forEach(function (item) {
              if (cardId && item.cardId === cardId) found = item;
            });
            review.card = found || review.cards[0] || null;
          } else {
            review.card = null;
          }
          // 撤销后当前卡可能还是同一张：此时允许直接重评，也允许继续抽新题
          state.phase = 'idle';
          bumpLearning();
          if (!review.card) notifyEmpty();
        });
      })
      .catch(function (err) {
        bar.removeAttribute('data-undoing');
        if (err && err.status === 409) {
          // 超过 10 分钟或已被后续评分覆盖：原评分仍然有效，保持选中，不再提供撤销
          bar.removeAttribute('data-undo-token');
          notice('这次评分已经不能撤销了，原评分保持不变。');
          return;
        }
        notice('撤销没有成功，请稍后再试。');
      });
  }

  function submitRating(bar, card, rating, retried) {
    apiPost('/api/review/answer', {
      cardId: card.cardId,
      rating: rating,
      clientId: review.clientId
    }).then(function (data) {
      bar.setAttribute('data-card-id', String(card.cardId));
      bar.setAttribute('data-rating', 'done');
      if (data.undoToken) bar.setAttribute('data-undo-token', data.undoToken);
      review.card = data.next || null;
      state.phase = 'idle';
      bumpLearning();
      syncSend();
      if (!review.card) notifyEmpty();
    }).catch(function (err) {
      // 卡片排队超时（409）时重新取卡续期并自动补一次提交，用户不需要重复点击
      if (err && err.status === 409 && !retried) {
        reloadCard(card.cardId).then(function (found) {
          if (found) {
            submitRating(bar, found, rating, true);
            return;
          }
          resetRateBar(bar);
          review.card = review.cards[0] || null;
          state.phase = 'idle';
          syncSend();
          if (review.card) notice('这张卡已过期，请重新点附件抽题。');
          else notifyEmpty();
        });
        return;
      }
      resetRateBar(bar);
      notice('抱歉，这次评分没有提交成功，请再点一次。');
    });
  }

  var nav = document.createElement('div');
  nav.className = 'disguise-nav';
  nav.style.display = 'none';
  nav.innerHTML = '<div class="disguise-nav-bg"></div>' +
    '<div class="disguise-nav-panel"><div class="disguise-nav-list"></div></div>';
  var navList = nav.querySelector('.disguise-nav-list');
  document.body.appendChild(nav);

  function navMessages() {
    return Array.prototype.slice.call(visible.querySelectorAll('.disguise-user-msg'));
  }

  function setNavActive(index) {
    Array.prototype.forEach.call(navList.children, function (item, i) {
      item.classList.toggle('is-active', i === index);
    });
    revealNavItem(index);
  }

  // 高亮项如果跑出列表可视区（新提问不断追加时），把列表滚到能看见它的位置
  function revealNavItem(index) {
    var item = navList.children[index];
    if (!item) return;
    var listRect = navList.getBoundingClientRect();
    var rect = item.getBoundingClientRect();
    if (rect.top < listRect.top) navList.scrollTop -= listRect.top - rect.top;
    else if (rect.bottom > listRect.bottom) navList.scrollTop += rect.bottom - listRect.bottom;
  }

  var navLockUntil = 0;

  function updateNavActive() {
    if (nav.style.display === 'none') return;
    if (Date.now() < navLockUntil) return;
    var msgs = navMessages();
    if (!msgs.length) return;
    // 以视口中线为判定线：滚动经过下一条提问时才切换高亮
    var line = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.5;
    var index = 0;
    msgs.forEach(function (msg, i) {
      if (msg.getBoundingClientRect().top <= line) index = i;
    });
    setNavActive(index);
  }

  // 和官方一致：右侧快速跳转只列用户提问，两条以上才出现
  function syncNav() {
    var msgs = navMessages();
    nav.style.display = msgs.length >= 2 ? 'flex' : 'none';
    navList.innerHTML = '';
    if (msgs.length < 2) return;
    msgs.forEach(function (msg, i) {
      var item = document.createElement('div');
      item.className = 'disguise-nav-item';
      item.setAttribute('role', 'button');
      item.setAttribute('aria-label', msg.getAttribute('data-nav-title') || '');
      var title = document.createElement('div');
      title.className = 'disguise-nav-title';
      title.textContent = msg.getAttribute('data-nav-title') || '';
      var dash = document.createElement('div');
      dash.className = 'disguise-nav-dash';
      dash.innerHTML = '<i></i>';
      item.appendChild(title);
      item.appendChild(dash);
      item.addEventListener('click', function () {
        // 点击后先锁住滚动判定，避免平滑滚动过程把高亮改回上一项
        navLockUntil = Date.now() + 1000;
        setNavActive(i);
        msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
      navList.appendChild(item);
    });
    if (Date.now() < navLockUntil) {
      setNavActive(msgs.length - 1);
    } else {
      updateNavActive();
    }
  }

  nav.addEventListener('mouseenter', function () { nav.classList.add('is-open'); });
  nav.addEventListener('mouseleave', function () { nav.classList.remove('is-open'); });

  var navTick = false;
  scroller.addEventListener('scroll', function () {
    if (navTick) return;
    navTick = true;
    requestAnimationFrame(function () {
      navTick = false;
      updateNavActive();
    });
  }, { passive: true });

  function append(node) {
    visible.appendChild(node);
    syncNav();
    requestAnimationFrame(function () {
      if (scroller) {
        scroller.scrollTop = scroller.scrollHeight;
        scroller.scrollLeft = 0;
      }
      updateNavActive();
    });
  }

  // ---- 流式输出 ----
  // 普通段落按时间逐字显示；代码块、图片、表格等整块直接出现，不做逐字动画。
  var streamSeq = 0;
  var stick = { on: true };
  var welcomeHero = null;
  var BOTTOM_GAP = 80;
  var lastTop = 0;
  if (scroller) {
    // 跟随规则：往上翻就停止跟随，滚回底部再继续；只按「滚动方向 + 离底距离」判断。
    // 不监听 wheel 方向，否则小幅上滑会被 scroll 事件立刻判回「在底部」而拉回原位；
    // 也不会因为指针停在代码块等内部滚动区域上而误停跟随。内容变高本身不触发 scroll，不会打断用户阅读。
    scroller.addEventListener('scroll', function () {
      var top = scroller.scrollTop;
      if (top < lastTop - 1) {
        stick.on = false;
      } else if (scroller.scrollHeight - top - scroller.clientHeight <= BOTTOM_GAP) {
        stick.on = true;
      }
      lastTop = top;
    }, { passive: true });
  }

  function followScroll(force) {
    if (!scroller) return;
    if (force) stick.on = true;
    if (stick.on) scroller.scrollTop = scroller.scrollHeight;
  }

  function blockNodes(html) {
    var holder = document.createElement('div');
    holder.innerHTML = html;
    var out = [];
    Array.prototype.forEach.call(holder.childNodes, function (node) {
      if (node.nodeType === 1) { out.push(node); return; }
      if (node.nodeType === 3 && node.nodeValue.trim()) {
        var p = document.createElement('p');
        p.className = 'ds-markdown-paragraph';
        p.textContent = node.nodeValue;
        out.push(p);
      }
    });
    return out;
  }

  var WHOLE_SELECTOR = 'img,pre,table,svg,video,.code-block,.md-code-block,.table-wrap,.math-block';

  function isWholeBlock(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.matches && node.matches(WHOLE_SELECTOR)) return true;
    return !!(node.querySelector && node.querySelector(WHOLE_SELECTOR));
  }

  function collectTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var list = [];
    var total = 0;
    var node;
    while ((node = walker.nextNode())) {
      var full = node.nodeValue;
      list.push({ node: node, full: full, start: total });
      total += full.length;
      node.nodeValue = '';
    }
    return { list: list, total: total };
  }

  function revealText(list, shown) {
    list.forEach(function (item) {
      var len = shown - item.start;
      var value = len <= 0 ? '' : (len >= item.full.length ? item.full : item.full.slice(0, len));
      if (item.node.nodeValue !== value) item.node.nodeValue = value;
    });
  }

  function typeBlock(content, block, cps, token, done) {
    content.appendChild(block);
    var gather = collectTextNodes(block);
    if (!gather.total) { done(); return; }
    var t0 = 0;
    var shown = 0;
    function frame(now) {
      if (token !== streamSeq) return;
      if (!t0) t0 = now;
      var target = Math.min(gather.total, Math.floor((now - t0) * cps / 1000));
      if (target !== shown) {
        revealText(gather.list, target);
        shown = target;
        followScroll();
      }
      if (target < gather.total) requestAnimationFrame(frame);
      else done();
    }
    requestAnimationFrame(frame);
  }

  function streamAppend(html, rate, labels, card, notes) {
    var token = ++streamSeq;
    var node = aiNode('', rate, labels, card, true, notes);
    var content = node.querySelector('.ds-assistant-message-main-content');
    var blocks = blockNodes(html);
    var total = 0;
    blocks.forEach(function (b) {
      if (!isWholeBlock(b)) total += (b.textContent || '').length;
    });
    // 速度按整段文字量自适应：整体控制在 2.5~9 秒，短回答不拖沓，长回答不磨人
    var cps = Math.max(220, Math.min(700, total / 9));
    var index = 0;
    stick.on = true;
    append(node);
    function step() {
      if (token !== streamSeq) return;
      if (index >= blocks.length) {
        finishStream(node, notes, card);
        followScroll();
        return;
      }
      var block = blocks[index++];
      if (isWholeBlock(block)) {
        content.appendChild(block);
        followScroll();
        window.setTimeout(step, 140);
        return;
      }
      typeBlock(content, block, cps, token, step);
    }
    step();
    return node;
  }

  var INPUT_MIN_HEIGHT = 60;
  var INPUT_MAX_HEIGHT = inputMirror ? parseFloat(getComputedStyle(inputMirror).maxHeight) || 336 : 336;

  // 和官方一致：输入框随内容增高，超过镜像的 max-height 后转为内部滚动
  function autoGrow() {
    var next = INPUT_MIN_HEIGHT;
    if (inputMirror) {
      // 末尾补零宽空格：否则以换行结尾时，镜像不会为最后那个空行生成行盒，输入框会少算一行
      inputMirror.textContent = input.value + '\u200b';
      next = inputMirror.scrollHeight;
    }
    next = Math.max(INPUT_MIN_HEIGHT, Math.min(next, INPUT_MAX_HEIGHT));
    input.style.height = next + 'px';
    input.style.setProperty('--container-height', next + 'px');
  }

  function syncSend() {
    var streaming = isActiveStreaming();
    var hasText = !!input.value.trim();
    var hasExtra = state.view === 'real' &&
      (chat.pendingFiles.length > 0 || !!chat.pendingQuote || chat.uploading > 0);
    // 和官方一致：输入框有内容就点亮发送按钮（bd74640a 是页面自带的半透明空态样式）
    if (hasText || hasExtra || streaming) {
      sendBtn.classList.remove('ds-button--disabled');
      sendBtn.classList.remove('bd74640a');
    } else {
      sendBtn.classList.add('ds-button--disabled');
      sendBtn.classList.add('bd74640a');
    }
    sendBtn.classList.toggle('disguise-stop', streaming);
    if (streaming) {
      sendBtn.setAttribute('data-tip', '停止生成');
      sendBtn.setAttribute('aria-label', '停止生成');
    } else {
      sendBtn.removeAttribute('data-tip');
      sendBtn.setAttribute('aria-label', '发送');
    }
    autoGrow();
  }

  function submit() {
    var text = input.value.trim();
    if (isActiveStreaming()) {
      stopReply();
      return;
    }
    if (state.view === 'learning') {
      if (!text || state.phase !== 'filled') return;
      bumpLearning();
      input.value = '';
      syncSend();
      closeSearch();
      append(userNode(text));
      var card = review.ready ? review.card : null;
      state.phase = 'answered';
      if (!card) {
        if (SELFTEST) {
          var q = QS[state.qIndex];
          streamAppend(q.html, true);
        } else {
          state.phase = 'idle';
          syncSend();
          notice('暂时没有可复习的题目，请稍后再试。');
        }
      } else {
        apiGet('/api/review/card-answer?qid=' + encodeURIComponent(card.qid)).then(function (data) {
          var answerNode = streamAppend(data.answerHtml, true, card.labels, card, data.notes);
          if (answerNode) {
            answerNode.setAttribute('data-learning-answer', '1');
            answerNode.setAttribute('data-qid', card.qid);
            answerNode.setAttribute('data-learning-title', cardTitle(card));
          }
          syncSend();
          // 这里失败（卡片排队过期）不额外处理：评分时会重新取卡续期再提交
          apiPost('/api/review/touch', { cardId: card.cardId }).catch(function () {});
        }).catch(function () {
          state.phase = 'idle';
          syncSend();
          notice('这道题的内容暂时取不到，请稍后再试。');
        });
      }
    } else {
      if (!text && !chat.pendingFiles.length && !chat.pendingQuote) return;
      if (chat.uploading > 0) {
        toast('附件还在上传，请稍等。');
        return;
      }
      input.value = '';
      syncSend();
      sendRealMessage(text);
    }
    syncSend();
  }

  function onAttach(e) {
    if (e.target === attachInput) return;
    e.preventDefault();
    e.stopPropagation();
    if (state.view === 'real') {
      if (isActiveStreaming()) return;
      // 文件选择框必须同步打开：异步 await 登录态会丢掉用户手势，浏览器会拦截 click()
      if (attachInput) attachInput.click();
      return;
    }
    if (state.phase !== 'idle') return;
    if (SELFTEST) {
      fillQuestion();
      return;
    }
    // 先确认登录态：会话过期时立即去登录页，不能拿缓存或本地假题继续答题
    ensureAuth().then(function (authenticated) {
      if (!authenticated) return;
      if (review.ready) {
        fillQuestion();
        return;
      }
      loadQueue().then(function () {
        if (review.ready) {
          fillQuestion();
        } else if (!redirectingToLogin) {
          notice('题目暂时取不到，请稍后再试。');
        }
      });
    }).catch(function () {
      notice('网络不可用，请稍后再试。');
    });
  }

  function fillQuestion() {
    if (state.view !== 'learning' || state.phase !== 'idle') return;
    if (SELFTEST) {
      if (!QS.length) return;
      input.value = QS[state.qIndex].title;
    } else {
      if (!review.ready) return;
      if (!review.card) {
        notifyEmpty();
        return;
      }
      input.value = cardTitle(review.card);
    }
    state.phase = 'filled';
    bumpLearning();
    syncSend();
    input.focus();
  }

  // ---- 真实对话：思考过程、联网搜索与网页引用 ----
  var SEARCH_ICON =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M11.748 6.7028C11.748 3.90104 9.47653 1.62976 6.6748 1.62956C3.87291 1.62956 1.60156 3.90091 1.60156 6.7028C1.60176 9.50453 3.87304 11.776 6.6748 11.776C9.47641 11.7759 11.7479 9.50441 11.748 6.7028ZM13.0479 6.7028C13.0477 10.2224 10.1944 13.0757 6.6748 13.0759C3.15507 13.0759 0.300977 10.2225 0.300781 6.7028C0.300781 3.18294 3.15494 0.328781 6.6748 0.328781C10.1945 0.328977 13.0479 3.18307 13.0479 6.7028Z" fill="currentColor"/>' +
    '<path d="M15.6991 14.7513L14.7792 15.6712L11.3974 12.2894L12.3173 11.3694L15.6991 14.7513Z" fill="currentColor"/></svg>';
  var THINK_ICON =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M8 1.6l1.6 4.4L14 7.6l-4.4 1.6L8 13.6 6.4 9.2 2 7.6l4.4-1.6z" stroke="currentColor" ' +
    'stroke-width="1.2" stroke-linejoin="round"/></svg>';
  var BROWSE_ICON =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="2.6" y="3.4" width="10.8" height="9.2" rx="1.6" stroke="currentColor" stroke-width="1.2"/>' +
    '<path d="M2.6 6.2h10.8" stroke="currentColor" stroke-width="1.2"/></svg>';
  var LINK_ICON =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M6.5 9.5l3-3M7 4.6l1-1a2.1 2.1 0 013 3l-1 1M9 11.4l-1 1a2.1 2.1 0 01-3-3l1-1" ' +
    'stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>';
  var CHAT_ICON =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M2.6 4.6A1.6 1.6 0 014.2 3h7.6a1.6 1.6 0 011.6 1.6v4.8a1.6 1.6 0 01-1.6 1.6H7l-3 2.2V11h-.2a1.6 1.6 0 01-1.6-1.6V4.6z" ' +
    'stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function hostName(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (err) { return ''; }
  }

  function dateText(value) {
    if (!value) return '';
    var date = new Date(value);
    if (isNaN(date.getTime())) return String(value).slice(0, 10);
    return date.getFullYear() + '/' + pad2(date.getMonth() + 1) + '/' + pad2(date.getDate());
  }

  function fallbackLogo(source, className) {
    var box = document.createElement('span');
    box.className = className + ' disguise-site-fallback';
    var name = (source && (source.siteName || hostName(source.url))) || '网';
    box.textContent = name.charAt(0).toUpperCase();
    return box;
  }

  // 站点图标：有 site_icon 时用图片，加载失败或无图标退化成首字母圆点
  function siteLogoNode(source, className) {
    if (!source || !source.siteIcon) return fallbackLogo(source, className);
    var img = document.createElement('img');
    img.className = className;
    img.alt = '';
    img.loading = 'lazy';
    img.src = source.siteIcon;
    img.addEventListener('error', function () {
      if (img.parentNode) img.parentNode.replaceChild(fallbackLogo(source, className), img);
    });
    return img;
  }

  function faviconStrip(sources, className) {
    var box = document.createElement('span');
    box.className = className || '';
    sources.slice(0, 4).forEach(function (source) {
      box.appendChild(siteLogoNode(source, 'disguise-favicon'));
    });
    return box;
  }

  // 把回复内容块整理成「思考 / 搜索 / 浏览 / 正文」，与官方展示顺序一致
  function buildReplyView(message, streaming) {
    var blocks = message.blocks || [];
    var results = {};
    blocks.forEach(function (block) {
      if (block.type === 'web_search_tool_result' || block.type === 'web_fetch_tool_result') {
        results[block.tool_use_id] = block;
      }
    });
    var sources = [];
    var byUrl = {};
    function addSource(url, title, publishedAt, meta) {
      if (!url) return null;
      var hit = byUrl[url];
      if (hit) {
        if ((!hit.title || hit.title === url) && title) hit.title = title;
        if (!hit.publishedAt && publishedAt) hit.publishedAt = publishedAt;
        if (!hit.snippet && meta && meta.snippet) hit.snippet = meta.snippet;
        if (!hit.siteIcon && meta && meta.site_icon) hit.siteIcon = meta.site_icon;
        if (!hit.siteName && meta && meta.site_name) hit.siteName = meta.site_name;
        return hit;
      }
      var source = {
        url: url,
        title: title || url,
        siteName: (meta && meta.site_name) || hostName(url),
        publishedAt: publishedAt || null,
        snippet: (meta && meta.snippet) || null,
        siteIcon: (meta && meta.site_icon) || null,
        index: sources.length + 1
      };
      sources.push(source);
      byUrl[url] = source;
      return source;
    }

    var steps = [];
    var searchResults = [];
    var mergedSearch = {};
    var pending = [];
    var currentThinking = null;

    function flushText() {
      if (!pending.length) return;
      var markdown = pending.map(function (block) { return block.text; }).join('');
      if (markdown.trim()) steps.push({ type: 'text', markdown: markdown });
      pending = [];
    }

    blocks.forEach(function (block) {
      if (block.type === 'text') {
        pending.push(block);
        return;
      }
      if (block.type === 'thinking') {
        if (!block.thinking || !block.thinking.trim()) return;
        if (currentThinking) currentThinking.blocks.push(block);
        else {
          currentThinking = { type: 'thinking', blocks: [block] };
          steps.push(currentThinking);
        }
        return;
      }
      if (block.type !== 'server_tool_use') return;
      flushText();
      currentThinking = null;
      var input = block.input || {};
      var kind = block.kind || '';
      var result = results[block.id];
      var status = result ? 'done' : (streaming ? 'wip' : 'failed');
      if (result && result.type === 'web_search_tool_result') {
        status = result.content.some(function (item) {
          return item.type === 'web_search_tool_result_error';
        }) ? 'failed' : 'done';
      } else if (result && result.type === 'web_fetch_tool_result') {
        status = result.content && result.content.type === 'web_fetch_result' ? 'done' : 'failed';
      }

      if (input.action === 'search') {
        var queries = input.queries || (input.query ? [input.query] : []);
        var found = [];
        if (result && result.type === 'web_search_tool_result') {
          result.content.forEach(function (item) {
            if (item.type !== 'web_search_result') return;
            var source = addSource(item.url, item.title, item.page_age, item);
            if (!source) return;
            if (searchResults.indexOf(source) === -1) searchResults.push(source);
            if (found.indexOf(source) === -1) found.push(source);
          });
        }
        var deep = kind === 'deep_search' || kind === 'deep_image_search';
        var last = steps[steps.length - 1];
        var target = deep ? (last && last.type === 'search' && last.kind === kind ? last : null) : mergedSearch[kind];
        if (target) {
          target.queries = target.queries.concat(queries);
          found.forEach(function (source) {
            if (target.results.indexOf(source) === -1) target.results.push(source);
          });
          if (target.status !== 'wip') target.status = status;
        } else {
          var step = { type: 'search', kind: kind, queries: queries, results: found, status: status };
          steps.push(step);
          if (!deep) mergedSearch[kind] = step;
        }
        return;
      }

      var fetched = result && result.type === 'web_fetch_tool_result' ? result.content : null;
      var page = {
        url: input.url || (fetched && fetched.type === 'web_fetch_result' ? fetched.url : ''),
        title: (fetched && fetched.type === 'web_fetch_result' && fetched.content.title) || input.url || '',
        status: status
      };
      if (input.action === 'read_link') {
        // 阅读链接只展示进行中；完成或失败后隐藏，结果仍留在消息里供后续请求
        if (status !== 'wip') return;
        addSource(page.url, page.title, fetched && fetched.type === 'web_fetch_result' ? fetched.published_at : null);
        var previous = steps[steps.length - 1];
        if (previous && previous.type === 'read_link') previous.links.push(page);
        else steps.push({ type: 'read_link', links: [page] });
        return;
      }
      addSource(page.url, page.title);
      var latest = steps[steps.length - 1];
      if (input.action === 'open_page') {
        if (latest && latest.type === 'open') latest.pages.push(page);
        else steps.push({ type: 'open', pages: [page] });
      } else if (input.action === 'find_in_page') {
        var pattern = { pattern: input.pattern || '', status: status };
        if (latest && latest.type === 'find') latest.patterns.push(pattern);
        else steps.push({ type: 'find', patterns: [pattern] });
      }
    });

    var answer = null;
    if (pending.length) {
      var markdown = '';
      var text = '';
      pending.forEach(function (block) {
        text += block.text;
        var indexes = [];
        (block.citations || []).forEach(function (citation) {
          var source = addSource(citation.url, citation.title);
          if (source && indexes.indexOf(source.index) === -1) indexes.push(source.index);
        });
        // 与服务端一致：引用位置在块尾，标记要插在尾部空白之前，避免跑到下一段开头
        var body = indexes.length ? block.text.replace(/\s+$/, '') : block.text;
        markdown += body;
        indexes.forEach(function (index) { markdown += '[[cite:' + index + ']]'; });
        markdown += block.text.slice(body.length);
      });
      if (text.trim()) answer = { markdown: markdown, text: text };
    }
    return { steps: steps, answer: answer, sources: sources, searchResults: searchResults };
  }

  // 引用角标：先占位再替换，避免被 Markdown 转义
  function citeMarkup(html) {
    return String(html).replace(/\[\[cite:(\d+)\]\]/g, function (all, index) {
      return '<sup class="disguise-cite" data-cite="' + index + '">' + index + '</sup>';
    });
  }

  function thinkingSeconds(view) {
    var total = 0;
    var known = false;
    view.steps.forEach(function (step) {
      if (step.type !== 'thinking') return;
      step.blocks.forEach(function (block) {
        if (block.startedAt && block.endedAt) {
          total += (block.endedAt - block.startedAt) / 1000;
          known = true;
        }
      });
    });
    return known ? Math.max(1, Math.round(total)) : 0;
  }

  function stepNode(step, view, streaming, isLast) {
    var row = document.createElement('div');
    if (step.type === 'thinking' || step.type === 'text') {
      var html = step.type === 'thinking'
        ? md(step.blocks.map(function (block) { return block.thinking; }).join(''))
        : citeMarkup(md(step.markdown));
      row.className = 'disguise-step is-' + step.type + (isLast ? ' is-last' : '');
      var dot = document.createElement('span');
      dot.className = 'disguise-step-dot' + (streaming && isLast ? ' is-active' : '');
      dot.innerHTML = '<i></i>';
      var textBody = document.createElement('div');
      textBody.className = 'disguise-step-text';
      textBody.innerHTML = html;
      row.appendChild(dot);
      row.appendChild(textBody);
      return row;
    }

    function toolShell(iconSvg, isLastStep) {
      var shell = document.createElement('div');
      shell.className = 'disguise-tool' + (isLastStep ? ' is-last' : '');
      var icon = document.createElement('span');
      icon.className = 'disguise-tool-icon';
      icon.innerHTML = iconSvg;
      var body = document.createElement('div');
      body.className = 'disguise-tool-body';
      shell.appendChild(icon);
      shell.appendChild(body);
      return { shell: shell, body: body };
    }

    if (step.type === 'search') {
      var search = toolShell(SEARCH_ICON, isLast);
      row = search.shell;
      if (step.status === 'wip') row.classList.add('is-wip');
      var label = document.createElement('span');
      label.className = 'disguise-tool-text';
      if (step.status === 'wip') {
        label.textContent = step.queries.length ? '正在搜索「' + step.queries[0] + '」' : '正在搜索…';
      } else if (step.status === 'failed') {
        label.textContent = '搜索失败，继续回答';
      } else if (!step.results.length) {
        label.textContent = '没有找到相关网页';
      } else {
        label.textContent = '搜索到 ' + step.results.length + ' 个网页';
      }
      search.body.appendChild(label);
      if (step.results.length) {
        search.body.appendChild(faviconStrip(step.results, 'disguise-tool-logos'));
        row.classList.add('is-clickable');
        row.addEventListener('click', function () { openSources(step.results, row); });
      }
      return row;
    }

    if (step.type === 'open') {
      var open = toolShell(BROWSE_ICON, isLast);
      row = open.shell;
      var intro = document.createElement('span');
      intro.className = 'disguise-tool-text';
      intro.textContent = '浏览了 ' + step.pages.length + ' 个页面';
      open.body.appendChild(intro);
      step.pages.slice(0, 5).forEach(function (page) {
        if (!page.url) return;
        open.body.appendChild(pageLink(page));
      });
      return row;
    }

    if (step.type === 'find') {
      var find = toolShell(BROWSE_ICON, isLast);
      row = find.shell;
      var findIntro = document.createElement('span');
      findIntro.className = 'disguise-tool-text';
      findIntro.textContent = '查找关键词';
      find.body.appendChild(findIntro);
      step.patterns.forEach(function (item) {
        var chip = document.createElement('span');
        chip.className = 'disguise-tool-chip';
        chip.textContent = item.pattern;
        find.body.appendChild(chip);
      });
      return row;
    }

    if (step.type === 'read_link') {
      var reading = toolShell(LINK_ICON, isLast);
      row = reading.shell;
      var readingText = document.createElement('span');
      readingText.className = 'disguise-tool-text is-shimmer';
      readingText.textContent = '正在阅读网页…';
      reading.body.appendChild(readingText);
      step.links.forEach(function (link) {
        if (link.url) reading.body.appendChild(pageLink(link));
      });
      return row;
    }
    return null;
  }

  function pageLink(page) {
    var link = document.createElement('a');
    link.className = 'disguise-tool-link';
    link.href = page.url;
    link.target = '_blank';
    link.rel = 'noreferrer';
    var text = document.createElement('span');
    text.className = 'disguise-tool-link-text';
    text.textContent = page.title || page.url;
    var arrow = document.createElement('span');
    arrow.className = 'disguise-tool-link-arrow';
    arrow.textContent = '↗';
    link.appendChild(text);
    link.appendChild(arrow);
    return link;
  }

  function processNode(view, streaming, message) {
    if (!view.steps.length) return null;
    var hasThinking = (message.blocks || []).some(function (block) {
      return block.type === 'thinking' && block.thinking && block.thinking.trim();
    });
    var wrap = document.createElement('div');
    wrap.className = 'disguise-process' + (hasThinking ? ' has-head' : '') + ' is-open';
    if (hasThinking) {
      var head = document.createElement('div');
      head.className = 'disguise-process-head';
      head.setAttribute('role', 'button');
      head.setAttribute('tabindex', '0');
      var icon = document.createElement('span');
      icon.className = 'disguise-process-icon';
      icon.innerHTML = THINK_ICON;
      var title = document.createElement('span');
      var running = streaming && !view.answer;
      title.className = 'disguise-process-title' + (running ? ' is-shimmer' : '');
      var seconds = thinkingSeconds(view);
      if (!running) {
        title.textContent = seconds ? '已思考（用时 ' + seconds + ' 秒）' : '已深度思考';
      } else {
        var lastStep = view.steps[view.steps.length - 1];
        if (lastStep && lastStep.type === 'search' && lastStep.status === 'wip') title.textContent = '正在搜索…';
        else if (lastStep && lastStep.type === 'open') title.textContent = '正在浏览网页…';
        else title.textContent = '正在思考…';
      }
      var chevron = document.createElement('span');
      chevron.className = 'disguise-process-chevron';
      chevron.innerHTML = CHEVRON_ICON;
      head.appendChild(icon);
      head.appendChild(title);
      head.appendChild(chevron);
      function toggle() { wrap.classList.toggle('is-open'); }
      head.addEventListener('click', toggle);
      head.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        toggle();
      });
      wrap.appendChild(head);
    }
    var body = document.createElement('div');
    body.className = 'disguise-process-body';
    view.steps.forEach(function (step, index) {
      var node = stepNode(step, view, streaming, index === view.steps.length - 1);
      if (node) body.appendChild(node);
    });
    wrap.appendChild(body);
    return wrap;
  }

  function sourcesPill(sources) {
    var entry = document.createElement('div');
    entry.className = 'disguise-sources';
    entry.setAttribute('role', 'button');
    entry.setAttribute('tabindex', '0');
    entry.setAttribute('aria-label', sources.length + ' 个网页');
    entry.appendChild(faviconStrip(sources, 'disguise-sources-logos'));
    var label = document.createElement('span');
    label.className = 'disguise-sources-label';
    label.textContent = sources.length + ' 个网页';
    entry.appendChild(label);
    function open(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (searchOpen && searchOwner === entry) closeSearch();
      else openSources(sources, entry);
    }
    entry.addEventListener('click', open);
    entry.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') open(e);
    });
    return entry;
  }

  // ---- 会话搜索：侧栏搜索按钮或 ⌘K 打开，检索标题与消息正文 ----
  var convoSearch = { index: null, loading: false, open: false, timer: 0 };
  var csMask = document.createElement('div');
  csMask.className = 'disguise-cs-mask';
  var csPanel = document.createElement('div');
  csPanel.className = 'disguise-cs';
  csPanel.setAttribute('role', 'dialog');
  csPanel.setAttribute('aria-modal', 'true');
  csPanel.setAttribute('aria-label', '搜索对话');
  csPanel.innerHTML =
    '<div class="disguise-cs-bar">' +
    '<span class="disguise-cs-icon">' + SEARCH_ICON + '</span>' +
    '<input class="disguise-cs-input" type="text" autocomplete="off" placeholder="搜索对话内容...">' +
    '<button type="button" class="disguise-cs-close" aria-label="关闭搜索">' + CLOSE_ICON + '</button>' +
    '</div>' +
    '<div class="disguise-cs-body"></div>';
  document.body.appendChild(csMask);
  document.body.appendChild(csPanel);
  var csInput = csPanel.querySelector('.disguise-cs-input');
  var csBody = csPanel.querySelector('.disguise-cs-body');

  function renderConvoHint(text) {
    csBody.innerHTML = '';
    var empty = document.createElement('div');
    empty.className = 'disguise-cs-empty';
    var icon = document.createElement('span');
    icon.className = 'disguise-cs-empty-icon';
    icon.innerHTML = SEARCH_ICON;
    var label = document.createElement('div');
    label.textContent = text;
    empty.appendChild(icon);
    empty.appendChild(label);
    csBody.appendChild(empty);
  }

  function convoSnippet(text, query) {
    var lower = text.toLowerCase();
    var q = query.toLowerCase();
    var index = lower.indexOf(q);
    if (index < 0) {
      var plain = text.replace(/\s+/g, ' ').trim();
      return esc(plain.length > 90 ? plain.slice(0, 90) + '…' : plain);
    }
    var start = Math.max(0, index - 24);
    var end = Math.min(text.length, index + q.length + 64);
    var slice = text.slice(start, end);
    var pos = slice.toLowerCase().indexOf(q);
    var before = slice.slice(0, pos);
    var hit = slice.slice(pos, pos + q.length);
    var after = slice.slice(pos + q.length);
    return esc((start > 0 ? '…' : '') + before) +
      '<mark>' + esc(hit) + '</mark>' +
      esc(after + (end < text.length ? '…' : ''));
  }

  function renderConvoResults() {
    if (!convoSearch.open) return;
    var query = csInput.value.trim();
    if (!query) {
      renderConvoHint('搜索你与 DeepSeek 的历史对话');
      return;
    }
    if (!convoSearch.index) {
      renderConvoHint('正在载入对话…');
      return;
    }
    var q = query.toLowerCase();
    var hits = [];
    convoSearch.index.forEach(function (entry) {
      if (entry.text.toLowerCase().indexOf(q) === -1 && entry.title.toLowerCase().indexOf(q) === -1) return;
      hits.push(entry);
    });
    hits.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    hits = hits.slice(0, 60);
    if (!hits.length) {
      renderConvoHint('暂无相关结果');
      return;
    }
    csBody.innerHTML = '';
    var list = document.createElement('div');
    list.className = 'disguise-cs-list';
    hits.forEach(function (entry) {
      var item = document.createElement('div');
      item.className = 'disguise-cs-item';
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      var avatar = document.createElement('div');
      avatar.className = 'disguise-cs-avatar';
      avatar.innerHTML = CHAT_ICON;
      var main = document.createElement('div');
      main.className = 'disguise-cs-main';
      var top = document.createElement('div');
      top.className = 'disguise-cs-top';
      var title = document.createElement('div');
      title.className = 'disguise-cs-title';
      title.textContent = entry.title;
      var time = document.createElement('div');
      time.className = 'disguise-cs-time';
      var date = new Date(entry.createdAt || Date.now());
      time.textContent = pad2(date.getHours()) + ':' + pad2(date.getMinutes());
      top.appendChild(title);
      top.appendChild(time);
      var snippet = document.createElement('div');
      snippet.className = 'disguise-cs-snippet';
      snippet.innerHTML = convoSnippet(entry.text, query);
      main.appendChild(top);
      main.appendChild(snippet);
      item.appendChild(avatar);
      item.appendChild(main);
      function open() {
        closeConvoSearch();
        activateSession(entry.sessionId, function () { scrollToMessage(entry.messageId); });
      }
      item.addEventListener('click', open);
      item.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
      list.appendChild(item);
    });
    csBody.appendChild(list);
  }

  function loadConvoIndex() {
    if (convoSearch.loading) return;
    convoSearch.loading = true;
    convoSearch.index = null;
    renderConvoHint('正在载入对话…');
    var summaries = chat.summaries.slice();
    Promise.all(summaries.map(function (summary) {
      var cached = chat.cache[summary.id];
      var task = cached ? Promise.resolve(cached) : chatApi.loadSession(summary.id).catch(function () { return null; });
      return task.then(function (session) {
        if (!session) return [];
        if (!chat.cache[session.id]) chat.cache[session.id] = session;
        return chatApi.visibleMessages(session).map(function (message) {
          var text = message.role === 'user'
            ? (message.userText || message.content || '')
            : chatApi.replyText(message);
          return {
            sessionId: session.id,
            messageId: message.id,
            title: session.title || summary.title || '新对话',
            text: text || '',
            createdAt: message.createdAt || session.updatedAt || 0
          };
        }).filter(function (entry) { return !!entry.text.trim(); });
      });
    })).then(function (groups) {
      var all = [];
      groups.forEach(function (group) { all = all.concat(group); });
      convoSearch.index = all;
      convoSearch.loading = false;
      renderConvoResults();
    });
  }

  function openConvoSearch() {
    if (convoSearch.open) {
      csInput.focus();
      return;
    }
    convoSearch.open = true;
    document.body.classList.add('disguise-cs-open');
    csMask.classList.add('is-open');
    csPanel.classList.add('is-open');
    csInput.value = '';
    csBody.innerHTML = '';
    window.setTimeout(function () { csInput.focus(); }, 20);
    loadConvoIndex();
  }

  function closeConvoSearch() {
    if (!convoSearch.open) return;
    convoSearch.open = false;
    document.body.classList.remove('disguise-cs-open');
    csMask.classList.remove('is-open');
    csPanel.classList.remove('is-open');
  }

  function scrollToMessage(messageId) {
    // 等会话渲染完成并跳到底部后，再定位到命中的那条消息
    window.setTimeout(function () {
      var node = visible.querySelector('[data-message-id="' + messageId + '"]');
      if (!node) return;
      stick.on = false;
      node.scrollIntoView({ block: 'center', behavior: 'smooth' });
      node.classList.add('disguise-msg-flash');
      window.setTimeout(function () { node.classList.remove('disguise-msg-flash'); }, 1600);
    }, 80);
  }

  csInput.addEventListener('input', function () {
    window.clearTimeout(convoSearch.timer);
    convoSearch.timer = window.setTimeout(renderConvoResults, 120);
  });
  csInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      renderConvoResults();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeConvoSearch();
    }
  });
  csPanel.querySelector('.disguise-cs-close').addEventListener('click', closeConvoSearch);
  csMask.addEventListener('click', closeConvoSearch);
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      openConvoSearch();
      return;
    }
    if (e.key === 'Escape' && convoSearch.open) closeConvoSearch();
  });

  // ---- 真实对话：侧栏、消息渲染与发送 ----
  function displayTitle(item) {
    return (item && item.title) || '新对话';
  }

  function groupLabel(ts) {
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (ts >= start) return '今天';
    if (ts >= start - 86400000) return '昨天';
    if (ts >= start - 6 * 86400000) return '7 天内';
    if (ts >= start - 29 * 86400000) return '30 天内';
    var d = new Date(ts);
    return d.getFullYear() + '-' + (d.getMonth() + 1 < 10 ? '0' : '') + (d.getMonth() + 1);
  }

  function setHeaderTitle(title) {
    var text = title === undefined || title === null ? '新对话' : title;
    titleNodes.forEach(function (n) { n.textContent = text; });
    document.title = text ? text + ' - DeepSeek' : 'DeepSeek';
  }

  // 分享按钮只对学习对话有意义：新对话隐藏，真实会话保留但置灰且点击无效
  function syncShareBtn() {
    if (!shareBtn) return;
    var show = state.view === 'learning' ||
      (state.view === 'real' && chat.session && chatApi.visibleMessages(chat.session).length > 0);
    shareBtn.style.display = show ? '' : 'none';
    shareBtn.style.opacity = state.view === 'learning' ? '' : '.4';
    if (state.view === 'learning') shareBtn.removeAttribute('aria-disabled');
    else shareBtn.setAttribute('aria-disabled', 'true');
  }

  function setActiveLink(id) {
    Array.prototype.forEach.call(document.querySelectorAll('a._546d736[data-chat-id]'), function (a) {
      a.classList.toggle('b64fb9ae', a.getAttribute('data-chat-id') === id);
    });
  }

  function findSummary(id) {
    var hit = null;
    chat.summaries.forEach(function (item) { if (item.id === id) hit = item; });
    return hit;
  }

  function buildLink(entry) {
    var a = linkTpl.cloneNode(true);
    a.classList.remove('b64fb9ae');
    a.setAttribute('href', '#');
    a.setAttribute('data-chat-id', entry.id);
    a.querySelector('.c08e6e93').textContent = entry.title || '新对话';
    var more = a.querySelector('._254829d');
    if (entry.learning) {
      if (more) more.style.display = 'none';
    } else if (more) {
      more.style.cursor = 'pointer';
      more.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openSessionMenu(more, entry.id);
      });
    }
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (entry.learning) activateLearning();
      else activateSession(entry.id);
      if (isMobile()) setCollapsed(true, false);
    });
    return a;
  }

  function buildGroup(label) {
    var group = groupTpl.cloneNode(true);
    Array.prototype.slice.call(group.querySelectorAll('a._546d736')).forEach(function (a) { a.remove(); });
    var title = group.querySelector('.f3d18f6a');
    if (title) title.textContent = label;
    return group;
  }

  function renderSidebar() {
    if (!sidebarList || !groupTpl || !linkTpl) return;
    Array.prototype.slice.call(sidebarList.querySelectorAll('._3098d02')).forEach(function (g) { g.remove(); });
    var entries = [{
      id: 'learning', learning: true, title: LEARNING, updatedAt: chat.learningAt || Date.now()
    }].concat(chat.summaries.map(function (s) {
      return {
        id: s.id,
        title: s.title || '新对话',
        updatedAt: s.updatedAt || 0,
        learning: false
      };
    }));
    entries.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    var current = null;
    var lastLabel = '';
    entries.forEach(function (entry) {
      var label = groupLabel(entry.updatedAt);
      if (!current || label !== lastLabel) {
        current = buildGroup(label);
        sidebarList.appendChild(current);
        lastLabel = label;
      }
      current.appendChild(buildLink(entry));
    });
    setActiveLink(chat.activeId);
  }

  function upsertSummary(session) {
    var summary = {
      id: session.id,
      title: session.title || '',
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      originPath: session.originPath
    };
    var found = false;
    chat.summaries = chat.summaries.map(function (item) {
      if (item.id !== session.id) return item;
      found = true;
      return summary;
    });
    if (!found) chat.summaries.push(summary);
    chat.summaries.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    renderSidebar();
  }

  function persistSession(session) {
    chat.cache[session.id] = session;
    upsertSummary(session);
    chatApi.saveSession(session).catch(function (err) {
      toast('保存对话失败：' + (err && err.message ? err.message : '未知错误'));
    });
  }

  function bumpLearning() {
    chat.learningAt = Date.now();
    try { localStorage.setItem(LEARNING_KEY, String(chat.learningAt)); } catch (err) { /* 隐私模式 */ }
    renderSidebar();
  }

  function loadChatSessions() {
    if (!chatApi) return;
    chatApi.loadSummaries().then(function (list) {
      chat.summaries = list || [];
      renderSidebar();
    }).catch(function () {
      renderSidebar();
    });
  }

  function openSessionMenu(anchor, sessionId) {
    closeSessionMenu();
    var summary = findSummary(sessionId);
    var menu = document.createElement('div');
    menu.className = 'disguise-menu';
    menu.innerHTML = '<button type="button" data-act="rename">重命名</button>' +
      '<button type="button" data-act="delete">删除</button>';
    document.body.appendChild(menu);
    var rect = anchor.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 140)) + 'px';
    menu.style.top = Math.min(rect.bottom + 6, window.innerHeight - 90) + 'px';
    chat.menuEl = menu;
    menu.addEventListener('click', function (e) {
      var button = e.target && e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!button) return;
      e.preventDefault();
      e.stopPropagation();
      var act = button.getAttribute('data-act');
      closeSessionMenu();
      if (act === 'rename') renameConversation(sessionId, summary);
      if (act === 'delete') deleteConversation(sessionId, summary);
    });
    setTimeout(function () {
      document.addEventListener('click', closeSessionMenu, { once: true });
    }, 0);
  }

  function closeSessionMenu() {
    if (chat.menuEl && chat.menuEl.parentNode) chat.menuEl.parentNode.removeChild(chat.menuEl);
    chat.menuEl = null;
  }

  function renameConversation(sessionId, summary) {
    var next = window.prompt('重命名对话', summary ? displayTitle(summary) : '');
    if (next === null) return;
    var title = next.trim();
    if (!title) return;
    chatApi.renameSession(sessionId, title).then(function () {
      chat.summaries = chat.summaries.map(function (item) {
        return item.id === sessionId ? { ...item, title: title } : item;
      });
      if (chat.cache[sessionId]) chat.cache[sessionId].title = title;
      if (chat.session && chat.session.id === sessionId) chat.session.title = title;
      if (chat.activeId === sessionId) setHeaderTitle(title);
      renderSidebar();
    }).catch(function () { toast('重命名失败，请稍后再试。'); });
  }

  function deleteConversation(sessionId, summary) {
    var title = summary ? displayTitle(summary) : '这个对话';
    if (!window.confirm('删除「' + title + '」这个对话？')) return;
    chat.removed[sessionId] = true;
    if (chat.streaming[sessionId]) chat.streaming[sessionId].abort();
    chatApi.deleteSession(sessionId).then(function () {
      chat.summaries = chat.summaries.filter(function (item) { return item.id !== sessionId; });
      delete chat.cache[sessionId];
      if (chat.activeId === sessionId) activateLearning();
      else renderSidebar();
    }).catch(function () {
      delete chat.removed[sessionId];
      toast('删除失败，请稍后再试。');
    });
  }

  function startNewSession() {
    closeSearch();
    hideAskAi();
    state.view = 'real';
    state.phase = 'idle';
    chat.activeId = null;
    chat.session = {
      id: chatApi.createId(),
      title: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      rootMessageId: null
    };
    resetComposer();
    renderRealSession();
    setHeaderTitle('');
    setActiveLink(null);
    input.focus();
  }

  function activateLearning() {
    closeSearch();
    hideAskAi();
    state.view = 'learning';
    state.phase = 'idle';
    chat.activeId = 'learning';
    renderLearning();
    setHeaderTitle(LEARNING);
    setActiveLink('learning');
  }

  function activateSession(id, done) {
    closeSearch();
    hideAskAi();
    state.view = 'real';
    state.phase = 'idle';
    chat.activeId = id;
    resetComposer();
    clearNewChatLayout();
    var summary = findSummary(id);
    setHeaderTitle(summary ? (summary.title || '') : '');
    setActiveLink(id);
    if (chat.cache[id]) {
      chat.session = chat.cache[id];
      renderRealSession();
      if (done) done();
      return;
    }
    visible.innerHTML = '';
    chat.nodes = {};
    var loading = document.createElement('p');
    loading.className = 'ds-markdown-paragraph disguise-loading';
    loading.textContent = '正在加载对话…';
    visible.appendChild(loading);
    chatApi.loadSession(id).then(function (session) {
      if (!session) {
        toast('对话不存在或已被删除。');
        chat.summaries = chat.summaries.filter(function (item) { return item.id !== id; });
        renderSidebar();
        if (chat.activeId === id) activateLearning();
        return;
      }
      chat.cache[id] = session;
      if (chat.activeId !== id) return;
      chat.session = session;
      renderRealSession();
      setHeaderTitle(session.title || '');
      if (done) done();
    }).catch(function (err) {
      if (chat.activeId === id) toast('对话加载失败：' + (err && err.message ? err.message : '请稍后再试'));
    });
  }

  function renderLearning() {
    streamSeq++;
    closeSearch();
    if (chat.updateTimer) {
      window.clearTimeout(chat.updateTimer);
      chat.updateTimer = 0;
    }
    state.view = 'learning';
    state.phase = 'idle';
    chat.activeId = 'learning';
    clearNewChatLayout();
    visible.innerHTML = '';
    chat.nodes = {};
    DEMO.forEach(function (m) {
      append(m.me ? userNode(m.text) : aiNode(md(m.text), false));
    });
    resetComposer();
    syncShareBtn();
    syncNav();
  }

  function clearNewChatLayout() {
    if (scroller) {
      scroller.classList.remove('disguise-new-chat');
      var hero = scroller.querySelector('.disguise-new-chat-hero');
      if (hero && hero.parentNode) hero.parentNode.removeChild(hero);
    }
    if (welcomeHero && welcomeHero.parentNode) {
      welcomeHero.parentNode.removeChild(welcomeHero);
      welcomeHero = null;
    }
    if (items) items.style.display = '';
    if (visible) visible.style.display = '';
  }

  // 欢迎语跟随输入框定位：固定在输入框正上方，不依赖虚拟列表的绘制
  function positionWelcome() {
    if (!welcomeHero || !welcomeHero.parentNode) return;
    var composer = input.closest ? input.closest('._871cbca') : null;
    if (!composer) return;
    var rect = composer.getBoundingClientRect();
    if (!rect.width) return;
    welcomeHero.style.left = (rect.left + rect.width / 2) + 'px';
    welcomeHero.style.top = (rect.top - 64) + 'px';
  }

  window.addEventListener('resize', positionWelcome);

  function renderWelcome() {
    visible.innerHTML = '';
    if (visible) visible.style.display = 'none';
    if (items) items.style.display = 'none';
    if (!scroller) return;
    scroller.classList.add('disguise-new-chat');
    scroller.scrollTop = 0;
    if (welcomeHero && welcomeHero.parentNode) welcomeHero.parentNode.removeChild(welcomeHero);
    var hero = document.createElement('div');
    hero.className = 'disguise-new-chat-hero';
    // 官方新对话：蓝色鲸鱼 logo + 问候语横向居中
    var logoSource = document.querySelector('.e066abb8 svg');
    if (logoSource) {
      var logo = document.createElement('span');
      logo.className = 'disguise-hero-logo';
      var svg = logoSource.cloneNode(true);
      svg.setAttribute('viewBox', '0 1.7 27.2 19.8');
      svg.setAttribute('width', '30');
      svg.setAttribute('height', '22');
      logo.appendChild(svg);
      hero.appendChild(logo);
    }
    var greeting = document.createElement('span');
    greeting.textContent = '你好，我能帮什么忙吗？';
    hero.appendChild(greeting);
    welcomeHero = hero;
    document.body.appendChild(hero);
    positionWelcome();
    requestAnimationFrame(positionWelcome);
    syncShareBtn();
    syncNav();
  }

  function renderRealSession() {
    streamSeq++;
    closeSearch();
    if (chat.updateTimer) {
      window.clearTimeout(chat.updateTimer);
      chat.updateTimer = 0;
    }
    visible.innerHTML = '';
    chat.nodes = {};
    var path = chatApi.visibleMessages(chat.session);
    if (!path.length) {
      renderWelcome();
      return;
    }
    clearNewChatLayout();
    path.forEach(function (message) { appendMessageNode(message); });
    syncShareBtn();
    syncNav();
    requestAnimationFrame(function () {
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    });
  }

  function appendMessageNode(message) {
    var node = message.role === 'user' ? userMessageNode(message) : assistantMessageNode(message);
    node.setAttribute('data-message-id', message.id);
    visible.appendChild(node);
    chat.nodes[message.id] = node;
    return node;
  }

  function fileUrl(file) {
    return apiUrl('/api/chat/storage/files/' + encodeURIComponent(file.id));
  }

  function messageFiles(message) {
    if (!message.files || !message.files.length) return null;
    var row = document.createElement('div');
    row.className = 'disguise-msg-files';
    message.files.forEach(function (file) {
      var chip = document.createElement('div');
      chip.className = 'disguise-file-chip';
      if (file.isImage) {
        var img = document.createElement('img');
        img.src = fileUrl(file);
        img.alt = file.name || '图片';
        chip.appendChild(img);
      }
      var name = document.createElement('span');
      name.textContent = file.name || '附件';
      chip.appendChild(name);
      row.appendChild(chip);
    });
    return row;
  }

  function messageQuotes(message) {
    if (!message.quotes || !message.quotes.length) return null;
    var row = document.createElement('div');
    row.className = 'disguise-msg-quotes';
    message.quotes.forEach(function (quote) {
      var card = document.createElement('div');
      card.className = 'disguise-quote-card';
      card.title = quote.title + '\n' + quote.text;
      var title = document.createElement('div');
      title.className = 'disguise-quote-title';
      title.textContent = quote.title;
      var text = document.createElement('div');
      text.className = 'disguise-quote-text';
      text.textContent = quote.text.length > 120 ? quote.text.slice(0, 120) + '…' : quote.text;
      card.appendChild(title);
      card.appendChild(text);
      row.appendChild(card);
    });
    return row;
  }

  function userMessageNode(message) {
    var text = message.userText !== undefined ? message.userText : (message.content || '');
    var node = userNode(text || '');
    var bubble = node.querySelector('.fbb737a4');
    if (bubble) {
      var files = messageFiles(message);
      var quotes = messageQuotes(message);
      if (quotes) bubble.insertBefore(quotes, bubble.firstChild);
      if (files) bubble.insertBefore(files, bubble.firstChild);
    }
    if (!text && message.files && message.files.length) {
      node.setAttribute('data-nav-title', message.files[0].name || '附件');
    }
    return node;
  }

  function assistantMessageNode(message) {
    var streaming = message.status === 'pending' || message.status === 'streaming';
    var view = buildReplyView(message, streaming);
    var answerHtml = view.answer ? citeMarkup(md(view.answer.markdown)) : '';
    var node = aiNode(answerHtml, false, null, null, true);
    var root = node.querySelector('._74c0879');
    var content = node.querySelector('.ds-assistant-message-main-content');
    var plain = view.answer ? view.answer.text : '';

    var process = processNode(view, streaming, message);
    if (process) {
      // 官方模板里正文容器可能被额外的分组节点包了一层，按真实父节点插入思考块
      if (content && content.parentNode) content.parentNode.insertBefore(process, content);
      else if (root) root.insertBefore(process, root.firstChild);
    }

    if (content && !answerHtml && streaming && !process) {
      content.innerHTML = '<p class="ds-markdown-paragraph disguise-pending">正在思考…</p>';
    }
    if (content && message.error && message.error.message) {
      var error = document.createElement('p');
      error.className = 'disguise-error';
      error.textContent = '回答失败：' + message.error.message;
      content.appendChild(error);
    }
    if (content && !streaming) {
      content.appendChild(disclaimerNode());
      if (view.searchResults.length) content.appendChild(sourcesPill(view.searchResults));
      content.addEventListener('click', function (e) {
        var cite = e.target && e.target.closest ? e.target.closest('.disguise-cite') : null;
        if (!cite) return;
        e.preventDefault();
        e.stopPropagation();
        openSources(view.sources, cite);
      });
    }
    var bar = node.querySelector('._0a3d93b');
    if (bar) {
      if (streaming) {
        bar.style.display = 'none';
      } else {
        bar.style.display = 'flex';
        var group = bar.querySelector('._965abe9');
        if (group) group.style.opacity = '1';
        tagTips(bar, ['复制', '重新生成', '点赞', '点踩', '朗读', '分享']);
        var buttons = bar.querySelectorAll('.ds-button');
        if (buttons[0]) {
          buttons[0].style.cursor = 'pointer';
          buttons[0].addEventListener('click', function (e) {
            e.preventDefault();
            copyText(plain);
          });
        }
        if (buttons[1]) {
          buttons[1].style.cursor = 'pointer';
          buttons[1].addEventListener('click', function (e) {
            e.preventDefault();
            regenerateReply(message.id);
          });
        }
        [2, 3].forEach(function (i) {
          if (buttons[i]) {
            buttons[i].style.cursor = 'pointer';
            buttons[i].addEventListener('click', function (e) {
              e.preventDefault();
              buttons[i].classList.toggle('is-rated');
            });
          }
        });
      }
    }
    var versions = versionNode(message);
    if (versions) {
      if (content && content.parentNode) content.parentNode.insertBefore(versions, content.nextSibling);
      else if (root) root.appendChild(versions);
    }
    return node;
  }

  function versionNode(message) {
    var session = chat.session;
    if (!session || !session.messages) return null;
    var parentId = message.parentId === undefined ? null : message.parentId;
    var siblings = session.messages.filter(function (item) {
      return item.role === 'assistant' && (item.parentId === undefined ? null : item.parentId) === parentId;
    });
    if (siblings.length < 2) return null;
    var index = -1;
    siblings.forEach(function (item, i) { if (item.id === message.id) index = i; });
    if (index < 0) return null;
    var box = document.createElement('div');
    box.className = 'disguise-versions';
    var prev = document.createElement('button');
    prev.type = 'button';
    prev.textContent = '‹';
    prev.disabled = index === 0;
    var label = document.createElement('span');
    label.textContent = (index + 1) + '/' + siblings.length;
    var next = document.createElement('button');
    next.type = 'button';
    next.textContent = '›';
    next.disabled = index === siblings.length - 1;
    function pick(target) {
      if (chat.streaming[session.id]) return;
      var nextSession = chatApi.selectVersion(session, target.id);
      chat.session = nextSession;
      persistSession(nextSession);
      renderRealSession();
    }
    prev.addEventListener('click', function (e) {
      e.preventDefault();
      if (index > 0) pick(siblings[index - 1]);
    });
    next.addEventListener('click', function (e) {
      e.preventDefault();
      if (index < siblings.length - 1) pick(siblings[index + 1]);
    });
    box.appendChild(prev);
    box.appendChild(label);
    box.appendChild(next);
    return box;
  }

  function applyReply(session, reply) {
    session.messages = session.messages.map(function (message) {
      if (message.id !== reply.id) return message;
      return { ...reply, parentId: message.parentId, selectedChildId: message.selectedChildId };
    });
  }

  function updateMessageNode(messageId) {
    var session = chat.session;
    if (!session) return;
    var message = null;
    session.messages.forEach(function (item) { if (item.id === messageId) message = item; });
    if (!message) return;
    var old = chat.nodes[messageId];
    if (!old || !old.parentNode) {
      renderRealSession();
      return;
    }
    var next = assistantMessageNode(message);
    next.setAttribute('data-message-id', messageId);
    old.parentNode.replaceChild(next, old);
    chat.nodes[messageId] = next;
    followScroll();
  }

  function scheduleMessageUpdate(sessionId) {
    if (state.view !== 'real' || chat.activeId !== sessionId) return;
    if (chat.updateTimer) return;
    chat.updateTimer = window.setTimeout(function () {
      chat.updateTimer = 0;
      var path = chatApi.visibleMessages(chat.session);
      var last = path[path.length - 1];
      if (last && last.role === 'assistant') updateMessageNode(last.id);
    }, 80);
  }

  function isActiveStreaming() {
    return state.view === 'real' && chat.activeId && !!chat.streaming[chat.activeId];
  }

  function stopReply() {
    var controller = chat.streaming[chat.activeId];
    if (controller) controller.abort();
  }

  function startStream(session, history, question, reply, titleEnabled) {
    var controller = chatApi.stream({
      messages: chatApi.toRequestMessages(history, question),
      question: question,
      reply: reply,
      titleEnabled: titleEnabled,
      onUpdate: function (next) {
        if (chat.removed[session.id]) return;
        applyReply(session, next);
        if (chat.session && chat.session.id === session.id) scheduleMessageUpdate(session.id);
      },
      onTitle: function (title) {
        if (chat.removed[session.id]) return;
        if (!title || session.title) return;
        session.title = title;
        persistSession(session);
        if (chat.activeId === session.id && state.view === 'real') setHeaderTitle(title);
      },
      onEnd: function (next) {
        delete chat.streaming[session.id];
        if (chat.updateTimer) {
          window.clearTimeout(chat.updateTimer);
          chat.updateTimer = 0;
        }
        if (chat.removed[session.id]) return;
        applyReply(session, next);
        persistSession(session);
        if (chat.activeId === session.id && state.view === 'real') {
          updateMessageNode(next.id);
          syncSend();
        }
      }
    });
    chat.streaming[session.id] = controller;
    syncSend();
  }

  function sendRealMessage(text) {
    var session = chat.session;
    if (!session) return false;
    var quotes = chat.pendingQuote ? [chat.pendingQuote] : [];
    var files = chat.pendingFiles.slice();
    if (!text && !quotes.length && !files.length) return false;
    var now = Date.now();
    var history = chatApi.visibleMessages(session);
    var question = {
      id: chatApi.createId(),
      role: 'user',
      content: chatApi.composeQuotes(text, quotes),
      userText: text,
      files: files,
      quotes: quotes,
      createdAt: now
    };
    var reply = chatApi.createReply(readThinking(), readSearch());
    var next = chatApi.appendBranch(session, history.length ? history[history.length - 1].id : null, [question, reply]);
    next.updatedAt = now;
    chat.session = next;
    chat.activeId = next.id;
    chat.pendingQuote = null;
    chat.pendingFiles = [];
    renderComposerExtras();
    persistSession(next);
    renderRealSession();
    startStream(next, history, question, reply, !next.title);
    return true;
  }

  function regenerateReply(messageId) {
    var session = chat.session;
    if (!session || chat.streaming[session.id]) return;
    var path = chatApi.visibleMessages(session);
    var index = -1;
    path.forEach(function (item, i) { if (item.id === messageId) index = i; });
    var question = path[index - 1];
    if (index < 0 || !question || question.role !== 'user') return;
    var reply = chatApi.createReply(readThinking(), readSearch());
    var next = chatApi.appendBranch(session, question.id, [reply]);
    next.updatedAt = Date.now();
    chat.session = next;
    persistSession(next);
    renderRealSession();
    startStream(next, path.slice(0, index - 1), question, reply, false);
  }

  // ---- 输入框附件与引用 ----
  var composerExtra = null;

  function ensureComposerExtra() {
    if (composerExtra && composerExtra.parentNode) return composerExtra;
    var mirror = input.parentNode;
    var host = mirror && mirror.parentNode;
    if (!host) return null;
    composerExtra = document.createElement('div');
    composerExtra.className = 'disguise-composer-extra';
    host.insertBefore(composerExtra, mirror);
    return composerExtra;
  }

  function renderComposerExtras() {
    var box = ensureComposerExtra();
    if (!box) return;
    box.innerHTML = '';
    if (chat.pendingQuote) {
      var quote = document.createElement('div');
      quote.className = 'disguise-draft-quote';
      var qTitle = document.createElement('div');
      qTitle.className = 'disguise-draft-title';
      qTitle.textContent = chat.pendingQuote.title;
      var qText = document.createElement('div');
      qText.className = 'disguise-draft-text';
      qText.textContent = chat.pendingQuote.text;
      var qClose = document.createElement('button');
      qClose.type = 'button';
      qClose.className = 'disguise-draft-close';
      qClose.setAttribute('aria-label', '移除引用');
      qClose.textContent = '×';
      qClose.addEventListener('click', function () {
        chat.pendingQuote = null;
        renderComposerExtras();
        syncSend();
      });
      quote.appendChild(qTitle);
      quote.appendChild(qText);
      quote.appendChild(qClose);
      box.appendChild(quote);
    }
    chat.pendingFiles.forEach(function (file) {
      var chip = document.createElement('div');
      chip.className = 'disguise-draft-file';
      var name = document.createElement('span');
      name.textContent = file.name;
      var close = document.createElement('button');
      close.type = 'button';
      close.className = 'disguise-draft-close';
      close.setAttribute('aria-label', '移除附件');
      close.textContent = '×';
      close.addEventListener('click', function () {
        chat.pendingFiles = chat.pendingFiles.filter(function (item) { return item.id !== file.id; });
        renderComposerExtras();
        syncSend();
      });
      chip.appendChild(name);
      chip.appendChild(close);
      box.appendChild(chip);
    });
    if (chat.uploading > 0) {
      var loading = document.createElement('div');
      loading.className = 'disguise-draft-file is-loading';
      loading.textContent = '附件上传中…';
      box.appendChild(loading);
    }
    box.style.display = box.children.length ? 'flex' : 'none';
  }

  function resetComposer() {
    input.value = '';
    chat.pendingQuote = null;
    chat.pendingFiles = [];
    renderComposerExtras();
    syncSend();
  }

  function onFilesPicked(e) {
    var picked = Array.prototype.slice.call(e.target.files || []);
    e.target.value = '';
    if (!picked.length) return;
    // 上传接口本身带 401 跳转，不再先异步校验登录态，避免慢请求把选择结果拖丢
    picked.forEach(uploadAttachment);
  }

  function uploadAttachment(file) {
    if (file.size > 20 * 1024 * 1024) {
      toast('附件不能超过 20MB：' + file.name);
      return;
    }
    var id = 'f' + chatApi.createId();
    chat.uploading += 1;
    renderComposerExtras();
    chatApi.uploadFile(file).then(function (meta) {
      return chatApi.uploadOriginal(id, file).then(function () { return meta; });
    }).then(function (meta) {
      chat.pendingFiles.push({
        id: id,
        serverId: meta.id,
        name: file.name,
        size: file.size,
        isImage: (file.type || '').indexOf('image/') === 0,
        mimeType: file.type || ''
      });
    }).catch(function (err) {
      toast('附件上传失败：' + (err && err.message ? err.message : '请稍后再试'));
    }).then(function () {
      chat.uploading -= 1;
      renderComposerExtras();
      syncSend();
    });
  }

  // ---- 学习答案划词「问 AI」 ----
  var askBtn = document.createElement('div');
  askBtn.className = 'disguise-ask-ai';
  askBtn.setAttribute('role', 'button');
  askBtn.textContent = '问 AI';
  askBtn.style.display = 'none';
  document.body.appendChild(askBtn);
  var askPayload = null;

  function hideAskAi() {
    askBtn.style.display = 'none';
    askPayload = null;
  }

  function onSelectionChange() {
    if (state.view !== 'learning') {
      hideAskAi();
      return;
    }
    window.setTimeout(function () {
      var selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) {
        hideAskAi();
        return;
      }
      var text = selection.toString().trim();
      if (!text) {
        hideAskAi();
        return;
      }
      var range = selection.getRangeAt(0);
      var anchor = range.commonAncestorContainer;
      var element = anchor.nodeType === 1 ? anchor : anchor.parentNode;
      var answer = element && element.closest ? element.closest('[data-learning-answer]') : null;
      if (!answer) {
        hideAskAi();
        return;
      }
      askPayload = {
        text: text,
        qid: answer.getAttribute('data-qid') || '',
        title: answer.getAttribute('data-learning-title') || '学习题目'
      };
      var rect = range.getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) {
        hideAskAi();
        return;
      }
      askBtn.style.display = 'flex';
      var left = rect.left + rect.width / 2;
      askBtn.style.left = Math.max(12, Math.min(left, window.innerWidth - 80)) + 'px';
      askBtn.style.top = Math.max(8, rect.top - 42) + 'px';
    }, 0);
  }

  askBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
  askBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (!askPayload) return;
    openLearningQuote(askPayload);
    hideAskAi();
  });

  document.addEventListener('mouseup', onSelectionChange);
  document.addEventListener('selectionchange', function () {
    if (state.view === 'learning') onSelectionChange();
  });
  document.addEventListener('keyup', function (e) {
    if (e.shiftKey || e.key === 'Shift') onSelectionChange();
  });
  document.addEventListener('scroll', hideAskAi, true);

  function openLearningQuote(payload) {
    var origin = DISGUISE_PATH + '#' + payload.qid;
    var hit = null;
    chat.summaries.forEach(function (item) {
      if (item.originPath === origin) hit = item;
    });
    var quote = { kind: 'text', title: '学习：' + payload.title, text: payload.text };
    var apply = function () {
      chat.pendingQuote = quote;
      renderComposerExtras();
      syncSend();
      input.focus();
    };
    if (hit) {
      if (chat.activeId === hit.id && state.view === 'real') {
        apply();
      } else {
        activateSession(hit.id, apply);
      }
      return;
    }
    var now = Date.now();
    var session = {
      id: chatApi.createId(),
      title: payload.title,
      createdAt: now,
      updatedAt: now,
      messages: [],
      rootMessageId: null,
      originPath: origin
    };
    state.view = 'real';
    chat.activeId = session.id;
    chat.session = session;
    chat.cache[session.id] = session;
    persistSession(session);
    renderRealSession();
    setHeaderTitle(payload.title);
    setActiveLink(session.id);
    apply();
  }

  function controlByText(text) {
    var scope = document.querySelector('.ec4f5d61') || document;
    var nodes = scope.querySelectorAll('.ds-toggle-button, [role="button"]');
    for (var i = 0; i < nodes.length; i++) {
      if ((nodes[i].textContent || '').replace(/\s+/g, '').indexOf(text) !== -1) return nodes[i];
    }
    return null;
  }

  function readThinking() {
    var button = controlByText('深度思考');
    if (!button) return true;
    if (button.getAttribute('aria-pressed') !== null) {
      return button.getAttribute('aria-pressed') === 'true';
    }
    return button.classList.contains('ds-toggle-button--selected');
  }

  function readSearch() {
    var button = controlByText('智能搜索');
    if (!button) return false;
    if (button.getAttribute('aria-pressed') !== null) {
      return button.getAttribute('aria-pressed') === 'true';
    }
    return button.classList.contains('ds-button--iconLabelPrimary');
  }

  function bindToggle(text, isOn, turnOn, turnOff) {
    var button = controlByText(text);
    if (!button) return;
    button.style.cursor = 'pointer';
    button.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var next = !isOn(button);
      button.setAttribute('aria-pressed', next ? 'true' : 'false');
      if (next) turnOn(button);
      else turnOff(button);
    });
  }

  bindToggle(
    '深度思考',
    function (button) { return button.getAttribute('aria-pressed') === 'true'; },
    function (button) { button.classList.add('ds-toggle-button--selected'); },
    function (button) { button.classList.remove('ds-toggle-button--selected'); }
  );
  bindToggle(
    '智能搜索',
    readSearch,
    function (button) {
      button.classList.remove('ds-button--iconLabelTertiary');
      button.classList.add('ds-button--iconLabelPrimary');
    },
    function (button) {
      button.classList.remove('ds-button--iconLabelPrimary');
      button.classList.add('ds-button--iconLabelTertiary');
    }
  );

  // ---- 侧栏：学习对话 + 真实会话，按更新时间统一排序 ----
  var sidebarList = document.querySelector('._77cdc67');
  var oldGroups = Array.prototype.slice.call(document.querySelectorAll('._3098d02'));
  var groupTpl = oldGroups[0] ? oldGroups[0].cloneNode(true) : null;
  var linkTpl = groupTpl ? groupTpl.querySelector('a._546d736').cloneNode(true) : null;
  var newChatBtn = document.querySelector('._5a8ac7a');
  oldGroups.forEach(function (g) { g.remove(); });

  if (newChatBtn) {
    newChatBtn.style.cursor = 'pointer';
    newChatBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      startNewSession();
      if (isMobile()) setCollapsed(true, false);
    });
  }

  var collapseKey = 'disguise-sidebar-collapsed';
  var sidebarOverlay = document.querySelector('._4cbcd96');
  var mobileMenuBtn = document.querySelector('._1aa2651 .ds-button');
  var mobileQuery = window.matchMedia('(max-width: 767px)');
  var expandBtn = document.createElement('div');
  expandBtn.setAttribute('role', 'button');
  expandBtn.setAttribute('aria-label', '展开侧栏');
  expandBtn.className = 'disguise-expand';
  expandBtn.innerHTML = collapseBtn ? collapseBtn.querySelector('svg').outerHTML : '';
  document.body.appendChild(expandBtn);

  function isMobile() { return mobileQuery.matches; }

  // 移动端侧栏是浮层抽屉：展开时才有遮罩，收起时遮罩必须隐藏，否则它常驻整页并吞掉所有点击
  function setCollapsed(collapsed, persist) {
    sider.classList.toggle('a02af2e6', collapsed);
    document.body.classList.toggle('disguise-sider-open', !collapsed && isMobile());
    expandBtn.style.display = collapsed && !isMobile() ? 'flex' : 'none';
    // 移动端是临时抽屉，不写入桌面端的收起偏好
    if (persist && !isMobile()) {
      try { localStorage.setItem(collapseKey, collapsed ? '1' : '0'); } catch (err) { /* 忽略隐私模式限制 */ }
    }
    positionWelcome();
  }

  if (collapseBtn) {
    collapseBtn.style.cursor = 'pointer';
    collapseBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      setCollapsed(true, true);
    });
  }
  expandBtn.addEventListener('click', function () { setCollapsed(false, true); });
  if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', function () { setCollapsed(true, false); });
  }
  if (mobileMenuBtn) {
    mobileMenuBtn.style.cursor = 'pointer';
    mobileMenuBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      setCollapsed(false, false);
    });
  }
  // 顶栏第二个按钮是窄屏/移动端的「新增对话」，与侧栏「开启新对话」保持同一行为
  var headerNewChatBtn = (function () {
    var list = document.querySelectorAll('._1aa2651 > .ds-button');
    return list.length > 1 ? list[1] : null;
  })();
  if (headerNewChatBtn) {
    headerNewChatBtn.style.cursor = 'pointer';
    headerNewChatBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      startNewSession();
      if (isMobile()) setCollapsed(true, false);
    });
  }
  // 侧栏搜索按钮：打开会话搜索弹窗（与 ⌘K 等价）
  var sidebarSearchBtn = document.querySelector('._23e1c55 .ds-button.d05a0287');
  if (sidebarSearchBtn) {
    sidebarSearchBtn.style.cursor = 'pointer';
    sidebarSearchBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openConvoSearch();
    });
  }
  if (shareBtn) {
    shareBtn.style.cursor = 'pointer';
    shareBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      // 只有学习对话的分享会回到复习页；真实会话与新对话不提供分享
      if (state.view !== 'learning') return;
      window.open(BASE + 'review', '_blank', 'noopener');
    });
  }

  input.addEventListener('input', syncSend);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (isActiveStreaming()) return;
      submit();
    }
  });
  sendBtn.addEventListener('click', function (e) { e.preventDefault(); submit(); });
  attachBtn.addEventListener('click', onAttach, true);
  window.addEventListener('resize', autoGrow);
  autoGrow();

  var styleFix = document.createElement('style');
  styleFix.textContent =
    '.ds-scroll-area__gutters{display:none!important}' +
    '.ds-virtual-list{overflow-x:hidden!important}' +
    '.dc04ec1d.a02af2e6{overflow:hidden}' +
    '.dc04ec1d.a02af2e6 > *{display:none!important}' +
    // 收起时给桌面悬浮展开按钮让位；移动端用顶栏汉堡，绝不能套用这条，否则顶栏左侧会空一块
    '@media (min-width:768px){' +
    '.dc04ec1d.a02af2e6 ~ ._7780f2e ._1aa2651{padding-left:44px}' +
    '.dc04ec1d.a02af2e6 ~ ._7780f2e .f8d1e4c0{padding-left:40px}}' +
    '.disguise-expand{position:fixed;left:2px;top:16px;width:26px;height:26px;display:none;align-items:center;justify-content:center;border-radius:6px;color:var(--dsw-alias-label-tertiary);cursor:pointer;z-index:1200}' +
    '.disguise-expand:hover{background:rgba(0,0,0,.05)}' +
    '.ds-virtual-list-visible-items ._0a3d93b .ds-button.is-rated' +
    ',.ds-virtual-list-visible-items ._0a3d93b .ds-button.is-rated>.ds-button__icon{color:#4d6bfe!important}' +
    '.ds-virtual-list-visible-items ._0a3d93b .ds-button.is-rated .ds-button__background{background:rgba(77,107,254,.1)!important}' +
    '.disguise-disclaimer{margin:14px 0 2px;color:var(--dsw-alias-label-tertiary,#8b8b8b);font-size:13px;line-height:1.6;font-style:italic;opacity:.72}' +
    // 引用胶囊（N 个网页）：只有当前题有笔记时才出现，结构完全沿用官方
    '.disguise-sources{pointer-events:auto}' +
    '.disguise-site-icon{display:flex;align-items:center;justify-content:center;color:#fff;font-size:9px;font-weight:600;line-height:1;overflow:hidden}' +
    // 搜索结果侧栏：桌面端作为主列兄弟把聊天区挤窄，<1024 改为底部弹层
    '.disguise-search{pointer-events:auto}' +
    '.disguise-search-inner{width:100%;min-width:0}' +
    '.disguise-search-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:env(safe-area-inset-bottom)}' +
    '.disguise-search-close{cursor:pointer}' +
    // 笔记默认收起：点标题展开，同一时间只展开一条
    '.disguise-search-head{cursor:pointer;outline:none}' +
    '.disguise-search-head:focus-visible{outline:2px solid #4d6bfe;outline-offset:4px;border-radius:8px}' +
    '.disguise-search-title-row{display:flex;align-items:flex-start;gap:8px}' +
    '.disguise-search-title-row .search-view-card__title{flex:1 1 auto;min-width:0}' +
    '.disguise-search-chevron{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;color:var(--dsw-alias-label-tertiary,#8b8b8b);transition:transform .18s,color .18s}' +
    '.disguise-search-item.is-expanded .disguise-search-chevron{transform:rotate(180deg);color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-search-preview{margin-top:8px;color:var(--dsw-alias-label-secondary,#6b7280);font-size:14px;line-height:1.7;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.disguise-search-detail{display:none;margin-top:12px}' +
    '.disguise-search-item.is-expanded .disguise-search-preview{display:none}' +
    '.disguise-search-item.is-expanded .disguise-search-detail{display:block}' +
    '.disguise-search-md{display:block;overflow:visible;-webkit-line-clamp:unset;line-clamp:unset;white-space:normal;color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-search-md img{max-width:100%;height:auto}' +
    '.disguise-search-shot{display:block;width:100%;height:auto;margin-top:10px;border-radius:8px;border:1px solid var(--dsw-alias-border-inverted,rgba(0,0,0,.06))}' +
    '@media (min-width:1024px){.disguise-search-shot{cursor:zoom-in}}' +
    // 截图放大：点击任意位置或关闭按钮收起，Esc 也可收起
    '.disguise-zoom{position:fixed;inset:0;z-index:1600;display:flex;align-items:center;justify-content:center;padding:4vh 4vw;background:rgba(8,10,14,.78);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);opacity:0;pointer-events:none;transition:opacity .18s}' +
    '.disguise-zoom.is-open{opacity:1;pointer-events:auto}' +
    '.disguise-zoom-img{max-width:100%;max-height:100%;border-radius:8px;background:#fff;box-shadow:0 18px 60px rgba(0,0,0,.45);cursor:zoom-out}' +
    '.disguise-zoom-close{position:absolute;top:18px;right:18px;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;color:#fff;background:rgba(255,255,255,.14);cursor:pointer;transition:background .15s}' +
    '.disguise-zoom-close:hover{background:rgba(255,255,255,.26)}' +
    '.disguise-search-mask{display:none}' +
    '@media (max-width:1023px){' +
    '.disguise-search._233f913{position:absolute;top:20px;right:0;bottom:0;left:0;width:100vw;max-width:none;margin:0;border:0;border-radius:24px 24px 0 0;background:var(--dsw-alias-bg-base,#fff);overflow:hidden;flex:none;z-index:1300;transform:translateY(100%);transition:transform .26s cubic-bezier(.22,.61,.36,1)}' +
    // 官方 <768 的规则会以三连类名匹配并置 z-index:1000，这里用同等权重压过它，保证盖住遮罩
    '.disguise-search.disguise-search._233f913{z-index:1400}' +
    '.disguise-search._233f913._4771b62,.disguise-search._233f913._27fc06b{transform:translateY(0)}' +
    '.disguise-search._233f913._6c15980{display:none!important}' +
    '.disguise-search-mask.is-open{display:block;position:fixed;inset:0;z-index:1290;background:rgba(0,0,0,.35)}' +
    '}' +
    '.ds-virtual-list-visible-items ._11d6b3a .ds-button{opacity:1!important}' +
    '.ds-virtual-list-visible-items ._11d6b3a{margin-top:4px}' +
    '.ds-assistant-message-main-content .pdf-img{margin:16px 0;max-width:100%}' +
    '.ds-assistant-message-main-content .pdf-img img{max-width:100%;height:auto;border-radius:8px}' +
    '.ds-assistant-message-main-content .pdf-img figcaption{color:var(--dsw-alias-label-tertiary,#8b8b8b);font-size:12px;text-align:center;margin-top:6px}' +
    '.ds-assistant-message-main-content .pdf-list{padding-left:22px;list-style:disc}' +
    '.ds-assistant-message-main-content .pdf-list li{margin:6px 0;line-height:1.8}' +
    // 表格可能比正文宽：交给 .table-wrap 横向滚动，底部露出细滚动条（对齐官方表格容器 width:max-content + overflow-x:auto）
    '.ds-assistant-message-main-content .table-wrap{margin:16px 0;overflow-x:auto;overflow-y:hidden}' +
    // Chrome 一旦写了 scrollbar-width 就会忽略 ::-webkit-scrollbar 并退回悬浮滚动条，标准属性只留给 Firefox
    '@supports (-moz-appearance:none){.ds-assistant-message-main-content .table-wrap{scrollbar-width:thin;scrollbar-color:rgba(0,0,0,.18) transparent}body[data-ds-dark-theme] .ds-assistant-message-main-content .table-wrap{scrollbar-color:rgba(255,255,255,.22) transparent}}' +
    '.ds-assistant-message-main-content .table-wrap::-webkit-scrollbar{height:6px}' +
    '.ds-assistant-message-main-content .table-wrap::-webkit-scrollbar-track{background:transparent}' +
    '.ds-assistant-message-main-content .table-wrap::-webkit-scrollbar-thumb{background:rgba(0,0,0,.18);border-radius:3px}' +
    '.ds-assistant-message-main-content .table-wrap::-webkit-scrollbar-thumb:hover{background:rgba(0,0,0,.32)}' +
    'body[data-ds-dark-theme] .ds-assistant-message-main-content .table-wrap{scrollbar-color:rgba(255,255,255,.22) transparent}' +
    'body[data-ds-dark-theme] .ds-assistant-message-main-content .table-wrap::-webkit-scrollbar-thumb{background:rgba(255,255,255,.22)}' +
    '.ds-assistant-message-main-content .table-wrap:not(:has(th:nth-child(4),td:nth-child(4))) table{width:100%;max-width:unset}' +
    '.ds-assistant-message-main-content .code-block{margin:16px 0;background:var(--dsw-alias-markdown-code-block,#fafafa);border-radius:12px;overflow:hidden}' +
    '.ds-assistant-message-main-content .code-bar{display:flex;align-items:center;height:34px;padding:0 14px;background:var(--dsw-alias-markdown-code-block-banner,#f3f4f6)}' +
    '.ds-assistant-message-main-content .code-dots{display:none}' +
    '.ds-assistant-message-main-content .code-lang{font-family:var(--ds-font-family-code);font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary,#383a42);text-transform:lowercase;letter-spacing:0}' +
    '.ds-assistant-message-main-content .code-copy{margin-left:auto;border:0;background:transparent;color:var(--dsw-alias-label-secondary,#8b8b8b);font-size:12px;padding:4px 8px;border-radius:6px;cursor:pointer}' +
    '.ds-assistant-message-main-content .code-copy:hover{background:rgba(0,0,0,.05);color:var(--dsw-alias-label-primary,#383a42)}' +
    '.ds-assistant-message-main-content .code-block pre{margin:0;padding:16px;overflow-x:auto;background:transparent;font-family:var(--ds-font-family-code);font-size:13px;line-height:1.6}' +
    // 答案 HTML 里的 <pre class="pyg"><code> 会被 DeepSeek 的 .ds-markdown code{display:inline-flex} 吃掉换行，必须还原成块级 pre
    '.ds-assistant-message-main-content .code-block pre code{display:block;white-space:pre-wrap;word-break:break-all;background:none;padding:0;border-radius:0;font-family:var(--ds-font-family-code);font-size:13px!important;line-height:1.6}' +
    '.ds-assistant-message-main-content .pyg .c,.ds-assistant-message-main-content .pyg .ch,.ds-assistant-message-main-content .pyg .cm,.ds-assistant-message-main-content .pyg .c1,.ds-assistant-message-main-content .pyg .cs,.ds-assistant-message-main-content .pyg .cp,.ds-assistant-message-main-content .pyg .cpf,.ds-assistant-message-main-content .pyg .cn{color:#a0a1a7;font-style:italic}' +
    '.ds-assistant-message-main-content .pyg .k,.ds-assistant-message-main-content .pyg .kc,.ds-assistant-message-main-content .pyg .kd,.ds-assistant-message-main-content .pyg .kn,.ds-assistant-message-main-content .pyg .kp,.ds-assistant-message-main-content .pyg .kr{color:#a626a4}' +
    '.ds-assistant-message-main-content .pyg .kt,.ds-assistant-message-main-content .pyg .nc,.ds-assistant-message-main-content .pyg .nn,.ds-assistant-message-main-content .pyg .ne{color:#b76b01}' +
    '.ds-assistant-message-main-content .pyg .s,.ds-assistant-message-main-content .pyg .s1,.ds-assistant-message-main-content .pyg .s2,.ds-assistant-message-main-content .pyg .sa,.ds-assistant-message-main-content .pyg .sb,.ds-assistant-message-main-content .pyg .sc,.ds-assistant-message-main-content .pyg .dl,.ds-assistant-message-main-content .pyg .sd,.ds-assistant-message-main-content .pyg .sh,.ds-assistant-message-main-content .pyg .si,.ds-assistant-message-main-content .pyg .sx,.ds-assistant-message-main-content .pyg .sr,.ds-assistant-message-main-content .pyg .ss{color:#50a14f}' +
    '.ds-assistant-message-main-content .pyg .se{color:#b76b01}' +
    '.ds-assistant-message-main-content .pyg .m,.ds-assistant-message-main-content .pyg .mb,.ds-assistant-message-main-content .pyg .mf,.ds-assistant-message-main-content .pyg .mh,.ds-assistant-message-main-content .pyg .mi,.ds-assistant-message-main-content .pyg .mo,.ds-assistant-message-main-content .pyg .no{color:#b76b01}' +
    '.ds-assistant-message-main-content .pyg .nf,.ds-assistant-message-main-content .pyg .fm,.ds-assistant-message-main-content .pyg .nb,.ds-assistant-message-main-content .pyg .bp,.ds-assistant-message-main-content .pyg .nd{color:#4078f2}' +
    '.ds-assistant-message-main-content .pyg .nv,.ds-assistant-message-main-content .pyg .vc,.ds-assistant-message-main-content .pyg .vg,.ds-assistant-message-main-content .pyg .vi,.ds-assistant-message-main-content .pyg .nl{color:#4078f2}' +
    '.ds-assistant-message-main-content .pyg .na,.ds-assistant-message-main-content .pyg .nt{color:#b76b01}' +
    '.ds-assistant-message-main-content .pyg .o,.ds-assistant-message-main-content .pyg .ow{color:#4078f2}' +
    '.ds-assistant-message-main-content .pyg .p{color:#383a42}' +
    '.ds-assistant-message-main-content .pyg .gi{color:#50a14f}' +
    '.ds-assistant-message-main-content .pyg .gd{color:#e45649}' +
    '.ds-assistant-message-main-content .pyg .gh,.ds-assistant-message-main-content .pyg .gu,.ds-assistant-message-main-content .pyg .gs{color:#e45649;font-weight:600}' +
    '.ds-assistant-message-main-content .pyg .err{color:#e45649}' +
    '.disguise-tip{position:fixed;z-index:2000;padding:6px 10px;border-radius:8px;background:rgba(28,30,35,.92);color:#fff;font-size:12px;line-height:1.4;white-space:nowrap;pointer-events:none;opacity:0;transform:translate(-50%,-100%);transition:opacity .12s}' +
    '.disguise-tip.show{opacity:1}' +
    // 右侧快速跳转：收起时只露小横线，悬浮展开成 240px 面板；高度由条目数量决定，不留空白
    '.disguise-nav{position:fixed;top:50%;right:16px;transform:translateY(-50%);width:34px;height:auto;max-height:60vh;display:none;justify-content:flex-end;align-items:center;z-index:1000;user-select:none;transition:width .2s}' +
    '.disguise-nav.is-open{width:240px}' +
    '.disguise-nav-bg{position:absolute;top:0;right:0;bottom:0;z-index:-1;width:34px;border-radius:16px;background:rgba(255,255,255,.8);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}' +
    '.disguise-nav-panel{position:relative;flex:0 0 240px;display:flex;flex-direction:column;width:240px;max-height:60vh;border:1px solid transparent;border-radius:16px;overflow:hidden;pointer-events:none;transition:background .2s,box-shadow .2s}' +
    '.disguise-nav.is-open .disguise-nav-panel{pointer-events:auto;background:var(--dsw-alias-bg-layer-1,#fff);box-shadow:var(--dsw-shadow-lv3,0 4px 16px rgba(0,0,0,.08));border-color:var(--dsw-alias-border-inverted,rgba(0,0,0,.06))}' +
    '.disguise-nav-list{max-height:calc(60vh - 30px);overflow-y:auto;padding:15px 0 15px 24px;scrollbar-width:none}' +
    '.disguise-nav-list::-webkit-scrollbar{display:none}' +
    '.disguise-nav-item{display:flex;align-items:center;justify-content:flex-end;width:calc(100% - 6px);height:30px;margin-right:8px;line-height:20px;color:var(--dsw-alias-label-tertiary,#8b8b8b);cursor:pointer}' +
    '.disguise-nav-item:hover{color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-nav-title{margin-right:12px;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0;transition:opacity .1s,color .2s}' +
    '.disguise-nav.is-open .disguise-nav-title{opacity:1}' +
    '.disguise-nav-item.is-active .disguise-nav-title{color:var(--dsw-alias-brand-text,#4d6bfe);font-weight:500}' +
    '.disguise-nav-dash{display:flex;flex-shrink:0;align-items:center;justify-content:center;width:16px;height:20px}' +
    '.disguise-nav-dash i{display:block;width:8px;height:2px;border-radius:4px;background:var(--dsw-alias-border-l4,#d9d9d9);transition:background-color .2s}' +
    '.disguise-nav-item:hover .disguise-nav-dash i{background:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-nav-item.is-active .disguise-nav-dash i{background:var(--dsw-alias-brand-text,#4d6bfe);transform:scale(1.5)}' +
    // 搜索结果侧栏打开时收起快速跳转，避免它压到侧栏上
    'body.disguise-search-open .disguise-nav{opacity:0!important;pointer-events:none!important}' +
    'body.disguise-search-open .disguise-nav.is-open{opacity:0!important}' +
    '@media not all and (min-width:768px){.disguise-nav{display:none!important}' +
    // 移动端：自带展开按钮在顶栏，隐藏桌面用的悬浮按钮；遮罩只在抽屉展开时出现
    '.disguise-expand{display:none!important}' +
    '._4cbcd96{opacity:0!important;pointer-events:none!important}' +
    'body.disguise-sider-open ._4cbcd96{opacity:1!important;pointer-events:auto!important}' +
    // 顶栏重排：汉堡贴左、标题吃掉剩余宽度、右侧两个按钮统一 44px 且垂直居中
    '._1aa2651{width:auto!important;flex:1 1 auto!important;padding:8px 6px!important}' +
    '._2be88ba{align-items:center!important}' +
    '._9986c0c{flex:1 1 auto;min-width:0;max-width:none!important;margin:0 8px!important}' +
    '._19943ce,._348bebe{display:none!important}' +
    '._1aa2651>.ds-button{width:44px!important;height:44px!important;flex:0 0 44px}' +
    '._57370c5{align-self:center;width:44px!important;height:44px!important;min-width:44px;margin:0 6px 0 2px!important;display:flex;align-items:center;justify-content:center}' +
    '._1aa2651 .ds-button,._57370c5{cursor:pointer}}';
  document.head.appendChild(styleFix);

  var chatStyle = document.createElement('style');
  chatStyle.textContent =
    '._52c986b.disguise-stop .ds-button__icon svg{display:none}' +
    '._52c986b.disguise-stop .ds-button__icon::after{content:"";display:block;width:11px;height:11px;border-radius:2px;background:currentColor}' +
    '.ds-virtual-list.disguise-new-chat{display:flex!important;flex-direction:column!important;justify-content:center!important;align-items:center!important;padding:0 24px 72px!important}' +
    '.ds-virtual-list.disguise-new-chat ._871cbca{position:static!important;width:min(720px,100%);height:auto;margin:0!important;flex:none}' +
    '.ds-virtual-list.disguise-new-chat ._0fcaa63{display:none}' +
    '.disguise-new-chat-hero{position:fixed;z-index:900;display:flex;align-items:center;justify-content:center;gap:10px;transform:translateX(-50%);font-size:24px;font-weight:600;line-height:1.4;color:var(--dsw-alias-label-primary,#1f2329);white-space:nowrap;pointer-events:none;text-align:center}' +
    '.disguise-hero-logo{display:inline-flex;align-items:center;justify-content:center;flex:none}' +
    '.disguise-hero-logo svg{display:block;width:30px;height:22px}' +
    // 真实对话：思考与工具步骤时间线（对齐 /chat 的 ReplyArea）
    '.disguise-process{margin:0 0 10px;font-size:14px;line-height:1.75;color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-process-head{display:flex;align-items:center;gap:6px;min-height:34px;margin-bottom:2px;cursor:pointer;user-select:none;color:var(--dsw-alias-label-secondary,#6b7280);font-size:14px;transition:color .2s}' +
    '.disguise-process-head:hover{color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-process-icon{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;color:var(--dsw-alias-brand-primary,#4d6bfe)}' +
    '.disguise-process-title{font-weight:400}' +
    '.disguise-process-title.is-shimmer{background:linear-gradient(90deg,#8b8b8b 0%,#8b8b8b 40%,#c9c9c9 50%,#8b8b8b 60%,#8b8b8b 100%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:disguise-shimmer 2s ease-out infinite}' +
    '@keyframes disguise-shimmer{from{background-position:100% 0}to{background-position:0 0}}' +
    '.disguise-process-chevron{display:inline-flex;transition:transform .18s}' +
    '.disguise-process.has-head:not(.is-open) .disguise-process-chevron{transform:rotate(-90deg)}' +
    '.disguise-process.has-head:not(.is-open) .disguise-process-body{display:none}' +
    '.disguise-process-body{display:flex;flex-direction:column;gap:0}' +
    '.disguise-step{position:relative;display:block;padding:5px 0 5px 22px;color:var(--dsw-alias-label-secondary,#6b7280)}' +
    '.disguise-step::after,.disguise-tool::after{content:"";position:absolute;left:7px;top:31px;width:1px;height:calc(100% - 24px);background-color:var(--dsw-alias-label-dimmed,#e5e6eb)}' +
    '.disguise-step.is-last::after,.disguise-tool.is-last::after{height:calc(100% - 32px)}' +
    '.disguise-step-dot{position:absolute;top:9px;left:0;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px}' +
    '.disguise-step-dot i{width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-label-tertiary,#9aa0a6)}' +
    '.disguise-step-dot.is-active i{background:var(--dsw-alias-brand-primary,#4d6bfe);animation:disguise-pulse 1.5s linear infinite}' +
    '@keyframes disguise-pulse{0%{transform:scale(1)}40%{transform:scale(1.3)}60%{transform:scale(1.3)}100%{transform:scale(1)}}' +
    '.disguise-step-text{min-width:0;color:var(--dsw-alias-label-secondary,#6b7280);overflow-wrap:anywhere}' +
    '.disguise-step-text p{margin:0 0 8px}' +
    '.disguise-step-text p:last-child{margin-bottom:0}' +
    '.disguise-step-text ul,.disguise-step-text ol{margin:0 0 8px;padding-left:20px}' +
    '.disguise-tool{position:relative;display:flex;padding:5px 0;color:var(--dsw-alias-label-secondary,#6b7280);font-size:14px}' +
    '.disguise-tool.is-clickable{width:fit-content;max-width:100%;border-radius:100px;cursor:pointer}' +
    '.disguise-tool.is-clickable:hover{color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-tool-icon{display:flex;flex:none;align-items:center;justify-content:center;width:16px;height:16px;margin:4px 6px 0 0;color:var(--dsw-alias-label-tertiary,#8b8b8b)}' +
    '.disguise-tool-icon svg{width:14px;height:14px}' +
    '.disguise-tool-body{display:flex;flex-wrap:wrap;align-items:center;row-gap:6px;width:calc(100% - 22px);min-width:0;overflow:hidden}' +
    '.disguise-tool-text{display:inline-block;margin-right:6px;font-size:14px;font-variant-numeric:tabular-nums}' +
    '.disguise-tool-text.is-shimmer{background:linear-gradient(90deg,#8b8b8b 0%,#8b8b8b 40%,#c9c9c9 50%,#8b8b8b 60%,#8b8b8b 100%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:disguise-shimmer 2s ease-out infinite}' +
    '.disguise-tool-link{display:inline-flex;align-items:center;max-width:100%;margin-right:6px;white-space:nowrap;color:var(--dsw-alias-label-secondary,#6b7280);font-size:13px;text-decoration-line:underline;text-decoration-style:dotted;text-decoration-color:var(--dsw-alias-label-caption,#c0c4cc);text-underline-offset:4px;transition:color .2s}' +
    '.disguise-tool-link:hover{color:var(--dsw-alias-label-primary,#1f2329);text-decoration-color:var(--dsw-alias-label-tertiary,#9aa0a6)}' +
    '.disguise-tool-link-text{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.disguise-tool-link-arrow{position:relative;bottom:1px;margin-left:2px;font-size:11px;opacity:.8}' +
    '.disguise-tool-chip{display:inline-flex;align-items:center;max-width:540px;height:20px;margin-right:4px;padding:0 5px;border-radius:6px;background:var(--dsw-alias-markdown-tag,#f2f4f7);font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary,#6b7280);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.disguise-tool-logos,.disguise-sources-logos{display:inline-flex;align-items:center}' +
    '.disguise-tool-logos .disguise-favicon{margin-left:-4px;border:2px solid var(--dsw-alias-bg-base,#fff)}' +
    '.disguise-tool-logos .disguise-favicon:first-child{margin-left:0}' +
    '.disguise-favicon{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;flex:none;border-radius:50%;overflow:hidden;background:#eef1f5;color:#5b6472;font-size:9px;font-weight:600;object-fit:cover}' +
    '.disguise-site-fallback{line-height:1}' +
    '.disguise-sources{display:inline-flex;align-items:center;gap:8px;margin-top:14px;padding:5px 12px 5px 8px;width:max-content;max-width:100%;border:1px solid var(--dsw-alias-border-inverted,rgba(0,0,0,.08));border-radius:999px;background:var(--dsw-alias-bg-layer-1,#fff);font-size:13px;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer}' +
    '.disguise-sources:hover{background:var(--dsw-alias-bg-layer-2,#f7f8fa);color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-sources-logos .disguise-favicon{margin-left:-5px;border:2px solid var(--dsw-alias-bg-base,#fff)}' +
    '.disguise-sources-logos .disguise-favicon:first-child{margin-left:0}' +
    '.disguise-cite{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;margin:0 2px;padding:0 4px;border-radius:8px;background:rgba(77,107,254,.1);color:#4d6bfe;font-size:10px;font-weight:600;line-height:1;vertical-align:super;cursor:pointer}' +
    // 搜索结果侧栏里的网页卡片
    '.disguise-source{display:block;padding:12px 8px;border-radius:10px;color:inherit;text-decoration:none}' +
    '.disguise-source:hover{background:var(--dsw-alias-bg-layer-2,#f7f8fa)}' +
    '.disguise-source-meta{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-tertiary,#8b8b8b)}' +
    '.disguise-source-logo{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;flex:none;border-radius:50%;overflow:hidden;background:#eef1f5;color:#5b6472;font-size:9px;font-weight:600;object-fit:cover}' +
    '.disguise-source-site{max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.disguise-source-sep{width:2px;height:2px;border-radius:50%;background:currentColor;opacity:.6}' +
    '.disguise-source-index{margin-left:auto;color:var(--dsw-alias-label-tertiary,#b0b0b0)}' +
    '.disguise-source-title{margin-top:6px;font-size:14px;font-weight:600;line-height:1.5;color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-source-snippet{margin-top:4px;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-tertiary,#8b8b8b);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
    // 会话搜索弹窗
    '.disguise-cs-mask{position:fixed;inset:0;z-index:1900;background:rgba(0,0,0,.28);opacity:0;pointer-events:none;transition:opacity .16s}' +
    '.disguise-cs-mask.is-open{opacity:1;pointer-events:auto}' +
    '.disguise-cs{position:fixed;left:50%;top:64px;z-index:1910;width:min(560px,calc(100vw - 32px));max-height:min(430px,72vh);display:none;flex-direction:column;transform:translateX(-50%);border-radius:16px;background:var(--dsw-alias-bg-layer-1,#fff);border:1px solid var(--dsw-alias-border-inverted,rgba(0,0,0,.06));box-shadow:0 18px 50px rgba(0,0,0,.18);overflow:hidden}' +
    '.disguise-cs.is-open{display:flex}' +
    '.disguise-cs-bar{display:flex;align-items:center;gap:10px;height:52px;padding:0 16px;border-bottom:1px solid var(--dsw-alias-border-inverted,rgba(0,0,0,.06))}' +
    '.disguise-cs-icon{display:inline-flex;color:var(--dsw-alias-label-tertiary,#8b8b8b)}' +
    '.disguise-cs-input{flex:1 1 auto;min-width:0;border:0;outline:0;background:transparent;font-family:inherit;font-size:14px;color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-cs-close{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:0;border-radius:50%;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8b8b);cursor:pointer}' +
    '.disguise-cs-close:hover{background:rgba(0,0,0,.05);color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-cs-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}' +
    '.disguise-cs-list{padding:6px}' +
    '.disguise-cs-item{display:flex;gap:12px;padding:10px 12px;border-radius:10px;cursor:pointer}' +
    '.disguise-cs-item:hover,.disguise-cs-item:focus-visible{background:var(--dsw-alias-bg-layer-2,#f5f6f8);outline:none}' +
    '.disguise-cs-avatar{flex:none;display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#eef1f5;color:#5b6472}' +
    '.disguise-cs-main{flex:1 1 auto;min-width:0}' +
    '.disguise-cs-top{display:flex;align-items:center;gap:10px}' +
    '.disguise-cs-title{flex:1 1 auto;min-width:0;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,#1f2329);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.disguise-cs-time{flex:none;font-size:12px;color:var(--dsw-alias-label-tertiary,#8b8b8b)}' +
    '.disguise-cs-snippet{margin-top:3px;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-tertiary,#8b8b8b);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}' +
    '.disguise-cs-snippet mark{background:transparent;color:var(--dsw-alias-label-primary,#1f2329);font-weight:600}' +
    '.disguise-cs-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:220px;color:var(--dsw-alias-label-tertiary,#8b8b8b);font-size:13px}' +
    '.disguise-cs-empty-icon svg{width:22px;height:22px}' +
    'body.disguise-cs-open .disguise-nav{opacity:0!important;pointer-events:none!important}' +
    '.disguise-msg-flash{animation:disguise-flash 1.6s ease}' +
    '@keyframes disguise-flash{0%,100%{background:transparent}20%,60%{background:rgba(77,107,254,.06)}}' +
    '.disguise-loading{padding:24px 0;color:var(--dsw-alias-label-tertiary,#8b8b8b)}' +
    '.disguise-pending{color:var(--dsw-alias-label-tertiary,#8b8b8b);animation:disguise-pulse 1.4s ease-in-out infinite}' +
    '@keyframes disguise-pulse{0%,100%{opacity:.45}50%{opacity:1}}' +
    '.disguise-error{margin-top:10px;color:#d64545;font-size:13px;line-height:1.7}' +
    '.disguise-thought{margin:0 0 14px;padding:10px 12px;border-radius:12px;background:var(--dsw-alias-bg-layer-2,#f7f8fa);border:1px solid var(--dsw-alias-border-inverted,rgba(0,0,0,.06));font-size:13px;line-height:1.7;color:var(--dsw-alias-label-secondary,#6b7280)}' +
    '.disguise-thought-head{cursor:pointer;display:flex;align-items:center;gap:6px;user-select:none}' +
    '.disguise-thought-body{display:none;margin-top:8px;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-tertiary,#8b8b8b)}' +
    '.disguise-thought.is-open .disguise-thought-body{display:block}' +
    '.disguise-versions{display:flex;align-items:center;gap:2px;margin-top:8px;color:var(--dsw-alias-label-tertiary,#8b8b8b);font-size:12px}' +
    '.disguise-versions button{border:0;background:transparent;color:inherit;font-size:16px;line-height:1;padding:2px 6px;border-radius:5px;cursor:pointer}' +
    '.disguise-versions button:hover:not(:disabled){background:rgba(0,0,0,.05);color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-versions button:disabled{opacity:.35;cursor:default}' +
    '.disguise-msg-files{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}' +
    '.disguise-file-chip{display:flex;align-items:center;gap:8px;max-width:240px;padding:8px 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-inverted,rgba(0,0,0,.08));background:var(--dsw-alias-bg-layer-1,#fff);font-size:13px;color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-file-chip img{width:40px;height:40px;object-fit:cover;border-radius:6px;flex:none}' +
    '.disguise-file-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.disguise-msg-quotes{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}' +
    '.disguise-quote-card{max-width:280px;padding:8px 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-inverted,rgba(0,0,0,.08));background:var(--dsw-alias-bg-layer-1,#fff);font-size:12px;line-height:1.6}' +
    '.disguise-quote-title{font-weight:600;color:var(--dsw-alias-label-primary,#1f2329);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.disguise-quote-text{margin-top:4px;color:var(--dsw-alias-label-tertiary,#8b8b8b);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.disguise-composer-extra{display:none;flex-wrap:wrap;gap:8px;padding:8px 2px 0;align-items:flex-start}' +
    '.disguise-draft-quote,.disguise-draft-file{position:relative;display:flex;align-items:center;gap:8px;max-width:320px;padding:7px 30px 7px 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-inverted,rgba(0,0,0,.08));background:var(--dsw-alias-bg-layer-2,#f7f8fa);font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-draft-quote{flex-direction:column;align-items:flex-start;gap:2px}' +
    '.disguise-draft-title{font-weight:600;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.disguise-draft-text{color:var(--dsw-alias-label-tertiary,#8b8b8b);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.disguise-draft-file span{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.disguise-draft-file.is-loading{color:var(--dsw-alias-label-tertiary,#8b8b8b)}' +
    '.disguise-draft-close{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:22px;height:22px;border:0;border-radius:50%;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8b8b);font-size:16px;line-height:1;cursor:pointer}' +
    '.disguise-draft-close:hover{background:rgba(0,0,0,.06);color:var(--dsw-alias-label-primary,#1f2329)}' +
    '.disguise-ask-ai{position:fixed;z-index:1500;align-items:center;justify-content:center;height:32px;padding:0 12px;border-radius:16px;background:#4d6bfe;color:#fff;font-size:13px;line-height:1;cursor:pointer;box-shadow:0 6px 18px rgba(77,107,254,.32);user-select:none;transform:translateX(-50%)}' +
    '.disguise-menu{position:fixed;z-index:1700;min-width:120px;padding:6px;border-radius:10px;background:var(--dsw-alias-bg-layer-1,#fff);box-shadow:0 10px 30px rgba(0,0,0,.18);border:1px solid var(--dsw-alias-border-inverted,rgba(0,0,0,.06))}' +
    '.disguise-menu button{display:block;width:100%;padding:8px 12px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary,#1f2329);font-size:13px;text-align:left;cursor:pointer}' +
    '.disguise-menu button:hover{background:rgba(0,0,0,.05)}' +
    '.disguise-toast{position:fixed;left:50%;bottom:96px;z-index:1800;transform:translate(-50%,12px);padding:9px 14px;border-radius:10px;background:rgba(28,30,35,.92);color:#fff;font-size:13px;line-height:1.5;opacity:0;pointer-events:none;transition:opacity .16s,transform .16s;max-width:80vw}' +
    '.disguise-toast.show{opacity:1;transform:translate(-50%,0)}' +
    '@media (max-width:767px){.disguise-ask-ai{height:34px;font-size:13px}.disguise-msg-quotes,.disguise-msg-files{gap:6px}.disguise-new-chat-hero{font-size:20px;gap:8px}.disguise-hero-logo svg{width:24px;height:18px}.ds-virtual-list.disguise-new-chat{padding:0 16px 48px!important}.disguise-cs{top:16px;width:calc(100vw - 24px);max-height:70vh}.disguise-cs-snippet{-webkit-line-clamp:2}}';
  document.head.appendChild(chatStyle);

  var toastEl = document.createElement('div');
  toastEl.className = 'disguise-toast';
  document.body.appendChild(toastEl);
  var toastTimer = 0;

  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  var tip = document.createElement('div');
  tip.className = 'disguise-tip';
  document.body.appendChild(tip);

  function showTip(el) {
    var text = el.getAttribute('data-tip');
    if (!text) return;
    tip.textContent = text;
    var rect = el.getBoundingClientRect();
    tip.style.left = Math.round(rect.left + rect.width / 2) + 'px';
    tip.style.top = Math.round(rect.top - 6) + 'px';
    tip.classList.add('show');
  }

  function hideTip() {
    tip.classList.remove('show');
  }

  document.addEventListener('mouseover', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
    if (el) showTip(el);
  });
  document.addEventListener('mouseout', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
    if (el) hideTip();
  });
  document.addEventListener('click', hideTip, true);

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-code-copy]') : null;
    if (!btn) return;
    e.preventDefault();
    var block = btn.closest('.code-block, .md-code-block');
    var pre = block ? block.querySelector('pre') : null;
    if (!pre) return;
    copyText(pre.textContent, function (ok) { flashCopyLabel(btn, ok); });
  });

  function flashCopyLabel(btn, ok) {
    var target = btn.querySelector('.code-info-button-text') || btn;
    if (target.dataset.copying === '1') return;
    target.dataset.copying = '1';
    var original = target.textContent;
    target.textContent = ok ? '已复制' : '复制失败';
    window.setTimeout(function () {
      target.textContent = original;
      delete target.dataset.copying;
    }, 1600);
  }
  window.addEventListener('scroll', hideTip, true);

  items.style.minHeight = '0';
  items.style.paddingTop = '20px';
  items.style.paddingBottom = '40px';

  chat.learningAt = Date.now();
  try { localStorage.setItem(LEARNING_KEY, String(chat.learningAt)); } catch (err) { /* 隐私模式 */ }
  renderSidebar();
  renderLearning();
  setHeaderTitle(LEARNING);
  setActiveLink('learning');
  if (!SELFTEST) loadQueue();
  loadChatSessions();

  // 移动端默认收起抽屉；桌面端沿用上次的收起偏好
  function applySidebarDefault() {
    if (isMobile()) {
      setCollapsed(true, false);
      return;
    }
    try {
      setCollapsed(localStorage.getItem(collapseKey) === '1', false);
    } catch (err) { /* 忽略隐私模式限制 */ }
  }
  applySidebarDefault();
  var onViewportChange = function () { applySidebarDefault(); };
  if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', onViewportChange);
  else if (mobileQuery.addListener) mobileQuery.addListener(onViewportChange);

  if (/[?&]selftest=1/.test(location.search)) {
    window.__selfTest = function () {
      var out = [];
      var start = state.qIndex;
      function ok(name, cond) { out.push((cond ? 'PASS ' : 'FAIL ') + name); }
      ok('initial idle', state.phase === 'idle');
      ok('send disabled', sendBtn.classList.contains('ds-button--disabled'));
      ok('demo rendered', visible.children.length === 4);
      attachBtn.click();
      ok('attach fills question', input.value === QS[start].title);
      ok('phase filled', state.phase === 'filled');
      attachBtn.click();
      ok('attach ignored when filled', state.phase === 'filled');
      sendBtn.click();
      ok('answer rendered', state.phase === 'answered');
      ok('input cleared', input.value === '');
      var bars = visible.querySelectorAll('._0a3d93b[data-rated]');
      ok('rate bar present', bars.length === 1);
      var before = state.qIndex;
      visible.querySelector('[data-rate="4"]').click();
      ok('rate bar kept', visible.querySelectorAll('._0a3d93b[data-rated]').length === 1);
      ok('rate selected', visible.querySelectorAll('.is-rated').length === 1);
      ok('rate resets', state.phase === 'idle');
      ok('question advanced', state.qIndex === (before + 1) % QS.length);
      visible.querySelector('[data-rate="2"]').click();
      ok('reselect keeps one', visible.querySelectorAll('.is-rated').length === 1);
      ok('reselect no advance', state.qIndex === (before + 1) % QS.length);
      attachBtn.click();
      ok('attach next question', input.value === QS[(start + 1) % QS.length].title);
      return out.join('\n');
    };
  }
})();
