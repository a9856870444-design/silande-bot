import re
from pathlib import Path

src = Path('public/style.css').read_text(encoding='utf-8')
lines = src.split('\n')

def strip_comments(text):
    return re.sub(r'/\*.*?\*/', lambda m: '\n' * m.group(0).count('\n'), text, flags=re.S)

clean = strip_comments(src)
rules = []
stack = []
buf = ''
start_line = 1
line_no = 1
for ch in clean:
    if ch == '\n':
        line_no += 1
    if ch == '{':
        stack.append(buf.strip())
        buf = ''
        start_line = line_no
    elif ch == '}':
        sel = stack.pop() if stack else ''
        body = buf.strip()
        buf = ''
        if sel and body and len(stack) == 0:
            rules.append({ 'sel': sel, 'body': body, 'line': start_line })
        elif sel and body and len(stack) > 0:
            rules.append({ 'sel': stack[-1] if stack else '', 'body': body, 'line': start_line, 'ctx': sel })
    else:
        buf += ch

TARGETS = ['.chat', '.kb', '.btn', '.kb .btn', '.kb.grid2', '.kb.grid2 .btn', 'details.menu-group', '.msg', '.search-input']
PROPS = ['display', 'flex-direction', 'gap', 'padding', 'margin', 'margin-bottom', 'font-size', 'min-height', 'width']

out = []
out.append('CSS DIAGNOSTIC · public/style.css')
out.append('всего правил: ' + str(len(rules)))
out.append('')

for t in TARGETS:
    hits = []
    for r in rules:
        if t in r['sel']:
            for p in PROPS:
                m = re.search(r'(^|[;\s])' + p + r'\s*:\s*([^;]+)', r['body'])
                if m:
                    hits.append((r['line'], r['sel'], p, m.group(2).strip()))
    if len(hits) == 0:
        out.append('### ' + t + ' — нет объявлений')
        continue
    out.append('### ' + t)
    seen = {}
    for h in hits:
        seen[h[2]] = h
        out.append('  стр.' + str(h[0]).ljust(5) + ' ' + h[1][:44].ljust(46) + h[2] + ': ' + h[3])
    out.append('  ПОБЕДИТЕЛИ:')
    for p, h in seen.items():
        out.append('    ' + p + ' = ' + h[3] + '   (строка ' + str(h[0]) + ')')
    out.append('')

names = {}
for r in rules:
    names[r['sel']] = names.get(r['sel'], 0) + 1
dups = [(k, v) for k, v in names.items() if v > 1]
dups.sort(key=lambda x: -x[1])
out.append('ПОВТОРЫ СЕЛЕКТОРОВ:')
for d in dups[:15]:
    out.append('  ' + d[0] + ' — ' + str(d[1]) + ' раз')
if len(dups) == 0:
    out.append('  нет')

js = Path('public/app.js').read_text(encoding='utf-8')
inline = re.findall(r'style\.(display|flexDirection|gap|margin|padding|width)\s*=\s*[\'"]([^\'"]+)', js)
out.append('')
out.append('ИНЛАЙН-СТИЛИ ИЗ app.js (перебивают css):')
cnt = {}
for k, v in inline:
    cnt[k + '=' + v] = cnt.get(k + '=' + v, 0) + 1
for k, v in sorted(cnt.items(), key=lambda x: -x[1]):
    out.append('  ' + k + ' — ' + str(v) + ' раз')

report = '\n'.join(out)
Path('css-report.txt').write_text(report, encoding='utf-8')
print(report[:3000])
print('')
print('полный отчёт: css-report.txt')
