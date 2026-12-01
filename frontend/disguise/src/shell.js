/* 侧栏收起、提示气泡、复制事件委托等页面外壳。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
// ---- 侧栏：学习对话 + 真实会话，按更新时间统一排序 ----
var sidebarList = document.querySelector("._77cdc67");
var oldGroups = Array.prototype.slice.call(
  document.querySelectorAll("._3098d02"),
);
var groupTpl = oldGroups[0] ? oldGroups[0].cloneNode(true) : null;
var linkTpl = groupTpl
  ? groupTpl.querySelector("a._546d736").cloneNode(true)
  : null;
var newChatBtn = document.querySelector("._5a8ac7a");
oldGroups.forEach(function (g) {
  g.remove();
});

if (newChatBtn) {
  newChatBtn.style.cursor = "pointer";
  newChatBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    startNewSession();
    if (isMobile()) setCollapsed(true, false);
  });
}

var collapseKey = "disguise-sidebar-collapsed";
var sidebarOverlay = document.querySelector("._4cbcd96");
var mobileMenuBtn = document.querySelector("._1aa2651 .ds-button");
var mobileQuery = window.matchMedia("(max-width: 767px)");
var expandBtn = document.createElement("div");
expandBtn.setAttribute("role", "button");
expandBtn.setAttribute("aria-label", "展开侧栏");
expandBtn.className = "disguise-expand";
expandBtn.innerHTML = collapseBtn
  ? collapseBtn.querySelector("svg").outerHTML
  : "";
document.body.appendChild(expandBtn);

function isMobile() {
  return mobileQuery.matches;
}

// 移动端侧栏是浮层抽屉：展开时才有遮罩，收起时遮罩必须隐藏，否则它常驻整页并吞掉所有点击
function setCollapsed(collapsed, persist) {
  sider.classList.toggle("a02af2e6", collapsed);
  document.body.classList.toggle(
    "disguise-sider-open",
    !collapsed && isMobile(),
  );
  expandBtn.style.display = collapsed && !isMobile() ? "flex" : "none";
  // 移动端是临时抽屉，不写入桌面端的收起偏好
  if (persist && !isMobile()) {
    try {
      localStorage.setItem(collapseKey, collapsed ? "1" : "0");
    } catch (err) {
      /* 忽略隐私模式限制 */
    }
  }
  positionWelcome();
}

if (collapseBtn) {
  collapseBtn.style.cursor = "pointer";
  collapseBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    setCollapsed(true, true);
  });
}
expandBtn.addEventListener("click", function () {
  setCollapsed(false, true);
});
if (sidebarOverlay) {
  sidebarOverlay.addEventListener("click", function () {
    setCollapsed(true, false);
  });
}
if (mobileMenuBtn) {
  mobileMenuBtn.style.cursor = "pointer";
  mobileMenuBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    setCollapsed(false, false);
  });
}
// 顶栏第二个按钮是窄屏/移动端的「新增对话」，与侧栏「开启新对话」保持同一行为
var headerNewChatBtn = (function () {
  var list = document.querySelectorAll("._1aa2651 > .ds-button");
  return list.length > 1 ? list[1] : null;
})();
if (headerNewChatBtn) {
  headerNewChatBtn.style.cursor = "pointer";
  headerNewChatBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    startNewSession();
    if (isMobile()) setCollapsed(true, false);
  });
}
// 侧栏搜索按钮：打开会话搜索弹窗（与 ⌘K 等价）
var sidebarSearchBtn = document.querySelector("._23e1c55 .ds-button.d05a0287");
if (sidebarSearchBtn) {
  sidebarSearchBtn.style.cursor = "pointer";
  sidebarSearchBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    openConvoSearch();
  });
}
if (shareBtn) {
  shareBtn.style.cursor = "pointer";
  shareBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    // 只有学习对话的分享会回到复习页；真实会话与新对话不提供分享
    if (state.view !== "learning") return;
    window.open(BASE + "review", "_blank", "noopener");
  });
}

input.addEventListener("input", syncSend);
input.addEventListener("keydown", function (e) {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    if (isActiveStreaming()) return;
    submit();
  }
});
sendBtn.addEventListener("click", function (e) {
  e.preventDefault();
  submit();
});
attachBtn.addEventListener("click", onAttach, true);
window.addEventListener("resize", autoGrow);
autoGrow();

var toastEl = document.createElement("div");
toastEl.className = "disguise-toast";
document.body.appendChild(toastEl);
var toastTimer = 0;

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(function () {
    toastEl.classList.remove("show");
  }, 2600);
}

var tip = document.createElement("div");
tip.className = "disguise-tip";
document.body.appendChild(tip);

function showTip(el) {
  var text = el.getAttribute("data-tip");
  if (!text) return;
  tip.textContent = text;
  var rect = el.getBoundingClientRect();
  tip.style.left = Math.round(rect.left + rect.width / 2) + "px";
  tip.style.top = Math.round(rect.top - 6) + "px";
  tip.classList.add("show");
}

function hideTip() {
  tip.classList.remove("show");
}

document.addEventListener("mouseover", function (e) {
  var el = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
  if (el) showTip(el);
});
document.addEventListener("mouseout", function (e) {
  var el = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
  if (el) hideTip();
});
document.addEventListener("click", hideTip, true);

document.addEventListener("click", function (e) {
  var btn =
    e.target && e.target.closest ? e.target.closest("[data-code-copy]") : null;
  if (!btn) return;
  e.preventDefault();
  var block = btn.closest(".code-block, .md-code-block");
  var pre = block ? block.querySelector("pre") : null;
  if (!pre) return;
  copyText(pre.textContent, function (ok) {
    flashCopyLabel(btn, ok);
  });
});

function flashCopyLabel(btn, ok) {
  var target = btn.querySelector(".code-info-button-text") || btn;
  if (target.dataset.copying === "1") return;
  target.dataset.copying = "1";
  var original = target.textContent;
  target.textContent = ok ? "已复制" : "复制失败";
  window.setTimeout(function () {
    target.textContent = original;
    delete target.dataset.copying;
  }, 1600);
}
window.addEventListener("scroll", hideTip, true);

Object.assign(globalThis, {
  sidebarList,
  oldGroups,
  groupTpl,
  linkTpl,
  newChatBtn,
  collapseKey,
  sidebarOverlay,
  mobileMenuBtn,
  mobileQuery,
  expandBtn,
  isMobile,
  setCollapsed,
  headerNewChatBtn,
  sidebarSearchBtn,
  toastEl,
  toastTimer,
  toast,
  tip,
  showTip,
  hideTip,
  flashCopyLabel,
});
