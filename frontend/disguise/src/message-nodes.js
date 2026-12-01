/* 用户消息、助手消息与流式更新。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function tagTips(root, labels) {
  if (!root) return;
  Array.prototype.forEach.call(
    root.querySelectorAll(".ds-button"),
    function (b, i) {
      if (labels[i]) b.setAttribute("data-tip", labels[i]);
    },
  );
}

function userNode(text) {
  var node = userTpl.cloneNode(true);
  node.removeAttribute("data-virtual-list-item-key");
  node.classList.add("disguise-user-msg");
  node.setAttribute("data-nav-title", text);
  node.querySelector(".ds-collapsible-text span").textContent = text;
  var actions = node.querySelector("._11d6b3a");
  if (actions) {
    tagTips(actions, ["复制", "编辑"]);
    var buttons = actions.querySelectorAll(".ds-button");
    if (buttons[0]) {
      buttons[0].style.cursor = "pointer";
      buttons[0].addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        copyText(text);
      });
    }
    if (buttons[1]) buttons[1].style.cursor = "pointer";
  }
  return node;
}

function disclaimerNode() {
  var p = document.createElement("p");
  p.className = "disguise-disclaimer";
  p.textContent = "本回答由 AI 生成，内容仅供参考，请仔细甄别";
  return p;
}
function aiNode(html, rate, labels, card, streaming, notes) {
  var node = aiTpl.cloneNode(true);
  node.removeAttribute("data-virtual-list-item-key");
  var root = node.querySelector("._74c0879");
  var content = node.querySelector(".ds-assistant-message-main-content");
  var bar = node.querySelector("._0a3d93b");
  Array.prototype.slice.call(root.children).forEach(function (child) {
    if (child !== content && child !== bar) child.remove();
  });
  var sources = node.querySelector(".f93f59e4");
  if (sources) sources.remove();
  content.innerHTML = html;
  // 流式输出时免责声明与底部操作栏等整段说完再出现
  if (!streaming) {
    content.appendChild(disclaimerNode());
    appendSources(node, notes, card);
  }
  if (!bar) return node;
  bar.style.display = streaming ? "none" : "flex";
  var group = bar.querySelector("._965abe9");
  if (group) group.style.opacity = "1";
  if (!rate) {
    tagTips(bar, ["复制", "重新生成", "点赞", "点踩", "朗读", "分享"]);
    return node;
  }
  bar.setAttribute("data-rated", "0");
  var buttons = bar.querySelectorAll(".ds-button");
  // 评分只绑定前四个按钮；第五个改成撤销，最后一个可跳到题目编辑页
  var rateTips = ["忘记", "模糊", "记得", "简单"];
  [].slice.call(buttons, 0, 4).forEach(function (b, i) {
    var tip = rateTips[i] + (labels && labels[i] ? " · 下次 " + labels[i] : "");
    b.setAttribute("data-rate", String(i + 1));
    b.setAttribute("data-tip", tip);
    b.setAttribute("aria-label", tip);
    b.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      selectRate(node, i);
    });
  });
  if (buttons[4]) {
    // 图标沿用原来的「朗读」，悬停提示改成「撤销」，点击实际是撤销评分
    buttons[4].setAttribute("data-tip", "撤销");
    buttons[4].setAttribute("aria-label", "撤销");
    buttons[4].style.cursor = "pointer";
    buttons[4].addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      undoRate(node);
    });
  }
  if (buttons[5] && card && card.qid) {
    var editTip = "编辑这道题（新标签页打开）";
    buttons[5].setAttribute("data-tip", editTip);
    buttons[5].setAttribute("aria-label", editTip);
    buttons[5].style.cursor = "pointer";
    buttons[5].addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      window.open(editUrl(card.qid), "_blank", "noopener");
    });
  }
  return node;
}

function finishStream(node, notes, card) {
  var content = node.querySelector(".ds-assistant-message-main-content");
  if (content && !content.querySelector(".disguise-disclaimer"))
    content.appendChild(disclaimerNode());
  appendSources(node, notes, card);
  var bar = node.querySelector("._0a3d93b");
  if (bar) bar.style.display = "flex";
}

// QID 形如 <topicId>/<题号>，题库后台按 /admin/study?tab=bank&topic=&qid= 直接打开编辑器
function editUrl(qid) {
  var parts = String(qid).split("/");
  var topicId = parts.shift() || "";
  return (
    BASE +
    "admin/study?tab=bank&topic=" +
    encodeURIComponent(topicId) +
    "&qid=" +
    encodeURIComponent(parts.join("/"))
  );
}
function userMessageNode(message) {
  var text =
    message.userText !== undefined ? message.userText : message.content || "";
  var node = userNode(text || "");
  var bubble = node.querySelector(".fbb737a4");
  if (bubble) {
    var files = messageFiles(message);
    var quotes = messageQuotes(message);
    if (quotes) bubble.insertBefore(quotes, bubble.firstChild);
    if (files) bubble.insertBefore(files, bubble.firstChild);
  }
  if (!text && message.files && message.files.length) {
    node.setAttribute("data-nav-title", message.files[0].name || "附件");
  }
  return node;
}

function assistantMessageNode(message) {
  var streaming =
    message.status === "pending" || message.status === "streaming";
  var view = buildReplyView(message, streaming);
  var answerHtml = view.answer ? citeMarkup(md(view.answer.markdown)) : "";
  var node = aiNode(answerHtml, false, null, null, true);
  var root = node.querySelector("._74c0879");
  var content = node.querySelector(".ds-assistant-message-main-content");
  var plain = view.answer ? view.answer.text : "";

  var process = processNode(view, streaming, message);
  if (process) {
    // 官方模板里正文容器可能被额外的分组节点包了一层，按真实父节点插入思考块
    if (content && content.parentNode)
      content.parentNode.insertBefore(process, content);
    else if (root) root.insertBefore(process, root.firstChild);
  }

  if (content && !answerHtml && streaming && !process) {
    content.innerHTML =
      '<p class="ds-markdown-paragraph disguise-pending">正在思考…</p>';
  }
  if (content && message.error && message.error.message) {
    var error = document.createElement("p");
    error.className = "disguise-error";
    error.textContent = "回答失败：" + message.error.message;
    content.appendChild(error);
  }
  if (content && !streaming) {
    content.appendChild(disclaimerNode());
    if (view.searchResults.length)
      content.appendChild(sourcesPill(view.searchResults));
    content.addEventListener("click", function (e) {
      var cite =
        e.target && e.target.closest
          ? e.target.closest(".disguise-cite")
          : null;
      if (!cite) return;
      e.preventDefault();
      e.stopPropagation();
      openSources(view.sources, cite);
    });
  }
  var bar = node.querySelector("._0a3d93b");
  if (bar) {
    if (streaming) {
      bar.style.display = "none";
    } else {
      bar.style.display = "flex";
      var group = bar.querySelector("._965abe9");
      if (group) group.style.opacity = "1";
      tagTips(bar, ["复制", "重新生成", "点赞", "点踩", "朗读", "分享"]);
      var buttons = bar.querySelectorAll(".ds-button");
      if (buttons[0]) {
        buttons[0].style.cursor = "pointer";
        buttons[0].addEventListener("click", function (e) {
          e.preventDefault();
          copyText(plain);
        });
      }
      if (buttons[1]) {
        buttons[1].style.cursor = "pointer";
        buttons[1].addEventListener("click", function (e) {
          e.preventDefault();
          regenerateReply(message.id);
        });
      }
      [2, 3].forEach(function (i) {
        if (buttons[i]) {
          buttons[i].style.cursor = "pointer";
          buttons[i].addEventListener("click", function (e) {
            e.preventDefault();
            buttons[i].classList.toggle("is-rated");
          });
        }
      });
    }
  }
  var versions = versionNode(message);
  if (versions) {
    if (content && content.parentNode)
      content.parentNode.insertBefore(versions, content.nextSibling);
    else if (root) root.appendChild(versions);
  }
  return node;
}

Object.assign(globalThis, {
  tagTips,
  userNode,
  disclaimerNode,
  aiNode,
  finishStream,
  editUrl,
  userMessageNode,
  assistantMessageNode,
});
