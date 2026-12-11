import csv
import json
import re
from pathlib import Path

db = json.loads(Path('public/mf2158_bot.json').read_text(encoding='utf-8'))
REQUIRED = ['Плотность', 'Вязкость', 'Прочность на разрыв', 'Удлинение при разрыве', 'Твердость по Шору', 'Время отверждения', 'Температура применения', 'Фасовка', 'Стандарт']

rows = []

for s in db['sku']:
    code = str(s.get('sku'))
    specs = s.get('specs') or {}
    keys = [k.lower() for k in specs.keys()]

    for r in REQUIRED:
        base = r.lower().split()[0]
        hit = [k for k in keys if base in k]
        if len(hit) == 0:
            rows.append([code, r, '', 'вписать из паспорта', ''])

    for k, v in specs.items():
        text = str(v if v is not None else '').strip()
        if len(text) > 55 or text.count('≥') >= 2 or '∆' in text:
            rows.append([code, k, text, 'переписать по таблице паспорта', ''])

out = Path('data/specs_worksheet.csv')
out.parent.mkdir(parents=True, exist_ok=True)

with out.open('w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f, delimiter=';')
    w.writerow(['артикул', 'поле', 'как сейчас', 'что сделать', 'новое значение'])
    for r in rows:
        w.writerow(r)

print('строк в листе: ' + str(len(rows)))
print('файл: data/specs_worksheet.csv')
print('колонка «новое значение» — её и заполняем')
