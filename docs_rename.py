"""Переименование паспортов в короткие имена MFxxxx.pdf и обновление ссылок."""
import csv
import json
import re
import shutil
from pathlib import Path

DB = Path('public/mf2158_bot.json')
DOCS = Path('docs')
MAP = Path('data/docs_map.csv')


def safe(code):
    return re.sub(r'[^A-Za-z0-9_-]+', '_', str(code))


def main():
    db = json.loads(DB.read_text(encoding='utf-8'))
    rows = []
    used = set()

    for s in db['sku']:
        code = safe(s.get('sku'))
        idx = 0
        for v in (s.get('variants') or []):
            old = v.get('file')
            if not old:
                continue
            idx += 1
            target = code + ('.pdf' if idx == 1 else '-' + str(idx) + '.pdf')
            while target in used:
                idx += 1
                target = code + '-' + str(idx) + '.pdf'
            used.add(target)

            src = DOCS / old
            dst = DOCS / target
            if old == target:
                rows.append([s.get('sku'), old, target, 'без изменений'])
                v['file'] = target
                continue
            if src.exists() and not dst.exists():
                shutil.move(str(src), str(dst))
                state = 'переименован'
            elif dst.exists():
                state = 'уже есть'
            else:
                state = 'файл не найден'
            v['file'] = target
            rows.append([s.get('sku'), old, target, state])

    DB.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding='utf-8')
    MAP.parent.mkdir(exist_ok=True)
    with MAP.open('w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f, delimiter=';')
        w.writerow(['артикул', 'было', 'стало', 'статус'])
        for r in rows:
            w.writerow(r)

    print('ссылок обработано: ' + str(len(rows)))
    print('карта: data/docs_map.csv')
    for r in rows[:8]:
        print('   ' + str(r[0]) + ': ' + str(r[1])[:40] + ' -> ' + str(r[2]) + ' (' + str(r[3]) + ')')


if __name__ == '__main__':
    main()
