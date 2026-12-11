import re
from pathlib import Path

p = Path('public/style.css')
s = p.read_text(encoding='utf-8')
log = []

# 1. убрать дубль блока подсказок
dup = re.compile(r'\.suggestions \{[^}]*\}\s*\.suggestion-item \{[^}]*\}\s*\.suggestion-item:last-child \{[^}]*\}\s*\.suggestion-item:hover \{[^}]*\}\s*', re.S)
found = len(dup.findall(s))
s = dup.sub('', s)
log.append('дубль подсказок удалён: ' + str(found))

# 2. второй placeholder
old = ".search-input::placeholder {\n  color: var(--text-faint);\n  font-size: 13px;\n}"
if old in s:
    s = s.replace(old, ".search-input::placeholder { font-size: 13px; }", 1)
    log.append('placeholder сведён в одно правило')
else:
    log.append('FAIL placeholder')

p.write_text(s, encoding='utf-8')
print('\n'.join(log))
