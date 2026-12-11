'use strict';
/* SILANDE WebApp v3 — единая реализация без дублей */

const PAGE = 8;
let DB = null;
let CURRENT = null;
let LEAD_TYPE = 'webapp';
const NAV = [];
const FAV = JSON.parse(localStorage.getItem('fav') || '[]');
const COMPARE = [];

const chat = document.getElementById('chat');
const panel = document.getElementById('panel');
const status = document.getElementById('status');

const CYR = { 'М': 'M', 'Ф': 'F', 'А': 'A', 'В': 'B', 'С': 'C', 'Е': 'E', 'Н': 'H', 'К': 'K', 'Р': 'P', 'О': 'O', 'Т': 'T', 'Х': 'X', 'У': 'Y', 'З': 'Z' };

function norm(s) {
  return String(s === undefined || s === null ? '' : s)
    .toUpperCase()
    .split('')
    .map(function (ch) { return CYR[ch] || ch; })
    .join('')
    .replace(/[\s\-_/\\.,()]/g, '');
}

function esc(v) {
  return String(v === undefined || v === null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function isDesktop() { return window.matchMedia('(min-width: 860px)').matches; }

function crumbs() {
  if (NAV.length < 2) return '';
  return '<div style="font-family:var(--mono,monospace);font-size:10px;color:var(--text-faint,#666);margin-bottom:8px">' + NAV.map(esc).join(' / ') + '</div>';
}

function start(name, trail) {
  clearChat();
  clearPanel();
  CURRENT = null;
  NAV.length = 0;
  (trail || ['Меню']).forEach(function (t) { NAV.push(t); });
  if (name) NAV.push(name);
}

function addMsg(html, sender) {
  const d = document.createElement('div');
  d.className = 'msg ' + (sender || 'bot');
  d.innerHTML = html;
  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;
  return d;
}

function addKB(buttons, grid) {
  const kb = document.createElement('div');
  kb.className = 'kb' + (grid ? ' grid2' : '');
  buttons.forEach(function (b) {
    const btn = document.createElement('button');
    btn.className = 'btn ' + (b.cls || '');
    btn.textContent = b.text;
    btn.addEventListener('click', b.action);
    kb.appendChild(btn);
  });
  chat.appendChild(kb);
  chat.scrollTop = chat.scrollHeight;
  return kb;
}

function clearChat() { chat.innerHTML = ''; }

function clearPanel() {
  panel.innerHTML = '<div class="panel-empty"><span class="line">// no selection</span><span class="line">Выберите SKU — карточка появится здесь.</span></div>';
}

function logSearch(q, found, sku) {
  try {
    fetch('/api/search', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ q: q, found: found, sku: sku || '' })
    }).catch(function () {});
  } catch (e) {}
}

