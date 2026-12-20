// Builds js/seed-data.js from the CURRENT website and app source files.
// Usage: node tools/build-seed.mjs <path-to-website-index.html> <path-to-app-index.html>
// The seed reproduces today's catalog and content, so the first admin start
// changes nothing visible on either platform.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [, , webPath, appPath] = process.argv;
if (!webPath || !appPath) { console.error("usage: build-seed.mjs <website index.html> <app index.html>"); process.exit(1); }
const web = fs.readFileSync(webPath, "utf8");
const app = fs.readFileSync(appPath, "utf8");

// Extract the literal assigned to `const NAME=` by bracket matching.
function literal(src, name) {
  const m = new RegExp("const " + name + "\\s*=\\s*").exec(src);
  if (!m) throw new Error("not found: " + name);
  let i = m.index + m[0].length;
  const open = src[i], close = open === "[" ? "]" : "}";
  let depth = 0, inStr = null, j = i;
  for (; j < src.length; j++) {
    const c = src[j];
    if (inStr) { if (c === "\\") { j++; continue; } if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'" || c === "`") { inStr = c; continue; }
    if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) break; }
  }
  return vm.runInNewContext("(" + src.slice(i, j + 1) + ")", {});
}
// TX rows: key:[de,en,ua,ru,pl,tr]
function tx(key) {
  const m = new RegExp("[,{\\s]" + key + ":(\\[[^\\]]*\\])").exec(app);
  if (!m) return null;
  const arr = vm.runInNewContext(m[1], {});
  const o = {}; ["de", "en", "ua", "ru", "pl", "tr"].forEach((l, i) => { if (arr[i]) o[l] = arr[i]; });
  return o;
}

const PRODUCTS = literal(app, "PRODUCTS");
const META = literal(app, "META");
const CATS = literal(app, "CATS");
const BANNERS = literal(app, "BANNERS");
const EVENTS = literal(app, "EVENTS");
const PROMOS = literal(app, "PROMOS");
const LEVELS = literal(app, "LEVELS");
const SK_REWARD = literal(app, "SK_REWARD");
const WSEG = literal(app, "WSEG");
const MISSIONS = literal(app, "MISSIONS");
const beers = literal(web, "beers");
const KIOSK = literal(web, "KIOSK");

const T0 = "2026-12-20T00:00:00.000Z";
const meta = (x = {}) => ({ status: "active", visibility: "both", createdAt: T0, updatedAt: T0, updatedBy: "seed", ...x });

// ---- categories: app keys are canonical; website "ice" maps to "eis"
const catId = k => "cat_" + k;
const categories = CATS.filter(([k]) => k !== "all").map(([k, de], i) => meta({
  id: catId(k), key: k, legacyKeys: { app: k, website: k === "eis" ? "ice" : k },
  name: tx("cat_" + k) || { de }, description: tx("cd_" + k) || {}, image: null, sort: i + 1
}));

// ---- brands (fictional demo brands from the app)
const brandNames = [...new Set(Object.values(META).map(m => m[0]).concat(["Zone Basics"]))];
const slug = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const brands = brandNames.map((n, i) => meta({ id: "brd_" + slug(n), name: n, description: { de: "Demo-Marke (fiktiv)", en: "Demo brand (fictional)" }, logo: null, sort: i + 1, demo: true }));
const brandId = n => "brd_" + slug(n);

