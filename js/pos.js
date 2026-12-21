/* =====================================================================
   ZAPFZONE Control Center · Verkauf (Verkaufsfenster)
   ---------------------------------------------------------------------
   Ivan 2026-12-21: eigenes Fenster für Verkäufe: Artikel antippen,
   Bar / Karte wählen, Rückgeld, Z-Club-Mitglied → Z-Points + Stempel.
   - Preise kommen vom Server (public.products); der Browser schickt nur
     Artikel-IDs und Mengen an staff_pos_sale() (Migration 000006).
   - Artikel ohne echten Preis (null oder Testpreis) sind nicht verkaufbar.
   - Kein zertifiziertes Kassensystem (KassenSichV/TSE): der offizielle
     Bon kommt aus der Registrierkasse, seine Nummer kann mitgespeichert werden.
   ===================================================================== */
(function () {
  "use strict";
  var I = window.ZZI18N, U = window.ZZUI, SV = window.ZZServer, Z = window.ZZ;
  var esc = U.esc, icon = U.icon;
  var D = {
    nav_pos: ["Verkauf", "Sales", "Продаж", "Продажа"],
    grp_pos: ["Kasse", "Till", "Каса", "Касса"],
    pos_title: ["Verkauf", "Sales", "Продаж", "Продажа"],
    pos_sub: ["Artikel antippen, Zahlungsart wählen, fertig.", "Tap items, pick the payment, done.", "Торкніться товарів, оберіть оплату, готово.", "Нажмите товары, выберите оплату, готово."],
    pos_tab_sell: ["Verkaufen", "Sell", "Продати", "Продать"],
    pos_tab_day: ["Tagesübersicht", "Day overview", "Підсумок дня", "Итог дня"],
    pos_search: ["Artikel suchen …", "Search items …", "Пошук товару …", "Поиск товара …"],
    pos_all: ["Alle", "All", "Усі", "Все"],
    pos_cart: ["Aktueller Verkauf", "Current sale", "Поточний продаж", "Текущая продажа"],
    pos_empty: ["Noch keine Artikel. Tippe links auf einen Artikel.", "No items yet. Tap an item on the left.", "Ще немає товарів. Торкніться товару зліва.", "Пока нет товаров. Нажмите на товар слева."],
    pos_free: ["Freier Betrag", "Free amount", "Довільна сума", "Свободная сумма"],
    pos_free_name: ["Bezeichnung", "Label", "Назва", "Название"],
    pos_free_def: ["Sonstiges", "Other", "Інше", "Прочее"],
    pos_add: ["Hinzufügen", "Add", "Додати", "Добавить"],
    pos_total: ["Summe", "Total", "Сума", "Итого"],
    pos_items_n: ["{n} Artikel", "{n} items", "{n} шт.", "{n} шт."],
    pos_pay: ["Zahlungsart", "Payment", "Оплата", "Оплата"],
    pos_cash: ["Bar", "Cash", "Готівка", "Наличные"],
    pos_card: ["Karte", "Card", "Картка", "Карта"],
    pos_other: ["Andere", "Other", "Інше", "Другое"],
    pos_given: ["Gegeben", "Given", "Отримано", "Получено"],
    pos_exact: ["Passend", "Exact", "Без решти", "Без сдачи"],
    pos_change: ["Rückgeld", "Change", "Решта", "Сдача"],
    pos_member: ["Z-Club-Mitglied (optional)", "Z-Club member (optional)", "Учасник Z-Club (необов’язково)", "Участник Z-Club (необязательно)"],
    pos_member_ph: ["ZZ-XXXXXX oder QR scannen", "ZZ-XXXXXX or scan QR", "ZZ-XXXXXX або скан QR", "ZZ-XXXXXX или скан QR"],
    pos_member_ok: ["{name} · {pts} Z-Points · {lv}", "{name} · {pts} Z-Points · {lv}", "{name} · {pts} Z-Points · {lv}", "{name} · {pts} Z-Points · {lv}"],
    pos_member_bad: ["Mitgliedsnummer nicht gefunden.", "Member number not found.", "Номер учасника не знайдено.", "Номер участника не найден."],
    pos_member_fmt: ["Format: ZZ-XXXXXX", "Format: ZZ-XXXXXX", "Формат: ZZ-XXXXXX", "Формат: ZZ-XXXXXX"],
    pos_pts_prev: ["+{n} Z-Points für diesen Einkauf", "+{n} Z-Points for this purchase", "+{n} Z-Points за цю покупку", "+{n} Z-Points за эту покупку"],
    pos_stamp: ["Stempel auf die Stammkarte", "Stamp on the loyalty card", "Штамп на картку", "Штамп на карту"],
    pos_tse: ["Bon-Nr. der Registrierkasse (optional)", "Receipt no. of the certified till (optional)", "Номер чека касового апарата (необов’язково)", "Номер чека кассового аппарата (необязательно)"],
    pos_finish: ["Verkauf abschließen · {sum}", "Complete sale · {sum}", "Завершити продаж · {sum}", "Завершить продажу · {sum}"],
    pos_clear: ["Leeren", "Clear", "Очистити", "Очистить"],
    pos_done_t: ["Verkauf {no} gespeichert", "Sale {no} saved", "Продаж {no} збережено", "Продажа {no} сохранена"],
    pos_done_pts: ["{n} Z-Points gutgeschrieben · Kontostand {b}", "{n} Z-Points credited · balance {b}", "Нараховано {n} Z-Points · баланс {b}", "Начислено {n} Z-Points · баланс {b}"],
    pos_done_stamp: ["Stempel vergeben ({s} von {c})", "Stamp given ({s} of {c})", "Штамп поставлено ({s} з {c})", "Штамп поставлен ({s} из {c})"],
    pos_done_dup: ["Dieser Verkauf war schon gespeichert (doppelt getippt). Nichts doppelt gebucht.", "This sale was already saved (double tap). Nothing booked twice.", "Цей продаж уже збережено (подвійне натискання). Нічого не списано двічі.", "Эта продажа уже сохранена (двойное нажатие). Ничего не проведено дважды."],
    pos_new: ["Neuer Verkauf", "New sale", "Новий продаж", "Новая продажа"],
    pos_noprice: ["Kein Preis", "No price", "Без ціни", "Без цены"],
    pos_testprice: ["Testpreis", "Test price", "Тестова ціна", "Тестовая цена"],
    pos_noprice_t: ["Dieser Artikel hat noch keinen echten Preis. Admin: Preis im Katalog setzen und unter „Kunden & Kasse → Katalog → Server“ ohne „Als Testprodukte markieren“ an den Server senden. Bis dahin „Freier Betrag“ nutzen.", "This item has no real price yet. Admin: set the price in the catalog and send it under “Customers & till → Catalog → server” without “Mark as test products”. Until then use “Free amount”.", "Цей товар ще не має реальної ціни. Адмін: вкажіть ціну в каталозі й надішліть у «Клієнти і каса → Каталог → сервер» без «Позначити як тестові товари». До того – «Довільна сума».", "У этого товара ещё нет реальной цены. Админ: укажите цену в каталоге и отправьте в «Клиенты и касса → Каталог → сервер» без «Пометить как тестовые товары». До тех пор – «Свободная сумма»."],
    pos_noprices_note: ["Noch kein Artikel hat einen echten Preis. Verkäufe gehen schon jetzt über „Freier Betrag“.", "No item has a real price yet. Sales already work with “Free amount”.", "Жоден товар ще не має реальної ціни. Продажі вже працюють через «Довільна сума».", "Ни у одного товара ещё нет реальной цены. Продажи уже работают через «Свободная сумма»."],
    pos_legal: ["Internes Verkaufsprotokoll mit Z-Club. Kein zertifiziertes Kassensystem (TSE): den offiziellen Bon gibt die Registrierkasse.", "Internal sales log with Z-Club. Not a certified cash register (TSE): the official receipt comes from the certified till.", "Внутрішній журнал продажів із Z-Club. Не сертифікована каса (TSE): офіційний чек дає касовий апарат.", "Внутренний журнал продаж с Z-Club. Не сертифицированная касса (TSE): официальный чек даёт кассовый аппарат."],
    pos_nomig: ["Die Datenbank kennt das Verkaufsfenster noch nicht. Der Inhaber muss zuerst SQL 000005 und 000006 ausführen (Anleitung docs/SQL-000006-ANLEITUNG.md).", "The database does not know the sales window yet. The owner must first run SQL 000005 and 000006 (guide docs/SQL-000006-ANLEITUNG.md).", "База даних ще не знає вікна продажу. Власник має спершу виконати SQL 000005 і 000006 (інструкція docs/SQL-000006-ANLEITUNG.md).", "База данных ещё не знает окно продажи. Владелец должен сначала выполнить SQL 000005 и 000006 (инструкция docs/SQL-000006-ANLEITUNG.md)."],
    pos_err_cash: ["Gegebener Betrag ist kleiner als die Summe.", "Amount given is less than the total.", "Отримана сума менша за суму покупки.", "Полученная сумма меньше итога."],
    pos_err_price: ["Ein Artikel hat keinen echten Preis mehr. Bitte entfernen.", "An item no longer has a real price. Please remove it.", "Товар більше не має реальної ціни. Видаліть його.", "У товара больше нет реальной цены. Удалите его."],
    pos_err_free: ["Betrag: 0,01 € bis 1.000 €.", "Amount: €0.01 to €1,000.", "Сума: 0,01 € – 1000 €.", "Сумма: 0,01 € – 1000 €."],
    pos_day: ["Tag", "Day", "День", "День"],
    pos_day_total: ["Umsatz", "Revenue", "Виручка", "Выручка"],
    pos_day_count: ["Verkäufe", "Sales", "Продажі", "Продажи"],
    pos_day_avg: ["Ø Bon", "Avg. sale", "Середній чек", "Средний чек"],
    pos_by_pay: ["Nach Zahlungsart", "By payment", "За оплатою", "По оплате"],
    pos_by_seller: ["Nach Verkäufer", "By seller", "За продавцем", "По продавцу"],
    pos_top: ["Meistverkauft", "Best sellers", "Найпопулярніше", "Самое продаваемое"],
    pos_list: ["Alle Verkäufe", "All sales", "Усі продажі", "Все продажи"],
    pos_none_day: ["An diesem Tag gibt es keine Verkäufe.", "No sales on this day.", "Цього дня продажів немає.", "В этот день продаж нет."],
    pos_void: ["Storno", "Void", "Сторно", "Сторно"],
    pos_voided: ["storniert", "voided", "сторновано", "сторнировано"],
    pos_void_q: ["Verkauf {no} stornieren?", "Void sale {no}?", "Сторнувати продаж {no}?", "Сторнировать продажу {no}?"],
    pos_void_p: ["Z-Points und Stempel dieses Verkaufs werden zurückgebucht. Grund:", "Z-Points and stamp of this sale are reversed. Reason:", "Z-Points і штамп цього продажу буде повернено. Причина:", "Z-Points и штамп этой продажи будут возвращены. Причина:"],
    pos_void_need: ["Bitte einen Grund eingeben.", "Please enter a reason.", "Вкажіть причину.", "Укажите причину."],
    pos_void_ok: ["Verkauf {no} storniert.", "Sale {no} voided.", "Продаж {no} сторновано.", "Продажа {no} сторнирована."],
    pos_csv: ["CSV für die Buchhaltung", "CSV for accounting", "CSV для бухгалтерії", "CSV для бухгалтерии"],
    pos_own_only: ["Du siehst deine eigenen Verkäufe. Alle Verkäufe sieht der Inhaber.", "You see your own sales. The owner sees all sales.", "Ви бачите свої продажі. Усі продажі бачить власник.", "Вы видите свои продажи. Все продажи видит владелец."]
  };
  Object.keys(D).forEach(function (k) { I.dict[k] = D[k]; });
  var t = I.t;

  /* ------------------------------------------------------------------ state */
  var CK = "zapfzone.admin.pos.cart";
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }
  function fresh() { return { ref: uuid(), lines: [], pay: "cash", given: "", member: "", stamp: false, tse: "" }; }
  var cart = (function () { try { var c = JSON.parse(sessionStorage.getItem(CK) || "null"); if (c && c.ref && Array.isArray(c.lines)) return c; } catch (e) { /* ignore */ } return fresh(); })();
  function keep() { try { sessionStorage.setItem(CK, JSON.stringify(cart)); } catch (e) { /* ignore */ } }
  var catalog = null; /* { prods, cats, at } */
  var memberInfo = null; /* { no, name, points, level } */
  var ui = { tab: "sell", cat: "all", q: "", busy: false, day: null };

  function eur(c) { return SV.eur(c); }
  function sellable(p) { return p && p.price_cents != null && !p.is_test; }
  function total() { return cart.lines.reduce(function (s, l) { return s + l.unit * l.qty; }, 0); }
  function count() { return cart.lines.reduce(function (s, l) { return s + l.qty; }, 0); }
  function rate() { return (catalog && catalog.rate) || 10; }
  function cents(v) { var n = Number(String(v || "").replace(/\s/g, "").replace(",", ".")); return isFinite(n) ? Math.round(n * 100) : NaN; }
  function berlinDay(d) { return new Date(d).toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" }); }
  function noMig(e) { var m = String(e && (e.message || e.code) || ""); return /staff_pos_sale|pos_sales|PGRST202|PGRST205|42883|42P01|schema cache/i.test(m); }

  function loadCatalog(force) {
    if (catalog && !force && Date.now() - catalog.at < 60000) return Promise.resolve(catalog);
    var c = SV.client;
    return Promise.all([
      c.from("products").select("id,name,brand,size_label,price_cents,is_test,category_id,image_url,min_age").eq("active", true).order("name"),
      c.from("categories").select("id,name,sort").eq("active", true).order("sort"),
      c.from("loyalty_settings").select("points_per_euro").maybeSingle()
    ]).then(function (r) {
      SV.must(r[0]); SV.must(r[1]);
      catalog = { prods: r[0].data || [], cats: r[1].data || [], rate: (!r[2].error && r[2].data && r[2].data.points_per_euro) || 10, at: Date.now() };
      return catalog;
    });
  }
  function catName(c) { var n = c.name || {}; return typeof n === "string" ? n : (n[I.lang()] || n.de || n.en || c.id); }

  /* ------------------------------------------------------------------ view */
  Z.views.pos = {
    render: function (root) {
      root.innerHTML = Z.pageHead({ icon: "euro", eyebrow: t("grp_pos"), title: t("pos_title"), sub: t("pos_sub") }) +
        '<div class="tabs" role="tablist"><button role="tab" data-pt="sell" class="' + (ui.tab === "sell" ? "on" : "") + '">' + icon("euro", 15) + esc(t("pos_tab_sell")) + '</button><button role="tab" data-pt="day" class="' + (ui.tab === "day" ? "on" : "") + '">' + icon("chart", 15) + esc(t("pos_tab_day")) + "</button></div>" +
        '<div id="posBody"><div class="card card-pad muted">…</div></div>';
      U.$$("[data-pt]", root).forEach(function (b) { b.addEventListener("click", function () { ui.tab = b.dataset.pt; Z.views.pos.render(root); }); });
      var body = U.$("#posBody", root);
      if (ui.tab === "day") { day(body); return; }
      loadCatalog().then(function () { sell(body); }, function (e) { body.innerHTML = '<div class="notice bad">' + icon("alert", 16) + "<span>" + esc(SV.errText(e)) + "</span></div>"; });
    }
  };

  /* ---------- sell */
  function sell(body) {
    var anyPrice = catalog.prods.some(sellable);
    body.innerHTML = '<div class="pos">' +
      '<section class="pos-left">' +
        '<div class="pos-search">' + icon("search", 16) + '<input id="posQ" type="search" autocomplete="off" placeholder="' + esc(t("pos_search")) + '" value="' + esc(ui.q) + '"></div>' +
        '<div class="pos-cats" id="posCats"></div>' +
        (anyPrice ? "" : '<div class="notice info" style="margin:0 0 12px">' + icon("info", 16) + "<span>" + esc(t("pos_noprices_note")) + "</span></div>") +
        '<div class="pos-grid" id="posGrid"></div>' +
      "</section>" +
      '<aside class="pos-right" id="posCart"></aside></div>' +
      '<p class="faint pos-legal">' + icon("shield", 13) + " " + esc(t("pos_legal")) + "</p>";
    var cats = U.$("#posCats", body), grid = U.$("#posGrid", body);
    function drawCats() {
      var used = {}; catalog.prods.forEach(function (p) { used[p.category_id] = 1; });
      cats.innerHTML = [["all", t("pos_all")]].concat(catalog.cats.filter(function (c) { return used[c.id]; }).map(function (c) { return [c.id, catName(c)]; }))
        .map(function (c) { return '<button type="button" data-cat="' + esc(c[0]) + '" class="' + (ui.cat === c[0] ? "on" : "") + '">' + esc(c[1]) + "</button>"; }).join("");
    }
    function drawGrid() {
      var q = ui.q.trim().toLowerCase();
      var list = catalog.prods.filter(function (p) {
        if (ui.cat !== "all" && p.category_id !== ui.cat) return false;
        return !q || ((p.name || "") + " " + (p.brand || "") + " " + (p.size_label || "")).toLowerCase().indexOf(q) >= 0;
      });
      list.sort(function (a, b) { return (sellable(b) ? 1 : 0) - (sellable(a) ? 1 : 0); });
      grid.innerHTML = list.map(function (p) {
        var ok = sellable(p), inCart = cart.lines.filter(function (l) { return l.id === p.id; })[0];
        return '<button type="button" class="pos-tile' + (ok ? "" : " off") + '" data-pid="' + esc(p.id) + '">' +
          '<span class="pt-img">' + (p.image_url ? '<img src="' + esc(p.image_url) + '" alt="" loading="lazy">' : '<img class="ph" src="assets/logo-drop.png" alt="">') +
          (inCart ? '<span class="pt-qty">' + inCart.qty + "</span>" : "") + (p.min_age ? '<span class="pt-age">' + p.min_age + "+</span>" : "") + "</span>" +
          '<span class="pt-name">' + esc(p.name) + "</span>" +
          '<span class="pt-meta">' + esc(p.size_label || p.brand || "") + "</span>" +
          '<span class="pt-price">' + (ok ? esc(eur(p.price_cents)) : esc(p.price_cents != null ? t("pos_testprice") : t("pos_noprice"))) + "</span></button>";
      }).join("") || '<div class="muted" style="padding:20px">' + esc(t("no_results")) + "</div>";
    }
    drawCats(); drawGrid(); drawCart();
    cats.addEventListener("click", function (e) { var b = e.target.closest("[data-cat]"); if (!b) return; ui.cat = b.dataset.cat; drawCats(); drawGrid(); });
    U.$("#posQ", body).addEventListener("input", function (e) { ui.q = e.target.value; drawGrid(); });
    grid.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pid]"); if (!b) return;
      var p = catalog.prods.filter(function (x) { return x.id === b.dataset.pid; })[0];
      if (!sellable(p)) { U.toast(t("pos_noprice_t"), "warn"); return; }
      var l = cart.lines.filter(function (x) { return x.id === p.id; })[0];
      if (l) l.qty = Math.min(99, l.qty + 1);
      else cart.lines.push({ id: p.id, name: p.name + (p.size_label ? " " + p.size_label : ""), unit: p.price_cents, qty: 1 });
      keep(); drawGrid(); drawCart();
      b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
    });
    body._redraw = function () { drawGrid(); drawCart(); };
  }

  function drawCart() {
    var el = U.$("#posCart"); if (!el) return;
    var sum = total(), given = cents(cart.given), pts = memberInfo ? Math.floor(sum * rate() / 100) : 0;
    var change = cart.pay === "cash" && cart.given !== "" && isFinite(given) ? given - sum : null;
    el.innerHTML = '<div class="card pos-cart">' +
      '<div class="pc-head"><b>' + esc(t("pos_cart")) + '</b><span class="faint">' + esc(t("pos_items_n", { n: count() })) + "</span>" + (cart.lines.length ? '<button type="button" class="btn btn-ghost btn-sm" data-clear>' + icon("trash", 14) + esc(t("pos_clear")) + "</button>" : "") + "</div>" +
      '<div class="pc-lines">' + (cart.lines.length ? cart.lines.map(function (l, i) {
        return '<div class="pc-line"><div class="grow"><b>' + esc(l.name) + '</b><small>' + esc(eur(l.unit)) + "</small></div>" +
          '<div class="pc-qty"><button type="button" data-dec="' + i + '" aria-label="−">−</button><span>' + l.qty + '</span><button type="button" data-inc="' + i + '" aria-label="+">+</button></div>' +
          '<b class="pc-sum">' + esc(eur(l.unit * l.qty)) + "</b></div>";
      }).join("") : '<div class="pc-empty">' + esc(t("pos_empty")) + "</div>") + "</div>" +
      '<details class="pc-free"' + (catalog && !catalog.prods.some(sellable) ? " open" : "") + '><summary>' + icon("plus", 14) + esc(t("pos_free")) + '</summary><div class="row" style="margin-top:8px"><input class="input" id="pfName" maxlength="60" placeholder="' + esc(t("pos_free_def")) + '" aria-label="' + esc(t("pos_free_name")) + '"><div class="input-affix" style="width:120px"><input class="input" id="pfAmt" inputmode="decimal" placeholder="0,00" aria-label="€"><span class="affix">€</span></div><button type="button" class="btn" id="pfAdd">' + esc(t("pos_add")) + "</button></div></details>" +
      '<div class="pc-total"><span>' + esc(t("pos_total")) + '</span><b id="pcSum">' + esc(eur(sum)) + "</b></div>" +
      '<div class="pc-sec"><div class="pc-lbl">' + esc(t("pos_pay")) + '</div><div class="pc-pay">' +
        [["cash", "euro", "pos_cash"], ["card", "tag", "pos_card"], ["other", "spark", "pos_other"]].map(function (p) { return '<button type="button" data-pay="' + p[0] + '" class="' + (cart.pay === p[0] ? "on" : "") + '">' + icon(p[1], 18) + esc(t(p[2])) + "</button>"; }).join("") + "</div>" +
        (cart.pay === "cash" ? '<div class="pc-cash"><div class="input-affix"><input class="input" id="pcGiven" inputmode="decimal" placeholder="' + esc(t("pos_given")) + '" value="' + esc(cart.given) + '" aria-label="' + esc(t("pos_given")) + '"><span class="affix">€</span></div>' +
          '<div class="pc-quick">' + [["x", t("pos_exact")], [500, "5 €"], [1000, "10 €"], [2000, "20 €"], [5000, "50 €"]].map(function (q) { return '<button type="button" data-q="' + q[0] + '">' + esc(q[1]) + "</button>"; }).join("") + "</div>" +
          '<div class="pc-change' + (change != null && change < 0 ? " neg" : "") + '"><span>' + esc(t("pos_change")) + "</span><b>" + (change == null ? "–" : esc(eur(change))) + "</b></div></div>" : "") + "</div>" +
      '<div class="pc-sec"><div class="pc-lbl">' + esc(t("pos_member")) + '</div><div class="row"><input class="input" id="pcMember" autocomplete="off" autocapitalize="characters" placeholder="' + esc(t("pos_member_ph")) + '" value="' + esc(cart.member) + '"><button type="button" class="btn btn-icon" id="pcScan" aria-label="' + esc(t("sv_scan")) + '" title="' + esc(t("sv_scan")) + '">' + icon("qr", 18) + "</button></div>" +
        '<div id="pcMemberInfo" class="pc-mi">' + memberLine(pts) + "</div>" +
        (memberInfo ? '<div style="margin-top:8px">' + U.sw("stamp", t("pos_stamp"), cart.stamp) + "</div>" : "") + "</div>" +
      '<details class="pc-tse"' + (cart.tse ? " open" : "") + '><summary>' + esc(t("pos_tse")) + '</summary><input class="input" id="pcTse" maxlength="64" autocomplete="off" value="' + esc(cart.tse) + '" style="margin-top:8px"></details>' +
      '<div class="notice bad" id="pcErr" hidden></div>' +
      '<button type="button" class="btn btn-primary pc-go" id="pcGo"' + (!cart.lines.length || ui.busy ? " disabled" : "") + ">" + icon("check", 18) + esc(t("pos_finish", { sum: eur(sum) })) + "</button></div>";
    bindCart(el);
    /* fixed bar on phones: lives in <body> (the view is animated with transform) */
    var fab = U.$("#posFab");
    if (!fab) { fab = U.el('<button type="button" class="pos-fab" id="posFab" hidden></button>'); document.body.appendChild(fab); }
    {
      fab.hidden = !cart.lines.length;
      fab.innerHTML = icon("euro", 16) + "<span>" + esc(t("pos_items_n", { n: count() })) + "</span><b>" + esc(eur(sum)) + "</b>" + icon("down", 16);
      fab.onclick = function () { el.scrollIntoView({ behavior: "smooth", block: "start" }); };
    }
  }
  function memberLine(pts) {
    if (!memberInfo) return "";
    return '<span class="badge b-purple">' + esc(memberInfo.no) + "</span> " + esc(t("pos_member_ok", { name: memberInfo.name, pts: U.num(memberInfo.points), lv: memberInfo.level })) +
      (pts > 0 ? '<div class="pc-pts">' + icon("bolt", 14) + esc(t("pos_pts_prev", { n: pts })) + "</div>" : "");
  }
  function bindCart(el) {
    el.onclick = function (e) {
      var b;
      if ((b = e.target.closest("[data-inc]"))) { cart.lines[+b.dataset.inc].qty = Math.min(99, cart.lines[+b.dataset.inc].qty + 1); return changed(); }
      if ((b = e.target.closest("[data-dec]"))) { var l = cart.lines[+b.dataset.dec]; l.qty--; if (l.qty < 1) cart.lines.splice(+b.dataset.dec, 1); return changed(); }
      if (e.target.closest("[data-clear]")) { var ref = cart.ref; cart = fresh(); cart.ref = ref; memberInfo = null; return changed(); }
      if ((b = e.target.closest("[data-pay]"))) { cart.pay = b.dataset.pay; return changed(); }
      if ((b = e.target.closest("[data-q]"))) { var s = total(); cart.given = b.dataset.q === "x" ? (s / 100).toFixed(2).replace(".", ",") : String(+b.dataset.q / 100).replace(".", ","); return changed(); }
      if (e.target.closest("#pfAdd")) return addFree(el);
      if (e.target.closest("#pcScan")) { SV.scanQR(function (code) { var m = SV.memberFrom(code); if (!m) { U.toast(t("sv_scan_bad"), "warn"); return; } cart.member = m; keep(); lookup(); }); return; }
      if (e.target.closest("#pcGo")) return finish(el);
    };
    var g = U.$("#pcGiven", el);
    if (g) g.oninput = function () { cart.given = g.value; keep(); var s = total(), v = cents(g.value), ch = U.$(".pc-change", el); var c = g.value !== "" && isFinite(v) ? v - s : null; ch.classList.toggle("neg", c != null && c < 0); U.$("b", ch).textContent = c == null ? "–" : eur(c); };
    var m = U.$("#pcMember", el);
    m.onchange = function () { cart.member = m.value.trim().toUpperCase(); keep(); lookup(); };
    m.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); m.blur(); } };
    var st = U.$('[name="stamp"]', el); if (st) st.onchange = function () { cart.stamp = st.checked; keep(); };
    var ts = U.$("#pcTse", el); ts.oninput = function () { cart.tse = ts.value; keep(); };
    var fa = U.$("#pfAmt", el); fa.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); addFree(el); } };
  }
  function changed() { keep(); var b = U.$("#posBody"); if (b && b._redraw) b._redraw(); else drawCart(); }
  function addFree(el) {
    var c = cents(U.$("#pfAmt", el).value), n = U.$("#pfName", el).value.trim() || t("pos_free_def");
    if (!isFinite(c) || c < 1 || c > 100000) { U.toast(t("pos_err_free"), "warn"); return; }
    cart.lines.push({ id: null, name: n.slice(0, 60), unit: c, qty: 1 });
    changed();
  }
  function lookup() {
    var no = cart.member;
    memberInfo = null;
    if (!no) { drawCart(); return; }
    var m = SV.memberFrom(no);
    if (!m) { drawCart(); U.$("#pcMemberInfo").innerHTML = '<span class="bad-t">' + esc(t("pos_member_fmt")) + "</span>"; return; }
    cart.member = m; keep();
    SV.client.from("zclub_accounts").select("user_id,member_no,points,lifetime_points").eq("member_no", m).maybeSingle().then(function (r) {
      if (r.error || !r.data) { drawCart(); U.$("#pcMemberInfo").innerHTML = '<span class="bad-t">' + esc(r.error ? SV.errText(r.error) : t("pos_member_bad")) + "</span>"; return; }
      var acc = r.data;
      return SV.client.from("profiles").select("first_name,last_name").eq("id", acc.user_id).maybeSingle().then(function (p) {
        memberInfo = { no: acc.member_no, name: SV.fullName(p.data), points: acc.points, level: SV.level(acc.lifetime_points) };
        drawCart();
      });
    });
  }
  function finish(el) {
    var err = U.$("#pcErr", el), sum = total();
    err.hidden = true;
    var given = cart.pay === "cash" && cart.given !== "" ? cents(cart.given) : null;
    if (given != null && (!isFinite(given) || given < sum)) { err.hidden = false; err.textContent = t("pos_err_cash"); return; }
    if (cart.member && !memberInfo) { err.hidden = false; err.textContent = t("pos_member_bad"); return; }
    ui.busy = true; U.$("#pcGo", el).disabled = true;
    var items = cart.lines.map(function (l) { return l.id ? { product_id: l.id, qty: l.qty } : { name: l.name, unit_cents: l.unit, qty: l.qty }; });
    SV.client.rpc("staff_pos_sale", {
      p_items: items, p_payment: cart.pay, p_client_ref: cart.ref, p_member_no: memberInfo ? memberInfo.no : null,
      p_stamp: !!(memberInfo && cart.stamp), p_cash_given_cents: given, p_tse_receipt: cart.tse.trim() || null
    }).then(function (r) {
      ui.busy = false;
      if (r.error) throw r.error;
      done(r.data);
    }).catch(function (e) {
      ui.busy = false;
      var m = String(e && e.message || e);
      err.hidden = false;
      err.textContent = noMig(e) ? t("pos_nomig") : /without real price|unknown product/.test(m) ? t("pos_err_price") : /cash given/.test(m) ? t("pos_err_cash") : /unknown member/.test(m) ? t("pos_member_bad") : /not allowed|42501/.test(m) ? t("sv_err_noright") : SV.errText(e);
      var b = U.$("#pcGo", el); if (b) b.disabled = false;
      if (/without real price|unknown product/.test(m)) loadCatalog(true);
    });
  }
  function done(res) {
    cart = fresh(); memberInfo = null; keep();
    var ov = U.el('<div class="overlay pos-done" role="presentation"><div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="pdT">' +
      '<div class="pd-ic">' + icon("check", 30) + "</div>" +
      '<h3 id="pdT">' + esc(t("pos_done_t", { no: res.sale_no })) + "</h3>" +
      (res.duplicate ? '<div class="notice warn">' + icon("info", 16) + "<span>" + esc(t("pos_done_dup")) + "</span></div>" : "") +
      '<div class="pd-sum"><span>' + esc(t("pos_total")) + "</span><b>" + esc(eur(res.total_cents)) + "</b></div>" +
      '<div class="pd-row"><span>' + esc(t("pos_pay")) + "</span><b>" + esc(t({ cash: "pos_cash", card: "pos_card", other: "pos_other" }[res.payment] || "pos_other")) + "</b></div>" +
      (res.change_cents != null ? '<div class="pd-change"><span>' + esc(t("pos_change")) + "</span><b>" + esc(eur(res.change_cents)) + "</b></div>" : "") +
      (res.points > 0 ? '<div class="pd-row good">' + icon("bolt", 15) + esc(t("pos_done_pts", { n: res.points, b: U.num(res.member_points) })) + "</div>" : "") +
      (res.stamp_added ? '<div class="pd-row good">' + icon("check", 15) + esc(t("pos_done_stamp", { s: res.stamps_total, c: res.stamps_per_card })) + "</div>" : "") +
      '<button class="btn btn-primary" data-new style="width:100%;height:48px;margin-top:14px">' + icon("plus", 16) + esc(t("pos_new")) + "</button></div></div>");
    document.body.appendChild(ov);
    function close() { ov.remove(); document.removeEventListener("keydown", onKey); var b = U.$("#posBody"); if (b && b._redraw) b._redraw(); var q = U.$("#posQ"); if (q) q.focus(); }
    function onKey(e) { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); close(); } }
    U.$("[data-new]", ov).onclick = close;
    document.addEventListener("keydown", onKey);
    setTimeout(function () { var b = U.$("[data-new]", ov); if (b) b.focus(); }, 30);
  }

  /* ---------- day overview */
  function day(body) {
    var d = ui.day || berlinDay(Date.now());
    body.innerHTML = '<div class="row wrap" style="margin-bottom:14px"><label class="row" style="gap:8px"><span class="muted">' + esc(t("pos_day")) + '</span><input class="input" type="date" id="pdDay" value="' + esc(d) + '" style="width:170px"></label><div class="grow"></div><button class="btn btn-sm" id="pdCsv">' + icon("download", 15) + esc(t("pos_csv")) + '</button></div><div id="pdBody"><div class="card card-pad muted">…</div></div>';
    U.$("#pdDay", body).onchange = function (e) { ui.day = e.target.value || null; day(body); };
    var from = new Date(d + "T00:00:00Z"); from.setUTCHours(from.getUTCHours() - 14);
    var to = new Date(d + "T00:00:00Z"); to.setUTCHours(to.getUTCHours() + 38);
    var out = U.$("#pdBody", body), rows = [];
    SV.client.from("pos_sales").select("*, pos_sale_items(*)").gte("created_at", from.toISOString()).lt("created_at", to.toISOString()).order("created_at", { ascending: false }).then(function (r) {
      if (r.error) throw r.error;
      rows = (r.data || []).filter(function (s) { return berlinDay(s.created_at) === d; });
      drawDay(out, rows);
    }).catch(function (e) { out.innerHTML = '<div class="notice ' + (noMig(e) ? "warn" : "bad") + '">' + icon("alert", 16) + "<span>" + esc(noMig(e) ? t("pos_nomig") : SV.errText(e)) + "</span></div>"; });
    U.$("#pdCsv", body).onclick = function () {
      var lines = [["sale_no", "time", "seller", "payment", "total_eur", "cash_given_eur", "change_eur", "member_no", "points", "receipt", "status", "items"].join(";")];
      rows.slice().reverse().forEach(function (s) {
        lines.push([s.sale_no, new Date(s.created_at).toLocaleString("de-DE", { timeZone: "Europe/Berlin" }), s.seller_label || "", s.payment, (s.total_cents / 100).toFixed(2).replace(".", ","),
          s.cash_given_cents != null ? (s.cash_given_cents / 100).toFixed(2).replace(".", ",") : "", s.change_cents != null ? (s.change_cents / 100).toFixed(2).replace(".", ",") : "",
          s.member_no || "", s.points, s.tse_receipt || "", s.status, (s.pos_sale_items || []).map(function (i) { return i.qty + "x " + i.name; }).join(" | ")]
          .map(function (v) { v = String(v == null ? "" : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(";"));
      });
      U.download("zapfzone-verkauf-" + d + ".csv", "\ufeff" + lines.join("\n"), "text/csv");
    };
  }
  function drawDay(out, rows) {
    var ok = rows.filter(function (s) { return s.status === "done"; });
    var sum = ok.reduce(function (a, s) { return a + s.total_cents; }, 0);
    var byPay = { cash: 0, card: 0, other: 0 }, bySel = {}, top = {};
    ok.forEach(function (s) {
      byPay[s.payment] = (byPay[s.payment] || 0) + s.total_cents;
      var k = s.seller_label || "–"; bySel[k] = bySel[k] || { n: 0, c: 0 }; bySel[k].n++; bySel[k].c += s.total_cents;
      (s.pos_sale_items || []).forEach(function (i) { top[i.name] = (top[i.name] || 0) + i.qty; });
    });
    function k(ic, l, v) { return '<div class="card kpi"><div class="k-lbl"><span class="k-ic">' + icon(ic, 16) + "</span>" + esc(l) + '</div><div class="k-val">' + esc(v) + "</div></div>"; }
    var admin = SV.role === "admin";
    out.innerHTML = (admin ? "" : '<div class="notice info" style="margin-bottom:14px">' + icon("info", 16) + "<span>" + esc(t("pos_own_only")) + "</span></div>") +
      '<div class="grid-4">' + k("euro", t("pos_day_total"), eur(sum)) + k("orders", t("pos_day_count"), U.num(ok.length)) + k("chart", t("pos_day_avg"), ok.length ? eur(Math.round(sum / ok.length)) : "–") + k("bolt", "Z-Points", U.num(ok.reduce(function (a, s) { return a + s.points; }, 0))) + "</div>" +
      '<div class="grid-3" style="margin-top:16px">' +
        '<div class="card card-pad"><h4 class="pd-h">' + esc(t("pos_by_pay")) + "</h4>" + [["cash", "pos_cash"], ["card", "pos_card"], ["other", "pos_other"]].map(function (p) { return '<div class="pd-kv"><span>' + esc(t(p[1])) + "</span><b>" + esc(eur(byPay[p[0]] || 0)) + "</b></div>"; }).join("") + "</div>" +
        '<div class="card card-pad"><h4 class="pd-h">' + esc(t("pos_by_seller")) + "</h4>" + (Object.keys(bySel).length ? Object.keys(bySel).sort().map(function (s) { return '<div class="pd-kv"><span>' + esc(s) + ' <small class="faint">· ' + bySel[s].n + "</small></span><b>" + esc(eur(bySel[s].c)) + "</b></div>"; }).join("") : '<div class="faint">–</div>') + "</div>" +
        '<div class="card card-pad"><h4 class="pd-h">' + esc(t("pos_top")) + "</h4>" + (Object.keys(top).length ? Object.keys(top).sort(function (a, b) { return top[b] - top[a]; }).slice(0, 6).map(function (n) { return '<div class="pd-kv"><span>' + esc(n) + "</span><b>" + top[n] + "×</b></div>"; }).join("") : '<div class="faint">–</div>') + "</div>" +
      "</div>" +
      '<div class="card" style="margin-top:16px"><div class="card-pad" style="padding-bottom:0"><h4 class="pd-h">' + esc(t("pos_list")) + "</h4></div>" +
      (rows.length ? '<div class="pd-list">' + rows.map(function (s) {
        var v = s.status === "void";
        return '<div class="pd-sale' + (v ? " void" : "") + '"><div class="ps-main"><b>' + esc(s.sale_no) + '</b> <span class="faint">' + esc(new Date(s.created_at).toLocaleTimeString(I.locale(), { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" })) + " · " + esc(s.seller_label || "–") + "</span>" +
          '<small>' + esc((s.pos_sale_items || []).map(function (i) { return i.qty + "× " + i.name; }).join(", ")) + "</small>" +
          (s.member_no ? '<small class="faint">' + esc(s.member_no) + (s.points ? " · +" + s.points + " Z-Points" : "") + (s.stamp ? " · ✓" : "") + "</small>" : "") +
          (s.tse_receipt ? '<small class="faint">Bon ' + esc(s.tse_receipt) + "</small>" : "") +
          (v ? '<small class="bad-t">' + esc(t("pos_voided")) + (s.void_reason ? ": " + esc(s.void_reason) : "") + "</small>" : "") + "</div>" +
          '<span class="badge ' + (s.payment === "cash" ? "b-good" : s.payment === "card" ? "b-info" : "b-neutral") + '">' + esc(t({ cash: "pos_cash", card: "pos_card", other: "pos_other" }[s.payment])) + "</span>" +
          '<b class="ps-sum">' + esc(eur(s.total_cents)) + "</b>" +
          (admin && !v ? '<button class="btn btn-sm" data-void="' + esc(s.id) + '" data-no="' + esc(s.sale_no) + '">' + esc(t("pos_void")) + "</button>" : "") + "</div>";
      }).join("") + "</div>" : '<div class="card-pad muted">' + esc(t("pos_none_day")) + "</div>") + "</div>";
    out.onclick = function (e) {
      var b = e.target.closest("[data-void]"); if (!b) return;
      var reason = "";
      U.confirm({ title: t("pos_void_q", { no: b.dataset.no }), html: "<p>" + esc(t("pos_void_p")) + '</p><input class="input" id="pvR" maxlength="120">', ok: t("pos_void"), tone: "bad" }).then(function (y) {
        if (!y) return;
        if (!reason.trim()) { U.toast(t("pos_void_need"), "warn"); return; }
        SV.client.rpc("admin_pos_void", { p_sale: b.dataset.void, p_reason: reason.trim() }).then(function (r) {
          if (r.error) throw r.error;
          U.toast(t("pos_void_ok", { no: b.dataset.no }), "good"); Z.render();
        }).catch(function (e2) { U.toast(SV.errText(e2), "bad"); });
      });
      var inp = document.getElementById("pvR");
      if (inp) { inp.addEventListener("input", function () { reason = inp.value; }); setTimeout(function () { inp.focus(); }, 30); }
    };
  }
})();
