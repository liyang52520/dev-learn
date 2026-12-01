/* 伪装学习页的共享运行时：常量、状态对象、DOM 引用，以及跨模块可见的全局注册。
 *
 * 各功能模块不再互相 import，而是在文件末尾把声明挂到 globalThis：
 * 页面是一个独立的官方 DOM 快照，函数之间调用关系密集，显式 import 图会非常碎；
 * 统一注册后，模块间调用与拆分前保持在同一个作用域，行为不变。
 */
import { LEARN_QUESTIONS } from "../data.js";
import { DisguiseChat as chatApiRef } from "./chat-core.js";

export const QS = LEARN_QUESTIONS || [];
export const LEARNING = "windows怎么安装opencode tui";
export const SELFTEST = location.search.indexOf("selftest=1") !== -1;
export const LEARNING_KEY = "disguise-learning-updated";

export const DISGUISE_PATH = (function () {
  var i = location.pathname.indexOf("/disguise");
  return i === -1
    ? "/disguise"
    : location.pathname.slice(i).replace(/\/+$/, "") || "/disguise";
})();

// 站点可能部署在子路径（如 /dev-learn/disguise/），接口要跟着前缀走
export const BASE = (function () {
  var i = location.pathname.indexOf("/disguise");
  return i === -1 ? "/" : location.pathname.slice(0, i + 1);
})();

export const visible = document.querySelector(".ds-virtual-list-visible-items");
export const items = document.querySelector(".ds-virtual-list-items");
export const scroller = document.querySelector(".ds-virtual-list");
export const userTpl = document
  .querySelector('[data-virtual-list-item-key="1"]')
  .cloneNode(true);
export const aiTpl = document
  .querySelector('[data-virtual-list-item-key="2"]')
  .cloneNode(true);
export const codeTpl = aiTpl.querySelector(".md-code-block");
export const input = document.querySelector("textarea._27c9245");
export const inputMirror = document.querySelector(".b13855df");
export const sendBtn = document.querySelector("._52c986b");
export const attachBtn = document.querySelector(".f02f0e25");
export const attachInput = attachBtn
  ? attachBtn.querySelector('input[type="file"]')
  : null;
export const sider = document.querySelector(".dc04ec1d");
export const collapseBtn = document.querySelector("._7d1f5e2");
export const shareBtn = document.querySelector("._57370c5");
export const titleNodes = document.querySelectorAll(".d00ed9c9, .e37a04e4");

export const state = { view: "learning", phase: "idle", qIndex: 2 };
export const chat = {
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
  removed: {},
};
export const review = {
  ready: false,
  loading: false,
  pending: null,
  cards: [],
  card: null,
  emptyNotified: false,
  clientId: "disguise-" + Math.random().toString(36).slice(2, 12),
};

// 未登录跳转只允许触发一次；跨模块共享，所以放进对象而不是独立的可变变量
export const auth = { redirecting: false };
// 流式输出的代次：换会话/换题时自增，旧动画据此停止
export const streamState = { seq: 0 };
// 是否跟随滚动到底部；用户往上翻后停止跟随
export const stick = { on: true };

export const DEMO = [
  { me: true, text: "windows怎么安装opencode tui" },
  {
    me: false,
    text: "在 Windows 上安装 OpenCode 的 TUI（终端界面）主要有以下几种方式。其中，**官方最推荐使用 WSL（Windows Subsystem for Linux）**，因为它能提供最佳的性能和完整的功能兼容性。\n### 方式一：通过 WSL 安装（官方推荐）\n这是在 Windows 上获得最完整、最稳定体验的方式。\n1. **安装 WSL**：如果尚未安装，请以管理员身份打开 PowerShell，运行 `wsl --install`，然后根据提示重启电脑。\n2. **进入 WSL 终端**：在开始菜单中打开安装好的 Linux 发行版（如 Ubuntu），或直接在终端输入 `wsl` 进入。\n3. **运行安装脚本**：在 WSL 终端中执行官方的一键安装脚本：\n```bash\ncurl -fsSL https://opencode.ai/install | bash\n```\n### 方式二：通过 npm 安装\n此方式需要你的 Windows 系统已安装 Node.js。\n```bash\nnpm install -g opencode-ai@latest\n```\n同样，安装后通过 `opencode` 命令启动。\n### 需要注意\n- **Bun 安装方式暂不完善**：官方文档指出，在 Windows 上通过 Bun 安装 OpenCode 的支持目前仍在开发中，因此暂时不推荐使用该方法。\n- **桌面版是另一种选择**：OpenCode 也提供了独立的桌面应用程序（.exe 安装包），其功能与 TUI 版完全一致。如果你更习惯图形化操作而非命令行，可以直接从官方 Releases 页面下载安装桌面版。\n安装完成后，首次运行 `opencode` 进入 TUI，通常需要输入 `/connect` 命令来连接 AI 模型提供商并配置你的 API 密钥。",
  },
  { me: true, text: "行，我先把 WSL 装上试试" },
  {
    me: false,
    text: "好，装完在 WSL 里运行 `opencode` 就行。需要继续看后面的配置，点输入框左边的附件，我按顺序往下讲。",
  },
];

