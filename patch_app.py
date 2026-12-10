from pathlib import Path

p = Path('public/app.js')
src = p.read_text(encoding='utf-8')
old_src = src
log = []

def rep(name, old, new):
    global src
    if old not in src:
        log.append('FAIL  ' + name)
        return
    src = src.replace(old, new, 1)
    log.append('OK    ' + name)

rep('1 main menu calc bug',
    "{ text: 'Подбор по параметрам', action: paramScreen },\n      { text: 'Калькулятор расхода', action: () => calcScreen(sku.sku) },",
    "{ text: 'Подбор по параметрам', action: paramScreen },\n      { text: 'Калькулятор расхода', action: () => calcScreen(null) },")

rep('2 density parse',
    "  const densRaw = densStr.replace(/[^0-9.,]/g, '').replace(',', '.');\n  let density = parseFloat(densRaw) || 1.3;\n  if (densStr.indexOf('кг/м') !== -1) density = density / 1000;",
    "  const densNum = densStr.match(/[0-9]+([.,][0-9]+)?/);\n  let density = densNum ? parseFloat(densNum[0].replace(',', '.')) : 1.3;\n  if (densStr.indexOf('кг/м') !== -1) density = density / 1000;\n  const densWarn = densNum ? '' : ' (плотность не найдена, принято 1.3)';")

rep('2b density warn in output',
    "'Плотность: ' + density.toFixed(3) + ' г/см³<br>' +",
    "'Плотность: ' + density.toFixed(3) + ' г/см³' + densWarn + '<br>' +")

rep('3 packaging parse',
    "  let pack = 15;\n  const packStr = String(sku.packaging || '');\n  const pm = packStr.match(/[0-9]+([.,][0-9]+)?/);\n  if (pm) pack = parseFloat(pm[0].replace(',', '.')) || 15;",
    "  let pack = 15;\n  const packStr = Array.isArray(sku.packaging) ? sku.packaging.join(' ') : String(sku.packaging || '');\n  const kgm = packStr.match(/([0-9]+([.,][0-9]+)?)\\s*кг/i);\n  const lm = packStr.match(/([0-9]+([.,][0-9]+)?)\\s*(мл|л)/i);\n  if (kgm) pack = parseFloat(kgm[1].replace(',', '.')) || 15;\n  else if (lm) { var lv = parseFloat(lm[1].replace(',', '.')) || 0; pack = lm[3].toLowerCase() === 'мл' ? lv / 1000 : lv; }\n  if (!pack || pack <= 0) pack = 15;")

rep('4 lead send to backend',
    "      localStorage.setItem('lastLead', Date.now().toString());\n      clearChat();",
    "      localStorage.setItem('lastLead', Date.now().toString());\n      var payload = { name: name, contact: contact, sku: sku, question: question, calc: calc, client_type: window.__leadType || 'webapp' };\n      fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }).catch(function () {});\n      if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.sendData) { try { window.Telegram.WebApp.sendData(JSON.stringify(payload)); } catch (e) {} }\n      clearChat();")

rep('5 lead type technologist',
    "{ text: 'Оставить заявку', action: () => leadForm('Технолог'), cls: 'cta' },",
    "{ text: 'Оставить заявку', action: () => { window.__leadType = 'tech'; leadForm('Технолог'); }, cls: 'cta' },")

rep('6 lead type supply',
    "{ text: 'Оставить заявку', action: () => leadForm('Снабженец'), cls: 'cta' },",
    "{ text: 'Оставить заявку', action: () => { window.__leadType = 'price'; leadForm('Снабженец'); }, cls: 'cta' },")

if src == old_src:
    print('НЕ ИЗМЕНЕНО, проверьте строки')
else:
    p.write_text(src, encoding='utf-8')
    print('app.js обновлён')
print('\n'.join(log))
