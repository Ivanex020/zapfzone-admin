# Контракт данных `zapfzone.shared.demo.v1`

Один JSON-документ. Черновик лежит в `localStorage` origin `ivanex020.github.io`, опубликованная версия — в файле
`zapfzone-admin/data/live.json` на GitHub Pages. Пишет только админка, читают сайт и приложение.
Название ключа содержит `demo` по историческим причинам: менять его значит потерять уже сохранённые данные.

## Публикация

- `ZZShared.buildPublish(doc)` → текст `live.json`: `{ publishedAt, service, namespace, doc }`. В `doc` пустые `orders` и `customers`, картинки `asset:` заменены на `data:`-URL, `revision` и `updatedAt` как у черновика.
- `ZZShared.fetchLive()` загружает файл (`cache: no-store`), проверяет его так же, как импорт, и кладёт в `zapfzone.shared.live.v1`. При 404 кэш удаляется и страницы возвращаются к своим данным.
- `ZZShared.current()` отдаёт черновик, если его `updatedAt` не старше опубликованного, иначе опубликованную версию. Превью внутри админки всегда показывает черновик.
- Админка считает версию опубликованной, когда `revision` и `updatedAt` в `live.json` совпадают с черновиком.

## Ключи

| Ключ | Кто пишет | Что |
|---|---|---|
| `zapfzone.shared.demo.v1` | админка | основной документ |
| `zapfzone.shared.live.v1` | сайт, приложение, админка | кэш последнего загруженного `live.json` |
| `zapfzone.shared.demo.v1.log` | админка | журнал действий (макс. 500) |
| `zapfzone.shared.demo.v1.backup.<ts>` | админка | резервные копии перед миграцией, импортом, сбросом (хранятся 3) |
| `zapfzone.shared.demo.v1.admin.ui`, `.admin.lang` | админка | настройки интерфейса |
| sessionStorage `zapfzone.shared.demo.v1.admin.session` | админка | флаг входа (не защита) |
| sessionStorage `zapfzone.shared.demo.v1.web.seen` | сайт | какие уведомления посетитель уже закрыл |
| IndexedDB `zapfzone-shared-assets` / `assets` | админка | сжатые картинки, ссылка `asset:<id>` |

Ключи существующих проектов не пишутся никогда: `zapfzone-app-v1`, `zapfzone_demo_v2`, `zapfzone-xp`, `zapfzone-best`, `zapfzone-fav`, `zapfzone-quizbest`, sessionStorage `intro-done`, `zapfzone-age-confirmed`.

Исключение по смыслу: приложение само (своим `save()`) кладёт опубликованные уведомления в свой почтовый ящик `S.inbox` и помнит показанные id в `S.zzSeen`. В режиме превью (`?zz-preview=1` внутри iframe админки) приложение ничего не сохраняет.

## Документ

```
{
  schemaVersion: 1, namespace, revision, createdAt, updatedAt, updatedBy,
  settings:        { storeName, adminName, lowStockThreshold, autoRefreshPlatforms, timezone, ... },
  categories[], brands[], products[], promotions[], banners[], events[],
  orders[] (симуляция), customers[] (демо-профили), rewards[], notifications[],
  websiteContent:  { hero{kicker,copy,cta}, offersSection{title,sub}, sections{<id>:bool},
                     contact{email}, social{instagram,tiktok,facebook}, footerNote,
                     showPricesInKiosk, showExampleOffers },
  appContent:      { homeHero{title,text}, featuredProductIds[], recommendedProductIds[],
                     announcement{active,title,text,id}, activities{wheel,reaction,quiz,dailyChallenge,missions,events} },
  zclub:           { levels[], pointsRules[], achievements[], stammkarte{positions:10, reward, rewardNote}, redemptions[] },
  games:           { rules (фиксированы), enabled{}, wheel.segments[], reaction, quiz, dailyChallenge, missions[], specialEvents[] }
}
```

Общие поля записей списков: `id`, `status` (`active`/`inactive`, у уведомлений `published`/`draft`),
`visibility` (`website` | `app` | `both`), `createdAt`, `updatedAt`, `updatedBy`.

Тексты: объект `{de,en,ua,ru,pl,tr}` (украинский — код `ua`, как в приложении). Пустой язык = запасной `de`.
Сайт показывает только `de`, `ua`, `en`.

Цены: целые центы (`price`, `salePrice`). У акций `discountType: percent|fixed`, `value` в процентах (≤ 90) или центах.
Итоговая цена считается одной функцией `ZZShared.effectivePrice` (цена со скидкой товара или лучшая активная акция).

`legacyIds { website, app }` сохраняют старые id товаров и событий (`e1`, `ev1`, `beer-1` …),
поэтому избранное, корзина и история в приложении продолжают работать.

## Что применяется где

Сайт (Ivanex020/zapfzone) с 20.12.2026 — многостраничный бренд-сайт без каталога, игр и аккаунтов.
Он читает `ZZShared.current()` в `assets/js/site.js` и берёт только три вещи. Всё остальное (адрес, часы,
e-mail, телефон, Impressum, ссылки на сторы) задаётся в `config.js` репозитория сайта.

| Данные | Сайт | Приложение |
|---|---|---|
| Товары, категории, бренды | — | каталог, поиск |
| Акции | блок «Aktuell» на главной (до 3, только с «als Banner») | промокоды и цены |
| Баннеры `website-top` / `app-home` | верхняя строка объявлений (закрывается до конца сессии) | карусель на главной |
| События | блок «Aktuell» на главной (до 3 ближайших) | раздел событий и активности |
| `websiteContent.social` | ссылки на странице «Kontakt» (пусто = значение из `config.js`) | — |
| Уведомления | — | почтовый ящик |
| Тексты главной приложения | — | заголовок главной |
| Уровни Z-Club (название, порог) | — | уровни |
| Сектора колеса, `games.wheel.redeemable`, `redeemNote` | — | с App V1 не используются: выигрыши даёт сервер приложения (1 сессия в день, до 3 раундов, сброс Europe/Berlin) |

Поля `websiteContent.hero`, `offersSection`, `sections`, `contact`, `footerNote`, `showPricesInKiosk`,
`showExampleOffers` остались в документе от старого сайта. Новый сайт их не читает, админка их больше не показывает.
Видимость товара «только сайт» на новом сайте ничего не меняет: товар просто не показывается в приложении.

## Миграции

`schemaVersion` растёт при изменении формы данных. `ZZShared.migrate` прогоняет шаги по порядку, перед миграцией создаётся резервная копия.
Документ новее поддерживаемой версии не перезаписывается: админка показывает экран восстановления.

## Путь к настоящему продукту

Контракт уже разделяет данные по модулям. Для живого режима нужен сервер с базой и серверной авторизацией:
`zz-shared.js` заменяет `localStorage` на API, сайт и приложение продолжают читать ту же форму данных.
