"""Сверка калькулятора с паспортными данными. Запуск: python3 calc_audit.py"""
import json
import re
from pathlib import Path

DB = Path('public/mf2158_bot.json')


def density(sku):
    for k, v in (sku.get('specs') or {}).items():
        if 'плотност' in k.lower():
            m = re.search(r'[0-9]+([.,][0-9]+)?', str(v))
            if m:
                d = float(m.group(0).replace(',', '.'))
                if 'кг/м' in str(v):
                    d = d / 1000
                return d
    return 1.3


def ratio(sku):
    for k, v in (sku.get('specs') or {}).items():
        if re.search(r'соотнош|a:b|смешиван|состав смеси', k.lower()):
            m = re.search(r'([0-9]+([.,][0-9]+)?)\s*:\s*([0-9]+([.,][0-9]+)?)', str(v))
            if m:
                return float(m.group(1).replace(',', '.')), float(m.group(3).replace(',', '.')), k, str(v)
    return None


def packs(sku):
    raw = sku.get('packaging')
    items = raw if isinstance(raw, list) else (str(raw).split('·') if raw else [])
    out = []
    for it in items:
        s = str(it).strip()
        if not s:
            continue
        kg = re.search(r'([0-9]+([.,][0-9]+)?)\s*кг', s, re.I)
        if kg:
            out.append((s, float(kg.group(1).replace(',', '.'))))
    return out


def main():
    db = json.loads(DB.read_text(encoding='utf-8'))
    vol_cm3 = (20 / 1000) * (10 / 1000) * 120 * 1e6

    print('ТЕСТОВЫЙ ШОВ: 20 x 10 мм, длина 120 пог. м → ' + str(round(vol_cm3)) + ' см³')
    print('')
    print('ДВУХКОМПОНЕНТНЫЕ')
    for s in db['sku']:
        if str(s.get('component')) != '2К':
            continue
        d = density(s)
        mass = vol_cm3 * d / 1000
        safe = mass * 1.1
        r = ratio(s)
        pk = packs(s)
        print('  ' + str(s.get('sku')))
        print('     плотность: ' + str(round(d, 3)) + ' г/см³ · масса: ' + str(round(mass, 2)) + ' кг · с запасом: ' + str(round(safe, 2)) + ' кг')
        if r is None:
            print('     соотношение: в паспорте не найдено → бот пишет «уточните у технолога»')
        else:
            a, b, key, val = r
            ca = safe * a / (a + b)
            cb = safe * b / (a + b)
            print('     соотношение (' + key + '): ' + val)
            print('     компонент A: ' + str(round(ca, 2)) + ' кг · компонент B: ' + str(round(cb, 2)) + ' кг')
        if len(pk) == 0:
            print('     фасовки в кг не найдены → бот берёт 15 кг')
        else:
            for label, kg in pk:
                print('     фасовка «' + label + '» → упаковок ' + str(int(-(-safe // kg))))

    print('')
    print('ПЕНА И УСАДКА')
    for s in db['sku']:
        if str(s.get('product_type')) != 'Пена':
            continue
        keys = [k for k in (s.get('specs') or {}).keys() if 'усадк' in k.lower()]
        print('  ' + str(s.get('sku')) + ': ' + ('усадка есть — ' + str(s['specs'][keys[0]]) if keys else 'усадки в паспорте нет → бот просит заложить запас вручную'))


if __name__ == '__main__':
    main()
