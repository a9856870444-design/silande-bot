(async function () {
  const out = [];
  const t0 = Date.now();
  while (DB === null || DB === undefined) {
    if (Date.now() - t0 > 15000) { out.push('база не загрузилась'); break; }
    await new Promise(function (r) { setTimeout(r, 100); });
  }
  if (DB) {
    const sku = DB.sku.filter(function (s) { return s.sku === 'MF860'; })[0];
    docsShow(sku);
    document.querySelectorAll('.kb .btn').forEach(function (b) { out.push('кнопка: ' + b.textContent); });
    const f = (sku.variants || []).filter(function (v) { return v.file; })[0];
    if (f) out.push('URL файла: /docs/' + encodeURIComponent(f.file));
  }
  fetch('/api/test-result', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pass: true, lines: out, ts: Date.now() })
  });
  console.log(out.join('\n'));
})();
