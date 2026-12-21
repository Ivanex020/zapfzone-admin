// Translation check for the Control Center: every key of the dictionary (js/i18n.js plus the
// texts that sections register, e.g. js/server.js) has DE/EN/UA/RU. Runs the real page.
//   python3 -m http.server 8765   (from the folder that contains zapfzone-admin/)
//   node tests/i18n/check-admin.cjs
const { chromium } = require('playwright');
const URL_ADM = process.env.ADMIN_URL || 'http://127.0.0.1:8765/zapfzone-admin/';
(async () => {
  // Sign-in is real since 2026-12-21: local Supabase copy (see tests/server-e2e/README.md)
  const AUTH = 'http://127.0.0.1:9999', REST = 'http://127.0.0.1:3000', HOST = 'https://zztest.supabase.co';
  const post = (u, x) => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x || {}) }).then(r => r.json());
  const key = (await post(AUTH + '/auth/v1/test/anon')).key, mail = 'i18n-' + Date.now().toString(36) + '@example.test';
  await post(AUTH + '/auth/v1/signup', { email: mail, password: 'zapf26', data: { first_name: 'Ivan' } }); await post(AUTH + '/auth/v1/test/confirm', { email: mail });
  { const { Client } = require('pg'); const db = new Client({ connectionString: 'postgres://postgres:pgpw@127.0.0.1:5432/zz_e2e' }); await db.connect(); await db.query("insert into admin_users(user_id, role) select id, 'admin' from auth.users where email=$1", [mail]); await db.end(); }
  const b = await chromium.launch(); const c = await b.newContext();
  await c.route('**/zz-config.js', r => r.fulfill({ contentType: 'application/javascript', body: 'window.ZZ_CONFIG={supabaseUrl:"' + HOST + '",supabaseKey:"' + key + '"};' }));
  await c.route('**/data/live.json*', r => r.fulfill({ status: 404, body: '' }));
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-expose-headers': '*' };
  await c.route(HOST + '/**', async r => {
    const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    const u = new URL(q.url()); const target = u.pathname.startsWith('/rest/v1') ? REST + u.pathname.slice(8) + u.search : AUTH + u.pathname + u.search;
    const h = Object.assign({}, q.headers()); delete h.host;
    try { const resp = await r.fetch({ url: target, headers: h }); return r.fulfill({ response: resp, headers: Object.assign({}, resp.headers(), cors) }); } catch (e) { return r.abort(); }
  });
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL_ADM + '#/dashboard'); await p.waitForSelector('#auMail', { timeout: 15000 });
  for (const l of ['de', 'en', 'ua', 'ru']) { // sign-in screen in every language
    await p.click('.gate-langs [data-l="' + l + '"]'); await p.waitForTimeout(100);
    const f = await p.evaluate(() => { const D = ZZI18N.dict; return (document.body.innerText.match(/\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g) || []).filter(k => k in D); });
    if (f.length) errs.push('raw keys on sign-in (' + l + '): ' + f.join(','));
  }
  await p.click('.gate-langs [data-l="de"]');
  await p.fill('#auMail', mail); await p.fill('#auPw', 'zapf26'); await p.click('#auGo');
  await p.waitForSelector('.sb-link[data-route]', { timeout: 15000 });
  const r = await p.evaluate(() => {
    const D = ZZI18N.dict, L = ['de', 'en', 'ua', 'ru'], keys = Object.keys(D), out = { keys: keys.length, missing: {}, sameAsDe: {} };
    L.forEach((l, i) => { out.missing[l] = keys.filter(k => !Array.isArray(D[k]) || !String(D[k][i] == null ? '' : D[k][i]).trim()); out.sameAsDe[l] = i ? keys.filter(k => Array.isArray(D[k]) && D[k][i] === D[k][0]).length : 0; });
    return out;
  });
  // raw keys on screen in every language for every section
  const routes = await p.evaluate(() => [...document.querySelectorAll('.sb-link[data-route]')].map(a => a.dataset.route));
  const raw = [];
  for (const l of ['de', 'en', 'ua', 'ru']) {
    await p.evaluate(l => ZZI18N.setLang(l), l);
    for (const rt of routes) {
      await p.evaluate(rt => { location.hash = '#/' + rt; }, rt); await p.waitForTimeout(150);
      const f = await p.evaluate(() => { const D = ZZI18N.dict; return [...new Set((document.querySelector('#view').innerText.match(/\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g) || []).filter(k => k in D))]; });
      if (f.length) raw.push(l + ' #/' + rt + ': ' + f.join(','));
    }
  }
  await b.close();
  let fail = 0;
  const miss = Object.values(r.missing).reduce((s, a) => s + a.length, 0);
  console.log((miss ? 'FAIL ' : 'PASS ') + 'admin dictionary: ' + ['de', 'en', 'ua', 'ru'].map(l => l + ' ' + (r.keys - r.missing[l].length) + '/' + r.keys + (r.sameAsDe[l] ? ' (gleich DE: ' + r.sameAsDe[l] + ')' : '')).join(' · ') + (miss ? '\n     ' + JSON.stringify(r.missing) : '')); if (miss) fail++;
  console.log((raw.length ? 'FAIL ' : 'PASS ') + 'no raw keys on screen (' + routes.length + ' sections × 4 languages)' + (raw.length ? '\n     ' + raw.slice(0, 10).join('\n     ') : '')); if (raw.length) fail++;
  console.log((errs.length ? 'FAIL ' : 'PASS ') + 'no JS errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : '')); if (errs.length) fail++;
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
