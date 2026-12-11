const base = process.env.BASE_URL || ('http://127.0.0.1:' + (process.env.PORT || 8080));
const out = [];
function say(name, ok, extra) { out.push((ok ? 'PASS  ' : 'FAIL  ') + name + (extra ? '  ' + extra : '')); }

(async function () {
  const h = await fetch(base + '/api/health').then(function (r) { return r.json(); }).catch(function () { return null; });
  say('health', h && h.ok === true, JSON.stringify(h));

  const home = await fetch(base + '/').catch(function () { return null; });
  say('index.html', home && home.status === 200, 'status ' + (home ? home.status : 'нет ответа'));

  const db = await fetch(base + '/mf2158_bot.json').then(function (r) { return r.json(); }).catch(function () { return null; });
  say('каталог', db && db.sku, db ? db.sku.length + ' sku' : 'не загрузился');

  const s1 = await fetch(base + '/api/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: 'плотность', found: true, sku: 'MF2158' }) }).then(function (r) { return r.json(); });
  say('search log', s1.ok === true, JSON.stringify(s1));

  const l1 = await fetch(base + '/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Тест 1', contact: '+79990000000', sku: 'MF2158', question: 'технолог', client_type: 'tech' }) }).then(function (r) { return r.json(); });
  say('lead 1 tech', l1.ok === true, 'id ' + l1.id);

  const l2 = await fetch(base + '/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Тест 2', contact: '+79990000001', sku: 'MF881', question: 'прайс', client_type: 'price' }) }).then(function (r) { return r.json(); });
  say('lead 2 price', l2.ok === true, 'id ' + l2.id);

  console.log(out.join('\n'));
})();
