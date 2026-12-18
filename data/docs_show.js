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
