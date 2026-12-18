(async function () {
  const out = [];
  const ok = function (n, c) { out.push((c ? 'PASS  ' : 'FAIL  ') + n); };
  const txt = function () { return document.body.textContent || ''; };
  const any2k = function () { return DB.sku.filter(function (s) { return s.component === '2К'; })[0] || DB.sku[0]; };

  async function waitDb() {
    const t0 = Date.now();
    while (DB === null || DB === undefined) {
      if (Date.now() - t0 > 15000) throw new Error('база не загрузилась за 15 секунд');
      await new Promise(function (r) { setTimeout(r, 100); });
    }
  }

  async function stats() {
    return fetch('/api/events/stats').then(function (r) { return r.json(); });
  }

  async function run() {
    await waitDb();
    localStorage.setItem('demo', '1');

    smartSearch('MF2158');
    const tag = document.querySelector('.sku-tag');
    ok('поиск по артикулу открывает карточку', tag ? tag.textContent === 'MF2158' : false);

    smartSearch('плотность');
    ok('поиск по характеристике даёт ответ', document.querySelectorAll('.msg.bot').length > 0);

    smartSearch('zzzz');
    ok('промах поиска ведёт в заявку', txt().indexOf('ничего не найдено') >= 0);

    paramScreen();
    ok('шаг 1: отрасли', document.querySelectorAll('.kb .btn').length >= 4);
    FILTER.ind = 'Строительство и фасады'; filterApp();
    ok('шаг 2: узлы отрасли', document.querySelectorAll('.kb .btn').length >= 3);
    FILTER.app = 'Структурное остекление и фасады'; afterApp();
    ok('переход после узла', document.querySelectorAll('.kb .btn').length >= 2);
    FILTER.type = null; afterType();
    ok('шаг основа', document.querySelectorAll('.kb .btn').length >= 2);
    FILTER.chem = 'Силикон'; afterChem();
    ok('шаг компонентность', document.querySelectorAll('.kb .btn').length >= 2);
    FILTER.comp = '2К'; filterResult(0);
    ok('результат подбора выдан', txt().indexOf('Найдено') >= 0);

    const modes = [
      ['seam', 'rect', { w: 20, d: 10, l: 100, temp: 23 }],
      ['igu', null, { p: 6, w: 10, t: 6, temp: 23 }],
      ['struct', null, { p: 12, w: 20, d: 10, temp: 23 }],
      ['foam', null, { l: 6, w: 30, d: 60, out: 30, temp: 23 }],
      ['primer', null, { s: 20, norm: 150, temp: 23 }],
      ['tape', null, { l: 60, w: 8, roll: 30, temp: 23 }]
    ];
    modes.forEach(function (m) {
      CALC2 = { mode: m[0], sub: m[1], params: m[2], sku: any2k().sku, packIdx: 0, coefIdx: 0 };
      renderCalcMode();
      ok('режим ' + m[0] + ': экран расчёта', txt().toLowerCase().indexOf('результат') >= 0);
    });

    CALC2 = { mode: 'seam', sub: 'rect', params: { w: 20, d: 10, l: 100, temp: 23 }, sku: any2k().sku, packIdx: 0, coefIdx: 0 };
    renderCalcMode();
    ok('2К: компонент A показан', txt().indexOf('Компонент A') >= 0);

    CALC2 = { mode: 'tape', sub: null, params: { l: 60, w: 8, roll: 30, temp: 23 }, sku: any2k().sku, packIdx: 0, coefIdx: 0 };
    renderCalcMode();
    ok('лента: компонент A не считается', txt().indexOf('Компонент A') < 0);
    ok('лента: рулоны посчитаны', txt().indexOf('Рулонов') >= 0);

    CALC2 = { mode: 'primer', sub: null, params: { s: 20, norm: 150, temp: 23 }, sku: any2k().sku, packIdx: 0, coefIdx: 0 };
    renderCalcMode();
    ok('праймер: компонент A не считается', txt().indexOf('Компонент A') < 0);
    ok('праймер: норма расхода показана', txt().indexOf('г/м²') >= 0);

    const foamSku = DB.sku.filter(function (s) { return s.product_type === 'Пена'; })[0];
    if (foamSku) {
      CALC2 = { mode: 'foam', sub: null, params: { l: 6, w: 30, d: 60, out: 30, temp: 23 }, sku: foamSku.sku, packIdx: 0, coefIdx: 0 };
      renderCalcMode();
      ok('пена: блок усадки или предупреждение', txt().indexOf('Усадка') >= 0);
    }

    LAST_COEF = 0;
    CALC2 = { mode: 'seam', sub: 'rect', params: { w: 20, d: 10, l: 100, temp: 23 }, sku: any2k().sku, packIdx: 0, coefIdx: 0 };
    renderCalcMode();
    CALC2.coefIdx = 2; LAST_COEF = 2;
    renderCalcMode();
    ok('коэффициент применён в расчёте', txt().indexOf('1.10') >= 0);
    calcScreen(any2k().sku);
    ok('коэффициент переживает смену режима', LAST_COEF === 2 && CALC2.coefIdx === 2);
    ok('фасовка сбрасывается при смене артикула', CALC2.packIdx === 0);

    await new Promise(function (r) { setTimeout(r, 400); });
    const s1 = await stats();
    ok('события: карточка записана', (s1.total && s1.total.card || 0) > 0);
    ok('события: расчёт записан', (s1.total && s1.total.calc || 0) > 0);

    CALC2 = { mode: 'igu', sub: null, params: { p: 6, w: 10, t: 6, temp: 23 }, sku: any2k().sku, packIdx: 0, coefIdx: 0 };
    renderCalcMode();
    await new Promise(function (r) { setTimeout(r, 400); });
    const s2 = await stats();
    const uA = (s2.unique && s2.unique.calc) || 0;
    const tA = (s2.total && s2.total.calc) || 0;
    CALC2.coefIdx = 1;
    renderCalcMode();
    await new Promise(function (r) { setTimeout(r, 400); });
    const s3 = await stats();
    const uB = (s3.unique && s3.unique.calc) || 0;
    const tB = (s3.total && s3.total.calc) || 0;
    ok('уникальный calc не растёт при пересчёте', uB === uA);
    ok('общий calc растёт при пересчёте', tB > tA);


    CALC2 = { mode: 'igu', sub: null, params: { p: 6, w: 10, t: 6, temp: 23 }, sku: null, packIdx: 0, coefIdx: 0 };
    modeProduct();
    ok('рекомендация артикулов показана', txt().indexOf('Рекомендуем') >= 0);
    const recTop = recommendSku(3);
    ok('рекомендация: артикулы из нужного узла', recTop.length >= 3 && (recTop[0].application || []).indexOf('Стеклопакеты и вторичный контур') >= 0);
    CALC2.sku = recTop[0].sku;
    renderCalcMode();
    const orderBtn = Array.from(document.querySelectorAll('.kb .btn')).filter(function (b) { return b.textContent.indexOf('Оставить заявку') >= 0; })[0];
    if (orderBtn) orderBtn.click();
    await new Promise(function (r) { setTimeout(r, 300); });
    const calcField = document.getElementById('lead_calc');
    ok('поле расчёт заполнено', calcField ? calcField.value.length > 20 : false);
    ok('в расчёте есть режим и итог', calcField ? (calcField.value.indexOf('Режим:') >= 0 && calcField.value.indexOf('Итого к заказу') >= 0) : false);


    /* поиск в каталоге: краевые случаи */
    skuList('Силикон', 0);
    const bars = Array.from(document.querySelectorAll('.search-input'));
    const bar = bars[bars.length - 1];
    const boxes = Array.from(document.querySelectorAll('.kb'));
    const listBox = boxes[boxes.length - 1];
    const cnt = function () { return listBox.querySelectorAll('.btn').length; };

    ok('каталог: пустой запрос показывает список', cnt() > 0);

    bar.value = 'мф881';
    bar.dispatchEvent(new Event('input'));
    await new Promise(function (r) { setTimeout(r, 120); });
    ok('каталог: кириллица находит MF881', txt().indexOf('MF881') >= 0 && cnt() >= 1);

    bar.value = 'MF881';
    bar.dispatchEvent(new Event('input'));
    await new Promise(function (r) { setTimeout(r, 120); });
    const cntUpper = cnt();

    bar.value = 'mf881';
    bar.dispatchEvent(new Event('input'));
    await new Promise(function (r) { setTimeout(r, 120); });
    ok('каталог: регистр не важен', cnt() === cntUpper && cntUpper > 0);

    bar.value = 'zzz';
    bar.dispatchEvent(new Event('input'));
    await new Promise(function (r) { setTimeout(r, 120); });
    ok('каталог: пустой результат сообщает об этом', txt().indexOf('ничего нет') >= 0);


    /* переполнение по ширине */
    ok('нет горизонтальной прокрутки', document.documentElement.scrollWidth <= window.innerWidth + 2);
    showCard(DB.sku[0]);
    await new Promise(function (r) { setTimeout(r, 200); });
    const pdfBtn = Array.from(document.querySelectorAll('.kb .btn, .kb a.btn')).filter(function (b) { return b.textContent.indexOf('Паспорт PDF') >= 0; })[0];
    ok('кнопка Паспорт PDF есть в карточке', pdfBtn !== undefined);
    ok('карточка не переполняет экран', document.documentElement.scrollWidth <= window.innerWidth + 2);


    /* слоган и футер */
    ok('слоган в шапке есть', txt().indexOf('Одна система') >= 0);
    const sloganLink = document.querySelector('.header-sub a');
    ok('слоган — ссылка с aria-label', sloganLink !== null && (sloganLink.getAttribute('aria-label') || '').length > 10);
    const footSku = document.querySelector('.site-footer a[data-act="sku"]');
    ok('футер: счётчик SKU кликабелен', footSku !== null);
    if (footSku) footSku.click();
    await new Promise(function (r) { setTimeout(r, 250); });
    ok('футер: SKU ведёт в каталог', txt().toLowerCase().indexOf('каталог') >= 0);
    mainMenu();
    await new Promise(function (r) { setTimeout(r, 150); });
    const footQa = document.querySelector('.site-footer a[data-act="qa"]');
    if (footQa) footQa.click();
    await new Promise(function (r) { setTimeout(r, 250); });
    ok('футер: Q&A ведёт к вопросам', txt().toLowerCase().indexOf('q&a') >= 0 || txt().toLowerCase().indexOf('артикул') >= 0);
    mainMenu();
    await new Promise(function (r) { setTimeout(r, 150); });


    mainMenu();
    await new Promise(function (r) { setTimeout(r, 150); });
    const footDocs = document.querySelector('.site-footer a[data-act="docs"]');
    ok('футер: счётчик паспортов кликабелен', footDocs !== null);
    if (footDocs) footDocs.click();
    await new Promise(function (r) { setTimeout(r, 250); });
    ok('футер: паспорта ведут к документам', txt().toLowerCase().indexOf('документ') >= 0);
    mainMenu();
    await new Promise(function (r) { setTimeout(r, 150); });
    const sloganEl = document.querySelector('.header-sub');
    ok('слоган не обрезан', sloganEl !== null && sloganEl.scrollWidth <= sloganEl.clientWidth + 4);


    categoryScreen();
    await new Promise(function (r) { setTimeout(r, 200); });
    ok('каталог не переполняет экран', document.documentElement.scrollWidth <= window.innerWidth + 2);
    docsScreen();
    await new Promise(function (r) { setTimeout(r, 200); });
    ok('документы не переполняют экран', document.documentElement.scrollWidth <= window.innerWidth + 2);
    qaScreen();
    await new Promise(function (r) { setTimeout(r, 200); });
    ok('вопросы не переполняют экран', document.documentElement.scrollWidth <= window.innerWidth + 2);
    mainMenu();
    await new Promise(function (r) { setTimeout(r, 150); });

    LEAD_TYPE = 'webapp';
    leadForm({ sku: 'MF2158', question: 'проверка событий' });
    document.getElementById('lead_name').value = 'Тест Событий';
    document.getElementById('lead_contact').value = '+79990001122';
    document.getElementById('lead_consent').checked = true;
    submitLead();
    await new Promise(function (r) { setTimeout(r, 1500); });
    const s4 = await stats();
    ok('события: заявка записана', (s4.total && s4.total.lead || 0) > 0);
  }

  try {
    await run();
  } catch (e) {
    out.push('FAIL  исключение: ' + (e && e.message ? e.message : String(e)));
  }

  const fails = out.filter(function (x) { return x.indexOf('FAIL') === 0; }).length;
  out.push('итог: ' + fails + ' провалов');
  console.log(out.join('\n'));

  try {
    await fetch('/api/test-result', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pass: fails === 0, lines: out, ts: Date.now() })
    });
  } catch (e) {}
})();
