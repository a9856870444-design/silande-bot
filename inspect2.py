import json, re
from pathlib import Path
p = Path('data/pdf_text/_MF893G.txt')
print('=== MF893G, символов:', p.stat().st_size if p.exists() else 0)
if p.exists():
    for line in p.read_text(encoding='utf-8', errors='ignore').split(chr(10)):
        low = line.lower()
        if any(k in low for k in ['плотност','вязкост','прочност','разрыв','адгези','твердост','время','цвет','состав','упаков','банк','стандарт','gb/t']) and len(line.strip()) > 5:
            print('   ', line.strip()[:140])
print('')
print('=== оставшиеся склейки')
db = json.loads(Path('public/mf2158_bot.json').read_text(encoding='utf-8'))
for s in db['sku']:
    for k, v in (s.get('specs') or {}).items():
        t = str(v or '')
        if len(t) > 55 or t.count(chr(8805)) >= 2 or chr(8710) in t:
            print('   ', s.get('sku'), '|', k, '=>', t[:80])
