from pathlib import Path
p = Path('server.js')
s = p.read_text(encoding='utf-8')
old = "  if (p === '/api/health') return json(200, { ok: true });"
new = """  if (p === '/api/health') return json(200, { ok: true });

  if (p === '/api/search' && req.method === 'POST') {
    let body = '';
    for await (const chunk of req) body += chunk;
    try {
      const entry = Object.assign({ ts: new Date().toISOString() }, JSON.parse(body.length > 0 ? body : '{}'));
      fs.mkdirSync(path.dirname(SEARCH), { recursive: true });
      fs.appendFileSync(SEARCH, JSON.stringify(entry) + '\\n');
    } catch (e) {}
    return json(200, { ok: true });
  }"""
old2 = "const LEADS = path.join(ROOT, 'data', 'leads.jsonl');"
new2 = "const LEADS = path.join(ROOT, 'data', 'leads.jsonl');\nconst SEARCH = path.join(ROOT, 'data', 'search.jsonl');"
if old in s and old2 in s:
    s = s.replace(old2, new2, 1).replace(old, new, 1)
    p.write_text(s, encoding='utf-8')
    print('OK  логи поиска')
else:
    print('FAIL  проверьте строки')
