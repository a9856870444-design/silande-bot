# Техническая документация

## Схема данных

### SKU
- sku (string): артикул
- name (string): название
- chemistry (string): Силикон / MS-полимер / Бутил / Праймер / Полисульфид / Эпоксид
- product_type (string): Герметик / Клей / Покрытие / Праймер / Гель
- component (string): 1К / 2К / —
- purpose (string): назначение
- packaging (string[]): фасовки
- specs (object): характеристики
- variants (array): варианты + TDS
- qa (array): вопросы-ответы

### Lead (заявка)
- name, contact, sku, question, calc, client_type

## API Bitrix24: crm.lead.add
POST https://portal.bitrix24.ru/rest/1/xxx/crm.lead.add.json

## Калькулятор
- Прямоугольный: (w/1000) × (d/1000) × L
- Треугольный: (a/1000)² / 2 × L
- Круглый: π × (d/1000)² / 4 × L
- Плоский: S × (t/1000)

## Backlog
- Калькулятор: кг/м³ → г/см³
- Калькулятор: A:B для 2К
- Битрикс24: реальная отправка
- Telegram-бот: aiogram 3
