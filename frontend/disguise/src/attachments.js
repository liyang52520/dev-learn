/* 附件选择、上传与引用草稿。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
// ---- 输入框附件与引用 ----
var composerExtra = null;

function ensureComposerExtra() {
  if (composerExtra && composerExtra.parentNode) return composerExtra;
  var mirror = input.parentNode;
  var host = mirror && mirror.parentNode;
  if (!host) return null;
  composerExtra = document.createElement("div");
  composerExtra.className = "disguise-composer-extra";
  host.insertBefore(composerExtra, mirror);
  return composerExtra;
}

function renderComposerExtras() {
  var box = ensureComposerExtra();
  if (!box) return;
  box.innerHTML = "";
  if (chat.pendingQuote) {
    var quote = document.createElement("div");
    quote.className = "disguise-draft-quote";
    var qTitle = document.createElement("div");
    qTitle.className = "disguise-draft-title";
    qTitle.textContent = chat.pendingQuote.title;
    var qText = document.createElement("div");
    qText.className = "disguise-draft-text";
    qText.textContent = chat.pendingQuote.text;
    var qClose = document.createElement("button");
    qClose.type = "button";
    qClose.className = "disguise-draft-close";
    qClose.setAttribute("aria-label", "移除引用");
    qClose.textContent = "×";
    qClose.addEventListener("click", function () {
      chat.pendingQuote = null;
      renderComposerExtras();
      syncSend();
    });
    quote.appendChild(qTitle);
    quote.appendChild(qText);
    quote.appendChild(qClose);
    box.appendChild(quote);
  }
  chat.pendingFiles.forEach(function (file) {
    var chip = document.createElement("div");
    chip.className = "disguise-draft-file";
    var name = document.createElement("span");
    name.textContent = file.name;
    var close = document.createElement("button");
    close.type = "button";
    close.className = "disguise-draft-close";
    close.setAttribute("aria-label", "移除附件");
    close.textContent = "×";
    close.addEventListener("click", function () {
      chat.pendingFiles = chat.pendingFiles.filter(function (item) {
        return item.id !== file.id;
      });
      renderComposerExtras();
      syncSend();
    });
    chip.appendChild(name);
    chip.appendChild(close);
    box.appendChild(chip);
  });
  if (chat.uploading > 0) {
    var loading = document.createElement("div");
    loading.className = "disguise-draft-file is-loading";
    loading.textContent = "附件上传中…";
    box.appendChild(loading);
  }
  box.style.display = box.children.length ? "flex" : "none";
}

function resetComposer() {
  input.value = "";
  chat.pendingQuote = null;
  chat.pendingFiles = [];
  renderComposerExtras();
  syncSend();
}

function onFilesPicked(e) {
  var picked = Array.prototype.slice.call(e.target.files || []);
  e.target.value = "";
  if (!picked.length) return;
  // 上传接口本身带 401 跳转，不再先异步校验登录态，避免慢请求把选择结果拖丢
  picked.forEach(uploadAttachment);
}

function uploadAttachment(file) {
  if (file.size > 20 * 1024 * 1024) {
    toast("附件不能超过 20MB：" + file.name);
    return;
  }
  var id = "f" + chatApi.createId();
  chat.uploading += 1;
  renderComposerExtras();
  chatApi
    .uploadFile(file)
    .then(function (meta) {
      return chatApi.uploadOriginal(id, file).then(function () {
        return meta;
      });
    })
    .then(function (meta) {
      chat.pendingFiles.push({
        id: id,
        serverId: meta.id,
        name: file.name,
        size: file.size,
        isImage: (file.type || "").indexOf("image/") === 0,
        mimeType: file.type || "",
      });
    })
    .catch(function (err) {
      toast(
        "附件上传失败：" + (err && err.message ? err.message : "请稍后再试"),
      );
    })
    .then(function () {
      chat.uploading -= 1;
      renderComposerExtras();
      syncSend();
    });
}
Object.assign(globalThis, {
  composerExtra,
  ensureComposerExtra,
  renderComposerExtras,
  resetComposer,
  onFilesPicked,
  uploadAttachment,
});
