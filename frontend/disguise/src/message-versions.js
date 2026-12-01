/* 回答版本切换与消息节点更新。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function versionNode(message) {
  var session = chat.session;
  if (!session || !session.messages) return null;
  var parentId = message.parentId === undefined ? null : message.parentId;
  var siblings = session.messages.filter(function (item) {
    return (
      item.role === "assistant" &&
      (item.parentId === undefined ? null : item.parentId) === parentId
    );
  });
  if (siblings.length < 2) return null;
  var index = -1;
  siblings.forEach(function (item, i) {
    if (item.id === message.id) index = i;
  });
  if (index < 0) return null;
  var box = document.createElement("div");
  box.className = "disguise-versions";
  var prev = document.createElement("button");
  prev.type = "button";
  prev.textContent = "‹";
  prev.disabled = index === 0;
  var label = document.createElement("span");
  label.textContent = index + 1 + "/" + siblings.length;
  var next = document.createElement("button");
  next.type = "button";
  next.textContent = "›";
  next.disabled = index === siblings.length - 1;
  function pick(target) {
    if (chat.streaming[session.id]) return;
    var nextSession = chatApi.selectVersion(session, target.id);
    chat.session = nextSession;
    persistSession(nextSession);
    renderRealSession();
  }
  prev.addEventListener("click", function (e) {
    e.preventDefault();
    if (index > 0) pick(siblings[index - 1]);
  });
  next.addEventListener("click", function (e) {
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
    return {
      ...reply,
      parentId: message.parentId,
      selectedChildId: message.selectedChildId,
    };
  });
}

function updateMessageNode(messageId) {
  var session = chat.session;
  if (!session) return;
  var message = null;
  session.messages.forEach(function (item) {
    if (item.id === messageId) message = item;
  });
  if (!message) return;
  var old = chat.nodes[messageId];
  if (!old || !old.parentNode) {
    renderRealSession();
    return;
  }
  var next = assistantMessageNode(message);
  next.setAttribute("data-message-id", messageId);
  old.parentNode.replaceChild(next, old);
  chat.nodes[messageId] = next;
  followScroll();
}

function scheduleMessageUpdate(sessionId) {
  if (state.view !== "real" || chat.activeId !== sessionId) return;
  if (chat.updateTimer) return;
  chat.updateTimer = window.setTimeout(function () {
    chat.updateTimer = 0;
    var path = chatApi.visibleMessages(chat.session);
    var last = path[path.length - 1];
    if (last && last.role === "assistant") updateMessageNode(last.id);
  }, 80);
}
Object.assign(globalThis, {
  versionNode,
  applyReply,
  updateMessageNode,
  scheduleMessageUpdate,
});
