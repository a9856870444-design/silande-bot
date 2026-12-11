"""Инвентаризация полей для построения фильтра. Запуск: python3 filter_audit.py"""
import json
from collections import Counter
from pathlib import Path

DB = Path('public/mf2158_bot.json')


def main():
    db = json.loads(DB.read_text(encoding='utf-8'))
    skus = db.get('sku', [])

    chem = Counter()
    ptype = Counter()
    comp = Counter()
    purpose = Counter()
    pack = Counter()
    no_chem = []
    no_type = []
    cross = Counter()
    style = Counter()

    for s in skus:
        code = str(s.get('sku'))
        c = str(s.get('chemistry') or '').strip() or '(пусто)'
        t = str(s.get('product_type') or s.get('entity') or s.get('category') or '').strip() or '(пусто)'
        k = str(s.get('component') or '').strip() or '(пусто)'
        chem[c] += 1
        ptype[t] += 1
        comp[k] += 1
        cross[c + ' x ' + t] += 1
        if c == '(пусто)':
            no_chem.append(code)
        if t == '(пусто)':
            no_type.append(code)
        pr = str(s.get('purpose') or '').strip()
        if pr:
            purpose[pr[:60]] += 1
        pk = s.get('packaging')
        if isinstance(pk, list):
            for x in pk:
                pack[str(x)[:28]] += 1
        elif pk:
            pack[str(pk)[:28]] += 1
        sp = s.get('specs') or {}
        for key in sp.keys():
            kl = key.lower()
            if 'шов' in kl or 'модул' in kl:
                style['структурный'] += 1
                break

    def dump(title, counter, limit=30):
        print('')
        print('=== ' + title)
        for k, v in counter.most_common(limit):
            print('   ' + str(k).ljust(46) + str(v))

    print('артикулов: ' + str(len(skus)))
    dump('ГРУППЫ ХИМИИ', chem)
    dump('ТИПЫ ПРОДУКТА', ptype)
    dump('КОМПОНЕНТНОСТЬ', comp)
    dump('НАЗНАЧЕНИЯ', purpose, 20)
    dump('ФАСОВКИ', pack, 20)
    dump('ПАРЫ ХИМИЯ И ТИП', cross, 40)

    print('')
    print('=== пробелы в данных')
    print('   без химии: ' + str(len(no_chem)) + (' -> ' + ', '.join(no_chem) if no_chem else ''))
    print('   без типа продукта: ' + str(len(no_type)) + (' -> ' + ', '.join(no_type) if no_type else ''))


if __name__ == '__main__':
    main()
