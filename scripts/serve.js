const { spawn } = require('node:child_process');
const fs = require('node:fs');

const log = '/tmp/silande-server.log';
const out = fs.openSync(log, 'a');
const child = spawn('node', ['server.js'], { detached: true, stdio: ['ignore', out, out] });
child.unref();

console.log('сервер поднят в фоне, pid ' + child.pid);
console.log('лог: ' + log);
console.log('остановить: npm run stop');
