# Результаты автотестов

Запуск: 2026-12-20T19:06:48.880Z · Chrome (Playwright) · локальный сервер, три проекта на одном origin.

**61 из 61 проверок пройдено.**

| # | Проверка | Результат | Детали |
|---|---|---|---|
| 1 | Website ohne geteilte Daten: eigene Inhalte, keine Leiste, kein „Aktuell“ | ✅ | {"shared":true,"doc":false,"bar":false,"news":false} |
| 2 | App ohne geteilte Daten: unverändert (36 Produkte) | ✅ | {"n":36} |
| 3 | Website: Marken-Seite ohne Spiele, Konten oder „Demo“-Hinweise | ✅ | {"games":true,"demo":""} |
| 4 | Admin-Zugang ohne Passwort, erklärt Entwurf und Veröffentlichen über GitHub | ✅ |  |
| 5 | Startdaten aus dem Katalog, keine erfundenen Kunden oder Bestellungen | ✅ | {"products":48,"orders":0,"customers":0,"schema":1} |
| 6 | Keine Demo- oder Simulationsangaben in Übersicht, Analysen, Bestellungen, Kunden, Z-Club, Spiele, Einstellungen | ✅ |  |
| 7 | Fremde Schlüssel der Website/App nicht verändert | ✅ |  |
| 8 | Alle 17 Admin-Bereiche öffnen | ✅ | 17/17 |
| 9 | Website liest die geteilten Daten live | ✅ |  |
| 10 | App verbindet sich live mit geteilten Daten | ✅ |  |
| 11 | App-Katalog nach Verbindung gleich (36 Produkte, gleiche Reihenfolge) | ✅ | e1,e2,e3,e4,s1,s2,s3,s4,s5,s6,w1,w2,w3,b1 |
| 12 | S1: Produkt gespeichert | ✅ |  |
| 13 | S1: neues Produkt erscheint in der App (live) | ✅ |  |
| 14 | S1: nach Neuladen weiter in der App | ✅ |  |
| 15 | S2: Preis gespeichert | ✅ |  |
| 16 | S2: neuer Preis in der App | ✅ |  |
| 17 | S3: Sichtbarkeit gespeichert | ✅ |  |
| 18 | S3: Produkt bleibt in der App | ✅ |  |
| 19 | S4: Aktion gespeichert | ✅ |  |
| 20 | S4: Aktion erscheint auf der Website unter „Aktuell“ | ✅ |  |
| 21 | S4: Aktion nicht in der App (nur Website) | ✅ |  |
| 22 | S5: Event gespeichert | ✅ |  |
| 23 | S5: Event erscheint auf der Website unter „Aktuell“ | ✅ |  |
| 24 | Website-Bereich im Admin zeigt, was unter „Aktuell“ steht | ✅ |  |
| 25 | S5: Event erscheint in der App | ✅ |  |
| 26 | S5: Event in der App-Eventliste sichtbar | ✅ |  |
| 27 | S6: Simulierte Vorschau zeigt den neuen Banner sofort | ✅ |  |
| 28 | S6: Banner gespeichert | ✅ |  |
| 29 | S6: App zeigt neuen Banner-Text | ✅ |  |
| 30 | S6: Live-Vorschau (echte App im iframe) verbunden und aktualisiert | ✅ |  |
| 31 | S6: Website-Banner gespeichert | ✅ |  |
| 32 | S6: Website zeigt Ankündigungsleiste | ✅ |  |
| 33 | Website-Bereich ohne Felder, die die Website nicht nutzt | ✅ |  |
| 34 | Social-Link ohne https:// wird abgelehnt | ✅ |  |
| 35 | Social-Link erscheint auf der Kontaktseite | ✅ |  |
| 36 | Mitteilung im App-Postfach | ✅ |  |
| 37 | Feste Regeln bleiben (1 Dreh, 3 Versuche, 10 Felder, Europe/Berlin) | ✅ | [1,3,10,"Europe/Berlin",false] |
| 38 | Spiele: Regel „1 Glücksrad-Sitzung pro Tag, bis zu 3 Runden“ wie in App V1 | ✅ |  |
| 39 | Admin in 4 Sprachen (DE, EN, UA, RU), ohne PL und TR | ✅ | {"de":"Produkte","en":"Products","ua":"Товари","ru":"Товары"} |
| 40 | App bietet nur DE, EN, UA, RU an | ✅ |  |
| 41 | Export liefert gültiges JSON mit Dokument | ✅ |  |
| 42 | Ungültiger Import wird abgelehnt, Daten bleiben | ✅ |  |
| 43 | Gültiger Import mit Bestätigung + Sicherung | ✅ |  |
| 44 | Zurücksetzen braucht Bestätigung (Abbrechen ändert nichts) | ✅ |  |
| 45 | Zurücksetzen auf frische Startdaten | ✅ |  |
| 46 | App folgt dem Zurücksetzen | ✅ |  |
| 47 | Ohne live.json: Hinweis „noch nichts veröffentlicht“ | ✅ |  |
| 48 | Datei heißt live.json, ohne Bestellungen und Kundendaten, gleiche Revision wie Entwurf | ✅ | live.json rev 14/14 |
| 49 | GitHub-Upload-Link zeigt auf den data-Ordner | ✅ |  |
| 50 | Nach dem Hochladen: „Alles veröffentlicht“ | ✅ | Alles veröffentlicht (Stand 20. Dez., 19:06). Kunden sehen genau diese Daten.Veröffentlichen |
| 51 | Neues Kundengerät: App lädt veröffentlichte Daten (Produkt, Z-Club-Stufe) | ✅ | {"c":true,"l":"STARTER,STAMMGAST,INSIDER,VIP,LEGEND","w":"pts10,disc15,pts25,surp,pts50,disc10,pts100,pts15"} |
| 52 | Neues Kundengerät: Website lädt veröffentlichte Daten | ✅ |  |
| 53 | Admin auf neuem Gerät übernimmt die veröffentlichte Version als Entwurf | ✅ |  |
| 54 | Älterer Entwurf auf einem Gerät verdeckt die neuere Veröffentlichung nicht | ✅ | ["live",false] |
| 55 | live.json entfernt: App kehrt zu eigenen Inhalten zurück | ✅ |  |
| 56 | Ungültige Daten: Website nutzt eigene Inhalte | ✅ |  |
| 57 | Ungültige Daten: App nutzt eigene Inhalte | ✅ |  |
| 58 | Ungültige Daten: Admin zeigt Wiederherstellung statt still zu überschreiben | ✅ |  |
| 59 | Admin ohne horizontales Scrollen bei 320–1440 px | ✅ |  |
| 60 | Website mobil ohne horizontales Scrollen (320 px) | ✅ |  |
| 61 | Keine JavaScript-Fehler in Admin, Website und App | ✅ |  |

Сайт проверяется как бренд-сайт (Ivanex020/zapfzone после PR #3): строка объявлений, блок «Aktuell», ссылки на соцсети. Функции App V1 (аккаунты, демо-заказ, колесо до 3 раундов) проверяются тестами репозитория приложения, здесь только передача данных.
