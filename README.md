# ZAPFZONE Control Center · DEMO 1.0

Статическая демо-админка для двух существующих проектов ZAPFZONE:

- Сайт: https://ivanex020.github.io/zapfzone/ (репозиторий `ivanex020/zapfzone`)
- Приложение: https://ivanex020.github.io/zapfzone-app/ (репозиторий `ivanex020/zapfzone-app`)
- Админка: https://ivanex020.github.io/zapfzone-admin/ (этот репозиторий)

> **Только демо.** Нет бэкенда, базы данных, настоящей авторизации, платежей, внешних API и секретных ключей.
> Все данные живут только в этом браузере (localStorage + IndexedDB одного origin `ivanex020.github.io`).
> Синхронизации между устройствами нет. Вход в админку можно обойти в браузере, это не защита.

## Как это работает

Все три проекта лежат на одном origin GitHub Pages, поэтому у них общий `localStorage`.
Админка пишет один документ `zapfzone.shared.demo.v1`. Сайт и приложение читают его через
маленький адаптер (`zz-shared.js` + `zz-adapter.js`) и применяют к своим данным.

- Нет документа или он повреждён: сайт и приложение работают **ровно как раньше**, со своими встроенными данными.
- Изменения в админке видны в открытых вкладках сайта и приложения сразу (события `storage` и `BroadcastChannel`).
- Ключи сайта и приложения (`zapfzone-app-v1`, `zapfzone_demo_v2`, `zapfzone-xp`, `zapfzone-best`, `zapfzone-fav`, `zapfzone-quizbest`) админка никогда не пишет.
- Картинки сжимаются до 640 px (WebP/JPEG) и хранятся в IndexedDB `zapfzone-shared-assets`, в документе только ссылка `asset:<id>`.

Подробно: [docs/DATA-CONTRACT.md](docs/DATA-CONTRACT.md).

## Разделы

Дашборд, Аналитика (с пометкой DEMO DATA), Товары, Категории, Бренды, Заказы (симуляция), Акции,
Клиенты (демо-профили), Менеджер сайта, Менеджер приложения, События, Уведомления (симуляция),
Z-Club, Игры, Переводы, Журнал действий, Настройки (экспорт, импорт, сброс, резервные копии, память).

Интерфейс на 6 языках: DE, EN, UA, RU, PL, TR (центральный словарь `js/i18n.js`).

### Зафиксированные правила

- ГЛЮКСРАД: ровно 1 вращение в день, сброс в полночь Europe/Berlin, без платных попыток.
- Z-REACTION: ровно 3 попытки в день, Europe/Berlin.
- Stammkarte: ровно 10 ячеек, штамп = оригинальный логотип ZAPFZONE.

Эти значения принудительно восстанавливаются при каждом сохранении (`ZZShared.normalize`), их нельзя изменить через данные.

## Структура

```
index.html            точка входа
css/admin.css         дизайн-система (чёрный, белый, #A855F7)
shared/zz-shared.js   общий модуль данных (та же копия лежит в сайте и приложении)
js/i18n.js            словарь 6 языков
js/seed-data.js       стартовые данные, извлечённые из сайта и приложения (tools/build-seed.mjs)
js/seed.js            демо-клиенты, заказы, настройки
js/ui.js, js/core.js  компоненты, роутер, хранилище, превью
js/views-*.js         разделы админки
assets/               оригинальные логотипы без изменений
tests/e2e.mjs         сквозные тесты (Playwright)
tools/build-seed.mjs  повторное извлечение стартовых данных из index.html сайта и приложения
docs/                 контракт данных, деплой, результаты тестов
```

## Локальный запуск

Нужна одна папка, где три репозитория лежат рядом (иначе превью и синхронизация не найдут сайт и приложение):

```
mkdir zz && cd zz
git clone https://github.com/ivanex020/zapfzone
git clone https://github.com/ivanex020/zapfzone-app
git clone https://github.com/ivanex020/zapfzone-admin
npx http-server . -p 8080 -c-1
# открыть http://localhost:8080/zapfzone-admin/
```

Тесты: `BASE=http://localhost:8080/ node zapfzone-admin/tests/e2e.mjs` (нужны Playwright и Chrome).

## Деплой

См. [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Известные ограничения

См. [docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md).
