import re
from pathlib import Path

idx = Path('public/index.html')
css = Path('public/style.css')
bak = Path('public/index_inline.html')
legacy = Path('public/style_legacy.css')

s = idx.read_text(encoding='utf-8')
blocks = re.findall(r'<style[^>]*>(.*?)</style>', s, re.S)
if len(blocks) == 0:
    print('FAIL: инлайн-стилей не найдено')
    raise SystemExit(1)

inline = '\n'.join(blocks).strip()

V3 = """
/* v3-inline */
:root { --safe-bottom: env(safe-area-inset-bottom, 0px); --danger: #ff6b6b; }
@media (prefers-color-scheme: dark) { :root { --text-faint: #7b8798; } }
@media (prefers-color-scheme: light) { :root { --text-faint: #6b7686; } }
.chat { padding-bottom: calc(20px + var(--safe-bottom)); }
.crumbs { font-family: var(--mono); font-size: 10px; color: var(--text-faint); letter-spacing: 0.04em; margin-bottom: 8px; text-transform: uppercase; }
.compare-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.compare-table td, .compare-table th { border-bottom: 1px solid var(--border); padding: 8px 6px; text-align: left; vertical-align: top; }
.compare-table th { font-family: var(--mono); font-size: 10px; text-transform: uppercase; color: var(--text-faint); letter-spacing: 0.04em; }
.compare-table td.row-key { color: var(--text-faint); font-family: var(--mono); font-size: 10px; }
.warn { color: var(--danger); font-size: 12px; }
.btn:focus-visible, .search-input:focus-visible, .suggestion-item:focus-visible, summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .msg { animation: none; } .btn { transition: none; } }
.kb { border-top: none; }
details.menu-group .kb { border-top: 1px solid var(--border); }
.spec .k { min-width: 96px; }
"""

if 'v3-inline' in inline:
    V3 = ''

if bak.exists() is False:
    bak.write_text(s, encoding='utf-8')

if css.exists() and legacy.exists() is False:
    legacy.write_text(css.read_text(encoding='utf-8'), encoding='utf-8')

result = inline + ('\n\n' + V3 if V3 else '') + '\n'
css.write_text(result, encoding='utf-8')

link = '<link rel="stylesheet" href="style.css">'
s2 = re.sub(r'<style[^>]*>.*?</style>', '', s, flags=re.S)
if link in s2:
    pass
elif '</head>' in s2:
    s2 = s2.replace('</head>', '  ' + link + '\n</head>', 1)
else:
    s2 = s2.replace('<body', link + '\n<body', 1)

idx.write_text(s2, encoding='utf-8')
print('в style.css перенесено символов: ' + str(len(result)))
print('inline style в index.html: ' + str(len(re.findall(r'<style[^>]*>', s2))))
print('подключение style.css: ' + str(s2.count('style.css')))
