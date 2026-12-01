/* Study Hub kit: back-to-hub link, mark-done, resume reading, font size, dark reading mode.
   Stores everything in this browser's localStorage only (keys start with "shub:"). */
(function () {
  "use strict";
  if (window.__shubKit) return; window.__shubKit = true;
  var me = document.currentScript || (function () { var s = document.getElementsByTagName("script"); for (var i = s.length - 1; i >= 0; i--) if (/_hub\/kit\.js/.test(s[i].src)) return s[i]; })();
  if (!me) return;
  var kitURL = new URL(me.src, location.href);
  var rootURL = new URL("../", kitURL);              // hub root folder
  var hubHref = new URL("index.html", rootURL).href;

  function norm(path) {                               // same normaliser as the hub page
    try { path = decodeURIComponent(path); } catch (e) {}
    path = path.replace(/[?#].*$/, "").replace(/\.html?$/i, "").replace(/(^|\/)index$/i, "$1").replace(/\/+$/, "");
    return path.toLowerCase();
  }
  var rootPath = rootURL.pathname;
  var rel = location.pathname.indexOf(rootPath) === 0 ? location.pathname.slice(rootPath.length) : location.pathname;
  var key = norm(rel);
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("shub:" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("shub:" + k, JSON.stringify(v)); } catch (e) {} }
  };
  var title = (document.title || rel.split("/").pop() || "Page").trim();

  // record visit
  var recent = store.get("recent", []).filter(function (r) { return r && r.k !== key; });
  recent.unshift({ k: key, u: rel, t: title, at: Date.now() });
  store.set("recent", recent.slice(0, 30));

  // css
  var l = document.createElement("link"); l.rel = "stylesheet"; l.href = new URL("kit.css", kitURL).href;
  (document.head || document.documentElement).appendChild(l);

  document.documentElement.classList.add("shub-on");
  var prefs = store.get("prefs", {});
  function applyPrefs() {
    var z = prefs.zoom || 100;
    document.documentElement.style.zoom = z === 100 ? "" : String(z / 100);
    document.documentElement.classList.toggle("shub-dark", !!prefs.dark);
  }
  applyPrefs();

  function build() {
    var done = store.get("done", {});
    var bar = document.createElement("div"); bar.id = "shub-bar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Study Hub");
    if (prefs.min) bar.className = "min";
    bar.innerHTML =
      '<a class="shub-home" title="Back to Study Hub">&#8962; Hub</a>' +
      '<span class="shub-more">' +
      '<button class="shub-done" type="button" title="Mark this page as studied"></button>' +
      '<button class="shub-a-" type="button" title="Smaller text">A&minus;</button>' +
      '<button class="shub-a+" type="button" title="Bigger text">A+</button>' +
      '<button class="shub-dk" type="button" title="Dark reading mode">&#9680;</button>' +
      '<button class="shub-top" type="button" title="Back to top">&#8593;</button>' +
      '</span>' +
      '<button class="shub-min" type="button" title="Hide / show tools"></button>';
    bar.querySelector(".shub-home").href = hubHref;
    var dBtn = bar.querySelector(".shub-done"), mBtn = bar.querySelector(".shub-min");
    function paint() {
      var on = !!done[key];
      dBtn.setAttribute("aria-pressed", on ? "true" : "false");
      dBtn.innerHTML = on ? "&#10003; Done" : "&#9744; Mark done";
      mBtn.innerHTML = bar.classList.contains("min") ? "&#8250;" : "&#8249;";
    }
    dBtn.onclick = function () {
      done = store.get("done", {});
      if (done[key]) delete done[key]; else done[key] = Date.now();
      store.set("done", done); paint();
    };
    bar.querySelector(".shub-a-").onclick = function () { prefs.zoom = Math.max(80, (prefs.zoom || 100) - 10); store.set("prefs", prefs); applyPrefs(); };
    bar.querySelector(".shub-a\\+").onclick = function () { prefs.zoom = Math.min(160, (prefs.zoom || 100) + 10); store.set("prefs", prefs); applyPrefs(); };
    bar.querySelector(".shub-dk").onclick = function () { prefs.dark = !prefs.dark; store.set("prefs", prefs); applyPrefs(); };
    bar.querySelector(".shub-top").onclick = function () { window.scrollTo({ top: 0, behavior: "smooth" }); };
    mBtn.onclick = function () { bar.classList.toggle("min"); prefs.min = bar.classList.contains("min"); store.set("prefs", prefs); paint(); };
    paint();
    document.body.appendChild(bar);

    // reading progress + resume
    var prog = document.createElement("div"); prog.id = "shub-progress"; document.body.appendChild(prog);
    var pos = store.get("pos", {});
    function frac() { var h = document.documentElement.scrollHeight - window.innerHeight; return h > 0 ? Math.min(1, window.scrollY / h) : 0; }
    var t = null;
    window.addEventListener("scroll", function () {
      prog.style.width = (frac() * 100).toFixed(1) + "%";
      clearTimeout(t);
      t = setTimeout(function () {
        pos = store.get("pos", {}); var f = frac();
        if (f > 0.03) pos[key] = Math.round(f * 1000) / 1000; else delete pos[key];
        var ks = Object.keys(pos); if (ks.length > 300) delete pos[ks[0]];
        store.set("pos", pos);
        var last = store.get("recent", []); if (last[0] && last[0].k === key) { last[0].p = pos[key] || 0; store.set("recent", last); }
      }, 400);
    }, { passive: true });
    var saved = pos[key];
    if (saved && saved > 0.05 && saved < 0.98 && !location.hash) {
      setTimeout(function () {
        if (window.scrollY > 50) return;
        var toast = document.createElement("div"); toast.id = "shub-toast";
        toast.innerHTML = '<span>Pichli baar ' + Math.round(saved * 100) + '% tak padha tha.</span><button type="button" class="go">Wahi se continue</button><button type="button" class="x" aria-label="Close">&times;</button>';
        toast.querySelector(".go").onclick = function () {
          var h = document.documentElement.scrollHeight - window.innerHeight; window.scrollTo({ top: saved * h, behavior: "smooth" }); toast.remove();
        };
        toast.querySelector(".x").onclick = function () { toast.remove(); };
        document.body.appendChild(toast);
        setTimeout(function () { if (toast.parentNode) toast.remove(); }, 12000);
      }, 600);
    }
  }
  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();
