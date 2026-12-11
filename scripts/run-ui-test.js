const { spawn, execSync } = require('node:child_process');
const http = require('node:http');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.TEST_HOST || '127.0.0.1';
const WAIT_SECONDS = 40;

function get(path) {
  return new Promise(function (resolve) {
    const req = http.get({ host: HOST, port: PORT, path: path }, function (res) {
      let data = '';
      res.on('data', function (c) { data += c; });
      res.on('end', function () { resolve(data); });
    });
    req.on('error', function () { resolve(null); });
    req.setTimeout(1200, function () { req.destroy(); resolve(null); });
  });
}

(async function main() {
  console.log('1. освобождаю порт ' + PORT);
  try { execSync('lsof -ti :' + PORT + ' | xargs kill -9'); } catch (e) {}
  await new Promise(function (r) { setTimeout(r, 600); });

  console.log('2. поднимаю свежий сервер');
  const child = spawn('node', ['server.js'], { stdio: 'ignore', detached: false });
  let serverReady = false;
  for (let i = 0; i < 15; i += 1) {
    await new Promise(function (r) { setTimeout(r, 400); });
    const h = await get('/api/health');
    if (h !== null && h.indexOf('ok') >= 0) { serverReady = true; break; }
  }
  if (serverReady === false) {
    console.log('FAIL  сервер не поднялся за 6 секунд');
    child.kill();
    process.exit(1);
  }

  const probe = await get('/api/test-result');
  if (probe === null || probe.indexOf('ready') < 0 && probe.indexOf('ts') < 0) {
    console.log('FAIL  маршрут результата недоступен: ' + String(probe).slice(0, 80));
    child.kill();
    process.exit(1);
  }

  const url = 'http://' + HOST + ':' + PORT + '/?test=1&t=' + Date.now();
  console.log('3. открываю Safari: ' + url);
  try { execSync('open -a Safari "' + url + '"'); } catch (e) {
    console.log('FAIL  Safari не открылся');
    child.kill();
    process.exit(1);
  }

  console.log('4. жду результат до ' + WAIT_SECONDS + ' секунд');
  let result = null;
  for (let i = 1; i <= WAIT_SECONDS; i += 1) {
    await new Promise(function (r) { setTimeout(r, 1000); });
    const raw = await get('/api/test-result');
    if (raw === null) continue;
    try {
      const j = JSON.parse(raw);
      if (j && j.ts && Date.now() - j.ts < 120000) { result = j; break; }
    } catch (e) {}
    if (i % 10 === 0) console.log('   ... ' + i + ' с, результата пока нет');
  }

  child.kill();

  if (result === null) {
    console.log('FAIL  результат не получен за ' + WAIT_SECONDS + ' с');
    console.log('      проверь вкладку Safari и консоль (Option + Command + C)');
    process.exit(1);
  }

  result.lines.forEach(function (l) { console.log('   ' + l); });
  console.log('5. итог: ' + (result.pass ? 'PASS' : 'FAIL'));
  process.exit(result.pass ? 0 : 1);
})();