// ---- products
const cents = v => Math.round(Number(v) * 100);
const kioskById = Object.fromEntries(KIOSK.map(k => [k.id, k]));
const norm = s => String(s).toLowerCase().replace(/[^a-zäöüß0-9]/g, "");
const products = [];
PRODUCTS.forEach((p, i) => {
  const m = META[p.id] || ["Zone Basics", 1];
  const k = kioskById[p.id];
  const webCat = p.cat === "eis" ? "ice" : p.cat;
  // same product on the website only if id AND category match AND the names are close
  const same = k && k.cat === webCat && (norm(k.name.de).includes(norm(p.name)) || norm(p.name).includes(norm(k.name.de)) || norm(k.name.de).replace(/drink/, "") === norm(p.name));
  const name = { de: p.name };
  if (same) { if (k.name.en) name.en = k.name.en; if (k.name.ua) name.ua = k.name.ua; }
  const off = m[2] || 0;
  products.push(meta({
    id: "prd_" + p.id, sku: "ZZ-" + p.id.toUpperCase(),
    legacyIds: same ? { app: p.id, website: p.id } : { app: p.id },
    visibility: same ? "both" : "app",
    name, shortDescription: { de: p.desc }, description: { de: p.desc },
    brandId: brandId(m[0]), categoryId: catId(p.cat),
    image: null, gallery: [],
    price: cents(p.price), salePrice: off ? Math.round(cents(p.price) * (100 - off) / 100) : null,
    unit: p.size, basePrice: null,
    availability: p.stock <= 0 ? "out_of_stock" : p.stock <= 5 ? "low_stock" : "in_stock",
    stock: p.stock, featured: m[1] >= 8, isNew: i >= 30, specialOffer: !!off,
    tags: [], alcohol: p.cat === "beer", publication: "published",
    appearance: { kind: p.kind, color: p.c, icon: k ? k.icon : null },
    popularity: m[1], sort: (i + 1) * 10
  }));
});
// website-only kiosk items (no matching app product)
const covered = new Set(products.filter(p => p.legacyIds.website).map(p => p.legacyIds.website));
KIOSK.filter(k => !covered.has(k.id)).forEach((k, i) => {
  const appCat = k.cat === "ice" ? "eis" : k.cat;
  products.push(meta({
    id: "prd_web_" + k.id, sku: "ZZ-W-" + k.id.toUpperCase(),
    legacyIds: { website: k.id }, visibility: "website",
    name: { de: k.name.de, en: k.name.en, ua: k.name.ua }, shortDescription: {}, description: {},
    brandId: brandId("Zone Basics"), categoryId: catId(appCat), image: null, gallery: [],
    price: 0, salePrice: null, priceOnRequest: true, unit: k.size, basePrice: null,
    availability: "in_stock", stock: 20, featured: false, isNew: false, specialOffer: false,
    tags: ["website-kiosk"], alcohol: appCat === "beer", publication: "published",
    appearance: { kind: null, color: k.c, icon: k.icon }, popularity: 3, sort: 1000 + i * 10
  }));
});
// website beer world (country catalog)
const parsePrice = s => cents(String(s).replace(/[^\d,]/g, "").replace(",", "."));
beers.forEach((b, i) => {
  products.push(meta({
    id: "prd_beer_" + b.id, sku: "ZZ-BW-" + b.id,
    legacyIds: { website: "beer-" + b.id }, visibility: "website",
    name: { de: b.name }, shortDescription: { de: b.style }, description: { de: b.desc },
    brandId: null, categoryId: catId("beer"), image: null, gallery: [],
    price: parsePrice(b.price), salePrice: null, unit: "0,33 l", basePrice: null,
    availability: "in_stock", stock: 24, featured: false, isNew: false, specialOffer: false,
    tags: ["beer-world"], alcohol: true, publication: "published",
    attributes: { country: b.country, flag: b.flag, style: b.style, abv: b.abv, taste: b.taste },
    appearance: { kind: "can", color: b.can, glow: b.glow, icon: "🍺" }, popularity: 5, sort: 2000 + i * 10,
    reviewNote: b.name === "Lvivske 1715" ? "possible-real-brand" : undefined
  }));
});

// ---- banners (app home carousel)
const banners = BANNERS.map((b, i) => meta({
  id: "ban_app_" + (i + 1), legacyIds: { app: "bn" + (i + 1) }, placement: "app-home", visibility: "app",
  title: tx("bn" + (i + 1) + "_t") || { de: b.t }, text: tx("bn" + (i + 1) + "_p") || { de: b.p },
  ctaLabel: {}, ctaTarget: "", image: null, gradient: b.g, sort: i + 1, startsAt: null, endsAt: null
}));

// ---- events (relative offsets become absolute dates relative to the seed day at runtime)
const events = EVENTS.map((e, i) => meta({
  id: "evt_" + e.id, legacyIds: { app: e.id }, visibility: "app",
  title: tx(e.id + "_t") || { de: e.id }, category: tx(e.id + "_g") || {}, description: tx(e.id + "_d") || {},
  dateOffsetDays: e.off, date: null, time: e.time, location: { de: "ZAPFZONE Braunschweig" }, link: "", image: null, sort: i + 1
}));

