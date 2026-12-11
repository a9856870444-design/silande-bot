'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const LEADS = path.join(ROOT, 'data', 'leads.jsonl');
const RETENTION_DAYS = Number(process.env.RETENTION_DAYS || 90);
const PRIVACY_TOKEN = String(process.env.PRIVACY_ADMIN_TOKEN || '');
const SEARCH = path.join(ROOT, 'data', 'search.jsonl');
const EVENTS = path.join(ROOT, 'data', 'events.jsonl');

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
  b.set('fields[COMMENTS]', (lead.marketing ? 'Согласие на рассылку: да\n' : '') + 'SKU: ' + (lead.sku || '—') + '\nВопрос: ' + (lead.question || '—') + '\nТип: ' + (lead.client_type || '—') + (lead.calc ? '\nРасчёт:\n' + lead.calc : ''));
  b.set('fields[SOURCE_ID]', 'WEB');
  try {
    const r = await fetch(WH + '/crm.lead.add.json', { method: 'POST', body: b });
    const d = await r.json();
    return d.result || null;
  } catch (e) { return null; }
}


function purgeOldLeads() {
  if (fs.existsSync(LEADS) === false) return;
  const limit = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const rows = fs.readFileSync(LEADS, 'utf8').split('\n').filter(function (x) { return x.trim().length > 0; });
  const kept = rows.filter(function (x) {
    try { return new Date(JSON.parse(x).ts).getTime() >= limit; } catch (e) { return false; }
  });
  if (kept.length === rows.length) return;
  fs.writeFileSync(LEADS, kept.join('\n') + (kept.length > 0 ? '\n' : ''), 'utf8');
  try { fs.chmodSync(LEADS, 0o600); } catch (e) {}
  console.log('срок хранения: удалено ' + (rows.length - kept.length) + ' записей');
}
purgeOldLeads();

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

  if (p === '/api/privacy/delete') {
    const token = String(req.headers['x-admin-token'] || '');
    if (PRIVACY_TOKEN.length < 8 || token !== PRIVACY_TOKEN) return json(403, { ok: false, error: 'forbidden' });
    const contact = String(u.searchParams.get('contact') || '').trim();
    if (contact.length < 3) return json(400, { ok: false, error: 'contact required' });
    if (fs.existsSync(LEADS) === false) return json(200, { ok: true, removed: 0 });
    const rows = fs.readFileSync(LEADS, 'utf8').split('\n').filter(function (x) { return x.trim().length > 0; });
    const kept = rows.filter(function (x) { return x.indexOf(contact) === -1; });
    fs.writeFileSync(LEADS, kept.join('\n') + (kept.length > 0 ? '\n' : ''), 'utf8');
    try { fs.chmodSync(LEADS, 0o600); } catch (e) {}
    return json(200, { ok: true, removed: rows.length - kept.length });
  }

  if (p.indexOf('/__test/') === 0) {
    const f = path.join(ROOT, 'scripts', path.basename(p.slice(8)));
    if (fs.existsSync(f) === false) return json(404, { ok: false });
    res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
    res.end(fs.readFileSync(f, 'utf8'));
    return;
  }

  if (p === '/api/test-result') {
    const store = path.join(ROOT, 'data', 'ui-test.json');
    if (req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      fs.mkdirSync(path.dirname(store), { recursive: true });
      fs.writeFileSync(store, body, 'utf8');
      return json(200, { ok: true });
    }
    if (fs.existsSync(store) === false) return json(200, { ok: false, ready: false });
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end(fs.readFileSync(store, 'utf8'));
    return;
  }

  if (p === '/api/config') {
    return json(200, { publicUrl: String(process.env.PUBLIC_URL || '') });
  }

  if (p === '/api/event' && req.method === 'POST') {
    let body = '';
    for await (const chunk of req) body += chunk;
    try {
      const ev = Object.assign({ ts: new Date().toISOString() }, JSON.parse(body.length > 0 ? body : '{}'));
      fs.mkdirSync(path.dirname(EVENTS), { recursive: true });
      fs.appendFileSync(EVENTS, JSON.stringify(ev) + '\n');
      try { fs.chmodSync(EVENTS, 0o600); } catch (e) {}
    } catch (e) {
      return json(400, { ok: false, error: 'bad json' });
    }
    return json(200, { ok: true });
  }

  if (p === '/api/events/stats') {
    const total = {};
    const uniq = {};
    const seen = new Set();
    let all = 0;
    if (fs.existsSync(EVENTS)) {
      const rows = fs.readFileSync(EVENTS, 'utf8').split('\n');
      for (const line of rows) {
        if (line.trim().length === 0) continue;
        try {
          const ev = JSON.parse(line);
          const type = String(ev.type || 'unknown');
          total[type] = (total[type] || 0) + 1;
          all += 1;
          const key = type + '|' + String(ev.sku || '') + '|' + String(ev.mode || '');
          if (seen.has(key) === false) {
            seen.add(key);
            uniq[type] = (uniq[type] || 0) + 1;
          }
        } catch (e) {}
      }
    }
    return json(200, { events: all, total: total, unique: uniq, uniquePairs: seen.size });
  }

  if (p === '/api/health') {
    return json(200, {
      ok: true,
      keys: {
        botToken: String(process.env.BOT_TOKEN || '').length > 20,
        adminChat: String(process.env.ADMIN_CHAT_ID || '').length > 0,
        bitrix: String(process.env.BITRIX24_WEBHOOK || '').length > 10,
        publicUrl: String(process.env.PUBLIC_URL || '').length > 0,
        privacyToken: String(process.env.PRIVACY_ADMIN_TOKEN || '').length > 0
      },
      retentionDays: Number(process.env.RETENTION_DAYS || 90)
    });
  }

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
    try { fs.chmodSync(LEADS, 0o600); } catch (e) {}
    const id = await sendBitrix(lead);
    await sendTelegram('Заявка' + (id ? ' №' + id : '') + '\n' + (lead.name || '') + ' · ' + (lead.contact || '') + '\nSKU: ' + (lead.sku || '—') + '\nТип: ' + (lead.client_type || '—'));
    const demoId = id ? id : 'DEMO-' + String(Date.now()).slice(-6);
    return json(200, { ok: true, id: demoId });
  }

  if (p.indexOf('/docs/') === 0) {
    const raw = p.slice(6);
    const name = path.basename(raw);
    const f = path.join(ROOT, 'docs', name);
    const ext = path.extname(name).toLowerCase();
    if (ext !== '.pdf') return json(403, { ok: false, error: 'only pdf' });
    if (name.indexOf('..') >= 0) return json(403, { ok: false, error: 'forbidden' });
    if (f.indexOf(path.join(ROOT, 'docs')) !== 0) return json(403, { ok: false, error: 'forbidden' });
    if (fs.existsSync(f) === false) {
      const mapFile = path.join(ROOT, 'data', 'docs_map.csv');
      if (fs.existsSync(mapFile)) {
        const rows = fs.readFileSync(mapFile, 'utf8').split('\n');
        for (const row of rows) {
          const parts = row.split(';');
          if (parts.length >= 3 && parts[1].trim() === name) {
            const alt = path.join(ROOT, 'docs', path.basename(parts[2].trim()));
            if (fs.existsSync(alt)) {
              res.writeHead(200, { 'content-type': 'application/pdf', 'cache-control': 'public, max-age=3600' });
              res.end(fs.readFileSync(alt));
              return;
            }
          }
        }
      }
      return json(404, { ok: false, error: 'file not found' });
    }
    res.writeHead(200, { 'content-type': 'application/pdf', 'cache-control': 'public, max-age=3600' });
    res.end(fs.readFileSync(f));
    return;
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
}).listen(PORT, () => console.log('порт ' + PORT + ' · домен берётся из PUBLIC_URL'));
