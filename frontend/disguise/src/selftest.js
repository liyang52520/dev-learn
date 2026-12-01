/* ?selftest=1 时的本地自测入口。
 * 依赖 runtime 注册到 globalThis 的共享状态；声明在文件末尾统一注册。
 */
if (/[?&]selftest=1/.test(location.search)) {
  window.__selfTest = function () {
    var out = [];
    var start = state.qIndex;
    function ok(name, cond) {
      out.push((cond ? "PASS " : "FAIL ") + name);
    }
    ok("initial idle", state.phase === "idle");
    ok("send disabled", sendBtn.classList.contains("ds-button--disabled"));
    ok("demo rendered", visible.children.length === 4);
    attachBtn.click();
    ok("attach fills question", input.value === QS[start].title);
    ok("phase filled", state.phase === "filled");
    attachBtn.click();
    ok("attach ignored when filled", state.phase === "filled");
    sendBtn.click();
    ok("answer rendered", state.phase === "answered");
    ok("input cleared", input.value === "");
    var bars = visible.querySelectorAll("._0a3d93b[data-rated]");
    ok("rate bar present", bars.length === 1);
    var before = state.qIndex;
    visible.querySelector('[data-rate="4"]').click();
    ok(
      "rate bar kept",
      visible.querySelectorAll("._0a3d93b[data-rated]").length === 1,
    );
    ok("rate selected", visible.querySelectorAll(".is-rated").length === 1);
    ok("rate resets", state.phase === "idle");
    ok("question advanced", state.qIndex === (before + 1) % QS.length);
    visible.querySelector('[data-rate="2"]').click();
    ok(
      "reselect keeps one",
      visible.querySelectorAll(".is-rated").length === 1,
    );
    ok("reselect no advance", state.qIndex === (before + 1) % QS.length);
    attachBtn.click();
    ok(
      "attach next question",
      input.value === QS[(start + 1) % QS.length].title,
    );
    return out.join("\n");
  };
}
