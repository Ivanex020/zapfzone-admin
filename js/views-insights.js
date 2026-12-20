/* Dashboard, Analytics, Activity log
   Only real numbers: what is in the catalog and content, plus actions in this admin.
   Website and app send no usage data (no server), so nothing is estimated here. */
(function () {
  "use strict";
  var S = window.ZZShared, I = window.ZZI18N, U = window.ZZUI, Z = window.ZZ, t = I.t, esc = U.esc, icon = U.icon;
  var store = Z.store, L = Z.L;
  var C = { w: "#a855f7", a: "#0d9488", s3: "#d97706", s4: "#3b82f6", s5: "#ec4899", n: "#4b4560" };

  function liveCounts(plat) {
    var v = S.forPlatform(store.doc, plat);
    return v ? { p: v.products.length, b: v.banners.length, e: v.events.length, pr: v.promotions.length } : { p: 0, b: 0, e: 0, pr: 0 };
  }
  function promoState(p, day) {
    if (p.status !== "active") return "inactive";
    if (p.startsAt && day < p.startsAt) return "scheduled";
    if (p.endsAt && day > p.endsAt) return "ended";
    return "running";
  }
  function upcomingEvents(d, day) {
    return d.events.filter(function (e) { return S.isLive(e) && e.date && e.date >= day; })
      .sort(function (a, b) { return (a.date + (a.time || "")) < (b.date + (b.time || "")) ? -1 : 1; });
  }
  function lowStock(d) {
    var th = d.settings.lowStockThreshold || 5;
    return d.products.filter(function (p) { return p.status === "active" && !p.priceOnRequest && typeof p.stock === "number" && p.stock <= th; });
  }
  /* things that need attention, all derived from the data itself */
  function todos(d, day) {
    var out = [], act = d.products.filter(function (p) { return p.status === "active" && p.publication !== "draft"; });
    var noPrice = act.filter(function (p) { return !p.priceOnRequest && !(p.price > 0); });
    var test = act.filter(function (p) { return /testprodukt|test product/i.test(U.tx(p.description) + " " + U.tx(p.shortDescription)); });
    var out0 = act.filter(function (p) { return p.stock <= 0 || p.availability === "out_of_stock"; });
    var low = lowStock(d).filter(function (p) { return p.stock > 0; });
    var ending = d.promotions.filter(function (p) { return promoState(p, day) === "running" && p.endsAt && p.endsAt <= window.ZZSeed.addDays(day, 3); });
    var ended = d.promotions.filter(function (p) { return promoState(p, day) === "ended"; });
    var pastEv = d.events.filter(function (e) { return S.isLive(e) && e.date && e.date < day; });
    if (Z.pubStatus && (Z.pubStatus() === "diff" || Z.pubStatus() === "none")) out.push({ tone: "warn", ic: "upload", text: t(Z.pubStatus() === "none" ? "todo_publish_first" : "todo_publish"), href: null, act: "publish" });
    if (test.length) out.push({ tone: "warn", ic: "products", text: t("todo_test", { n: test.length }), href: "#/products" });
    if (noPrice.length) out.push({ tone: "bad", ic: "euro", text: t("todo_noprice", { n: noPrice.length }), href: "#/products" });
    if (out0.length) out.push({ tone: "bad", ic: "alert", text: t("todo_out", { n: out0.length }) + ": " + out0.slice(0, 3).map(function (p) { return L.productName(p); }).join(", ") + (out0.length > 3 ? " +" + (out0.length - 3) : ""), href: "#/products" });
    if (low.length) out.push({ tone: "warn", ic: "alert", text: t("todo_low", { n: low.length }) + ": " + low.slice(0, 3).map(function (p) { return L.productName(p); }).join(", ") + (low.length > 3 ? " +" + (low.length - 3) : ""), href: "#/products" });
    if (ending.length) out.push({ tone: "info", ic: "promotions", text: t("todo_ending", { n: ending.length }), href: "#/promotions" });
    if (ended.length) out.push({ tone: "info", ic: "promotions", text: t("todo_ended", { n: ended.length }), href: "#/promotions" });
    if (pastEv.length) out.push({ tone: "info", ic: "events", text: t("todo_past_events", { n: pastEv.length }), href: "#/events" });
    return out;
  }

  /* ===================== DASHBOARD ===================== */
  Z.views.dashboard = {
    render: function (root) {
      var d = store.doc, day = S.berlinDay();
      var act = d.products.filter(function (p) { return p.status === "active"; }).length;
      var pr = { running: 0, scheduled: 0, ended: 0, inactive: 0 };
      d.promotions.forEach(function (p) { pr[promoState(p, day)]++; });
      var ev = upcomingEvents(d, day), next = ev[0];
      var w = liveCounts("website"), a = liveCounts("app"), low = lowStock(d), td = todos(d, day);
      root.innerHTML = Z.pageHead({ icon: "dashboard", eyebrow: U.fmtDate(new Date(), { weekday: "long", day: "numeric", month: "long" }), title: t("dash_title"), sub: t("dash_sub") }) +
        '<div class="kpis">' +
        kpi("products", t("kpi_products"), U.num(d.products.length), '<span class="badge b-good">' + U.num(act) + " " + esc(t("active")) + '</span><span class="badge b-neutral">' + U.num(d.products.length - act) + " " + esc(t("inactive")) + "</span>", false, "#/products") +
        kpi("promotions", t("kpi_promos"), U.num(pr.running), "<span>" + esc(t("promo_scheduled")) + ": <b class='num' style='color:var(--text)'>" + pr.scheduled + "</b></span>", true, "#/promotions") +
        kpi("events", t("ev_upcoming"), U.num(ev.length), "<span>" + esc(next ? U.fmtDate(next.date, { day: "2-digit", month: "short" }) + (next.time ? " · " + next.time : "") + " · " + (U.tx(next.title) || "") : t("dash_no_events")) + "</span>", false, "#/events") +
        kpi("alert", t("low_stock"), U.num(low.length), "<span>" + esc(t("dash_threshold", { n: d.settings.lowStockThreshold || 5 })) + "</span>", false, "#/products") +
        "</div>" +
        '<div class="cols-12" style="margin-top:16px">' +
        '<div class="card span-7"><div class="card-head"><h2 class="sec">' + esc(t("dash_todo")) + '</h2><span class="badge ' + (td.length ? "b-warn" : "b-good") + '">' + td.length + '</span></div><div class="list" id="todoList"></div></div>' +
        '<div class="card span-5"><div class="card-head"><h2 class="sec">' + esc(t("platform_overview")) + '</h2></div><div class="card-body stack">' +
        platCard("w", "website", t("website_status"), w) + platCard("a", "app", t("app_status"), a) +
        '<div class="row wrap"><a class="btn btn-sm" href="#/website">' + icon("website", 14) + esc(t("nav_website")) + '</a><a class="btn btn-sm" href="#/app">' + icon("app", 14) + esc(t("nav_app")) + "</a></div>" +
        "</div></div>" +
        '<div class="card span-7"><div class="card-head"><h2 class="sec">' + esc(t("dash_today_live")) + '</h2></div><div class="list" id="liveList"></div></div>' +
        '<div class="card span-5"><div class="card-head"><h2 class="sec">' + esc(t("recent_changes")) + '</h2><a class="btn btn-sm btn-ghost" href="#/activity">' + esc(t("view_all")) + icon("chev", 14) + '</a></div><div class="list" id="changeList"></div></div>' +
        "</div>";
      U.$("#todoList", root).innerHTML = td.length ? td.map(function (x) {
        var inner = '<span class="rank" style="background:var(--' + (x.tone === "bad" ? "bad" : x.tone === "warn" ? "warn" : "info") + '-bg);color:var(--' + (x.tone === "bad" ? "bad" : x.tone === "warn" ? "warn" : "info") + ')">' + icon(x.ic, 12) + '</span><div class="grow"><b style="font-weight:500;white-space:normal;overflow:visible">' + esc(x.text) + "</b></div>" + icon("chev", 14);
        return x.act === "publish" ? '<button class="li" data-publish style="width:100%;text-align:left;background:none;border:0;color:inherit;cursor:pointer">' + inner + "</button>" : '<a class="li" href="' + x.href + '">' + inner + "</a>";
      }).join("") : U.empty(t("dash_todo_none"), t("dash_todo_none_text"), "", "check");
      var vw = S.forPlatform(d, "website"), va = S.forPlatform(d, "app"), seen = {}, live = [];
      [vw, va].forEach(function (v) {
        v.promotions.forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; live.push({ ic: "promotions", name: U.tx(p.title) || p.id, sub: t("nav_promotions") + (p.endsAt ? " · " + t("until_date", { d: U.fmtDate(p.endsAt) }) : ""), vis: p.visibility, href: "#/promotions/" + p.id }); } });
        v.banners.forEach(function (b) { if (!seen[b.id]) { seen[b.id] = 1; live.push({ ic: "image", name: U.tx(b.title) || b.id, sub: t("banners"), vis: b.visibility, href: b.placement === "app-home" ? "#/app" : "#/website" }); } });
        v.notifications.forEach(function (n) { if (!seen[n.id]) { seen[n.id] = 1; live.push({ ic: "notifications", name: U.tx(n.title) || n.id, sub: t("nav_notifications"), vis: n.visibility, href: "#/notifications/" + n.id }); } });
      });
      U.$("#liveList", root).innerHTML = live.length ? live.slice(0, 10).map(function (x) {
        return '<a class="li" href="' + esc(x.href) + '"><span class="rank" style="background:rgba(168,85,247,.14);color:var(--purple-2)">' + icon(x.ic, 12) + '</span><div class="grow"><b>' + esc(x.name) + "</b><small>" + esc(x.sub) + "</small></div>" + U.platBadge(x.vis || "both") + "</a>";
      }).join("") : U.empty(t("dash_nothing_live"), t("dash_nothing_live_text"), "", "promotions");
      var log = S.readLog().slice(0, 7);
      U.$("#changeList", root).innerHTML = log.length ? log.map(function (l) {
        return '<div class="li"><span class="rank" style="background:rgba(168,85,247,.14);color:var(--purple-2)">' + icon("activity", 12) + '</span><div class="grow"><b>' + esc(L.logLabel(l.action)) + "</b><small>" + esc(l.detail && l.detail.name ? l.detail.name : "") + "</small></div><small class=\"faint nowrap\">" + esc(U.relTime(l.at)) + "</small></div>";
      }).join("") : U.empty(t("notif_empty"), t("act_sub"), "", "activity");
    }
  };
  function kpi(ic, label, val, foot, accent, href) {
    return '<a class="card kpi' + (accent ? " accent" : "") + '" href="' + href + '" style="color:inherit"><div class="k-lbl"><span class="k-ic">' + icon(ic, 15) + "</span>" + esc(label) + '</div><div class="k-val">' + esc(val) + '</div><div class="k-foot">' + foot + "</div></a>";
  }
  function platCard(cls, plat, label, c) {
    return '<div class="plat-card"><span class="pc-ic ' + cls + '">' + icon(plat, 20) + '</span><div class="grow"><b>' + esc(label) + "</b><small>" + esc(t("st_live_items", { p: c.p, b: c.b, e: c.e })) + '</small></div><a class="btn btn-icon btn-sm btn-ghost" href="../' + (plat === "website" ? "zapfzone" : "zapfzone-app") + '/" target="_blank" rel="noopener" aria-label="' + esc(t(plat === "website" ? "open_website" : "open_app")) + '">' + icon("ext", 15) + "</a></div>";
  }

  /* ===================== ANALYTICS (catalog and content figures) ===================== */
  var anState = { tables: {} };
  Z.views.analytics = {
    render: function (root) {
      var st = anState, d = store.doc, day = S.berlinDay();
      var act = d.products.filter(function (p) { return p.status === "active"; });
      var priced = act.filter(function (p) { return !p.priceOnRequest && p.price > 0; });
      var avg = priced.length ? Math.round(priced.reduce(function (s, p) { return s + p.price; }, 0) / priced.length) : 0;
      var disc = act.filter(function (p) { return S.effectivePrice(p, d.promotions, "both", day).discounted; }).length;
      root.innerHTML = Z.pageHead({ icon: "analytics", eyebrow: t("nav_analytics"), title: t("nav_analytics"), sub: t("an_sub") }) +
        '<div class="notice info" style="margin-bottom:16px">' + icon("info", 16) + "<span>" + esc(t("an_no_tracking")) + "</span></div>" +
        '<div class="kpis">' +
        kpi("products", t("kpi_active"), U.num(act.length), "<span>" + esc(t("an_of_total", { n: d.products.length })) + "</span>", false, "#/products") +
        kpi("euro", t("an_avg_price"), avg ? U.money(avg) : "–", "<span>" + esc(t("an_avg_price_sub", { n: priced.length })) + "</span>", true, "#/products") +
        kpi("tag", t("an_discounted"), U.num(disc), "<span>" + esc(t("an_discounted_sub")) + "</span>", false, "#/promotions") +
        kpi("activity", t("an_admin_actions"), U.num(S.readLog().length), "<span>" + esc(t("an_admin_sub")) + "</span>", false, "#/activity") +
        "</div>" +
        '<div class="cols-12" style="margin-top:16px">' +
        card("span-6", "an_by_category", "c_cat") + card("span-6", "an_by_platform", "c_plat") +
        card("span-6", "an_price_bands", "c_price") + card("span-6", "an_promo_states", "c_promo") +
        card("span-12", "an_admin_actions", "c_admin") +
        "</div>";
      U.$$("[data-tt]", root).forEach(function (b) { b.addEventListener("click", function () { st.tables[b.dataset.tt] = !st.tables[b.dataset.tt]; Z.views.analytics.render(root); }); });
      var tb = function (k) { return !!st.tables[k]; };
      function put(id, headers, items, chart) {
        var el = U.$("#" + id, root);
        if (!items.length) { el.innerHTML = U.empty(t("no_results"), t("empty_text"), "", "chart"); return; }
        el.innerHTML = tb(id) ? U.dataTable(headers, items.map(function (i) { return [i.label, i.value]; })) : chart(items);
      }
      /* products per category */
      var cc = {};
      act.forEach(function (p) { var k = p.categoryId || "x"; cc[k] = (cc[k] || 0) + 1; });
      put("c_cat", [t("category"), t("nav_products")], Object.keys(cc).sort(function (x, y) { return cc[y] - cc[x]; }).map(function (k) { return { label: L.catName(k), value: cc[k] }; }), function (it) { return U.hbars(it); });
      /* visibility per platform */
      var pv = { both: 0, website: 0, app: 0 };
      act.forEach(function (p) { pv[p.visibility || "both"]++; });
      var platItems = [{ label: t("both"), value: pv.both, color: C.w }, { label: t("only_website"), value: pv.website, color: C.s4 }, { label: t("only_app"), value: pv.app, color: C.a }].filter(function (i) { return i.value; });
      put("c_plat", [t("platform"), t("nav_products")], platItems, function (it) { return U.donut(it, { center: String(act.length), centerSub: t("nav_products"), label: t("an_by_platform") }); });
      /* price bands */
      var bands = [[0, 100], [100, 200], [200, 300], [300, 500], [500, 1e9]];
      var bItems = bands.map(function (b) { return { label: b[1] >= 1e9 ? "≥ " + U.money(b[0]) : U.money(b[0]) + " – " + U.money(b[1] - 1), value: priced.filter(function (p) { return p.price >= b[0] && p.price < b[1]; }).length }; });
      put("c_price", [t("price"), t("nav_products")], bItems.some(function (i) { return i.value; }) ? bItems : [], function (it) { return U.hbars(it); });
      /* promotions by state */
      var ps = { running: 0, scheduled: 0, ended: 0, inactive: 0 };
      d.promotions.forEach(function (p) { ps[promoState(p, day)]++; });
      var psItems = [{ label: t("promo_running"), value: ps.running, color: C.w }, { label: t("promo_scheduled"), value: ps.scheduled, color: C.s4 }, { label: t("promo_ended"), value: ps.ended, color: C.n }, { label: t("inactive"), value: ps.inactive, color: C.s3 }].filter(function (i) { return i.value; });
      put("c_promo", [t("status"), t("nav_promotions")], psItems, function (it) { return U.donut(it, { center: String(d.promotions.length), centerSub: t("nav_promotions"), label: t("an_promo_states") }); });
      /* admin actions from the log */
      var lc = {};
      S.readLog().forEach(function (l) { lc[l.action] = (lc[l.action] || 0) + 1; });
      var aItems = Object.keys(lc).sort(function (x, y) { return lc[y] - lc[x]; }).slice(0, 10).map(function (k) { return { label: L.logLabel(k), value: lc[k] }; });
      put("c_admin", [t("what"), t("an_count")], aItems, function (it) { return U.hbars(it); });
    }
  };
  function card(span, titleKey, id) {
    return '<div class="card ' + span + '"><div class="card-head"><h2 class="sec">' + esc(t(titleKey)) + '</h2><div class="row"><button class="btn btn-xs" data-tt="' + id + '" aria-pressed="' + !!anState.tables[id] + '">' + icon(anState.tables[id] ? "chart" : "table", 13) + esc(anState.tables[id] ? t("chart_view") : t("table_view")) + '</button></div></div><div class="card-body"><div id="' + id + '"></div></div></div>';
  }

  /* ===================== ACTIVITY LOG ===================== */
  var actState = { q: "", sort: null, dir: 1, page: 0, filters: {} };
  Z.views.activity = {
    render: function (root) {
      var log = S.readLog();
      var actions = Object.keys(log.reduce(function (m, l) { m[l.action] = 1; return m; }, {}));
      root.innerHTML = Z.pageHead({ icon: "activity", eyebrow: t("grp_system"), title: t("nav_activity"), sub: t("act_sub") }) + '<div id="actT"></div>';
      Z.table(U.$("#actT", root), {
        state: actState,
        rows: function () { return S.readLog(); },
        searchText: function (l) { return L.logLabel(l.action) + " " + JSON.stringify(l.detail || {}); },
        filtersHTML: '<select class="select rt-filter" data-f="action" aria-label="' + esc(t("what")) + '"><option value="">' + esc(t("log_filter_all")) + "</option>" + actions.map(function (a) { return '<option value="' + esc(a) + '">' + esc(L.logLabel(a)) + "</option>"; }).join("") + "</select>",
        filter: function (l, f) { return !f.action || l.action === f.action; },
        emptyTitle: t("notif_empty"), emptyIcon: "activity",
        columns: [
          { key: "at", label: t("when"), render: function (l) { return '<span class="nowrap">' + esc(U.fmtDateTime(l.at)) + '</span><div class="faint" style="font-size:11.5px">' + esc(U.relTime(l.at)) + "</div>"; }, sortVal: function (l) { return l.at; } },
          { key: "action", label: t("what"), main: true, render: function (l) { return "<b>" + esc(L.logLabel(l.action)) + '</b> <span class="mono faint">' + esc(l.action) + "</span>"; }, sortVal: function (l) { return l.action; } },
          { key: "obj", label: t("object"), render: function (l) { var dd = l.detail || {}; return esc(dd.name || dd.status || dd.reason || (dd.products != null ? t("products_n", { n: dd.products }) : "")) + (dd.id ? ' <span class="mono faint">' + esc(dd.id) + "</span>" : ""); } },
          { key: "by", label: "", cls: "r", render: function (l) { return '<span class="faint">' + esc(l.by || "") + "</span>"; } }
        ]
      });
    }
  };
})();
