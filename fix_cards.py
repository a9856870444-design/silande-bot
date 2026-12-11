"""Единая проверка карточек SILANDE.
Запуск: python3 fix_cards.py
Сверяет раскладку характеристик по группам, ловит склейки и карточки без блоков.
"""
import json
import re
from pathlib import Path

DB = Path('public/mf2158_bot.json')
REPORT = Path('cards-report.txt')

GROUPS = [
    'Условия применения',
    'Технологические свойства',
    'Прочность и деформация',
    'Температура и стойкость',
    'Химическая стойкость',
    'Упаковка и хранение',
    'Соответствие',
    'Прочее',
]


def group_of(key):
    kl = key.lower()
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


def is_dirty(value):
    text = str(value or '')
    digits = len(re.findall(r'\d', text))
    letters = len(re.findall(r'[А-Яа-я]', text))
    if text.count('≥') >= 2 or '∆' in text:
        return True
    return len(text) > 55 and digits >= 4 and letters < 12


def main():
    db = json.loads(DB.read_text(encoding='utf-8'))
    rows = []
    mismatches = []
    dirty_total = 0

    for s in db.get('sku', []):
        code = str(s.get('sku'))
        specs = s.get('specs') or {}
        counts = {g: 0 for g in GROUPS}
        valid = 0
        dirty = 0
        for key, val in specs.items():
            text = str(val if val is not None else '').strip()
            if text == '' or text == key:
                continue
            valid += 1
            counts[group_of(key)] += 1
            if is_dirty(text):
                dirty += 1
        total = sum(counts.values())
        if total != valid:
            mismatches.append(code)
        dirty_total += dirty
        blocks = sum(1 for g in GROUPS if counts[g] > 0)
        rows.append((code, len(specs), valid, blocks, counts, len(s.get('qa') or []), dirty))

    wide = 9
    head = 'АРТИКУЛ'.ljust(11) + '| хар-к | блоков | ' + ' | '.join(g[:wide] for g in GROUPS) + ' | вопросов | склеек'
    lines = ['ПРОВЕРКА КАРТОЧЕК · артикулов: ' + str(len(rows)), '', head, '-' * (len(head) + 6)]
    for r in rows:
        lines.append(
            r[0].ljust(11) + '| ' + str(r[1]).rjust(5) + ' | ' + str(r[3]).rjust(6) + ' | ' +
            ' | '.join(str(r[4][g]).rjust(wide) for g in GROUPS) + ' | ' + str(r[5]).rjust(8) + ' | ' + str(r[6]).rjust(6)
        )

    weak = [r[0] for r in rows if r[3] < 3]
    empty = [r[0] for r in rows if r[1] == 0]
    thin = [r[0] for r in rows if 0 < r[1] < 4]

    lines.append('')
    lines.append('ИТОГИ')
    lines.append('  без характеристик: ' + str(len(empty)) + (' -> ' + ', '.join(empty) if empty else ''))
    lines.append('  данных мало (менее 4 полей): ' + str(len(thin)) + (' -> ' + ', '.join(thin) if thin else ''))
    lines.append('  полный вид (3+ блоков): ' + str(sum(1 for r in rows if r[3] >= 3)))
    lines.append('  менее 3 блоков: ' + str(len(weak)) + (' -> ' + ', '.join(weak) if weak else ' нет'))
    lines.append('  значений-склеек: ' + str(dirty_total))
    lines.append('  карточек с расхождением групп и полей: ' + str(len(mismatches)) + (' -> ' + ', '.join(mismatches) if mismatches else ' нет'))
    lines.append('  сумма групп совпадает с числом полей во всех карточках: ' + str('да' if len(mismatches) == 0 else 'НЕТ'))

    report = '\n'.join(lines)
    REPORT.write_text(report, encoding='utf-8')
    print('\n'.join(lines[-9:]))
    print('')
    print('полный отчёт: cards-report.txt')


if __name__ == '__main__':
    main()
