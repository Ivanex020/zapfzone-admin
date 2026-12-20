/* Website Manager, App Manager, Banners, Events, Notifications */
(function () {
  "use strict";
  var S = window.ZZShared, I = window.ZZI18N, U = window.ZZUI, Z = window.ZZ, t = I.t, esc = U.esc, icon = U.icon;
  var store = Z.store, L = Z.L;
  var SECTIONS = ["sortiment", "gluecksrad", "finder", "stammkarte", "kiosk", "offers", "about", "challenge", "location", "contact", "quiz"];
  var ACTIVITIES = ["wheel", "reaction", "quiz", "dailyChallenge", "missions", "events"];

  function card(title, body, opts) {
    opts = opts || {};
    return '<section class="card"' + (opts.id ? ' id="' + opts.id + '"' : "") + '><div class="card-head"><div><h3>' + esc(title) + "</h3>" + (opts.sub ? '<div class="sub">' + esc(opts.sub) + "</div>" : "") + "</div>" + (opts.actions || "") + '</div><div class="card-body card-pad">' + body + "</div></section>";
  }
  function saveBar(id) {
    return '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:4px"><span class="faint" data-dirty-note hidden style="font-size:12px">' + esc(t("unsaved_text")) + '</span><button class="btn" data-reset-form>' + esc(t("cancel")) + '</button><button class="btn btn-primary" data-save-form="' + id + '">' + icon("check", 16) + esc(t("save_changes")) + "</button></div>";
  }
  function markDirty(root, on) {
    U.$$("[data-dirty-note]", root).forEach(function (n) { n.hidden = !on; });
    Z.ui.formDirty = !!on;
  }

  /* ===================== BANNERS (shared editor) ===================== */
  function bannerList(placement) {
    var list = store.list("banners").filter(function (b) { return b.placement === placement; }).sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    if (!list.length) return U.empty(t("no_results"), t("empty_text"), "", "image");
    return '<div class="list">' + list.map(function (b, i) {
      var url = b.image ? S.imageURLSync(b.image) : null;
      return '<div class="li' + (b.status !== "active" ? " inactive" : "") + '"><span class="thumb" style="background:' + (url ? "url(" + esc(url) + ") center/cover" : esc(b.gradient || "linear-gradient(150deg,#6d28d9,#09080D)")) + '"></span><div class="grow"><b>' + esc(U.tx(b.title) || t("untitled")) + "</b><small>" + esc(U.tx(b.text) || "") + "</small></div>" +
        U.platBadge(b.visibility) + " " + U.statusBadge(b.status) +
        '<button class="btn btn-ghost btn-icon btn-sm" data-bup="' + esc(b.id) + '" aria-label="↑"' + (i === 0 ? " disabled" : "") + ">" + icon("up", 15) + "</button>" +
        '<button class="btn btn-ghost btn-icon btn-sm" data-btog="' + esc(b.id) + '" aria-label="' + esc(b.status === "active" ? t("deactivate") : t("activate")) + '" title="' + esc(b.status === "active" ? t("deactivate") : t("activate")) + '">' + icon("power", 15) + "</button>" +
        '<button class="btn btn-ghost btn-icon btn-sm" data-bedit="' + esc(b.id) + '" aria-label="' + esc(t("edit")) + '">' + icon("edit", 15) + "</button>" +
        '<button class="btn btn-ghost btn-icon btn-sm" data-bdel="' + esc(b.id) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 15) + "</button></div>";
    }).join("") + "</div>";
  }
  function bindBannerList(root, placement, redraw) {
    root.addEventListener("click", function (e) {
      var a;
      if ((a = e.target.closest("[data-badd]")) && a.dataset.badd === placement) { bannerEditor(null, placement, redraw); return; }
      if ((a = e.target.closest("[data-bedit]"))) { bannerEditor(a.dataset.bedit, placement, redraw); return; }
      if ((a = e.target.closest("[data-btog]"))) {
        var b = store.byId("banners", a.dataset.btog); if (!b || b.placement !== placement) return;
        var ns = b.status === "active" ? "inactive" : "active";
        if (store.commit(function (d) { var x = d.banners.find(function (q) { return q.id === b.id; }); x.status = ns; Z.stamp(x); }, "banner.updated", { id: b.id, name: U.tx(b.title), status: ns })) { U.toast(t("saved")); redraw(); }
        return;
      }
      if ((a = e.target.closest("[data-bup]"))) {
        var bb = store.byId("banners", a.dataset.bup); if (!bb || bb.placement !== placement) return;
        if (store.commit(function (d) {
          var l = d.banners.filter(function (q) { return q.placement === placement; }).sort(function (x, y) { return (x.sort || 0) - (y.sort || 0); });
          var i = l.findIndex(function (q) { return q.id === bb.id; }); if (i <= 0) return false;
          var tmp = l[i - 1]; l[i - 1] = l[i]; l[i] = tmp; l.forEach(function (q, k) { q.sort = k + 1; });
        }, "banner.reordered", { id: bb.id, name: U.tx(bb.title) })) redraw();
        return;
      }
      if ((a = e.target.closest("[data-bdel]"))) {
        var bd = store.byId("banners", a.dataset.bdel); if (!bd || bd.placement !== placement) return;
        U.confirm({ title: t("confirm_delete_title"), text: t("confirm_delete_text", { name: U.tx(bd.title) }), ok: t("delete") }).then(function (y) {
          if (y && store.commit(function (d) { d.banners = d.banners.filter(function (q) { return q.id !== bd.id; }); }, "banner.deleted", { id: bd.id, name: U.tx(bd.title) })) { U.toast(t("deleted")); redraw(); }
        });
      }
    });
  }
  function bannerEditor(id, placement, done) {
    var orig = id ? store.byId("banners", id) : null, isNew = !orig;
    var maxSort = store.list("banners").filter(function (b) { return b.placement === placement; }).reduce(function (m, b) { return Math.max(m, b.sort || 0); }, 0);
    var b = orig ? S.clone(orig) : { id: S.uid("ban"), placement: placement, title: {}, text: {}, ctaLabel: {}, ctaTarget: "", image: null, gradient: "linear-gradient(150deg,#6d28d9,#09080D 70%)", sort: maxSort + 1, startsAt: null, endsAt: null, visibility: placement === "website-top" ? "website" : "app", status: "active" };
    var dr = U.drawer({ title: isNew ? t("banner_new") : U.tx(b.title), onSave: save, onInput: pv });
    var isApp = placement === "app-home";
    dr.main.innerHTML = '<div class="notice info">' + icon("info", 16) + "<span>" + esc(t(isApp ? "pl_app_home" : "pl_website_top")) + "</span></div>" +
      '<div class="fsec"><h4><span class="n">1</span>' + esc(t("sec_texts")) + "</h4>" + U.i18nFields("title", t("title"), b.title, { required: true, maxlength: 60 }) + U.i18nFields("text", t("description"), b.text, { multiline: true, rows: 2, maxlength: 160 }) +
      (isApp ? "" : U.i18nFields("ctaLabel", t("f_cta_label"), b.ctaLabel, { maxlength: 30 }) + U.field({ name: "ctaTarget", label: t("f_cta_target"), value: b.ctaTarget, optional: true, placeholder: "#offers" })) + "</div>" +
      (isApp ? '<div class="fsec"><h4><span class="n">2</span>' + esc(t("sec_media")) + "</h4>" + Z.imagePicker("image", b.image) + U.field({ name: "gradient", label: t("f_gradient"), value: b.gradient || "", optional: true, help: t("f_gradient_help") }) + "</div>" : "") +
      '<div class="fsec"><h4><span class="n">' + (isApp ? 3 : 2) + "</span>" + esc(t("f_period")) + '</h4><div class="grid-2">' + U.field({ name: "startsAt", label: t("f_start"), type: "date", value: b.startsAt || "", optional: true }) + U.field({ name: "endsAt", label: t("f_end"), type: "date", value: b.endsAt || "", optional: true, error: t("err_invalid") }) + "</div></div>";
    dr.side.innerHTML = '<div class="fsec"><h4>' + esc(t("sec_publishing")) + "</h4>" + U.field({ name: "status", label: t("status"), type: "select", value: b.status, options: [["active", t("active")], ["inactive", t("inactive")]] }) + "</div>" +
      '<div class="lbl-t">' + esc(t("live_preview")) + '</div><div id="bpv"></div>';
    U.bindSegs(dr.el); U.bindLangTabs(dr.el); Z.bindImagePicker(dr.el, pv);
    function collect() {
      var f = U.readForm(dr.el), o = S.clone(b);
      o.title = U.cleanI18n(f.title); o.text = U.cleanI18n(f.text);
      if (!isApp) { o.ctaLabel = U.cleanI18n(f.ctaLabel); o.ctaTarget = String(f.ctaTarget || "").trim(); }
      else { o.image = String(f.image || "").trim() || null; o.gradient = String(f.gradient || "").trim() || b.gradient; }
      o.startsAt = f.startsAt || null; o.endsAt = f.endsAt || null; o.status = f.status;
      return o;
    }
    function pv() { var o = collect(); U.$("#bpv", dr.el).innerHTML = Z.sim.frame(t(isApp ? "pv_sim_app" : "pv_sim_website"), isApp ? "app" : "website", o.status === "active" ? Z.sim.banner(o) : '<div class="m-hidden">' + esc(t("pv_hidden_here")) + "</div>"); }
    pv();
    function save() {
      var o = collect(), bad = false;
      U.$$(".field.err", dr.el).forEach(function (x) { x.classList.remove("err"); });
      if (!o.title.de) { U.setErr(dr.el, "title", true); bad = true; }
      if (o.gradient && /[;{}<>]|url\s*\(/i.test(o.gradient)) { U.setErr(dr.el, "gradient", true, t("err_invalid")); bad = true; }
      if (o.startsAt && o.endsAt && o.endsAt < o.startsAt) { U.setErr(dr.el, "endsAt", true); bad = true; }
      if (bad) { U.toast(t("err_fix_form"), "bad"); return; }
      Z.stamp(o, isNew);
      if (store.commit(function (d) { if (isNew) d.banners.push(o); else d.banners[d.banners.findIndex(function (x) { return x.id === o.id; })] = o; }, isNew ? "banner.created" : "banner.updated", { id: o.id, name: o.title.de })) {
        U.toast(t("saved")); dr.dirty = false; dr.close(); done && done();
      }
    }
  }

  /* ===================== WEBSITE MANAGER ===================== */
  Z.views.website = {
    render: function (root) {
      var c = store.doc.websiteContent;
      root.innerHTML = Z.pageHead({ icon: "website", eyebrow: t("grp_content"), title: t("nav_website"), sub: t("wm_sub"), actions: '<a class="btn" href="../zapfzone/" target="_blank" rel="noopener">' + icon("ext", 15) + esc(t("open_website")) + "</a>" }) +
        '<div class="cols-12"><div class="span-7 stack" id="wmForm">' +
        card(t("wm_hero"), '<div class="notice info" style="margin-bottom:12px">' + icon("info", 16) + "<span>" + esc(t("wm_empty_keeps")) + "</span></div>" +
          U.i18nFields("hero.kicker", t("wm_kicker"), c.hero && c.hero.kicker, { maxlength: 80 }) + U.i18nFields("hero.copy", t("wm_copy"), c.hero && c.hero.copy, { multiline: true, rows: 3, maxlength: 280 }) + U.i18nFields("hero.cta", t("wm_cta"), c.hero && c.hero.cta, { maxlength: 30 })) +
        card(t("wm_announcement"), '<div id="wmBan"></div>', { sub: t("pl_website_top"), actions: '<button class="btn btn-sm" data-badd="website-top">' + icon("plus", 14) + esc(t("banner_new")) + "</button>" }) +
        card(t("wm_offers"), U.i18nFields("offersSection.title", t("title"), c.offersSection && c.offersSection.title, { maxlength: 60, help: t("wm_empty_keeps") }) + U.i18nFields("offersSection.sub", t("description"), c.offersSection && c.offersSection.sub, { maxlength: 160 }) +
          '<div class="stack" style="gap:10px;margin-top:6px">' + U.sw("showExampleOffers", t("wm_example_offers"), c.showExampleOffers !== false) + U.sw("showPricesInKiosk", t("wm_kiosk_prices"), c.showPricesInKiosk === true) + "</div>" +
          '<div class="help" style="margin-top:10px">' + esc(t("wm_offers_help")) + ' <a href="#/promotions">' + esc(t("nav_promotions")) + '</a> · <a href="#/events">' + esc(t("nav_events")) + "</a></div>") +
        card(t("wm_sections"), '<div class="grid-2" style="gap:10px">' + SECTIONS.map(function (s) { return U.sw("sections." + s, t("sec_" + s), !c.sections || c.sections[s] !== false); }).join("") + '</div><div class="help" style="margin-top:10px">' + esc(t("wm_sections_help")) + "</div>") +
        card(t("wm_contact"), '<div class="grid-2">' + U.field({ name: "contact.email", label: t("wm_email"), type: "email", value: c.contact && c.contact.email, optional: true, error: t("err_invalid") }) + "</div>" +
          '<div class="lbl-t">' + esc(t("wm_social")) + '</div><div class="grid-3">' + ["instagram", "tiktok", "facebook"].map(function (s) { return U.field({ name: "social." + s, label: s.charAt(0).toUpperCase() + s.slice(1), value: c.social && c.social[s], optional: true, placeholder: "https://…", error: t("err_invalid") }); }).join("") + "</div>" +
          U.i18nFields("footerNote", t("wm_footer"), c.footerNote, { maxlength: 160 })) +
        saveBar("website") +
        '</div><div class="span-5"><div class="sticky-pv" id="wmPv"></div></div></div>';
      var form = U.$("#wmForm", root);
      U.bindLangTabs(form);
      function drawBan() { U.$("#wmBan", root).innerHTML = bannerList("website-top"); }
      drawBan();
      bindBannerList(root, "website-top", function () { drawBan(); reloadPv(); });
      Z.preview(U.$("#wmPv", root), { allowed: ["website-desktop", "website-mobile"] });
      function reloadPv() { var r = U.$("#wmPv [data-pr]", root); if (r) r.click(); }
      markDirty(root, false);
      form.addEventListener("input", function (e) { if (!e.target.closest("#wmBan")) markDirty(root, true); });
      form.addEventListener("change", function (e) { if (!e.target.closest("#wmBan")) markDirty(root, true); });
      U.$("[data-reset-form]", root).addEventListener("click", function () { markDirty(root, false); Z.render(); });
      U.$('[data-save-form="website"]', root).addEventListener("click", function () {
        var f = U.readForm(form), bad = false;
        U.$$(".field.err", form).forEach(function (x) { x.classList.remove("err"); });
        var email = String((f.contact && f.contact.email) || "").trim();
        if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { U.setErr(form, "contact.email", true); bad = true; }
        ["instagram", "tiktok", "facebook"].forEach(function (s) { var v = String(f.social[s] || "").trim(); if (v && !/^https:\/\/[^\s<>"]+$/.test(v)) { U.setErr(form, "social." + s, true); bad = true; } });
        if (bad) { U.toast(t("err_fix_form"), "bad"); return; }
        var sections = {}; SECTIONS.forEach(function (s) { sections[s] = !!f.sections[s]; });
        if (store.commit(function (d) {
          var w = d.websiteContent;
          w.hero = { kicker: U.cleanI18n(f.hero.kicker), copy: U.cleanI18n(f.hero.copy), cta: U.cleanI18n(f.hero.cta) };
          w.offersSection = { title: U.cleanI18n(f.offersSection.title), sub: U.cleanI18n(f.offersSection.sub) };
          w.showExampleOffers = !!f.showExampleOffers; w.showPricesInKiosk = !!f.showPricesInKiosk;
          w.sections = sections;
          w.contact = { email: email };
          w.social = { instagram: String(f.social.instagram || "").trim(), tiktok: String(f.social.tiktok || "").trim(), facebook: String(f.social.facebook || "").trim() };
          w.footerNote = U.cleanI18n(f.footerNote);
          w.updatedAt = new Date().toISOString(); w.updatedBy = Z.adminName();
        }, "website.content", { name: t("nav_website") })) { U.toast(t("saved")); markDirty(root, false); reloadPv(); }
      });
    }
  };

  /* ===================== APP MANAGER ===================== */
  function productPicker(name, ids) {
    var prods = store.list("products").filter(function (p) { return p.visibility !== "website"; });
    return '<div class="pp" data-pp="' + name + '"><ol class="pp-list">' + ids.map(function (id, i) {
      var p = L.product(id); if (!p) return "";
      return '<li class="li" style="padding:8px 4px" data-id="' + esc(id) + '"><span class="rank">' + (i + 1) + "</span>" + U.thumb(p) + '<div class="grow"><b>' + esc(L.productName(p)) + "</b><small>" + esc(L.catName(p.categoryId)) + (p.status !== "active" || p.visibility === "website" ? " · " + esc(t("pv_hidden_here")) : "") + '</small></div><button type="button" class="btn btn-ghost btn-icon btn-sm" data-ppup aria-label="↑"' + (i === 0 ? " disabled" : "") + ">" + icon("up", 15) + '</button><button type="button" class="btn btn-ghost btn-icon btn-sm" data-pprm aria-label="' + esc(t("remove")) + '">' + icon("x", 15) + "</button></li>";
    }).join("") + '</ol><div class="row" style="margin-top:8px"><select class="select" data-ppadd aria-label="' + esc(t("add")) + '"><option value="">+ ' + esc(t("add_product")) + "</option>" + prods.filter(function (p) { return ids.indexOf(p.id) < 0; }).map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(L.productName(p)) + "</option>"; }).join("") + "</select></div></div>";
  }
  Z.views.app = {
    render: function (root) {
      var c = store.doc.appContent;
      var st = { featured: (c.featuredProductIds || []).slice(), recommended: (c.recommendedProductIds || []).slice() };
      root.innerHTML = Z.pageHead({ icon: "app", eyebrow: t("grp_content"), title: t("nav_app"), sub: t("am_sub"), actions: '<a class="btn" href="../zapfzone-app/" target="_blank" rel="noopener">' + icon("ext", 15) + esc(t("open_app")) + "</a>" }) +
        '<div class="cols-12"><div class="span-7 stack" id="amForm">' +
        card(t("am_home_hero"), '<div class="notice info" style="margin-bottom:12px">' + icon("info", 16) + "<span>" + esc(t("am_empty_keeps")) + "</span></div>" + U.i18nFields("homeHero.title", t("title"), c.homeHero && c.homeHero.title, { maxlength: 60 }) + U.i18nFields("homeHero.text", t("description"), c.homeHero && c.homeHero.text, { maxlength: 160 })) +
        card(t("am_banners"), '<div id="amBan"></div>', { sub: t("pl_app_home"), actions: '<button class="btn btn-sm" data-badd="app-home">' + icon("plus", 14) + esc(t("banner_new")) + "</button>" }) +
        card(t("am_featured"), '<div id="ppF"></div><div class="help">' + esc(t("am_featured_hint")) + "</div>") +
        card(t("am_recommended"), '<div id="ppR"></div><div class="help">' + esc(t("am_recommended_hint")) + "</div>") +
        card(t("am_announcement"), U.sw("announcement.active", t("active"), c.announcement && c.announcement.active) + '<div style="margin-top:12px">' + U.i18nFields("announcement.title", t("title"), c.announcement && c.announcement.title, { maxlength: 60 }) + U.i18nFields("announcement.text", t("description"), c.announcement && c.announcement.text, { multiline: true, rows: 2, maxlength: 240 }) + "</div>") +
        card(t("am_prices"), U.sw("showPrices", t("am_show_prices"), c.showPrices === true) + '<div class="help" style="margin-top:10px">' + esc(t("am_prices_help")) + "</div>") +
        card(t("am_activities"), '<div class="grid-2" style="gap:10px">' + ACTIVITIES.map(function (a) { return U.sw("activities." + a, t("act_" + a), !c.activities || c.activities[a] !== false); }).join("") + '</div><div class="help" style="margin-top:10px">' + esc(t("am_activities_help")) + '</div><div class="help">' + esc(t("am_events_link")) + ' <a href="#/events">' + esc(t("nav_events")) + "</a> · " + esc(t("am_notif_link")) + ' <a href="#/notifications">' + esc(t("nav_notifications")) + "</a></div>") +
        saveBar("app") +
        '</div><div class="span-5"><div class="sticky-pv" id="amPv"></div></div></div>';
      var form = U.$("#amForm", root);
      U.bindLangTabs(form);
      function drawPP() { U.$("#ppF", root).innerHTML = productPicker("featured", st.featured); U.$("#ppR", root).innerHTML = productPicker("recommended", st.recommended); }
      function drawBan() { U.$("#amBan", root).innerHTML = bannerList("app-home"); }
      drawPP(); drawBan();
      bindBannerList(root, "app-home", function () { drawBan(); reloadPv(); });
      form.addEventListener("click", function (e) {
        var pp = e.target.closest("[data-pp]"); if (!pp) return;
        var arr = st[pp.dataset.pp], li = e.target.closest("li[data-id]");
        if (e.target.closest("[data-pprm]") && li) { arr.splice(arr.indexOf(li.dataset.id), 1); drawPP(); markDirty(root, true); }
        if (e.target.closest("[data-ppup]") && li) { var i = arr.indexOf(li.dataset.id); if (i > 0) { arr.splice(i, 1); arr.splice(i - 1, 0, li.dataset.id); drawPP(); markDirty(root, true); } }
      });
      form.addEventListener("change", function (e) {
        var sel = e.target.closest("[data-ppadd]");
        if (sel) { var pp = sel.closest("[data-pp]"); if (sel.value && st[pp.dataset.pp].length < 12) st[pp.dataset.pp].push(sel.value); drawPP(); }
        if (!e.target.closest("#amBan")) markDirty(root, true);
      });
      form.addEventListener("input", function (e) { if (!e.target.closest("#amBan") && !e.target.closest("[data-pp]")) markDirty(root, true); });
      Z.preview(U.$("#amPv", root), { allowed: ["app-mobile", "app-desktop"] });
      function reloadPv() { var r = U.$("#amPv [data-pr]", root); if (r) r.click(); }
      markDirty(root, false);
      U.$("[data-reset-form]", root).addEventListener("click", function () { markDirty(root, false); Z.render(); });
      U.$('[data-save-form="app"]', root).addEventListener("click", function () {
        var f = U.readForm(form);
        var acts = {}; ACTIVITIES.forEach(function (a) { acts[a] = !!f.activities[a]; });
        if (f.announcement.active && !U.cleanI18n(f.announcement.title).de) { U.setErr(form, "announcement.title", true); U.toast(t("err_fix_form"), "bad"); return; }
        if (store.commit(function (d) {
          var a = d.appContent;
          a.homeHero = { title: U.cleanI18n(f.homeHero.title), text: U.cleanI18n(f.homeHero.text) };
          a.featuredProductIds = st.featured.slice(); a.recommendedProductIds = st.recommended.slice();
          var prevAnn = a.announcement || {};
          a.announcement = { active: !!f.announcement.active, title: U.cleanI18n(f.announcement.title), text: U.cleanI18n(f.announcement.text), id: prevAnn.id || S.uid("ann") };
          if (JSON.stringify([prevAnn.title, prevAnn.text, prevAnn.active]) !== JSON.stringify([a.announcement.title, a.announcement.text, a.announcement.active])) a.announcement.id = S.uid("ann");
          a.activities = acts;
          a.showPrices = !!f.showPrices;
          a.updatedAt = new Date().toISOString(); a.updatedBy = Z.adminName();
        }, "app.content", { name: t("nav_app") })) { U.toast(t("saved")); markDirty(root, false); reloadPv(); }
      });
    }
  };

  /* ===================== EVENTS ===================== */
  var evState = { q: "", sort: "date", dir: 1, page: 0, filters: { when: "upcoming" } };
  Z.views.events = {
    render: function (root, params) {
      var today = S.berlinDay();
      root.innerHTML = Z.pageHead({ icon: "events", eyebrow: t("grp_content"), title: t("nav_events"), sub: t("ev_sub"), actions: '<a class="btn btn-primary" href="#/events/new">' + icon("plus", 16) + esc(t("ev_new")) + "</a>" }) +
        '<div class="notice info" style="margin-bottom:16px">' + icon("info", 16) + "<span>" + esc(t("ev_where_web")) + " · " + esc(t("ev_where_app")) + '</span></div><div id="evt"></div>';
      var tbl = Z.table(U.$("#evt", root), {
        state: evState,
        rows: function () { return store.list("events"); },
        searchText: function (e) { return U.tx(e.title) + " " + U.tx(e.category) + " " + U.tx(e.location); },
        filtersHTML: '<select class="select rt-filter" data-f="when" aria-label="' + esc(t("date")) + '"><option value="">' + esc(t("all")) + '</option><option value="upcoming">' + esc(t("ev_upcoming")) + '</option><option value="past">' + esc(t("ev_past")) + "</option></select>" +
          '<select class="select rt-filter" data-f="vis" aria-label="' + esc(t("platform")) + '"><option value="">' + esc(t("platform")) + ": " + esc(t("all")) + '</option><option value="website">' + esc(t("website_only")) + '</option><option value="app">' + esc(t("app_only")) + '</option><option value="both">' + esc(t("both")) + "</option></select>",
        filter: function (e, f) {
          if (f.when === "upcoming" && e.date && e.date < today) return false;
          if (f.when === "past" && !(e.date && e.date < today)) return false;
          return !f.vis || e.visibility === f.vis;
        },
        rowClass: function (e) { return e.status !== "active" || (e.date && e.date < today) ? "inactive" : ""; },
        onRow: function (id) { Z.go("events/" + id); },
        emptyAction: '<a class="btn btn-primary btn-sm" href="#/events/new">' + icon("plus", 14) + esc(t("ev_new")) + "</a>", emptyIcon: "events",
        columns: [
          { key: "title", label: t("title"), main: true, sortVal: function (e) { return U.tx(e.title); }, render: function (e) { var url = e.image ? S.imageURLSync(e.image) : null; return '<div class="cell-prod"><span class="thumb" style="' + (url ? "background:url(" + esc(url) + ") center/cover" : "background:linear-gradient(160deg,#7c3aed,#2a1148)") + '">' + (url ? "" : icon("events", 16)) + "</span><div><b>" + esc(U.tx(e.title) || t("untitled")) + "</b><small>" + esc(U.tx(e.category) || "") + "</small></div></div>"; } },
          { key: "date", label: t("date"), sortVal: function (e) { return (e.date || "9999") + (e.time || ""); }, render: function (e) { return '<span class="nowrap">' + esc(e.date ? U.fmtDate(e.date + "T12:00:00") : "–") + (e.time ? " · " + esc(e.time) : "") + "</span>"; } },
          { key: "loc", label: t("f_location"), render: function (e) { return '<span class="muted">' + esc(U.tx(e.location) || "–") + "</span>"; } },
          { key: "vis", label: t("visibility"), render: function (e) { return U.platBadge(e.visibility); } },
          { key: "status", label: t("status"), render: function (e) { return e.date && e.date < today ? '<span class="badge b-neutral">' + esc(t("ev_past")) + "</span>" : U.statusBadge(e.status); } },
          { key: "a", label: "", cls: "act", render: function (e) { return '<button class="btn btn-ghost btn-icon btn-sm" data-etog="' + esc(e.id) + '" title="' + esc(e.status === "active" ? t("deactivate") : t("activate")) + '" aria-label="' + esc(e.status === "active" ? t("deactivate") : t("activate")) + '">' + icon("power", 15) + '</button><button class="btn btn-ghost btn-icon btn-sm" data-edup="' + esc(e.id) + '" aria-label="' + esc(t("duplicate")) + '" title="' + esc(t("duplicate")) + '">' + icon("copy", 15) + '</button><button class="btn btn-ghost btn-icon btn-sm" data-edel="' + esc(e.id) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 15) + "</button>"; } }
        ]
      });
      root.addEventListener("click", function (ev) {
        var a;
        if ((a = ev.target.closest("[data-etog]"))) { var e = store.byId("events", a.dataset.etog), ns = e.status === "active" ? "inactive" : "active"; if (store.commit(function (d) { var x = d.events.find(function (q) { return q.id === e.id; }); x.status = ns; Z.stamp(x); }, "event.updated", { id: e.id, name: U.tx(e.title), status: ns })) { U.toast(t("saved")); tbl.redraw(); } }
        if ((a = ev.target.closest("[data-edup]"))) { var src = store.byId("events", a.dataset.edup), cp = S.clone(src); cp.id = S.uid("evt"); delete cp.legacyIds; cp.status = "inactive"; Object.keys(cp.title || {}).forEach(function (k) { cp.title[k] += " (2)"; }); Z.stamp(cp, true); if (store.commit(function (d) { d.events.push(cp); }, "event.duplicated", { id: cp.id, name: U.tx(cp.title) })) { U.toast(t("saved")); tbl.redraw(); } }
        if ((a = ev.target.closest("[data-edel]"))) { var ed = store.byId("events", a.dataset.edel); U.confirm({ title: t("confirm_delete_title"), text: t("confirm_delete_text", { name: U.tx(ed.title) }), ok: t("delete") }).then(function (y) { if (y && store.commit(function (d) { d.events = d.events.filter(function (q) { return q.id !== ed.id; }); }, "event.deleted", { id: ed.id, name: U.tx(ed.title) })) { U.toast(t("deleted")); tbl.redraw(); } }); }
      });
      if (params[0]) eventEditor(params[0] === "new" ? null : params[0], tbl);
    }
  };
  function eventEditor(id, tbl) {
    var orig = id ? store.byId("events", id) : null, isNew = !orig;
    if (id && !orig) { Z.go("events"); return; }
    var e = orig ? S.clone(orig) : { id: S.uid("evt"), title: {}, category: {}, description: {}, date: window.ZZSeed.addDays(S.berlinDay(), 7), time: "19:00", location: { de: "ZAPFZONE Braunschweig" }, link: "", image: null, sort: 0, visibility: "both", status: "active" };
    Z.setCrumbs([{ label: t("nav_events"), href: "#/events" }, { label: isNew ? t("ev_new") : U.tx(e.title) }]);
    var dr = U.drawer({ title: isNew ? t("ev_new") : U.tx(e.title), onSave: save, onInput: pv,
      onClose: function () { if (/^#\/events\/./.test(location.hash)) history.replaceState(null, "", "#/events"); Z.setCrumbs([{ label: t("nav_events") }]); } });
    dr.main.innerHTML = '<div class="fsec"><h4><span class="n">1</span>' + esc(t("sec_basic")) + "</h4>" + U.i18nFields("title", t("title"), e.title, { required: true, maxlength: 80 }) + U.i18nFields("category", t("category"), e.category, { maxlength: 30 }) + U.i18nFields("description", t("description"), e.description, { multiline: true, rows: 3, maxlength: 400 }) + "</div>" +
      '<div class="fsec"><h4><span class="n">2</span>' + esc(t("ev_when_where")) + '</h4><div class="grid-2">' + U.field({ name: "date", label: t("date"), type: "date", value: e.date || "", required: true }) + U.field({ name: "time", label: t("time"), type: "time", value: e.time || "19:00", required: true }) + "</div>" +
      U.i18nFields("location", t("f_location"), e.location, { maxlength: 80 }) + U.field({ name: "link", label: t("f_link"), value: e.link, optional: true, placeholder: "https://…", error: t("err_invalid") }) + "</div>" +
      '<div class="fsec"><h4><span class="n">3</span>' + esc(t("sec_media")) + "</h4>" + Z.imagePicker("image", e.image) + "</div>";
    dr.side.innerHTML = '<div class="fsec"><h4>' + esc(t("sec_publishing")) + '</h4><div class="field"><label>' + esc(t("visibility")) + "</label>" + U.visSeg("visibility", e.visibility) + "</div>" +
      U.field({ name: "status", label: t("status"), type: "select", value: e.status, options: [["active", t("active")], ["inactive", t("inactive")]] }) +
      (e.legacyIds && e.legacyIds.app ? '<div class="help">' + esc(t("legacy_ids")) + ': <span class="mono">app ' + esc(e.legacyIds.app) + "</span></div>" : "") + "</div>" +
      '<div class="lbl-t">' + esc(t("live_preview")) + '</div><div id="epv" class="stack"></div>';
    U.bindSegs(dr.el); U.bindLangTabs(dr.el); Z.bindImagePicker(dr.el, pv);
    function collect() {
      var f = U.readForm(dr.el), o = S.clone(e);
      o.title = U.cleanI18n(f.title); o.category = U.cleanI18n(f.category); o.description = U.cleanI18n(f.description); o.location = U.cleanI18n(f.location);
      o.date = f.date || null; o.time = f.time || ""; o.link = String(f.link || "").trim(); o.image = String(f.image || "").trim() || null;
      o.visibility = f.visibility; o.status = f.status;
      return o;
    }
    function pv() {
      var o = collect(), past = o.date && o.date < S.berlinDay();
      var c = function (plat) { return (o.visibility === "both" || o.visibility === plat) && o.status === "active" && !past ? Z.sim.event(o) : '<div class="m-hidden">' + esc(t("pv_hidden_here")) + "</div>"; };
      U.$("#epv", dr.el).innerHTML = Z.sim.frame(t("pv_sim_website"), "website", c("website")) + Z.sim.frame(t("pv_sim_app"), "app", c("app"));
    }
    pv();
    function save() {
      var o = collect(), bad = false;
      U.$$(".field.err", dr.el).forEach(function (x) { x.classList.remove("err"); });
      if (!o.title.de) { U.setErr(dr.el, "title", true); bad = true; }
      if (!o.date) { U.setErr(dr.el, "date", true); bad = true; }
      if (!/^\d{2}:\d{2}$/.test(o.time)) { U.setErr(dr.el, "time", true); bad = true; }
      if (o.link && !/^https:\/\/[^\s<>"]+$/.test(o.link)) { U.setErr(dr.el, "link", true); bad = true; }
      if (bad) { U.toast(t("err_fix_form"), "bad"); return; }
      Z.stamp(o, isNew);
      if (store.commit(function (d) { if (isNew) d.events.push(o); else d.events[d.events.findIndex(function (x) { return x.id === o.id; })] = o; }, isNew ? "event.created" : "event.updated", { id: o.id, name: o.title.de })) {
        U.toast(t("saved")); dr.dirty = false; dr.close(); tbl.redraw();
      }
    }
  }

  /* ===================== NOTIFICATIONS ===================== */
  var ntState = { q: "", sort: "upd", dir: -1, page: 0, filters: {} };
  var NT_TYPES = ["info", "promo", "event", "system"];
  function ntPreview(n) {
    var lang = n.language && n.language !== "all" ? n.language : I.lang();
    var title = (n.title && (n.title[lang] || n.title.de)) || t("untitled"), msg = (n.message && (n.message[lang] || n.message.de)) || "";
    var shown = function (p) { return n.visibility === "both" || n.visibility === p; };
    return Z.sim.frame(t("pv_sim_website"), "website", shown("website") ? '<div class="m-announce" style="text-align:left;background:#17131f;border:1px solid rgba(168,85,247,.4)"><b>' + esc(title) + '</b><div style="font-weight:400;opacity:.8;margin-top:2px">' + esc(msg) + "</div></div>" : '<div class="m-hidden">' + esc(t("pv_hidden_here")) + "</div>") +
      Z.sim.frame(t("pv_sim_app"), "app", shown("app") ? '<div class="li" style="padding:10px;border:1px solid var(--line);border-radius:12px"><span class="avatar" style="width:34px;height:34px">' + icon("notifications", 16) + '</span><div class="grow"><b>' + esc(title) + "</b><small>" + esc(msg) + "</small></div></div>" : '<div class="m-hidden">' + esc(t("pv_hidden_here")) + "</div>");
  }
  Z.views.notifications = {
    render: function (root, params) {
      root.innerHTML = Z.pageHead({ icon: "notifications", eyebrow: t("grp_content"), title: t("nav_notifications"), sub: t("nt_sub"), actions: U.simTag() + '<a class="btn btn-primary" href="#/notifications/new">' + icon("plus", 16) + esc(t("nt_new")) + "</a>" }) +
        '<div class="notice demo" style="margin-bottom:16px">' + icon("info", 16) + "<span>" + esc(t("nt_where")) + " " + esc(t("nt_no_push")) + '</span></div><div id="ntt"></div>';
      var tbl = Z.table(U.$("#ntt", root), {
        state: ntState,
        rows: function () { return store.list("notifications"); },
        searchText: function (n) { return U.tx(n.title) + " " + U.tx(n.message); },
        filtersHTML: '<select class="select rt-filter" data-f="status" aria-label="' + esc(t("status")) + '"><option value="">' + esc(t("status")) + ": " + esc(t("all")) + '</option><option value="published">' + esc(t("published")) + '</option><option value="draft">' + esc(t("draft")) + "</option></select>" +
          '<select class="select rt-filter" data-f="type" aria-label="' + esc(t("type")) + '"><option value="">' + esc(t("type")) + ": " + esc(t("all")) + "</option>" + NT_TYPES.map(function (x) { return '<option value="' + x + '">' + esc(t("nt_" + x)) + "</option>"; }).join("") + "</select>",
        filter: function (n, f) { return (!f.status || n.status === f.status) && (!f.type || n.type === f.type); },
        onRow: function (id) { Z.go("notifications/" + id); },
        emptyAction: '<a class="btn btn-primary btn-sm" href="#/notifications/new">' + icon("plus", 14) + esc(t("nt_new")) + "</a>", emptyIcon: "notifications",
        columns: [
          { key: "title", label: t("title"), main: true, sortVal: function (n) { return U.tx(n.title); }, render: function (n) { return "<b>" + esc(U.tx(n.title) || t("untitled")) + '</b><div class="faint" style="font-size:12px;max-width:420px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(U.tx(n.message) || "") + "</div>"; } },
          { key: "type", label: t("type"), render: function (n) { return '<span class="badge b-neutral">' + esc(t("nt_" + (n.type || "info"))) + "</span>"; } },
          { key: "lang", label: t("language"), render: function (n) { return '<span class="muted">' + esc(!n.language || n.language === "all" ? t("nt_lang_all") : I.LANG_NAMES[n.language] || n.language) + "</span>"; } },
          { key: "vis", label: t("visibility"), render: function (n) { return U.platBadge(n.visibility); } },
          { key: "status", label: t("status"), sortVal: function (n) { return n.status; }, render: function (n) { return n.status === "published" ? '<span class="badge b-good"><span class="dot"></span>' + esc(t("published")) + "</span>" : '<span class="badge b-neutral"><span class="dot"></span>' + esc(t("draft")) + "</span>"; } },
          { key: "upd", label: t("updated"), sortVal: function (n) { return n.updatedAt || ""; }, render: function (n) { return '<span class="nowrap muted">' + esc(U.relTime(n.updatedAt)) + "</span>"; } },
          { key: "a", label: "", cls: "act", render: function (n) { return '<button class="btn btn-sm" data-npub="' + esc(n.id) + '">' + esc(n.status === "published" ? t("nt_unpublish") : t("nt_publish")) + '</button><button class="btn btn-ghost btn-icon btn-sm" data-ndel="' + esc(n.id) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 15) + "</button>"; } }
        ]
      });
      root.addEventListener("click", function (ev) {
        var a;
        if ((a = ev.target.closest("[data-npub]"))) { var n = store.byId("notifications", a.dataset.npub); setPub(n, n.status !== "published", tbl.redraw); }
        if ((a = ev.target.closest("[data-ndel]"))) { var nd = store.byId("notifications", a.dataset.ndel); U.confirm({ title: t("confirm_delete_title"), text: t("confirm_delete_text", { name: U.tx(nd.title) }), ok: t("delete") }).then(function (y) { if (y && store.commit(function (d) { d.notifications = d.notifications.filter(function (q) { return q.id !== nd.id; }); }, "notification.deleted", { id: nd.id, name: U.tx(nd.title) })) { U.toast(t("deleted")); tbl.redraw(); } }); }
      });
      if (params[0]) ntEditor(params[0] === "new" ? null : params[0], tbl);
    }
  };
  function setPub(n, pub, done) {
    if (store.commit(function (d) { var x = d.notifications.find(function (q) { return q.id === n.id; }); x.status = pub ? "published" : "draft"; if (pub) x.publishedAt = new Date().toISOString(); Z.stamp(x); }, pub ? "notification.published" : "notification.unpublished", { id: n.id, name: U.tx(n.title) })) {
      U.toast(pub ? t("nt_published_toast") : t("saved")); done && done();
    }
  }
  function ntEditor(id, tbl) {
    var orig = id ? store.byId("notifications", id) : null, isNew = !orig;
    if (id && !orig) { Z.go("notifications"); return; }
    var n = orig ? S.clone(orig) : { id: S.uid("ntf"), title: {}, message: {}, type: "info", language: "all", visibility: "both", status: "draft" };
    Z.setCrumbs([{ label: t("nav_notifications"), href: "#/notifications" }, { label: isNew ? t("nt_new") : U.tx(n.title) }]);
    var dr = U.drawer({ title: isNew ? t("nt_new") : U.tx(n.title), onSave: function () { save(false); }, onInput: pv,
      footExtra: '<button class="btn" data-savepub>' + icon("check", 15) + esc(t("nt_publish")) + "</button>",
      onClose: function () { if (/^#\/notifications\/./.test(location.hash)) history.replaceState(null, "", "#/notifications"); Z.setCrumbs([{ label: t("nav_notifications") }]); } });
    dr.main.innerHTML = '<div class="fsec"><h4><span class="n">1</span>' + esc(t("sec_texts")) + "</h4>" + U.i18nFields("title", t("title"), n.title, { required: true, maxlength: 70 }) + U.i18nFields("message", t("nt_message"), n.message, { multiline: true, rows: 3, maxlength: 300 }) + "</div>" +
      '<div class="fsec"><h4><span class="n">2</span>' + esc(t("type")) + "</h4>" + U.seg("type", n.type, NT_TYPES.map(function (x) { return [x, t("nt_" + x)]; })) +
      U.field({ name: "language", label: t("language"), type: "select", value: n.language || "all", options: [["all", t("nt_lang_all")]].concat(I.LANGS.map(function (l) { return [l, I.LANG_NAMES[l]]; })), help: t("nt_lang_help") }) + "</div>";
    dr.side.innerHTML = '<div class="fsec"><h4>' + esc(t("sec_publishing")) + '</h4><div class="field"><label>' + esc(t("visibility")) + "</label>" + U.visSeg("visibility", n.visibility) + "</div>" +
      U.field({ name: "status", label: t("status"), type: "select", value: n.status, options: [["draft", t("draft")], ["published", t("published")]] }) + "</div>" +
      '<div class="lbl-t">' + esc(t("live_preview")) + '</div><div id="npv" class="stack"></div>';
    U.bindSegs(dr.el); U.bindLangTabs(dr.el);
    U.$("[data-savepub]", dr.el).addEventListener("click", function () { save(true); });
    function collect() {
      var f = U.readForm(dr.el), o = S.clone(n);
      o.title = U.cleanI18n(f.title); o.message = U.cleanI18n(f.message); o.type = f.type; o.language = f.language; o.visibility = f.visibility; o.status = f.status;
      return o;
    }
    function pv() { U.$("#npv", dr.el).innerHTML = ntPreview(collect()); }
    pv();
    function save(publish) {
      var o = collect(), bad = false;
      U.$$(".field.err", dr.el).forEach(function (x) { x.classList.remove("err"); });
      if (!o.title.de && !(o.language !== "all" && o.title[o.language])) { U.setErr(dr.el, "title", true); bad = true; }
      if (bad) { U.toast(t("err_fix_form"), "bad"); return; }
      var wasPub = orig && orig.status === "published";
      if (publish) o.status = "published";
      if (o.status === "published" && (!wasPub || JSON.stringify([orig.title, orig.message]) !== JSON.stringify([o.title, o.message]))) o.publishedAt = new Date().toISOString();
      Z.stamp(o, isNew);
      var action = o.status === "published" && !wasPub ? "notification.published" : isNew ? "notification.created" : "notification.updated";
      if (store.commit(function (d) { if (isNew) d.notifications.unshift(o); else d.notifications[d.notifications.findIndex(function (x) { return x.id === o.id; })] = o; }, action, { id: o.id, name: U.tx(o.title) })) {
        U.toast(action === "notification.published" ? t("nt_published_toast") : t("saved")); dr.dirty = false; dr.close(); tbl.redraw();
      }
    }
  }

  Z.bannerEditor = bannerEditor;
})();
