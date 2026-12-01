/* 会话搜索弹窗：检索标题与消息正文并定位到命中消息。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
// ---- 会话搜索：侧栏搜索按钮或 ⌘K 打开，检索标题与消息正文 ----
var convoSearch = { index: null, loading: false, open: false, timer: 0 };
var csMask = document.createElement("div");
csMask.className = "disguise-cs-mask";
var csPanel = document.createElement("div");
csPanel.className = "disguise-cs";
csPanel.setAttribute("role", "dialog");
csPanel.setAttribute("aria-modal", "true");
csPanel.setAttribute("aria-label", "搜索对话");
csPanel.innerHTML =
  '<div class="disguise-cs-bar">' +
  '<span class="disguise-cs-icon">' +
  SEARCH_ICON +
  "</span>" +
  '<input class="disguise-cs-input" type="text" autocomplete="off" placeholder="搜索对话内容...">' +
  '<button type="button" class="disguise-cs-close" aria-label="关闭搜索">' +
  CLOSE_ICON +
  "</button>" +
  "</div>" +
  '<div class="disguise-cs-body"></div>';
document.body.appendChild(csMask);
document.body.appendChild(csPanel);
var csInput = csPanel.querySelector(".disguise-cs-input");
var csBody = csPanel.querySelector(".disguise-cs-body");

function renderConvoHint(text) {
  csBody.innerHTML = "";
  var empty = document.createElement("div");
  empty.className = "disguise-cs-empty";
  var icon = document.createElement("span");
  icon.className = "disguise-cs-empty-icon";
  icon.innerHTML = SEARCH_ICON;
  var label = document.createElement("div");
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
    var plain = text.replace(/\s+/g, " ").trim();
    return esc(plain.length > 90 ? plain.slice(0, 90) + "…" : plain);
  }
  var start = Math.max(0, index - 24);
  var end = Math.min(text.length, index + q.length + 64);
  var slice = text.slice(start, end);
  var pos = slice.toLowerCase().indexOf(q);
  var before = slice.slice(0, pos);
  var hit = slice.slice(pos, pos + q.length);
  var after = slice.slice(pos + q.length);
  return (
    esc((start > 0 ? "…" : "") + before) +
    "<mark>" +
    esc(hit) +
    "</mark>" +
    esc(after + (end < text.length ? "…" : ""))
  );
}

function renderConvoResults() {
  if (!convoSearch.open) return;
  var query = csInput.value.trim();
  if (!query) {
    renderConvoHint("搜索你与 DeepSeek 的历史对话");
    return;
  }
  if (!convoSearch.index) {
    renderConvoHint("正在载入对话…");
    return;
  }
  var q = query.toLowerCase();
  var hits = [];
  convoSearch.index.forEach(function (entry) {
    if (
      entry.text.toLowerCase().indexOf(q) === -1 &&
      entry.title.toLowerCase().indexOf(q) === -1
    )
      return;
    hits.push(entry);
  });
  hits.sort(function (a, b) {
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
  hits = hits.slice(0, 60);
  if (!hits.length) {
    renderConvoHint("暂无相关结果");
    return;
  }
  csBody.innerHTML = "";
  var list = document.createElement("div");
  list.className = "disguise-cs-list";
  hits.forEach(function (entry) {
    var item = document.createElement("div");
    item.className = "disguise-cs-item";
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    var avatar = document.createElement("div");
    avatar.className = "disguise-cs-avatar";
    avatar.innerHTML = CHAT_ICON;
    var main = document.createElement("div");
    main.className = "disguise-cs-main";
    var top = document.createElement("div");
    top.className = "disguise-cs-top";
    var title = document.createElement("div");
    title.className = "disguise-cs-title";
    title.textContent = entry.title;
    var time = document.createElement("div");
    time.className = "disguise-cs-time";
    var date = new Date(entry.createdAt || Date.now());
    time.textContent = pad2(date.getHours()) + ":" + pad2(date.getMinutes());
    top.appendChild(title);
    top.appendChild(time);
    var snippet = document.createElement("div");
    snippet.className = "disguise-cs-snippet";
    snippet.innerHTML = convoSnippet(entry.text, query);
    main.appendChild(top);
    main.appendChild(snippet);
    item.appendChild(avatar);
    item.appendChild(main);
    function open() {
      closeConvoSearch();
      activateSession(entry.sessionId, function () {
        scrollToMessage(entry.messageId);
      });
    }
    item.addEventListener("click", open);
    item.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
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
  renderConvoHint("正在载入对话…");
  var summaries = chat.summaries.slice();
  Promise.all(
    summaries.map(function (summary) {
      var cached = chat.cache[summary.id];
      var task = cached
        ? Promise.resolve(cached)
        : chatApi.loadSession(summary.id).catch(function () {
            return null;
          });
      return task.then(function (session) {
        if (!session) return [];
        if (!chat.cache[session.id]) chat.cache[session.id] = session;
        return chatApi
          .visibleMessages(session)
          .map(function (message) {
            var text =
              message.role === "user"
                ? message.userText || message.content || ""
                : chatApi.replyText(message);
            return {
              sessionId: session.id,
              messageId: message.id,
              title: session.title || summary.title || "新对话",
              text: text || "",
              createdAt: message.createdAt || session.updatedAt || 0,
            };
          })
          .filter(function (entry) {
            return !!entry.text.trim();
          });
      });
    }),
  ).then(function (groups) {
    var all = [];
    groups.forEach(function (group) {
      all = all.concat(group);
    });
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
  document.body.classList.add("disguise-cs-open");
  csMask.classList.add("is-open");
  csPanel.classList.add("is-open");
  csInput.value = "";
  csBody.innerHTML = "";
  window.setTimeout(function () {
    csInput.focus();
  }, 20);
  loadConvoIndex();
}

function closeConvoSearch() {
  if (!convoSearch.open) return;
  convoSearch.open = false;
  document.body.classList.remove("disguise-cs-open");
  csMask.classList.remove("is-open");
  csPanel.classList.remove("is-open");
}

function scrollToMessage(messageId) {
  // 等会话渲染完成并跳到底部后，再定位到命中的那条消息
  window.setTimeout(function () {
    var node = visible.querySelector('[data-message-id="' + messageId + '"]');
    if (!node) return;
    stick.on = false;
    node.scrollIntoView({ block: "center", behavior: "smooth" });
    node.classList.add("disguise-msg-flash");
    window.setTimeout(function () {
      node.classList.remove("disguise-msg-flash");
    }, 1600);
  }, 80);
}

csInput.addEventListener("input", function () {
  window.clearTimeout(convoSearch.timer);
  convoSearch.timer = window.setTimeout(renderConvoResults, 120);
});
csInput.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    renderConvoResults();
  } else if (e.key === "Escape") {
    e.preventDefault();
    closeConvoSearch();
  }
});
csPanel
  .querySelector(".disguise-cs-close")
  .addEventListener("click", closeConvoSearch);
csMask.addEventListener("click", closeConvoSearch);
document.addEventListener("keydown", function (e) {
  if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
    e.preventDefault();
    openConvoSearch();
    return;
  }
  if (e.key === "Escape" && convoSearch.open) closeConvoSearch();
});
Object.assign(globalThis, {
  convoSearch,
  csMask,
  csPanel,
  csInput,
  csBody,
  renderConvoHint,
  convoSnippet,
  renderConvoResults,
  loadConvoIndex,
  openConvoSearch,
  closeConvoSearch,
  scrollToMessage,
});
