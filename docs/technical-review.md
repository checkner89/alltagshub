# Alltagshub – technischer Review 0.6.0

Basis: Release 0.5.5, Commit 67e53535db638b5993b7508f01d3844716fdd502. Statischer Review des Repositorys; keine Messung auf produktiven Geräten. Die folgenden Risiken sind Codebefunde bzw. zu messende Hypothesen, keine bestätigten Laufzeitprobleme.

| Priorität | Befund | Maßnahme / Zielrelease |
|---|---|---|
| P0 | Panel-Host übernimmt beim Sprachwechsel umfangreichen Zustand; Benutzer-/Rollenwechsel erfordern Isolation. Reward-Entwürfe fehlen im Transfer. | 0.6.0: neue Instanz bei Identitätswechsel, Sprachwechsel mit offenem Reward-Entwurf aufschieben, Shop neu laden; Host-Browsertest. |
| P1 | Version steht in Manifest, Backend, Loader, beiden Sprachdateien und Dokumentation. | 0.6.0: Release-Vertrag automatisiert prüfen. |
| P1 | ws_get kopiert den vollständigen Datenbestand und erzeugt umfassende Snapshots unter dem Lock. | 0.6.1: Messung von Kopie, ensure, snapshot, Nutzlast und Lock-Zeit; unveränderte Lesezugriffe optimieren. |
| P1 | Snapshot berechnet Wochenvorschau, Statistiken, Challenges und Analysen; periodische Erinnerungen kopieren ebenfalls Daten. | 0.6.1: Revisions-/Datumsbasierte Wiederverwendung prüfen, keine personenbezogenen Daten zwischen Nutzern cachen. |
| P1 | panel_de.js (307817 B), panel_en.js (310300 B) werden statisch importiert; beide enthalten umfangreiche gemeinsame Logik und CSS. | 0.6.2: Lade- und Renderkosten messen; erst danach bedarfsgerechtes Laden und gemeinsame Logik extrahieren. |
| P1 | render ersetzt den kompletten Shadow DOM; refreshSnapshot serialisiert Daten für Vergleiche. | 0.6.2: Renderanzahl, JS-Zeit, DOM-Knoten und Fokusverhalten messen. |
| P2 | Übersetzungsgenerator kombiniert Text-Mapping und lokalisierte Blöcke; getrennte Sprachdateien können auseinanderlaufen. | 0.6.3/0.6.9: gemeinsame Design-Tokens und Konsistenztests; keine unkontrollierte Neugenerierung. |
| P2 | Gruppennavigation, Header, Demo und Dashboard verwenden unterschiedliche Interaktionspfade. | 0.6.4–0.6.8: mobile Bedienpfade und gemeinsame Komponenten schrittweise vereinheitlichen. |
| P2 | Python-, JS- und Chromium-Tests sind vorhanden, aber Live-HA, echte Endgeräte und Performance-Messungen sind nicht durch die statische Analyse abgedeckt. | 0.6.9: Regression, Zugänglichkeit, Restore, Upgrade und reale Laufzeit prüfen. |

## Messplan

- Backend: kleine und große synthetische Haushalte; p50/p95 je Operation, Snapshot-Größe in Bytes, Lock-Haltedauer. Gleiche Fixtures vor/nach Optimierung.
- Frontend: 320/390/768/1440 px, beide Sprachen, Hell/Dunkel; Start bis sichtbare Oberfläche, Renderdauer, Request-Anzahl, Fokus-/Entwurferhalt. Messungen getrennt von CI-Laufzeit.
- Akzeptanz: keine Verschlechterung der Datenintegrität, Zugriffsgrenzen, Demo-Isolation oder Modulabschaltung. Keine behaupteten Prozentverbesserungen ohne Baseline.
- 0.6.0 bis 0.6.9 sind Qualitätsreleases. Haushaltsfinanzen erst in 0.7.0.
