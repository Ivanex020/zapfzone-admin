/* ZAPFZONE Control Center · end-to-end tests (Playwright + Chrome)
 * Serves nothing itself: start a static server whose root contains the three
 * project folders side by side (zapfzone/, zapfzone-app/, zapfzone-admin/):
 *   npx http-server <root> -p 8080 -c-1
 *   BASE=http://localhost:8080/ node tests/e2e.mjs
 */
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch (e) { pw = require(process.env.PLAYWRIGHT_PATH || "/opt/node22/lib/node_modules/playwright"); }
const { chromium } = pw;
const B = process.env.BASE || "http://localhost:8080/";
const results = []; let failures = 0;
function ok(name, cond, detail) { results.push({ name, pass: !!cond, detail: detail || "" }); if (!cond) failures++; console.log((cond ? "PASS " : "FAIL ") + name + (detail ? "  · " + detail : "")); }
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", acceptDownloads: true, locale: "de-DE" });
/* App in device mode (no Supabase accounts) so the catalog checks run without a login */
const deviceMode = c => c.route("**/zapfzone-app/zz-config.js", r => r.fulfill({ contentType: "application/javascript", body: 'window.ZZ_CONFIG={supabaseUrl:"",supabaseKey:""};' }));
await deviceMode(ctx);
/* Admin needs a real sign-in since 2026-12-21 (no demo gate): local Supabase copy
   (PostgreSQL + PostgREST :3000 + mockauth :9999, see tests/server-e2e/README.md). */
const AUTH = process.env.AUTH_URL || "http://127.0.0.1:9999", REST = process.env.REST_URL || "http://127.0.0.1:3000", SHOST = "https://zztest.supabase.co";
const jpost = (u, b) => fetch(u, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b || {}) }).then(r => r.json());
const ANON = (await jpost(AUTH + "/auth/v1/test/anon")).key;
const ADMIN_MAIL = "e2e-admin-" + Date.now().toString(36) + "@example.test";
await jpost(AUTH + "/auth/v1/signup", { email: ADMIN_MAIL, password: "zapf26", data: { first_name: "Ivan" } });
await jpost(AUTH + "/auth/v1/test/confirm", { email: ADMIN_MAIL });
{ const { Client } = require("pg"); const db = new Client({ connectionString: process.env.PG_URL || "postgres://postgres:pgpw@127.0.0.1:5432/zz_e2e" }); await db.connect();
  await db.query("insert into admin_users(user_id, role) select id, 'admin' from auth.users where email=$1", [ADMIN_MAIL]); await db.end(); }
