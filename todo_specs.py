import json
import re
from pathlib import Path

db = json.loads(Path('public/mf2158_bot.json').read_text(encoding='utf-8'))
REQUIRED = ['Плотность', 'Вязкость', 'Прочность на разрыв', 'Удлинение', 'Твердость', 'Время отверждения', 'Температура применения', 'Фасовка', 'Стандарт']

dirty = []
thin = []

for s in db['sku']:
    code = str(s.get('sku'))
    specs = s.get('specs') or {}
    keys = [k.lower() for k in specs.keys()]
    missing = []
    for r in REQUIRED:
        hit = [k for k in keys if r.lower().split()[0] in k]
        if len(hit) == 0:
            missing.append(r)
    for k, v in specs.items():
        text = str(v if v is not None else '')
        if len(text) > 55 or text.count('≥') >= 2 or '∆' in text:
            dirty.append((code, k, text[:90]))
    if len(specs) < 4:
        thin.append((code, len(specs), missing))

lines = []
lines.append('# Характеристики: что дозаполнить')
lines.append('')
lines.append('## Артикулы почти без данных')
lines.append('')
lines.append('| Артикул | характеристик | отсутствует |')
lines.append('|---|---|---|')
for code, n, missing in thin:
    lines.append('| ' + code + ' | ' + str(n) + ' | ' + ', '.join(missing[:6]) + ' |')

lines.append('')
lines.append('## Значения-склейки из PDF, требуют переписать вручную')
lines.append('')
lines.append('| Артикул | поле | как сейчас |')
lines.append('|---|---|---|')
for code, k, text in dirty[:40]:
    lines.append('| ' + code + ' | ' + k + ' | ' + text.replace('|', '/') + ' |')

lines.append('')
lines.append('## Итог')
lines.append('- артикулов почти без данных: ' + str(len(thin)))
lines.append('- грязных значений: ' + str(len(dirty)))
lines.append('- карточек полного вида: ' + str(len(db['sku']) - len(thin)))

Path('data/specs_todo.md').write_text('\n'.join(lines), encoding='utf-8')
print('\n'.join(lines[:20]))
print('')
print('артикулов почти без данных: ' + str(len(thin)))
print('грязных значений: ' + str(len(dirty)))
print('полный список: data/specs_todo.md')
