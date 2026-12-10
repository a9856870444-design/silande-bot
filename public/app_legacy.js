let DB = null;
const NAV = [];
function pushNav(name, fn) { NAV.push({ name, fn }); }
function backNav() { if (NAV.length > 1) { NAV.pop(); NAV[NAV.length-1].fn(); } else mainMenu(); }
const FAV = JSON.parse(localStorage.getItem('fav') || '[]');
function toggleFav(sku) { const i = FAV.indexOf(sku); if (i === -1) FAV.push(sku); else FAV.splice(i, 1); localStorage.setItem('fav', JSON.stringify(FAV)); }
const COMPARE = [];
function toggleCompare(sku) { const i = COMPARE.indexOf(sku); if (i === -1) { if (COMPARE.length < 3) COMPARE.push(sku); } else COMPARE.splice(i, 1); }
function showBreadcrumbs() { if (NAV.length <= 1) return ''; return '<div style="font-family:var(--mono);font-size:10px;color:var(--text-faint);margin-bottom:8px">' + NAV.map(n => n.name).join(' / ') + '</div>'; }
const chat = document.getElementById('chat');
const panel = document.getElementById('panel');
const status = document.getElementById('status');

function isDesktop() { return window.matchMedia('(min-width: 860px)').matches; }

function addMsg(html, sender = 'bot') {
  const d = document.createElement('div');
  d.className = 'msg ' + sender;
  d.innerHTML = html;
  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;
  return d;
}

function addKB(buttons, grid = false) {
  const kb = document.createElement('div');
  kb.className = 'kb' + (grid ? ' grid2' : '');
  buttons.forEach(b => {
    const btn = document.createElement('button');
    btn.className = 'btn ' + (b.cls || '');
    btn.textContent = b.text;
    btn.addEventListener('click', b.action);
    kb.appendChild(btn);
  });
  chat.appendChild(kb);
  chat.scrollTop = chat.scrollHeight;
}

function clearChat() { chat.innerHTML = ''; }
function clearPanel() {
  panel.innerHTML = '<div class="panel-empty"><span class="line">// no selection</span><span class="line">Выберите SKU в чате — карточка появится здесь.</span></div>';
}

function handleDeepLink() {
  const params = new URLSearchParams(window.location.search);
  const s = params.get('start') || params.get('sku');
  if (!s) return false;
  const found = DB.sku.find(x => x.sku.toUpperCase() === s.toUpperCase());
  if (found) { setTimeout(() => showCard(found), 300); return true; }
  return false;
}

