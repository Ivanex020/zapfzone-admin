// End-to-end test of the Control Center "Server" section: real supabase-js in the admin
// against local PostgreSQL (all app migrations, RLS) + PostgREST + auth mock. No real project.
const { chromium } = require('playwright'), { Client } = require('pg');
const ADMIN = process.env.ADMIN_URL || 'http://127.0.0.1:8765/zapfzone-admin/', HOST = 'https://zztest.supabase.co';
const AUTH = 'http://127.0.0.1:9999/auth/v1', REST = 'http://127.0.0.1:3000';
const results = []; let failed = 0;
function ok(c, m) { results.push((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; }
const db = new Client({ connectionString: 'postgres://postgres:pgpw@127.0.0.1:5432/zz_e2e' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const post = (u, b, h) => fetch(u, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, h || {}), body: JSON.stringify(b || {}) }).then(r => r.json());
const run = Date.now().toString(36);
async function user(email, first) {
  await post(AUTH + '/signup', { email, password: 'zapf26', data: { first_name: first, language: 'de', terms_accepted: true, terms_version: '2026-12' } });
  await post(AUTH + '/test/confirm', { email });
  const s = await post(AUTH + '/token?grant_type=password', { email, password: 'zapf26' });
  const z = (await db.query('select z.member_no, u.id from auth.users u join zclub_accounts z on z.user_id=u.id where email=$1', [email])).rows[0];
  return { email, token: s.access_token, id: z.id, member: z.member_no };
}
async function ctx(browser, key, errs) {
  const c = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: 'de-DE' });
  await c.addInitScript(() => { try { sessionStorage.setItem('zapfzone.shared.demo.v1.admin.session', '1'); localStorage.setItem('zapfzone.shared.demo.v1.admin.lang', 'de'); } catch (e) {} });
  await c.route('**/zz-config.js', r => r.fulfill({ contentType: 'application/javascript', body: 'window.ZZ_CONFIG={supabaseUrl:"' + HOST + '",supabaseKey:"' + key + '"};' }));
  await c.route('**/data/live.json*', r => r.fulfill({ status: 404, body: '' }));
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-expose-headers': '*' };
  await c.route(HOST + '/**', async r => {
    const req = r.request(); if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    const u = new URL(req.url());
    const target = u.pathname.startsWith('/rest/v1') ? REST + u.pathname.slice(8) + u.search : 'http://127.0.0.1:9999' + u.pathname + u.search;
    const h = Object.assign({}, req.headers()); delete h.host;
    try { const resp = await r.fetch({ url: target, headers: h }); return r.fulfill({ response: resp, headers: Object.assign({}, resp.headers(), cors) }); } catch (e) { return r.abort(); }
  });
  const p = await c.newPage();
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/live\.json|404|status of 40[0-9]/.test(m.text())) errs.push('console: ' + m.text()); });
  return p;
}
async function login(p, email) {
  await p.goto(ADMIN + '#/server'); await p.waitForSelector('#svMail', { timeout: 10000 });
  await p.fill('#svMail', email); await p.fill('#svPw', 'zapf26'); await p.click('#svGo');
}
(async () => {
  await db.connect();
  const key = (await post(AUTH + '/test/anon')).key, errs = [];
  const cust = await user('kunde-' + run + '@example.test', 'Mia');
  const boss = await user('chef-' + run + '@example.test', 'Ivan');
  await db.query("insert into admin_users(user_id, role) values ($1,'admin')", [boss.id]);
  ok((await db.query("select count(*)::int n from coupons")).rows[0].n === 0, 'database starts without test coupons');
  await db.query("insert into coupons(code, percent_off, is_test) values ('ZONE10', 10, true)");
  // a demo order by the customer (through the real RPC, with the customer's token)
  const ord = await fetch(REST + '/rpc/create_demo_order', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cust.token, apikey: key },
    body: JSON.stringify({ p_fulfillment: 'pickup', p_slot: 'heute 18:00', p_contact: { name: 'Mia', phone: '+49 151 000000' }, p_address: null, p_items: [{ product_id: 'e1', qty: 2 }], p_coupon: null }) }).then(r => r.json());
  ok(ord && ord.order_no, 'customer demo order created via RPC (' + (ord && ord.order_no) + ')');

  const browser = await chromium.launch();
  const p = await ctx(browser, key, errs);
  // 0. nav + login form
  await p.goto(ADMIN + '#/dashboard'); await p.waitForSelector('.sb-link[data-route="server"]', { timeout: 10000 });
  ok(true, 'sidebar has the "Kunden & Kasse" entry');
  await login(p, cust.email);
  await p.waitForSelector('#svBody .notice.warn', { timeout: 8000 });
  ok(/keine Admin/.test(await p.textContent('#svBody')), 'customer account gets "no rights" notice, no data');
  ok(await p.evaluate(() => ZZServer.role === 'none'), 'role check comes from the database (none)');
  await p.click('#svOut'); await p.waitForSelector('#svMail');
  await p.fill('#svMail', boss.email); await p.fill('#svPw', 'falsch1'); await p.click('#svGo');
  await p.waitForSelector('#svLoginErr:not([hidden])'); ok(/falsch/.test(await p.textContent('#svLoginErr')), 'wrong password shows error');
  await p.fill('#svPw', 'zapf26'); await p.click('#svGo');
  await p.waitForSelector('[data-svtab="kasse"]', { timeout: 8000 });
  ok((await p.$$('[data-svtab]')).length === 7, 'admin sees 7 tabs');
  await p.waitForSelector('.sv-kpis .k-val');
  const kpi = await p.$$eval('.sv-kpis .k-val', a => a.map(x => x.textContent));
  ok(kpi[0] === '2' && kpi[1] === '1', 'overview counts customers (2) and demo orders (1): ' + kpi.join('/'));
  // session survives reload
  await p.reload(); await p.waitForSelector('[data-svtab="kasse"]', { timeout: 8000 }); ok(true, 'admin session survives a reload');

  // 1. Kasse: scan QR text "ZZ|member|name"
  await p.click('[data-svtab="kasse"]'); await p.waitForSelector('#kMember');
  await p.fill('#kMember', 'zz-12'); await p.press('#kMember', 'Enter'); await p.waitForTimeout(200);
  ok(/Format/.test(await p.textContent('#kAcc')), 'invalid member number rejected');
  await p.fill('#kMember', 'ZZ-000000'); await p.press('#kMember', 'Enter'); await p.waitForTimeout(800);
  ok(/nicht gefunden/.test(await p.textContent('#kAcc')), 'unknown member number reported');
  await p.fill('#kMember', 'ZZ|' + cust.member + '|Mia'); await p.press('#kMember', 'Enter');
  await p.waitForSelector('#kAmt', { timeout: 6000 });
  ok(/Mia/.test(await p.textContent('#kAcc')) && (await p.inputValue('#kMember')) === cust.member, 'QR payload resolves to the member card');
  ok(!(await p.$('#kRate')) && !(await p.$('#kPts')), 'no editable rate / free points field at the till');
  await p.fill('#kAmt', '12.80');
  ok(await p.isDisabled('#kGo'), 'booking needs a receipt number');
  await p.fill('#kRef', 'bon-7');
  ok(!(await p.isDisabled('#kGo')) && /128 Z-Points buchen/.test(await p.textContent('#kGo')), 'server rate 10 per € (12.80 € → 128)');
  ok(await p.isChecked('input[name="stamp"]'), 'stamp switch on by default');
  await p.click('#kGo'); await p.waitForFunction(() => document.querySelector('#accPts') && document.querySelector('#accPts').textContent === '128', null, { timeout: 6000 });
  let z = (await db.query('select points, lifetime_points from zclub_accounts where user_id=$1', [cust.id])).rows[0];
  let tx = (await db.query('select delta, source, ref, created_by, amount_cents from zclub_transactions where user_id=$1 order by created_at', [cust.id])).rows;
  ok(z.points === 128 && z.lifetime_points === 128, 'server balance 128 after booking');
  ok(tx.length === 1 && tx[0].source === 'purchase' && tx[0].ref === 'BON-7' && tx[0].created_by === boss.id && tx[0].amount_cents === 1280, 'transaction logged with source, receipt, amount and admin id');
  ok((await db.query('select count(*)::int n from zclub_stamps where user_id=$1', [cust.id])).rows[0].n === 1 && /1 von 10/.test(await p.textContent('#kAcc')), 'one stamp booked with the purchase and shown');
  // same receipt again → no second booking
  await p.fill('#kAmt', '12.80'); await p.fill('#kRef', 'BON-7'); await p.click('#kGo');
  await p.waitForSelector('#kMsg .notice', { timeout: 6000 });
  z = (await db.query('select points from zclub_accounts where user_id=$1', [cust.id])).rows[0];
  ok(z.points === 128 && /schon/.test(await p.textContent('#kMsg')), 'duplicate receipt refused, balance unchanged');
  // 9 more stamps → full card → redeem
  for (let i = 0; i < 9; i++) await db.query("insert into zclub_stamps(user_id, source, ref) values ($1,'purchase',$2)", [cust.id, 'T-' + run + '-' + i]);
  await p.press('#kMember', 'Enter'); await p.waitForSelector('#kRedeem', { timeout: 6000 });
  p.once('dialog', d => d.accept()); await p.click('#kRedeem'); await p.waitForTimeout(900);
  ok((await db.query('select card_no from zclub_stamp_redemptions where user_id=$1', [cust.id])).rows.map(r => r.card_no).join() === '1' && !(await p.$('#kRedeem')), 'full card redeemed once');

  // 2. Customers: list, drawer, correction, coupon, personal message
  await p.click('[data-svtab="customers"]'); await p.waitForSelector('#cuT tbody tr');
  ok((await p.$$('#cuT tbody tr')).length === 2, 'customer list shows 2 accounts');
  ok(!(await p.textContent('#cuT')).includes('@example.test'), 'no e-mail addresses on the page');
  await p.fill('#cuT .rt-search', 'Mia'); await p.click('#cuT tbody tr'); await p.waitForSelector('#cuDelta', { timeout: 6000 });
  ok(!(await p.$$eval('#cuSrc option', o => o.map(x => x.value))).includes('purchase'), 'drawer offers no "purchase" (only the till books purchases)');
  await p.fill('#cuDelta', '-200'); await p.selectOption('#cuSrc', 'correction'); await p.fill('#cuReason', 'Test zu viel');
  await p.click('#cuAdj button[type=submit]'); await p.waitForTimeout(900);
  z = (await db.query('select points from zclub_accounts where user_id=$1', [cust.id])).rows[0];
  ok(z.points === 128, 'negative balance refused by server (still 128)');
  await p.fill('#cuDelta', '-2'); await p.click('#cuAdj button[type=submit]'); await p.waitForTimeout(900);
  z = (await db.query('select points, lifetime_points from zclub_accounts where user_id=$1', [cust.id])).rows[0];
  ok(z.points === 126 && z.lifetime_points === 128, 'correction −2 booked (126 points, lifetime stays 128)');
  await p.waitForSelector('#cuGrant');
  await p.selectOption('#cuCp', 'ZONE10'); await p.click('#cuGrant'); await p.waitForTimeout(700);
  ok((await db.query("select 1 from user_coupons where user_id=$1 and code='ZONE10'", [cust.id])).rowCount === 1, 'coupon ZONE10 given to the customer');
  await p.fill('#cuMt', 'Danke für deinen Besuch'); await p.fill('#cuMb', 'Bis bald!'); await p.click('#cuMsg button[type=submit]'); await p.waitForTimeout(700);
  ok((await db.query("select 1 from notifications where user_id=$1 and title->>'de'='Danke für deinen Besuch'", [cust.id])).rowCount === 1, 'personal notification stored for this customer only');
  await p.click('.drawer [data-save]'); await p.waitForTimeout(500);

  // 3. Orders
  await p.click('[data-svtab="orders"]'); await p.waitForSelector('#orT tbody tr');
  ok(/DEMO/.test(await p.textContent('#orT')) && (await p.textContent('#orT')).includes(ord.order_no), 'demo order listed with DEMO tag');
  await p.selectOption('.sv-ost', 'demo_ready'); await p.waitForTimeout(900);
  ok((await db.query('select status from orders where order_no=$1', [ord.order_no])).rows[0].status === 'demo_ready', 'status change saved on server');
  ok(!(await p.$('.drawer')), 'changing status does not open the order drawer');
  await p.click('#orT tbody tr td:first-child'); await p.waitForSelector('.drawer');
  ok(/heute 18:00/.test(await p.textContent('.drawer')) && /Energy/.test(await p.textContent('.drawer')), 'order drawer shows slot and items');
  await p.click('.drawer [data-save]'); await p.waitForTimeout(400);

  // 4. Notifications to all
  await p.click('[data-svtab="notifications"]'); await p.waitForSelector('#nfF');
  await p.click('#nfGo'); await p.waitForTimeout(200);
  ok((await db.query('select count(*)::int n from notifications where user_id is null')).rows[0].n === 0, 'notification without German title not sent');
  await p.fill('#nfT_de', 'Neue Sorte da'); await p.fill('#nfT_ru', 'Новый вкус'); await p.fill('#nfB_de', 'Probier sie im Kiosk'); await p.fill('#nfDays', '7');
  await p.click('#nfGo'); await p.waitForTimeout(1000);
  let n = (await db.query("select id, title, expires_at from notifications where user_id is null")).rows;
  ok(n.length === 1 && n[0].title.ru === 'Новый вкус' && n[0].expires_at, 'notification for all saved with RU text and expiry');
  // customer can read it through RLS
  const seen = await fetch(REST + '/notifications?select=id', { headers: { authorization: 'Bearer ' + cust.token, apikey: key } }).then(r => r.json());
  const st = (await fetch(REST + '/notifications?select=title,user_id', { headers: { authorization: 'Bearer ' + cust.token, apikey: key } }).then(r => r.json())).map(x => x.title.de); ok(st.includes('Neue Sorte da') && st.includes('Danke für deinen Besuch'), 'customer sees broadcast + personal message (' + st.length + ')');
  await p.waitForSelector('[data-ndel]');
  await p.click('[data-ndel="' + n[0].id + '"]'); await p.click('[data-a="yes"]'); await p.waitForTimeout(900);
  ok((await db.query('select 1 from notifications where id=$1', [n[0].id])).rowCount === 0, 'notification deleted');

  // 5. Coupons
  await p.click('[data-svtab="coupons"]'); await p.waitForSelector('#cpF');
  await p.fill('#cpCode', 'x'); await p.click('#cpF button[type=submit]'); await p.waitForTimeout(200);
  await p.fill('#cpCode', 'sommer20'); await p.fill('#cpPct', '20'); await p.fill('#cpDesc', 'Sommer'); await p.click('#cpF button[type=submit]'); await p.waitForTimeout(900);
  let cp = (await db.query("select * from coupons where code='SOMMER20'")).rows[0];
  ok(cp && cp.percent_off === 20 && cp.active && !cp.is_test, 'own coupon SOMMER20 created (upper-cased, active, real)');
  const chk = await fetch(REST + '/rpc/check_coupon', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cust.token, apikey: key }, body: JSON.stringify({ p_code: 'sommer20' }) }).then(r => r.json());
  ok(chk && chk.percent_off === 20, 'customer app accepts the new code (check_coupon)');
  ok((await db.query("select 1 from coupons where code='X'")).rowCount === 0, 'invalid code refused');
  await p.click('[data-cpact="SOMMER20"]', { force: true }); await p.waitForTimeout(800);
  ok((await db.query("select active from coupons where code='SOMMER20'")).rows[0].active === false, 'coupon switched off');
  await p.click('[data-cpdel="SOMMER20"]'); await p.click('[data-a="yes"]'); await p.waitForTimeout(800);
  ok((await db.query("select 1 from coupons where code='SOMMER20'")).rowCount === 0, 'coupon deleted');

  // 6. Catalog transfer (admin starts with an empty, real-only catalog)
  const before = (await db.query('select count(*)::int n from products')).rows[0].n;
  await p.click('[data-svtab="catalog"]'); await p.waitForSelector('#catCmp');
  ok(await p.evaluate(() => ZZ.store.doc.products.length === 0), 'admin catalog starts empty (no test products)');
  await p.click('#catCmp'); await p.waitForSelector('#catRes .sv-kv', { timeout: 8000 });
  ok(/Nur auf dem Server/.test(await p.textContent('#catRes')), 'compare lists server-only products');
  // admin enters one real product
  await p.evaluate(() => ZZ.store.commit(d => { d.products.push({ id: 'prd_cola1', sku: 'C1', legacyIds: { app: 'cola1' }, name: { de: 'Cola 0,5 l' }, description: {}, categoryId: 'cat_soft', price: 250, salePrice: 199, unit: '0,5 l', stock: 12, status: 'active', publication: 'published', visibility: 'both', availability: 'in_stock', alcohol: false, tags: [], image: null, updatedBy: 'Admin' }); }, 'product.create'));
  await p.click('#catCmp'); await p.waitForSelector('#catGo', { timeout: 8000 });
  await p.click('#catGo'); await p.waitForFunction(() => /Alles ist schon/.test(document.querySelector('#catRes').textContent), null, { timeout: 15000 }).catch(() => {});
  ok(/Alles ist schon/.test(await p.textContent('#catRes')), 'second compare: everything on the server');
  const c1 = (await db.query("select price_cents, old_price_cents, is_test, category_id, active from products where id='cola1'")).rows[0];
  ok(c1 && c1.price_cents === 199 && c1.old_price_cents === 250 && c1.is_test === true && c1.category_id === 'soft' && c1.active, 'new product on server with sale price and category');
  const after = (await db.query('select count(*)::int n from products')).rows[0].n;
  ok(after === before + 1, 'nothing deleted (' + before + ' → ' + after + ')');

  // 7. Staff role: till only
  await db.query("update admin_users set role='staff' where user_id=$1", [boss.id]);
  await p.goto(ADMIN + '#/server/coupons'); await p.reload(); await p.waitForSelector('[data-svtab]', { timeout: 8000 });
  const tabs = await p.$$eval('[data-svtab]', a => a.map(x => x.dataset.svtab));
  ok(tabs.join() === 'overview,kasse,customers,orders', 'staff sees only overview/till/customers/orders (' + tabs.join() + ')');
  const staffIns = await p.evaluate(() => ZZServer.client.from('coupons').insert({ code: 'HACK50', percent_off: 50 }).then(r => r.error ? r.error.code : 'inserted'));
  ok(staffIns !== 'inserted', 'staff cannot create coupons even via API (' + staffIns + ')');
  const staffCorr = await p.evaluate(m => ZZServer.client.rpc('admin_adjust_points', { p_member_no: m, p_delta: 500, p_reason: 'x', p_source: 'admin', p_ref: null }).then(r => r.error ? 'refused' : 'ok'), cust.member);
  ok(staffCorr === 'refused', 'staff cannot book source "admin" (server refuses)');
  const staffFree = await p.evaluate(m => ZZServer.client.rpc('admin_adjust_points', { p_member_no: m, p_delta: 5000, p_reason: 'x', p_source: 'purchase', p_ref: 'FREE-1' }).then(r => r.error ? 'refused' : 'ok'), cust.member);
  ok(staffFree === 'refused', 'staff cannot book a free-amount purchase without the till function');
  const staffBook = await p.evaluate(m => ZZServer.client.rpc('staff_book_purchase', { p_member_no: m, p_amount_cents: 500, p_receipt: 'STAFF-1', p_stamp: false }).then(r => r.error ? 'refused' : r.data.booked_points), cust.member);
  ok(staffBook === 50, 'staff books a purchase via the till function (5 € → 50)');
  await p.goto(ADMIN + '#/server/customers'); await p.waitForSelector('#cuT tbody tr'); await p.fill('#cuT .rt-search', 'Mia'); await p.click('#cuT tbody tr'); await p.waitForSelector('.drawer .notice.info', { timeout: 6000 });
  ok(!(await p.$('#cuDelta')), 'staff sees no correction form in the customer drawer');
  await p.click('.drawer [data-save]'); await p.waitForTimeout(400);
  await db.query("update admin_users set role='admin' where user_id=$1", [boss.id]);

  // 8. customer token cannot call admin things
  const custAdj = await fetch(REST + '/rpc/admin_adjust_points', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cust.token, apikey: key }, body: JSON.stringify({ p_member_no: cust.member, p_delta: 1000, p_reason: 'x', p_source: 'purchase' }) });
  ok(custAdj.status >= 400, 'customer cannot book own points (' + custAdj.status + ')');
  const custProf = await fetch(REST + '/profiles?select=id', { headers: { authorization: 'Bearer ' + cust.token, apikey: key } }).then(r => r.json());
  ok(custProf.length === 1, 'customer sees only own profile');

  // 9. other languages render
  for (const l of ['en', 'ua', 'ru']) {
    await p.evaluate(l => { ZZI18N.setLang(l); }, l); await p.goto(ADMIN + '#/server/kasse'); await p.reload(); await p.waitForSelector('#kMember', { timeout: 8000 });
    const miss = await p.evaluate(() => document.querySelector('#view').textContent.match(/\bsv_[a-z_]+/g));
    ok(!miss, 'no missing text keys in ' + l);
  }
  await p.evaluate(() => ZZI18N.setLang('de'));
  ok(errs.length === 0, 'no JS errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); await db.end();
  console.log(results.join('\n')); console.log((results.length - failed) + '/' + results.length + ' passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); console.log(results.join('\n')); process.exit(1); });
