/* 伪装学习页入口：先装载各功能模块（声明会注册到 globalThis），再按原顺序启动。 */
import "./runtime.js";
import "./api.js";
import "./markdown.js";
import "./review.js";
import "./search-results.js";
import "./search-panel.js";
import "./zoom.js";
import "./sources-pill.js";
import "./reply-steps.js";
import "./reply-view.js";
import "./message-files.js";
import "./message-nodes.js";
import "./message-versions.js";
import "./nav.js";
import "./streaming.js";
import "./composer.js";
import "./attachments.js";
import "./convo-search.js";
import "./sessions.js";
import "./session-actions.js";
import "./session-render.js";
import "./send.js";
import "./ask-ai.js";
import "./shell.js";
import "./selftest.js";

function bootstrap() {
  if (attachInput) {
    attachInput.style.display = "none";
    attachInput.addEventListener("change", onFilesPicked);
  }
  if (chatApi) chatApi.onUnauthorized(redirectToLogin);

  items.style.minHeight = "0";
  items.style.paddingTop = "20px";
  items.style.paddingBottom = "40px";

  chat.learningAt = Date.now();
  try {
    localStorage.setItem(LEARNING_KEY, String(chat.learningAt));
  } catch (err) {
    /* 隐私模式 */
  }
  renderSidebar();
  renderLearning();
  setHeaderTitle(LEARNING);
  setActiveLink("learning");
  if (!SELFTEST) loadQueue();
  loadChatSessions();

  // 移动端默认收起抽屉；桌面端沿用上次的收起偏好
  function applySidebarDefault() {
    if (isMobile()) {
      setCollapsed(true, false);
      return;
    }
    try {
      setCollapsed(localStorage.getItem(collapseKey) === "1", false);
    } catch (err) {
      /* 忽略隐私模式限制 */
    }
  }
  applySidebarDefault();
  const onViewportChange = function () {
    applySidebarDefault();
  };
  if (mobileQuery.addEventListener)
    mobileQuery.addEventListener("change", onViewportChange);
  else if (mobileQuery.addListener) mobileQuery.addListener(onViewportChange);
}

bootstrap();