function notFound(q) {
  logSearch(q, false, '');
  start('Не найдено', ['Меню', 'Поиск']);
  addMsg(crumbs() + '<span class="label">Not found</span>По запросу «' + esc(q) + '» ничего не найдено.');
  addKB([
    { text: 'Оставить заявку технологу', action: function () { LEAD_TYPE = 'tech'; leadForm({ question: 'Не найден артикул: ' + q }); }, cls: 'cta' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function smartSearch(q) {
  if (q.length < 2) { notFound(q); return; }
  const n = norm(q);
  let hit = DB.sku.filter(function (s) { return norm(s.sku) === n; })[0];
  if (hit) { logSearch(q, true, hit.sku); showCard(hit); return; }
  hit = DB.sku.filter(function (s) { return norm(s.sku).indexOf(n) >= 0; })[0];
  if (hit) { logSearch(q, true, hit.sku); showCard(hit); return; }
  hit = DB.sku.filter(function (s) { return norm(s.name).indexOf(n) >= 0; })[0];
  if (hit) { logSearch(q, true, hit.sku); showCard(hit); return; }
  hit = DB.sku.filter(function (s) {
    return Object.keys(s.specs || {}).some(function (k) { return norm(k).indexOf(n) >= 0; });
  })[0];
  if (hit) { logSearch(q, true, hit.sku); showCard(hit); return; }
  const qaSku = DB.sku.filter(function (s) {
    return (s.qa || []).some(function (x) { return norm(x.q).indexOf(n) >= 0; });
  })[0];
  if (qaSku) {
    const qq = qaSku.qa.filter(function (x) { return norm(x.q).indexOf(n) >= 0; })[0];
    logSearch(q, true, qaSku.sku);
    showQA(qq, qaSku);
    return;
  }
  notFound(q);
}

function mainMenu() {
  start(null, []);
  addMsg(crumbs() + '<span class="label">SILANDE / Catalog</span>Введите артикул или вопрос:');

  const input = document.createElement('input');
  input.className = 'search-input';
  input.placeholder = 'MF2158, плотность, температура, для стекла...';
  input.autocomplete = 'off';

  const dd = document.createElement('div');
  dd.className = 'suggestions';
  dd.style.display = 'none';

  const hints = [];
  DB.sku.forEach(function (s) {
    hints.push({ type: 'sku', text: s.sku, sku: s });
    Object.keys(s.specs || {}).forEach(function (k) { hints.push({ type: 'spec', text: k, sku: s }); });
    (s.qa || []).forEach(function (x) { hints.push({ type: 'qa', text: x.q, sku: s, qa: x }); });
  });

  input.addEventListener('input', function () {
    const val = norm(input.value);
    if (val.length === 0) { dd.style.display = 'none'; return; }
    const m = hints.filter(function (h) { return norm(h.text).indexOf(val) >= 0; }).slice(0, 8);
    if (m.length === 0) { dd.style.display = 'none'; return; }
    dd.innerHTML = '';
    m.forEach(function (h) {
      const it = document.createElement('div');
      it.className = 'suggestion-item';
      it.textContent = h.text;
      it.addEventListener('click', function () {
        input.value = h.text;
        dd.style.display = 'none';
        if (h.type === 'qa') showQA(h.qa, h.sku);
        else showCard(h.sku);
      });
      dd.appendChild(it);
    });
    dd.style.display = 'block';
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { dd.style.display = 'none'; smartSearch(input.value.trim()); }
  });

  chat.appendChild(input);
  chat.appendChild(dd);
  setTimeout(function () { input.focus(); }, 100);

  const groups = [
    { title: 'Инструмент', items: [
      { text: 'Подбор по параметрам', action: paramScreen },
      { text: 'Калькулятор расхода', action: function () { calcScreen(null); } },
      { text: 'Связаться с технологом', action: function () { LEAD_TYPE = 'tech'; technologistScreen(); } },
      { text: 'Образец / прайс', action: function () { LEAD_TYPE = 'price'; sampleScreen(); } }
    ]},
    { title: 'Каталог', items: [
      { text: 'Каталог по химии', action: categoryScreen },
      { text: 'Q&A по артикулам', action: qaScreen }
    ]},
    { title: 'Документы и компания', items: [
      { text: 'Документация (TDS/MSDS)', action: docsScreen },
      { text: 'О компании и опыт', action: aboutScreen }
    ]},
    { title: 'Моё', items: [
      { text: 'Избранное (' + FAV.length + ')', action: showFav },
      { text: 'Сравнение (' + COMPARE.length + ')', action: compareScreen },
      { text: 'Помощь', action: showHelp }
    ]}
  ];

  groups.forEach(function (g) {
    const det = document.createElement('details');
    det.className = 'menu-group';
    const sum = document.createElement('summary');
    sum.className = 'menu-group-title';
    sum.textContent = g.title;
    det.appendChild(sum);
    const kb = document.createElement('div');
    kb.className = 'kb';
    g.items.forEach(function (b) {
      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.textContent = b.text;
      btn.addEventListener('click', b.action);
      kb.appendChild(btn);
    });
    det.appendChild(kb);
    chat.appendChild(det);
  });

  const cta = document.createElement('button');
  cta.className = 'btn cta';
  cta.textContent = 'Оставить заявку менеджеру';
  cta.addEventListener('click', function () { LEAD_TYPE = 'webapp'; leadForm({}); });
  chat.appendChild(cta);
  chat.scrollTop = chat.scrollHeight;
}

function specGroups(sku) {
  const groups = {
    'Основное': [],
    'Технические характеристики': [],
    'Температура и стойкость': [],
    'Условия применения': [],
    'Упаковка и хранение': [],
    'Соответствие': []
  };
  Object.entries(sku.specs || {}).forEach(function (pair) {
    const k = pair[0];
    const v = pair[1];
    const s = String(v === undefined || v === null ? '' : v).trim();
    if (s.length === 0 || s === k) return;
    if (s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') return;
    const kl = k.toLowerCase();
    if (/температур|термо|мороз|уф|стойкост|огнестойк|класс/.test(kl)) groups['Температура и стойкость'].push(pair);
    else if (/время|жизн|отвержд|высыхан|расход|скорость/.test(kl)) groups['Условия применения'].push(pair);
    else if (/упаков|хранен|фасов|срок|вес|масса|объем|объём|банка|туба|картридж/.test(kl)) groups['Упаковка и хранение'].push(pair);
    else if (/rohs|reach|гост|стандарт|сертифик|iso|gb/.test(kl)) groups['Соответствие'].push(pair);
    else groups['Технические характеристики'].push(pair);
  });
  return groups;
}

function buildCardHtml(sku) {
  let h = '<span class="label">SKU</span><div class="sku-tag">' + esc(sku.sku) + '</div>';
  if (sku.name && sku.name !== sku.sku) h += '<div class="sku-name">' + esc(sku.name) + '</div>';
  const rows = [
    ['Тип', sku.product_type],
    ['Химия', sku.chemistry],
    ['Компонентность', sku.component],
    ['Назначение', sku.purpose]
  ];
  rows.forEach(function (r) {
    if (r[1] && r[1] !== '—') h += '<div class="spec"><span class="k">' + esc(r[0]) + '</span><span class="v">' + esc(r[1]) + '</span></div>';
  });
  if (sku.packaging) {
    const p = Array.isArray(sku.packaging) ? sku.packaging.join(' · ') : sku.packaging;
    if (p && p !== '—') h += '<div class="spec"><span class="k">Фасовка</span><span class="v">' + esc(p) + '</span></div>';
  }
  return h;
}

function buildPanelHtml(sku) {
  let h = '<div class="panel-title">' + esc(sku.sku) + '</div>';
  if (sku.name && sku.name !== sku.sku) h += '<div class="panel-sub">' + esc(sku.name) + '</div>';
  const groups = specGroups(sku);
  Object.keys(groups).forEach(function (title) {
    const items = groups[title];
    if (items.length === 0) return;
    h += '<details class="panel-section" open><summary><span class="sec-title">' + esc(title) + '</span><span class="sec-count">(' + items.length + ')</span></summary>';
    items.forEach(function (pair) {
      h += '<div class="panel-row"><span class="k">' + esc(pair[0]) + '</span><span class="v">' + esc(pair[1]) + '</span></div>';
    });
    h += '</details>';
  });
  return h;
}

function showCard(sku) {
  CURRENT = sku.sku;
  start(sku.sku, ['Меню', 'Карточка']);
  addMsg(crumbs() + buildCardHtml(sku));
  if (isDesktop()) panel.innerHTML = buildPanelHtml(sku);

  addKB([
    { text: 'Оставить заявку', action: function () { LEAD_TYPE = 'webapp'; leadForm({ sku: sku.sku, question: sku.name || '' }); }, cls: 'cta' },
    { text: 'Калькулятор расхода', action: function () { calcScreen(sku.sku); } },
    { text: 'Поделиться', action: function () {
        const url = window.location.origin + window.location.pathname + '?start=' + sku.sku;
        if (navigator.share) navigator.share({ title: sku.sku, url: url });
        else { navigator.clipboard.writeText(url); addMsg('Ссылка скопирована: ' + esc(url)); }
      } },
    { text: 'Сравнить', action: function () { toggleCompare(sku.sku); compareScreen(); } },
    { text: 'Технолог', action: function () { LEAD_TYPE = 'tech'; technologistScreen(sku.sku); } },
    { text: 'К списку', action: function () { skuList(sku.chemistry || 'Прочее', 0); }, cls: 'back' }
  ]);

  const det = document.createElement('details');
  det.className = 'menu-group';
  det.innerHTML = '<summary class="menu-group-title">Ещё</summary>';
  const kb = document.createElement('div');
  kb.className = 'kb';
  [
    { t: (FAV.indexOf(sku.sku) === -1 ? 'В избранное' : 'Убрать из избранного'), a: function () { toggleFav(sku.sku); showCard(sku); } },
    { t: 'Копировать артикул', a: function () { navigator.clipboard.writeText(sku.sku); addMsg('Артикул ' + esc(sku.sku) + ' скопирован.'); } },
    { t: 'Документы по артикулу', a: function () { docsShow(sku); } },
    { t: 'Подбор по параметрам', a: paramScreen },
    { t: 'Образец / прайс', a: function () { LEAD_TYPE = 'price'; sampleScreen(sku.sku); } }
  ].forEach(function (b) {
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.textContent = b.t;
    btn.addEventListener('click', b.a);
    kb.appendChild(btn);
  });
  det.appendChild(kb);
  chat.appendChild(det);
  chat.scrollTop = chat.scrollHeight;
}

function toggleFav(code) {
  const i = FAV.indexOf(code);
  if (i === -1) FAV.push(code); else FAV.splice(i, 1);
  localStorage.setItem('fav', JSON.stringify(FAV));
}

function toggleCompare(code) {
  const i = COMPARE.indexOf(code);
  if (i >= 0) { COMPARE.splice(i, 1); return; }
  if (COMPARE.length < 3) COMPARE.push(code);
}

function pager(items, page, screenFn, label) {
  const pages = Math.max(1, Math.ceil(items.length / PAGE));
  const cur = Math.min(Math.max(page, 0), pages - 1);
  const slice = items.slice(cur * PAGE, cur * PAGE + PAGE);
  addMsg('<span class="label">' + esc(label) + '</span>Страница ' + (cur + 1) + ' из ' + pages + ' · всего ' + items.length);
  const btns = slice.map(function (it) {
    return { text: it.title, action: it.action };
  });
  if (cur > 0) btns.push({ text: 'Назад', action: function () { screenFn(cur - 1); }, cls: 'back' });
  if (cur < pages - 1) btns.push({ text: 'Далее', action: function () { screenFn(cur + 1); } });
  addKB(btns);
}

function categoryScreen() {
  start('Каталог по химии');
  addMsg(crumbs() + '<span class="label">Catalog</span>Каталог по химии. Выберите категорию:');
  const cats = [];
  DB.sku.forEach(function (s) {
    const c = s.chemistry || 'Прочее';
    if (cats.indexOf(c) === -1) cats.push(c);
  });
  const btns = cats.map(function (c) {
    const n = DB.sku.filter(function (s) { return (s.chemistry || 'Прочее') === c; }).length;
    return { text: c + ' (' + n + ')', action: function () { skuList(c, 0); } };
  });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns, true);
}

function skuList(cat, page) {
  start(cat, ['Меню', 'Каталог', cat]);
  const items = DB.sku.filter(function (s) { return (s.chemistry || 'Прочее') === cat; });
  addMsg(crumbs());
  pager(items.map(function (s) {
    return { title: s.sku + (s.name && s.name !== s.sku ? ' — ' + s.name : ''), action: function () { showCard(s); } };
  }), page || 0, function (p) { skuList(cat, p); }, cat + ' / ' + items.length + ' SKU');
  addKB([{ text: 'К категориям', action: categoryScreen, cls: 'back' }, { text: 'В меню', action: mainMenu, cls: 'back' }]);
}

function paramScreen() {
  start('Подбор');
  addMsg(crumbs() + '<span class="label">Подбор / Шаг 1</span>Выберите химию:');
  const cats = [];
  DB.sku.forEach(function (s) {
    if (s.chemistry && cats.indexOf(s.chemistry) === -1) cats.push(s.chemistry);
  });
  const btns = cats.map(function (c) {
    const n = DB.sku.filter(function (s) { return s.chemistry === c; }).length;
    return { text: c + ' (' + n + ')', action: function () { paramComponent(c); } };
  });
  btns.push({ text: 'Все химии (' + DB.sku.length + ')', action: function () { paramComponent(null); } });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns, true);
}

function paramComponent(chem) {
  start('Подбор', ['Меню', 'Подбор', chem || 'Все химии']);
  const base = chem === null ? DB.sku : DB.sku.filter(function (s) { return s.chemistry === chem; });
  addMsg(crumbs() + '<span class="label">Подбор / Шаг 2</span>Компонентность:');
  const comps = [];
  base.forEach(function (s) {
    if (s.component && s.component !== '—' && comps.indexOf(s.component) === -1) comps.push(s.component);
  });
  const btns = comps.map(function (c) {
    const n = base.filter(function (s) { return s.component === c; }).length;
    return { text: c + ' (' + n + ')', action: function () { paramResult(chem, c); } };
  });
  btns.push({ text: 'Любая (' + base.length + ')', action: function () { paramResult(chem, null); } });
  btns.push({ text: 'Назад', action: paramScreen, cls: 'back' });
  addKB(btns, true);
}

function paramResult(chem, comp) {
  start('Подбор', ['Меню', 'Подбор', chem || 'Все химии']);
  let list = DB.sku;
  if (chem !== null) list = list.filter(function (s) { return s.chemistry === chem; });
  if (comp !== null) list = list.filter(function (s) { return s.component === comp; });
  addMsg(crumbs() + '<span class="label">Подбор / Результат</span>Найдено: ' + list.length + ' SKU');
  if (list.length === 0) {
    addKB([
      { text: 'Оставить заявку технологу', action: function () { LEAD_TYPE = 'tech'; leadForm({ question: 'Подбор: ' + (chem || 'любая химия') + ', ' + (comp || 'любая компонентность') }); }, cls: 'cta' },
      { text: 'Начать заново', action: paramScreen, cls: 'back' }
    ]);
    return;
  }
  const btns = list.map(function (s) {
    return { text: s.sku + (s.purpose ? ' — ' + s.purpose : ''), action: function () { showCard(s); } };
  });
  btns.push({ text: 'Начать заново', action: paramScreen, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function parseDensity(sku) {
  const entry = Object.entries(sku.specs || {}).filter(function (p) { return /плотност/i.test(p[0]); })[0];
  if (entry === undefined) return { value: 1.3, warn: ' (плотность не найдена, принято 1,3)' };
  const str = String(entry[1]);
  const num = str.match(/[0-9]+([.,][0-9]+)?/);
  if (num === null) return { value: 1.3, warn: ' (плотность не распознана, принято 1,3)' };
  let v = parseFloat(num[0].replace(',', '.'));
  if (str.indexOf('кг/м') >= 0) v = v / 1000;
  if (v <= 0 || v > 5) return { value: 1.3, warn: ' (плотность вне диапазона, принято 1,3)' };
  return { value: v, warn: '' };
}

function parsePack(sku) {
  const raw = Array.isArray(sku.packaging) ? sku.packaging.join(' ') : String(sku.packaging || '');
  const kg = raw.match(/([0-9]+([.,][0-9]+)?)\s*кг/i);
  if (kg !== null) return parseFloat(kg[1].replace(',', '.'));
  const lit = raw.match(/([0-9]+([.,][0-9]+)?)\s*(мл|л)/i);
  if (lit !== null) {
    const v = parseFloat(lit[1].replace(',', '.'));
    return lit[3].toLowerCase() === 'мл' ? v / 1000 : v;
  }
  return 15;
}

function calcScreen(preSku) {
  start('Калькулятор', ['Меню', 'Калькулятор']);
  window.__calcSku = preSku || null;
  addMsg(crumbs() + '<span class="label">Калькулятор / Шаг 1</span>Тип шва:' + (preSku ? '<br>Артикул: <b>' + esc(preSku) + '</b>' : ''));
  addKB([
    { text: 'Прямоугольный', action: function () { calcInput('rect'); } },
    { text: 'Треугольный', action: function () { calcInput('tri'); } },
    { text: 'Круглый', action: function () { calcInput('circle'); } },
    { text: 'Плоский', action: function () { calcInput('flat'); } },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ], true);
}

function calcInput(type) {
  start('Калькулятор', ['Меню', 'Калькулятор']);
  addMsg(crumbs() + '<span class="label">Калькулятор / Шаг 2</span>Введите размеры:');
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '8px';
  const fields = [];
  const labels = {
    rect: [['w', 'Ширина (мм)', '20'], ['d', 'Глубина (мм)', '10'], ['l', 'Длина (пог. м)', '100']],
    tri: [['a', 'Катет (мм)', '15'], ['l', 'Длина (пог. м)', '100']],
    circle: [['d', 'Диаметр (мм)', '10'], ['l', 'Длина (пог. м)', '100']],
    flat: [['s', 'Площадь (м²)', '50'], ['t', 'Толщина слоя (мм)', '2']]
  };
  labels[type].forEach(function (f) {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.flexDirection = 'column';
    row.innerHTML = '<label style="font-family:var(--mono,monospace);font-size:11px;text-transform:uppercase;margin-bottom:2px">' + esc(f[1]) + '</label>';
    const inp = document.createElement('input');
    inp.className = 'search-input';
    inp.id = 'calc_' + f[0];
    inp.type = 'number';
    inp.min = '0';
    inp.placeholder = f[2];
    row.appendChild(inp);
    wrap.appendChild(row);
    fields.push({ id: f[0], inp: inp });
  });
  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;
  setTimeout(function () { fields[0].inp.focus(); }, 100);
  addKB([
    { text: 'Рассчитать', action: function () { calcPick(type, fields); }, cls: 'cta' },
    { text: 'Назад', action: function () { calcScreen(window.__calcSku); }, cls: 'back' }
  ]);
}

function calcPick(type, fields) {
  const vals = {};
  let bad = false;
  fields.forEach(function (f) {
    const v = parseFloat(f.inp.value);
    if (isNaN(v) || v <= 0) bad = true;
    vals[f.id] = v;
  });
  if (bad) { addMsg('Заполните все поля положительными числами.'); return; }
  if (window.__calcSku) {
    const sku = DB.sku.filter(function (s) { return s.sku === window.__calcSku; })[0];
    if (sku) { calcResult(type, vals, sku); return; }
  }
  start('Калькулятор', ['Меню', 'Калькулятор']);
  addMsg(crumbs() + '<span class="label">Калькулятор / Шаг 3</span>Выберите продукт:');
  pager(DB.sku.map(function (s) {
    return { title: s.sku, action: function () { calcResult(type, vals, s); } };
  }), 0, function (p) {
    start('Калькулятор', ['Меню', 'Калькулятор']);
    addMsg(crumbs() + '<span class="label">Калькулятор / Шаг 3</span>Выберите продукт:');
    pager(DB.sku.map(function (s) {
      return { title: s.sku, action: function () { calcResult(type, vals, s); } };
    }), p, arguments.callee, 'Продукт');
  }, 'Продукт');
}

function calcResult(type, vals, sku) {
  start('Калькулятор', ['Меню', 'Калькулятор', sku.sku]);
  let vol = 0;
  if (type === 'rect') vol = (vals.w / 1000) * (vals.d / 1000) * vals.l;
  if (type === 'tri') vol = Math.pow(vals.a / 1000, 2) / 2 * vals.l;
  if (type === 'circle') vol = Math.PI * Math.pow(vals.d / 1000, 2) / 4 * vals.l;
  if (type === 'flat') vol = vals.s * (vals.t / 1000);

  const volCm3 = vol * 1e6;
  const volL = vol * 1000;
  const dens = parseDensity(sku);
  const mass = volCm3 * dens.value / 1000;
  const safe = mass * 1.1;
  const pack = parsePack(sku);
  const packs = Math.ceil(safe / pack);
  const calcText = 'Объём: ' + volCm3.toFixed(0) + ' см³ (' + volL.toFixed(2) + ' л)\nПлотность: ' + dens.value.toFixed(3) + ' г/см³\nМасса: ' + mass.toFixed(2) + ' кг\nС запасом 10%: ' + safe.toFixed(2) + ' кг\nУпаковок по ' + pack + ' кг: ' + packs + ' шт';

  addMsg(crumbs() + '<span class="label">Результат</span><b>' + esc(sku.sku) + '</b><br><br>' +
    'Объём шва: <b>' + volCm3.toFixed(0) + ' см³</b> (' + volL.toFixed(2) + ' л)<br>' +
    'Плотность: ' + dens.value.toFixed(3) + ' г/см³' + dens.warn + '<br>' +
    'Масса: <b>' + mass.toFixed(2) + ' кг</b><br>' +
    'С запасом 10%: <b>' + safe.toFixed(2) + ' кг</b><br>' +
    'Фасовка: ' + pack + ' кг<br>' +
    'Упаковок: <b>' + packs + ' шт</b>');

  addKB([
    { text: 'Оставить заявку', action: function () { LEAD_TYPE = 'price'; leadForm({ sku: sku.sku, question: 'Расчёт расхода', calc: calcText }); }, cls: 'cta' },
    { text: 'Пересчитать', action: function () { calcScreen(sku.sku); } },
    { text: 'Карточка SKU', action: function () { showCard(sku); } },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function qaScreen() {
  start('Q&A');
  addMsg(crumbs() + '<span class="label">Q&A</span>Выберите артикул:');
  pager(DB.sku.map(function (s) {
    return { title: s.sku, action: function () { skuQA(s); } };
  }), 0, function (p) {
    start('Q&A');
    addMsg(crumbs() + '<span class="label">Q&A</span>Выберите артикул:');
    pager(DB.sku.map(function (s) {
      return { title: s.sku, action: function () { skuQA(s); } };
    }), p, function () { qaScreen(); }, 'Q&A');
  }, 'Q&A');
  addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
}

function skuQA(sku) {
  start(sku.sku, ['Меню', 'Q&A', sku.sku]);
  addMsg(crumbs() + '<span class="label">' + esc(sku.sku) + ' / Q&A</span>Выберите вопрос:');
  const btns = (sku.qa || []).map(function (x) {
    return { text: x.q, action: function () { showQA(x, sku); } };
  });
  btns.push({ text: 'Открыть карточку', action: function () { showCard(sku); }, cls: 'cta' });
  btns.push({ text: 'К списку', action: qaScreen, cls: 'back' });
  addKB(btns);
}

function showQA(item, sku) {
  start(sku.sku, ['Меню', 'Q&A', sku.sku]);
  addMsg(crumbs() + '<span class="label">Q</span><strong>' + esc(item.q) + '</strong><div class="divider"></div><span class="label">A</span>' + esc(item.a));
  addKB([
    { text: 'Открыть карточку ' + sku.sku, action: function () { showCard(sku); }, cls: 'cta' },
    { text: 'К вопросам', action: function () { skuQA(sku); }, cls: 'back' }
  ]);
}

function docsScreen() {
  start('Документы');
  addMsg(crumbs() + '<span class="label">Документы</span>Выберите артикул:');
  pager(DB.sku.map(function (s) {
    return { title: s.sku, action: function () { docsShow(s); } };
  }), 0, function (p) {
    start('Документы');
    addMsg(crumbs() + '<span class="label">Документы</span>Выберите артикул:');
    pager(DB.sku.map(function (s) {
      return { title: s.sku, action: function () { docsShow(s); } };
    }), p, function () { docsScreen(); }, 'Документы');
  }, 'Документы');
  addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
}

function docsShow(sku) {
  start(sku.sku, ['Меню', 'Документы', sku.sku]);
  const files = (sku.variants || []).filter(function (v) { return v.file; });
  let msg = crumbs() + '<span class="label">' + esc(sku.sku) + ' / Документы</span>';
  if (files.length === 0) msg += 'Файлы для этого артикула ещё не подключены.';
  else msg += 'Доступно файлов: ' + files.length + '.';
  addMsg(msg);
  const btns = files.map(function (v) {
    return { text: 'TDS: ' + v.file, action: function () { window.open('docs/' + encodeURIComponent(v.file), '_blank'); } };
  });
  btns.push({ text: 'Запросить TDS/MSDS', action: function () { LEAD_TYPE = 'tech'; leadForm({ sku: sku.sku, question: 'Запрос документов: TDS и MSDS' }); }, cls: 'cta' });
  btns.push({ text: 'К списку', action: docsScreen, cls: 'back' });
  addKB(btns);
}

function aboutScreen() {
  start('О компании');
  addMsg(crumbs() + '<span class="label">О компании</span><b>SILANDE</b> — производитель герметиков, клеев и покрытий.<br><br>40 лет опыта · 100+ стандартов · более 100 R&amp;D инженеров');
  addKB([
    { text: 'Направления применения', action: aboutIndustries },
    { text: 'Сертификаты и стандарты', action: aboutCerts },
    { text: 'Референсы и кейсы', action: aboutCases },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function aboutIndustries() {
  start('Отрасли', ['Меню', 'О компании']);
  addMsg(crumbs() + '<span class="label">О компании / Отрасли</span>Выберите направление:');
  const list = [
    ['Строительство', 'ИЖС · Коммерческое · Стеклопакеты · Мокрые зоны'],
    ['Инфраструктура', 'Дороги · Мосты · Аэропорты · Метро · Тоннели'],
    ['Транспорт', 'Авто · ЖД · Авиация · Судостроение'],
    ['Промышленность', 'Солнечная энергетика · LED · Антикоррозия'],
    ['Специальное', 'Военное назначение · Огнестойкие конструкции']
  ];
  const btns = list.map(function (x) {
    return { text: x[0], action: function () { aboutIndustryDetail(x[0], x[1]); } };
  });
  btns.push({ text: 'Назад', action: aboutScreen, cls: 'back' });
  addKB(btns);
}

function aboutIndustryDetail(name, text) {
  start(name, ['Меню', 'О компании', name]);
  addMsg(crumbs() + '<span class="label">' + esc(name) + '</span>' + esc(text) + '<br><br>Продукты для направления — в каталоге.');
  addKB([
    { text: 'Открыть каталог', action: categoryScreen },
    { text: 'Назад', action: aboutIndustries, cls: 'back' }
  ]);
}

function aboutCerts() {
  start('Сертификаты', ['Меню', 'О компании']);
  addMsg(crumbs() + '<span class="label">Сертификаты</span>ROHS · REACH · ГОСТ · Огнестойкость FV-0 · отраслевые сертификаты');
  addKB([
    { text: 'Запросить документы', action: function () { LEAD_TYPE = 'tech'; leadForm({ question: 'Запрос сертификатов' }); }, cls: 'cta' },
    { text: 'Назад', action: aboutScreen, cls: 'back' }
  ]);
}

function aboutCases() {
  start('Референсы', ['Меню', 'О компании']);
  addMsg(crumbs() + '<span class="label">Референсы</span>Примеры объектов по отраслям готовятся к публикации.');
  addKB([
    { text: 'Оставить заявку', action: function () { LEAD_TYPE = 'webapp'; leadForm({ question: 'Запрос по объекту' }); }, cls: 'cta' },
    { text: 'Назад', action: aboutScreen, cls: 'back' }
  ]);
}

function technologistScreen(sku) {
  start('Технолог');
  addMsg(crumbs() + '<span class="label">Связаться с технологом</span>Опишите задачу — инженер ответит лично.');
  LEAD_TYPE = 'tech';
  leadForm({ sku: sku || '', question: 'Вопрос технологу' });
}

function sampleScreen(sku) {
  start('Образец / прайс');
  addMsg(crumbs() + '<span class="label">Образец / Прайс</span>Укажите артикул, количество и адрес — пришлём прайс и наличие.');
  LEAD_TYPE = 'price';
  leadForm({ sku: sku || '', question: 'Запрос прайса и наличия' });
}

function leadForm(prefill) {
  const p = prefill || {};
  start('Заявка');
  addMsg(crumbs() + '<span class="label">Заявка</span>Проверьте данные и отправьте.');

  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '10px';
  wrap.style.marginTop = '12px';

  function field(id, label, ph, value) {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.flexDirection = 'column';
    row.innerHTML = '<label style="font-family:var(--mono,monospace);font-size:10px;text-transform:uppercase;margin-bottom:3px">' + esc(label) + '</label>';
    const inp = document.createElement('input');
    inp.className = 'search-input';
    inp.id = 'lead_' + id;
    inp.placeholder = ph;
    if (value) inp.value = value;
    row.appendChild(inp);
    wrap.appendChild(row);
  }

  field('name', 'Имя', 'Алена', '');
  field('contact', 'Телефон или @username', '+7... или @alena', '');
  field('sku', 'Артикул', 'MF2158', p.sku || '');
  field('question', 'Вопрос', 'Опишите задачу', p.question || '');

  if (p.calc) {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.flexDirection = 'column';
    row.innerHTML = '<label style="font-family:var(--mono,monospace);font-size:10px;text-transform:uppercase;margin-bottom:3px">Расчёт</label>';
    const ta = document.createElement('textarea');
    ta.className = 'search-input';
    ta.id = 'lead_calc';
    ta.rows = 5;
    ta.value = p.calc;
    row.appendChild(ta);
    wrap.appendChild(row);
  }

  const consent = document.createElement('label');
  consent.style.display = 'flex';
  consent.style.alignItems = 'flex-start';
  consent.style.gap = '8px';
  consent.style.fontSize = '12px';
  consent.innerHTML = '<input type="checkbox" id="lead_consent" style="margin-top:3px;flex:0 0 auto"><span style="font-size:11px;line-height:1.45;color:var(--ink-3,#6B7280)">Я даю согласие ООО «Силанде РУС» на обработку моих персональных данных (имя, контакт, вопрос) для ответа на обращение, срок хранения 90 дней, и подтверждаю, что ознакомлен с <a href="/privacy.html" target="_blank" rel="noopener" style="color:var(--blue,#0064A3)">политикой обработки персональных данных</a>. Согласие можно отозвать письмом на privacy@silande.ru</span>';
  wrap.appendChild(consent);
  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;

  addKB([
    { text: 'Отправить заявку', action: submitLead, cls: 'cta' },
    { text: 'Отмена', action: mainMenu, cls: 'back' }
  ]);
}

function submitLead() {
  const name = document.getElementById('lead_name').value.trim();
  const contact = document.getElementById('lead_contact').value.trim();
  const sku = document.getElementById('lead_sku').value.trim();
  const question = document.getElementById('lead_question').value.trim();
  const calcEl = document.getElementById('lead_calc');
  const calc = calcEl === null ? '' : calcEl.value.trim();

  if (name.length < 2) { addMsg('Укажите имя.'); return; }
  const isPhone = /^\+?[\d\s\-()]{7,20}$/.test(contact);
  const isUser = /^@[a-zA-Z0-9_]{4,32}$/.test(contact);
  if (isPhone === false && isUser === false) { addMsg('Проверьте контакт: телефон или @username.'); return; }
  const consent = document.getElementById('lead_consent');
  if (consent === null || consent.checked === false) { addMsg('Нужно согласие на обработку данных.'); return; }

  const last = parseInt(localStorage.getItem('lastLead') || '0', 10);
  if (Date.now() - last < 5 * 60 * 1000 && localStorage.getItem('demo') !== '1') {
    addMsg('Заявка уже отправлена недавно. Подождите 5 минут.');
    return;
  }
  localStorage.setItem('lastLead', Date.now().toString());

  const payload = { name: name, contact: contact, sku: sku, question: question, calc: calc, client_type: LEAD_TYPE };
  LEAD_TYPE = 'webapp';

  start('Заявка');
  addMsg(crumbs() + '<span class="label">Отправка</span>Отправляем заявку...');

  fetch('/api/lead', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  }).then(function (r) { return r.json(); }).then(function (res) {
    const num = res && res.id ? res.id : '';
    start('Заявка');
    addMsg(crumbs() + '<span class="label">Готово</span>Заявка принята' + (num ? ', номер <b>' + esc(num) + '</b>' : '') + '.<br><br>' +
      '<b>Имя:</b> ' + esc(name) + '<br><b>Контакт:</b> ' + esc(contact) +
      (sku ? '<br><b>Артикул:</b> ' + esc(sku) : '') +
      (question ? '<br><b>Вопрос:</b> ' + esc(question) : '') +
      '<br><br>Менеджер свяжется в течение рабочего дня.');
    addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
    if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.sendData) {
      try { window.Telegram.WebApp.sendData(JSON.stringify(payload)); } catch (e) {}
    }
  }).catch(function () {
    start('Заявка');
    addMsg(crumbs() + '<span class="label">Ошибка сети</span>Не удалось отправить. Повторите или позвоните менеджеру.');
    addKB([{ text: 'Повторить', action: submitLead, cls: 'cta' }, { text: 'В меню', action: mainMenu, cls: 'back' }]);
  });
}

function compareScreen() {
  start('Сравнение', ['Меню', 'Сравнение']);
  if (COMPARE.length === 0) {
    addMsg(crumbs() + '<span class="label">Сравнение</span>Список пуст. Откройте карточку и нажмите «Сравнить».');
    addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
    return;
  }
  const items = COMPARE.map(function (code) {
    return DB.sku.filter(function (s) { return s.sku === code; })[0];
  }).filter(Boolean);

  let h = crumbs() + '<span class="label">Сравнение / ' + items.length + ' SKU</span>';
  h += '<table style="width:100%;font-size:11px;border-collapse:collapse">';
  h += '<tr><td></td>' + items.map(function (s) { return '<td><b>' + esc(s.sku) + '</b></td>'; }).join('') + '</tr>';
  [['Химия', 'chemistry'], ['Компонент', 'component'], ['Тип', 'product_type'], ['Назначение', 'purpose']].forEach(function (f) {
    h += '<tr><td style="opacity:.6">' + esc(f[0]) + '</td>' + items.map(function (s) {
      return '<td>' + esc(s[f[1]] || '—') + '</td>';
    }).join('') + '</tr>';
  });
  h += '<tr><td style="opacity:.6">Фасовка</td>' + items.map(function (s) {
    const v = Array.isArray(s.packaging) ? s.packaging.join(', ') : (s.packaging || '—');
    return '<td>' + esc(v) + '</td>';
  }).join('') + '</tr>';
  [['Плотность', 'плотност'], ['Температура', 'температур']].forEach(function (f) {
    h += '<tr><td style="opacity:.6">' + esc(f[0]) + '</td>' + items.map(function (s) {
      const e = Object.entries(s.specs || {}).filter(function (x) { return x[0].toLowerCase().indexOf(f[1]) >= 0; })[0];
      return '<td>' + esc(e ? e[1] : '—') + '</td>';
    }).join('') + '</tr>';
  });
  h += '</table>';
  addMsg(h);
  addKB([
    { text: 'Очистить', action: function () { COMPARE.length = 0; compareScreen(); } },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function showFav() {
  start('Избранное', ['Меню', 'Избранное']);
  if (FAV.length === 0) {
    addMsg(crumbs() + '<span class="label">Избранное</span>Список пуст. Откройте карточку и нажмите «В избранное».');
    addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
    return;
  }
  addMsg(crumbs() + '<span class="label">Избранное</span>Сохранённые SKU:');
  const btns = FAV.map(function (code) {
    return { text: code, action: function () {
      const sku = DB.sku.filter(function (s) { return s.sku === code; })[0];
      if (sku) showCard(sku);
    } };
  });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function showHelp() {
  start('Помощь', ['Меню', 'Помощь']);
  addMsg(crumbs() + '<span class="label">Помощь</span><b>Поиск:</b> введите артикул или вопрос в поле.<br><b>Ссылка на SKU:</b> ?start=MF2158.<br><b>Разделы:</b> подбор, калькулятор, каталог, Q&amp;A, документы, компания.');
  addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
}

function handleDeepLink() {
  const params = new URLSearchParams(window.location.search);
  const s = params.get('start') || params.get('sku');
  if (s === null || s.length === 0) return false;
  const found = DB.sku.filter(function (x) { return norm(x.sku) === norm(s); })[0];
  if (found) { setTimeout(function () { showCard(found); }, 200); return true; }
  return false;
}

function init() {
  fetch('mf2158_bot.json', { cache: 'no-store' }).then(function (r) {
    if (r.ok === false) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(function (data) {
    DB = data;
    const qaCount = DB.sku.reduce(function (acc, s) { return acc + (s.qa || []).length; }, 0);
    status.textContent = DB.sku.length + ' sku · ' + qaCount + ' qa';
    if (handleDeepLink() === false) mainMenu();
  }).catch(function (e) {
    addMsg('Не удалось загрузить базу. Откройте страницу через сервер: <b>node server.js</b><br><br><small>' + esc(e.message) + '</small>');
    status.textContent = 'offline';
  });
}

init();

/* ===== v9: закрытие тупиков и CTA ===== */

function calcPick(type, fields) {
  const vals = {};
  let bad = false;
  fields.forEach(function (f) {
    const v = parseFloat(f.inp.value);
    if (isNaN(v) || v <= 0) bad = true;
    vals[f.id] = v;
  });
  if (bad) { addMsg('Заполните все поля положительными числами.'); return; }
  if (window.__calcSku) {
    const pre = DB.sku.filter(function (s) { return s.sku === window.__calcSku; })[0];
    if (pre) { calcResult(type, vals, pre); return; }
  }
  start('Калькулятор', ['Меню', 'Калькулятор', 'Выбор продукта']);
  addMsg(crumbs() + '<span class="label">Калькулятор / Шаг 3</span>Выберите продукт:');
  const btns = DB.sku.slice(0, 12).map(function (s) {
    return { text: s.sku, action: function () { calcResult(type, vals, s); } };
  });
  btns.push({ text: 'Показать все ' + DB.sku.length, action: function () { calcPickAll(type, vals); } });
  btns.push({ text: 'Назад к размерам', action: function () { calcInput(type); }, cls: 'back' });
  btns.push({ text: 'В каталог', action: categoryScreen, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function calcPickAll(type, vals) {
  start('Калькулятор', ['Меню', 'Калькулятор', 'Выбор продукта']);
  addMsg(crumbs() + '<span class="label">Калькулятор / Шаг 3</span>Все артикулы:');
  const btns = DB.sku.map(function (s) {
    return { text: s.sku, action: function () { calcResult(type, vals, s); } };
  });
  btns.push({ text: 'Назад к размерам', action: function () { calcInput(type); }, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function paramComponent(chem) {
  start('Подбор', ['Меню', 'Подбор', chem || 'Все химии']);
  const base = chem === null ? DB.sku : DB.sku.filter(function (s) { return s.chemistry === chem; });
  addMsg(crumbs() + '<span class="label">Подбор / Шаг 2</span>Компонентность:');
  const comps = [];
  base.forEach(function (s) {
    if (s.component && s.component !== '—' && comps.indexOf(s.component) === -1) comps.push(s.component);
  });
  const btns = comps.map(function (c) {
    const n = base.filter(function (s) { return s.component === c; }).length;
    return { text: c + ' (' + n + ')', action: function () { paramResult(chem, c); } };
  });
  btns.push({ text: 'Любая (' + base.length + ')', action: function () { paramResult(chem, null); } });
  btns.push({ text: 'Назад', action: paramScreen, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns, true);
}

function paramResult(chem, comp) {
  start('Подбор', ['Меню', 'Подбор', chem || 'Все химии']);
  let list = DB.sku;
  if (chem !== null) list = list.filter(function (s) { return s.chemistry === chem; });
  if (comp !== null) list = list.filter(function (s) { return s.component === comp; });
  addMsg(crumbs() + '<span class="label">Подбор / Результат</span>Найдено: ' + list.length + ' артикулов');
  if (list.length === 0) {
    addKB([
      { text: 'Оставить заявку технологу', action: function () { LEAD_TYPE = 'tech'; leadForm({ question: 'Подбор: ' + (chem || 'любая химия') + ', ' + (comp || 'любая компонентность') }); }, cls: 'cta' },
      { text: 'Начать заново', action: paramScreen, cls: 'back' },
      { text: 'В каталог', action: categoryScreen, cls: 'back' },
      { text: 'В меню', action: mainMenu, cls: 'back' }
    ]);
    return;
  }
  const btns = list.map(function (s) {
    return { text: s.sku + (s.purpose ? ' — ' + s.purpose : ''), action: function () { showCard(s); } };
  });
  btns.push({ text: 'Начать заново', action: paramScreen, cls: 'back' });
  btns.push({ text: 'В каталог', action: categoryScreen, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function aboutIndustries() {
  start('Отрасли', ['Меню', 'О компании']);
  addMsg(crumbs() + '<span class="label">О компании / Отрасли</span>Выберите направление:');
  const list = [
    ['Строительство', 'ИЖС · Коммерческое · Стеклопакеты · Мокрые зоны'],
    ['Инфраструктура', 'Дороги · Мосты · Аэропорты · Метро · Тоннели'],
    ['Транспорт', 'Авто · ЖД · Авиация · Судостроение'],
    ['Промышленность', 'Солнечная энергетика · LED · Антикоррозия'],
    ['Специальное', 'Военное назначение · Огнестойкие конструкции']
  ];
  const btns = list.map(function (x) {
    return { text: x[0], action: function () { aboutIndustryDetail(x[0], x[1]); } };
  });
  btns.push({ text: 'Назад', action: aboutScreen, cls: 'back' });
  btns.push({ text: 'В каталог', action: categoryScreen, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function showQA(item, sku) {
  start(sku.sku, ['Меню', 'Q&A', sku.sku]);
  addMsg(crumbs() + '<span class="label">Вопрос</span><strong>' + esc(item.q) + '</strong><div class="divider"></div><span class="label">Ответ</span>' + esc(item.a));
  addKB([
    { text: 'Оставить заявку по ' + sku.sku, action: function () { LEAD_TYPE = 'tech'; leadForm({ sku: sku.sku, question: item.q }); }, cls: 'cta' },
    { text: 'Открыть карточку', action: function () { showCard(sku); } },
    { text: 'К вопросам', action: function () { skuQA(sku); }, cls: 'back' },
    { text: 'В каталог', action: categoryScreen, cls: 'back' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function docsShow(sku) {
  start(sku.sku, ['Меню', 'Документы', sku.sku]);
  const files = (sku.variants || []).filter(function (v) { return v.file; });
  let msg = crumbs() + '<span class="label">' + esc(sku.sku) + ' / Документы</span>';
  if (files.length === 0) msg += 'Файлы для этого артикула ещё не подключены.';
  else msg += 'Доступно файлов: ' + files.length + '.';
  addMsg(msg);
  const btns = files.map(function (v) {
    return { text: 'Паспорт: ' + v.file, action: function () { window.open('docs/' + encodeURIComponent(v.file), '_blank'); } };
  });
  btns.push({ text: 'Запросить документ', action: function () { LEAD_TYPE = 'tech'; leadForm({ sku: sku.sku, question: 'Запрос документов: паспорт и безопасность' }); }, cls: 'cta' });
  btns.push({ text: 'Запросить образец', action: function () { LEAD_TYPE = 'price'; leadForm({ sku: sku.sku, question: 'Запрос образца' }); } });
  btns.push({ text: 'К списку', action: docsScreen, cls: 'back' });
  btns.push({ text: 'В каталог', action: categoryScreen, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function compareScreen() {
  start('Сравнение', ['Меню', 'Сравнение']);
  if (COMPARE.length === 0) {
    addMsg(crumbs() + '<span class="label">Сравнение</span>Список пуст. Откройте карточку и нажмите «Сравнить».');
    addKB([{ text: 'В каталог', action: categoryScreen, cls: 'back' }, { text: 'В меню', action: mainMenu, cls: 'back' }]);
    return;
  }
  const items = COMPARE.map(function (code) {
    return DB.sku.filter(function (s) { return s.sku === code; })[0];
  }).filter(Boolean);

  let h = crumbs() + '<span class="label">Сравнение / ' + items.length + ' артикулов</span>';
  h += '<table class="compare-table">';
  h += '<tr><td class="row-key"></td>' + items.map(function (s) { return '<td><b>' + esc(s.sku) + '</b></td>'; }).join('') + '</tr>';
  [['Химия', 'chemistry'], ['Компонент', 'component'], ['Тип', 'product_type'], ['Назначение', 'purpose']].forEach(function (f) {
    h += '<tr><td class="row-key">' + esc(f[0]) + '</td>' + items.map(function (s) {
      return '<td>' + esc(s[f[1]] || '—') + '</td>';
    }).join('') + '</tr>';
  });
  h += '<tr><td class="row-key">Фасовка</td>' + items.map(function (s) {
    const v = Array.isArray(s.packaging) ? s.packaging.join(', ') : (s.packaging || '—');
    return '<td>' + esc(v) + '</td>';
  }).join('') + '</tr>';
  [['Плотность', 'плотност'], ['Температура', 'температур']].forEach(function (f) {
    h += '<tr><td class="row-key">' + esc(f[0]) + '</td>' + items.map(function (s) {
      const e = Object.entries(s.specs || {}).filter(function (x) { return x[0].toLowerCase().indexOf(f[1]) >= 0; })[0];
      return '<td>' + esc(e ? e[1] : '—') + '</td>';
    }).join('') + '</tr>';
  });
  h += '</table>';
  addMsg(h);

  const first = items[0];
  addKB([
    { text: 'Заявка по ' + first.sku, action: function () { LEAD_TYPE = 'price'; leadForm({ sku: first.sku, question: 'Выбор из сравнения' }); }, cls: 'cta' },
    { text: 'Открыть ' + first.sku, action: function () { showCard(first); } },
    { text: 'Очистить', action: function () { COMPARE.length = 0; compareScreen(); }, cls: 'back' },
    { text: 'В каталог', action: categoryScreen, cls: 'back' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}


/* v13-scroll: держим позицию при раскрытии групп */
document.addEventListener('toggle', function (e) {
  const t = e.target;
  if (t && t.tagName === 'DETAILS') {
    const y = chat.scrollTop;
    requestAnimationFrame(function () { chat.scrollTop = y; });
  }
}, true);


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

/* ===== v15: расширенная классификация характеристик ===== */
function specGroups(sku) {
  const groups = {
    'Технологические свойства': [],
    'Прочность и деформация': [],
    'Температура и стойкость': [],
    'Химическая стойкость': [],
    'Упаковка и хранение': [],
    'Соответствие': [],
    'Прочее': []
  };
  Object.entries(sku.specs || {}).forEach(function (pair) {
    const k = pair[0];
    const v = pair[1];
    const s = String(v === undefined || v === null ? '' : v).trim();
    if (s.length === 0 || s === k) return;
    if (s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') return;
    const kl = k.toLowerCase();
    if (/упаков|хранен|фасов|срок|картридж|банка|туба|коробк|канистр|ведро|мешок/.test(kl)) groups['Упаковка и хранение'].push(pair);
    else if (/rohs|reach|гост|стандарт|сертифик|iso|gb\/t|gb |astm|etag|eta|класс/.test(kl)) groups['Соответствие'].push(pair);
    else if (/температур|термо|мороз|жаропроч|уф|огнестойк|стойкость к уф/.test(kl)) groups['Температура и стойкость'].push(pair);
    else if (/nacl|na cl|so2|кислот|щелоч|растворител|масло|бензин|топлив|химическ|корроз/.test(kl)) groups['Химическая стойкость'].push(pair);
    else if (/прочност|разрыв|растяжен|удлинен|адгези|твердост|шор|модуль|сдвиг|эластич|деформац|усталост|когезион|усадк|восстановлен|провисан|липкост|включения газа/.test(kl)) groups['Прочность и деформация'].push(pair);
    else if (/вязкост|время|жизнеспособ|отвержд|вспениван|экструз|плотност|состав|цвет|внешний вид|тиксотроп|расход|скорост|пропорц|а:b|соотнош/.test(kl)) groups['Технологические свойства'].push(pair);
    else groups['Прочее'].push(pair);
  });
  return groups;
}


/* ===== v16: условия применения отделены от технологических свойств ===== */
function specGroups(sku) {
  const groups = {
    'Условия применения': [],
    'Технологические свойства': [],
    'Прочность и деформация': [],
    'Температура и стойкость': [],
    'Химическая стойкость': [],
    'Упаковка и хранение': [],
    'Соответствие': [],
    'Прочее': []
  };
  Object.entries(sku.specs || {}).forEach(function (pair) {
    const k = pair[0];
    const v = pair[1];
    const s = String(v === undefined || v === null ? '' : v).trim();
    if (s.length === 0 || s === k) return;
    if (s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') return;
    const kl = k.toLowerCase();
    if (/упаков|хранен|фасов|срок|картридж|банка|туба|коробк|канистр|ведро|мешок|лента/.test(kl)) groups['Упаковка и хранение'].push(pair);
    else if (/rohs|reach|гост|стандарт|сертифик|iso|gb|astm|etag|eta|класс|jc|jc\/t/.test(kl)) groups['Соответствие'].push(pair);
    else if (/температур|термо|мороз|жаропроч|уф|огнестойк/.test(kl)) groups['Температура и стойкость'].push(pair);
    else if (/nacl|na cl|so2|кислот|щелоч|растворител|масло|бензин|топлив|химическ|корроз/.test(kl)) groups['Химическая стойкость'].push(pair);
    else if (/время|жизнеспособ|отвержд|вспениван|экструз|липкост|расход|скорост/.test(kl)) groups['Условия применения'].push(pair);
    else if (/прочност|разрыв|растяжен|удлинен|адгези|твердост|шор|модуль|сдвиг|эластич|деформац|усталост|когезион|усадк|восстановлен|провисан/.test(kl)) groups['Прочность и деформация'].push(pair);
    else if (/вязкост|плотност|состав|цвет|внешний вид|тиксотроп|пропорц|соотнош|проникающ|индекс плавлен|электрическ|теплопровод|удельн/.test(kl)) groups['Технологические свойства'].push(pair);
    else groups['Прочее'].push(pair);
  });
  return groups;
}
