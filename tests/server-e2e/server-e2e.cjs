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
  await c.addInitScript(() => { try { localStorage.setItem('zapfzone.shared.demo.v1.admin.lang', 'de'); } catch (e) {} });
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
async function login(p, email, pw) {
  await p.goto(ADMIN + '#/server'); await p.waitForSelector('#auMail', { timeout: 10000 });
  await p.fill('#auMail', email); await p.fill('#auPw', pw || 'zapf26'); await p.click('#auGo');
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
  // 0. no demo entry: the Control Center opens with sign-in / register
  await p.goto(ADMIN + '#/dashboard'); await p.waitForSelector('#auMail', { timeout: 10000 });
  ok(!(await p.$('#gateGo')) && !(await p.$('.sidebar')), 'no demo gate and no data before sign-in');
  ok(!/demo/i.test(await p.textContent('#app')), 'sign-in screen has no "Demo" wording');
  await login(p, cust.email);
  await p.waitForSelector('#auRe', { timeout: 8000 });
  ok(/wartet auf Freischaltung/.test(await p.textContent('#app')) && !(await p.$('.sidebar')), 'customer account waits for activation, sees no data');
  ok(await p.evaluate(() => ZZServer.role === 'none'), 'role check comes from the database (none)');
  await p.click('#auOut'); await p.waitForSelector('#auMail');
  await p.fill('#auMail', boss.email); await p.fill('#auPw', 'falsch1'); await p.click('#auGo');
  await p.waitForSelector('#auErr:not([hidden])'); ok(/falsch/.test(await p.textContent('#auErr')), 'wrong password shows error');
  await p.fill('#auPw', 'zapf26'); await p.click('#auGo');
  await p.waitForSelector('.sb-link[data-route="server"]', { timeout: 8000 });
  ok(true, 'admin signs in; sidebar has the "Kunden & Kasse" entry');
  ok(!!(await p.$('.sb-link[data-route="pos"]')) && !!(await p.$('.sb-link[data-route="team"]')), 'admin sees "Verkauf" and "Team"');
  await p.goto(ADMIN + '#/server'); await p.waitForSelector('[data-svtab="kasse"]', { timeout: 8000 });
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
  await p.waitForTimeout(700);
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
  ok(/TEST/.test(await p.textContent('#orT')) && (await p.textContent('#orT')).includes(ord.order_no), 'app test order listed with TEST tag');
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
  await p.reload(); await p.waitForSelector('.sb-link[data-route="team"]', { timeout: 8000 });

  // 8. customer token cannot call admin things
  const custAdj = await fetch(REST + '/rpc/admin_adjust_points', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cust.token, apikey: key }, body: JSON.stringify({ p_member_no: cust.member, p_delta: 1000, p_reason: 'x', p_source: 'purchase' }) });
  ok(custAdj.status >= 400, 'customer cannot book own points (' + custAdj.status + ')');
  const custProf = await fetch(REST + '/profiles?select=id', { headers: { authorization: 'Bearer ' + cust.token, apikey: key } }).then(r => r.json());
  ok(custProf.length === 1, 'customer sees only own profile');

  // 10. Team: a seller registers in the Control Center, the owner activates "Verkäufer 1"
  const sp = await ctx(browser, key, errs), sMail = 'verkauf-' + run + '@example.test';
  await sp.goto(ADMIN); await sp.waitForSelector('#auMail', { timeout: 10000 });
  await sp.click('.au-tabs [data-m="up"]'); await sp.waitForSelector('#auFirst');
  await sp.fill('#auFirst', 'Lena'); await sp.fill('#auMail', sMail); await sp.fill('#auPw', 'zapf26'); await sp.fill('#auPw2', 'zapf27'); await sp.click('#auGo');
  await sp.waitForSelector('#auErr:not([hidden])'); ok(/nicht gleich/.test(await sp.textContent('#auErr')), 'registration: different passwords refused (' + await sp.textContent('#auErr') + ')');
  await sp.fill('#auPw2', 'zapf26'); await sp.click('#auGo');
  await sp.waitForFunction(() => /bestätige deine E-Mail/.test(document.body.textContent), null, { timeout: 8000 }).catch(async e => { console.log('DBG', await sp.textContent('#app'), errs, require('fs').readFileSync('/tmp/mockauth.log','utf8').slice(-500)); throw e; });
  ok(true, 'registration with e-mail confirmation asks to confirm the e-mail');
  await post(AUTH + '/test/confirm', { email: sMail });
  const sMeta = (await db.query("select raw_user_meta_data m, id from auth.users where email=$1", [sMail])).rows[0];
  ok(sMeta && sMeta.m.staff_request === true && sMeta.m.first_name === 'Lena', 'registration marks the account as staff request with first name');
  await sp.fill('#auMail', sMail); await sp.fill('#auPw', 'zapf26'); await sp.click('#auGo');
  await sp.waitForSelector('#auRe', { timeout: 8000 }); ok(true, 'new seller waits for activation');
  const selfStaff = await sp.evaluate(() => ZZServer.client.rpc('admin_set_team_member', { p_user: ZZServer.user.id, p_role: 'staff', p_seller_no: 1 }).then(r => r.error ? 'refused' : 'ok'));
  ok(selfStaff === 'refused', 'an account without rights cannot make itself a seller');
  await p.goto(ADMIN + '#/team'); await p.waitForSelector('#tmBody .tm-row', { timeout: 8000 });
  const reqRow = '[data-u="' + sMeta.id + '"]';
  ok(!!(await p.$(reqRow + ' [data-save]')), 'owner sees the request in "Team"');
  await p.selectOption(reqRow + ' .tm-no', '1'); await p.click(reqRow + ' [data-save]'); await p.waitForTimeout(900);
  let au = (await db.query('select role, seller_no from admin_users where user_id=$1', [sMeta.id])).rows[0];
  ok(au && au.role === 'staff' && au.seller_no === 1, 'owner activates the seller as "Verkäufer 1"');
  const selfOwn = await p.evaluate(() => ZZServer.client.rpc('admin_set_team_member', { p_user: ZZServer.user.id, p_role: 'staff' }).then(r => r.error ? 'refused' : 'ok'));
  ok(selfOwn === 'refused', 'owner cannot change their own role (no lock-out)');
  await sp.click('#auRe'); await sp.waitForSelector('.sb-link[data-route="pos"]', { timeout: 8000 });
  const sLinks = await sp.$$eval('.sb-link', a => a.map(x => x.dataset.route));
  ok(sLinks.join() === 'pos,server', 'seller sees only "Verkauf" and "Kunden & Kasse" (' + sLinks.join() + ')');
  ok(/Verkäufer 1/.test(await sp.textContent('.tb-profile')), 'top bar shows "Verkäufer 1"');
  await sp.goto(ADMIN + '#/settings'); await sp.waitForTimeout(400);
  ok(/#\/pos/.test(sp.url()), 'seller is sent back from settings to the sales window');
  const sTeam = await sp.evaluate(() => ZZServer.client.rpc('admin_team_list').then(r => r.error ? 'refused' : 'ok'));
  ok(sTeam === 'refused', 'seller cannot read the team list');

  // 11. Sales window
  await db.query("update products set is_test=false, price_cents=199 where id='cola1'");
  await sp.goto(ADMIN + '#/pos'); await sp.reload(); await sp.waitForSelector('.pos-tile', { timeout: 8000 });
  await sp.fill('#posQ', 'Cola'); await sp.waitForSelector('[data-pid="cola1"]');
  await sp.click('[data-pid="cola1"]'); await sp.click('[data-pid="cola1"]');
  ok((await sp.textContent('#pcSum')).includes('3,98'), 'two taps: total 3,98 € from the server price');
  await sp.fill('#posQ', ''); const testTile = await sp.$('.pos-tile.off');
  if (testTile) { await testTile.click(); await sp.waitForTimeout(150); }
  ok(testTile && (await sp.$$('.pc-line')).length === 1, 'test-price / no-price product cannot be sold');
  if (!(await sp.$('.pc-free[open]'))) await sp.click('.pc-free summary');
  await sp.fill('#pfName', 'Tabak'); await sp.fill('#pfAmt', '3,50'); await sp.click('#pfAdd');
  ok((await sp.textContent('#pcSum')).includes('7,48'), 'free amount line added (7,48 €)');
  await sp.fill('#pcMember', cust.member); await sp.press('#pcMember', 'Enter'); await sp.waitForSelector('.pc-pts', { timeout: 6000 });
  ok(/\+74 Z-Points/.test(await sp.textContent('#pcMemberInfo')), 'member found, preview +74 Z-Points');
  await sp.check('[name="stamp"]', { force: true });
  await sp.click('[data-q="1000"]');
  ok((await sp.textContent('.pc-change')).includes('2,52'), 'cash 10 € → change 2,52 €');
  await sp.click('#pcGo'); await sp.waitForSelector('.pos-done', { timeout: 8000 });
  const doneTxt = await sp.textContent('.pos-done');
  ok(/V-000001/.test(doneTxt) && /2,52/.test(doneTxt) && /74 Z-Points/.test(doneTxt), 'sale saved: number, change and points shown');
  let sale = (await db.query("select * from pos_sales where sale_no='V-000001'")).rows[0];
  ok(sale && sale.total_cents === 748 && sale.change_cents === 252 && sale.payment === 'cash' && sale.points === 74 && sale.stamp && sale.seller_label === 'Verkäufer 1', 'DB: total, change, payment, points, stamp, seller');
  const items = (await db.query('select name, qty, unit_cents from pos_sale_items where sale_id=$1 order by name', [sale.id])).rows;
  ok(items.length === 2 && items[0].unit_cents === 199 && items[0].qty === 2 && items[1].name === 'Tabak', 'DB: sale items with server price');
  const ptx = (await db.query("select delta, amount_cents from zclub_transactions where ref='V-000001' and source='purchase'")).rows[0];
  ok(ptx && ptx.delta === 74 && ptx.amount_cents === 748, 'Z-Points booked with the sale number');
  await sp.keyboard.press('Enter'); await sp.waitForTimeout(200);
  ok(!(await sp.$('.pos-done')) && (await sp.$$('.pc-line')).length === 0, 'Enter starts a new, empty sale');
  // card payment, no member
  await sp.fill('#posQ', 'Cola'); await sp.click('[data-pid="cola1"]'); await sp.click('[data-pay="card"]'); await sp.click('#pcGo'); await sp.waitForSelector('.pos-done');
  ok(/Karte/.test(await sp.textContent('.pos-done')), 'card payment saved'); await sp.click('.pos-done [data-new]');
  // server rules
  const ref = '11111111-2222-4333-8444-555555555555';
  const r1 = await sp.evaluate(r => ZZServer.client.rpc('staff_pos_sale', { p_items: [{ product_id: 'cola1', qty: 1 }], p_payment: 'card', p_client_ref: r }).then(x => x.data), ref);
  const r2 = await sp.evaluate(r => ZZServer.client.rpc('staff_pos_sale', { p_items: [{ product_id: 'cola1', qty: 1 }], p_payment: 'card', p_client_ref: r }).then(x => x.data), ref);
  ok(r1 && r2 && r2.duplicate === true && r1.sale_no === r2.sale_no && (await db.query('select count(*)::int n from pos_sales where client_ref=$1', [ref])).rows[0].n === 1, 'double tap books the sale only once');
  const rTest = await sp.evaluate(() => ZZServer.client.rpc('staff_pos_sale', { p_items: [{ product_id: 'e1', qty: 1 }], p_payment: 'cash', p_client_ref: crypto.randomUUID() }).then(x => x.error ? x.error.message : 'ok'));
  ok(/real price/.test(rTest), 'server refuses products with a test price');
  const rCash = await sp.evaluate(() => ZZServer.client.rpc('staff_pos_sale', { p_items: [{ product_id: 'cola1', qty: 1 }], p_payment: 'cash', p_cash_given_cents: 100, p_client_ref: crypto.randomUUID() }).then(x => x.error ? x.error.message : 'ok'));
  ok(/too small/.test(rCash), 'server refuses cash given below the total');
  const rIns = await sp.evaluate(() => ZZServer.client.from('pos_sales').insert({ sale_no: 'V-999999', client_ref: crypto.randomUUID(), total_cents: 1, payment: 'cash' }).then(x => x.error ? 'refused' : 'ok'));
  ok(rIns === 'refused', 'sales table cannot be written directly');
  const custSale = await fetch(REST + '/rpc/staff_pos_sale', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cust.token, apikey: key }, body: JSON.stringify({ p_items: [{ name: 'x', unit_cents: 100 }], p_payment: 'cash', p_client_ref: '21111111-2222-4333-8444-555555555555' }) });
  ok(custSale.status >= 400, 'customer cannot write sales (' + custSale.status + ')');
  // owner sells too; seller sees only own sales, owner all
  await p.evaluate(() => ZZServer.client.rpc('staff_pos_sale', { p_items: [{ name: 'Chef', unit_cents: 1000 }], p_payment: 'cash', p_client_ref: crypto.randomUUID() }));
  const sSeen = await sp.evaluate(() => ZZServer.client.from('pos_sales').select('sale_no').then(x => x.data.length));
  const bSeen = await p.evaluate(() => ZZServer.client.from('pos_sales').select('sale_no').then(x => x.data.length));
  ok(sSeen === 3 && bSeen === 4, 'seller sees own sales (' + sSeen + '), owner all (' + bSeen + ')');
  await sp.click('[data-pt="day"]'); await sp.waitForSelector('.pd-sale', { timeout: 8000 });
  ok((await sp.$$('.pd-sale')).length === 3 && !(await sp.$('[data-void]')), 'seller day overview: 3 sales, no storno button');
  const sVoid = await sp.evaluate(id => ZZServer.client.rpc('admin_pos_void', { p_sale: id, p_reason: 'x' }).then(x => x.error ? 'refused' : 'ok'), sale.id);
  ok(sVoid === 'refused', 'seller cannot void a sale');
  // owner: day overview + storno with points back
  await p.goto(ADMIN + '#/pos'); await p.click('[data-pt="day"]'); await p.waitForSelector('[data-void="' + sale.id + '"]', { timeout: 8000 });
  ok(/Verkäufer 1/.test(await p.textContent('#pdBody')) && (await p.textContent('#pdBody')).includes('21,46'), 'owner day overview: revenue 21,46 € and seller breakdown');
  const ptsBefore = (await db.query('select points from zclub_accounts where member_no=$1', [cust.member])).rows[0].points;
  await p.click('[data-void="' + sale.id + '"]'); await p.fill('#pvR', 'Falsch getippt'); await p.click('[data-a="yes"]'); await p.waitForTimeout(1000);
  sale = (await db.query("select status, void_reason from pos_sales where sale_no='V-000001'")).rows[0];
  const ptsAfter = (await db.query('select points from zclub_accounts where member_no=$1', [cust.member])).rows[0].points;
  const stampLeft = (await db.query("select count(*)::int n from zclub_stamps where ref='V-000001'")).rows[0].n;
  ok(sale.status === 'void' && sale.void_reason === 'Falsch getippt' && ptsAfter === ptsBefore - 74 && stampLeft === 0, 'storno: status void, 74 points and the stamp reversed (' + [sale.status, sale.void_reason, ptsBefore, ptsAfter, stampLeft].join('/') + ')');
  // owner blocks the seller again
  await p.goto(ADMIN + '#/team'); await p.waitForSelector(reqRow + ' [data-rm]', { timeout: 8000 });
  await p.click(reqRow + ' [data-rm]'); await p.click('[data-a="yes"]'); await p.waitForTimeout(900);
  ok((await db.query('select 1 from admin_users where user_id=$1', [sMeta.id])).rowCount === 0, 'owner blocks the seller (role removed, account kept)');
  await sp.reload(); await sp.waitForSelector('#auRe', { timeout: 8000 }); ok(true, 'blocked seller is back on the waiting screen');
  // no demo wording anywhere for the owner
  const demoHits = [];
  for (const r of ['dashboard', 'analytics', 'pos', 'team', 'server', 'products', 'categories', 'brands', 'promotions', 'website', 'app', 'events', 'notifications', 'zclub', 'games', 'translations', 'activity', 'settings']) {
    await p.goto(ADMIN + '#/' + r); await p.waitForTimeout(500);
    const txt = await p.textContent('#app'); if (/\bdemo/i.test(txt)) demoHits.push(r + ': ' + (txt.match(/.{0,40}\bdemo.{0,30}/i) || [''])[0]);
  }
  ok(demoHits.length === 0, 'no "Demo" wording in any section' + (demoHits.length ? ': ' + demoHits.join(' | ') : ''));

  // 9. other languages render
  for (const l of ['en', 'ua', 'ru']) {
    await p.evaluate(l => { ZZI18N.setLang(l); }, l); await p.goto(ADMIN + '#/server/kasse'); await p.reload(); await p.waitForSelector('#kMember', { timeout: 8000 });
    let miss = await p.evaluate(() => document.querySelector('#view').textContent.match(/\b(sv|pos|tm|au)_[a-z_]+/g));
    for (const r of ['pos', 'team']) { await p.goto(ADMIN + '#/' + r); await p.waitForTimeout(600); miss = miss || await p.evaluate(() => document.querySelector('#app').textContent.match(/\b(sv|pos|tm|au)_[a-z_]+/g)); }
    ok(!miss, 'no missing text keys in ' + l);
  }
  await p.evaluate(() => ZZI18N.setLang('de'));
  ok(errs.length === 0, 'no JS errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); await db.end();
  console.log(results.join('\n')); console.log((results.length - failed) + '/' + results.length + ' passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); console.log(results.join('\n')); process.exit(1); });
