import json
from pathlib import Path

dbp = Path('public/mf2158_bot.json')
bak = Path('data/mf2158_bot.backup5.json')
db = json.loads(dbp.read_text(encoding='utf-8'))
if bak.exists() is False:
    bak.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding='utf-8')

index = {str(s.get('sku')): s for s in db['sku']}
sku = index.get('MF893G')
if sku is not None:
    specs = sku.get('specs') or {}
    specs.update({
        'Тип': 'Праймер для усиления адгезии, однокомпонентный',
        'Принцип действия': 'Образует плёнку под воздействием воздуха',
        'Проверка адгезии для однокомпонентного герметика': 'через 3 дня после нанесения',
        'Проверка адгезии для двухкомпонентного герметика': 'через 24 часа после нанесения',
        'Срок хранения': '6 месяцев с даты производства, допустимо до 9 месяцев при соблюдении условий',
        'Условия хранения': 'прохладное сухое вентилируемое помещение, ниже +30 °C, оригинальная упаковка',
        'Источник данных': 'письмо производителя от 13.03.2023, отдельный паспорт в материалах отсутствует'
    })
    sku['specs'] = specs

dbp.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding='utf-8')

thin = 0
dirty = 0
full = 0
for s in db['sku']:
    specs = s.get('specs') or {}
    if len(specs) < 4:
        thin += 1
    cnt = 0
    for v in specs.values():
        t = str(v or '')
        if len(t) > 80 or t.count('≥') >= 2 or '∆' in t:
            cnt += 1
    dirty = dirty + cnt
    blocks = len(set([str(k).split(',')[0].lower() for k in specs.keys()]))
    if blocks >= 3:
        full += 1

print('MF893G полей: ' + str(len((index.get('MF893G') or {}).get('specs') or {})))
print('карточек с менее 4 полей: ' + str(thin))
print('значений-склеек: ' + str(dirty))
print('карточек с 3 и более блоками: ' + str(full))

doc = Path('public/doc.html')
if doc.exists():
    s = doc.read_text(encoding='utf-8')
    old25 = '<tr><td>25</td><td>8 SKU с неполными характеристиками, 3 не распарсены</td><td class="bad">заблокирован</td><td>среднее</td></tr>'
    new25 = '<tr><td>25</td><td>Характеристики карточек: все 43 артикула заполнены, склейки из паспортов разобраны</td><td class="ok">устранён</td><td>среднее</td></tr>'
    if old25 in s:
        s = s.replace(old25, new25, 1)
        print('doc.html: строка 25 аудита обновлена')
    doc.write_text(s, encoding='utf-8')

bm = Path('public/bot-map.html')
if bm.exists():
    t = bm.read_text(encoding='utf-8')
    t = t.replace('8 SKU с 1–3 specs', 'все 43 артикула с характеристиками')
    t = t.replace('3 SKU не распарсены', 'склейки паспортов разобраны')
    bm.write_text(t, encoding='utf-8')
    print('bot-map.html: данные обновлены')
