# Результаты автотестов

Запуск: 2026-12-20T09:51:19.543Z · Chrome (Playwright) · локальный сервер, три проекта на одном origin.

**50 из 50 проверок пройдено.**

| # | Проверка | Результат | Детали |
|---|---|---|---|
| 1 | Website ohne geteilte Daten: unverändert (9 Biere, 16 Kiosk) | ✅ | {"beers":9,"kiosk":16,"connected":false} |
| 2 | App ohne geteilte Daten: unverändert (36 Produkte) | ✅ | {"n":36} |
| 3 | Admin-Zugang zeigt DEMO-Hinweise ohne Passwort | ✅ |  |
| 4 | Demo-Daten angelegt (gemeinsamer Namensraum) | ✅ | {"products":48,"orders":160,"customers":36,"schema":1} |
| 5 | Fremde Schlüssel der Website/App nicht verändert | ✅ |  |
| 6 | Alle 17 Admin-Bereiche öffnen | ✅ | 17/17 |
| 7 | Website verbindet sich live mit geteilten Daten | ✅ |  |
| 8 | App verbindet sich live mit geteilten Daten | ✅ |  |
| 9 | App-Katalog nach Verbindung gleich (36 Produkte, gleiche Reihenfolge) | ✅ | e1,e2,e3,e4,s1,s2,s3,s4,s5,s6,w1,w2,w3,b1 |
| 10 | Website nach Verbindung gleich (9 Biere, 16 Kiosk, „Preis folgt“) | ✅ | {"beers":9,"kiosk":16,"price":"Preis folgt"} |
| 11 | S1: Produkt gespeichert | ✅ |  |
| 12 | S1: neues Produkt erscheint in der App (live) | ✅ |  |
| 13 | S1: neues Produkt erscheint auf der Website im Kiosk (live) | ✅ |  |
| 14 | S1: nach Neuladen weiter in der App | ✅ |  |
| 15 | S2: Preis gespeichert | ✅ |  |
| 16 | S2: neuer Preis in der App | ✅ |  |
| 17 | S2: neuer Preis auf der Website | ✅ |  |
| 18 | S3: Sichtbarkeit gespeichert | ✅ |  |
| 19 | S3: Produkt verschwindet von der Website | ✅ |  |
| 20 | S3: Produkt bleibt in der App | ✅ |  |
| 21 | S4: Aktion gespeichert | ✅ |  |
| 22 | S4: Aktion erscheint auf der Website | ✅ |  |
| 23 | S4: Aktion nicht in der App (nur Website) | ✅ |  |
| 24 | S5: Event gespeichert | ✅ |  |
| 25 | S5: Event erscheint auf der Website | ✅ |  |
| 26 | S5: Event erscheint in der App | ✅ |  |
| 27 | S5: Event in der App-Eventliste sichtbar | ✅ |  |
| 28 | S6: Simulierte Vorschau zeigt den neuen Banner sofort | ✅ |  |
| 29 | S6: Banner gespeichert | ✅ |  |
| 30 | S6: App zeigt neuen Banner-Text | ✅ |  |
| 31 | S6: Live-Vorschau (echte App im iframe) verbunden und aktualisiert | ✅ |  |
| 32 | S6: Website-Banner gespeichert | ✅ |  |
| 33 | S6: Website zeigt Ankündigung | ✅ |  |
| 34 | Website-Hero-Text übernommen | ✅ |  |
| 35 | Website-Bereich ausgeblendet (Quiz) | ✅ |  |
| 36 | Mitteilung im App-Postfach | ✅ |  |
| 37 | Feste Regeln bleiben (1 Dreh, 3 Versuche, 10 Felder, Europe/Berlin) | ✅ | [1,3,10,"Europe/Berlin",false] |
| 38 | Admin in 6 Sprachen (Überschrift wechselt) | ✅ | {"de":"Produkte","en":"Products","ua":"Товари","ru":"Товары","pl":"Produkty","tr":"Ürünler"} |
| 39 | Export liefert gültiges JSON mit Dokument | ✅ |  |
| 40 | Ungültiger Import wird abgelehnt, Daten bleiben | ✅ |  |
| 41 | Gültiger Import mit Bestätigung + Sicherung | ✅ |  |
| 42 | Zurücksetzen braucht Bestätigung (Abbrechen ändert nichts) | ✅ |  |
| 43 | Zurücksetzen auf frische Demo-Daten | ✅ |  |
| 44 | App folgt dem Zurücksetzen | ✅ |  |
| 45 | Ungültige Daten: Website nutzt eigene Inhalte | ✅ |  |
| 46 | Ungültige Daten: App nutzt eigene Inhalte | ✅ |  |
| 47 | Ungültige Daten: Admin zeigt Wiederherstellung statt still zu überschreiben | ✅ |  |
| 48 | Admin ohne horizontales Scrollen bei 320–1440 px | ✅ |  |
| 49 | Website mobil ohne horizontales Scrollen (320 px) | ✅ |  |
| 50 | Keine JavaScript-Fehler in Admin, Website und App | ✅ |  |

Ошибки JavaScript в консоли: нет.

Не проверялось автоматически: реальный GitHub Pages (проверяется после деплоя), Safari/iOS, экранные дикторы.

Как повторить: см. README, раздел «Локальный запуск».
