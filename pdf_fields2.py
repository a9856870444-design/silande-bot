import re
from pathlib import Path

TARGETS = ['MF860', 'MF881', 'MF881D', 'MF881F', 'MF882', 'MF889F', 'MF898', 'MF893G']
KEYS = ['плотност', 'вязкост', 'прочност', 'разрыв', 'удлинен', 'адгези', 'твердост', 'шор', 'время', 'жизнеспособ', 'отвержд', 'температур', 'упаков', 'фасов', 'банк', 'картридж', 'цвет', 'внешний вид', 'состав', 'соотношен', 'стандарт', 'гост', 'gb/t', 'etag', 'провисан', 'экструз', 'липкост', 'усадк', 'эластич', 'пятен', 'обесцвеч']

files = sorted(Path('data/pdf_text').glob('*.txt'))
print('файлов текста: ' + str(len(files)))

print('')
print('--- поиск MF893G по любому упоминанию 893')
found_893 = []
for f in files:
    txt = f.read_text(encoding='utf-8', errors='ignore')
    if '893' in txt:
        found_893.append(f.name)
print('  файлы: ' + (', '.join(found_893) if found_893 else 'не найдено'))

for code in TARGETS:
    print('')
    print('========== ' + code)
    flat = code.replace('-', '').upper()
    hits = []
    for f in files:
        txt = f.read_text(encoding='utf-8', errors='ignore')
        if flat not in txt.replace('-', '').upper():
            continue
        for line in txt.split('\n'):
            low = line.lower()
            if any(k in low for k in KEYS) and len(line.strip()) > 8:
                hits.append(line.strip()[:150])
        if len(hits) > 26:
            break
    if len(hits) == 0:
        print('  документ не найден по коду')
    else:
        for h in hits[:20]:
            print('  ' + h)
