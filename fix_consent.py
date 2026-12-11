from pathlib import Path

p = Path('public/app.js')
s = p.read_text(encoding='utf-8')

old = "consent.innerHTML = '<input type=\"checkbox\" id=\"lead_consent\" style=\"margin-top:2px\"><span>Согласен на обработку персональных данных (152-ФЗ) и с политикой конфиденциальности</span>';"

new = ("consent.innerHTML = '<input type=\"checkbox\" id=\"lead_consent\" style=\"margin-top:3px;flex:0 0 auto\">"
       "<span style=\"font-size:11px;line-height:1.45;color:var(--ink-3,#6B7280)\">Я даю согласие ООО «Силанде РУС» на обработку моих персональных данных "
       "(имя, контакт, вопрос) для ответа на обращение, срок хранения 90 дней, и подтверждаю, что ознакомлен с "
       "<a href=\"/privacy.html\" target=\"_blank\" rel=\"noopener\" style=\"color:var(--blue,#0064A3)\">политикой обработки персональных данных</a>. "
       "Согласие можно отозвать письмом на privacy@silande.ru</span>';")

if old in s:
    s = s.replace(old, new, 1)
    p.write_text(s, encoding='utf-8')
    print('OK  согласие обновлено')
else:
    print('FAIL  строка согласия не найдена, пришли текущий фрагмент')
