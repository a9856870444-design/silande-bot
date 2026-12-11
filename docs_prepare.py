"""Готовит папку docs: копирует PDF из папки SILANDE по именам из базы."""
import json
import re
import shutil
from pathlib import Path

DB = Path('public/mf2158_bot.json')
DEST = Path('docs')
SRC = Path('/Users/alena170784/Downloads/Gflex/Силанде РУС/RU')


def norm(text):
    return re.sub(r'[^a-zа-я0-9]+', '', str(text).lower())


def main():
    db = json.loads(DB.read_text(encoding='utf-8'))
    DEST.mkdir(exist_ok=True)
    pdfs = [p for p in SRC.rglob('*') if p.is_file() and p.suffix.lower() == '.pdf'] if SRC.exists() else []

    print('PDF в источнике: ' + str(len(pdfs)))
    need, have, missing, skipped = 0, 0, [], []

    for s in db['sku']:
        for v in (s.get('variants') or []):
            f = v.get('file')
            if not f:
                continue
            need += 1
            if not str(f).lower().endswith('.pdf'):
                print('ПРЕДУПРЕЖДЕНИЕ: ссылка не на PDF: ' + str(s.get('sku')) + ' -> ' + str(f))
                skipped.append(str(s.get('sku')) + ' -> ' + str(f))
                continue
            target = DEST / f
            if target.exists():
                have += 1
                continue
            key = norm(Path(f).stem)[:12]
            hit = [p for p in pdfs if key and key in norm(p.name)]
            if hit:
                shutil.copy(hit[0], target)
                have += 1
            else:
                missing.append(str(s.get('sku')) + ' → ' + f)

    existing = len(list(DEST.glob('*')))
    print('ссылок в базе: ' + str(need) + ' · файлов в docs: ' + str(existing) + ' · скопировано сейчас: ' + str(have - (need - len(missing))))
    print('ссылок не на PDF (пропущены): ' + str(len(skipped)))
    print('не найдено для: ' + str(len(missing)))
    for m in missing[:20]:
        print('   ' + m)


if __name__ == '__main__':
    main()