export const CLOSE_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M14.1871 13.1265L13.1265 14.1872L1.81275 2.87347L2.87341 1.81281L14.1871 13.1265Z" fill="currentColor"/>' +
  '<path d="M13.1265 1.81282L14.1871 2.87348L2.8734 14.1872L1.81274 13.1265L13.1265 1.81282Z" fill="currentColor"/>' +
  "</svg>";
export const CHEVRON_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M3.5 6L8 10.5L12.5 6" stroke="currentColor" stroke-width="1.4" ' +
  'stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const SEARCH_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M11.748 6.7028C11.748 3.90104 9.47653 1.62976 6.6748 1.62956C3.87291 1.62956 1.60156 3.90091 1.60156 6.7028C1.60176 9.50453 3.87304 11.776 6.6748 11.776C9.47641 11.7759 11.7479 9.50441 11.748 6.7028ZM13.0479 6.7028C13.0477 10.2224 10.1944 13.0757 6.6748 13.0759C3.15507 13.0759 0.300977 10.2225 0.300781 6.7028C0.300781 3.18294 3.15494 0.328781 6.6748 0.328781C10.1945 0.328977 13.0479 3.18307 13.0479 6.7028Z" fill="currentColor"/>' +
  '<path d="M15.6991 14.7513L14.7792 15.6712L11.3974 12.2894L12.3173 11.3694L15.6991 14.7513Z" fill="currentColor"/></svg>';
export const THINK_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M8 1.6l1.6 4.4L14 7.6l-4.4 1.6L8 13.6 6.4 9.2 2 7.6l4.4-1.6z" stroke="currentColor" ' +
  'stroke-width="1.2" stroke-linejoin="round"/></svg>';
export const BROWSE_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<rect x="2.6" y="3.4" width="10.8" height="9.2" rx="1.6" stroke="currentColor" stroke-width="1.2"/>' +
  '<path d="M2.6 6.2h10.8" stroke="currentColor" stroke-width="1.2"/></svg>';
export const LINK_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M6.5 9.5l3-3M7 4.6l1-1a2.1 2.1 0 013 3l-1 1M9 11.4l-1 1a2.1 2.1 0 01-3-3l1-1" ' +
  'stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>';
export const CHAT_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M2.6 4.6A1.6 1.6 0 014.2 3h7.6a1.6 1.6 0 011.6 1.6v4.8a1.6 1.6 0 01-1.6 1.6H7l-3 2.2V11h-.2a1.6 1.6 0 01-1.6-1.6V4.6z" ' +
  'stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';

Object.assign(globalThis, {
  QS,
  LEARNING,
  SELFTEST,
  LEARNING_KEY,
  DISGUISE_PATH,
  BASE,
  visible,
  items,
  scroller,
  userTpl,
  aiTpl,
  codeTpl,
  input,
  inputMirror,
  sendBtn,
  attachBtn,
  attachInput,
  sider,
  collapseBtn,
  shareBtn,
  titleNodes,
  state,
  chatApi: chatApiRef,
  chat,
  review,
  auth,
  streamState,
  stick,
  DEMO,
  CLOSE_ICON,
  CHEVRON_ICON,
  SEARCH_ICON,
  THINK_ICON,
  BROWSE_ICON,
  LINK_ICON,
  CHAT_ICON,
});
