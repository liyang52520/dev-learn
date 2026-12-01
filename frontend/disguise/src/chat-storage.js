/* 会话与附件的本地存储接口；与 /chat 的 storage 接口共用同一套文件。
 * 响应处理、登录跳转来自 chat-http，读取结果统一走共享的 normalizeSession。
 */
import { normalizeSession } from "@/features/chat/services/chat/branches";
import { getUploadPurpose } from "@/features/chat/services/fileRules";
import { FILES_BETA, PROXY, STORAGE, requestJson } from "./chat-http";

export function loadSummaries() {
  return requestJson(STORAGE + "/sessions", { credentials: "same-origin" });
}

export function loadSession(id) {
  return requestJson(STORAGE + "/sessions/" + encodeURIComponent(id), {
    credentials: "same-origin",
  }).then(function (data) {
    return data ? normalizeSession(data) : null;
  });
}

export function saveSession(session) {
  return requestJson(STORAGE + "/sessions/" + encodeURIComponent(session.id), {
    method: "PUT",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(session),
  });
}

export function renameSession(id, title) {
  return requestJson(STORAGE + "/sessions/" + encodeURIComponent(id), {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: title }),
  });
}

export function deleteSession(id) {
  return requestJson(STORAGE + "/sessions/" + encodeURIComponent(id), {
    method: "DELETE",
    credentials: "same-origin",
  });
}

/** 附件原件按本地 id 落盘，所有引用同一 id 的消息共用一份 */
export function uploadOriginal(id, file) {
  return requestJson(
    STORAGE +
      "/files/" +
      encodeURIComponent(id) +
      "?type=" +
      encodeURIComponent(file.type),
    {
      method: "PUT",
      credentials: "same-origin",
      body: file,
    },
  );
}

/** 上传到 DeepSeek Files API；purpose 规则与 /chat 共用 fileRules */
export function uploadFile(file) {
  const form = new FormData();
  const purpose = getUploadPurpose(
    file.name,
    (file.type || "").indexOf("image/") === 0,
  );
  if (purpose) form.append("purpose", purpose);
  form.append("file", file);
  return requestJson(PROXY + "/files", {
    method: "POST",
    credentials: "same-origin",
    headers: { "anthropic-beta": FILES_BETA },
    body: form,
  });
}
