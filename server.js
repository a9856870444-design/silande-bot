'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const LEADS = path.join(ROOT, 'data', 'leads.jsonl');
const SEARCH = path.join(ROOT, 'data', 'search.jsonl');

(function loadEnv() {
  const f = path.join(ROOT, '.env');
  if (fs.existsSync(f) === false) return;
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const t = line.trim();
    if (t.length === 0 || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 1) continue;
    const k = t.slice(0, i).trim();
    const v = t.slice(i + 1).trim().replace(/^\s*"\s*/, '').replace(/\s*"\s*$/, '');
    if (process.env[k] === undefined) process.env[k] = v;
  }
})();

const PORT = Number(process.env.PORT || 8080);
const WH = String(process.env.BITRIX24_WEBHOOK || '').replace(/\/+$/, '');
const TOKEN = String(process.env.BOT_TOKEN || '');
const ADMIN = String(process.env.ADMIN_CHAT_ID || '');

const MIME = { '.html':'text/html; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.ico':'image/x-icon', '.pdf':'application/pdf', '.woff2':'font/woff2' };

async function sendTelegram(text) {
  if (TOKEN.length < 20 || ADMIN.length === 0) return false;
  try {
    await fetch('https://api.telegram.org/bot' + TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: ADMIN, text: text })
    });
    return true;
  } catch (e) { return false; }
}

async function sendBitrix(lead) {
  if (WH.length < 10) return null;
  const b = new URLSearchParams();
  b.set('fields[TITLE]', 'SILANDE ' + (lead.client_type || 'webapp') + ': ' + (lead.sku || lead.name || 'заявка'));
  b.set('fields[NAME]', lead.name || 'Заявка с бота');
  b.set('fields[PHONE]', lead.contact || '');
  b.set('fields[COMMENTS]', 'SKU: ' + (lead.sku || '—') + '\nВопрос: ' + (lead.question || '—') + '\nТип: ' + (lead.client_type || '—') + (lead.calc ? '\nРасчёт:\n' + lead.calc : ''));
  b.set('fields[SOURCE_ID]', 'WEB');
  try {
    const r = await fetch(WH + '/crm.lead.add.json', { method: 'POST', body: b });
    const d = await r.json();
    return d.result || null;
  } catch (e) { return null; }
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = decodeURIComponent(u.pathname);
  const json = (code, obj) => {
    res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' });
    res.end(JSON.stringify(obj));
  };

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS' });
    res.end();
    return;
  }

  if (p === '/api/health') return json(200, { ok: true });

  if (p === '/api/search' && req.method === 'POST') {
    let body = '';
    for await (const chunk of req) body += chunk;
    try {
      const entry = Object.assign({ ts: new Date().toISOString() }, JSON.parse(body.length > 0 ? body : '{}'));
      fs.mkdirSync(path.dirname(SEARCH), { recursive: true });
      fs.appendFileSync(SEARCH, JSON.stringify(entry) + '\n');
    } catch (e) {}
    return json(200, { ok: true });
  }

  if (p === '/api/lead' && req.method === 'POST') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    let lead = {};
    try { lead = JSON.parse(raw.length > 0 ? raw : '{}'); } catch (e) { return json(400, { ok: false, error: 'bad json' }); }
    fs.mkdirSync(path.dirname(LEADS), { recursive: true });
    fs.appendFileSync(LEADS, JSON.stringify(Object.assign({ ts: new Date().toISOString() }, lead)) + '\n');
    const id = await sendBitrix(lead);
    await sendTelegram('Заявка' + (id ? ' №' + id : '') + '\n' + (lead.name || '') + ' · ' + (lead.contact || '') + '\nSKU: ' + (lead.sku || '—') + '\nТип: ' + (lead.client_type || '—'));
    const demoId = id ? id : 'DEMO-' + String(Date.now()).slice(-6);
    return json(200, { ok: true, id: demoId });
  }

  const rel = p === '/' ? '/index.html' : p;
  const safe = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
  const file = path.join(PUBLIC, safe);
  if (file.startsWith(PUBLIC) === false) return json(403, { ok: false });
  fs.readFile(file, (err, buf) => {
    if (err) return json(404, { ok: false, error: 'not found' });
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
}).listen(PORT, () => console.log('http://localhost:' + PORT));
