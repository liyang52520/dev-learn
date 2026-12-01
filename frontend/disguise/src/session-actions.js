/* 会话菜单、重命名、删除与新对话。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function openSessionMenu(anchor, sessionId) {
  closeSessionMenu();
  var summary = findSummary(sessionId);
  var menu = document.createElement("div");
  menu.className = "disguise-menu";
  menu.innerHTML =
    '<button type="button" data-act="rename">重命名</button>' +
    '<button type="button" data-act="delete">删除</button>';
  document.body.appendChild(menu);
  var rect = anchor.getBoundingClientRect();
  menu.style.left =
    Math.max(8, Math.min(rect.left, window.innerWidth - 140)) + "px";
  menu.style.top = Math.min(rect.bottom + 6, window.innerHeight - 90) + "px";
  chat.menuEl = menu;
  menu.addEventListener("click", function (e) {
    var button =
      e.target && e.target.closest
        ? e.target.closest("button[data-act]")
        : null;
    if (!button) return;
    e.preventDefault();
    e.stopPropagation();
    var act = button.getAttribute("data-act");
    closeSessionMenu();
    if (act === "rename") renameConversation(sessionId, summary);
    if (act === "delete") deleteConversation(sessionId, summary);
  });
  setTimeout(function () {
    document.addEventListener("click", closeSessionMenu, { once: true });
  }, 0);
}

function closeSessionMenu() {
  if (chat.menuEl && chat.menuEl.parentNode)
    chat.menuEl.parentNode.removeChild(chat.menuEl);
  chat.menuEl = null;
}

function renameConversation(sessionId, summary) {
  var next = window.prompt("重命名对话", summary ? displayTitle(summary) : "");
  if (next === null) return;
  var title = next.trim();
  if (!title) return;
  chatApi
    .renameSession(sessionId, title)
    .then(function () {
      chat.summaries = chat.summaries.map(function (item) {
        return item.id === sessionId ? { ...item, title: title } : item;
      });
      if (chat.cache[sessionId]) chat.cache[sessionId].title = title;
      if (chat.session && chat.session.id === sessionId)
        chat.session.title = title;
      if (chat.activeId === sessionId) setHeaderTitle(title);
      renderSidebar();
    })
    .catch(function () {
      toast("重命名失败，请稍后再试。");
    });
}

function deleteConversation(sessionId, summary) {
  var title = summary ? displayTitle(summary) : "这个对话";
  if (!window.confirm("删除「" + title + "」这个对话？")) return;
  chat.removed[sessionId] = true;
  if (chat.streaming[sessionId]) chat.streaming[sessionId].abort();
  chatApi
    .deleteSession(sessionId)
    .then(function () {
      chat.summaries = chat.summaries.filter(function (item) {
        return item.id !== sessionId;
      });
      delete chat.cache[sessionId];
      if (chat.activeId === sessionId) activateLearning();
      else renderSidebar();
    })
    .catch(function () {
      delete chat.removed[sessionId];
      toast("删除失败，请稍后再试。");
    });
}

function startNewSession() {
  closeSearch();
  hideAskAi();
  state.view = "real";
  state.phase = "idle";
  chat.activeId = null;
  chat.session = {
    id: chatApi.createId(),
    title: "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
    rootMessageId: null,
  };
  resetComposer();
  renderRealSession();
  setHeaderTitle("");
  setActiveLink(null);
  input.focus();
}

function activateLearning() {
  closeSearch();
  hideAskAi();
  state.view = "learning";
  state.phase = "idle";
  chat.activeId = "learning";
  renderLearning();
  setHeaderTitle(LEARNING);
  setActiveLink("learning");
}

function activateSession(id, done) {
  closeSearch();
  hideAskAi();
  state.view = "real";
  state.phase = "idle";
  chat.activeId = id;
  resetComposer();
  clearNewChatLayout();
  var summary = findSummary(id);
  setHeaderTitle(summary ? summary.title || "" : "");
  setActiveLink(id);
  if (chat.cache[id]) {
    chat.session = chat.cache[id];
    renderRealSession();
    if (done) done();
    return;
  }
  visible.innerHTML = "";
  chat.nodes = {};
  var loading = document.createElement("p");
  loading.className = "ds-markdown-paragraph disguise-loading";
  loading.textContent = "正在加载对话…";
  visible.appendChild(loading);
  chatApi
    .loadSession(id)
    .then(function (session) {
      if (!session) {
        toast("对话不存在或已被删除。");
        chat.summaries = chat.summaries.filter(function (item) {
          return item.id !== id;
        });
        renderSidebar();
        if (chat.activeId === id) activateLearning();
        return;
      }
      chat.cache[id] = session;
      if (chat.activeId !== id) return;
      chat.session = session;
      renderRealSession();
      setHeaderTitle(session.title || "");
      if (done) done();
    })
    .catch(function (err) {
      if (chat.activeId === id)
        toast(
          "对话加载失败：" + (err && err.message ? err.message : "请稍后再试"),
        );
    });
}

Object.assign(globalThis, {
  openSessionMenu,
  closeSessionMenu,
  renameConversation,
  deleteConversation,
  startNewSession,
  activateLearning,
  activateSession,
});
