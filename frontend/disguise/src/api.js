/* 接口请求与登录态：复习队列、评分与错误处理共用同一套请求封装。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function apiUrl(url) {
  return BASE + url.replace(/^\//, "");
}

// 未登录时不展示任何本地假数据：直接去登录页，并把伪装学习页地址带回去

function redirectToLogin() {
  if (auth.redirecting) return;
  auth.redirecting = true;
  var back = location.pathname + location.search + location.hash;
  location.replace(BASE + "admin/login?redirect=" + encodeURIComponent(back));
}

// 失败时带上 status 与后端错误码，评分 409（卡片排队过期）需要单独处理
function apiRequest(url, options) {
  return fetch(apiUrl(url), options).then(function (r) {
    if (r.ok) {
      if (r.status === 204) return null;
      var type = r.headers.get("content-type") || "";
      return type.indexOf("json") === -1 ? null : r.json();
    }
    if (r.status === 401) redirectToLogin();
    return r
      .json()
      .catch(function () {
        return {};
      })
      .then(function (data) {
        var info = (data && data.error) || {};
        var err = new Error(info.message || "http " + r.status);
        err.status = r.status;
        err.code = info.code || "";
        throw err;
      });
  });
}

function apiGet(url) {
  return apiRequest(url, { credentials: "same-origin" });
}

function apiPost(url, body) {
  return apiRequest(url, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function apiSend(method, url, body) {
  var options = { method: method, credentials: "same-origin" };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  return apiRequest(url, options);
}

if (chatApi) chatApi.onUnauthorized(redirectToLogin);

// 页面打开后登录态仍可能过期；交互前先确认登录态，避免继续用缓存或本地假题
function ensureAuth() {
  return apiGet("/api/admin/auth/me").then(function (data) {
    if (data && data.authenticated) return true;
    redirectToLogin();
    return false;
  });
}
Object.assign(globalThis, {
  apiUrl,
  redirectToLogin,
  apiRequest,
  apiGet,
  apiPost,
  apiSend,
  ensureAuth,
});
