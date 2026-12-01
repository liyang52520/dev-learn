/* 学习答案的逐字输出与滚动跟随。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
// ---- 流式输出 ----
// 普通段落按时间逐字显示；代码块、图片、表格等整块直接出现，不做逐字动画。
var BOTTOM_GAP = 80;
var lastTop = 0;
if (scroller) {
  // 跟随规则：往上翻就停止跟随，滚回底部再继续；只按「滚动方向 + 离底距离」判断。
  // 不监听 wheel 方向，否则小幅上滑会被 scroll 事件立刻判回「在底部」而拉回原位；
  // 也不会因为指针停在代码块等内部滚动区域上而误停跟随。内容变高本身不触发 scroll，不会打断用户阅读。
  scroller.addEventListener(
    "scroll",
    function () {
      var top = scroller.scrollTop;
      if (top < lastTop - 1) {
        stick.on = false;
      } else if (
        scroller.scrollHeight - top - scroller.clientHeight <=
        BOTTOM_GAP
      ) {
        stick.on = true;
      }
      lastTop = top;
    },
    { passive: true },
  );
}

function followScroll(force) {
  if (!scroller) return;
  if (force) stick.on = true;
  if (stick.on) scroller.scrollTop = scroller.scrollHeight;
}

function blockNodes(html) {
  var holder = document.createElement("div");
  holder.innerHTML = html;
  var out = [];
  Array.prototype.forEach.call(holder.childNodes, function (node) {
    if (node.nodeType === 1) {
      out.push(node);
      return;
    }
    if (node.nodeType === 3 && node.nodeValue.trim()) {
      var p = document.createElement("p");
      p.className = "ds-markdown-paragraph";
      p.textContent = node.nodeValue;
      out.push(p);
    }
  });
  return out;
}

var WHOLE_SELECTOR =
  "img,pre,table,svg,video,.code-block,.md-code-block,.table-wrap,.math-block";

function isWholeBlock(node) {
  if (!node || node.nodeType !== 1) return false;
  if (node.matches && node.matches(WHOLE_SELECTOR)) return true;
  return !!(node.querySelector && node.querySelector(WHOLE_SELECTOR));
}

function collectTextNodes(root) {
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  var list = [];
  var total = 0;
  var node;
  while ((node = walker.nextNode())) {
    var full = node.nodeValue;
    list.push({ node: node, full: full, start: total });
    total += full.length;
    node.nodeValue = "";
  }
  return { list: list, total: total };
}

function revealText(list, shown) {
  list.forEach(function (item) {
    var len = shown - item.start;
    var value =
      len <= 0
        ? ""
        : len >= item.full.length
          ? item.full
          : item.full.slice(0, len);
    if (item.node.nodeValue !== value) item.node.nodeValue = value;
  });
}

function typeBlock(content, block, cps, token, done) {
  content.appendChild(block);
  var gather = collectTextNodes(block);
  if (!gather.total) {
    done();
    return;
  }
  var t0 = 0;
  var shown = 0;
  function frame(now) {
    if (token !== streamState.seq) return;
    if (!t0) t0 = now;
    var target = Math.min(gather.total, Math.floor(((now - t0) * cps) / 1000));
    if (target !== shown) {
      revealText(gather.list, target);
      shown = target;
      followScroll();
    }
    if (target < gather.total) requestAnimationFrame(frame);
    else done();
  }
  requestAnimationFrame(frame);
}

function streamAppend(html, rate, labels, card, notes) {
  var token = ++streamState.seq;
  var node = aiNode("", rate, labels, card, true, notes);
  var content = node.querySelector(".ds-assistant-message-main-content");
  var blocks = blockNodes(html);
  var total = 0;
  blocks.forEach(function (b) {
    if (!isWholeBlock(b)) total += (b.textContent || "").length;
  });
  // 速度按整段文字量自适应：整体控制在 2.5~9 秒，短回答不拖沓，长回答不磨人
  var cps = Math.max(220, Math.min(700, total / 9));
  var index = 0;
  stick.on = true;
  append(node);
  function step() {
    if (token !== streamState.seq) return;
    if (index >= blocks.length) {
      finishStream(node, notes, card);
      followScroll();
      return;
    }
    var block = blocks[index++];
    if (isWholeBlock(block)) {
      content.appendChild(block);
      followScroll();
      window.setTimeout(step, 140);
      return;
    }
    typeBlock(content, block, cps, token, step);
  }
  step();
  return node;
}
Object.assign(globalThis, {
  BOTTOM_GAP,
  lastTop,
  followScroll,
  blockNodes,
  WHOLE_SELECTOR,
  isWholeBlock,
  collectTextNodes,
  revealText,
  typeBlock,
  streamAppend,
});
