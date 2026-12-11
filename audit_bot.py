"""Аудит бота. Запуск: python3 audit_bot.py [--soft]
Код возврата 1, если есть долги. --soft не падает."""
import json
import re
import sys
from pathlib import Path

APP = Path('public/app.js')
DB = Path('public/mf2158_bot.json')

HELPERS = {'esc', 'norm', 'addMsg', 'addKB', 'clearChat', 'clearPanel', 'crumbs', 'start',
           'isDesktop', 'logSearch', 'uniqValues', 'filterCrumbs', 'specGroups', 'pager',
           'parseDensity', 'parsePack', 'toggleFav', 'toggleCompare', 'buildCardHtml',
           'buildPanelHtml', 'row', 'init', 'function'}


def parse(src):
    parts = re.split(r'\n(?=function )', src)
    screens = {}
    for part in parts:
        m = re.match(r'function ([A-Za-z_][A-Za-z0-9_]*)\(', part)
        if m is None:
            continue
        name = m.group(1)
        calls = set(re.findall(r'([A-Za-z_][A-Za-z0-9_]*)\s*\(', part))
        calls |= set(re.findall(r'action:\s*([A-Za-z_][A-Za-z0-9_]*)', part))
        calls.discard(name)
        calls.discard('function')
        screens[name] = {
            'calls': calls,
            'has_menu': 'mainMenu' in calls or "action: mainMenu" in part,
            'has_back': "cls: 'back'" in part,
            'has_kb': 'addKB(' in part,
        }
    return screens


def walk(screens, start):
    seen, queue = {start}, [start]
    while queue:
        cur = queue.pop(0)
        node = screens.get(cur)
        if node is None:
            continue
        for nxt in node['calls']:
            if nxt in screens and nxt not in seen:
                seen.add(nxt)
                queue.append(nxt)
    return seen


def main():
    soft = '--soft' in sys.argv
    src = APP.read_text(encoding='utf-8')
    screens = parse(src)
    db = json.loads(DB.read_text(encoding='utf-8'))
    skus = db.get('sku', [])

    funcs = set(screens.keys())
    reached = walk(screens, 'mainMenu')
    renders = {f for f in funcs - HELPERS if screens[f]['has_kb']}
    dead = sorted(renders - reached)
    no_exit = sorted(f for f in renders if not screens[f]['has_menu'] and not screens[f]['has_back'])

    block = re.search(r'var IND_MAP = \{(.*?)\n\};', src, re.S)
    nodes = []
    if block is not None:
        for m in re.finditer(r"'[^']+':\s*\[(.*?)\]", block.group(1), re.S):
            for x in re.findall(r"'([^']+)'", m.group(1)):
                if x not in nodes:
                    nodes.append(x)

    apps, types, chem, comp = {}, {}, {}, {}
    few_qa, no_comp = [], []
    total_qa = 0
    for s in skus:
        code = str(s.get('sku'))
        for a in (s.get('application') or []):
            apps[a] = apps.get(a, 0) + 1
        types[s.get('product_type') or 'нет'] = types.get(s.get('product_type') or 'нет', 0) + 1
        chem[s.get('chemistry') or 'нет'] = chem.get(s.get('chemistry') or 'нет', 0) + 1
        c = s.get('component') or '—'
        comp[c] = comp.get(c, 0) + 1
        if c == '—':
            no_comp.append(code)
        qa = s.get('qa') or []
        total_qa += len(qa)
        if len(qa) < 11:
            few_qa.append(code + ' (' + str(len(qa)) + ')')

    orphans = [a for a in apps if a not in nodes]
    empty_nodes = [n for n in nodes if n not in apps]

    debts = 0
    out = []
    out.append('АУДИТ БОТА · артикулов ' + str(len(skus)) + ' · вопросов ' + str(total_qa) + ' · экранов ' + str(len(renders)))
    out.append('')
    out.append('ДОЛГИ')
    for title, items in [
        ('недостижимые экраны', dead),
        ('экраны без выхода', no_exit),
        ('узлы базы вне дерева', orphans),
        ('узлы дерева без артикулов', empty_nodes),
        ('карточки без компонентности', no_comp),
        ('карточки с менее 11 вопросами', few_qa),
    ]:
        debts += len(items)
        out.append('  ' + title + ': ' + str(len(items)) + (' -> ' + ', '.join(items) if items else ' нет'))
    out.append('')
    out.append('СПРАВОЧНИКИ')
    for title, counter in [('тип', types), ('основа', chem), ('компонентность', comp)]:
        out.append('  ' + title + ': ' + ', '.join(k + ' ' + str(v) for k, v in sorted(counter.items(), key=lambda x: -x[1])))
    out.append('')
    out.append('ИТОГ: ' + ('долгов нет' if debts == 0 else 'долгов ' + str(debts)))

    print('\n'.join(out))
    if debts > 0 and soft is False:
        sys.exit(1)


if __name__ == '__main__':
    main()
