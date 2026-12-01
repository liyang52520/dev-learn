/* 轻量 Markdown 渲染与剪贴板工具，只服务于本地示例与题目答案。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

// 复制到剪贴板：非安全上下文（http + 局域网 IP）没有 navigator.clipboard，退回 execCommand。
function copyText(text, done) {
  function finish(ok) {
    if (done) done(ok);
  }
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(
      function () {
        finish(true);
      },
      function () {
        finish(legacyCopy(text));
      },
    );
    return;
  }
  finish(legacyCopy(text));
}

function legacyCopy(text) {
  var area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  area.setSelectionRange(0, text.length);
  var ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (err) {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

function codeBlock(text, lang) {
  if (!codeTpl) return "<pre><code>" + esc(text) + "</code></pre>";
  var node = codeTpl.cloneNode(true);
  var pre = node.querySelector("pre");
  if (pre)
    pre.innerHTML = text
      .split("\n")
      .map(function (l) {
        return "<span>" + esc(l) + "</span>";
      })
      .join("\n");
  var label = node.querySelector(".d813de27");
  if (label) label.textContent = lang || "text";
  // 模板里的复制按钮是 DeepSeek 自己的 div.ds-button，没有点击逻辑，补上标记交给事件委托
  var copyLabel = node.querySelector(".code-info-button-text");
  var copyBtn =
    copyLabel && copyLabel.closest ? copyLabel.closest(".ds-button") : null;
  if (copyBtn) copyBtn.setAttribute("data-code-copy", "");
  return node.outerHTML;
}

function md(src) {
  var lines = String(src).split("\n"),
    out = [],
    para = [],
    list = null,
    code = null;
  function flushPara() {
    if (para.length) {
      out.push(
        '<p class="ds-markdown-paragraph">' + inline(para.join(" ")) + "</p>",
      );
      para = [];
    }
  }
  function flushList() {
    if (list) {
      out.push(
        "<" +
          list.tag +
          ">" +
          list.items
            .map(function (x) {
              return "<li>" + inline(x) + "</li>";
            })
            .join("") +
          "</" +
          list.tag +
          ">",
      );
      list = null;
    }
  }
  function pushItem(tag, text) {
    flushPara();
    if (!list || list.tag !== tag) {
      flushList();
      list = { tag: tag, items: [] };
    }
    list.items.push(text);
  }
  lines.forEach(function (line) {
    if (code) {
      if (/^```/.test(line)) {
        out.push(codeBlock(code.lines.join("\n"), code.lang));
        code = null;
      } else code.lines.push(line);
      return;
    }
    if (/^```/.test(line)) {
      flushPara();
      flushList();
      code = { lang: line.replace(/^```/, "").trim(), lines: [] };
      return;
    }
    if (/^###\s+/.test(line)) {
      flushPara();
      flushList();
      out.push("<h3>" + inline(line.replace(/^###\s+/, "")) + "</h3>");
      return;
    }
    if (/^-\s+/.test(line)) {
      pushItem("ul", line.replace(/^-\s+/, ""));
      return;
    }
    if (/^\d+\.\s+/.test(line)) {
      pushItem("ol", line.replace(/^\d+\.\s+/, ""));
      return;
    }
    if (!line.trim()) {
      flushPara();
      flushList();
      return;
    }
    flushList();
    para.push(line);
  });
  flushPara();
  flushList();
  if (code) out.push(codeBlock(code.lines.join("\n"), code.lang));
  return out.join("");
}
Object.assign(globalThis, {
  esc,
  inline,
  copyText,
  legacyCopy,
  codeBlock,
  md,
});
