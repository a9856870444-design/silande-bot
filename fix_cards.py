import json
from pathlib import Path

db = json.loads(Path('public/mf2158_bot.json').read_text(encoding='utf-8'))
skus = db['sku']
print('артикулов в базе: ' + str(len(skus)))
for s in skus[:3]:
    print('  ' + str(s.get('sku')) + ' | характеристик: ' + str(len(s.get('specs') or {})) + ' | вопросов: ' + str(len(s.get('qa') or {})) + ' | полей: ' + str(len(s.keys())))
print('всего характеристик: ' + str(sum(len(s.get('specs') or {}) for s in skus)))

CARD = """

/* ===== v14: карточка показывает характеристики всегда ===== */
function buildCardHtml(sku) {
  let h = '<span class="label">Артикул</span><div class="sku-tag">' + esc(sku.sku) + '</div>';
  if (sku.name && sku.name !== sku.sku) h += '<div class="sku-name">' + esc(sku.name) + '</div>';
  [['Тип', sku.product_type], ['Химия', sku.chemistry], ['Компонентность', sku.component], ['Назначение', sku.purpose]].forEach(function (r) {
    if (r[1] && r[1] !== '—') h += '<div class="spec"><span class="k">' + esc(r[0]) + '</span><span class="v">' + esc(r[1]) + '</span></div>';
  });
  if (sku.packaging) {
    const p = Array.isArray(sku.packaging) ? sku.packaging.join(' · ') : sku.packaging;
    if (p && p !== '—') h += '<div class="spec"><span class="k">Фасовка</span><span class="v">' + esc(p) + '</span></div>';
  }
  const groups = specGroups(sku);
  Object.keys(groups).forEach(function (title) {
    const items = groups[title];
    if (items.length === 0) return;
    h += '<details class="panel-section" open><summary><span class="sec-title">' + esc(title) + '</span><span class="sec-count">' + items.length + '</span></summary>';
    items.forEach(function (pair) {
      h += '<div class="panel-row"><span class="k">' + esc(pair[0]) + '</span><span class="v">' + esc(pair[1]) + '</span></div>';
    });
    h += '</details>';
  });
  return h;
}
"""

p = Path('public/app.js')
s = p.read_text(encoding='utf-8')
if 'v14: карточка показывает' not in s:
    p.write_text(s + CARD, encoding='utf-8')
    print('рендер карточки обновлён: характеристики выводятся в ленте')
else:
    print('рендер карточки уже обновлён')
