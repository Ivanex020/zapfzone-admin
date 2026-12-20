# Результаты автотестов

Запуск: 2026-12-20T13:28:51.218Z · Chrome (Playwright) · локальный сервер, три проекта на одном origin.

**67 из 67 проверок пройдено.**

| # | Проверка | Результат | Детали |
|---|---|---|---|
| 1 | Website ohne geteilte Daten: unverändert (9 Biere, 16 Kiosk) | ✅ | {"beers":9,"kiosk":16,"connected":false} |
| 2 | App ohne geteilte Daten: unverändert (36 Produkte) | ✅ | {"n":36} |
| 3 | App als Schaufenster: kein Warenkorb, kein Hinzufügen, Preise „im Kiosk“ | ✅ | {"cartBtn":true,"demo":[],"noAdd":true,"kioskPrice":true,"added":true,"noStaff":true,"noSelfStamp":true} |
| 4 | App: kein Mitarbeiter-PIN, keine Test-Werkzeuge (Rad zurücksetzen), kein Selbst-Stempeln | ✅ |  |
| 5 | App: keine „Demo“-Hinweise in den Hauptansichten | ✅ |  |
| 6 | Website: kein Team-PIN-Zugang, Bierpreise „im Kiosk“, keine „Demo“-Hinweise | ✅ | {"staff":true,"price":true,"demo":""} |
| 7 | Admin-Zugang ohne Passwort, erklärt Entwurf und Veröffentlichen über GitHub | ✅ |  |
| 8 | Startdaten aus dem Katalog, keine erfundenen Kunden oder Bestellungen | ✅ | {"products":48,"orders":0,"customers":0,"schema":1} |
| 9 | Keine Demo- oder Simulationsangaben in Übersicht, Analysen, Bestellungen, Kunden, Z-Club, Spiele, Einstellungen | ✅ |  |
| 10 | Fremde Schlüssel der Website/App nicht verändert | ✅ |  |
| 11 | Alle 17 Admin-Bereiche öffnen | ✅ | 17/17 |
| 12 | Website verbindet sich live mit geteilten Daten | ✅ |  |
| 13 | App verbindet sich live mit geteilten Daten | ✅ |  |
| 14 | App-Katalog nach Verbindung gleich (36 Produkte, gleiche Reihenfolge) | ✅ | e1,e2,e3,e4,s1,s2,s3,s4,s5,s6,w1,w2,w3,b1 |
| 15 | Website nach Verbindung gleich (9 Biere, 16 Kiosk, „Preis folgt“) | ✅ | {"beers":9,"kiosk":16,"price":"Preis folgt"} |
| 16 | S1: Produkt gespeichert | ✅ |  |
| 17 | S1: neues Produkt erscheint in der App (live) | ✅ |  |
| 18 | S1: neues Produkt erscheint auf der Website im Kiosk (live) | ✅ |  |
| 19 | S1: nach Neuladen weiter in der App | ✅ |  |
| 20 | S2: Preis gespeichert | ✅ |  |
| 21 | S2: neuer Preis in der App | ✅ |  |
| 22 | S2: neuer Preis auf der Website | ✅ |  |
| 23 | S3: Sichtbarkeit gespeichert | ✅ |  |
| 24 | S3: Produkt verschwindet von der Website | ✅ |  |
| 25 | S3: Produkt bleibt in der App | ✅ |  |
| 26 | S4: Aktion gespeichert | ✅ |  |
| 27 | S4: Aktion erscheint auf der Website | ✅ |  |
| 28 | S4: Aktion nicht in der App (nur Website) | ✅ |  |
| 29 | S5: Event gespeichert | ✅ |  |
| 30 | S5: Event erscheint auf der Website | ✅ |  |
| 31 | S5: Event erscheint in der App | ✅ |  |
| 32 | S5: Event in der App-Eventliste sichtbar | ✅ |  |
| 33 | S6: Simulierte Vorschau zeigt den neuen Banner sofort | ✅ |  |
| 34 | S6: Banner gespeichert | ✅ |  |
| 35 | S6: App zeigt neuen Banner-Text | ✅ |  |
| 36 | S6: Live-Vorschau (echte App im iframe) verbunden und aktualisiert | ✅ |  |
| 37 | S6: Website-Banner gespeichert | ✅ |  |
| 38 | S6: Website zeigt Ankündigung | ✅ |  |
| 39 | Website-Hero-Text übernommen | ✅ |  |
| 40 | Website-Bereich ausgeblendet (Quiz) | ✅ |  |
| 41 | Mitteilung im App-Postfach | ✅ |  |
| 42 | Feste Regeln bleiben (1 Dreh, 3 Versuche, 10 Felder, Europe/Berlin) | ✅ | [1,3,10,"Europe/Berlin",false] |
| 43 | Admin in 4 Sprachen (DE, EN, UA, RU), ohne PL und TR | ✅ | {"de":"Produkte","en":"Products","ua":"Товари","ru":"Товары"} |
| 44 | App bietet nur DE, EN, UA, RU an | ✅ |  |
| 45 | Export liefert gültiges JSON mit Dokument | ✅ |  |
| 46 | Ungültiger Import wird abgelehnt, Daten bleiben | ✅ |  |
| 47 | Gültiger Import mit Bestätigung + Sicherung | ✅ |  |
| 48 | Zurücksetzen braucht Bestätigung (Abbrechen ändert nichts) | ✅ |  |
| 49 | Zurücksetzen auf frische Startdaten | ✅ |  |
| 50 | App folgt dem Zurücksetzen | ✅ |  |
| 51 | Ohne live.json: Hinweis „noch nichts veröffentlicht“ | ✅ |  |
| 52 | Datei heißt live.json, ohne Bestellungen und Kundendaten, gleiche Revision wie Entwurf | ✅ | live.json rev 15/15 |
| 53 | GitHub-Upload-Link zeigt auf den data-Ordner | ✅ |  |
| 54 | Nach dem Hochladen: „Alles veröffentlicht“ | ✅ | Alles veröffentlicht (Stand 20. Dez., 13:28). Kunden sehen genau diese Daten.Veröffentlichen |
| 55 | Neues Kundengerät: App lädt veröffentlichte Daten (Produkt, Z-Club-Stufe, Rad) | ✅ | {"c":true,"l":"STARTER,STAMMGAST,INSIDER,VIP,LEGEND","w":"pts10,disc15,pts25,surp,pts50,disc10,pts100,pts15"} |
| 56 | App: Radgewinn im Kiosk einlösbar, ohne „Demo“ | ✅ |  |
| 57 | Rad: Ergebnis mit Feld gespeichert, zweiter Dreh am selben Tag blockiert | ✅ | {"s":true,"dis":true,"again":1} |
| 58 | Neues Kundengerät: Website lädt veröffentlichte Daten | ✅ |  |
| 59 | Admin auf neuem Gerät übernimmt die veröffentlichte Version als Entwurf | ✅ |  |
| 60 | Älterer Entwurf auf einem Gerät verdeckt die neuere Veröffentlichung nicht | ✅ | ["live",false] |
| 61 | live.json entfernt: App kehrt zu eigenen Inhalten zurück | ✅ |  |
| 62 | Ungültige Daten: Website nutzt eigene Inhalte | ✅ |  |
| 63 | Ungültige Daten: App nutzt eigene Inhalte | ✅ |  |
| 64 | Ungültige Daten: Admin zeigt Wiederherstellung statt still zu überschreiben | ✅ |  |
| 65 | Admin ohne horizontales Scrollen bei 320–1440 px | ✅ |  |
| 66 | Website mobil ohne horizontales Scrollen (320 px) | ✅ |  |
| 67 | Keine JavaScript-Fehler in Admin, Website und App | ✅ |  |

Повторить: `BASE=http://localhost:8080/ node tests/e2e.mjs` (сервер с тремя папками рядом). Проверки публикации (live.json) выполняются только на локальном сервере.
