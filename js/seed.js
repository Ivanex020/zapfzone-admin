/* ZAPFZONE Control Center · demo seed
 * Builds a complete shared document from ZZ_SEED_BASE (today's website and app
 * catalog) plus clearly fictional demo customers and simulated demo orders.
 */
(function () {
  "use strict";
  var S = window.ZZShared;

  function rng(seed) { /* mulberry32: deterministic demo data */
    var t = seed >>> 0;
    return function () { t += 0x6D2B79F5; var r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  }
  function addDays(dayKey, n) {
    var p = dayKey.split("-").map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return d.toISOString().slice(0, 10);
  }
  var T = function (de, en, ua, ru, pl, tr) { var o = { de: de }; if (en) o.en = en; if (ua) o.ua = ua; if (ru) o.ru = ru; if (pl) o.pl = pl; if (tr) o.tr = tr; return o; };

  var FIRST = ["Lena", "Jonas", "Mila", "Noah", "Emma", "Paul", "Sofia", "Ben", "Olena", "Taras", "Iryna", "Dmytro", "Anna", "Maks", "Zofia", "Kacper", "Elif", "Can", "Aylin", "Emre", "Marie", "Felix", "Hanna", "Leon", "Nina", "Tim", "Katja", "Artem", "Julia", "Luca", "Mira", "Oskar", "Yana", "Deniz", "Ida", "Milan"];
  var LAST = ["Demo", "Beispiel", "Muster", "Test", "Probe", "Sample"];

  function build(now) {
    var base = window.ZZ_SEED_BASE;
    if (!base) throw new Error("seed-data.js missing");
    var today = S.berlinDay(now || new Date());
    var iso = new Date(now || Date.now()).toISOString();
    var b = S.clone(base);
    var stamp = function (o) { o.createdAt = iso; o.updatedAt = iso; o.updatedBy = "seed"; return o; };
    [b.categories, b.brands, b.products, b.banners, b.events, b.promotions, b.rewards].forEach(function (l) { l.forEach(stamp); });
    b.events.forEach(function (e) { e.date = addDays(today, e.dateOffsetDays || 0); delete e.dateOffsetDays; });
    b.products.forEach(function (p) { if (p.reviewNote === undefined) delete p.reviewNote; });

    var r = rng(20261220);
    var pick = function (a) { return a[Math.floor(r() * a.length)]; };

    /* --- demo customers (fictional, *.invalid addresses) --- */
    var customers = FIRST.map(function (f, i) {
      var l = LAST[i % LAST.length];
      var reg = addDays(today, -Math.floor(5 + r() * 170));
      return stamp({
        id: "cus_" + String(i + 1).padStart(3, "0"), demo: true,
        name: f + " " + l, email: (f + "." + l).toLowerCase().normalize("NFD").replace(/[^a-z.]/g, "") + (i + 1) + "@demo.zapfzone.invalid",
        registeredAt: reg, platform: r() < 0.68 ? "app" : "website", language: pick(["de", "de", "de", "en", "ua", "ru", "pl", "tr"]),
        favorites: [], zclub: { points: Math.floor(r() * 900), levelId: null, stamps: Math.floor(r() * 10), completedCards: Math.floor(r() * 3) },
        activity: { sessions: 3 + Math.floor(r() * 60), gamesPlayed: Math.floor(r() * 40), lastSeen: addDays(today, -Math.floor(r() * 20)) },
        status: "active", visibility: r() < 0.68 ? "app" : "website"
      });
    });
    var levels = b.zclub.levels;
    customers.forEach(function (c) {
      var lv = levels[0]; levels.forEach(function (l) { if (c.zclub.points >= l.minPoints) lv = l; }); c.zclub.levelId = lv.id;
    });

    /* --- simulated demo orders (last 60 days) --- */
    var sellable = b.products.filter(function (p) { return p.price > 0 && !p.alcohol; });
    var orders = [];
    var STATUSES_OLD = ["completed", "completed", "completed", "completed", "cancelled"];
    var STATUSES_NEW = ["new", "processing", "prepared", "ready_for_pickup", "shipped"];
    for (var i = 0; i < 160; i++) {
      var age = Math.floor(Math.pow(r(), 1.3) * 60);
      var day = addDays(today, -age);
      var cust = pick(customers);
      var n = 1 + Math.floor(r() * 4), items = [], used = {};
      for (var k = 0; k < n; k++) {
        var pr = pick(sellable); if (used[pr.id]) continue; used[pr.id] = 1;
        var q = 1 + Math.floor(r() * 3), unit = pr.salePrice != null ? pr.salePrice : pr.price;
        items.push({ productId: pr.id, name: pr.name.de, qty: q, unitPrice: unit });
      }
      var subtotal = items.reduce(function (s, it) { return s + it.qty * it.unitPrice; }, 0);
      var delivery = pick(["pickup", "pickup", "pickup", "delivery", "shipping"]);
      var fee = delivery === "shipping" ? (subtotal >= 4000 ? 0 : 490) : delivery === "delivery" ? 250 : 0;
      var status = age > 4 ? pick(STATUSES_OLD) : pick(STATUSES_NEW);
      if (status === "shipped" && delivery !== "shipping") status = "ready_for_pickup";
      var hh = 9 + Math.floor(r() * 12), mm = Math.floor(r() * 60);
      var created = day + "T" + String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0") + ":00";
      orders.push({
        id: "ord_" + (10480 + i), number: "ZZ-" + (10480 + i), demo: true, simulated: true,
        createdAt: created, updatedAt: created, updatedBy: "seed",
        customerId: cust.id, items: items, subtotal: subtotal, deliveryFee: fee, total: subtotal + fee,
        delivery: delivery, status: status, platform: r() < 0.72 ? "app" : "website", visibility: "both",
        history: [{ at: created, status: "new", by: "seed" }].concat(status !== "new" ? [{ at: created, status: status, by: "seed" }] : [])
      });
    }
    orders.sort(function (a, b2) { return a.createdAt < b2.createdAt ? 1 : -1; });
    customers.forEach(function (c) {
      var mine = orders.filter(function (o) { return o.customerId === c.id; });
      var cnt = {}; mine.forEach(function (o) { o.items.forEach(function (it) { cnt[it.productId] = (cnt[it.productId] || 0) + it.qty; }); });
      c.favorites = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; }).slice(0, 3);
    });

    var doc = {
      schemaVersion: S.SCHEMA_VERSION,
      settings: {
        storeName: "ZAPFZONE", city: "Braunschweig", currency: "EUR", defaultLanguage: "de", languages: S.LANGS.slice(),
        brandColor: "#A855F7", demoMode: true, timezone: S.TZ, adminName: "Demo Admin",
        lowStockThreshold: 5, autoRefreshPlatforms: true
      },
      categories: b.categories, brands: b.brands, products: b.products,
      promotions: b.promotions, banners: b.banners, events: b.events,
      websiteContent: {
        hero: { kicker: {}, copy: {}, cta: {} },
        offersSection: { title: {}, sub: {} },
        sections: { sortiment: true, gluecksrad: true, finder: true, stammkarte: true, kiosk: true, offers: true, about: true, challenge: true, location: true, contact: true, quiz: true },
        contact: { email: "info@zapfzone.de" },
        social: { instagram: "", tiktok: "", facebook: "" },
        footerNote: {},
        showPricesInKiosk: false,
        showExampleOffers: true
      },
      appContent: {
        homeHero: { title: {}, text: {} },
        featuredProductIds: [],
        recommendedProductIds: [],
        announcement: { active: false, title: {}, text: {} },
        activities: { wheel: true, reaction: true, quiz: true, dailyChallenge: true, missions: true, events: true }
      },
      orders: orders, customers: customers,
      zclub: b.zclub, rewards: b.rewards, games: b.games,
      notifications: [
        stamp({ id: "ntf_welcome", title: T("Willkommen im Control Center", "Welcome to the Control Center", "Ласкаво просимо до Control Center", "Добро пожаловать в Control Center", "Witamy w Control Center", "Control Center'a hoş geldiniz"), message: T("Alle Inhalte hier sind Demo-Daten.", "All content here is demo data.", "Усі дані тут демонстраційні.", "Все данные здесь демонстрационные.", "Wszystkie dane są demonstracyjne.", "Buradaki tüm veriler demodur."), language: "all", visibility: "both", type: "info", status: "draft" })
      ]
    };
    return S.normalize(doc);
  }

  window.ZZSeed = { build: build, addDays: addDays };
})();
