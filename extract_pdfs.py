import re
import sys
from pathlib import Path

ROOT = Path('/Users/alena170784/Downloads/Gflex/Силанде РУС/RU')
OUT = Path('data/pdf_text')
OUT.mkdir(parents=True, exist_ok=True)

def read_pdf(p):
    try:
        import pdfplumber
        text = []
        with pdfplumber.open(str(p)) as doc:
            for page in doc.pages:
                t = page.extract_text() or ''
                text.append(t)
                if sum(len(x) for x in text) > 20000:
                    break
        return '\n'.join(text)
    except Exception:
        pass
    try:
        import pypdf
        r = pypdf.PdfReader(str(p))
        return '\n'.join([(pg.extract_text() or '') for pg in r.pages[:8]])
    except Exception:
        return ''

if ROOT.exists() is False:
    print('нет папки: ' + str(ROOT))
    sys.exit(1)

pdfs = sorted([p for p in ROOT.rglob('*') if p.suffix.lower() == '.pdf'])
print('найдено pdf: ' + str(len(pdfs)))

rows = []
ART = re.compile(r'(MF\s?-?\d{3,4}[A-Z]{0,3}(?:-\d{2})?|ZY\s?\d{3}G)', re.I)

for i, p in enumerate(pdfs):
    text = read_pdf(p)
    safe = re.sub(r'[^A-Za-z0-9_.-]+', '_', p.stem)[:60]
    if len(text) > 0:
        (OUT / (safe + '.txt')).write_text(text, encoding='utf-8')
    codes = sorted(set([m.group(1).upper().replace(' ', '').replace('-', '-') for m in ART.finditer(text)]))
    rows.append((p.name, len(text), ','.join(codes[:6])))
    if i % 10 == 0:
        print('  обработано: ' + str(i) + '/' + str(len(pdfs)))

import csv
with Path('data/pdf_index.csv').open('w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f, delimiter=';')
    w.writerow(['файл', 'символов', 'артикулы'])
    for r in rows:
        w.writerow(r)

print('')
print('файл;символов;артикулы')
for r in rows[:40]:
    print(r[0] + ';' + str(r[1]) + ';' + r[2])
print('')
print('индекс: data/pdf_index.csv · текст: data/pdf_text/')
