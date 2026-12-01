/* 笔记截图放大与关闭。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
var zoom = document.createElement("div");
zoom.className = "disguise-zoom";
zoom.setAttribute("role", "dialog");
zoom.setAttribute("aria-modal", "true");
zoom.setAttribute("aria-hidden", "true");
zoom.innerHTML =
  '<img class="disguise-zoom-img" alt="">' +
  '<div role="button" tabindex="0" aria-label="关闭大图" class="disguise-zoom-close">' +
  CLOSE_ICON +
  "</div>";
document.body.appendChild(zoom);

function openZoom(src, alt) {
  if (!src) return;
  var img = zoom.querySelector(".disguise-zoom-img");
  img.src = src;
  img.alt = alt || "笔记截图";
  zoom.classList.add("is-open");
  zoom.setAttribute("aria-hidden", "false");
}

function closeZoom() {
  if (!zoom.classList.contains("is-open")) return false;
  zoom.classList.remove("is-open");
  zoom.setAttribute("aria-hidden", "true");
  return true;
}

zoom.addEventListener("click", closeZoom);
searchPanel.addEventListener("click", function (e) {
  var shot =
    e.target && e.target.closest
      ? e.target.closest(".disguise-search-shot")
      : null;
  if (!shot) return;
  if (!window.matchMedia("(min-width:1024px)").matches) return;
  openZoom(shot.currentSrc || shot.src, shot.alt);
});

document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  if (closeZoom()) return;
  closeSearch();
});
Object.assign(globalThis, {
  zoom,
  openZoom,
  closeZoom,
});