async function adminBackend(c) {
  await c.route("**/zapfzone-admin/zz-config.js", r => r.fulfill({ contentType: "application/javascript", body: 'window.ZZ_CONFIG={supabaseUrl:"' + SHOST + '",supabaseKey:"' + ANON + '"};' }));
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS", "access-control-expose-headers": "*" };
  await c.route(SHOST + "/**", async r => {
    const req = r.request(); if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
    const u = new URL(req.url()); const target = u.pathname.startsWith("/rest/v1") ? REST + u.pathname.slice(8) + u.search : AUTH + u.pathname + u.search;
    const h = Object.assign({}, req.headers()); delete h.host;
    try { const resp = await r.fetch({ url: target, headers: h }); return r.fulfill({ response: resp, headers: Object.assign({}, resp.headers(), cors) }); } catch (e) { return r.abort(); }
  });
}
async function signIn(page) { await page.waitForSelector("#auMail", { timeout: 10000 }); await page.fill("#auMail", ADMIN_MAIL); await page.fill("#auPw", "zapf26"); await page.click("#auGo"); }
await adminBackend(ctx);
await ctx.route(/fonts\.(googleapis|gstatic)|cdn\.jsdelivr/, r => r.abort());
const errs = [];
function watch(p, tag) {
  p.on("pageerror", e => errs.push(tag + " pageerror: " + e.message));
  p.on("console", m => { const x = m.text(); if ((m.type() === "error" && !/net::|Failed to load resource/.test(x)) || /i18n missing/.test(x)) errs.push(tag + " " + m.type() + ": " + x); });
}
await ctx.addInitScript(() => {
  try { if (location.pathname.includes("/zapfzone/")) sessionStorage.setItem("zapfzone-age-confirmed", "yes"); } catch (e) {}
  if (location.pathname.includes("zapfzone-app") && !localStorage.getItem("zapfzone-app-v1")) localStorage.setItem("zapfzone-app-v1", JSON.stringify({ onboarded: true, name: "Test", lang: "de" }));
});
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (page, fn, arg, ms = 4000) => { try { await page.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (e) { return false; } };
/* brand website (Ivanex020/zapfzone): reads banner, news and social links via ZZShared.current() */
const WEB_READY = "#zz-news";
const newsTitles = () => [...document.querySelectorAll("#zz-news:not([hidden]) .news-g h3")].map(h => h.textContent);

/* ---------- 0. Baseline: website and app without shared data ---------- */
const web = await ctx.newPage(); watch(web, "website");
const app = await ctx.newPage(); watch(app, "app");
await web.goto(B + "zapfzone/"); await web.waitForSelector(WEB_READY, { state: "attached" });
await app.goto(B + "zapfzone-app/"); await app.waitForSelector("#v-home .hscroll");
const baseWeb = await web.evaluate(() => ({ shared: !!window.ZZShared, doc: !!ZZShared.current(), bar: !!document.querySelector(".zz-bar"), news: !document.querySelector("#zz-news").hidden }));
const baseApp = await app.evaluate(() => ({ n: PRODUCTS.length, home: [...document.querySelectorAll("#v-home .hscroll")].map(h => [...h.querySelectorAll("[data-pid],[data-id]")].length), ids: PRODUCTS.slice(0, 14).map(p => p.id).join(","), own: ZZ_CATALOG.products.filter(p => p.category !== "tabak").length, connected: ZZApp.connected() }));
ok("Website ohne geteilte Daten: eigene Inhalte, keine Leiste, kein „Aktuell“", baseWeb.shared && !baseWeb.doc && !baseWeb.bar && !baseWeb.news, JSON.stringify(baseWeb));
ok("App ohne geteilte Daten: unverändert (eigenes Sortiment)", !baseApp.connected && baseApp.n === baseApp.own, JSON.stringify({ n: baseApp.n }));

const webShow = await web.evaluate(() => ({ games: !document.querySelector("#beerGrid, #wheel, #staffOpen"), demo: (document.body.innerText.match(/.{0,30}(Demo|DEMO).{0,20}/) || [""])[0] }));
ok("Website: Marken-Seite ohne Spiele, Konten oder „Demo“-Hinweise", webShow.games && !webShow.demo, JSON.stringify(webShow));

/* ---------- 1. Admin: gate, seed, navigation ---------- */
const adm = await ctx.newPage(); watch(adm, "admin");
await adm.goto(B + "zapfzone-admin/");
await adm.waitForSelector("#auMail", { timeout: 10000 });
ok("Admin öffnet sofort mit Anmelden / Registrieren, ohne Demo-Zugang", await adm.evaluate(() => !!document.querySelector("input[type=password]") && !!document.querySelector('.au-tabs [data-m="up"]') && !document.querySelector("#gateGo, .sidebar") && !/demo/i.test(document.body.textContent)));
await signIn(adm); await adm.waitForSelector("#view h1");
const seeded = await adm.evaluate(() => { const d = JSON.parse(localStorage.getItem("zapfzone.shared.demo.v1")); return { products: d.products.length, orders: d.orders.length, customers: d.customers.length, schema: d.schemaVersion }; });
ok("Startdaten ohne Beispielprodukte, keine erfundenen Kunden oder Bestellungen", seeded.products === 0 && seeded.orders === 0 && seeded.customers === 0 && seeded.schema === 1, JSON.stringify(seeded));
const noDemo = await adm.evaluate(async () => { const out = []; for (const r of ["dashboard", "analytics", "orders", "customers", "zclub", "games", "settings"]) { location.hash = "#/" + r; await new Promise(x => setTimeout(x, 250)); const m = document.querySelector(".main").innerText.match(/.{0,40}(Demo|DEMO|simuliert|Simuliert).{0,20}/); if (m) out.push(r + ": " + m[0]); } return out; });
ok("Keine Demo- oder Simulationsangaben in Übersicht, Analysen, Bestellungen, Kunden, Z-Club, Spiele, Einstellungen", noDemo.length === 0, noDemo.join(","));

/* ZAPFZONE-Sortiment übernehmen (Button in Produkte, mit Bestätigung) */
async function importRange() {
  await adm.evaluate(() => { document.querySelectorAll(".drawer-wrap,.modal-wrap").forEach(d => d.remove()); location.hash = "#/products"; }); await adm.waitForSelector("#catImport");
  await adm.click("#catImport"); await adm.waitForSelector(".modal [data-a=yes]"); await adm.click(".modal [data-a=yes]"); await wait(400);
  return adm.evaluate(() => JSON.parse(localStorage.getItem("zapfzone.shared.demo.v1")).products.length);
}
const RANGE_N = await adm.evaluate(async () => { const t = await (await fetch("../zapfzone-app/catalog/zz-catalog.js")).text(); return JSON.parse(t.slice(t.indexOf("=") + 1).replace(/;\s*$/, "")).products.length; });
ok("ZAPFZONE-Sortiment übernehmen: alle Artikel im Entwurf", (await importRange()) === RANGE_N, String(RANGE_N));
const foreignUntouched = await adm.evaluate(() => JSON.parse(localStorage.getItem("zapfzone-app-v1")).name === "Test" && localStorage.getItem("zapfzone_demo_v2") === null);
ok("Fremde Schlüssel der Website/App nicht verändert", foreignUntouched);
const routes = ["dashboard", "analytics", "products", "categories", "brands", "orders", "promotions", "customers", "website", "app", "events", "notifications", "zclub", "games", "translations", "activity", "settings"];
let navOk = 0;
for (const r of routes) { await adm.evaluate(r => { location.hash = "#/" + r; }, r); await wait(250); if (await adm.evaluate(() => !!document.querySelector("#view h1"))) navOk++; }
ok("Alle 17 Admin-Bereiche öffnen", navOk === routes.length, navOk + "/" + routes.length);
ok("Website liest die geteilten Daten live", await until(web, () => !!ZZShared.current()));
ok("App verbindet sich live mit geteilten Daten", await until(app, () => ZZApp.connected()));
const appAfter = await app.evaluate(() => ({ n: PRODUCTS.length, ids: PRODUCTS.slice(0, 14).map(p => p.id).join(",") }));
ok("App-Katalog nach Verbindung gleich (gleiche Anzahl, gleiche Reihenfolge)", appAfter.n === baseApp.own && appAfter.ids === baseApp.ids, appAfter.ids);

async function openDrawer(hash) { await adm.evaluate(h => { document.querySelectorAll(".drawer-wrap").forEach(d => d.remove()); document.body.style.overflow = ""; location.hash = h; }, hash); await adm.waitForSelector(".drawer"); await wait(120); }
async function saveDrawer() { await adm.click(".drawer [data-save]"); await wait(250); return adm.evaluate(() => !document.querySelector(".drawer")); }

/* ---------- Scenario 1: create product -> both platforms ---------- */
await openDrawer("#/products/new");
await adm.fill('.drawer input[name="name.de"]', "Test Mango Spritz");
await adm.click('.drawer [data-lt="en"]'); await adm.fill('.drawer input[name="name.en"]', "Test Mango Spritz EN");
await adm.selectOption('.drawer select[name="categoryId"]', "cat_soft");
await adm.fill('.drawer input[name="price"]', "2.49");
await adm.fill('.drawer input[name="stock"]', "12");
await adm.fill('.drawer input[name="unit"]', "330 ml");
ok("S1: Produkt gespeichert", await saveDrawer());
ok("S1: neues Produkt erscheint in der App (live)", await until(app, () => PRODUCTS.some(p => p.name === "Test Mango Spritz" && p.price === 2.49)));
await app.reload(); await app.waitForSelector("#v-home .hscroll");
ok("S1: nach Neuladen weiter in der App", await app.evaluate(() => PRODUCTS.some(p => p.name === "Test Mango Spritz")));

/* ---------- Scenario 2: change price -> both ---------- */
await openDrawer("#/products/prd_monster-ultra-white-500");
await adm.fill('.drawer input[name="price"]', "2.29"); await adm.fill('.drawer input[name="salePrice"]', "");
ok("S2: Preis gespeichert", await saveDrawer());
ok("S2: neuer Preis in der App", await until(app, () => { const p = PRODUCTS.find(x => x.id === "monster-ultra-white-500"); return p && price(p) === 2.29; }));

/* ---------- Scenario 3: app-only product stays in app ---------- */
await openDrawer("#/products/prd_redbull-original-250");
await adm.click('.drawer [data-seg="visibility"] button[data-v="app"]');
ok("S3: Sichtbarkeit gespeichert", await saveDrawer());
ok("S3: Produkt bleibt in der App", await app.evaluate(() => PRODUCTS.some(p => p.id === "redbull-original-250")));

/* ---------- Scenario 4: promotion on selected platform ---------- */
await openDrawer("#/promotions/new");
await adm.fill('.drawer input[name="title.de"]', "Test Wochenend-Aktion");
await adm.fill('.drawer input[name="value"]', "15");
await adm.fill('.drawer input[name="code"]', "TESTWEB15");
await adm.click('.drawer [data-seg="visibility"] button[data-v="website"]');
ok("S4: Aktion gespeichert", await saveDrawer());
ok("S4: Aktion erscheint auf der Website unter „Aktuell“", await until(web, n => [...document.querySelectorAll("#zz-news:not([hidden]) .news-g h3")].some(h => h.textContent === n), "Test Wochenend-Aktion"));
ok("S4: Aktion nicht in der App (nur Website)", await app.evaluate(() => !("TESTWEB15" in PROMOS)));

/* ---------- Scenario 5: event -> event sections ---------- */
await openDrawer("#/events/new");
await adm.fill('.drawer input[name="title.de"]', "Test Tasting Abend");
await adm.fill('.drawer textarea[name="description.de"]', "Demo-Event aus dem Test.");
await adm.click('.drawer [data-seg="visibility"] button[data-v="both"]');
ok("S5: Event gespeichert", await saveDrawer());
ok("S5: Event erscheint auf der Website unter „Aktuell“", await until(web, n => [...document.querySelectorAll("#zz-news:not([hidden]) .news-g h3")].some(h => h.textContent === n), "Test Tasting Abend"));
await adm.evaluate(() => { location.hash = "#/website"; }); await adm.waitForSelector("#wmBan");
ok("Website-Bereich im Admin zeigt, was unter „Aktuell“ steht", await adm.evaluate(() => /Test Tasting Abend/.test(document.querySelector("#wmForm").textContent) && /Test Wochenend-Aktion/.test(document.querySelector("#wmForm").textContent)));
ok("S5: Event erscheint in der App", await until(app, () => EVENTS.some(e => L(e.id + "_t") === "Test Tasting Abend")));
await app.evaluate(() => go("events")); await wait(200);
ok("S5: Event in der App-Eventliste sichtbar", await app.evaluate(() => /Test Tasting Abend/.test(document.querySelector("#v-events").textContent)));
await app.evaluate(() => go("home"));

/* ---------- Scenario 6: banner -> preview + platform ---------- */
await adm.evaluate(() => { location.hash = "#/app"; }); await adm.waitForSelector("#amBan");
/* the seed has no example banners (real data only): create one */
await adm.click('[data-badd="app-home"]'); await adm.waitForSelector(".drawer");
await adm.fill('.drawer input[name="title.de"]', "Test Banner Neu");
const simOk = await adm.evaluate(() => /Test Banner Neu/.test(document.querySelector("#bpv").textContent));
ok("S6: Simulierte Vorschau zeigt den neuen Banner sofort", simOk);
ok("S6: Banner gespeichert", await saveDrawer());
const hasBan = "BANNER_KEYS.some(k => TX[k + '_t'] && TX[k + '_t'][0] === 'Test Banner Neu')";
ok("S6: App zeigt neuen Banner", await until(app, (c) => { if (!eval(c)) return false; go("home"); return [...document.querySelectorAll("#v-home .v2-banner h2")].some(h => h.textContent === "Test Banner Neu"); }, hasBan));
const frameOk = await until(adm, (c) => { const f = document.querySelector("#amPv iframe"); try { return f && f.contentWindow.ZZApp && f.contentWindow.ZZApp.connected() && f.contentWindow.eval(c); } catch (e) { return false; } }, hasBan, 8000);
ok("S6: Live-Vorschau (echte App im iframe) verbunden und aktualisiert", frameOk);
await adm.evaluate(() => { location.hash = "#/website"; }); await adm.waitForSelector("#wmBan");
await adm.click('[data-badd="website-top"]'); await adm.waitForSelector(".drawer");
await adm.fill('.drawer input[name="title.de"]', "Test Ankündigung");
ok("S6: Website-Banner gespeichert", await saveDrawer());
ok("S6: Website zeigt Ankündigungsleiste", await until(web, () => { const a = document.querySelector(".zz-bar"); return a && /Test Ankündigung/.test(a.textContent); }));

/* ---------- Website Manager: only what the brand site uses ---------- */
await adm.evaluate(() => { location.hash = "#/website"; }); await adm.waitForSelector('[data-save-form="website"]');
ok("Website-Bereich ohne Felder, die die Website nicht nutzt", await adm.evaluate(() => !document.querySelector('#wmForm [name^="hero."], #wmForm [name^="sections."], #wmForm [name="showPricesInKiosk"], #wmForm [name="contact.email"]') && /config\.js/.test(document.querySelector("#wmForm").textContent)));
await adm.fill('input[name="social.instagram"]', "instagram.com/kein-https");
await adm.click('[data-save-form="website"]'); await wait(200);
ok("Social-Link ohne https:// wird abgelehnt", await adm.evaluate(() => !!document.querySelector('.field.err [name="social.instagram"], .field.err')));
await adm.fill('input[name="social.instagram"]', "https://www.instagram.com/zapfzone.test/");
await adm.click('[data-save-form="website"]'); await wait(300);
await web.goto(B + "zapfzone/kontakt/"); await web.waitForSelector("[data-social]", { state: "attached" });
ok("Social-Link erscheint auf der Kontaktseite", await until(web, () => !!document.querySelector('[data-social] a[href="https://www.instagram.com/zapfzone.test/"]')));
await web.goto(B + "zapfzone/"); await web.waitForSelector(WEB_READY, { state: "attached" });

/* ---------- Notifications ---------- */
await openDrawer("#/notifications/new");
await adm.fill('.drawer input[name="title.de"]', "Test Mitteilung");
await adm.click(".drawer [data-savepub]"); await wait(300);
ok("Mitteilung im App-Postfach", await until(app, () => S.inbox.some(n => /Test Mitteilung/.test(L(n.k)))));

/* ---------- Fixed rules cannot be changed by data ---------- */
const rules = await adm.evaluate(() => { const S2 = window.ZZShared; const d = S2.load(); d.games.rules = { wheel: { spinsPerDay: 5 } }; d.zclub.stammkarte.positions = 12; const r = S2.save(d, { by: "test" }); const x = S2.load(); return [x.games.rules.wheel.spinsPerDay, x.games.rules.reaction.attemptsPerDay, x.zclub.stammkarte.positions, x.games.rules.wheel.timezone, x.games.rules.wheel.paidExtraSpins]; });
ok("Feste Regeln bleiben (1 Dreh, 3 Versuche, 10 Felder, Europe/Berlin)", rules[0] === 1 && rules[1] === 3 && rules[2] === 10 && rules[3] === "Europe/Berlin" && rules[4] === false, JSON.stringify(rules));

await adm.evaluate(() => { location.hash = "#/games"; }); await wait(250);
ok("Spiele: Regel „1 Glücksrad-Sitzung pro Tag, bis zu 3 Runden“ wie in App V1", await adm.evaluate(() => /1 Glücksrad-Sitzung pro Tag, bis zu 3 Runden/.test(document.querySelector("#view").textContent) && !/Genau 1 Dreh/.test(document.querySelector("#view").textContent)));

/* ---------- Languages ---------- */
const h1s = {};
for (const l of ["de", "en", "ua", "ru"]) { await adm.evaluate(() => { location.hash = "#/products"; }); await adm.selectOption("#langSel", l); await wait(200); h1s[l] = await adm.evaluate(() => document.querySelector("#view h1").textContent); }
ok("Admin in 4 Sprachen (DE, EN, UA, RU), ohne PL und TR", new Set(Object.values(h1s)).size >= 4 && await adm.evaluate(() => ![...document.querySelectorAll("#langSel option")].some(o => /pl|tr/.test(o.value))), JSON.stringify(h1s));
ok("App bietet nur DE, EN, UA, RU an", await app.evaluate(() => { go("profile"); return [...document.querySelectorAll("[data-lang-btn]")].every(b => ["de", "en", "ua", "ru"].includes(b.dataset.langBtn)) && !I18N_LANGS_OK("pl") && !I18N_LANGS_OK("tr"); }));
await adm.selectOption("#langSel", "de");

/* ---------- Export / invalid import / reset ---------- */
await adm.evaluate(() => { location.hash = "#/settings"; }); await adm.waitForSelector("[data-export]");
const [dl] = await Promise.all([adm.waitForEvent("download"), adm.click("[data-export]")]);
const fs = await import("fs"); const p = await dl.path(); const exp = JSON.parse(fs.readFileSync(p, "utf8"));
ok("Export liefert gültiges JSON mit Dokument", exp.doc && exp.doc.namespace === "zapfzone.shared.demo.v1" && exp.doc.products.length === RANGE_N + 1);
const before = await adm.evaluate(() => localStorage.getItem("zapfzone.shared.demo.v1"));
fs.writeFileSync("/tmp/zz-bad.json", '{"doc":{"products":"nope"}}');
await adm.setInputFiles("[data-import]", "/tmp/zz-bad.json"); await wait(300);
ok("Ungültiger Import wird abgelehnt, Daten bleiben", (await adm.evaluate(() => !document.querySelector(".modal") && localStorage.getItem("zapfzone.shared.demo.v1"))) === before);
fs.writeFileSync("/tmp/zz-good.json", JSON.stringify(exp));
await adm.setInputFiles("[data-import]", "/tmp/zz-good.json"); await adm.waitForSelector(".modal [data-a=yes]"); await adm.click(".modal [data-a=yes]"); await wait(300);
ok("Gültiger Import mit Bestätigung + Sicherung", await adm.evaluate(() => Object.keys(localStorage).some(k => k.startsWith("zapfzone.shared.demo.v1.backup."))));
await adm.click("[data-reset]"); await adm.waitForSelector(".modal [data-a=no]"); await adm.click(".modal [data-a=no]"); await wait(150);
ok("Zurücksetzen braucht Bestätigung (Abbrechen ändert nichts)", await adm.evaluate(n => JSON.parse(localStorage.getItem("zapfzone.shared.demo.v1")).products.length === n + 1, RANGE_N));
await adm.click("[data-reset]"); await adm.waitForSelector(".modal [data-a=yes]"); await adm.click(".modal [data-a=yes]"); await wait(400);
ok("Zurücksetzen auf frische Startdaten", await adm.evaluate(() => JSON.parse(localStorage.getItem("zapfzone.shared.demo.v1")).products.length === 0));
ok("App folgt dem Zurücksetzen", await until(app, () => !PRODUCTS.some(p => p.name === "Test Mango Spritz")));
ok("Sortiment nach Zurücksetzen erneut übernommen", (await importRange()) === RANGE_N);


/* ---------- Publishing: live.json for every device (local server only) ---------- */
if (/localhost|127\.0\.0\.1/.test(B)) {
  const LIVE = process.env.LIVE_FILE || "/home/user/site/zapfzone-admin/data/live.json";
  const fs2 = await import("fs");
  try { fs2.unlinkSync(LIVE); } catch (e) {}
  await adm.evaluate(() => { location.hash = "#/dashboard"; }); await wait(200);
  await adm.evaluate(() => window.ZZ.checkLive()); await wait(200);
  ok("Ohne live.json: Hinweis „noch nichts veröffentlicht“", /Noch nichts veröffentlicht/.test(await adm.textContent("#pubStrip")));
  /* change something customers should see */
  await adm.evaluate(() => ZZShared.update(d => { d.products.find(p => p.id === "prd_monster-ultra-white-500").name.de = "Energy Kiosk Live"; d.zclub.levels[1].name = "STAMMGAST"; d.games.wheel.segments[1].value = 15; d.games.wheel.redeemable = true; }));
  await wait(300);
  await adm.click("#pubStrip [data-publish]"); await adm.waitForSelector(".drawer [data-pubdl]");
  const [pdl] = await Promise.all([adm.waitForEvent("download"), adm.click(".drawer [data-pubdl]")]);
  const pjson = JSON.parse(fs2.readFileSync(await pdl.path(), "utf8"));
  const draftRev = await adm.evaluate(() => ZZShared.load().revision);
  ok("Datei heißt live.json, ohne Bestellungen und Kundendaten, gleiche Revision wie Entwurf", pdl.suggestedFilename() === "live.json" && pjson.doc.orders.length === 0 && pjson.doc.customers.length === 0 && !!pjson.publishedAt && pjson.doc.revision === draftRev, pdl.suggestedFilename() + " rev " + pjson.doc.revision + "/" + draftRev);
  ok("GitHub-Upload-Link zeigt auf den data-Ordner", await adm.evaluate(() => /github\.com\/Ivanex020\/zapfzone-admin\/upload\/main\/data/.test(document.querySelector(".drawer [data-pubgh]").href)));
  fs2.mkdirSync(LIVE.replace(/\/[^/]+$/, ""), { recursive: true }); fs2.writeFileSync(LIVE, JSON.stringify(pjson));
  await adm.evaluate(() => window.ZZ.checkLive()); await wait(300);
  ok("Nach dem Hochladen: „Alles veröffentlicht“", /Alles veröffentlicht/.test(await adm.textContent("#pubStrip")), await adm.textContent("#pubStrip"));
  await adm.keyboard.press("Escape"); await wait(150);
  /* a new customer device: no draft at all */
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: "reduce", locale: "de-DE" }); await deviceMode(ctx2); await adminBackend(ctx2);
  await ctx2.route(/fonts\.(googleapis|gstatic)|cdn\.jsdelivr/, r => r.abort());
  await ctx2.addInitScript(() => { try { sessionStorage.setItem("zapfzone-age-confirmed", "yes"); } catch (e) {} if (location.pathname.includes("zapfzone-app") && !localStorage.getItem("zapfzone-app-v1")) localStorage.setItem("zapfzone-app-v1", JSON.stringify({ onboarded: true, name: "Kunde", lang: "de" })); });
  const capp = await ctx2.newPage(); watch(capp, "customer-app");
  await capp.goto(B + "zapfzone-app/"); await capp.waitForSelector("#v-home .hscroll");
  ok("Neues Kundengerät: App lädt veröffentlichte Daten (Produkt, Z-Club-Stufe)", await until(capp, () => ZZApp.connected() && PRODUCTS.some(p => p.name === "Energy Kiosk Live") && LEVELS[1].name === "STAMMGAST", null, 6000), await capp.evaluate(() => JSON.stringify({ c: ZZApp.connected(), l: LEVELS.map(l => l.name).join(","), w: WSEG.map(s => s.k + (s.v || "")).join(",") })));
  const cweb = await ctx2.newPage(); watch(cweb, "customer-web");
  await cweb.goto(B + "zapfzone/"); await cweb.waitForSelector(WEB_READY, { state: "attached" });
  ok("Neues Kundengerät: Website lädt veröffentlichte Daten", await until(cweb, () => ZZShared.currentSource() === "live" && !!ZZShared.current(), null, 6000));
  /* the admin on a new device starts from the publication */
  const cadm = await ctx2.newPage(); watch(cadm, "admin-2");
  await cadm.goto(B + "zapfzone-admin/"); await signIn(cadm); await cadm.waitForSelector("#pubStrip [data-publish]");
  ok("Admin auf neuem Gerät übernimmt die veröffentlichte Version als Entwurf", await until(cadm, () => ZZShared.load() && ZZShared.load().products.some(p => p.name.de === "Energy Kiosk Live") && /Alles veröffentlicht/.test(document.querySelector("#pubStrip").textContent), null, 6000));
  /* a stale draft never hides a newer publication */
  const stale = await capp.evaluate(() => { const d = ZZShared.readLive(); d.updatedAt = "2020-01-01T00:00:00.000Z"; d.products[0].name.de = "ALT"; localStorage.setItem(ZZShared.KEYS.doc, JSON.stringify(d)); return [ZZShared.currentSource(), ZZShared.current().products.some(p => p.name.de === "ALT")]; });
  ok("Älterer Entwurf auf einem Gerät verdeckt die neuere Veröffentlichung nicht", stale[0] === "live" && stale[1] === false, JSON.stringify(stale));
  /* publication removed: devices fall back to their own content */
  fs2.unlinkSync(LIVE);
  await capp.evaluate(() => localStorage.removeItem(ZZShared.KEYS.doc));
  await capp.evaluate(() => ZZShared.fetchLive());
  ok("live.json entfernt: App kehrt zu eigenen Inhalten zurück", await until(capp, () => !ZZApp.connected() && PRODUCTS.length === ZZ_CATALOG.products.filter(p => p.category !== "tabak").length, null, 6000));
  await ctx2.close();
  await adm.evaluate(() => localStorage.removeItem("zapfzone.shared.live.v1"));
}

