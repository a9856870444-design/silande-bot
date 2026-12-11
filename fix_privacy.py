from pathlib import Path

p = Path('server.js')
s = p.read_text(encoding='utf-8')
log = []

old_leads = "const LEADS = path.join(ROOT, 'data', 'leads.jsonl');"
new_leads = ("const LEADS = path.join(ROOT, 'data', 'leads.jsonl');\n"
             "const RETENTION_DAYS = Number(process.env.RETENTION_DAYS || 90);\n"
             "const PRIVACY_TOKEN = String(process.env.PRIVACY_ADMIN_TOKEN || '');")
if old_leads in s and 'RETENTION_DAYS' not in s:
    s = s.replace(old_leads, new_leads, 1)
    log.append('OK  константы хранения')

old_append = "    fs.appendFileSync(LEADS, JSON.stringify(Object.assign({ ts: new Date().toISOString() }, lead)) + '\\n');"
new_append = ("    fs.appendFileSync(LEADS, JSON.stringify(Object.assign({ ts: new Date().toISOString() }, lead)) + '\\n');\n"
              "    try { fs.chmodSync(LEADS, 0o600); } catch (e) {}")
if old_append in s:
    s = s.replace(old_append, new_append, 1)
    log.append('OK  права на файл заявок')

route = """  if (p === '/api/privacy/delete') {
    const token = String(req.headers['x-admin-token'] || '');
    if (PRIVACY_TOKEN.length < 8 || token !== PRIVACY_TOKEN) return json(403, { ok: false, error: 'forbidden' });
    const contact = String(u.searchParams.get('contact') || '').trim();
    if (contact.length < 3) return json(400, { ok: false, error: 'contact required' });
    if (fs.existsSync(LEADS) === false) return json(200, { ok: true, removed: 0 });
    const rows = fs.readFileSync(LEADS, 'utf8').split('\\n').filter(function (x) { return x.trim().length > 0; });
    const kept = rows.filter(function (x) { return x.indexOf(contact) === -1; });
    fs.writeFileSync(LEADS, kept.join('\\n') + (kept.length > 0 ? '\\n' : ''), 'utf8');
    try { fs.chmodSync(LEADS, 0o600); } catch (e) {}
    return json(200, { ok: true, removed: rows.length - kept.length });
  }

"""
anchor = "  if (p === '/api/health') return json(200, { ok: true });"
if anchor in s and '/api/privacy/delete' not in s:
    s = s.replace(anchor, route + anchor, 1)
    log.append('OK  маршрут удаления по запросу')

clean = """
function purgeOldLeads() {
  if (fs.existsSync(LEADS) === false) return;
  const limit = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const rows = fs.readFileSync(LEADS, 'utf8').split('\\n').filter(function (x) { return x.trim().length > 0; });
  const kept = rows.filter(function (x) {
    try { return new Date(JSON.parse(x).ts).getTime() >= limit; } catch (e) { return false; }
  });
  if (kept.length === rows.length) return;
  fs.writeFileSync(LEADS, kept.join('\\n') + (kept.length > 0 ? '\\n' : ''), 'utf8');
  try { fs.chmodSync(LEADS, 0o600); } catch (e) {}
  console.log('срок хранения: удалено ' + (rows.length - kept.length) + ' записей');
}
purgeOldLeads();

"""
anchor2 = "http.createServer(async (req, res) => {"
if anchor2 in s and 'purgeOldLeads' not in s:
    s = s.replace(anchor2, clean + anchor2, 1)
    log.append('OK  автоочистка по сроку')

p.write_text(s, encoding='utf-8')
print('\n'.join(log) if log else 'изменений нет')
