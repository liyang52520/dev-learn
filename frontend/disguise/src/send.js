/* 真实对话的发送、流式接收与重新生成。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function isActiveStreaming() {
  return (
    state.view === "real" && chat.activeId && !!chat.streaming[chat.activeId]
  );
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
      if (chat.session && chat.session.id === session.id)
        scheduleMessageUpdate(session.id);
    },
    onTitle: function (title) {
      if (chat.removed[session.id]) return;
      if (!title || session.title) return;
      session.title = title;
      persistSession(session);
      if (chat.activeId === session.id && state.view === "real")
        setHeaderTitle(title);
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
      if (chat.activeId === session.id && state.view === "real") {
        updateMessageNode(next.id);
        syncSend();
      }
    },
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
    role: "user",
    content: chatApi.composeQuotes(text, quotes),
    userText: text,
    files: files,
    quotes: quotes,
    createdAt: now,
  };
  var reply = chatApi.createReply(readThinking(), readSearch());
  var next = chatApi.appendBranch(
    session,
    history.length ? history[history.length - 1].id : null,
    [question, reply],
  );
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
  path.forEach(function (item, i) {
    if (item.id === messageId) index = i;
  });
  var question = path[index - 1];
  if (index < 0 || !question || question.role !== "user") return;
  var reply = chatApi.createReply(readThinking(), readSearch());
  var next = chatApi.appendBranch(session, question.id, [reply]);
  next.updatedAt = Date.now();
  chat.session = next;
  persistSession(next);
  renderRealSession();
  startStream(next, path.slice(0, index - 1), question, reply, false);
}
Object.assign(globalThis, {
  isActiveStreaming,
  stopReply,
  startStream,
  sendRealMessage,
  regenerateReply,
});
