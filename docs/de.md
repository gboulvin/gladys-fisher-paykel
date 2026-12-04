# Fisher & Paykel

Überwachen Sie Ihre Fisher & Paykel-Geräte in Gladys über die Fisher & Paykel-Cloud.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration**, tragen Sie Cloud-API-Adresse, E-Mail und Passwort Ihres Fisher & Paykel-Kontos ein und speichern Sie. Das Aktualisierungsintervall (mindestens 60 s) bestimmt, wie oft die Cloud gelesen wird. Der Verbindungsstatus wird angezeigt. Der Zugriff erfolgt **nur über die Cloud** und funktioniert in allen Ländern.

## Verwendung

Jedes Gerät des Kontos wird ein Gladys-Gerät mit Zustand (läuft oder nicht), Tür, Restzeit (Minuten) und aktuellem Programm. Die Geräte sind nur lesbar.

## Szenen und Dashboards

**Auslöser**: _Programm beendet_ (Variablen `name`, `cycle`) und _Gerät offline_ (Variable `name`), je Gerät filterbar. **Aktion**: _Geräte aktualisieren_ liest die Cloud sofort und liefert die Anzahl der Geräte. **Widget**: _Geräte_ listet jedes Gerät (läuft mit Restzeit, bereit oder offline) mit einer Aktualisieren-Schaltfläche.

## Bekannte Einschränkung

Fisher & Paykel veröffentlicht seine Cloud-API nicht. Die Integration erwartet die in `src/client.js` beschriebenen Endpunkte; sie müssen am echten Dienst geprüft werden.
