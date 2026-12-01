/* 学习页、欢迎页与真实会话的渲染。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
var welcomeHero = null;

function renderLearning() {
  streamState.seq++;
  closeSearch();
  if (chat.updateTimer) {
    window.clearTimeout(chat.updateTimer);
    chat.updateTimer = 0;
  }
  state.view = "learning";
  state.phase = "idle";
  chat.activeId = "learning";
  clearNewChatLayout();
  visible.innerHTML = "";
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
    scroller.classList.remove("disguise-new-chat");
    var hero = scroller.querySelector(".disguise-new-chat-hero");
    if (hero && hero.parentNode) hero.parentNode.removeChild(hero);
  }
  if (welcomeHero && welcomeHero.parentNode) {
    welcomeHero.parentNode.removeChild(welcomeHero);
    welcomeHero = null;
  }
  if (items) items.style.display = "";
  if (visible) visible.style.display = "";
}

// 欢迎语跟随输入框定位：固定在输入框正上方，不依赖虚拟列表的绘制
function positionWelcome() {
  if (!welcomeHero || !welcomeHero.parentNode) return;
  var composer = input.closest ? input.closest("._871cbca") : null;
  if (!composer) return;
  var rect = composer.getBoundingClientRect();
  if (!rect.width) return;
  welcomeHero.style.left = rect.left + rect.width / 2 + "px";
  welcomeHero.style.top = rect.top - 64 + "px";
}

window.addEventListener("resize", positionWelcome);

function renderWelcome() {
  visible.innerHTML = "";
  if (visible) visible.style.display = "none";
  if (items) items.style.display = "none";
  if (!scroller) return;
  scroller.classList.add("disguise-new-chat");
  scroller.scrollTop = 0;
  if (welcomeHero && welcomeHero.parentNode)
    welcomeHero.parentNode.removeChild(welcomeHero);
  var hero = document.createElement("div");
  hero.className = "disguise-new-chat-hero";
  // 官方新对话：蓝色鲸鱼 logo + 问候语横向居中
  var logoSource = document.querySelector(".e066abb8 svg");
  if (logoSource) {
    var logo = document.createElement("span");
    logo.className = "disguise-hero-logo";
    var svg = logoSource.cloneNode(true);
    svg.setAttribute("viewBox", "0 1.7 27.2 19.8");
    svg.setAttribute("width", "30");
    svg.setAttribute("height", "22");
    logo.appendChild(svg);
    hero.appendChild(logo);
  }
  var greeting = document.createElement("span");
  greeting.textContent = "你好，我能帮什么忙吗？";
  hero.appendChild(greeting);
  welcomeHero = hero;
  document.body.appendChild(hero);
  positionWelcome();
  requestAnimationFrame(positionWelcome);
  syncShareBtn();
  syncNav();
}

function renderRealSession() {
  streamState.seq++;
  closeSearch();
  if (chat.updateTimer) {
    window.clearTimeout(chat.updateTimer);
    chat.updateTimer = 0;
  }
  visible.innerHTML = "";
  chat.nodes = {};
  var path = chatApi.visibleMessages(chat.session);
  if (!path.length) {
    renderWelcome();
    return;
  }
  clearNewChatLayout();
  path.forEach(function (message) {
    appendMessageNode(message);
  });
  syncShareBtn();
  syncNav();
  requestAnimationFrame(function () {
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  });
}

function appendMessageNode(message) {
  var node =
    message.role === "user"
      ? userMessageNode(message)
      : assistantMessageNode(message);
  node.setAttribute("data-message-id", message.id);
  visible.appendChild(node);
  chat.nodes[message.id] = node;
  return node;
}

Object.assign(globalThis, {
  welcomeHero,
  renderLearning,
  clearNewChatLayout,
  positionWelcome,
  renderWelcome,
  renderRealSession,
  appendMessageNode,
});
