# esp32-laser

ESP32-Projekt zur Lasersteuerung.

Board, Pinbelegung und Firmware-Framework sind noch offen.

## Lokale Konfiguration

Zugangsdaten gehören in eine lokale Datei wie `secrets.h` oder `.env`.
Git ignoriert beide Dateien. Für ESP-IDF können gemeinsame Einstellungen
in `sdkconfig.defaults` versioniert werden.

## 3D-Aufbau und Verkabelung

`modell.js` enthält Bauteile, Stiftleisten und Buchsen. Anschlüsse und Farben in
`verkabelung.js` pflegen. Die 3D-Ansichten, Pinliste, Stiftleistenzeichnung und
der Gesamtplan verwenden diese Daten. Für neue Modulpaare die Linienführung
in `plan.js` ergänzen. Maße aus dem Editor bleiben lokal pro Browser und Origin.

`node build.mjs` erzeugt die Website in `public/` einschließlich Gesamtplan
und eigenständiger Handydatei. GitHub Pages führt diesen Schritt bei jedem
Deployment aus. Die Dateien in `public/` sind generierte Momentaufnahmen.
