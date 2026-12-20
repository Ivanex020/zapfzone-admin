/* ZAPFZONE Control Center · core: store, router, shell, gate, shared widgets */
(function () {
  "use strict";
  var S = window.ZZShared, I = window.ZZI18N, U = window.ZZUI, t = I.t, esc = U.esc, icon = U.icon;
  var SESSION_KEY = S.NS + ".admin.session";
  var UI_KEY = S.NS + ".admin.ui";

  /* =================== store =================== */
  var store = {
    doc: null,
    state: "boot", /* ok | invalid | memory */
    rawInvalid: null,
    init: function () {
      if (!S.available()) {
        store.doc = window.ZZSeed.build();
        store.state = "memory";
        return;
      }
      var r = S.read();
      if (r.status === "empty") {
        var seed = window.ZZSeed.build();
        var res = S.save(seed, { by: adminName() });
        if (res.ok) { store.doc = res.doc; S.log("data.seeded", { products: seed.products.length }); store.firstRun = true; }
        else { store.doc = seed; store.state = "memory"; return; }
        store.state = "ok";
      } else if (r.status === "invalid") {
        store.state = "invalid";
        store.rawInvalid = localStorage.getItem(S.KEYS.doc);
        store.errors = r.errors;
      } else {
        store.doc = r.doc;
        store.state = "ok";
        var purged = purgeSeed(r.doc);
        if (r.status === "migrated" || purged) { var sv = S.save(r.doc, { by: adminName() }); if (sv.ok) store.doc = sv.doc; }
        if (purged) { S.log("data.purge_test", { removed: purged }); store.purged = purged; }
      }
    },
    reload: function () { var r = S.read(); if (r.doc) store.doc = r.doc; return !!r.doc; },
    /* commit(mutator, logAction, detail): mutate a copy, save, log. Returns true on success. */
    commit: function (mutator, action, detail, opts) {
      opts = opts || {};
      var draft = S.clone(store.doc);
      var out = mutator(draft);
      if (out === false) return false;
      if (store.state === "memory") { store.doc = draft; if (!opts.silent) U.toast(t("err_storage"), "warn"); return true; }
      var res = S.save(draft, { by: adminName() });
      if (!res.ok) {
        U.toast(res.error === "quota" ? t("err_quota") : t("err_generic") + (res.errors ? " (" + res.errors.slice(0, 2).join(", ") + ")" : ""), "bad");
        return false;
      }
      store.doc = res.doc;
      if (action) S.log(action, detail || null, adminName());
      if (res.warning === "near-quota") U.toast(t("err_quota"), "warn");
      refreshChrome();
      return true;
    },
    list: function (m) { return (store.doc && store.doc[m]) || []; },
    byId: function (m, id) { return store.list(m).find(function (x) { return x.id === id; }) || null; }
  };
  /* Ivan 2026-12-20: only real data. Untouched example entries from the first
     version (updatedBy "seed": test products, invented brands, events, banners,
     promotions, rewards, demo customers/orders) are removed once. Anything the
     admin created or edited stays. Old example Z-Club levels become the real ones. */
  var REAL_LEVELS = [["lvl_1", "BRONZE", 0], ["lvl_2", "SILVER", 1500], ["lvl_3", "GOLD", 3000], ["lvl_4", "VIP", 5000]];
  function purgeSeed(doc) {
    var n = 0;
    ["products", "brands", "banners", "events", "promotions", "rewards", "customers", "orders"].forEach(function (m) {
      if (!Array.isArray(doc[m])) return;
      var keep = doc[m].filter(function (x) { return !(x && (x.updatedBy === "seed" || (m === "customers" && /\.invalid$/.test(x.email || "")))); });
      n += doc[m].length - keep.length; doc[m] = keep;
    });
    var lv = doc.zclub && doc.zclub.levels;
    if (Array.isArray(lv) && lv.some(function (l) { return /^(STARTER|REGULAR|INSIDER|LEGEND)$/.test(l.name); })) {
      doc.zclub.levels = REAL_LEVELS.map(function (x) { return { id: x[0], name: x[1], minPoints: x[2], benefit: {} }; });
      n++;
    }
    return n;
  }
  function adminName() { return (store.doc && store.doc.settings && store.doc.settings.adminName) || "Admin"; }
  function stamp(o, isNew) { var n = new Date().toISOString(); if (isNew) o.createdAt = n; o.updatedAt = n; o.updatedBy = adminName(); return o; }

  /* =================== lookups =================== */
  var L = {
    tx: function (o) { return U.tx(o); },
    product: function (id) { return store.byId("products", id); },
    productName: function (idOrP) { var p = typeof idOrP === "string" ? store.byId("products", idOrP) : idOrP; return p ? (U.tx(p.name) || p.id) : idOrP; },
    category: function (id) { return store.byId("categories", id); },
    catName: function (id) { var c = store.byId("categories", id); return c ? U.tx(c.name) : t("no_category"); },
    brandName: function (id) { var b = store.byId("brands", id); return b ? b.name : t("no_brand"); },
    customer: function (id) { return store.byId("customers", id); },
    customerName: function (id) { var c = store.byId("customers", id); return c ? c.name : "–"; },
    logLabel: function (a) { var k = "log_" + String(a).replace(/\./g, "_"); return I.has(k) ? t(k) : a; }
  };

  /* =================== router =================== */
  var views = {};
  var NAV = [
    { g: "grp_overview", items: [["dashboard", "nav_dashboard", "dashboard"], ["analytics", "nav_analytics", "analytics"]] },
    { g: "grp_server", items: [["server", "nav_server", "database"]] },
    { g: "grp_catalog", items: [["products", "nav_products", "products"], ["categories", "nav_categories", "categories"], ["brands", "nav_brands", "brands"]] },
    { g: "grp_sales", items: [["orders", "nav_orders", "orders"], ["promotions", "nav_promotions", "promotions"], ["customers", "nav_customers", "customers"]] },
    { g: "grp_content", items: [["website", "nav_website", "website"], ["app", "nav_app", "app"], ["events", "nav_events", "events"], ["notifications", "nav_notifications", "notifications"]] },
    { g: "grp_engagement", items: [["zclub", "nav_zclub", "zclub"], ["games", "nav_games", "games"]] },
    { g: "grp_system", items: [["translations", "nav_translations", "translations"], ["activity", "nav_activity", "activity"], ["settings", "nav_settings", "settings"]] }
  ];
  function navLabel(route) { var f = null; NAV.forEach(function (g) { g.items.forEach(function (i) { if (i[0] === route) f = i; }); }); return f ? t(f[1]) : route; }
  function parseHash() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean).map(decodeURIComponent);
    return { route: parts[0] || "dashboard", params: parts.slice(1) };
  }
  function go(path) { if (location.hash === "#/" + path) render(); else location.hash = "#/" + path; }
  var current = { route: null, params: [] };

  /* =================== shell =================== */
  var ui = (function () { try { return JSON.parse(localStorage.getItem(UI_KEY) || "{}") || {}; } catch (e) { return {}; } })();
  function saveUI() { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (e) { /* ignore */ } }

  function counts() {
    var d = store.doc || {};
    return {
      products: (d.products || []).length,
      orders: (d.orders || []).filter(function (o) { return o.status === "new"; }).length
    };
  }
  function sidebarHTML() {
    var c = counts();
    return '<aside class="sidebar" aria-label="' + esc(t("menu")) + '"><div class="sb-head"><a class="sb-brand" href="#/dashboard" aria-label="ZAPFZONE ' + esc(t("app_name")) + '"><div><img class="wordmark" src="assets/logo-wordmark.png" alt="ZAPFZONE" width="105" height="30"><div class="sb-sub">' + esc(t("app_name")) + '</div></div><img class="mark" src="assets/logo-drop.png" alt="ZAPFZONE" width="24" height="30"></a>' +
      '<button class="btn btn-ghost btn-icon btn-sm sb-collapse" data-act="collapse" aria-label="' + esc(t("collapse")) + '" title="' + esc(t("collapse")) + '">' + icon("sidebar", 17) + "</button></div>" +
      '<nav class="sb-nav">' + NAV.map(function (g) {
        return '<div class="sb-group"><div class="sb-group-label">' + esc(t(g.g)) + "</div>" + g.items.map(function (i) {
          var cnt = i[0] === "orders" && c.orders ? '<span class="count">' + c.orders + "</span>" : i[0] === "products" ? '<span class="count">' + c.products + "</span>" : "";
          return '<a class="sb-link" href="#/' + i[0] + '" data-route="' + i[0] + '" title="' + esc(t(i[1])) + '">' + icon(i[2], 18) + '<span class="lbl">' + esc(t(i[1])) + "</span>" + cnt + "</a>";
        }).join("") + "</div>";
      }).join("") + "</nav>" +
      '<div class="sb-foot"><div class="sb-env"><span class="dot ' + (store.state === "ok" ? "live" : "warn") + '"></span><span class="txt">' + esc(store.state === "ok" ? t("st_connected") : t("err_storage")) + "</span></div></div></aside>";
  }
  function topbarHTML() {
    var name = adminName(), ini = name.split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase();
    return '<header class="topbar"><button class="btn btn-ghost btn-icon tb-menu" data-act="menu" aria-label="' + esc(t("menu")) + '">' + icon("menu", 20) + "</button>" +
      '<nav class="crumbs" aria-label="Breadcrumb" id="crumbs"></nav>' +
      '<div class="tb-search" role="search">' + icon("search", 16) + '<input id="gsearch" type="search" autocomplete="off" placeholder="' + esc(t("search_placeholder")) + '" aria-label="' + esc(t("search")) + '"><kbd>/</kbd><div id="gsearchPop"></div></div>' +
      '<div class="tb-actions"><label class="tb-lang"><span class="sr-only">' + esc(t("language")) + '</span><select id="langSel">' + I.LANGS.map(function (l) { return '<option value="' + l + '"' + (l === I.lang() ? " selected" : "") + ">" + l.toUpperCase() + " · " + esc(I.LANG_NAMES[l]) + "</option>"; }).join("") + "</select></label>" +
      '<div class="dd"><button class="btn btn-ghost btn-icon tb-bell" data-act="bell" aria-label="' + esc(t("notif_panel")) + '" aria-haspopup="true">' + icon("notifications", 19) + '<span class="badge-dot" id="bellDot" hidden></span></button></div>' +
      '<div class="dd"><button class="tb-profile" data-act="profile" aria-haspopup="true"><span class="avatar">' + esc(ini) + '</span><span class="who"><b>' + esc(name) + "</b><span>" + esc(t("profile_role")) + "</span></span>" + icon("chevd", 14) + "</button></div></div></header>";
  }
  function renderShell() {
    var app = document.getElementById("app");
    app.innerHTML = '<div class="shell' + (ui.collapsed ? " collapsed" : "") + '">' + sidebarHTML() + '<div class="main">' + topbarHTML() +
      '<div class="pub-strip" id="pubStrip">' + pubStripHTML() + "</div>" +
      '<main class="content" id="view" tabindex="-1"></main></div></div>';
    bindShell();
  }
  function refreshChrome() {
    var sb = U.$(".sidebar");
    if (!sb) return;
    var nsb = U.el(sidebarHTML());
    sb.replaceWith(nsb);
    markNav();
    updateBell();
    drawPubStrip();
  }

  /* =================== publishing (data/live.json on GitHub Pages) =================== */
  var GH_UPLOAD = "https://github.com/Ivanex020/zapfzone-admin/upload/main/data";
  var pub = { state: "checking", live: S.readLive(), checkedAt: null, waiting: false, timer: null };
  function pubStatus() {
    var d = store.doc, l = pub.live;
    if (!l) return pub.state === "checking" ? "checking" : pub.state === "error" ? "error" : "none";
    return d && l.revision === d.revision && l.updatedAt === d.updatedAt ? "same" : "diff";
  }
  function pubStripHTML() {
    var st = pubStatus(), l = pub.live, when = l && l.publishedAt ? U.fmtDateTime(l.publishedAt) : "";
    var cls = { same: "good", diff: "warn", none: "warn", checking: "", error: "bad" }[st];
    var txt = st === "same" ? t("pub_state_same", { d: when }) : st === "diff" ? t("pub_state_diff", { d: when }) : st === "none" ? t("pub_state_none") : st === "error" ? t("pub_state_error") : t("pub_state_check");
    return '<span class="dot ' + cls + '"></span><span class="grow">' + esc(txt) + (pub.waiting ? ' <b class="pub-wait">' + esc(t("pub_wait")) + "</b>" : "") + "</span>" +
      '<button class="btn btn-sm ' + (st === "same" ? "" : "btn-primary") + '" data-publish>' + icon("upload", 14) + esc(t("pub_btn")) + "</button>";
  }
  function drawPubStrip() { var el = document.getElementById("pubStrip"); if (el) el.innerHTML = pubStripHTML(); }
  function checkLive() {
    return S.fetchLive().then(function (r) {
      pub.checkedAt = Date.now();
      if (store.state === "ok") store.reload();
      if (r.ok) { pub.live = r.doc; pub.state = "ok"; }
      else if (r.error === "not-published") { pub.live = null; pub.state = "none"; }
      else { pub.state = pub.live ? "ok" : "error"; }
      if (pub.waiting && pubStatus() === "same") {
        pub.waiting = false; clearInterval(pub.timer);
        S.log("data.published", { revision: pub.live.revision });
        U.toast(t("pub_done", { d: U.fmtDateTime(pub.live.publishedAt) }), "good");
      }
      var stNow = pubStatus();
      drawPubStrip();
      if (stNow !== pub.lastSt && current && current.route === "dashboard" && !U.$(".drawer-wrap")) render();
      pub.lastSt = stNow;
      var dlg = document.getElementById("pubDlgState"); if (dlg) dlg.innerHTML = pubStripHTML().replace(/<button[\s\S]*$/, "");
      return r;
    });
  }
  function publishDialog() {
    store.reload();
    var dr = U.drawer({ title: t("pub_title"), narrow: true, saveLabel: t("close") });
    dr.main.innerHTML = '<div class="notice info">' + icon("info", 16) + "<span>" + esc(t("pub_intro")) + "</span></div>" +
      '<ol class="pub-steps"><li><b>' + esc(t("pub_s1")) + '</b><div class="row wrap" style="margin-top:8px"><button class="btn btn-primary" data-pubdl>' + icon("download", 16) + esc(t("pub_dl")) + '</button><span class="faint" id="pubSize"></span></div></li>' +
      "<li><b>" + esc(t("pub_s2")) + '</b><div style="margin-top:8px"><a class="btn" href="' + GH_UPLOAD + '" target="_blank" rel="noopener" data-pubgh>' + icon("ext", 16) + esc(t("pub_open")) + "</a></div></li>" +
      "<li><b>" + esc(t("pub_s3")) + '</b><div class="pub-state" id="pubDlgState"></div></li></ol>' +
      '<div class="notice lock">' + icon("shield", 16) + "<span>" + esc(t("pub_strip_note")) + "</span></div>";
    U.$("#pubDlgState", dr.el).innerHTML = pubStripHTML().replace(/<button[\s\S]*$/, "");
    dr.el.addEventListener("click", function (e) {
      if (e.target.closest("[data-save]")) { dr.close(); return; }
      var b = e.target.closest("[data-pubdl]");
      if (b) {
        b.disabled = true;
        S.buildPublish(store.doc).then(function (json) {
          b.disabled = false;
          U.download("live.json", json, "application/json");
          var kb = Math.round(new Blob([json]).size / 1024);
          U.$("#pubSize", dr.el).textContent = t("pub_size", { s: kb > 1024 ? (kb / 1024).toFixed(1) + " MB" : kb + " KB" });
          S.log("data.publish_file", { revision: store.doc.revision });
          startWaiting();
        }, function () { b.disabled = false; U.toast(t("err_generic"), "bad"); });
      }
      if (e.target.closest("[data-pubgh]")) startWaiting();
    });
  }
  function startWaiting() {
    pub.waiting = true; drawPubStrip();
    clearInterval(pub.timer);
    var n = 0;
    pub.timer = setInterval(function () { if (++n > 40) { pub.waiting = false; clearInterval(pub.timer); drawPubStrip(); return; } checkLive(); }, 15000);
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-publish]")) publishDialog(); });
  function markNav() { U.$$(".sb-link").forEach(function (a) { a.classList.toggle("on", a.dataset.route === current.route); if (a.dataset.route === current.route) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); }
  function setCrumbs(items) {
    var c = document.getElementById("crumbs");
    if (!c) return;
    c.innerHTML = '<a href="#/dashboard">ZAPFZONE</a>' + items.map(function (it, i) {
      return '<span class="sep">/</span>' + (i === items.length - 1 || !it.href ? "<b>" + esc(it.label) + "</b>" : '<a href="' + it.href + '">' + esc(it.label) + "</a>");
    }).join("");
  }
  var lastSeenLog = ui.lastSeenLog || "";
  function updateBell() { var d = document.getElementById("bellDot"); if (!d) return; var l = S.readLog(); d.hidden = !(l[0] && l[0].at > lastSeenLog); }
  function closePops() { U.$$(".pop").forEach(function (p) { p.remove(); }); }
  function bindShell() {
    var shell = U.$(".shell");
    shell.addEventListener("click", function (e) {
      var a = e.target.closest("[data-act]");
      if (e.target.closest(".sb-link") && shell.classList.contains("drawer-open")) toggleDrawer(false);
      if (!a) return;
      var act = a.dataset.act;
      if (act === "collapse") { ui.collapsed = !ui.collapsed; saveUI(); shell.classList.toggle("collapsed", ui.collapsed); }
      if (act === "menu") toggleDrawer(!shell.classList.contains("drawer-open"));
      if (act === "bell") { e.stopPropagation(); openBell(a); }
      if (act === "profile") { e.stopPropagation(); openProfile(a); }
    });
    document.getElementById("langSel").addEventListener("change", function (e) { I.setLang(e.target.value); renderShell(); render(); });
    bindSearch();
    updateBell();
  }
  function toggleDrawer(on) {
    var shell = U.$(".shell");
    shell.classList.toggle("drawer-open", on);
    var sc = U.$(".scrim");
    if (on && !sc) { sc = U.el('<div class="scrim"></div>'); sc.addEventListener("click", function () { toggleDrawer(false); }); shell.appendChild(sc); }
    if (!on && sc) sc.remove();
  }
  function openBell(btn) {
    closePops();
    var log = S.readLog().slice(0, 8);
    var p = U.el('<div class="pop" role="menu"><div class="pop-title">' + esc(t("notif_panel")) + "</div>" +
      (log.length ? log.map(function (l) { return '<a class="pop-item" href="#/activity" role="menuitem">' + icon("activity", 15) + '<span class="grow">' + esc(L.logLabel(l.action)) + (l.detail && l.detail.name ? " · " + esc(l.detail.name) : "") + "<small>" + esc(U.relTime(l.at)) + "</small></span></a>"; }).join("") : '<div class="pop-item muted">' + esc(t("notif_empty")) + "</div>") +
      '<hr><a class="pop-item" href="#/activity">' + esc(t("view_all")) + "</a></div>");
    btn.parentElement.appendChild(p);
    if (log[0]) { lastSeenLog = log[0].at; ui.lastSeenLog = lastSeenLog; saveUI(); updateBell(); }
  }
  function openProfile(btn) {
    closePops();
    var p = U.el('<div class="pop" role="menu"><div class="pop-title">' + esc(adminName()) + " · " + esc(t("profile_role")) + "</div>" +
      '<a class="pop-item" href="#/settings" role="menuitem">' + icon("settings", 15) + esc(t("nav_settings")) + "</a>" +
      '<a class="pop-item" href="../zapfzone/" target="_blank" rel="noopener" role="menuitem">' + icon("website", 15) + esc(t("open_website")) + "</a>" +
      '<a class="pop-item" href="../zapfzone-app/" target="_blank" rel="noopener" role="menuitem">' + icon("app", 15) + esc(t("open_app")) + "</a>" +
      '<hr><button class="pop-item" data-end role="menuitem">' + icon("power", 15) + esc(t("end_demo")) + "</button></div>");
    btn.parentElement.appendChild(p);
    U.$("[data-end]", p).addEventListener("click", function () { try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } boot(); });
  }
  document.addEventListener("click", function (e) { if (!e.target.closest(".pop") && !e.target.closest("[data-act=bell]") && !e.target.closest("[data-act=profile]")) closePops(); if (!e.target.closest(".tb-search")) { var sp = document.getElementById("gsearchPop"); if (sp) sp.innerHTML = ""; } });

  /* ---------- global search ---------- */
  function bindSearch() {
    var inp = document.getElementById("gsearch"), pop = document.getElementById("gsearchPop"), sel = -1;
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") && !U.$(".drawer-wrap,.overlay")) { e.preventDefault(); inp.focus(); }
    });
    function run() {
      var q = inp.value.trim().toLowerCase();
      sel = -1;
      if (q.length < 2) { pop.innerHTML = q ? '<div class="search-pop"><div class="empty-s">' + esc(t("search_hint")) + "</div></div>" : ""; return; }
      var hits = [];
      store.list("products").forEach(function (p) { var n = L.productName(p); if ((n + " " + (p.sku || "") + " " + (p.tags || []).join(" ")).toLowerCase().indexOf(q) >= 0) hits.push(["nav_products", "#/products/" + p.id, n, p.sku || "", "products"]); });
      store.list("orders").forEach(function (o) { var cn = L.customerName(o.customerId); if ((o.number + " " + cn).toLowerCase().indexOf(q) >= 0) hits.push(["nav_orders", "#/orders/" + o.id, o.number, cn, "orders"]); });
      store.list("customers").forEach(function (c) { if ((c.name + " " + c.email).toLowerCase().indexOf(q) >= 0) hits.push(["nav_customers", "#/customers/" + c.id, c.name, c.email, "customers"]); });
      store.list("events").forEach(function (ev) { var n = U.tx(ev.title); if (n.toLowerCase().indexOf(q) >= 0) hits.push(["nav_events", "#/events/" + ev.id, n, U.fmtDate(ev.date), "events"]); });
      store.list("promotions").forEach(function (pr) { var n = U.tx(pr.title); if ((n + " " + (pr.code || "")).toLowerCase().indexOf(q) >= 0) hits.push(["nav_promotions", "#/promotions/" + pr.id, n, pr.code || "", "promotions"]); });
      if (!hits.length) { pop.innerHTML = '<div class="search-pop"><div class="empty-s">' + esc(t("no_results")) + "</div></div>"; return; }
      var groups = {};
      hits.slice(0, 40).forEach(function (h) { (groups[h[0]] = groups[h[0]] || []).push(h); });
      pop.innerHTML = '<div class="search-pop" role="listbox">' + Object.keys(groups).map(function (g) {
        return '<div class="grp">' + esc(t(g)) + "</div>" + groups[g].slice(0, 6).map(function (h) { return '<a href="' + h[1] + '" role="option">' + icon(h[4], 16) + '<span class="grow"><b style="font-weight:600">' + esc(h[2]) + '</b> <span class="faint">' + esc(h[3]) + "</span></span></a>"; }).join("");
      }).join("") + "</div>";
    }
    inp.addEventListener("input", run);
    inp.addEventListener("focus", run);
    inp.addEventListener("keydown", function (e) {
      var items = U.$$("#gsearchPop a");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!items.length) return; sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; items.forEach(function (a, i) { a.classList.toggle("focus", i === sel); }); }
      if (e.key === "Enter" && items.length) { e.preventDefault(); location.hash = (items[Math.max(0, sel)]).getAttribute("href"); inp.value = ""; pop.innerHTML = ""; inp.blur(); }
      if (e.key === "Escape") { inp.value = ""; pop.innerHTML = ""; inp.blur(); }
    });
    pop.addEventListener("click", function () { inp.value = ""; setTimeout(function () { pop.innerHTML = ""; }, 0); });
  }

  /* =================== render =================== */
  function render() {
    var h = parseHash();
    if (!views[h.route]) { go("dashboard"); return; }
    current = h;
    markNav();
    closePops();
    var prev = document.getElementById("view");
    if (!prev) return;
    /* fresh element per render: drops listeners of the previous view */
    var view = prev.cloneNode(false);
    prev.parentNode.replaceChild(view, prev);
    U.$$(".drawer-wrap").forEach(function (w) { if (w._close) w._close(true); else w.parentNode.removeChild(w); });
    view.classList.remove("view-enter");
    void view.offsetWidth;
    view.classList.add("view-enter");
    setCrumbs([{ label: navLabel(h.route) }]);
    try {
      views[h.route].render(view, h.params);
    } catch (err) {
      if (window.console) console.error(err);
      view.innerHTML = '<div class="card">' + U.empty(t("err_generic"), String(err && err.message || err), "", "alert") + "</div>";
    }
    document.title = navLabel(h.route) + " · ZAPFZONE " + t("app_name");
  }
  window.addEventListener("hashchange", function () { if (U.$(".app-ready")) render(); });

  /* external changes (other tabs) */
  S.subscribe(function (msg) {
    if (msg.type === "log") { updateBell(); return; }
    if (msg.type !== "doc" || store.state !== "ok") return;
    var before = store.doc ? store.doc.revision : null;
    if (!store.reload()) return;
    if (store.doc.revision === before) return;
    refreshChrome();
    if (U.$(".drawer-wrap")) { U.toast(t("sync_updated"), "info"); return; }
    U.toast(t("sync_updated"), "info");
    render();
  });

  /* =================== gate =================== */
  function gate() {
    var app = document.getElementById("app");
    var storageOff = !S.available();
    app.className = "";
    app.innerHTML = '<div class="gate"><div class="gate-card" role="dialog" aria-labelledby="gateT">' +
      '<img class="gate-logo" src="assets/logo.png" alt="ZAPFZONE" width="1181" height="337">' +
      '<div class="gate-tag"><span class="badge b-purple">' + esc(t("app_name")) + "</span></div>" +
      '<h1 id="gateT">' + esc(t("gate_sub")) + "</h1>" +
      '<p class="sub"></p><ul>' +
      "<li>" + icon("check", 16) + "<span>" + esc(t("gate_p1")) + "</span></li>" +
      "<li>" + icon("shield", 16) + "<span>" + esc(t("gate_p2")) + "</span></li>" +
      "<li>" + icon("database", 16) + "<span>" + esc(t("gate_p3")) + "</span></li></ul>" +
      (storageOff ? '<div class="notice warn" style="margin-bottom:16px">' + icon("alert", 16) + "<span>" + esc(t("gate_storage_off")) + "</span></div>" : "") +
      '<button class="btn btn-primary" id="gateGo">' + esc(t("gate_enter")) + icon("chev", 16) + "</button>" +
      '<div class="gate-foot">' + esc(t("gate_foot")) + "</div>" +
      '<div class="gate-langs">' + I.LANGS.map(function (l) { return '<button data-l="' + l + '" class="' + (l === I.lang() ? "on" : "") + '">' + esc(I.LANG_NAMES[l]) + "</button>"; }).join("") + "</div></div></div>";
    document.getElementById("gateGo").addEventListener("click", function () { try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) { /* ignore */ } start(); });
    U.$$(".gate-langs button").forEach(function (b) { b.addEventListener("click", function () { I.setLang(b.dataset.l); gate(); }); });
    setTimeout(function () { var b = document.getElementById("gateGo"); if (b) b.focus(); }, 30);
  }
  function invalidScreen() {
    var app = document.getElementById("app");
    app.innerHTML = '<div class="gate"><div class="gate-card"><div class="modal-head" style="padding:0 0 12px"><span class="m-ic bad" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--bad-bg);color:var(--bad)">' + icon("alert", 20) + '</span><div><h1 style="text-align:left">' + esc(t("data_invalid_title")) + "</h1></div></div>" +
      '<p class="muted">' + esc(t("data_invalid_text")) + '</p><p class="mono faint">' + esc((store.errors || []).slice(0, 4).join(" · ")) + "</p>" +
      '<div class="row wrap" style="margin-top:16px"><button class="btn" id="dlRaw">' + icon("download", 16) + esc(t("download_raw")) + '</button><button class="btn btn-primary" id="fresh">' + icon("refresh", 16) + esc(t("create_fresh")) + "</button></div></div></div>";
    document.getElementById("dlRaw").onclick = function () { U.download("zapfzone-shared-invalid-" + Date.now() + ".json", store.rawInvalid || "", "application/json"); };
    document.getElementById("fresh").onclick = function () {
      U.confirm({ title: t("set_reset_confirm"), text: t("set_reset_text"), ok: t("create_fresh"), tone: "warn" }).then(function (y) {
        if (!y) return;
        var res = S.reset(window.ZZSeed.build(), { by: adminName() });
        if (res.ok) { S.log("data.reset", { reason: "invalid" }); store.init(); start(); } else U.toast(t("err_generic"), "bad");
      });
    };
  }

  function start() {
    if (S.available() && S.read().status === "empty" && !start._triedLive) {
      start._triedLive = true;
      document.getElementById("app").innerHTML = '<div class="gate"><div class="gate-card"><p class="muted">' + esc(t("pub_state_check")) + "</p></div></div>";
      S.fetchLive().then(function (r) {
        if (r.ok && S.read().status === "empty") {
          var res = S.save(r.doc, { keepMeta: true });
          if (res.ok) { S.log("data.from_live", { revision: r.doc.revision }); store.fromLive = true; }
        }
        start();
      });
      return;
    }
    store.init();
    if (store.state === "invalid") { invalidScreen(); return; }
    var app = document.getElementById("app");
    app.className = "app-ready";
    renderShell();
    S.preloadImages(store.doc).then(function (n) { if (n) render(); });
    if (!location.hash) location.replace("#/dashboard");
    render();
    if (store.firstRun) { U.toast(t("first_run"), "info"); store.firstRun = false; }
    if (store.fromLive) { U.toast(t("pub_loaded_live"), "info"); store.fromLive = false; }
    if (store.purged) { U.toast(t("purge_done", { n: store.purged }), "info"); store.purged = 0; }
    checkLive();
    if (!start._poll) { start._poll = setInterval(function () { if (!document.hidden) checkLive(); }, 5 * 60 * 1000); }
    if (store.state === "memory") U.toast(t("err_storage"), "warn");
  }
  function boot() {
    var ok = false;
    try { ok = sessionStorage.getItem(SESSION_KEY) === "1"; } catch (e) { ok = false; }
    if (ok) start(); else gate();
  }

  /* =================== shared widgets =================== */
  /* Resource table with search, sort and pagination */
  function table(container, o) {
    var state = o.state || { q: "", sort: o.defaultSort || null, dir: o.defaultDir || 1, page: 0, filters: {} };
    var per = o.perPage || 25;
    function rows() {
      var list = o.rows();
      var q = state.q.trim().toLowerCase();
      if (q) list = list.filter(function (r) { return o.searchText(r).toLowerCase().indexOf(q) >= 0; });
      if (o.filter) list = list.filter(function (r) { return o.filter(r, state.filters); });
      if (state.sort) {
        var col = o.columns.find(function (c) { return c.key === state.sort; });
        if (col && col.sortVal) list = list.slice().sort(function (a, b) { var x = col.sortVal(a), y = col.sortVal(b); return (x > y ? 1 : x < y ? -1 : 0) * state.dir; });
      }
      return list;
    }
    function draw() {
      var all = rows(), pages = Math.max(1, Math.ceil(all.length / per));
      if (state.page >= pages) state.page = pages - 1;
      var slice = all.slice(state.page * per, state.page * per + per);
      var body = U.$(".rt-body", container);
      var countEl = U.$(".rt-count", container);
      if (countEl) countEl.textContent = t("entries", { n: U.num(all.length) });
      if (!all.length) {
        body.innerHTML = o.rows().length ? U.empty(t("no_results"), t("no_results_text"), '<button class="btn btn-sm" data-clear>' + esc(t("clear_filters")) + "</button>", "search") : U.empty(o.emptyTitle || t("no_results"), o.emptyText || t("empty_text"), o.emptyAction || "", o.emptyIcon);
        var cl = U.$("[data-clear]", body);
        if (cl) cl.onclick = function () { state.q = ""; state.filters = {}; var s = U.$(".rt-search", container); if (s) s.value = ""; U.$$(".rt-filter", container).forEach(function (f) { f.value = ""; }); o.onClear && o.onClear(); draw(); };
        U.$(".rt-pager", container).innerHTML = "";
        return;
      }
      body.innerHTML = '<div class="table-wrap"><table class="t rsp"><thead><tr>' + o.columns.map(function (c) {
        var on = state.sort === c.key;
        return '<th class="' + (c.cls || "") + (c.sortVal ? " sortable" : "") + '"' + (c.sortVal ? ' data-sort="' + c.key + '" aria-sort="' + (on ? (state.dir > 0 ? "ascending" : "descending") : "none") + '" tabindex="0"' : "") + ">" + esc(c.label) + (on ? '<span class="arr">' + (state.dir > 0 ? "↑" : "↓") + "</span>" : "") + "</th>";
      }).join("") + "</tr></thead><tbody>" + slice.map(function (r) {
        return '<tr class="' + (o.onRow ? "clickable " : "") + (o.rowClass ? o.rowClass(r) : "") + '" data-id="' + esc(r.id) + '">' + o.columns.map(function (c) {
          return '<td class="' + (c.cls || "") + (c.main ? " main-cell" : "") + '" data-label="' + esc(c.label) + '">' + c.render(r) + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
      U.$(".rt-pager", container).innerHTML = pages > 1 ? '<div class="pager"><span>' + (state.page * per + 1) + "–" + Math.min(all.length, state.page * per + per) + " / " + all.length + '</span><div class="row"><button class="btn btn-sm btn-icon" data-pg="-1" aria-label="prev"' + (state.page === 0 ? " disabled" : "") + ">" + icon("chevl", 16) + '</button><span class="num">' + (state.page + 1) + " / " + pages + '</span><button class="btn btn-sm btn-icon" data-pg="1" aria-label="next"' + (state.page >= pages - 1 ? " disabled" : "") + ">" + icon("chev", 16) + "</button></div></div>" : "";
      o.afterDraw && o.afterDraw(body);
    }
    container.innerHTML = '<div class="card">' + (o.toolbar !== false ? '<div class="toolbar"><div class="search">' + icon("search", 15) + '<input class="input rt-search" type="search" placeholder="' + esc(o.searchPlaceholder || t("search")) + '" value="' + esc(state.q) + '" aria-label="' + esc(t("search")) + '"></div>' + (o.filtersHTML || "") + '<span class="count rt-count"></span></div>' : "") + (o.notice || "") + '<div class="rt-body"></div><div class="rt-pager"></div></div>';
    var s = U.$(".rt-search", container);
    if (s) s.addEventListener("input", function () { state.q = s.value; state.page = 0; draw(); });
    U.$$(".rt-filter", container).forEach(function (f) {
      if (state.filters[f.dataset.f] != null) f.value = state.filters[f.dataset.f];
      f.addEventListener("change", function () { state.filters[f.dataset.f] = f.value; state.page = 0; draw(); });
      f.addEventListener("input", function () { state.filters[f.dataset.f] = f.value; state.page = 0; draw(); });
    });
    container.addEventListener("click", function (e) {
      var th = e.target.closest("th[data-sort]");
      if (th) { if (state.sort === th.dataset.sort) state.dir *= -1; else { state.sort = th.dataset.sort; state.dir = 1; } draw(); return; }
      var pg = e.target.closest("[data-pg]");
      if (pg) { state.page += +pg.dataset.pg; draw(); return; }
      if (e.target.closest("button, a, input, label, select")) return;
      var tr = e.target.closest("tbody tr[data-id]");
      if (tr && o.onRow) o.onRow(tr.dataset.id);
    });
    container.addEventListener("keydown", function (e) { var th = e.target.closest("th[data-sort]"); if (th && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); th.click(); } });
    draw();
    return { redraw: draw, state: state };
  }

  /* Live preview: real platform in an iframe (same origin) */
  var PV = { website: "../zapfzone/", app: "../zapfzone-app/" };
  function preview(container, o) {
    o = o || {};
    var mode = o.mode || ui.pvMode || "website-desktop";
    var allowed = o.allowed || ["website-desktop", "website-mobile", "app-desktop", "app-mobile"];
    if (allowed.indexOf(mode) < 0) mode = allowed[0];
    var labels = { "website-desktop": "pv_website_desktop", "website-mobile": "pv_website_mobile", "app-desktop": "pv_app_desktop", "app-mobile": "pv_app_mobile" };
    container.innerHTML = '<div class="pv"><div class="pv-bar"><div class="seg" role="tablist">' + allowed.map(function (m) { return '<button type="button" data-pm="' + m + '" class="' + (m === mode ? "on" : "") + '">' + icon(m.indexOf("mobile") > 0 ? "phone" : "monitor", 14) + " " + esc(t(labels[m])) + "</button>"; }).join("") + '</div><span class="grow"></span><span class="pv-status faint" style="font-size:12px"></span><button class="btn btn-sm" data-pr>' + icon("refresh", 14) + esc(t("pv_reload")) + '</button><a class="btn btn-sm" data-po target="_blank" rel="noopener">' + icon("ext", 14) + esc(t("open_new_tab")) + '</a></div><div class="pv-stage"></div></div>';
    var stage = U.$(".pv-stage", container), status = U.$(".pv-status", container);
    function load() {
      var plat = mode.split("-")[0], dev = mode.split("-")[1];
      var url = PV[plat] + (o.hash ? o.hash : "") ;
      var src = PV[plat] + "?zz-preview=1" + (o.hash ? o.hash : "");
      U.$("[data-po]", container).href = url;
      var w = dev === "desktop" ? 1280 : 390, h = 800;
      stage.innerHTML = '<div class="pv-scale"><div class="pv-frame ' + dev + '">' + (dev === "desktop" ? '<div class="pv-chrome"><i></i><i></i><i></i><span>ivanex020.github.io/' + (plat === "website" ? "zapfzone" : "zapfzone-app") + "/</span></div>" : "") + '<iframe title="' + esc(t(labels[mode])) + '" src="' + esc(src) + '" loading="lazy"></iframe></div></div>';
      var sc = U.$(".pv-scale", stage), fr = U.$("iframe", stage);
      function fit() {
        var avail = stage.clientWidth - 40, frameW = dev === "desktop" ? w : w + 20, s = Math.min(1, avail / frameW);
        sc.style.transform = "scale(" + s + ")"; sc.style.width = frameW + "px"; sc.style.height = ((dev === "desktop" ? h : h + 20) * s) + "px";
        stage.style.minHeight = ((dev === "desktop" ? h : h + 20) * s + 40) + "px";
        sc.style.marginRight = (frameW * s - frameW) + "px";
      }
      fit();
      status.innerHTML = '<span class="dot warn"></span> ' + esc(t("loading"));
      fr.addEventListener("load", function () {
        var connected = false;
        try { connected = !!(fr.contentWindow && fr.contentWindow.ZZShared && fr.contentWindow.__ZZ_ADAPTER__); } catch (e) { connected = false; }
        status.innerHTML = connected ? '<span class="dot live"></span> ' + esc(t("pv_connected")) : '<span class="dot warn"></span> ' + esc(t("pv_offline"));
      });
      window.addEventListener("resize", fit);
    }
    container.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pm]");
      if (b) { mode = b.dataset.pm; ui.pvMode = mode; saveUI(); U.$$("[data-pm]", container).forEach(function (x) { x.classList.toggle("on", x === b); }); load(); }
      if (e.target.closest("[data-pr]")) load();
    });
    load();
  }

  /* Simulated preview cards (unsaved values) */
  var sim = {
    productCard: function (p, platform) {
      var vis = p.visibility || "both", shown = vis === "both" || vis === platform;
      var live = (p.status === "active") && p.publication !== "draft";
      if (!shown || !live) return '<div class="m-hidden">' + icon("eye", 16) + " " + esc(t("pv_hidden_here")) + "</div>";
      var pricing = S.effectivePrice(p, store.list("promotions"), platform, S.berlinDay());
      var url = p.image ? S.imageURLSync(p.image) : null, col = (p.appearance && p.appearance.color) || "#6d28d9", ic = (p.appearance && p.appearance.icon) || "";
      var brand = p.brandId ? L.brandName(p.brandId) : "";
      var priceTxt = p.price == null ? esc(t("price_tbd")) : p.priceOnRequest && !p.price ? esc(t("price_on_request")) : esc(U.money(pricing.price)) + (pricing.discounted ? "<s>" + esc(U.money(pricing.regular)) + "</s>" : "");
      return '<div class="m-pcard"><div class="ph" style="background:radial-gradient(circle at 30% 25%,' + esc(col) + "," + esc(col) + '44 72%)">' + (url ? '<img src="' + esc(url) + '" alt="">' : esc(ic)) + '</div><div class="grow"><div class="m-brand">' + esc(brand) + (platform === "website" && p.attributes && p.attributes.country ? " · " + esc(p.attributes.flag || "") + " " + esc(p.attributes.country) : "") + '</div><div class="m-name">' + (pricing.discounted ? '<span class="m-tag">−' + pricing.percent + " %</span>" : "") + (p.isNew ? '<span class="m-tag" style="background:#0d9488">' + esc(t("f_new")) + "</span>" : "") + esc(U.tx(p.name) || t("untitled")) + '</div><div class="faint" style="font-size:12px">' + esc(p.unit || "") + '</div><div class="m-price">' + priceTxt + "</div></div></div>";
    },
    banner: function (b) {
      var url = b.image ? S.imageURLSync(b.image) : null;
      if (b.placement === "website-top") return '<div class="m-announce">' + esc(U.tx(b.title) || t("untitled")) + (U.tx(b.text) ? " · <span style=\"font-weight:400\">" + esc(U.tx(b.text)) + "</span>" : "") + "</div>";
      return '<div class="m-banner" style="background:' + (url ? "linear-gradient(180deg,transparent,rgba(0,0,0,.75)),url(" + esc(url) + ") center/cover" : esc(b.gradient || "linear-gradient(150deg,#6d28d9,#09080D 70%)")) + '"><span class="pill">' + esc(t("preview_pill")) + "</span><h4>" + esc(U.tx(b.title) || t("untitled")) + "</h4><p>" + esc(U.tx(b.text) || "") + "</p></div>";
    },
    promo: function (p) {
      var val = p.value ? (p.discountType === "fixed" ? "−" + U.money(Math.round(p.value)) : "−" + p.value + " %") : "";
      return '<div class="m-promo"><div class="tag">' + esc(t("pt_" + p.type)) + (val ? " · " + esc(val) : "") + "</div><h4>" + esc(U.tx(p.title) || t("untitled")) + "</h4><p>" + esc(U.tx(p.description) || "") + "</p>" + (p.code ? '<div style="margin-top:10px"><span class="badge b-purple mono">' + esc(p.code) + "</span></div>" : "") + "</div>";
    },
    event: function (e) {
      var d = e.date ? new Date(e.date + "T12:00:00") : null;
      return '<div class="m-pcard"><div class="ph" style="background:linear-gradient(160deg,#7c3aed,#2a1148);flex-direction:column;display:flex;align-items:center;justify-content:center;color:#fff"><b style="font:700 22px/1 Space Grotesk">' + (d ? d.getDate() : "–") + '</b><span style="font-size:11px;text-transform:uppercase">' + (d ? esc(d.toLocaleDateString(I.locale(), { month: "short" })) : "") + '</span></div><div class="grow"><div class="m-brand">' + esc(U.tx(e.category) || "") + '</div><div class="m-name">' + esc(U.tx(e.title) || t("untitled")) + '</div><div class="faint" style="font-size:12px">' + esc(e.time || "") + (U.tx(e.location) ? " · " + esc(U.tx(e.location)) : "") + "</div></div></div>";
    },
    frame: function (label, platform, inner) {
      return '<div class="mock"><div class="mock-label"><span>' + icon(platform === "website" ? "website" : "app", 13) + " " + esc(label) + '</span><span class="sim-tag">' + esc(t("simulated")) + '</span></div><div class="mock-body">' + inner + "</div></div>";
    }
  };

  /* image picker used by editors: returns html; bind with bindImagePicker */
  function imagePicker(name, value) {
    var url = value ? S.imageURLSync(value) : null;
    return '<div class="field" data-field="' + esc(name) + '"><div class="dropzone" data-dz="' + esc(name) + '" tabindex="0" role="button" aria-label="' + esc(t("upload_image")) + '"><div class="dz-prev">' + (url ? '<img src="' + esc(url) + '" alt="">' : icon("image", 26)) + '</div><div class="grow"><b style="font-weight:600">' + esc(t("upload_image")) + '</b><div class="help" style="margin-top:4px">' + esc(t("image_hint")) + '</div></div><input type="file" accept="image/png,image/jpeg,image/webp" hidden></div>' +
      '<div class="row" style="margin-top:8px"><input class="input" name="' + esc(name) + '" value="' + esc(value || "") + '" placeholder="https://… / ./images/…" aria-label="URL"><button type="button" class="btn btn-sm" data-dz-clear="' + esc(name) + '">' + esc(t("remove")) + '</button></div><div class="help">' + esc(t("image_url_hint")) + "</div></div>";
  }
  function bindImagePicker(root, onChange) {
    U.$$("[data-dz]", root).forEach(function (dz) {
      var fileIn = U.$("input[type=file]", dz), name = dz.dataset.dz, text = U.$('input[name="' + name + '"]', root);
      function setPrev(url) { U.$(".dz-prev", dz).innerHTML = url ? '<img src="' + esc(url) + '" alt="">' : icon("image", 26); }
      function handle(file) {
        if (!file) return;
        if (file.size > 8 * 1024 * 1024) { U.toast(t("image_too_big"), "bad"); return; }
        U.processImage(file, 640).then(function (blob) { return S.putAsset(blob, { name: file.name, type: blob.type }); }).then(function (ref) {
          return S.imageURL(ref).then(function (url) { text.value = ref; setPrev(url); text.dispatchEvent(new Event("change", { bubbles: true })); onChange && onChange(); });
        }).catch(function () { U.toast(t("image_failed"), "bad"); });
      }
      dz.addEventListener("click", function () { fileIn.click(); });
      dz.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileIn.click(); } });
      fileIn.addEventListener("change", function () { handle(fileIn.files[0]); fileIn.value = ""; });
      dz.addEventListener("dragover", function (e) { e.preventDefault(); dz.classList.add("drag"); });
      dz.addEventListener("dragleave", function () { dz.classList.remove("drag"); });
      dz.addEventListener("drop", function (e) { e.preventDefault(); dz.classList.remove("drag"); handle(e.dataTransfer.files[0]); });
      text.addEventListener("change", function () { var v = text.value.trim(); if (!v) { setPrev(null); return; } S.imageURL(v).then(setPrev); });
      var clr = U.$('[data-dz-clear="' + name + '"]', root);
      if (clr) clr.addEventListener("click", function () { text.value = ""; setPrev(null); text.dispatchEvent(new Event("change", { bubbles: true })); onChange && onChange(); });
    });
  }

  function pageHead(o) {
    return '<div class="page-head"><div><div class="eyebrow">' + icon(o.icon || "spark", 13) + esc(o.eyebrow || "") + "</div><h1>" + esc(o.title) + "</h1>" + (o.sub ? "<p>" + esc(o.sub) + "</p>" : "") + '</div><div class="page-actions">' + (o.actions || "") + "</div></div>";
  }

  window.ZZ = {
    store: store, L: L, views: views, go: go, render: render, setCrumbs: setCrumbs, table: table, preview: preview, sim: sim,
    imagePicker: imagePicker, bindImagePicker: bindImagePicker, pageHead: pageHead, stamp: stamp, adminName: adminName, ui: ui, saveUI: saveUI,
    refreshChrome: refreshChrome, boot: boot, publish: publishDialog, pubStatus: pubStatus, checkLive: checkLive, current: function () { return current; }
  };
})();
