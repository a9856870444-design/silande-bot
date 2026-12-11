import json
from pathlib import Path

db = json.loads(Path('public/mf2158_bot.json').read_text(encoding='utf-8'))
targets = ['MF962L', 'MF881-25', 'MF2158', 'MF911', 'MF893G']

for s in db['sku']:
    code = str(s.get('sku'))
    if code not in targets:
        continue
    specs = s.get('specs') or {}
    print('=== ' + code + ' | характеристик: ' + str(len(specs)) + ' | вопросов: ' + str(len(s.get('qa') or [])))
    for k, v in specs.items():
        text = str(v if v is not None else '').strip()
        print('   "' + k + '" = ' + (text[:70] if text else 'ПУСТО'))
    print('')
