from pathlib import Path

p = Path('server.js')
s = p.read_text(encoding='utf-8')
old = "    return json(200, { ok: true, id: id });"
new = "    const demoId = id ? id : 'DEMO-' + String(Date.now()).slice(-6);\n    return json(200, { ok: true, id: demoId });"
if old in s:
    p.write_text(s.replace(old, new, 1), encoding='utf-8')
    print('OK  demo id')
else:
    print('FAIL  строка не найдена')
