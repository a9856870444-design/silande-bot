const { spawn, execSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.TEST_HOST || '127.0.0.1';

function get(pathname) {
  return new Promise(function (resolve) {
    const req = http.get({ host: HOST, port: PORT, path: pathname }, function (res) {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('error', function () { resolve(0); });
    req.setTimeout(5000, function () { req.destroy(); resolve(0); });
  });
}

(async function main() {
  let child = null;
  if (await get('/api/health') === 0) {
    try { execSync('lsof -ti :' + PORT + ' | xargs kill -9'); } catch (e) {}
    await new Promise(function (r) { setTimeout(r, 600); });
    child = spawn('node', ['server.js'], { stdio: 'ignore' });
    await new Promise(function (r) { setTimeout(r, 1800); });
  }

  const db = JSON.parse(fs.readFileSync(path.join('public', 'mf2158_bot.json'), 'utf8'));
  let ok = 0;
  const bad = [];
  const total = [];

  db.sku.forEach(function (s) {
    (s.variants || []).forEach(function (v) {
      if (v.file) total.push({ sku: s.sku, file: v.file });
    });
  });

  for (const item of total) {
    const code = await get('/docs/' + encodeURIComponent(item.file));
    if (code === 200) ok += 1;
    else bad.push(item.sku + ' -> ' + item.file + ' (код ' + code + ')');
  }

  if (child !== null) child.kill();

  console.log('ссылок в базе: ' + total.length + ' · отдают 200: ' + ok + ' · битых: ' + bad.length);
  bad.forEach(function (b) { console.log('   FAIL  ' + b); });
  process.exit(bad.length === 0 ? 0 : 1);
})();