async function init() {
  try {
    const res = await fetch('mf2158_bot.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    DB = await res.json();
    status.textContent = `${DB.sku.length} sku · ${DB.qa.length} qa`;
    if (!handleDeepLink()) mainMenu();
  } catch (e) {
    addMsg('Не удалось загрузить базу. Проверьте, что файл <b>mf2158_bot.json</b> лежит рядом с index.html.<br><br><small>' + e.message + '</small>');
    status.textContent = 'offline';
  }
}

function mainMenu() {
  clearChat();
  clearPanel();

  addMsg('<span class="label">Silande / Catalog</span>Введите артикул или вопрос:');

  const input = document.createElement('input');
  input.className = 'search-input';
  input.placeholder = 'MF2158, плотность, температура, для стекла...';
  input.autocomplete = 'off';

  const dropdown = document.createElement('div');
  dropdown.className = 'suggestions';
  dropdown.style.display = 'none';

  const allHints = [];
  DB.sku.forEach(s => allHints.push({ type: 'sku', text: s.sku, sku: s }));
  DB.sku.forEach(s => Object.keys(s.specs || {}).forEach(k => allHints.push({ type: 'spec', text: k, sku: s })));
  DB.sku.forEach(s => (s.qa || []).forEach(q => allHints.push({ type: 'qa', text: q.q, qa: q, sku: s })));

  input.addEventListener('input', () => {
    const val = input.value.toLowerCase().trim();
    if (!val) { dropdown.style.display = 'none'; return; }
    const matches = allHints.filter(h => h.text.toLowerCase().includes(val)).slice(0, 8);
    if (!matches.length) { dropdown.style.display = 'none'; return; }
    dropdown.innerHTML = '';
    matches.forEach(m => {
      const item = document.createElement('div');
      item.className = 'suggestion-item';
      item.textContent = m.text;
      item.addEventListener('click', () => {
        input.value = m.text;
        dropdown.style.display = 'none';
        if (m.type === 'qa') showQA(m.qa);
        else showCard(m.sku);
      });
      dropdown.appendChild(item);
    });
    dropdown.style.display = 'block';
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { dropdown.style.display = 'none'; smartSearch(input.value.trim()); }
  });

  chat.appendChild(input);
  chat.appendChild(dropdown);
  chat.scrollTop = chat.scrollHeight;
  setTimeout(() => input.focus(), 100);

  // Группы кнопок (сворачиваемые)
  const groups = [
    { title: 'Инструмент', items: [
      { text: 'Подбор по параметрам', action: paramScreen },
      { text: 'Калькулятор расхода', action: () => calcScreen(null) },
      { text: 'Связаться с технологом', action: technologistScreen },
      { text: 'Запросить образец / Прайс', action: sampleScreen },
    ]},
    { title: 'Каталог', items: [
      { text: 'Каталог по химии', action: categoryScreen },
      { text: 'Q&A по артикулам', action: qaScreen },
    ]},
    { title: 'Документы', items: [
      { text: 'Документация (TDS/MSDS)', action: docsScreen },
    ]},
    { title: 'Компания', items: [
      { text: 'О компании и опыт', action: aboutScreen },
    ]},
  ];

  groups.forEach(g => {
    const det = document.createElement('details');
    det.className = 'menu-group';
    const sum = document.createElement('summary');
    sum.className = 'menu-group-title';
    sum.textContent = g.title;
    det.appendChild(sum);
    const kb = document.createElement('div');
    kb.className = 'kb';
    g.items.forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'btn ' + (b.cls || '');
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
  cta.addEventListener('click', () => leadForm());
  chat.appendChild(cta);
    chat.scrollTop = chat.scrollHeight;
}

function smartSearch(q) {
  if (!q) return;
  const upper = q.toUpperCase();
  const lower = q.toLowerCase();
  const exact = DB.sku.find(s => s.sku.toUpperCase() === upper);
  if (exact) return showCard(exact);
  const skuMatch = DB.sku.find(s => upper.includes(s.sku.toUpperCase()));
  if (skuMatch) return showCard(skuMatch);
  for (const s of DB.sku) {
    for (const [k, v] of Object.entries(s.specs || {})) {
      if (k.toLowerCase().includes(lower) || String(v).toLowerCase().includes(lower)) return showCard(s);
    }
  }
  for (const s of DB.sku) {
    for (const qa of s.qa || []) {
      if (qa.q.toLowerCase().includes(lower)) { showQA(qa); return; }
    }
  }
  notFound(q);
}

function notFound(q) {
  clearChat();
  clearPanel();
  addMsg(`<span class="label">Not found</span>По запросу «${q}» ничего не найдено.<br><br>Оставьте заявку — технолог ответит лично.`);
  addKB([
    { text: 'Оставить заявку', action: () => leadForm(q), cls: 'cta' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function leadForm(prefill) {
  clearChat();
  clearPanel();
  const p = (typeof prefill === 'object' && prefill) ? prefill : {};
  const defaultQuestion = p.question || (typeof prefill === 'string' ? prefill : '');
  const defaultSku = p.sku || '';
  const defaultCalc = p.calc || '';

  addMsg('<span class="label">Заявка</span>Проверьте данные и отправьте. Можно отредактировать любое поле.');

  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '10px';
  wrap.style.marginTop = '12px';

  function addField(id, label, ph, value) {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.flexDirection = 'column';
    row.innerHTML = '<label style="font-family:var(--mono);font-size:10px;color:var(--text-faint);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:3px">' + label + '</label>';
    const inp = document.createElement('input');
    inp.className = 'search-input';
    inp.id = 'lead_' + id;
    inp.placeholder = ph;
    if (value) inp.value = value;
    row.appendChild(inp);
    wrap.appendChild(row);
    return inp;
  }

  addField('name', 'Имя', 'Алена', '');
  addField('contact', 'Телефон или @username', '+7... или @alena', '');
  addField('sku', 'Артикул', 'MF2158', defaultSku);
  addField('question', 'Вопрос', 'Опишите задачу', defaultQuestion);

  if (defaultCalc) {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.flexDirection = 'column';
    row.innerHTML = '<label style="font-family:var(--mono);font-size:10px;color:var(--text-faint);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:3px">Расчёт</label>';
    const ta = document.createElement('textarea');
    ta.className = 'search-input';
    ta.id = 'lead_calc';
    ta.rows = 5;
    ta.value = defaultCalc;
    ta.style.resize = 'vertical';
    ta.style.fontFamily = 'var(--mono)';
    ta.style.fontSize = '12px';
    row.appendChild(ta);
    wrap.appendChild(row);
  }

  const consentRow = document.createElement('label');
  consentRow.style.display = 'flex';
  consentRow.style.alignItems = 'flex-start';
  consentRow.style.gap = '8px';
  consentRow.style.fontSize = '12px';
  consentRow.style.color = 'var(--text-dim)';
  consentRow.style.marginTop = '4px';
  consentRow.innerHTML = '<input type="checkbox" id="lead_consent" style="margin-top:2px"><span>Согласен на обработку персональных данных (152-ФЗ) и с <a href="#" style="color:var(--accent)">политикой конфиденциальности</a></span>';
  wrap.appendChild(consentRow);

  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;

  addKB([
    { text: 'Отправить заявку', action: function() {
      var name = document.getElementById('lead_name').value.trim();
      var contact = document.getElementById('lead_contact').value.trim();
      var sku = document.getElementById('lead_sku').value.trim();
      var question = document.getElementById('lead_question').value.trim();
      var calcEl = document.getElementById('lead_calc');
      var calc = calcEl ? calcEl.value.trim() : '';
      if (!name || !contact) {
        addMsg('Заполните имя и контакт.');
        return;
      }
      if (!/^\+?[\d\s\-()]{7,20}$/.test(contact) && !/^@[a-zA-Z0-9_]{4,32}$/.test(contact)) {
        addMsg('Проверьте формат контакта: телефон (+7...) или @username.');
        return;
      }
      const consent = document.getElementById('lead_consent');
      if (!consent || !consent.checked) {
        addMsg('Необходимо согласие на обработку персональных данных.');
        return;
      }
      const last = parseInt(localStorage.getItem('lastLead') || '0');
      if (Date.now() - last < 5 * 60 * 1000) {
        addMsg('Заявка уже отправлена недавно. Подождите 5 минут или свяжитесь с менеджером.');
        return;
      }
      localStorage.setItem('lastLead', Date.now().toString());
      var payload = { name: name, contact: contact, sku: sku, question: question, calc: calc, client_type: window.__leadType || 'webapp' };
      fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }).catch(function () {});
      if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.sendData) { try { window.Telegram.WebApp.sendData(JSON.stringify(payload)); } catch (e) {} }
      clearChat();
      var html = '<span class="label">Готово</span>Заявка принята:<br><br><b>Имя:</b> ' + name + '<br><b>Контакт:</b> ' + contact;
      if (sku) html += '<br><b>Артикул:</b> ' + sku;
      if (question) html += '<br><b>Вопрос:</b> ' + question;
      if (calc) html += '<br><b>Расчёт:</b><br><pre style="white-space:pre-wrap;font-family:var(--mono);font-size:11px;color:var(--text-dim);margin:4px 0">' + calc + '</pre>';
      html += '<br>В боте заявка уйдёт в Битрикс24. Менеджер свяжется в течение рабочего дня.';
      addMsg(html);
      addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
    }, cls: 'cta' },
    { text: 'Отмена', action: mainMenu, cls: 'back' }
  ]);
}

function searchScreen() {
  clearChat();
  addMsg('<span class="label">Search</span>Введите артикул (например, <b>MF2158</b>):');
  const input = document.createElement('input');
  input.className = 'search-input';
  input.placeholder = 'MF...';
  input.autocomplete = 'off';
  input.autocapitalize = 'characters';
  input.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(input.value.trim()); });
  chat.appendChild(input);
  chat.scrollTop = chat.scrollHeight;
  setTimeout(() => input.focus(), 100);
  addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
}

function doSearch(q) {
  if (!q) return;
  const found = DB.sku.find(s => s.sku.toUpperCase() === q.toUpperCase());
  if (found) showCard(found);
  else {
    clearChat();
    addMsg(`<span class="label">Not found</span>Артикул <b>${q}</b> не найден. Попробуйте ещё раз или свяжитесь с технологом.`);
    addKB([
      { text: 'Искать снова', action: searchScreen },
      { text: 'Связаться с технологом', action: () => addMsg('<span class="label">Contact</span>Форма связи (заглушка). В боте здесь будет сбор имени и контакта.'), cls: 'cta' },
      { text: 'В меню', action: mainMenu, cls: 'back' }
    ]);
  }
}

function categoryScreen() {
  clearChat();
  clearPanel();
  addMsg('<span class="label">Catalog</span>Каталог по химии. Выберите категорию:');
  const cats = [...new Set(DB.sku.map(s => s.chemistry || s.category || 'Прочее'))];
  const btns = cats.map(c => ({ text: c, action: () => skuList(c) }));
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns, true);
}

function skuList(cat) {
  clearChat();
  clearPanel();
  const items = DB.sku.filter(s => (s.chemistry || s.category) === cat);
  addMsg(`<span class="label">${cat} / ${items.length} sku</span>Выберите продукт:`);
  const btns = items.map(s => ({ text: s.sku, action: () => showCard(s) }));
  btns.push({ text: 'К категориям', action: categoryScreen, cls: 'back' });
  addKB(btns);
}

function buildCardHtml(sku) {
  let html = `<span class="label">SKU</span><div class="sku-tag">${sku.sku}</div>`;
  if (sku.name && sku.name !== sku.sku) html += `<div class="sku-name">${sku.name}</div>`;
  html += `<div class="spec"><span class="k">Тип</span><span class="v">${sku.product_type || sku.entity || sku.category || '—'}</span></div>`;
  if (sku.chemistry && sku.chemistry !== '—') html += `<div class="spec"><span class="k">Химия</span><span class="v">${sku.chemistry}</span></div>`;
  if (sku.component && sku.component !== '—') html += `<div class="spec"><span class="k">Компонент</span><span class="v">${sku.component}</span></div>`;
  if (sku.packaging && sku.packaging !== '—') html += `<div class="spec"><span class="k">Фасовка</span><span class="v">${Array.isArray(sku.packaging) ? sku.packaging.join(' · ') : sku.packaging}</span></div>`;
  if (sku.purpose && sku.purpose !== '—') html += `<div class="spec"><span class="k">Назначение</span><span class="v">${sku.purpose}</span></div>`;
  return html;
}

function buildPanelHtml(sku) {
  let h = `<div class="panel-title">${sku.sku}</div>`;
  if (sku.name && sku.name !== sku.sku) h += `<div class="panel-sub">${sku.name}</div>`;

  // Основное
  h += `<div class="panel-section"><h4>Основное</h4>`;
  h += row('Тип', sku.product_type || sku.entity || sku.category || '—');
  if (sku.chemistry && sku.chemistry !== '—') h += row('Химия', sku.chemistry);
  if (sku.component && sku.component !== '—') h += row('Компонентность', sku.component);
  if (sku.purpose && sku.purpose !== '—') h += row('Назначение', sku.purpose);
  h += `</div>`;

  // Фасовка
  if (sku.packaging && sku.packaging !== '—') {
    h += `<div class="panel-section"><h4>Фасовка</h4><ul class="panel-variants">`;
    const packs = Array.isArray(sku.packaging) ? sku.packaging : [sku.packaging];
    packs.forEach(p => { h += `<li><strong>${p}</strong></li>`; });
    h += `</ul></div>`;
  }

  // Характеристики — сгруппированы
  if (sku.specs && Object.keys(sku.specs).length > 0) {
    const groups = {
      'Технические характеристики': [],
      'Температура и стойкость': [],
      'Условия применения': [],
      'Упаковка и хранение': [],
      'Соответствие': [],
      'Прочее': []
    };
    Object.entries(sku.specs).forEach(([k, v]) => {
      if (!v) return;
      const s = String(v).trim();
      if (!s || (s.startsWith('(') && s.endsWith(')'))) return;
      if (s === k) return;
      const kl = k.toLowerCase();
      if (/температур|термо|мороз|уф|стойкост|огнестойк|класс|кислород/.test(kl)) groups['Температура и стойкость'].push([k, v]);
      else if (/время|жизн|отвержд|высыхан|нанесен|расход|скорость/.test(kl)) groups['Условия применения'].push([k, v]);
      else if (/упаков|хранен|фасов|срок|вес|масса|объем|объём|банка|коробка|канистра|туба|картридж/.test(kl)) groups['Упаковка и хранение'].push([k, v]);
      else if (/rohs|reach|гост|стандарт|сертифик|соответств|iso|etag|gb/.test(kl)) groups['Соответствие'].push([k, v]);
      else if (/адгези|плотност|прочност|удлинен|тв[её]рдост|модуль|вязкост|цвет|тиксотроп|шор|деформ|внешний вид|состав|сила|разрыв|растяжен|провисан|экструз|липкост|подвижк|усадк|эластич|восстановлен|пенетрац|светопрониц|теплопровод|летуч|потемнен|запотеван|горюч|воспламен|мелован|растрескиван|пятен|пятн|очистк|водонепрониц|твердых частиц|спектроскоп|термогравиметр|инфракрасн|усталост|Na Cl|SO2|механическ|полимеризац|толщин|глубин|ширин|шва|шнур|способност|тип|основа|проницаем|потускнен|изменен|через|погружен|распылен|климат|циклов/.test(kl)) groups['Технические характеристики'].push([k, v]);
      else groups['Прочее'].push([k, v]);
    });
    Object.entries(groups).forEach(([title, items]) => {
      if (items.length === 0) return;
      h += `<details class="panel-section" open><summary><span class="sec-title">${title}</span><span class="sec-count">(${items.length})</span></summary>`;
      items.forEach(([k, v]) => { h += row(k, v); });
      h += `</details>`;
    });
  }

  // Варианты и документы
  if (sku.variants && sku.variants.length) {
    h += `<div class="panel-section"><h4>Варианты и документы</h4><ul class="panel-variants">`;
    sku.variants.forEach(v => {
      h += `<li><strong>${v.variant || 'стандарт'}</strong>${v.file ? '<small>' + v.file + '</small>' : ''}</li>`;
    });
    h += `</ul></div>`;
  }

  // Действия
  h += `<div class="panel-actions">`;
  h += `<button class="btn cta" onclick="alert('Форма заявки (заглушка)')">Оставить заявку</button>`;
  h += `<button class="btn" onclick="alert('TDS (заглушка)')">Скачать TDS</button>`;
  h += `<button class="btn" onclick="alert('Форма технолога (заглушка)')">Связаться с технологом</button>`;
  h += `</div>`;
  return h;
}

function row(k, v) { return `<div class="panel-row"><span class="k">${k}</span><span class="v">${v}</span></div>`; }

function showCard(sku) {
  clearChat();
  clearPanel();
  addMsg(buildCardHtml(sku));
  if (isDesktop()) panel.innerHTML = buildPanelHtml(sku);
  addKB([
    { text: 'Оставить заявку', action: () => leadForm({ sku: sku.sku, question: (sku.name || '') }), cls: 'cta' },
    { text: (FAV.includes(sku.sku) ? 'Убрать из избранного' : 'В избранное'), action: () => { toggleFav(sku.sku); showCard(sku); } },
    { text: 'Копировать артикул', action: () => { navigator.clipboard.writeText(sku.sku); addMsg('Артикул ' + sku.sku + ' скопирован.'); } },
    { text: 'Поделиться ссылкой', action: () => {
      const url = window.location.origin + window.location.pathname + '?start=' + sku.sku;
      if (navigator.share) navigator.share({ title: sku.sku, url });
      else { navigator.clipboard.writeText(url); addMsg('Ссылка скопирована: ' + url); }
    } },
    { text: 'Добавить к сравнению', action: () => { toggleCompare(sku.sku); addMsg('В сравнении: ' + (COMPARE.length ? COMPARE.join(', ') : 'пусто')); } },
    { text: 'Подбор по параметрам', action: paramScreen },
    { text: 'Калькулятор расхода', action: () => calcScreen(sku.sku) },
    { text: 'Связаться с технологом', action: technologistScreen },
    { text: 'Запросить образец / Прайс', action: sampleScreen },
    { text: 'К списку', action: () => skuList(sku.chemistry || sku.category), cls: 'back' }
  ]);
}

function paramScreen() {
  clearChat();
  clearPanel();
  addMsg('<span class="label">Подбор / Шаг 1</span>Выберите химию:');
  const cats = [...new Set(DB.sku.map(s => s.chemistry).filter(Boolean))];
  const btns = cats.map(c => {
    const n = DB.sku.filter(s => s.chemistry === c).length;
    return { text: `${c} (${n})`, action: () => paramConditions(c, null) };
  });
  btns.push({ text: `Все химии (${DB.sku.length})`, action: () => paramConditions(null, null) });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns, true);
}

