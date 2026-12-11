from pathlib import Path

css = Path('public/style.css')
s = css.read_text(encoding='utf-8')

BLOCK = """
/* ===== v13: лента как обычный поток ===== */
.chat {
  display: block;
  overflow-anchor: none;
  padding: clamp(14px, 4vw, 22px) clamp(14px, 4vw, 20px) calc(22px + var(--safe-bottom, 0px));
}
.chat > * { margin: 0 0 10px; }
.chat > .kb { margin-bottom: 12px; }
.chat > details.menu-group { margin-bottom: 12px; }
details.menu-group .kb { margin-top: 0; }
"""

if 'v13: лента' not in s:
    s = s + BLOCK
    css.write_text(s, encoding='utf-8')

js = Path('public/app.js')
j = js.read_text(encoding='utf-8')
JS = """

/* v13-scroll: держим позицию при раскрытии групп */
document.addEventListener('toggle', function (e) {
  const t = e.target;
  if (t && t.tagName === 'DETAILS') {
    const y = chat.scrollTop;
    requestAnimationFrame(function () { chat.scrollTop = y; });
  }
}, true);
"""
if 'v13-scroll' not in j:
    j = j + JS
    js.write_text(j, encoding='utf-8')

final = css.read_text(encoding='utf-8')
lines = final.split('\n')
idx = [i for i, l in enumerate(lines) if l.strip().startswith('.chat {')]
print('css v13 добавлен : ' + str('v13: лента' in final))
print('js v13-scroll    : ' + str('v13-scroll' in js.read_text(encoding='utf-8')))
print('правил .chat всего: ' + str(len(idx)))
print('последнее .chat  : строка ' + str(idx[-1] + 1) + ' → ' + lines[idx[-1]].strip())
for k in range(idx[-1], min(idx[-1] + 6, len(lines))):
    print('   ' + lines[k].strip())
