"""Нормализация применений и типов продукта. Запуск: python3 build_facets.py"""
import json
from collections import Counter
from pathlib import Path

DB = Path('public/mf2158_bot.json')

STRUCT = ['MF899', 'MF899-25', 'MF899F', 'MF899T', 'MF889', 'MF889A', 'MF889F']
GLASS = ['MF840', 'MF881', 'MF881D', 'MF881F', 'MF882', 'MF883', 'MF910', 'MF910H', 'MF910S', 'MF910SG', 'MF910G']
ROAD = ['MF860', 'MF896', 'MF896L', 'MF898', 'MF911', 'MF911D']
HEAT = ['MF280', 'MF285', 'MF881F']
SAN = ['MF897', 'MF936']
STONE = ['MF870']
ELEC = ['MF961', 'MF962L', 'MF930']
IND = ['MF1509', 'MF1602']
FOAM = ['MF2158']
BUTYL = ['MF4101', 'MF910G']
PRIMER = ['MF893G', 'ZY893G']

TYPE_BY_CODE = {'MF2158': 'Пена', 'MF870': 'Клей', 'MF1509': 'Клей', 'MF1602': 'Клей',
                'MF893G': 'Праймер', 'ZY893G': 'Праймер', 'MF2128': 'Покрытие', 'MF850': 'Покрытие'}


def apps_for(s):
    code = str(s.get('sku'))
    text = (str(s.get('purpose') or '') + ' ' + str(s.get('name') or '')).lower()
    chem = str(s.get('chemistry') or '').lower()
    specs = ' '.join([str(k).lower() for k in (s.get('specs') or {}).keys()])
    out = []

    if code in FOAM or 'пенообраз' in text or 'вспениван' in specs:
        out.append('Монтажные швы и уплотнение')
    if code in PRIMER:
        out.append('Подготовка поверхности')
    if code in STRUCT or 'структурн' in text or 'etag' in specs or '100/50' in text:
        out.append('Структурное остекление и фасады')
    if code in GLASS or 'стеклопакет' in text:
        out.append('Стеклопакеты и вторичный контур')
    if code in ROAD or 'дорог' in text or 'мост' in text or 'аэродром' in text or 'тоннел' in text:
        out.append('Дороги, мосты, инфраструктура')
    if code in HEAT or 'огнезащ' in text or 'термо' in text or 'высокотемператур' in text:
        out.append('Огнезащита и термостойкость')
    if code in SAN or 'противогриб' in text or 'санитар' in text or 'аквариум' in text or 'бассейн' in text:
        out.append('Санитарные зоны')
    if code in STONE or 'камень' in text:
        out.append('Камень и облицовка')
    if code in ELEC or 'электрон' in text or 'прибор' in text or 'панел' in text or 'корпус' in text:
        out.append('Электроника и приборы')
    if 'антикорроз' in text:
        out.append('Покрытия и защита')
    if chem == 'ms-полимер' or code in IND or 'промышл' in text or 'авто' in text or 'вагон' in text:
        out.append('Промышленность и транспорт')
    if chem == 'бутил' or code in BUTYL or 'бутил' in text:
        out.append('Бутиловые системы')

    uniq = []
    for x in out:
        if x not in uniq:
            uniq.append(x)
    return uniq if uniq else ['Общестроительные работы']


def main():
    db = json.loads(DB.read_text(encoding='utf-8'))
    dist = Counter()
    types = Counter()
    lists = {}

    for s in db.get('sku', []):
        code = str(s.get('sku'))
        s['application'] = apps_for(s)
        t = TYPE_BY_CODE.get(code) or str(s.get('product_type') or '').strip() or 'Не указан'
        s['product_type'] = t
        types[t] += 1
        for a in s['application']:
            dist[a] += 1
            lists.setdefault(a, []).append(code)

    DB.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding='utf-8')

    print('ТИПЫ ПРОДУКТА')
    for k, v in types.most_common():
        print('  ' + str(v).rjust(3) + '  ' + k)
    print('')
    print('УЗЛЫ ПРИМЕНЕНИЯ')
    for k, v in dist.most_common():
        print('  ' + str(v).rjust(3) + '  ' + k + '  ->  ' + ', '.join(lists[k]))


if __name__ == '__main__':
    main()
