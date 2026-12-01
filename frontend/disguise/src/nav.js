/* 右侧快速跳转与消息追加。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
var nav = document.createElement("div");
nav.className = "disguise-nav";
nav.style.display = "none";
nav.innerHTML =
  '<div class="disguise-nav-bg"></div>' +
  '<div class="disguise-nav-panel"><div class="disguise-nav-list"></div></div>';
var navList = nav.querySelector(".disguise-nav-list");
document.body.appendChild(nav);

function navMessages() {
  return Array.prototype.slice.call(
    visible.querySelectorAll(".disguise-user-msg"),
  );
}

function setNavActive(index) {
  Array.prototype.forEach.call(navList.children, function (item, i) {
    item.classList.toggle("is-active", i === index);
  });
  revealNavItem(index);
}

// 高亮项如果跑出列表可视区（新提问不断追加时），把列表滚到能看见它的位置
function revealNavItem(index) {
  var item = navList.children[index];
  if (!item) return;
  var listRect = navList.getBoundingClientRect();
  var rect = item.getBoundingClientRect();
  if (rect.top < listRect.top) navList.scrollTop -= listRect.top - rect.top;
  else if (rect.bottom > listRect.bottom)
    navList.scrollTop += rect.bottom - listRect.bottom;
}

var navLockUntil = 0;

function updateNavActive() {
  if (nav.style.display === "none") return;
  if (Date.now() < navLockUntil) return;
  var msgs = navMessages();
  if (!msgs.length) return;
  // 以视口中线为判定线：滚动经过下一条提问时才切换高亮
  var line = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.5;
  var index = 0;
  msgs.forEach(function (msg, i) {
    if (msg.getBoundingClientRect().top <= line) index = i;
  });
  setNavActive(index);
}

// 和官方一致：右侧快速跳转只列用户提问，两条以上才出现
function syncNav() {
  var msgs = navMessages();
  nav.style.display = msgs.length >= 2 ? "flex" : "none";
  navList.innerHTML = "";
  if (msgs.length < 2) return;
  msgs.forEach(function (msg, i) {
    var item = document.createElement("div");
    item.className = "disguise-nav-item";
    item.setAttribute("role", "button");
    item.setAttribute("aria-label", msg.getAttribute("data-nav-title") || "");
    var title = document.createElement("div");
    title.className = "disguise-nav-title";
    title.textContent = msg.getAttribute("data-nav-title") || "";
    var dash = document.createElement("div");
    dash.className = "disguise-nav-dash";
    dash.innerHTML = "<i></i>";
    item.appendChild(title);
    item.appendChild(dash);
    item.addEventListener("click", function () {
      // 点击后先锁住滚动判定，避免平滑滚动过程把高亮改回上一项
      navLockUntil = Date.now() + 1000;
      setNavActive(i);
      msg.scrollIntoView({ block: "center", behavior: "smooth" });
    });
    navList.appendChild(item);
  });
  if (Date.now() < navLockUntil) {
    setNavActive(msgs.length - 1);
  } else {
    updateNavActive();
  }
}

nav.addEventListener("mouseenter", function () {
  nav.classList.add("is-open");
});
nav.addEventListener("mouseleave", function () {
  nav.classList.remove("is-open");
});

var navTick = false;
scroller.addEventListener(
  "scroll",
  function () {
    if (navTick) return;
    navTick = true;
    requestAnimationFrame(function () {
      navTick = false;
      updateNavActive();
    });
  },
  { passive: true },
);

function append(node) {
  visible.appendChild(node);
  syncNav();
  requestAnimationFrame(function () {
    if (scroller) {
      scroller.scrollTop = scroller.scrollHeight;
      scroller.scrollLeft = 0;
    }
    updateNavActive();
  });
}
Object.assign(globalThis, {
  nav,
  navList,
  navMessages,
  setNavActive,
  revealNavItem,
  navLockUntil,
  updateNavActive,
  syncNav,
  navTick,
  append,
});
