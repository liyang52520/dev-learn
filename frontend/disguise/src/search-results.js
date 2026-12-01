/* 搜索结果卡片与来源列表的渲染。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
// ---- 搜索结果侧栏 ----
// 每题笔记伪装成一条网页搜索结果：入口是官方引用胶囊（N 个网页），
// 桌面端作为主列兄弟节点把聊天区挤窄，窄屏与移动端变成底部弹层。
var SITES = [
  { name: "CSDN", color: "#fc5531" },
  { name: "博客园", color: "#2b6698" },
  { name: "知乎", color: "#1772f6" },
  { name: "掘金", color: "#1e80ff" },
  { name: "InfoQ", color: "#0b64c4" },
  { name: "开源中国", color: "#11a75c" },
  { name: "简书", color: "#ea6f5a" },
  { name: "SegmentFault", color: "#009a61" },
  { name: "DBAplus", color: "#2f6fdb" },
  { name: "阿里云", color: "#ff6a00" },
];

var searchMask = document.createElement("div");
searchMask.className = "disguise-search-mask";
var searchPanel = document.createElement("div");
searchPanel.className = "disguise-search _519be07 _233f913";
searchPanel.style.display = "none";
searchPanel.setAttribute("aria-hidden", "true");
searchPanel.innerHTML =
  '<div class="_26c5bc2 disguise-search-inner">' +
  '<div class="_2c74d7a">' +
  '<div class="_560dc64"></div>' +
  '<div role="heading">搜索结果</div>' +
  '<div class="f59a0d3b"></div>' +
  '<div role="button" tabindex="0" aria-label="关闭搜索结果" ' +
  'class="ds-button ds-button--iconLabelTertiary ds-button--icon ds-button--capsule ds-button--m ' +
  'ds-button--icon-relative-m _5d271a3 disguise-search-close">' +
  '<div class="ds-button__background"></div>' +
  '<div class="ds-button__icon ds-button__icon--last-child">' +
  CLOSE_ICON +
  "</div>" +
  "</div></div>" +
  '<div class="disguise-search-body"><div class="_223dd7b"></div></div>' +
  "</div>";
(document.querySelector(".c3ecdb44") || document.body).appendChild(searchPanel);
document.body.appendChild(searchMask);

var searchOpen = false;
var searchOwner = null;
var searchTimer = 0;

function siteAt(index) {
  return SITES[Math.abs(index) % SITES.length];
}

function siteIcon(site, className) {
  var icon = document.createElement("div");
  icon.className = className + " site_logo_back disguise-site-icon";
  icon.style.background = site.color;
  var letter = document.createElement("span");
  letter.textContent = site.name.charAt(0);
  icon.appendChild(letter);
  return icon;
}

function fakeDate(index) {
  var y = 2023 + (index % 4);
  var m = ((index * 7 + 3) % 12) + 1;
  var d = ((index * 13 + 5) % 27) + 1;
  var pad = function (n) {
    return (n < 10 ? "0" : "") + n;
  };
  return y + "/" + pad(m) + "/" + pad(d);
}

function resultTitle(card, total, index) {
  var base = (card && card.question && card.question.title) || "面试题整理";
  if (total <= 1) return base + " - 面试题解析";
  return base + "（" + (index + 1) + "） - 面试题解析";
}

function plainText(html) {
  var tmp = document.createElement("div");
  tmp.innerHTML = html || "";
  return (tmp.textContent || "").replace(/\s+/g, " ").trim();
}

// 笔记默认收起：只留标题与一行摘要，点标题展开详情；同时只展开一条，点别的会收起上一条
function renderSearch(notes, card) {
  var list = searchPanel.querySelector("._223dd7b");
  list.innerHTML = "";
  notes.forEach(function (note, i) {
    var site = siteAt(i * 5 + notes.length);
    var item = document.createElement("div");
    item.className = "c64652fe disguise-search-item";
    var box = document.createElement("div");
    box.className = "c2da4a0a _3583d04";
    var meta = document.createElement("div");
    meta.className = "_1fd914b";
    meta.appendChild(siteIcon(site, "fc7d1f08"));
    var name = document.createElement("span");
    name.className = "_9efb180";
    name.textContent = site.name;
    meta.appendChild(name);
    var sep = document.createElement("div");
    sep.className = "_4b30747";
    meta.appendChild(sep);
    var date = document.createElement("span");
    date.className = "d79666ac";
    date.textContent = fakeDate(i);
    meta.appendChild(date);
    var cite = document.createElement("span");
    cite.className = "ds-markdown-cite _230d79f";
    cite.textContent = String(i + 1);
    meta.appendChild(cite);

    var title = document.createElement("div");
    title.className = "_8d3001c search-view-card__title";
    title.textContent = resultTitle(card, notes.length, i);

    var head = document.createElement("div");
    head.className = "disguise-search-head";
    head.setAttribute("role", "button");
    head.setAttribute("tabindex", "0");
    head.setAttribute("aria-expanded", "false");
    head.setAttribute("aria-label", "展开：" + title.textContent);
    var titleRow = document.createElement("div");
    titleRow.className = "disguise-search-title-row";
    var chevron = document.createElement("span");
    chevron.className = "disguise-search-chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.innerHTML = CHEVRON_ICON;
    titleRow.appendChild(title);
    titleRow.appendChild(chevron);

    var previewText =
      note.kind === "markdown"
        ? plainText(note.html)
        : "内容整理自 PDF 原文截图，包含完整题目、答案要点与示例。";
    var preview = document.createElement("div");
    preview.className = "disguise-search-preview";
    preview.textContent = previewText || "点击展开查看完整内容";

    head.appendChild(meta);
    head.appendChild(titleRow);
    head.appendChild(preview);
    box.appendChild(head);

    var detail = document.createElement("div");
    detail.className = "disguise-search-detail";
    if (note.kind === "markdown") {
      var body = document.createElement("div");
      body.className =
        "d153a905 search-view-card__snippet disguise-search-md ds-assistant-message-main-content";
      body.innerHTML = note.html || "";
      detail.appendChild(body);
    } else {
      (note.files || []).forEach(function (file) {
        var shot = document.createElement("img");
        shot.className = "disguise-search-shot";
        shot.loading = "lazy";
        shot.src = file.file;
        shot.alt = "原文截图";
        if (file.width) shot.width = file.width;
        if (file.height) shot.height = file.height;
        detail.appendChild(shot);
      });
    }
    box.appendChild(detail);

    function setOpen(open) {
      item.classList.toggle("is-expanded", open);
      head.setAttribute("aria-expanded", open ? "true" : "false");
      head.setAttribute(
        "aria-label",
        (open ? "收起：" : "展开：") + title.textContent,
      );
    }
    function toggle() {
      var open = !item.classList.contains("is-expanded");
      Array.prototype.forEach.call(
        list.querySelectorAll(".disguise-search-item.is-expanded"),
        function (other) {
          other.classList.remove("is-expanded");
          var otherHead = other.querySelector(".disguise-search-head");
          if (!otherHead) return;
          otherHead.setAttribute("aria-expanded", "false");
          var otherTitle = otherHead.querySelector(".search-view-card__title");
          if (otherTitle)
            otherHead.setAttribute(
              "aria-label",
              "展开：" + otherTitle.textContent,
            );
        },
      );
      setOpen(open);
    }
    head.addEventListener("click", toggle);
    head.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      toggle();
    });

    item.appendChild(box);
    list.appendChild(item);
  });
  list.scrollTop = 0;
}

// 真实对话的网页来源：条目结构对齐官方「搜索结果」卡片（站点、日期、编号、标题、摘要）
function renderSourceCards(sources) {
  var list = searchPanel.querySelector("._223dd7b");
  list.innerHTML = "";
  sources.forEach(function (source) {
    var item = document.createElement("a");
    item.className = "disguise-source";
    item.href = source.url;
    item.target = "_blank";
    item.rel = "noreferrer";
    var meta = document.createElement("div");
    meta.className = "disguise-source-meta";
    meta.appendChild(siteLogoNode(source, "disguise-source-logo"));
    if (source.siteName) {
      var site = document.createElement("span");
      site.className = "disguise-source-site";
      site.textContent = source.siteName;
      meta.appendChild(site);
    }
    var date = dateText(source.publishedAt);
    if (date) {
      if (source.siteName) {
        var sep = document.createElement("span");
        sep.className = "disguise-source-sep";
        meta.appendChild(sep);
      }
      var published = document.createElement("span");
      published.className = "disguise-source-date";
      published.textContent = date;
      meta.appendChild(published);
    }
    var index = document.createElement("span");
    index.className = "disguise-source-index";
    index.textContent = String(source.index);
    meta.appendChild(index);
    var title = document.createElement("div");
    title.className = "disguise-source-title";
    title.textContent = source.title;
    item.appendChild(meta);
    item.appendChild(title);
    if (source.snippet) {
      var snippet = document.createElement("div");
      snippet.className = "disguise-source-snippet";
      snippet.textContent = source.snippet;
      item.appendChild(snippet);
    }
    list.appendChild(item);
  });
  list.scrollTop = 0;
}

function openSources(sources, owner) {
  if (!sources || !sources.length) return;
  openSearchPanel(function () {
    renderSourceCards(sources);
  }, owner);
}

function openSearchPanel(render, owner) {
  render();
  searchOwner = owner || null;
  if (searchOpen) return;
  searchOpen = true;
  // 侧栏打开后聊天列被挤窄，右侧快速跳转会压到侧栏上，先收起
  document.body.classList.add("disguise-search-open");
  searchPanel.style.display = "flex";
  searchPanel.setAttribute("aria-hidden", "false");
  searchMask.classList.add("is-open");
  window.clearTimeout(searchTimer);
  void searchPanel.offsetWidth;
  searchPanel.classList.add("_4771b62");
  searchTimer = window.setTimeout(function () {
    searchPanel.classList.remove("_4771b62");
    searchPanel.classList.add("_27fc06b");
  }, 210);
}

Object.assign(globalThis, {
  SITES,
  searchMask,
  searchPanel,
  searchOpen,
  searchOwner,
  searchTimer,
  siteAt,
  siteIcon,
  fakeDate,
  resultTitle,
  plainText,
  renderSearch,
  renderSourceCards,
  openSources,
  openSearchPanel,
});
