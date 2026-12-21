/* ZAPFZONE Control Center · Server (Supabase)
 * ---------------------------------------------------------------------
 * Connects the Control Center to the same Supabase project as the app.
 * - Only the public Project URL + publishable key from zz-config.js.
 *   A secret / service_role key is refused and never needed.
 * - Every right is checked by the database (RLS + is_admin()/is_staff()).
 *   Without an admin login this page sees no customer data at all.
 * Sections: overview, Kasse (book Z-Points), customers, demo orders,
 * notifications, coupons, catalog transfer.
 */
(function () {
  "use strict";
  var I = window.ZZI18N, U = window.ZZUI, Z = window.ZZ, esc = U.esc, icon = U.icon;

  /* ------------------------------------------------------------------ texts [de, en, ua, ru] */
  var D = {
    grp_server: ["Server", "Server", "Сервер", "Сервер"],
    nav_server: ["Kunden & Kasse", "Customers & till", "Клієнти й каса", "Клиенты и касса"],
    sv_title: ["Server · echte Kundendaten", "Server · real customer data", "Сервер · справжні дані клієнтів", "Сервер · настоящие данные клиентов"],
    sv_sub: ["Gleiche Datenbank wie die App. Rechte prüft der Server.", "Same database as the app. The server checks every right.", "Та сама база, що й у застосунку. Права перевіряє сервер.", "Та же база, что и в приложении. Права проверяет сервер."],
    sv_off: ["Kein Server eingetragen. Trage in zz-config.js die Project URL und den Publishable key ein (wie in der App).", "No server configured. Put the Project URL and publishable key into zz-config.js (same as the app).", "Сервер не налаштовано. Впишіть Project URL і publishable key у zz-config.js (як у застосунку).", "Сервер не настроен. Впишите Project URL и publishable key в zz-config.js (как в приложении)."],
    sv_secret: ["In zz-config.js steht ein geheimer Schlüssel. Er wird nicht benutzt. Sofort entfernen und in Supabase neu erzeugen.", "zz-config.js contains a secret key. It is not used. Remove it now and rotate it in Supabase.", "У zz-config.js секретний ключ. Він не використовується. Негайно видаліть і перевипустіть у Supabase.", "В zz-config.js секретный ключ. Он не используется. Немедленно удалите и перевыпустите в Supabase."],
    sv_login: ["Admin-Anmeldung", "Admin sign-in", "Вхід адміністратора", "Вход администратора"],
    sv_login_p: ["Mit deinem App-Konto anmelden. Zugang haben nur Konten, die in admin_users stehen.", "Sign in with your app account. Only accounts listed in admin_users get access.", "Увійдіть своїм акаунтом застосунку. Доступ мають лише акаунти з admin_users.", "Войдите своим аккаунтом приложения. Доступ есть только у аккаунтов из admin_users."],
    sv_email: ["E-Mail", "E-mail", "E-mail", "E-mail"],
    sv_pw: ["Passwort", "Password", "Пароль", "Пароль"],
    sv_signin: ["Anmelden", "Sign in", "Увійти", "Войти"],
    sv_signout: ["Abmelden", "Sign out", "Вийти", "Выйти"],
    sv_bad_login: ["E-Mail oder Passwort falsch.", "Wrong e-mail or password.", "Неправильний e-mail або пароль.", "Неверный e-mail или пароль."],
    sv_unconfirmed: ["E-Mail noch nicht bestätigt.", "E-mail not confirmed yet.", "E-mail ще не підтверджено.", "E-mail ещё не подтверждён."],
    sv_neterr: ["Server nicht erreichbar.", "Server unreachable.", "Сервер недоступний.", "Сервер недоступен."],
    sv_norole: ["Dieses Konto hat noch keine Admin- oder Verkäuferrechte. Rechte vergibt der Inhaber im Bereich „Team“.", "This account has no admin or seller rights yet. The owner grants them under “Team”.", "Цей акаунт ще не має прав адміністратора чи продавця. Права надає власник у розділі «Команда».", "У этого аккаунта ещё нет прав администратора или продавца. Права выдаёт владелец в разделе «Команда»."],
    sv_role_admin: ["Admin", "Admin", "Адмін", "Админ"],
    sv_role_staff: ["Verkäufer", "Seller", "Продавець", "Продавец"],
    sv_signed: ["Angemeldet als {e}", "Signed in as {e}", "Увійшли як {e}", "Вход: {e}"],
    sv_tab_overview: ["Übersicht", "Overview", "Огляд", "Обзор"],
    sv_tab_kasse: ["Kasse", "Till", "Каса", "Касса"],
    sv_tab_customers: ["Kunden", "Customers", "Клієнти", "Клиенты"],
    sv_tab_orders: ["App-Bestellungen", "App orders", "Замовлення з застосунку", "Заказы из приложения"],
    sv_tab_notif: ["Mitteilungen", "Notifications", "Повідомлення", "Уведомления"],
    sv_tab_coupons: ["Gutscheine", "Coupons", "Купони", "Купоны"],
    sv_tab_catalog: ["Katalog → Server", "Catalog → server", "Каталог → сервер", "Каталог → сервер"],
    sv_k_customers: ["Kunden mit Konto", "Customers with account", "Клієнтів з акаунтом", "Клиентов с аккаунтом"],
    sv_k_orders: ["App-Testbestellungen", "App test orders", "Тестових замовлень", "Тестовых заказов"],
    sv_k_points: ["Z-Points im Umlauf", "Z-Points outstanding", "Z-Points на рахунках", "Z-Points на счетах"],
    sv_k_products: ["Produkte auf dem Server", "Products on the server", "Товарів на сервері", "Товаров на сервере"],
    sv_load_err: ["Laden fehlgeschlagen: {m}", "Loading failed: {m}", "Не вдалося завантажити: {m}", "Не удалось загрузить: {m}"],
    sv_reload: ["Neu laden", "Reload", "Оновити", "Обновить"],
    sv_none: ["Noch keine Einträge.", "No entries yet.", "Записів ще немає.", "Записей пока нет."],
    sv_member: ["Mitgliedsnummer", "Member number", "Номер учасника", "Номер участника"],
    sv_member_ph: ["ZZ-XXXXXX oder QR scannen", "ZZ-XXXXXX or scan QR", "ZZ-XXXXXX або скан QR", "ZZ-XXXXXX или скан QR"],
    sv_find: ["Suchen", "Find", "Знайти", "Найти"],
    sv_kasse_p: ["Kunde zeigt den Mitglieds-QR in der App. Ein USB-Scanner tippt den Code ins Feld, oder Nummer abtippen.", "The customer shows the member QR in the app. A USB scanner types the code into the field, or type the number.", "Клієнт показує QR учасника в застосунку. USB-сканер вводить код у поле, або введіть номер вручну.", "Клиент показывает QR участника в приложении. USB-сканер вводит код в поле, или введите номер вручную."],
    sv_unknown_member: ["Mitgliedsnummer nicht gefunden.", "Member number not found.", "Номер учасника не знайдено.", "Номер участника не найден."],
    sv_bad_member: ["Format: ZZ- und 6 Zeichen.", "Format: ZZ- and 6 characters.", "Формат: ZZ- і 6 символів.", "Формат: ZZ- и 6 символов."],
    sv_points: ["Z-Points", "Z-Points", "Z-Points", "Z-Points"],
    sv_lifetime: ["Gesamt gesammelt", "Collected in total", "Зібрано всього", "Собрано всего"],
    sv_level: ["Stufe", "Level", "Рівень", "Уровень"],
    sv_amount: ["Kaufbetrag", "Purchase amount", "Сума покупки", "Сумма покупки"],
    sv_rate: ["Z-Points pro 1 €", "Z-Points per €1", "Z-Points за 1 €", "Z-Points за 1 €"],
    sv_rate_help: ["Regel legst du fest. Wird nur in diesem Browser gespeichert.", "You set the rule. Saved in this browser only.", "Правило визначаєте ви. Зберігається лише в цьому браузері.", "Правило задаёте вы. Сохраняется только в этом браузере."],
    sv_receipt: ["Beleg-Nr.", "Receipt no.", "Номер чека", "Номер чека"],
    sv_book: ["{n} Z-Points buchen", "Book {n} Z-Points", "Нарахувати {n} Z-Points", "Начислить {n} Z-Points"],
    sv_booked: ["{n} Z-Points gebucht. Neuer Stand: {p}", "{n} Z-Points booked. New balance: {p}", "Нараховано {n} Z-Points. Новий баланс: {p}", "Начислено {n} Z-Points. Новый баланс: {p}"],
    sv_purchase_reason: ["Kauf im Kiosk", "Purchase at the kiosk", "Покупка в кіоску", "Покупка в киоске"],
    sv_book_err: ["Buchung abgelehnt: {m}", "Booking refused: {m}", "Операцію відхилено: {m}", "Операция отклонена: {m}"],
    sv_last_tx: ["Letzte Buchungen", "Latest bookings", "Останні операції", "Последние операции"],
    sv_name: ["Name", "Name", "Ім'я", "Имя"],
    sv_since: ["Kunde seit", "Customer since", "Клієнт з", "Клиент с"],
    sv_lang: ["Sprache", "Language", "Мова", "Язык"],
    sv_phone: ["Telefon", "Phone", "Телефон", "Телефон"],
    sv_search: ["Name oder Nummer …", "Name or number …", "Ім'я або номер …", "Имя или номер …"],
    sv_no_email: ["E-Mail-Adressen zeigt die Admin-Seite bewusst nicht an (Datenschutz). Sie stehen nur in Supabase → Authentication.", "This page deliberately shows no e-mail addresses (privacy). They are only in Supabase → Authentication.", "Адреси e-mail ця сторінка навмисно не показує (захист даних). Вони є лише в Supabase → Authentication.", "Адреса e-mail эта страница намеренно не показывает (защита данных). Они есть только в Supabase → Authentication."],
    sv_adjust: ["Z-Points buchen oder korrigieren", "Book or correct Z-Points", "Нарахувати або скоригувати Z-Points", "Начислить или скорректировать Z-Points"],
    sv_delta: ["Punkte (+/−)", "Points (+/−)", "Бали (+/−)", "Баллы (+/−)"],
    sv_source: ["Art", "Type", "Тип", "Тип"],
    sv_reason: ["Grund", "Reason", "Причина", "Причина"],
    src_purchase: ["Kauf", "Purchase", "Покупка", "Покупка"],
    src_admin: ["Admin", "Admin", "Адмін", "Админ"],
    src_reward: ["Prämie", "Reward", "Нагорода", "Награда"],
    src_correction: ["Korrektur", "Correction", "Коригування", "Корректировка"],
    src_redeem: ["Eingelöst", "Redeemed", "Списано", "Списано"],
    sv_grant: ["Gutschein schenken", "Give a coupon", "Подарувати купон", "Подарить купон"],
    sv_granted: ["Gutschein vergeben.", "Coupon given.", "Купон видано.", "Купон выдан."],
    sv_notify_one: ["Persönliche Mitteilung senden", "Send a personal message", "Надіслати особисте повідомлення", "Отправить личное сообщение"],
    sv_order_no: ["Bestellung", "Order", "Замовлення", "Заказ"],
    sv_date: ["Datum", "Date", "Дата", "Дата"],
    sv_customer: ["Kunde", "Customer", "Клієнт", "Клиент"],
    sv_total: ["Summe", "Total", "Сума", "Сумма"],
    sv_status: ["Status", "Status", "Статус", "Статус"],
    sv_subtotal: ["Zwischensumme", "Subtotal", "Проміжна сума", "Промежуточная сумма"],
    sv_discount: ["Rabatt", "Discount", "Знижка", "Скидка"],
    sv_fee: ["Gebühr", "Fee", "Збір", "Сбор"],
    sv_items: ["Artikel", "Items", "Товари", "Товары"],
    sv_orders_note: ["Alles hier sind Testbestellungen aus der App: nichts wurde bezahlt, geliefert oder in die Kasse übernommen. Status ändern sieht der Kunde in der App.", "Everything here is a test order from the app: nothing was paid, delivered or rung up. The customer sees status changes in the app.", "Усе тут — тестові замовлення із застосунку: нічого не оплачено, не доставлено й не пробито в касі. Зміну статусу клієнт бачить у застосунку.", "Всё здесь — тестовые заказы из приложения: ничего не оплачено, не доставлено и не пробито в кассе. Смену статуса клиент видит в приложении."],
    ost_demo_received: ["Eingegangen", "Received", "Отримано", "Получен"],
    ost_demo_preparing: ["In Vorbereitung", "Preparing", "Готується", "Готовится"],
    ost_demo_ready: ["Bereit", "Ready", "Готово", "Готов"],
    ost_demo_completed: ["Abgeschlossen", "Completed", "Завершено", "Завершён"],
    ost_demo_cancelled: ["Storniert", "Cancelled", "Скасовано", "Отменён"],
    ful_pickup: ["Abholung", "Pickup", "Самовивіз", "Самовывоз"],
    ful_delivery: ["Lieferung", "Delivery", "Доставка", "Доставка"],
    ful_shipping: ["Versand", "Shipping", "Відправка", "Отправка"],
    sv_status_saved: ["Status gespeichert.", "Status saved.", "Статус збережено.", "Статус сохранён."],
    sv_target: ["Empfänger", "Recipient", "Отримувач", "Получатель"],
    sv_all: ["Alle Kunden", "All customers", "Усі клієнти", "Все клиенты"],
    sv_one: ["Ein Kunde (Mitgliedsnummer)", "One customer (member number)", "Один клієнт (номер учасника)", "Один клиент (номер участника)"],
    sv_category: ["Kategorie", "Category", "Категорія", "Категория"],
    nc_offer: ["Angebot", "Offer", "Пропозиція", "Предложение"],
    nc_order: ["Bestellung", "Order", "Замовлення", "Заказ"],
    nc_reward: ["Prämie", "Reward", "Нагорода", "Награда"],
    nc_activity: ["Aktivität", "Activity", "Активність", "Активность"],
    nc_product: ["Produkt", "Product", "Товар", "Товар"],
    nc_personal: ["Persönlich", "Personal", "Особисте", "Личное"],
    sv_ntitle: ["Titel", "Title", "Заголовок", "Заголовок"],
    sv_nbody: ["Text", "Text", "Текст", "Текст"],
    sv_nlang_help: ["Deutsch ist Pflicht. Fehlt eine Sprache, sieht der Kunde den deutschen Text.", "German is required. If a language is missing, the customer sees the German text.", "Німецька обов'язкова. Якщо мови немає, клієнт бачить німецький текст.", "Немецкий обязателен. Если языка нет, клиент видит немецкий текст."],
    sv_expires: ["Gültig (Tage, leer = unbegrenzt)", "Valid (days, empty = no end)", "Діє (днів, порожньо = безстроково)", "Действует (дней, пусто = бессрочно)"],
    sv_send: ["Senden", "Send", "Надіслати", "Отправить"],
    sv_sent: ["Mitteilung gesendet. Kunden sehen sie beim nächsten Öffnen der App.", "Message sent. Customers see it the next time they open the app.", "Повідомлення надіслано. Клієнти побачать його при наступному відкритті застосунку.", "Сообщение отправлено. Клиенты увидят его при следующем открытии приложения."],
    sv_need_title: ["Titel auf Deutsch fehlt.", "German title missing.", "Немає заголовка німецькою.", "Нет заголовка на немецком."],
    sv_del_q: ["Wirklich löschen?", "Really delete?", "Справді видалити?", "Точно удалить?"],
    sv_del_notif: ["Die Mitteilung verschwindet bei allen Empfängern.", "The message disappears for every recipient.", "Повідомлення зникне в усіх отримувачів.", "Сообщение исчезнет у всех получателей."],
    sv_deleted: ["Gelöscht.", "Deleted.", "Видалено.", "Удалено."],
    sv_expired: ["abgelaufen", "expired", "минуло", "истекло"],
    sv_code: ["Code", "Code", "Код", "Код"],
    sv_percent: ["Rabatt %", "Discount %", "Знижка %", "Скидка %"],
    sv_until: ["Gültig bis", "Valid until", "Діє до", "Действует до"],
    sv_active: ["Aktiv", "Active", "Активний", "Активен"],
    sv_is_test: ["Test", "Test", "Тест", "Тест"],
    sv_new_coupon: ["Neuer Gutschein", "New coupon", "Новий купон", "Новый купон"],
    sv_coupon_help: ["Code: 3–20 Großbuchstaben oder Ziffern. Rabatt 1–50 %. In der App gilt er nur für Testbestellungen.", "Code: 3–20 capital letters or digits. Discount 1–50 %. In the app it only applies to test orders.", "Код: 3–20 великих літер або цифр. Знижка 1–50 %. У застосунку діє лише для тестових замовлень.", "Код: 3–20 заглавных букв или цифр. Скидка 1–50 %. В приложении действует только для тестовых заказов."],
    sv_saved: ["Gespeichert.", "Saved.", "Збережено.", "Сохранено."],
    sv_bad_code: ["Code ungültig.", "Invalid code.", "Неправильний код.", "Неверный код."],
    sv_cat_p: ["Überträgt Kategorien und Produkte aus diesem Control Center in die Tabelle products. Die App nutzt sie für Preise der Testbestellungen. Nichts wird gelöscht.", "Copies categories and products from this Control Center into the products table. The app uses it for demo order prices. Nothing is deleted.", "Переносить категорії й товари з цього Control Center у таблицю products. Застосунок бере звідти ціни для тестових замовлень. Нічого не видаляється.", "Переносит категории и товары из этого Control Center в таблицу products. Приложение берёт оттуда цены для тестовых заказов. Ничего не удаляется."],
    sv_cat_check: ["Vergleichen", "Compare", "Порівняти", "Сравнить"],
    sv_cat_new: ["Neu", "New", "Нові", "Новые"],
    sv_cat_changed: ["Geändert", "Changed", "Змінені", "Изменённые"],
    sv_cat_same: ["Unverändert", "Unchanged", "Без змін", "Без изменений"],
    sv_cat_only_srv: ["Nur auf dem Server", "Only on the server", "Лише на сервері", "Только на сервере"],
    sv_cat_skipped: ["Übersprungen (ungültige ID)", "Skipped (invalid ID)", "Пропущено (неправильний ID)", "Пропущено (неверный ID)"],
    sv_cat_test: ["Als Testprodukte markieren (Preise zeigen „Testpreis“)", "Mark as test products (prices show “test price”)", "Позначити як тестові товари (ціни з позначкою «тестова ціна»)", "Пометить как тестовые товары (цены с пометкой «тестовая цена»)"],
    sv_cat_deact: ["Produkte, die nur auf dem Server sind, ausblenden (active = false)", "Hide products that exist only on the server (active = false)", "Приховати товари, які є лише на сервері (active = false)", "Скрыть товары, которые есть только на сервере (active = false)"],
    sv_cat_go: ["{n} Änderungen übertragen", "Transfer {n} changes", "Перенести {n} змін", "Перенести {n} изменений"],
    sv_cat_done: ["Katalog übertragen: {n} Einträge.", "Catalog transferred: {n} entries.", "Каталог перенесено: {n} записів.", "Каталог перенесён: {n} записей."],
    sv_cat_nothing: ["Alles ist schon auf dem Server.", "Everything is already on the server.", "Усе вже на сервері.", "Всё уже на сервере."],
    sv_cat_images: ["Bilder werden nicht übertragen (nur https-Adressen wären erlaubt).", "Images are not transferred (only https addresses would be allowed).", "Зображення не переносяться (дозволені лише адреси https).", "Изображения не переносятся (разрешены только адреса https)."],
    sv_admin_only: ["Nur für Admins.", "Admins only.", "Лише для адмінів.", "Только для админов."],
    sv_open: ["Öffnen", "Open", "Відкрити", "Открыть"],
    sv_close: ["Schließen", "Close", "Закрити", "Закрыть"],
    sv_receipt_req: ["Beleg-Nr. (Pflicht)", "Receipt no. (required)", "Номер чека (обов'язково)", "Номер чека (обязательно)"],
    sv_receipt_help: ["Nummer vom Kassenbon. Jeder Beleg kann nur einmal gebucht werden.", "Number from the till receipt. Each receipt can be booked only once.", "Номер з касового чека. Кожен чек можна провести лише один раз.", "Номер с кассового чека. Каждый чек можно провести только один раз."],
    sv_receipt_bad: ["Beleg-Nr. fehlt oder enthält ungültige Zeichen (A–Z, 0–9, / . _ -).", "Receipt no. missing or has invalid characters (A–Z, 0–9, / . _ -).", "Номер чека відсутній або має недопустимі символи (A–Z, 0–9, / . _ -).", "Номер чека отсутствует или содержит недопустимые символы (A–Z, 0–9, / . _ -)."],
    sv_rate_server: ["Regel: {r} Z-Points pro 1 € (vom Server)", "Rule: {r} Z-Points per €1 (from the server)", "Правило: {r} Z-Points за 1 € (із сервера)", "Правило: {r} Z-Points за 1 € (с сервера)"],
    sv_stamp_add: ["Stempel für die Stammkarte vergeben", "Add a stamp to the loyalty card", "Додати штамп на картку постійного клієнта", "Добавить штамп на карту постоянного клиента"],
    sv_dup: ["Beleg {r} wurde schon am {d} gebucht ({n} Z-Points). Keine zweite Buchung.", "Receipt {r} was already booked on {d} ({n} Z-Points). No second booking.", "Чек {r} уже проведено {d} ({n} Z-Points). Повторного нарахування немає.", "Чек {r} уже проведён {d} ({n} Z-Points). Повторного начисления нет."],
    sv_dup_other: ["Achtung: Dieser Beleg gehört zu einem anderen Mitglied.", "Note: this receipt belongs to another member.", "Увага: цей чек належить іншому учаснику.", "Внимание: этот чек принадлежит другому участнику."],
    sv_legacy: ["Server-Update fehlt (SQL 20261221000005). Buchung läuft über die alte Funktion, Doppelbuchungen prüft nur diese Seite.", "Server update missing (SQL 20261221000005). Booking uses the old function, only this page checks for double bookings.", "Немає оновлення сервера (SQL 20261221000005). Нарахування йде старою функцією, повтори перевіряє лише ця сторінка.", "Нет обновления сервера (SQL 20261221000005). Начисление идёт старой функцией, повторы проверяет только эта страница."],
    sv_stamps: ["Stammkarte", "Loyalty card", "Картка постійного клієнта", "Карта постоянного клиента"],
    sv_stamps_v: ["{n} von {c} Stempeln", "{n} of {c} stamps", "{n} з {c} штампів", "{n} из {c} штампов"],
    sv_stamps_full: ["{k} volle Karte(n) einlösbar", "{k} full card(s) to redeem", "{k} повних карток до видачі", "{k} полных карт к выдаче"],
    sv_redeem: ["Volle Karte einlösen", "Redeem full card", "Видати за повну картку", "Выдать за полную карту"],
    sv_redeemed: ["Karte Nr. {n} eingelöst.", "Card no. {n} redeemed.", "Картку № {n} видано.", "Карта № {n} выдана."],
    sv_redeem_q: ["Prämie für eine volle Stammkarte jetzt ausgeben?", "Hand out the reward for one full card now?", "Видати нагороду за одну повну картку зараз?", "Выдать награду за одну полную карту сейчас?"],
    sv_scan: ["QR mit Kamera scannen", "Scan QR with camera", "Сканувати QR камерою", "Сканировать QR камерой"],
    sv_scan_t: ["Mitglieds-QR scannen", "Scan member QR", "Сканування QR учасника", "Сканирование QR участника"],
    sv_scan_hint: ["QR-Code in den Rahmen halten.", "Hold the QR code inside the frame.", "Тримайте QR-код у рамці.", "Держите QR-код в рамке."],
    sv_scan_err: ["Kamera nicht verfügbar: {m}", "Camera not available: {m}", "Камера недоступна: {m}", "Камера недоступна: {m}"],
    sv_scan_bad: ["Kein ZAPFZONE-Mitglieds-QR.", "Not a ZAPFZONE member QR.", "Це не QR учасника ZAPFZONE.", "Это не QR участника ZAPFZONE."],
    sv_staff_noadj: ["Korrekturen macht nur ein Admin. Käufe bucht die Kasse mit Beleg-Nr.", "Only an admin makes corrections. Purchases are booked at the till with a receipt no.", "Коригування робить лише адмін. Покупки проводить каса з номером чека.", "Корректировки делает только админ. Покупки проводит касса с номером чека."],
    sv_err_receipt: ["Beleg-Nr. fehlt.", "Receipt no. missing.", "Немає номера чека.", "Нет номера чека."],
    sv_err_amount: ["Betrag ungültig (0,10 € bis 1.000 €).", "Invalid amount (€0.10 to €1,000).", "Неправильна сума (0,10 € – 1000 €).", "Неверная сумма (0,10 € – 1000 €)."],
    sv_err_small: ["Betrag zu klein für 1 Z-Point.", "Amount too small for 1 Z-Point.", "Сума замала для 1 Z-Point.", "Сумма слишком мала для 1 Z-Point."],
    sv_err_noright: ["Keine Berechtigung (Server).", "Not allowed (server).", "Немає прав (сервер).", "Нет прав (сервер)."],
    sv_err_nocard: ["Keine volle Karte zum Einlösen.", "No full card to redeem.", "Немає повної картки.", "Нет полной карты."]
  };
  Object.keys(D).forEach(function (k) { I.dict[k] = D[k]; });
  var t = I.t;

  /* ------------------------------------------------------------------ backend */
  var CFG = window.ZZ_CONFIG || {};
  var URL_S = typeof CFG.supabaseUrl === "string" ? CFG.supabaseUrl.trim().replace(/\/+$/, "") : "";
  var KEY = typeof CFG.supabaseKey === "string" ? CFG.supabaseKey.trim() : "";
  var URL_OK = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(URL_S);
  var KEY_SECRET = /^sb_secret_/.test(KEY);
  var KEY_OK = !KEY_SECRET && (/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(KEY) || /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(KEY));
  if (KEY_SECRET && window.console) console.error("ZAPFZONE: secret key in zz-config.js — not used. Remove and rotate it.");

  var SV = { configured: URL_OK && KEY_OK, secret: KEY_SECRET, client: null, user: null, role: null, state: "idle", ready: null };
  window.ZZServer = SV;

  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "vendor/supabase-2.120.1.min.js";
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error("supabase-js")); };
      document.head.appendChild(s);
    });
  }
  function init() {
    if (SV.ready) return SV.ready;
    if (!SV.configured) { SV.ready = Promise.resolve(); return SV.ready; }
    SV.state = "loading";
    SV.ready = loadLib().then(function () {
      SV.client = window.supabase.createClient(URL_S, KEY, {
        auth: { storageKey: "zapfzone-admin-auth", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
      });
      SV.client.auth.onAuthStateChange(function (ev, session) {
        if (ev === "SIGNED_OUT") { SV.user = null; SV.role = null; LOY = null; }
        else if (session) SV.user = session.user;
      });
      return SV.client.auth.getSession();
    }).then(function (r) {
      var s = r && r.data && r.data.session;
      SV.user = s ? s.user : null;
      return SV.user ? loadRole() : null;
    }).then(function () { SV.state = "ready"; }, function (e) { SV.state = "error"; SV.err = e; });
    return SV.ready;
  }
  function loadRole() {
    return Promise.all([SV.client.rpc("is_admin"), SV.client.rpc("is_staff"), SV.client.rpc("my_staff_info")]).then(function (r) {
      if (r[0].error && r[1].error) throw r[0].error;
      SV.role = r[0].data === true ? "admin" : r[1].data === true ? "staff" : "none";
      /* my_staff_info comes with migration 000006; without it the label stays empty */
      SV.staff = (!r[2].error && r[2].data) || null;
    });
  }
  function errText(e) {
    if (!e) return "";
    var m = String(e.message || e.msg || e.error_description || e);
    if (/invalid login|invalid_credentials/i.test(m)) return t("sv_bad_login");
    if (/not confirmed/i.test(m)) return t("sv_unconfirmed");
    if (/failed to fetch|network/i.test(m)) return t("sv_neterr");
    return m;
  }
  function must(r) { if (r.error) throw r.error; return r; }
  SV.init = init; SV.loadRole = loadRole; SV.errText = errText;

  /* ------------------------------------------------------------------ helpers */
  function eur(c) { return c == null ? "–" : (c / 100).toLocaleString(I.locale(), { style: "currency", currency: "EUR" }); }
  /* same as public.zclub_level(): 10 Z-Points per € → 150 € / 300 € / 500 € */
  function level(lt) { return lt >= 5000 ? "VIP" : lt >= 3000 ? "GOLD" : lt >= 1500 ? "SILVER" : "BRONZE"; }
  function memberFrom(s) { var m = String(s || "").toUpperCase().match(/ZZ-[A-Z0-9]{6}/); return m ? m[0] : null; }
  function fullName(p) { return p ? ((p.first_name || "") + (p.last_name ? " " + p.last_name : "")).trim() || "–" : "–"; }
  function rate() { var r = Number(localStorage.getItem("zapfzone.admin.pointsPerEuro")); return isFinite(r) && r > 0 && r <= 100 ? r : 10; }  /* Ivan 2026-12-20: 10 Z-Points per 1 € */
  function tx4(o) { o = o || {}; return o[I.lang()] || o.de || o.en || ""; }
  function loading(el) { el.innerHTML = '<div class="card card-pad muted">…</div>'; }
  function errBox(el, e) { el.innerHTML = '<div class="notice bad">' + icon("alert", 16) + "<span>" + esc(t("sv_load_err", { m: errText(e) })) + '</span></div><div style="margin-top:12px"><button class="btn btn-sm" data-sv="reload">' + icon("refresh", 15) + esc(t("sv_reload")) + "</button></div>"; }
  var SOURCES = ["purchase", "admin", "reward", "correction", "redeem"];
  var OST = ["demo_received", "demo_preparing", "demo_ready", "demo_completed", "demo_cancelled"];
  var NCAT = ["offer", "personal", "reward", "activity", "product", "order"];
  var LANG4 = ["de", "en", "ua", "ru"];

  var TABS = [
    ["overview", "sv_tab_overview", "staff"], ["kasse", "sv_tab_kasse", "staff"], ["customers", "sv_tab_customers", "staff"],
    ["orders", "sv_tab_orders", "staff"], ["notifications", "sv_tab_notif", "admin"], ["coupons", "sv_tab_coupons", "admin"],
    ["catalog", "sv_tab_catalog", "admin"]
  ];
  function allowed(tab) { var d = TABS.find(function (x) { return x[0] === tab; }); return d && (d[2] === "staff" || SV.role === "admin"); }

  /* ------------------------------------------------------------------ view */
  Z.views.server = {
    render: function (root, params, via) {
      var tab = params[0] || "overview";
      root.innerHTML = Z.pageHead({ icon: "database", eyebrow: t("grp_server"), title: t("sv_title"), sub: t("sv_sub"), actions: '<span id="svWho"></span>' }) + '<div id="svBody"></div>';
      var body = U.$("#svBody", root);
      if (SV.secret) { body.innerHTML = '<div class="notice bad">' + icon("alert", 16) + "<span>" + esc(t("sv_secret")) + "</span></div>"; return; }
      if (!SV.configured) { body.innerHTML = '<div class="notice warn">' + icon("info", 16) + "<span>" + esc(t("sv_off")) + "</span></div>"; return; }
      loading(body);
      init().then(function () {
        if (!document.body.contains(body)) return;
        if (SV.state === "error") { errBox(body, SV.err); bindReload(root); return; }
        if (!SV.user) { loginView(body, root); return; }
        whoHTML(root);
        if (SV.role === "none") { body.innerHTML = '<div class="notice warn">' + icon("lock", 16) + "<span>" + esc(t("sv_norole")) + "</span></div>"; return; }
        if (!allowed(tab)) tab = "overview";
        body.innerHTML = '<div class="tabs" role="tablist">' + TABS.filter(function (x) { return allowed(x[0]); }).map(function (x) {
          return '<button role="tab" data-svtab="' + x[0] + '" class="' + (x[0] === tab ? "on" : "") + '" aria-selected="' + (x[0] === tab) + '">' + esc(t(x[1])) + "</button>";
        }).join("") + '</div><div id="svTab"></div>';
        body.addEventListener("click", function (e) { var b = e.target.closest("[data-svtab]"); if (b) Z.go(b.dataset.svtab === via ? via : "server/" + b.dataset.svtab); });
        var el = U.$("#svTab", body);
        Z.setCrumbs([{ label: t("nav_server"), href: "#/server" }, { label: t(TABS.find(function (x) { return x[0] === tab; })[1]) }]);
        ({ overview: overview, kasse: kasse, customers: customers, orders: orders, notifications: notifications, coupons: coupons, catalog: catalog })[tab](el, params.slice(1));
        el.addEventListener("click", function (e) { if (e.target.closest('[data-sv="reload"]')) Z.render(); });
      });
    }
  };
  /* Ivan 2026-12-20: "Kunden" and "Bestellungen" show only real accounts and orders from the server */
  Z.views.customers = { render: function (root) { Z.views.server.render(root, ["customers"], "customers"); } };
  Z.views.orders = { render: function (root) { Z.views.server.render(root, ["orders"], "orders"); } };
  function bindReload(root) { root.addEventListener("click", function (e) { if (e.target.closest('[data-sv="reload"]')) Z.render(); }); }
  function whoHTML(root) {
    var w = U.$("#svWho", root); if (!w) return;
    w.innerHTML = '<div class="row wrap"><span class="badge ' + (SV.role === "admin" ? "b-purple" : SV.role === "staff" ? "b-info" : "b-neutral") + '">' + esc(SV.role === "admin" ? t("sv_role_admin") : SV.role === "staff" ? t("sv_role_staff") : "–") + '</span><span class="faint" style="font-size:12.5px">' + esc(t("sv_signed", { e: SV.user.email || "" })) + '</span><button class="btn btn-sm" id="svOut">' + icon("power", 15) + esc(t("sv_signout")) + "</button></div>";
    U.$("#svOut", w).onclick = function () { window.ZZAuth.signOut(); };
  }

  /* ---------- login */
  function loginView(body) {
    body.innerHTML = '<div class="card card-pad" style="max-width:440px"><h3 style="margin:0 0 6px">' + esc(t("sv_login")) + '</h3><p class="muted" style="margin:0 0 16px">' + esc(t("sv_login_p")) + '</p><form id="svLogin" class="stack" novalidate>' +
      U.field({ name: "email", label: t("sv_email"), type: "email", id: "svMail" }) + U.field({ name: "pw", label: t("sv_pw"), type: "password", id: "svPw" }) +
      '<div class="notice bad" id="svLoginErr" hidden></div><button class="btn btn-primary" type="submit" id="svGo">' + esc(t("sv_signin")) + "</button></form></div>";
    var f = U.$("#svLogin", body), er = U.$("#svLoginErr", body);
    U.$("#svMail", body).setAttribute("autocomplete", "username"); U.$("#svPw", body).setAttribute("autocomplete", "current-password");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = U.$("#svGo", body); btn.disabled = true; er.hidden = true;
      SV.client.auth.signInWithPassword({ email: U.$("#svMail", body).value.trim(), password: U.$("#svPw", body).value }).then(function (r) {
        if (r.error) throw r.error;
        SV.user = r.data.user;
        return loadRole();
      }).then(function () { Z.render(); }, function (e2) { btn.disabled = false; er.hidden = false; er.textContent = errText(e2); });
    });
  }

  /* ---------- overview */
  function overview(el) {
    loading(el);
    var c = SV.client;
    Promise.all([
      c.from("profiles").select("id", { count: "exact", head: true }),
      c.from("orders").select("id", { count: "exact", head: true }),
      c.from("zclub_accounts").select("points"),
      c.from("products").select("id", { count: "exact", head: true })
    ]).then(function (r) {
      r.forEach(must);
      var pts = (r[2].data || []).reduce(function (s, x) { return s + (x.points || 0); }, 0);
      function k(ic, lbl, val) { return '<div class="card kpi"><div class="k-lbl"><span class="k-ic">' + icon(ic, 16) + "</span>" + esc(lbl) + '</div><div class="k-val">' + esc(val) + "</div></div>"; }
      el.innerHTML = '<div class="grid-4 sv-kpis">' + k("customers", t("sv_k_customers"), U.num(r[0].count || 0)) + k("orders", t("sv_k_orders"), U.num(r[1].count || 0)) +
        k("zclub", t("sv_k_points"), U.num(pts)) + k("products", t("sv_k_products"), U.num(r[3].count || 0)) + "</div>" +
        '<div class="notice info" style="margin-top:16px">' + icon("shield", 16) + "<span>" + esc(t("sv_no_email")) + "</span></div>";
    }).catch(function (e) { errBox(el, e); });
  }

  /* ---------- Kasse
   * Booking a purchase (SQL 20261221000005):
   *   staff_book_purchase(member, amount in cents, receipt no., stamp?)
   *   - rate comes from loyalty_settings on the server (10 Z-Points per €),
   *   - a receipt number can be booked only once (duplicate → no booking),
   *   - optional Stammkarte stamp in the same transaction.
   * Without that migration the page falls back to admin_adjust_points and
   * checks the receipt number itself (weaker, shown as a warning). */
  var LOY = null; /* {v2:bool, rate:int, card:int} */
  function loyalty() {
    if (LOY) return Promise.resolve(LOY);
    return SV.client.from("loyalty_settings").select("points_per_euro,stamps_per_card").maybeSingle().then(function (r) {
      if (r.error) { LOY = { v2: false, rate: rate(), card: 10 }; return LOY; }
      LOY = { v2: true, rate: (r.data && r.data.points_per_euro) || 10, card: (r.data && r.data.stamps_per_card) || 10 };
      return LOY;
    });
  }
  function missingFn(e) { var c = e && (e.code || ""), m = String((e && e.message) || ""); return c === "PGRST202" || c === "42883" || /could not find the function/i.test(m); }
  function srvErr(e) {
    var m = String((e && e.message) || e || "");
    if (/receipt number required/i.test(m)) return t("sv_err_receipt");
    if (/invalid amount/i.test(m)) return t("sv_err_amount");
    if (/amount too small/i.test(m)) return t("sv_err_small");
    if (/not allowed/i.test(m) || (e && e.code === "42501")) return t("sv_err_noright");
    if (/unknown member/i.test(m)) return t("sv_unknown_member");
    if (/no full card/i.test(m)) return t("sv_err_nocard");
    return errText(e);
  }
  function normRef(s) { return String(s || "").trim().toUpperCase(); }
  var REF_RE = /^[A-Z0-9][A-Z0-9 \/._-]{0,63}$/;

  /* camera scan: BarcodeDetector where the browser has it, else jsQR (vendor, Apache-2.0) */
  var jsqrP = null;
  function loadJsQR() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (!jsqrP) jsqrP = new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "vendor/jsqr-1.4.0.min.js"; s.onload = function () { window.jsQR ? ok(window.jsQR) : no(new Error("jsQR")); }; s.onerror = function () { jsqrP = null; no(new Error("jsQR")); }; document.head.appendChild(s); });
    return jsqrP;
  }
  function scanQR(onCode) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { U.toast(t("sv_scan_err", { m: "getUserMedia" }), "bad"); return; }
    var ov = document.createElement("div");
    ov.className = "sv-scan"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", t("sv_scan_t"));
    ov.innerHTML = '<div class="sv-scan-box"><div class="row between"><b>' + esc(t("sv_scan_t")) + '</b><button class="btn btn-sm" type="button" data-x>' + esc(t("sv_close")) + '</button></div><div class="sv-scan-v"><video playsinline muted></video><i></i></div><p class="muted" data-m style="margin:0">' + esc(t("sv_scan_hint")) + "</p></div>";
    document.body.appendChild(ov);
    var video = ov.querySelector("video"), msg = ov.querySelector("[data-m]"), stream = null, stop = false, cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true }), det = null, lastBad = 0;
    function close() { stop = true; if (stream) stream.getTracks().forEach(function (tr) { tr.stop(); }); ov.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    ov.querySelector("[data-x]").onclick = close;
    function found(txt) {
      var m = memberFrom(txt);
      if (m) { close(); onCode(m); return true; }
      if (Date.now() - lastBad > 1500) { lastBad = Date.now(); msg.textContent = t("sv_scan_bad"); }
      return false;
    }
    function tick() {
      if (stop) return;
      if (video.readyState < 2) { requestAnimationFrame(tick); return; }
      if (det) {
        det.detect(video).then(function (codes) { if (!(codes[0] && found(codes[0].rawValue))) setTimeout(tick, 120); }).catch(function () { setTimeout(tick, 250); });
      } else {
        var w = video.videoWidth, h = video.videoHeight, k = Math.min(1, 640 / Math.max(w, h)); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        cx.drawImage(video, 0, 0, cv.width, cv.height);
        var img = cx.getImageData(0, 0, cv.width, cv.height), c = window.jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
        if (!(c && found(c.data))) setTimeout(tick, 120);
      }
    }
    var detP = ("BarcodeDetector" in window) ? window.BarcodeDetector.getSupportedFormats().then(function (f) { if (f.indexOf("qr_code") >= 0) det = new window.BarcodeDetector({ formats: ["qr_code"] }); else return loadJsQR(); }).catch(loadJsQR) : loadJsQR();
    Promise.all([detP, navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false })]).then(function (r) {
      stream = r[1]; if (stop) { close(); return; }
      video.srcObject = stream; return video.play().then(tick);
    }).catch(function (e) { msg.textContent = t("sv_scan_err", { m: (e && (e.name || e.message)) || "?" }); });
  }

  function kasse(el) {
    el.innerHTML = '<div class="grid-2 sv-kasse"><div class="card card-pad"><form id="kFind" class="stack" novalidate><p class="muted" style="margin:0">' + esc(t("sv_kasse_p")) + "</p>" +
      U.field({ name: "member", label: t("sv_member"), id: "kMember", placeholder: t("sv_member_ph") }) +
      '<div class="row wrap"><button class="btn btn-primary" type="submit">' + icon("search", 16) + esc(t("sv_find")) + '</button><button class="btn" type="button" id="kScan">' + icon("qr", 16) + esc(t("sv_scan")) + '</button></div></form></div><div id="kAcc"></div></div>';
    var inp = U.$("#kMember", el); inp.setAttribute("autocomplete", "off"); setTimeout(function () { inp.focus(); }, 30);
    function find(v) {
      var m = memberFrom(v), box = U.$("#kAcc", el);
      if (!m) { box.innerHTML = '<div class="notice warn">' + icon("alert", 16) + "<span>" + esc(t("sv_bad_member")) + "</span></div>"; return; }
      inp.value = m;
      showAccount(box, m, function () { inp.select(); });
    }
    U.$("#kFind", el).addEventListener("submit", function (e) { e.preventDefault(); find(inp.value); });
    U.$("#kScan", el).onclick = function () { scanQR(find); };
  }
  function fetchAccount(m) {
    var c = SV.client;
    return c.from("zclub_accounts").select("*").eq("member_no", m).maybeSingle().then(must).then(function (r) {
      if (!r.data) return null;
      var acc = r.data;
      return Promise.all([
        c.from("profiles").select("*").eq("id", acc.user_id).maybeSingle(),
        c.from("zclub_transactions").select("*").eq("user_id", acc.user_id).order("created_at", { ascending: false }).limit(8),
        loyalty().then(function (L) {
          if (!L.v2) return null;
          return Promise.all([
            c.from("zclub_stamps").select("id", { count: "exact", head: true }).eq("user_id", acc.user_id),
            c.from("zclub_stamp_redemptions").select("id", { count: "exact", head: true }).eq("user_id", acc.user_id)
          ]).then(function (s) { if (s[0].error || s[1].error) return null; return { n: s[0].count || 0, done: s[1].count || 0, card: L.card }; });
        })
      ]).then(function (rr) { must(rr[0]); must(rr[1]); return { acc: acc, prof: rr[0].data, tx: rr[1].data || [], st: rr[2] }; });
    });
  }
  function txList(list) {
    if (!list.length) return '<p class="faint" style="margin:0">' + esc(t("sv_none")) + "</p>";
    return '<div class="table-wrap"><table class="t"><tbody>' + list.map(function (x) {
      return "<tr><td>" + esc(U.fmtDateTime(x.created_at)) + "</td><td>" + esc(x.reason) + ' <span class="faint">· ' + esc(t("src_" + x.source)) + (x.ref ? " · " + esc(x.ref) : "") + '</span></td><td class="r num ' + (x.delta > 0 ? "sv-plus" : "sv-minus") + '">' + (x.delta > 0 ? "+" : "") + esc(U.num(x.delta)) + "</td></tr>";
    }).join("") + "</tbody></table></div>";
  }
  function accHead(a) {
    return '<div class="row between wrap"><div><div class="faint mono">' + esc(a.acc.member_no) + '</div><h3 style="margin:2px 0 0">' + esc(fullName(a.prof)) + '</h3></div><span class="badge b-purple">' + esc(level(a.acc.lifetime_points)) + "</span></div>" +
      '<div class="grid-2" style="margin:14px 0"><div><div class="faint" style="font-size:12px">' + esc(t("sv_points")) + '</div><div class="sv-big" id="accPts">' + esc(U.num(a.acc.points)) + '</div></div><div><div class="faint" style="font-size:12px">' + esc(t("sv_lifetime")) + '</div><div class="sv-big">' + esc(U.num(a.acc.lifetime_points)) + "</div></div></div>";
  }
  function stampBox(a) {
    var s = a.st; if (!s) return "";
    var onCard = s.n - s.done * s.card, full = Math.floor(s.n / s.card) - s.done, cur = Math.max(0, Math.min(s.card, onCard));
    var dots = ""; for (var i = 0; i < s.card; i++) dots += '<i class="' + (i < cur ? "on" : "") + '"></i>';
    return '<div class="sv-stamps"><div class="row between wrap"><b>' + esc(t("sv_stamps")) + '</b><span class="faint">' + esc(t("sv_stamps_v", { n: U.num(cur), c: U.num(s.card) })) + '</span></div><div class="sv-dots" aria-hidden="true">' + dots + "</div>" +
      (full > 0 ? '<div class="row between wrap"><span class="badge b-good">' + esc(t("sv_stamps_full", { k: U.num(full) })) + '</span><button class="btn btn-sm" type="button" id="kRedeem">' + icon("gift", 15) + esc(t("sv_redeem")) + "</button></div>" : "") + "</div>";
  }
  function showAccount(box, m, after) {
    loading(box);
    var tok = box._zzTok = (box._zzTok || 0) + 1;  /* a slower, older lookup must not overwrite a newer one */
    Promise.all([fetchAccount(m), loyalty()]).then(function (res) {
      if (box._zzTok !== tok) return;
      var a = res[0], L = res[1];
      if (!a) { box.innerHTML = '<div class="notice warn">' + icon("alert", 16) + "<span>" + esc(t("sv_unknown_member")) + "</span></div>"; if (after) after(); return; }
      box.innerHTML = '<div class="card card-pad">' + accHead(a) + stampBox(a) +
        (L.v2 ? "" : '<div class="notice warn" style="margin:12px 0">' + icon("alert", 16) + "<span>" + esc(t("sv_legacy")) + "</span></div>") +
        '<form id="kBook" class="stack" novalidate><div class="grid-2">' +
        U.field({ name: "amount", label: t("sv_amount"), type: "number", id: "kAmt", min: 0.1, max: 1000, step: "0.01", affix: "€", help: t("sv_rate_server", { r: U.num(L.rate) }) }) +
        U.field({ name: "ref", label: t("sv_receipt_req"), id: "kRef", maxlength: 64, help: t("sv_receipt_help"), error: t("sv_receipt_bad") }) + "</div>" +
        (L.v2 ? U.sw("stamp", t("sv_stamp_add"), true) : "") +
        '<div id="kMsg"></div><button class="btn btn-primary" type="submit" id="kGo" disabled>' + esc(t("sv_book", { n: 0 })) + '</button></form><h4 style="margin:18px 0 8px">' + esc(t("sv_last_tx")) + '</h4><div id="kTx">' + txList(a.tx) + "</div></div>";
      var amt = U.$("#kAmt", box), ref = U.$("#kRef", box), go = U.$("#kGo", box), msg = U.$("#kMsg", box), st = box.querySelector('input[name="stamp"]');
      ref.setAttribute("autocomplete", "off"); ref.style.textTransform = "uppercase";
      function cents() { var v = Number(String(amt.value).replace(",", ".")); return v > 0 ? Math.round(v * 100) : 0; }
      function pts() { return Math.floor(cents() * L.rate / 100); }
      function upd() {
        var c = cents(), n = pts(), okRef = REF_RE.test(normRef(ref.value));
        ref.closest(".field").classList.toggle("err", !!ref.value && !okRef);
        go.disabled = !(c >= 10 && c <= 100000 && n >= 1 && okRef); go.textContent = t("sv_book", { n: U.num(n) });
      }
      amt.addEventListener("input", upd); ref.addEventListener("input", upd);
      setTimeout(function () { amt.focus(); }, 30);
      var rd = U.$("#kRedeem", box);
      if (rd) rd.onclick = function () {
        if (!window.confirm(t("sv_redeem_q"))) return;
        rd.disabled = true;
        SV.client.rpc("staff_redeem_stamp_card", { p_member_no: m }).then(function (r) {
          if (r.error) throw r.error; U.toast(t("sv_redeemed", { n: r.data.card_no }), "good"); showAccount(box, m, after);
        }).catch(function (e) { rd.disabled = false; U.toast(srvErr(e), "bad"); });
      };
      function done(n, p) { U.toast(t("sv_booked", { n: U.num(n), p: U.num(p) }), "good"); showAccount(box, m, after); }
      function dupMsg(d) {
        msg.innerHTML = '<div class="notice warn">' + icon("alert", 16) + "<span>" + esc(t("sv_dup", { r: d.receipt, d: U.fmtDateTime(d.booked_at), n: U.num(d.booked_points) })) + (d.same_member === false ? " " + esc(t("sv_dup_other")) : "") + "</span></div>";
        go.disabled = false;
      }
      function legacyBook(c, n, r) {
        /* old function: check the receipt number here first (not race-free) */
        return SV.client.from("zclub_transactions").select("created_at,delta,user_id").eq("source", "purchase").ilike("ref", r).limit(1).then(function (q) {
          if (!q.error && q.data && q.data[0]) return dupMsg({ receipt: r, booked_at: q.data[0].created_at, booked_points: q.data[0].delta, same_member: q.data[0].user_id === a.acc.user_id });
          return SV.client.rpc("admin_adjust_points", { p_member_no: m, p_delta: n, p_reason: t("sv_purchase_reason") + " · " + eur(c), p_source: "purchase", p_ref: r }).then(function (x) { if (x.error) throw x.error; done(n, x.data.points); });
        });
      }
      U.$("#kBook", box).addEventListener("submit", function (e) {
        e.preventDefault();
        var c = cents(), n = pts(), r = normRef(ref.value);
        if (!REF_RE.test(r)) { ref.closest(".field").classList.add("err"); ref.focus(); return; }
        if (!(n >= 1)) return;
        go.disabled = true; msg.innerHTML = "";
        var p = L.v2
          ? SV.client.rpc("staff_book_purchase", { p_member_no: m, p_amount_cents: c, p_receipt: r, p_stamp: !!(st && st.checked) }).then(function (x) {
              if (x.error) { if (missingFn(x.error)) { LOY = { v2: false, rate: L.rate, card: L.card }; return legacyBook(c, n, r); } throw x.error; }
              if (x.data.duplicate) return dupMsg(x.data);
              done(x.data.booked_points, x.data.points);
            })
          : legacyBook(c, n, r);
        p.catch(function (e2) { go.disabled = false; U.toast(t("sv_book_err", { m: srvErr(e2) }), "bad"); });
      });
      upd();
      if (after) after();
    }).catch(function (e) { errBox(box, e); });
  }

  /* ---------- customers */
  var cuState = { q: "", sort: "since", dir: -1, page: 0, filters: {} };
  function customers(el) {
    loading(el);
    var c = SV.client;
    Promise.all([c.from("profiles").select("*").order("created_at", { ascending: false }).limit(1000), c.from("zclub_accounts").select("*").limit(1000)]).then(function (r) {
      r.forEach(must);
      var acc = {}; r[1].data.forEach(function (a) { acc[a.user_id] = a; });
      var rows = r[0].data.map(function (p) { return { id: p.id, p: p, a: acc[p.id] || null }; });
      el.innerHTML = '<div class="notice info" style="margin-bottom:14px">' + icon("shield", 16) + "<span>" + esc(t("sv_no_email")) + '</span></div><div id="cuT"></div>';
      Z.table(U.$("#cuT", el), {
        state: cuState,
        rows: function () { return rows; },
        searchText: function (x) { return fullName(x.p) + " " + (x.a ? x.a.member_no : "") + " " + (x.p.phone || ""); },
        searchPlaceholder: t("sv_search"),
        columns: [
          { key: "name", label: t("sv_name"), sortVal: function (x) { return fullName(x.p).toLowerCase(); }, render: function (x) { return "<b>" + esc(fullName(x.p)) + "</b>"; } },
          { key: "member", label: t("sv_member"), sortVal: function (x) { return x.a ? x.a.member_no : ""; }, render: function (x) { return '<span class="mono">' + esc(x.a ? x.a.member_no : "–") + "</span>"; } },
          { key: "points", label: t("sv_points"), cls: "r num", sortVal: function (x) { return x.a ? x.a.points : 0; }, render: function (x) { return esc(U.num(x.a ? x.a.points : 0)); } },
          { key: "level", label: t("sv_level"), sortVal: function (x) { return x.a ? x.a.lifetime_points : 0; }, render: function (x) { return '<span class="badge b-purple">' + esc(level(x.a ? x.a.lifetime_points : 0)) + "</span>"; } },
          { key: "lang", label: t("sv_lang"), sortVal: function (x) { return x.p.language; }, render: function (x) { return esc(String(x.p.language || "").toUpperCase()); } },
          { key: "since", label: t("sv_since"), sortVal: function (x) { return x.p.created_at; }, render: function (x) { return esc(U.fmtDate(x.p.created_at)); } }
        ],
        onRow: function (id) { var x = rows.find(function (y) { return y.id === id; }); if (x && x.a) customerDrawer(x, function () { customers(el); }); },
        emptyTitle: t("sv_none"), emptyText: "", emptyIcon: "customers"
      });
    }).catch(function (e) { errBox(el, e); });
  }
  function customerDrawer(x, onChange) {
    var changed = false;
    var dr = U.drawer({ title: fullName(x.p), narrow: true, saveLabel: t("sv_close"), onSave: function (api) { api.close(); }, onInput: function (api) { api.dirty = false; }, onClose: function () { if (changed && onChange) onChange(); } });
    var m = x.a.member_no;
    function draw() {
      loading(dr.main);
      Promise.all([fetchAccount(m), loyalty(), SV.role === "admin" ? SV.client.from("coupons").select("code,percent_off,active").eq("active", true).order("code") : Promise.resolve({ data: [] })]).then(function (r) {
        var a = r[0], L = r[1], cps = (r[2] && r[2].data) || [];
        var p = a.prof || {};
        /* v2: purchases only at the Kasse (receipt + server rate); corrections admin-only */
        var srcs = SOURCES.filter(function (s) { return L.v2 ? (SV.role === "admin" && s !== "purchase") : (SV.role === "admin" || s === "purchase"); });
        var canAdj = srcs.length > 0;
        dr.main.innerHTML = '<div class="stack">' + accHead(a) + stampBox(a).replace(/<div class="row between wrap"><span class="badge b-good">[\s\S]*?<\/button><\/div>/, "") +
          '<div class="sv-kv"><span>' + esc(t("sv_phone")) + "</span><b>" + esc(p.phone || "–") + "</b><span>" + esc(t("sv_lang")) + "</span><b>" + esc(String(p.language || "").toUpperCase()) + "</b><span>" + esc(t("sv_since")) + "</span><b>" + esc(U.fmtDate(p.created_at)) + "</b></div>" +
          (canAdj ? '<h4 style="margin:8px 0 0">' + esc(t("sv_adjust")) + '</h4><form id="cuAdj" class="stack" novalidate><div class="grid-2">' +
          U.field({ name: "delta", label: t("sv_delta"), type: "number", id: "cuDelta", step: 1 }) +
          U.field({ name: "source", label: t("sv_source"), type: "select", id: "cuSrc", value: srcs[0], options: srcs.map(function (s) { return [s, t("src_" + s)]; }) }) + "</div>" +
          U.field({ name: "reason", label: t("sv_reason"), id: "cuReason", maxlength: 120, value: srcs[0] === "purchase" ? t("sv_purchase_reason") : "" }) +
          '<button class="btn btn-primary" type="submit">' + esc(t("save")) + "</button></form>" : '<div class="notice info">' + icon("info", 16) + "<span>" + esc(t("sv_staff_noadj")) + "</span></div>") +
          (SV.role === "admin" ? '<h4 style="margin:8px 0 0">' + esc(t("sv_grant")) + '</h4><div class="row wrap"><select class="select" id="cuCp" style="max-width:220px">' + cps.map(function (c) { return '<option value="' + esc(c.code) + '">' + esc(c.code + " · " + c.percent_off + " %") + "</option>"; }).join("") + '</select><button class="btn" id="cuGrant"' + (cps.length ? "" : " disabled") + ">" + icon("gift", 15) + esc(t("sv_grant")) + "</button></div>" +
            '<h4 style="margin:8px 0 0">' + esc(t("sv_notify_one")) + '</h4><form id="cuMsg" class="stack" novalidate>' + U.field({ name: "title", label: t("sv_ntitle") + " (DE)", id: "cuMt", maxlength: 80 }) + U.field({ name: "body", label: t("sv_nbody") + " (DE)", type: "textarea", id: "cuMb", rows: 2, maxlength: 400 }) + '<button class="btn" type="submit">' + icon("notifications", 15) + esc(t("sv_send")) + "</button></form>" : "") +
          '<h4 style="margin:8px 0 0">' + esc(t("sv_last_tx")) + "</h4>" + txList(a.tx) + "</div>";
        if (canAdj) U.$("#cuAdj", dr.main).addEventListener("submit", function (e) {
          e.preventDefault();
          var d = Math.trunc(Number(U.$("#cuDelta", dr.main).value) || 0);
          if (!d) return;
          SV.client.rpc("admin_adjust_points", { p_member_no: m, p_delta: d, p_reason: U.$("#cuReason", dr.main).value.trim() || "Buchung", p_source: U.$("#cuSrc", dr.main).value, p_ref: null }).then(function (r2) {
            if (r2.error) throw r2.error;
            changed = true; U.toast(t("sv_booked", { n: (d > 0 ? "+" : "") + U.num(d), p: U.num(r2.data.points) }), "good"); draw();
          }).catch(function (e2) { U.toast(t("sv_book_err", { m: srvErr(e2) }), "bad"); });
        });
        var g = U.$("#cuGrant", dr.main);
        if (g) g.onclick = function () {
          SV.client.from("user_coupons").insert({ user_id: a.acc.user_id, code: U.$("#cuCp", dr.main).value }).then(function (r3) {
            if (r3.error) throw r3.error; U.toast(t("sv_granted"), "good");
          }).catch(function (e3) { U.toast(errText(e3), "bad"); });
        };
        var mf = U.$("#cuMsg", dr.main);
        if (mf) mf.addEventListener("submit", function (e) {
          e.preventDefault();
          var tt = U.$("#cuMt", dr.main).value.trim(); if (!tt) { U.toast(t("sv_need_title"), "warn"); return; }
          SV.client.from("notifications").insert({ user_id: a.acc.user_id, category: "personal", title: { de: tt }, body: { de: U.$("#cuMb", dr.main).value.trim() } }).then(function (r4) {
            if (r4.error) throw r4.error; U.toast(t("sv_sent"), "good"); mf.reset();
          }).catch(function (e4) { U.toast(errText(e4), "bad"); });
        });
      }).catch(function (e) { errBox(dr.main, e); });
    }
    draw();
  }

  /* ---------- orders */
  var orState = { q: "", sort: "date", dir: -1, page: 0, filters: {} };
  function orders(el) {
    loading(el);
    var c = SV.client;
    c.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(300).then(must).then(function (r) {
      var rows = r.data || [];
      el.innerHTML = '<div class="notice demo" style="margin-bottom:14px">' + icon("info", 16) + "<span>" + esc(t("sv_orders_note")) + '</span></div><div id="orT"></div>';
      Z.table(U.$("#orT", el), {
        state: orState,
        rows: function () { return rows; },
        searchText: function (o) { return o.order_no + " " + ((o.contact && o.contact.name) || "") + " " + (o.order_items || []).map(function (i) { return i.name; }).join(" "); },
        searchPlaceholder: t("sv_order_no") + " …",
        columns: [
          { key: "no", label: t("sv_order_no"), sortVal: function (o) { return o.order_no; }, render: function (o) { return '<b class="mono">' + esc(o.order_no) + '</b> <span class="badge b-demo">TEST</span>'; } },
          { key: "date", label: t("sv_date"), sortVal: function (o) { return o.created_at; }, render: function (o) { return esc(U.fmtDateTime(o.created_at)); } },
          { key: "cust", label: t("sv_customer"), sortVal: function (o) { return (o.contact && o.contact.name) || ""; }, render: function (o) { return esc((o.contact && o.contact.name) || "–") + ' <span class="faint">· ' + esc(t("ful_" + o.fulfillment)) + "</span>"; } },
          { key: "total", label: t("sv_total"), cls: "r num", sortVal: function (o) { return o.total_cents; }, render: function (o) { return esc(eur(o.total_cents)); } },
          { key: "status", label: t("sv_status"), sortVal: function (o) { return OST.indexOf(o.status); }, render: function (o) {
            return '<select class="select sv-ost" data-oid="' + esc(o.id) + '" aria-label="' + esc(t("sv_status")) + '">' + OST.map(function (s) { return '<option value="' + s + '"' + (s === o.status ? " selected" : "") + ">" + esc(t("ost_" + s)) + "</option>"; }).join("") + "</select>";
          } }
        ],
        onRow: function (id) { var o = rows.find(function (y) { return y.id === id; }); if (o) orderDrawer(o); },
        emptyTitle: t("sv_none"), emptyText: "", emptyIcon: "orders"
      });
      el.onchange = function (e) {
        var s = e.target.closest(".sv-ost"); if (!s) return;
        var o = rows.find(function (x) { return x.id === s.dataset.oid; });
        c.from("orders").update({ status: s.value }).eq("id", s.dataset.oid).select("id,status").then(function (r2) {
          if (r2.error) throw r2.error; if (!r2.data || !r2.data.length) throw new Error("not allowed");
          if (o) o.status = s.value; U.toast(t("sv_status_saved"), "good");
        }).catch(function (e2) { U.toast(errText(e2), "bad"); if (o) s.value = o.status; });
      };
    }).catch(function (e) { errBox(el, e); });
  }
  function orderDrawer(o) {
    var dr = U.drawer({ title: t("sv_order_no") + " " + o.order_no, narrow: true, saveLabel: t("sv_close"), onSave: function (api) { api.close(); } });
    var ct = o.contact || {}, ad = o.address || null;
    dr.main.innerHTML = '<div class="stack"><div class="notice demo">' + icon("info", 16) + "<span>" + esc(t("sv_orders_note")) + "</span></div>" +
      '<div class="sv-kv"><span>' + esc(t("sv_date")) + "</span><b>" + esc(U.fmtDateTime(o.created_at)) + "</b><span>" + esc(t("sv_status")) + "</span><b>" + esc(t("ost_" + o.status)) + "</b><span>" + esc(t("sv_customer")) + "</span><b>" + esc(ct.name || "–") + (ct.phone ? " · " + esc(ct.phone) : "") + "</b><span>" + esc(t("ful_" + o.fulfillment)) + "</span><b>" + esc(o.slot || "–") + (ad ? "<br>" + esc([ad.street, ad.zip, ad.city].filter(Boolean).join(", ")) : "") + "</b></div>" +
      U.dataTable([t("sv_items"), "×", t("sv_total")], (o.order_items || []).map(function (i) { return [i.name, String(i.qty), eur(i.line_total_cents)]; })) +
      '<div class="sv-kv"><span>' + esc(t("sv_subtotal")) + '</span><b>' + esc(eur(o.subtotal_cents)) + "</b>" + (o.discount_cents ? "<span>" + esc(o.coupon_code || t("sv_discount")) + "</span><b>−" + esc(eur(o.discount_cents)) + "</b>" : "") + (o.fee_cents ? "<span>" + esc(t("sv_fee")) + "</span><b>" + esc(eur(o.fee_cents)) + "</b>" : "") + "<span>" + esc(t("sv_total")) + "</span><b>" + esc(eur(o.total_cents)) + "</b></div></div>";
  }

  /* ---------- notifications */
  function notifications(el) {
    loading(el);
    var c = SV.client;
    c.from("notifications").select("*").order("created_at", { ascending: false }).limit(100).then(must).then(function (r) {
      var list = r.data || [];
      el.innerHTML = '<div class="grid-2 sv-split"><div class="card card-pad"><form id="nfF" class="stack" novalidate>' +
        '<div class="grid-2">' + U.field({ name: "target", label: t("sv_target"), type: "select", id: "nfTarget", value: "all", options: [["all", t("sv_all")], ["one", t("sv_one")]] }) +
        U.field({ name: "category", label: t("sv_category"), type: "select", id: "nfCat", value: "offer", options: NCAT.map(function (k) { return [k, t("nc_" + k)]; }) }) + "</div>" +
        '<div id="nfMemberWrap" hidden>' + U.field({ name: "member", label: t("sv_member"), id: "nfMember", placeholder: "ZZ-XXXXXX" }) + "</div>" +
        LANG4.map(function (l) { return '<div class="grid-2">' + U.field({ name: "t_" + l, label: t("sv_ntitle") + " (" + l.toUpperCase() + ")", id: "nfT_" + l, maxlength: 80, optional: l !== "de" }) + U.field({ name: "b_" + l, label: t("sv_nbody") + " (" + l.toUpperCase() + ")", id: "nfB_" + l, maxlength: 400, optional: true }) + "</div>"; }).join("") +
        '<p class="faint" style="margin:0;font-size:12px">' + esc(t("sv_nlang_help")) + "</p>" +
        U.field({ name: "days", label: t("sv_expires"), type: "number", id: "nfDays", min: 1, max: 365, step: 1, optional: true }) +
        '<button class="btn btn-primary" type="submit" id="nfGo">' + icon("notifications", 16) + esc(t("sv_send")) + "</button></form></div>" +
        '<div class="card"><div class="card-body" id="nfList">' + (list.length ? list.map(function (n) {
          var exp = n.expires_at && Date.parse(n.expires_at) < Date.now();
          return '<div class="sv-nrow"><div class="grow"><div class="row wrap" style="gap:6px"><span class="badge b-neutral">' + esc(t("nc_" + n.category)) + '</span><span class="badge ' + (n.user_id ? "b-info" : "b-purple") + '">' + esc(n.user_id ? t("nc_personal") : t("sv_all")) + "</span>" + (exp ? '<span class="badge b-warn">' + esc(t("sv_expired")) + "</span>" : "") + '<span class="faint" style="font-size:12px">' + esc(U.fmtDateTime(n.created_at)) + "</span></div><b>" + esc(tx4(n.title)) + '</b><div class="muted" style="font-size:13px">' + esc(tx4(n.body)) + '</div></div><button class="btn btn-ghost btn-icon btn-sm" data-ndel="' + esc(n.id) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 16) + "</button></div>";
        }).join("") : '<p class="faint">' + esc(t("sv_none")) + "</p>") + "</div></div></div>";
      var tg = U.$("#nfTarget", el);
      tg.addEventListener("change", function () { U.$("#nfMemberWrap", el).hidden = tg.value !== "one"; });
      U.$("#nfF", el).addEventListener("submit", function (e) {
        e.preventDefault();
        var title = {}, body = {};
        LANG4.forEach(function (l) { var a = U.$("#nfT_" + l, el).value.trim(), b = U.$("#nfB_" + l, el).value.trim(); if (a) title[l] = a; if (b) body[l] = b; });
        if (!title.de) { U.toast(t("sv_need_title"), "warn"); return; }
        var days = Number(U.$("#nfDays", el).value) || 0;
        var row = { category: U.$("#nfCat", el).value, title: title, body: body, user_id: null, expires_at: days > 0 ? new Date(Date.now() + days * 864e5).toISOString() : null };
        var go = U.$("#nfGo", el); go.disabled = true;
        var pre = Promise.resolve();
        if (tg.value === "one") {
          var m = memberFrom(U.$("#nfMember", el).value);
          if (!m) { go.disabled = false; U.toast(t("sv_bad_member"), "warn"); return; }
          pre = c.from("zclub_accounts").select("user_id").eq("member_no", m).maybeSingle().then(must).then(function (r2) { if (!r2.data) throw new Error(t("sv_unknown_member")); row.user_id = r2.data.user_id; });
        }
        pre.then(function () { return c.from("notifications").insert(row).then(must); }).then(function () { U.toast(t("sv_sent"), "good"); notifications(el); })
          .catch(function (e2) { go.disabled = false; U.toast(errText(e2), "bad"); });
      });
      el.onclick = function (e) {
        var b = e.target.closest("[data-ndel]"); if (!b) return;
        U.confirm({ title: t("sv_del_q"), text: t("sv_del_notif"), ok: t("delete") }).then(function (y) {
          if (!y) return;
          c.from("notifications").delete().eq("id", b.dataset.ndel).then(must).then(function () { U.toast(t("sv_deleted"), "good"); notifications(el); }).catch(function (e2) { U.toast(errText(e2), "bad"); });
        });
      };
    }).catch(function (e) { errBox(el, e); });
  }

  /* ---------- coupons */
  function coupons(el) {
    loading(el);
    var c = SV.client;
    c.from("coupons").select("*").order("created_at", { ascending: false }).then(must).then(function (r) {
      var list = r.data || [];
      el.innerHTML = '<div class="grid-2 sv-split"><div class="card card-pad"><h3 style="margin:0 0 12px">' + esc(t("sv_new_coupon")) + '</h3><form id="cpF" class="stack" novalidate><div class="grid-2">' +
        U.field({ name: "code", label: t("sv_code"), id: "cpCode", maxlength: 20, placeholder: "SOMMER10" }) + U.field({ name: "pct", label: t("sv_percent"), type: "number", id: "cpPct", min: 1, max: 50, step: 1, value: 10 }) + "</div>" +
        U.field({ name: "desc", label: t("sv_nbody") + " (DE)", id: "cpDesc", maxlength: 120, optional: true }) +
        U.field({ name: "until", label: t("sv_until"), type: "date", id: "cpUntil", optional: true }) +
        '<div class="row wrap">' + U.sw("active", t("sv_active"), true) + U.sw("is_test", t("sv_is_test"), false) + "</div>" +
        '<p class="faint" style="margin:0;font-size:12px">' + esc(t("sv_coupon_help")) + '</p><button class="btn btn-primary" type="submit">' + esc(t("create")) + "</button></form></div>" +
        '<div class="card">' + (list.length ? '<div class="table-wrap"><table class="t"><thead><tr><th>' + esc(t("sv_code")) + '</th><th class="r">%</th><th>' + esc(t("sv_until")) + "</th><th>" + esc(t("sv_active")) + "</th><th></th></tr></thead><tbody>" + list.map(function (x) {
          return '<tr><td><b class="mono">' + esc(x.code) + "</b>" + (x.is_test ? ' <span class="badge b-neutral">' + esc(t("sv_is_test")) + "</span>" : "") + '<div class="faint" style="font-size:12px">' + esc(tx4(x.description)) + '</div></td><td class="r num">' + esc(x.percent_off) + "</td><td>" + esc(x.valid_until ? U.fmtDate(x.valid_until) : "–") + '</td><td><label class="switch"><input type="checkbox" data-cpact="' + esc(x.code) + '"' + (x.active ? " checked" : "") + '><span class="tr"></span></label></td><td class="r"><button class="btn btn-ghost btn-icon btn-sm" data-cpdel="' + esc(x.code) + '" aria-label="' + esc(t("delete")) + '">' + icon("trash", 16) + "</button></td></tr>";
        }).join("") + "</tbody></table></div>" : '<div class="card-body faint">' + esc(t("sv_none")) + "</div>") + "</div></div>";
      U.$("#cpF", el).addEventListener("submit", function (e) {
        e.preventDefault();
        var f = U.readForm(U.$("#cpF", el)), code = String(f.code || "").trim().toUpperCase();
        if (!/^[A-Z0-9]{3,20}$/.test(code)) { U.toast(t("sv_bad_code"), "warn"); return; }
        var pct = Math.trunc(Number(f.pct)); if (!(pct >= 1 && pct <= 50)) { U.toast(t("sv_percent") + " 1–50", "warn"); return; }
        c.from("coupons").insert({ code: code, percent_off: pct, description: f.desc ? { de: String(f.desc).trim() } : {}, active: !!f.active, is_test: !!f.is_test, valid_until: f.until ? new Date(f.until + "T23:59:59").toISOString() : null })
          .then(must).then(function () { U.toast(t("sv_saved"), "good"); coupons(el); }).catch(function (e2) { U.toast(errText(e2), "bad"); });
      });
      el.onchange = function (e) {
        var s = e.target.closest("[data-cpact]"); if (!s) return;
        c.from("coupons").update({ active: s.checked }).eq("code", s.dataset.cpact).then(must).then(function () { U.toast(t("sv_saved"), "good"); }).catch(function (e2) { s.checked = !s.checked; U.toast(errText(e2), "bad"); });
      };
      el.onclick = function (e) {
        var b = e.target.closest("[data-cpdel]"); if (!b) return;
        U.confirm({ title: t("sv_del_q"), text: b.dataset.cpdel, ok: t("delete") }).then(function (y) {
          if (!y) return;
          c.from("coupons").delete().eq("code", b.dataset.cpdel).then(must).then(function () { U.toast(t("sv_deleted"), "good"); coupons(el); }).catch(function (e2) { U.toast(errText(e2), "bad"); });
        });
      };
    }).catch(function (e) { errBox(el, e); });
  }

  /* ---------- catalog transfer (Control Center → products) */
  var CAT_RE = /^[a-z0-9_-]{1,32}$/, PRD_RE = /^[A-Za-z0-9_-]{1,64}$/;
  function pick4(o) { var r = {}; LANG4.forEach(function (l) { if (o && typeof o[l] === "string" && o[l].trim()) r[l] = o[l].trim(); }); return r; }
  function mapCatalog(isTest) {
    var doc = Z.store.doc || {}, skipped = [];
    var cats = (doc.categories || []).map(function (c) {
      var id = (c.legacyKeys && c.legacyKeys.app) || c.key || String(c.id || "").replace(/^cat_/, "");
      if (!CAT_RE.test(id)) { skipped.push(c.id); return null; }
      return { _src: c.id, id: id, name: pick4(c.name), sort: Number(c.sort) || 100, active: c.status !== "inactive" };
    }).filter(Boolean);
    var catId = {}; cats.forEach(function (c) { catId[c._src] = c.id; delete c._src; });
    var brands = {}; (doc.brands || []).forEach(function (b) { brands[b.id] = b.name; });
    var prods = (doc.products || []).map(function (p) {
      var id = (p.legacyIds && p.legacyIds.app) || String(p.id || "").replace(/^prd_/, "");
      if (!PRD_RE.test(id)) { skipped.push(p.id); return null; }
      var price = typeof p.price === "number" ? Math.round(p.price) : null;
      var sale = typeof p.salePrice === "number" && price != null && p.salePrice < price ? Math.round(p.salePrice) : null;
      var name = (p.name && (p.name.de || p.name.en)) || id;
      return {
        id: id, category_id: catId[p.categoryId] || null, name: String(name).slice(0, 120),
        brand: brands[p.brandId] ? String(brands[p.brandId]).slice(0, 80) : null,
        size_label: p.unit ? String(p.unit).slice(0, 40) : null,
        price_cents: sale != null ? sale : price, old_price_cents: sale != null ? price : null,
        stock: Math.max(0, Math.trunc(Number(p.stock) || 0)),
        active: p.status === "active" && p.publication !== "draft" && p.visibility !== "website" && p.availability !== "hidden",
        is_test: !!isTest, is_new: !!p.isNew, is_bestseller: !!p.featured, is_alcohol: !!p.alcohol || +p.ageRestriction > 0,
        min_age: [16, 18].indexOf(+p.ageRestriction) >= 0 ? +p.ageRestriction : (p.alcohol ? 18 : 0), shippable: !p.alcohol && !(+p.ageRestriction > 0),
        image_url: typeof p.image === "string" ? (/^https:\/\//.test(p.image) ? p.image : (/^\.\.\/zapfzone-app\//.test(p.image) ? "https://ivanex020.github.io/" + p.image.slice(3) : null)) : null,
        description: pick4(p.description), tags: Array.isArray(p.tags) ? p.tags.filter(function (x) { return typeof x === "string"; }).slice(0, 20) : []
      };
    }).filter(Boolean);
    return { cats: cats, prods: prods, skipped: skipped };
  }
  /* jsonb comes back with its own key order: compare with sorted keys */
  function stable(v) { if (v == null) return "null"; if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]"; if (typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + stable(v[k]); }).join(",") + "}"; return JSON.stringify(v); }
  function same(a, b, keys) { return keys.every(function (k) { return stable(a[k]) === stable(b[k]); }); }
  var PK = ["category_id", "name", "brand", "size_label", "price_cents", "old_price_cents", "stock", "active", "is_test", "is_new", "is_bestseller", "is_alcohol", "min_age", "shippable", "image_url", "description", "tags"];
  var CK = ["name", "sort", "active"];
  function catalog(el) {
    el.innerHTML = '<div class="card card-pad" style="max-width:760px"><p class="muted" style="margin:0 0 12px">' + esc(t("sv_cat_p")) + '</p><div class="stack">' +
      U.sw("is_test", t("sv_cat_test"), true) + U.sw("deact", t("sv_cat_deact"), false) +
      '<p class="faint" style="margin:0;font-size:12px">' + esc(t("sv_cat_images")) + '</p><div class="row"><button class="btn" id="catCmp">' + icon("refresh", 15) + esc(t("sv_cat_check")) + '</button></div><div id="catRes"></div></div></div>';
    var res = U.$("#catRes", el), plan = null;
    function opts() { return { test: U.$('[name="is_test"]', el).checked, deact: U.$('[name="deact"]', el).checked }; }
    function compare() {
      loading(res);
      var o = opts(), m = mapCatalog(o.test), c = SV.client;
      Promise.all([c.from("categories").select("*"), c.from("products").select("*")]).then(function (r) {
        r.forEach(must);
        var sc = {}, sp = {}; r[0].data.forEach(function (x) { sc[x.id] = x; }); r[1].data.forEach(function (x) { sp[x.id] = x; });
        var cUp = m.cats.filter(function (x) { return !sc[x.id] || !same(x, sc[x.id], CK); });
        var nNew = 0, nChg = 0, nSame = 0, pUp = [];
        m.prods.forEach(function (x) { if (!sp[x.id]) { nNew++; pUp.push(x); } else if (!same(x, sp[x.id], PK)) { nChg++; pUp.push(x); } else nSame++; });
        var mine = {}; m.prods.forEach(function (x) { mine[x.id] = 1; });
        var only = r[1].data.filter(function (x) { return !mine[x.id]; });
        var deact = o.deact ? only.filter(function (x) { return x.active; }) : [];
        plan = { cUp: cUp, pUp: pUp, deact: deact };
        var n = cUp.length + pUp.length + deact.length;
        res.innerHTML = '<div class="sv-kv"><span>' + esc(t("sv_cat_new")) + "</span><b>" + nNew + "</b><span>" + esc(t("sv_cat_changed")) + "</span><b>" + nChg + "</b><span>" + esc(t("sv_cat_same")) + "</span><b>" + nSame + "</b><span>" + esc(t("nav_categories")) + "</span><b>" + cUp.length + "</b><span>" + esc(t("sv_cat_only_srv")) + "</span><b>" + only.length + (only.length ? ' <span class="faint mono">' + esc(only.slice(0, 8).map(function (x) { return x.id; }).join(", ")) + (only.length > 8 ? " …" : "") + "</span>" : "") + "</b>" +
          (m.skipped.length ? "<span>" + esc(t("sv_cat_skipped")) + "</span><b>" + esc(m.skipped.join(", ")) + "</b>" : "") + "</div>" +
          (n ? '<button class="btn btn-primary" id="catGo" style="margin-top:12px">' + icon("upload", 15) + esc(t("sv_cat_go", { n: n })) + "</button>" : '<p class="muted">' + esc(t("sv_cat_nothing")) + "</p>");
        var go = U.$("#catGo", res);
        if (go) go.onclick = function () { go.disabled = true; run(); };
      }).catch(function (e) { errBox(res, e); });
    }
    function run() {
      var c = SV.client, p = plan, n = 0;
      var chain = p.cUp.length ? c.from("categories").upsert(p.cUp, { onConflict: "id" }).then(must) : Promise.resolve();
      chain.then(function () {
        var parts = []; for (var i = 0; i < p.pUp.length; i += 200) parts.push(p.pUp.slice(i, i + 200));
        return parts.reduce(function (pr, part) { return pr.then(function () { return c.from("products").upsert(part, { onConflict: "id" }).then(must); }); }, Promise.resolve());
      }).then(function () {
        if (!p.deact.length) return null;
        return c.from("products").update({ active: false }).in("id", p.deact.map(function (x) { return x.id; })).then(must);
      }).then(function () {
        n = p.cUp.length + p.pUp.length + p.deact.length;
        U.toast(t("sv_cat_done", { n: n }), "good");
        compare();
      }).catch(function (e) { U.toast(errText(e), "bad"); compare(); });
    }
    U.$("#catCmp", el).onclick = compare;
    el.addEventListener("change", function (e) { if (e.target.name === "is_test" || e.target.name === "deact") { plan = null; res.innerHTML = ""; } });
  }

  SV.scanQR = scanQR; SV.memberFrom = memberFrom; SV.eur = eur; SV.level = level; SV.fullName = fullName; SV.must = must;
  SV._mapCatalog = mapCatalog;
})();
