import csv
import json
from pathlib import Path

src = Path('data/specs_worksheet.csv')
dbp = Path('public/mf2158_bot.json')
bak = Path('data/mf2158_bot.backup.json')

db = json.loads(dbp.read_text(encoding='utf-8'))
if bak.exists() is False:
    bak.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding='utf-8')

index = {}
for s in db['sku']:
    index[str(s.get('sku'))] = s

changed = 0
skipped = 0

with src.open('r', encoding='utf-8-sig', newline='') as f:
    reader = csv.DictReader(f, delimiter=';')
    for row in reader:
        code = (row.get('артикул') or '').strip()
        field = (row.get('поле') or '').strip()
        value = (row.get('новое значение') or '').strip()
        if code == '' or field == '' or value == '':
            skipped += 1
            continue
        sku = index.get(code)
        if sku is None:
            skipped += 1
            continue
        specs = sku.get('specs')
        if specs is None:
            specs = {}
            sku['specs'] = specs
        old = str(specs.get(field, '')).strip()
        if old == value:
            skipped += 1
            continue
        specs[field] = value
        changed += 1

if changed > 0:
    dbp.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding='utf-8')

print('обновлено полей: ' + str(changed))
print('пропущено (пусто в листе): ' + str(skipped))
print('резервная копия: data/mf2158_bot.backup.json')
