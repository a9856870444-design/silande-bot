(async function () {
  const out = [];
  localStorage.setItem('demo', '1');
  mainMenu();
  out.push('групп меню: ' + document.querySelectorAll('.menu-group').length);

  const s = DB.sku.filter(function (x) { return x.qa && x.qa.length > 0; })[0];
  showCard(s);
  out.push('карточка: ' + document.querySelector('.sku-tag').textContent + ' | кнопок: ' + document.querySelectorAll('.kb .btn').length);

  showQA(s.qa[0], s);
  out.push('Q&A: "' + String(s.qa[0].q).slice(0, 40) + '" | кнопок: ' + document.querySelectorAll('.kb .btn').length);

  const d = parseDensity(s);
  out.push('плотность ' + s.sku + ': ' + d.value.toFixed(3) + ' г/см3, warn=' + JSON.stringify(d.warn));
  out.push('фасовка ' + s.sku + ': ' + parsePack(s) + ' кг');

  const qWord = String(s.qa[0].q).split(' ')[0];
  smartSearch(qWord);
  out.push('поиск Q&A "' + qWord + '": ' + document.querySelector('.msg.bot').textContent.slice(0, 70));

  LEAD_TYPE = 'tech';
  leadForm({ sku: s.sku, question: 'тест 1' });
  document.getElementById('lead_name').value = 'Тест 1';
  document.getElementById('lead_contact').value = '+79990000000';
  document.getElementById('lead_consent').checked = true;
  submitLead();
  await new Promise(function (r) { setTimeout(r, 1200); });
  let msgs = document.querySelectorAll('.msg.bot');
  out.push('заявка 1: ' + msgs[msgs.length - 1].textContent.slice(0, 100));

  out.push('LEAD_TYPE перед второй: ' + LEAD_TYPE);

  leadForm({ sku: s.sku, question: 'тест 2' });
  document.getElementById('lead_name').value = 'Тест 2';
  document.getElementById('lead_contact').value = '+79990000001';
  document.getElementById('lead_consent').checked = true;
  submitLead();
  await new Promise(function (r) { setTimeout(r, 1200); });
  msgs = document.querySelectorAll('.msg.bot');
  out.push('заявка 2: ' + msgs[msgs.length - 1].textContent.slice(0, 100));

  console.log(out.join('\n'));
})();
