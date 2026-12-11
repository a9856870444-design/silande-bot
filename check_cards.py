import json
import re
from pathlib import Path

db = json.loads(Path('public/mf2158_bot.json').read_text(encoding='utf-8'))
skus = db['sku']

GROUPS = ['Технологические свойства', 'Прочность и деформация', 'Температура и стойкость', 'Химическая стойкость', 'Упаковка и хранение', 'Соответствие', 'Прочее']

def group_of(k):
    kl = k.lower()
    if re.search(r'упаков|хранен|фасов|срок|картридж|банка|туба|коробк|канистр|ведро|мешок|лента', kl):
        return 'Упаковка и хранение'
    if re.search(r'rohs|reach|гост|стандарт|сертифик|iso|gb|astm|etag|eta|класс|jc', kl):
        return 'Соответствие'
    if re.search(r'температур|термо|мороз|жаропроч|уф|огнестойк', kl):
        return 'Температура и стойкость'
    if re.search(r'nacl|na cl|so2|кислот|щелоч|растворител|масло|бензин|топлив|химическ|корроз', kl):
        return 'Химическая стойкость'
    if re.search(r'время|жизнеспособ|отвержд|вспениван|экструз|липкост|расход|скорост', kl):
        return 'Условия применения'
    if re.search(r'прочност|разрыв|растяжен|удлинен|адгези|твердост|шор|модуль|сдвиг|эластич|деформац|усталост|когезион|усадк|восстановлен|провисан', kl):
        return 'Прочность и деформация'
    if re.search(r'вязкост|плотност|состав|цвет|внешний вид|тиксотроп|пропорц|соотнош|проникающ|индекс плавлен|электрическ|теплопровод|удельн', kl):
        return 'Технологические свойства'
    return 'Прочее'

rows = []
empty = []
thin = []
dirty_total = 0

for s in skus:
    code = str(s.get('sku'))
    specs = s.get('specs') or {}
    counts = {g: 0 for g in GROUPS}
    dirty = 0
    for key, val in specs.items():
        text = str(val if val is not None else '').strip()
        if text == '' or text == key:
            continue
        counts[group_of(key)] += 1
        if text.count('≥') >= 2 or '∆' in text or (len(text) > 55 and len(re.findall(r'\d', text)) >= 4 and len(re.findall(r'[А-Яа-я]', text)) < 12):
            dirty += 1
    dirty_total += dirty
    blocks = sum(1 for g in GROUPS if counts[g] > 0)
    rows.append((code, len(specs), blocks, counts, len(s.get('qa') or []), dirty))
    if len(specs) == 0:
        empty.append(code)
    elif len(specs) < 4:
        thin.append(code)

lines = []
lines.append('АРТИКУЛ     | хар-к | блоков | ' + ' | '.join(g[:9] for g in GROUPS) + ' | вопросов | склеек')
lines.append('-' * 130)
for r in rows:
    c = r[3]
    lines.append(r[0].ljust(11) + ' | ' + str(r[1]).rjust(5) + ' | ' + str(r[2]).rjust(6) + ' | ' +
                 ' | '.join(str(c[g]).rjust(9) for g in GROUPS) + ' | ' + str(r[4]).rjust(8) + ' | ' + str(r[5]).rjust(6))
lines.append('')
lines.append('ИТОГИ')
lines.append('  без характеристик: ' + str(len(empty)) + (' → ' + ', '.join(empty) if empty else ''))
lines.append('  данных мало (менее 4 полей): ' + str(len(thin)) + (' → ' + ', '.join(thin) if thin else ''))
lines.append('  полный вид (3+ блоков): ' + str(sum(1 for r in rows if r[2] >= 3)))
lines.append('  значений-склеек всего: ' + str(dirty_total))
weak = [r[0] for r in rows if r[2] < 3]
lines.append('  менее 3 блоков: ' + str(len(weak)) + ' -> ' + ', '.join(weak))

report = '\n'.join(lines)
Path('cards-report.txt').write_text(report, encoding='utf-8')
print('\n'.join(lines[-6:]))