// ---- promotions (app promo codes)
const promotions = Object.entries(PROMOS).map(([code, p], i) => meta({
  id: "prm_" + code.toLowerCase(), code, type: "discount", discountType: "percent", value: p.pct,
  title: { de: p.label.replace(/\s*\(Demo\)/, "") }, description: { de: p.label },
  startsAt: null, endsAt: null, productIds: [], categoryIds: [], visibility: "app", showAsBanner: false,
  color: "#A855F7", sort: i + 1
}));

const zclub = {
  levels: LEVELS.map((l, i) => ({ id: "lvl_" + (i + 1), name: l.name, minPoints: l.xp, benefit: tx("rw" + (i + 1)) || {} })),
  pointsRules: [
    { id: "pr_daily", action: { de: "Täglicher Login", en: "Daily login" }, points: 5, active: true },
    { id: "pr_quiz", action: { de: "Z-QUIZ abgeschlossen", en: "Z-QUIZ completed" }, points: 20, active: true },
    { id: "pr_friend", action: { de: "Freund eingeladen", en: "Friend invited" }, points: 25, active: true },
    { id: "pr_bday", action: { de: "Geburtstagsbonus", en: "Birthday bonus" }, points: 50, active: true }
  ],
  stammkarte: { positions: 10, reward: SK_REWARD, rewardNote: { de: "Nur vor Ort, ab 18. Demo, nicht einlösbar.", en: "In store only, 18+. Demo, not redeemable." } },
  achievements: [
    { id: "ach_first", name: { de: "Erster Besuch", en: "First visit" }, points: 10, active: true },
    { id: "ach_quiz5", name: { de: "Quiz-Profi", en: "Quiz pro" }, points: 30, active: true },
    { id: "ach_stamp10", name: { de: "Volle Stammkarte", en: "Full stamp card" }, points: 50, active: true }
  ]
};
const rewards = LEVELS.map((l, i) => meta({ id: "rwd_" + (i + 1), name: tx("rw" + (i + 1)) || { de: "Reward " + (i + 1) }, levelId: "lvl_" + (i + 1), cost: 0, kind: "level-benefit", demo: true }));

const games = {
  wheel: { segments: WSEG.map((s, i) => ({ id: "seg_" + (i + 1), kind: s.k, value: s.v || null, label: { de: s.k === "pts" ? s.v + " Z-Points" : s.k === "disc" ? s.v + " % Rabatt (Demo)" : "Überraschung (Demo)", en: s.k === "pts" ? s.v + " Z-Points" : s.k === "disc" ? s.v + " % off (demo)" : "Surprise (demo)" } })) },
  reaction: { durationSec: 30, description: { de: "30 Sekunden Reaktionsspiel, drei Versuche pro Tag.", en: "30-second reaction game, three attempts per day." } },
  quiz: { questionsPerRound: 5, description: { de: "5 Fragen pro Runde, einmal täglich.", en: "5 questions per round, once a day." } },
  dailyChallenge: { description: { de: "Eine wechselnde Tagesaufgabe.", en: "A changing daily task." } },
  missions: MISSIONS.map(m => ({ id: "mis_" + m.id, key: m.id, target: m.n, points: m.x, active: true })),
  specialEvents: [],
  enabled: { wheel: true, reaction: true, quiz: true, dailyChallenge: true, missions: true, specialEvents: false }
};

const out = {
  generatedFrom: { website: path.basename(path.dirname(path.resolve(webPath))), app: path.basename(path.dirname(path.resolve(appPath))), at: new Date().toISOString() },
  categories, brands, products, banners, events, promotions, zclub, rewards, games
};
const here = path.dirname(fileURLToPath(import.meta.url));
const dest = path.join(here, "..", "js", "seed-data.js");
fs.writeFileSync(dest, "/* Generated by tools/build-seed.mjs from the current website and app sources. Do not edit by hand. */\nwindow.ZZ_SEED_BASE=" + JSON.stringify(out) + ";\n");
console.log("seed written", dest, { categories: categories.length, brands: brands.length, products: products.length, both: products.filter(p => p.visibility === "both").length, app: products.filter(p => p.visibility === "app").length, website: products.filter(p => p.visibility === "website").length, banners: banners.length, events: events.length, promotions: promotions.length });
