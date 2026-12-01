/* 伪装页的 HTTP 基础：接口前缀、登录跳转与统一错误处理。
 *
 * 站点可能部署在子路径（如 /dev-learn/disguise/），所有接口都要跟着当前前缀走。
 */
export const BASE = (function () {
  const i = location.pathname.indexOf("/disguise");
  return i === -1 ? "/" : location.pathname.slice(0, i + 1);
})();

export const PROXY = BASE + "api/chat/proxy/anthropic/v1";
export const STORAGE = BASE + "api/chat/storage";
export const MODEL = "deepseek-flash";
export const SYSTEM_PROMPT = "该助手为DeepSeek，由深度求索公司创造。";
export const FILES_BETA = "files-api-2025-04-14";

let unauthorizedHandler = null;

export function onUnauthorized(fn) {
  unauthorizedHandler = fn;
}

export function redirectToLogin() {
  if (unauthorizedHandler) {
    unauthorizedHandler();
    return;
  }
  const back = location.pathname + location.search + location.hash;
  location.replace(BASE + "admin/login?redirect=" + encodeURIComponent(back));
}

export function requestJson(url, options) {
  return fetch(url, options).then(function (res) {
    if (res.status === 401) {
      redirectToLogin();
      throw new Error("unauthorized");
    }
    if (!res.ok) {
      return res
        .text()
        .catch(function () {
          return "";
        })
        .then(function (text) {
          let message = text || "http " + res.status;
          try {
            const body = JSON.parse(text);
            if (body && body.error && body.error.message) {
              message = body.error.message;
            }
          } catch (err) {
            /* 非 JSON 原样展示 */
          }
          const error = new Error(message);
          error.status = res.status;
          throw error;
        });
    }
    if (res.status === 204) return null;
    const type = res.headers.get("content-type") || "";
    return type.indexOf("json") === -1 ? null : res.json();
  });
}

export function createId() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < 20; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}
