/* ZAPFZONE Control Center · UI toolkit (no dependencies) */
(function () {
  "use strict";
  var I = window.ZZI18N, t = I.t;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; }

  /* ---------- icons (24px stroke) ---------- */
  var P = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
    products: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    categories: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><circle cx="17" cy="17" r="3"/>',
    brands: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    orders: '<path d="M6 2l-2 4v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6l-2-4z"/><path d="M4 6h16"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    promotions: '<path d="M3 11l14-7v16L3 13z"/><path d="M17 8a4 4 0 0 1 0 8"/><path d="M6 13l1.5 6h3L9 13.5"/>',
    website: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20"/><circle cx="5.5" cy="6.5" r=".5"/><circle cx="8" cy="6.5" r=".5"/>',
    app: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    events: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/><path d="M8 14h3v3H8z"/>',
    customers: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5.5 5.5"/>',
    zclub: '<path d="M12 2l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17l-5.9 3 1.2-6.5L2.5 8.9 9.1 8z"/>',
    games: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="16" cy="11.5" r="1"/><circle cx="18" cy="14" r="1"/>',
    notifications: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    analytics: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
    translations: '<path d="M4 5h8M8 3v2M5.5 5s.5 5 5.5 8M11 5s-1 6-7 9"/><path d="M13 21l4-10 4 10M14.5 17.5h5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    chev: '<path d="M9 18l6-6-6-6"/>',
    chevl: '<path d="M15 18l-6-6 6-6"/>',
    chevd: '<path d="M6 9l6 6 6-6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    sidebar: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18"/>',
    alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14L21 3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    power: '<path d="M18.4 6.6a9 9 0 1 1-12.8 0"/><path d="M12 2v10"/>',
    spark: '<path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7z"/>',
    euro: '<path d="M18 7a7 7 0 1 0 0 10"/><path d="M4 10h10M4 14h10"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    bolt: '<path d="M13 2L3 14h9l-1 8 10-12h-9z"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13M12 8S10 3 7.5 3a2.5 2.5 0 0 0 0 5M12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    drag: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    up: '<path d="M18 15l-6-6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    chart: '<path d="M3 3v18h18"/><rect x="7" y="11" width="3" height="6"/><rect x="12" y="7" width="3" height="10"/><rect x="17" y="13" width="3" height="4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>'
  };
  function icon(name, size, cls) {
    size = size || 18;
    return '<svg class="ic ' + (cls || "") + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || "") + "</svg>";
  }

  /* ---------- formatting ---------- */
  var S = window.ZZShared;
  function money(c) { return S.money(c, I.lang()); }
  function num(n) { try { return new Intl.NumberFormat(I.locale()).format(n); } catch (e) { return String(n); } }
  function fmtDate(v, opts) {
    if (!v) return "–";
    var d = typeof v === "string" && v.length === 10 ? new Date(v + "T12:00:00") : new Date(v);
    if (isNaN(d)) return "–";
    try { return d.toLocaleDateString(I.locale(), opts || { day: "2-digit", month: "short", year: "numeric" }); } catch (e) { return d.toISOString().slice(0, 10); }
  }
  function fmtDateTime(v) {
    if (!v) return "–";
    var d = new Date(v);
    if (isNaN(d)) return "–";
    try { return d.toLocaleString(I.locale(), { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return d.toISOString(); }
  }
  function relTime(v) {
    var d = new Date(v), diff = (Date.now() - d.getTime()) / 1000;
    try {
      var rtf = new Intl.RelativeTimeFormat(I.locale(), { numeric: "auto" });
      if (diff < 60) return rtf.format(-Math.max(1, Math.round(diff)), "second");
      if (diff < 3600) return rtf.format(-Math.round(diff / 60), "minute");
      if (diff < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
      return rtf.format(-Math.round(diff / 86400), "day");
    } catch (e) { return fmtDateTime(v); }
  }
  function tx(obj) { return S.text(obj, I.lang()); }

  /* ---------- toasts ---------- */
  function toast(msg, kind) {
    kind = kind || "good";
    var box = $(".toasts");
    if (!box) { box = el('<div class="toasts" role="status" aria-live="polite"></div>'); document.body.appendChild(box); }
    var ic = kind === "good" ? "check" : kind === "bad" ? "alert" : kind === "warn" ? "alert" : "info";
    var n = el('<div class="toast ' + kind + '"><span class="t-ic">' + icon(ic, 14) + '</span><div class="grow">' + esc(msg) + "</div></div>");
    box.appendChild(n);
    setTimeout(function () { n.classList.add("out"); setTimeout(function () { n.remove(); }, 220); }, kind === "bad" ? 6000 : 3400);
  }

  /* ---------- focus trap ---------- */
  function trap(root, onEsc) {
    var prev = document.activeElement;
    function key(e) {
      if (e.key === "Escape") { e.preventDefault(); onEsc && onEsc(); return; }
      if (e.key !== "Tab") return;
      var f = $$('button:not([disabled]),[href],input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])', root).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    root.addEventListener("keydown", key);
    return function release() { root.removeEventListener("keydown", key); if (prev && prev.focus) try { prev.focus(); } catch (e) { /* ignore */ } };
  }

  /* ---------- confirm modal ---------- */
  function confirmDialog(o) {
    return new Promise(function (resolve) {
      var tone = o.tone || "bad";
      var ov = el('<div class="overlay" role="presentation"><div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="mdlT" aria-describedby="mdlB">' +
        '<div class="modal-head"><span class="m-ic ' + tone + '">' + icon(tone === "info" ? "info" : "alert", 20) + '</span><div><h3 id="mdlT">' + esc(o.title) + "</h3></div></div>" +
        '<div class="modal-body" id="mdlB">' + (o.html || esc(o.text || "")) + "</div>" +
        '<div class="modal-foot"><button class="btn" data-a="no">' + esc(o.cancel || t("cancel")) + '</button><button class="btn ' + (tone === "bad" ? "btn-danger" : "btn-primary") + '" data-a="yes">' + esc(o.ok || t("confirm")) + "</button></div></div></div>");
      document.body.appendChild(ov);
      var release = trap(ov, function () { done(false); });
      function done(v) { release(); ov.remove(); resolve(v); }
      ov.addEventListener("click", function (e) { if (e.target === ov) done(false); var a = e.target.closest("[data-a]"); if (a) done(a.dataset.a === "yes"); });
      setTimeout(function () { var b = $('[data-a="no"]', ov); if (b) b.focus(); }, 20);
    });
  }

  /* ---------- drawer (editor) ---------- */
  function drawer(o) {
    var wrap = el('<div class="drawer-wrap" role="presentation"><aside class="drawer ' + (o.narrow ? "narrow" : "") + '" role="dialog" aria-modal="true" aria-labelledby="drwT">' +
      '<div class="drawer-head"><button class="btn btn-ghost btn-icon btn-sm" data-close aria-label="' + esc(t("close")) + '">' + icon("x", 18) + '</button><h3 id="drwT" class="grow">' + esc(o.title) + "</h3>" + (o.headExtra || "") + "</div>" +
      '<div class="drawer-body"><div class="drawer-main"></div>' + (o.narrow ? "" : '<div class="drawer-side"><div class="sticky"></div></div>') + "</div>" +
      '<div class="drawer-foot"><div class="left">' + (o.footLeft || "") + '</div><button class="btn" data-close>' + esc(t("cancel")) + "</button>" + (o.footExtra || "") + '<button class="btn btn-primary" data-save>' + icon("check", 16) + esc(o.saveLabel || t("save")) + "</button></div></aside></div>");
    document.body.appendChild(wrap);
    document.body.style.overflow = "hidden";
    var api = { el: wrap, main: $(".drawer-main", wrap), side: $(".drawer-side .sticky", wrap), dirty: false, close: close };
    var release = trap(wrap, function () { tryClose(); });
    function close(silent) { release(); wrap.remove(); if (!$(".drawer-wrap")) document.body.style.overflow = ""; if (!silent && o.onClose) o.onClose(); }
    wrap._close = close;
    function tryClose() {
      if (!api.dirty) { close(); return; }
      confirmDialog({ title: t("unsaved_title"), text: t("unsaved_text"), ok: t("discard"), cancel: t("keep_editing"), tone: "warn" }).then(function (y) { if (y) close(); });
    }
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap || e.target.closest("[data-close]")) tryClose();
      if (e.target.closest("[data-save]")) o.onSave && o.onSave(api);
    });
    wrap.addEventListener("input", function () { api.dirty = true; o.onInput && o.onInput(api); });
    wrap.addEventListener("change", function () { api.dirty = true; o.onInput && o.onInput(api); });
    setTimeout(function () { if (wrap.contains(document.activeElement)) return; var f = $(".drawer-main input, .drawer-main select, .drawer-main textarea", wrap); if (f) f.focus(); }, 60);
    return api;
  }

  /* ---------- form helpers ---------- */
  function field(o) {
    var id = o.id || ("f_" + Math.random().toString(36).slice(2, 8));
    var input;
    var attrs = (o.required ? " required" : "") + (o.min != null ? ' min="' + o.min + '"' : "") + (o.max != null ? ' max="' + o.max + '"' : "") + (o.step ? ' step="' + o.step + '"' : "") + (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : "") + (o.maxlength ? ' maxlength="' + o.maxlength + '"' : "") + (o.disabled ? " disabled" : "");
    if (o.type === "select") {
      input = '<select class="select" id="' + id + '" name="' + esc(o.name) + '"' + attrs + ">" + o.options.map(function (op) { return '<option value="' + esc(op[0]) + '"' + (String(op[0]) === String(o.value == null ? "" : o.value) ? " selected" : "") + ">" + esc(op[1]) + "</option>"; }).join("") + "</select>";
    } else if (o.type === "textarea") {
      input = '<textarea class="textarea" id="' + id + '" name="' + esc(o.name) + '" rows="' + (o.rows || 3) + '"' + attrs + ">" + esc(o.value || "") + "</textarea>";
    } else {
      input = '<input class="input" id="' + id + '" name="' + esc(o.name) + '" type="' + (o.type || "text") + '" value="' + esc(o.value == null ? "" : o.value) + '"' + attrs + (o.type === "number" ? ' inputmode="decimal"' : "") + ">";
      if (o.affix) input = '<div class="input-affix">' + input + '<span class="affix">' + esc(o.affix) + "</span></div>";
    }
    return '<div class="field" data-field="' + esc(o.name) + '"><label for="' + id + '">' + esc(o.label) + (o.optional ? ' <span class="opt">' + esc(t("optional")) + "</span>" : "") + "</label>" + input +
      (o.help ? '<div class="help">' + esc(o.help) + "</div>" : "") + '<div class="error">' + esc(o.error || t("err_required")) + "</div></div>";
  }
  function sw(name, label, checked, disabled) {
    return '<label class="switch"><input type="checkbox" name="' + esc(name) + '"' + (checked ? " checked" : "") + (disabled ? " disabled" : "") + '><span class="tr"></span><span>' + esc(label) + "</span></label>";
  }
  function visSeg(name, value) {
    var opts = [["website", t("website_only")], ["app", t("app_only")], ["both", t("both")]];
    return '<div class="seg vis" role="radiogroup" data-seg="' + esc(name) + '">' + opts.map(function (o) { return '<button type="button" role="radio" aria-checked="' + (value === o[0]) + '" data-v="' + o[0] + '" class="' + (value === o[0] ? "on" : "") + '">' + esc(o[1]) + "</button>"; }).join("") + '</div><input type="hidden" name="' + esc(name) + '" value="' + esc(value) + '">';
  }
  function seg(name, value, opts) {
    return '<div class="seg" role="radiogroup" data-seg="' + esc(name) + '">' + opts.map(function (o) { return '<button type="button" role="radio" aria-checked="' + (value === o[0]) + '" data-v="' + esc(o[0]) + '" class="' + (value === o[0] ? "on" : "") + '">' + esc(o[1]) + "</button>"; }).join("") + '</div><input type="hidden" name="' + esc(name) + '" value="' + esc(value) + '">';
  }
  function bindSegs(root) {
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-seg] button");
      if (!b) return;
      var g = b.parentElement, inp = g.nextElementSibling;
      $$("button", g).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", String(x === b)); });
      if (inp && inp.tagName === "INPUT") { inp.value = b.dataset.v; inp.dispatchEvent(new Event("change", { bubbles: true })); }
    });
  }
  /* multilingual text inputs with tabs */
  function i18nFields(name, label, value, opts) {
    opts = opts || {};
    value = value || {};
    var langs = I.LANGS, id = "lt_" + name.replace(/\W/g, "_");
    var tabs = langs.map(function (l, i) { var has = !!value[l]; return '<button type="button" data-lt="' + l + '" class="' + (i === 0 ? "on" : "") + '">' + l.toUpperCase() + '<span class="' + (has ? "okd" : "miss") + '"></span></button>'; }).join("");
    var inputs = langs.map(function (l, i) {
      var v = value[l] || "";
      var inp = opts.multiline
        ? '<textarea class="textarea" name="' + esc(name) + "." + l + '" rows="' + (opts.rows || 3) + '"' + (opts.maxlength ? ' maxlength="' + opts.maxlength + '"' : "") + ">" + esc(v) + "</textarea>"
        : '<input class="input" name="' + esc(name) + "." + l + '" value="' + esc(v) + '"' + (opts.maxlength ? ' maxlength="' + opts.maxlength + '"' : "") + ">";
      return '<div data-lp="' + l + '"' + (i === 0 ? "" : " hidden") + ">" + inp + "</div>";
    }).join("");
    return '<div class="field" data-field="' + esc(name) + '" id="' + id + '"><label>' + esc(label) + (opts.required ? "" : ' <span class="opt">' + esc(t("optional")) + "</span>") + '</label><div class="lang-tabs" role="tablist">' + tabs + "</div>" + inputs +
      (opts.help ? '<div class="help">' + esc(opts.help) + "</div>" : "") + '<div class="error">' + esc(t("err_required")) + " (DE)</div></div>";
  }
  function bindLangTabs(root) {
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-lt]");
      if (!b) return;
      var f = b.closest(".field");
      $$("[data-lt]", f).forEach(function (x) { x.classList.toggle("on", x === b); });
      $$("[data-lp]", f).forEach(function (p) { p.hidden = p.dataset.lp !== b.dataset.lt; });
      var inp = $('[data-lp="' + b.dataset.lt + '"] input, [data-lp="' + b.dataset.lt + '"] textarea', f);
      if (inp) inp.focus();
    });
    root.addEventListener("input", function (e) {
      var p = e.target.closest("[data-lp]");
      if (!p) return;
      var f = p.closest(".field"), dot = $('[data-lt="' + p.dataset.lp + '"] span', f);
      if (dot) dot.className = e.target.value.trim() ? "okd" : "miss";
    });
  }
  function readForm(root) {
    var o = {};
    $$("input[name], select[name], textarea[name]", root).forEach(function (inp) {
      var n = inp.name, v;
      if (inp.type === "checkbox") v = inp.checked;
      else if (inp.type === "number") v = inp.value === "" ? null : Number(inp.value);
      else v = inp.value;
      var parts = n.split("."), cur = o;
      for (var i = 0; i < parts.length - 1; i++) { cur[parts[i]] = cur[parts[i]] || {}; cur = cur[parts[i]]; }
      var last = parts[parts.length - 1];
      if (inp.type === "checkbox" && inp.dataset.multi) { cur[last] = cur[last] || []; if (v) cur[last].push(inp.value); }
      else cur[last] = v;
    });
    return o;
  }
  function cleanI18n(o) { var r = {}; Object.keys(o || {}).forEach(function (k) { var v = String(o[k] || "").trim(); if (v) r[k] = v; }); return r; }
  function setErr(root, name, on, msg) {
    var f = $('[data-field="' + name + '"]', root);
    if (!f) return;
    f.classList.toggle("err", !!on);
    if (msg) { var e = $(".error", f); if (e) e.textContent = msg; }
  }

  /* ---------- image processing: resize -> webp/jpeg blob ---------- */
  function processImage(file, maxSize) {
    maxSize = maxSize || 640;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error("type")); return; }
      if (file.size > 8 * 1024 * 1024) { reject(new Error("size")); return; }
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, maxSize / Math.max(w, h));
        var c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
        var ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var done = function (b) { if (b) resolve(b); else reject(new Error("encode")); };
        c.toBlob(function (b) { if (b && b.type === "image/webp") done(b); else c.toBlob(done, "image/jpeg", 0.85); }, "image/webp", 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("decode")); };
      img.src = url;
    });
  }

  /* ---------- charts (SVG, hover tooltips) ---------- */
  function niceMax(v) { if (v <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
  /* series: [{name,color,values[]}], labels: [] */
  function lineChart(container, o) {
    var W = o.width || 760, H = o.height || 240, pl = 48, pr = 12, pt = 14, pb = 28;
    var n = o.labels.length, all = [];
    o.series.forEach(function (s) { all = all.concat(s.values); });
    var max = niceMax(Math.max.apply(null, all.concat([0])) * 1.05);
    var x = function (i) { return pl + (n <= 1 ? 0 : i * (W - pl - pr) / (n - 1)); };
    var y = function (v) { return pt + (H - pt - pb) * (1 - v / max); };
    var g = "";
    for (var k = 0; k <= 4; k++) { var v = max * k / 4, yy = y(v); g += '<line class="grid-l" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '"/><text class="axis-t" x="' + (pl - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + esc(o.fmtY ? o.fmtY(v, true) : num(Math.round(v))) + "</text>"; }
    var step = Math.max(1, Math.ceil(n / 7));
    for (var i = 0; i < n; i += step) g += '<text class="axis-t" x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(o.labels[i]) + "</text>";
    var paths = o.series.map(function (s, si) {
      var d = s.values.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); }).join(" ");
      var gid = "g" + Math.random().toString(36).slice(2, 7);
      var area = o.area && si === 0 ? '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.color + '" stop-opacity=".28"/><stop offset="1" stop-color="' + s.color + '" stop-opacity="0"/></linearGradient></defs><path d="' + d + " L" + x(n - 1) + " " + y(0) + " L" + x(0) + " " + y(0) + ' Z" fill="url(#' + gid + ')"/>' : "";
      return area + '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    }).join("");
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.label || "") + '">' + g + paths +
      '<line class="xh" x1="0" x2="0" y1="' + pt + '" y2="' + (H - pb) + '" stroke="rgba(255,255,255,.25)" stroke-dasharray="3 3" style="display:none"/>' +
      o.series.map(function (s, si) { return '<circle class="pt pt' + si + '" r="4.5" fill="' + s.color + '" stroke="#111018" stroke-width="2" style="display:none"/>'; }).join("") +
      '<rect class="hit" x="' + pl + '" y="' + pt + '" width="' + (W - pl - pr) + '" height="' + (H - pt - pb) + '" fill="transparent"/></svg>';
    container.innerHTML = '<div class="chart">' + svg + '<div class="tip"></div></div>';
    var root = $(".chart", container), sv = $("svg", root), tip = $(".tip", root), xh = $(".xh", sv);
    function move(ev) {
      var r = sv.getBoundingClientRect(), px = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left, sx = px * W / r.width;
      var i = Math.max(0, Math.min(n - 1, Math.round((sx - pl) / ((W - pl - pr) / Math.max(1, n - 1)))));
      xh.style.display = ""; xh.setAttribute("x1", x(i)); xh.setAttribute("x2", x(i));
      o.series.forEach(function (s, si) { var c = $(".pt" + si, sv); c.style.display = ""; c.setAttribute("cx", x(i)); c.setAttribute("cy", y(s.values[i])); });
      tip.innerHTML = "<b>" + esc(o.tipLabels ? o.tipLabels[i] : o.labels[i]) + "</b>" + o.series.map(function (s) { return '<div class="r"><span class="sw" style="background:' + s.color + '"></span>' + esc(s.name) + ': <b style="display:inline;margin:0">' + esc(o.fmtY ? o.fmtY(s.values[i]) : num(s.values[i])) + "</b></div>"; }).join("");
      tip.style.left = (x(i) * r.width / W) + "px"; tip.style.top = (Math.min.apply(null, o.series.map(function (s) { return y(s.values[i]); })) * r.height / H) + "px";
      tip.classList.add("show");
    }
    function leave() { tip.classList.remove("show"); xh.style.display = "none"; $$(".pt", sv).forEach(function (c) { c.style.display = "none"; }); }
    var hit = $(".hit", sv);
    hit.addEventListener("mousemove", move); hit.addEventListener("touchstart", move, { passive: true }); hit.addEventListener("touchmove", move, { passive: true });
    hit.addEventListener("mouseleave", leave); hit.addEventListener("touchend", leave);
  }
  /* bars: grouped by label; series as above */
  function barChart(container, o) {
    var W = o.width || 760, H = o.height || 240, pl = 44, pr = 8, pt = 14, pb = 28;
    var n = o.labels.length, all = [];
    o.series.forEach(function (s) { all = all.concat(s.values); });
    var max = niceMax(Math.max.apply(null, all.concat([0])) * 1.05);
    var band = (W - pl - pr) / n, gap = 2, sc = o.series.length;
    var bw = Math.max(2, Math.min(28, (band * 0.72 - gap * (sc - 1)) / sc));
    var y = function (v) { return pt + (H - pt - pb) * (1 - v / max); };
    var g = "";
    for (var k = 0; k <= 4; k++) { var v = max * k / 4, yy = y(v); g += '<line class="grid-l" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '"/><text class="axis-t" x="' + (pl - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + esc(o.fmtY ? o.fmtY(v, true) : num(Math.round(v))) + "</text>"; }
    var step = Math.max(1, Math.ceil(n / 8));
    var bars = "";
    for (var i = 0; i < n; i++) {
      var cx = pl + band * i + band / 2, start = cx - (bw * sc + gap * (sc - 1)) / 2;
      o.series.forEach(function (s, si) {
        var v = s.values[i] || 0, yy = y(v), h = Math.max(0, H - pb - yy), bx = start + si * (bw + gap), r = Math.min(4, bw / 2, h);
        var d = h > 0 ? "M" + bx + " " + (H - pb) + " V" + (yy + r) + " Q" + bx + " " + yy + " " + (bx + r) + " " + yy + " H" + (bx + bw - r) + " Q" + (bx + bw) + " " + yy + " " + (bx + bw) + " " + (yy + r) + " V" + (H - pb) + " Z" : "";
        bars += '<path d="' + d + '" fill="' + s.color + '"/>';
      });
      bars += '<rect class="hb" data-i="' + i + '" x="' + (pl + band * i) + '" y="' + pt + '" width="' + band + '" height="' + (H - pt - pb) + '" fill="transparent"/>';
      if (i % step === 0) g += '<text class="axis-t" x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(o.labels[i]) + "</text>";
    }
    container.innerHTML = '<div class="chart"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.label || "") + '">' + g + bars + '</svg><div class="tip"></div></div>';
    var root = $(".chart", container), sv = $("svg", root), tip = $(".tip", root);
    $$(".hb", sv).forEach(function (rct) {
      function show() {
        var i = +rct.dataset.i, r = sv.getBoundingClientRect();
        tip.innerHTML = "<b>" + esc(o.tipLabels ? o.tipLabels[i] : o.labels[i]) + "</b>" + o.series.map(function (s) { return '<div class="r"><span class="sw" style="background:' + s.color + '"></span>' + esc(s.name) + ': <b style="display:inline;margin:0">' + esc(o.fmtY ? o.fmtY(s.values[i] || 0) : num(s.values[i] || 0)) + "</b></div>"; }).join("");
        tip.style.left = ((pl + band * i + band / 2) * r.width / W) + "px";
        tip.style.top = (y(Math.max.apply(null, o.series.map(function (s) { return s.values[i] || 0; }))) * r.height / H) + "px";
        tip.classList.add("show");
        rct.setAttribute("fill", "rgba(255,255,255,.035)");
      }
      function hide() { tip.classList.remove("show"); rct.setAttribute("fill", "transparent"); }
      rct.addEventListener("mouseenter", show); rct.addEventListener("mouseleave", hide);
      rct.addEventListener("touchstart", show, { passive: true }); rct.addEventListener("touchend", hide);
    });
  }
  function donut(items, opts) {
    opts = opts || {};
    var total = items.reduce(function (s, it) { return s + it.value; }, 0) || 1, R = 60, r = 42, c = 75, a0 = -Math.PI / 2, out = "";
    items.forEach(function (it) {
      var a1 = a0 + 2 * Math.PI * it.value / total - (items.length > 1 ? 0.03 : 0);
      if (it.value > 0) {
        var large = a1 - a0 > Math.PI ? 1 : 0;
        var p = function (rad, a) { return (c + rad * Math.cos(a)).toFixed(2) + " " + (c + rad * Math.sin(a)).toFixed(2); };
        out += '<path d="M' + p(R, a0) + " A" + R + " " + R + " 0 " + large + " 1 " + p(R, a1) + " L" + p(r, a1) + " A" + r + " " + r + " 0 " + large + " 0 " + p(r, a0) + ' Z" fill="' + it.color + '"><title>' + esc(it.label + ": " + (opts.fmt ? opts.fmt(it.value) : it.value)) + "</title></path>";
      }
      a0 = a1 + (items.length > 1 ? 0.03 : 0);
    });
    return '<div class="donut-wrap"><svg viewBox="0 0 150 150" role="img" aria-label="' + esc(opts.label || "") + '">' + out + '<text x="75" y="72" text-anchor="middle" fill="#f5f3f8" font-family="Space Grotesk" font-weight="600" font-size="20">' + esc(opts.center || "") + '</text><text x="75" y="90" text-anchor="middle" fill="#7d7690" font-size="10">' + esc(opts.centerSub || "") + "</text></svg>" +
      '<div class="dl">' + items.map(function (it) { return '<div class="r"><i style="background:' + it.color + '"></i><span>' + esc(it.label) + "</span><b>" + esc(opts.fmt ? opts.fmt(it.value) : num(it.value)) + "</b></div>"; }).join("") + "</div></div>";
  }
  function hbars(items, opts) {
    opts = opts || {};
    var max = Math.max.apply(null, items.map(function (i) { return i.value; }).concat([1]));
    return '<div class="hbars">' + items.map(function (it) {
      return '<div class="hbar"><div class="top"><span>' + esc(it.label) + "</span><b>" + esc(opts.fmt ? opts.fmt(it.value) : num(it.value)) + '</b></div><div class="track"><i style="width:' + (it.value / max * 100).toFixed(1) + "%;background:" + (it.color || "linear-gradient(90deg,#7c3aed,#a855f7)") + '"></i></div></div>';
    }).join("") + "</div>";
  }
  function dataTable(headers, rows) {
    return '<div class="table-wrap"><table class="t"><thead><tr>' + headers.map(function (h, i) { return "<th" + (i ? ' class="r"' : "") + ">" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (c, i) { return "<td" + (i ? ' class="r num"' : "") + ">" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }

  /* ---------- small renderers ---------- */
  function platBadge(v) {
    v = v || "both";
    return '<span class="plat" title="' + esc(v === "both" ? t("both") : v === "website" ? t("website_only") : t("app_only")) + '"><i class="w ' + (v !== "app" ? "on" : "") + '">' + esc(t("website")) + '</i><i class="a ' + (v !== "website" ? "on" : "") + '">' + esc(t("app")) + "</i></span>";
  }
  function statusBadge(s) {
    var map = { active: ["b-good", "active"], inactive: ["b-neutral", "inactive"], draft: ["b-warn", "draft"], published: ["b-good", "published"] };
    var m = map[s] || ["b-neutral", s];
    return '<span class="badge ' + m[0] + '"><span class="dot"></span>' + esc(I.has(m[1]) ? t(m[1]) : m[1]) + "</span>";
  }
  function orderBadge(s) {
    var cls = { new: "b-purple", processing: "b-info", prepared: "b-info", ready_for_pickup: "b-warn", shipped: "b-info", completed: "b-good", cancelled: "b-bad" }[s] || "b-neutral";
    return '<span class="badge ' + cls + '"><span class="dot"></span>' + esc(t("st_" + s)) + "</span>";
  }
  function empty(title, text, actionHtml, ic) {
    return '<div class="empty"><div class="em-ic">' + icon(ic || "spark", 26) + "</div><h3>" + esc(title) + "</h3><p>" + esc(text) + "</p>" + (actionHtml || "") + "</div>";
  }
  /* labels from the demo era; kept as no-ops so old call sites stay valid */
  function simTag() { return ""; }
  function realTag() { return ""; }

  /* thumbnails: product image or app-like swatch */
  function thumb(item, size) {
    var url = item && item.image ? S.imageURLSync(item.image) : null;
    var col = item && item.appearance && item.appearance.color || "#2a2040";
    var ic = item && item.appearance && item.appearance.icon || "";
    if (url) return '<span class="thumb ' + (size || "") + '"><img src="' + esc(url) + '" alt="" loading="lazy"></span>';
    return '<span class="thumb ' + (size || "") + '" style="background:radial-gradient(circle at 30% 25%,' + esc(col) + "cc," + esc(col) + '33 70%)">' + esc(ic) + "</span>";
  }

  function download(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "application/json" }));
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  window.ZZUI = {
    esc: esc, $: $, $$: $$, el: el, icon: icon, money: money, num: num, fmtDate: fmtDate, fmtDateTime: fmtDateTime, relTime: relTime, tx: tx,
    toast: toast, confirm: confirmDialog, drawer: drawer, trap: trap,
    field: field, sw: sw, visSeg: visSeg, seg: seg, bindSegs: bindSegs, i18nFields: i18nFields, bindLangTabs: bindLangTabs, readForm: readForm, cleanI18n: cleanI18n, setErr: setErr,
    processImage: processImage, lineChart: lineChart, barChart: barChart, donut: donut, hbars: hbars, dataTable: dataTable,
    platBadge: platBadge, statusBadge: statusBadge, orderBadge: orderBadge, empty: empty, simTag: simTag, realTag: realTag, thumb: thumb, download: download
  };
})();
