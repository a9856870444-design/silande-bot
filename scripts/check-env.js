const fs = require('node:fs');

const files = ['server.js', 'public/app.js', 'scripts/run-ui-test.js', 'scripts/check-docs.js'];
const used = new Set();

files.forEach(function (f) {
  if (fs.existsSync(f) === false) return;
  const src = fs.readFileSync(f, 'utf8');
  const re = /process\.env\.([A-Z0-9_]+)/g;
  let m;
  while ((m = re.exec(src)) !== null) used.add(m[1]);
});

const examplePath = '.env.example';
const declared = new Set();
if (fs.existsSync(examplePath)) {
  fs.readFileSync(examplePath, 'utf8').split('\n').forEach(function (line) {
    const t = line.trim();
    if (t.length === 0 || t.startsWith('#')) return;
    const eq = t.indexOf('=');
    if (eq > 0) declared.add(t.slice(0, eq).trim());
  });
}

const missing = [...used].filter(function (x) { return declared.has(x) === false; }).sort();
const extra = [...declared].filter(function (x) { return used.has(x) === false; }).sort();

console.log('переменных в коде: ' + used.size + ' · в .env.example: ' + declared.size);
if (missing.length > 0) {
  console.log('нет в .env.example: ' + missing.join(', '));
  missing.forEach(function (m) { console.log('   FAIL  ' + m); });
}
if (extra.length > 0) {
  console.log('в .env.example лишние (в коде не читаются): ' + extra.join(', '));
}
if (missing.length === 0 && extra.length === 0) console.log('списки совпадают');
process.exit(missing.length === 0 ? 0 : 1);
