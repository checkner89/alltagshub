# Freizeit & Ausflüge / Leisure & outings (0.39.0 development candidate)

## DE
Aktiviere den bestehenden Familienbereich, wähle ein persönliches oder freigegebenes Profil und öffne Freizeit & Ausflüge. Plane einen Spaziergang, eine Wanderung, eine Radtour oder einen Besuch. Die Termine erscheinen in der Familienwoche und der autorisierten gemeinsamen Terminübersicht. Die Packliste gehört zum einzelnen Ausflug. Änderungen unterliegen der vorhandenen Profilberechtigung und Revisionskontrolle.

Komoot ist optional: füge einen direkten HTTPS-Tourlink ein. Nur bekannte Komoot-Hosts und direkte tour/smarttour-Pfade werden akzeptiert. Query-Parameter und Fragmente werden verworfen. Ein Link öffnet die Tour erst nach Klick; es werden keine Zugangsdaten gespeichert, keine API abgefragt und keine Touren synchronisiert. Freigabelinks, die ein Zugriffstoken benötigen, funktionieren ggf. nicht.

GPX-Dateien bis 2 MB und 20.000 Punkte werden im Browser gelesen; gespeichert wird eine normalisierte, schematische Streckenform (max. 200 Punkte), die berechnete Länge und optional der positive Höhengewinn. Keine GPS-Koordinaten, Kartenkacheln, Wegbeschreibungen oder GPX-Dateien werden gespeichert. Die Form und Kennzahlen können dennoch Rückschlüsse auf eine Tour erlauben; Profilfreigaben beachten. Keine Navigation oder Live-Tracking. GPX-Längen sind Schätzungen; mehrere Segmente werden getrennt berechnet.

Wähle bei einem gespeicherten Ausflug eine vorhandene HA-Wetterentität und rufe deren Tagesprognose explizit ab. Sie gilt für den Standort der Entität, nicht zwingend für das Ausflugsziel. Keine automatische Ortsübertragung. Nur HA-Entitäten mit Leseberechtigung, erneute Prüfung nach dem Abruf. Wenn keine Prognose verfügbar ist, wird keine geschätzt.

Vorhandene Komoot-Sensoren (z. B. aus separat installiertem komoot2mqtt) können in einer optionalen Übersicht angezeigt werden. Die App installiert keinen MQTT-Bridge-Dienst und übernimmt keine Komoot-Anmeldung. Sensorwerte gehören nicht automatisch zu einem bestimmten Ausflug.

## EN
Enable the existing Family module, select a personal or shared profile and open Leisure & outings. Outings are saved as permission-scoped family events and appear in the family week and authorized shared agenda. Packing lists belong to the outing and use existing optimistic revision checks. Optional direct HTTPS Komoot links open only on click; tracking/share tokens are removed. No Komoot credentials, API polling or automatic sync.

Local GPX import (2 MB / 20,000 points) retains only an approximate normalized route sketch, length and optional positive elevation gain; no original coordinates or files. The sketch may still be identifying. No maps, navigation or tracking. Explicit daily forecast uses a selected authorized HA weather entity at its own location, not the destination automatically. Existing Komoot-related HA sensors can be displayed read-only without association to an outing. Weekend ideas prefill drafts only.

## Acceptance
- DE/EN, small screens and landscape; no automatic mutations.
- Shared record read/write rights, stale revision, revocation, backup roundtrip, minimal shared agenda.
- Invalid URL / GPX / sensor data rejected or omitted.
- Live Home Assistant weather service, actual komoot2mqtt entities and physical devices still require acceptance testing.

## Weiterentwicklung / follow-up development
- 0.39.1: segment-aware GPX preview with start/end markers; no geographical basemap.
- 0.39.2: seven reusable outing and packing templates, editable drafts only.
- 0.39.3: day suggestions based on loaded appointments and optional current weather (today only); not a free/busy check or future forecast.
- 0.39.4: grouped read-only Komoot sensor metrics; no historical aggregation or auto-import.
- 0.39.5: Android start-area label and responsive outing editor checks; no new native screens or native Komoot transport.
- 0.39.6: reward categories, 33 bilingual examples, editable title/cost/description, favorites, progress and scoped filters. Templates create drafts only. Existing personal shops and history remain compatible; virtual points are not purchases. No parental approval or shared reward wallet added.

- 0.39.7: shared action spacing tokens, minimum 44px action heights, wrapping action rows and compact mobile reward cards. Geometry regression tests enumerate visible interactive controls across the live and demo views; check action height, sibling overlap and gaps. Narrow calendar columns and specially sized navigation controls are not forced to 44px width. Physical devices and full CI acceptance remain pending.
