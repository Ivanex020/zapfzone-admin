/* Dashboard, Analytics, Activity log */
(function () {
  "use strict";
  var S = window.ZZShared, I = window.ZZI18N, U = window.ZZUI, Z = window.ZZ, t = I.t, esc = U.esc, icon = U.icon;
  var store = Z.store, L = Z.L;
  var C = { w: "#a855f7", a: "#0d9488", s3: "#d97706", s4: "#3b82f6", s5: "#ec4899" };

  function dayKeys(n) { var today = S.berlinDay(), out = []; for (var i = n - 1; i >= 0; i--) out.push(window.ZZSeed.addDays(today, -i)); return out; }
  function shortDay(k) { return U.fmtDate(k, { day: "2-digit", month: "2-digit" }); }
  function longDay(k) { return U.fmtDate(k, { weekday: "short", day: "2-digit", month: "short" }); }
  function ordersIn(days, plat) {
    var from = days[0], to = days[days.length - 1];
    return store.list("orders").filter(function (o) { var d = o.createdAt.slice(0, 10); return d >= from && d <= to && (plat === "all" || o.platform === plat); });
  }
  function revenue(list) { return list.filter(function (o) { return o.status !== "cancelled"; }).reduce(function (s, o) { return s + o.total; }, 0); }
  function perDay(days, list, fn) { var m = {}; days.forEach(function (d) { m[d] = 0; }); list.forEach(function (o) { var d = o.createdAt.slice(0, 10); if (d in m) m[d] += fn(o); }); return days.map(function (d) { return m[d]; }); }
  function moneyShort(c, axis) { var v = c / 100; if (axis && v >= 1000) return (v / 1000).toFixed(v >= 10000 ? 0 : 1) + "k €"; return axis ? Math.round(v) + " €" : U.money(c); }
  function delta(cur, prev) {
    if (!prev) return "";
    var p = Math.round((cur - prev) / prev * 100);
    return '<span class="delta ' + (p >= 0 ? "up" : "down") + '">' + (p >= 0 ? "↑" : "↓") + " " + Math.abs(p) + " %</span>";
  }
  function liveCounts(plat) {
    var v = S.forPlatform(store.doc, plat);
    return v ? { p: v.products.length, b: v.banners.length, e: v.events.length, pr: v.promotions.length } : { p: 0, b: 0, e: 0, pr: 0 };
  }

  /* ===================== DASHBOARD ===================== */
  var dashState = { plat: "all", range: 30 };
  Z.views.dashboard = {
    render: function (root) {
      var d = store.doc, st = dashState;
      var days = dayKeys(st.range), prevDays = dayKeys(st.range * 2).slice(0, st.range);
      var orders = ordersIn(days, st.plat), prevOrders = ordersIn(prevDays, st.plat);
      var prods = d.products.filter(function (p) { return st.plat === "all" || S.visibleOn(p, st.plat); });
      var active = prods.filter(function (p) { return p.status === "active"; }).length;
      var promos = d.promotions.filter(function (p) { return p.status === "active" && (st.plat === "all" || S.visibleOn(p, st.plat)); }).length;
      var profiles = d.customers.filter(function (c) { return st.plat === "all" || c.platform === st.plat; }).length;
      var rev = revenue(orders), prevRev = revenue(prevOrders);
      var w = liveCounts("website"), a = liveCounts("app");
      var hr = new Date().getHours();
      var lowStock = d.products.filter(function (p) { return p.status === "active" && p.stock <= (d.settings.lowStockThreshold || 5) && !p.priceOnRequest; });

      root.innerHTML = Z.pageHead({ icon: "dashboard", eyebrow: U.fmtDate(new Date(), { weekday: "long", day: "numeric", month: "long" }), title: t("dash_title") + ", " + Z.adminName().split(" ")[0], sub: t("dash_sub"),
        actions: '<div class="seg" data-dseg="plat">' + [["all", t("all")], ["website", t("website")], ["app", t("app")]].map(function (o) { return '<button data-v="' + o[0] + '" class="' + (st.plat === o[0] ? "on" : "") + '">' + esc(o[1]) + "</button>"; }).join("") + "</div>" +
          '<div class="seg" data-dseg="range">' + [[7, t("last7")], [30, t("last30")], [60, t("last60")]].map(function (o) { return '<button data-v="' + o[0] + '" class="' + (st.range === o[0] ? "on" : "") + '">' + esc(o[1]) + "</button>"; }).join("") + "</div>" }) +
        '<div class="kpis">' +
        kpi("products", t("kpi_products"), U.num(prods.length), '<span class="badge b-good">' + U.num(active) + " " + esc(t("active")) + '</span><span class="badge b-neutral">' + U.num(prods.length - active) + " " + esc(t("inactive")) + "</span>", false, "#/products") +
        kpi("orders", t("kpi_orders"), U.num(orders.length), delta(orders.length, prevOrders.length) + "<span>" + esc(t("vs_prev")) + "</span>", false, "#/orders") +
        kpi("euro", t("kpi_revenue"), moneyShort(rev), delta(rev, prevRev) + U.simTag(), true, "#/analytics") +
        kpi("promotions", t("kpi_promos"), U.num(promos), "<span>" + esc(t("kpi_profiles")) + ": <b class='num' style='color:var(--text)'>" + U.num(profiles) + "</b></span>", false, "#/promotions") +
        "</div>" +
        '<div class="cols-12" style="margin-top:16px">' +
        '<div class="card span-8"><div class="card-head"><div><h2 class="sec">' + esc(t("revenue_chart")) + '</h2><div class="sub">' + esc(t(st.range === 7 ? "last7" : st.range === 30 ? "last30" : "last60")) + " · " + esc(st.plat === "all" ? t("both") : t(st.plat)) + "</div></div>" + U.simTag() + '</div><div class="card-body"><div id="revChart"></div></div></div>' +
        '<div class="card span-4"><div class="card-head"><h2 class="sec">' + esc(t("platform_overview")) + '</h2><span class="badge b-good"><span class="dot"></span>' + esc(t("implemented")) + '</span></div><div class="card-body stack">' +
        platCard("w", "website", t("website_status"), w) + platCard("a", "app", t("app_status"), a) +
        '<div class="row wrap"><a class="btn btn-sm" href="#/website">' + icon("website", 14) + esc(t("nav_website")) + '</a><a class="btn btn-sm" href="#/app">' + icon("app", 14) + esc(t("nav_app")) + "</a></div>" +
        (lowStock.length ? '<div class="notice warn">' + icon("alert", 16) + "<span><b>" + esc(t("low_stock")) + ":</b> " + lowStock.slice(0, 4).map(function (p) { return esc(L.productName(p)); }).join(", ") + (lowStock.length > 4 ? " +" + (lowStock.length - 4) : "") + "</span></div>" : "") +
        "</div></div>" +
        '<div class="card span-7"><div class="card-head"><div><h2 class="sec">' + esc(t("orders_chart")) + '</h2><div class="sub">' + esc(t("orders_n", { n: U.num(orders.length) })) + '</div></div><div class="legend">' + (st.plat !== "app" ? '<span><i style="background:' + C.w + '"></i>' + esc(t("website")) + "</span>" : "") + (st.plat !== "website" ? '<span><i style="background:' + C.a + '"></i>' + esc(t("app")) + "</span>" : "") + "</div></div>" + '<div class="card-body"><div id="ordChart"></div></div></div>' +
        '<div class="card span-5"><div class="card-head"><h2 class="sec">' + esc(t("popular_products")) + "</h2>" + U.simTag() + '</div><div class="list" id="popList"></div></div>' +
        '<div class="card span-7"><div class="card-head"><h2 class="sec">' + esc(t("latest_orders")) + '</h2><a class="btn btn-sm btn-ghost" href="#/orders">' + esc(t("view_all")) + icon("chev", 14) + '</a></div><div class="list" id="latestList"></div></div>' +
        '<div class="card span-5"><div class="card-head"><h2 class="sec">' + esc(t("recent_changes")) + "</h2>" + U.realTag() + '</div><div class="list" id="changeList"></div></div>' +
        "</div>" +
        '<div class="notice demo" style="margin-top:16px">' + icon("info", 16) + "<span>" + esc(t("demo_data_notice")) + "</span></div>";

      U.$$("[data-dseg] button", root).forEach(function (b) {
        b.addEventListener("click", function () { var k = b.parentElement.dataset.dseg; st[k] = k === "range" ? +b.dataset.v : b.dataset.v; Z.views.dashboard.render(root); });
      });
      U.lineChart(U.$("#revChart", root), { labels: days.map(shortDay), tipLabels: days.map(longDay), area: true, height: 250, label: t("revenue_chart"),
        series: [{ name: t("revenue_label"), color: C.w, values: perDay(days, orders.filter(function (o) { return o.status !== "cancelled"; }), function (o) { return o.total; }) }], fmtY: moneyShort });
      var series = [];
      if (st.plat !== "app") series.push({ name: t("website"), color: C.w, values: perDay(days, orders.filter(function (o) { return o.platform === "website"; }), function () { return 1; }) });
      if (st.plat !== "website") series.push({ name: t("app"), color: C.a, values: perDay(days, orders.filter(function (o) { return o.platform === "app"; }), function () { return 1; }) });
      U.barChart(U.$("#ordChart", root), { labels: days.map(shortDay), tipLabels: days.map(longDay), series: series, height: 230, label: t("orders_chart") });
      var cnt = {};
      orders.forEach(function (o) { if (o.status === "cancelled") return; o.items.forEach(function (it) { cnt[it.productId] = (cnt[it.productId] || 0) + it.qty; }); });
      var top = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; }).slice(0, 6), maxC = cnt[top[0]] || 1;
      U.$("#popList", root).innerHTML = top.length ? top.map(function (id, i) {
        var p = L.product(id);
        return '<a class="li" href="#/products/' + esc(id) + '"><span class="rank">' + (i + 1) + "</span>" + U.thumb(p) + '<div class="grow"><b>' + esc(L.productName(id)) + '</b><div class="bar-mini"><i style="width:' + (cnt[id] / maxC * 100) + '%"></i></div></div><span class="num muted" style="font-size:12.5px">' + esc(t("units_sold", { n: cnt[id] })) + "</span></a>";
      }).join("") : U.empty(t("no_results"), t("demo_data_notice"), "", "chart");
      var latest = store.list("orders").filter(function (o) { return st.plat === "all" || o.platform === st.plat; }).slice(0, 6);
      U.$("#latestList", root).innerHTML = latest.map(function (o) {
        return '<a class="li" href="#/orders/' + esc(o.id) + '"><span class="avatar" style="width:34px;height:34px;font-size:11px;background:' + (o.platform === "app" ? "linear-gradient(135deg,#0d9488,#115e59)" : "") + '">' + esc(L.customerName(o.customerId).split(" ").map(function (x) { return x[0]; }).join("")) + '</span><div class="grow"><b>' + esc(o.number) + " · " + esc(L.customerName(o.customerId)) + "</b><small>" + esc(U.fmtDateTime(o.createdAt)) + " · " + esc(t("del_" + o.delivery)) + "</small></div>" + U.orderBadge(o.status) + '<b class="num" style="min-width:70px;text-align:right">' + esc(U.money(o.total)) + "</b></a>";
      }).join("");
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
    return '<div class="plat-card"><span class="pc-ic ' + cls + '">' + icon(plat, 20) + '</span><div class="grow"><b>' + esc(label) + ' <span class="dot live" style="margin-left:6px;vertical-align:middle"></span></b><small>' + esc(t("st_live_items", { p: c.p, b: c.b, e: c.e })) + "</small><small>" + esc(t("st_connected")) + '</small></div><a class="btn btn-icon btn-sm btn-ghost" href="../' + (plat === "website" ? "zapfzone" : "zapfzone-app") + '/" target="_blank" rel="noopener" aria-label="' + esc(t(plat === "website" ? "open_website" : "open_app")) + '">' + icon("ext", 15) + "</a></div>";
  }

  /* ===================== ANALYTICS ===================== */
  var anState = { plat: "all", range: 30, tables: {} };
  Z.views.analytics = {
    render: function (root) {
      var st = anState, d = store.doc;
      var days = dayKeys(st.range), orders = ordersIn(days, st.plat), valid = orders.filter(function (o) { return o.status !== "cancelled"; });
      root.innerHTML = Z.pageHead({ icon: "analytics", eyebrow: t("nav_analytics"), title: t("nav_analytics"), sub: t("an_sub"),
        actions: '<div class="seg" data-aseg="plat">' + [["all", t("all")], ["website", t("website")], ["app", t("app")]].map(function (o) { return '<button data-v="' + o[0] + '" class="' + (st.plat === o[0] ? "on" : "") + '">' + esc(o[1]) + "</button>"; }).join("") + "</div>" +
          '<div class="seg" data-aseg="range">' + [[7, t("last7")], [30, t("last30")], [60, t("last60")]].map(function (o) { return '<button data-v="' + o[0] + '" class="' + (st.range === o[0] ? "on" : "") + '">' + esc(o[1]) + "</button>"; }).join("") + "</div>" }) +
        '<div class="notice warn" style="margin-bottom:16px">' + icon("alert", 16) + "<span>" + esc(t("demo_data_notice")) + "</span></div>" +
        '<div class="kpis">' +
        kpi("orders", t("orders_label"), U.num(orders.length), U.simTag(), false, "#/orders") +
        kpi("euro", t("revenue_label"), moneyShort(revenue(orders)), U.simTag(), true, "#/orders") +
        kpi("tag", t("avg_order"), valid.length ? U.money(Math.round(revenue(orders) / valid.length)) : "–", U.simTag(), false, "#/orders") +
        kpi("activity", t("an_real_label"), U.num(S.readLog().length), U.realTag(), false, "#/activity") +
        "</div>" +
        '<div class="cols-12" style="margin-top:16px">' +
        card("span-8", "an_orders_day", "c_orders", true) + card("span-4", "an_platform", "c_platform", true) +
        card("span-6", "an_popularity", "c_pop", true) + card("span-6", "an_categories", "c_cat", true) +
        card("span-6", "an_promo", "c_promo", true) + card("span-6", "an_app_activity", "c_appact", true) +
        card("span-6", "an_games", "c_games", true) + card("span-6", "an_zclub", "c_zclub", true) +
        card("span-12", "an_admin_actions", "c_admin", false) +
        "</div>";
      U.$$("[data-aseg] button", root).forEach(function (b) { b.addEventListener("click", function () { var k = b.parentElement.dataset.aseg; st[k] = k === "range" ? +b.dataset.v : b.dataset.v; Z.views.analytics.render(root); }); });
      U.$$("[data-tt]", root).forEach(function (b) { b.addEventListener("click", function () { st.tables[b.dataset.tt] = !st.tables[b.dataset.tt]; Z.views.analytics.render(root); }); });

      var tb = function (k) { return !!st.tables[k]; };
      /* orders per day */
      var ow = perDay(days, orders.filter(function (o) { return o.platform === "website"; }), function () { return 1; });
      var oa = perDay(days, orders.filter(function (o) { return o.platform === "app"; }), function () { return 1; });
      var ser = [];
      if (st.plat !== "app") ser.push({ name: t("website"), color: C.w, values: ow });
      if (st.plat !== "website") ser.push({ name: t("app"), color: C.a, values: oa });
      var el = U.$("#c_orders", root);
      if (tb("c_orders")) el.innerHTML = U.dataTable([t("date")].concat(ser.map(function (s) { return s.name; })), days.map(function (dk, i) { return [longDay(dk)].concat(ser.map(function (s) { return s.values[i]; })); }));
      else { U.barChart(el, { labels: days.map(shortDay), tipLabels: days.map(longDay), series: ser, height: 240 }); el.insertAdjacentHTML("afterbegin", '<div class="legend" style="margin-bottom:10px">' + ser.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + "</span>"; }).join("") + "</div>"); }

      /* platform comparison */
      var all = ordersIn(days, "all"), wv = revenue(all.filter(function (o) { return o.platform === "website"; })), av = revenue(all.filter(function (o) { return o.platform === "app"; }));
      el = U.$("#c_platform", root);
      var platItems = [{ label: t("website"), value: wv, color: C.w }, { label: t("app"), value: av, color: C.a }];
      el.innerHTML = tb("c_platform") ? U.dataTable([t("platform"), t("revenue_label")], platItems.map(function (i) { return [i.label, U.money(i.value)]; })) : U.donut(platItems, { center: Math.round(av / Math.max(1, wv + av) * 100) + " %", centerSub: t("app"), fmt: function (v) { return moneyShort(v); }, label: t("an_platform") });

      /* popularity */
      var cnt = {};
      valid.forEach(function (o) { o.items.forEach(function (it) { cnt[it.productId] = (cnt[it.productId] || 0) + it.qty; }); });
      var top = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; }).slice(0, 8).map(function (id) { return { label: L.productName(id), value: cnt[id] }; });
      el = U.$("#c_pop", root);
      el.innerHTML = tb("c_pop") ? U.dataTable([t("nav_products"), t("ord_qty")], top.map(function (i) { return [i.label, i.value]; })) : U.hbars(top);

      /* categories */
      var cc = {};
      valid.forEach(function (o) { o.items.forEach(function (it) { var p = L.product(it.productId); var k = p ? p.categoryId : "x"; cc[k] = (cc[k] || 0) + it.qty * it.unitPrice; }); });
      var cats = Object.keys(cc).sort(function (x, y) { return cc[y] - cc[x]; }).slice(0, 5);
      var palette = [C.w, C.a, C.s3, C.s4, C.s5];
      var catItems = cats.map(function (k, i) { return { label: L.catName(k), value: cc[k], color: palette[i] }; });
      el = U.$("#c_cat", root);
      el.innerHTML = tb("c_cat") ? U.dataTable([t("category"), t("revenue_label")], catItems.map(function (i) { return [i.label, U.money(i.value)]; })) : U.donut(catItems, { center: String(cats.length), centerSub: t("nav_categories"), fmt: function (v) { return moneyShort(v); } });

      /* promotions: simulated uses derived deterministically from id */
      var promos = d.promotions;
      var pItems = promos.map(function (p) { var h = 0; for (var i = 0; i < p.id.length; i++) h = (h * 31 + p.id.charCodeAt(i)) % 997; return { label: U.tx(p.title) || p.id, value: p.status === "active" ? 12 + h % 80 : h % 9 }; }).sort(function (a, b) { return b.value - a.value; }).slice(0, 6);
      el = U.$("#c_promo", root);
      el.innerHTML = pItems.length ? (tb("c_promo") ? U.dataTable([t("nav_promotions"), t("uses")], pItems.map(function (i) { return [i.label, i.value]; })) : U.hbars(pItems, { fmt: function (v) { return t("uses") + ": " + v; } })) : U.empty(t("no_results"), t("empty_text"), "", "promotions");

      /* app activity: sessions from demo customers */
      var appCus = d.customers.filter(function (c) { return c.platform === "app"; });
      var buckets = [["1–10", 0, 10], ["11–25", 11, 25], ["26–40", 26, 40], ["41+", 41, 1e9]].map(function (b) { return { label: b[0] + " " + t("sessions"), value: appCus.filter(function (c) { return c.activity.sessions >= b[1] && c.activity.sessions <= b[2]; }).length, color: C.a }; });
      el = U.$("#c_appact", root);
      el.innerHTML = tb("c_appact") ? U.dataTable([t("sessions"), t("players")], buckets.map(function (b) { return [b.label, b.value]; })) : U.hbars(buckets);

      /* games participation (simulated from demo profiles) */
      var g = d.games.enabled || {}, tot = d.customers.reduce(function (s, c) { return s + c.activity.gamesPlayed; }, 0);
      var gItems = [["wheel", .34], ["reaction", .27], ["quiz", .2], ["dailyChallenge", .12], ["missions", .07]].map(function (x, i) { return { label: t("act_" + x[0]) + (g[x[0]] === false ? " (" + t("disabled") + ")" : ""), value: Math.round(tot * x[1]), color: palette[i] }; });
      el = U.$("#c_games", root);
      el.innerHTML = tb("c_games") ? U.dataTable([t("nav_games"), t("players")], gItems.map(function (i) { return [i.label, i.value]; })) : U.donut(gItems, { center: U.num(tot), centerSub: t("games_played") });

      /* z-club */
      var lv = d.zclub.levels || [];
      var zItems = lv.map(function (l) { return { label: l.name, value: d.customers.filter(function (c) { return c.zclub.levelId === l.id; }).length }; });
      el = U.$("#c_zclub", root);
      el.innerHTML = tb("c_zclub") ? U.dataTable([t("level"), t("members_per_level")], zItems.map(function (i) { return [i.label, i.value]; })) : U.hbars(zItems);

      /* admin actions — REAL demo interactions from the log */
      var lc = {};
      S.readLog().forEach(function (l) { lc[l.action] = (lc[l.action] || 0) + 1; });
      var aItems = Object.keys(lc).sort(function (x, y) { return lc[y] - lc[x]; }).slice(0, 10).map(function (k) { return { label: L.logLabel(k), value: lc[k] }; });
      U.$("#c_admin", root).innerHTML = aItems.length ? U.hbars(aItems) : U.empty(t("notif_empty"), t("act_sub"), "", "activity");
    }
  };
  function card(span, titleKey, id, sim) {
    return '<div class="card ' + span + '"><div class="card-head"><h2 class="sec">' + esc(t(titleKey)) + '</h2><div class="row">' + (sim ? U.simTag() : U.realTag()) + (sim ? '<button class="btn btn-xs" data-tt="' + id + '" aria-pressed="' + !!anState.tables[id] + '">' + icon(anState.tables[id] ? "chart" : "table", 13) + esc(anState.tables[id] ? t("chart_view") : t("table_view")) + "</button>" : "") + '</div></div><div class="card-body"><div id="' + id + '"></div></div></div>';
  }

  /* ===================== ACTIVITY LOG ===================== */
  var actState = { q: "", sort: null, dir: 1, page: 0, filters: {} };
  Z.views.activity = {
    render: function (root) {
      var log = S.readLog();
      var actions = Object.keys(log.reduce(function (m, l) { m[l.action] = 1; return m; }, {}));
      root.innerHTML = Z.pageHead({ icon: "activity", eyebrow: t("grp_system"), title: t("nav_activity"), sub: t("act_sub"), actions: U.realTag() }) + '<div id="actT"></div>';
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
