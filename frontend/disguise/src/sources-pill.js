/* 回答末尾的「N 个网页」引用胶囊。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function sourcesPill(sources) {
  var entry = document.createElement("div");
  entry.className = "disguise-sources";
  entry.setAttribute("role", "button");
  entry.setAttribute("tabindex", "0");
  entry.setAttribute("aria-label", sources.length + " 个网页");
  entry.appendChild(faviconStrip(sources, "disguise-sources-logos"));
  var label = document.createElement("span");
  label.className = "disguise-sources-label";
  label.textContent = sources.length + " 个网页";
  entry.appendChild(label);
  function open(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (searchOpen && searchOwner === entry) closeSearch();
    else openSources(sources, entry);
  }
  entry.addEventListener("click", open);
  entry.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") open(e);
  });
  return entry;
}
Object.assign(globalThis, {
  sourcesPill,
});
