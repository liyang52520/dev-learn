/* 伪装学习页的真实对话内核：会话存储、SSE 流式请求与文本拼装。
 * 只负责数据与协议，DOM 渲染与交互留在 app.js，避免两块互相依赖。
 */
(function () {
  'use strict';

  var BASE = (function () {
    var i = location.pathname.indexOf('/disguise');
    return i === -1 ? '/' : location.pathname.slice(0, i + 1);
  })();

  var PROXY = BASE + 'api/chat/proxy/anthropic/v1';
  var STORAGE = BASE + 'api/chat/storage';
  var MODEL = 'deepseek-flash';
  var SYSTEM_PROMPT = '该助手为DeepSeek，由深度求索公司创造。';
  var FILES_BETA = 'files-api-2025-04-14';

  var unauthorizedHandler = null;
  function onUnauthorized(fn) { unauthorizedHandler = fn; }

  function redirectToLogin() {
    if (unauthorizedHandler) {
      unauthorizedHandler();
      return;
    }
    var back = location.pathname + location.search + location.hash;
    location.replace(BASE + 'admin/login?redirect=' + encodeURIComponent(back));
  }

  function requestJson(url, options) {
    return fetch(url, options).then(function (res) {
      if (res.status === 401) {
        redirectToLogin();
        throw new Error('unauthorized');
      }
      if (!res.ok) {
        return res.text().catch(function () { return ''; }).then(function (text) {
          var message = text || ('http ' + res.status);
          try {
            var body = JSON.parse(text);
            if (body && body.error && body.error.message) message = body.error.message;
          } catch (err) { /* 非 JSON 原样展示 */ }
          var error = new Error(message);
          error.status = res.status;
          throw error;
        });
      }
      if (res.status === 204) return null;
      var type = res.headers.get('content-type') || '';
      return type.indexOf('json') === -1 ? null : res.json();
    });
  }

  function createId() {
    var chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    var out = '';
    for (var i = 0; i < 20; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
  }

  // ---------- 分支路径 ----------
  function normalizeSession(session) {
    if (session.rootMessageId !== undefined) return session;
    return {
      ...session,
      rootMessageId: session.messages[0] ? session.messages[0].id : null,
      messages: session.messages.map(function (message, index, messages) {
        return {
          ...message,
          parentId: index === 0 ? null : messages[index - 1].id,
          selectedChildId: messages[index + 1] ? messages[index + 1].id : undefined
        };
      })
    };
  }

  function visibleMessages(session) {
    if (!session || session.rootMessageId === undefined) return session ? session.messages : [];
    var byId = {};
    session.messages.forEach(function (message) { byId[message.id] = message; });
    var path = [];
    var id = session.rootMessageId;
    while (id && byId[id]) {
      var message = byId[id];
      path.push(message);
      delete byId[id];
      id = message.selectedChildId || null;
    }
    return path;
  }

  function appendBranch(session, parentId, messages) {
    var next = normalizeSession(session);
    var first = messages[0];
    if (!first) return next;
    return {
      ...next,
      rootMessageId: parentId === null ? first.id : next.rootMessageId,
      messages: next.messages.map(function (message) {
        return message.id === parentId ? { ...message, selectedChildId: first.id } : message;
      }).concat(messages.map(function (message, index) {
        return {
          ...message,
          parentId: index === 0 ? parentId : messages[index - 1].id,
          selectedChildId: messages[index + 1] ? messages[index + 1].id : undefined
        };
      }))
    };
  }

  function selectVersion(session, messageId) {
    var next = normalizeSession(session);
    var message = null;
    next.messages.forEach(function (item) {
      if (item.id === messageId) message = item;
    });
    if (!message) return session;
    return {
      ...next,
      rootMessageId: message.parentId === null || message.parentId === undefined ? message.id : next.rootMessageId,
      messages: next.messages.map(function (item) {
        return item.id === message.parentId ? { ...item, selectedChildId: message.id } : item;
      })
    };
  }

  // ---------- 请求上下文 ----------
  function fileBlocks(files) {
    return (files || []).filter(function (file) { return file.serverId; }).map(function (file) {
      return {
        type: file.isImage ? 'image' : 'document',
        source: { type: 'file', file_id: file.serverId }
      };
    });
  }

  function toUserParam(message) {
    var blocks = fileBlocks(message.files);
    if (!blocks.length) return { role: 'user', content: message.content || '' };
    if (message.content) blocks.push({ type: 'text', text: message.content });
    return { role: 'user', content: blocks };
  }

  function replyText(reply) {
    return (reply.blocks || []).map(function (block) {
      return block.type === 'text' ? block.text : '';
    }).join('');
  }

  function usableReply(message) {
    return !!message && message.role === 'assistant' &&
      (message.status === 'done' || message.status === 'stopped') &&
      message.stopReason !== 'refusal' && replyText(message) !== '';
  }

  function toAssistantParam(reply) {
    var text = (reply.blocks || []).filter(function (block) {
      return block.type === 'text' && block.text;
    }).map(function (block) { return block.text; }).join('\n\n');
    return { role: 'assistant', content: [{ type: 'text', text: text }] };
  }

  function toRequestMessages(history, question) {
    var messages = [];
    for (var i = 0; i + 1 < history.length; i++) {
      var user = history[i];
      var reply = history[i + 1];
      if (user.role === 'user' && usableReply(reply)) {
        if (!user.content && fileBlocks(user.files).length === 0) continue;
        messages.push(toUserParam(user));
        messages.push(toAssistantParam(reply));
        i++;
      }
    }
    messages.push(toUserParam(question));
    return messages;
  }

  function composeQuotes(text, quotes) {
    if (!quotes || !quotes.length) return text;
    var blocks = quotes.map(function (quote) {
      var source = quote.url ? quote.title + '（' + quote.url + '）' : quote.title;
      var body = String(quote.text).split('\n').map(function (line) {
        return '> ' + line;
      }).join('\n');
      return '> 来源：' + source + '\n' + body;
    }).join('\n\n');
    return [blocks, text || '请解释以上内容。'].filter(Boolean).join('\n\n');
  }

  // ---------- SSE ----------
  function createSseDecoder() {
    var buffer = '';
    var data = '';
    var hasData = false;
    var eventType = '';
    function dispatch() {
      var event = hasData ? { event: eventType || 'message', data: data } : null;
      data = '';
      hasData = false;
      eventType = '';
      return event;
    }
    function processLine(line) {
      if (line === '') return dispatch();
      if (line.charAt(0) === ':') return null;
      var colon = line.indexOf(':');
      var field = colon === -1 ? line : line.slice(0, colon);
      var value = colon === -1 ? '' : line.slice(colon + 1);
      if (value.charAt(0) === ' ') value = value.slice(1);
      if (field === 'data') {
        data = hasData ? data + '\n' + value : value;
        hasData = true;
      } else if (field === 'event') {
        eventType = value;
      }
      return null;
    }
    return function (text) {
      buffer += text;
      var events = [];
      var lineStart = 0;
      var re = /\r\n|\r|\n/g;
      var match;
      while ((match = re.exec(buffer))) {
        if (match[0] === '\r' && re.lastIndex === buffer.length) break;
        var event = processLine(buffer.slice(lineStart, match.index));
        if (event) events.push(event);
        lineStart = re.lastIndex;
      }
      buffer = buffer.slice(lineStart);
      return events;
    };
  }

  function readErrorMessage(text) {
    if (!text) return '';
    try {
      var body = JSON.parse(text);
      if (body && body.error && body.error.message) return body.error.message;
    } catch (err) { /* 原样返回 */ }
    return text;
  }

  // ---------- 流式事件 ----------
  function toBlock(block, now) {
    if (block.type === 'text') {
      return { type: 'text', text: block.text || '', citations: block.citations || [] };
    }
    if (block.type === 'thinking') {
      return {
        type: 'thinking',
        thinking: block.thinking || '',
        signature: block.signature,
        startedAt: now
      };
    }
    if (block.type === 'server_tool_use' || block.type === 'web_search_tool_result' ||
        block.type === 'web_fetch_tool_result') {
      return block;
    }
    return null;
  }

  function applyEvent(reply, event, now, blockIndexes) {
    var next = reply.status === 'streaming' ? reply : { ...reply, status: 'streaming' };
    switch (event.type) {
      case 'message_start':
        return { ...next, usage: (event.message && event.message.usage) || next.usage };
      case 'content_block_start': {
        var index = event.index;
        blockIndexes.delete(index);
        var block = toBlock(event.content_block || {}, now);
        if (!block) {
          return event.content_block && event.content_block.type === 'tool_use'
            ? { ...next, prefix: false }
            : next;
        }
        blockIndexes.set(index, next.blocks.length);
        return { ...next, blocks: next.blocks.concat([block]) };
      }
      case 'content_block_delta': {
        var target = blockIndexes.get(event.index);
        if (target === undefined) return next;
        var delta = event.delta || {};
        var blocks = next.blocks.slice();
        var current = blocks[target];
        if (!current) return next;
        if (current.type === 'text' && delta.type === 'text_delta') {
          blocks[target] = { ...current, text: current.text + delta.text };
        } else if (current.type === 'thinking' && delta.type === 'thinking_delta') {
          blocks[target] = { ...current, thinking: current.thinking + delta.thinking };
        } else if (current.type === 'thinking' && delta.type === 'signature_delta') {
          blocks[target] = { ...current, signature: (current.signature || '') + delta.signature };
        } else if (current.type === 'text' && delta.type === 'citations_delta') {
          blocks[target] = {
            ...current,
            citations: (current.citations || []).concat([delta.citation])
          };
        } else {
          return next;
        }
        return { ...next, blocks: blocks };
      }
      case 'content_block_stop': {
        var stopIndex = blockIndexes.get(event.index);
        if (stopIndex === undefined) return next;
        blockIndexes.delete(event.index);
        var updated = next.blocks.slice();
        var blockItem = updated[stopIndex];
        if (blockItem && blockItem.type === 'thinking' &&
            blockItem.startedAt !== undefined && blockItem.endedAt === undefined) {
          updated[stopIndex] = { ...blockItem, endedAt: now };
          return { ...next, blocks: updated };
        }
        return next;
      }
      case 'message_delta':
        return {
          ...next,
          stopReason: event.delta && event.delta.stop_reason,
          stopDetails: event.delta && event.delta.stop_details,
          usage: event.usage || next.usage
        };
      default:
        return next;
    }
  }

  function settleReply(reply, status, now, error) {
    var refusal = reply.stopReason === 'refusal';
    return {
      ...reply,
      status: status,
      error: error,
      blocks: (reply.blocks || []).flatMap(function (block) {
        if (refusal && (block.type === 'thinking' || block.type === 'text')) return [];
        return block.type === 'thinking' && block.startedAt !== undefined && block.endedAt === undefined
          ? [{ ...block, endedAt: now }]
          : [block];
      })
    };
  }

  function createReply(thinking, search) {
    return {
      id: createId(),
      role: 'assistant',
      createdAt: Date.now(),
      model: MODEL,
      thinking: !!thinking,
      search: !!search,
      prefix: true,
      status: 'pending',
      blocks: []
    };
  }

  /**
   * 发起一次流式回答。reply 初始对象由调用方放进会话；
   * onUpdate / onEnd 会拿到新的回复对象，调用方按 id 替换即可。
   */
  function stream(options) {
    var controller = new AbortController();
    var reply = options.reply;
    var blockIndexes = new Map();
    var titleEnabled = !!options.titleEnabled;
    var files = fileBlocks(options.question.files);
    var headers = { 'Content-Type': 'application/json', Accept: 'text/event-stream' };
    if (files.length) headers['anthropic-beta'] = FILES_BETA;
    var body = {
      model: MODEL,
      system: SYSTEM_PROMPT,
      messages: options.messages,
      thinking: { type: reply.thinking ? 'enabled' : 'disabled' },
      tools: [{ type: 'deepseek_read_url', name: 'deepseek_read_url' }].concat(
        reply.search ? [{ type: 'deepseek_web_search', name: 'deepseek_web_search' }] : []
      ),
      safety_check: { level: 'high' },
      stream: true
    };
    if (titleEnabled) body.title = { enabled: true };

    (function run() {
      var response = null;
      fetch(PROXY + '/messages', {
        method: 'POST',
        credentials: 'same-origin',
        headers: headers,
        body: JSON.stringify(body),
        signal: controller.signal
      }).then(function (res) {
        if (res.status === 401) {
          redirectToLogin();
          throw new Error('登录已过期，请重新登录');
        }
        if (!res.ok) {
          return res.text().catch(function () { return ''; }).then(function (text) {
            var error = new Error(readErrorMessage(text) || ('http ' + res.status));
            error.status = res.status;
            throw error;
          });
        }
        var type = res.headers.get('content-type') || '';
        if (!res.body || type.indexOf('text/event-stream') === -1) {
          throw new Error('服务端没有返回流式响应');
        }
        response = res;
        return consume(res.body);
      }).catch(function (error) {
        if (controller.signal.aborted) {
          finish('stopped');
          return;
        }
        finish('error', {
          kind: error && error.status ? 'http' : 'network',
          message: error && error.message ? error.message : String(error),
          status: error && error.status
        });
      });

      function consume(streamBody) {
        var reader = streamBody.getReader();
        var decoder = new TextDecoder();
        var sse = createSseDecoder();

        function handle(events) {
          for (var i = 0; i < events.length; i++) {
            var event = events[i];
            var payload = null;
            try {
              payload = JSON.parse(event.data);
            } catch (err) {
              payload = null;
            }
            if (payload && payload.error && typeof payload.error.message === 'string') {
              throw new Error(payload.error.message);
            }
            if (!payload || !payload.type) continue;
            if (payload.type === 'ping') continue;
            if (payload.type === 'message_delta' && payload.delta && payload.delta.title &&
                titleEnabled && options.onTitle) {
              options.onTitle(String(payload.delta.title).trim());
            }
            reply = applyEvent(reply, payload, Date.now(), blockIndexes);
            if (options.onUpdate) options.onUpdate(reply);
            if (payload.type === 'message_stop') return true;
          }
          return false;
        }

        function pump() {
          return reader.read().then(function (chunk) {
            if (chunk.done) {
              if (!controller.signal.aborted) {
                if (reply.stopReason) {
                  finish('done');
                } else {
                  finish('error', { kind: 'interrupted', message: '连接意外结束' });
                }
              }
              return;
            }
            var text = decoder.decode(chunk.value, { stream: true });
            var ended = handle(sse(text));
            if (ended) {
              reader.cancel().catch(function () {});
              if (!controller.signal.aborted) finish('done');
              return;
            }
            return pump();
          });
        }

        return pump();
      }

      function finish(status, error) {
        reply = settleReply(reply, status, Date.now(), error);
        if (options.onEnd) options.onEnd(reply);
      }
    })();

    return controller;
  }

  // ---------- 存储 ----------
  function loadSummaries() {
    return requestJson(STORAGE + '/sessions', { credentials: 'same-origin' });
  }

  function loadSession(id) {
    return requestJson(STORAGE + '/sessions/' + encodeURIComponent(id), { credentials: 'same-origin' })
      .then(function (data) { return data ? normalizeSession(data) : null; });
  }

  function saveSession(session) {
    return requestJson(STORAGE + '/sessions/' + encodeURIComponent(session.id), {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session)
    });
  }

  function renameSession(id, title) {
    return requestJson(STORAGE + '/sessions/' + encodeURIComponent(id), {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title })
    });
  }

  function deleteSession(id) {
    return requestJson(STORAGE + '/sessions/' + encodeURIComponent(id), {
      method: 'DELETE',
      credentials: 'same-origin'
    });
  }

  function uploadOriginal(id, file) {
    return requestJson(STORAGE + '/files/' + encodeURIComponent(id) + '?type=' + encodeURIComponent(file.type), {
      method: 'PUT',
      credentials: 'same-origin',
      body: file
    });
  }

  function filePurpose(file) {
    var name = (file.name || '').toLowerCase();
    var type = (file.type || '').toLowerCase();
    if (/\.(pdf|doc|docx|ppt|pptx)$/.test(name) || /pdf|msword|officedocument/.test(type)) {
      return 'rich_layout_recognition';
    }
    return 'user_data';
  }

  function uploadFile(file) {
    var form = new FormData();
    if (file.type.indexOf('image/') !== 0) form.append('purpose', filePurpose(file));
    form.append('file', file);
    return requestJson(PROXY + '/files', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'anthropic-beta': FILES_BETA },
      body: form
    });
  }

  window.DisguiseChat = {
    BASE: BASE,
    createId: createId,
    normalizeSession: normalizeSession,
    visibleMessages: visibleMessages,
    appendBranch: appendBranch,
    selectVersion: selectVersion,
    createReply: createReply,
    composeQuotes: composeQuotes,
    toRequestMessages: toRequestMessages,
    replyText: replyText,
    loadSummaries: loadSummaries,
    loadSession: loadSession,
    saveSession: saveSession,
    renameSession: renameSession,
    deleteSession: deleteSession,
    uploadOriginal: uploadOriginal,
    uploadFile: uploadFile,
    stream: stream,
    onUnauthorized: onUnauthorized
  };
})();
