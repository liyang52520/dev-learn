/* 学习答案划词「问 AI」与深度思考 / 智能搜索开关。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
// ---- 学习答案划词「问 AI」 ----
var askBtn = document.createElement("div");
askBtn.className = "disguise-ask-ai";
askBtn.setAttribute("role", "button");
askBtn.textContent = "问 AI";
askBtn.style.display = "none";
document.body.appendChild(askBtn);
var askPayload = null;

function hideAskAi() {
  askBtn.style.display = "none";
  askPayload = null;
}

function onSelectionChange() {
  if (state.view !== "learning") {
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
    var answer =
      element && element.closest
        ? element.closest("[data-learning-answer]")
        : null;
    if (!answer) {
      hideAskAi();
      return;
    }
    askPayload = {
      text: text,
      qid: answer.getAttribute("data-qid") || "",
      title: answer.getAttribute("data-learning-title") || "学习题目",
    };
    var rect = range.getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) {
      hideAskAi();
      return;
    }
    askBtn.style.display = "flex";
    var left = rect.left + rect.width / 2;
    askBtn.style.left =
      Math.max(12, Math.min(left, window.innerWidth - 80)) + "px";
    askBtn.style.top = Math.max(8, rect.top - 42) + "px";
  }, 0);
}

askBtn.addEventListener("mousedown", function (e) {
  e.preventDefault();
});
askBtn.addEventListener("click", function (e) {
  e.preventDefault();
  e.stopPropagation();
  if (!askPayload) return;
  openLearningQuote(askPayload);
  hideAskAi();
});

document.addEventListener("mouseup", onSelectionChange);
document.addEventListener("selectionchange", function () {
  if (state.view === "learning") onSelectionChange();
});
document.addEventListener("keyup", function (e) {
  if (e.shiftKey || e.key === "Shift") onSelectionChange();
});
document.addEventListener("scroll", hideAskAi, true);

function openLearningQuote(payload) {
  var origin = DISGUISE_PATH + "#" + payload.qid;
  var hit = null;
  chat.summaries.forEach(function (item) {
    if (item.originPath === origin) hit = item;
  });
  var quote = {
    kind: "text",
    title: "学习：" + payload.title,
    text: payload.text,
  };
  var apply = function () {
    chat.pendingQuote = quote;
    renderComposerExtras();
    syncSend();
    input.focus();
  };
  if (hit) {
    if (chat.activeId === hit.id && state.view === "real") {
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
    originPath: origin,
  };
  state.view = "real";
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
  var scope = document.querySelector(".ec4f5d61") || document;
  var nodes = scope.querySelectorAll('.ds-toggle-button, [role="button"]');
  for (var i = 0; i < nodes.length; i++) {
    if ((nodes[i].textContent || "").replace(/\s+/g, "").indexOf(text) !== -1)
      return nodes[i];
  }
  return null;
}

function readThinking() {
  var button = controlByText("深度思考");
  if (!button) return true;
  if (button.getAttribute("aria-pressed") !== null) {
    return button.getAttribute("aria-pressed") === "true";
  }
  return button.classList.contains("ds-toggle-button--selected");
}

function readSearch() {
  var button = controlByText("智能搜索");
  if (!button) return false;
  if (button.getAttribute("aria-pressed") !== null) {
    return button.getAttribute("aria-pressed") === "true";
  }
  return button.classList.contains("ds-button--iconLabelPrimary");
}

function bindToggle(text, isOn, turnOn, turnOff) {
  var button = controlByText(text);
  if (!button) return;
  button.style.cursor = "pointer";
  button.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    var next = !isOn(button);
    button.setAttribute("aria-pressed", next ? "true" : "false");
    if (next) turnOn(button);
    else turnOff(button);
  });
}

bindToggle(
  "深度思考",
  function (button) {
    return button.getAttribute("aria-pressed") === "true";
  },
  function (button) {
    button.classList.add("ds-toggle-button--selected");
  },
  function (button) {
    button.classList.remove("ds-toggle-button--selected");
  },
);
bindToggle(
  "智能搜索",
  readSearch,
  function (button) {
    button.classList.remove("ds-button--iconLabelTertiary");
    button.classList.add("ds-button--iconLabelPrimary");
  },
  function (button) {
    button.classList.remove("ds-button--iconLabelPrimary");
    button.classList.add("ds-button--iconLabelTertiary");
  },
);
Object.assign(globalThis, {
  askBtn,
  askPayload,
  hideAskAi,
  onSelectionChange,
  openLearningQuote,
  controlByText,
  readThinking,
  readSearch,
  bindToggle,
});
