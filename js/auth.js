/* =====================================================================
   ZAPFZONE Control Center · Anmeldung (Supabase)
   ---------------------------------------------------------------------
   Ivan 2026-12-21: kein Demo-Zugang mehr. Beim Öffnen kommt sofort
   Anmelden / Registrieren. Rechte kommen aus der Datenbank:
     admin  → ganzes Control Center
     staff  → Verkäufer: Verkaufsfenster + Kunden & Kasse
     none   → "Warte auf Freischaltung" (Inhaber gibt Rechte im Bereich Team)
   ===================================================================== */
(function () {
  "use strict";
  var I = window.ZZI18N, U = window.ZZUI, SV = window.ZZServer, Z = window.ZZ;
  var esc = U.esc, icon = U.icon;
  var D = {
    au_title: ["Control Center", "Control Center", "Control Center", "Control Center"],
    au_sub: ["Verwaltung, Kasse und Z-Club von ZAPFZONE", "ZAPFZONE management, till and Z-Club", "Керування, каса і Z-Club ZAPFZONE", "Управление, касса и Z-Club ZAPFZONE"],
    au_tab_in: ["Anmelden", "Sign in", "Вхід", "Вход"],
    au_tab_up: ["Registrieren", "Register", "Реєстрація", "Регистрация"],
    au_first: ["Vorname", "First name", "Ім’я", "Имя"],
    au_email: ["E-Mail", "E-mail", "E-mail", "E-mail"],
    au_pw: ["Passwort", "Password", "Пароль", "Пароль"],
    au_pw2: ["Passwort wiederholen", "Repeat password", "Повторіть пароль", "Повторите пароль"],
    au_go_in: ["Anmelden", "Sign in", "Увійти", "Войти"],
    au_go_up: ["Konto erstellen", "Create account", "Створити акаунт", "Создать аккаунт"],
    au_up_p: ["Für Inhaber und Verkäufer. Nach der Registrierung schaltet der Inhaber dein Konto im Bereich „Team“ frei.", "For the owner and sellers. After registering, the owner activates your account under “Team”.", "Для власника і продавців. Після реєстрації власник активує ваш акаунт у розділі «Команда».", "Для владельца и продавцов. После регистрации владелец активирует ваш аккаунт в разделе «Команда»."],
    au_err_first: ["Bitte Vornamen eingeben.", "Please enter a first name.", "Введіть ім’я.", "Введите имя."],
    au_err_mail: ["Bitte gültige E-Mail eingeben.", "Please enter a valid e-mail.", "Введіть правильний e-mail.", "Введите правильный e-mail."],
    au_err_pw: ["Passwort: mindestens 6 Zeichen.", "Password: at least 6 characters.", "Пароль: щонайменше 6 символів.", "Пароль: минимум 6 символов."],
    au_err_pw2: ["Passwörter sind nicht gleich.", "Passwords do not match.", "Паролі не збігаються.", "Пароли не совпадают."],
    au_err_exists: ["Mit dieser E-Mail gibt es schon ein Konto. Bitte anmelden.", "An account with this e-mail already exists. Please sign in.", "Акаунт з цим e-mail уже є. Увійдіть.", "Аккаунт с этим e-mail уже есть. Войдите."],
    au_check_mail: ["Fast fertig: Bitte bestätige deine E-Mail über den Link im Postfach und melde dich dann an.", "Almost done: please confirm your e-mail with the link in your inbox, then sign in.", "Майже готово: підтвердіть e-mail за посиланням у пошті, потім увійдіть.", "Почти готово: подтвердите e-mail по ссылке в почте, затем войдите."],
    au_wait_t: ["Konto erstellt – wartet auf Freischaltung", "Account created – waiting for activation", "Акаунт створено – чекає на активацію", "Аккаунт создан – ждёт активации"],
    au_wait_p: ["Der Inhaber öffnet im Control Center „Team“ und gibt deinem Konto die Rolle Verkäufer. Danach hier auf „Erneut prüfen“ tippen.", "The owner opens “Team” in the Control Center and gives your account the seller role. Then tap “Check again” here.", "Власник відкриває «Команда» в Control Center і дає вашому акаунту роль продавця. Потім натисніть тут «Перевірити ще раз».", "Владелец открывает «Команда» в Control Center и даёт вашему аккаунту роль продавца. Потом нажмите здесь «Проверить снова»."],
    au_wait_acc: ["Angemeldet als {e}", "Signed in as {e}", "Ви увійшли як {e}", "Вы вошли как {e}"],
    au_recheck: ["Erneut prüfen", "Check again", "Перевірити ще раз", "Проверить снова"],
    au_signout: ["Abmelden", "Sign out", "Вийти", "Выйти"],
    au_off_t: ["Server nicht verbunden", "Server not connected", "Сервер не підключено", "Сервер не подключён"],
    au_off_p: ["In zz-config.js fehlen Project URL und Publishable key. Ohne Server gibt es keine Anmeldung.", "zz-config.js has no Project URL and publishable key. Without a server there is no sign-in.", "У zz-config.js немає Project URL і publishable key. Без сервера входу немає.", "В zz-config.js нет Project URL и publishable key. Без сервера входа нет."],
    au_secret: ["In zz-config.js steht ein geheimer Schlüssel. Er wird nicht benutzt: bitte entfernen und in Supabase neu erzeugen.", "zz-config.js contains a secret key. It is not used: remove it and rotate it in Supabase.", "У zz-config.js секретний ключ. Він не використовується: видаліть і перевипустіть його в Supabase.", "В zz-config.js секретный ключ. Он не используется: удалите и перевыпустите его в Supabase."],
    au_loading: ["Verbinde mit dem Server …", "Connecting to the server …", "Підключення до сервера …", "Подключение к серверу …"],
    au_secure: ["Geschützt durch Supabase-Anmeldung und Rechte in der Datenbank.", "Protected by Supabase sign-in and database rights.", "Захищено входом Supabase і правами в базі даних.", "Защищено входом Supabase и правами в базе данных."],
    au_role_admin: ["Inhaber · Admin", "Owner · Admin", "Власник · Адмін", "Владелец · Админ"],
    au_role_staff: ["Verkäufer", "Seller", "Продавець", "Продавец"],
    au_seller_n: ["Verkäufer {n}", "Seller {n}", "Продавець {n}", "Продавец {n}"]
  };
  Object.keys(D).forEach(function (k) { I.dict[k] = D[k]; });
  var t = I.t;
  var mode = "in";

  function shell(inner) {
    var app = document.getElementById("app");
    app.className = "";
    app.innerHTML = '<div class="gate au"><div class="gate-card au-card">' +
      '<img class="gate-logo" src="assets/logo.png" alt="ZAPFZONE" width="1181" height="337">' +
      '<div class="gate-tag"><span class="badge b-purple">' + esc(t("au_title")) + "</span></div>" + inner +
      '<div class="gate-langs">' + I.LANGS.map(function (l) { return '<button type="button" data-l="' + l + '" class="' + (l === I.lang() ? "on" : "") + '">' + esc(I.LANG_NAMES[l]) + "</button>"; }).join("") + "</div></div></div>";
    U.$$(".gate-langs button", app).forEach(function (b) { b.addEventListener("click", function () { I.setLang(b.dataset.l); route(); }); });
    return app;
  }
  function msg(kind, text) { return '<div class="notice ' + kind + '">' + icon(kind === "bad" ? "alert" : kind === "good" ? "check" : "info", 16) + "<span>" + esc(text) + "</span></div>"; }

  function loadingScreen() { shell('<p class="sub" style="margin:8px 0 0">' + esc(t("au_loading")) + "</p>"); }

  function form(note) {
    var up = mode === "up";
    var app = shell('<p class="sub">' + esc(t("au_sub")) + "</p>" +
      '<div class="au-tabs" role="tablist"><button type="button" role="tab" data-m="in" class="' + (up ? "" : "on") + '" aria-selected="' + !up + '">' + esc(t("au_tab_in")) + '</button><button type="button" role="tab" data-m="up" class="' + (up ? "on" : "") + '" aria-selected="' + up + '">' + esc(t("au_tab_up")) + "</button></div>" +
      (note || "") +
      '<form id="auForm" class="stack au-form" novalidate>' +
      (up ? U.field({ name: "first", label: t("au_first"), id: "auFirst", maxlength: 40 }) : "") +
      U.field({ name: "email", label: t("au_email"), type: "email", id: "auMail" }) +
      U.field({ name: "pw", label: t("au_pw"), type: "password", id: "auPw" }) +
      (up ? U.field({ name: "pw2", label: t("au_pw2"), type: "password", id: "auPw2" }) : "") +
      (up ? '<p class="faint au-hint">' + esc(t("au_up_p")) + "</p>" : "") +
      '<div class="notice bad" id="auErr" hidden></div>' +
      '<button class="btn btn-primary" type="submit" id="auGo">' + esc(t(up ? "au_go_up" : "au_go_in")) + icon("chev", 16) + "</button></form>" +
      '<div class="gate-foot">' + icon("shield", 13) + " " + esc(t("au_secure")) + "</div>");
    U.$("#auMail", app).setAttribute("autocomplete", up ? "email" : "username");
    U.$("#auPw", app).setAttribute("autocomplete", up ? "new-password" : "current-password");
    if (up) { U.$("#auPw2", app).setAttribute("autocomplete", "new-password"); U.$("#auFirst", app).setAttribute("autocomplete", "given-name"); }
    U.$$(".au-tabs button", app).forEach(function (b) { b.addEventListener("click", function () { mode = b.dataset.m; form(); }); });
    var f = U.$("#auForm", app), er = U.$("#auErr", app), go = U.$("#auGo", app);
    function fail(text) { go.disabled = false; er.hidden = false; er.textContent = text; }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      er.hidden = true;
      var mail = U.$("#auMail", app).value.trim(), pw = U.$("#auPw", app).value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return fail(t("au_err_mail"));
      if (pw.length < 6) return fail(t("au_err_pw"));
      go.disabled = true;
      if (!up) {
        SV.client.auth.signInWithPassword({ email: mail, password: pw }).then(function (r) {
          if (r.error) throw r.error;
          SV.user = r.data.user;
          return SV.loadRole();
        }).then(route, function (e2) { fail(SV.errText(e2)); });
        return;
      }
      var first = U.$("#auFirst", app).value.trim();
      if (!first) return fail(t("au_err_first"));
      if (pw !== U.$("#auPw2", app).value) return fail(t("au_err_pw2"));
      var lang = ["de", "en", "ua", "ru"].indexOf(I.lang()) >= 0 ? I.lang() : "de";
      SV.client.auth.signUp({ email: mail, password: pw, options: { data: { first_name: first, language: lang, staff_request: true } } }).then(function (r) {
        if (r.error) throw r.error;
        /* Supabase answers an existing e-mail with a user without identities */
        if (r.data.user && Array.isArray(r.data.user.identities) && r.data.user.identities.length === 0) { mode = "in"; form(msg("warn", t("au_err_exists"))); return null; }
        if (!r.data.session) { mode = "in"; form(msg("info", t("au_check_mail"))); return null; }
        SV.user = r.data.user;
        return SV.loadRole().then(route);
      }).catch(function (e2) {
        var m = String(e2 && e2.message || e2);
        if (/already registered|already exists/i.test(m)) { mode = "in"; form(msg("warn", t("au_err_exists"))); return; }
        if (/password/i.test(m) && /6|short|weak/i.test(m)) return fail(t("au_err_pw"));
        fail(SV.errText(e2));
      });
    });
    setTimeout(function () { var x = U.$(up ? "#auFirst" : "#auMail"); if (x) x.focus(); }, 30);
  }

  function waiting() {
    var app = shell('<h1>' + esc(t("au_wait_t")) + '</h1><p class="sub">' + esc(t("au_wait_p")) + "</p>" +
      '<div class="au-acc">' + icon("user", 16) + "<span>" + esc(t("au_wait_acc", { e: SV.user.email || "" })) + "</span></div>" +
      '<div class="stack" style="gap:10px"><button class="btn btn-primary" id="auRe">' + icon("refresh", 16) + esc(t("au_recheck")) + '</button><button class="btn" id="auOut">' + icon("power", 16) + esc(t("au_signout")) + "</button></div>");
    U.$("#auRe", app).onclick = function () { this.disabled = true; SV.loadRole().then(route, route); };
    U.$("#auOut", app).onclick = signOut;
  }

  function signOut() {
    var p = SV.client ? SV.client.auth.signOut() : Promise.resolve();
    return p.then(null, function () { /* offline: local session is dropped anyway */ }).then(function () {
      SV.user = null; SV.role = null; SV.staff = null; mode = "in";
      try { if (location.hash) history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* ignore */ }
      route();
    });
  }

  var started = null;
  function route() {
    if (SV.secret) { shell('<h1>' + esc(t("au_off_t")) + "</h1>" + msg("bad", t("au_secret"))); return; }
    if (!SV.configured) { shell('<h1>' + esc(t("au_off_t")) + "</h1>" + msg("warn", t("au_off_p"))); return; }
    if (SV.state === "error") { shell(msg("bad", SV.errText(SV.err)) + '<div style="margin-top:14px"><button class="btn btn-primary" onclick="location.reload()">' + icon("refresh", 16) + esc(t("au_recheck")) + "</button></div>"); return; }
    if (!SV.user) { form(); return; }
    if (SV.role !== "admin" && SV.role !== "staff") { waiting(); return; }
    started();
  }

  /* Label for the top bar: "Ivan · Inhaber" / "Verkäufer 2" */
  function who() {
    var u = SV.user || {}, m = u.user_metadata || {}, s = SV.staff || {};
    var name = (s.display_name || m.first_name || (u.email || "").split("@")[0] || "–").trim();
    var role = SV.role === "admin" ? t("au_role_admin") : s.seller_no ? t("au_seller_n", { n: s.seller_no }) : t("au_role_staff");
    return { name: name, role: role };
  }

  function boot(start) {
    started = start;
    if (!SV.configured || SV.secret) { route(); return; }
    loadingScreen();
    SV.init().then(route, route);
    /* session ended elsewhere (other tab, expired refresh token) */
    SV.ready.then(function () {
      if (SV.client) SV.client.auth.onAuthStateChange(function (ev) { if (ev === "SIGNED_OUT" && U.$(".app-ready")) { SV.user = null; SV.role = null; route(); } });
    });
  }

  window.ZZAuth = { boot: boot, signOut: signOut, who: who, route: route };
})();
