/* Products, Categories, Brands */
(function () {
  "use strict";
  var S = window.ZZShared, I = window.ZZI18N, U = window.ZZUI, Z = window.ZZ, t = I.t, esc = U.esc, icon = U.icon;
  var store = Z.store, L = Z.L;

  /* base price from unit: "0,5 l" -> per 1 l */
  function basePrice(cents, unit) {
    if (!cents || !unit) return null;
    var m = String(unit).replace(",", ".").match(/([\d.]+)\s*(ml|l|g|kg)\b/i);
    if (!m) return null;
    var q = parseFloat(m[1]), u = m[2].toLowerCase();
    if (!q) return null;
    var per = u === "ml" || u === "l" ? "1 l" : "1 kg";
    var base = u === "ml" ? q / 1000 : u === "g" ? q / 1000 : q;
    return { amount: Math.round(cents / base), per: per };
  }
  function eurToCents(v) { if (v === null || v === "" || v === undefined || isNaN(v)) return null; return Math.round(Number(v) * 100); }
  function centsToEur(c) { return c == null ? "" : (c / 100).toFixed(2); }
  function priceCell(p) {
    if (p.price == null) return '<span class="faint">' + esc(t("price_tbd")) + "</span>";
    if (p.priceOnRequest && !p.price) return '<span class="faint">' + esc(t("price_on_request")) + "</span>";
    var pr = S.effectivePrice(p, store.list("promotions"), "app", S.berlinDay());
    return '<span class="price-cell nowrap"><b class="' + (pr.discounted ? "sale" : "") + '">' + esc(U.money(pr.price)) + "</b>" + (pr.discounted ? "<s>" + esc(U.money(pr.regular)) + "</s>" : "") + "</span>";
  }
  function stockBadge(p) {
    if (p.stock == null) return '<span class="badge b-neutral">' + esc(t("stock_unlinked")) + "</span>";
    var th = store.doc.settings.lowStockThreshold || 5;
    if (p.availability === "preorder") return '<span class="badge b-info">' + esc(t("avail_preorder")) + "</span>";
    if (p.stock <= 0 || p.availability === "out_of_stock") return '<span class="badge b-bad"><span class="dot"></span>' + esc(t("avail_out_of_stock")) + "</span>";
    if (p.stock <= th) return '<span class="badge b-warn"><span class="dot"></span>' + esc(t("stock_units", { n: p.stock })) + "</span>";
    return '<span class="badge b-neutral num">' + esc(t("stock_units", { n: p.stock })) + "</span>";
  }

  /* ===================== PRODUCTS ===================== */
  var listState = { q: "", sort: "sort", dir: 1, page: 0, filters: {} };
  var selected = {};
  Z.views.products = {
    render: function (root, params) {
      var cats = store.list("categories"), brands = store.list("brands");
      root.innerHTML = Z.pageHead({ icon: "products", eyebrow: t("grp_catalog"), title: t("nav_products"), sub: t("prod_sub"),
        actions: '<button class="btn" id="catImport">' + icon("download", 16) + esc(t("cat_import")) + '</button><a class="btn btn-primary" href="#/products/new">' + icon("plus", 16) + esc(t("prod_new")) + "</a>" }) + '<div id="bulk"></div><div id="pt"></div>';
      U.$("#catImport", root).onclick = function () { Z.importCatalog(function () { tbl.redraw(); }); };
      var tbl = Z.table(U.$("#pt", root), {
        state: listState,
        rows: function () { return store.list("products"); },
        searchText: function (p) { return [L.productName(p), p.sku, L.brandName(p.brandId), L.catName(p.categoryId), (p.tags || []).join(" ")].join(" "); },
        searchPlaceholder: t("search") + " …",
        filtersHTML:
          '<select class="select rt-filter" data-f="cat" aria-label="' + esc(t("category")) + '"><option value="">' + esc(t("category")) + ": " + esc(t("all")) + "</option>" + cats.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(U.tx(c.name)) + "</option>"; }).join("") + "</select>" +
          '<select class="select rt-filter" data-f="brand" aria-label="' + esc(t("brand")) + '"><option value="">' + esc(t("brand")) + ": " + esc(t("all")) + "</option>" + brands.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.name) + "</option>"; }).join("") + "</select>" +
          '<select class="select rt-filter" data-f="vis" aria-label="' + esc(t("visibility")) + '"><option value="">' + esc(t("platform")) + ": " + esc(t("all")) + '</option><option value="website">' + esc(t("website_only")) + '</option><option value="app">' + esc(t("app_only")) + '</option><option value="both">' + esc(t("both")) + "</option></select>" +
          '<select class="select rt-filter" data-f="status" aria-label="' + esc(t("status")) + '"><option value="">' + esc(t("status")) + ": " + esc(t("all")) + '</option><option value="active">' + esc(t("active")) + '</option><option value="inactive">' + esc(t("inactive")) + '</option><option value="draft">' + esc(t("draft")) + "</option></select>",
        filter: function (p, f) {
          if (f.cat && p.categoryId !== f.cat) return false;
          if (f.brand && p.brandId !== f.brand) return false;
          if (f.vis && (p.visibility || "both") !== f.vis) return false;
          if (f.status === "draft") return p.publication === "draft";
          if (f.status && p.status !== f.status) return false;
          return true;
        },
        emptyTitle: t("nav_products"), emptyAction: '<a class="btn btn-primary btn-sm" href="#/products/new">' + icon("plus", 14) + esc(t("prod_new")) + "</a>", emptyIcon: "products",
        rowClass: function (p) { return p.status !== "active" ? "inactive" : ""; },
        onRow: function (id) { Z.go("products/" + id); },
        columns: [
          { key: "sel", label: "", cls: "selc", render: function (p) { return '<input type="checkbox" class="check" data-sel="' + esc(p.id) + '"' + (selected[p.id] ? " checked" : "") + ' aria-label="select">'; } },
          { key: "name", label: t("name"), main: true, sortVal: function (p) { return L.productName(p).toLowerCase(); }, render: function (p) {
            return '<div class="cell-prod">' + U.thumb(p) + '<div style="min-width:0"><b>' + esc(L.productName(p)) + (p.reviewNote ? ' <span class="flag-review" title="' + esc(t("review_brand")) + '">' + icon("alert", 13) + "</span>" : "") + "</b><small>" + esc(p.sku || p.id) + " · " + esc(p.unit || "") + (p.featured ? ' · <span style="color:var(--purple-2)">★ ' + esc(t("f_featured")) + "</span>" : "") + "</small></div></div>";
          } },
          { key: "cat", label: t("category"), sortVal: function (p) { return L.catName(p.categoryId); }, render: function (p) { return '<span class="muted">' + esc(L.catName(p.categoryId)) + '</span><div class="faint" style="font-size:12px">' + esc(p.brandId ? L.brandName(p.brandId) : "") + "</div>"; } },
          { key: "price", label: t("f_price").replace(/\s*\(€\)/, ""), cls: "r", sortVal: function (p) { return p.price; }, render: priceCell },
          { key: "stock", label: t("sort_stock"), sortVal: function (p) { return p.stock; }, render: stockBadge },
          { key: "vis", label: t("visibility"), sortVal: function (p) { return p.visibility; }, render: function (p) { return U.platBadge(p.visibility); } },
          { key: "status", label: t("status"), sortVal: function (p) { return p.status; }, render: function (p) { return p.publication === "draft" ? U.statusBadge("draft") : U.statusBadge(p.status); } },
          { key: "sort", label: "", cls: "act", sortVal: function (p) { return p.sort || 0; }, render: function (p) {
            return '<div class="row" style="justify-content:flex-end;gap:4px"><button class="btn btn-ghost btn-icon btn-sm" data-pa="toggle" data-id="' + esc(p.id) + '" title="' + esc(p.status === "active" ? t("deactivate") : t("activate")) + '" aria-label="' + esc(p.status === "active" ? t("deactivate") : t("activate")) + '">' + icon("power", 15) + '</button><button class="btn btn-ghost btn-icon btn-sm" data-pa="dup" data-id="' + esc(p.id) + '" title="' + esc(t("duplicate")) + '" aria-label="' + esc(t("duplicate")) + '">' + icon("copy", 15) + '</button><button class="btn btn-ghost btn-icon btn-sm" data-pa="del" data-id="' + esc(p.id) + '" title="' + esc(t("delete")) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 15) + "</button></div>";
          } }
        ]
      });
      function drawBulk() {
        var ids = Object.keys(selected).filter(function (k) { return selected[k] && store.byId("products", k); });
        U.$("#bulk", root).innerHTML = ids.length ? '<div class="card" style="margin-bottom:12px"><div class="bulkbar"><b>' + esc(t("bulk_selected", { n: ids.length })) + '</b><span class="grow"></span><button class="btn btn-sm" data-bulk="active">' + icon("power", 14) + esc(t("activate")) + '</button><button class="btn btn-sm" data-bulk="inactive">' + icon("power", 14) + esc(t("deactivate")) + '</button><button class="btn btn-sm btn-danger" data-bulk="delete">' + icon("trash", 14) + esc(t("delete")) + '</button><button class="btn btn-sm btn-ghost" data-bulk="clear">' + icon("x", 14) + "</button></div></div>" : "";
      }
      root.addEventListener("change", function (e) { var c = e.target.closest("[data-sel]"); if (c) { selected[c.dataset.sel] = c.checked; drawBulk(); } });
      root.addEventListener("click", function (e) {
        var a = e.target.closest("[data-pa]");
        if (a) { e.stopPropagation(); action(a.dataset.pa, a.dataset.id, function () { tbl.redraw(); drawBulk(); }); return; }
        var b = e.target.closest("[data-bulk]");
        if (!b) return;
        var ids = Object.keys(selected).filter(function (k) { return selected[k]; });
        if (b.dataset.bulk === "clear") { selected = {}; tbl.redraw(); drawBulk(); return; }
        if (b.dataset.bulk === "delete") {
          U.confirm({ title: t("confirm_delete_title"), text: t("confirm_delete_text", { name: t("bulk_selected", { n: ids.length }) }), ok: t("delete") }).then(function (y) {
            if (!y) return;
            if (store.commit(function (d) { d.products = d.products.filter(function (p) { return ids.indexOf(p.id) < 0; }); stripRefs(d, ids); }, "product.deleted", { name: t("bulk_selected", { n: ids.length }), ids: ids })) { selected = {}; U.toast(t("deleted")); tbl.redraw(); drawBulk(); }
          });
          return;
        }
        var stv = b.dataset.bulk;
        if (store.commit(function (d) { d.products.forEach(function (p) { if (ids.indexOf(p.id) >= 0) { p.status = stv; Z.stamp(p); } }); }, "product.status", { name: t("bulk_selected", { n: ids.length }), status: stv })) { U.toast(t("saved")); tbl.redraw(); }
      });
      drawBulk();
      if (params[0]) openEditor(params[0] === "new" ? null : params[0]);
    }
  };
  function stripRefs(d, ids) {
    d.promotions.forEach(function (pr) { pr.productIds = (pr.productIds || []).filter(function (x) { return ids.indexOf(x) < 0; }); });
    d.appContent.featuredProductIds = (d.appContent.featuredProductIds || []).filter(function (x) { return ids.indexOf(x) < 0; });
    d.appContent.recommendedProductIds = (d.appContent.recommendedProductIds || []).filter(function (x) { return ids.indexOf(x) < 0; });
  }
  function action(kind, id, after) {
    var p = store.byId("products", id);
    if (!p) return;
    if (kind === "toggle") {
      var ns = p.status === "active" ? "inactive" : "active";
      if (store.commit(function (d) { var x = d.products.find(function (q) { return q.id === id; }); x.status = ns; Z.stamp(x); }, "product.status", { id: id, name: L.productName(p), status: ns })) { U.toast(t("saved")); after && after(); }
    }
    if (kind === "dup") {
      var copy = S.clone(p);
      copy.id = S.uid("prd"); copy.sku = (p.sku || "ZZ") + "-C";
      Object.keys(copy.name || {}).forEach(function (k) { copy.name[k] = copy.name[k] + " " + t("copy_suffix"); });
      copy.legacyIds = {}; copy.status = "inactive"; copy.publication = "draft"; delete copy.reviewNote;
      Z.stamp(copy, true);
      if (store.commit(function (d) { var i = d.products.findIndex(function (q) { return q.id === id; }); d.products.splice(i + 1, 0, copy); }, "product.duplicated", { id: copy.id, name: L.productName(copy) })) { U.toast(t("duplicated")); after && after(); }
    }
    if (kind === "del") {
      U.confirm({ title: t("confirm_delete_title"), text: t("confirm_delete_text", { name: L.productName(p) }), ok: t("delete") }).then(function (y) {
        if (!y) return;
        if (store.commit(function (d) { d.products = d.products.filter(function (q) { return q.id !== id; }); stripRefs(d, [id]); }, "product.deleted", { id: id, name: L.productName(p) })) { U.toast(t("deleted")); after && after(); if (Z.current().params[0] === id) Z.go("products"); }
      });
    }
  }

  function blankProduct() {
    var cat = store.list("categories")[0];
    return { id: S.uid("prd"), sku: "ZZ-" + Math.random().toString(36).slice(2, 7).toUpperCase(), legacyIds: {}, name: {}, shortDescription: {}, description: {}, brandId: null, categoryId: cat ? cat.id : null, image: null, gallery: [], price: 0, salePrice: null, unit: "", basePrice: null, availability: "in_stock", stock: 10, featured: false, isNew: true, specialOffer: false, tags: [], alcohol: false, publication: "published", status: "active", visibility: "both", appearance: { kind: "can", color: "#7c3aed", icon: "" }, attributes: {}, popularity: 1, sort: 5 };
  }

  function openEditor(id) {
    var orig = id ? store.byId("products", id) : null;
    if (id && !orig) { U.toast(t("no_results"), "warn"); Z.go("products"); return; }
    var p = orig ? S.clone(orig) : blankProduct();
    var isNew = !orig;
    Z.setCrumbs([{ label: t("nav_products"), href: "#/products" }, { label: isNew ? t("prod_new") : L.productName(p) }]);
    var cats = store.list("categories"), brands = store.list("brands");
    var dr = U.drawer({
      title: isNew ? t("prod_new") : t("prod_edit") + " · " + L.productName(p),
      headExtra: isNew ? "" : U.platBadge(p.visibility),
      footLeft: isNew ? "" : '<span class="mono">' + esc(p.id) + "</span> · " + esc(t("updated")) + " " + esc(U.relTime(p.updatedAt)),
      footExtra: isNew ? "" : '<button class="btn btn-ghost" data-dup>' + icon("copy", 15) + esc(t("duplicate")) + '</button><button class="btn btn-danger" data-del>' + icon("trash", 15) + esc(t("delete")) + "</button>",
      onClose: function () { if (/^#\/products\/./.test(location.hash)) history.replaceState(null, "", "#/products"); Z.setCrumbs([{ label: t("nav_products") }]); },
      onSave: function () { save(); },
      onInput: function () { drawPreview(); }
    });
    var attrs = p.attributes || {};
    dr.main.innerHTML =
      '<div class="fsec"><h4><span class="n">1</span>' + esc(t("sec_basic")) + "</h4>" +
      U.i18nFields("name", t("name"), p.name, { required: true, maxlength: 80 }) +
      '<div class="grid-2">' + U.field({ name: "sku", label: t("f_sku"), value: p.sku, maxlength: 32 }) + U.field({ name: "unit", label: t("f_unit"), value: p.unit, placeholder: "0,5 l · 250 ml · 150 g", maxlength: 30 }) + "</div>" +
      '<div class="grid-2">' + U.field({ name: "categoryId", label: t("category"), type: "select", value: p.categoryId || "", options: [["", t("no_category")]].concat(cats.map(function (c) { return [c.id, U.tx(c.name)]; })) }) +
      U.field({ name: "brandId", label: t("brand"), type: "select", value: p.brandId || "", options: [["", t("no_brand")]].concat(brands.map(function (b) { return [b.id, b.name]; })) }) + "</div>" +
      (p.reviewNote ? '<div class="notice warn">' + icon("alert", 16) + "<span>" + esc(t("review_brand")) + "</span></div>" : "") +
      "</div>" +
      '<div class="fsec"><h4><span class="n">2</span>' + esc(t("sec_texts")) + "</h4>" +
      U.i18nFields("shortDescription", t("f_short"), p.shortDescription, { maxlength: 140 }) +
      U.i18nFields("description", t("description"), p.description, { multiline: true, rows: 4, maxlength: 1200, help: t("per_lang_hint") }) + "</div>" +
      '<div class="fsec"><h4><span class="n">3</span>' + esc(t("sec_media")) + "</h4>" + Z.imagePicker("image", p.image) +
      '<div class="field"><label>' + esc(t("f_gallery")) + ' <span class="opt">' + esc(t("optional")) + '</span></label><div class="gallery" id="gal"></div><input type="file" id="galIn" accept="image/png,image/jpeg,image/webp" hidden multiple></div></div>' +
      '<div class="fsec"><h4><span class="n">4</span>' + esc(t("sec_pricing")) + "</h4>" +
      '<div class="grid-3">' + U.field({ name: "price", label: t("f_price"), type: "number", step: "0.01", min: 0, value: centsToEur(p.price), affix: "€", optional: true, help: t("price_tbd_hint"), error: t("err_invalid") }) +
      U.field({ name: "salePrice", label: t("f_sale"), type: "number", step: "0.01", min: 0, value: centsToEur(p.salePrice), affix: "€", optional: true, error: t("sale_lower") }) +
      '<div class="field"><label>' + esc(t("f_base")) + '</label><div class="input" id="baseOut" style="display:flex;align-items:center;color:var(--text-2)">–</div><div class="help">' + esc(t("f_base_hint")) + "</div></div></div></div>" +
      '<div class="fsec"><h4><span class="n">5</span>' + esc(t("sec_inventory")) + "</h4>" +
      '<div class="grid-2">' + U.field({ name: "availability", label: t("f_availability"), type: "select", value: p.availability, options: [["in_stock", t("avail_in_stock")], ["low_stock", t("avail_low_stock")], ["out_of_stock", t("avail_out_of_stock")], ["preorder", t("avail_preorder")]] }) +
      U.field({ name: "stock", label: t("f_stock"), type: "number", min: 0, step: "1", value: p.stock == null ? "" : p.stock, optional: true, help: t("stock_unlinked_hint"), error: t("err_invalid") }) + "</div>" +
      '<div class="row wrap" style="gap:18px">' + U.sw("featured", t("f_featured"), p.featured) + U.sw("isNew", t("f_new"), p.isNew) + U.sw("specialOffer", t("f_special"), p.specialOffer) + U.sw("alcohol", t("f_alcohol"), p.alcohol) + "</div>" +
      U.field({ name: "tags", label: t("tags"), value: (p.tags || []).join(", "), help: t("tags_hint"), optional: true }) + "</div>" +
      '<div class="fsec"><h4><span class="n">6</span>' + esc(t("sec_product_data")) + "</h4>" +
      '<div class="grid-3">' + U.field({ name: "ean", label: t("f_ean"), value: p.ean || "", maxlength: 14, optional: true, help: t("f_ean_hint") }) +
      U.field({ name: "flavour", label: t("f_flavour"), value: p.flavour || "", maxlength: 60, optional: true }) +
      U.field({ name: "subcategory", label: t("f_subcategory"), value: p.subcategory || "", maxlength: 40, optional: true }) + "</div>" +
      '<div class="grid-3">' + U.field({ name: "packaging", label: t("f_packaging"), type: "select", value: p.packaging || "", options: [["", "–"], ["can", t("kind_can")], ["bottle", t("kind_bottle")], ["carton", t("kind_carton")], ["bag", t("kind_bag")], ["bar", t("kind_bar")], ["tube", t("kind_tube")], ["tub", t("kind_cup")], ["stick", t("kind_stick")], ["cone", t("kind_cone")], ["pack", t("kind_pack")], ["roll", t("kind_roll")], ["box", t("kind_box")]] }) +
      U.field({ name: "countryOfOrigin", label: t("f_origin"), value: p.countryOfOrigin || "", maxlength: 2, placeholder: "DE", optional: true }) +
      U.field({ name: "ageRestriction", label: t("f_age"), type: "select", value: String(p.ageRestriction || 0), options: [["0", t("age_none")], ["16", "16+"], ["18", "18+"]] }) + "</div>" +
      '<div class="grid-3">' + U.field({ name: "deposit", label: t("f_deposit"), type: "number", step: "0.01", min: 0, value: centsToEur(p.deposit), affix: "€", optional: true, help: t("tbd_hint") }) +
      U.field({ name: "purchasePrice", label: t("f_purchase"), type: "number", step: "0.01", min: 0, value: centsToEur(p.purchasePrice), affix: "€", optional: true, help: t("f_purchase_hint") }) +
      U.field({ name: "tier", label: t("f_tier"), type: "select", value: p.tier || "future", options: [["core", t("tier_core")], ["recommended", t("tier_rec")], ["future", t("tier_future")]] }) + "</div>" +
      '<div class="grid-2">' + U.field({ name: "imageSource", label: t("f_img_source"), value: p.imageSource || "", maxlength: 300, optional: true }) + U.field({ name: "imageLicense", label: t("f_img_license"), value: p.imageLicense || "", maxlength: 300, optional: true }) + "</div></div>" +
      '<div class="fsec"><h4><span class="n">7</span>' + esc(t("sec_appearance")) + "</h4>" +
      '<div class="grid-3">' + U.field({ name: "appearance.kind", label: t("f_kind"), type: "select", value: (p.appearance || {}).kind || "", options: [["", "–"], ["can", t("kind_can")], ["bottle", t("kind_bottle")], ["bag", t("kind_bag")], ["bar", t("kind_bar")], ["cup", t("kind_cup")], ["stick", t("kind_stick")], ["box", t("kind_box")]] }) +
      '<div class="field"><label>' + esc(t("color")) + '</label><input class="input" type="color" name="appearance.color" value="' + esc((p.appearance || {}).color || "#7c3aed") + '"></div>' +
      U.field({ name: "appearance.icon", label: t("f_icon"), value: (p.appearance || {}).icon || "", maxlength: 4, optional: true }) + "</div>" +
      '<details' + (attrs.country ? " open" : "") + '><summary class="lbl-t" style="cursor:pointer;margin-bottom:10px">' + esc(t("f_beer_attrs")) + "</summary>" +
      '<div class="grid-3">' + U.field({ name: "attributes.country", label: t("f_country"), value: attrs.country || "", optional: true }) + U.field({ name: "attributes.flag", label: t("f_flag"), value: attrs.flag || "", maxlength: 8, optional: true }) + U.field({ name: "attributes.abv", label: t("f_abv"), value: attrs.abv || "", placeholder: "4,9 %", optional: true }) + "</div>" +
      '<div class="grid-2" style="margin-top:12px">' + U.field({ name: "attributes.style", label: t("f_style"), value: attrs.style || "", optional: true }) + U.field({ name: "attributes.taste", label: t("f_taste"), type: "select", value: attrs.taste || "", options: [["", "–"], ["light", "light"], ["hoppy", "hoppy"], ["dark", "dark"], ["fruity", "fruity"]] }) + "</div>" +
      '<div class="help" style="margin-top:8px">' + esc(t("beer_attrs_hint")) + "</div></details></div>";
    dr.side.innerHTML =
      '<div class="fsec"><h4>' + esc(t("sec_publishing")) + "</h4>" +
      '<div class="field"><label>' + esc(t("visibility")) + "</label>" + U.visSeg("visibility", p.visibility || "both") + "</div>" +
      '<div class="grid-2">' + U.field({ name: "status", label: t("status"), type: "select", value: p.status, options: [["active", t("active")], ["inactive", t("inactive")]] }) +
      U.field({ name: "publication", label: t("f_publication"), type: "select", value: p.publication || "published", options: [["published", t("published")], ["draft", t("draft")]] }) + "</div>" +
      (p.legacyIds && (p.legacyIds.website || p.legacyIds.app) ? '<div class="help">' + esc(t("legacy_ids")) + ': <span class="mono">' + esc(Object.keys(p.legacyIds).map(function (k) { return k + "=" + p.legacyIds[k]; }).join(" · ")) + "</span></div>" : "") +
      "</div>" +
      '<div class="lbl-t">' + esc(t("live_preview")) + ' <span class="faint" style="font-weight:400">' + esc(t("pv_simulated")) + '</span></div><div id="pvW"></div><div id="pvA"></div>' +
      (isNew ? "" : '<a class="btn btn-sm" href="#/website" style="align-self:flex-start">' + icon("eye", 14) + esc(t("pv_connected")) + "</a>");
    U.bindSegs(dr.el); U.bindLangTabs(dr.el);
    Z.bindImagePicker(dr.el, drawPreview);
    var gallery = (p.gallery || []).slice();
    function drawGallery() {
      U.$("#gal", dr.el).innerHTML = gallery.map(function (g, i) { var u = S.imageURLSync(g) || (!/^asset:/.test(g) ? g : ""); return '<div class="g">' + (u ? '<img src="' + esc(u) + '" alt="">' : "") + '<button type="button" data-grm="' + i + '" aria-label="' + esc(t("remove")) + '">×</button></div>'; }).join("") + (gallery.length < 6 ? '<button type="button" class="g add" data-gadd aria-label="' + esc(t("upload_image")) + '">' + icon("plus", 18) + "</button>" : "");
    }
    drawGallery();
    dr.el.addEventListener("click", function (e) {
      if (e.target.closest("[data-gadd]")) U.$("#galIn", dr.el).click();
      var rm = e.target.closest("[data-grm]");
      if (rm) { gallery.splice(+rm.dataset.grm, 1); dr.dirty = true; drawGallery(); }
      if (e.target.closest("[data-del]")) { dr.dirty = false; action("del", p.id, function () { dr.close(); }); }
      if (e.target.closest("[data-dup]")) { action("dup", p.id, function () { dr.dirty = false; dr.close(); Z.go("products"); }); }
    });
    U.$("#galIn", dr.el).addEventListener("change", function (e) {
      var files = Array.prototype.slice.call(e.target.files).slice(0, 6 - gallery.length);
      Promise.all(files.map(function (f) { return U.processImage(f, 640).then(function (b) { return S.putAsset(b, { name: f.name }); }).then(function (ref) { return S.imageURL(ref).then(function () { return ref; }); }); }))
        .then(function (refs) { gallery = gallery.concat(refs); dr.dirty = true; drawGallery(); }).catch(function () { U.toast(t("image_failed"), "bad"); });
      e.target.value = "";
    });

    function collect() {
      var f = U.readForm(dr.el);
      var out = S.clone(p);
      out.name = U.cleanI18n(f.name); out.shortDescription = U.cleanI18n(f.shortDescription); out.description = U.cleanI18n(f.description);
      out.sku = String(f.sku || "").trim(); out.unit = String(f.unit || "").trim();
      out.categoryId = f.categoryId || null; out.brandId = f.brandId || null;
      out.image = String(f.image || "").trim() || null; out.gallery = gallery.slice();
      out.price = eurToCents(f.price); out.salePrice = eurToCents(f.salePrice);
      out.availability = f.availability; out.stock = (f.stock == null || f.stock === "" || isNaN(f.stock)) ? null : Math.max(0, Math.floor(f.stock));
      out.ean = String(f.ean || "").replace(/\s+/g, "") || null; out.flavour = String(f.flavour || "").trim() || null; out.subcategory = String(f.subcategory || "").trim() || null;
      out.packaging = f.packaging || null; out.countryOfOrigin = String(f.countryOfOrigin || "").trim().toUpperCase() || null; out.ageRestriction = +f.ageRestriction || 0;
      out.deposit = eurToCents(f.deposit); out.purchasePrice = eurToCents(f.purchasePrice); out.tier = f.tier || "future";
      out.imageSource = String(f.imageSource || "").trim() || null; out.imageLicense = String(f.imageLicense || "").trim() || null;
      out.featured = !!f.featured; out.isNew = !!f.isNew; out.specialOffer = !!f.specialOffer; out.alcohol = !!f.alcohol;
      out.tags = String(f.tags || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
      out.visibility = f.visibility; out.status = f.status; out.publication = f.publication;
      out.appearance = { kind: f.appearance.kind || null, color: f.appearance.color, icon: String(f.appearance.icon || "").trim() || null };
      var at = f.attributes || {}, a2 = {};
      Object.keys(at).forEach(function (k) { var v = String(at[k] || "").trim(); if (v) a2[k] = v; });
      out.attributes = a2;
      if (out.price > 0) delete out.priceOnRequest;
      out.basePrice = basePrice(out.salePrice != null && out.salePrice < out.price ? out.salePrice : out.price, out.unit);
      return out;
    }
    function drawPreview() {
      var cur = collect();
      if (cur.stock == null) cur.stock = 99;
      var bp = cur.basePrice;
      U.$("#baseOut", dr.el).textContent = bp ? U.money(bp.amount) + " / " + bp.per : "–";
      U.$("#pvW", dr.el).innerHTML = Z.sim.frame(t("pv_sim_website"), "website", Z.sim.productCard(cur, "website"));
      U.$("#pvA", dr.el).innerHTML = Z.sim.frame(t("pv_sim_app"), "app", Z.sim.productCard(cur, "app"));
    }
    drawPreview();
    function save() {
      var out = collect(), bad = false;
      U.$$(".field.err", dr.el).forEach(function (x) { x.classList.remove("err"); });
      if (!out.name.de) { U.setErr(dr.el, "name", true); bad = true; U.$('[data-lt="de"]', dr.el).click(); }
      if (out.price != null && out.price < 0) { U.setErr(dr.el, "price", true); bad = true; }
      if (out.ean && !/^\d{8}(\d{4,6})?$/.test(out.ean)) { U.setErr(dr.el, "ean", true); bad = true; }
      if (out.salePrice != null && (out.price == null || out.salePrice >= out.price)) { U.setErr(dr.el, "salePrice", true); bad = true; }
      if (bad) { U.toast(t("err_fix_form"), "bad"); var fe = U.$(".field.err", dr.el); if (fe) fe.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      if (out.stock != null && out.stock <= 0 && out.availability === "in_stock") out.availability = "out_of_stock";
      if (out.ageRestriction > 0) out.alcohol = true;
      Z.stamp(out, isNew);
      var ok = store.commit(function (d) {
        if (isNew) d.products.unshift(out);
        else { var i = d.products.findIndex(function (q) { return q.id === out.id; }); if (i < 0) return false; d.products[i] = out; }
      }, isNew ? "product.created" : "product.updated", { id: out.id, name: out.name.de });
      if (ok) { U.toast(t("prod_saved")); dr.dirty = false; dr.close(); Z.render(); }
    }
  }
  Z.openProductEditor = openEditor;

  /* ===================== CATEGORIES ===================== */
  var catState = { q: "", sort: "sort", dir: 1, page: 0, filters: {} };
  Z.views.categories = {
    render: function (root, params) {
      root.innerHTML = Z.pageHead({ icon: "categories", eyebrow: t("grp_catalog"), title: t("nav_categories"), sub: t("cat_sub"), actions: '<button class="btn btn-primary" data-new>' + icon("plus", 16) + esc(t("cat_new")) + "</button>" }) + '<div id="ct"></div>';
      var tbl = Z.table(U.$("#ct", root), {
        state: catState,
        rows: function () { return store.list("categories"); },
        searchText: function (c) { return U.tx(c.name) + " " + c.key; },
        rowClass: function (c) { return c.status !== "active" ? "inactive" : ""; },
        onRow: function (id) { catEditor(id, tbl); },
        emptyAction: '<button class="btn btn-primary btn-sm" data-new>' + icon("plus", 14) + esc(t("cat_new")) + "</button>", emptyIcon: "categories",
        columns: [
          { key: "name", label: t("name"), main: true, sortVal: function (c) { return U.tx(c.name); }, render: function (c) { return '<div class="cell-prod">' + U.thumb({ image: c.image, appearance: { color: "#7c3aed", icon: "▦" } }) + "<div><b>" + esc(U.tx(c.name)) + '</b><small class="mono">' + esc(c.key || c.id) + "</small></div></div>"; } },
          { key: "desc", label: t("description"), render: function (c) { return '<span class="muted" style="display:block;max-width:360px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(U.tx(c.description) || "–") + "</span>"; } },
          { key: "n", label: t("nav_products"), cls: "r", sortVal: function (c) { return countIn(c.id); }, render: function (c) { return '<span class="num">' + countIn(c.id) + "</span>"; } },
          { key: "vis", label: t("visibility"), render: function (c) { return U.platBadge(c.visibility); } },
          { key: "status", label: t("status"), sortVal: function (c) { return c.status; }, render: function (c) { return U.statusBadge(c.status); } },
          { key: "sort", label: "", cls: "act", sortVal: function (c) { return c.sort || 0; }, render: function (c) { return '<button class="btn btn-ghost btn-icon btn-sm" data-cdel="' + esc(c.id) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 15) + "</button>"; } }
        ]
      });
      root.addEventListener("click", function (e) {
        if (e.target.closest("[data-new]")) catEditor(null, tbl);
        var d = e.target.closest("[data-cdel]");
        if (d) {
          var c = store.byId("categories", d.dataset.cdel), n = countIn(c.id);
          U.confirm({ title: t("confirm_delete_title"), html: esc(t("confirm_delete_text", { name: U.tx(c.name) })) + (n ? '<div class="notice warn" style="margin-top:12px">' + icon("alert", 16) + "<span>" + esc(t("cat_delete_block")) + "</span></div>" : ""), ok: t("delete") }).then(function (y) {
            if (!y) return;
            if (store.commit(function (dd) { dd.categories = dd.categories.filter(function (x) { return x.id !== c.id; }); dd.products.forEach(function (p) { if (p.categoryId === c.id) p.categoryId = null; }); dd.promotions.forEach(function (pr) { pr.categoryIds = (pr.categoryIds || []).filter(function (x) { return x !== c.id; }); }); }, "category.deleted", { id: c.id, name: U.tx(c.name) })) { U.toast(t("deleted")); tbl.redraw(); }
          });
        }
      });
      if (params[0]) catEditor(params[0] === "new" ? null : params[0], tbl);
    }
  };
  function countIn(catId) { return store.list("products").filter(function (p) { return p.categoryId === catId; }).length; }
  function catEditor(id, tbl) {
    var orig = id ? store.byId("categories", id) : null, isNew = !orig;
    var c = orig ? S.clone(orig) : { id: S.uid("cat"), key: "", name: {}, description: {}, image: null, visibility: "both", status: "active", sort: store.list("categories").length + 1 };
    var prods = store.list("products");
    var dr = U.drawer({ title: isNew ? t("cat_new") : U.tx(c.name), narrow: true, onSave: save });
    dr.main.innerHTML = '<div class="fsec">' + U.i18nFields("name", t("name"), c.name, { required: true, maxlength: 60 }) + U.i18nFields("description", t("description"), c.description, { multiline: true, rows: 2, maxlength: 300 }) +
      '<div class="grid-2">' + U.field({ name: "key", label: t("cat_key"), value: c.key, placeholder: "snack", maxlength: 24, help: "a–z, 0–9" }) + U.field({ name: "status", label: t("status"), type: "select", value: c.status, options: [["active", t("active")], ["inactive", t("inactive")]] }) + "</div>" +
      '<div class="field"><label>' + esc(t("visibility")) + "</label>" + U.visSeg("visibility", c.visibility || "both") + "</div>" + Z.imagePicker("image", c.image) + "</div>" +
      '<div class="fsec"><h4>' + esc(t("assign_products")) + ' <span class="faint" style="font-weight:400" id="asgN"></span></h4><input class="input" id="asgQ" placeholder="' + esc(t("search")) + '"><div class="chips-pick" id="asg" style="max-height:260px;overflow:auto"></div></div>';
    var assigned = {};
    prods.forEach(function (p) { if (p.categoryId === c.id) assigned[p.id] = true; });
    function drawAsg() {
      var q = (U.$("#asgQ", dr.el).value || "").toLowerCase();
      U.$("#asg", dr.el).innerHTML = prods.filter(function (p) { return !q || L.productName(p).toLowerCase().indexOf(q) >= 0; }).map(function (p) { return '<label class="chip-check' + (assigned[p.id] ? " on" : "") + '"><input type="checkbox" data-asg="' + esc(p.id) + '"' + (assigned[p.id] ? " checked" : "") + ">" + esc(L.productName(p)) + "</label>"; }).join("");
      U.$("#asgN", dr.el).textContent = "· " + t("selected_n", { n: Object.keys(assigned).filter(function (k) { return assigned[k]; }).length });
    }
    drawAsg();
    U.$("#asgQ", dr.el).addEventListener("input", drawAsg);
    dr.el.addEventListener("change", function (e) { var x = e.target.closest("[data-asg]"); if (x) { assigned[x.dataset.asg] = x.checked; x.parentElement.classList.toggle("on", x.checked); drawAsg(); } });
    U.bindSegs(dr.el); U.bindLangTabs(dr.el); Z.bindImagePicker(dr.el);
    function save() {
      var f = U.readForm(dr.el);
      c.name = U.cleanI18n(f.name); c.description = U.cleanI18n(f.description);
      c.key = String(f.key || "").toLowerCase().replace(/[^a-z0-9_-]/g, "") || c.id.replace(/^cat_/, "");
      c.status = f.status; c.visibility = f.visibility; c.image = String(f.image || "").trim() || null;
      U.setErr(dr.el, "name", !c.name.de);
      if (!c.name.de) { U.toast(t("err_fix_form"), "bad"); return; }
      Z.stamp(c, isNew);
      if (store.commit(function (d) {
        if (isNew) d.categories.push(c); else { var i = d.categories.findIndex(function (x) { return x.id === c.id; }); d.categories[i] = c; }
        d.products.forEach(function (p) { if (assigned[p.id]) p.categoryId = c.id; else if (p.categoryId === c.id) p.categoryId = null; });
      }, "category.saved", { id: c.id, name: c.name.de })) { U.toast(t("saved")); dr.dirty = false; dr.close(); tbl.redraw(); }
    }
  }

  /* ===================== BRANDS ===================== */
  var brState = { q: "", sort: "sort", dir: 1, page: 0, filters: {} };
  Z.views.brands = {
    render: function (root) {
      root.innerHTML = Z.pageHead({ icon: "brands", eyebrow: t("grp_catalog"), title: t("nav_brands"), sub: t("brand_sub"), actions: '<button class="btn btn-primary" data-new>' + icon("plus", 16) + esc(t("brand_new")) + "</button>" }) +
        '<div class="notice info" style="margin-bottom:16px">' + icon("info", 16) + "<span>" + esc(t("brand_sub")) + '</span></div><div id="bt"></div>';
      var tbl = Z.table(U.$("#bt", root), {
        state: brState,
        rows: function () { return store.list("brands"); },
        searchText: function (b) { return b.name; },
        onRow: function (id) { brandEditor(id, tbl); },
        rowClass: function (b) { return b.status !== "active" ? "inactive" : ""; },
        emptyAction: '<button class="btn btn-primary btn-sm" data-new>' + icon("plus", 14) + esc(t("brand_new")) + "</button>", emptyIcon: "brands",
        columns: [
          { key: "name", label: t("name"), main: true, sortVal: function (b) { return b.name.toLowerCase(); }, render: function (b) { return '<div class="cell-prod">' + U.thumb({ image: b.logo, appearance: { color: "#3b2a5a", icon: b.name.charAt(0) } }) + "<div><b>" + esc(b.name) + "</b><small>" + (b.demo ? esc(t("brand_demo")) : "") + "</small></div></div>"; } },
          { key: "desc", label: t("description"), render: function (b) { return '<span class="muted">' + esc(U.tx(b.description) || "–") + "</span>"; } },
          { key: "n", label: t("nav_products"), cls: "r", sortVal: function (b) { return brandCount(b.id); }, render: function (b) { return '<span class="num">' + brandCount(b.id) + "</span>"; } },
          { key: "status", label: t("status"), render: function (b) { return U.statusBadge(b.status); } },
          { key: "sort", label: "", cls: "act", sortVal: function (b) { return b.sort || 0; }, render: function (b) { return '<button class="btn btn-ghost btn-icon btn-sm" data-bdel="' + esc(b.id) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 15) + "</button>"; } }
        ]
      });
      root.addEventListener("click", function (e) {
        if (e.target.closest("[data-new]")) brandEditor(null, tbl);
        var d = e.target.closest("[data-bdel]");
        if (d) {
          var b = store.byId("brands", d.dataset.bdel);
          U.confirm({ title: t("confirm_delete_title"), text: t("confirm_delete_text", { name: b.name }), ok: t("delete") }).then(function (y) {
            if (!y) return;
            if (store.commit(function (dd) { dd.brands = dd.brands.filter(function (x) { return x.id !== b.id; }); dd.products.forEach(function (p) { if (p.brandId === b.id) p.brandId = null; }); }, "brand.deleted", { id: b.id, name: b.name })) { U.toast(t("deleted")); tbl.redraw(); }
          });
        }
      });
    }
  };
  function brandCount(id) { return store.list("products").filter(function (p) { return p.brandId === id; }).length; }
  function brandEditor(id, tbl) {
    var orig = id ? store.byId("brands", id) : null, isNew = !orig;
    var b = orig ? S.clone(orig) : { id: S.uid("brd"), name: "", description: {}, logo: null, status: "active", visibility: "both", sort: store.list("brands").length + 1 };
    var prods = store.list("products"), assigned = {};
    prods.forEach(function (p) { if (p.brandId === b.id) assigned[p.id] = true; });
    var dr = U.drawer({ title: isNew ? t("brand_new") : b.name, narrow: true, onSave: save });
    dr.main.innerHTML = '<div class="fsec">' + U.field({ name: "name", label: t("name"), value: b.name, required: true, maxlength: 60 }) + U.i18nFields("description", t("description"), b.description, { multiline: true, rows: 2, maxlength: 300 }) +
      U.field({ name: "status", label: t("status"), type: "select", value: b.status, options: [["active", t("active")], ["inactive", t("inactive")]] }) +
      '<div class="lbl-t">' + esc(t("brand_logo")) + "</div>" + Z.imagePicker("logo", b.logo) + "</div>" +
      '<div class="fsec"><h4>' + esc(t("assign_products")) + '</h4><div class="chips-pick" style="max-height:260px;overflow:auto">' + prods.map(function (p) { return '<label class="chip-check' + (assigned[p.id] ? " on" : "") + '"><input type="checkbox" data-asg="' + esc(p.id) + '"' + (assigned[p.id] ? " checked" : "") + ">" + esc(L.productName(p)) + "</label>"; }).join("") + "</div></div>";
    dr.el.addEventListener("change", function (e) { var x = e.target.closest("[data-asg]"); if (x) { assigned[x.dataset.asg] = x.checked; x.parentElement.classList.toggle("on", x.checked); } });
    U.bindLangTabs(dr.el); Z.bindImagePicker(dr.el);
    function save() {
      var f = U.readForm(dr.el);
      b.name = String(f.name || "").trim(); b.description = U.cleanI18n(f.description); b.status = f.status; b.logo = String(f.logo || "").trim() || null;
      U.setErr(dr.el, "name", !b.name);
      if (!b.name) { U.toast(t("err_fix_form"), "bad"); return; }
      delete b.demo;
      Z.stamp(b, isNew);
      if (store.commit(function (d) {
        if (isNew) d.brands.push(b); else { var i = d.brands.findIndex(function (x) { return x.id === b.id; }); d.brands[i] = b; }
        d.products.forEach(function (p) { if (assigned[p.id]) p.brandId = b.id; else if (p.brandId === b.id) p.brandId = null; });
      }, "brand.saved", { id: b.id, name: b.name })) { U.toast(t("saved")); dr.dirty = false; dr.close(); tbl.redraw(); }
    }
  }

  /* ===================== ZAPFZONE RANGE IMPORT =====================
   * Reads the range the app ships (zapfzone-app/catalog/zz-catalog.js, same origin) and adds
   * missing categories, brands and products. Existing records are never overwritten.
   * Prices, EAN, stock and deposit stay null: they are entered here when real data exists. */
  var APP_BASE = "../zapfzone-app/";
  function loadRange() {
    return fetch(APP_BASE + "catalog/zz-catalog.js", { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.text(); })
      .then(function (txt) { var i = txt.indexOf("window.ZZ_CATALOG="); if (i < 0) throw new Error("format"); var j = txt.lastIndexOf(";"); return JSON.parse(txt.slice(i + 18, j > i ? j : undefined)); });
  }
  function slug(s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "x"; }
  Z.importCatalog = function (after) {
    loadRange().then(function (range) {
      var have = {}; store.list("products").forEach(function (p) { have[p.id] = 1; if (p.legacyIds && p.legacyIds.app) have[p.legacyIds.app] = 1; });
      var todo = (range.products || []).filter(function (r) { return !have[r.product_id] && !have["prd_" + r.product_id]; });
      if (!todo.length) { U.toast(t("cat_import_none")); return; }
      U.confirm({ title: t("cat_import"), text: t("cat_import_q", { n: todo.length }), ok: t("cat_import"), tone: "info" }).then(function (y) {
        if (!y) return;
        var now = new Date().toISOString();
        var ok = store.commit(function (d) {
          var catByKey = {}; d.categories.forEach(function (c) { catByKey[c.key || (c.legacyKeys && c.legacyKeys.app) || c.id] = c; if (c.legacyKeys && c.legacyKeys.app) catByKey[c.legacyKeys.app] = c; });
          (range.categories || []).forEach(function (c) {
            var ex = catByKey[c.key];
            if (ex) { if (!ex.name || !ex.name.de || ex.updatedBy === "seed") { ex.name = c.name; ex.description = c.description || ex.description; } return; }
            var nc = { id: "cat_" + c.key, key: c.key, legacyKeys: { app: c.key }, name: c.name, description: c.description || {}, image: null, visibility: c.key === "tabak" ? "app" : "both", status: "active", sort: c.sort, createdAt: now, updatedAt: now, updatedBy: "catalog-import" };
            d.categories.push(nc); catByKey[c.key] = nc;
          });
          var brandByName = {}; d.brands.forEach(function (b) { brandByName[String(b.name).toLowerCase()] = b; });
          todo.forEach(function (r) {
            var bn = String(r.brand || "").toLowerCase(), b = brandByName[bn];
            if (!b && r.brand) { b = { id: "brd_" + slug(r.brand), name: r.brand, description: {}, logo: null, status: "active", visibility: "both", sort: d.brands.length + 1, createdAt: now, updatedAt: now, updatedBy: "catalog-import" }; d.brands.push(b); brandByName[bn] = b; }
            var cat = catByKey[r.category];
            var src = r.image_source ? [r.image_source.provider, r.image_source.barcode, r.image_source.url].filter(Boolean).join(" · ") : null;
            d.products.push({
              id: "prd_" + r.product_id, sku: r.sku, legacyIds: { app: r.product_id }, catalogId: r.product_id,
              name: { de: r.name }, shortDescription: {}, description: r.description || {},
              brandId: b ? b.id : null, categoryId: cat ? cat.id : null, subcategory: r.subcategory || null, flavour: r.flavour || null,
              unit: r.volume || r.weight || r.unit_label || "", packaging: r.packaging_type || null, countryOfOrigin: r.country_of_origin || null,
              image: r.image ? APP_BASE + r.image : null, gallery: [], imageSource: src, imageLicense: r.image_license || null,
              price: r.price, salePrice: null, basePrice: null, purchasePrice: null, deposit: r.deposit, ean: r.ean || null,
              availability: "in_stock", stock: r.stock, featured: !!r.is_featured, isNew: false, specialOffer: false, tags: [],
              alcohol: (r.age_restriction || 0) > 0, ageRestriction: r.age_restriction || 0, tier: r.tier || "core",
              publication: "published", status: r.is_active === false ? "inactive" : "active", visibility: "app",
              appearance: { kind: r.packaging_type || null, color: "#A855F7", icon: null }, attributes: r.country_of_origin ? { country: r.country_of_origin } : {},
              popularity: r.is_featured ? 10 : 5, sort: r.sort || 0, createdAt: now, updatedAt: now, updatedBy: "catalog-import"
            });
          });
        }, "catalog.imported", { n: todo.length });
        if (ok) { U.toast(t("cat_import_done", { n: todo.length })); after && after(); }
      });
    }).catch(function () { U.toast(t("cat_import_fail"), "bad"); });
  };
})();
