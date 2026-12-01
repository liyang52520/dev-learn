/* 输入框、发送与题目填充。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
var INPUT_MIN_HEIGHT = 60;
var INPUT_MAX_HEIGHT = inputMirror
  ? parseFloat(getComputedStyle(inputMirror).maxHeight) || 336
  : 336;

// 和官方一致：输入框随内容增高，超过镜像的 max-height 后转为内部滚动
function autoGrow() {
  var next = INPUT_MIN_HEIGHT;
  if (inputMirror) {
    // 末尾补零宽空格：否则以换行结尾时，镜像不会为最后那个空行生成行盒，输入框会少算一行
    inputMirror.textContent = input.value + "\u200b";
    next = inputMirror.scrollHeight;
  }
  next = Math.max(INPUT_MIN_HEIGHT, Math.min(next, INPUT_MAX_HEIGHT));
  input.style.height = next + "px";
  input.style.setProperty("--container-height", next + "px");
}

function syncSend() {
  var streaming = isActiveStreaming();
  var hasText = !!input.value.trim();
  var hasExtra =
    state.view === "real" &&
    (chat.pendingFiles.length > 0 || !!chat.pendingQuote || chat.uploading > 0);
  // 和官方一致：输入框有内容就点亮发送按钮（bd74640a 是页面自带的半透明空态样式）
  if (hasText || hasExtra || streaming) {
    sendBtn.classList.remove("ds-button--disabled");
    sendBtn.classList.remove("bd74640a");
  } else {
    sendBtn.classList.add("ds-button--disabled");
    sendBtn.classList.add("bd74640a");
  }
  sendBtn.classList.toggle("disguise-stop", streaming);
  if (streaming) {
    sendBtn.setAttribute("data-tip", "停止生成");
    sendBtn.setAttribute("aria-label", "停止生成");
  } else {
    sendBtn.removeAttribute("data-tip");
    sendBtn.setAttribute("aria-label", "发送");
  }
  autoGrow();
}

function submit() {
  var text = input.value.trim();
  if (isActiveStreaming()) {
    stopReply();
    return;
  }
  if (state.view === "learning") {
    if (!text || state.phase !== "filled") return;
    bumpLearning();
    input.value = "";
    syncSend();
    closeSearch();
    append(userNode(text));
    var card = review.ready ? review.card : null;
    state.phase = "answered";
    if (!card) {
      if (SELFTEST) {
        var q = QS[state.qIndex];
        streamAppend(q.html, true);
      } else {
        state.phase = "idle";
        syncSend();
        notice("暂时没有可复习的题目，请稍后再试。");
      }
    } else {
      apiGet("/api/review/card-answer?qid=" + encodeURIComponent(card.qid))
        .then(function (data) {
          var answerNode = streamAppend(
            data.answerHtml,
            true,
            card.labels,
            card,
            data.notes,
          );
          if (answerNode) {
            answerNode.setAttribute("data-learning-answer", "1");
            answerNode.setAttribute("data-qid", card.qid);
            answerNode.setAttribute("data-learning-title", cardTitle(card));
          }
          syncSend();
          // 这里失败（卡片排队过期）不额外处理：评分时会重新取卡续期再提交
          apiPost("/api/review/touch", { cardId: card.cardId }).catch(
            function () {},
          );
        })
        .catch(function () {
          state.phase = "idle";
          syncSend();
          notice("这道题的内容暂时取不到，请稍后再试。");
        });
    }
  } else {
    if (!text && !chat.pendingFiles.length && !chat.pendingQuote) return;
    if (chat.uploading > 0) {
      toast("附件还在上传，请稍等。");
      return;
    }
    input.value = "";
    syncSend();
    sendRealMessage(text);
  }
  syncSend();
}

function onAttach(e) {
  if (e.target === attachInput) return;
  e.preventDefault();
  e.stopPropagation();
  if (state.view === "real") {
    if (isActiveStreaming()) return;
    // 文件选择框必须同步打开：异步 await 登录态会丢掉用户手势，浏览器会拦截 click()
    if (attachInput) attachInput.click();
    return;
  }
  if (state.phase !== "idle") return;
  if (SELFTEST) {
    fillQuestion();
    return;
  }
  // 先确认登录态：会话过期时立即去登录页，不能拿缓存或本地假题继续答题
  ensureAuth()
    .then(function (authenticated) {
      if (!authenticated) return;
      if (review.ready) {
        fillQuestion();
        return;
      }
      loadQueue().then(function () {
        if (review.ready) {
          fillQuestion();
        } else if (!auth.redirecting) {
          notice("题目暂时取不到，请稍后再试。");
        }
      });
    })
    .catch(function () {
      notice("网络不可用，请稍后再试。");
    });
}

function fillQuestion() {
  if (state.view !== "learning" || state.phase !== "idle") return;
  if (SELFTEST) {
    if (!QS.length) return;
    input.value = QS[state.qIndex].title;
  } else {
    if (!review.ready) return;
    if (!review.card) {
      notifyEmpty();
      return;
    }
    input.value = cardTitle(review.card);
  }
  state.phase = "filled";
  bumpLearning();
  syncSend();
  input.focus();
}
Object.assign(globalThis, {
  INPUT_MIN_HEIGHT,
  INPUT_MAX_HEIGHT,
  autoGrow,
  syncSend,
  submit,
  onAttach,
  fillQuestion,
});
