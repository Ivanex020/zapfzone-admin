/* ZAPFZONE Control Center · demo seed
 * Builds the starting shared document from ZZ_SEED_BASE (today's website and app
 * catalog). Customers, orders and notifications start empty: nothing invented.
 */
(function () {
  "use strict";
  var S = window.ZZShared;

  function addDays(dayKey, n) {
    var p = dayKey.split("-").map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return d.toISOString().slice(0, 10);
  }
  var T = function (de, en, ua, ru, pl, tr) { var o = { de: de }; if (en) o.en = en; if (ua) o.ua = ua; if (ru) o.ru = ru; if (pl) o.pl = pl; if (tr) o.tr = tr; return o; };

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

    /* No invented customers, orders or metrics: these lists start empty and only
       contain what really happens (orders are not collected online yet). */
    var customers = [], orders = [];

    var doc = {
      schemaVersion: S.SCHEMA_VERSION,
      settings: {
        storeName: "ZAPFZONE", city: "Braunschweig", currency: "EUR", defaultLanguage: "de", languages: S.LANGS.slice(),
        brandColor: "#A855F7", timezone: S.TZ, adminName: "Admin",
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
        showPrices: false,
        featuredProductIds: [],
        recommendedProductIds: [],
        announcement: { active: false, title: {}, text: {} },
        activities: { wheel: true, reaction: true, quiz: true, dailyChallenge: true, missions: true, events: true }
      },
      orders: orders, customers: customers,
      zclub: b.zclub, rewards: b.rewards, games: b.games,
      notifications: []
    };
    /* wheel: labels follow kind and value; wheel points are their own counter (not Z-Points) */
    var WL = {
      pts: ["{v} Rad-Punkte", "{v} wheel points", "{v} очок колеса", "{v} очков колеса", "{v} pkt koła", "{v} çark puanı"],
      disc: ["{v} % Rabatt", "{v}% off", "Знижка {v} %", "Скидка {v} %", "Rabat {v}%", "%{v} indirim"],
      surp: ["Überraschung", "Surprise", "Сюрприз", "Сюрприз", "Niespodzianka", "Sürpriz"]
    };
    doc.games = S.clone(doc.games || {});
    doc.games.wheel = doc.games.wheel || {};
    (doc.games.wheel.segments || []).forEach(function (sg) {
      var row = WL[sg.kind] || WL.surp, l = {};
      S.LANGS.forEach(function (lg, i) { l[lg] = row[i].replace("{v}", sg.value == null ? "" : sg.value); });
      sg.label = l;
    });
    if (doc.games.wheel.redeemable == null) doc.games.wheel.redeemable = false;
    if (!doc.games.wheel.redeemNote) doc.games.wheel.redeemNote = {};
    doc.rewards = (doc.rewards || []).map(function (r) { var o = S.clone(r); delete o.demo; return o; });
    /* remove the "demo" wording the original catalogs carried */
    function clean(v) {
      if (typeof v === "string") return v.replace(/\s*\((demo|Demo|демо|Демо)\)/g, "").replace(/\s*(Demo|demo|Демо|демо),\s*(nicht einlösbar|not redeemable)\.?/g, "").trim();
      if (Array.isArray(v)) return v.map(clean);
      if (v && typeof v === "object") { var o = {}; Object.keys(v).forEach(function (k) { o[k] = clean(v[k]); }); return o; }
      return v;
    }
    ["promotions", "rewards", "zclub", "games"].forEach(function (m) { doc[m] = clean(doc[m]); });
    return S.normalize(doc);
  }

  window.ZZSeed = { build: build, addDays: addDays };
})();
