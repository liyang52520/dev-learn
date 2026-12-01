/* 回答里的思考步骤、搜索步骤与正文引用。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function citeMarkup(html) {
  return String(html).replace(/\[\[cite:(\d+)\]\]/g, function (all, index) {
    return (
      '<sup class="disguise-cite" data-cite="' + index + '">' + index + "</sup>"
    );
  });
}

function thinkingSeconds(view) {
  var total = 0;
  var known = false;
  view.steps.forEach(function (step) {
    if (step.type !== "thinking") return;
    step.blocks.forEach(function (block) {
      if (block.startedAt && block.endedAt) {
        total += (block.endedAt - block.startedAt) / 1000;
        known = true;
      }
    });
  });
  return known ? Math.max(1, Math.round(total)) : 0;
}

function stepNode(step, view, streaming, isLast) {
  var row = document.createElement("div");
  if (step.type === "thinking" || step.type === "text") {
    var html =
      step.type === "thinking"
        ? md(
            step.blocks
              .map(function (block) {
                return block.thinking;
              })
              .join(""),
          )
        : citeMarkup(md(step.markdown));
    row.className =
      "disguise-step is-" + step.type + (isLast ? " is-last" : "");
    var dot = document.createElement("span");
    dot.className =
      "disguise-step-dot" + (streaming && isLast ? " is-active" : "");
    dot.innerHTML = "<i></i>";
    var textBody = document.createElement("div");
    textBody.className = "disguise-step-text";
    textBody.innerHTML = html;
    row.appendChild(dot);
    row.appendChild(textBody);
    return row;
  }

  function toolShell(iconSvg, isLastStep) {
    var shell = document.createElement("div");
    shell.className = "disguise-tool" + (isLastStep ? " is-last" : "");
    var icon = document.createElement("span");
    icon.className = "disguise-tool-icon";
    icon.innerHTML = iconSvg;
    var body = document.createElement("div");
    body.className = "disguise-tool-body";
    shell.appendChild(icon);
    shell.appendChild(body);
    return { shell: shell, body: body };
  }

  if (step.type === "search") {
    var search = toolShell(SEARCH_ICON, isLast);
    row = search.shell;
    if (step.status === "wip") row.classList.add("is-wip");
    var label = document.createElement("span");
    label.className = "disguise-tool-text";
    if (step.status === "wip") {
      label.textContent = step.queries.length
        ? "正在搜索「" + step.queries[0] + "」"
        : "正在搜索…";
    } else if (step.status === "failed") {
      label.textContent = "搜索失败，继续回答";
    } else if (!step.results.length) {
      label.textContent = "没有找到相关网页";
    } else {
      label.textContent = "搜索到 " + step.results.length + " 个网页";
    }
    search.body.appendChild(label);
    if (step.results.length) {
      search.body.appendChild(
        faviconStrip(step.results, "disguise-tool-logos"),
      );
      row.classList.add("is-clickable");
      row.addEventListener("click", function () {
        openSources(step.results, row);
      });
    }
    return row;
  }

  if (step.type === "open") {
    var open = toolShell(BROWSE_ICON, isLast);
    row = open.shell;
    var intro = document.createElement("span");
    intro.className = "disguise-tool-text";
    intro.textContent = "浏览了 " + step.pages.length + " 个页面";
    open.body.appendChild(intro);
    step.pages.slice(0, 5).forEach(function (page) {
      if (!page.url) return;
      open.body.appendChild(pageLink(page));
    });
    return row;
  }

  if (step.type === "find") {
    var find = toolShell(BROWSE_ICON, isLast);
    row = find.shell;
    var findIntro = document.createElement("span");
    findIntro.className = "disguise-tool-text";
    findIntro.textContent = "查找关键词";
    find.body.appendChild(findIntro);
    step.patterns.forEach(function (item) {
      var chip = document.createElement("span");
      chip.className = "disguise-tool-chip";
      chip.textContent = item.pattern;
      find.body.appendChild(chip);
    });
    return row;
  }

  if (step.type === "read_link") {
    var reading = toolShell(LINK_ICON, isLast);
    row = reading.shell;
    var readingText = document.createElement("span");
    readingText.className = "disguise-tool-text is-shimmer";
    readingText.textContent = "正在阅读网页…";
    reading.body.appendChild(readingText);
    step.links.forEach(function (link) {
      if (link.url) reading.body.appendChild(pageLink(link));
    });
    return row;
  }
  return null;
}

function pageLink(page) {
  var link = document.createElement("a");
  link.className = "disguise-tool-link";
  link.href = page.url;
  link.target = "_blank";
  link.rel = "noreferrer";
  var text = document.createElement("span");
  text.className = "disguise-tool-link-text";
  text.textContent = page.title || page.url;
  var arrow = document.createElement("span");
  arrow.className = "disguise-tool-link-arrow";
  arrow.textContent = "↗";
  link.appendChild(text);
  link.appendChild(arrow);
  return link;
}

function processNode(view, streaming, message) {
  if (!view.steps.length) return null;
  var hasThinking = (message.blocks || []).some(function (block) {
    return block.type === "thinking" && block.thinking && block.thinking.trim();
  });
  var wrap = document.createElement("div");
  wrap.className =
    "disguise-process" + (hasThinking ? " has-head" : "") + " is-open";
  if (hasThinking) {
    var head = document.createElement("div");
    head.className = "disguise-process-head";
    head.setAttribute("role", "button");
    head.setAttribute("tabindex", "0");
    var icon = document.createElement("span");
    icon.className = "disguise-process-icon";
    icon.innerHTML = THINK_ICON;
    var title = document.createElement("span");
    var running = streaming && !view.answer;
    title.className = "disguise-process-title" + (running ? " is-shimmer" : "");
    var seconds = thinkingSeconds(view);
    if (!running) {
      title.textContent = seconds
        ? "已思考（用时 " + seconds + " 秒）"
        : "已深度思考";
    } else {
      var lastStep = view.steps[view.steps.length - 1];
      if (lastStep && lastStep.type === "search" && lastStep.status === "wip")
        title.textContent = "正在搜索…";
      else if (lastStep && lastStep.type === "open")
        title.textContent = "正在浏览网页…";
      else title.textContent = "正在思考…";
    }
    var chevron = document.createElement("span");
    chevron.className = "disguise-process-chevron";
    chevron.innerHTML = CHEVRON_ICON;
    head.appendChild(icon);
    head.appendChild(title);
    head.appendChild(chevron);
    function toggle() {
      wrap.classList.toggle("is-open");
    }
    head.addEventListener("click", toggle);
    head.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      toggle();
    });
    wrap.appendChild(head);
  }
  var body = document.createElement("div");
  body.className = "disguise-process-body";
  view.steps.forEach(function (step, index) {
    var node = stepNode(step, view, streaming, index === view.steps.length - 1);
    if (node) body.appendChild(node);
  });
  wrap.appendChild(body);
  return wrap;
}
Object.assign(globalThis, {
  citeMarkup,
  thinkingSeconds,
  stepNode,
  pageLink,
  processNode,
});
