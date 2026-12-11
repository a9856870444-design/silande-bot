import json
from pathlib import Path

dbp = Path('public/mf2158_bot.json')
bak = Path('data/mf2158_bot.backup4.json')
db = json.loads(dbp.read_text(encoding='utf-8'))
if bak.exists() is False:
    bak.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding='utf-8')

REPLACE = {
 'MF860': {
   'Относительное удлинение при разрыве, %': None,
   'Удлинение при разрыве при 23 °C, %': 'не менее 400, факт 450 · GB/T 13477.8',
   'Удлинение при разрыве при -20 °C, %': 'не менее 300, факт 380 · GB/T 13477.8'
 },
 'MF899F': {
   'Адгезия после очистки очищающими средствами': None,
   'Адгезия после очистки, изменение ΔX': 'требование не менее 0,75, факт 0,91',
   'Адгезия после очистки, когезионное разрушение': 'требование не менее 90 %, факт 100 %',
   'Прочность на разрыв': None,
   'Прочность на разрыв, изменение ΔX': 'требование не менее 0,75, факт 0,88',
   'Механическая усталость': None,
   'Механическая усталость, изменение ΔX': 'требование не менее 0,75, факт 1,08',
   'Механическая усталость, когезионное разрушение': 'требование не менее 90 %, факт 100 %',
   'Стойкость к щелочам, дней': 'не менее 3 дней без разбухания и трещин, контроль до 30 дней'
 },
 'MF911D': {
   'При 23С': None,
   'Прочность на разрыв при 23 °C, МПа': 'не менее 1,5, факт 2,10 · GB/T 528',
   'Растяжение при разрыве при 23 °C, %': 'не менее 150, факт 370 · GB/T 528',
   'Изменение через 7дн.при 280С': None,
   'Изменение прочности и удлинения после 7 дней при 280 °C': 'требование не менее 75 %, факт 85 % и 110 % · GB/T 528'
 },
 'MF4101': {
   'Фасовка': 'Лента 1 мм × 8 мм × 30 м, иная упаковка по запросу'
 },
 'MF962L': {
   'Стандарты': 'GB/T 13354, 2794, 531.1, 528, 1692, 1695, 10297'
 }
}

index = {str(s.get('sku')): s for s in db['sku']}
report = []
for code, mapping in REPLACE.items():
    sku = index.get(code)
    if sku is None:
        report.append(code + ': нет в базе')
        continue
    specs = sku.get('specs') or {}
    for key, value in mapping.items():
        if value is None:
            if key in specs:
                del specs[key]
        else:
            specs[key] = value
    sku['specs'] = specs
    report.append(code + ': ' + str(len(specs)) + ' полей')

dbp.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding='utf-8')
print('\n'.join(report))

print('')
print('=== MF893G полный текст паспорта')
p = Path('data/pdf_text/_MF893G.txt')
if p.exists():
    print(p.read_text(encoding='utf-8', errors='ignore'))
else:
    print('файл не найден')
