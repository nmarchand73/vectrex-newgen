// Performance governor.
//
// Two jobs:
//  - decide how many pixels the picture is drawn with (the cost of the CRT pass grows with the pixel count, and a
//    phone or a retina screen has a lot of them), and
//  - watch the game: if the emulator stays under real time, or the picture cannot be refreshed fast enough, draw it
//    with fewer pixels (80%, 65%, 50%) until it runs smoothly. It says so on screen, and "Auto quality" in the menu turns
//    it off. It never switches the CRT look off by itself: that is the CRT tile's job.
// It only ever steps down, and remembers the level for a day so the next visit starts at a speed the device can hold.
//
// Add ?perf to the address to see what it measures.
var perf = (function () {
  "use strict";

  var STORE = "vecx.perf.v2"; // (v1 could also switch the CRT off; its stored levels are ignored)
  var STORE_AUTO = "vecx.perf.auto";
  var DAY = 24 * 3600 * 1000;
  // pixel scale of each level, relative to the device pixel ratio (capped at 2)
  var SCALES = [1, 0.8, 0.65, 0.5];
  var my = {
    level: 0,
    // the user's choice (menu tile "Auto quality")
    enabled: true,
    // in force: automation (tests, screenshots) must see a stable picture
    auto: false,
    draws: 0, // CRT frames, counted by crt
    MAX_LEVEL: SCALES.length - 1
  };

  var coarse = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
  // most pixels we ever draw: the picture is soft anyway, and a phone cannot pay for more
  var PIXEL_CAP = coarse ? 1000000 : 2000000;

  // canvas pixels per CSS pixel for a picture of this size on the page
  my.ratio = function (cssW, cssH) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var fit = Math.sqrt(PIXEL_CAP / Math.max(1, cssW * cssH));
    var scale = SCALES[Math.min(my.level, SCALES.length - 1)];
    return Math.max(0.5, Math.min(dpr, fit) * scale);
  };

  function remember() {
    try {
      localStorage.setItem(STORE, JSON.stringify({ level: my.level, until: Date.now() + DAY }));
    } catch (e) { /* private mode */ }
  }

  function recall() {
    try {
      var v = JSON.parse(localStorage.getItem(STORE) || "null");
      if (v && v.until > Date.now() && v.level > 0) my.level = Math.min(v.level | 0, my.MAX_LEVEL);
    } catch (e) { /* nothing stored */ }
  }

  function relayout() {
    if (typeof toggleQuality === "function" && typeof vecscr !== "undefined" && vecscr.clientWidth) {
      toggleQuality(vecscr.clientWidth, vecscr.clientHeight);
    }
  }

  my.setLevel = function (level) {
    level = Math.max(0, Math.min(my.MAX_LEVEL, level | 0));
    if (level === my.level) return;
    my.level = level;
    remember();
    relayout();
  };

  function toast(text) {
    if (!document.body) return;
    var el = document.getElementById("perfToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "perfToast";
      el.setAttribute("role", "status");
      el.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99;max-width:90vw;padding:9px 16px;" +
        "border-radius:12px;font:13px/1.4 system-ui,sans-serif;color:#e8ece9;background:rgba(14,16,22,.92);border:1px solid #2c3a34;" +
        "pointer-events:none;transition:opacity .4s;opacity:0";
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.opacity = "1";
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { el.style.opacity = "0"; }, 5000);
  }

  // the "Auto quality" tile
  my.setEnabled = function (on) {
    my.enabled = !!on;
    my.auto = my.enabled && !navigator.webdriver;
    try { localStorage.setItem(STORE_AUTO, my.enabled ? "1" : "0"); } catch (e) { /* private mode */ }
    if (!my.enabled && my.level > 0) {
      my.level = 0;
      remember();
      relayout();
    }
    bad = 0;
    settleUntil = performance.now() + SETTLE;
    return my.enabled;
  };

  // --- the watch ---------------------------------------------------------------------------------------------------
  var WINDOW = 1500; // ms per measurement
  var SETTLE = 6000; // ms of grace after start-up and after every change
  var raf = 0;
  var last = { t: performance.now(), emu: 0, draws: 0, raf: 0 };
  // emulated 20 ms frames since the start (a game may draw its own picture less often than that)
  function emulated() {
    return typeof vecx !== "undefined" ? vecx.frames | 0 : 0;
  }
  var bad = 0;
  var settleUntil = last.t + SETTLE;
  var hud = null;
  var wantHud = /[?&]perf\b/.test(location.search);
  my.fps = { emu: 0, draws: 0, raf: 0 };

  function tick() {
    raf++;
    requestAnimationFrame(tick);
  }

  // true when one measurement says the machine cannot keep up
  my.struggling = function (emuFps, drawFps, rafFps, crtOn) {
    if (emuFps < 44) return true; // the game (and its music) would run slow
    return crtOn && rafFps > 30 && drawFps < rafFps * 0.5; // the picture would be choppy
  };

  function check() {
    var now = performance.now();
    var dt = (now - last.t) / 1000;
    var emu = emulated();
    var emuFps = (emu - last.emu) / dt;
    var drawFps = (my.draws - last.draws) / dt;
    var rafFps = (raf - last.raf) / dt;
    last = { t: now, emu: emu, draws: my.draws, raf: raf };
    my.fps = { emu: emuFps, draws: drawFps, raf: rafFps };

    var running = typeof vecx !== "undefined" && vecx.running;
    var crtOn = typeof crt !== "undefined" && crt.on;
    var idle = document.hidden || !running || now < settleUntil;
    if (!idle && my.auto && my.struggling(emuFps, drawFps, rafFps, crtOn)) {
      // three bad measurements in a row: a hiccup is not a verdict
      if (++bad >= 3 && my.level < my.MAX_LEVEL) {
        bad = 0;
        settleUntil = now + SETTLE;
        my.setLevel(my.level + 1);
        toast("Smoother mode: the picture is drawn with " + Math.round(SCALES[my.level] * 100) + "% of the pixels. Menu > Auto quality turns this off.");
      }
    } else {
      bad = 0;
    }
    if (wantHud && !hud && document.body) {
      hud = document.createElement("div");
      hud.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99;font:12px/1.4 monospace;color:#9f9;background:#000a;padding:4px 8px;border-radius:6px;pointer-events:none";
      document.body.appendChild(hud);
    }
    if (hud) {
      hud.textContent = "emu " + emuFps.toFixed(0) + "/50  crt " + drawFps.toFixed(0) + "/" + rafFps.toFixed(0) +
        "  level " + my.level + (my.auto ? "" : my.enabled ? " (automation)" : " (auto off)") + "  " + (typeof vecscr !== "undefined" ? vecscr.width + "x" + vecscr.height : "");
    }
  }

  my.init = function () {
    try { my.enabled = localStorage.getItem(STORE_AUTO) !== "0"; } catch (e) { /* private mode */ }
    my.auto = my.enabled && !navigator.webdriver;
    if (my.enabled) recall();
    requestAnimationFrame(tick);
    setInterval(check, WINDOW);
  };

  my.init();
  return my;
})();
