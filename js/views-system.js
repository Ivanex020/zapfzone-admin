/* Z-Club, Games, Translations, Settings */
(function () {
  "use strict";
  var S = window.ZZShared, I = window.ZZI18N, U = window.ZZUI, Z = window.ZZ, t = I.t, esc = U.esc, icon = U.icon;
  var store = Z.store, L = Z.L;

  function card(title, body, opts) {
    opts = opts || {};
    return '<section class="card' + (opts.cls ? " " + opts.cls : "") + '"' + (opts.id ? ' id="' + opts.id + '"' : "") + '><div class="card-head"><div><h3>' + esc(title) + "</h3>" + (opts.sub ? '<div class="sub">' + esc(opts.sub) + "</div>" : "") + "</div>" + (opts.actions || "") + "</div>" + (opts.flush ? body : '<div class="card-body card-pad">' + body + "</div>") + "</section>";
  }
  function addBtn(key, label) { return '<button class="btn btn-sm" data-add="' + key + '">' + icon("plus", 14) + esc(label) + "</button>"; }

  /* Generic editor for small config items.
   * fields: [{name, label, type: i18n|text|number|select|switch, options, min, max, required, multiline}] */
  function itemEditor(o) {
    var it = S.clone(o.item || {});
    var dr = U.drawer({ title: o.title, narrow: true, onSave: save });
    dr.main.innerHTML = (o.note ? '<div class="notice demo">' + icon("info", 16) + "<span>" + esc(o.note) + "</span></div>" : "") + o.fields.map(function (f) {
      var v = it[f.name];
      if (f.type === "i18n") return U.i18nFields(f.name, f.label, v, { required: f.required, multiline: f.multiline, rows: 2, maxlength: f.maxlength || 120 });
      if (f.type === "switch") return '<div style="margin:8px 0 14px">' + U.sw(f.name, f.label, v !== false) + "</div>";
      if (f.type === "select") return U.field({ name: f.name, label: f.label, type: "select", value: v, options: f.options });
      return U.field({ name: f.name, label: f.label, type: f.type || "text", value: v, min: f.min, max: f.max, step: f.step, required: f.required, optional: !f.required, error: t("err_invalid"), help: f.help, maxlength: f.maxlength });
    }).join("");
    U.bindLangTabs(dr.el);
    function save() {
      var form = U.readForm(dr.el), bad = false;
      U.$$(".field.err", dr.el).forEach(function (x) { x.classList.remove("err"); });
      o.fields.forEach(function (f) {
        var v = form[f.name];
        if (f.type === "i18n") { v = U.cleanI18n(v); if (f.required && !v.de) { U.setErr(dr.el, f.name, true); bad = true; } }
        else if (f.type === "number") { if (v == null && f.required) { U.setErr(dr.el, f.name, true); bad = true; } else if (v != null && ((f.min != null && v < f.min) || (f.max != null && v > f.max) || isNaN(v))) { U.setErr(dr.el, f.name, true); bad = true; } }
        else if (f.type === "switch") v = !!v;
        else if (typeof v === "string") { v = v.trim(); if (f.required && !v) { U.setErr(dr.el, f.name, true); bad = true; } }
        it[f.name] = v;
      });
      if (bad) { U.toast(t("err_fix_form"), "bad"); return; }
      if (o.onSave(it) !== false) { dr.dirty = false; dr.close(); }
    }
    return dr;
  }
  function rowActions(key, id, opts) {
    opts = opts || {};
    return (opts.toggle != null ? '<button class="btn btn-ghost btn-icon btn-sm" data-tog="' + key + '" data-id="' + esc(id) + '" title="' + esc(opts.toggle ? t("deactivate") : t("activate")) + '" aria-label="' + esc(opts.toggle ? t("deactivate") : t("activate")) + '">' + icon("power", 15) + "</button>" : "") +
      '<button class="btn btn-ghost btn-icon btn-sm" data-edit="' + key + '" data-id="' + esc(id) + '" aria-label="' + esc(t("edit")) + '">' + icon("edit", 15) + "</button>" +
      (opts.noDelete ? "" : '<button class="btn btn-ghost btn-icon btn-sm" data-del="' + key + '" data-id="' + esc(id) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 15) + "</button>");
  }
  /* Config list helper: path getter on doc, spec for editor, log prefix */
  function makeLists(specs, rerender) {
    function arr(d, key) { return specs[key].get(d); }
    return function (e) {
      var b = e.target.closest("[data-add],[data-edit],[data-del],[data-tog]"); if (!b) return;
      var key = b.dataset.add || b.dataset.edit || b.dataset.del || b.dataset.tog, sp = specs[key]; if (!sp) return;
      var id = b.dataset.id, cur = id ? arr(store.doc, key).find(function (x) { return x.id === id; }) : null;
      var name = function (x) { return sp.label(x); };
      if (b.dataset.add) {
        if (sp.max && arr(store.doc, key).length >= sp.max) { U.toast(t("err_max_items", { n: sp.max }), "warn"); return; }
        itemEditor({ title: sp.addLabel, item: sp.blank(), fields: sp.fields, note: sp.note, onSave: function (it) {
          it.id = it.id || S.uid(sp.prefix);
          return store.commit(function (d) { arr(d, key).push(it); if (sp.after) sp.after(d); }, sp.log + ".created", { id: it.id, name: name(it) }) ? (U.toast(t("saved")), rerender(), true) : false;
        } });
      } else if (b.dataset.edit && cur) {
        itemEditor({ title: name(cur) || t("edit"), item: cur, fields: sp.fields, note: sp.note, onSave: function (it) {
          return store.commit(function (d) { var a = arr(d, key), i = a.findIndex(function (x) { return x.id === id; }); a[i] = it; if (sp.after) sp.after(d); }, sp.log + ".updated", { id: id, name: name(it) }) ? (U.toast(t("saved")), rerender(), true) : false;
        } });
      } else if (b.dataset.tog && cur) {
        if (store.commit(function (d) { var x = arr(d, key).find(function (q) { return q.id === id; }); x.active = x.active === false; }, sp.log + ".updated", { id: id, name: name(cur) })) { U.toast(t("saved")); rerender(); }
      } else if (b.dataset.del && cur) {
        if (sp.min && arr(store.doc, key).length <= sp.min) { U.toast(t("err_min_items", { n: sp.min }), "warn"); return; }
        U.confirm({ title: t("confirm_delete_title"), text: t("confirm_delete_text", { name: name(cur) }), ok: t("delete") }).then(function (y) {
          if (y && store.commit(function (d) { var a = arr(d, key); a.splice(a.findIndex(function (x) { return x.id === id; }), 1); if (sp.after) sp.after(d); }, sp.log + ".deleted", { id: id, name: name(cur) })) { U.toast(t("deleted")); rerender(); }
        });
      }
    };
  }

  /* ===================== Z-CLUB ===================== */
  Z.views.zclub = {
    render: function (root) {
      var zc = store.doc.zclub, levels = (zc.levels || []).slice().sort(function (a, b) { return a.minPoints - b.minPoints; });
      var customers = store.list("customers");
      var perLevel = levels.map(function (l) { return { label: l.name, value: customers.filter(function (c) { return c.zclub && c.zclub.levelId === l.id; }).length }; });
      var redemptions = zc.redemptions || [];
      var full = [];
      customers.forEach(function (c) { for (var k = 1; k <= ((c.zclub && c.zclub.completedCards) || 0); k++) full.push({ id: c.id + "#" + k, customer: c, n: k }); });
      var demoStamps = 7;
      root.innerHTML = Z.pageHead({ icon: "zclub", eyebrow: t("grp_engagement"), title: t("nav_zclub"), sub: t("zc_sub"), actions: U.simTag() }) +
        '<div class="stack" style="margin-bottom:16px"><div class="notice info">' + icon("info", 16) + "<span>" + esc(t("zc_separate")) + '</span></div><div class="notice demo">' + icon("shield", 16) + "<span>" + esc(t("zc_no_real")) + " " + esc(t("zc_app_note")) + "</span></div></div>" +
        '<div class="cols-12">' +
        '<div class="span-7 stack">' +
        card(t("zc_levels"), '<div class="list">' + levels.map(function (l) { return '<div class="li"><span class="badge b-purple" style="min-width:86px;justify-content:center">' + esc(l.name) + '</span><div class="grow"><b>' + esc(U.tx(l.benefit) || "–") + "</b><small>" + esc(t("zc_min_points")) + ": " + U.num(l.minPoints) + "</small></div>" + rowActions("levels", l.id) + "</div>"; }).join("") + "</div>", { flush: true, actions: addBtn("levels", t("zc_add_level")) }) +
        card(t("zc_points_rules"), '<div class="list">' + (zc.pointsRules || []).map(function (r) { return '<div class="li' + (r.active === false ? " inactive" : "") + '"><span class="badge b-info num">+' + r.points + '</span><div class="grow"><b>' + esc(U.tx(r.action) || "–") + "</b><small>" + esc(r.active === false ? t("inactive") : t("active")) + "</small></div>" + rowActions("rules", r.id, { toggle: r.active !== false }) + "</div>"; }).join("") + "</div>", { flush: true, actions: addBtn("rules", t("zc_add_rule")) }) +
        card(t("zc_rewards"), '<div class="list">' + store.list("rewards").map(function (r) { var lv = levels.find(function (l) { return l.id === r.levelId; }); return '<div class="li' + (r.status !== "active" ? " inactive" : "") + '">' + icon("gift", 18) + '<div class="grow"><b>' + esc(U.tx(r.name) || "–") + "</b><small>" + esc(lv ? lv.name : "–") + " · " + (r.cost ? U.num(r.cost) + " Z-Points" : esc(t("zc_level_benefit"))) + '</small></div><span class="sim-tag">' + esc(t("demo")) + "</span>" + rowActions("rewards", r.id) + "</div>"; }).join("") + "</div>", { flush: true, actions: addBtn("rewards", t("zc_add_reward")) }) +
        card(t("zc_achievements"), '<div class="list">' + (zc.achievements || []).map(function (a) { return '<div class="li' + (a.active === false ? " inactive" : "") + '">' + icon("spark", 18) + '<div class="grow"><b>' + esc(U.tx(a.name) || "–") + "</b><small>+" + a.points + " Z-Points (" + esc(t("demo")) + ")</small></div>" + rowActions("ach", a.id, { toggle: a.active !== false }) + "</div>"; }).join("") + "</div>", { flush: true, actions: addBtn("ach", t("zc_add_ach")) }) +
        "</div>" +
        '<div class="span-5 stack">' +
        card(t("zc_stammkarte"), '<div class="stampcard" aria-label="' + esc(t("zc_positions")) + '">' + Array.from({ length: S.FIXED_RULES.stammkarte.positions }, function (_, i) { return '<div class="stamp' + (i < demoStamps ? " on" : "") + '"><img src="assets/logo-drop.png" alt="" width="120" height="153"><span class="no">' + (i + 1) + "</span></div>"; }).join("") + "</div>" +
          '<div class="rule" style="margin-top:12px"><span class="lk">' + icon("lock", 15) + "</span><div><b>" + esc(t("rule_stamps")) + "</b><small>" + esc(t("zc_positions")) + "</small></div></div>" +
          '<dl class="kv" style="margin-top:14px"><dt>' + esc(t("zc_card_reward")) + "</dt><dd>" + esc(U.tx(zc.stammkarte && zc.stammkarte.reward) || "–") + "</dd><dt>" + esc(t("note")) + "</dt><dd>" + esc(U.tx(zc.stammkarte && zc.stammkarte.rewardNote) || "–") + "</dd></dl>" +
          '<div class="help" style="margin-top:8px">' + esc(t("zc_demo_stamps", { n: demoStamps })) + "</div>", { actions: '<button class="btn btn-sm" data-stk>' + icon("edit", 14) + esc(t("edit")) + "</button>" }) +
        card(t("zc_history"), full.length ? '<div class="list" style="max-height:340px;overflow:auto">' + full.slice(0, 40).map(function (f) { var r = redemptions.find(function (x) { return x.id === f.id; }); return '<div class="li"><span class="avatar" style="width:32px;height:32px">' + esc(f.customer.name.split(" ").map(function (x) { return x[0]; }).join("")) + '</span><div class="grow"><b>' + esc(f.customer.name) + "</b><small>" + esc(t("zc_card_n", { n: f.n })) + (r ? " · " + esc(U.fmtDate(r.at)) : "") + "</small></div>" + (r ? '<span class="badge b-good">' + esc(t("zc_redeemed")) + '</span><button class="btn btn-ghost btn-sm" data-unredeem="' + esc(f.id) + '">' + esc(t("undo")) + "</button>" : '<span class="badge b-neutral">' + esc(t("zc_open")) + '</span><button class="btn btn-sm" data-redeem="' + esc(f.id) + '">' + esc(t("zc_redeem")) + "</button>") + "</div>"; }).join("") + "</div>" : U.empty(t("no_results"), t("empty_text"), "", "zclub"), { flush: true, sub: t("zc_no_real") }) +
        card(t("zc_loyalty_history"), '<div id="zcLv"></div>', { sub: t("zc_members_per_level") }) +
        "</div></div>";
      U.$("#zcLv", root).innerHTML = U.hbars(perLevel);
      var specs = {
        levels: { get: function (d) { return d.zclub.levels; }, prefix: "lvl", log: "zclub.level", addLabel: t("zc_add_level"), min: 1, max: 10, label: function (x) { return x.name; },
          blank: function () { return { name: "", minPoints: 0, benefit: {} }; },
          fields: [{ name: "name", label: t("name"), required: true, maxlength: 24 }, { name: "minPoints", label: t("zc_min_points"), type: "number", min: 0, max: 1000000, required: true }, { name: "benefit", label: t("zc_benefit"), type: "i18n", required: true }],
          after: function (d) { d.zclub.levels.sort(function (a, b) { return a.minPoints - b.minPoints; }); } },
        rules: { get: function (d) { return d.zclub.pointsRules; }, prefix: "pr", log: "zclub.rule", addLabel: t("zc_add_rule"), max: 20, label: function (x) { return U.tx(x.action); },
          blank: function () { return { action: {}, points: 10, active: true }; },
          fields: [{ name: "action", label: t("zc_action"), type: "i18n", required: true }, { name: "points", label: "Z-Points", type: "number", min: 0, max: 10000, required: true }, { name: "active", label: t("active"), type: "switch" }] },
        ach: { get: function (d) { return d.zclub.achievements; }, prefix: "ach", log: "zclub.achievement", addLabel: t("zc_add_ach"), max: 30, label: function (x) { return U.tx(x.name); },
          blank: function () { return { name: {}, points: 10, active: true }; },
          fields: [{ name: "name", label: t("name"), type: "i18n", required: true }, { name: "points", label: "Z-Points", type: "number", min: 0, max: 10000, required: true }, { name: "active", label: t("active"), type: "switch" }] },
        rewards: { get: function (d) { return d.rewards; }, prefix: "rwd", log: "zclub.reward", addLabel: t("zc_add_reward"), max: 30, label: function (x) { return U.tx(x.name); }, note: t("zc_no_real"),
          blank: function () { return { name: {}, levelId: levels[0] && levels[0].id, cost: 0, kind: "points", demo: true, status: "active", visibility: "both" }; },
          fields: [{ name: "name", label: t("name"), type: "i18n", required: true }, { name: "levelId", label: t("zc_level"), type: "select", options: levels.map(function (l) { return [l.id, l.name]; }) }, { name: "cost", label: t("zc_cost"), type: "number", min: 0, max: 100000, help: t("zc_cost_help") }, { name: "status", label: t("status"), type: "select", options: [["active", t("active")], ["inactive", t("inactive")]] }] }
      };
      var handler = makeLists(specs, function () { Z.render(); });
      root.addEventListener("click", function (e) {
        handler(e);
        var a;
        if (e.target.closest("[data-stk]")) {
          itemEditor({ title: t("zc_stammkarte"), item: zc.stammkarte, note: t("zc_positions"), fields: [{ name: "reward", label: t("zc_card_reward"), type: "i18n", required: true }, { name: "rewardNote", label: t("note"), type: "i18n" }], onSave: function (it) {
            it.positions = S.FIXED_RULES.stammkarte.positions;
            return store.commit(function (d) { d.zclub.stammkarte = it; }, "zclub.stammkarte", { name: t("zc_stammkarte") }) ? (U.toast(t("saved")), Z.render(), true) : false;
          } });
        }
        if ((a = e.target.closest("[data-redeem]"))) { var id = a.dataset.redeem; if (store.commit(function (d) { d.zclub.redemptions = (d.zclub.redemptions || []).filter(function (x) { return x.id !== id; }).concat([{ id: id, at: new Date().toISOString(), by: Z.adminName(), demo: true }]); }, "zclub.redeemed", { id: id, name: id.split("#")[0] })) { U.toast(t("zc_redeemed")); Z.render(); } }
        if ((a = e.target.closest("[data-unredeem]"))) { var id2 = a.dataset.unredeem; if (store.commit(function (d) { d.zclub.redemptions = (d.zclub.redemptions || []).filter(function (x) { return x.id !== id2; }); }, "zclub.unredeemed", { id: id2 })) { Z.render(); } }
      });
    }
  };

  /* ===================== GAMES ===================== */
  var GAME_KEYS = ["wheel", "reaction", "quiz", "dailyChallenge", "missions", "specialEvents"];
  var MISSION_LABEL = { view5: "gm_m_view5", fav: "gm_m_fav", quiz: "gm_m_quiz", react: "gm_m_react", club: "gm_m_club", finder: "gm_m_finder" };
  Z.views.games = {
    render: function (root) {
      var g = store.doc.games, R = S.FIXED_RULES;
      var lockRow = function (txt, sub) { return '<div class="rule"><span class="lk">' + icon("lock", 15) + "</span><div><b>" + esc(txt) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</div></div>"; };
      root.innerHTML = Z.pageHead({ icon: "games", eyebrow: t("grp_engagement"), title: t("nav_games"), sub: t("gm_sub") }) +
        '<div class="notice demo" style="margin-bottom:16px">' + icon("info", 16) + "<span>" + esc(t("gm_content_note")) + "</span></div>" +
        '<div class="cols-12"><div class="span-5 stack">' +
        card(t("gm_rules"), '<div class="stack" style="gap:8px">' + lockRow(t("rule_wheel"), "GLÜCKSRAD · " + R.wheel.spinsPerDay + " / " + t("day")) + lockRow(t("rule_reaction"), "Z-REACTION · " + R.reaction.attemptsPerDay + " / " + t("day")) + lockRow(t("rule_reset"), R.wheel.timezone || "Europe/Berlin") + lockRow(t("rule_no_paid")) + lockRow(t("rule_stamps")) + '</div><div class="help" style="margin-top:10px">' + esc(t("gm_rules_note")) + "</div>", { actions: '<span class="badge b-neutral">' + icon("lock", 12) + " " + esc(t("locked")) + "</span>" }) +
        card(t("gm_visibility"), '<div class="stack" style="gap:10px">' + GAME_KEYS.map(function (k) { return '<label class="switch"><input type="checkbox" data-gen="' + k + '"' + (g.enabled && g.enabled[k] === false ? "" : " checked") + '><span class="tr"></span><span>' + esc(t("act_" + k)) + "</span></label>"; }).join("") + '</div><div class="help" style="margin-top:10px">' + esc(t("gm_visibility_help")) + "</div>") +
        card(t("gm_reaction"), '<dl class="kv"><dt>' + esc(t("gm_duration")) + '</dt><dd class="num">' + (g.reaction && g.reaction.durationSec) + " s</dd><dt>" + esc(t("rule_reaction")) + '</dt><dd class="num">' + R.reaction.attemptsPerDay + "</dd></dl><p class=\"muted\" style=\"margin:12px 0 0\">" + esc(U.tx(g.reaction && g.reaction.description) || "") + "</p>", { actions: '<button class="btn btn-sm" data-gedit="reaction">' + icon("edit", 14) + esc(t("edit")) + "</button>" }) +
        card(t("gm_quiz"), '<dl class="kv"><dt>' + esc(t("gm_questions")) + '</dt><dd class="num">' + (g.quiz && g.quiz.questionsPerRound) + '</dd></dl><p class="muted" style="margin:12px 0 0">' + esc(U.tx(g.quiz && g.quiz.description) || "") + "</p>", { actions: '<button class="btn btn-sm" data-gedit="quiz">' + icon("edit", 14) + esc(t("edit")) + "</button>" }) +
        card(t("gm_daily"), '<p class="muted" style="margin:0">' + esc(U.tx(g.dailyChallenge && g.dailyChallenge.description) || "–") + "</p>", { actions: '<button class="btn btn-sm" data-gedit="dailyChallenge">' + icon("edit", 14) + esc(t("edit")) + "</button>" }) +
        '</div><div class="span-7 stack">' +
        card(t("gm_wheel") + " · " + t("gm_segments"), '<div class="list">' + (g.wheel.segments || []).map(function (s, i) { return '<div class="li"><span class="rank">' + (i + 1) + '</span><div class="grow"><b>' + esc(U.tx(s.label) || "–") + "</b><small>" + esc(t("gm_kind_" + s.kind)) + (s.value != null ? " · " + esc(String(s.value)) : "") + '</small></div><span class="sim-tag">' + esc(t("demo")) + "</span>" + rowActions("segments", s.id) + "</div>"; }).join("") + "</div>", { flush: true, sub: t("rule_wheel") + " · " + t("rule_no_paid"), actions: addBtn("segments", t("add")) }) +
        card(t("gm_missions"), '<div class="list">' + (g.missions || []).map(function (m) { return '<div class="li' + (m.active === false ? " inactive" : "") + '">' + icon("bolt", 18) + '<div class="grow"><b>' + esc(U.tx(m.title) || t(MISSION_LABEL[m.key] || "untitled")) + "</b><small>" + esc(t("gm_target")) + ": " + m.target + " · +" + m.points + " Z-Points (" + esc(t("demo")) + ")</small></div>" + rowActions("missions", m.id, { toggle: m.active !== false }) + "</div>"; }).join("") + "</div>", { flush: true, actions: addBtn("missions", t("add")) }) +
        card(t("gm_special"), (g.specialEvents || []).length ? '<div class="list">' + g.specialEvents.map(function (s) { return '<div class="li' + (s.active === false ? " inactive" : "") + '">' + icon("spark", 18) + '<div class="grow"><b>' + esc(U.tx(s.title) || "–") + "</b><small>" + esc(s.startsAt || "∞") + " – " + esc(s.endsAt || "∞") + "</small></div>" + rowActions("special", s.id, { toggle: s.active !== false }) + "</div>"; }).join("") + "</div>" : U.empty(t("no_results"), t("empty_text"), "", "games"), { flush: true, actions: addBtn("special", t("gm_add_special")) }) +
        "</div></div>";
      var specs = {
        segments: { get: function (d) { return d.games.wheel.segments; }, prefix: "seg", log: "games.segment", addLabel: t("add"), min: 4, max: 12, label: function (x) { return U.tx(x.label); }, note: t("rule_wheel") + " · " + t("rule_no_paid"),
          blank: function () { return { kind: "pts", value: 10, label: {} }; },
          fields: [{ name: "label", label: t("name"), type: "i18n", required: true }, { name: "kind", label: t("type"), type: "select", options: [["pts", t("gm_kind_pts")], ["disc", t("gm_kind_disc")], ["surp", t("gm_kind_surp")]] }, { name: "value", label: t("f_value"), type: "number", min: 0, max: 1000 }] },
        missions: { get: function (d) { return d.games.missions; }, prefix: "mis", log: "games.mission", addLabel: t("add"), max: 20, label: function (x) { return U.tx(x.title) || t(MISSION_LABEL[x.key] || "untitled"); },
          blank: function () { return { key: "custom", title: {}, target: 1, points: 10, active: true }; },
          fields: [{ name: "title", label: t("title"), type: "i18n" }, { name: "target", label: t("gm_target"), type: "number", min: 1, max: 100, required: true }, { name: "points", label: t("gm_reward_pts"), type: "number", min: 0, max: 1000, required: true }, { name: "active", label: t("active"), type: "switch" }] },
        special: { get: function (d) { d.games.specialEvents = d.games.specialEvents || []; return d.games.specialEvents; }, prefix: "spe", log: "games.special", addLabel: t("gm_add_special"), max: 20, label: function (x) { return U.tx(x.title); },
          blank: function () { return { title: {}, description: {}, startsAt: S.berlinDay(), endsAt: window.ZZSeed.addDays(S.berlinDay(), 7), active: true }; },
          fields: [{ name: "title", label: t("title"), type: "i18n", required: true }, { name: "description", label: t("description"), type: "i18n", multiline: true, maxlength: 240 }, { name: "startsAt", label: t("f_start"), type: "date" }, { name: "endsAt", label: t("f_end"), type: "date" }, { name: "active", label: t("active"), type: "switch" }] }
      };
      var handler = makeLists(specs, function () { Z.render(); });
      root.addEventListener("click", function (e) {
        handler(e);
        var b = e.target.closest("[data-gedit]"); if (!b) return;
        var k = b.dataset.gedit, item = S.clone(g[k] || {});
        var fields = [{ name: "description", label: t("description"), type: "i18n", multiline: true, maxlength: 240 }];
        if (k === "reaction") fields.unshift({ name: "durationSec", label: t("gm_duration"), type: "number", min: 10, max: 120, required: true });
        if (k === "quiz") fields.unshift({ name: "questionsPerRound", label: t("gm_questions"), type: "number", min: 3, max: 15, required: true });
        itemEditor({ title: t("act_" + k), item: item, fields: fields, note: k === "reaction" ? t("rule_reaction") + " · " + t("rule_reset") : null, onSave: function (it) {
          return store.commit(function (d) { d.games[k] = it; }, "games.updated", { name: t("act_" + k) }) ? (U.toast(t("saved")), Z.render(), true) : false;
        } });
      });
      root.addEventListener("change", function (e) {
        var c = e.target.closest("[data-gen]"); if (!c) return;
        var k = c.dataset.gen, v = c.checked;
        if (store.commit(function (d) { d.games.enabled = d.games.enabled || {}; d.games.enabled[k] = v; }, "games.visibility", { name: t("act_" + k), status: v ? "active" : "inactive" })) U.toast(t("saved"));
      });
    }
  };

  /* ===================== TRANSLATIONS ===================== */
  function trEntries(doc) {
    var out = [];
    function add(module, label, field, obj, path) { if (obj && typeof obj === "object") out.push({ key: path.join("|"), module: module, label: label, field: field, value: obj, path: path }); }
    doc.products.forEach(function (p) { var n = U.tx(p.name) || p.id; add("nav_products", n, "name", p.name, ["products", p.id, "name"]); if (p.description && Object.keys(p.description).length) add("nav_products", n, "description", p.description, ["products", p.id, "description"]); });
    doc.categories.forEach(function (c) { add("nav_categories", U.tx(c.name) || c.id, "name", c.name, ["categories", c.id, "name"]); });
    doc.banners.forEach(function (b) { var n = U.tx(b.title) || b.id; add("banners", n, "title", b.title, ["banners", b.id, "title"]); add("banners", n, "text", b.text, ["banners", b.id, "text"]); });
    doc.events.forEach(function (e) { var n = U.tx(e.title) || e.id; ["title", "category", "description", "location"].forEach(function (f) { add("nav_events", n, f, e[f] || {}, ["events", e.id, f]); }); });
    doc.promotions.forEach(function (p) { var n = U.tx(p.title) || p.id; add("nav_promotions", n, "title", p.title, ["promotions", p.id, "title"]); add("nav_promotions", n, "description", p.description || {}, ["promotions", p.id, "description"]); });
    doc.notifications.forEach(function (n) { if (n.language && n.language !== "all") return; var x = U.tx(n.title) || n.id; add("nav_notifications", x, "title", n.title, ["notifications", n.id, "title"]); add("nav_notifications", x, "message", n.message, ["notifications", n.id, "message"]); });
    var w = doc.websiteContent || {};
    if (w.hero) ["kicker", "copy", "cta"].forEach(function (f) { if (w.hero[f] && Object.keys(w.hero[f]).length) add("nav_website", t("wm_hero"), f, w.hero[f], ["websiteContent", "hero", f]); });
    var a = doc.appContent || {};
    if (a.homeHero) ["title", "text"].forEach(function (f) { if (a.homeHero[f] && Object.keys(a.homeHero[f]).length) add("nav_app", t("am_home_hero"), f, a.homeHero[f], ["appContent", "homeHero", f]); });
    if (a.announcement && a.announcement.active) ["title", "text"].forEach(function (f) { add("nav_app", t("am_announcement"), f, a.announcement[f] || {}, ["appContent", "announcement", f]); });
    (doc.zclub.levels || []).forEach(function (l) { add("nav_zclub", l.name, "benefit", l.benefit, ["zclub.levels", l.id, "benefit"]); });
    (doc.zclub.pointsRules || []).forEach(function (r) { add("nav_zclub", U.tx(r.action), "action", r.action, ["zclub.pointsRules", r.id, "action"]); });
    (doc.zclub.achievements || []).forEach(function (r) { add("nav_zclub", U.tx(r.name), "name", r.name, ["zclub.achievements", r.id, "name"]); });
    doc.rewards.forEach(function (r) { add("nav_zclub", U.tx(r.name), "name", r.name, ["rewards", r.id, "name"]); });
    (doc.games.wheel && doc.games.wheel.segments || []).forEach(function (s) { add("nav_games", U.tx(s.label), "label", s.label, ["games.wheel.segments", s.id, "label"]); });
    ["reaction", "quiz", "dailyChallenge"].forEach(function (k) { if (doc.games[k]) add("nav_games", t("act_" + k), "description", doc.games[k].description || {}, ["games", k, "description"]); });
    return out;
  }
  function resolveList(d, path0) { return path0.split(".").reduce(function (o, k) { return o && o[k]; }, d); }
  function setEntry(d, path, val) {
    var first = path[0], node = resolveList(d, first);
    if (Array.isArray(node)) { var it = node.find(function (x) { return x.id === path[1]; }); if (it) it[path[2]] = val; return; }
    var o = d[first]; for (var i = 1; i < path.length - 1; i++) { o[path[i]] = o[path[i]] || {}; o = o[path[i]]; } o[path[path.length - 1]] = val;
  }
  var trState = { q: "", sort: "module", dir: 1, page: 0, filters: { miss: "1" } };
  Z.views.translations = {
    render: function (root) {
      var entries = trEntries(store.doc);
      var cov = I.LANGS.map(function (l) { var have = entries.filter(function (e) { return e.value[l]; }).length; return { l: l, have: have, pct: entries.length ? Math.round(have / entries.length * 100) : 100 }; });
      var dictKeys = Object.keys(I.dict), uiCov = I.LANGS.map(function (l, i) { return dictKeys.filter(function (k) { return I.dict[k][i]; }).length; });
      root.innerHTML = Z.pageHead({ icon: "translations", eyebrow: t("grp_system"), title: t("nav_translations"), sub: t("tr_sub") }) +
        '<div class="kpis" style="margin-bottom:16px">' + cov.map(function (c) { return '<div class="kpi"><div class="lbl">' + esc(I.LANG_NAMES[c.l]) + ' <span class="faint mono">' + c.l.toUpperCase() + '</span></div><div class="val num">' + c.pct + ' %</div><div class="storage-bar" style="margin-top:8px"><i style="width:' + c.pct + '%;background:' + (c.pct === 100 ? "#0D9488" : "#A855F7") + '"></i></div><div class="faint" style="font-size:12px;margin-top:6px">' + (c.have === entries.length ? esc(t("tr_complete")) : esc(t("tr_missing", { n: entries.length - c.have }))) + "</div></div>"; }).join("") + "</div>" +
        '<div class="notice info" style="margin-bottom:16px">' + icon("globe", 16) + "<span>" + esc(t("tr_ui_note", { n: dictKeys.length })) + " " + I.LANGS.map(function (l, i) { return l.toUpperCase() + " " + uiCov[i] + "/" + dictKeys.length; }).join(" · ") + '</span></div><div id="trt"></div>';
      var tbl = Z.table(U.$("#trt", root), {
        state: trState,
        rows: function () { return entries; },
        searchText: function (e) { return e.label + " " + e.field + " " + I.LANGS.map(function (l) { return e.value[l] || ""; }).join(" "); },
        filtersHTML: '<select class="select rt-filter" data-f="miss" aria-label="' + esc(t("tr_only_missing")) + '"><option value="">' + esc(t("all")) + '</option><option value="1">' + esc(t("tr_only_missing")) + "</option></select>" +
          '<select class="select rt-filter" data-f="lang" aria-label="' + esc(t("language")) + '"><option value="">' + esc(t("language")) + ": " + esc(t("all")) + "</option>" + I.LANGS.map(function (l) { return '<option value="' + l + '">' + esc(I.LANG_NAMES[l]) + "</option>"; }).join("") + "</select>" +
          '<select class="select rt-filter" data-f="mod" aria-label="' + esc(t("tr_module")) + '"><option value="">' + esc(t("tr_module")) + ": " + esc(t("all")) + "</option>" + entries.map(function (e) { return e.module; }).filter(function (m, i, a) { return a.indexOf(m) === i; }).map(function (m) { return '<option value="' + m + '">' + esc(t(m)) + "</option>"; }).join("") + "</select>",
        filter: function (e, f) {
          var langs = f.lang ? [f.lang] : I.LANGS;
          if (f.miss && langs.every(function (l) { return e.value[l]; })) return false;
          return !f.mod || e.module === f.mod;
        },
        onRow: function (key) { var e = entries.find(function (x) { return x.key === key; }); if (e) editEntry(e); },
        emptyTitle: t("tr_complete"), emptyIcon: "translations",
        columns: [
          { key: "module", label: t("tr_module"), sortVal: function (e) { return t(e.module) + e.label; }, render: function (e) { return '<span class="muted nowrap">' + esc(t(e.module)) + "</span>"; } },
          { key: "label", label: t("tr_field"), main: true, sortVal: function (e) { return e.label; }, render: function (e) { return "<b>" + esc(e.label) + '</b> <span class="faint mono" style="font-size:11px">' + esc(e.field) + '</span><div class="faint" style="font-size:12px;max-width:360px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(e.value.de || "") + "</div>"; } }
        ].concat(I.LANGS.map(function (l) { return { key: "l_" + l, label: l.toUpperCase(), cls: "c", render: function (e) { return e.value[l] ? '<span class="badge b-good" title="' + esc(e.value[l]) + '">✓</span>' : '<span class="badge b-warn">–</span>'; } }; }))
      });
      entries.forEach(function (e) { e.id = e.key; });
      tbl.redraw();
      function editEntry(e) {
        itemEditor({ title: e.label + " · " + e.field, item: { v: e.value }, fields: [{ name: "v", label: t(e.module) + " · " + e.field, type: "i18n", multiline: String(e.value.de || "").length > 60, maxlength: 600 }], onSave: function (it) {
          var val = it.v;
          if (!val.de && e.value.de) { U.toast(t("err_required") + " (DE)", "bad"); return false; }
          return store.commit(function (d) { setEntry(d, e.path, val); }, "translation.updated", { name: e.label + " · " + e.field }) ? (U.toast(t("tr_saved")), Z.render(), true) : false;
        } });
      }
    }
  };

  /* ===================== SETTINGS ===================== */
  function bytes(n) { return n > 1048576 ? (n / 1048576).toFixed(2) + " MB" : (n / 1024).toFixed(1) + " KB"; }
  Z.views.settings = {
    render: function (root) {
      var s = store.doc.settings, u = S.usage(), backups = S.listBackups(), logN = S.readLog().length;
      var pctShared = Math.min(100, u.sharedBytes / u.approxQuota * 100), pctOther = Math.min(100 - pctShared, (u.totalBytes - u.sharedBytes) / u.approxQuota * 100);
      root.innerHTML = Z.pageHead({ icon: "settings", eyebrow: t("grp_system"), title: t("nav_settings"), sub: t("set_sub") }) +
        '<div class="cols-12"><div class="span-7 stack">' +
        card(t("set_general"), '<form id="setGen" novalidate><div class="grid-2">' + U.field({ name: "storeName", label: t("set_store"), value: s.storeName, required: true, maxlength: 40 }) + U.field({ name: "adminName", label: t("set_admin_name"), value: s.adminName, required: true, maxlength: 40, help: t("set_admin_name_help") }) +
          U.field({ name: "lowStockThreshold", label: t("set_low_stock"), type: "number", min: 0, max: 999, value: s.lowStockThreshold, required: true }) + "</div>" +
          '<div style="margin:6px 0 14px">' + U.sw("autoRefreshPlatforms", t("set_auto_refresh"), s.autoRefreshPlatforms !== false) + '</div><div class="row" style="justify-content:flex-end"><button class="btn btn-primary" type="submit">' + icon("check", 16) + esc(t("save_changes")) + "</button></div></form>") +
        card(t("set_data"), '<div class="stack">' +
          '<div class="li" style="padding:0"><span class="avatar" style="width:38px;height:38px">' + icon("download", 17) + '</span><div class="grow"><b>' + esc(t("export_json")) + "</b><small style=\"white-space:normal\">" + esc(t("set_export_text")) + '</small></div><button class="btn" data-export>' + esc(t("export_json")) + "</button></div>" +
          '<div class="li" style="padding:0"><span class="avatar" style="width:38px;height:38px">' + icon("upload", 17) + '</span><div class="grow"><b>' + esc(t("import_json")) + "</b><small style=\"white-space:normal\">" + esc(t("set_import_text")) + '</small></div><label class="btn">' + esc(t("import_json")) + '<input type="file" accept="application/json,.json" data-import hidden></label></div>' +
          '<div class="li" style="padding:0"><span class="avatar" style="width:38px;height:38px;color:#f87171">' + icon("refresh", 17) + '</span><div class="grow"><b>' + esc(t("reset_demo")) + "</b><small style=\"white-space:normal\">" + esc(t("set_reset_text")) + '</small></div><button class="btn btn-danger" data-reset>' + esc(t("reset_demo")) + "</button></div>" +
          "</div>") +
        card(t("set_backups"), backups.length ? '<div class="list">' + backups.map(function (b) { return '<div class="li"><span class="avatar" style="width:34px;height:34px">' + icon("database", 16) + '</span><div class="grow"><b>' + esc(U.fmtDateTime(b.createdAt)) + "</b><small>" + esc(I.has("bk_" + String(b.reason).split(" ")[0].replace(/-/g, "_")) ? t("bk_" + String(b.reason).split(" ")[0].replace(/-/g, "_")) : b.reason) + " · " + bytes(b.bytes) + '</small></div><button class="btn btn-sm" data-bkdl="' + esc(b.key) + '">' + icon("download", 14) + '</button><button class="btn btn-sm" data-bkrestore="' + esc(b.key) + '">' + esc(t("restore")) + "</button></div>"; }).join("") + "</div>" : U.empty(t("no_backups"), t("set_backups_text"), "", "database"), { flush: true, sub: t("set_backups_text") }) +
        '</div><div class="span-5 stack">' +
        card(t("set_storage"), '<div class="storage-bar" role="img" aria-label="' + esc(t("set_storage")) + '"><i style="width:' + pctShared.toFixed(1) + '%;background:#A855F7"></i><i style="width:' + pctOther.toFixed(1) + '%;background:#0D9488"></i></div>' +
          '<div class="dl" style="margin-top:12px"><div class="r"><i style="background:#A855F7"></i>' + esc(t("set_shared_data")) + "<b>" + bytes(u.sharedBytes) + '</b></div><div class="r"><i style="background:#0D9488"></i>' + esc(t("set_other_data")) + "<b>" + bytes(u.totalBytes - u.sharedBytes) + '</b></div><div class="r"><i style="background:#3a3644"></i>' + esc(t("set_quota")) + "<b>≈ " + bytes(u.approxQuota) + '</b></div><div class="r"><i style="background:#D97706"></i>' + esc(t("set_images")) + '<b id="imgN">…</b></div></div><div class="help" style="margin-top:10px">' + esc(t("set_storage_text")) + "</div>") +
        card(t("set_security"), '<div class="stack" style="gap:8px">' + ["sec_l1", "sec_l2", "sec_l3", "sec_l4"].map(function (k) { return '<div class="rule"><span class="lk">' + icon(k === "sec_l4" ? "info" : "shield", 15) + "</span><div><small style=\"color:var(--text-2)\">" + esc(t(k)) + "</small></div></div>"; }).join("") + "</div>") +
        card(t("set_integration"), '<dl class="kv"><dt>' + esc(t("set_namespace")) + '</dt><dd class="mono">' + esc(S.NS) + "</dd><dt>" + esc(t("set_schema")) + '</dt><dd class="num">' + store.doc.schemaVersion + "</dd><dt>" + esc(t("set_revision")) + '</dt><dd class="num">' + store.doc.revision + "</dd><dt>" + esc(t("updated")) + "</dt><dd>" + esc(U.fmtDateTime(store.doc.updatedAt)) + "</dd><dt>" + esc(t("nav_activity")) + '</dt><dd class="num">' + logN + "</dd></dl>" +
          '<div class="lbl-t" style="margin-top:14px">' + esc(t("set_foreign")) + '</div><div class="chips-pick">' + S.FOREIGN_KEYS.map(function (k) { return '<span class="badge b-neutral mono">' + esc(k) + "</span>"; }).join(" ") + '</div><div class="row" style="margin-top:14px;flex-wrap:wrap;gap:8px"><button class="btn btn-sm" data-clearlog>' + icon("trash", 14) + esc(t("clear_log")) + '</button><button class="btn btn-sm" data-endsession>' + icon("lock", 14) + esc(t("end_session")) + "</button></div>") +
        "</div></div>";
      S.listAssets().then(function (l) { var el = U.$("#imgN", root); if (el) el.textContent = l.length + " · " + bytes(l.reduce(function (s2, a) { return s2 + a.bytes; }, 0)); });
      U.$("#setGen", root).addEventListener("submit", function (e) {
        e.preventDefault();
        var f = U.readForm(e.target), bad = false;
        U.$$(".field.err", e.target).forEach(function (x) { x.classList.remove("err"); });
        ["storeName", "adminName"].forEach(function (k) { f[k] = String(f[k] || "").trim(); if (!f[k]) { U.setErr(e.target, k, true); bad = true; } });
        if (f.lowStockThreshold == null || f.lowStockThreshold < 0) { U.setErr(e.target, "lowStockThreshold", true); bad = true; }
        if (bad) { U.toast(t("err_fix_form"), "bad"); return; }
        if (store.commit(function (d) { Object.assign(d.settings, { storeName: f.storeName, adminName: f.adminName, lowStockThreshold: Math.round(f.lowStockThreshold), autoRefreshPlatforms: !!f.autoRefreshPlatforms }); }, "settings.updated", { name: t("set_general") })) U.toast(t("saved"));
      });
      root.addEventListener("click", function (e) {
        var a;
        if (e.target.closest("[data-export]")) { U.download("zapfzone-demo-data-" + S.berlinDay() + ".json", S.exportJSON(store.doc), "application/json"); S.log("data.exported", null, Z.adminName()); U.toast(t("exported")); }
        if (e.target.closest("[data-reset]")) {
          U.confirm({ title: t("set_reset_confirm"), text: t("set_reset_text"), ok: t("reset_demo") }).then(function (y) {
            if (!y) return;
            var res = S.reset(window.ZZSeed.build(new Date()), { by: Z.adminName() });
            if (res.ok) { store.doc = res.doc; S.log("data.reset", null, Z.adminName()); U.toast(t("reset_done")); Z.refreshChrome(); Z.render(); } else U.toast(t("err_generic"), "bad");
          });
        }
        if ((a = e.target.closest("[data-bkdl]"))) { U.download("zapfzone-backup-" + a.dataset.bkdl.split(".").pop() + ".json", localStorage.getItem(a.dataset.bkdl) || "", "application/json"); }
        if ((a = e.target.closest("[data-bkrestore]"))) {
          var key = a.dataset.bkrestore, doc = S.readBackup(key);
          if (!doc) { U.toast(t("err_backup_invalid"), "bad"); return; }
          U.confirm({ title: t("restore_confirm_title"), text: t("restore_confirm_text"), ok: t("restore") }).then(function (y) {
            if (!y) return;
            var res = S.importJSON(JSON.stringify(doc), { by: Z.adminName() });
            if (res.ok) { store.doc = res.doc; S.log("data.restored", { name: key }, Z.adminName()); U.toast(t("restored")); Z.refreshChrome(); Z.render(); }
            else U.toast(t("err_backup_invalid") + (res.errors ? " (" + res.errors.slice(0, 2).join(", ") + ")" : ""), "bad");
          });
        }
        if (e.target.closest("[data-clearlog]")) { U.confirm({ title: t("clear_log"), text: t("clear_log_text"), ok: t("delete") }).then(function (y) { if (y) { S.clearLog(); U.toast(t("deleted")); Z.refreshChrome(); Z.render(); } }); }
        if (e.target.closest("[data-endsession]")) { try { sessionStorage.removeItem(S.NS + ".admin.session"); } catch (x) { /* ignore */ } location.hash = ""; location.reload(); }
      });
      root.addEventListener("change", function (e) {
        var inp = e.target.closest("[data-import]"); if (!inp || !inp.files[0]) return;
        var file = inp.files[0]; inp.value = "";
        if (file.size > 4 * 1024 * 1024) { U.toast(t("err_file_too_big"), "bad"); return; }
        file.text().then(function (txt) {
          var chk = S.parseImport(txt);
          if (!chk.ok) { U.toast(chk.error === "invalid-json" ? t("err_import_json") : t("err_import_invalid") + (chk.errors ? " (" + chk.errors.slice(0, 2).join(", ") + ")" : ""), "bad"); return; }
          var doc = chk.doc;
          U.confirm({ title: t("import_json"), html: "<p>" + esc(t("set_import_confirm")) + '</p><dl class="kv"><dt>' + esc(t("nav_products")) + '</dt><dd class="num">' + ((doc.products || []).length) + "</dd><dt>" + esc(t("nav_orders")) + '</dt><dd class="num">' + ((doc.orders || []).length) + "</dd><dt>" + esc(t("nav_events")) + '</dt><dd class="num">' + ((doc.events || []).length) + "</dd></dl>", ok: t("import_json"), tone: "warn" }).then(function (y) {
            if (!y) return;
            var res = S.importJSON(txt, { by: Z.adminName() });
            if (res.ok) { store.doc = res.doc; S.log("data.imported", { name: file.name }, Z.adminName()); U.toast(t("imported")); Z.refreshChrome(); Z.render(); }
            else U.toast(t("err_import_invalid") + (res.errors ? " (" + res.errors.slice(0, 2).join(", ") + ")" : ""), "bad");
          });
        });
      });
    }
  };
})();
