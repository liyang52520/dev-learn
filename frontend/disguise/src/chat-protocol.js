/* 伪装页的流式回答协议：SSE 解析、事件归并、消息分支都复用 /chat 的实现，
 * 这里只保留请求体组装与 DOM 无关的回调桥接。
 */
import { readServerSentEvents } from "@/features/chat/services/api/sse";
import { readMessageEvent } from "@/features/chat/services/api/parseEvent";
import {
  applyEvent,
  getReplyText,
  settleReply,
  toRequestMessages,
} from "@/features/chat/services/chat/reply";
import {
  appendBranch,
  getVisibleMessages,
  normalizeSession,
  selectVersion,
} from "@/features/chat/services/chat/branches";
import {
  FILES_BETA,
  MODEL,
  PROXY,
  SYSTEM_PROMPT,
  createId,
  redirectToLogin,
} from "./chat-http";

export {
  appendBranch,
  normalizeSession,
  getVisibleMessages as visibleMessages,
  selectVersion,
  getReplyText as replyText,
  toRequestMessages,
};

function fileBlocks(files) {
  return (files || [])
    .filter(function (file) {
      return file.serverId;
    })
    .map(function (file) {
      return {
        type: file.isImage ? "image" : "document",
        source: { type: "file", file_id: file.serverId },
      };
    });
}

/** 把页面引用拼成 blockquote，放在用户输入之前 */
export function composeQuotes(text, quotes) {
  if (!quotes || !quotes.length) return text;
  const blocks = quotes
    .map(function (quote) {
      const source = quote.url
        ? quote.title + "（" + quote.url + "）"
        : quote.title;
      const body = String(quote.text)
        .split("\n")
        .map(function (line) {
          return "> " + line;
        })
        .join("\n");
      return "> 来源：" + source + "\n" + body;
    })
    .join("\n\n");
  return [blocks, text || "请解释以上内容。"].filter(Boolean).join("\n\n");
}

export function createReply(thinking, search) {
  return {
    id: createId(),
    role: "assistant",
    createdAt: Date.now(),
    model: MODEL,
    thinking: !!thinking,
    search: !!search,
    prefix: true,
    status: "pending",
    blocks: [],
  };
}

/**
 * 发起一次流式回答。reply 初始对象由调用方放进会话；
 * onUpdate / onEnd 会拿到新的回复对象，调用方按 id 替换即可。
 */
export function stream(options) {
  const controller = new AbortController();
  let reply = options.reply;
  const blockIndexes = new Map();
  const titleEnabled = !!options.titleEnabled;
  const files = fileBlocks(options.question.files);
  const headers = {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };
  if (files.length) headers["anthropic-beta"] = FILES_BETA;
  const body = {
    model: MODEL,
    system: SYSTEM_PROMPT,
    messages: options.messages,
    thinking: { type: reply.thinking ? "enabled" : "disabled" },
    tools: [{ type: "deepseek_read_url", name: "deepseek_read_url" }].concat(
      reply.search
        ? [{ type: "deepseek_web_search", name: "deepseek_web_search" }]
        : [],
    ),
    safety_check: { level: "high" },
    stream: true,
  };
  if (titleEnabled) body.title = { enabled: true };

  let finished = false;
  function finish(status, error) {
    if (finished) return;
    finished = true;
    reply = settleReply(reply, status, Date.now(), error);
    if (options.onEnd) options.onEnd(reply);
  }

  (async function run() {
    try {
      const response = await fetch(PROXY + "/messages", {
        method: "POST",
        credentials: "same-origin",
        headers: headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (response.status === 401) {
        redirectToLogin();
        throw new Error("登录已过期，请重新登录");
      }
      if (!response.ok) {
        const text = await response.text().catch(function () {
          return "";
        });
        let message = text || "http " + response.status;
        try {
          const parsed = JSON.parse(text);
          if (parsed && parsed.error && parsed.error.message) {
            message = parsed.error.message;
          }
        } catch (err) {
          /* 原样返回 */
        }
        const error = new Error(message);
        error.status = response.status;
        throw error;
      }
      const type = response.headers.get("content-type") || "";
      if (!response.body || type.indexOf("text/event-stream") === -1) {
        throw new Error("服务端没有返回流式响应");
      }
      for await (const event of readServerSentEvents(
        response.body,
        controller.signal,
      )) {
        let payload = null;
        try {
          payload = JSON.parse(event.data);
        } catch (err) {
          payload = null;
        }
        if (
          payload &&
          payload.error &&
          typeof payload.error.message === "string"
        ) {
          throw new Error(payload.error.message);
        }
        if (!payload || !payload.type) continue;
        if (payload.type === "ping") continue;
        if (
          payload.type === "message_delta" &&
          payload.delta &&
          payload.delta.title &&
          titleEnabled &&
          options.onTitle
        ) {
          options.onTitle(String(payload.delta.title).trim());
        }
        if (payload.type === "message_stop") {
          finish("done");
          return;
        }
        const normalized = readMessageEvent(payload);
        if (normalized) {
          reply = applyEvent(reply, normalized, Date.now(), blockIndexes);
        }
        if (options.onUpdate) options.onUpdate(reply);
      }
      if (!controller.signal.aborted) {
        if (reply.stopReason) finish("done");
        else finish("error", { kind: "interrupted", message: "连接意外结束" });
      }
    } catch (error) {
      if (controller.signal.aborted) {
        finish("stopped");
        return;
      }
      finish("error", {
        kind: error && error.status ? "http" : "network",
        message: error && error.message ? error.message : String(error),
        status: error && error.status,
      });
    }
  })();

  return controller;
}
