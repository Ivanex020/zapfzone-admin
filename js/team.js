/* =====================================================================
   ZAPFZONE Control Center · Team (Verkäufer 1–4 …)
   ---------------------------------------------------------------------
   Nur für den Inhaber (admin). Verkäufer registrieren sich selbst im
   Control Center; hier bekommen sie die Rolle "Verkäufer" und eine
   Nummer. Rechte prüft die Datenbank (admin_set_team_member, 000006).
   ===================================================================== */
(function () {
  "use strict";
  var I = window.ZZI18N, U = window.ZZUI, SV = window.ZZServer, Z = window.ZZ;
  var esc = U.esc, icon = U.icon;
  var D = {
    nav_team: ["Team", "Team", "Команда", "Команда"],
    tm_title: ["Team & Zugänge", "Team & access", "Команда і доступи", "Команда и доступы"],
    tm_sub: ["Verkäufer freischalten, nummerieren und wieder sperren.", "Activate, number and block sellers.", "Активуйте, нумеруйте і блокуйте продавців.", "Активируйте, нумеруйте и блокируйте продавцов."],
    tm_how_t: ["So kommt ein neuer Verkäufer dazu", "How a new seller joins", "Як додати нового продавця", "Как добавить нового продавца"],
    tm_how_1: ["Verkäufer öffnet das Control Center und tippt auf „Registrieren“.", "The seller opens the Control Center and taps “Register”.", "Продавець відкриває Control Center і натискає «Реєстрація».", "Продавец открывает Control Center и нажимает «Регистрация»."],
    tm_how_2: ["Er erscheint hier unter „Anfragen“. Nummer wählen und „Freischalten“ tippen.", "They appear here under “Requests”. Pick a number and tap “Activate”.", "Він з’явиться тут у «Запитах». Оберіть номер і натисніть «Активувати».", "Он появится здесь в «Запросах». Выберите номер и нажмите «Активировать»."],
    tm_how_3: ["Danach sieht er nur „Verkauf“ und „Kunden & Kasse“ – keine Einstellungen, keine Korrekturen.", "After that they only see “Sales” and “Customers & till” – no settings, no corrections.", "Після цього він бачить лише «Продаж» і «Клієнти і каса» – без налаштувань і коригувань.", "После этого он видит только «Продажа» и «Клиенты и касса» – без настроек и корректировок."],
    tm_members: ["Team", "Team", "Команда", "Команда"],
    tm_requests: ["Anfragen", "Requests", "Запити", "Запросы"],
    tm_no_req: ["Keine offenen Anfragen.", "No open requests.", "Немає відкритих запитів.", "Нет открытых запросов."],
    tm_owner: ["Inhaber", "Owner", "Власник", "Владелец"],
    tm_you: ["du", "you", "ви", "вы"],
    tm_seller_no: ["Nummer", "Number", "Номер", "Номер"],
    tm_label: ["Anzeigename (optional)", "Display name (optional)", "Ім’я для показу (необов’язково)", "Отображаемое имя (необязательно)"],
    tm_activate: ["Freischalten", "Activate", "Активувати", "Активировать"],
    tm_save: ["Speichern", "Save", "Зберегти", "Сохранить"],
    tm_remove: ["Zugang sperren", "Block access", "Заблокувати доступ", "Заблокировать доступ"],
    tm_remove_q: ["{n} den Zugang wegnehmen?", "Take access away from {n}?", "Забрати доступ у {n}?", "Забрать доступ у {n}?"],
    tm_remove_p: ["Das Konto bleibt bestehen (Z-Club, Punkte), aber das Control Center ist für diese Person wieder gesperrt.", "The account stays (Z-Club, points), but the Control Center is locked for this person again.", "Акаунт залишиться (Z-Club, бали), але Control Center для цієї людини знову закритий.", "Аккаунт останется (Z-Club, баллы), но Control Center для этого человека снова закрыт."],
    tm_saved: ["Gespeichert.", "Saved.", "Збережено.", "Сохранено."],
    tm_removed: ["Zugang gesperrt.", "Access blocked.", "Доступ заблоковано.", "Доступ заблокирован."],
    tm_taken: ["Diese Nummer hat schon jemand.", "Someone already has this number.", "Цей номер уже зайнятий.", "Этот номер уже занят."],
    tm_find_t: ["Konto per E-Mail hinzufügen", "Add account by e-mail", "Додати акаунт за e-mail", "Добавить аккаунт по e-mail"],
    tm_find_p: ["Falls sich der Verkäufer in der App registriert hat: E-Mail eingeben.", "If the seller registered in the app: enter the e-mail.", "Якщо продавець зареєструвався в застосунку: введіть e-mail.", "Если продавец зарегистрировался в приложении: введите e-mail."],
    tm_find: ["Suchen", "Search", "Шукати", "Искать"],
    tm_not_found: ["Kein Konto mit dieser E-Mail.", "No account with this e-mail.", "Немає акаунта з цим e-mail.", "Нет аккаунта с этим e-mail."],
    tm_nomig: ["Für das Team muss der Inhaber zuerst SQL 000006 ausführen (Anleitung docs/SQL-000006-ANLEITUNG.md).", "For the team the owner must first run SQL 000006 (guide docs/SQL-000006-ANLEITUNG.md).", "Для команди власник має спершу виконати SQL 000006 (інструкція docs/SQL-000006-ANLEITUNG.md).", "Для команды владелец должен сначала выполнить SQL 000006 (инструкция docs/SQL-000006-ANLEITUNG.md)."],
    tm_admin_sql: ["Weitere Admins nur per SQL (Sicherheit).", "Further admins only via SQL (security).", "Інші адміни лише через SQL (безпека).", "Другие админы только через SQL (безопасность)."]
  };
  Object.keys(D).forEach(function (k) { I.dict[k] = D[k]; });
  var t = I.t;
  function noMig(e) { return /admin_team_list|admin_set_team_member|admin_find_account|PGRST202|42883|schema cache/i.test(String(e && (e.message || e.code) || "")); }
  function errMsg(e) { var m = String(e && e.message || e); return noMig(e) ? t("tm_nomig") : /seller number taken/.test(m) ? t("tm_taken") : SV.errText(e); }

  Z.views.team = {
    render: function (root) {
      root.innerHTML = Z.pageHead({ icon: "user", eyebrow: t("grp_system"), title: t("tm_title"), sub: t("tm_sub") }) + '<div id="tmBody"><div class="card card-pad muted">…</div></div>';
      var body = U.$("#tmBody", root);
      SV.client.rpc("admin_team_list").then(function (r) {
        if (r.error) throw r.error;
        draw(body, r.data || []);
      }).catch(function (e) { body.innerHTML = '<div class="notice ' + (noMig(e) ? "warn" : "bad") + '">' + icon("alert", 16) + "<span>" + esc(errMsg(e)) + "</span></div>"; });
    }
  };

  function numSel(cur, used) {
    var o = '<option value="">–</option>';
    for (var n = 1; n <= 9; n++) o += '<option value="' + n + '"' + (cur === n ? " selected" : "") + (used[n] && cur !== n ? " disabled" : "") + ">" + esc(t("au_seller_n", { n: n })) + "</option>";
    return '<select class="select tm-no" aria-label="' + esc(t("tm_seller_no")) + '">' + o + "</select>";
  }
  function person(u) { return '<div class="tm-who"><span class="avatar">' + esc(((u.display_name || u.first_name || u.email || "?").trim()[0] || "?").toUpperCase()) + '</span><div class="grow"><b>' + esc(u.display_name || u.first_name || "–") + (u.is_self ? ' <small class="faint">(' + esc(t("tm_you")) + ")</small>" : "") + '</b><small>' + esc(u.email || "") + "</small></div></div>"; }

  function draw(body, list) {
    var used = {}; list.forEach(function (u) { if (u.seller_no) used[u.seller_no] = 1; });
    var team = list.filter(function (u) { return u.role; }), req = list.filter(function (u) { return !u.role; });
    function row(u) {
      if (u.role === "admin") return '<div class="tm-row">' + person(u) + '<span class="badge b-purple">' + esc(t("tm_owner")) + " · Admin</span></div>";
      return '<div class="tm-row" data-u="' + esc(u.user_id) + '">' + person(u) +
        '<div class="tm-ctl">' + numSel(u.seller_no || null, used) + '<input class="input tm-label" maxlength="40" placeholder="' + esc(t("tm_label")) + '" value="' + esc(u.display_name || "") + '">' +
        (u.role ? '<button class="btn btn-sm" data-save>' + icon("check", 14) + esc(t("tm_save")) + '</button><button class="btn btn-sm btn-ghost" data-rm>' + icon("lock", 14) + esc(t("tm_remove")) + "</button>"
                : '<button class="btn btn-sm btn-primary" data-save>' + icon("check", 14) + esc(t("tm_activate")) + "</button>") + "</div></div>";
    }
    body.innerHTML =
      '<div class="card card-pad tm-how"><h4 class="pd-h">' + esc(t("tm_how_t")) + '</h4><ol><li>' + esc(t("tm_how_1")) + "</li><li>" + esc(t("tm_how_2")) + "</li><li>" + esc(t("tm_how_3")) + "</li></ol></div>" +
      '<div class="card" style="margin-top:16px"><div class="card-pad" style="padding-bottom:4px"><h4 class="pd-h">' + esc(t("tm_requests")) + ' <span class="badge b-neutral">' + req.length + "</span></h4></div>" + (req.length ? req.map(row).join("") : '<div class="card-pad faint">' + esc(t("tm_no_req")) + "</div>") + "</div>" +
      '<div class="card" style="margin-top:16px"><div class="card-pad" style="padding-bottom:4px"><h4 class="pd-h">' + esc(t("tm_members")) + "</h4></div>" + team.map(row).join("") + '<div class="card-pad faint" style="font-size:12px">' + icon("shield", 13) + " " + esc(t("tm_admin_sql")) + "</div></div>" +
      '<div class="card card-pad" style="margin-top:16px"><h4 class="pd-h">' + esc(t("tm_find_t")) + '</h4><p class="faint" style="margin:0 0 10px">' + esc(t("tm_find_p")) + '</p><form class="row" id="tmFind"><input class="input" type="email" id="tmMail" placeholder="name@example.com" autocomplete="off"><button class="btn" type="submit">' + icon("search", 15) + esc(t("tm_find")) + '</button></form><div id="tmFound" style="margin-top:10px"></div></div>';

    body.onclick = function (e) {
      var r = e.target.closest("[data-u]"); if (!r) return;
      var uid = r.dataset.u, u = list.filter(function (x) { return x.user_id === uid; })[0] || { user_id: uid };
      if (e.target.closest("[data-save]")) {
        var no = U.$(".tm-no", r).value, label = U.$(".tm-label", r).value.trim();
        SV.client.rpc("admin_set_team_member", { p_user: uid, p_role: "staff", p_seller_no: no ? +no : null, p_display_name: label || null }).then(function (x) {
          if (x.error) throw x.error; U.toast(t("tm_saved"), "good"); Z.render();
        }).catch(function (e2) { U.toast(errMsg(e2), "bad"); });
      }
      if (e.target.closest("[data-rm]")) {
        var n = u.display_name || u.first_name || u.email || "";
        U.confirm({ title: t("tm_remove_q", { n: n }), text: t("tm_remove_p"), ok: t("tm_remove") }).then(function (y) {
          if (!y) return;
          SV.client.rpc("admin_set_team_member", { p_user: uid, p_role: null }).then(function (x) {
            if (x.error) throw x.error; U.toast(t("tm_removed"), "good"); Z.render();
          }).catch(function (e2) { U.toast(errMsg(e2), "bad"); });
        });
      }
    };
    U.$("#tmFind", body).onsubmit = function (e) {
      e.preventDefault();
      var out = U.$("#tmFound", body);
      SV.client.rpc("admin_find_account", { p_email: U.$("#tmMail", body).value }).then(function (x) {
        if (x.error) throw x.error;
        var a = x.data;
        if (!a) { out.innerHTML = '<span class="faint">' + esc(t("tm_not_found")) + "</span>"; return; }
        if (a.role) { out.innerHTML = '<span class="faint">' + esc(a.email) + " · " + esc(a.role === "admin" ? t("tm_owner") : t("au_role_staff")) + "</span>"; return; }
        list.push({ user_id: a.user_id, email: a.email, first_name: a.first_name, role: null });
        draw(body, list);
      }).catch(function (e2) { out.innerHTML = '<span class="bad-t">' + esc(errMsg(e2)) + "</span>"; });
    };
  }
})();
