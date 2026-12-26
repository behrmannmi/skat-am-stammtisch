# Skat am Stammtisch

Skat für die Familie, im Browser und als App auf dem Startbildschirm. Allein gegen den Computer oder live zusammen, jeder am eigenen Handy, Tablet oder PC. Ohne Konto und ohne App Store.

## Mitspielen

1. Einladungslink öffnen. Er enthält den Familiencode.
2. App auf den Startbildschirm legen: iPhone und iPad in Safari über „Teilen“ und „Zum Home-Bildschirm“, Android über „App installieren“.
3. Einer tippt auf „Ich bin Spielleiter“, legt Blatt, Länge und Spielerzahl fest und eröffnet den Tisch. Alle anderen tippen auf „Ich spiele mit“ und sitzen dann automatisch am Tisch.

Der Familiencode steht nur im Link und auf den Geräten, nicht in diesem Repository.

## Was die App kann

- Regeln nach der Internationalen Skatordnung, drei oder vier Spieler, Abrechnung nach Seeger-Fabian
- Computergegner in drei Stärken, Tipps, Hinwerfen mit Prüfung
- Deutsches und französisches Blatt, Hoch- und Querformat

## Technik

Reine statische Seite ohne Server und ohne Build-Schritt.

| Datei | Aufgabe |
|---|---|
| `spiel.js` | Regeln, Computergegner, Prüfung beim Hinwerfen |
| `app.js` | Oberfläche und Spielleitung auf dem Gerät des Gastgebers |
| `verbindung.js` | Familiencode und Live-Verbindung |
| `sw.js` | Speichert die App für das Spielen ohne Internet |

**Verbindung und Datenschutz:** Beim Spielen mit der Familie laufen die Nachrichten über öffentliche, kostenlose MQTT-Server (Eclipse, shiftr.io, EMQX, HiveMQ). Sie sind mit einem Schlüssel aus dem Familiencode verschlüsselt, Handkarten zusätzlich für den jeweiligen Spieler. Die Server sehen die IP-Adressen der Geräte, aber nicht die Inhalte. Eine Garantie, dass sie immer erreichbar sind, gibt es nicht; deshalb nutzt die App mehrere zugleich. Wer allein spielt, nutzt sie nicht. Namen, Einstellungen und Spielstände bleiben auf den Geräten der Mitspieler.

## Lizenz

Der Programmcode ist urheberrechtlich geschützt, alle Rechte vorbehalten (siehe `LICENSE`). Spielen dürfen vom Rechteinhaber eingeladene Mitspieler, rein privat. Kommerzielle Nutzung, Weitergabe und Verwendung in anderen Projekten sind ohne schriftliche Freigabe nicht erlaubt. Für fremde Bestandteile gelten deren eigene Lizenzen, siehe `DRITTE.md`.
