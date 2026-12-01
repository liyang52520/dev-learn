/* 把真实对话的内容块整理成思考 / 搜索 / 浏览 / 正文的展示结构。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function pad2(n) {
  return (n < 10 ? "0" : "") + n;
}

function hostName(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (err) {
    return "";
  }
}

function dateText(value) {
  if (!value) return "";
  var date = new Date(value);
  if (isNaN(date.getTime())) return String(value).slice(0, 10);
  return (
    date.getFullYear() +
    "/" +
    pad2(date.getMonth() + 1) +
    "/" +
    pad2(date.getDate())
  );
}

function fallbackLogo(source, className) {
  var box = document.createElement("span");
  box.className = className + " disguise-site-fallback";
  var name = (source && (source.siteName || hostName(source.url))) || "网";
  box.textContent = name.charAt(0).toUpperCase();
  return box;
}

// 站点图标：有 site_icon 时用图片，加载失败或无图标退化成首字母圆点
function siteLogoNode(source, className) {
  if (!source || !source.siteIcon) return fallbackLogo(source, className);
  var img = document.createElement("img");
  img.className = className;
  img.alt = "";
  img.loading = "lazy";
  img.src = source.siteIcon;
  img.addEventListener("error", function () {
    if (img.parentNode)
      img.parentNode.replaceChild(fallbackLogo(source, className), img);
  });
  return img;
}

function faviconStrip(sources, className) {
  var box = document.createElement("span");
  box.className = className || "";
  sources.slice(0, 4).forEach(function (source) {
    box.appendChild(siteLogoNode(source, "disguise-favicon"));
  });
  return box;
}

// 把回复内容块整理成「思考 / 搜索 / 浏览 / 正文」，与官方展示顺序一致
function buildReplyView(message, streaming) {
  var blocks = message.blocks || [];
  var results = {};
  blocks.forEach(function (block) {
    if (
      block.type === "web_search_tool_result" ||
      block.type === "web_fetch_tool_result"
    ) {
      results[block.tool_use_id] = block;
    }
  });
  var sources = [];
  var byUrl = {};
  function addSource(url, title, publishedAt, meta) {
    if (!url) return null;
    var hit = byUrl[url];
    if (hit) {
      if ((!hit.title || hit.title === url) && title) hit.title = title;
      if (!hit.publishedAt && publishedAt) hit.publishedAt = publishedAt;
      if (!hit.snippet && meta && meta.snippet) hit.snippet = meta.snippet;
      if (!hit.siteIcon && meta && meta.site_icon)
        hit.siteIcon = meta.site_icon;
      if (!hit.siteName && meta && meta.site_name)
        hit.siteName = meta.site_name;
      return hit;
    }
    var source = {
      url: url,
      title: title || url,
      siteName: (meta && meta.site_name) || hostName(url),
      publishedAt: publishedAt || null,
      snippet: (meta && meta.snippet) || null,
      siteIcon: (meta && meta.site_icon) || null,
      index: sources.length + 1,
    };
    sources.push(source);
    byUrl[url] = source;
    return source;
  }

  var steps = [];
  var searchResults = [];
  var mergedSearch = {};
  var pending = [];
  var currentThinking = null;

  function flushText() {
    if (!pending.length) return;
    var markdown = pending
      .map(function (block) {
        return block.text;
      })
      .join("");
    if (markdown.trim()) steps.push({ type: "text", markdown: markdown });
    pending = [];
  }

  blocks.forEach(function (block) {
    if (block.type === "text") {
      pending.push(block);
      return;
    }
    if (block.type === "thinking") {
      if (!block.thinking || !block.thinking.trim()) return;
      if (currentThinking) currentThinking.blocks.push(block);
      else {
        currentThinking = { type: "thinking", blocks: [block] };
        steps.push(currentThinking);
      }
      return;
    }
    if (block.type !== "server_tool_use") return;
    flushText();
    currentThinking = null;
    var input = block.input || {};
    var kind = block.kind || "";
    var result = results[block.id];
    var status = result ? "done" : streaming ? "wip" : "failed";
    if (result && result.type === "web_search_tool_result") {
      status = result.content.some(function (item) {
        return item.type === "web_search_tool_result_error";
      })
        ? "failed"
        : "done";
    } else if (result && result.type === "web_fetch_tool_result") {
      status =
        result.content && result.content.type === "web_fetch_result"
          ? "done"
          : "failed";
    }

    if (input.action === "search") {
      var queries = input.queries || (input.query ? [input.query] : []);
      var found = [];
      if (result && result.type === "web_search_tool_result") {
        result.content.forEach(function (item) {
          if (item.type !== "web_search_result") return;
          var source = addSource(item.url, item.title, item.page_age, item);
          if (!source) return;
          if (searchResults.indexOf(source) === -1) searchResults.push(source);
          if (found.indexOf(source) === -1) found.push(source);
        });
      }
      var deep = kind === "deep_search" || kind === "deep_image_search";
      var last = steps[steps.length - 1];
      var target = deep
        ? last && last.type === "search" && last.kind === kind
          ? last
          : null
        : mergedSearch[kind];
      if (target) {
        target.queries = target.queries.concat(queries);
        found.forEach(function (source) {
          if (target.results.indexOf(source) === -1)
            target.results.push(source);
        });
        if (target.status !== "wip") target.status = status;
      } else {
        var step = {
          type: "search",
          kind: kind,
          queries: queries,
          results: found,
          status: status,
        };
        steps.push(step);
        if (!deep) mergedSearch[kind] = step;
      }
      return;
    }

    var fetched =
      result && result.type === "web_fetch_tool_result" ? result.content : null;
    var page = {
      url:
        input.url ||
        (fetched && fetched.type === "web_fetch_result" ? fetched.url : ""),
      title:
        (fetched &&
          fetched.type === "web_fetch_result" &&
          fetched.content.title) ||
        input.url ||
        "",
      status: status,
    };
    if (input.action === "read_link") {
      // 阅读链接只展示进行中；完成或失败后隐藏，结果仍留在消息里供后续请求
      if (status !== "wip") return;
      addSource(
        page.url,
        page.title,
        fetched && fetched.type === "web_fetch_result"
          ? fetched.published_at
          : null,
      );
      var previous = steps[steps.length - 1];
      if (previous && previous.type === "read_link") previous.links.push(page);
      else steps.push({ type: "read_link", links: [page] });
      return;
    }
    addSource(page.url, page.title);
    var latest = steps[steps.length - 1];
    if (input.action === "open_page") {
      if (latest && latest.type === "open") latest.pages.push(page);
      else steps.push({ type: "open", pages: [page] });
    } else if (input.action === "find_in_page") {
      var pattern = { pattern: input.pattern || "", status: status };
      if (latest && latest.type === "find") latest.patterns.push(pattern);
      else steps.push({ type: "find", patterns: [pattern] });
    }
  });

  var answer = null;
  if (pending.length) {
    var markdown = "";
    var text = "";
    pending.forEach(function (block) {
      text += block.text;
      var indexes = [];
      (block.citations || []).forEach(function (citation) {
        var source = addSource(citation.url, citation.title);
        if (source && indexes.indexOf(source.index) === -1)
          indexes.push(source.index);
      });
      // 与服务端一致：引用位置在块尾，标记要插在尾部空白之前，避免跑到下一段开头
      var body = indexes.length ? block.text.replace(/\s+$/, "") : block.text;
      markdown += body;
      indexes.forEach(function (index) {
        markdown += "[[cite:" + index + "]]";
      });
      markdown += block.text.slice(body.length);
    });
    if (text.trim()) answer = { markdown: markdown, text: text };
  }
  return {
    steps: steps,
    answer: answer,
    sources: sources,
    searchResults: searchResults,
  };
}

// 引用角标：先占位再替换，避免被 Markdown 转义
Object.assign(globalThis, {
  pad2,
  hostName,
  dateText,
  fallbackLogo,
  siteLogoNode,
  faviconStrip,
  buildReplyView,
});
