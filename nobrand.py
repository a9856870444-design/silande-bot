from pathlib import Path

css_path = Path('public/style.css')
css = css_path.read_text(encoding='utf-8')

pairs = [
    ('--red: #B70E0C;', '--red: #0064A3;'),
    ('--red-dark: #960B0A;', '--red-dark: #004D7F;'),
    ('--red-soft: rgba(183,14,12,0.07);', '--red-soft: rgba(0,100,163,0.07);'),
    ('rgba(183,14,12,0.45)', 'rgba(0,100,163,0.40)'),
    ('rgba(183,14,12,0.5)', 'rgba(0,100,163,0.45)'),
    ('--danger: var(--red);', '--danger: var(--ink-2);'),
    ('color: var(--red);', 'color: var(--blue);'),
    ('background: var(--red);', 'background: var(--blue);'),
    ('border-color: var(--red);', 'border-color: var(--blue);'),
    ('background: var(--red-dark);', 'background: var(--blue-dark);'),
    ('border-color: var(--red-dark);', 'border-color: var(--blue-dark);'),
]
for old, new in pairs:
    css = css.replace(old, new)
css_path.write_text(css, encoding='utf-8')

counts = {}
for name in ['public/index.html', 'public/app.js']:
    p = Path(name)
    s = p.read_text(encoding='utf-8')
    n = s.count('Silande')
    counts[name] = n
    p.write_text(s.replace('Silande', 'SILANDE'), encoding='utf-8')

print('в css осталось #B70E0C : ' + str(css.upper().count('#B70E0C')))
print('замен Silande -> SILANDE: index.html ' + str(counts['public/index.html']) + ', app.js ' + str(counts['public/app.js']))