/* ---------- Invalid shared data: platforms fall back, admin offers recovery ---------- */
await adm.evaluate(() => localStorage.setItem("zapfzone.shared.demo.v1", "{kaputt"));
await web.reload(); await web.waitForSelector(WEB_READY, { state: "attached" });
await app.reload(); await app.waitForSelector("#v-home .hscroll");
ok("Ungültige Daten: Website nutzt eigene Inhalte", await web.evaluate(() => !ZZShared.current() && !document.querySelector(".zz-bar") && document.querySelector("#zz-news").hidden));
ok("Ungültige Daten: App nutzt eigene Inhalte", await app.evaluate(() => !ZZApp.connected() && PRODUCTS.length === ZZ_CATALOG.products.filter(p => p.category !== "tabak").length));
await adm.reload(); await wait(500);
ok("Ungültige Daten: Admin zeigt Wiederherstellung statt still zu überschreiben", await adm.evaluate(() => localStorage.getItem("zapfzone.shared.demo.v1") === "{kaputt" && /JSON|ungültig|invalid/i.test(document.body.textContent)));
await adm.evaluate(() => { localStorage.removeItem("zapfzone.shared.demo.v1"); }); await adm.reload(); await adm.waitForSelector("#view h1, #auMail");

/* ---------- Viewports: no horizontal overflow ---------- */
const vps = [320, 390, 768, 1024, 1280, 1440]; const over = [];
for (const w of vps) {
  await adm.setViewportSize({ width: w, height: 860 });
  for (const r of ["dashboard", "products", "orders", "website", "app", "events", "zclub", "games", "translations", "settings"]) {
    await adm.evaluate(r => { location.hash = "#/" + r; }, r); await wait(180);
    const o = await adm.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (o > 1) over.push(w + ":" + r + ":" + o);
  }
}
ok("Admin ohne horizontales Scrollen bei 320–1440 px", over.length === 0, over.join(" "));
for (const w of [320, 390]) { await web.setViewportSize({ width: w, height: 800 }); await app.setViewportSize({ width: w, height: 800 }); }
ok("Website mobil ohne horizontales Scrollen (320 px)", await web.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1));

ok("Keine JavaScript-Fehler in Admin, Website und App", errs.length === 0, errs.slice(0, 6).join(" | "));
console.log("\n" + (results.length - failures) + "/" + results.length + " Tests bestanden");
fs.writeFileSync(process.env.OUT || "/tmp/zz-test-results.json", JSON.stringify({ at: new Date().toISOString(), passed: results.length - failures, total: results.length, results, errors: errs }, null, 2));
await browser.close();
process.exit(failures ? 1 : 0);
