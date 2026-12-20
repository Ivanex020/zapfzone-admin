/* Orders, Promotions, Customers */
(function () {
  "use strict";
  var S = window.ZZShared, I = window.ZZI18N, U = window.ZZUI, Z = window.ZZ, t = I.t, esc = U.esc, icon = U.icon;
  var store = Z.store, L = Z.L;
  var STATUSES = ["new", "processing", "prepared", "ready_for_pickup", "shipped", "completed", "cancelled"];

  /* ===================== ORDERS ===================== */
  var ordState = { q: "", sort: "date", dir: -1, page: 0, filters: {} };
  Z.views.orders = {
    render: function (root, params) {
      var counts = {};
      store.list("orders").forEach(function (o) { counts[o.status] = (counts[o.status] || 0) + 1; });
      root.innerHTML = Z.pageHead({ icon: "orders", eyebrow: t("grp_sales"), title: t("nav_orders"), sub: t("ord_sub"), actions: U.simTag() }) +
        '<div class="notice demo" style="margin-bottom:16px">' + icon("info", 16) + "<span>" + esc(t("ord_notice")) + "</span></div>" +
        '<div class="tabs" role="tablist">' + ["", "new", "processing", "ready_for_pickup", "completed", "cancelled"].map(function (s) {
          var n = s ? (counts[s] || 0) : store.list("orders").length;
          return '<button data-ost="' + s + '" class="' + ((ordState.filters.status || "") === s ? "on" : "") + '">' + esc(s ? t("st_" + s) : t("all")) + '<span class="cnt">' + n + "</span></button>";
        }).join("") + '</div><div id="ot"></div>';
      var tbl = Z.table(U.$("#ot", root), {
        state: ordState,
        rows: function () { return store.list("orders"); },
        searchText: function (o) { return o.number + " " + L.customerName(o.customerId) + " " + o.items.map(function (i) { return i.name; }).join(" "); },
        searchPlaceholder: t("ord_number") + ", " + t("ord_customer") + " …",
        filtersHTML:
          '<select class="select rt-filter" data-f="status" aria-label="' + esc(t("status")) + '"><option value="">' + esc(t("status")) + ": " + esc(t("all")) + "</option>" + STATUSES.map(function (s) { return '<option value="' + s + '">' + esc(t("st_" + s)) + "</option>"; }).join("") + "</select>" +
          '<select class="select rt-filter" data-f="plat" aria-label="' + esc(t("platform")) + '"><option value="">' + esc(t("platform")) + ": " + esc(t("all")) + '</option><option value="website">' + esc(t("website")) + '</option><option value="app">' + esc(t("app")) + "</option></select>" +
          '<input class="input rt-filter" type="date" data-f="from" aria-label="' + esc(t("date_from")) + '" title="' + esc(t("date_from")) + '"><input class="input rt-filter" type="date" data-f="to" aria-label="' + esc(t("date_to")) + '" title="' + esc(t("date_to")) + '">',
        filter: function (o, f) {
          if (f.status && o.status !== f.status) return false;
          if (f.plat && o.platform !== f.plat) return false;
          var d = o.createdAt.slice(0, 10);
          if (f.from && d < f.from) return false;
          if (f.to && d > f.to) return false;
          return true;
        },
        onClear: function () { U.$$("[data-ost]", root).forEach(function (b) { b.classList.toggle("on", !b.dataset.ost); }); },
        onRow: function (id) { Z.go("orders/" + id); },
        emptyIcon: "orders",
        columns: [
          { key: "num", label: t("ord_number"), main: true, sortVal: function (o) { return o.number; }, render: function (o) { return "<b class='num'>" + esc(o.number) + '</b> <span class="badge b-neutral" style="height:18px;font-size:10px">' + esc(t("simulated")) + '</span><div class="faint" style="font-size:12px">' + esc(t("orders_n", { n: o.items.length }).replace(/\d+\s*/, o.items.reduce(function (s, i) { return s + i.qty; }, 0) + " × ")) + "</div>"; } },
          { key: "date", label: t("date"), sortVal: function (o) { return o.createdAt; }, render: function (o) { return '<span class="nowrap">' + esc(U.fmtDateTime(o.createdAt)) + "</span>"; } },
          { key: "cus", label: t("ord_customer"), sortVal: function (o) { return L.customerName(o.customerId); }, render: function (o) { return esc(L.customerName(o.customerId)); } },
          { key: "del", label: t("ord_delivery"), render: function (o) { return '<span class="muted">' + esc(t("del_" + o.delivery)) + "</span>"; } },
          { key: "src", label: t("ord_source"), render: function (o) { return U.platBadge(o.platform); } },
          { key: "status", label: t("status"), sortVal: function (o) { return STATUSES.indexOf(o.status); }, render: function (o) { return U.orderBadge(o.status); } },
          { key: "total", label: t("ord_total"), cls: "r", sortVal: function (o) { return o.total; }, render: function (o) { return '<b class="num">' + esc(U.money(o.total)) + "</b>"; } }
        ]
      });
      U.$$("[data-ost]", root).forEach(function (b) {
        b.addEventListener("click", function () {
          ordState.filters.status = b.dataset.ost; ordState.page = 0;
          U.$$("[data-ost]", root).forEach(function (x) { x.classList.toggle("on", x === b); });
          var sel = U.$('.rt-filter[data-f="status"]', root); if (sel) sel.value = b.dataset.ost;
          tbl.redraw();
        });
      });
      if (params[0]) orderDetail(params[0], tbl);
    }
  };
  function orderDetail(id, tbl) {
    var o = store.byId("orders", id);
    if (!o) { Z.go("orders"); return; }
    var c = L.customer(o.customerId);
    Z.setCrumbs([{ label: t("nav_orders"), href: "#/orders" }, { label: o.number }]);
    var dr = U.drawer({ title: t("ord_number") + " " + o.number, headExtra: U.orderBadge(o.status) + " " + U.platBadge(o.platform), saveLabel: t("ord_change_status"),
      footLeft: '<span class="sim-tag">' + esc(t("simulated")) + "</span>",
      onClose: function () { if (/^#\/orders\/./.test(location.hash)) history.replaceState(null, "", "#/orders"); Z.setCrumbs([{ label: t("nav_orders") }]); },
      onSave: function () {
        var ns = U.$("#ordSt", dr.el).value;
        if (ns === o.status) { dr.dirty = false; dr.close(); return; }
        if (store.commit(function (d) {
          var x = d.orders.find(function (q) { return q.id === id; });
          x.status = ns; x.updatedAt = new Date().toISOString(); x.history = (x.history || []).concat([{ at: x.updatedAt, status: ns, by: Z.adminName() }]);
        }, "order.status", { id: id, name: o.number, status: ns })) { U.toast(t("ord_status_changed", { s: t("st_" + ns) })); dr.dirty = false; dr.close(); tbl.redraw(); }
      }
    });
    dr.main.innerHTML = '<div class="notice demo">' + icon("info", 16) + "<span>" + esc(t("ord_notice")) + "</span></div>" +
      '<div class="fsec"><h4>' + esc(t("ord_items")) + '</h4><div class="table-wrap"><table class="t"><thead><tr><th>' + esc(t("name")) + '</th><th class="r">' + esc(t("ord_qty")) + '</th><th class="r">' + esc(t("f_price").replace(/\s*\(€\)/, "")) + '</th><th class="r">' + esc(t("total")) + "</th></tr></thead><tbody>" +
      o.items.map(function (it) { var p = L.product(it.productId); return '<tr><td><div class="cell-prod" style="min-width:0">' + U.thumb(p) + "<div><b>" + esc(p ? L.productName(p) : it.name) + '</b><small class="mono">' + esc(it.productId) + '</small></div></div></td><td class="r num">' + it.qty + '</td><td class="r num">' + esc(U.money(it.unitPrice)) + '</td><td class="r num"><b>' + esc(U.money(it.unitPrice * it.qty)) + "</b></td></tr>"; }).join("") +
      '</tbody></table></div><dl class="kv" style="margin-top:6px"><dt>' + esc(t("subtotal")) + "</dt><dd class='num'>" + esc(U.money(o.subtotal)) + "</dd><dt>" + esc(t("delivery_fee")) + "</dt><dd class='num'>" + esc(U.money(o.deliveryFee)) + "</dd><dt><b>" + esc(t("ord_total")) + "</b></dt><dd class='num'><b style='font:600 18px var(--f-display)'>" + esc(U.money(o.total)) + "</b></dd></dl></div>" +
      '<div class="fsec"><h4>' + esc(t("ord_history")) + '</h4><div class="timeline">' + (o.history || []).slice().reverse().map(function (h) { return '<div class="tl-item"><b>' + esc(t("st_" + h.status)) + "</b><small>" + esc(U.fmtDateTime(h.at)) + " · " + esc(h.by || "") + "</small></div>"; }).join("") + "</div></div>";
    dr.side.innerHTML = '<div class="fsec"><h4>' + esc(t("ord_change_status")) + "</h4>" + U.field({ id: "ordSt", name: "_status", label: t("status"), type: "select", value: o.status, options: STATUSES.map(function (s) { return [s, t("st_" + s)]; }) }) + "</div>" +
      '<div class="fsec"><h4>' + esc(t("details")) + '</h4><dl class="kv"><dt>' + esc(t("date")) + "</dt><dd>" + esc(U.fmtDateTime(o.createdAt)) + "</dd><dt>" + esc(t("ord_delivery")) + "</dt><dd>" + esc(t("del_" + o.delivery)) + "</dd><dt>" + esc(t("ord_source")) + "</dt><dd>" + esc(t(o.platform)) + "</dd></dl></div>" +
      (c ? '<div class="fsec"><h4>' + esc(t("customer_info")) + '</h4><div class="row"><span class="avatar">' + esc(c.name.split(" ").map(function (x) { return x[0]; }).join("")) + '</span><div class="grow"><b>' + esc(c.name) + '</b><div class="faint" style="font-size:12px;overflow-wrap:anywhere">' + esc(c.email) + '</div></div></div><span class="badge b-purple" style="align-self:flex-start">' + esc(t("cus_badge")) + '</span><a class="btn btn-sm" href="#/customers/' + esc(c.id) + '">' + icon("user", 14) + esc(t("open_customer")) + "</a></div>" : "");
  }

  /* ===================== PROMOTIONS ===================== */
  var prState = { q: "", sort: "start", dir: -1, page: 0, filters: {} };
  function promoState(p) {
    var day = S.berlinDay();
    if (p.status !== "active") return ["b-neutral", t("inactive")];
    if (p.startsAt && day < p.startsAt) return ["b-info", t("promo_scheduled")];
    if (p.endsAt && day > p.endsAt) return ["b-neutral", t("promo_ended")];
    return ["b-good", t("promo_running")];
  }
  function affected(p) {
    return store.list("products").filter(function (x) { return (p.productIds || []).indexOf(x.id) >= 0 || (p.categoryIds || []).indexOf(x.categoryId) >= 0; }).length;
  }
  Z.views.promotions = {
    render: function (root, params) {
      root.innerHTML = Z.pageHead({ icon: "promotions", eyebrow: t("grp_sales"), title: t("nav_promotions"), sub: t("promo_sub"), actions: '<a class="btn btn-primary" href="#/promotions/new">' + icon("plus", 16) + esc(t("promo_new")) + "</a>" }) + '<div id="prt"></div>';
      var tbl = Z.table(U.$("#prt", root), {
        state: prState,
        rows: function () { return store.list("promotions"); },
        searchText: function (p) { return U.tx(p.title) + " " + (p.code || ""); },
        filtersHTML: '<select class="select rt-filter" data-f="type" aria-label="' + esc(t("type")) + '"><option value="">' + esc(t("type")) + ": " + esc(t("all")) + "</option>" + ["discount", "special", "featured", "bundle", "limited"].map(function (x) { return '<option value="' + x + '">' + esc(t("pt_" + x)) + "</option>"; }).join("") + "</select>" +
          '<select class="select rt-filter" data-f="vis" aria-label="' + esc(t("platform")) + '"><option value="">' + esc(t("platform")) + ": " + esc(t("all")) + '</option><option value="website">' + esc(t("website_only")) + '</option><option value="app">' + esc(t("app_only")) + '</option><option value="both">' + esc(t("both")) + "</option></select>",
        filter: function (p, f) { return (!f.type || p.type === f.type) && (!f.vis || p.visibility === f.vis); },
        rowClass: function (p) { return p.status !== "active" ? "inactive" : ""; },
        onRow: function (id) { Z.go("promotions/" + id); },
        emptyAction: '<a class="btn btn-primary btn-sm" href="#/promotions/new">' + icon("plus", 14) + esc(t("promo_new")) + "</a>", emptyIcon: "promotions",
        columns: [
          { key: "title", label: t("title"), main: true, sortVal: function (p) { return U.tx(p.title); }, render: function (p) { return "<b>" + esc(U.tx(p.title) || t("untitled")) + "</b>" + (p.code ? ' <span class="badge b-purple mono" style="height:20px">' + esc(p.code) + "</span>" : "") + '<div class="faint" style="font-size:12px">' + esc(t("pt_" + p.type)) + " · " + esc(t("promo_affects", { n: affected(p) })) + "</div>"; } },
          { key: "value", label: t("f_value"), cls: "r", sortVal: function (p) { return p.value || 0; }, render: function (p) { return p.value ? '<b class="num">' + esc(p.discountType === "fixed" ? "−" + U.money(Math.round(p.value)) : "−" + p.value + " %") + "</b>" : '<span class="faint">–</span>'; } },
          { key: "start", label: t("f_start") + " – " + t("f_end"), sortVal: function (p) { return p.startsAt || ""; }, render: function (p) { return '<span class="nowrap muted">' + esc(p.startsAt ? U.fmtDate(p.startsAt) : "∞") + " – " + esc(p.endsAt ? U.fmtDate(p.endsAt) : "∞") + "</span>"; } },
          { key: "vis", label: t("visibility"), render: function (p) { return U.platBadge(p.visibility); } },
          { key: "state", label: t("status"), render: function (p) { var s = promoState(p); return '<span class="badge ' + s[0] + '"><span class="dot"></span>' + esc(s[1]) + "</span>"; } },
          { key: "a", label: "", cls: "act", render: function (p) { return '<button class="btn btn-ghost btn-icon btn-sm" data-ptog="' + esc(p.id) + '" aria-label="' + esc(p.status === "active" ? t("deactivate") : t("activate")) + '" title="' + esc(p.status === "active" ? t("deactivate") : t("activate")) + '">' + icon("power", 15) + '</button><button class="btn btn-ghost btn-icon btn-sm" data-pdel="' + esc(p.id) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 15) + "</button>"; } }
        ]
      });
      root.addEventListener("click", function (e) {
        var tg = e.target.closest("[data-ptog]");
        if (tg) { var p = store.byId("promotions", tg.dataset.ptog), ns = p.status === "active" ? "inactive" : "active"; if (store.commit(function (d) { var x = d.promotions.find(function (q) { return q.id === p.id; }); x.status = ns; Z.stamp(x); }, "promotion.updated", { id: p.id, name: U.tx(p.title), status: ns })) { U.toast(t("saved")); tbl.redraw(); } }
        var dl = e.target.closest("[data-pdel]");
        if (dl) { var pp = store.byId("promotions", dl.dataset.pdel); U.confirm({ title: t("confirm_delete_title"), text: t("confirm_delete_text", { name: U.tx(pp.title) }), ok: t("delete") }).then(function (y) { if (y && store.commit(function (d) { d.promotions = d.promotions.filter(function (q) { return q.id !== pp.id; }); }, "promotion.deleted", { id: pp.id, name: U.tx(pp.title) })) { U.toast(t("deleted")); tbl.redraw(); } }); }
      });
      if (params[0]) promoEditor(params[0] === "new" ? null : params[0], tbl);
    }
  };
  function promoEditor(id, tbl) {
    var orig = id ? store.byId("promotions", id) : null, isNew = !orig;
    if (id && !orig) { Z.go("promotions"); return; }
    var today = S.berlinDay();
    var p = orig ? S.clone(orig) : { id: S.uid("prm"), type: "discount", discountType: "percent", value: 10, code: "", title: {}, description: {}, startsAt: today, endsAt: window.ZZSeed.addDays(today, 14), productIds: [], categoryIds: [], visibility: "both", showAsBanner: true, status: "active", color: "#A855F7" };
    Z.setCrumbs([{ label: t("nav_promotions"), href: "#/promotions" }, { label: isNew ? t("promo_new") : U.tx(p.title) }]);
    var prods = store.list("products"), cats = store.list("categories");
    var dr = U.drawer({ title: isNew ? t("promo_new") : U.tx(p.title), onSave: save, onInput: drawPv,
      onClose: function () { if (/^#\/promotions\/./.test(location.hash)) history.replaceState(null, "", "#/promotions"); Z.setCrumbs([{ label: t("nav_promotions") }]); } });
    dr.main.innerHTML = '<div class="fsec"><h4><span class="n">1</span>' + esc(t("sec_basic")) + "</h4>" + U.i18nFields("title", t("title"), p.title, { required: true, maxlength: 70 }) + U.i18nFields("description", t("description"), p.description, { multiline: true, rows: 2, maxlength: 240 }) +
      '<div class="field"><label>' + esc(t("type")) + "</label>" + U.seg("type", p.type, [["discount", t("pt_discount")], ["special", t("pt_special")], ["featured", t("pt_featured")], ["bundle", t("pt_bundle")], ["limited", t("pt_limited")]]) + "</div></div>" +
      '<div class="fsec"><h4><span class="n">2</span>' + esc(t("sec_pricing")) + '</h4><div class="grid-3">' + U.field({ name: "discountType", label: t("f_discount_type"), type: "select", value: p.discountType, options: [["percent", t("dt_percent")], ["fixed", t("dt_fixed")]] }) +
      U.field({ name: "value", label: t("f_value"), type: "number", min: 0, step: "0.01", value: p.discountType === "fixed" ? (p.value || 0) / 100 : p.value, error: t("err_invalid") }) + U.field({ name: "code", label: t("f_code"), value: p.code, maxlength: 20, optional: true, placeholder: "ZONE15" }) + "</div>" +
      '<div class="grid-2">' + U.field({ name: "startsAt", label: t("f_start"), type: "date", value: p.startsAt || "" }) + U.field({ name: "endsAt", label: t("f_end"), type: "date", value: p.endsAt || "", error: t("err_invalid") }) + "</div></div>" +
      '<div class="fsec"><h4><span class="n">3</span>' + esc(t("f_products")) + " & " + esc(t("f_categories")) + ' <span class="faint" id="affN" style="font-weight:400"></span></h4>' +
      '<div class="lbl-t">' + esc(t("f_categories")) + '</div><div class="chips-pick">' + cats.map(function (c) { var on = p.categoryIds.indexOf(c.id) >= 0; return '<label class="chip-check' + (on ? " on" : "") + '"><input type="checkbox" name="categoryIds" data-multi="1" value="' + esc(c.id) + '"' + (on ? " checked" : "") + ">" + esc(U.tx(c.name)) + "</label>"; }).join("") + "</div>" +
      '<div class="lbl-t">' + esc(t("f_products")) + '</div><input class="input" id="ppQ" placeholder="' + esc(t("search")) + '"><div class="chips-pick" id="ppList" style="max-height:220px;overflow:auto">' + prods.map(function (x) { var on = p.productIds.indexOf(x.id) >= 0; return '<label class="chip-check' + (on ? " on" : "") + '" data-nm="' + esc(L.productName(x).toLowerCase()) + '"><input type="checkbox" name="productIds" data-multi="1" value="' + esc(x.id) + '"' + (on ? " checked" : "") + ">" + esc(L.productName(x)) + "</label>"; }).join("") + "</div></div>";
    dr.side.innerHTML = '<div class="fsec"><h4>' + esc(t("sec_publishing")) + '</h4><div class="field"><label>' + esc(t("visibility")) + "</label>" + U.visSeg("visibility", p.visibility) + "</div>" +
      U.field({ name: "status", label: t("status"), type: "select", value: p.status, options: [["active", t("active")], ["inactive", t("inactive")]] }) + U.sw("showAsBanner", t("f_show_banner"), p.showAsBanner !== false) + "</div>" +
      '<div class="lbl-t">' + esc(t("live_preview")) + ' <span class="faint" style="font-weight:400">' + esc(t("promo_preview_note")) + '</span></div><div id="ppv" class="stack"></div>';
    U.bindSegs(dr.el); U.bindLangTabs(dr.el);
    U.$("#ppQ", dr.el).addEventListener("input", function (e) { var q = e.target.value.toLowerCase(); U.$$("#ppList label", dr.el).forEach(function (l) { l.hidden = q && l.dataset.nm.indexOf(q) < 0; }); });
    dr.el.addEventListener("change", function (e) { var c = e.target.closest(".chip-check input"); if (c) c.parentElement.classList.toggle("on", c.checked); });
    function collect() {
      var f = U.readForm(dr.el), out = S.clone(p);
      out.title = U.cleanI18n(f.title); out.description = U.cleanI18n(f.description); out.type = f.type; out.discountType = f.discountType;
      out.value = f.value == null ? 0 : (f.discountType === "fixed" ? Math.round(f.value * 100) : Math.min(90, Math.max(0, f.value)));
      out.code = String(f.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      out.startsAt = f.startsAt || null; out.endsAt = f.endsAt || null; out.productIds = f.productIds || []; out.categoryIds = f.categoryIds || [];
      out.visibility = f.visibility; out.status = f.status; out.showAsBanner = !!f.showAsBanner;
      return out;
    }
    function drawPv() {
      var cur = collect();
      U.$("#affN", dr.el).textContent = "· " + t("promo_affects", { n: affected(cur) });
      var sample = store.list("products").filter(function (x) { return cur.productIds.indexOf(x.id) >= 0 || cur.categoryIds.indexOf(x.categoryId) >= 0; })[0];
      var promos = store.list("promotions").filter(function (x) { return x.id !== cur.id; }).concat([cur]);
      var card = function (plat) {
        var shown = cur.visibility === "both" || cur.visibility === plat;
        if (!shown || cur.status !== "active") return '<div class="m-hidden">' + esc(t("pv_hidden_here")) + "</div>";
        var html = cur.showAsBanner ? Z.sim.promo(cur) : "";
        if (sample) {
          var sp = S.effectivePrice(sample, promos, plat, S.berlinDay()), s2 = S.clone(sample);
          html += '<div style="margin-top:10px">' + Z.sim.productCard(Object.assign(s2, { salePrice: sp.discounted ? sp.price : null, visibility: "both", status: "active", publication: "published" }), plat) + "</div>";
        }
        return html || '<div class="m-hidden">–</div>';
      };
      U.$("#ppv", dr.el).innerHTML = Z.sim.frame(t("pv_sim_website"), "website", card("website")) + Z.sim.frame(t("pv_sim_app"), "app", card("app"));
    }
    drawPv();
    function save() {
      var out = collect(), bad = false;
      U.$$(".field.err", dr.el).forEach(function (x) { x.classList.remove("err"); });
      if (!out.title.de) { U.setErr(dr.el, "title", true); bad = true; }
      if ((out.type === "discount" || out.type === "limited") && !(out.value > 0)) { U.setErr(dr.el, "value", true); bad = true; }
      if (out.startsAt && out.endsAt && out.endsAt < out.startsAt) { U.setErr(dr.el, "endsAt", true); bad = true; }
      if (out.code && store.list("promotions").some(function (x) { return x.id !== out.id && x.code === out.code; })) { U.setErr(dr.el, "code", true, t("err_invalid")); bad = true; }
      if (bad) { U.toast(t("err_fix_form"), "bad"); return; }
      Z.stamp(out, isNew);
      if (store.commit(function (d) { if (isNew) d.promotions.unshift(out); else { var i = d.promotions.findIndex(function (x) { return x.id === out.id; }); d.promotions[i] = out; } }, isNew ? "promotion.created" : "promotion.updated", { id: out.id, name: out.title.de })) {
        U.toast(t("saved")); dr.dirty = false; dr.close(); tbl.redraw();
      }
    }
  }

  /* ===================== CUSTOMERS ===================== */
  var cuState = { q: "", sort: "reg", dir: -1, page: 0, filters: {} };
  function spend(c) { return store.list("orders").filter(function (o) { return o.customerId === c.id && o.status !== "cancelled"; }).reduce(function (s, o) { return s + o.total; }, 0); }
  function levelName(id) { var l = (store.doc.zclub.levels || []).find(function (x) { return x.id === id; }); return l ? l.name : "–"; }
  Z.views.customers = {
    render: function (root, params) {
      root.innerHTML = Z.pageHead({ icon: "customers", eyebrow: t("grp_sales"), title: t("nav_customers"), sub: t("cus_sub"), actions: '<span class="badge b-purple">' + esc(t("cus_badge")) + "</span>" }) +
        '<div class="notice demo" style="margin-bottom:16px">' + icon("shield", 16) + "<span>" + esc(t("cus_sub")) + '</span></div><div id="cut"></div>';
      Z.table(U.$("#cut", root), {
        state: cuState,
        rows: function () { return store.list("customers"); },
        searchText: function (c) { return c.name + " " + c.email; },
        filtersHTML: '<select class="select rt-filter" data-f="plat" aria-label="' + esc(t("platform")) + '"><option value="">' + esc(t("platform")) + ": " + esc(t("all")) + '</option><option value="website">' + esc(t("website")) + '</option><option value="app">' + esc(t("app")) + "</option></select>",
        filter: function (c, f) { return !f.plat || c.platform === f.plat; },
        onRow: function (id) { Z.go("customers/" + id); },
        emptyIcon: "customers",
        columns: [
          { key: "name", label: t("person_name"), main: true, sortVal: function (c) { return c.name; }, render: function (c) { return '<div class="cell-prod"><span class="avatar" style="width:38px;height:38px">' + esc(c.name.split(" ").map(function (x) { return x[0]; }).join("")) + "</span><div><b>" + esc(c.name) + '</b><small style="overflow-wrap:anywhere">' + esc(c.email) + "</small></div></div>"; } },
          { key: "reg", label: t("registered"), sortVal: function (c) { return c.registeredAt; }, render: function (c) { return '<span class="nowrap">' + esc(U.fmtDate(c.registeredAt)) + "</span>"; } },
          { key: "src", label: t("ord_source"), render: function (c) { return U.platBadge(c.platform); } },
          { key: "lvl", label: t("level"), sortVal: function (c) { return c.zclub.points; }, render: function (c) { return '<span class="badge b-purple">' + esc(levelName(c.zclub.levelId)) + '</span> <span class="faint num" style="font-size:12px">' + U.num(c.zclub.points) + " Z-P</span>"; } },
          { key: "ord", label: t("nav_orders"), cls: "r", sortVal: function (c) { return spend(c); }, render: function (c) { return '<span class="num">' + esc(U.money(spend(c))) + "</span>"; } },
          { key: "seen", label: t("last_seen"), sortVal: function (c) { return c.activity.lastSeen; }, render: function (c) { return '<span class="muted nowrap">' + esc(U.fmtDate(c.activity.lastSeen)) + "</span>"; } }
        ]
      });
      if (params[0]) customerDetail(params[0]);
    }
  };
  function customerDetail(id) {
    var c = store.byId("customers", id);
    if (!c) { Z.go("customers"); return; }
    Z.setCrumbs([{ label: t("nav_customers"), href: "#/customers" }, { label: c.name }]);
    var orders = store.list("orders").filter(function (o) { return o.customerId === id; });
    var dr = U.drawer({ title: c.name, headExtra: '<span class="badge b-purple">' + esc(t("cus_badge")) + "</span>", saveLabel: t("close"),
      onSave: function (api) { api.dirty = false; api.close(); },
      onClose: function () { if (/^#\/customers\/./.test(location.hash)) history.replaceState(null, "", "#/customers"); Z.setCrumbs([{ label: t("nav_customers") }]); } });
    dr.main.innerHTML = '<div class="fsec"><div class="row"><span class="avatar lg">' + esc(c.name.split(" ").map(function (x) { return x[0]; }).join("")) + '</span><div class="grow"><h3 style="margin:0;font:600 20px var(--f-display)">' + esc(c.name) + '</h3><div class="muted" style="overflow-wrap:anywhere">' + esc(c.email) + '</div><div class="row wrap" style="margin-top:8px">' + U.platBadge(c.platform) + '<span class="badge b-neutral">' + esc((c.language || "de").toUpperCase()) + "</span></div></div></div></div>" +
      '<div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
      '<div class="card kpi"><div class="k-lbl">' + esc(t("sessions")) + '</div><div class="k-val">' + U.num(c.activity.sessions) + "</div></div>" +
      '<div class="card kpi"><div class="k-lbl">' + esc(t("games_played")) + '</div><div class="k-val">' + U.num(c.activity.gamesPlayed) + "</div></div>" +
      '<div class="card kpi accent"><div class="k-lbl">' + esc(t("lifetime_value")) + '</div><div class="k-val">' + esc(U.money(spend(c))) + "</div><div class='k-foot'>" + U.simTag() + "</div></div></div>" +
      '<div class="fsec"><h4>' + esc(t("order_history")) + "</h4>" + (orders.length ? '<div class="list">' + orders.map(function (o) { return '<a class="li" style="padding:10px 0" href="#/orders/' + esc(o.id) + '"><div class="grow"><b class="num">' + esc(o.number) + "</b><small>" + esc(U.fmtDateTime(o.createdAt)) + " · " + esc(t("del_" + o.delivery)) + "</small></div>" + U.orderBadge(o.status) + '<b class="num">' + esc(U.money(o.total)) + "</b></a>"; }).join("") + "</div>" : '<p class="faint">' + esc(t("no_results")) + "</p>") + "</div>";
    dr.side.innerHTML = '<div class="fsec"><h4>' + esc(t("details")) + '</h4><dl class="kv"><dt>' + esc(t("registered")) + "</dt><dd>" + esc(U.fmtDate(c.registeredAt)) + "</dd><dt>" + esc(t("last_seen")) + "</dt><dd>" + esc(U.fmtDate(c.activity.lastSeen)) + "</dd><dt>" + esc(t("ord_source")) + "</dt><dd>" + esc(t(c.platform)) + "</dd></dl></div>" +
      '<div class="fsec"><h4>' + esc(t("zclub_overview")) + '</h4><dl class="kv"><dt>' + esc(t("level")) + "</dt><dd>" + esc(levelName(c.zclub.levelId)) + "</dd><dt>" + esc(t("points")) + "</dt><dd class='num'>" + U.num(c.zclub.points) + "</dd><dt>" + esc(t("stamps")) + "</dt><dd class='num'>" + c.zclub.stamps + " / 10</dd><dt>" + esc(t("completed_cards")) + "</dt><dd class='num'>" + c.zclub.completedCards + "</dd></dl><p class='faint' style='font-size:12px;margin:0'>" + esc(t("zc_separate")) + "</p></div>" +
      '<div class="fsec"><h4>' + esc(t("favorites")) + "</h4>" + (c.favorites.length ? c.favorites.map(function (pid) { var p = L.product(pid); return '<a class="row" href="#/products/' + esc(pid) + '" style="color:var(--text)">' + U.thumb(p) + "<span>" + esc(L.productName(pid)) + "</span></a>"; }).join("") : '<p class="faint">–</p>') + "</div>";
  }
})();
