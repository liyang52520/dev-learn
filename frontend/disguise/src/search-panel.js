/* 搜索结果侧栏的打开、关闭与追加。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function openSearch(notes, card, owner) {
  openSearchPanel(function () {
    renderSearch(notes, card);
  }, owner);
}

function closeSearch() {
  if (!searchOpen) return;
  searchOpen = false;
  searchOwner = null;
  document.body.classList.remove("disguise-search-open");
  searchMask.classList.remove("is-open");
  searchPanel.setAttribute("aria-hidden", "true");
  searchPanel.classList.remove("_4771b62");
  searchPanel.classList.remove("_27fc06b");
  searchPanel.classList.add("_6c15980");
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(function () {
    if (searchOpen) return;
    searchPanel.style.display = "none";
    searchPanel.classList.remove("_6c15980");
  }, 220);
}

function appendSources(node, notes, card) {
  if (!notes || !notes.length) return;
  var content = node.querySelector(".ds-assistant-message-main-content");
  if (!content) return;
  var entry = document.createElement("div");
  entry.className = "f93f59e4 disguise-sources";
  entry.setAttribute("role", "button");
  entry.setAttribute("tabindex", "0");
  entry.setAttribute("aria-label", notes.length + " 个网页");
  var logos = document.createElement("div");
  logos.className = "_287b564";
  var shown = Math.min(4, notes.length);
  for (var i = 0; i < shown; i++) {
    logos.appendChild(siteIcon(siteAt(i * 3 + notes.length), "_8e95474"));
  }
  var label = document.createElement("span");
  label.className = "_669a677";
  label.textContent = notes.length + " 个网页";
  entry.appendChild(logos);
  entry.appendChild(label);
  function toggle(e) {
    e.preventDefault();
    e.stopPropagation();
    if (searchOpen && searchOwner === entry) closeSearch();
    else openSearch(notes, card, entry);
  }
  entry.addEventListener("click", toggle);
  entry.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") toggle(e);
  });
  content.appendChild(entry);
}

searchPanel
  .querySelector(".disguise-search-close")
  .addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    closeSearch();
  });
searchMask.addEventListener("click", function () {
  closeSearch();
});

// 桌面端点笔记截图放大查看；移动端保留系统手势缩放，不额外拦截
Object.assign(globalThis, {
  openSearch,
  closeSearch,
  appendSources,
});
