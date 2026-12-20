# Результаты автотестов

Запуск: 2026-12-20T10:32:43.421Z · Chrome (Playwright) · локальный сервер, три проекта на одном origin.

**62 из 62 проверок пройдено.**

| # | Проверка | Результат | Детали |
|---|---|---|---|
| 1 | Website ohne geteilte Daten: unverändert (9 Biere, 16 Kiosk) | ✅ | {"beers":9,"kiosk":16,"connected":false} |
| 2 | App ohne geteilte Daten: unverändert (36 Produkte) | ✅ | {"n":36} |
| 3 | Admin-Zugang ohne Passwort, erklärt Entwurf und Veröffentlichen über GitHub | ✅ |  |
| 4 | Startdaten aus dem Katalog, keine erfundenen Kunden oder Bestellungen | ✅ | {"products":48,"orders":0,"customers":0,"schema":1} |
| 5 | Keine Demo- oder Simulationsangaben in Übersicht, Analysen, Bestellungen, Kunden, Z-Club, Spiele, Einstellungen | ✅ |  |
| 6 | Fremde Schlüssel der Website/App nicht verändert | ✅ |  |
| 7 | Alle 17 Admin-Bereiche öffnen | ✅ | 17/17 |
| 8 | Website verbindet sich live mit geteilten Daten | ✅ |  |
| 9 | App verbindet sich live mit geteilten Daten | ✅ |  |
| 10 | App-Katalog nach Verbindung gleich (36 Produkte, gleiche Reihenfolge) | ✅ | e1,e2,e3,e4,s1,s2,s3,s4,s5,s6,w1,w2,w3,b1 |
| 11 | Website nach Verbindung gleich (9 Biere, 16 Kiosk, „Preis folgt“) | ✅ | {"beers":9,"kiosk":16,"price":"Preis folgt"} |
| 12 | S1: Produkt gespeichert | ✅ |  |
| 13 | S1: neues Produkt erscheint in der App (live) | ✅ |  |
| 14 | S1: neues Produkt erscheint auf der Website im Kiosk (live) | ✅ |  |
| 15 | S1: nach Neuladen weiter in der App | ✅ |  |
| 16 | S2: Preis gespeichert | ✅ |  |
| 17 | S2: neuer Preis in der App | ✅ |  |
| 18 | S2: neuer Preis auf der Website | ✅ |  |
| 19 | S3: Sichtbarkeit gespeichert | ✅ |  |
| 20 | S3: Produkt verschwindet von der Website | ✅ |  |
| 21 | S3: Produkt bleibt in der App | ✅ |  |
| 22 | S4: Aktion gespeichert | ✅ |  |
| 23 | S4: Aktion erscheint auf der Website | ✅ |  |
| 24 | S4: Aktion nicht in der App (nur Website) | ✅ |  |
| 25 | S5: Event gespeichert | ✅ |  |
| 26 | S5: Event erscheint auf der Website | ✅ |  |
| 27 | S5: Event erscheint in der App | ✅ |  |
| 28 | S5: Event in der App-Eventliste sichtbar | ✅ |  |
| 29 | S6: Simulierte Vorschau zeigt den neuen Banner sofort | ✅ |  |
| 30 | S6: Banner gespeichert | ✅ |  |
| 31 | S6: App zeigt neuen Banner-Text | ✅ |  |
| 32 | S6: Live-Vorschau (echte App im iframe) verbunden und aktualisiert | ✅ |  |
| 33 | S6: Website-Banner gespeichert | ✅ |  |
| 34 | S6: Website zeigt Ankündigung | ✅ |  |
| 35 | Website-Hero-Text übernommen | ✅ |  |
| 36 | Website-Bereich ausgeblendet (Quiz) | ✅ |  |
| 37 | Mitteilung im App-Postfach | ✅ |  |
| 38 | Feste Regeln bleiben (1 Dreh, 3 Versuche, 10 Felder, Europe/Berlin) | ✅ | [1,3,10,"Europe/Berlin",false] |
| 39 | Admin in 6 Sprachen (Überschrift wechselt) | ✅ | {"de":"Produkte","en":"Products","ua":"Товари","ru":"Товары","pl":"Produkty","tr":"Ürünler"} |
| 40 | Export liefert gültiges JSON mit Dokument | ✅ |  |
| 41 | Ungültiger Import wird abgelehnt, Daten bleiben | ✅ |  |
| 42 | Gültiger Import mit Bestätigung + Sicherung | ✅ |  |
| 43 | Zurücksetzen braucht Bestätigung (Abbrechen ändert nichts) | ✅ |  |
| 44 | Zurücksetzen auf frische Startdaten | ✅ |  |
| 45 | App folgt dem Zurücksetzen | ✅ |  |
| 46 | Ohne live.json: Hinweis „noch nichts veröffentlicht“ | ✅ |  |
| 47 | Datei heißt live.json, ohne Bestellungen und Kundendaten, gleiche Revision wie Entwurf | ✅ | live.json rev 15/15 |
| 48 | GitHub-Upload-Link zeigt auf den data-Ordner | ✅ |  |
| 49 | Nach dem Hochladen: „Alles veröffentlicht“ | ✅ | Alles veröffentlicht (Stand 20. Dez., 10:32). Kunden sehen genau diese Daten.Veröffentlichen |
| 50 | Neues Kundengerät: App lädt veröffentlichte Daten (Produkt, Z-Club-Stufe, Rad) | ✅ | {"c":true,"l":"STARTER,STAMMGAST,INSIDER,VIP,LEGEND","w":"pts10,disc15,pts25,surp,pts50,disc10,pts100,pts15"} |
| 51 | App: Radgewinn im Kiosk einlösbar, ohne „Demo“ | ✅ |  |
| 52 | Rad: Ergebnis mit Feld gespeichert, zweiter Dreh am selben Tag blockiert | ✅ | {"s":true,"dis":true,"again":1} |
| 53 | Neues Kundengerät: Website lädt veröffentlichte Daten | ✅ |  |
| 54 | Admin auf neuem Gerät übernimmt die veröffentlichte Version als Entwurf | ✅ |  |
| 55 | Älterer Entwurf auf einem Gerät verdeckt die neuere Veröffentlichung nicht | ✅ | ["live",false] |
| 56 | live.json entfernt: App kehrt zu eigenen Inhalten zurück | ✅ |  |
| 57 | Ungültige Daten: Website nutzt eigene Inhalte | ✅ |  |
| 58 | Ungültige Daten: App nutzt eigene Inhalte | ✅ |  |
| 59 | Ungültige Daten: Admin zeigt Wiederherstellung statt still zu überschreiben | ✅ |  |
| 60 | Admin ohne horizontales Scrollen bei 320–1440 px | ✅ |  |
| 61 | Website mobil ohne horizontales Scrollen (320 px) | ✅ |  |
| 62 | Keine JavaScript-Fehler in Admin, Website und App | ✅ |  |

Повторить: `BASE=http://localhost:8080/ node tests/e2e.mjs` (сервер с тремя папками рядом). Проверки публикации (live.json) выполняются только на локальном сервере.
