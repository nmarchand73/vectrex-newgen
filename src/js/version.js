// What is running. `version` is package.json's; `build` and `date` are stamped by CI when the site is built
// (see .github/workflows/ci.yml), and stay "dev" on a local copy.
var appVersion = {
  version: "0.6.3",
  build: "dev",
  date: "",
  repo: "https://github.com/nmarchand73/vectrex-newgen"
};

(function () {
  "use strict";
  function show() {
    var el = document.getElementById("version");
    if (!el) return;
    var v = appVersion;
    el.textContent = "v" + v.version + (v.build !== "dev" ? " · " + v.build : " · local") + (v.date ? " · " + v.date : "");
    if (v.build !== "dev") {
      el.href = v.repo + "/commit/" + v.build;
      el.title = "This build on GitHub";
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show);
  else show();
})();
