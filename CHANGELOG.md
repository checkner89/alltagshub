# Änderungen

## 0.6.2
- Bedarfsgerechtes Laden der Sprachdateien mit Benutzer- und Rollentrennung.
- Unveränderte Hintergrundaktualisierungen in Rezepten und Essensplanung ohne vollständiges Rendering.
- Browser-Regressionstests für Ladevolumen und Benutzerwechsel.

## 0.6.1
- Wiederverwendung unveränderter Lesezustände und begrenzter nutzerbezogener Snapshot-Cache. Berechtigungen werden weiterhin bei jeder Anfrage geprüft.
- Keine vollständige Datenkopie bei wiederholten unveränderten Lesezugriffen und Erinnerungsprüfungen. Schreibvorgänge bleiben transaktional.
- Vergleichsbenchmark für kleine und große synthetische Haushalte sowie Cache-, Berechtigungs- und Revisions-Regressionstests.

Ältere Änderungen: [GitHub Releases](https://github.com/checkner89/haushalt-planer/releases).
