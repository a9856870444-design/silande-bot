"""Забирает реквизиты с сайта и подставляет в legal.html и privacy.html."""
import re
import urllib.request
from pathlib import Path

URL = 'https://silande.ru/company/requisites/'


def fetch_text(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=20) as r:
        raw = r.read().decode('utf-8', errors='ignore')
    raw = re.sub(r'(?s)<(script|style).*?</\1>', ' ', raw)
    raw = re.sub(r'(?s)<[^>]+>', '\n', raw)
    raw = raw.replace('&nbsp;', ' ').replace('&laquo;', '«').replace('&raquo;', '»').replace('&amp;', '&')
    return raw


def grab(pattern, text, flags=0):
    m = re.search(pattern, text, flags)
    return m.group(1).strip() if m else ''


def main():
    text = fetch_text(URL)
    flat = ' '.join([x.strip() for x in text.split('\n') if x.strip()])

    inn = grab(r'ИНН[:\s]*([0-9]{10,12})', flat)
    ogrn = grab(r'ОГРН[:\s]*([0-9]{13,15})', flat)
    kpp = grab(r'КПП[:\s]*([0-9]{9})', flat)
    name = grab(r'((?:ООО|АО|ПАО|ЗАО)\s*[«"]?[А-ЯA-Z][^,;.]{2,70})', flat)
    addr = grab(r'Адрес[:\s]*([^|]{15,140}?(?:стр\.\s*\d+|д\.\s*\d+))', flat, re.I)

    print('найдено на сайте:')
    print('  название: ' + (name if name else 'НЕ НАЙДЕНО'))
    print('  ИНН: ' + (inn if inn else 'НЕ НАЙДЕНО'))
    print('  ОГРН: ' + (ogrn if ogrn else 'НЕ НАЙДЕНО'))
    print('  КПП: ' + (kpp if kpp else 'не указан'))
    print('  адрес: ' + (addr if addr else 'НЕ НАЙДЕНО'))

    if inn == '' and ogrn == '':
        print('')
        print('в тексте страницы нет ИНН и ОГРН — печатаю подходящие строки:')
        for line in text.split('\n'):
            if any(k in line for k in ['ИНН', 'ОГРН', 'КПП', 'ООО', 'Юридическ']):
                print('  ' + line.strip()[:140])
        return

    changed = []
    for fname in ['public/legal.html', 'public/privacy.html']:
        p = Path(fname)
        s = p.read_text(encoding='utf-8')
        before = s
        if name:
            s = s.replace('<span class="ph">ООО «Силанде РУС»</span>', name)
        if inn:
            s = s.replace('<span class="ph">__________</span>', inn, 1)
        if ogrn:
            s = s.replace('<span class="ph">__________</span>', ogrn, 1)
        if addr:
            s = s.replace('<span class="ph">Московская область, г. Подольск, __________</span>', addr)
            s = s.replace('<span class="ph">__________</span>', addr, 1)
        if kpp:
            s = s.replace('<b>ИНН:</b> ' + inn, '<b>ИНН:</b> ' + inn + ' · <b>КПП:</b> ' + kpp, 1)
        s = s.replace('<span class="ph">должность, ФИО</span>', 'генеральный директор')
        if s != before:
            p.write_text(s, encoding='utf-8')
            changed.append(fname)

    left = 0
    for fname in ['public/legal.html', 'public/privacy.html']:
        left += Path(fname).read_text(encoding='utf-8').count('class="ph"')
    print('')
    print('обновлено: ' + (', '.join(changed) if changed else 'нечего'))
    print('осталось плейсхолдеров: ' + str(left))


if __name__ == '__main__':
    main()