function paramComponent(chem) {
  clearChat();
  const filtered = chem ? DB.sku.filter(s => s.chemistry === chem) : DB.sku;
  addMsg(`<span class="label">Подбор / Шаг 2</span>Химия: ${chem || 'все'}<br>Компонентность:`);
  const comps = [...new Set(filtered.map(s => s.component).filter(c => c && c !== '—'))];
  const btns = comps.map(c => {
    const n = filtered.filter(s => s.component === c).length;
    return { text: `${c} (${n})`, action: () => paramConditions(chem, c) };
  });
  btns.push({ text: `Любая (${filtered.length})`, action: () => paramConditions(chem, null) });
  btns.push({ text: 'Назад', action: paramScreen, cls: 'back' });
  addKB(btns, true);
}

function paramConditions(chem, comp) {
  clearChat();
  let base = DB.sku;
  if (chem) base = base.filter(s => s.chemistry === chem);
  if (comp) base = base.filter(s => s.component === comp);
  addMsg(`<span class="label">Подбор / Шаг 3</span>Химия: ${chem || 'все'} · Компонент: ${comp || 'любая'}<br>Условия (показываем только те, что дают результат):`);

  const conds = [];
  const tempCount = base.filter(s => {
    const t = Object.entries(s.specs || {}).find(([k]) => /температур/i.test(k));
    if (!t) return false;
    const m = String(t[1]).match(/\d{2,3}/g);
    return m && m.some(n => parseInt(n) > 200);
  }).length;
  if (tempCount > 0) conds.push({ text: `Высокая температура >200°C (${tempCount})`, action: () => paramResult(chem, comp, 'temp') });

  const fireCount = base.filter(s => Object.entries(s.specs || {}).some(([k, v]) => /огнестойк|горюч|воспламен/i.test(k) && /v-?0/i.test(String(v)))).length;
  if (fireCount > 0) conds.push({ text: `Огнестойкость V0 (${fireCount})`, action: () => paramResult(chem, comp, 'fire') });

  const metalCount = base.filter(s => Object.entries(s.specs || {}).some(([k]) => /металл|алюмин|стал/i.test(k))).length;
  if (metalCount > 0) conds.push({ text: `Адгезия к металлу (${metalCount})`, action: () => paramResult(chem, comp, 'metal') });

  const btns = conds.length ? conds : [{ text: 'Условий нет — показать все', action: () => paramResult(chem, comp, null) }];
  btns.push({ text: `Показать все (${base.length})`, action: () => paramResult(chem, comp, null) });
  btns.push({ text: 'Назад', action: paramScreen, cls: 'back' });
  addKB(btns);
}

