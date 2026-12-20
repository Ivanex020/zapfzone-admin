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

| Данные | Сайт | Приложение |
|---|---|---|
| Товары с `attributes.country` | «Bierwelt» (карточки пива, фильтр стран) | — |
| Остальные товары | Киоск (цена, если включено «Preise im Kiosk») | Каталог, корзина, поиск |
| Категории | подписи киоска | фильтры магазина, тексты категорий |
| Акции | карточки в «Aktionen» (если «als Banner») | промокоды (только процентные) и цены |
| Баннеры `website-top` / `app-home` | строка-анонс в hero | карусель на главной |
| События | блок «Kommende Events» в «Aktionen» | раздел событий и активности |
| Уведомления | всплывающая карточка (раз за сессию) | почтовый ящик |
| Тексты hero, разделы, контакты | да | заголовок главной |
| Уровни Z-Club (название, порог) | — | уровни |
| Сектора колеса, `games.wheel.redeemable`, `redeemNote` | — | колесо (1 вращение в день остаётся в коде приложения) |

## Изменения в существующих проектах (PR)

Сайт, `index.html`: подключение двух скриптов, одна строка регистрации киоска, показ цены в карточке киоска, если она есть.
Приложение, `index.html`: подключение двух скриптов, вызов адаптера перед загрузкой состояния, вызов в конце скрипта,
`migrateState` не удаляет из избранного временно скрытые общие товары.

Вся остальная логика в `zz-adapter.js` и `zz-shared.js`. Без документа адаптер ничего не меняет.

## Миграции

`schemaVersion` растёт при изменении формы данных. `ZZShared.migrate` прогоняет шаги по порядку, перед миграцией создаётся резервная копия.
Документ новее поддерживаемой версии не перезаписывается: админка показывает экран восстановления.

## Путь к настоящему продукту

Контракт уже разделяет данные по модулям. Для живого режима нужен сервер с базой и серверной авторизацией:
`zz-shared.js` заменяет `localStorage` на API, сайт и приложение продолжают читать ту же форму данных.
