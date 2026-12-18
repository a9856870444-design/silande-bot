const fs = require('node:fs');
const path = require('node:path');

const ALLOWED = [
  'index.html', 'app.js', 'style.css', 'mf2158_bot.json',
  'privacy.html', 'legal.html', 'maps.html',
  'flow.html', 'bot-map.html', 'client-path.html', 'selftest.js'
];
const ALLOWED_DIRS = { docs: /\.pdf$/i };

const extra = [];
const missing = [];

function walk(dir, rel) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    const relPath = rel ? rel + '/' + e.name : e.name;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (ALLOWED_DIRS[relPath] === undefined) { extra.push(relPath + '/'); return; }
      walk(full, relPath);
      return;
    }
    if (rel === '') {
      if (ALLOWED.indexOf(e.name) < 0) extra.push(relPath);
      return;
    }
    const rule = ALLOWED_DIRS[rel];
    if (rule === undefined || rule.test(e.name) === false) extra.push(relPath);
  });
}

walk('public', '');
ALLOWED.forEach(function (f) {
  if (fs.existsSync(path.join('public', f)) === false) missing.push(f);
});

const cssText = fs.readFileSync('public/style.css', 'utf8');
const subBlock = (cssText.match(/\.header-sub\s*\{[^}]*\}/g) || []).join(' ');
if (subBlock.indexOf('ellipsis') >= 0) {
  console.log('   FAIL  слоган обрезается многоточием (text-overflow: ellipsis)');
  extra.push('style.css:.header-sub ellipsis');
}

const db = JSON.parse(fs.readFileSync('public/mf2158_bot.json', 'utf8'));
const links = [];
db.sku.forEach(function (s) {
  (s.variants || []).forEach(function (v) { if (v.file) links.push(v.file); });
});
const uniqueLinks = Array.from(new Set(links));
const filesOnDisk = fs.readdirSync('public/docs').filter(function (f) { return /\.pdf$/i.test(f); });

const absent = uniqueLinks.filter(function (f) { return filesOnDisk.indexOf(f) < 0; });

console.log('файлов по белому списку: ' + (ALLOWED.length + ' + docs/*.pdf'));
console.log('ссылок в базе: ' + uniqueLinks.length + ' · паспортов в public/docs: ' + filesOnDisk.length);
extra.forEach(function (f) { console.log('   FAIL  лишний файл в public: ' + f); });
missing.forEach(function (f) { console.log('   FAIL  нет обязательного файла: ' + f); });
absent.forEach(function (f) { console.log('   FAIL  нет паспорта в public/docs: ' + f); });

const ok = extra.length === 0 && missing.length === 0 && absent.length === 0;
if (ok) console.log('public соответствует белому списку, паспорта сходятся со ссылками');
process.exit(ok ? 0 : 1);
