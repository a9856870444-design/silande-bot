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
  logEvent('card', { sku: sku.sku });
  start(sku.sku, ['Меню', 'Карточка']);
  addMsg(crumbs() + buildCardHtml(sku));
  if (isDesktop()) panel.innerHTML = buildPanelHtml(sku);

  addKB([
    { text: 'Оставить заявку', action: function () { LEAD_TYPE = 'webapp'; leadForm({ sku: sku.sku, question: sku.name || '' }); }, cls: 'cta' },
    { text: 'Калькулятор расхода', action: function () { calcScreen(sku.sku); } },
    { text: 'Паспорт PDF', action: function () { docsShow(sku); } },
    { text: 'Поделиться', action: function () {
        const base = (window.__cfg && window.__cfg.publicUrl) ? window.__cfg.publicUrl.replace(/\/+$/, '') + '/' : window.location.origin + window.location.pathname;
        const url = base + '?start=' + sku.sku;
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


function aboutScreen() {
  start('О компании');
  addMsg(crumbs() + '<span class="label">О компании</span><b>SILANDE</b> — производитель герметиков, клеев и покрытий.<br><br>40 лет опыта · 100+ стандартов · более 100 R&amp;D инженеров');
  addKB([
    { text: 'Направления применения', action: aboutIndustries },
    { text: 'Сертификаты и стандарты', action: aboutCerts },
    { text: 'Референсы и кейсы', action: aboutCases },
    { text: 'Реквизиты и условия', action: legalScreen },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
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
  const marketing = document.createElement('label');
  marketing.style.display = 'flex';
  marketing.style.alignItems = 'flex-start';
  marketing.style.gap = '8px';
  marketing.style.fontSize = '11px';
  marketing.style.marginTop = '2px';
  marketing.innerHTML = '<input type="checkbox" id="lead_marketing" style="margin-top:3px;flex:0 0 auto"><span style="color:var(--ink-3,#6B7280)">Хочу получать сообщения о новинках и акциях. Согласие необязательное, отзывается в любой момент.</span>';
  wrap.appendChild(marketing);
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

  const mk = document.getElementById('lead_marketing');
  const payload = { name: name, contact: contact, sku: sku, question: question, calc: calc, client_type: LEAD_TYPE, marketing: (mk === null ? false : mk.checked) };
  LEAD_TYPE = 'webapp';

  if (window.__demo === true) {
    start('Заявка');
    addMsg(crumbs() + '<span class="label">Демо-версия</span>Это демонстрационный каталог без сервера: заявка не отправляется.<br><br>' +
      'Свяжитесь с менеджером по телефону <b>+7 (495) 741-12-12</b> или письмом на info@silande.ru, указав артикул и расчёт.');
    addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
    return;
  }

  start('Заявка');
  addMsg(crumbs() + '<span class="label">Отправка</span>Отправляем заявку...');

  fetch('/api/lead', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  }).then(function (r) { return r.json(); }).then(function (res) {
    const num = res && res.id ? res.id : '';
    logEvent('lead', { sku: payload.sku, client_type: payload.client_type, id: num });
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
    status.innerHTML = '<a href="./" aria-label="SILANDE: одна система, один узел, одна ответственность. Перейти на главную" title="На главную" style="color:inherit;text-decoration:none">Одна система. Один узел. Одна ответственность</a>';
    var docsCount = DB.sku.reduce(function (acc, x) { return acc + ((x.variants || []).filter(function (v) { return v.file; }).length); }, 0);
    var foot = document.getElementById('site-footer');
    if (foot === null) {
      foot = document.createElement('div');
      foot.id = 'site-footer';
      foot.className = 'site-footer';
      var appEl = document.querySelector('.app');
      if (appEl !== null) appEl.appendChild(foot);
    }
    foot.innerHTML =
      '<a href="#" data-act="sku" aria-label="Открыть каталог артикулов">' + DB.sku.length + ' SKU</a>' +
      ' · <a href="#" data-act="qa" aria-label="Открыть вопросы и ответы">' + qaCount + ' Q&A</a>' +
      ' · <a href="#" data-act="docs" aria-label="Открыть список документов">' + docsCount + ' паспортов</a>';
    foot.onclick = function (e) {
      var el = e.target.closest ? e.target.closest('a[data-act]') : null;
      if (el === null) return;
      e.preventDefault();
      if (el.getAttribute('data-act') === 'sku') categoryScreen();
      if (el.getAttribute('data-act') === 'qa') qaScreen();
      if (el.getAttribute('data-act') === 'docs') docsScreen();
    };
    if (handleDeepLink() === false) mainMenu();
  }).catch(function (e) {
    addMsg('Не удалось загрузить базу. Откройте страницу через сервер: <b>node server.js</b><br><br><small>' + esc(e.message) + '</small>');
    status.textContent = 'offline';
  });
}

init();

/* ===== v9: закрытие тупиков и CTA ===== */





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
  var files = (sku.variants || []).filter(function (v) { return v.file; });
  var msg = crumbs() + '<span class="label">' + esc(sku.sku) + ' / Документы</span>';
  msg += files.length === 0 ? 'Файлы для этого артикула не подключены.' : 'Доступные документы:';
  addMsg(msg);

  if (files.length > 0) {
    var kb = document.createElement('div');
    kb.className = 'kb';
    files.forEach(function (v) {
      var a = document.createElement('a');
      a.className = 'btn';
      a.href = 'docs/' + encodeURIComponent(v.file);
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Паспорт: ' + sku.sku + (files.length > 1 ? ' (' + (files.indexOf(v) + 1) + ')' : '');
      kb.appendChild(a);
    });
    chat.appendChild(kb);
    chat.scrollTop = chat.scrollHeight;
  }

  addKB([
    { text: 'Запросить документ', action: function () { LEAD_TYPE = 'tech'; leadForm({ sku: sku.sku, question: 'Запрос документов' }); }, cls: 'cta' },
    { text: 'Запросить образец', action: function () { LEAD_TYPE = 'price'; leadForm({ sku: sku.sku, question: 'Запрос образца' }); } },
    { text: 'К списку', action: docsScreen, cls: 'back' },
    { text: 'В каталог', action: categoryScreen, cls: 'back' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function compareScreen() {
  start('', ['Меню', 'Сравнение']);
  var items = COMPARE.map(function (c) {
    return DB.sku.filter(function (s) { return s.sku === c; })[0];
  }).filter(function (s) { return s !== undefined; });

  addMsg(crumbs() + '<span class="label">Сравнение</span><b>' + items.length + '</b>');

  if (items.length > 0) {
    var h = '<table class="compare-table"><tr><td class="row-key"></td>' +
      items.map(function (s) { return '<td><b>' + esc(s.sku) + '</b></td>'; }).join('') + '</tr>';
    [['Тип', 'product_type'], ['Химия', 'chemistry'], ['Компонентность', 'component'], ['Назначение', 'purpose']].forEach(function (f) {
      h += '<tr><td class="row-key">' + esc(f[0]) + '</td>' + items.map(function (s) {
        return '<td>' + esc(s[f[1]] || '—') + '</td>';
      }).join('') + '</tr>';
    });
    h += '<tr><td class="row-key">Фасовка</td>' + items.map(function (s) {
      var v = Array.isArray(s.packaging) ? s.packaging.join(', ') : (s.packaging || '—');
      return '<td>' + esc(v) + '</td>';
    }).join('') + '</tr>';
    [['Плотность', 'плотност'], ['Температура', 'температур'], ['Прочность', 'прочност'], ['Адгезия', 'адгези']].forEach(function (f) {
      h += '<tr><td class="row-key">' + esc(f[0]) + '</td>' + items.map(function (s) {
        var e = Object.entries(s.specs || {}).filter(function (x) { return x[0].toLowerCase().indexOf(f[1]) >= 0; })[0];
        return '<td>' + esc(e ? e[1] : '—') + '</td>';
      }).join('') + '</tr>';
    });
    addMsg('<div class="compare-wrap">' + h + '</table></div>');
  } else {
    addMsg('Список пуст. Найдите артикул полем ниже.');
  }

  var full = items.length >= 3;
  addMsg('<span class="label">' + (full ? 'Заменить в сравнении' : 'Добавить в сравнение') + '</span>' +
    (full ? 'Максимум три артикула: новый заменит ' + items[0].sku : 'Поиск по артикулу:'));

  var input = document.createElement('input');
  input.className = 'search-input';
  input.placeholder = 'MF881';
  chat.appendChild(input);

  var list = document.createElement('div');
  list.className = 'kb';
  chat.appendChild(list);

  input.addEventListener('input', function () {
    var q = input.value.trim();
    list.innerHTML = '';
    if (q.length === 0) return;
    DB.sku.filter(function (s) { return norm(s.sku).indexOf(norm(q)) >= 0; }).slice(0, 6).forEach(function (s) {
      var b = document.createElement('button');
      b.className = 'btn';
      b.textContent = (COMPARE.indexOf(s.sku) >= 0 ? '− ' : '+ ') + s.sku;
      b.addEventListener('click', function () {
        var pos = COMPARE.indexOf(s.sku);
        if (pos >= 0) {
          COMPARE.splice(pos, 1);
        } else {
          if (COMPARE.length >= 3) COMPARE.shift();
          COMPARE.push(s.sku);
        }
        try { localStorage.setItem('cmp', JSON.stringify(COMPARE)); } catch (e) {}
        compareScreen();
      });
      list.appendChild(b);
    });
  });
  setTimeout(function () { input.focus(); }, 100);

  var btns = [];
  if (items.length > 0) {
    btns.push({ text: 'Заявка по ' + items[0].sku, action: function () { LEAD_TYPE = 'price'; leadForm({ sku: items[0].sku, question: 'Выбор из сравнения' }); }, cls: 'cta' });
    btns.push({ text: 'Открыть ' + items[0].sku, action: function () { showCard(items[0]); } });
  }
  btns.push({ text: 'Очистить', action: function () { COMPARE.length = 0; try { localStorage.setItem('cmp', '[]'); } catch (e) {} compareScreen(); }, cls: 'back' });
  btns.push({ text: 'В каталог', action: categoryScreen, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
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

/* ===== v17: логичный фильтр по применению ===== */
var FILTER = { app: null, chem: null, comp: null };







/* ===== v18: иерархический фильтр: отрасль, узел, основа, компонентность ===== */
var IND_MAP = {
  'Строительство и фасады': ['Структурное остекление и фасады', 'Стеклопакеты и вторичный контур', 'Санитарные зоны', 'Монтажные швы и уплотнение', 'Камень и облицовка'],
  'Инфраструктура': ['Дороги, мосты, инфраструктура'],
  'Промышленность': ['Электроника и приборы', 'Покрытия и защита', 'Промышленность и транспорт'],
  'Специальные задачи': ['Огнезащита и термостойкость', 'Подготовка поверхности']
};

var FILTER = { ind: null, app: null, chem: null, comp: null };








/* ===== v19: тип продукта отдельным шагом, узлы по отраслям ===== */
var IND_MAP = {
  'Строительство и фасады': ['Структурное остекление и фасады', 'Стеклопакеты и вторичный контур', 'Санитарные зоны', 'Монтажные швы и уплотнение', 'Камень и облицовка', 'Покрытия и защита'],
  'Инфраструктура': ['Дороги, мосты, инфраструктура'],
  'Промышленность': ['Электроника и приборы', 'Промышленность и транспорт'],
  'Специальные задачи': ['Огнезащита и термостойкость', 'Подготовка поверхности']
};

var FILTER = { ind: null, app: null, type: null, chem: null, comp: null };

function filterCrumbs() {
  var p = ['Меню', 'Подбор'];
  [FILTER.ind, FILTER.app, FILTER.type, FILTER.chem, FILTER.comp].forEach(function (x) {
    if (x !== null) p.push(x);
  });
  return p;
}








function uniqValues(list, fn) {
  var out = [];
  list.forEach(function (s) {
    var v = fn(s);
    if (out.indexOf(v) === -1) out.push(v);
  });
  return out;
}

function afterApp() {
  var base = filterList();
  var types = uniqValues(base, function (s) { return s.product_type || 'Не указан'; });
  if (types.length <= 1) {
    FILTER.type = types.length === 1 ? types[0] : null;
    afterType();
    return;
  }
  filterType();
}

function afterType() {
  var base = filterList();
  var chems = uniqValues(base, function (s) { return s.chemistry || 'Прочее'; });
  if (chems.length <= 1) {
    FILTER.chem = chems.length === 1 ? chems[0] : null;
    afterChem();
    return;
  }
  filterChem();
}

function afterChem() {
  var base = filterList();
  var comps = uniqValues(base, function (s) { return s.component || '—'; });
  if (comps.length <= 1) {
    FILTER.comp = null;
    filterResult(0);
    return;
  }
  filterCompStep();
}

function paramScreen() {
  FILTER = { ind: null, app: null, type: null, chem: null, comp: null };
  start('', ['Меню', 'Подбор']);
  addMsg(crumbs() + '<span class="label">Подбор</span><b>Отрасль</b><br><small>Знаете артикул — быстрее через поиск в главном меню.</small>');
  var btns = Object.keys(IND_MAP).map(function (ind) {
    var seen = {};
    DB.sku.forEach(function (s) {
      (s.application || []).forEach(function (a) {
        if (IND_MAP[ind].indexOf(a) >= 0) seen[s.sku] = 1;
      });
    });
    return { text: ind + ' (' + Object.keys(seen).length + ')', action: function () { FILTER.ind = ind; filterApp(); } };
  });
  btns.push({ text: 'Весь каталог (' + DB.sku.length + ')', action: function () { FILTER.ind = null; afterApp(); } });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function resultSearchBar(container, all, onPick) {
  var input = document.createElement('input');
  input.className = 'search-input';
  input.placeholder = 'Поиск по артикулу внутри результата';
  container.appendChild(input);
  var list = document.createElement('div');
  list.className = 'kb';
  container.appendChild(list);

  function render(q) {
    list.innerHTML = '';
    var items = all.filter(function (s) {
      if (q.length === 0) return true;
      return norm(s.sku).indexOf(norm(q)) >= 0 || norm(s.purpose || '').indexOf(norm(q)) >= 0;
    }).slice(0, 12);
    if (items.length === 0) {
      var none = document.createElement('div');
      none.className = 'msg bot';
      none.textContent = 'По этому запросу в результате ничего нет';
      list.appendChild(none);
      return;
    }
    items.forEach(function (s) {
      var b = document.createElement('button');
      b.className = 'btn';
      b.textContent = s.sku + (s.purpose ? ' — ' + s.purpose : '');
      b.addEventListener('click', function () { onPick(s); });
      list.appendChild(b);
    });
  }

  input.addEventListener('input', function () { render(input.value.trim()); });
  render('');
  return input;
}

function filterResult() {
  start('', filterCrumbs());
  var all = filterList();
  addMsg(crumbs() + '<span class="label">Результат подбора</span>Найдено ' + all.length + ' артикулов. Сузьте поиском или выберите нужный:');
  resultSearchBar(chat, all, function (s) { showCard(s); });
  addKB([
    { text: 'Рассчитать для ' + (all[0] ? all[0].sku : 'артикула'), action: function () { if (all[0]) calcScreen(all[0].sku); }, cls: 'cta' },
    { text: 'Изменить тип', action: filterType, cls: 'back' },
    { text: 'Изменить основу', action: filterChem, cls: 'back' },
    { text: 'Сбросить подбор', action: paramScreen, cls: 'back' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function skuList(cat, page) {
  start(cat, ['Меню', 'Каталог', cat]);
  var all = DB.sku.filter(function (s) { return (s.chemistry || 'Прочее') === cat; });
  addMsg(crumbs() + '<span class="label">' + esc(cat) + '</span>Артикулов в группе: ' + all.length + '. Сузьте поиском:');
  resultSearchBar(chat, all, function (s) { showCard(s); });
  addKB([
    { text: 'К категориям', action: categoryScreen, cls: 'back' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}


function filterApp() {
  start('', filterCrumbs());
  addMsg(crumbs() + '<span class="label">Подбор</span><b>Узел применения</b>');
  var btns = [];
  (IND_MAP[FILTER.ind] || []).forEach(function (a) {
    var n = DB.sku.filter(function (s) { return (s.application || []).indexOf(a) >= 0; }).length;
    if (n > 0) btns.push({ text: a + ' (' + n + ')', action: function () { FILTER.app = a; afterApp(); } });
  });
  btns.push({ text: 'Все узлы отрасли', action: function () { FILTER.app = null; afterApp(); } });
  btns.push({ text: 'Назад к отрасли', action: paramScreen, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function filterType() {
  start('', filterCrumbs());
  var base = filterList();
  addMsg(crumbs() + '<span class="label">Подбор</span><b>Тип продукта</b> · подходит ' + base.length);
  var counts = {};
  base.forEach(function (s) {
    var t = s.product_type || 'Не указан';
    counts[t] = (counts[t] || 0) + 1;
  });
  var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
  var btns = keys.map(function (t) {
    return { text: t + ' (' + counts[t] + ')', action: function () { FILTER.type = t; afterType(); } };
  });
  btns.push({ text: 'Показать все ' + base.length, action: function () { FILTER.type = null; afterType(); } });
  btns.push({ text: 'Назад к узлу', action: FILTER.ind === null ? paramScreen : filterApp, cls: 'back' });
  btns.push({ text: 'Сбросить подбор', action: paramScreen, cls: 'back' });
  addKB(btns, true);
}

function filterChem() {
  start('', filterCrumbs());
  var base = filterList();
  addMsg(crumbs() + '<span class="label">Подбор</span><b>Основа</b> · подходит ' + base.length);
  var counts = {};
  base.forEach(function (s) {
    var c = s.chemistry || 'Прочее';
    counts[c] = (counts[c] || 0) + 1;
  });
  var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
  var btns = keys.map(function (c) {
    return { text: c + ' (' + counts[c] + ')', action: function () { FILTER.chem = c; afterChem(); } };
  });
  btns.push({ text: 'Показать все ' + base.length, action: function () { FILTER.chem = null; afterChem(); } });
  btns.push({ text: 'Назад к типу', action: filterType, cls: 'back' });
  btns.push({ text: 'Сбросить подбор', action: paramScreen, cls: 'back' });
  addKB(btns, true);
}

function filterCompStep() {
  start('', filterCrumbs());
  var base = filterList();
  addMsg(crumbs() + '<span class="label">Подбор</span><b>Компонентность</b> · подходит ' + base.length);
  var counts = {};
  base.forEach(function (s) {
    var c = s.component || 'не указана';
    counts[c] = (counts[c] || 0) + 1;
  });
  var btns = Object.keys(counts).map(function (c) {
    return { text: c + ' (' + counts[c] + ')', action: function () { FILTER.comp = (c === 'не указана') ? null : c; filterResult(0); } };
  });
  btns.push({ text: 'Показать все ' + base.length, action: function () { FILTER.comp = null; filterResult(0); } });
  btns.push({ text: 'Назад к основе', action: filterChem, cls: 'back' });
  btns.push({ text: 'Сбросить подбор', action: paramScreen, cls: 'back' });
  addKB(btns, true);
}

/* ===== v21: отрасль остаётся ограничением, даже если узлы не выбраны ===== */
function filterList() {
  var list = DB.sku.slice();
  if (FILTER.app !== null) {
    list = list.filter(function (s) { return (s.application || []).indexOf(FILTER.app) >= 0; });
  } else if (FILTER.ind !== null) {
    var allowed = IND_MAP[FILTER.ind] || [];
    list = list.filter(function (s) {
      return (s.application || []).some(function (a) { return allowed.indexOf(a) >= 0; });
    });
  }
  if (FILTER.type !== null) list = list.filter(function (s) { return (s.product_type || '') === FILTER.type; });
  if (FILTER.chem !== null) list = list.filter(function (s) { return (s.chemistry || 'Прочее') === FILTER.chem; });
  if (FILTER.comp !== null) list = list.filter(function (s) { return (s.component || '—') === FILTER.comp; });
  return list;
}


/* загрузка UI-теста при ?test=1 */
if (window.location.search.indexOf('test=1') >= 0) {
  fetch('/__test/scenario.js').then(function (r) { return r.text(); }).then(function (code) {
    try {
      eval(code);
    } catch (e) {
      const msg = 'FAIL загрузка сценария: ' + (e && e.message ? e.message : String(e));
      fetch('/api/test-result', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pass: false, lines: [msg], ts: Date.now() })
      });
      console.log(msg);
    }
  });
}
if (window.location.search.indexOf('probe=docs') >= 0) {
  fetch('/__test/probe-docs.js').then(function (r) { return r.text(); }).then(function (code) { eval(code); });
}


/* ===== v22: реквизиты, условия и отдельное согласие на рассылку ===== */
function legalScreen() {
  start('Реквизиты и условия', ['Меню', 'О компании']);
  addMsg(crumbs() + '<span class="label">Реквизиты и условия</span>' +
    'ООО «Силанде РУС» · ИНН и адрес указаны на странице условий.<br><br>' +
    'Цены, наличие и сроки поставки подтверждает менеджер в коммерческом предложении. ' +
    'Возврат товара надлежащего качества при дистанционной покупке — в течение семи дней.');
  addKB([
    { text: 'Открыть условия и реквизиты', action: function () { window.open('/legal.html', '_blank'); }, cls: 'cta' },
    { text: 'Политика персональных данных', action: function () { window.open('/privacy.html', '_blank'); } },
    { text: 'Назад', action: aboutScreen, cls: 'back' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}


/* конфигурация домена */
fetch('/api/config').then(function (r) { return r.json(); }).then(function (c) { window.__cfg = c; }).catch(function () { window.__cfg = { publicUrl: '' }; });

/* ===== v23: калькулятор — фасовки, компонент A, усадка ===== */
var CALC = { type: null, vals: null, sku: null, packIdx: 0 };

function parsePacks(sku) {
  var raw = sku.packaging;
  var items = [];
  if (Array.isArray(raw)) items = raw.slice();
  else if (typeof raw === 'string' && raw.length > 0) items = raw.split('·');
  var dens = parseDensity(sku).value;
  var out = [];
  items.forEach(function (it) {
    var s = String(it).trim();
    if (s.length === 0) return;
    var kg = s.match(/([0-9]+([.,][0-9]+)?)\s*кг/i);
    var ml = s.match(/([0-9]+([.,][0-9]+)?)\s*мл/i);
    var lt = s.match(/([0-9]+([.,][0-9]+)?)\s*л/i);
    var val = 0;
    if (kg) val = parseFloat(kg[1].replace(',', '.'));
    else if (ml) val = parseFloat(ml[1].replace(',', '.')) / 1000 * dens;
    else if (lt) val = parseFloat(lt[1].replace(',', '.')) * dens;
    if (val > 0) out.push({ label: s, kg: val });
  });
  if (out.length === 0) out.push({ label: '15 кг', kg: 15 });
  return out;
}

function parseAB(sku) {
  var keys = Object.keys(sku.specs || {});
  for (var i = 0; i < keys.length; i += 1) {
    var k = keys[i];
    if (/соотнош|a:b|смешиван|состав смеси/i.test(k)) {
      var v = String(sku.specs[k]);
      var m = v.match(/([0-9]+([.,][0-9]+)?)\s*[:]\s*([0-9]+([.,][0-9]+)?)/);
      if (m) {
        var a = parseFloat(m[1].replace(',', '.'));
        var b = parseFloat(m[3].replace(',', '.'));
        if (a > 0 && b > 0) return { a: a, b: b, key: k, value: v };
      }
    }
  }
  return null;
}

function calcResult(type, vals, sku) {
  CALC = { type: type, vals: vals, sku: sku, packIdx: 0 };
  renderCalc();
}


/* ===== v24: шесть режимов калькулятора ===== */
var LAST_COEF = 0;
var CALC2 = { mode: null, sub: null, params: {}, sku: null, packIdx: 0, coefIdx: 0 };

var COEFS = [
  ['без коэффициента', 1.0],
  ['горизонтальный шов', 1.05],
  ['вертикальный шов', 1.1],
  ['потолочный шов', 1.15],
  ['ручное нанесение', 1.15]
];

var MODES = [
  ['seam', 'ШОВ', 'прямоугольный, треугольный, круглый, плоский'],
  ['igu', 'КРОМКА СТЕКЛОПАКЕТА', 'периметр, ширина и толщина слоя'],
  ['struct', 'СТРУКТУРНАЯ ВКЛЕЙКА', 'периметр, ширина вклейки, глубина'],
  ['foam', 'ПЕНА В ПОЛОСТЬ', 'объём полости и выход баллона'],
  ['primer', 'ПРАЙМЕР', 'площадь основания и норма расхода'],
  ['tape', 'ЛЕНТА', 'длина, ширина, метраж рулона']
];

var FIELDS = {
  'seam:rect': [['w', 'Ширина, мм', '20'], ['d', 'Глубина, мм', '10'], ['l', 'Длина, м', '100'], ['temp', 'Температура на объекте, °C', '23']],
  'seam:tri': [['a', 'Катет, мм', '15'], ['l', 'Длина, м', '100'], ['temp', 'Температура на объекте, °C', '23']],
  'seam:circle': [['d', 'Диаметр, мм', '10'], ['l', 'Длина, м', '100'], ['temp', 'Температура на объекте, °C', '23']],
  'seam:flat': [['s', 'Площадь, м²', '50'], ['t', 'Толщина слоя, мм', '2'], ['temp', 'Температура на объекте, °C', '23']],
  'igu': [['p', 'Периметр стеклопакета, м', '6'], ['w', 'Ширина слоя, мм', '10'], ['t', 'Толщина слоя, мм', '6'], ['temp', 'Температура на объекте, °C', '23']],
  'struct': [['p', 'Периметр вклейки, м', '12'], ['w', 'Ширина вклейки, мм', '20'], ['d', 'Глубина вклейки, мм', '10'], ['temp', 'Температура на объекте, °C', '23']],
  'foam': [['l', 'Длина полости, м', '6'], ['w', 'Ширина полости, мм', '30'], ['d', 'Глубина полости, мм', '60'], ['out', 'Выход баллона, л (по паспорту)', ''], ['temp', 'Температура на объекте, °C', '23']],
  'primer': [['s', 'Площадь основания, м²', '20'], ['norm', 'Норма расхода, г/м² (по паспорту)', ''], ['temp', 'Температура на объекте, °C', '23']],
  'tape': [['l', 'Длина проклейки, м', '60'], ['w', 'Ширина ленты, мм', '8'], ['roll', 'Метраж рулона, м (по паспорту)', ''], ['temp', 'Температура на объекте, °C', '23']]
};

function calcFieldKey() { return CALC2.sub === null ? CALC2.mode : CALC2.mode + ':' + CALC2.sub; }

function calcModeName() {
  var m = MODES.filter(function (x) { return x[0] === CALC2.mode; })[0];
  return m ? m[1] : 'РАСЧЁТ';
}

function calcScreen(preSku) {
  CALC2 = { mode: null, sub: null, params: {}, sku: preSku || null, packIdx: 0, coefIdx: LAST_COEF };
  start('Калькулятор', ['Меню', 'Калькулятор']);
  addMsg(crumbs() + '<span class="label">Калькулятор</span>Что считаем?' + (preSku ? '<br>Артикул: <b>' + esc(preSku) + '</b>' : ''));
  var btns = MODES.map(function (m) {
    return {
      text: m[1] + ' · ' + m[2],
      action: function () {
        CALC2.mode = m[0];
        CALC2.sub = null;
        if (m[0] === 'seam') calcSeamType(); else modeInput();
      }
    };
  });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function calcSeamType() {
  start('Калькулятор', ['Меню', 'Калькулятор', 'ШОВ']);
  addMsg(crumbs() + '<span class="label">Шов</span>Тип шва:');
  addKB([
    { text: 'Прямоугольный', action: function () { CALC2.sub = 'rect'; modeInput(); } },
    { text: 'Треугольный', action: function () { CALC2.sub = 'tri'; modeInput(); } },
    { text: 'Круглый', action: function () { CALC2.sub = 'circle'; modeInput(); } },
    { text: 'Плоский', action: function () { CALC2.sub = 'flat'; modeInput(); } },
    { text: 'Назад', action: function () { calcScreen(CALC2.sku); }, cls: 'back' }
  ], true);
}

function modeInput() {
  var key = calcFieldKey();
  var fields = FIELDS[key] || [];
  start('Калькулятор', ['Меню', 'Калькулятор', calcModeName()]);
  addMsg(crumbs() + '<span class="label">' + esc(calcModeName()) + '</span>Введите исходные данные:');
  var wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '8px';
  var ids = [];
  fields.forEach(function (f) {
    var row = document.createElement('div');
    row.style.display = 'flex';
    row.style.flexDirection = 'column';
    row.innerHTML = '<label style="font-family:var(--mono,monospace);font-size:11px;text-transform:uppercase;margin-bottom:2px">' + esc(f[1]) + '</label>';
    var inp = document.createElement('input');
    inp.className = 'search-input';
    inp.id = 'cf_' + f[0];
    inp.type = 'number';
    inp.min = '0';
    inp.placeholder = f[2];
    row.appendChild(inp);
    wrap.appendChild(row);
    ids.push(f[0]);
  });
  chat.appendChild(wrap);
  addKB([
    { text: 'Дальше: выбрать артикул', action: function () { collectParams(ids); modeProduct(); }, cls: 'cta' },
    { text: 'Назад', action: function () { calcScreen(CALC2.sku); }, cls: 'back' }
  ]);
}

function collectParams(ids) {
  CALC2.params = {};
  ids.forEach(function (id) {
    var el = document.getElementById('cf_' + id);
    if (el === null) return;
    var v = parseFloat(el.value);
    CALC2.params[id] = isNaN(v) ? null : v;
  });
}

function recommendSku(limit) {
  var want = [];
  if (CALC2.mode === 'igu') want = ['Стеклопакеты и вторичный контур'];
  if (CALC2.mode === 'struct') want = ['Структурное остекление и фасады'];
  if (CALC2.mode === 'foam') want = ['Монтажные швы и уплотнение'];
  if (CALC2.mode === 'primer') want = ['Подготовка поверхности'];
  if (CALC2.mode === 'tape') want = ['Стеклопакеты и вторичный контур'];

  var primary = DB.sku.filter(function (s) {
    var apps = s.application || [];
    return want.some(function (w) { return apps.indexOf(w) >= 0; });
  });
  var secondary = DB.sku.filter(function (s) {
    if (primary.indexOf(s) >= 0) return false;
    return s.product_type === 'Герметик' || s.product_type === 'Клей';
  });
  return primary.concat(secondary).slice(0, limit || 5);
}

function modeProduct() {
  start('Калькулятор', ['Меню', 'Калькулятор', calcModeName(), 'Артикул']);
  var rec = recommendSku(5);
  addMsg(crumbs() + '<span class="label">Рекомендуем для этого расчёта</span>Подобрано по режиму «' + esc(calcModeName()) + '». Остальные — через поиск ниже.');

  var btns = rec.map(function (s) {
    return {
      text: '★ ' + s.sku + (s.purpose ? ' — ' + s.purpose : ''),
      action: function () { CALC2.sku = s.sku; CALC2.packIdx = 0; renderCalcMode(); }
    };
  });
  addKB(btns);

  addMsg('<span class="label">Другой артикул</span>Поиск по каталогу:');
  var input = document.createElement('input');
  input.className = 'search-input';
  input.placeholder = 'MF2158';
  chat.appendChild(input);

  var list = document.createElement('div');
  list.className = 'kb';
  chat.appendChild(list);

  function render(q) {
    list.innerHTML = '';
    if (q.length === 0) return;
    DB.sku.filter(function (s) { return norm(s.sku).indexOf(norm(q)) >= 0; }).slice(0, 8).forEach(function (s) {
      var b = document.createElement('button');
      b.className = 'btn';
      b.textContent = s.sku + (s.purpose ? ' — ' + s.purpose : '');
      b.addEventListener('click', function () { CALC2.sku = s.sku; CALC2.packIdx = 0; renderCalcMode(); });
      list.appendChild(b);
    });
  }

  input.addEventListener('input', function () { render(input.value.trim()); });

  addKB([
    { text: 'Показать весь список', action: function () { allSkusForCalc(0); } },
    { text: 'Назад к данным', action: modeInput, cls: 'back' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
  setTimeout(function () { input.focus(); }, 100);
}

function allSkusForCalc(page) {
  start('Калькулятор', ['Меню', 'Калькулятор', calcModeName(), 'Все артикулы']);
  addMsg(crumbs() + '<span class="label">Все артикулы</span>Выберите продукт:');
  pager(DB.sku.map(function (s) {
    return { title: s.sku + (s.purpose ? ' — ' + s.purpose : ''), action: function () { CALC2.sku = s.sku; CALC2.packIdx = 0; renderCalcMode(); } };
  }), page || 0, function (p2) { allSkusForCalc(p2); }, 'Все артикулы');
  addKB([{ text: 'Назад к рекомендациям', action: modeProduct, cls: 'back' }, { text: 'В меню', action: mainMenu, cls: 'back' }]);
}

function calcVolume() {
  var p = CALC2.params;
  var vol = 0;
  var area = 0;
  if (CALC2.mode === 'seam') {
    if (CALC2.sub === 'rect') vol = (p.w / 1000) * (p.d / 1000) * p.l;
    if (CALC2.sub === 'tri') vol = Math.pow(p.a / 1000, 2) / 2 * p.l;
    if (CALC2.sub === 'circle') vol = Math.PI * Math.pow(p.d / 1000, 2) / 4 * p.l;
    if (CALC2.sub === 'flat') vol = p.s * (p.t / 1000);
  }
  if (CALC2.mode === 'igu') vol = p.p * (p.w / 1000) * (p.t / 1000);
  if (CALC2.mode === 'struct') vol = p.p * (p.w / 1000) * (p.d / 1000);
  if (CALC2.mode === 'foam') vol = p.l * (p.w / 1000) * (p.d / 1000);
  if (CALC2.mode === 'primer') area = p.s;
  if (CALC2.mode === 'tape') area = p.l * (p.w / 1000);
  return { vol: vol, area: area };
}

function tempWarn(sku, temp) {
  if (temp === null || temp === undefined) return '';
  var keys = Object.keys(sku.specs || {});
  for (var i = 0; i < keys.length; i += 1) {
    if (/температур/.test(keys[i].toLowerCase())) {
      var val = String(sku.specs[keys[i]]);
      var nums = val.match(/-?[0-9]{1,3}/g);
      if (nums !== null && nums.length >= 2) {
        var arr = nums.map(Number);
        var lo = Math.min.apply(null, arr);
        var hi = Math.max.apply(null, arr);
        if (temp < lo || temp > hi) {
          return '<br><b>Внимание:</b> температура ' + temp + ' °C вне диапазона по паспорту (' + lo + '…' + hi + ' °C).';
        }
      }
    }
  }
  return '';
}

function renderCalcMode() {
  var sku = DB.sku.filter(function (s) { return s.sku === CALC2.sku; })[0];
  if (sku === undefined) { calcScreen(null); return; }
  logEvent('calc', { mode: CALC2.mode, sku: sku.sku });
  var p = CALC2.params;
  var v = calcVolume();
  var dens = parseDensity(sku);
  var coef = COEFS[CALC2.coefIdx][1];
  var mass = 0;
  var extra = '';

  if (CALC2.mode === 'primer') {
    if (p.norm === null || p.norm === undefined) {
      mass = null;
      extra = '<br><small>Норма расхода в паспорте не указана — введите г/м², чтобы получить массу.</small>';
    } else {
      mass = v.area * p.norm / 1000;
      extra = '<br>Норма расхода: ' + p.norm + ' г/м²';
    }
  } else if (CALC2.mode === 'tape') {
    mass = null;
    var raw = Array.isArray(sku.packaging) ? sku.packaging.join(' ') : String(sku.packaging || '');
    var rm = raw.match(/длина\s*([0-9]+([.,][0-9]+)?)\s*м/i);
    var roll = (p.roll === null || p.roll === undefined) ? (rm ? parseFloat(rm[1].replace(',', '.')) : 0) : p.roll;
    var rolls = roll > 0 ? Math.ceil(p.l / roll) : 0;
    extra = '<br>Площадь: ' + v.area.toFixed(2) + ' м²<br>Рулон: ' + (roll > 0 ? roll + ' м' : 'не указан') + '<br>Рулонов: <b>' + (rolls > 0 ? rolls : 'укажите метраж') + '</b>';
  } else {
    mass = v.vol * 1e6 * dens.value / 1000;
  }

  var total = (mass === null) ? null : mass * coef;
  var packs = parsePacks(sku);
  var idx = CALC2.packIdx;
  if (idx >= packs.length) idx = 0;
  var pack = packs[idx];
  var count = (total === null) ? 0 : Math.ceil(total / pack.kg);

  var out = '';
  if (CALC2.mode === 'foam') {
    var balloon = (p.out === null || p.out === undefined) ? 0 : p.out;
    var balloons = balloon > 0 ? Math.ceil(v.vol * 1000 / balloon) : 0;
    out = '<br>Объём полости: <b>' + (v.vol * 1000).toFixed(1) + ' л</b><br>Выход баллона: ' + (balloon > 0 ? balloon + ' л' : 'не указан') + '<br>Баллонов: <b>' + (balloons > 0 ? balloons : 'укажите выход баллона') + '</b>';
  }

  var abText = '';
  var ab = parseAB(sku);
  if (ab !== null && total !== null && CALC2.mode !== 'tape' && CALC2.mode !== 'primer') {
    var abSum = ab.a + ab.b;
    abText = '<br>Соотношение по паспорту: ' + esc(ab.value) +
      '<br>Компонент A: <b>' + (total * ab.a / abSum).toFixed(2) + ' кг</b>' +
      '<br>Компонент B: <b>' + (total * ab.b / abSum).toFixed(2) + ' кг</b>';
  } else if (String(sku.component) === '2К' && total !== null) {
    abText = '<br><small>Соотношение компонентов в паспорте не найдено — уточните у технолога.</small>';
  }

  var foamText = '';
  if (String(sku.product_type) === 'Пена') {
    var shrinkKey = Object.keys(sku.specs || {}).filter(function (x) { return /усадк/i.test(x); })[0];
    if (shrinkKey) foamText = '<br>Усадка по паспорту: ' + esc(sku.specs[shrinkKey]);
    else foamText = '<br><small>Усадка пены в паспорте не указана — заложите запас вручную.</small>';
  }

  start('Калькулятор', ['Меню', 'Калькулятор', calcModeName(), sku.sku]);
  var msg = crumbs() + '<span class="label">Результат · ' + esc(calcModeName()) + '</span><b>' + esc(sku.sku) + '</b><br><br>';
  if (CALC2.mode === 'igu' || CALC2.mode === 'struct' || CALC2.mode === 'foam' || CALC2.mode === 'seam') {
    msg += 'Объём: <b>' + (v.vol * 1e6).toFixed(0) + ' см³</b> (' + (v.vol * 1000).toFixed(2) + ' л)<br>';
  }
  if (CALC2.mode !== 'tape' && CALC2.mode !== 'primer') {
    msg += 'Плотность: ' + dens.value.toFixed(3) + ' г/см³' + dens.warn + '<br>';
  }
  if (total !== null) {
    msg += 'Масса: <b>' + mass.toFixed(2) + ' кг</b><br>';
    msg += 'Коэффициент: ' + esc(COEFS[CALC2.coefIdx][0]) + ' ×' + coef.toFixed(2) + '<br>';
    msg += 'Итого к заказу: <b>' + total.toFixed(2) + ' кг</b><br>';
    msg += 'Фасовка: ' + esc(pack.label) + ' · упаковок: <b>' + count + ' шт</b><br>';
  }
  msg += abText + foamText + extra + out + tempWarn(sku, p.temp);
  addMsg(msg);

  var btns = [];
  COEFS.forEach(function (c, i) {
    if (i === CALC2.coefIdx) return;
    btns.push({ text: 'Коэффициент: ' + c[0] + ' ×' + c[1].toFixed(2), action: function () { CALC2.coefIdx = i; LAST_COEF = i; renderCalcMode(); } });
  });
  if (packs.length > 1) {
    packs.forEach(function (pk, i) {
      if (i === idx) return;
      btns.push({ text: 'Фасовка: ' + pk.label, action: function () { CALC2.packIdx = i; renderCalcMode(); } });
    });
  }
  btns.push({
    text: 'Оставить заявку',
    action: function () {
      LEAD_TYPE = 'price';
      var lines = [];
      lines.push('Режим: ' + calcModeName() + (CALC2.sub ? ', ' + CALC2.sub : ''));
      lines.push('Артикул: ' + sku.sku);
      if (v.vol > 0) lines.push('Объём: ' + (v.vol * 1000).toFixed(2) + ' л');
      if (total !== null) {
        lines.push('Масса без коэффициента: ' + mass.toFixed(2) + ' кг');
        lines.push('Коэффициент: ' + COEFS[CALC2.coefIdx][0] + ' ×' + coef.toFixed(2));
        lines.push('Итого к заказу: ' + total.toFixed(2) + ' кг');
        lines.push('Фасовка: ' + pack.label + ' × ' + count + ' шт');
      }
      leadForm({ sku: sku.sku, question: 'Расчёт: ' + calcModeName(), calc: lines.join('\n') });
    },
    cls: 'cta'
  });
  btns.push({ text: 'Другой режим', action: function () { calcScreen(sku.sku); } });
  btns.push({ text: 'Карточка SKU', action: function () { showCard(sku); } });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function calcResult(type, vals, sku) {
  CALC2 = { mode: 'seam', sub: null, params: {}, sku: sku.sku, packIdx: 0, coefIdx: 0 };
  if (type === 'rect') { CALC2.sub = 'rect'; CALC2.params = { w: vals.w, d: vals.d, l: vals.l, temp: null }; }
  if (type === 'tri') { CALC2.sub = 'tri'; CALC2.params = { a: vals.a, l: vals.l, temp: null }; }
  if (type === 'circle') { CALC2.sub = 'circle'; CALC2.params = { d: vals.d, l: vals.l, temp: null }; }
  if (type === 'flat') { CALC2.sub = 'flat'; CALC2.params = { s: vals.s, t: vals.t, temp: null }; }
  renderCalcMode();
}

/* ===== v25: события воронки ===== */
function logEvent(type, data) {
  try {
    fetch('/api/event', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.assign({ type: type }, data || {}))
    }).catch(function () {});
  } catch (e) {}
}


/* демо-режим: если сервера нет, заявки недоступны */
fetch('/api/health').then(function (r) { return r.json(); }).then(function () { window.__demo = false; }).catch(function () { window.__demo = true; });
