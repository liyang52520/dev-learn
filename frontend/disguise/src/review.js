/* 复习流程：到期队列、显示答案后的评分、撤销与空队列提示。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function loadQueue() {
  if (review.loading) return review.pending;
  review.loading = true;
  review.pending = apiGet("/api/review/queue?limit=5")
    .then(function (data) {
      review.cards = data.cards || [];
      review.card = review.cards[0] || null;
      review.ready = true;
    })
    .catch(function () {
      review.ready = false;
    })
    .then(function () {
      review.loading = false;
    });
  return review.pending;
}

// 服务端只给卡片 30 分钟排队时间，超时评分会返回 409。
// 重新取一次队列即可那张卡续期；找到就返回，没找到说明已被别处处理或已过期。
function reloadCard(cardId) {
  return apiGet("/api/review/queue?limit=20")
    .then(function (data) {
      review.ready = true;
      review.cards = data.cards || [];
      var found = null;
      review.cards.forEach(function (item) {
        if (item.cardId === cardId) found = item;
      });
      if (found) review.card = found;
      return found;
    })
    .catch(function () {
      return null;
    });
}

function cardTitle(card) {
  if (!card) return "";
  return card.question ? card.question.title : card.qid;
}

function notice(text) {
  append(
    aiNode('<p class="ds-markdown-paragraph">' + esc(text) + "</p>", false),
  );
}

function notifyEmpty() {
  if (!review.ready || review.emptyNotified) return;
  review.emptyNotified = true;
  notice("今天的复习已经全部完成了，明天再来吧。");
}
function selectRate(node, index) {
  var bar = node.querySelector("._0a3d93b");
  if (!bar) return;
  if (bar.getAttribute("data-rated") === "1") return;
  var buttons = bar.querySelectorAll(".ds-button");
  var card = review.ready ? review.card : null;
  // 撤销后重新评分时，当前卡必须还是这条回答对应的那张卡，
  // 否则评分会被写到别的题上：直接拒绝。
  var barCard = Number(bar.getAttribute("data-card-id") || 0);
  if (barCard && (!card || card.cardId !== barCard)) {
    resetRateBar(bar);
    notice("这张卡已经重新排队，请点输入框左边的附件重新抽题。");
    return;
  }
  // 撤销后 phase 已回到 idle，但队列里仍是同一张卡时允许直接重评
  if (
    state.phase !== "answered" &&
    !(barCard && card && card.cardId === barCard)
  )
    return;
  Array.prototype.forEach.call(buttons, function (b, i) {
    b.classList.toggle("is-rated", i === index);
  });
  if (!card) {
    // 只有自测模式会走到本地题；正常页面没有卡片时不能假装评分成功
    if (!SELFTEST) {
      resetRateBar(bar);
      notice("这张卡已经失效，请点输入框左边的附件重新抽题。");
      return;
    }
    bar.setAttribute("data-rated", "1");
    bar.setAttribute("data-rating", "local");
    state.phase = "idle";
    state.qIndex = (state.qIndex + 1) % QS.length;
    syncSend();
    return;
  }
  bar.setAttribute("data-rated", "1");
  bar.setAttribute("data-rating", "pending");
  submitRating(bar, card, index + 1);
}

function resetRateBar(bar) {
  bar.setAttribute("data-rated", "0");
  bar.removeAttribute("data-rating");
  bar.removeAttribute("data-undo-token");
  bar.removeAttribute("data-undoing");
  Array.prototype.forEach.call(
    bar.querySelectorAll(".ds-button"),
    function (b) {
      b.classList.remove("is-rated");
    },
  );
}

// 撤销只对「服务端已确认」的最近一次评分生效：
// 没评分、评分请求还在路上、或者已经抽了下一题，点击一律不做任何事，避免重复写学习记录。
function undoRate(node) {
  var bar = node.querySelector("._0a3d93b");
  if (!bar) return;
  if (bar.getAttribute("data-undoing") === "1") return;
  // 本地示例题（接口不可用时）没有写任何数据，撤销只复位选中状态
  if (bar.getAttribute("data-rating") === "local") {
    resetRateBar(bar);
    return;
  }
  if (bar.getAttribute("data-rating") !== "done") return;
  if (state.phase !== "idle") return;
  var token = bar.getAttribute("data-undo-token");
  var cardId = Number(bar.getAttribute("data-card-id") || 0);
  if (!token) return;
  bar.setAttribute("data-undoing", "1");
  apiPost("/api/review/undo", { token: token, clientId: review.clientId })
    .then(function () {
      // token 一次性，先失效再改界面，防止连点重复提交
      bar.removeAttribute("data-undo-token");
      bar.removeAttribute("data-undoing");
      resetRateBar(bar);
      review.emptyNotified = false;
      // 撤销后这张卡会被重新排期（可能立刻到期，也可能几分钟后），
      // 与复习页一致：重新取一次队列；队列里还有这张卡就继续用它，否则用第一张。
      return loadQueue().then(function () {
        var found = null;
        if (review.ready) {
          review.cards.forEach(function (item) {
            if (cardId && item.cardId === cardId) found = item;
          });
          review.card = found || review.cards[0] || null;
        } else {
          review.card = null;
        }
        // 撤销后当前卡可能还是同一张：此时允许直接重评，也允许继续抽新题
        state.phase = "idle";
        bumpLearning();
        if (!review.card) notifyEmpty();
      });
    })
    .catch(function (err) {
      bar.removeAttribute("data-undoing");
      if (err && err.status === 409) {
        // 超过 10 分钟或已被后续评分覆盖：原评分仍然有效，保持选中，不再提供撤销
        bar.removeAttribute("data-undo-token");
        notice("这次评分已经不能撤销了，原评分保持不变。");
        return;
      }
      notice("撤销没有成功，请稍后再试。");
    });
}

function submitRating(bar, card, rating, retried) {
  apiPost("/api/review/answer", {
    cardId: card.cardId,
    rating: rating,
    clientId: review.clientId,
  })
    .then(function (data) {
      bar.setAttribute("data-card-id", String(card.cardId));
      bar.setAttribute("data-rating", "done");
      if (data.undoToken) bar.setAttribute("data-undo-token", data.undoToken);
      review.card = data.next || null;
      state.phase = "idle";
      bumpLearning();
      syncSend();
      if (!review.card) notifyEmpty();
    })
    .catch(function (err) {
      // 卡片排队超时（409）时重新取卡续期并自动补一次提交，用户不需要重复点击
      if (err && err.status === 409 && !retried) {
        reloadCard(card.cardId).then(function (found) {
          if (found) {
            submitRating(bar, found, rating, true);
            return;
          }
          resetRateBar(bar);
          review.card = review.cards[0] || null;
          state.phase = "idle";
          syncSend();
          if (review.card) notice("这张卡已过期，请重新点附件抽题。");
          else notifyEmpty();
        });
        return;
      }
      resetRateBar(bar);
      notice("抱歉，这次评分没有提交成功，请再点一次。");
    });
}
Object.assign(globalThis, {
  loadQueue,
  reloadCard,
  cardTitle,
  notice,
  notifyEmpty,
  selectRate,
  resetRateBar,
  undoRate,
  submitRating,
});
