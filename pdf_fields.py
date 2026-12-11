import re
from pathlib import Path

TARGETS = ['MF962L', 'MF285', 'MF310', 'MF4101', 'MF870', 'MF961', 'MF893G', 'ZY893G', 'MF840', 'MF881-25', 'MF899', 'MF899F']
KEYS = ['плотност', 'вязкост', 'прочност', 'разрыв', 'удлинен', 'адгези', 'твердост', 'шор', 'время', 'жизнеспособ', 'отвержд', 'температур', 'упаков', 'фасов', 'банк', 'картридж', 'цвет', 'внешний вид', 'состав', 'соотношен', 'стандарт', 'гост', 'gb/t', 'etag', 'провисан', 'экструз', 'липкост', 'усадк', 'эластич']

files = sorted(Path('data/pdf_text').glob('*.txt'))
print('файлов текста: ' + str(len(files)))

for code in TARGETS:
    print('')
    print('========== ' + code)
    hits = []
    for f in files:
        txt = f.read_text(encoding='utf-8', errors='ignore')
        if code.replace('-', '').upper() not in txt.replace('-', '').upper():
            continue
        for line in txt.split('\n'):
            low = line.lower()
            if any(k in low for k in KEYS) and len(line.strip()) > 8:
                hits.append(line.strip()[:160])
        if len(hits) > 30:
            break
    if len(hits) == 0:
        print('  документ не найден по коду')
    else:
        for h in hits[:18]:
            print('  ' + h)
