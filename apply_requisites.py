"""Подстановка реквизитов. Запуск: python3 apply_requisites.py "Название" "ИНН" "ОГРН" "Адрес" ["КПП"]"""
import sys
from pathlib import Path

if len(sys.argv) < 5:
    print('нужно: "название" "ИНН" "ОГРН" "адрес" ["КПП"]')
    raise SystemExit(1)

name, inn, ogrn, addr = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
kpp = sys.argv[5] if len(sys.argv) > 5 else ''

changed = []
for fname in ['public/legal.html', 'public/privacy.html']:
    p = Path(fname)
    s = p.read_text(encoding='utf-8')
    before = s
    s = s.replace('<span class="ph">ООО «Силанде РУС»</span>', name)
    s = s.replace('<span class="ph">__________</span>', inn, 1)
    s = s.replace('<span class="ph">__________</span>', ogrn, 1)
    s = s.replace('<span class="ph">Московская область, г. Подольск, __________</span>', addr)
    s = s.replace('<span class="ph">должность, ФИО</span>', 'генеральный директор')
    if kpp:
        s = s.replace('<b>ИНН:</b> ' + inn, '<b>ИНН:</b> ' + inn + ' · <b>КПП:</b> ' + kpp)
    if s != before:
        p.write_text(s, encoding='utf-8')
        changed.append(fname)

left = 0
for fname in ['public/legal.html', 'public/privacy.html']:
    left += Path(fname).read_text(encoding='utf-8').count('class="ph"')

print('обновлено: ' + (', '.join(changed) if changed else 'нечего'))
print('осталось плейсхолдеров: ' + str(left))
