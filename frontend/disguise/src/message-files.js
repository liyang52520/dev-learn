/* 消息附件的地址与引用卡片。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
function fileUrl(file) {
  return apiUrl("/api/chat/storage/files/" + encodeURIComponent(file.id));
}

function messageFiles(message) {
  if (!message.files || !message.files.length) return null;
  var row = document.createElement("div");
  row.className = "disguise-msg-files";
  message.files.forEach(function (file) {
    var chip = document.createElement("div");
    chip.className = "disguise-file-chip";
    if (file.isImage) {
      var img = document.createElement("img");
      img.src = fileUrl(file);
      img.alt = file.name || "图片";
      chip.appendChild(img);
    }
    var name = document.createElement("span");
    name.textContent = file.name || "附件";
    chip.appendChild(name);
    row.appendChild(chip);
  });
  return row;
}

function messageQuotes(message) {
  if (!message.quotes || !message.quotes.length) return null;
  var row = document.createElement("div");
  row.className = "disguise-msg-quotes";
  message.quotes.forEach(function (quote) {
    var card = document.createElement("div");
    card.className = "disguise-quote-card";
    card.title = quote.title + "\n" + quote.text;
    var title = document.createElement("div");
    title.className = "disguise-quote-title";
    title.textContent = quote.title;
    var text = document.createElement("div");
    text.className = "disguise-quote-text";
    text.textContent =
      quote.text.length > 120 ? quote.text.slice(0, 120) + "…" : quote.text;
    card.appendChild(title);
    card.appendChild(text);
    row.appendChild(card);
  });
  return row;
}

Object.assign(globalThis, {
  fileUrl,
  messageFiles,
  messageQuotes,
});
