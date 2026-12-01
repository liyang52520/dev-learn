/* 侧栏会话列表与学习页 / 真实会话切换。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
// ---- 真实对话：侧栏、消息渲染与发送 ----
function displayTitle(item) {
  return (item && item.title) || "新对话";
}

function groupLabel(ts) {
  var now = new Date();
  var start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  if (ts >= start) return "今天";
  if (ts >= start - 86400000) return "昨天";
  if (ts >= start - 6 * 86400000) return "7 天内";
  if (ts >= start - 29 * 86400000) return "30 天内";
  var d = new Date(ts);
  return (
    d.getFullYear() +
    "-" +
    (d.getMonth() + 1 < 10 ? "0" : "") +
    (d.getMonth() + 1)
  );
}

function setHeaderTitle(title) {
  var text = title === undefined || title === null ? "新对话" : title;
  titleNodes.forEach(function (n) {
    n.textContent = text;
  });
  document.title = text ? text + " - DeepSeek" : "DeepSeek";
}

// 分享按钮只对学习对话有意义：新对话隐藏，真实会话保留但置灰且点击无效
function syncShareBtn() {
  if (!shareBtn) return;
  var show =
    state.view === "learning" ||
    (state.view === "real" &&
      chat.session &&
      chatApi.visibleMessages(chat.session).length > 0);
  shareBtn.style.display = show ? "" : "none";
  shareBtn.style.opacity = state.view === "learning" ? "" : ".4";
  if (state.view === "learning") shareBtn.removeAttribute("aria-disabled");
  else shareBtn.setAttribute("aria-disabled", "true");
}

function setActiveLink(id) {
  Array.prototype.forEach.call(
    document.querySelectorAll("a._546d736[data-chat-id]"),
    function (a) {
      a.classList.toggle("b64fb9ae", a.getAttribute("data-chat-id") === id);
    },
  );
}

function findSummary(id) {
  var hit = null;
  chat.summaries.forEach(function (item) {
    if (item.id === id) hit = item;
  });
  return hit;
}

function buildLink(entry) {
  var a = linkTpl.cloneNode(true);
  a.classList.remove("b64fb9ae");
  a.setAttribute("href", "#");
  a.setAttribute("data-chat-id", entry.id);
  a.querySelector(".c08e6e93").textContent = entry.title || "新对话";
  var more = a.querySelector("._254829d");
  if (entry.learning) {
    if (more) more.style.display = "none";
  } else if (more) {
    more.style.cursor = "pointer";
    more.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      openSessionMenu(more, entry.id);
    });
  }
  a.addEventListener("click", function (e) {
    e.preventDefault();
    if (entry.learning) activateLearning();
    else activateSession(entry.id);
    if (isMobile()) setCollapsed(true, false);
  });
  return a;
}

function buildGroup(label) {
  var group = groupTpl.cloneNode(true);
  Array.prototype.slice
    .call(group.querySelectorAll("a._546d736"))
    .forEach(function (a) {
      a.remove();
    });
  var title = group.querySelector(".f3d18f6a");
  if (title) title.textContent = label;
  return group;
}

function renderSidebar() {
  if (!sidebarList || !groupTpl || !linkTpl) return;
  Array.prototype.slice
    .call(sidebarList.querySelectorAll("._3098d02"))
    .forEach(function (g) {
      g.remove();
    });
  var entries = [
    {
      id: "learning",
      learning: true,
      title: LEARNING,
      updatedAt: chat.learningAt || Date.now(),
    },
  ].concat(
    chat.summaries.map(function (s) {
      return {
        id: s.id,
        title: s.title || "新对话",
        updatedAt: s.updatedAt || 0,
        learning: false,
      };
    }),
  );
  entries.sort(function (a, b) {
    return b.updatedAt - a.updatedAt;
  });
  var current = null;
  var lastLabel = "";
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
    title: session.title || "",
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    originPath: session.originPath,
  };
  var found = false;
  chat.summaries = chat.summaries.map(function (item) {
    if (item.id !== session.id) return item;
    found = true;
    return summary;
  });
  if (!found) chat.summaries.push(summary);
  chat.summaries.sort(function (a, b) {
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
  renderSidebar();
}

function persistSession(session) {
  chat.cache[session.id] = session;
  upsertSummary(session);
  chatApi.saveSession(session).catch(function (err) {
    toast("保存对话失败：" + (err && err.message ? err.message : "未知错误"));
  });
}

function bumpLearning() {
  chat.learningAt = Date.now();
  try {
    localStorage.setItem(LEARNING_KEY, String(chat.learningAt));
  } catch (err) {
    /* 隐私模式 */
  }
  renderSidebar();
}

function loadChatSessions() {
  if (!chatApi) return;
  chatApi
    .loadSummaries()
    .then(function (list) {
      chat.summaries = list || [];
      renderSidebar();
    })
    .catch(function () {
      renderSidebar();
    });
}

Object.assign(globalThis, {
  displayTitle,
  groupLabel,
  setHeaderTitle,
  syncShareBtn,
  setActiveLink,
  findSummary,
  buildLink,
  buildGroup,
  renderSidebar,
  upsertSummary,
  persistSession,
  bumpLearning,
  loadChatSessions,
});
