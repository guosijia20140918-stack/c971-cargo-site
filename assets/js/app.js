(function () {
  "use strict";

  var I18N = window.SITE_I18N || { zh: {}, ru: {} };
  var STORAGE_KEY = "luqiao.lang";
  var current = "zh";
  var trackState = null;
  var formErrors = [];

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function dict() { return I18N[current] || I18N.zh || {}; }

  function t(key) {
    var d = dict();
    return Object.prototype.hasOwnProperty.call(d, key) ? d[key] : (I18N.zh[key] || key);
  }

  function locale() {
    return current === "ru" ? "ru-RU" : "zh-CN";
  }

  /* ---------- language ---------- */

  function detectLang() {
    var saved = null;
    try { saved = window.localStorage.getItem(STORAGE_KEY); } catch (e) { saved = null; }
    if (saved === "ru" || saved === "zh") return saved;
    var nav = (navigator.language || "zh").toLowerCase();
    return nav.indexOf("ru") === 0 ? "ru" : "zh";
  }

  function applyLang(lang, remember) {
    current = (lang === "ru") ? "ru" : "zh";
    var d = dict();

    document.documentElement.lang = current === "ru" ? "ru" : "zh-CN";
    if (d["meta.title"]) document.title = d["meta.title"];
    var desc = $('meta[name="description"]');
    if (desc && d["meta.desc"]) desc.setAttribute("content", d["meta.desc"]);

    $$("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var value = t(key);
      if (typeof value !== "string") return;
      if (value.indexOf("<") !== -1) el.innerHTML = value;
      else el.textContent = value;
    });

    $$("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(",").forEach(function (pair) {
        var parts = pair.split(":");
        if (parts.length < 2) return;
        el.setAttribute(parts[0].trim(), t(parts.slice(1).join(":").trim()));
      });
    });

    $$(".lang-btn").forEach(function (btn) {
      var isActive = btn.getAttribute("data-lang") === current;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });

    if (remember) {
      try { window.localStorage.setItem(STORAGE_KEY, current); } catch (e) { /* ignore */ }
    }

    if (trackState) renderTrack();
    renderFormErrors();
    setRouteLabels();
  }

  /* 窄屏表格转卡片时需要列名，随语言切换更新 */
  function setRouteLabels() {
    var keys = ["routes.th2", "routes.th3", "routes.th4"];
    $$(".routes tbody tr").forEach(function (row) {
      $$("td", row).forEach(function (cell, index) {
        if (keys[index]) cell.setAttribute("data-label", t(keys[index]));
      });
    });
  }

  /* ---------- mobile nav ---------- */

  function initNav() {
    var burger = $("#burger");
    var nav = $("#primaryNav");
    if (!burger || !nav) return;

    function setOpen(open) {
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      nav.classList.toggle("is-open", open);
    }

    burger.addEventListener("click", function () {
      setOpen(burger.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setOpen(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) setOpen(false);
    });
  }

  /* ---------- header shadow ---------- */

  function initHeader() {
    var header = $("#siteHeader");
    if (!header) return;
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- tracking ---------- */

  function hashOf(text) {
    var h = 0;
    for (var i = 0; i < text.length; i += 1) {
      h = (h * 31 + text.charCodeAt(i)) % 100000;
    }
    return h;
  }

  function fmtDate(date, opts) {
    try {
      return new Intl.DateTimeFormat(locale(), opts).format(date);
    } catch (e) {
      return date.toISOString().slice(0, 10);
    }
  }

  function buildTrack(raw) {
    var code = raw.trim().toUpperCase();
    var seed = hashOf(code);
    var routeIndex = (seed % 5) + 1;
    var doneCount = 2 + (seed % 4); /* 2..5 个节点已完成 */
    var now = new Date();

    var stages = ["taken", "export", "transit", "import", "delivery", "done"].map(function (key, index) {
      var at = new Date(now.getTime());
      at.setDate(at.getDate() + (index - doneCount) * 2 + 1);
      at.setHours(9 + (index % 4), (seed + index * 13) % 60, 0, 0);
      return { key: key, at: at };
    });

    return {
      code: code,
      routeKey: "routes.r" + routeIndex + ".from",
      doneCount: doneCount,
      stages: stages,
      eta: stages[stages.length - 1].at
    };
  }

  function renderTrack() {
    if (!trackState) return;
    var panel = $("#trackPanel");
    var timeline = $("#trackTimeline");
    if (!panel || !timeline) return;

    $("#trackOrder").textContent = trackState.code;
    $("#trackRoute").textContent = t(trackState.routeKey);
    $("#trackEta").textContent = fmtDate(trackState.eta, { year: "numeric", month: "short", day: "numeric" });
    $("#trackStatus").textContent = t("st." + trackState.stages[Math.min(trackState.doneCount, 5)].key);
    $("#trackProgress").style.width = Math.round((trackState.doneCount / 6) * 100) + "%";

    timeline.innerHTML = "";
    trackState.stages.forEach(function (stage, index) {
      var li = document.createElement("li");
      if (index < trackState.doneCount) li.className = "is-done";
      else if (index === trackState.doneCount) li.className = "is-current";

      var label = document.createElement("b");
      label.textContent = t("st." + stage.key);
      var time = document.createElement("time");
      time.setAttribute("datetime", stage.at.toISOString());
      time.textContent = fmtDate(stage.at, { month: "short", day: "numeric" }) + " · " +
        String(stage.at.getHours()).padStart(2, "0") + ":" + String(stage.at.getMinutes()).padStart(2, "0");
      li.appendChild(label);
      li.appendChild(time);
      timeline.appendChild(li);
    });

    panel.hidden = false;
  }

  function initTrack() {
    var form = $("#trackForm");
    var input = $("#trackInput");
    var error = $("#trackError");
    var close = $("#trackClose");
    if (!form || !input) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var value = input.value.trim();
      if (value.length < 6) {
        error.textContent = t("track.error");
        error.hidden = false;
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }
      error.hidden = true;
      input.removeAttribute("aria-invalid");
      trackState = buildTrack(value);
      renderTrack();
      var panel = $("#trackPanel");
      if (panel) panel.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    input.addEventListener("input", function () {
      if (input.value.trim().length >= 6) {
        error.hidden = true;
        input.removeAttribute("aria-invalid");
      }
    });

    if (close) {
      close.addEventListener("click", function () {
        var panel = $("#trackPanel");
        if (panel) panel.hidden = true;
        trackState = null;
      });
    }
  }

  /* ---------- quote form ---------- */

  function setError(field, key) {
    var holder = document.querySelector('[data-err-for="' + field + '"]');
    var input = document.getElementById("q" + field.charAt(0).toUpperCase() + field.slice(1));
    if (holder) holder.textContent = key ? t(key) : "";
    if (input) {
      if (key) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    formErrors = formErrors.filter(function (item) { return item.field !== field; });
    if (key) formErrors.push({ field: field, key: key });
  }

  function renderFormErrors() {
    formErrors.forEach(function (item) {
      var holder = document.querySelector('[data-err-for="' + item.field + '"]');
      if (holder) holder.textContent = t(item.key);
    });
  }

  function initQuote() {
    var form = $("#quoteForm");
    if (!form) return;
    var ok = $("#formOk");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var valid = true;

      ["from", "to", "contact"].forEach(function (name) {
        var value = String(data.get(name) || "").trim();
        if (!value) {
          setError(name, name === "contact" ? "f.err.contact" : "f.err.required");
          valid = false;
        } else {
          setError(name, "");
        }
      });

      if (!valid) {
        formErrors = formErrors.filter(function (item) {
          return ["from", "to", "contact"].indexOf(item.field) !== -1;
        });
        var first = form.querySelector('[aria-invalid="true"]');
        if (first) first.focus();
        return;
      }

      if (ok) ok.hidden = false;
      form.reset();
      formErrors = [];
      $$(".err", form).forEach(function (node) { node.textContent = ""; });
      window.setTimeout(function () { if (ok) ok.hidden = true; }, 6000);
    });
  }

  /* ---------- boot ---------- */

  function boot() {
    applyLang(detectLang(), false);
    initNav();
    initHeader();
    initTrack();
    initQuote();

    $$(".lang-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyLang(btn.getAttribute("data-lang"), true);
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