function paramResult(chem, comp, cond) {
  clearChat();
  let list = DB.sku;
  if (chem) list = list.filter(s => s.chemistry === chem);
  if (comp) list = list.filter(s => s.component === comp);
  if (cond === 'temp') {
    list = list.filter(s => {
      const t = Object.entries(s.specs || {}).find(([k]) => /температур/i.test(k));
      if (!t) return false;
      const m = String(t[1]).match(/\d{2,3}/g);
      return m && m.some(n => parseInt(n) > 200);
    });
  }
  if (cond === 'fire') list = list.filter(s => Object.entries(s.specs || {}).some(([k, v]) => /огнестойк|горюч|воспламен/i.test(k) && /v-?0/i.test(String(v))));
  if (cond === 'metal') list = list.filter(s => Object.entries(s.specs || {}).some(([k]) => /металл|алюмин|стал/i.test(k)));

  addMsg(`<span class="label">Результат</span>Найдено: ${list.length} SKU`);
  const btns = list.map(s => ({ text: s.sku + ' — ' + (s.purpose || s.product_type || ''), action: () => showCard(s) }));
  btns.push({ text: 'Начать заново', action: paramScreen, cls: 'back' });
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function calcScreen(preSku) {
  clearChat();
  clearPanel();
  window.__calcSku = preSku || null;
  addMsg('<span class="label">Калькулятор / Шаг 1</span>Тип шва:' + (preSku ? '<br>Артикул: <b>' + preSku + '</b>' : ''));
  addKB([
    { text: 'Прямоугольный', action: () => calcInput('rect') },
    { text: 'Треугольный', action: () => calcInput('tri') },
    { text: 'Круглый', action: () => calcInput('circle') },
    { text: 'Плоский (площадь)', action: () => calcInput('flat') },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ], true);
}

function calcInput(type) {
  clearChat();
  addMsg('<span class="label">Калькулятор / Шаг 2</span>Введите размеры:');
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '8px';

  const fields = [];
  function addField(label, id, placeholder) {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.flexDirection = 'column';
    row.innerHTML = `<label style="font-family:var(--mono);font-size:11px;color:var(--text-faint);text-transform:uppercase;margin-bottom:2px">${label}</label>`;
    const inp = document.createElement('input');
    inp.className = 'search-input';
    inp.id = id;
    inp.placeholder = placeholder;
    inp.type = 'number';
    row.appendChild(inp);
    wrap.appendChild(row);
    fields.push({ id, inp });
    return inp;
  }

  if (type === 'rect') {
    addField('Ширина (мм)', 'w', '20');
    addField('Глубина (мм)', 'd', '10');
    addField('Длина (пог. м)', 'l', '100');
  } else if (type === 'tri') {
    addField('Катет (мм)', 'a', '15');
    addField('Длина (пог. м)', 'l', '100');
  } else if (type === 'circle') {
    addField('Диаметр (мм)', 'd', '10');
    addField('Длина (пог. м)', 'l', '100');
  } else if (type === 'flat') {
    addField('Площадь (м²)', 's', '50');
    addField('Толщина слоя (мм)', 't', '2');
  }

  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;
  setTimeout(() => fields[0].inp.focus(), 100);

  addKB([
    { text: 'Рассчитать', action: () => calcPick(type, fields) },
    { text: 'Назад', action: calcScreen, cls: 'back' }
  ]);
}

function calcPick(type, fields) {
  const vals = {};
  fields.forEach(f => { vals[f.id] = parseFloat(f.inp.value) || 0; });
  if (Object.values(vals).some(v => v <= 0)) {
    addMsg('Заполните все поля положительными числами.');
    return;
  }
  // Если артикул предвыбран — сразу расчёт
  if (window.__calcSku) {
    const sku = DB.sku.find(s => s.sku === window.__calcSku);
    if (sku) return calcResult(type, vals, sku);
  }
  clearChat();
  addMsg('<span class="label">Калькулятор / Шаг 3</span>Выберите продукт из списка или начните вводить артикул:');
  const btns = DB.sku.map(s => ({ text: s.sku, action: () => calcResult(type, vals, s) }));
  btns.push({ text: 'Назад', action: () => calcInput(type), cls: 'back' });
  addKB(btns);
}

function calcResult(type, vals, sku) {
  clearChat();
  let vol_m3 = 0;
  if (type === 'rect') vol_m3 = (vals.w/1000) * (vals.d/1000) * vals.l;
  if (type === 'tri') vol_m3 = Math.pow(vals.a/1000, 2) / 2 * vals.l;
  if (type === 'circle') vol_m3 = Math.PI * Math.pow(vals.d/1000, 2) / 4 * vals.l;
  if (type === 'flat') vol_m3 = vals.s * (vals.t/1000);

  const vol_cm3 = vol_m3 * 1e6;
  const vol_l = vol_m3 * 1000;

  const densEntry = Object.entries(sku.specs || {}).find(([k]) => /плотност/i.test(k));
  const densStr = densEntry ? String(densEntry[1]) : '';
  const densNum = densStr.match(/[0-9]+([.,][0-9]+)?/);
  let density = densNum ? parseFloat(densNum[0].replace(',', '.')) : 1.3;
  if (densStr.indexOf('кг/м') !== -1) density = density / 1000;
  const densWarn = densNum ? '' : ' (плотность не найдена, принято 1.3)';

  const mass = vol_cm3 * density / 1000;
  const mass_safe = mass * 1.10;

  let pack = 15;
  const packStr = Array.isArray(sku.packaging) ? sku.packaging.join(' ') : String(sku.packaging || '');
  const kgm = packStr.match(/([0-9]+([.,][0-9]+)?)\s*кг/i);
  const lm = packStr.match(/([0-9]+([.,][0-9]+)?)\s*(мл|л)/i);
  if (kgm) pack = parseFloat(kgm[1].replace(',', '.')) || 15;
  else if (lm) { var lv = parseFloat(lm[1].replace(',', '.')) || 0; pack = lm[3].toLowerCase() === 'мл' ? lv / 1000 : lv; }
  if (!pack || pack <= 0) pack = 15;

  const packs = Math.ceil(mass_safe / pack);

  let abInfo = '';
  if (sku.component === '2К') {
    const ab = Object.entries(sku.specs || {}).find(([k]) => /A:B|соотнош/i.test(k));
    if (ab) abInfo = '<br>Соотношение A:B: ' + ab[1];
  }

  addMsg('<span class="label">Результат</span><b>' + sku.sku + '</b><br><br>' +
    'Объём шва: <b>' + vol_cm3.toFixed(0) + ' см³</b> (' + vol_l.toFixed(2) + ' л)<br>' +
    'Плотность: ' + density.toFixed(3) + ' г/см³' + densWarn + '<br>' +
    'Масса: <b>' + mass.toFixed(2) + ' кг</b><br>' +
    'С запасом 10%: <b>' + mass_safe.toFixed(2) + ' кг</b>' + abInfo + '<br><br>' +
    'Фасовка: ' + pack + ' кг<br>' +
    'Упаковок: <b>' + packs + ' шт</b>');

  addKB([
    { text: 'Оставить заявку', action: () => leadForm({
      sku: sku.sku,
      question: 'Расчёт расхода: ' + (sku.purpose || sku.name || ''),
      calc: 'Объём: ' + vol_cm3.toFixed(0) + ' см³ (' + vol_l.toFixed(2) + ' л)\n' +
            'Плотность: ' + density.toFixed(3) + ' г/см³\n' +
            'Масса: ' + mass.toFixed(2) + ' кг\n' +
            'С запасом 10%: ' + mass_safe.toFixed(2) + ' кг\n' +
            'Упаковок по ' + pack + ' кг: ' + packs + ' шт'
    }), cls: 'cta' },
    { text: 'Пересчитать', action: calcScreen },
    { text: 'Карточка SKU', action: () => showCard(sku) },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function aboutScreen() {
  clearChat();
  clearPanel();
  addMsg('<span class="label">О компании</span><b>Silande</b> — производитель герметиков, клеев и покрытий с 1983 года.<br><br>40 лет опыта · 100+ стандартов · >100 R&D инженеров');
  addKB([
    { text: 'Направления применения', action: aboutIndustries },
    { text: 'Сертификаты и стандарты', action: aboutCerts },
    { text: 'Референсы и кейсы', action: aboutCases },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function aboutIndustries() {
  clearChat();
  addMsg('<span class="label">О компании / Отрасли</span>Выберите направление:');
  addKB([
    { text: 'Строительство', action: () => aboutIndustryDetail('Строительство') },
    { text: 'Инфраструктура', action: () => aboutIndustryDetail('Инфраструктура') },
    { text: 'Транспорт', action: () => aboutIndustryDetail('Транспорт') },
    { text: 'Промышленность и энергетика', action: () => aboutIndustryDetail('Промышленность') },
    { text: 'Специальное', action: () => aboutIndustryDetail('Специальное') },
    { text: 'Назад', action: aboutScreen, cls: 'back' }
  ]);
}

function aboutIndustryDetail(name) {
  clearChat();
  const data = {
    'Строительство': 'ИЖС · Коммерческое · Стеклопакеты · Мокрые зоны',
    'Инфраструктура': 'Дороги · Мосты · Аэропорты · Метро · Тоннели',
    'Транспорт': 'Авто · ЖД · Авиация · Судостроение',
    'Промышленность': 'Солнечная энергетика · LED · Антикоррозия',
    'Специальное': 'Военное назначение · Огнестойкие конструкции'
  };
  addMsg(`<span class="label">${name}</span>${data[name] || ''}<br><br>Продукты для этого направления — в каталоге.`);
  addKB([
    { text: 'Открыть каталог', action: categoryScreen },
    { text: 'Назад', action: aboutIndustries, cls: 'back' }
  ]);
}

function aboutCerts() {
  clearChat();
  addMsg('<span class="label">Сертификаты</span>ROHS · REACH · ГОСТ · Огнестойкость FV-0 · Отраслевые сертификаты (авто, авиация, строительство)');
  addKB([{ text: 'Назад', action: aboutScreen, cls: 'back' }]);
}

function aboutCases() {
  clearChat();
  addMsg('<span class="label">Референсы</span>Примеры объектов по отраслям — в разработке. Кейсы: «Какой продукт и почему».');
  addKB([{ text: 'Назад', action: aboutScreen, cls: 'back' }]);
}

function docsScreen() {
  clearChat();
  clearPanel();
  addMsg('<span class="label">Документация</span>Выберите SKU — покажем все документы:');
  const btns = DB.sku.map(s => ({ text: s.sku, action: () => docsShow(s) }));
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function docsShow(sku) {
  clearChat();
  addMsg(`<span class="label">${sku.sku} / Документы</span>Доступные файлы:`);
  const btns = [];
  if (sku.variants && sku.variants.length) {
    sku.variants.forEach(v => {
      if (v.file) {
        btns.push({ text: 'TDS: ' + v.file, action: () => window.open('docs/' + encodeURIComponent(v.file), '_blank') });
      }
    });
  }
  btns.push({ text: 'MSDS (запрос)', action: () => alert('MSDS будет по запросу через технолога') });
  btns.push({ text: 'Сертификаты (ROHS/REACH)', action: () => alert('Сертификаты — по запросу') });
  btns.push({ text: 'Назад', action: docsScreen, cls: 'back' });
  addKB(btns);
}

function technologistScreen() {
  clearChat();
  clearPanel();
  addMsg('<span class="label">Связаться с технологом</span>Опишите задачу — инженер ответит лично.<br><br>В боте здесь будет форма: имя, компания, контакт, вопрос. Заявка уйдёт в Битрикс24 с типом «Технолог».');
  addKB([
    { text: 'Оставить заявку', action: () => { window.__leadType = 'tech'; leadForm('Технолог'); }, cls: 'cta' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function sampleScreen() {
  clearChat();
  clearPanel();
  addMsg('<span class="label">Образец / Прайс</span>Запрос образца или прайс-листа.<br><br>В боте здесь будет форма: SKU, количество, адрес доставки. Заявка уйдёт в Битрикс24 с типом «Снабженец».');
  addKB([
    { text: 'Оставить заявку', action: () => { window.__leadType = 'price'; leadForm('Снабженец'); }, cls: 'cta' },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function qaScreen() {
  clearChat();
  clearPanel();
  addMsg('<span class="label">Q&A / Выберите SKU</span>Вопросы есть для каждого артикула:');
  const btns = DB.sku.map(s => ({ text: s.sku, action: () => skuQA(s) }));
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

function skuQA(sku) {
  clearChat();
  clearPanel();
  addMsg(`<span class="label">${sku.sku} / Q&A</span>Выберите вопрос:`);
  const btns = (sku.qa || []).map(q => ({ text: q.q, action: () => showQA(q) }));
  btns.push({ text: 'К списку SKU', action: qaScreen, cls: 'back' });
  addKB(btns);
}

function showQA(q) {
  clearChat();
  addMsg(`<span class="label">Q</span><strong>${q.q}</strong><div class="divider"></div><span class="label">A</span>${q.a}`);
  addKB([{ text: 'К вопросам', action: qaScreen, cls: 'back' }]);
}

window.addEventListener('resize', () => {
  if (!DB) return;
  const tag = chat.querySelector('.sku-tag');
  if (tag) {
    const sku = DB.sku.find(s => s.sku === tag.textContent.trim());
    if (sku) showCard(sku);
  }
});

init();


function showHelp() {
  clearChat();
  addMsg('<span class="label">/help</span><b>Команды:</b><br>/start — главное меню<br>/help — справка<br>/fav — избранное<br>/cancel — отмена<br><br><b>Поиск:</b> введите артикул или вопрос в поле ввода.<br><b>Deep link:</b> ?start=MF2158 откроет карточку.');
  addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
}

function showFav() {
  clearChat();
  if (!FAV.length) { addMsg('Избранное пусто.'); addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]); return; }
  addMsg('<span class="label">/fav</span>Избранные SKU:');
  const btns = FAV.map(s => ({ text: s, action: () => { const sku = DB.sku.find(x => x.sku === s); if (sku) showCard(sku); } }));
  btns.push({ text: 'В меню', action: mainMenu, cls: 'back' });
  addKB(btns);
}

/* ===== DEMO UI v1 ===== */
var CURRENT_SKU = null;

function esc(v) {
  return String(v === undefined || v === null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function row(k, v) {
  return '<div class="panel-row"><span class="k">' + esc(k) + '</span><span class="v">' + esc(v) + '</span></div>';
}

function mainMenu() {
  CURRENT_SKU = null;
  clearChat();
  clearPanel();
  addMsg('<span class="label">Silande / Catalog</span>Введите артикул или вопрос:');

  var input = document.createElement('input');
  input.className = 'search-input';
  input.placeholder = 'MF2158, плотность, температура, для стекла...';
  input.autocomplete = 'off';

  var dd = document.createElement('div');
  dd.className = 'suggestions';
  dd.style.display = 'none';

  var hints = [];
  DB.sku.forEach(function (s) {
    hints.push({ type: 'sku', text: s.sku, sku: s });
    Object.keys(s.specs || {}).forEach(function (k) { hints.push({ type: 'spec', text: k, sku: s }); });
    (s.qa || []).forEach(function (q) { hints.push({ type: 'qa', text: q.q, sku: s }); });
  });

  input.addEventListener('input', function () {
    var val = input.value.toLowerCase().trim();
    if (val === '') { dd.style.display = 'none'; return; }
    var m = hints.filter(function (h) { return h.text.toLowerCase().indexOf(val) >= 0; }).slice(0, 8);
    if (m.length === 0) { dd.style.display = 'none'; return; }
    dd.innerHTML = '';
    m.forEach(function (h) {
      var it = document.createElement('div');
      it.className = 'suggestion-item';
      it.textContent = h.text;
      it.addEventListener('click', function () {
        input.value = h.text;
        dd.style.display = 'none';
        if (h.type === 'qa') { h.sku.qa.forEach(function (q) { if (q.q === h.text) q.__sku = h.sku.sku; }); showQA(h.sku.qa.filter(function (q) { return q.__sku === h.sku.sku; })[0]); }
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

  var groups = [
    { title: 'Инструмент', items: [
      { text: 'Подбор по параметрам', action: paramScreen },
      { text: 'Калькулятор расхода', action: function () { calcScreen(null); } },
      { text: 'Связаться с технологом', action: function () { window.__leadType = 'tech'; technologistScreen(); } },
      { text: 'Образец / прайс', action: function () { window.__leadType = 'price'; sampleScreen(); } }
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
      { text: 'Избранное', action: showFav },
      { text: 'Сравнение', action: compareScreen },
      { text: 'Помощь', action: showHelp }
    ]}
  ];

  groups.forEach(function (g) {
    var det = document.createElement('details');
    det.className = 'menu-group';
    var sum = document.createElement('summary');
    sum.className = 'menu-group-title';
    sum.textContent = g.title;
    det.appendChild(sum);
    var kb = document.createElement('div');
    kb.className = 'kb';
    g.items.forEach(function (b) {
      var btn = document.createElement('button');
      btn.className = 'btn';
      btn.textContent = b.text;
      btn.addEventListener('click', b.action);
      kb.appendChild(btn);
    });
    det.appendChild(kb);
    chat.appendChild(det);
  });

  var cta = document.createElement('button');
  cta.className = 'btn cta';
  cta.textContent = 'Оставить заявку менеджеру';
  cta.addEventListener('click', function () { leadForm(); });
  chat.appendChild(cta);
  chat.scrollTop = chat.scrollHeight;
}

function showCard(sku) {
  CURRENT_SKU = sku.sku;
  clearChat();
  clearPanel();
  addMsg(buildCardHtml(sku));
  if (isDesktop()) panel.innerHTML = buildPanelHtml(sku);

  addKB([
    { text: 'Оставить заявку', action: function () { leadForm({ sku: sku.sku, question: sku.name || '' }); }, cls: 'cta' },
    { text: 'Калькулятор расхода', action: function () { calcScreen(sku.sku); } },
    { text: 'Поделиться', action: function () {
        var url = window.location.origin + window.location.pathname + '?start=' + sku.sku;
        if (navigator.share) navigator.share({ title: sku.sku, url: url });
        else { navigator.clipboard.writeText(url); addMsg('Ссылка скопирована: ' + url); }
      } },
    { text: 'Сравнить', action: function () { toggleCompare(sku.sku); compareScreen(); } },
    { text: 'Технолог', action: function () { window.__leadType = 'tech'; technologistScreen(); } },
    { text: 'К списку', action: function () { skuList(sku.chemistry || sku.category); }, cls: 'back' }
  ]);

  var det = document.createElement('details');
  det.className = 'menu-group';
  det.innerHTML = '<summary class="menu-group-title">Ещё</summary>';
  var kb = document.createElement('div');
  kb.className = 'kb';
  [
    { t: (FAV.indexOf(sku.sku) === -1 ? 'В избранное' : 'Убрать из избранного'), a: function () { toggleFav(sku.sku); showCard(sku); } },
    { t: 'Копировать артикул', a: function () { navigator.clipboard.writeText(sku.sku); addMsg('Артикул ' + sku.sku + ' скопирован.'); } },
    { t: 'Подбор по параметрам', a: paramScreen },
    { t: 'Образец / прайс', a: function () { window.__leadType = 'price'; sampleScreen(); } }
  ].forEach(function (b) {
    var btn = document.createElement('button');
    btn.className = 'btn';
    btn.textContent = b.t;
    btn.addEventListener('click', b.a);
    kb.appendChild(btn);
  });
  det.appendChild(kb);
  chat.appendChild(det);
  chat.scrollTop = chat.scrollHeight;
}

function compareScreen() {
  clearChat();
  clearPanel();
  if (COMPARE.length === 0) {
    addMsg('<span class="label">Сравнение</span>Список пуст. Откройте карточку и нажмите «Сравнить».');
    addKB([{ text: 'В меню', action: mainMenu, cls: 'back' }]);
    return;
  }
  var items = COMPARE.map(function (code) {
    return DB.sku.filter(function (s) { return s.sku === code; })[0];
  }).filter(Boolean);

  var html = '<span class="label">Сравнение / ' + items.length + ' SKU</span>';
  html += '<table style="width:100%;font-size:11px;border-collapse:collapse">';
  html += '<tr><td></td>' + items.map(function (s) { return '<td><b>' + esc(s.sku) + '</b></td>'; }).join('') + '</tr>';

  ['chemistry', 'component', 'product_type', 'purpose'].forEach(function (f) {
    html += '<tr><td style="color:var(--text-faint)">' + f + '</td>' + items.map(function (s) {
      return '<td>' + esc(s[f] || '—') + '</td>';
    }).join('') + '</tr>';
  });

  html += '<tr><td style="color:var(--text-faint)">packaging</td>' + items.map(function (s) {
    var v = s.packaging;
    if (Array.isArray(v)) v = v.join(', ');
    return '<td>' + esc(v || '—') + '</td>';
  }).join('') + '</tr>';

  ['Плотность', 'Температура'].forEach(function (key) {
    html += '<tr><td style="color:var(--text-faint)">' + key + '</td>' + items.map(function (s) {
      var e = Object.entries(s.specs || {}).filter(function (x) { return x[0].toLowerCase().indexOf(key.toLowerCase()) >= 0; })[0];
      return '<td>' + esc(e ? e[1] : '—') + '</td>';
    }).join('') + '</tr>';
  });

  html += '</table>';
  addMsg(html);
  addKB([
    { text: 'Очистить', action: function () { COMPARE.length = 0; addMsg('Сравнение очищено.'); } },
    { text: 'В меню', action: mainMenu, cls: 'back' }
  ]);
}

function skuQA(sku) {
  clearChat();
  clearPanel();
  addMsg('<span class="label">' + sku.sku + ' / Q&A</span>Выберите вопрос:');
  var btns = (sku.qa || []).map(function (q) {
    return { text: q.q, action: function () { q.__sku = sku.sku; showQA(q); } };
  });
  btns.push({ text: 'Открыть карточку', action: function () { showCard(sku); }, cls: 'cta' });
  btns.push({ text: 'К списку SKU', action: qaScreen, cls: 'back' });
  addKB(btns);
}

function showQA(q) {
  CURRENT_SKU = q.__sku || null;
  clearChat();
  addMsg('<span class="label">Q</span><strong>' + esc(q.q) + '</strong><div class="divider"></div><span class="label">A</span>' + esc(q.a));
  var btns = [];
  if (q.__sku) {
    var found = DB.sku.filter(function (s) { return s.sku === q.__sku; })[0];
    if (found) btns.push({ text: 'Открыть карточку ' + found.sku, action: function () { showCard(found); }, cls: 'cta' });
  }
  btns.push({ text: 'К вопросам', action: qaScreen, cls: 'back' });
  addKB(btns);
}

function docsShow(sku) {
  clearChat();
  addMsg('<span class="label">' + sku.sku + ' / Документы</span>В демо-версии файлы не подключены. В рабочей версии здесь TDS, MSDS и сертификаты по артикулу.');
  var btns = [];
  if (sku.variants && sku.variants.length) {
    sku.variants.forEach(function (v) {
      if (v.file) btns.push({ text: 'TDS (демо): ' + v.file, action: function () { addMsg('Файл <b>' + esc(v.file) + '</b> подключается в рабочей версии.'); } });
    });
  }
  btns.push({ text: 'Запросить документ', action: function () { window.__leadType = 'tech'; leadForm('Прошу TDS для ' + sku.sku); }, cls: 'cta' });
  btns.push({ text: 'Назад', action: docsScreen, cls: 'back' });
  addKB(btns);
}

init();
