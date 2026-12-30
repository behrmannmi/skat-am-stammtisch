# Skat am Stammtisch

Skat und Mau-Mau für die Familie, im Browser und als App auf dem Startbildschirm. Allein gegen den Computer oder live zusammen, jeder am eigenen Handy, Tablet oder PC. Ohne Konto und ohne App Store.

## Mitspielen

1. App öffnen und „Tisch eröffnen“ antippen. Wer eröffnet, ist Spielleiter und legt Blatt, Länge und Tempo fest.
2. Per WhatsApp einladen. Jeder Tisch hat einen eigenen Link.
3. Wer den Link antippt, sitzt mit am Tisch.
4. Der Spielleiter sieht, wer da ist, und entscheidet: zu zweit, zu dritt oder zu viert. Bei zwei Menschen übernimmt der Computer den dritten Platz.

Auf den Startbildschirm: iPhone und iPad in Safari über „Teilen“ und „Zum Home-Bildschirm“, Android über „App installieren“.

## Was die App kann

- Regeln nach der Internationalen Skatordnung, drei oder vier Spieler, Abrechnung nach Seeger-Fabian
- Spielleiter kann den Tisch zurücksetzen, die Mitspieler behalten ihre Plätze
- Hilfe-Knopf für jeden Spieler: Reizwerte ausrechnen, Spielempfehlung mit Begründung, Karten zählen
- Computergegner in drei Stärken, Hinwerfen mit Prüfung
- „Skat lernen“ mit Trainer Manfred: 8 Kapitel, 30 Lektionen mit festen Blättern, dazu Manfred als Helfer im normalen Spiel
- Mau-Mau für zwei bis vier Spieler mit 13 wählbaren Hausregeln, etwa ob die 9 die 7 sticht oder Bube auf Bube erlaubt ist
- Deutsches und französisches Blatt, Hoch- und Querformat

## Technik

Reine statische Seite ohne Server und ohne Build-Schritt.

| Datei | Aufgabe |
|---|---|
| `spiel.js` | Regeln, Computergegner, Prüfung beim Hinwerfen |
| `maumau.js` | Mau-Mau: Regeln, Hausregeln, Computergegner, Anzeige |
| `trainer.js` | Die 30 Lektionen von „Skat lernen“: Blätter, Fragen, Erklärungen; geprüft mit `node quellen/lektionen-pruefen.js` |
| `app.js` | Oberfläche und Spielleitung auf dem Gerät des Gastgebers |
| `verbindung.js` | Einladung und Live-Verbindung |
| `sw.js` | Speichert die App für das Spielen ohne Internet |

**Verbindung und Datenschutz:** Beim Spielen mit der Familie laufen die Nachrichten über öffentliche, kostenlose MQTT-Server (Eclipse, shiftr.io, EMQX, HiveMQ). Sie sind mit einem Schlüssel aus dem Einladungslink verschlüsselt, Handkarten zusätzlich für den jeweiligen Spieler. Die Server sehen die IP-Adressen der Geräte, aber nicht die Inhalte. Eine Garantie, dass sie immer erreichbar sind, gibt es nicht; deshalb nutzt die App mehrere zugleich. Wer allein spielt, nutzt sie nicht. Namen, Einstellungen und Spielstände bleiben auf den Geräten der Mitspieler.

## Lizenz

Der Programmcode ist urheberrechtlich geschützt, alle Rechte vorbehalten (siehe `LICENSE`). Spielen dürfen vom Rechteinhaber eingeladene Mitspieler, rein privat. Kommerzielle Nutzung, Weitergabe und Verwendung in anderen Projekten sind ohne schriftliche Freigabe nicht erlaubt. Für fremde Bestandteile gelten deren eigene Lizenzen, siehe `DRITTE.md`.
