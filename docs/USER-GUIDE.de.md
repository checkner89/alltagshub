# Alltagshub – Bedienungsanleitung

Stand: Version 0.93.0-beta.7 · [Übersicht](../README.de.md) · [English](USER-GUIDE.en.md)

**Seitenkopf:** Neben jedem Titel sitzen auf dem Handy runde Symbole: Plus legt an, der Stift bearbeitet, das Zahnrad passt die Seite an. Seltenes wie Hauswartung im Inventar steckt im Drei-Punkte-Menü daneben. Auf großen Bildschirmen stehen die Hauptaktionen als Text da.

**Einstellungen:** Auf dem Handy wechselst du den Bereich über die Auswahlliste oben, ein Haken zeigt den aktuellen. Bei ungespeicherten Änderungen kannst du **Verwerfen** oder **Änderungen speichern** wählen. Verwerfen bleibt im gewählten Einstellungsbereich. In der Einkaufsliste findest du die Einkaufsreihenfolge und Listenverwaltung unter der Listenauswahl.

Über das globale Plus-Menü und den Aufgabenbereich öffnet sich dieselbe Aufgabenerfassung. Im Kalender stehen die Aufgabenfilter Personen, Räume und Fokus zur Verfügung.

Diese Anleitung beschreibt die verfügbare Oberfläche und ihre Grenzen. Das Drei-Punkte-Menü und mobile Direktziele kommen ohne zusätzliche Pfeile aus; beschriftete Aufklappbereiche behalten einen Chevron. Screenshots stammen aus dem Browser-Test mit fiktiven Daten; vereinfachte Demo-Ansichten sind am Demo-Banner erkennbar. Je nach Rolle und aktivierten Modulen können Menüs abweichen.

## Datenquellen und Aufgaben

Öffne als Admin **Einstellungen → Allgemein → Haushalt → Produktdaten & Warnungen**. Wähle die Wetterentität und bei Bedarf mehrere Warnsensoren von DWD oder NINA. Aktive Warnungen erscheinen mit Titel und Stufe im entsperrten Wandmodus. Die Zeiten zeigen erfolgreiche Abrufe seit dem Start der Integration.

![Datenquellen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-data-sources.png)

Öffne eine Aufgabe und **Wetter und Sensoren**. Die Tagesprognose wird frühestens nach 30 Minuten erneuert. Lege Grenzen für Tiefstwert, Höchstwert, Regenwahrscheinlichkeit, Wind und Böen fest. Fehlende Werte bleiben unbekannt. Prüfe den nächsten passenden Tag derselben Woche und bestätige das Verschieben im Aufgabenmenü. Sensoren prüfen den aktuellen Zustand oder eine Zahl, ohne Verlauf.

Wähle für eine reine Ereignisaufgabe Frost (Tiefstwert), Hitze (Höchstwert), Sturm (Böen) oder Starkregen (Tagesmenge). Prüfe Schwelle, Vorlauf von 0 bis 7 Tagen, Zuständigkeit und persönliche Erinnerungen. Aufeinanderfolgende Ereignistage werden zusammengefasst.

![Bedingungen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-task-conditions.png)

**Barcodes.** Nach Bestätigung erhält Open Food Facts die Nummer. Weiterleitungen sind nur innerhalb der vier Kataloge Open Food Facts, Open Beauty Facts, Open Pet Food Facts und Open Products Facts erlaubt. Ohne Treffer den Namen ergänzen und speichern.

**Kassenbon.** Aktiviere für KI zusätzlich das KI-Modul, einen Textanbieter mit Bildanhängen und Bonfoto in den Datenquellen. Die Freigabe am Foto gilt einmalig. Das Foto kann an den Anbieter gehen. Während der Verarbeitung können Personen mit Zugriff auf lokale Medien das Bonfoto sehen: Bis die KI fertig ist, höchstens 45 Sekunden, liegt es im gemeinsamen Medienordner von Home Assistant. Dort steht es unter einem zufälligen Namen, den der Medienbrowser nicht anzeigt, und wird danach gelöscht. Ohne KI liest dein Gerät das Foto selbst: Das Bild verlässt es nicht, und auf Home Assistant muss nichts installiert werden. Klappt die KI nicht, springt dein Gerät ein. Alternativ Bontext einfügen. Passen die erkannten Preise nicht zum Bonbetrag, zeigt Alltagshub die Abweichung an. Prüfe Markt, Datum, Positionen, Differenz und Summe. Tippe auf Zuordnen oder wähle ein Produkt. Beim Bestätigen merkt sich Alltagshub den Bontext der Position je Markt und ergänzt den Preisverlauf. Vorratsübernahme ist optional.

**Rückrufe.** Aktiviere lebensmittelwarnung.de und wähle bei Bedarf das Bundesland. Der offizielle RSS-Abruf erfolgt höchstens alle sechs Stunden. Nach Filterwechsel kann es entsprechend dauern. Nur der Filter wird übermittelt. Mögliche Übereinstimmungen sind keine Sicherheitsgarantie. Öffne die Meldung und prüfe Charge und Haltbarkeit. Ausblenden gilt für diesen Browser. Für Push eine erwachsene, mit einem HA-Konto verknüpfte Person mit aktiver Erinnerung auswählen. Die Zustellung erfolgt zur Erinnerungszeit außerhalb der Ruhezeiten.

## Einzelne Termine vorziehen

Öffne als Admin bei einer offenen Aufgabe der laufenden Woche **⋯ → Einmalig verschieben** und wähle zum Beispiel **Heute**. Der Serienrhythmus bleibt erhalten. Bei Wiederholung nach Erledigung zählt anschließend der tatsächliche Abschluss. Bereits belegte Tage, vergangene Tage und Abwesenheiten bleiben gesperrt. Ist die Person verhindert, weise die Aufgabe zuerst neu zu.

## Einkaufen und scannen

Unter **Artikel hinzufügen → Menge & Kategorie → Supermarkt** wählst du einen Markt aus, etwa Aldi Nord, Aldi Süd, REWE oder EDEKA. Eigene Märkte legt ein Admin unter **Einstellungen → Allgemein → Haushalt → Einkauf → + Supermarkt** an. Bereits gespeicherte Freitexte bleiben beim jeweiligen Artikel erhalten.

Die lokale Liste zeigt Märkte alphabetisch und Artikel ohne Zuordnung am Ende. Innerhalb jedes Markts erscheinen die Kategorien in der Reihenfolge des gleichnamigen Supermarktprofils. Sonst gilt die ausgewählte Einkaufsreihenfolge. Eigene Kategorien folgen alphabetisch.

Ziehe einen offenen Artikel am Griff **⠿** in einen anderen sichtbaren Markt. Während du ziehst, erscheinen am unteren Rand alle Märkte des Haushalts als Ziel. Tippe auf den Griff, um einen beliebigen Markt oder **Ohne Supermarkt** auszuwählen. Jeder Markt hat ein eigenes farbiges Kürzel. Die Kategorie, Menge und Liste bleiben erhalten.

![Supermärkte](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping-markets.png)

### Eigene Bilder für eure Supermärkte

Alltagshub zeigt für jeden Laden ein Schild mit dem Namen. Lieber ein eigenes Bild? Ein Admin öffnet auf der Einkaufsliste die drei Punkte neben dem Laden und tippt auf **Eigenes Bild**. Alle Läden zusammen stehen unter **Einstellungen → Allgemein → Haushalt → Einkauf → Eigene Bilder**. Das klappt für bekannte Märkte genauso wie für euren Bäcker oder Hofladen. Eigene Läden legst du vorher mit **+ Supermarkt** an.

- Wähle ein Bild vom Gerät, etwa ein PNG oder JPEG. Leere Ränder schneidet Alltagshub weg.
- Das Bild ist sofort gespeichert und erscheint überall, wo der Laden als Schild steht. Alle im Haushalt sehen es.
- Benennst du einen eigenen Supermarkt um, zieht sein Bild mit. Mit **Bild entfernen** steht wieder der Name da.
- Bis zu 60 Läden können ein Bild haben. Die Datensicherung enthält die Bilder.

Das Bild bleibt in eurem Home Assistant. Alltagshub bringt keine Markenlogos mit und lädt auch keine aus dem Internet. Sie gehören den Unternehmen. Was du zu Hause einsetzt, entscheidest du selbst.

![Eigenes Bild wählen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-store-picture-dialog-mobile.png)

![Einkaufsliste mit eigenen Bildern](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-store-pictures-mobile.png)

- **Bon scannen** öffnet die lokale Texterkennung für Fotos. Prüfe Positionen und Summe vor dem Übernehmen.
- **Barcode scannen** erkennt gespeicherte Produkte per Kamera, Foto oder Handscanner. Halte den EAN-Code waagerecht. Unbekannte Codes kannst du beim Anlegen eines Produkts übernehmen. Die Abfrage bei Open Food Facts ist freiwillig.

## Fahrzeugprofil und Tankbelege

Unter **Fahrzeuge → Bearbeiten** wählst du als Admin eine Entität aus Home Assistant. Wenn Geräteinformationen vorliegen, schlägt Alltagshub passende Sensoren für Kilometerstand, Reichweite und Füllstand vor. Prüfe die Auswahl und ergänze den Status. Ein hochgeladenes Profilbild hat Vorrang vor einem lokalen Entitätsbild.

Öffne **+ Tankung → Tankbeleg scannen**. Wähle ein Foto, dein Gerät liest es sofort. Mit **Foto lesen** startest du es noch einmal. Alternativ kannst du Bontext einfügen. Prüfe Datum, Menge, Gesamtbetrag und Tankstelle. Ergänze den Kilometerstand, wenn er fehlt. Alltagshub rechnet Menge mal Literpreis nach und setzt eine verlorene erste Ziffer wieder ein, zum Beispiel 100,42 statt 00,42. Passt der Betrag trotzdem nicht, steht ein Hinweis dabei. Weicht der Preis je Liter stark von euren letzten Tankungen ab, fragt Alltagshub vor dem Speichern nach. Das Foto wird nicht gespeichert.

Unter **Reifen, Fahrstil und Tankdetails** ergänzt du Straßenarten, Extras, Strecke, Ort und Ländercode. Bei Elektroautos kommen Leistung, Dauer, Stromart und Messquelle hinzu. Die Kraftstoff-ID ist optional. Bei der Übertragung nutzt Alltagshub sonst die Vorgabe des verknüpften Tanks. Beträge werden in Euro erfasst. Der Abgleich überträgt neue Tankungen. Änderungen bereits synchronisierter Einträge bleiben lokal.

![Tankdetails](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-fuel-details.png)

## Essen und Vorbereitung planen

Wähle im Essensplan den Tag, an dem ihr esst. Unter **Resteverwertung / Vorkochen** wählst du **Meal Prep**, **Nur auftauen** oder **Auftauen und Beilage kochen** und gibst den Vorbereitungstag an. Bei der letzten Option trägst du etwa „Nudeln kochen“ ein. Speichern erstellt eine einmalige Aufgabe für die Vorbereitung und bei Bedarf eine zweite am Essenstag. Die Aufgaben bleiben unabhängig. Passe sie bei Planänderungen separat an. Die Auswahl ändert den Zutatenabgleich nicht.

Mit **+ Weiteres Gericht** ergänzt du ein zweites Essen zur gleichen Zeit. Wähle pro Gericht die Personen und Portionen. Frag Home Assistant Assist „Wer isst heute was?“. Kleine Profilbilder zeigen im Essensplan, auf der Startseite und auf dem Wanddisplay, wer kocht und wer mitisst.

![Auftauen und Beilage im Essensplan](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-meal-prep.png)

## Aufgaben, Wanddisplay und Kalender

- **Rückgängig** öffnet die gerade abgehakte Aufgabe wieder. Bei Wiederholung ab Erledigung kann der nächste Termin sofort erscheinen.
- **Rückgängig für mehr:** Auch wenn du einen Artikel, einen Vorrat oder ein Essen löschst, änderst oder verbrauchst, eine Aufgabe auslässt, verschiebst oder umverteilst, steht unten für einige Sekunden **Rückgängig**. Deshalb fragt Alltagshub bei der Einkaufsliste, bei Vorräten und beim Essen nicht mehr vorher nach. Hat inzwischen jemand anderes denselben Eintrag geändert, bleibt dessen Änderung bestehen und du bekommst einen Hinweis.
- **Morgen, geht auch heute:** Unter **Aufgaben** steht, was morgen bei dir dran ist. Hast du heute schon Zeit, hakst du es einfach ab. Dann ist es für morgen erledigt. Nimmst du den Haken zurück, steht die Aufgabe wieder bei morgen. Hast du heute nur noch wenig vor, bietet dir auch die Startseite bis zu zwei davon an.
- **Heute bei den anderen:** Was heute bei anderen Personen liegt, steht eingeklappt darunter. Legst du eine Aufgabe an, sagt dir die Meldung danach, wer sie hat und an welchem Tag sie dran ist.
- **Erledigt:** Erledigte Aufgaben sind in der Ansicht **Alle** eingeklappt. Ein Tipp zeigt die letzten 10, das Neueste oben. **Weitere anzeigen** holt jeweils 10 dazu.
- **Checkliste:** Die Schritte einer Aufgabe stehen eingerückt direkt darunter. Ist alles abgehakt, gilt die Aufgabe als erledigt.
- **Einmal pro Woche mit freiem Tag:** Das erste Mal ist an dem Tag, den du beim Anlegen wählst. Danach liegen mindestens fünf Tage dazwischen, damit dieselbe Aufgabe nicht am Sonntag und gleich am Dienstag wieder ansteht.
- **Kurz Zeit?** Tippe unter **Aufgaben** auf 15, 30 oder 60 Minuten. Alltagshub zeigt, was da hineinpasst: zuerst Überfälliges und Wichtiges von dir, dann freie Aufgaben. Noch ein Tipp zeigt wieder alles.
- **Warum ich?** Im Drei-Punkte-Menü einer Aufgabe steht, warum sie bei dieser Person gelandet ist, zum Beispiel feste Zuständigkeit, Abwechseln, Homeoffice oder die wenigste Zeit in dieser Woche, mit den Minuten dahinter.
- **Dauert meistens anders:** Tragt ihr bei einer Aufgabe öfter die echte Zeit ein und weicht sie deutlich ab, schlägt Alltagshub Administratoren unter **Alle Aufgaben** die übliche Dauer vor. **Übernehmen** ändert sie, **So lassen** blendet den Vorschlag aus. Von selbst ändert sich nichts.
- **Abhaken ohne Verbindung:** Ein Haken an einer Aufgabe ist sofort da, auch im Keller oder unterwegs. Alltagshub schickt ihn nach, sobald Home Assistant wieder erreichbar ist, mit der Zeit, zu der du getippt hast. Hat inzwischen jemand anderes die Aufgabe geändert, bleibt dessen Stand und du bekommst einen Hinweis. Aufgaben mit Freigabe oder Beweisfoto brauchen weiter eine Verbindung.
- **Haken werden gespeichert:** Hakst du schnell hintereinander ab, bleibt jede Zeile an ihrem Platz. Solange noch etwas unterwegs ist, steht oben zum Beispiel **2 Änderungen werden gespeichert**.
- **Überfällig auf dem Handy:** Eine überfällige Aufgabe braucht nur eine kurze Zeile mit Haken, Name und seit wann sie offen ist. Alles andere steht hinter **⋯**.
- **Tauschen fragen:** Im Drei-Punkte-Menü einer Aufgabe fragst du eine andere Person, ob sie tauscht oder einfach übernimmt. Sie bekommt eine Nachricht und antwortet unter **Aufgaben**. Erst mit einer Zusage ändert sich der Plan. Fragen kannst du alle, die ein eigenes Konto haben.
- **Volle Woche:** Wird diese oder die nächste Woche zu voll, steht das unter **Aufgaben**, mit dem vollsten Tag. Gemessen wird an deinem Wochenbudget. Ohne Budget vergleicht Alltagshub mit euren letzten Wochen, sobald drei davon bekannt sind. Sonntags steht der Hinweis für die nächste Woche auch in deiner Tagesnachricht. **Verstanden** blendet ihn aus.

![Aufgaben für heute, darunter die Aufgabe von morgen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tasks-tomorrow-mobile.png)

![Die zuletzt erledigten Aufgaben](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tasks-done-mobile.png)

![Eine Anfrage zum Tauschen mit den Antworten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tasks-swap.png)

![Hinweis auf eine volle nächste Woche](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tasks-heavy.png)

![Jemand ist krank, darunter Kurz Zeit? und Hilfe gesucht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tasks-help.png)
- Schalte beim Wanddisplay unter **Inhalt → Oben am Rand** Uhrzeit, Datum und Jahreszeiten einzeln ein. Das Bild zur Jahreszeit braucht genug Platz und bleibt bei E-Ink, hohem Kontrast, eigenem Hintergrund und in der Kalenderansicht weg. Es bewegt sich höchstens ein paar Sekunden, nachts und bei reduzierter Bewegung gar nicht.
- Wähle unter **Einstellungen → Allgemein → Termine & Erinnerungen → Kalender** ein deutsches Bundesland oder ein weiteres Land. OpenHolidays liefert je nach Land unterschiedliche Daten. Landesweite Abfragen können mehrere Regionen enthalten. Prüfe Termine vor der Übernahme in die Schulplanung.

## Haushalt und Gerät einrichten

Öffne **Verwaltung → Einstellungen**. Mit **i** öffnest und schließt du die Erklärung direkt im Formular.

| Bereich | Was ihr hier festlegt |
| --- | --- |
| Allgemein | Fünf Bereiche für euren Haushalt und die Farben auf diesem Gerät |
| Integrationen | Home Assistant, Kalender, Automationen, optionale KI und Importe |
| Aufgaben | Vorlagen, Namen, Räume und Checklisten |
| Planung | Welche Aufgaben wann anfallen und wer sie übernimmt |
| Mitglieder | Verfügbarkeit, Wochenbudget und Vorlieben |

**Allgemein** beginnt mit einer kurzen Liste. Tippe auf einen Bereich, dann siehst du die Einstellungen darin:

| Bereich unter Allgemein | Inhalt |
| --- | --- |
| Haushalt | Module, Räume, Einkauf, Fortschritt, Geräte mit Licht und Ansagen, Produktdaten |
| Termine & Erinnerungen | Urlaub, Kalender, Benachrichtigungen |
| Zugriff & Wandansicht | Benutzer & Geräte, Wanddisplay |
| Daten & Sicherheit | Datensicherung, Daten übernehmen, Passwort, Daten löschen |
| Hilfe & Informationen | Einrichtung & Demo, Kontakt & Unterstützung |

Weißt du nicht, wo etwas steht, hilft **Einstellung suchen**. Die Suche öffnet den richtigen Bereich.

**Planung** zeigt jede Aufgabe in einer Zeile mit Rhythmus, Dauer und zuständiger Person. Tippe auf eine Aufgabe, um ihre Regeln zu ändern.

Unter **Allgemein → Termine & Erinnerungen → Urlaub & Abwesenheit** gilt **+ Urlaub eintragen** für alle. Für eine einzelne Person wählt ihr das Mitglied und **+ Abwesenheit eintragen**. Gebt beide Daten ein oder wählt im Kalender den ersten und letzten Tag. Der letzte Tag zählt mit. **Neuplanung simulieren** prüft diesen Zeitraum anhand des gespeicherten Plans. Prüft die Vorschau und wählt **Änderungen speichern**. Mit **Entfernen** löscht ihr einen Zeitraum aus dem Entwurf.

![Gemeinsamer Urlaub und persönliche Abwesenheit](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-absence.png)

Über **… → Geräteeinstellungen** wählst du Modus, Design, Schriftgröße, Startseite und Schnellnavigation. Unter **Smartphone & Wandtablet** passt du die mobilen Tasten an. Diese Auswahl gilt sofort für deinen Browser. **Design & Farben auf diesem Gerät** unter Allgemein öffnet dieselbe lokale Farbauswahl. Die Inhalte der Wandansicht legt ihr gemeinsam unter **Allgemein → Zugriff & Wandansicht → Wanddisplay** fest.

## Geführter Einstieg & Tutorials

### Erste Schritte

Nach dem Einrichtungsassistenten zeigt die Startseite den nächsten Schritt, höchstens fünf nacheinander. Sie passen zu den Bereichen, die ihr gewählt habt. Nutzt ihr zum Beispiel Einkauf und Essensplan, geht es um den ersten Artikel und die erste geplante Mahlzeit.

- **Öffnen** bringt dich auf die passende Seite und hebt dort genau den Knopf oder das Feld hervor, um das es geht.
- Was du schon bei der Einrichtung angegeben hast, etwa Auto oder Haustier, ist bereits abgehakt.
- Erledigte Schritte hakt Alltagshub selbst ab, sobald der Eintrag da ist oder du die Einstellung geöffnet hast. **Kinderansicht freigeben** gilt erst, wenn ein Konto wirklich die Rolle Kind hat.
- **Weitere Möglichkeiten** zeigt alles, was sonst noch zu euren Bereichen passt, nach Themen sortiert. Oben steht, was noch offen ist, Erledigtes sammelt sich unten. Nach dem letzten Schritt verschwindet die Karte.
- **Ausblenden** entfernt die Karte. Du holst sie über das Drei-Punkte-Menü → Hilfe & Tutorials → **Erste Schritte anzeigen** zurück.

Der Stand wird pro Konto in diesem Browser gespeichert.

![Erste Schritte auf der Startseite](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-first-steps.png)

**Alle anderen im Haushalt** sehen beim ersten Öffnen auf ihrem Gerät eine kurze Begrüßung mit drei Zielen: ihre Aufgaben, die Einkaufsliste und der Kalender. **Verstanden** blendet sie aus.

![Begrüßung für alle anderen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-hello.png)

### Diese Seite erklären

Öffne das Drei-Punkte-Menü → Hilfe & Tutorials → **Diese Seite erklären**. Du bekommst auf jeder Seite eine kurze Erklärung in zwei bis drei Punkten. Gibt es zur Seite einen Rundgang mit Übung, startest du ihn dort mit **Mit Rundgang üben**.

![Kurze Erklärung einer Seite](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-page-help.png)

### Rundgang

Der Rundgang führt in wenigen Schritten durch die wichtigsten Seiten und hebt Elemente der aktuellen Oberfläche hervor. Oben siehst du, bei welchem Schritt du bist. Übungen laufen getrennt im Rundgang und verändern keine Haushaltsdaten. Beim Schließen merkt sich der Browser die Station für dein Konto, du kannst später weitermachen oder neu beginnen.

Unter **Einzelne Themen** gibt es weitere Rundgänge, etwa für Küche, Aufgaben, Familie, Finanzen, KI und Wandmodus. Bereiche, die ihr nicht nutzt, erscheinen nicht. Kinderprofile haben eine eigene Übungsmission. Bei einem offenen Entwurf oder während einer geschützten Sitzung startet kein Rundgang.

**FAQ:** Öffne das Drei-Punkte-Menü → Hilfe & Tutorials → FAQ durchsuchen. Suche nach Fragen oder Stichworten (auch ohne Umlaute) oder filtere nach einem Thema. Klappe eine Antwort auf. Die Suche läuft lokal und ändert keine Haushaltsdaten; nicht verfügbare Bereiche werden ausgeblendet. Deutsch und Englisch, sonst englische FAQ-Inhalte.

![FAQ auf dem Handy](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-faq-mobile.png)

![Geführter Rundgang auf dem Handy](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-guided-tour-mobile.png)

## Design & Farben

**Gestaltung:** Jede Seite beginnt mit einem großen Titel direkt auf dem Hintergrund. Aktionen sind abgerundete Pillen, primäre Aktionen in der Akzentfarbe. Filter (z. B. im Kalender) stehen auf dem Handy nebeneinander. Die untere Navigationsleiste schwebt über dem Inhalt. Eingeschaltete Schalter unter Einstellungen → Allgemein sind an der farbigen Schiene erkennbar. Leere Bereiche erscheinen als gestrichelte Kachel mit Symbol. Farbwelten, Hell/Dunkel und 44-px-Bedienflächen bleiben unverändert.

**Seitenaufbau:** Unter **Einstellungen → Allgemein → Design & Farben auf diesem Gerät** oder im Menü **… → Geräteeinstellungen** wählst du zwischen zwei Seitenaufbauten. **Flächen** legt Listen auf helle Flächen, das ist der Standard. **Ein Blatt** ist wie Papier, nur mit Linien. Beide gelten auf allen Seiten, in jeder Farbwelt und in Hell und Dunkel. Das gewählte Bild trägt einen Rahmen und einen Haken. Die Auswahl gilt nur für dieses Gerät, Kinderansicht und Wanddisplay behalten ihr eigenes Design.

![Einkaufsliste im Seitenaufbau Ein Blatt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-page-style-sheet.png)

**Aufgaben:** In „Aufgaben“ oben „+ Aufgabe“ wählen oder das globale Plus verwenden. Die neue Einzelmaske zeigt ausschließlich die ausgewählte Aufgabe. Beschreibung, Raum, Projekt und Priorität sind optional; die automatische Planung lässt sich bei Bedarf aufklappen. „Aufgabe speichern“ übernimmt die Änderung, „Abbrechen“ verwirft den Entwurf nach Bestätigung. Über „Alle Aufgaben“ erreichst du die Aufgabenbibliothek mit Suche, Filtern und 25 Einträgen je Seite. „Bearbeiten“ öffnet genau die gewählte Aufgabe. Die bestehenden Einrichtungs- und Planungseinstellungen bleiben für die Administration erhalten. Freigaben und Passwortschutz gelten weiterhin. Datumsangaben im sichtbaren Text werden als TT.MM.JJJJ angezeigt; native Datumseingaben folgen der Geräte-/Browsersprache, interne ISO-Werte bleiben unverändert.

**Heute anpassen:** Es gibt einen Einstieg, **Startseite anpassen**. Welche Karten erscheinen, stellst du dort über Widgets ein. Unter **Mehr** stehen die Startansicht (wessen Aufgaben, was beim Öffnen erscheint) und die Übertragung des Layouts. Fehlt heute ein Essen und zeigt die Seite schon die Essenskarte mit „Essen planen“, entfällt der gleiche Hinweis. Ohne offene Aufgaben nennt die Begrüßung das einmal. Aufgaben und Kalender bleiben als Orientierung erhalten. Die Terminkarte zeigt bis zu drei laufende, bevorstehende oder ganztägige Termine mit Zeitspanne. Weitere und bereits vergangene Termine stehen im Kalender; bei veralteten Daten wird kein Termin als aktuell laufend markiert.

[Kartenauswahl auf Heute](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-today-card-settings-mobile.png)

**Heute:** Über „Kalender einrichten“ bis zu 20 verfügbare Home-Assistant-Kalender auswählen und „Vorschau aktivieren“ wählen. „Kalenderauswahl ändern“ öffnet dieselbe Auswahl; dort lässt sich die Vorschau deaktivieren. Regionale Feiertage/Ferien erscheinen nur bei einem heutigen Termin; alle Quellen und Einstellungen bleiben im Kalender. Am Desktop steht das Alltagshub-Logo oben in der Seitenleiste, Seitenleiste und Logo bilden eine Spalte. „Seitenleiste einklappen“ ganz unten in der Seitenleiste reduziert sie auf Symbole, das Logo bleibt sichtbar. Die Auswahl wird lokal für das Konto gespeichert. Ist die Home-Assistant-Seitenleiste angedockt, blendet Alltagshub seinen eigenen Menübutton aus. Auch die Widgets Essensplan und Hinweise auf angepassten Seiten und der Wandmodus zeigen diese Einträge.

Auf Heute führt der Familienplan in den Familienbereich. Neue Anlässe, Reisen, Ziele und Aktivitäten werden über aufklappbare Formulare erfasst. Oben und unten stehen Schließen und die Rückkehr zur Startseite zur Verfügung. Beim Abhaken von Einkaufsartikeln bleibt die bisherige Scrollposition im gleichen Listenkontext erhalten.

**Standard- und Wandtabletmodus:** Im Standardmodus stehen die üblichen Desktop-, Tablet- und Smartphone-Layouts zur Verfügung. Der explizite Gerätemodus Tablet/Kiosk ergänzt die Uhrzeit, optionales Wetter und die diskrete Ansicht. Die folgenden Aufnahmen zeigen getrennte, fiktive Testdaten.

[Heute im Dunkelmodus (Desktop)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-designstudio-dark-desktop.png) · [Heute im Dunkelmodus (Smartphone)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-designstudio-dark-mobile.png) · [Wandtabletmodus](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-tablet.png) · [Kinderdashboard – Adventure](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-child-adventure-mobile.png) · [Kinderdashboard – Explorer](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-child-explorer-mobile.png) · [Kinderdashboard – Teen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-child-teen-mobile.png) · [Statistik](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-stats-mobile.png) · [Einrichtungsassistent](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-setup-mobile.png)

Die Heute-Ansicht verwendet den Haushaltsfortschritt als visuellen Schwerpunkt. Statuszahlen und Schnellaktionen sind ruhiger angeordnet. In Aufgaben, Küche, Kalender, Familie, Finanzen und Einstellungen bleiben die bisherigen Aktionen und Daten erhalten; die Abstände und Feldgestaltung sind vereinheitlicht. Aufklappbereiche behalten einen erkennbaren Chevron, Symbolmenüs und direkte Ziele keine zusätzlichen Pfeile.

Unter **Einstellungen → Allgemein → Design & Farben auf diesem Gerät** oder im Menü **Geräteeinstellungen** kannst du Linen, Salbei, Mist, Ozean, Lavendel, Sand, Terrakotta und Graphit auswählen. Hell, Dunkel und System wirken sofort; die Auswahl wird je HA-Konto und Browser gespeichert. Der Mond-/Sonnen-Button im breiten Kopfbereich wechselt direkt zwischen Hell und Dunkel. Für automatische Umschaltung erneut System wählen. Die Desktop-Seitenleiste nutzt die freigegebenen Bereiche, auf kleinen Geräten bleibt die Smartphone-Navigation erhalten. Der Aufgabenring zeigt erledigte / alle für heute vorgesehenen sichtbaren Aufgaben; er ist keine Schätzung. Termine werden nur gezählt, wenn die Kalendervorschau aktiviert ist. Die Kalenderwochenleiste zeigt die tatsächliche Woche.

## Inhalt

- [1. Installation und Einrichtung](#1-installation-und-einrichtung)
- [2. Navigation und Startseite](#2-navigation-und-startseite)
- [3. Personen, Räume und Aufgaben](#3-personen-räume-und-aufgaben)
- [4. Kalender und Abholtermine](#4-kalender-und-abholtermine)
- [5. Einkauf und Vorräte](#5-einkauf-und-vorräte)
- [6. Rezepte und Essensplan](#6-rezepte-und-essensplan)
- [7. Inventar und Hauswartung](#7-inventar-und-hauswartung)
- [8. Erinnerungen und Benachrichtigungen](#8-erinnerungen-und-benachrichtigungen)
- [9. Projekte, Motivation und Statistiken](#9-projekte-motivation-und-statistiken)
- [10. Familie und Finanzen](#10-familie-und-finanzen)
- [Zusammen wohnen: WG und Paar](#zusammen-wohnen-wg-und-paar)
- [11. Design, Smartphone und Wandtablet](#11-design-smartphone-und-wandtablet)
- [12. Benutzer und Sicherheit](#12-benutzer-und-sicherheit)
- [13. Home Assistant, Lovelace und Automatisierungen](#13-home-assistant-lovelace-und-automatisierungen)
- [14. Datensicherung und Fehlerbehebung](#14-datensicherung-und-fehlerbehebung)

## 1. Installation und Einrichtung

1. Home Assistant ab 2026.11 öffnen. Unter **Einstellungen → Marketplace → Über Link hinzufügen** das Repository `https://github.com/checkner89/alltagshub` als Integration hinzufügen.
2. Alltagshub installieren und Home Assistant neu starten.
3. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** nach Alltagshub suchen und bestätigen. Ein Passwort für die Einstellungen kannst du später unter Passwort & Sicherheit festlegen.
4. Den Seitenleisteneintrag öffnen. Beim ersten Öffnen startet der **Einrichtungsassistent**. Er stellt kurze Fragen, fast alles geht mit einem Fingertipp, und du siehst nur Fragen, die zu deinen Antworten passen. Sind Wohnraum und Haushalt gewählt, geht es von selbst weiter. Findet er Daten aus einer anderen Haushalts-App, kannst du sie dort gleich mitnehmen, siehe [Daten übernehmen](#daten-übernehmen).
   - **Wie wohnst du?** In einer Wohnung oder in einem Haus, und dann allein, zu zweit, mit Familie oder in einer WG. Daraus ergeben sich die Vorschläge, siehe [Allein, Paar, Familie oder WG](#allein-paar-familie-oder-wg).
   - **Wer wohnt bei euch?** Personen aus Home Assistant sind schon da. Übernommen werden nur die, die du auswählst. Bei Kindern tippst du auf **Kind** und sagst, ob es schon mithilft. Wohnst du allein, bist nur du ausgewählt. Gibt es einen Namen zweimal, fragt der Assistent, wie ihr die Person nennen wollt.
   - **Was gehört zu eurem Alltag?** Auto, Haustier, Schule oder Uni, Homeoffice, Haus und Technik, Reisen und mehr. Unter **Gesundheit** stehen Medikamente, Blutdruck und Blutzucker sowie Zyklus.
   - **Wie viele Autos habt ihr?** Anzahl, Antrieb und ob ein Auto euch gehört, geleast oder finanziert ist. Den Vertrag trägst du später unter **Fahrzeuge → Eintragen** nach. Bei Haustieren fragt der Assistent nur nach Art und Namen.
   - **Wobei soll Alltagshub helfen?** Einkauf, Essensplan, Vorräte, Finanzen und alles, was zu euch passt. Ein paar Vorschläge sind schon ausgewählt.
   - **Kurz nachgefragt** kommt nur, wenn es passt: wer zur Schule geht oder studiert, wer wann zu Hause arbeitet, woran Alltagshub bei Haus und Technik erinnern soll und was ihr euch teilt. Tippe an, was du schon weißt.
   - **Kalender & Ferien:** Region für Schulferien und Feiertage und die HA-Kalender, die du sehen möchtest. **Wem gehört welcher Kalender?** ordnet jeder Person ihren eigenen zu.
   - **Das ist euer Alltagshub** zeigt, was eingeschaltet wird, wer welche ersten Aufgaben an welchem Tag bekommt und wann die gewählten Wartungen zum ersten Mal fällig sind. Jedes dieser Daten änderst du gleich dort. Bei den Aufgaben hast du die Wahl: mit den Vorschlägen starten oder ohne Aufgaben. **Bereiche ändern** und **Aufgaben anpassen** öffnen die ganze Liste.

   Erst **Fertig, loslegen** speichert. **Zur Zusammenfassung** bringt dich mit den Vorschlägen direkt zur Übersicht. **Einrichtung pausieren** schließt den Assistenten. Deine Antworten bleiben 60 Tage auf diesem Gerät gespeichert, nur für dein Konto. Auf der Startseite steht dann **Einrichtung pausiert**: **Weiter einrichten** bringt dich an dieselbe Stelle zurück, **Verwerfen** beginnt von vorn. Bricht beim Speichern die Verbindung ab, macht **Jetzt speichern** genau dort weiter, und nichts wird doppelt angelegt. **Erst die Demo ansehen** öffnet den Beispielhaushalt. Erneut starten: **Einstellungen → Einrichtung & Demo → Start-Guide öffnen**. Dann schaltet der Assistent nur Bereiche dazu und legt nichts doppelt an.

   ![Einrichtung: Wie viele Autos habt ihr?](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-setup-cars.png)
   ![Einrichtung: Kurz nachgefragt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-setup-details.png)
   ![Einrichtung: Übersicht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-setup-overview.png)

5. Alles Weitere, etwa Räume, Zeiterfassung oder einzelne Aufgaben, änderst du später in den Einstellungen.

Die Einrichtung erfordert HA-Administratorrechte. Alle Einstellungen liegen im Alltagshub-Panel. **Konfigurieren** bei der Integration in den HA-Einstellungen führt direkt dorthin. Bei einem Update vorab sichern, im Marketplace installieren, HA neu starten und die Ansicht neu laden. Die Demo lässt sich später unter **Einrichtung & Demo** erneut aufrufen. Du wählst zwischen drei Beispielhaushalten: **Kind und Hund**, **WG** und **Allein**. Aufgaben hakst du gleich auf der ersten Seite ab. Bei Kind und Hund bestätigst du eine Fütterung, in der WG siehst du die Kasse und eine Abstimmung, und jeder Haushalt zeigt, wie es am Wanddisplay aussieht. **Demo · Änderungen bleiben hier** steht oben: Nichts davon landet in deinem Haushalt. **Zurücksetzen** beginnt von vorn, **Verlassen** bringt dich dahin zurück, wo du warst, auch mitten in die Einrichtung.

![Demo mit Kind und Hund](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-demo-home.png)

### Vorabversionen testen

Manchmal gibt es eine Vorabversion mit dem Zusatz **beta**, zum Beispiel 0.91.0-beta.1. Sie wird niemandem von selbst angeboten.

1. Lege in Home Assistant ein Backup an.
2. Öffne **Einstellungen → Geräte & Dienste → Marketplace** und dort Alltagshub. Aktiviere die ausgeschaltete Entität **Vorabversion** und schalte sie ein.
3. Installiere das Update im Marketplace und starte Home Assistant neu.

Zurück zur letzten fertigen Version kommst du, wenn du den Schalter wieder ausschaltest und im Marketplace die gewünschte Version erneut herunterlädst. Danach startest du Home Assistant neu.

## 2. Navigation und Startseite

### Startseite anpassen

Über **Startseite anpassen** stellst du dir die Startseite selbst zusammen. Die frühere Schaltfläche „Startoptionen“ ist darin aufgegangen, die Startansicht steht unter **Mehr**. Im normalen Alltag siehst du nur deine Karten, die Bearbeitungselemente erscheinen erst im Bearbeitungsmodus.

- **Widgets:** Aufgaben, Kalender, Familie, Überfällig, Projekte, Essensplan, Einkaufsliste, Einkaufsbudget, Vorräte, Hauswartung, Hinweise, Wetter, Abfuhr, Wochenziele, Schnellaktionen, Notiz und Home Assistant. Für weitere Bereiche gibt es Erinnerungen & Timer, Wartet auf Kontrolle, Aufgabenverteilung, Essen diese Woche, Rezept-Idee, Räume, Geräte & Inventar, Fahrzeuge, Spritverlauf, Medikamente, To-dos und Zyklus. Finanzen und der private Familienbereich haben bewusst kein Widget, weil auf die Startseite oft auch andere schauen. Angeboten wird nur, was für dich freigegeben und eingeschaltet ist. Über **Widget** öffnest du die Bibliothek mit Suche und Gruppen. Das Aufgaben-Widget kannst du mehrfach hinzufügen, zum Beispiel einmal für dich und einmal für alle.
- **Wetter, Abfuhr, Budget und Notiz:** Wetter zeigt eine Wetter-Entität aus Home Assistant, ohne Auswahl die des Wandmodus oder die erste vorhandene. Abfuhr zeigt die nächste Abholung aus einem Kalender, ohne Auswahl aus dem Kalender der Müllabfuhr-Einstellung, und am Vortag den Hinweis zum Rausstellen. Einkaufsbudget zeigt, was im Monat übrig ist. Notiz zeigt deinen eigenen Text, den du über das Zahnrad einträgst; Notizen kannst du mehrfach anlegen. Notiztexte werden nicht mit exportiert. Liefert dein Wetterdienst keine Tagesvorhersage, setzt Alltagshub sie aus den Werten für Tag und Nacht oder aus den Stundenwerten zusammen.
- **Home-Assistant-Kachel:** öffnet ein Home-Assistant-Dashboard, zum Beispiel um vom Wandtablet im Kiosk-Modus zurückzukommen. Das Dashboard wählst du über das Zahnrad; ohne Auswahl öffnet die Kachel dein Standard-Dashboard. Für mehrere Dashboards legst du mehrere Kacheln an.

Screenshot: [Widgets für Wetter, Abfuhr, Budget und Notiz](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-studio-widgets.png)
- **Größen:** S zeigt eine Kennzahl, M eine Kennzahl mit dem Nächsten, L eine Liste zum Abhaken, XL die Liste über die volle Breite. Am Desktop wählst du die Größe über S, M, L, XL oder ziehst an der Ecke unten rechts, auf dem Smartphone über die Auswahl.
- **Optionen:** Über das Zahnrad legst du je Widget fest, wessen Aufgaben es zeigt, ob heute oder die ganze Woche und wie viele Einträge höchstens.
- **Verschieben:** am Griff ⋮⋮ mit Maus oder Finger, auf Touchgeräten auch durch langes Drücken auf eine Karte, oder mit den Pfeiltasten, wenn der Griff fokussiert ist. Die anderen Karten rücken nach, nichts überlappt.
- Auf dem Handy bleibt die Leiste beim Scrollen oben stehen. **Abbrechen** und **Fertig** sind so immer erreichbar.
- **Rückgängig** nimmt den letzten Schritt zurück (auch mit Strg+Z oder Cmd+Z). **Vorlagen** bietet Alltag, Mein Tag, Familienzentrale, Küche & Einkauf, Minimalistisch und Wandtablet. Unter **Mehr** übernimmst du das Layout eines anderen Geräts, exportierst oder importierst es als Datei oder stellst den Standard wieder her. Die Datei enthält nur Widgets, Größen und Optionen, keine Personen und keine Haushaltsdaten.
- **Speichern:** Erst **Fertig** speichert, **Abbrechen** verwirft den Entwurf. Das Layout liegt in deinem Home-Assistant-Konto und gilt nur für die aktuelle Geräteart: Desktop, Tablet, Smartphone oder Wandtablet. Öffnest du die Startseite auf einer neuen Geräteart, wird aus einem vorhandenen Layout automatisch ein passendes erzeugt, das du dort unabhängig anpasst. Jedes Familienmitglied hat mit seinem eigenen Konto eine eigene Startseite.
- **Wandtablet:** Im Kiosk-Modus bleiben Uhr, Wetter und die diskrete Ansicht über den Widgets. Schrift und Bedienflächen sind dort größer.

### Morgen im Blick

Auf Wunsch zeigt die Startseite ab 17 Uhr, was morgen ansteht: Termine, Abendessen, was dafür fehlt, was bald weg muss und wer welche Aufgabe hat. Ist noch kein Abendessen geplant, schlägt Alltagshub eines eurer eigenen Rezepte vor. Steht zwischen etwa halb fünf und halb acht etwas an, sucht es zuerst ein Gericht bis 30 Minuten. Auch Vorräte, die bald ablaufen, und die Vorlieben und Ausschlüsse des ganzen Haushalts zählen mit. **Alles übernehmen** plant das Gericht und setzt alles Fehlende auf die Einkaufsliste. **Anderer Vorschlag** zeigt das nächste passende Rezept.

Alles wird in eurem Home Assistant berechnet, ohne KI. Termine kommen nur aus den Kalendern, die du ausgewählt hast. Vor dir ausgeblendete Termine erscheinen nie. Ausschlüsse sind ein Textabgleich und kein Nachweis der Verträglichkeit.

![Morgen im Blick auf der Startseite](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tomorrow.png)

- **Einschalten:** Öffne **Startseite anpassen → Mehr** und schalte **Abends Morgen im Blick zeigen** ein. Die Karte ist sonst aus. Die Auswahl gilt für diesen Browser.
- **Ausblenden:** Tippe an der Karte auf die drei Punkte und dann auf **Ausblenden**.
- **Den ganzen Tag und wo du magst:** Füge das Widget **Morgen im Blick** ein. Die Abendkarte tritt dann zurück.
- **Wanddisplay:** Schalte **Morgen im Blick** unter **Einstellungen → Wanddisplay → Angezeigte Inhalte** oder im Live-Editor ein. In der diskreten Ansicht fehlen die Titel, und im Kioskmodus lässt sich nichts einplanen.
- **Aufs Handy:** Schalte unter **Einstellungen → Mitglieder → Aufgabenverteilung & Erinnerungen** die Option **Abends eine Vorschau auf morgen** ein und wähle die Uhrzeit. Dafür müssen Push-Benachrichtigungen für die Person an sein.

### Jede Seite anpassen

Auf jeder Seite, etwa Einkauf, Kalender, Rezepte, Vorräte, Finanzen oder Familie, steht oben rechts **Seite anpassen**. Es öffnet dieselbe Bearbeitungsleiste wie auf der Startseite.

- **Bereiche der Seite** erscheinen als gestrichelte Karten mit ihrem Namen. Mit ↑ und ↓, dem Griff ⋮⋮ oder den Pfeiltasten verschiebst du sie. Das Auge blendet einen Bereich aus und wieder ein.
- **Widget** fügt Karten aus der Bibliothek der Startseite hinzu, zum Beispiel eine Notiz über der Einkaufsliste oder Aufgaben neben den Vorräten. Widgets lassen sich wie auf der Startseite in der Größe ändern.
- **Fertig** speichert die Anordnung für diese Seite und diese Geräteart in deinem HA-Konto, **Abbrechen** verwirft sie. Unter **Mehr** stellst du den Standard wieder her.
- Neue Bereiche, die eine spätere Version ergänzt, erscheinen automatisch am Ende. Ist ein Formular geöffnet, zeigt die Seite ihre normale Reihenfolge, damit beim Ausfüllen nichts springt.

![Seite anpassen am Beispiel Vorräte](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-page-studio.png)

### Eigene Seiten

Unter **Verwaltung** legt **Neue Seite** eine eigene Unterseite an. Sobald es eigene Seiten gibt, stehen sie in der Gruppe **Meine Seiten**. Du gibst einen Namen ein, danach öffnet sich die Widget-Bibliothek. Eine eigene Seite funktioniert wie die Startseite: Widgets hinzufügen, Größe wählen, verschieben, Vorlagen nutzen. Sie erscheint in der Seitenleiste und auf dem Handy unter Mehr. Unter **Seite anpassen → Mehr** änderst du Name und Symbol oder löschst die Seite. Bis zu zwölf eigene Seiten sind möglich. Sie gelten für dein Konto und enthalten keine Haushaltsdaten, nur die Anordnung.

![Eigene Seite mit Widgets](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-custom-page.png)
- Solange du die Startseite nicht anpasst, bleibt die gewohnte Startseite unverändert.

Screenshots: [Startseite (Desktop)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-studio-desktop-light.png) · [Bearbeitungsmodus (Desktop)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-studio-desktop-edit-light.png) · [Startseite (Smartphone)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-studio-mobile-light.png) · [Bearbeiten (Smartphone)](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-studio-mobile-edit-light.png) · [Wandtablet](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-studio-kiosk-light.png)

**Startseite:** Heute begrüßt dich je nach Tageszeit mit deinem Namen und fasst den Tag in einer Zeile zusammen: Datum, offene Aufgaben und was es zum Essen gibt. Hinweise wie niedrige Vorräte stehen gesammelt in einer Karte.

**Datumsformat:** Überall gilt dieselbe Schreibweise: im laufenden Jahr „Fr., 18. Dez.“, in anderen Jahren „18. Dez. 2027“, Monate als „Dez. 2026“, Dauern als „25 Min.“ oder „1 Std. 30 Min.“.

**Aktionen auf jeder Seite:** Der Titel steht links, die wichtigste Aktion rechts, am Smartphone direkt darunter. Seltene Aktionen liegen überall hinter den drei Punkten **⋯**. In den Listen von Vorräten, Wartung und Projekten steht die häufigste Aktion als Knopf daneben, zum Beispiel **Verbrauchen** oder **Erledigt**.

**Navigation:** Seitenleiste (Desktop) und **Mehr** (Smartphone) nutzen dieselben Gruppen und Namen. Auch die Liste der Module in den Einstellungen und der Einrichtungsassistent sind so geordnet:

| Gruppe | Bereiche |
|---|---|
| Alltag | Heute, Aufgaben, To-dos, Kalender, Nachrichten, Suche, Benachrichtigungen |
| Küche & Einkauf | Einkaufsliste, Essensplan, Rezepte, Vorräte |
| Zuhause | Hauswartung, Projekte, Inventar, Fahrzeuge, Finanzen |
| Familie (oder WG, Wir zwei) | Familie, Haushaltsmitglieder, Haustiere, Erfolgswelt, Belohnungswelt, Statistiken, Verbundene Haushalte |
| Arbeit, Schule & Reisen | Homeoffice & Urlaub, Schule & Uni, Reisen & Packlisten |
| Zusammen wohnen | Kasse, Reservieren, Abstimmen, Pinnwand, Einzug & Auszug |
| Gesundheit | Medikamente, Gesundheitswerte, Zyklus |
| Meine Seiten | deine eigenen Seiten |
| Verwaltung | Integrationen, neue Seite, Einstellungen |

Bereiche, die ausgeschaltet sind, fehlen im Menü. **Seitenleiste einklappen** ganz unten zeigt am PC nur noch die Symbole. Der Name erscheint daneben, sobald du mit der Maus darauf zeigst. Einstellungen und dein Name bleiben unten immer sichtbar, die Bereiche darüber lassen sich scrollen. In schmaleren Fenstern stehen die Gruppen über der Seite, und **Mehr** fasst Arbeit, Zusammen wohnen und Gesundheit zusammen.

Die Seite **Aufgaben** hat oben einen Umschalter: **Meine Aufgaben** zeigt die Aufgaben der mit deinem HA-Konto verknüpften Person, **Alle Aufgaben** die gesamte Aufgabenbibliothek mit Filtern. Gehört zu deinem HA-Konto noch keine Person, führt **Profil zuordnen** dorthin. Ohne Verwaltungsrechte steht da, wen du fragen kannst.

**Reihenfolge der Seiten:** Jede Seite zeigt zuerst den Inhalt, danach Werkzeuge und Einrichtung. Auf dem Smartphone steht auf **Heute** die Reihenfolge Termine, Aufgaben, Speiseplan, Einkaufsliste, Familie. Neue Einträge legst du über das **+** in der Kopfzeile an (Aufgabe, Einkaufsartikel, Rezept, Mahlzeit, Wartungstermin) oder direkt in der jeweiligen Karte; es gibt dafür keine eigene Karte „Schnell erfassen“ mehr. Die früheren Karten „Wochenfortschritt & Haushaltsstatus“ entfallen auf Heute; der Familienfortschritt mit Sternen und Zielen erscheint als eigene Karte, Wochenbilanz und Auswertungen findest du im **Kalender** und unter **Statistiken**. Im **Kalender** stehen Ansichten und Filter über der Datumsnavigation. Auf Smartphones zeigen leere Tage außer heute nur eine kompakte Zeile ohne Karte, damit Termine und Aufgaben besser auffallen. Kalenderverwaltung und Aktualisierung erreichst du im Seitenkopf; Ferienhinweise und die optionale Aufgabenverteilung bleiben direkt bei der Wochenplanung. Im **Essensplan** steht die Woche vor dem eingeklappten Bereich **Woche automatisch vorschlagen**. In den **Vorräten** steht die Bestandsliste vor dem Formular **Vorrat hinzufügen**; beim Bearbeiten eines Artikels steht das Formular oben.

**Startoptionen** öffnet direkt unter dem Seitentitel den gleichnamigen Bereich mit der Auswahl der Heute-Karten; ein zweiter Tipp schließt ihn wieder. Darin legst du mit **Aufgaben anzeigen für** fest, wessen Aufgaben Heute zeigt, und mit **Beim Öffnen zeigen**, ob Alltagshub mit Heute oder dem Kalender startet. Beide Einstellungen speichern sofort und gelten für dein HA-Konto auf allen Geräten; der frühere Editor „Meine Startseite“ entfällt.

In der Karte **Einkaufsliste** auf Heute kannst du Artikel abhaken, auch wenn auf der Einkaufsseite gerade eine Home-Assistant-Liste ausgewählt ist; die Karte zeigt immer die Alltagshub-Liste. Im Kartenkopf steht dann „Alltagshub-Liste“, damit klar ist, welche Liste du abhakst.

Auf der Heute-Ansicht zeigen drei Kennzahlen offene, erledigte und überfällige Aufgaben. Der Fortschrittsbalken berücksichtigt ausschließlich die für heute vorgesehenen freigegebenen Aufgaben. Überfällige Aufgaben werden separat gezählt.

**Heute:** Bis zu drei relevante Hinweise mit konkreten Aktionen (z. B. Vorräte prüfen oder Essen planen) stehen als „Gut zu wissen“-Leiste ganz oben und verschwinden, wenn nichts ansteht. Darunter folgen Aufgaben, Termine, geplante Mahlzeiten und Einkauf. Ist unter Einstellungen → Allgemein ein externer Essenskalender (z. B. Mela) gewählt, erscheinen dessen heutige Einträge mit dem Hinweis „Externer Kalender“ ebenfalls unter **Heute auf dem Speiseplan** (nur Lesen, Aktualisierung höchstens alle zehn Minuten); der Hinweis „Heute ist noch keine Mahlzeit geplant“ entfällt dann. Schnellerfassung ist unter **Schnell erfassen** aufklappbar und weiterhin über das Plus erreichbar. Die Kalender-Vorschau mit Anzahl und nächstem Termin erscheint nur, wenn du in der Kalenderverwaltung **Termine auf meiner Startseite anzeigen** aktivierst oder direkt auf Heute die Vorschau einrichtest; sie bleibt im Kioskmodus verborgen. Termintexte werden nicht dauerhaft gespeichert. Die individuelle Dashboard-Konfiguration bleibt erhalten.

**Was heute wichtig ist:** Die Heute-Übersicht zeigt bis zu sechs lokale Hinweise aus den freigegebenen Haushaltsdaten: überfällige Aufgaben, überfällige Wartung, niedrige Vorräte, Datumsangaben innerhalb von sieben Tagen oder früher, noch nicht geplante Mahlzeiten und offene Einkaufsartikel. Mit **Öffnen** gelangst du zum passenden Bereich; die Vorratshinweise öffnen den jeweiligen Filter, der Mahlzeitenhinweis die aktuelle Woche. Es werden keine Daten geändert, keine privaten Profile abgefragt und keine KI-Anfragen ausgelöst. Die Hinweise gelten nur für aktivierte, zugängliche Module; sie sind keine Aussage zur Genießbarkeit von Lebensmitteln.

![Lokale Hinweise auf dem Smartphone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-intelligent-mobile.png)

Die visuell reduzierte Startseite bündelt Schnellaktionen vor der persönlichen Heute-Übersicht. Sekundäre Informationen sind zurückhaltender gestaltet; die untere Smartphone-Navigation zeigt den aktiven Bereich auch bei geöffnetem Mehr-Menü an.

Auf Smartphones öffnet **Mehr** eine gruppierte, scrollbare Liste mit feststehender Kopfzeile. Tippe auf ×, den abgedunkelten Hintergrund oder verwende Escape, um das Menü zu schließen. Deaktivierte Module und nicht freigegebene Bereiche bleiben ausgeblendet. Die vier Schnellzugriffe lassen sich weiterhin individuell konfigurieren.

![Neue Smartphone-Navigation](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-navigation-mobile.png)

Auf Smartphones mit aktivierter unterer Leiste ist diese die primäre Navigation; alle übrigen freigegebenen Bereiche stehen unter **Mehr**. Wird die Leiste deaktiviert oder auf größeren Bildschirmen gearbeitet, bleibt die gruppierte Navigation sichtbar. Öffne eine Gruppe und wähle den gewünschten Bereich. Nicht aktivierte oder nicht freigegebene Module werden ausgeblendet. Über die Schnellaktion (+) kannst du direkt einen Eintrag anlegen. Die globale Suche findet Einträge in unterstützten gemeinsamen Modulen, auch im Inventar (Name, Hersteller, Modell, Seriennummer), bei Reisen, Fahrzeugen, Haustieren und auf der Pinnwand, und hebt den geöffneten Treffer kurz hervor; private Bereiche werden nicht in gemeinsame Suchergebnisse projiziert.

Die Heute-Übersicht zeigt die Aufgaben der eindeutig verknüpften HA-Person oder, falls keine Person verknüpft ist, des freigegebenen Haushalts. Direkte Schnellaktionen öffnen die bestehenden Editoren ohne automatisches Speichern. Die Startseite zeigt ausgewählte Kacheln für heute und die Haushaltsorganisation. Passe die persönliche Dashboard-Konfiguration an und öffne die Detailbereiche aus der jeweiligen Kachel.

![Startseite – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-dashboard.png)

Bei Bedienung mit Tastatur bleibt der Fokus in der Hauptnavigation auch nach einer erneuten Darstellung erhalten. Schließt die Aktualisierung ein geöffnetes Menü, wechselt der Fokus zurück zum Menükopf. Pfeiltasten öffnen und navigieren das Menü, Escape schließt es.

## 3. Personen, Räume und Aufgaben

### Aufgaben planen

Öffne **Aufgaben → ⋯ → Aufgaben planen**. Auch die **Planungsregeln** findest du unter **Aufgaben → Alle Aufgaben → ⋯**. Der Eingang sammelt unzugeteilte Aufgaben. Lege neue Aufgaben mit Aufwand und Fälligkeit für die laufende Woche ab. Zum Übernehmen muss dein HA-Konto mit einer Person verknüpft sein. Markiere bis zu 40 Einträge, um sie gemeinsam zu erledigen, wieder zu öffnen oder bei entsperrter Administration zuzuteilen. Die gesamte Auswahl wird vor dem Speichern geprüft.

- **Freigabe** lässt sich in der Aufgabenbearbeitung unter **Intelligente Aufgabenverteilung** einschalten. Wähle eine verknüpfte Person oder die Administration. Auch ein anderes Administrationskonto darf entscheiden. Wer die Aufgabe eingereicht hat, darf sie nicht selbst freigeben. Erst nach der Bestätigung unter **Freigaben** zählt die Aufgabe als erledigt. Nach einer Rückgabe kann sie erneut eingereicht werden.
- **Foto als Nachweis:** Ist eine Freigabe gewählt, kannst du zusätzlich **Foto als Nachweis verlangen** einschalten. Wer die Aufgabe erledigt, macht dann ein Foto, zum Beispiel vom aufgeräumten Zimmer. Das Foto wird im Browser verkleinert, ohne Kameradaten gespeichert und nur der freigebenden Person in **Aufgaben planen → Freigaben** angezeigt. Nach Freigeben oder Zurückgeben wird es gelöscht. Es landet nicht in Sicherungen. Höchstens 20 Fotos können gleichzeitig auf eine Freigabe warten.
- **Gehört zusammen mit** verbindet zwei Aufgaben. Öffne eine Aufgabe und wähle unter **Aufgabe verknüpfen** die andere. Dann sagst du, wie sie zusammenhängen:
  - **ist vorher dran:** erst Staub wischen, dann saugen. An einem gemeinsamen Tag steht die erste Aufgabe oben, und die zweite lässt sich abhaken, sobald die erste erledigt ist. Gab es die erste Aufgabe zuletzt gar nicht oder wurde sie ausgelassen, muss niemand warten.
  - **am selben Tag:** Es wird jeden zweiten Tag gesaugt, aber nur einmal pro Woche gewischt? Dann kommt das Wischen auf einen Tag, an dem auch gesaugt wird. Die häufigere Aufgabe gibt die Tage vor. Verschiebst du das Saugen, zieht das offene Wischen mit.
  - Beides zusammen geht auch. Bei Staub wischen, Saugen und Wischen schlägt Alltagshub die übliche Reihenfolge vor, übernommen wird sie erst mit einem Tipp. Zwei Aufgaben, die aufeinander warten würden, lässt die App nicht zu.
  - Passt der gemeinsame Tag nicht, etwa wegen Urlaub oder weil die Aufgabe an diesem Wochentag nicht erlaubt ist, bleibt jede Aufgabe an ihrem eigenen Tag. Es fällt keine weg.

  ![Aufgaben, die zusammengehören](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-task-links.png)
- **Zeitfenster** definierst du über frühesten Beginn und spätestes Ende am selben Tag. Der Aufwand muss hineinpassen. Für geplante Aufgaben berücksichtigt die automatische Verteilung die belegten Zeiträume des zugeordneten Personenkalenders und andere Aufgaben mit Uhrzeit. Bei fehlenden Kalenderdaten bleibt die automatische Zuteilung für dieses Fenster offen. Unter **Zuteilung und Anhänge** siehst du die Auswahlmöglichkeiten und bereits verplante Minuten. **Abhängigkeiten** zeigt Vorwoche, laufende Woche und Vorschau.
- **Pakete** entstehen aus markierten Aufgaben. Name, Beschreibung, Zeitfenster, Aufwand, Freigaberegel und Checkliste bleiben erhalten. Jede Verwendung legt neue einmalige Aufgaben für einen Tag dieser Woche im Eingang ab.
- **Anhänge** sind für alle mit gemeinsamem Aufgabenzugriff sichtbar. Wähle JPG, PNG oder PDF bis 512 KiB. Je Aufgabe sind vier Dateien möglich, insgesamt 40. Anhänge und Pakete gehören zur vollständigen Haushaltssicherung. Nach einer Wiederherstellung müssen offene Freigaben erneut eingereicht werden.
- **Listenabgleich** lädt eine externe HA-Aufgabenliste mit stabilen Eintrags-IDs. Importiere einen offenen Titel in den gemeinsamen Eingang oder verknüpfe eine Aufgabe und wähle den ersten Übertragungsweg. Bei **Abgleichen** wird der geänderte Erledigungsstatus übernommen. Für die Rückrichtung sind Schreibrecht und Aktualisierungsfunktion nötig. Bei reinen Lesequellen kannst du den externen Stand übernehmen. Titeländerungen, Fristen und Löschungen werden nicht übertragen. Der Abgleich erfolgt auf Anforderung. Die Verknüpfung gilt für dein Konto und gehört nicht zur Sicherung.

![Aufgaben planen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-task-planning.png)

**Personen anlegen:** Unter Verwaltung → Personen bzw. den Einstellungstab für Personen wechseln. Namen, verfügbare Wochentage, Zeitbudget und Abwesenheiten pflegen. Bei Bedarf mit einer vorhandenen HA-Person verknüpfen.

**Urlaub & Abwesenheit:** Öffne **Einstellungen → Allgemein → Termine & Erinnerungen → Urlaub & Abwesenheit**. Für den gesamten Haushalt wählst du **+ Urlaub eintragen**. Unter Persönliche Abwesenheiten wählst du ein Haushaltsmitglied und **+ Abwesenheit eintragen**. Öffne **Zeitraum im Kalender wählen** und tippe den ersten und letzten Tag an (beide zählen mit). Mit den Monatspfeilen kannst du den Monat wechseln. Alternativ gibst du die Daten direkt ein. **Neuplanung simulieren** zeigt Änderungen für den gewählten Zeitraum auf Basis des gespeicherten Plans, ohne etwas zu speichern. Speichere die Einstellungen, um die Abwesenheit zu übernehmen, oder verwirf den Entwurf. Gemeinsame Urlaube pausieren wiederkehrende Aufgaben außer ausdrücklich markierten Ausnahmen; einmalige Aufgaben bleiben bestehen. Das gilt auch, wenn jede Person ihre Reise einzeln einträgt und niemand mehr da ist. Aufgaben, die für diese Tage schon geplant waren, verschwinden aus dem Kalender.

![Abwesenheitszeitraum im Kalender auswählen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-absence-range-mobile.png)

**Überfällige wiederkehrende Aufgaben:** Im vollständigen Aufgabeneditor wählst du unter **Weitere Planungsregeln** bei **Wenn nicht rechtzeitig erledigt**: **Offen halten** (Standard), **Verschieben** (gleiche Person), **Neu verteilen** (geeignete Person) oder **Überspringen** (zählt nicht als erledigt). Die automatische Neuplanung sucht verfügbare, erlaubte Tage in der aktuellen Woche, ohne eine Ausführung zu verdoppeln. Gibt es keinen passenden Termin, bleibt die Aufgabe offen. Manuell geänderte Ausführungen werden nicht automatisch verändert. Einmalige Aufgaben und Aufgaben mit Geräteauslöser nutzen keine automatische Rückstandsregel. Ist dieselbe Aufgabe wieder fällig, ersetzt sie die ältere offene Ausführung. So steht zum Beispiel „Treppe abfegen“ nie zweimal in der Liste. Die ältere bleibt im Verlauf als übersprungen stehen und lässt sich wieder aktivieren.

**Aufgabenmenüs:** **Nachholen** und **⋯** öffnen ein kleines Menü neben der Aufgabe, die Zeile bleibt dabei stehen. Ein Klick daneben schließt es. Bei überfälligen Aufgaben steht Überspringen nur noch unter **Nachholen**, nicht doppelt im **⋯**-Menü. Person, Tag, Tauschen und **Freigeben** findest du unter **⋯**.

**Räume:** Bei einer Aufgabe kannst du unter Räume (optional) mehrere Räume markieren. Die Aufgabe bleibt einmalig und ist über alle gewählten Räume auffindbar.  Einstellungen → Allgemein → Haushalt → Räume & HA-Bereiche. Räume anlegen und optional zu HA-Bereichen zuordnen. Damit lassen sich Aufgaben und Inventargegenstände strukturiert zuweisen.

**Aufgaben:** Haushalt → Aufgaben. Neue Aufgabe anlegen (auch als Haushaltsmitglied ohne HA-Adminrechte; Kinder, Gäste und Anzeigen können keine Aufgaben anlegen, Geräteverknüpfungen bleiben Admins vorbehalten), Titel, Beschreibung, Raum, Priorität und optionale Checkliste eintragen. Wird eine Aufgabe mit offenen Checklistenpunkten erledigt, fragt Alltagshub nach und hakt die Punkte mit ab; beim Zurücknehmen sind sie wieder offen. Umgekehrt gilt: Hakst du den letzten offenen Punkt ab, ist die Aufgabe erledigt. Entscheide zwischen einmaliger Aufgabe und wiederkehrender Planung; Wochentage, Dauer und Zuständigkeit nach Bedarf einstellen. Die automatische Verteilung berücksichtigt die gepflegten Verfügbarkeiten und Zeitbudgets. In Kalender und Meine Aufgaben kannst du erledigen, umplanen oder die zuständige Person ändern, sofern deine Rolle dies erlaubt. Geplante und tatsächliche Zeit lassen sich getrennt erfassen.

![Aufgaben – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tasks.png)
![Wochenplan – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-calendar.png)

**Wiederholung:** Tippe an, wie oft die Aufgabe dran ist: **Einmalig**, **Täglich**, **Wöchentlich**, **Monatlich**, **Jährlich** oder **Nach Erledigung**. Darunter erscheint nur, was dazu gehört. Ein Satz sagt dir, was herauskommt, zum Beispiel „Alle 2 Wochen · Montag“, mit den nächsten drei Terminen.

- **Wie oft:** Wähle den Abstand, zum Beispiel jede Woche, alle 2 Wochen oder jedes Quartal. Unter **Anderer Abstand …** trägst du jede Zahl von 1 bis 52 ein. Gezählt wird ab dem **Startdatum**.
- **Feste Tage:** Die Aufgabe kommt genau an den Wochentagen, die du antippst. Bei monatlichen und jährlichen Aufgaben wählst du stattdessen den Tag im Monat.
- **Flexibel:** Du sagst nur, wie oft pro Woche oder in welchem Monat. Alltagshub nimmt einen Tag, an dem es gut passt, und beachtet Verfügbarkeit und Urlaub.
- Bei **Täglich** kannst du Wochentage abwählen. Alle 2 Tage ab Montag heißt Montag, Mittwoch, Freitag, Sonntag, Dienstag. Ohne Sonntag entfällt nur dieser Termin.
- Du kannst gefahrlos ausprobieren: Wechselst du zurück, sind deine Angaben noch da. Seltene Regeln wie Mindestabstand, Zuständigkeitsart oder Homeoffice liegen unter **Weitere Planungsregeln**.
- Aufgaben aus früheren Versionen behalten ihren Rhythmus.
- In **Aufgaben planen** markierst du zuerst die Aufgaben. **Zuteilen** überträgt sie an die gewählte Person. **Als Paket sichern** speichert eine benannte Vorlage für die spätere Verwendung.

![Vorschau der Wiederholung](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-task-rhythm.png)

**Wiederholung nach Erledigung:** Unter **Wiederholung** gibt es „Nach Erledigung“. Du legst fest, nach wie vielen Tagen, Wochen oder Monaten die Aufgabe wieder fällig wird, gezählt ab dem Tag, an dem sie zuletzt erledigt wurde. Wird sie später erledigt, verschiebt sich auch die nächste Fälligkeit. **Startdatum** ist die erste Fälligkeit; geplant wird am ersten erlaubten Wochentag ab der Fälligkeit. Solange eine fällige Aufgabe offen ist, plant Alltagshub keine weitere ein. Nimmst du das Abhaken zurück, verschwindet die schon geplante Folgeaufgabe wieder. Gut geeignet für Dinge wie Filter wechseln oder Pflanzen düngen.

**Mindestabstand:** Wird eine Aufgabe mal früher und mal später erledigt, kann die nächste sehr schnell folgen. Trage unter **Weitere Planungsregeln** ein, wie viele Tage nach dem Erledigen mindestens frei bleiben sollen. Die Planung nimmt dann den nächsten erlaubten Tag. Ohne Eintrag bleibt alles wie bisher.

**Aufgaben über mehrere Tage:** Hat eine Aufgabe eine Checkliste, zählen „Nach Erledigung“ und der Mindestabstand ab dem Tag, an dem du den ersten Punkt abgehakt hast. Beispiel: Du putzt am Montag das Bad und am Freitag den Spiegel. Bei sieben Tagen ist das Bad am nächsten Montag wieder fällig, nicht erst am Freitag. Der nächste Termin liegt frühestens am Tag nach dem Abschluss. Soll der letzte Tag zählen, wähle unter **Nächsten Termin zählen ab** den **Abschluss der Aufgabe**. In der neuen Runde steht am Spiegel zum Beispiel „Zuletzt vor 3 Tagen“. Ist er noch sauber, hakst du ihn einfach ab.

**Gerät als Zuständiger:** Unter **Weitere Planungsregeln → Zuständigkeitsart** wählst du statt „Person“ auch „Gerät“, zum Beispiel einen Saugroboter, und darunter das **zuständige Gerät**. **Maschinenlaufzeit (Min.)** hält fest, wie lange das Gerät läuft. **Menschlicher Aufwand (Min.)** ist die Zeit, die trotzdem bei einer Person anfällt, etwa den Boden freiräumen. Bei 0 Minuten bekommt niemand die Aufgabe: Sie zählt bei keinem Zeitbudget, erscheint nicht als „nicht zugeteilt“, und im Plan steht der Gerätename. Mit menschlichem Aufwand verteilt Alltagshub diesen Teil wie gewohnt an eine Person. Ist das Gerät in Home Assistant nicht verfügbar, bleibt die Zuordnung erhalten und die Aufgabe zeigt einen Hinweis. Abgehakt wird die Aufgabe von Hand oder automatisch über die Geräteverknüpfung (siehe unten). Alltagshub startet das Gerät nicht selbst; dafür brauchst du eine eigene Automation in Home Assistant, siehe [Automationsrezepte](#automationsrezepte).

**Automatisch erledigt:** Erledigt ein verknüpftes Gerät eine Aufgabe, steht in der Aufgabe „Automatisch erledigt durch …“ mit dem Gerätenamen. Pro Termin passiert das nur einmal; mit dem Haken nimmst du es zurück.

**Planung & Organisation:** In der Karte eines Haushaltsmitglieds kann jede Person freiwillig eintragen, wie viele Minuten pro Woche sie mit Planen und Organisieren verbringt, etwa Termine abstimmen oder an Geburtstage denken. Die Statistik zeigt diese Zeit getrennt neben den geplanten Aufgaben. Es gibt keine Rangliste und keine Bewertung.

### Homeoffice & Urlaub

Wer zu Hause arbeitet, kann nebenbei die Wäsche anstellen oder ein Paket annehmen. Schalte unter **Einstellungen → Allgemein → Haushalt → Module** das **Homeoffice** ein. Habt ihr schon feste Homeoffice-Tage eingetragen, ist es von Anfang an da. Du findest die Seite im Menü unter **Homeoffice & Urlaub**. Bei den Mitgliedern in den Einstellungen führt **Homeoffice und Urlaub öffnen** dorthin.

- **Immer gleich:** Wähle unter **Feste Tage → Ändern** die Wochentage, zum Beispiel Dienstag und Donnerstag.
- **Jede Woche neu:** Wechseln deine Tage, tippst du sie jede Woche an. Auf Wunsch fragt dich Alltagshub sonntags nach der nächsten Woche. Dafür braucht die Person unter **Mitglieder → Erinnerungen** ein Handy.
- **Einzelne Tage ändern:** Tippe in der Wochenansicht auf einen Tag. Das gilt nur für diese Woche, und deine festen Tage bleiben. **Wie immer** holt sie zurück. Du kannst bis zu 26 Wochen vorausplanen, vergangene Tage lassen sich nicht mehr ändern.
- **Welche Aufgaben ins Homeoffice gehören:** Unter **Zuerst ins Homeoffice → Aufgaben auswählen** hakst du sie an. Dasselbe geht bei jeder Aufgabe unter **Weitere Planungsregeln**. Diese Aufgaben bekommt, wer an dem Tag zu Hause arbeitet. Die übrigen gleichen aus, damit es fair bleibt. Ist niemand zu Hause, wird verteilt wie sonst.
- **Feste Zuständigkeit:** Gehört eine Aufgabe fest zu einer Person, landet sie möglichst auf einem ihrer Tage zu Hause.
- **Wer darf was?** Jede Person ändert ihre eigenen Tage. Administratoren ändern alle Tage und wählen die Aufgaben.

Nach einer Änderung verteilt Alltagshub die offenen Aufgaben der betroffenen Woche neu. Erledigtes bleibt, wie es ist. Auf der Startseite und am Wanddisplay steht bei der Person **Homeoffice**, wenn sie heute zu Hause arbeitet.

![Homeoffice mit einer abweichenden Woche](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-homeoffice.png)

**Urlaub:** Mit **Urlaub eintragen** wählst du, wer frei hat, den ersten und den letzten Tag. Beide zählen mit. Danach sagst du, wo ihr seid:

- **Frei, zu Hause:** kein Homeoffice an diesen Tagen. Aufgaben und Essen laufen weiter wie sonst.
- **Verreist:** kein Homeoffice, keine Aufgaben und nicht beim Essen eingeplant. Serien laufen nach der Reise weiter. Mit **Reise planen** neben dem Eintrag legst du gleich die Reise mit Packliste an. Sind alle verreist, fallen die wiederkehrenden Aufgaben dieser Tage ganz weg, auch die Tonnen.

**Krank melden:** Unter **Aufgaben** steht **Krank melden** im Drei-Punkte-Menü der Seite, unter **Homeoffice & Urlaub** direkt in der Karte. Sag nur, wie lange es ungefähr dauert. Bis dahin bekommst du keine Aufgaben. Was sich verteilen lässt, übernehmen die anderen. Aufgaben, die fest zu dir gehören, stehen bei ihnen unter **Hilfe gesucht**, und wer mag, tippt auf **Übernehmen**. Essen bleibt eingeplant, Medikamente erinnern weiter und Serien laufen danach weiter. Mit **Wieder gesund** ist es vorbei. Der ganze Haushalt sieht, dass jemand krank ist. Was die Person hat, fragt Alltagshub nicht.

Jede Person trägt ihren eigenen Urlaub und ihre eigenen Krankheitstage ein, Administratoren auch die der anderen. In der Woche sind freie Tage gekennzeichnet.

![Urlaub eintragen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-homeoffice-leave.png)

### Eigene To-do-Listen

Manches ist keine Haushaltsaufgabe, zum Beispiel was bei der Arbeit ansteht. Dafür hat jede Person eigene Listen. Sie sind zuerst aus: Schalte unter **Einstellungen → Module** **Eigene To-do-Listen** ein und öffne im Menü **To-dos**.

- **Listen:** Wähle Arbeit, Privat oder einen eigenen Namen. Jede Liste hat eine Farbe. Mit **Am Wochenende ausblenden** bleibt eine Arbeitsliste samstags und sonntags aus „Heute“ und von der Startseite weg.
- **Einträge:** Tippe ein, was zu tun ist, Enter, fertig. Wenn du magst, ergänzt du Tag, Uhrzeit, Wiederholung, Notiz und eine Erinnerung aufs Handy. Was zählt, markierst du als wichtig.
- **Heute** sammelt aus allen Listen, was fällig, überfällig oder wichtig ist. **Auf morgen verschieben** steht im Drei-Punkte-Menü jedes Eintrags.
- **Wer sieht das:** Nur du, auch wenn jemand anderes Alltagshub verwaltet. Einzelne Listen kannst du mit bestimmten Personen teilen. Sie können dann eintragen und abhaken.
- Diese Listen bringen keine Punkte und zählen nicht in der Haushaltsstatistik. Für die Startseite gibt es das Widget **To-dos**, für eine Liste oder für heute.

![To-dos mit Heute aus allen Listen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-todos.png)

## 4. Kalender und Abholtermine

**Monat auf dem Smartphone.** Tippe auf das Raster und wähle anschließend einen Tag. Die Umrandung markiert heute, die gefüllte Fläche deine Auswahl. Punkte zeigen passende Einträge an. Unter dem Raster stehen die Termine und bereits gespeicherte Aufgaben des Tages. Aufgaben aus dem Kalenderdienst werden hier nicht erzeugt. Die gespeicherten Wochen reichen bis zu zwölf Wochen zurück und voraus. Über das Personensymbol öffnest du die Familienplanung.

![Monat und Tagesauswahl](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-month-phone.png)

**Gemeinsame Tagesagenda:** Termine stehen direkt in den jeweiligen Tageskarten, zusammen mit Mahlzeiten aus dem lokalen Essensplan und den vorhandenen Haushaltsaufgaben. Ganztägige und mehrtägige Termine werden für die zutreffenden Tage angezeigt; Uhrzeiten werden in der HA-Zeitzone formatiert und stehen links neben dem Titel. Bei mehreren Kalendern steht der Kalendername unter dem Titel. Nicht zeitgebundene Aufgaben und Mahlzeiten werden als eigene Gruppen angezeigt, ohne Uhrzeiten zu erfinden. Die Tagesauswahl filtert auch externe Termine. Abholkonfiguration ist eingeklappt; automatisch angelegte Abholaufgaben bleiben normale Aufgaben. Ein Punkt unter dem Datum zeigt Aufgaben (Akzentfarbe) und Termine (blau). Hinweise erscheinen nur bei Problemen, etwa offline oder bei einem fehlgeschlagenen Abruf. Bei aktivierter Startseiten-Vorschau und Automatik wird zusätzlich die aktuelle Woche auf der Startseite lesend aktualisiert.

![Gemeinsame Tagesagenda auf dem Smartphone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-calendar-agenda-mobile.png)

**Alltag → Kalender** zeigt oben die Woche als Datumsleiste mit Pfeilen und **Heute**, darunter Ferien und Feiertage der Woche (oder die nächsten), dann die Tage mit Terminen, Mahlzeiten und Aufgaben und am Ende die Wochenbilanz. Ein Tipp auf ein Datum zeigt nur diesen Tag, **Ganze Woche** wieder alle.

- **Filter** steht rechts neben **Liste**. Dort wählst du Person, Raum, Fokus, Eintragsart, Aufgabenstatus, Sichtbarkeit, Quelle und Suchtext. **Anwenden** übernimmt die Auswahl, **Verwerfen** schließt den Entwurf. **Zurücksetzen** entfernt alle aktiven Filter direkt. Die Zahl am Filter zeigt die aktiven Kriterien. Ist die Sichtbarkeit eines Termins unbekannt, erscheint er nur bei **Alle**. Der Personenfilter nutzt die Zuordnung der Kalender. Die Suche prüft Termintitel.
- **Woche**, **Monat**, **Liste** und **Filter** stehen nebeneinander. Die Listen nutzen die geladenen Termine der gewählten Woche. Die Monatsansicht lädt Termine für den ganzen Zeitraum. Unter **Filter → Weitere Ansichten** findest du **Nach Quelle**, **Personen**, **Freie Zeit**, **Fahrdienste** und **Aufgaben planen**. Die Suche nach freier Zeit berücksichtigt auch ausgeblendete Termine. Über das Drei-Punkte-Menü neben dem Titel aktualisierst du die Ansicht, importierst einen Termin (im Monat und in den Familienansichten) oder öffnest **Kalender verwalten**. Überfällige Aufgaben zeigen **Nachholen** mit Verschieben, Neu verteilen und Überspringen.

**Kalenderplanung:** Die Ansicht **Monat** zeigt verbundene HA-Termine in vollständigen Kalenderwochen. Auf kleinen Displays erscheinen die Tage untereinander. Tippe auf einen Tag, um alle Termine zu sehen, oder auf **+**, um einen Entwurf anzulegen. In **Personen** bekommt jedes Haushaltsmitglied eine eigene Spalte. Ordne im Abschnitt **Kalender Personen zuordnen** einer Person einen oder mehrere Kalender zu und speichere die Auswahl. Die Zuordnung gilt für dein HA-Konto. Die Wochenansicht zeigt weiterhin auch Aufgaben und Mahlzeiten; private Familieneinträge werden nicht automatisch in andere Kalender kopiert.

- **Termin anlegen:** Tippe oben auf **+ Termin**, in jeder Ansicht. Titel eintragen und speichern reicht, alles andere ist schon vorbelegt. Kalender, Ort, Notizen und Wiederholung kannst du ergänzen. Verschiebst du den Beginn, wandert das Ende mit. Bei ganztägigen Terminen zählt der **letzte Tag** mit. Auch im Schnellmenü der Startseite gibt es **Termin**.
- **Termin öffnen und ändern:** Tippe auf einen Termin. **Speichern** schreibt die Änderung direkt in den verbundenen Kalender, sie steht danach auch in der Kalender-App auf deinem Handy. Beim Ziehen auf einen anderen Tag öffnet sich ein Entwurf mit den neuen Daten. **Verwerfen** lässt alles, wie es war. Ändern und löschen geht bei allen Kalendern, für die Home Assistant das anbietet, zum Beispiel Google und der lokale Kalender. Nimmt ein Kalender nur neue Termine an oder lässt er sich nur lesen, steht das am Termin.
- **Apple Kalender (iCloud) verbinden:** Alltagshub nutzt die Kalender aus Home Assistant. Öffne account.apple.com, lege unter **App-spezifische Passwörter** eines an und füge in Home Assistant die Integration **CalDAV** hinzu: Adresse `https://caldav.icloud.com`, Benutzername ist die E-Mail deines Apple Accounts, Passwort das eben angelegte. Wähle die Kalender danach in Alltagshub aus. Neue Termine erscheinen dann auch auf iPhone, iPad und Mac. Google und ein lokaler Kalender ohne Cloud gehen genauso. Die Schritte stehen auch in den Kalendereinstellungen unter **Apple, Google oder einen anderen Kalender verbinden**.
- **Was bei Apple und anderen CalDAV-Kalendern in der App des Kalenders bleibt:** Neue Termine trägst du in Alltagshub ein. Ändern und löschen kannst du sie in der Kalender-App, denn die CalDAV-Integration von Home Assistant bietet das noch nicht an. Sobald sie es kann, erscheinen die Knöpfe in Alltagshub von selbst.
- **Mehrere Tage:** Ein Urlaub oder eine Klassenfahrt steht im Monat als ein durchgehender Balken. Ziehst du am Ende des Balkens, öffnet sich der Termin mit dem neuen letzten Tag. Erst **Speichern** übernimmt ihn. Ohne Ziehen geht es über das Feld **Letzter Tag**.
- **Termin ausblenden:** Öffne den Termin und klappe **Sichtbarkeit** auf. Wähle, wer ihn nicht sehen soll: einzelne Personen, alle außer dir oder nur das Wanddisplay. Mehr dazu steht unter [Termine ausblenden](#termine-ausblenden).
- **Serien:** Lege eine tägliche, wöchentliche, monatliche oder jährliche Wiederholung an. Eine vorhandene Serie lässt sich für einen einzelnen Termin oder diesen und zukünftige Termine verändern, soweit der Anbieter die Funktion unterstützt. Zum Löschen der ganzen Serie ist eine ausdrückliche Bestätigung nötig. Änderungen an einem veralteten Termin werden abgelehnt; aktualisiere danach die Ansicht.
- **Freie Zeit:** Wähle Personen und Dauer. Der Planer sucht am gewählten Tag zwischen 8 und 20 Uhr in 30-Minuten-Schritten, unter Beachtung zugeordneter Kalender und Abwesenheiten. Wenn Kalender fehlen, unvollständig sind oder eine Person abwesend ist, wird keine bestätigte gemeinsame freie Zeit angegeben. Ein Zeitfenster öffnet einen Termin-Entwurf.
- **Fahrdienste:** In der Tagesübersicht siehst du geplante Fahrten. Wähle beim neuen Termin **Abholen** oder **Bringen**, Kind, verantwortliche Person und Ort. Termin und Notizen enthalten die Zuordnung; wenn möglich wird ein beschreibbarer Kalender der fahrenden Person vorausgewählt. Es entsteht kein eigener Fahrdienst-Datensatz und es werden keine Einladungen verschickt.
- **Importieren:** Füge E-Mail- oder Einladungstext ein oder wähle eine ICS-, EML-, Text-, PDF-, JPG- oder PNG-Datei (bis 1,5 MiB). Die Extraktion erfolgt lokal und erzeugt nur überprüfbare Entwürfe. Keine Datei wird gespeichert. Bilder liest dein Gerät selbst, sie dürfen auch größer sein; gescannte PDFs müssen als Bild oder Text importiert werden. Unklare Zeiten, Serienausnahmen und komplexe Einladungen erfordern manuelle Prüfung. Wähle einen Zielkalender und speichere erst danach.

### Termine ausblenden

Ein Geschenk abholen oder ein Arzttermin: Nicht jeder muss alles sehen.

![Sichtbarkeit eines Termins](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-calendar-visibility.png)

- Verbirgst du einen Termin vor einer Person, fehlt er auch am Wanddisplay. Dort kann jeder mitlesen.
- Ganze Kalender blendest du unter **Einstellungen → Integrationen → Kalender aus Home Assistant → Ausgeblendete Termine und Kalender** aus. Dort steht auch alles, was du verbirgst, und du zeigst es mit einem Tipp wieder.
- Andere erfahren nichts davon. Admins sehen nur, wie viele Einträge ein Konto verbirgt, nicht welche. Sie können alle Einträge eines Kontos aufheben, etwa wenn jemand auszieht.
- Home Assistant prüft das auf dem Server. Der Termin wird an das andere Konto gar nicht erst geschickt.

**Das solltest du wissen:** Es gilt nur in Alltagshub. Im Kalender von Home Assistant und in Apps wie Google oder Apple bleibt der Termin sichtbar. Konten ohne zugeordnete Person sehen verborgene Termine nie. Bei Serien gilt es für alle Wiederholungen. Die Suche nach freier Zeit kennt verborgene Termine nicht und zeigt die Zeit anderen als frei. Hat ein Kalender keine festen Kennungen, erkennt Alltagshub den Termin am Titel. Die Auswahl ist nicht in der Alltagshub-Sicherung enthalten.

![Monatsansicht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-calendar-planner-month.png)

![Personenansicht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-calendar-planner-people.png)

- Unter **Einstellungen → Integrationen → Kalender aus Home Assistant** bis zu 20 vorhandene HA-Kalender auswählen und je Kalender die Art festlegen (Termine, Feiertage, Ferien, Geburtstage, Abwesenheiten). Dort lässt sich auch **Auf der Startseite zeigen** aktivieren. Direkt in der Kalenderansicht stehen **Aktualisieren** und die regionalen Ferien und Feiertage. Ausgewählte Kalender werden automatisch aktualisiert; es gibt keinen zusätzlichen Automatik-Schalter. Beim Öffnen der Woche werden fehlende bzw. veraltete Termine geladen; bei geöffneter Ansicht werden sie nach fünf Minuten beim nächsten Aktualisierungszyklus neu abgefragt. **Jetzt aktualisieren** lädt sofort. Bereits geladene Termine bleiben bei normalen Ansichtswechseln und während der Aktualisierung sichtbar; bei Fehlern werden sie als veraltet gekennzeichnet, bei Berechtigungsverlust entfernt. Beim Verlassen des sichtbaren Browserfensters wird der Cache aus Datenschutzgründen geleert und beim Wiederöffnen automatisch neu geladen. Kalender-Auswahl, Kalenderart und Startseiten-Vorschau gelten für dein HA-Konto auf allen Geräten; die Termintexte werden nicht gespeichert. Die Ansicht ist lesend und benötigt HA-Leserechte. Nicht verfügbare Kalender bleiben ausgewählt; zunächst werden bis zu 30 Termine gezeigt.
- Unter **Einstellungen → Allgemein → Termine & Erinnerungen → Kalender → Müllabfuhr & Abholtermine** kann ein Administrator einen vorhandenen Abholkalender hinterlegen. Vorschau für 14 Tage prüfen, Vorlauf von 0–2 Tagen und Dauer von 1–60 Minuten festlegen und die automatische Aufgabenerstellung ausdrücklich aktivieren. Termintitel werden gemeinsame Aufgabennamen. Doppelte Aufgaben werden vermieden. Alltagshub löscht erledigte Abholaufgaben automatisch, wenn ihr Termin mehr als 30 Tage zurückliegt, damit die Grenze von 500 Aufgaben nicht volläuft. Erledigte Termine bleiben im Wochenverlauf und in den Statistiken; andere Aufgaben werden nie automatisch gelöscht. Die allgemeine Grenze liegt bei 500 Aufgaben (vorher 100); wird sie erreicht, zeigt die Vorschau die ausgelassenen Termine an. Antwortet der Kalender nicht, nennt die Prüfung den Grund (keine Antwort, nicht erreichbar, unlesbare Antwort) und den letzten erfolgreichen Abruf. Alltagshub versucht es alle 30 Minuten erneut, ohne doppelte Aufgaben anzulegen. Abholtermine in der Aufgabenbeschreibung stehen als 12.06.2027 statt 2027-06-12. Alltagshub entfernt ein Datum am Ende des Termintitels, etwa „Biotonne am 17.12.2026“ wird zu „Müll bereitstellen: Biotonne“, weil die Aufgabe den Termin ohnehin zeigt. Vergangene Abholaufgaben verschwinden aus **Alle Aufgaben**, sobald sie erledigt sind; im Kalender und in den Statistiken bleiben sie erhalten.

![Kalender mit fiktiven nativen Terminen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-calendar-live.png)

## Einkaufen, Kochen und Kosten teilen

### Einkaufszettel und Kassenbon

Öffne **Einkauf → Bon, Scanner und Preise**. Wähle die lokale Liste. Die Summe gilt für offene Positionen mit passendem Namen und vergleichbarer Einheit. Fehlende Preise zeigt Alltagshub separat. Der Vergleich nutzt die mit dem Markt verknüpfte Liste und zuletzt bestätigte Bonpreise. Bei gemeinsamen Listen können Märkte denselben Katalogpreis zeigen. Katalogpreise gelten je ganzer Packung, Bonpreise anteilig nach gekaufter Menge.

Unter **Kassenbon übernehmen** wählst du ein Foto aus oder gibst den Text ein. Fotografiere den ganzen Bon von oben, am besten auf dunklem Untergrund. Alltagshub sucht den Bon im Bild, zieht ihn gerade und gleicht Schatten aus. Er darf also schief liegen oder etwas weiter weg sein. Dein Gerät liest ihn sofort, das Bild wird nicht übertragen oder gespeichert. Auch Mengenzeilen wie „2 Stk x 1,19“ und Pfand werden erkannt. Stornierte Artikel fallen zusammen mit ihrem Storno weg, und mehrfach gescannte Artikel werden zu einer Zeile. Druckt ein Markt Artikelnummern, merkt sich Alltagshub diese: Du korrigierst einen Namen einmal, beim nächsten Mal steht er schon da. Jeder Artikel ist eine kurze Zeile mit Menge und Preis. Den Preis änderst du direkt in der Zeile. Tippe auf den Artikel, um Name, Menge, Artikelnummer und Produkt zu ändern. Prüfe jede Zeile, besonders gewogene Ware, Pfand und Rabatte. Ergänze fehlende Artikel. Gib den gesamten Positionspreis ein. Passen Artikel und Bonbetrag nicht zusammen, steht dort zum Beispiel **Bon 6,00 € · Artikel 24,00 € · 18,00 € zu viel**. Gespeichert wird erst, wenn die Summe stimmt. Prüfe zuerst die Preise, denn meist ist einer falsch gelesen. Passt die Summe mit einer einzigen anderen Ziffer, steht an diesem Artikel **Bitte prüfen, vielleicht 2,49 €**. Das geht auch, wenn bei zwei oder drei Preisen je eine Ziffer falsch ist. Geändert wird nichts von selbst, du tippst bei jedem Artikel auf **Übernehmen**. **Preise korrigieren** springt zum ersten fraglichen Preis. **Nur Gesamtbetrag** zählt den Einkauf für euer Budget und legt keinen Artikel an, also ändern sich weder Vorräte noch Preisstatistik. Weicht sehr viel ab, steht **Nur Gesamtbetrag** vorn. Nur wenn alle Preise stimmen, tippst du auf **Rest als Korrektur übernehmen**. Rabatte und Pfandrückgabe, die auf dem Bon stehen, sind schon eingerechnet. Fehlt das Datum auf dem Bon, bittet dich ein Hinweis, es zu prüfen. Erst **Einkauf bestätigen** bucht den Einkauf in das gemeinsame Einkaufsbudget. Haushaltsteilnehmer sehen die Positionen. Mit **Auch als Vorräte einbuchen** legst du Chargen an. Wähle für eine zusätzliche Buchung vor der Bestätigung **Optional ins Haushaltsbuch übertragen** und ein zugängliches Buch. Bei einem Banktreffer oder einer fehlgeschlagenen Übertragung bleibt der Einkauf gespeichert. Prüfe die Zuordnung unter Finanzen.

**Barcode scannen:** Tippe über der Liste auf **Scannen → Barcode scannen** und halte den Strichcode vor die Kamera. Alltagshub erkennt ihn von selbst und trägt Name, Menge und Kategorie ein. Du änderst höchstens noch die Zahl der Packungen und tippst auf **Auf die Liste**. Danach geht es sofort mit dem nächsten Produkt weiter, bis du auf **Fertig** tippst. So geht es auch bei den [Vorräten](#vorräte-scannen).

![Der Strichcode vor der Kamera](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-scan-camera.png)

**Mehrere Produkte scannen** unter **Preise & mehr** erkennt gespeicherte Barcodes per Kamera, Tastatur oder externem Scanner. Führe für ein weiteres Stück den Barcode kurz aus dem Bild. Prüfe die Anzahl und übernimm bis zu 80 unterschiedliche Produkte in die Liste oder als Vorrat. Dafür müssen die Packungsgrößen lesbar sein.

![Bonpositionen vor der Bestätigung](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-receipt-review-mobile.png)

![Hinweis auf eine Differenz zum Bonbetrag](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-receipt-difference-mobile.png)

### Zählen und Umbuchen

Unter **Vorräte → Inventur und Bewegungen** zählen Lagerart und genauer Lagerort zusammen. Trage jede Charge ein, bei fehlendem Bestand eine Null. Lege neue Artikel vorher im Vorratsbereich an. Beim Umbuchen kannst du eine Teilmenge verschieben. Das MHD bleibt erhalten. Die letzten 1.000 Bewegungen sind einzeln sichtbar, ältere Verbräuche und Abfälle als Monatssummen. Nach dem Start und täglich um 00:05 Uhr Ortszeit prüft Alltagshub bei aktiviertem Nachkauf, ob der Bestand ohne Chargen mit überschrittenem MHD unter die Mindestmenge fällt. Ein MHD ist kein Urteil über die Sicherheit. Prüfe Lebensmittel selbst und erfasse Entsorgung ausdrücklich.

![Inventur nach Lagerort](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-stock-count-mobile.png)

### Gemeinsam planen

Öffne **Essensplan → Wochenmenü und Abstimmung**. Speichere eine Woche als Vorlage und übernimm sie in die ausgewählte Woche. Die Quelle einer Restemahlzeit muss zur Vorlage gehören. Mit **Wochenplan drucken** öffnest du die Druckansicht. Jedes reguläre Haushaltskonto hat eine Stimme je Woche. Eine erneute Wahl desselben Gerichts zieht sie zurück. Die Wochenvorschläge berücksichtigen Stimmen. Für **Was passt heute?** wählst du einen freien Platz, Portionen, Zeit und maximales Zukaufsbudget. Prüfe zuerst freie Restportionen. Bei Rezepten zählen eindeutige Mengen, bekannte Kochzeiten, verfügbare Vorräte und ganze Katalogpackungen für Fehlmengen. Prüfe die tatsächlichen Preise und die Verwendbarkeit von Resten vor dem Kochen.

**Packungen und Reste** zeigt den Bedarf für mehrere Gerichte mit passender Zutat und Einheit sowie den rechnerischen Packungsrest. Prüfe vorab, ob die Vorräte am jeweiligen Kochtag verfügbar sind.

![Eine Packung auf mehrere Mahlzeiten verteilen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-menu-packs-mobile.png)

Unter **Rezepte → Mehrfachimport und Ausgabe** gibst du bis zu zehn öffentliche HTTPS-Adressen zeilenweise ein. Home Assistant ruft sie nach deiner Bestätigung nacheinander mit zehn Sekunden Abstand ab. Prüfe die erkannten Schema.org-Rezepte und speichere die Auswahl. Du kannst einzelne Rezepte drucken oder als JSON-LD ohne Bilder herunterladen.

![Rezeptausgabe und Mehrfachimport](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipe-tools-mobile.png)

### Geräte und Haushaltsbuch

Über **Inventar → Gerätekosten und Dokumente** wählst du ein Gerät und erfasst den Kaufpreis. Lade PDF, JPG oder PNG mit bis zu 512 KiB hoch, höchstens zehn je Gerät und 40 insgesamt. Diese Unterlagen sind für reguläre Haushaltsmitglieder sichtbar und Teil der vollständigen Sicherung. Beim Löschen des Geräts entfallen auch zugehörige Unterlagen und Kosten. Unter **Wartung und Ersatzteile** wählst du die offene Wartung und bei Bedarf ein hinterlegtes Ersatzteil für die Einkaufsliste. Beim Abschluss erfasse die Gesamtkosten inklusive Teilen und den Dienstleister. Die Gerätesumme enthält Kaufpreis und hier verbuchte Wartungen.

![Kaufpreis und Wartungskosten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-device-costs-mobile.png)

Unter **Finanzen → Jahresvergleich, Projekte und Belege** wählst du Buch und Jahr. Der Vergleich trennt gebuchte und geplante Beträge. Projektbudgets gelten über alle Jahre für die Mitglieder des Buchs. Wähle eine Ausgabe im jeweiligen Jahr und ordne sie einem Projekt zu. **Einkäufe abgleichen** sucht gebuchte Bank- und Dateiimporte mit gleichem Betrag und maximal drei Tagen Abstand. Prüfe Datum und Text. Eine Bestätigung verknüpft den Umsatz und ersetzt eine bestehende zusätzliche Einkaufsbuchung im selben Buch. Bei aufgeteilten Buchungen ist zuerst die Aufteilung zu klären. Beim Lösen der Verknüpfung bleibt die Buchung erhalten.

![Jahresvergleich im Haushaltsbuch](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-ledger-review-mobile.png)

## 5. Einkauf und Vorräte

In der Vorratsansicht führt **Zur Einkaufsliste** direkt zur lokalen Liste. Der Wechsel ist nur ohne offenen Editor verfügbar; der Bestand wird nicht automatisch angepasst.

**Einkaufsmodus:** In der lokalen Einkaufsliste auf **Einkaufsmodus** tippen oder auf der Startseite im Widget der Einkaufsliste auf **Einkauf starten**. Dann siehst du nur noch, was zum Einkaufen gehört: die offenen Artikel in großen Zeilen und oben, wie viele schon im Wagen sind. Abgehakte Artikel wandern nach **Im Einkaufswagen** und lassen sich dort zurückholen. Fällt dir noch etwas ein, öffnet **Artikel ergänzen** das Eingabefeld. Budget, Listen, Bon und Vorräte warten, bis du fertig bist. Ist alles abgehakt, steht dort **Alles im Wagen**, und **Einkauf beenden** bringt dich zur vollständigen Ansicht zurück. Beim Wechsel der Liste, des Kontos oder des Bereichs endet der Modus. Er ändert keine Haushaltsdaten und speichert keine Eingabe automatisch.

![Einkaufsmodus auf dem Smartphone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping-focus-mobile.png)

### Einkaufsliste

**Nur für eine Person:** In einer WG, als Paar oder mit eingeschalteter Kasse wählst du beim Artikel unter **Für wen?**, ob er nur für jemanden ist. Mehr dazu unter [Zusammen wohnen](#zusammen-wohnen-wg-und-paar).

**Suche löschen:** Löschst du den Artikelnamen nach einer Produktsuche, verschwinden auch Kategorie und Menge, die die Suche eingetragen hat. Du kannst die Liste dann sofort verlassen. Hast du die Menge selbst geändert, bleibt der Entwurf geschützt.

Offene Artikel stehen in einer zusammenhängenden Liste nach Kategorien. Mengen und Notizen sind direkt sichtbar; Bearbeiten und Löschen bleiben über die Symbolaktionen erreichbar. Erledigte Artikel stehen separat unter der offenen Liste.

**Schnell hinzufügen:** Enter im Artikelfeld legt den Artikel direkt an. Die Menge bleibt leer, bis du sie selbst setzt; der Stepper zeigt den Startwert nur als Platzhalter. Tippst du einen Namen aus dem Katalog vollständig, übernimmt Alltagshub dessen Kategorie. Im Einkaufsmodus ist „Erledigte entfernen“ ausgeblendet, damit ein Tipp nach dem Abhaken nicht versehentlich die Liste leert.

**Auf dem Smartphone:** Bon, Barcode und Preise stehen in einer Zeile über der Liste, damit deine Artikel ohne langes Scrollen kommen. Zum Abhaken reicht ein Tipp auf den ganzen Anfang der Zeile. Auf sehr schmalen Geräten änderst du den Supermarkt über **Bearbeiten** statt durch Ziehen.

**Artikelsuche:** Tippe mindestens zwei Zeichen in das Artikelfeld der internen Einkaufsliste. Der lokale Katalog enthält 5.000 deutsch/englische Lebensmittel- und Einkaufsbezeichnungen in zehn Kategorien: 819 eigene Einträge und 4.181 aus den [Open-Food-Facts-Taxonomien](https://github.com/openfoodfacts/openfoodfacts-server/tree/main/taxonomies/food) abgeleitete Einträge ([ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), Quellenhinweise im separaten Datenmodul). Es handelt sich nicht um 5.000 verifizierte Markenprodukte. Kategorien und Einheiten sind regelbasierte Vorschläge, keine verbindlichen Packungsgrößen. Wähle einen Artikel, um Name, Kategorie und eine typische Menge zu übernehmen. Der farblich zum Theme passende Mengen-Stepper erscheint direkt unter dem Artikelfeld; im Dropdown kannst du die Einheit ändern. Gramm/Kilogramm und Milliliter/Liter werden beim Wechsel umgerechnet. In den optionalen Feldern bleibt die exakte Freitexteingabe möglich. Eigene gespeicherte Produkte und noch vorhandene abgehakte Artikel der gewählten Liste werden bei gleich guten Treffern bevorzugt; gespeicherte Mengen werden übernommen, manuelle Eingaben nicht überschrieben. Erst „Hinzufügen“ speichert. Die Suche sendet keine Daten an externe Dienste; die separate Barcodeabfrage bleibt freiwillig.

1. Einkauf → Einkaufsliste öffnen. Unter **Liste: …** die gewünschte HA- oder Alltagshub-Liste und das Einkaufsziel auswählen. Die Auswahl ist standardmäßig eingeklappt; die Kennzahlen stehen hinter der Liste. Die Schnelleingabe benötigt nur einen Artikelnamen; die offenen Artikel folgen direkt darunter.
2. Bei Bedarf **Menge, Kategorie & Notiz** aufklappen. Menge, Kategorie und gewünschte Liste erfassen. Listen können z. B. Supermarkt und Drogerie repräsentieren.
3. Artikel beim Einkauf abhaken. Produktstammsätze und Favoriten beschleunigen wiederkehrende Einkäufe.
4. Eigene Kategorien sowie die Reihenfolge der Standardkategorien je Liste verwalten. Beim Löschen einer Liste wechseln bestehende Artikel in die Standardliste.

Unter **Mehrere Artikel hinzufügen** kann man bis zu 50 Artikel zeilenweise erfassen (optional `Milch | 2 Liter`). Die Liste wird vor dem gemeinsamen Speichern angezeigt. Nur für die interne Einkaufsliste mit entsprechender Berechtigung, nicht für externe HA-Listen.

Barcode manuell eingeben oder über unterstützte Browser aus einem Foto lokal erkennen. Optional Open Food Facts ausdrücklich abfragen: Nur der Barcode wird übertragen (IP technisch sichtbar); Ergebnisse prüfen, bevor sie gespeichert werden. Datenquelle: Open Food Facts (ODbL). Keine automatische externe Synchronisation.

**Preisverlauf:** Unter **Produkte & Favoriten** ein Produkt bearbeiten und den optionalen EUR-Preis speichern. **Preisverlauf** zeigt die letzten 20 Einträge mit Datum, Packungsmenge und damaliger bevorzugter Liste. Bis zu 40 Einträge bleiben lokal erhalten und sind in Einkaufssicherungen enthalten. Bestätigte Bonpositionen ergänzen den Verlauf mit Markt und Positionssumme. Wird der aktuelle Preis geleert, bleibt der Verlauf erhalten. Beim Löschen des Produkts entfällt auch der Verlauf. Bei älteren Produkten entsteht der erste datierte Eintrag beim Speichern eines Preises.

![Einkaufsliste – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping.png)

![Einkaufsliste auf dem Smartphone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping-mobile.png)
### Kompakte Einkaufsliste

Viele Artikel, und du willst sie auf einen Blick sehen? Die kompakte Ansicht zeigt je Artikel eine kleine Zeile, sortiert nach Supermarkt, und öffnet Fenster statt langer Abschnitte. Du wählst sie für dein eigenes Gerät: Tippe auf der Einkaufsseite auf **⋯** und dann auf **Kompakte Ansicht**, oder schalte unter **Einstellungen → Einkauf** die **Kompakte Einkaufsliste** ein. **Klassische Ansicht** unten auf der Seite oder im selben Menü bringt dich zurück. Für die anderen im Haushalt ändert sich nichts, und beide Ansichten zeigen dieselbe Liste.

- **Oben auf der Seite:** Die Liste wählst du als Auswahlfeld neben Bon, Barcode und **Preise & mehr**. Nutzt du auch Listen aus Home Assistant, steht dort ein zweites Feld für die Quelle. Diese Listen zeigen die Werkzeuge und einen Textfilter, alles andere bleibt bei Home Assistant.
- **Artikel hinzufügen:** Beim Tippen erscheinen Vorschläge. **Menge**, **Kategorie**, **Supermarkt** und **Mehr** öffnen kleine Menüs und zeigen, was du gewählt hast.
- **Mehrere:** Schreibe oder füge einen Artikel je Zeile ein, zum Beispiel „Milch 2 l“ oder „Eier 10“. Alltagshub liest die Menge und übernimmt Kategorie und Supermarkt aus deinen Produkten. Was schon auf der Liste steht, wird ausgelassen.
- **Filter:** Tippe ein paar Buchstaben oder wähle Kategorien und Läden. **Filter zurücksetzen** zeigt wieder alles.
- **Bearbeiten:** Tippe in einer Zeile auf **⋯** und dann auf **Bearbeiten**. Das öffnet ein Fenster mit Name, Bild, Notiz, Menge, Kategorie, Supermarkt, Preis, Barcode und Favorit. Für Produkte öffnet sich dasselbe Fenster.
- **Produkte & Favoriten** und **Zahlen zu dieser Liste** öffnen sich als Fenster.

![Kompakte Einkaufsliste](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-compact-shopping-desktop.png)

![Fenster zum Bearbeiten eines Artikels](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-compact-shopping-edit-desktop.png)

**Bilder:** Ein Bild fügst du im Fenster **Bearbeiten** hinzu. Ein kleines Symbol in der Zeile zeigt, dass es eins gibt, ein Tipp öffnet es. Das Bild gehört zum Produkt und ist beim nächsten Mal wieder da. Bilder werden verkleinert und bleiben in deinem Home Assistant.

**Wie oft braucht ihr das?** Im Fenster **Bearbeiten** wählst du, was nach dem Einkauf passiert. Das gilt in beiden Ansichten.

- **Einmalig:** Nach dem Einkauf verschwindet der Artikel mit den erledigten.
- **Immer im Haus:** Sobald ihr Erledigte entfernt, steht der Artikel wieder offen auf der Liste.
- **Regelmäßig:** Wähle jede Woche, alle 2 Wochen, jeden Monat oder eine eigene Zahl an Tagen. Nach dem Einkauf wartet der Artikel unter **Kommt wieder auf die Liste** und kehrt von selbst auf die Liste zurück. **Jetzt auf die Liste** holt ihn früher zurück.

![Mehrere Artikel auf einmal am Handy](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-compact-shopping-many-mobile.png)

**Was der Einkauf kostet**

Unter der internen Einkaufsliste steht, was die offenen Artikel ungefähr kosten, und im Einkaufsmodus, was schon im Wagen liegt. Die Preise stammen aus euren eigenen Kassenbons und aus **Produkte & Favoriten**, nicht aus dem Internet. Artikel ohne bekannten Preis werden gezählt und nicht geschätzt.

![Einkaufsliste mit dem ungefähren Preis](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping-value.png)

**Wo ist es günstiger?** vergleicht eure Läden. Alltagshub sagt, ob ein Laden reicht oder ob sich zwei lohnen, und zeigt, was wo gekauft wird. Dafür müssen Bons einem Geschäft zugeordnet sein.

![Vergleich zwischen zwei Läden](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping-compare.png)

Geschäfte & Listen verwalten sowie Produkte & Favoriten findest du unterhalb der Einkaufsliste als aufklappbare Bereiche.

**Ohne Verbindung einkaufen**

Haken auf der Einkaufsliste sitzen sofort, auch bei schlechtem Empfang. Alltagshub sendet sie im Hintergrund und in der richtigen Reihenfolge. Nur wenn das länger dauert, siehst du oben, wie viele Änderungen noch warten. Bei einer Home-Assistant-Liste springt der Haken zurück, wenn die Änderung nicht ankommt.

Auf der geöffneten lokalen Einkaufsliste kannst du offline Artikel hinzufügen, abhaken und wieder öffnen. Bis zu 100 Änderungen einschließlich ungeklärter Konflikte bleiben im Browser gespeichert. Du kannst den Tab schließen. Öffne Alltagshub später unter derselben HA-Adresse im selben Browser mit demselben Konto und derselben Freigabe. Sobald die Verbindung und der Zugriff wieder da sind, sendet Alltagshub die Änderungen. Ein offline neu hinzugefügter und sofort abgehakter Artikel entfällt.

Die Warteschlange enthält Artikeldaten einschließlich Notizen im lokalen Browserspeicher, keine Passwörter oder Sitzungsschlüssel. Verwende ein eigenes Browserprofil. Das Löschen der Websitedaten oder Schließen eines privaten Browserfensters kann offene Änderungen entfernen. Bei gesperrtem oder vollem Speicher erscheint eine Fehlermeldung. Prüfe abgelehnte Einträge, erfasse sie bei Bedarf erneut und schließe die Hinweise. Externe HA-Listen und andere Aktionen benötigen eine Verbindung.

**Einkaufsbudget:** Liegt etwas im Wagen, steht unten auf der Einkaufsseite **Nach dem Einkauf**. Vorher findest du alles davon im Menü **⋯** der Seite. Dort trägst du den Betrag ein, auf Wunsch auch Rückerstattungen. Alltagshub zeigt die Summe des Monats und, wenn du ein Monatsbudget festlegst, wie viel noch übrig ist. Das Monatsbudget änderst du im selben Block unter **Monatsbudget ändern**. Die Preisschätzung wird getrennt von bestätigten Ausgaben angezeigt. Kinder, Gäste und Anzeigen sehen das Budget nicht.

**Einkaufsstatistik:** Direkt unter dem Einkaufsbudget siehst du, wo ihr was gekauft habt und wie teuer ein Einkauf im Schnitt war. Wähle **Dieser Monat**, **3 Monate** oder **12 Monate**. Alltagshub zeigt Ausgaben, Zahl der Einkäufe, den Durchschnitt je Einkauf, die Ausgaben pro Monat, die Märkte und die Artikel mit Durchschnittspreis je Stück, Packung, Kilo oder Liter. Artikel sortierst du nach Ausgaben oder Häufigkeit. Unter **Einkäufe** klappst du jeden Bon mit seinen Positionen auf. Grundlage sind alle bestätigten Bons und eingetragenen Beträge, auch ältere. Artikel gibt es nur für Einkäufe mit Bon. Die Auswertung läuft in eurem Home Assistant. Kinder, Gäste und Anzeigen sehen sie nicht.

**Preisänderungen:** Die Statistik nennt die Artikel, deren Preis sich in den letzten zwölf Monaten am stärksten geändert hat, immer im selben Markt verglichen. Tippe auf einen Artikel, den ihr an mehreren Tagen gekauft habt: Du siehst den Preisverlauf als Diagramm und was ihr zuletzt in welchem Markt gezahlt habt. Alltagshub erkennt einen Artikel am Produkt, an der Artikelnummer auf dem Bon oder am Namen. Artikelnummern kennt es nur von Bons, die du ab Version 0.89.4 übernimmst.

![Preis eines Artikels im Verlauf](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-price-history.png)

### Daten übernehmen

Unter **Einstellungen → Daten übernehmen** holst du Daten aus anderen Werkzeugen.

#### Umzug aus einer anderen App

Nutzt ihr in Home Assistant bisher **KidsChores**, **ChoreOps** oder **Family Hub**? Dann nimmst du Personen, Aufgaben, Punkte und Belohnungen mit. Administratoren finden den Umzug hier und auf der ersten Seite des Einrichtungsassistenten. Alltagshub liest dafür eine Datei, die du auswählst. Auf die Daten der anderen App greift es nicht selbst zu.

So kommst du an die Datei:

- **KidsChores:** Öffne in Home Assistant **Einstellungen → Geräte & Dienste → KidsChores** und wähle im Menü mit den drei Punkten **Diagnosedaten herunterladen**. Fehlt der Menüpunkt, geht auch eine Kopie der Datei `kidschores_data` aus dem Ordner `.storage`.
- **ChoreOps:** Kopiere die Datei `choreops_data` aus dem Ordner `.storage/choreops`.
- **Family Hub:** Kopiere aus dem Ordner `.storage` die Dateien, die mit `family_hub_chores`, `family_hub_rewards`, `family_hub_settings` und `family_hub_recipes` beginnen, und wähle alle zusammen aus.

Der Ordner `.storage` liegt in der Konfiguration von Home Assistant. Du erreichst ihn zum Beispiel über die Netzwerkfreigabe (Samba) oder in einer heruntergeladenen Sicherung. Kopiere nur, verschiebe oder ändere dort nichts.

![Umzug aus einer anderen App: Datei auswählen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-moving-file.png)

1. Tippe auf **Dateien auswählen**. Danach erscheint die Vorschau, noch wird nichts geändert. An Home Assistant geht nur, was für den Umzug nötig ist, Verlauf und Statistik bleiben in der Datei.
2. Unter **Wer ist wer?** ordnest du jede Person zu: eine vorhandene Person, **Neu anlegen** oder **Weglassen**. Gleiche Konten und gleiche Namen sind schon vorgeschlagen. Eltern, die in der anderen App nur verwalten, werden nicht von selbst neu angelegt.
3. Unter **Was soll mitkommen?** schaltest du Aufgaben, Belohnungen, Punktestände und Rezepte ein oder aus. Rezepte gibt es nur aus Family Hub, mit Name, Beschreibung und Link.
4. Unter **Aufgaben einzeln wählen** lässt du einzelne Aufgaben weg. Was es dem Namen nach schon gibt, ist abgewählt.
5. Tippe auf **Jetzt übernehmen**.

![Umzug aus einer anderen App mit Personen und Aufgaben](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-moving.png)

Gut zu wissen:

- Die andere App und ihre Daten bleiben, wie sie sind. Schalte ihre Aufgaben danach aus, damit niemand doppelt erinnert wird.
- Eure bisherigen Einträge werden nicht geändert. Ein zweiter Umzug legt nichts doppelt an und ergänzt nur, was neu ist.
- Rhythmus, Zuständige, Beschreibung und Punkte kommen mit. Muss jedes Kind eine Aufgabe selbst erledigen, bekommt jedes Kind seine eigene. Wechseln sich nur einige ab, erhalten sie eine gemeinsame Fähigkeit wie „Gruppe Mila, Ben“, damit niemand sonst eingeteilt wird.
- Aufgaben, die in der anderen App bestätigt werden müssen, gibt auch hier ein Administrator frei.
- Überfällige einmalige Aufgaben stehen ab heute im Plan. Erledigte einmalige Aufgaben, der Verlauf, Abzeichen und Fotos bleiben drüben.
- Feste Uhrzeiten und „mehrmals am Tag“ kommen nicht mit: Daraus wird eine tägliche Aufgabe. Ein Rhythmus wie „jeden zweiten Dienstag im Monat“ wird monatlich am Datum des nächsten Termins. Die Vorschau sagt dir, wie viele Aufgaben du dafür nachsehen solltest.
- Punktestände werden eine Gutschrift. Dafür schaltet Alltagshub Missionen und Belohnungen ein.

#### Listen und Rezepte

- **Einkaufsliste aus Home Assistant:** eine beliebige HA-To-do-Liste wählen, zum Beispiel von Bring!, Mealie, Grocy, Google Tasks oder Microsoft To Do, und **Übernehmen** antippen. Offene Einträge kommen einmal dazu, was schon auf der Liste steht, wird übersprungen.
- **Liste einfügen:** ein Artikel pro Zeile, zum Beispiel aus Cozi oder einer Notiz kopiert. Aus „2 l Milch“, „Eier (10)“ und „- [ ] Brot“ werden Artikel und Menge.
- **Rezepte aus Mealie (Administratoren):** Mealie-Adresse und einen API-Token eintragen (in Mealie: Profil › API-Tokens). Bis zu 500 Rezepte können übernommen werden. Aktiviere Rezeptbilder übernehmen, um verfügbare Bilder lokal zu speichern und fehlende Cover früher importierter Rezepte zu ergänzen. Vorhandene Bilder und eigene Rezeptänderungen bleiben erhalten. Nicht verfügbare oder zu große Bilder werden übersprungen (8 MiB je Quelldatei, begrenztes Gesamtbudget pro Import). Nährwerttext und der letzte Kochtag werden übernommen, Bewertungen auf ganze Sterne gerundet. Der Token wird nur für den Import genutzt und nicht gespeichert.

Mela-Dateien importierst du unter **Rezepte**.

### Vorratsverwaltung

**Wem gehört es?** Ein Vorrat kann allen oder einer Person gehören. Eigene Vorräte zählen beim Kochen und bei den Warnungen nicht mit, siehe [Zusammen wohnen](#zusammen-wohnen-wg-und-paar).

**Auf einen Blick:** Unter **Vorräte** steht oben **+ Vorrat**. Darunter suchst du oder tippst auf **Alle**, **Knapp**, **Geht bald aus**, **Läuft ab** oder **Gefroren**. Die Zahl daneben sagt, wie viele Einträge es sind. Jede Zeile zeigt Name, Ort, Haltbarkeit und Menge. Ist etwas knapp, steht **Auf Einkaufsliste** direkt darunter. Verbrauchen, Entsorgen, Bearbeiten und Löschen stecken hinter **⋯**. Unten zeigt **Nachkaufbedarf prüfen**, wie viel fehlt. Abgelaufenes zählt dabei nicht als Vorrat.

Tippe auf **+ Vorrat** und erfasse Produkt, Menge, Einheit, Lagerort und bei Bedarf ein Ablaufdatum. Warn-, Einkaufs- und Zielbestand getrennt konfigurieren. Beim Verbrauch die Menge explizit abbuchen oder den Bestand korrigieren. Optionales automatisches Ergänzen der Einkaufsliste muss aktiviert werden; bereits offene gleichnamige Artikel werden nicht dupliziert. Wiederhergestellte Vorräte aktivieren die Automatik nicht von selbst. Wochenvorschläge reservieren jede Charge nur einmal und berücksichtigen dabei den geplanten Kochtag. Geeignete Chargen mit dem frühesten eingetragenen Datum werden zuerst verwendet. Die Verbrauchsvorschau beim Kochen schließt Chargen nach ihrem erfassten Datum aus; beim Bestätigen wird dies erneut geprüft. Manuelle Bestandsbuchungen bleiben möglich. Das Datum allein sagt nichts über die Genießbarkeit aus.

**Gesamtbestand:** Erfasse unterschiedliche Packungen, Daten und Lagerorte als separate Einträge. Für Nachkaufvorschläge werden gleichnamige Artikel lagerortübergreifend zusammengefasst (g/kg und ml/l werden umgerechnet; Stück und Packungen bleiben getrennt). Einträge nach ihrem erfassten Datum zählen nicht zum Gesamtbestand; dies ist keine Aussage zur Genießbarkeit. Jede konfigurierte Warn-, Einkaufs- und Zielgrenze gilt für den Gesamtbestand in ihrer jeweiligen Einheit; Grenzen werden nicht addiert. Die Zeile zeigt ihre eigene Menge und bei Abweichung unter **Haltbar insgesamt**, was davon noch haltbar ist. Aktivierte Automatik prüft nach Anlegen, Bearbeiten oder Verbrauch den größten kompatiblen Fehlbestand; bei widersprüchlichen Einkaufslisten wird nichts automatisch hinzugefügt. Offene Einkaufsartikel werden nicht überschrieben. Ein Datumswechsel allein löst keinen automatischen Nachkaufvorschlag aus.

#### Vorräte scannen

Tippe neben der Suche auf den Strichcode oder unter **+ Vorrat** auf **Barcode scannen** und halte die Packung vor die Kamera. In der Home-Assistant-App auf dem Handy öffnet sich deren eigener Scanner.

- **Kennt ihr das Produkt schon**, stehen Name, Menge, Kategorie und der bisherige Platz gleich da. Alltagshub zeigt dir, wie viel ihr noch habt.
- **Ist es neu**, fragt Alltagshub, ob es online nachschlagen soll. An Open Food Facts und die Schwesterseiten für Drogerie, Tierfutter und Haushalt geht nur die Nummer. Dein Home Assistant fragt an, dabei ist seine Internetadresse zu sehen. Die Frage kommt auf jedem Gerät nur einmal. Mit **Selbst eintragen** geht nichts raus.
- **Kennt die Datenbank es nicht**, trägst du den Namen ein. Beim nächsten Mal erkennt Alltagshub das Produkt.

Stell die Zahl der Packungen ein, wenn du magst auch das Haltbarkeitsdatum und den Platz, und tippe auf **Einräumen**. Gleiches mit demselben Datum kommt auf den vorhandenen Bestand. Danach ist sofort das nächste Produkt dran. **Fertig** schaltet die Kamera aus.

Ohne Kamera nimmst du ein Foto auf oder tippst die Nummer unter dem Strichcode ein. Die Kamera im Browser braucht eine Adresse mit https. Der Bildinhalt bleibt auf deinem Gerät. Das Nachschlagen schaltet ein Administrator unter **Einstellungen → Allgemein → Haushalt → Produktdaten & Warnungen** aus.

![Ein erkanntes Produkt vor dem Einräumen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-scan-item.png)

**Wie lange reicht das noch?** Habt ihr einen Artikel ein paar Mal über einige Zeit als verbraucht gebucht, rechnet Alltagshub aus euren eigenen Einträgen aus, wie lange der Vorrat hält, zum Beispiel „Reicht noch etwa 12 Tage“. Der Filter **Geht bald aus** zeigt, was innerhalb einer Woche aufgebraucht ist. Der Nachkaufen-Knopf schlägt dann eine Menge für etwa vier Wochen vor. Ohne genug Einträge gibt es keine Schätzung.

**Gefrierschrank und Auftauerinnerungen:** Im Vorratseditor **Lagerart → Gefrierschrank** wählen, optional Einfrierdatum und Lagerort (z. B. Schublade) erfassen und speichern. Mit **Gefroren** über der Liste siehst du diese Chargen. Bei einer Charge mit Bestand **Auftauerinnerung** wählen, Datum, Uhrzeit und optionalen Hinweis eingeben. Die gemeinsame Erinnerung enthält Charge und Menge zum Erstellungszeitpunkt, bleibt separat bearbeitbar und wird bei Bestandsänderungen nicht automatisch aktualisiert. Sie bucht keinen Bestand ab und berechnet keine sichere Auftaudauer. Bestehende Einträge erhalten keine automatisch abgeleitete Lagerart.

![Gefrierschrank – fiktive Testdaten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-pantry-freezer.png)

![Vorratsverwaltung – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-pantry.png)

## 6. Rezepte und Essensplan

In der Rezeptansicht kann die optionale KI über **Rezeptidee oder Alternative** geöffnet werden. Die Textvorlage **Vegetarische Alternative** übernimmt erst nach Auswahl den Titel des angezeigten Rezepts in ein leeres Textfeld. Es werden keine Zutaten, Notizen oder anderen Haushaltsdaten automatisch übertragen. Prüfe den Text und bestätige erst dann die Anfrage.

In der Rezeptdetailansicht führt **Zum Essensplan** zurück zur Mahlzeitenplanung, wenn kein Editor oder Kochmodus aktiv ist. Es wird keine Mahlzeit automatisch angelegt.

Die Rezeptdetailansicht nutzt vorhandene Rezeptbilder großflächiger und hebt Kochmodus, Zutaten und Mengenanpassung visuell klarer hervor. Rezepte ohne Bilder bleiben ohne Platzhalter vollständig nutzbar.

### Rezeptbibliothek

**Rezepte mit Jahreszeit:** Beim Bearbeiten eines Rezepts wählst du unter **Jahreszeit** entweder **Ganzjährig** oder **Bestimmte Monate**, zum Beispiel Mai und Juni für Spargel. Beim Planen und bei Vorschlägen stehen Gerichte vorn, die am Esstag Saison haben. Sie tragen den Hinweis **Jetzt Saison**. Die anderen bleiben auswählbar.

**Noch kein Rezept?** Dann zeigt die Seite nur, womit du anfangen kannst: ein eigenes Rezept anlegen, eine Sammlung importieren oder mit einer Vorlage beginnen. Suche, Filter und Kochstatistik kommen mit dem ersten Rezept.

![Rezepte am Anfang](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipes-start.png)

**Strukturierte Zutaten:** Im Rezepteditor über Zutaten strukturieren die Textzeilen in einzelne Lebensmittel, Mengen und Einheiten überführen. Nicht eindeutig erkannte Zeilen bleiben als Text im Lebensmittelfeld und müssen geprüft werden. Unter den Optionen Gruppen, Alternativen, Hinweise, Kochschrittnummern und Grundvorräte festlegen. Optionale Zutaten und Grundvorräte werden nicht automatisch zum Einkaufsbedarf gezählt. Über Textmodus bleiben die Angaben als Text erhalten; strukturierte Zuordnungen gehen verloren. Unter Kochbücher, Tags und Bewertung lassen sich Sammlungen, Tags, Geräte, die gemeinsame Haushaltsbewertung, Kochtage und Nährwerte je Originalportion erfassen. Weitere Filter in der Bibliothek kombinieren Kochbuch, Tag, Zeit und Bewertung. Im Kochmodus stehen verknüpfte Zutaten am Schritt; bis zu vier Timer laufen parallel, solange der Kochmodus geöffnet bleibt. Mit Als gekocht speichern wird der heutige Tag in die Kochhistorie aufgenommen.

**Einheiten:** Strukturierte Zutaten können g, kg, ml, l, lb, oz, US fl oz, UK fl oz, US cup, US tbsp und US tsp verwenden. Die Mengenanzeige ergänzt eine ungefähre alternative Einheit. Die Originalangabe bleibt erhalten. Der Vorratsabgleich verwendet eindeutige Umrechnungen, keine Dichteannahmen oder unbestimmten cups/fl oz.

**Koch- und Einkaufsstatistik:** Öffne Kochstatistik in der Rezeptbibliothek oder **Zahlen zu dieser Liste** in einer lokalen Einkaufsliste. Kochtage stammen ausschließlich aus der erfassten Kochhistorie vorhandener Rezepte und berücksichtigen die gesamte Bibliothek. Sie zählen offene und abgehakte Positionen, Kategorien und Rezeptbezug der ausgewählten Liste. Gelöschte Positionen und tatsächliche Kosten werden nicht erfasst.

**Monatsansicht:** Wähle im Essensplan Monatsansicht. Blättere durch die Monate oder springe zu Heute. Gespeicherte Mahlzeiten und Einträge des verknüpften externen Essenskalenders erscheinen in einem Monatsraster bzw. auf kleinen Geräten als Tagesliste. Wähle einen Tag, um die zugehörige Woche zu bearbeiten. Ladefehler einzelner Wochen oder Kalender werden angezeigt; in der Monatsansicht werden keine Daten geändert.

**Wochenvorschläge fixieren:** Markiere Fixieren bei einem gewünschten Gericht und wähle Übrige neu vorschlagen. Die Berechnung reserviert die benötigten Vorräte und das Budget für fixierte Gerichte zuerst und bevorzugt andere Gerichte auf den übrigen Tagen, soweit möglich. Änderungen der Planungsregeln verwerfen den Entwurf. Erst die bestätigte Übernahme speichert Mahlzeiten.

![Essensplan in der mobilen Monatsansicht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-meal-month-mobile.png)

Unter Küche → Rezepte kannst du ein neues Rezept anlegen, nach Titel, Zutaten oder Kategorien suchen, nur Favoriten anzeigen oder die gesamte Bibliothek nach Kategorie filtern. Der Kochmodus zeigt den aktuellen Schritt und darunter die Zutaten, auf breiten Bildschirmen daneben. Nennt ein Schritt eine Dauer, startest du den Timer direkt dort, zum Beispiel mit **15 Min. starten**. Eigene Zeiten findest du unter **Timer**. Unter **Weitere Funktionen** liegen Display aktiv halten, Sprachbefehl, Vorratsverbrauch und eure Geräte. Der Küchentimer im Kochmodus verwendet eine absolute Endzeit; er bleibt beim Schrittwechsel erhalten, endet aber beim Verlassen des Kochmodus. Es gibt keine garantierte Hintergrundbenachrichtigung. Tippe auf Bild oder Titel, um das Rezept zu öffnen; der Stern daneben ist eine getrennte Aktion.
**Sterne für jede Person:** Beim Rezept gibt jede Person mit eigenem Konto ein bis fünf Sterne. Ein zweiter Tipp auf denselben Stern nimmt die Bewertung zurück. In der Bibliothek steht der Schnitt, und Filter und Sortierung rechnen damit. Eine gemeinsame Bewertung von früher gilt, bis die erste Person Sterne gibt.

![Sterne der einzelnen Personen bei einem Rezept](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipe-stars.png)

![Rezeptbibliothek auf dem Smartphone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipe-list-mobile.png)

Der Button **Importieren** öffnet einen begrenzten Dialog; schließen über Schließen oder Escape. Bei laufendem oder pausiertem Import werden Fortschritt und Fortsetzen im bisherigen Bereich angezeigt.

**Mela:** Unter Importieren → Mela-Datei eine Datei `.melarecipe` oder `.melarecipes` auswählen. Optional Bilder übernehmen. Unterstützt werden bis zu 500 MiB pro Datei und 2.000 Rezepte; zu große oder nicht unterstützte Bilder werden übersprungen. Alltagshub gleicht die Datei mit euren Rezepten ab und nimmt nur neue auf. Ein Rezept gilt als vorhanden, wenn es dieselbe Mela-Kennung hat oder Titel und Zutaten, Titel und Link oder Zutaten und Zubereitung übereinstimmen. Eure Änderungen an vorhandenen Rezepten bleiben. Zwei Rezepte mit gleichem Titel und anderen Zutaten bleiben beide. Der Importbericht zeigt hinzugefügte, vorhandene und übersprungene Inhalte. Du kannst Rezepte wieder als Mela-Datei exportieren. Keine Live-Synchronisation. Ein pausierter Import lässt sich nur im vorhandenen Tab und solange die Sitzung verfügbar ist fortsetzen.

**Website-Datei importieren:** Speichere eine Rezeptseite als HTML-Datei (oder exportiere ihre Schema.org-Recipe-Daten als JSON-LD). Wähle die Datei unter Küche → Rezepte → Importieren → Website. Maximal 2 MiB und genau ein strukturiertes Rezept pro Datei. Titel, Zutaten, Zubereitung, Originalmenge, Zeiten, Kategorie und gegebenenfalls Quelllink werden als Entwurf übernommen. Prüfe alle Felder, insbesondere die Portionsangabe, und speichere erst danach. Eine lokale Datei bringt kein Bild mit. Alternativ wähle unter Website die Aktion Website-Adresse importieren und bestätige den Abruf einer öffentlichen HTTPS-Adresse. Home Assistant ruft die Seite ohne Cookies oder Anmeldung ab. Dabei lädt es auch das Rezeptbild, das die Seite angibt (öffentliches HTTPS, JPEG, PNG oder WebP bis 8 MiB, gespeichert als JPEG); klappt das nicht, bleibt der Textimport trotzdem erhalten. Der Import folgt bis zu drei Weiterleitungen, etwa von geteilten Kurzlinks; jede Zwischenadresse wird erneut geprüft. Private Netzwerkadressen, http, andere Ports, Weiterleitungsschleifen und Seiten über 2 MiB werden abgelehnt; verwende bei Bedarf die finale Adresse oder eine lokal gespeicherte HTML-Datei. Der Dateiimport erfolgt lokal im Browser. 

**Importieren → PDF oder Foto:** Fotos (JPEG oder PNG) liest dein Gerät selbst. PDF-Dateien bis 1,5 MiB verarbeitet dein Home-Assistant-System, nachdem du es bestätigt hast. PDF-Dateien benötigen eine Textschicht, dürfen nicht verschlüsselt sein und maximal zehn Seiten enthalten. Gescannte PDFs ohne Textschicht sind nicht unterstützt. Erkannte Überschriften für Zutaten und Zubereitung werden getrennt übernommen; unstrukturierte Texte landen zur manuellen Bearbeitung im Zubereitungsfeld. Die Originalportionen bleiben leer, wenn keine eindeutige Angabe erkannt wird. Prüfe alle Felder und korrigiere mögliche Erkennungsfehler vor dem Speichern. Es erfolgt kein externer KI-Aufruf.

![Importauswahl mit Mela, Website, PDF und Foto](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipe-import-mobile.png)

**Portionen:** Bei einem neuen Rezept die Originalmenge eindeutig angeben. Fehlt sie, erkennt Alltagshub eine klare Angabe im Rezept, zum Beispiel „für 4 Personen“ im Titel. Ist nichts zu finden, wählst du die Zahl einmal unter **Für wie viele Portionen ist das Rezept?**. Im Rezeptdetail die Zielportionen über die Mengensteuerung anpassen – auch Brüche wie 2 ⅓. Die Originalmenge bleibt unverändert. Exakt darstellbare Brüche erscheinen in der Zutatenliste als Küchenbrüche (z. B. 2 ⅓ statt 2,333); andere Mengen bleiben Dezimalzahlen. Zutaten ohne eindeutig erkennbare Menge bitte selbst prüfen. Hake Zutaten ab, starte den Kochmodus oder plane das Rezept mit der ausgewählten Menge.

**Zubereitung:** Jeder nicht leere Absatz, der als eigene Zeile im Rezepteditor erfasst wurde, wird automatisch als nummerierter Schritt dargestellt. Nutze eine Zeile pro Schritt und verzichte auf manuelle Nummern. Der Kochmodus verwendet dieselbe Reihenfolge.

![Rezeptdetail mit Portionssteuerung](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipe-mobile.png)

![Nummerierte Zubereitungsschritte](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipe-steps-mobile.png)

### Essensplan

**Frühstück einplanen:** Plant ihr auch das Frühstück? Dann schalte im Essensplan unter **⋯ → Frühstück fest einplanen** einen eigenen Platz dafür ein. Das gilt für den ganzen Haushalt und lässt sich nur von Administratoren ändern. Schaltest du es aus, bleibt Eingetragenes erhalten. Für einen einzelnen Tag reicht **Frühstück & Snacks anzeigen**.

Über Frühstück & Snacks anzeigen lassen sich zusätzliche Plätze öffnen. Mahlzeiten kopieren oder am Desktop auf einen anderen Tag bzw. Platz ziehen; beide Aktionen öffnen einen Entwurf, der ausdrücklich gespeichert werden muss. Die lokalen Wochenvorschläge erlauben eine maximale Kochzeit, Tagesregeln, Wiederholungsgrenzen und den Ausschluss kürzlich gekochter Rezepte. Haushaltsurlaub wird bei Vorschlägen ausgelassen. Alle Vorschläge übernehmen speichert nach Bestätigung nur freie Plätze; die Einkaufsliste bleibt unverändert. Im Zutatenabgleich werden die beteiligten Rezeptnamen angezeigt.

Küche → Essensplan öffnen und Mahlzeit für einen Tag anlegen. Ein vorhandenes Rezept oder eine freie Bezeichnung wählen, Portionen und optional die zuständige Kochperson hinterlegen. Fehlende Zutaten prüfen und gezielt zur gewünschten Einkaufsliste hinzufügen. Anschließend **Gewählte Einkaufsliste öffnen** wählen und beim Einkauf über **Vorräte aktualisieren** weiterarbeiten. Es werden keine Bestände automatisch aufgrund eines Einkaufs verändert. Wochen als Vorlagen speichern und ergänzen, ohne bereits geplante Mahlzeiten zu überschreiben.

**Wochenansicht:** Jeder Tag ist eine Zeile mit festen Plätzen für Mittag- und Abendessen. Ein leerer Platz heißt „+ Mittagessen“ oder „+ Abendessen“; ein Tipp darauf legt genau diese Mahlzeit an. Ein Tipp auf eine geplante Mahlzeit öffnet sie zum Bearbeiten, „Rezept“ öffnet das verknüpfte Rezept, der Papierkorb löscht. Ab Samstag zeigt der Essensplan die nächste Woche, mit „Heute“ springst du zurück. Vergangene Tage ohne Essen werden ausgeblendet. Unter **⋯** neben dem Titel schaltest du das Frühstück fest dazu und blendest **Frühstück & Snacks** und **Vergangene Tage** ein. Ein Haken zeigt, was gerade eingeblendet ist.

**Zutaten zur Einkaufsliste:** „1 Zucchini“ wird zu Artikel „Zucchini“ mit Menge „1“, die Kategorie kommt aus dem Katalog. Zutaten, die in ausreichender Menge im Vorrat sind, bleiben weg; der Dialog sagt, wie viele.
**Alles gleichzeitig fertig:** Gibt es mehrere Gerichte, sagst du, wann ihr essen wollt. Alltagshub rechnet aus, womit du wann anfängst, und stellt auf Wunsch für jedes Gericht einen Timer. Dein Handy meldet sich dann mit **Jetzt anfangen**. Du findest das im Drei-Punkte-Menü der heutigen Mahlzeit und jedes Rezepts. Beilagen kannst du dazuschreiben.

![Kochplan mit Startzeiten für drei Gerichte](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-cook-plan.png)

![Essensplan – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-meals.png)

**Bald Ablaufendes zuerst:** „Woche vorschlagen → Meine Rezepte“ bevorzugt Rezepte, die Vorräte mit einem Datum in den nächsten fünf Tagen verbrauchen, und nennt sie im Vorschlag („Verbraucht bald Ablaufendes: Spinat“). Maßgeblich ist nur das eingetragene Datum; ob etwas noch gut ist, beurteilst du selbst.

### KI-Assistent (Beta)

Der Assistent ist standardmäßig deaktiviert. Richte eine `ai_task.*`-Entität in Home Assistant ein (siehe [AI Task](https://www.home-assistant.io/integrations/ai_task/)). Öffne als Administrator **Mehr → Integrationen** (Desktop: Verwaltung → Integrationen) und tippe auf **KI-Assistent**. Aktiviere den Assistenten, wähle den Standard-Textanbieter und optional einen bildfähigen Anbieter. Wähle **KI-Einstellungen speichern** und bestätige das Speichern der offenen allgemeinen Einstellungen. Die Anbieter gelten haushaltsweit auf allen Geräten. Teste anschließend die Verbindung; der Test sendet erst nach Bestätigung eine feste Nachricht ohne Haushaltsdaten. API-Schlüssel und Modelle werden in HA verwaltet. Anbieter können Kosten berechnen.

Nutze die jeweilige kontextbezogene KI-Aktion in Rezepten, Essensplan oder Einkauf. Der Anbieter wird aus den gespeicherten Einstellungen übernommen; es gibt keine erneute Auswahl pro Anfrage. Im Essensplan können Mahlzeitenanzahl, Kochzeit, Budget, vorhandene Zutaten und ausdrücklich ausgewählte Ernährungsprofile in die Anfrage übernommen werden. Prüfe den vollständigen Text vor dem Senden (maximal 12.000 Zeichen). Ohne geeigneten Anbieter bleibt die manuelle Eingabe möglich. Die HA-Entitätsberechtigungen gelten unverändert.

**Woche vorschlagen:** Der Essensplan hat eine Karte **Woche vorschlagen** mit zwei Quellen. **Meine Rezepte** plant freie Tage aus deinen gespeicherten Rezepten und funktioniert ohne KI und ohne Internet. **Mit KI** wird zur Standardansicht, sobald KI eingerichtet ist, und **Meine Rezepte** bleibt einen Tipp entfernt; vorher ist **Mit KI** ausgegraut, mit kurzem Hinweis und für Admins mit **KI einrichten**.

**Essensideen mit KI:** Die Anfrage nennt die aktuelle Jahreszeit, damit die Ideen saisonale Zutaten nutzen, und die Antwort kommt in deiner Oberflächensprache. **Eigene Rezepte einbeziehen** (standardmäßig aus) sendet die Titel von bis zu 80 gespeicherten oder importierten Rezepten, Favoriten zuerst. Passt eine Idee zu einem davon, steht dort **Aus deinen Rezepten**, und beim Übernehmen wird dein vorhandenes Rezept verknüpft statt eine Kopie anzulegen. Bei neuen Ideen können Admins mit Bildanbieter **Bild erzeugen** wählen; nach Bestätigung wird nur der Gerichtstitel gesendet, und das Bild wird beim Speichern der Mahlzeit mit dem neuen Rezept gespeichert. Den regelbasierten Vorschlag findest du als **Meine Rezepte** in derselben Karte. Klappen Bilder nicht, prüfe in Home Assistant, ob die gewählte AI-Task-Entität ein aktuelles Modell nutzt.

| Ansicht | KI-Vorschlag | Übernahme |
| --- | --- | --- |
| Rezepte | Ein Rezept aus eingegebenem Text strukturieren oder eine Rezeptidee erstellen. Bei einem neuen offenen Rezeptentwurf kann der Text ausdrücklich in das Eingabefeld kopiert werden. | Titel, Zutaten, Zubereitung, Notizen und Originalportionen in den Rezeptentwurf übernehmen. Fehlende Originalportionen prüfen und ergänzen. |
| Essensplan | Bis zu sieben Gerichtsideen aus deinen Vorgaben. | Ein Gericht als Mahlzeitentwurf übernehmen, Datum und Portionen prüfen. |
| Einkauf | Bis zu 20 Einkaufsartikel mit Mengen, soweit bekannt. | Einzelnen Artikel in den lokalen Listeneditor übernehmen. |
| Familienorganisation | Kein generischer KI-Assistent im Familienbereich. | Aufgaben und Termine direkt im Profil verwalten. |

KI-Ausgaben sind keine verifizierten Angaben. Kontrolliere insbesondere Zutaten, Portionsmengen, Unverträglichkeiten, Termine und Aufgabentexte. Erst das Speichern im normalen Editor ändert Daten. Die Integration nutzt nur `ai_task.generate_data`, nicht Assist-Konversationen, und führt aus einer KI-Antwort keine Geräteaktionen oder Schreibbefehle aus.

**Datenschutz:** Alltagshub sendet nur den bestätigten Text und fest vorgegebene Aufgabenanweisungen (im Essensplan zusätzlich die Jahreszeit und, falls aktiviert, deine Rezepttitel, beides in der Vorschau sichtbar); keine automatischen Daten aus privaten Profilen, Kalendern, Vorräten, Finanzen oder Gesundheitsaufzeichnungen. Auch keine automatische Datei-, Kamera- oder Medienübermittlung. Eingaben und Ergebnisse bleiben flüchtig im Browser und werden bei Profilwechsel, Navigation oder Sichtbarkeitswechsel verworfen. Ein KI-Anbieter und Home Assistant können eigene Protokollierung oder Speicherung vorsehen. Keine vertraulichen oder personenbezogenen Daten eingeben. Eingeschränkte Rollen und der Demo-Modus führen keine KI-Aufrufe aus. In der Demo kannst du feste fiktive Vorschläge in Rezepten, Essensplan, Einkauf und Familienorganisation ausprobieren. Weitere Vorschläge bleiben bei der Übernahme eines einzelnen Gerichts, Einkaufsartikels oder To-dos vorübergehend verfügbar. Ein Aufruf gleichzeitig, mindestens zehn Sekunden Abstand, maximal 45 Sekunden Wartezeit. Es gibt keine Hintergrund-KI, keine automatische Speicherung und keine garantierte Verfügbarkeit einzelner KI-Anbieter.

![KI-Rezeptvorschau, fiktives Testergebnis](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-ai-recipe-mobile.png)

Fehlt ein Rezeptbild, bleibt die Rezeptkarte benutzbar. Auch eine ausgewählte seltene Kategorie bleibt bei großen Sammlungen im Filter verfügbar.

## 7. Inventar und Hauswartung

**Haushalt → Inventar:** Tippe auf **+ Gegenstand**. In der Liste stehen Name, Raum, Garantie und niedrige Bestände untereinander, mit Suche und Kategorien darüber. Bearbeiten, Wartung anlegen und Löschen liegen hinter **⋯** an jedem Gegenstand. Bezeichnung, Kategorie, Raum, Hersteller, Modell, Seriennummer, Kaufdatum und Garantie bis erfassen. Ergänzend zu Dokumentenverweisen kannst du unter Gerätekosten und Dokumente Dateien hochladen. Ein https-Link oder ein HA-Medienpfad (/media/…, /local/…) erscheint als „Öffnen“-Link; Links mit Zugangstoken werden abgelehnt, damit sie nicht in Backups landen, und die Meldung sagt das auch so; berechtigte Haushaltsmitglieder können sie sehen. Die Suche findet Gegenstände nach Name, Hersteller, Modell, Raum, HA-Entität oder Ersatzteil. Im Inventareditor kannst du optional eine HA-Entitäts-ID eintragen. Aus Vorlagen erstellte Wartungen übernehmen diese. Erfasse Ersatzteile und Verbrauchsmaterial mit Bestand und Mindestbestand. Niedrige Bestände werden als Text hervorgehoben. Die Bestände pflegst du manuell. Haustierprofile enthalten Fütterung, Spaziergänge, Tierarzttermine, Impfungen, Medikamenteneinträge und Betreuungsübergaben. Plane Erinnerungen direkt am Profil. Nur bereits berechtigte Haushaltsmitglieder haben Zugriff. Für individuell geschützte Betreuung legst du unter Familie ein Profil vom Typ Haustier an und gibst es nur ausgewählten berechtigten Konten frei. Der Eigentümer kann den Zugriff entziehen. Betreuungspersonen können Einträge hinzufügen, eigene Einträge bearbeiten und Aufgaben bestätigen, aber keine Freigaben ändern oder fremde Einträge löschen. Private Haustiertermine und Übergaben erscheinen nicht in der gemeinsamen Familienagenda. Gemeinsame Inventareinträge und Erinnerungen bleiben haushaltsweit sichtbar; trage dort keine vertraulichen Betreuungsinformationen ein. Tag-Kennungen kannst du manuell suchen, bei Browserunterstützung aus einem QR-Bild lesen oder per NFC erfassen. Tags sind keine Zugangsschlüssel. Absolute Sensorschwellen lassen sich als oberer oder unterer Grenzwert mit exakt passender Sensoreinheit festlegen. Nach Verlassen des Grenzbereichs wird erneut ausgelöst, wenn die Schwelle wieder erreicht wird. Die kalendarische Fälligkeit bleibt erhalten. Nach vier Erledigungen kann eine zählerbasierte Wartung ein Intervall vorschlagen, das du selbst prüfst und speicherst. Über Wartung anlegen eine Vorlage für z. B. Filterwechsel, Entkalkung oder Jahreswartung auswählen und erste Fälligkeit festlegen.

![Inventar mit Beispieldaten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-inventory.png)

**Haushalt → Hauswartung:** Wartungsaufgaben mit Intervall, Fälligkeit und Raum anlegen. Erledigung erfassen; Verlauf und nächste Fälligkeit prüfen. Die Wartungsfunktion muss aktiviert sein, damit Inventar verfügbar ist. Das Intervall steht als „Jeden Monat“ oder „Alle 3 Wochen“ in der Liste, eine heute fällige Wartung als „Heute fällig“. Die HA-Entität suchst du per Name oder Entitäts-ID im Eingabefeld, statt sie aus einer langen Liste zu wählen. Archivierte Wartungen kannst du endgültig löschen; dabei wird auch ihre Historie gelöscht.

![Hauswartung – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-maintenance.png)

**Wartung nach Zählerstand:** Ist eine Wartung mit einer HA-Entität verknüpft, etwa Betriebsstunden einer Wärmepumpe oder Spülgänge, trägst du zusätzlich „fällig alle … Einheiten“ ein. Das Feld erscheint, sobald eine Entität gewählt ist. Der Wert beim Speichern gilt als Startpunkt, sofern die Entität eine Zahl liefert; sonst der erste spätere Wert. Wechselst du die Entität, beginnt die Zählung neu. Ist die Schwelle erreicht, wird die Wartung einmal auf heute fällig. Ein kleinerer Wert gilt als Zurücksetzen. Beim Erledigen merkt sich Alltagshub den aktuellen Zählerstand; die Liste zeigt „Zähler seit letzter Wartung: 87 / 100“. Das Datum kannst du jederzeit selbst ändern.

### Fahrzeuge & Tankbuch

Schalte unter **Einstellungen → Allgemein → Haushalt → Module & Zeiterfassung** den Schalter **Fahrzeuge & Tankbuch** ein. Danach steht **Fahrzeuge** im Bereich Zuhause.

Über das Zahnrad **Seite anpassen** ordnest du Fahrzeugübersicht, Wartung und Tankbuch neu, blendest Bereiche mit dem Auge aus oder ergänzt Widgets. **Fertig** speichert deine Ansicht für dein Konto und die jeweilige Bildschirmgröße. Die Auswahl des Fahrzeugs bleibt erreichbar.

- **Fahrzeug anlegen:** Name, Kennzeichen und Antrieb (Benzin, Diesel, Strom, Autogas, Erdgas, Wasserstoff). Optional wählst du einen Kilometerstand-Sensor aus Home Assistant, zum Beispiel von der Hersteller-Integration deines Autos. Dann zeigt Alltagshub den Kilometerstand live. Lieber Meilen und Gallonen? Siehe [Währung und Einheiten](#währung-und-einheiten).
- **Tankung erfassen:** Datum, Kilometerstand, Menge, Betrag, Volltank oder Teilbetankung, optional Tankstelle und Notiz. Den Verbrauch berechnet Alltagshub von Volltank zu Volltank. Teilbetankungen zählen zur nächsten Volltankung. Die erste Tankung eines Fahrzeugs markierst du als **Erste Tankung**. Die Karte zeigt Kilometerstand, Durchschnittsverbrauch, Kosten der letzten zwölf Monate und den Durchschnittspreis.
- **Wartung:** Vorlagen für Ölwechsel, Inspektion, Hauptuntersuchung, Reifenwechsel und Bremsflüssigkeit. Jeder Punkt kann nach Monaten, Kilometern oder beidem fällig werden. Der nächste Termin ergibt sich aus der letzten Erledigung. Bis 30 Tage oder 1.000 km vorher heißt er **Bald fällig**, danach **Überfällig**. Fällige Punkte erscheinen auch unter **Benachrichtigungen**. **Erledigt** übernimmt das heutige Datum und den aktuellen Kilometerstand.
- **Verlauf:** Ein Diagramm zeigt **Verbrauch**, **Preis** oder **Kosten** der letzten zwölf Monate. Tippe auf einen Punkt oder Balken für den genauen Wert. **Werte als Tabelle** listet alle Zahlen. Verbrauch erscheint ab drei Volltankungen, die anderen ab zwei Tankungen. Für die Startseite gibt es dasselbe als Widget **Tankverlauf**, dort wählst du Fahrzeug und Diagramm.
- **Finanzen:** Ist das Finanzmodul an, kannst du pro Fahrzeug **Tankungen auch im Finanzbuch buchen** einschalten. Beim Erfassen wählst du dann eines deiner Finanzbücher; die Tankung wird dort als Ausgabe mit der Kategorie Auto gebucht.
- **Kilometerstand eintragen:** Hat dein Auto keinen Sensor, trägst du den Kilometerstand über die drei Punkte der Seite ein, auch ohne Tankung. Passt eine Zahl nicht zu den anderen Einträgen, sagt Alltagshub das sofort.
- **Rechte:** Alle Haushaltsmitglieder können Tankungen und Kilometerstände erfassen, Wartungen als erledigt markieren und die Rückgabe abhaken. Fahrzeuge und Verträge anlegen, Einträge bearbeiten und löschen dürfen Administratoren.

#### Finanziert oder geleast

Tippe beim Fahrzeug unter **Finanziert oder geleast?** auf **Eintragen** und wähle **Bezahlt**, **Finanziert** oder **Geleast**. Du brauchst dafür deinen Vertrag:

- **Vertrag:** Leasingbeginn und Laufzeit in Monaten. Den letzten Tag rechnet Alltagshub aus, du kannst ihn ändern. Autohaus und Vertragsnummer sind freiwillig.
- **Kilometer:** die vereinbarten Kilometer pro Jahr oder für die ganze Laufzeit und der Kilometerstand bei der Übergabe. Dazu, wenn du magst, die Freigrenze und der Preis für jeden Kilometer zu viel oder zu wenig.
- **Zahlungen:** Monatsrate, Sonderzahlung oder Anzahlung und bei einer Finanzierung die Schlussrate. Diese Beträge und die Vertragsnummer sehen nur Admins. Mit **Beträge für alle Erwachsenen zeigen** gibst du sie frei. Kinder und Gäste sehen den Bereich nie.
- **Ende im Blick:** wie viele Tage vorher Alltagshub dich an die Rückgabe erinnert.

![Leasing mit Hochrechnung und Rückgabeliste](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-vehicle-contract.png)

Danach siehst du auf der Fahrzeugseite, wie viel Zeit und wie viele Kilometer verbraucht sind, wie viel bis heute vorgesehen war und wie viel pro Monat übrig bleibt. Die **Hochrechnung am Ende** nimmt euren Schnitt seit Vertragsbeginn und beginnt nach dem ersten Monat. Darunter steht, wo ihr landet, wenn ihr weiterfahrt wie in den letzten drei Monaten.

Liegt ihr über der Freigrenze, schätzt Alltagshub die Nachzahlung. Gerechnet werden nur die Kilometer über der Freigrenze. Manche Verträge rechnen anders, dann gilt dein Vertrag. Die Hochrechnung ist nur so gut wie der letzte Kilometerstand. Deshalb steht dabei, von wann er ist.

**Rückgabe vorbereiten** ist eine Liste zum Abhaken: Termin, Schäden, Papiere, Schlüssel, zweiter Radsatz und das nächste Auto. Die Erinnerung steht auf der Fahrzeugseite und unter **Benachrichtigungen**, bis jemand auf **Verstanden** tippt. Das Widget **Fahrzeuge** auf der Startseite sagt dir, wenn ihr voraussichtlich zu viel fahrt.

**Spritmonitor (optional):** Du verbindest es einmal unter **Einstellungen → Integrationen → Spritmonitor**. Solange nichts verbunden ist, führt dich auf der Fahrzeugseite **In den Einstellungen verbinden** dorthin. Die App-ID ist hinterlegt, du brauchst nur deinen persönlichen Token:

1. Öffne bei Spritmonitor [Passwort ändern](https://www.spritmonitor.de/en/my_account/change_password.html) und melde dich an.
2. Erstelle dort einen persönlichen Token, auch Bearer-Token genannt, und kopiere ihn. Dein Passwort musst du nicht ändern.
3. Füge den Token in Alltagshub ein, bestätige den Hinweis und tippe auf **Verbinden**.
4. Wähle für jedes deiner Fahrzeuge sein Gegenstück aus der Liste. Eine Fahrzeug-ID musst du nicht suchen.

Der Token wird nur in Home Assistant gespeichert, nicht in Sicherungen. **Jetzt abgleichen** beim Fahrzeug holt bis zu 500 Tankungen von Spritmonitor und schickt neue Tankungen aus Alltagshub dorthin. Doppelte Einträge entstehen nicht, auch nicht bei Wiederholungen. Änderungen und Löschungen werden nicht abgeglichen.

## 8. Erinnerungen und Benachrichtigungen

Haushalt → Benachrichtigungen zeigt fällige Einträge und kommende Einträge bis zu 30 Tage, soweit die zugrunde liegenden Planungsdaten vorliegen. Lege mit **+ Erinnerung** eine Erinnerung mit Titel, Datum und optionaler Uhrzeit an. Erledigte Erinnerungen lassen sich wieder öffnen. Optional Tablet-Hinweise einschalten; die genaue Uhrzeit orientiert sich an der HA-Zeitzone. Diese Hinweise erscheinen nur bei geöffnetem Alltagshub.

**Wo erinnert dich Alltagshub?** Diese aufklappbare Liste auf der Seite **Benachrichtigungen** zeigt für jeden eurer Bereiche, ob ein Hinweis aufs Handy kommt oder nur in der App steht. Aufs Handy kommt etwas nur, wenn bei der Person ein Gerät für Hinweise ausgewählt ist.

![Benachrichtigungscenter mit Beispieldaten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-notifications.png)

### Medikamente

Alltagshub erinnert an Medikamente und zeigt, wer wann was gegeben hat. So gibt niemand etwas doppelt. Schalte unter **Einstellungen → Module** **Medikamente** ein und öffne die Seite im Menü.

1. Tippe auf **+ Medikament**, trage einen Namen ein und wähle, für wen es ist.
2. Wähle den Rhythmus: jeden Tag, an bestimmten Wochentagen, alle paar Tage oder nur bei Bedarf. Dazu eine oder mehrere Uhrzeiten.
3. Unter **Erinnerung** legst du fest, ob das Handy erinnert, ob es nach einer Weile noch einmal erinnert und nach welcher Zeit andere erfahren, dass eine Einnahme offen ist.
4. Unter **Vorrat** trägst du ein, wie viel noch da ist. Alltagshub zählt mit und meldet sich rechtzeitig, wenn es knapp wird.

Am Tag selbst hakst du jede Einnahme mit **Genommen** ab oder lässt sie im Drei-Punkte-Menü aus. Bei Medikamenten nach Bedarf kannst du den Mindestabstand und die Höchstzahl in 24 Stunden eintragen. Alltagshub zeigt dann, ab wann es wieder geht, und fragt nach, bevor du etwas zu früh einträgst. Trage nur Grenzen ein, die in der Packungsbeilage stehen oder die euch Arztpraxis oder Apotheke genannt haben.

**Datenschutz:** Du siehst ein Medikament, wenn es für dich ist, wenn du es angelegt hast oder dich mit darum kümmerst. In der Mitteilung steht der Name zuerst nicht, weil andere den Sperrbildschirm lesen können. Kinder haken ihr Medikament nur selbst ab, wenn du das erlaubst.

**Bitte beachten:** Alltagshub erinnert nur und ersetzt keinen ärztlichen Rat. Handy, Internet oder Home Assistant können ausfallen. Verlass dich bei wichtigen Medikamenten nicht allein auf eine Mitteilung.

![Medikamente für heute mit Vorrat](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-medicine.png)

## 9. Projekte, Motivation und Statistiken

Projekte dienen der Bündelung zusammengehöriger Aufgaben. In den Statistiken siehst du Verteilung, Zeiten und Fortschritt anhand der erfassten Aufgaben. Aktiviere Erfolgswelt und Belohnungswelt in den Moduleinstellungen, falls gewünscht. Hubits, Level, Erfolge und gemeinsame Ziele helfen beim spielerischen Verfolgen des Fortschritts. Persönliche Belohnungen können über die Belohnungswelt gegen verfügbare Punkte eingelöst werden. Die Module sind optional.

![Projekte – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-projects.png)

### Persönliche und gemeinsame Ziele

Aktiviere unter **Einstellungen** im Bereich **Module** den Schalter **Erfolgswelt**. Ausgeschaltet bleibt der bisherige Stand erhalten. **Minimal** zeigt dein Wochenziel, **Motivation** ergänzt Stufen, Erfolge und Missionen. **Familienspiel** zeigt zusätzlich die gemeinsame Stufe. Die **Belohnungswelt** kannst du separat schalten. Erfolge, Missionen, saisonale Vorschläge, Wochenserien und freiwillige Vergleiche lassen sich separat im Haushalt ausschalten, ohne den bisherigen Stand zu löschen. Speichere die Einstellungen oder verwirf den Entwurf.

**Einstellungen für Fortschritt:** Modus, Stufen, Wertung, Boni und Serien stehen in einem eigenen Bereich **Einstellungen → Allgemein → Haushalt → Fortschritt & Hubits** und nicht mehr unter Module. Der Bereich lässt sich wie die anderen auf- und zuklappen.

**Stufen und Fairness.** Die Stufenkurve verwendet einen Grundwert und optional zusätzliche Hubits für jede weitere Stufe. Bei 0 bleibt der bisherige feste Abstand erhalten. Die Kurve berechnet Stufen aus den vorhandenen Hubits, ohne die Hubits zu ändern. Vereinbarte Schwierigkeit (0, 1 oder 2) und besondere Verantwortung (0 oder 1) lassen sich in der Aufgabenplanung eintragen; sie zählen nur auf Wunsch je Stufe 25 % zusätzliche Zeit. Bereits gebuchte Hubits behalten ihre Bewertungsbasis.

**Hubits und Punkte.** Eine Aufgabe mit 15 geplanten Minuten bringt bei Zeitgewichtung 3 Hubits. Bei fester Vergabe bringt sie den eingestellten Wert (standardmäßig 1 Hubit; zum Beispiel 25 Hubits). Legt ihr für diese Aufgabe 20 Belohnungspunkte fest, stehen diese separat im Shop zur Verfügung. Beim Einlösen bleiben die Hubits erhalten. Beim Wiederöffnen entfällt die Gutschrift der betreffenden Ausführung. Ein bereits ausgegebener Betrag bleibt in der Historie. Neue Punkte gleichen einen Fehlbetrag aus. Das Profil übernimmt den bisher verdienten Bruttowert aus alten Aufgaben und Wochenarchiven. Der verfügbare Kontostand wird nicht in Hubits umgerechnet.

**Wie zählen kurze Aufgaben?** Wenn ihr Zeiten bündelt, ergeben zehn Aufgaben zu je einer Minute für dieselbe Person am selben Tag zusammen 2 Hubits. Ohne Bündelung ergeben sie 10 Hubits. Mit beiden optionalen Zuschlägen zählt eine Vertretung mit hoher Priorität und 20 Minuten als 30 Minuten, also 6 Hubits. Feste Hubits ignorieren diese Regeln. Die Ansicht „Gutschriften je Aufgabe“ nennt bis zu 100 Einträge aus gespeicherten Wochen. Beim Bündeln kann eine einzelne Aufgabe 0 Hubits hinzufügen. Die Tageszeit zählt trotzdem mit.

**Profil und Sichtbarkeit.** Wähle ein Foto oder ein Symbol. Ab den Stufen 1, 2, 5, 10, 20 und 50 sind Haus, Blatt, Berg, Stern, Krone und Kompass verfügbar. Wähle ein erreichtes Abzeichen für dein Profil. Daten zu persönlichen Erfolgen bleiben in deiner Ansicht. Nur der freiwillige Vergleich zeigt anderen teilnehmenden Erwachsenen deinen Namen und den Zielanteil.

**Abzeichen.** Jedes Abzeichen hat ein eigenes Bild. Die Form zeigt, worum es geht: Aufgaben sind rund und gewellt, Küche ist ein Kreis, Vorrat und Einkauf eine Kiste, Zuhause ein Haus und Gemeinsames ein Sechseck. Die Farbe zeigt, wie selten es ist. Unter **Zuletzt erreicht** stehen die neuesten Abzeichen, unter **Als Nächstes** die, bei denen nicht mehr viel fehlt. Der Rand füllt sich mit dem Fortschritt. **Alle Abzeichen** zeigt die ganze Sammlung und was dafür nötig ist. Kinder sehen ihre eigenen Abzeichen in ihrer Ansicht unter **Alle meine Abzeichen**. Für die Startseite gibt es das Widget **Letzte Erfolge**.

![Abzeichen im Fortschritt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-badges.png)

**Weitere Ziele.** Du kannst ein eigenes Abzeichen benennen und eine laufende persönliche Mission ersetzen. Das alte Ziel endet erst, wenn das neue gespeichert ist. Lokale Vorschläge verwenden offene Aufgaben und berücksichtigen Abwesenheiten. Für Küche, Einkauf und Wartung zählt der gemeinsame Haushalt. Es zählen Erstkochdaten unterschiedlicher Rezepte, Kalendertage mit Essensplan oder Vorratsverbrauch und erfasste Wartungsabschlüsse. Eine vollständig abgehakte Einkaufsliste zählt pro Kalendertag höchstens einmal. Erneutes Öffnen und Abhaken derselben Liste erzeugt keinen weiteren Eintrag; das anschließende Leeren entfernt den Erfolg nicht. Aufgaben zählen am tatsächlichen Abschlusstag, bei Altdaten ohne Abschlussdatum am geplanten Tag. Die Daten müssen im Zeitraum liegen. Diese Ziele haben keinen Raumfilter.

**Belohnungskatalog.** Typ und Zeitraum beschreiben eine Vereinbarung auf dem jeweiligen Konto. Anfangs- und Enddatum zählen mit. Ohne Datum gilt keine zeitliche Grenze. Einträge der Art Familie übertragen keine Punkte zwischen Konten. Profil- und Avatarangebote schalten keine Rechte frei. In der entsperrten Benutzerverwaltung können Admins einem verknüpften Erwachsenenkonto gemeinsam vereinbarte Angebote mit oder ohne Freigabe zuweisen. Bei einer Freigabe wählt das Mitglied Anfragen oder Zurückziehen. Die Punkte werden erst bei Genehmigung abgezogen. Admins sehen dabei lediglich ihre verwalteten Angebote und Anfragen, nicht den übrigen persönlichen Shop oder das Guthaben. Berechtigte Admins können das Guthaben mit Begründung korrigieren. Das eigene Guthaben korrigierst du unter **Einstellungen → Allgemein → Haushalt → Fortschritt & Hubits**. Anfragen werden mit der Haushaltssicherung gespeichert. Beim Wiederherstellen werden noch offene Anfragen zurückgezogen, damit keine Freigabe versehentlich wiederholt wird.

**Belohnungen, die ein Gerät schalten.** Administratoren können eine Belohnung mit einem Fernseher, einer Konsole an einer smarten Steckdose oder einer Lampe verbinden, zum Beispiel „30 Minuten Fernsehen“. Öffne **Benutzer & Geräte → die Person → Kinder-Belohnungswelt verwalten** (bei Erwachsenen **Gemeinsame Belohnungen verwalten**), wähle das Gerät unter **Schaltet ein Gerät frei** und trage die Minuten ein. Das Kind fragt die Belohnung an, du gibst sie frei, und das Gerät geht an. Nach der Zeit geht es von selbst wieder aus, auch nach einem Neustart von Home Assistant. Alle Beteiligten sehen die Restzeit, und du kannst sie mit **Jetzt beenden** früher beenden. Ist das Gerät nicht erreichbar, wird die Freigabe abgelehnt und es gehen keine Punkte verloren. Von Hand lässt sich das Gerät weiter bedienen. Es ist also eine Vereinbarung und keine Sperre.

![Eine laufende Belohnung in der Verwaltung](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-reward-device.png)

**Gäste-WLAN als Belohnung.** Viele Router, zum Beispiel die FRITZ!Box, zeigen ihr Gäste-WLAN in Home Assistant als Schalter. Wähle ihn bei der Belohnung unter **Schaltet ein Gerät frei**, trage die Minuten ein, öffne **Ist das euer Gäste-WLAN?** und hinterlege Name und Passwort. Gibst du die Belohnung frei, geht das Gäste-WLAN an. Die Person öffnet ihre Belohnungen und tippt auf **WLAN-Zugang zeigen**. Dann sieht sie einen QR-Code für die Kamera eines anderen Geräts und das Passwort zum Kopieren. Nach der Zeit geht das WLAN aus, und die Anzeige verschwindet.

![QR-Code für das Gäste-WLAN in einer laufenden Belohnung](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-reward-wifi.png)

![Gäste-WLAN bei einer Belohnung hinterlegen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-reward-wifi-setup.png)

- **Nur ein Gäste-WLAN verwenden:** Wer das Passwort gesehen hat, kennt es auch danach. Den Zugang beendet allein der Schalter. Nimm nie das WLAN, in dem Home Assistant läuft.
- **Wer den Zugang sieht:** nur die Person, deren Belohnung gerade läuft. Auch Administratoren bekommen das hinterlegte Passwort nicht mehr angezeigt, nur den Namen.
- **Gespeichert wird lokal** in Home Assistant, einmal pro Schalter. Das Passwort steht nicht in Alltagshub-Sicherungen. Systembackups von Home Assistant können es enthalten. Verwendet keine Belohnung den Schalter mehr, wird der Zugang gelöscht. Archivierte Belohnungen zählen dabei noch mit.
- **Ändern oder entfernen:** Öffne die Belohnung mit **Bearbeiten**. Leere Felder lassen den Zugang, wie er ist.

**Rückmeldungen.** Aktiviere Hinweise im Profil. Bei wöchentlicher Begrenzung gilt diese pro Sitzung und Kalenderwoche. Ruhezeiten unterdrücken Hinweise anhand der Home-Assistant-Zeitzone, ohne sie nachträglich einzublenden. Für persönliche Ereignisse sind die Haushaltsfreigabe im Familienspiel und zusätzlich deine eigene Zustimmung nötig. Die Diese Ereignisse enthalten keine Namen oder Titel. Nur das getrennte Ereignis für eingelöste Belohnungen enthält sie, und nur wenn eine Administratorin oder ein Administrator es einschaltet. Zeitpunkt und Art bleiben in Home Assistant sichtbar. Für eine gemeinsame Mission müssen alle Beteiligten zugestimmt haben.

`alltagshub_achievement_unlocked` · `alltagshub_challenge_completed` · `alltagshub_level_up` · `alltagshub_reward_redeemed` · `alltagshub_reward_requested`

**Missionen.** Wähle eine Anzahl von Aufgaben, einen Zeitraum bis 63 Tage und optional einen Raum. Eine vereinbarte Belohnung ist eine Notiz. Es erfolgt keine automatische Buchung. Mit entsperrten Adminrechten kannst du weitere Personen einladen. Gemeinsame Missionen beginnen mit der letzten Zusage, frühestens am Startdatum. Pausen gelten für ganze Kalendertage.

**Mein Profil anpassen.** Hier kannst du die Teilnahme und die Anzeige deines Profilbildes ändern, die Serie für die aktuelle Woche pausieren und im Familienspiel saisonale Vorschläge einschalten. Feiertage aktivierst du zusätzlich. Die Wochenserie zählt vollständig erreichte Wochenziele anhand der eingestellten Aufgabenanzahl. Mit 0 gilt der Haushaltswert, mit 1 bis 100 dein persönliches Ziel. Die optionale Kulanz überbrückt nach vier erfolgreichen Wochen eine verfehlte Woche. Sie zählt nicht als Erfolg. Für die nächste Lücke brauchst du wieder vier erfolgreiche Wochen. Vollständige Urlaubswochen unterbrechen die Serie nicht. Über **Startseite anpassen** wählst du einzelne Widgets aus. Die Routinenserien zählen nur gespeicherte Wochen, in denen eine wiederkehrende Aufgabe eingeplant war. Wochen ohne Zuteilung und geschützte Zeiträume unterbrechen die Serie nicht. Neu archivierte Wochen behalten belegte Routinen und erfasste Abschlussdaten. Ältere Hubits-Archive ohne Aufgabenidentitäten bleiben neutral; fehlende Abschlussdaten werden nicht erfunden.

**Hubits und Belohnungspunkte.** Jeder Handgriff zählt. Sammle Hubits und wachse mit deinem Alltag. Hubits zeigen deinen langfristigen Fortschritt im Alltagslevel. Sie sind nicht einlösbar. Belohnungspunkte sind eine getrennte, optionale Währung. Vorhandene XP behalten ihren Wert; nur der Name ändert sich. Belohnungspunkte werden nicht automatisch umgerechnet. Technische Kennungen und gespeicherte Daten bleiben kompatibel.

**Punkte auf null setzen.** Ihr wollt neu anfangen, zum Beispiel zum neuen Schuljahr? Unter **Einstellungen → Allgemein → Haushalt → Fortschritt & Hubits → Punkte auf null setzen** wählst du eine Person oder alle, dazu Hubits und Stufe, Belohnungspunkte oder beides. Im Familienspiel lässt sich auch das Familienlevel zurücksetzen. Vorher fragt Alltagshub noch einmal nach. Aufgaben, Verlauf, Statistik, Abzeichen, Belohnungen und bereits Eingelöstes bleiben. **Zurückholen** zählt die früheren Punkte wieder mit, neu gesammelte bleiben dabei. Das können nur Administratoren in den entsperrten Einstellungen.

![Punkte auf null setzen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-points-reset.png)

**Boni.** Vereinbart einen optionalen Hubits-Bonus für ein Wochenziel (zum Beispiel 250) und für eine Erfolgsserie (zum Beispiel 100 nach sieben erfolgreichen Zeiträumen). Standardwert 0 schaltet den Bonus aus. Pro Person und Kalenderwoche gibt es höchstens einen Bonus je Art. Er erhöht keine Belohnungspunkte. Wiederöffnen kann einen aktuellen Bonus korrigieren; erneutes Erledigen erzeugt keine zusätzliche Gutschrift.

**Zeiträume und Titel.** Stelle deine Erfolgsserie auf täglich, wöchentlich oder monatlich. Tage ohne geplante Aufgabe sind bei der täglichen und monatlichen Serie neutral. Urlaub, Abwesenheit und Pausen werden berücksichtigt. Die Alltagslevel-Titel mit ihren Schwellen kannst du zentral auf Deutsch und Englisch anpassen.

**Meilensteine aus weiteren Bereichen.** Markiere Aufgaben als Morgen- oder Abendroutine. Bestätige eine Vorratsinventur erst nach Prüfung aller angezeigten Bestände am gewählten Lagerort. Es zählt maximal ein Inventurtag. Koch- und Wartungsabschlüsse sowie belegte Projektabschlüsse können Missionen erfüllen. Geplante Reste und tatsächliche Verwendung zählen getrennt. Bestätige „Reste verwendet“ am vergangenen oder heutigen Planeintrag, wenn du die Reste tatsächlich verwendet hast. Ein vollständig geplanter Wochenplan wird beim Speichern erfasst. Belegte vollständig erledigte gemeinsame Raumwochen und gemeinsame Wochenziele bleiben beim Archivieren erhalten. Auch das tatsächliche Erreichen des persönlichen Wochenziels wird mit Datum archiviert. Private Meilensteine für Sparziele, Budgets und ausdrücklich bestätigte Monatsprüfungen stehen nur der Person zur Verfügung, der das Finanzbuch gehört. Sie lösen keine Haushalts-Hubits oder HA-Ereignisse aus.

**Missionen und Profile.** Wähle Tag, Woche, Monat, Saison oder einen individuellen Zeitraum bis 366 Tage. Berechtigte Adminpersonen können Teilnehmende einladen und einen Gesamtbonus in Hubits und optionalen Belohnungspunkten festlegen. Der Betrag wird unter allen bestätigten Teilnehmenden aufgeteilt. Eigenes Abzeichen, Beschreibung, Seltenheit und verborgene Darstellung sind optional. Erneut startbare Missionen können nach dem Erfolg in einem neuen, nicht überlappenden Zeitraum wiederholt werden. Gemeinsame Wiederholungen benötigen neue Zusagen. Im verwalteten Belohnungskatalog kannst du mehrere Zielpersonen auswählen. Jede erhält dasselbe Angebot, löst es aus dem eigenen Guthaben ein und kann separat verwaltet werden. Kinder brauchen immer eine Freigabe. In der Demo kannst du unter Familienorganisation das Kinderdashboard mit fiktiven Aufgaben, Avatar-Auswahl, Einladungen und Belohnungsanfragen ausprobieren. Alle Änderungen bleiben in der Demo. Saisonale Vorschläge können pro Ereignis deaktiviert werden. Kosmetische Belohnungen schalten ein Avatar-Symbol oder den Polarlicht-Rahmen frei; sie ändern keine Berechtigungen.

**Benachrichtigungen.** Aktiviere optional im persönlichen Profil die Meldung über den zuvor eingerichteten Companion-App-Erinnerungsdienst. Meldungen können einen Alltagslevel-Aufstieg, eine abgeschlossene Mission, ein Wochenziel, einen gemeinsamen Meilenstein oder eine neu verfügbare Belohnung ankündigen. Es werden nur neutrale Erfolgshinweise ohne Namen, Aufgabentitel oder Guthaben versendet. Ruhezeiten und Häufigkeitseinstellungen bleiben wirksam. Kein Versand bei deaktiviertem Fortschritt.

**Home Assistant.** Wenn du die Freigabe im Familienspiel aktivierst, zeigt der vorhandene Wochen-Hubits-Sensor auch die Haushaltsstufe, gemeinsame Hubits, fehlende Hubits zur nächsten Stufe, die gemeinsame Erfolgsserie und die Anzahl aktiver und abgeschlossener gemeinsamer Missionen. Missionen zählen hier nur mit Automations-Einwilligung aller Teilnehmenden. Home Assistant kann diese Werte im Verlauf speichern. Das Ereignis `alltagshub_household_milestone` enthält nur die neue Stufe. Automationen richtest du selbst ein. Unter **Einstellungen → Integrationen → Automations-Vorlagen** kannst du für einen gemeinsamen Meilenstein eine vorhandene Lichtszene oder den Benachrichtigungsdienst deiner Companion App auswählen. Die YAML-Vorschau enthält standardmäßig eine Zeitbedingung von 07:00 bis 22:00 Uhr. Erst wenn du sie in HA selbst übernimmst, entsteht eine Automation.

![Mein Fortschritt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-progress-mobile.png)

![Persönliche Einstellungen für Fortschritt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-profile-settings.png)

![Neue Mission mit Zeitraum und Ziel](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-mission-editor.png)

![Widgets für Fortschritt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-progress-studio.png)

![Erfolgswelt – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-challenges.png)
![Belohnungen – Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-rewards.png)

## 10. Familie und Finanzen

### Familienkreise

Aktiviere den Familienbereich. Unter **Familie → Familienkreise** legst du getrennte Kreise für verschiedene Haushalte oder Betreuungspersonen an. Jeder Kreis hat ein eigenes Kontaktbuch, Nachrichten, Dokumente und Countdowns. Eine bestehende Familienprofilfreigabe gibt keinen Zugriff auf einen Kreis.

1. Öffne **Mitglieder** und wähle ein bestehendes HA-Konto. Nur die Person, die den Kreis angelegt hat, kann Zugänge erteilen und entziehen. Ein Besuch endet zum gewählten Zeitpunkt, spätestens nach 90 Tagen. Das eingegebene Ende gilt in der Zeitzone deines Geräts. Die HA-Gastrolle kann früher ablaufen. Eine Einladung nimmt einem bestehenden HA-Konto keine anderen Rechte.
2. Gäste sehen Kontakte, Nachrichten und Termine des ganzen Kreises und können Nachrichten als gelesen bestätigen. Teile bei Bedarf nur einen eigenen Betreuungskreis. Lesebestätigungen erfolgen ausdrücklich. Der Absender sieht Namen und Zeitpunkt. Unter **Countdowns** zählen Ereignisse bis zum Datum, Geburtstage wiederholen sich jährlich.
3. **Dokumente** sind Vollmitgliedern vorbehalten. Wähle JPG, PNG oder PDF bis 512 KiB und ein eigenes Passwort mit mindestens zwölf Zeichen. Der Browser verschlüsselt den Inhalt vor der Übertragung. Verwende HTTPS und teile das Passwort getrennt. Titel bleiben sichtbar. Kein Zurücksetzen des Passworts möglich. Pro Kreis sind zehn Dateien möglich, insgesamt 50. Die Kreise liegen im privaten HA-Speicher außerhalb der Haushaltsexporte. Sichere dafür die vollständige HA-Installation.
4. Wähle ein HA-Konto mit Alltagshub-Rolle **Kind** und richte Aufstehzeit und je bis zu 16 Schritte für morgens und abends ein. Das Kind öffnet **Mein Kinderdisplay**. Die Uhr verwendet die HA-Zeitzone, Schritte beginnen täglich neu. Der Vollbildmodus hängt vom Browser ab. Kinder sehen über den Kreis nur die eigene Routine. **Gemeinsame Timer** auf der Familienseite gelten für den gesamten Haushalt.

![Familienkreis](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-family-circles.png)

![Kinderdisplay](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-child-clock.png)

Die kompakte Profilauswahl zeigt die Initialen des ausgewählten Profils. Die Familienwoche folgt unmittelbar darunter. Hinweise zur gemeinsamen Vorschau sind aufklappbar; die bestehenden Zugriffsgrenzen und die ausdrücklich ausgelöste Familienübersicht bleiben unverändert.

Die Familienwoche zeigt Termine mit kompakteren Zeilen und Schnellaktionen. Der gemeinsame Überblick bleibt ausschließlich auf ausdrücklichen Abruf und freigegebene Profile begrenzt. Persönliche Bereiche und sensible Inhalte werden nicht zusammengeführt.

Beide Module sind standardmäßig deaktiviert. Aktivierung unter Einstellungen → Allgemein → Haushalt → Module. Anschließend eigene private Bereiche anlegen und bei Bedarf explizit an einzelne aktive HA-Benutzer freigeben. Gemeinsame Haushaltssichten erhalten keine privaten Inhalte; eingeschränkte Rollen haben keinen Zugriff.

### Familie & Organisation

Oben auf der Seite stehen alle Haushaltsmitglieder. Tippe auf eine Person, dann siehst du ihren Tag: ob sie heute weg, krank, frei oder im Homeoffice ist, die Schulzeit aus dem Stundenplan und ihre Aufgaben. Dort steht nur, was dein Konto im Haushalt ohnehin sehen darf.

![Haushaltsmitglieder auf der Seite Familie](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-family-members.png)

Hinter den Mitgliedern folgen die privaten Profile, zum Beispiel für ein Haustier oder ein Baby. Heißt ein Profil genauso wie ein Haushaltsmitglied, gehört es zu dieser Person: Es bekommt keinen eigenen Kreis, seine Termine und Notizen stehen unter dem Tag. Es bleibt privat und ist nur für dich und freigegebene Personen sichtbar. Fehlt es noch, legst du es über **Privates Profil anlegen** an, der Name ist dann schon eingetragen.

Für ein Profil ohne passendes Mitglied öffne Haushalt → Familie & Organisation und wähle **Privates Profil** oder **Weiteres privates Profil**. Lege einen Namen und den passenden Profiltyp fest. Das Geburtsdatum ist optional. Über die Kreise wählst du den Bereich aus; **Private Termine** zeigt die geladenen Termine der nächsten sieben Tage. Notiz, Packliste und Übergabe öffnen jeweils einen Entwurf. Auf einem Standardgerät lädt **Freigegebene Profile anzeigen** auf Wunsch eine begrenzte Übersicht über bis zu acht zugängliche nichtpersönliche Profile (maximal 40 Termine). Persönliche Bereiche, Notizen und Gesundheitsprotokolle werden nicht zusammengeführt; nur Termintitel, Profilname und Zeitpunkt erscheinen, keine KI-Übertragung. Die Vorschau wird beim Verlassen bzw. Ausblenden der App verworfen. Bestehende Babyprofile bleiben erhalten und können später auf einen anderen nichtpersönlichen Profiltyp umgestellt werden.

| Profiltyp | Verwendung |
| --- | --- |
| Baby | Pflege, Windeln, Fläschchen, Stillen, Schlaf, Entwicklung und Packlisten. |
| Kind | Termine, Routinen, Ferienbetreuung, Notizen und Aufgaben. Für die Schule gibt es die eigene Seite [Schule & Uni](#schule--uni). |
| Erwachsene / Eltern / Angehörige | Betreuungstermine, Routinen, organisatorische Notizen und Aufgaben. |
| Gemeinsame Familie | Gemeinsame Termine und Aufgaben mit ausdrücklich freigegebenen Personen. |
| Nur ich (privat) | Eigene To-dos und Termine. Keine Freigabe und keine Umwandlung in einen gemeinsamen Bereich. |

**Schuleinträge von früher:** Noten, Klassenarbeiten und Hausaufgaben, die du schon in einem Kinderprofil erfasst hast, bleiben dort und lassen sich weiter bearbeiten. Neue legst du unter **Schule & Uni** an. Ist der Bereich ausgeschaltet, kannst du sie in Profilen mit solchen Einträgen auch weiterhin hier ergänzen. Die letzten 20 Noten erscheinen in der Übersicht, ältere im filterbaren Verlauf.

**To-dos:** Über Aufgabe einen Titel und eine Fälligkeit erfassen. Die Übersicht zeigt offene und überfällige Aufgaben. Mit Abhaken erledigen und bei Bedarf über den Verlauf wieder öffnen. Die ersten 20 offenen Aufgaben werden direkt angezeigt.

**Termine:** Familien- oder Betreuungstermin anlegen und Datum/Uhrzeit erfassen. Die nächsten zwölf Termine erscheinen in der Übersicht. Routinen können täglich oder wöchentlich wiederholt werden. 

**Verknüpfte HA-Kalender:** Wähle im Familienprofil bis zu 20 Kalender, auf die dein HA-Konto Leseberechtigung hat. Aktiviere auf Wunsch das automatische Laden beim Öffnen. Termine der laufenden und nächsten Woche werden bei geöffneter Ansicht nach Ablauf von fünf Minuten erneut geladen; abgelaufene Termine werden ausgeblendet und Überschneidungen dedupliziert. Die Auswahl wird lokal je Konto und Profil gespeichert, die Kalenderinhalte nicht. Andere Profilmitglieder sehen die Kalenderinhalte nur mit ihren eigenen Kalenderberechtigungen. Über **Als Entwurf übernehmen** kannst du einen Termin gezielt in das Profil kopieren. Prüfe Titel und Zeiten, insbesondere bei ganztägigen Terminen, und speichere bewusst: Der neue Eintrag ist eigenständig und wird nicht automatisch mit dem Kalender synchronisiert. Gemeinsame Profilmitglieder können ihn danach sehen. Es werden keine Kalendertermine ohne Bestätigung dauerhaft gespeichert.

![Verknüpfte Kalender im Familienprofil](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-family-calendar-mobile.png)

**Zugriff:** Nur Eigentümer können berechtigte HA-Konten freigeben. Geteilte Profile erlauben Lesen und Schreiben; persönliche Profile sind nicht teilbar. Auch ein HA-Administrator erhält nicht allein aufgrund seiner Rolle Zugriff. Private Daten werden nicht in der gemeinsamen Haushaltsübersicht veröffentlicht. Im Familienprofil stehen Verwaltung, Zugriffsrechte, Export und Erinnerungen unter **Profil & Datenschutz**. Normale JSON-/CSV-Exporte sind unverschlüsselt; optional ist **Verschlüsselte Sicherung** verfügbar. Wiederherstellung erzeugt einen neuen Bereich ohne alte Freigaben. Daten dienen der Organisation, nicht der medizinischen Bewertung.

![Schulprofil auf dem Smartphone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-family-school-mobile.png)

![Familie & Baby – vereinfachte Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-family.png)

**Haustier im privaten Bereich:** Für Futter, Gassi, Gesundheit und Läufigkeit gibt es die eigene Seite [Haustiere](#haustiere), die der ganze Haushalt sieht. Soll etwas privat bleiben, kann ein Familienbereich weiterhin vom Typ „Haustier“ sein. Dort gibt es „Gefüttert“, „Gassi / Auslauf“, „Tierarzt“ und „Betreuung übergeben“ sowie die Übersicht „Heute versorgt“. Trägt jemand innerhalb von drei Stunden ein zweites Mal „Gefüttert“ ein, fragt Alltagshub nach. Es gibt keine medizinischen Hinweise.

**Termin aus Text:** Mit „Termin aus Text“ fügst du eine Nachricht ein, etwa aus einer Schul-E-Mail. Alltagshub liest Titel, Datum und Uhrzeit nur im Browser aus und öffnet einen Entwurf, den du prüfst und speicherst. Fehlt die Uhrzeit oder stehen mehrere Daten im Text, steht das als Hinweis über dem Entwurf. Ohne Speichern wird nichts angelegt.

**Vorbereitung als Aufgabe:** Beim Bearbeiten eines Termins legt „Vorbereitung als Aufgabe anlegen“ nach Bestätigung eine gemeinsame Aufgabe „Vorbereiten: …“ für den Vortag an. Der Titel wird dabei für den Haushalt sichtbar, Notizen bleiben privat. Gibt es die Aufgabe schon, wird keine zweite angelegt.

### Schule & Uni

Alles rund um Schule und Studium steht auf einer Seite: Stundenplan, Hausaufgaben, Klassenarbeiten und Klausuren mit Lernplan, Noten und Elternabende. Für Schule, Ausbildung und Studium: wer wann Unterricht hat, was ausfällt, was mitkommt und was für die nächste Klausur zu lernen ist. Schalte unter **Einstellungen → Allgemein → Haushalt → Module** **Schule & Uni** ein und öffne danach die Seite **Schule & Uni** im Menü.

**Früher im Familienbereich eingetragen?** Tippe auf **⋯ → Schuleinträge aus dem Familienbereich**. Regelmäßiger Unterricht wird zu einem Stundenplan, und kommende Klassenarbeiten, Hausaufgaben, Elternabende und Schultermine kommen mit. Danach sieht sie der ganze Haushalt, deshalb fragt Alltagshub vorher. Noten und Notizen bleiben privat, und das Original bleibt, wie es ist.

![Stundenplan einer Woche](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-timetable.png)

**Plan anlegen**

1. Tippe auf **+ Stundenplan** und wähle **Schule oder Ausbildung** oder **Studium**.
2. Wähle, für wen der Plan ist, und trage ein, ab wann er gilt. Mit einem Enddatum kann der Plan für das nächste Halbjahr schon bereitliegen.
3. Stelle Wochentage und Zeiten ein. Wechselnde Wochen gibt es im Rhythmus von zwei (A und B), drei oder vier Wochen.
4. Unter **⋯ → Stunden eintragen** wählst du ein Fach und tippst auf die Stunden. Farbe, Raum, Lehrkraft und alles, was an dem Tag mitkommt, gehören zum Fach.

Du hast den Plan schon? **⋯ → Tabelle einfügen** liest eine kopierte Tabelle aus Excel, Numbers oder einer Webseite. **⋯ → Kalenderdatei übernehmen** liest eine .ics-Datei, wie sie viele Hochschulen anbieten. Beides geschieht nur auf deinem Gerät. **⋯ → Plan kopieren** hilft beim nächsten Halbjahr oder für ein Geschwisterkind, **⋯ → Drucken** bringt ihn auf Papier. Wiederkehrender Unterricht aus einem Familienbereich lässt sich ebenfalls übernehmen.

**Einzelne Tage**

Tippe in der Woche auf eine Stunde oder auf **+ Änderung**: Die Stunde fällt aus, Raum oder Lehrkraft sind anders, der ganze Tag ist frei oder es steht etwas Besonderes an, etwa ein Wandertag. Der normale Plan bleibt dabei, wie er ist. Trägst du bei einer geänderten Stunde eine andere Lehrkraft ein, steht dort, wer wen vertritt, zum Beispiel „Vertretung: Frau Vogel für Herr Winter“. Das ist auch zu sehen, wenn die Lehrkräfte sonst ausgeblendet sind.

**Freie Tage für mehrere Kinder:** Ein Schließtag oder eine Fortbildung gilt oft für alle. Wähle **Ganzer Tag frei** und tippe unter **Für wen gilt das?** alle Kinder an. Beim Löschen entscheidest du, ob der Tag nur bei einem Kind oder bei allen verschwindet. Aufs Handy kommt eine Nachricht für alle zusammen.

**Elternabend, Ausflug und Projekt**

Tippe auf **+ Änderung → Schultermin**. Trage Datum, Uhrzeit, Raum und eine Notiz ein und wähle, wann Alltagshub erinnert. Der Unterricht an diesem Tag bleibt stehen. Mit **Bis** gilt der Termin für mehrere Tage, etwa für eine Projektwoche. Fällt der Unterricht aus, nimm **Besonderer Tag**. Im Studium heißt der Eintrag **Termin**.

![Schultermine über den Stunden der Woche](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-timetable-dates.png)

**Im Familienkalender**

Freie Tage, Arbeiten und Schultermine stehen auch auf der Seite **Kalender**, für alle, die den Plan sehen dürfen. Hausaufgaben und Noten gehören nicht dazu. Ein gemeinsamer freier Tag erscheint einmal mit allen Namen. Tippst du darauf, öffnet sich der Stundenplan. Schulferien und Feiertage kommen auf Wunsch von selbst, sobald unter **Kalender** eure Region steht.

**Klassenarbeiten, Klausuren und Hausaufgaben**

Unter **Arbeiten & Lernen** trägst du ein, was ansteht: Klassenarbeit, Test, mündliche Prüfung, Referat, Hausaufgabe oder Abgabe. Im Studium heißt der Bereich **Klausuren & Lernen**.

![Klassenarbeit mit Lernplan](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-timetable-tests.png)

- **Lernplan:** Schreib auf, was drankommt, ein Thema pro Zeile. Alltagshub verteilt den Stoff auf die Tage davor. Du bestimmst Lerntage, Minuten je Schritt und ob am letzten Tag alles wiederholt wird. Jeder Schritt lässt sich verschieben und abhaken.
- **Noten:** Öffne **Noten** und tippe auf **+ Note**. Trage Note oder Punkte ein und wie viel sie zählen. Gehört sie zu einer eingetragenen Arbeit, wählst du diese gleich mit aus. Alltagshub rechnet den Schnitt je Fach. Die Noten sehen nur die Person, für die der Plan ist, und wer ihn angelegt hat, solange du nichts anderes einstellst. Am Wanddisplay stehen sie nie.

**Studium**

Ein Studienplan hat Kurse statt Fächer, mit Art der Veranstaltung, ECTS und Link zum Online-Raum. Unter **Noten** siehst du die geschafften ECTS bis zum Abschluss und den nach ECTS gewichteten Schnitt. Die vorlesungsfreie Zeit trägst du als freie Tage ein.

![Studium mit Klausur und Abgabe](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-timetable-study.png)

**Sichtbarkeit und Erinnerungen**

Alles Weitere steht unter **⋯ → Angaben, Sichtbarkeit und Erinnerungen**:

- **Was zu sehen ist:** Uhrzeiten, Räume, Lehrkräfte und Pausen einzeln. In neuen Plänen ist alles an.
- **Kalender:** Mit **Freie Tage, Prüfungen und Schultermine im Familienkalender** bestimmst du, ob sie auf der Seite Kalender stehen.
- **Wer den Plan sieht:** alle im Haushalt oder nur bestimmte Personen. Pläne für alle können am Wanddisplay erscheinen und als Kalender in Home Assistant stehen, zum Beispiel für Automationen. Diesen Kalender sehen alle Konten in Home Assistant.
- **Kinder:** Ein Konto mit der Rolle Kind sieht den eigenen Plan in seiner Ansicht. Wenn du es erlaubst, trägt es Ausfälle, Hausaufgaben und Arbeiten selbst ein.
- **Erinnerungen aufs Handy:** am Abend vorher mit Beginn, Ende und was mitkommt, bei Änderungen, vor Arbeiten und wenn laut Lernplan etwas dran ist.

Wechselst du die Person, bleiben Tag und Bereich stehen. **Heute** bleibt auch weiter unten auf der Seite erreichbar.

Für die Startseite gibt es das Widget **Stundenplan**. **Morgen im Blick** nennt den Unterrichtsbeginn und was in die Tasche muss. Für ein eigenes Dashboard in Home Assistant gibt es die Karte **Stundenplan**, siehe [Eigene Dashboard-Karten](#eigene-dashboard-karten).

![Ein Schultag auf dem Handy](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-timetable-phone.png)

### Haustiere

Die Seite **Haustiere** zeigt dem ganzen Haushalt, ob Futter und Gassi erledigt sind, was bald ansteht und wie lange das Futter reicht. Schalte unter **Einstellungen → Allgemein → Haushalt → Module & Zeiterfassung** **Haustiere** ein und speichere. Oder suche in den Einstellungen nach „Hund“. Öffne danach im Menü **Haustiere** und lege mit **+ Haustier** ein Profil an. Pflicht ist nur der Name. Ein Foto kannst du jederzeit ergänzen: Tippe im Profil auf das Bild mit der kleinen Kamera. Es wird sofort gespeichert. Entfernen kannst du es unter **⋯ → Profil bearbeiten**. Das Foto wird auf deinem Gerät verkleinert, bevor es gespeichert wird.

![Haustiere mit den festen Zeiten von heute](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-pets.png)

**Heute:** Unter **Feste Zeiten** legst du fest, wann es Futter gibt, wann ihr rausgeht und welche Tablette dran ist, auf Wunsch mit letztem Tag. Wer es macht, tippt auf **Gefüttert**, **Erledigt** oder **Gegeben**. Alle sehen dann, wer es war und wann. Gab es in den letzten drei Stunden schon Futter, fragt Alltagshub nach. Mit **+ Eintrag** hältst du auch Ungeplantes und Notizen fest. Der Verlauf reicht 120 Tage zurück.

**Futtervorrat:** Trage ein, wie viel am Tag gefressen wird und wie viel da ist. Dann steht dort zum Beispiel „Reicht noch: 6 Tage“. Auf Wunsch kommt das Futter von selbst auf die Einkaufsliste, wenn es knapp wird. **Neue Packung** füllt den Vorrat auf und zählt mit Preis gleich bei den Kosten mit.

**Läufigkeit:** Diesen Bereich gibt es für Hündinnen, die nicht kastriert sind. Tippe auf **Läufigkeit hat begonnen** und wähle Heute, Gestern oder einen anderen Tag. Dann siehst du, welcher Tag heute ist und wann die Stehtage ungefähr sind. Auf der Startseite, am Wanddisplay und in der Kinderansicht steht **Bitte an der Leine lassen**, damit es auch die wissen, die nur schnell mit ihr rausgehen. Auf dem eigenen Gerät lässt sich der Hinweis ausblenden. Blutung, Anzeichen und eine Notiz kannst du für jeden Tag festhalten, nichts davon ist Pflicht. Trägst du **Lässt Rüden zu** ein, rechnet Alltagshub die Stehtage ab diesem Tag.

![Läufigkeit mit Tag, Stehtagen und Tageseintrag](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-pets-heat.png)

Danach tippst du auf **Läufigkeit ist vorbei**. Die nächste schätzt Alltagshub zuerst grob nach dem Abstand im Profil, ab der zweiten nach euren eigenen Tagen. Frühere trägst du unter **Bisherige Läufigkeiten** nach. Vier bis acht Wochen nach dem Ende erinnert dich die Seite an die Warnzeichen einer Gebärmutterentzündung. Alles hier ist eine Schätzung. Sie ersetzt keinen tierärztlichen Rat und taugt nicht dazu, eine Trächtigkeit zu verhindern.

**Gesundheit:** Impfung, Wurmkur, Zeckenschutz, Tierarzt und Fellpflege, einmalig oder mit Abstand. Nach **Erledigt** rechnet Alltagshub den nächsten Termin aus. Den richtigen Abstand kennt eure Tierarztpraxis. Darunter siehst du das Gewicht als Verlauf.

**Tierarztpraxis:** Unter **Gesundheit** trägst du mit **+ Praxis eintragen** Name, Telefon, Adresse, Öffnungszeiten und den Notdienst ein. Ein Tipp ruft an oder öffnet die Karte. Für ein weiteres Tier übernimmst du die Angaben. Sie stehen auch auf der Karte für die Betreuung.

![Tierarztpraxis eintragen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-pets-vet.png)

**Tierarzt in der Nähe:** Auf der Seite deines Tieres unter **Gesundheit** und auf jeder Reise mit Tier findest du **Tierarzt in der Nähe**. Wähle, wo gesucht wird: dein Standort jetzt, die Orte eurer Reise, euer Zuhause oder ein anderer Ort. Beim ersten Mal steht dabei, was an wen geht, und du stimmst zu. Danach reicht ein Tipp.

Oben steht die nächste Praxis, die laut ihren Öffnungszeiten offen ist, mit Entfernung in Luftlinie, **Anrufen** und **Route**. Weitere offene Praxen und solche mit unbekannten Zeiten stehen darunter und sind so beschriftet. Eure eigene Praxis und der Notdienst eurer Region bleiben immer sichtbar, auch wenn die Suche nicht klappt. **Bitte ruf vor der Fahrt an:** Öffnungszeiten können veraltet sein, und geöffnet heißt nicht, dass die Praxis Notfälle annimmt. Gefundene Praxen werden nicht gespeichert.

![Offene Tierarztpraxis in der Nähe](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-mobile-vet-nearby.png)

Eingeschaltet wird die Suche einmal von einem Admin unter **Einstellungen → Integrationen → Tierarzt in der Nähe suchen**. Vorher fragt Alltagshub nirgendwo an. Zur Wahl stehen:

- **OpenStreetMap:** ohne Konto und ohne Kosten. Bei vielen Praxen fehlen die Öffnungszeiten, dann steht dort **Öffnungszeiten unbekannt**.
- **Google Places:** meist mit Öffnungszeiten. Ihr braucht einen eigenen API-Schlüssel mit hinterlegter Abrechnung. Google kann die Suche berechnen. Jedes Suchen, Aktualisieren und Erweitern ist eine Anfrage. Setze bei Google eine Obergrenze pro Tag. Die Preise legt Google fest und kann sie ändern.

![Dienst für die Tierarztsuche wählen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-vet-settings.png)

> **Was dabei das Haus verlässt:** Nur wenn du suchst, schickt dein Home Assistant den Suchpunkt, auf etwa 100 Meter gerundet, und den Umkreis an den gewählten Dienst. Bei OpenStreetMap ist das der öffentliche Dienst Overpass. Der Dienst sieht dabei auch die Internetadresse eures Home Assistant. Schreibst du einen anderen Ort hinein, sucht OpenStreetMap diese Adresse. Namen, Tiere, Gesundheit und Reisen gehen nicht mit. Der Google-Schlüssel bleibt in Home Assistant und wird nie angezeigt. **Wo ich gerade bin** klappt nur, wenn ihr Home Assistant über https öffnet und das Gerät den Standort freigibt. Kinder, Gäste und Wanddisplays haben die Suche nicht.

![Vorsorge und Gewicht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-pets-health.png)

**Kosten:** Futter, Tierarzt, Versicherung und Zubehör für das laufende Jahr, mit dem Vorjahr zum Vergleich. Regelmäßige Zahlungen trägst du einmal ein.

**Karte für die Betreuung:** Unter dem Namen des Tieres findest du **Karte zum Teilen**, auf der Karte selbst **Teilen**, **Kopieren** und **Drucken**. Darauf stehen Futter, Gassi, Eigenheiten, Unverträglichkeiten, Tierarztpraxis und eure Nummer. Du wählst, was mit drauf soll. Chipnummer und Versicherung sind zuerst aus. Die Karte lässt sich teilen, kopieren oder drucken. Alltagshub verschickt sie nie von selbst.

![Karte für die Betreuung](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-pets-card.png)

**Erinnerungen:** Im Drei-Punkte-Menü wählst du, wer Erinnerungen aufs Handy bekommt und wofür: Futter oder Gassi noch offen, Termine, knappes Futter und Läufigkeit.

**Startseite, Wand und Kinder:** Die Karte **Haustiere** zeigt auf der Startseite ein Tier oder alle. Am Wanddisplay schaltest du **Haustiere** in den Einstellungen des Wandmodus ein und hakst mit einem Tipp ab. Kinder sehen in ihrer Ansicht nur, was heute zu tun ist, und können es abhaken. Gesundheit, Kosten und Läufigkeit sehen sie nicht, nur den Hinweis zur Leine.

**Frühere Einträge:** Habt ihr ein Tier schon im Inventar oder im privaten Familienbereich, holst du es im Drei-Punkte-Menü mit **Frühere Einträge übernehmen** auf die Seite. Das Original bleibt. Private Einträge sieht danach der ganze Haushalt, deshalb fragt Alltagshub vorher. Das geht nur mit eigenen Bereichen.

**Türknopf und Sensor:** Unter **Knöpfe und Sensoren** wählst du ein Gerät und was es einträgt, zum Beispiel ein Knopf an der Tür für „Gassi“ oder ein Sensor am Futterschrank für „Futter“. Innerhalb von 20 Minuten zählt nur das erste Mal. Das darf nur, wer Home Assistant verwaltet. Wie du eigene Automationen baust, steht unter [Home Assistant](#13-home-assistant-lovelace-und-automatisierungen).

### Zyklustagebuch

Das Zyklustagebuch gehört einer Person ganz allein. Schalte unter **Einstellungen → Module** **Zyklustagebuch** ein, öffne im Menü **Zyklus** und tippe auf **Tagebuch beginnen**.

**Beginnen:** Tippe im Kalender auf den ersten Tag deiner letzten Periode. Er darf auch Wochen zurückliegen, mit ‹ gehst du in frühere Monate. Weißt du die übliche Länge nicht genau, lass die Werte stehen. Kommt deine Periode sehr verschieden, schalte **Mein Zyklus ist unregelmäßig** ein.

**Periode eintragen:** Oben siehst du, an welchem Zyklustag du bist. Wird deine Periode erwartet, fragt Alltagshub dort, wann sie begonnen hat: **Heute**, **Gestern** oder **Anderer Tag**. Bis heute füllt es die üblichen Tage aus. Während der Periode genügt ein Tipp auf **Ja, ich blute noch** oder **Nein, sie ist vorbei**.

**Ende der Periode eintragen:** Tippe auf **Ende der Periode eintragen** und dann auf **Heute**, **Gestern** oder **Anderer Tag**. Fehlende Tage davor werden ergänzt, zu viel eingetragene Tage danach wieder entfernt. Du kannst auch im Kalender den Tag antippen und dort **Das war der letzte Tag der Periode** wählen. Bis zwei Wochen danach steht dort die Zeile **Letzte Periode** mit Beginn und Ende, daneben **Ändern**. Für ältere Perioden findest du **Ende ändern** in der **Auswertung** unter **Deine Zyklen** hinter den drei Punkten.

In der übrigen Zeit steht oben **Beginn der Periode eintragen**. Stimmt ein Tag nicht, tippe ihn im Kalender an und ändere ihn.

**Wie es dir geht:** Tippe im Kalender auf einen Tag oder blättere mit den Pfeilen. Befinden und Blutung stehen immer offen, mit einem Satz dazu, was die gewählte Stärke bedeutet. Ab **Leicht** zählt der Tag zur Periode, Schmierblutungen zählen nicht. Stimmung, Beschwerden, Energie, Schlaf und Notiz klappst du bei Bedarf auf. Bei Beschwerden wählst du erst, was du spürst, und darunter, wie stark. Nichts davon ist Pflicht. In den Einstellungen der Seite wählst du, ob auch Intimes, Aufwachtemperatur, Zervixschleim und Tests erscheinen. Frühere Perioden trägst du unter **Auswertung** nach: erster Tag, letzter Tag, fertig.

![Tageseintrag mit Befinden, Blutung und Beschwerden](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-cycle-day.png)

**Schätzung:** Aus deinen Einträgen schätzt Alltagshub die nächste Periode, mit frühestem und spätestem Tag. Es nimmt dafür die mittlere Länge deiner letzten sechs Zyklen. Ein einzelner Ausreißer verschiebt sie kaum. Dein kürzester und dein längster Zyklus bestimmen, wie groß die Spanne ist. Sind deine Zyklen verschieden lang, siehst du statt eines einzelnen Datums den Zeitraum, und im Kalender sind die möglichen Tage markiert. Ist ein Zyklus ungefähr doppelt so lang wie sonst, wurde vermutlich eine Periode vergessen, und er zählt nicht mit. Unter **So entsteht die Schätzung** stehen deine eigenen Zahlen. Bis drei Zyklen eingetragen sind, rechnet Alltagshub mit deiner Angabe.

Wenn du magst, zeigt es auch fruchtbare Tage. Das sind grobe Schätzungen. Sie eignen sich nicht zur Verhütung und ersetzen keinen ärztlichen Rat. Für Schwangerschaft und Pausen lässt du die Schätzung ruhen.

![Zyklustagebuch mit Kalender und Tageseintrag](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-cycle.png)

**Auswertung:** Hier siehst du, an welchen Zyklustagen es dir gut oder schlecht geht, welche Beschwerden öfter vorkommen und wie lang deine Zyklen waren. War etwas ungewöhnlich, lässt du einzelne Zyklen nicht mitzählen. Alles lässt sich als Tabelle (CSV) speichern, zum Beispiel für die Arztpraxis.

![An welchen Tagen im Zyklus es dir wie geht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-cycle-evaluation.png)

**Teilen:** Im Drei-Punkte-Menü unter **Teilen** wählst du für jede Person, was sie sehen darf: deine Periode mit Schätzung, fruchtbare Tage, dein Befinden oder deine Beschwerden. Eine Vorschau zeigt genau, was bei der Person ankommt. Auf Wunsch bekommt sie kurz vor der erwarteten Periode Bescheid aufs Handy. Notizen, Intimes, Temperatur, Zervixschleim und Tests werden nie geteilt, und mit **Diesen Tag für mich behalten** bleibt ein ganzer Tag außen vor. Eine Freigabe beendest du jederzeit.

![Für jede Person einzeln wählen, was sie sieht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-cycle-share.png)

**Aus anderer App übernehmen:** Wähle im Drei-Punkte-Menü **Aus anderer App übernehmen** und dann die Datei. Gelesen werden der Export von Apple Health, Dateien von Clue und Flo, CSV-Tabellen von drip. und anderen Apps sowie die eigene Tabelle von Alltagshub. Du kannst die Tage deiner Perioden auch einfach einfügen, eine Zeile je Periode. Die Datei bleibt auf deinem Gerät, nur die gefundenen Tage gehen an euren Home Assistant. Vorher siehst du, was gefunden wurde. Was du schon eingetragen hast, bleibt. Mit echten Exporten von Clue, Flo und Apple Health ist das noch nicht geprüft. Wird deine Datei nicht erkannt, füge die Tage ein und melde es gern auf GitHub, ohne deine Datei anzuhängen.

![Vorschau vor dem Übernehmen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-cycle-import.png)

**Daten löschen:** Im Drei-Punkte-Menü unter **Daten löschen** wählst du, was weg soll, zum Beispiel nur Beschwerden oder Notizen, und aus welcher Zeit. Einen einzelnen Tag löschst du unter seinem Eintrag, eine einzelne Periode über die drei Punkte in der Auswertung. **Tagebuch löschen** entfernt alles samt Freigaben und PIN.

**Schutz:** Ohne Freigabe sieht in Alltagshub niemand etwas, auch nicht, wer den Haushalt verwaltet. Mit einer PIN bleibt das Tagebuch zu, wenn jemand anderes dein Handy in der Hand hat. Hast du sie vergessen, wird sie nach 24 Stunden entfernt, und du siehst einen Hinweis darauf. Das Tagebuch liegt nur auf eurem Home Assistant, ist nicht in der Haushalts-Sicherung von Alltagshub und geht an keine KI. Eine Grenze bleibt: Wer Zugriff auf den Home-Assistant-Server oder dessen vollständige Sicherungen hat, könnte die Daten dort lesen.

### Reisen & Packlisten

Für Urlaub, Wochenende oder Klassenfahrt: Wer kommt mit, was muss in den Koffer, was ist vorher zu tun. Schalte unter **Einstellungen → Module** **Reisen & Packlisten** ein und öffne die Seite im Menü unter **Arbeit, Schule & Reisen**.

**Reise anlegen:** Tippe auf **+ Reise**. Name oder Ort, Zeitraum und wer mitkommt genügen. Alles andere kann warten: Unterkunft, Reiseart und Wetter, Packliste und Erinnerung klappst du nur auf, wenn du sie gleich eintragen willst. Unter **Was zu Hause passiert** siehst du vor dem Speichern, was sich ändert: Wer verreist ist, bekommt keine Aufgaben, wird beim Essen nicht mitgezählt, und Homeoffice-Tage entfallen.

Aus deinen Angaben macht Alltagshub einen Vorschlag für jede Person: Menge an Kleidung nach der Zahl der Nächte, Badesachen am Meer, Reisebett fürs Baby, Futter für den Hund, Mückenschutz nur in der warmen Zeit. Fahren Hund oder Katze mit, stehen sie mit Bild bei euch und haben ihre eigenen Sachen auf der Liste. Änderst du Reiseart oder Wetter später, passt du die Liste mit **Packliste anpassen** an. Ohne **Passende Dinge vorschlagen** beginnst du mit einer leeren Liste.

![Reise mit Packliste für jede Person](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trips.png)

**Nicht bei null anfangen:** Oben im Formular übernimmst du eine mehrtägige Reise **aus einem Kalender**, offene Punkte **aus einer To-do-Liste** in Home Assistant, eine frühere Reise oder eine eigene Vorlage.

**Mehrere Reisen:** Tippe oben auf den Namen der Reise. In **Eure Reisen** wechselst du zu einer anderen, geplant oder schon vorbei. Urlaub, für den noch eine Packliste fehlt, steht ebenfalls dort.

**Als Nächstes:** Ganz oben stehen höchstens drei Dinge, die jetzt dran sind: eine Zahlung vor der Reise, dann Vorbereitung und Packen, unterwegs der nächste Halt mit Route und Schlüssel, danach Kaution, Reisekasse und die Packliste für das nächste Mal. Du siehst nur, was du auch sehen darfst.

![Was als Nächstes ansteht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-next.png)

![Reise anlegen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-form.png)

**So ist die Reiseseite aufgebaut:** Oben siehst du, wie weit ihr mit **Vorbereitung**, **Packen** und **Abfahrt** seid. Darunter steht links der **Reiseverlauf** wie ein Fahrplan: zu Hause losfahren, jeder Halt mit Uhrzeit, der Weg dazwischen, wieder zu Hause. Rechts steht die Packliste, unter dem Verlauf folgen Zahlungen und Reisekasse. Auf dem Handy wechselst du mit **Packliste**, **Verlauf** und **Kosten**.

![Reiseverlauf einer Rundreise neben der Packliste](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-course.png)

**Zwischenstopps und Rundreisen:** Ihr fahrt einen Tag früher los und übernachtet unterwegs? Tippe auf **+ Zwischenstopp** und wähle **Hinweg**, **Unterwegs** oder **Rückweg**. Die Tage sind dann schon eingetragen, und die Reise wird von selbst länger. Jeder Halt hat eine eigene Adresse, Karte, Uhrzeiten, Kontakt und Route. Ein Halt ohne Übernachtung geht auch, Ankunft und Weiterfahrt sind dann am selben Tag. Verschiebst du die Reise, wandern die Zwischenstopps mit. Unter den drei Punkten des Verlaufs öffnest du die **Ganze Strecke in Google Maps**.

**Mietwagen, Räder und mehr:** Trag ein, was ihr mietet, bei wem, wo und wann ihr es abholt und zurückgebt. Es steht dann an der passenden Stelle im Verlauf und im Kalender eurer Reisen. Am Abend davor erinnert euch Alltagshub. Führerschein, Kreditkarte für die Kaution oder Helm kommen auf die Packliste.

**Adresse und Karte:** Unter **Wo schlaft ihr?** trägst du Unterkunft und genaue Adresse ein. **Auf der Karte finden** sucht die Stelle. Gibt es mehrere Treffer, wählst du den richtigen aus. Auf der Reiseseite siehst du dann die Karte mit der Stelle. Schon angelegte Reisen ergänzt du mit **Adresse eintragen**.

**Check-in und Check-out:** Trag ein, ab wann ihr hineinkönnt und bis wann ihr hinausmüsst. Beides steht groß auf der Reiseseite, ein Tipp darauf ändert es. Unter **Kontakt und Buchung** ist Platz für den Namen des Anbieters, Telefon, E-Mail, seine Adresse (zum Beispiel für die Schlüsselübergabe), Buchungsnummer und Link. Telefonnummer und E-Mail öffnest du mit einem Tipp.

**Wann losfahren?** Mit **Abfahrt berechnen** rechnet Alltagshub von eurer Ankunft zurück: Fahrzeit mit dem Verkehr zu dieser Stunde, Pausen und Puffer. Beginnen oder enden an dem Tag Ferien, ist Feiertag oder Ferienwochenende, kommt mehr Puffer dazu, und der Grund steht dabei. Bei mehreren Halten rechnet Alltagshub jeden Abschnitt einzeln. Für die Rückfahrt rechnet er vom Check-out aus und sagt, wann ihr ungefähr zu Hause seid. **Als Abfahrt übernehmen** trägt die Zeit bei der Reise ein.

- Liegt die Reise mehr als eine Woche in der Zukunft, zählt der übliche Verkehr an diesem Wochentag. In der Woche davor wird es genauer, und am Reisetag siehst du auch, wann ihr ankommt, wenn ihr jetzt losfahrt.
- Dafür brauchst du die kostenlose Integration **Waze Travel Time** in Home Assistant, ein Konto ist nicht nötig. Admins richten sie mit **Waze einrichten** direkt von der Reiseseite aus ein. Welche Strecke du dabei angibst, spielt keine Rolle, Alltagshub fragt für jede Reise selbst.
- Es bleibt eine Schätzung. Schau vor der Abfahrt noch einmal nach.

![Check-in, Kontakt und Abfahrtszeit einer Reise](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-drive.png)

**Route starten:** Beim nächsten Halt öffnet ein Knopf die Route in deiner Karten-App. Unter **Andere Karten-App** stehen die übrigen: **Google Maps**, **Apple Karten** und bei Reisen mit dem Auto **Waze**. Alltagshub merkt sich auf diesem Gerät, welche du zuletzt genommen hast. Die Route zu jedem anderen Halt und nach Hause öffnest du über seine drei Punkte. Ohne Adresse führt sie zum Ort. An Reisetagen steht der Knopf für den nächsten Abschnitt auch im Widget auf der Startseite. Mit **Abfahrt um** hältst du fest, wann es losgeht.

**Schlüssel und Zugang:** Für jede Unterkunft trägst du ein, wo der Schlüssel ist, und auf Wunsch den Code der Schlüsselbox. Der Code bleibt verdeckt, bis du auf **Code zeigen** tippst. Nach 15 Sekunden oder wenn du die Seite verlässt, ist er wieder verdeckt. Ihn sehen nur Erwachsene, die mitfahren, und Admins. Im Kalender, in Mitteilungen, im Ausdruck, in Vorlagen, auf dem Wanddisplay, in der Kinderansicht und in der Sicherung von Alltagshub steht er nie. Eine Woche nach der Reise wird er gelöscht.

> Der Code liegt wie alle Daten auf deinem Home Assistant. Wer Zugriff auf den Server oder seine vollständigen Sicherungen hat, könnte ihn dort lesen.

![Schlüssel und Zugang mit verdecktem Code](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-access.png)

> **Was dabei das Haus verlässt:** Erst wenn du auf **Auf der Karte finden** oder **Auf der Karte zeigen** tippst, schickt dein Home Assistant diese eine Adresse an OpenStreetMap. Die Kartenbilder lädt ebenfalls dein Home Assistant, nicht dein Handy. Dabei erfährt OpenStreetMap den gezeigten Ausschnitt. Google, Apple oder Waze bekommen das Ziel erst, wenn du dort die Route öffnest. Schaltest du **Abfahrt berechnen** ein, fragt dein Home Assistant bei Waze nach der Fahrzeit. Waze bekommt dafür nur euer Zuhause, eure Stationen und die Uhrzeit, keine Namen und keine Buchung. Ohne Suche und ohne Berechnung bleibt die Adresse bei dir. Kinder und Wanddisplay sehen weder Adresse noch Buchung. Im Kalender `calendar.alltagshub_reisen` steht die Adresse als Ort.

**Zahlungen:** Anzahlung, Restzahlung, Kaution oder etwas, das ihr vor Ort bezahlt: Mit **+ Zahlung** trägst du Betrag und Termin ein. Oben stehen **Noch offen**, **Bezahlt** und **Gesamt**. Drei Tage und am Abend vor dem Termin bekommen die Erwachsenen, die mitfahren, eine Mitteilung, und noch einmal, wenn etwas überfällig ist. **Als bezahlt markieren** fragt, wer an welchem Tag bezahlt hat. Bei einer Abbuchung heißt der Knopf **Abbuchung bestätigen**. Ist die Reisekasse oder die gemeinsame Kasse an, teilt Alltagshub den Betrag auf Wunsch auf. Hast du dich vertan, holt **Wieder als offen markieren** im Menü die Zahlung zurück.

**Heute fällig?** Dann steht die Zahlung auch bei den Aufgaben: auf der Seite **Aufgaben** unter **Heute** oder **Überfällig** und auf der Startseite. Du siehst Betrag, Reise und Termin und hakst sie direkt dort ab. Ein Tipp auf den Namen öffnet die Zahlung auf der Reise. Sie steht bei den Erwachsenen, die mitfahren. Fahren nur Kinder, zum Beispiel auf Klassenfahrt, sehen sie alle Erwachsenen. Kinder und Wanddisplays bekommen sie nie.

![Fällige Zahlung bei den Aufgaben](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-due.png)

**Kaution zurück:** Ist die Reise vorbei, fragt Alltagshub nach der Kaution. Trag ein, wie viel zurückkam. Fehlt noch etwas, bleibt der Rest offen. Wurde etwas einbehalten, setzt du den Haken und schreibst auf Wunsch dazu, wofür. Nur dieser Teil zählt als Ausgabe.

![Kaution zurück mit einbehaltenem Teil](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-deposit.png)

**Wie wird bezahlt?** Wähle **Auf Rechnung**, **Automatische Abbuchung**, **Karte**, **PayPal** oder **Bar**. Danach richten sich die Mitteilungen: Bei einer Abbuchung sagt dir Alltagshub am Abend vorher, dass das Geld abgebucht wird, und fragt danach, ob es geklappt hat. Bei Barzahlung denkt es ans Bargeld.

**Rechnung hochladen:** Lade unter **+ Zahlung** ein PDF oder ein Foto hoch. Alltagshub liest Betrag, Termin, IBAN und Verwendungszweck heraus und trägt sie ein. Stehen Anzahlung und Restzahlung auf einer Rechnung, kannst du beide auf einmal übernehmen. Schau die Werte vor dem Speichern kurz an. Je Zahlung passen drei Dateien mit höchstens 2,5 MB. Sie liegen im Medienordner von Home Assistant und hängen an der Zahlung. Du kannst sie jederzeit öffnen, teilen oder löschen.

![Eine Rechnung wird ausgelesen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-invoice.png)

**Überweisen:** Steht eine IBAN dabei, öffnet **Überweisen** alle Angaben zum Kopieren und einen QR-Code, den viele Banking-Apps lesen. Alltagshub überweist nie selbst. Den QR-Code gibt es nur für Beträge in Euro. Der Betrag bleibt offen, bis du die Zahlung bestätigst. Den QR-Code zu öffnen zählt nicht als bezahlt.

![Angaben und QR-Code für die Überweisung](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-transfer.png)

Fotos liest dein Gerät, PDF-Dateien liest dein Home Assistant. Nichts davon geht ins Internet. Rechnungen und Bankdaten sehen nur Erwachsene, keine Kinder, Gäste oder Wanddisplays.

**Reisekasse:** Mit **Reisekasse einschalten** teilt ihr die Ausgaben unterwegs durch alle, die mitfahren. Freunde und Verwandte ohne Konto trägst du unter **Wer fährt noch mit?** einfach mit Namen ein. Bei jeder **+ Ausgabe** wählst du, wer bezahlt hat und für wen es war. Alltagshub rechnet aus, wer wem noch etwas gibt, mit möglichst wenigen Zahlungen. **Erledigt** trägt eine Rückzahlung ein. **Abrechnung teilen** unter den drei Punkten schickt den Stand als Text an eure Freunde.

- **Unser Haushalt rechnet zusammen ab** zeigt für euch einen gemeinsamen Betrag. Schalte es aus, wenn ihr auch untereinander abrechnen wollt.
- Die Reisekasse gehört nur zu dieser Reise und ist getrennt von der **Gemeinsamen Kasse** eures Haushalts. Kinder und Wanddisplay sehen keine Beträge.
- Schaltest du sie aus, bleiben die Ausgaben gespeichert, bis du sie wieder einschaltest oder die Reise löschst.

![Zahlungen und Reisekasse auf dem Handy](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-phone-money.png)

Kartenbilder gibt es ab Home Assistant 2026.12. Mit einer älteren Version siehst du statt der Karte einen Hinweis, Adresse und Route funktionieren trotzdem.

**Die vier Schritte:** **Vorbereitung** (Ausweise prüfen, Nachbarn Bescheid geben), **Packen**, **Abfahrt** (Fenster zu, Schlüssel mit) und **Danach** (auspacken, Kühlschrank füllen). Mit **Nur offene** siehst du, was noch fehlt. Was ihr noch kaufen müsst, setzt du über die drei Punkte **auf die Einkaufsliste**.

**Nur ich, Gemeinsam, Alle:** Beim Packen siehst du zuerst deine eigenen Sachen. Unter **Gemeinsam** steht, was alle brauchen, unter **Alle** filterst du nach Person. Bei Gemeinsamem tippst du auf **Ich übernehme**, dann steht dein Name dabei. Eingepackt ist es erst mit dem Haken. Der Eintrag bleibt dabei auf der gemeinsamen Liste, und jede andere Person kann ihn trotzdem abhaken.

![Gemeinsame Sachen und wer sich kümmert](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-shared.png)

**Fehlt noch etwas?** **+ Sache hinzufügen** öffnet ein Fenster und fragt der Reihe nach: Was, für wen und wie viele? Mehrere Dinge trennst du mit einem Komma. Mit **Hinzufügen und weiter** bleibt das Fenster für das Nächste offen.

![Fenster zum Hinzufügen einer Sache](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-trip-item.png)

**Nur für mich:** Einen Eintrag wie ein Geschenk kannst du verstecken. Den sieht dann niemand sonst, auch kein Admin. Er steht auch nicht in der Liste für Home Assistant. **Meine Medikamente dazu** übernimmt auf Wunsch deine Medikamente aus dem Plan, ebenfalls nur für dich sichtbar.

**Wetter am Ziel:** Wähle beim Anlegen eine Wetterquelle aus Home Assistant, die zum Ziel gehört. Reicht die Vorhersage bis zur Reise, siehst du sie auf der Seite. Mit **Packliste anpassen** kommen passende Dinge dazu.

**Ist zu Hause alles zu und aus?** Unter **Abfahrt** zeigt Alltagshub, welche Fenster, Türen und Tore noch offen sind, welche Schlösser nicht zu sind, welche Lichter und Geräte noch laufen. **Alle ausschalten** macht die Lichter aus. Gezählt wird, was Home Assistant kennt. Herd und Wasserhahn prüfst du bitte selbst.

**Erinnerung:** Einige Tage vorher und am Abend vor der Abfahrt bekommt jede Person mit offenen Punkten eine Mitteilung. Dafür muss ihr Handy unter **Einstellungen → Mitglieder → Erinnerungen** eingetragen sein.

**Urlaub und Reise gehören zusammen:** Lass beim Anlegen **Für diese Zeit als verreist eintragen** an, dann seid ihr für diese Tage auch unter **Homeoffice & Urlaub** weg. Aufgaben gehen an andere, beim Essen und im Homeoffice seid ihr nicht eingeplant. Verschiebst du die Reise oder fährt jemand doch nicht mit, ändert sich das mit. Eigene Einträge bleiben, wie sie sind. Ohne Adminrechte trägst du nur dich ein, die anderen tippen bei der Reise auf **Eintragen**.

**Zu Hause, während ihr weg seid:** Die Reiseseite zeigt dir außerdem, was daheim noch offen ist. Ist Essen geplant, obwohl niemand da ist, nimmst du es mit **Streichen** aus dem Essensplan. Läuft in den Vorräten während der Reise oder in den drei Tagen davor etwas ab, setzt **Vorher aufbrauchen** es auf die Liste unter **Vorbereitung**. Was schon viel früher oder erst nach eurer Rückkehr abläuft, steht hier nicht. Ist niemand zu Hause, steht dort auch, welche Tonnen in dieser Zeit geleert werden. Vielleicht stellt sie jemand aus der Nachbarschaft raus.

**Aus Urlaub wird eine Reise:** Steht schon jemand als verreist im Kalender, findest du diese Tage und Personen unter **Eure Reisen → Urlaub ohne Packliste** und machst mit einem Tipp eine Reise daraus. Mit **Nicht nötig** ist der Vorschlag weg.

**Beim nächsten Mal:** **Als Vorlage speichern** merkt sich die Liste ohne Häkchen und ohne private Einträge. Frühere Reisen kannst du ebenfalls wieder verwenden, auf Wunsch mit Zwischenstopps, Verleih und Mitreisenden. Mit **Liste drucken** hängt sie am Koffer.

Kinder sehen ihren eigenen Koffer in der Kinderansicht und haken selbst ab. Für die Startseite gibt es ein Widget, für das Wanddisplay eine Karte. Eine alte Packliste aus dem Familienplan übernimmst du dort mit **Zu „Reisen & Packlisten“ übernehmen**.

### Gesundheitswerte: Blutzucker, Blutdruck und Puls

Ein Tagebuch für Messwerte, mit Plan, Hinweisen und Verlauf. Schalte unter **Einstellungen → Module** **Gesundheitswerte** ein, öffne die Seite im Menü unter **Gesundheit** und tippe auf **Tagebuch anlegen**.

> Alltagshub ist ein Tagebuch, kein Medizinprodukt und keine Überwachung. Es ersetzt keinen ärztlichen Rat und berechnet keine Dosis. Mitteilungen können zu spät kommen oder ausbleiben. Lass die Alarme deines Messgeräts eingeschaltet.

**Einrichten:** Wähle, für wen das Tagebuch ist, ob du Blutzucker (mg/dl oder mmol/l) oder Blutdruck und Puls festhalten möchtest und wer mitlesen darf. Du kannst auch ein Tagebuch für dein Kind führen.

**Wert eintragen:** Zahl eingeben, **Eintragen**, fertig. Mit **Mit Uhrzeit und Notiz** ergänzt du, ob es vor oder nach dem Essen war. Nach zwei Werten siehst du den Verlauf.

![Gesundheitswerte mit Plan für heute](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-vitals.png)

**Tagesplan: was wann zu tun ist.** Im Plan steht, wann du misst, isst oder Insulin nimmst, mit Uhrzeit, Wochentagen und auf Wunsch einem Enddatum. Alltagshub erinnert dich, auf Wunsch ein zweites Mal, und gibt den Mitlesenden Bescheid, wenn etwas offen bleibt. Eine Messung hakt den passenden Punkt von selbst ab. Mengen und Dosen schreibst du so auf, wie sie im Plan deiner Praxis stehen. Fertige Bausteine gibt es für die **7-Tage-Messwoche** beim Blutdruck und für Blutzucker vor dem Essen.

**Wenn ein Wert nicht passt:** Dann steht oben, was jetzt zu tun ist, wann du noch einmal messen sollst und wann du ärztliche Hilfe oder den Notruf brauchst. Was ihr mit eurer Praxis vereinbart habt, trägst du unter **Euer Notfallplan** ein. Es steht dann ganz oben.

![Hinweis bei einem auffälligen Wert](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-vitals-hint.png)

| | niedrig | hoch | sehr niedrig oder sehr hoch |
|---|---|---|---|
| Blutzucker | unter 70 mg/dl (3,9 mmol/l) | über 180 mg/dl (10 mmol/l) | unter 54 oder über 250 mg/dl |
| Blutdruck zu Hause | unter 90/60 | ab 135/85 | ab 180/110 |
| Puls in Ruhe | unter 50 | über 100 | unter 40 |

Das sind übliche Werte für Erwachsene. Für Kinder, in der Schwangerschaft und bei manchen Krankheiten gelten andere. Trag sie nach Rücksprache unter **Eigene Grenzwerte** ein. Die Grenzen für sehr niedrig und sehr hoch lassen sich nicht verschieben.

**Mitteilungen:** Du entscheidest getrennt für dich und für die Mitlesenden: gar nicht, nur bei gefährlichen Werten oder bei jedem Wert außerhalb. Der Wert selbst steht nur dann in der Mitteilung, wenn du **Den Wert in der Mitteilung zeigen** einschaltest. Auf Wunsch geht bei gefährlichen Werten ein Licht an.

**Werte aus Home Assistant:** Hat dein Gerät eine Integration, etwa LibreLinkUp, Dexcom, Nightscout oder Withings, wählst du unter **Einrichten → Werte aus Home Assistant** den Sensor. Neue Werte kommen dann von selbst. **Werte übernehmen** holt außerdem den Verlauf aus Home Assistant oder liest eine CSV-Datei, zum Beispiel aus LibreView, Dexcom Clarity, Omron oder Withings. Die Datei bleibt auf deinem Gerät, übernommen werden nur Zeiten und Zahlen. Getestet ist das mit nachgebauten Dateien, noch nicht mit echten Exporten aller Hersteller.

**Verlauf und Bericht:** Durchschnitt, Anteil im Zielbereich und Diagramme für 7, 30 oder 90 Tage. Beim Blutdruck getrennt nach morgens und abends. **Für die Praxis** druckst du einen Bericht oder speicherst eine Tabelle (CSV).

![Verlauf der Messwerte](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-vitals-history.png)

**Kinder:** Mit **Darf im Kinderzugang selbst eintragen** sieht dein Kind dort Plan und letzte Werte. Bei einem gefährlichen Wert steht groß da, was zu tun ist und dass es einem Erwachsenen Bescheid geben soll.

![Gesundheitswerte in der Kinderansicht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-vitals-child.png)

**Schutz:** Das Tagebuch sehen nur die Person selbst und die Mitlesenden, in der App auch kein Admin. Es erscheint nicht auf dem Wanddisplay, geht an keine KI und ist nicht Teil der Haushaltssicherung von Alltagshub. Wer Zugriff auf den Server von Home Assistant oder dessen vollständige Sicherungen hat, könnte die Daten dort lesen. Sensoren, die du anbindest, sind in Home Assistant weiterhin für alle sichtbar, die dort Zugriff haben. Sensorwerte bleiben 30 Tage einzeln erhalten, danach als Tageswerte. Selbst eingetragene Werte bleiben, bis du sie löschst.

### Nachrichten

Ein kleiner Chat nur für euch. Er läuft auf eurem Home Assistant, ohne Konto bei einem anderen Dienst. Schalte unter **Einstellungen → Module** **Nachrichten** ein und öffne im Menü **Nachrichten**.

- **Wer schreibt:** Jede Person braucht ihr eigenes Home-Assistant-Konto, das unter **Mitglieder** zugeordnet ist. **Alle zu Hause** ist von Anfang an da. Mit **+ Gespräch** schreibst du einer Person oder legst eine Gruppe an.
- **Fotos:** Tippe auf die Kamera, sieh dir das Bild an und sende es. Alltagshub verkleinert es vorher und entfernt Ort und Kameradaten. Ein Tipp auf das Foto zeigt es groß, dort kannst du es auch speichern.
- **Sprachnachrichten:** Tippe auf das Mikrofon, sprich bis zu drei Minuten und tippe auf **Fertig**. Gesendet wird erst mit **Senden**. Browser und App erlauben das Mikrofon nur, wenn du Home Assistant über eine https-Adresse öffnest.
- **Zu einer Nachricht:** Tippe sie an, um zu reagieren, zu antworten oder sie zu löschen. Kam sie nicht an, steht dort **Noch einmal senden**.
- **Verlauf:** Nachrichten bleiben 90 Tage. Im Drei-Punkte-Menü eines Gesprächs wählst du 30 Tage, 90 Tage oder ein Jahr, stellst es stumm oder leerst den Verlauf schon vorher.
- **Mitteilung:** Auf dem Handy steht zuerst nur, wer schreibt. Unter **Deine Einstellungen** kannst du den Text dazunehmen, Mitteilungen ausschalten, Lesebestätigungen erlauben und eigene Schnellantworten anlegen.
- **Kinder:** Unter **Verwaltung → Benutzer & Geräte** erlaubst du einem Kinderkonto Nachrichten. Sie erscheinen dann in der Kinderansicht.

![Gespräch mit Foto und Sprachnachricht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-messages-chat.png)

![Nachrichten am Computer](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-messages-desktop.png)

### Verbundene Haushalte

Zwei Alltagshubs in zwei Wohnungen können sich verbinden. So siehst du zum Beispiel, ob ein Elternteil heute die Medikamente genommen hat, oder ihr plant zu zweit, wann euer Kind wo ist. Es gibt keinen Server dazwischen. Beide Haushalte sprechen direkt und verschlüsselt miteinander.

**Verbinden:** Schalte in beiden Haushalten unter **Einstellungen → Module** **Verbundene Haushalte** ein. Das Verbinden übernimmt jeweils jemand mit Administratorrechten.

1. Ein Haushalt tippt auf **Einladen**, dann auf **Einladung erstellen**. Er schickt den Text oder zeigt den QR-Code. Die Einladung gilt 15 Minuten und nur einmal. Mit **Zurückziehen** oben rechts machst du sie sofort ungültig.
2. Der andere Haushalt tippt auf **Einladung annehmen** und fügt den Text ein. Seid ihr am selben Ort, geht es auch mit **QR-Code scannen**. Den Knopf gibt es in der Home-Assistant-App und in Browsern, die QR-Codes lesen können. Die Kamera startet erst, wenn du darauf tippst, und das Bild verlässt dein Gerät nicht.
3. Auf beiden Seiten erscheint eine Zahl. Ruft euch an und vergleicht sie. Erst wenn beide bestätigen, gilt die Verbindung.
4. Jede erwachsene Person entscheidet unter **Wer macht mit?** selbst, ob sie dabei ist.

**Wer muss von außen erreichbar sein?** Nur der Haushalt, der einlädt, zum Beispiel mit Home Assistant Cloud oder einer eigenen https-Adresse. Wer von euch das ist, ist egal. Ist nur einer der beiden Haushalte erreichbar, lädt dieser ein und der andere nimmt an. Der andere braucht keinen offenen Port. Seid ihr im selben Netzwerk oder per VPN verbunden, geht es auch ohne Adresse von außen.

![Erste Verbindung mit den Knöpfen Einladen und Einladung annehmen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-connected-start.png)

![Einladung annehmen mit QR-Code scannen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-connected-join.png)

![Medikamente von Oma, gemeinsame Einkaufsliste und Freigaben](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-connected.png)

**Teilen:** Zuerst ist nichts geteilt. Mit **+ Etwas teilen** legst du fest, was der andere Haushalt sieht und wer dort.

- **Medikamente:** Uhrzeit und ob etwas genommen, ausgelassen oder noch offen ist. Name, Dosis und Vorrat schaltest du einzeln dazu, für alle Medikamente oder nur für ausgewählte. Du kannst auch erlauben, dass jemand freundlich erinnert. Teilen kannst du deine eigenen Medikamente und die, um die du dich kümmerst.
- **Hilferuf:** Drückt die Person ihren Hilfe-Knopf, klingeln die gewählten Handys im anderen Haushalt. Dort antwortet jemand mit **Ich komme** oder **Ich rufe an**, und das steht dann auf der Anzeige im Zimmer.
- **Termine:** Ausgewählte Kalender für die nächsten 7, 14 oder 28 Tage, auf Wunsch nur als „Belegt“. Ausgeblendete Termine bleiben immer bei euch.

Jede Freigabe kannst du pausieren, ändern oder beenden. Beim Beenden wird drüben alles daraus gelöscht. Nach einem halben Jahr fragt Alltagshub, ob sie noch passt. **Verlauf deiner Freigaben** zeigt, wann du was geändert hast.

**Bescheid bekommen:** Bei den Medikamenten legst du unter **Wann bekomme ich Bescheid?** fest, ob und wann du eine Mitteilung bekommst, zum Beispiel eine Stunde nach der geplanten Zeit. Auf dem Handy steht nie, um welches Medikament es geht. Nachts gilt die Ruhezeit aus deinen Erinnerungen. Ein Hilferuf kommt auch während der Ruhezeit an, solange beide Haushalte verbunden sind.

**Gemeinsam planen:**

- **Gemeinsame Liste:** Für Einkauf oder Aufgaben, getrennt von eurer eigenen Einkaufsliste. Bei Aufgaben tragt ihr ein, wer sich kümmert und bis wann. Offenes übernimmst du mit einem Tipp auf eure Einkaufsliste.
- **Betreuungsplan:** Wählt einen Rhythmus, etwa eine Woche hier und eine Woche dort, und passt einzelne Tage an. Der Plan gilt erst, wenn der andere Haushalt zustimmt und die Zusage bei beiden angekommen ist. Dazu gehören Uhrzeit und Ort der Übergabe, eine Packliste und Tauschvorschläge für einzelne Tage. Am Tag vor einer Übergabe kommt eine Mitteilung.
- **Nachrichten:** Mit jeder Verbindung gibt es ein Gespräch zwischen den Haushalten. Eine Gruppe kann auch mehrere Haushalte umfassen. Alle werden zuerst gefragt, ob sie mitmachen möchten. Der Haushalt, der die Gruppe anlegt, gibt die Nachrichten weiter.

![Betreuungsplan mit Übergaben und Packliste](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-connected-family.png)

**Wenn sich Antworten überschneiden:** Zieht ein Haushalt einen Vorschlag zurück, während der andere gerade zustimmt, gilt auf beiden Seiten der bisherige Plan. Beide sehen einen Hinweis und können den Vorschlag mit **Neu vorschlagen** noch einmal stellen.

![Ohne Verbindung: eine Zusage wartet, bei einem anderen Tausch haben sich die Antworten überschnitten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-connected-unsure.png)

**Ohne Verbindung:** Bei jeder Verbindung steht unter **Letzter Abgleich**, wann ihr zuletzt voneinander gehört habt. Fällt Internet oder Strom aus, zeigt Alltagshub das auf der Seite sofort an, bei einer unbemerkt abgebrochenen Leitung nach höchstens drei Minuten. Was seitdem fällig war, steht auf „Unbekannt“. Was schon vorher offen war, steht auf „Zuletzt offen“. So glaubt niemand, es sei etwas vergessen worden. Frag im Zweifel nach.

- **Mitteilungen aufs Handy** warten nach einem Abbruch fünf Minuten, damit nicht jede kurze Störung eine Mitteilung auslöst. Die Seite selbst wartet nicht.
- **Nachrichten und Änderungen** gehen raus, sobald die Verbindung wieder da ist.
- **Ein Hilferuf** in den anderen Haushalt braucht eine Verbindung. Kommt sie innerhalb von 30 Minuten zurück, wird er noch zugestellt, danach nicht mehr. Die Handys in eurem eigenen Haushalt klingeln trotzdem. Verlasst euch deshalb nie nur auf den anderen Haushalt.
- **Neu abgleichen** erscheint, wenn der andere Haushalt eine Liste oder einen Plan nicht übernehmen konnte. Ein Tipp schickt den ganzen Stand noch einmal.

**Nicht mehr mitmachen:** Nimm unter **Wer macht mit?** den Haken bei dir heraus. Alltagshub zeigt dir vorher, was damit endet: deine Freigaben, dazu Listen und Pläne, die sonst niemand bei euch nutzt. Danach siehst du nichts mehr aus dem anderen Haushalt, und dort verschwindet, was du geteilt hast. Ist der andere Haushalt gerade nicht erreichbar, geschieht das dort beim nächsten Kontakt. Machst du später wieder mit, fängst du neu an. Alte Freigaben und Gespräche kommen nicht zurück.

**Datenschutz:** Verbindest du Haushalte, gehen die von dir freigegebenen Daten verschlüsselt an diesen Haushalt. Dort sehen sie die Personen, die du ausgewählt hast. Wer im anderen Haushalt Home Assistant betreut, könnte technisch in die gespeicherten Daten schauen. Teile also nur mit Menschen, denen du vertraust. Trennst du die Verbindung, wird bei euch sofort alles daraus gelöscht: Freigaben, Listen, Pläne, Gespräche und Namen. Übrig bleibt nur, was für die Abmeldung nötig ist, längstens 30 Tage. Im anderen Haushalt wird gelöscht, sobald er davon erfährt.

**Datensicherung:** Verbindungen und Nachrichten stecken im Backup von Home Assistant, aber nicht im Export von Alltagshub. Spiele ein Backup nicht auf ein zweites Gerät ein, solange das erste noch läuft.

**Bitte beachten:** Alltagshub ersetzt keinen Notruf, kein Hausnotrufgerät und keinen Pflegedienst. Im Notfall 112 anrufen.

### Finanzen

Verwaltung → Finanzen. Oben stehen das gewählte Finanzbuch und **Buchung hinzufügen**. Ein weiteres Buch legst du über die Buchauswahl mit **+ Neues Finanzbuch anlegen** an. Monat wählen und Einnahmen oder Ausgaben mit Datum, Kategorie, Betrag und geplantem oder gebuchtem Status erfassen. Budgets, Sparziele und Verträge verwalten. **Verträge & Abos** ist eine eigene Ansicht: Sie zeigt, was eure Verträge im Monat und im Jahr kosten, die nächsten Kündigungsfristen, das Ende einer Testphase und die nächste Zahlung, und findet einen Vertrag nach Name oder Anbieter. Beendete Verträge bleiben dort eingeklappt. Für Verträge Anbieter, Referenz, Intervall, nächste Fälligkeit und optional **Spätestens kündigen am** erfassen. Die Fälligkeit kann ohne Buchung weitergesetzt werden.

**Kostenteilung:** In einem gemeinsamen Haushaltsbuch kann der Eigentümer gebuchte Ausgaben gleichmäßig, nach festen Beträgen oder prozentual aufteilen. Wähle die zahlende Person und die Teilnehmenden. Salden und erfasste Ausgleichszahlungen sehen nur Mitglieder dieses Buchs. Erfasse Zahlungen erst, wenn sie erfolgt sind. Entferne zugehörige Aufteilungen, bevor du den Buchungsbetrag änderst oder Personen entfernst. Private JSON-Exporte enthalten ein pseudonymisiertes Archiv der Kostenteilung. Beim Wiederherstellen bleibt es inaktiv. Gib das neue Buch bewusst frei, ordne unter Kostenteilung wiederherstellen jede archivierte Person einem anderen berechtigten Mitglied zu und bestätige. Der Ausgabenvergleich zeigt gebuchte Kategorieausgaben und Änderungen zum Vormonat. Unter Finanzplanung kannst du mögliche Fixkosten prüfen und als Vorlagenentwurf übernehmen. Geplante Geldflüsse enthalten Verträge und Vorlagen erst als geplante Buchung. Sie sind kein Live-Kontostand. Gib den Anfangssaldo für den gewählten Monat ein, um die erwarteten Monatsendstände zu sehen.

**Formulare:** Buchung, Budget, Vertrag und regelmäßige Buchung öffnen sich allein mit eigenem Titel, ohne Sicherung, Export und Zugriffsverwaltung. Der Cursor steht im ersten Feld. Ein ungültiger Betrag wie „12,345“ wird direkt am Feld erklärt, der Cursor springt dorthin, alle anderen Angaben bleiben. Nach der Korrektur verschwindet der Hinweis. Ein unberührtes Formular schließt ohne Rückfrage, danach steht der Fokus wieder auf der Schaltfläche, mit der du es geöffnet hast. Ein leeres Buch zeigt einen Starthinweis statt leerer Diagramme. Sparziele zeigen den Prozentwert und „Ziel erreicht“, auch über 100 %.

**Kontoauszug importieren:** Unter „Kontoauszug & Bank“ wählst du einen CSV-Export oder eine CAMT-Datei (XML) deiner Bank. Alltagshub liest die Datei in Home Assistant, zeigt eine Vorschau mit neuen und schon vorhandenen Buchungen und übernimmt erst nach deiner Bestätigung. Dieselbe oder eine überlappende Datei erneut zu importieren, legt nichts doppelt an. Die Datei verlässt Home Assistant nicht.

**Kategorieregeln:** Unter „Kontoauszug & Bank“ → **Kategorieregeln** legst du fest, welche Kategorie eine importierte Buchung bekommt, zum Beispiel „REWE“ → Lebensmittel, wahlweise nur für Ausgaben oder Einnahmen. Neue Importe und der Bankabruf nutzen die Regeln sofort, in der Vorschau steht die Kategorie schon dabei. **Auf bisherige Bankbuchungen anwenden** ordnet alle importierten Buchungen mit der Kategorie „Bank“ nachträglich zu. Selbst geänderte Kategorien bleiben unberührt. In der Monatsübersicht steht außerdem, wie sich die Ausgaben gegenüber dem Vormonat verändert haben.

Screenshot: [Kategorieregeln](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-finance-rules.png)

**Automatischer Abruf über Enable Banking (optional):** Enable Banking bietet einen kostenlosen Modus für die private Nutzung mit eigenen Konten. Einmalig richtet ein HA-Admin das ein: auf enablebanking.com registrieren, eine Anwendung anlegen, die in Alltagshub angezeigte Weiterleitungsadresse eintragen, die eigenen Konten im Enable-Banking-Portal verknüpfen und App-ID und privaten Schlüssel in Alltagshub speichern. Danach verbindet die Eigentümerin oder der Eigentümer eines Finanzbuchs mit „Bank verbinden“ ein Konto; die Anmeldung und TAN laufen auf den Seiten der Bank. „Jetzt abrufen“ holt gebuchte Umsätze der letzten bis zu 90 Tage. Alltagshub liest nur, löst nie Zahlungen aus und speichert keine Bankzugangsdaten. Die Freigabe läuft nach den Regeln der Bank ab, meist nach 90 bis 180 Tagen, und wird dann neu erteilt. Für den Abruf braucht Home Assistant eine externe HTTPS-Adresse.

Buchungsvorlagen lassen sich einmalig anwenden oder monatlich, quartalsweise oder jährlich wiederholen. Nur der Eigentümer kann automatische geplante Wiederholungen aktivieren. Die App erzeugt lokale geplante Buchungen, keine Banktransaktionen. Jahresübersichten trennen geplant und gebucht. Private JSON-/CSV-Exporte und Sicherungen geschützt aufbewahren. Beim Import eines privaten Bereichs werden Freigaben nicht übernommen und die Automatik bleibt zunächst aus.

![Finanzen – vereinfachte Demo](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-finance.png)

### Haushaltskonto: Kosten teilen und zurücklegen

Ihr habt ein gemeinsames Konto, auf das jeder etwas einzahlt? Das Haushaltskonto rechnet aus, wer wie viel dazugibt, legt Geld für seltene Rechnungen zurück und zeigt, ob es bis zur nächsten Zahlung reicht. Du findest es in deinem Finanzbuch unter **Verwaltung → Finanzen → Haushaltskonto**. Alltagshub überweist nichts und verändert nichts bei deiner Bank.

**Einrichten:** Ihr braucht nur den Kontostand und eure festen Kosten. In vier Schritten trägst du ein:

1. den Kontostand an einem **Stichtag** und ab welchem Monat ihr einzahlt,
2. wer einzahlt,
3. eure Kosten,
4. was von dem Geld auf dem Konto wofür gedacht ist.

Gespeichert wird erst mit **Fertig**. Brichst du vorher ab, bleibt alles, wie es war. Hattest du bisher eine Tabelle, kopierst du beim letzten Schritt mit **Mehrere auf einmal einfügen** zwei Spalten mit Name und Betrag hinein. Eine ganze Excel-Datei liest Alltagshub nicht.

**Kosten:** Für jeden Posten wählst du, ob der Betrag für einen Monat oder ein ganzes Jahr gilt und wann das Geld abgeht: **In festen Monaten**, **Laufend, zum Beispiel Essen** oder **Nur zurücklegen**. Dann wählst du, wer einzahlt: alle gleich, eine Person, feste Beträge oder in Prozent. Ein ungerader Cent wechselt reihum. Übers Jahr stimmt die Summe auf den Cent.

![Kosten mit Zahlungsmonaten, Anteilen und Topf](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-account-setup.png)

**Übersicht:** Das Haushaltskonto öffnet sich mit einem Monat. **Kontostand** zeigt den errechneten Stand, was davon zu Rücklagen gehört, den Puffer und was noch einzuzahlen ist. **Monatsbilanz** zeigt, was hereinkam und hinausging. Darunter stehen die Einzahlungen je Person, die Rücklagen nach Kategorie und die fälligen Kosten. Sind mehrere Beiträge da, trägst du sie mit **Jetzt einzahlen** zusammen ein. Es wird kein Geld überwiesen.

**Kostenplan:** Oben steht, was jede Person in diesem Monat einzahlt. Ist das Geld da, tippe auf **Eingezahlt**. Darunter stehen alle Kosten. Wird etwas teurer, tippe auf **⋯ → Ändern ab einem Monat**. Vor dem Speichern siehst du, was sich für wen ändert. Die Monate davor bleiben, wie sie waren.

![Kostenplan mit Beiträgen und Kosten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-account-plan.png)

**Rücklagen:** Ein Topf zeigt, wofür ein Teil des Geldes gedacht ist. Er wird über die Jahre weitergeführt, auch nach Silvester. Daneben steht die nächste Zahlung und ob es bis dahin reicht. Zahlst du etwas, tippe auf **Ausgabe eintragen**. Mit **Umbuchen** bekommt Geld einen anderen Zweck, auf dem Konto ändert sich dabei nichts. Ein Topf darf auch im Minus sein, dann steht es deutlich da.

![Rücklagen mit nächster Zahlung](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-account-pots.png)

Tippe auf einen Topf, um ihn Monat für Monat zu sehen: **Ist** zeigt, was wirklich gebucht ist, **Soll** den Plan und **Prognose** das, was noch erwartet wird. Ein Monat lässt sich aufklappen, dann siehst du jede einzelne Bewegung.

![Ein Topf Monat für Monat](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-account-pot.png)

**Abgleich:** Hier siehst du, ob die Töpfe zusammen so viel ergeben wie euer Konto. Trag ab und zu mit **Kontostand eintragen** ein, was deine Banking-App zeigt. Buchungen, die du importierst oder von der Bank abrufst, stehen unter **Noch nicht zugeordnet**, oft schon mit einem Vorschlag. Mit **Passt** übernimmst du ihn, mit **Zuordnen** wählst du selbst. Bleibt etwas übrig, sagt Alltagshub, dass es noch nicht geklärt ist, statt es stillschweigend auszugleichen. **Mit einer eigenen Summe vergleichen** hilft beim Umstieg: Hake an, was in deiner Tabelle steht, dann siehst du, welche Töpfe dort fehlen.

![Abgleich mit dem Kontostand](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-account-check.png)

**Wer sieht was?** Das Haushaltskonto gehört zum Finanzbuch. Es sehen nur die Mitglieder dieses Buchs, nicht der ganze Haushalt. Auf Wunsch trägst du unter **⋯ → Was dir bleibt** dein Einkommen ein. Das siehst nur du, auch im selben Finanzbuch niemand sonst. Auf Wanddisplay, Startseite, in Sensoren und in Mitteilungen erscheint nichts davon.

**Aufräumen:** Unter **⋯** schließt du Monate ab, damit sich dort nichts aus Versehen ändert, und löschst das Haushaltskonto wieder. Die Buchungen im Finanzbuch bleiben. Der **Verlauf der Änderungen** unter Abgleich zeigt, wer wann was geändert hat.

## Zusammen wohnen: WG und Paar

Kasse, Reservieren, Abstimmen, Pinnwand sowie Einzug & Auszug sind eigene Bereiche. Jeder lässt sich einzeln unter **Einstellungen → Module** ein- und ausschalten, auch in einer Familie. Alles bleibt in deinem Home Assistant, es gibt keinen weiteren Dienst.

### Allein, Paar, Familie oder WG

Der Einrichtungsassistent fragt zuerst **Wie wohnst du?**. Danach sind die passenden Bereiche vorgeschlagen, ändern kannst du jeden davon:

- **Allein:** nur, was du für dich brauchst. Kasse, Abstimmungen, Nachrichten und Belohnungen bleiben aus.
- **Paar:** zusätzlich die gemeinsame Kasse.
- **Familie:** dazu Familie, Schule und, sobald ein Kind dabei ist, Missionen & Belohnungen.
- **WG:** Kasse, Reservieren, Abstimmen, Pinnwand sowie Einzug & Auszug. Die Bereiche für Kinder bleiben aus.

Für den nächsten Schritt braucht Alltagshub mindestens einen Namen. Fehlt er, sagt das Feld es dir, und **Weiter** führt dich hin.

![Einrichtung: Wie wohnst du?](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-setup-household.png)

**Alltagshub läuft schon?** Unter **Einstellungen → Module** steht oben **So wohnt ihr**. Die Auswahl schaltet die passenden Bereiche dazu und nichts aus. Außerdem ändert sie die Wörter: In einer WG heißt die Gruppe im Menü „WG“, bei einem Paar „Wir zwei“.

**Haus oder Wohnung?** Direkt daneben steht **Ihr wohnt in**. Danach richten sich Texte und Vorschläge. In einer Wohnung schlägt Alltagshub zum Beispiel keine Dachrinne und keinen Rasen vor, und das Bild auf der Startseite zeigt eure Wohnung. Was ihr schon angelegt habt, bleibt unverändert.

### Kasse: wer schuldet wem wie viel

Öffne **Kasse**. Ganz oben steht ein Satz, zum Beispiel „Du bekommst 4,47 €“. Darunter stehen die Zahlungen, die noch fehlen. Alltagshub rechnet dafür alles gegeneinander auf, damit ihr so wenig wie möglich hin und her überweisen müsst. Ist Geld geflossen, tippe auf **Als bezahlt markieren** oder, wenn du es bekommen hast, auf **Eingang bestätigen**. Alltagshub überweist nichts, es merkt sich nur, dass bezahlt wurde.

![Gemeinsame Kasse mit offenen Beträgen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-flat-kitty.png)

**Etwas eintragen**

- **Schnell:** Unter **Ich habe für alle bezahlt** den Betrag eintragen, bei Bedarf „Wofür?“, dann **Eintragen**.
- **Anders aufteilen:** Wähle, für wen es war, und wie geteilt wird: **Zu gleichen Teilen**, **Einzelnes extra** (eine Person zahlt etwas allein, der Rest wird geteilt), **Nach Anteilen** (2 Anteile zahlen doppelt so viel wie 1) oder **Beträge eintragen**.
- **Vom Kassenbon:** Schalte beim Speichern eines Bons **In die gemeinsame Kasse** ein. Tippe auf einen Artikel, der nur für eine Person ist, und wähle sie unter „Für wen?“. Den Rest teilen sich die Personen, die du ankreuzt. In einer WG ist der Schalter schon an.
- **Vom Einkaufsbudget:** Bei **Einkauf eintragen** gibt es den Schalter **Für alle bezahlt: auch in die Kasse**.
- **Feste Kosten:** Miete, Strom oder Internet legst du einmal an. Der Betrag trägt sich dann am passenden Tag von allein ein.
- **Geld zurück:** Pfand oder eine Rückzahlung trägst du im Formular unter **Datum, Notiz, Geld zurück** ein.

**Einträge** zeigt einen Monat mit Summe, eurem Anteil und den Kategorien. Über **⋯ → Als Tabelle speichern** bekommst du den Monat als CSV-Datei. Gelöschte Einträge bleiben 30 Tage sichtbar und lassen sich mit **Wiederherstellen** zurückholen. Bei einer Änderung steht dabei, wer sie gemacht hat.

Unter **⋯ → Zahlungsdaten und Erinnerung** hinterlegst du, wie du dein Geld bekommen möchtest, zum Beispiel eine IBAN. Sie steht bei allen, die dir etwas schulden, mit einem Knopf zum Kopieren. Auf Wunsch erinnert Alltagshub einmal im Monat um 18 Uhr alle, die noch etwas offen haben.

Die Kasse sehen nur Erwachsene des Haushalts. Kinder, Gäste und das Wanddisplay sehen sie nicht. Einen Eintrag ändern darf, wer ihn eingetragen hat, und jeder Admin. Sie ist getrennt von **Finanzen**: Dort führst du dein eigenes Haushaltsbuch, hier klärt ihr nur, wer was ausgelegt hat.

### Eigene Vorräte und „nur für mich“

Beim Anlegen eines Vorrats wählst du unter **Wem gehört es?** eine Person oder **Allen**. Oben auf der Seite filterst du nach **Alle**, **Gemeinsam** und **Meins**.

![Vorräte mit Besitzerin oder Besitzer](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-flat-pantry.png)

Eigene Vorräte sehen alle, damit niemand versehentlich zugreift. Beim Kochen zählen sie nicht mit: Rezeptvorschläge, „Fehlt noch“ und die Warnungen für den Haushalt rechnen nur mit dem, was allen gehört.

Auf der Einkaufsliste wählst du unter **Für wen?**, ob ein Artikel nur für eine Person ist. Beim Kassenbon ist diese Person dann schon eingetragen und zahlt den Artikel allein.

### Reservieren: Waschmaschine, Bad, Parkplatz

Lege zuerst an, was ihr euch teilt. Für **Waschmaschine, Bad, Parkplatz und Wohnzimmer** gibt es fertige Knöpfe, alles andere benennst du selbst. Unter **Höchstens am Stück** begrenzt du bei Bedarf die Dauer.

![Reservieren mit Tagesbalken](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-flat-booking.png)

- Jeder Eintrag zeigt sofort, ob er gerade frei ist und bis wann. Der Balken ist der ganze Tag, die Linie ist jetzt.
- **30 Min.**, **1 Std.** oder **2 Std.** unter „Jetzt für“ reserviert sofort. **Zeit wählen** ist für später, auch über mehrere Tage oder jede Woche.
- Zwei Reservierungen können sich nicht überschneiden. Alltagshub nennt dir dann, wer schon eingetragen ist.
- Bist du früher fertig, tippe auf **Fertig**. Absagen geht über **⋯**, bei einer Serie einzeln oder für alle folgenden Wochen.
- Auf Wunsch erinnert dich Alltagshub vor deiner Zeit.

Für jeden dieser Einträge gibt es in Home Assistant einen Kalender, zum Beispiel für die Waschmaschine. Er ist an, solange belegt ist. Damit kannst du eigene Automationen bauen.

### Abstimmen

Tippe auf **+ Abstimmung**, stelle eine Frage und trage die Möglichkeiten ein. **Ja oder nein** füllt sie mit einem Tipp aus. Wer mitmachen darf, tippt auf eine Antwort, ein zweiter Tipp nimmt sie zurück.

![Abstimmungen im Haushalt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-flat-polls.png)

Du kannst ein Ende festlegen und einstellen, ob **mehrere Antworten** erlaubt sind, ob die Abstimmung **geheim** ist, ob **alle Möglichkeiten ergänzen** dürfen und ob sie **auch für Kinder** ist. Bei einer geheimen Abstimmung zeigt Alltagshub niemandem, wer was gewählt hat, auch Admins nicht. Sind Mitteilungen eingerichtet, gibt es eine bei einer neuen Abstimmung, kurz vor dem Ende für alle, die noch fehlen, und mit dem Ergebnis.

Am Wanddisplay tippt ihr eine Antwort an und dann auf den Namen der Person, die abstimmt. Geheim abstimmen geht nur am eigenen Gerät.

### Pinnwand und Zählerstände

Unter **Zettel** stehen Hausregeln, Kontakte, das WLAN und alles, was sonst immer wieder gefragt wird. Telefonnummer, E-Mail und Link lassen sich direkt antippen.

![Pinnwand mit Zetteln](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-flat-board.png)

- **WLAN:** Das Passwort sehen nur Erwachsene des Haushalts, und erst nach einem Tipp auf **Zugang zeigen**. Dann erscheint auch ein QR-Code zum Scannen. Kinder, Gäste und das Wanddisplay bekommen das Passwort nicht.
- **Anheften:** Angeheftete Zettel stehen oben und am Wanddisplay.
- **Auch für Kinder, Gäste und Anzeigen:** Ohne diesen Schalter bleibt ein Zettel unter Erwachsenen.

Unter **Zählerstände** legst du Strom, Gas oder Wasser an und trägst den Stand ein. Ab dem zweiten Stand siehst du, wie viel ihr am Tag verbraucht. Auf Wunsch erinnert dich die Seite ans Ablesen. Wurde der Zähler getauscht, schalte beim Eintragen **Neuer Zähler: beginnt wieder von vorn** ein.

![Zählerstände mit Verbrauch pro Tag](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-flat-meters.png)

### Einzug und Auszug

Ein- und Auszüge trägt ein Admin des Haushalts ein.

![Einzug, Auszug und Kautionen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-flat-moves.png)

**Einzug eintragen:** Name, auf Wunsch die Person in Home Assistant, die festen Kosten, an denen sie sich beteiligt, und eine Kaution. Offene Aufgaben dieser Woche werden gleich neu verteilt.

**Auszug eintragen** geht der Reihe nach durch, was sonst leicht vergessen wird:

1. **Feste Aufgaben übergeben:** Aufgaben, die nur diese Person macht, bekommen jemand anderes oder gehen reihum.
2. **Kasse:** Ist noch etwas offen, siehst du den Betrag. Klärt ihn vorher, oder lass ihn bewusst stehen. Er bleibt dann mit Namen in der Kasse.
3. **Eigene Vorräte:** Sie bleiben für alle oder ziehen mit um.
4. **Kaution:** Rückzahlung eintragen, bei einem Abzug mit Grund.
5. **Zugang:** Auf Wunsch endet der Zugang zu Alltagshub. Das Konto in Home Assistant löschst du dort selbst. Denk auch an das WLAN-Passwort und die Schlüssel.

Frühere Aufgaben und Einträge bleiben mit Namen erhalten.

Kautionen sind nur eine Notiz für euch. Sehen können sie Admins und die Person selbst.

### Wer darf was in einer WG?

Wer in Home Assistant Admin ist, kann mehr als die anderen: Mitglieder verwalten, alle Kautionen sehen, jeden Eintrag der Kasse und jede Reservierung ändern sowie Sicherungen anlegen, in denen alles steht. Das lässt sich technisch nicht verhindern, denn das System gehört dieser Person. Sagt euch das am besten offen und legt gemeinsam fest, wer Admin ist. Eigene To-do-Listen und das Zyklustagebuch zeigt Alltagshub auch Admins nicht an.

## 11. Design, Smartphone und Wandtablet

Die Design-Evolution vereinheitlicht Karten, Eingabefelder, Dialoge und Fokusmarkierungen. Die bestehenden Farbpaletten und der Hell-/Dunkel-/Systemmodus bleiben verfügbar. Die Darstellung verändert keine Freigaben, Aufgaben oder gespeicherten Daten.

Unter Einstellungen → Allgemein → **Design & Farben** oder Weitere Aktionen → Geräteeinstellungen wählst du Salbei, Ozean, Lavendel, Sand, Terrakotta oder Graphit. Das Logo und die Oberfläche folgen dem Theme sofort. Hell, Dunkel und System sind separat wählbar.

![Design- und Farbauswahl](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-themes.png)

In **Geräteeinstellungen** Standard-, Tablet- oder Kiosk-Darstellung, Schriftgröße (100–130 %), Startseite und Schnellnavigation konfigurieren. Die Reihenfolge über Ziehen oder Pfeile ändern. Unter **Smartphone & Wandtablet** vier Plätze der unteren Leiste direkt belegen, auch mit Finanzen, wenn du Zugriff darauf hast. Die allgemeine Schnellnavigation wird separat unter **Schnellnavigation anpassen** konfiguriert. Wähle beispielsweise Rezepte anstelle von Kalender. Bei Auswahl eines bereits belegten Bereichs werden die Plätze getauscht. Die Vorschau zeigt die Reihenfolge; weitere Bereiche erscheinen unter Mehr. Bei unterstützendem Browser ist optional Vollbild und im Tablet-/Kiosk-Modus Wachhalten des sichtbaren Bildschirms möglich. Einstellungen gelten lokal je HA-Konto und Browser. Kiosk-Darstellung ist keine Sicherheitsrolle; verwende zusätzlich ein separates nicht administratives HA-Konto.

![Geräteeinstellungen – Beispielansicht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-device.png)

![Schnellzugriffe auf dem Smartphone](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shortcuts-mobile.png)

Checkboxen, Beschriftungen und Hilfetexte folgen einem gemeinsamen Abstands­raster; die Smartphone- und Wandtablet-Optionen sind klar getrennt. Lange Beschriftungen dürfen umbrechen.

In den regulären Einstellungen bleibt die Smartphone-Navigation unten sichtbar. Beim Verlassen mit ungespeicherten Änderungen erscheint eine Rückfrage; „Fertig“ schließt eine unveränderte Ansicht. Bei gesperrtem Zugriff bleibt die Navigation ausgeblendet. KI-Vorschläge werden anhand eines strukturierten Antwortformats geprüft. Bei weiterhin verweigertem Zugriff das angemeldete HA-Konto, die Sitzung und gegebenenfalls Entitätsrechte prüfen.

**Barrierefreiheit:** Jedes Bedienelement zeigt beim Arbeiten mit der Tastatur einen deutlichen Rahmen. Nach dem Antippen erscheint keiner. Texte und Akzentfarbe erreichen in allen Farbschemata, hell und dunkel, mindestens das Kontrastverhältnis 4,5:1. Ist „Bewegung reduzieren“ im System aktiv, laufen keine Animationen.

### So ist Alltagshub aufgebaut

Seit 0.91.0 sehen alle das neue, ruhigere Design. Umschalten musst du dafür nichts. Deine Farbe, Hell und Dunkel und deine Anordnung der Startseite bleiben, und an euren Daten ändert sich nichts.

- **Alle Seiten:** ruhige Flächen mit denselben Kanten und Abständen, große Überschriften, oben das Logo mit dem Knopf für Hell und Dunkel und unten eine feste Leiste. Neben jedem Titel stehen rechts die drei Punkte. Dort findest du **Seite anpassen** und alles Seltene. Etwas Neues legst du überall mit dem farbigen **+** daneben an. Die wichtigsten Zahlen stehen in einer Karte unter dem Titel. Bei den Aufgaben zeigt dort ein Balken, wie weit du bist. Deine Farbe, Hell und Dunkel und die saisonalen Designs gelten wie gewohnt.
- **Heute:** Oben steht ein Haus. Mit jeder erledigten Aufgabe geht ein weiteres Licht an. Das gilt auch, wenn du die Startseite selbst angeordnet hast. Den **Wandmodus** startest du auf Tablets und quer gehaltenen Handys direkt in der Begrüßung. Auf einem Handy im Hochformat steht er mit **Startseite anpassen** im Drei-Punkte-Menü ganz oben rechts.
- **Familie:** Wähle oben eine Person, darunter steht ihre Woche. Alles Neue trägst du über **Eintragen** ein.
- **Finanzen:** Oben siehst du, was bis Monatsende bleibt. Budgets und Haushaltsbuch folgen, der Rest liegt in Zeilen zum Aufklappen. Bearbeiten und Löschen stehen hinter den drei Punkten.
- **Kinderansicht:** Ein Baumhaus in den Farben des gewählten Kinderdesigns, die nächste Aufgabe groß darunter und danach die übrigen.

Auch das Wanddisplay hat ruhige Flächen ohne Rahmen. Auf einem quer gehaltenen Handy stehen Uhrzeit, Datum, Anzeige und Person dort in einer Zeile, damit mehr Platz für Aufgaben und Termine bleibt.

![Heute](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-look-today.png)

![Finanzen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-look-finance.png)

![Kinderansicht](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-look-child.png)

### Sprachen

Alltagshub folgt der Sprache deines Home-Assistant-Profils (Profil → Sprache): Deutsch, Englisch, Französisch, Niederländisch, Polnisch, Dänisch, Spanisch, Italienisch oder Schwedisch. Jedes Konto kann seine eigene Sprache nutzen, die gemeinsamen Daten bleiben gleich. Aufgabennamen, Rezepte und andere selbst eingegebene Einträge werden nicht übersetzt. Antworten von Assist und Push-Erinnerungen gibt es in allen neun Sprachen. Push-Erinnerungen folgen standardmäßig der HA-Sprache; jedes Mitglied kann in seinen Push-Einstellungen unter Einstellungen → Mitglieder eine feste Sprache wählen.

### Währung und Einheiten

Alltagshub übernimmt Währung und Einheiten aus Home Assistant (**Einstellungen → System → Allgemein**). Möchtest du etwas anderes, öffne **Einstellungen → Allgemein → Haushalt → Module & Zeiterfassung**:

- **Währung:** 68 Währungen, zum Beispiel Euro, Schweizer Franken, britische Pfund, US-Dollar, kanadische und australische Dollar oder schwedische, norwegische und dänische Kronen. Sie gilt für Einkauf, Belege, Taschengeld, Inventar, Finanzen und Fahrzeuge. Bereits eingetragene Beträge bleiben gleich und werden nicht umgerechnet.
- **Einheiten für Fahrzeuge:** Kilometer mit Litern und l/100 km, Meilen mit US-Gallonen und mpg oder Meilen mit Litern und britischen mpg. Elektroautos zeigen kWh/100 km oder mi/kWh. Die Auswahl erscheint, wenn das Fahrzeugmodul an ist. Du kannst jederzeit wechseln: Vorhandene Einträge werden passend angezeigt, nichts geht verloren. Vor 0.89.5 galten alle Felder in Kilometern und Litern. Hast du dort trotzdem Meilen oder Gallonen eingetragen, wähle Kilometer, dann siehst du deine alten Zahlen und kannst sie vor dem Wechsel korrigieren.

![Währung und Einheiten für Fahrzeuge wählen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-currency-units.png)

Ein Kilometerstand-Sensor darf in Kilometern oder Meilen zählen, Alltagshub liest seine Einheit. Mit US-Einheiten wird ein Belegdatum wie 12/11/2026 als 11. Dezember gelesen.

Gut zu wissen: Manche Währungen kommen ohne Cent aus, zum Beispiel Yen oder Forint. Prüfe nach dem Scan eines solchen Belegs die Beträge. Spritmonitor bekommt Kilometer und Liter und die Währung der Tankungen, die dort schon stehen. Zahlst du nicht in Euro, trage die erste Tankung direkt bei Spritmonitor ein, bevor du das Auto verknüpfst.

### Kontakt & Unterstützung

Du hast eine Frage, eine Idee oder etwas klappt nicht? Schreib an [info@alltagshub.app](mailto:info@alltagshub.app). Die Adresse findest du auch in der App: im Drei-Punkte-Menü oben unter **E-Mail schreiben** und unter **Einstellungen → Allgemein → Hilfe & Informationen → Kontakt & Unterstützung**. Bitte schick keine Passwörter, Tokens oder vollständigen Sicherungen mit.

Alltagshub ist kostenlos und bleibt es. Unter Einstellungen → Allgemein → Hilfe & Informationen → Kontakt & Unterstützung kannst du dem Projekt einen Stern auf GitHub geben. Darunter findest du unter **Weitere Möglichkeiten** Feedback im Community-Forum, das Melden von Fehlern, Buy Me a Coffee und GitHub Sponsors. Unterstützung schaltet nichts frei, alle Funktionen stehen allen zur Verfügung.

![Alltagshub unterstützen mit Stern auf GitHub](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-support-star.png)

Nach einigen Wochen aktiver Nutzung erscheint auf der Startseite einmal ein Hinweis mit derselben Bitte. **Nein, danke** blendet ihn dauerhaft aus, ein Klick auf den Stern ebenso. Er kommt nicht wieder, bringt keine Hubits und erscheint weder in Kinderansichten noch auf dem Wandtablet. Der Hinweis gilt je Home-Assistant-Benutzer und Browser.

### Wandmodus

Der Wandmodus macht aus jedem Tablet ein Familien-Display. Er zeigt eine große Uhr, die heutigen Aufgaben in einer Spalte pro Person, die heutigen Termine aus den ausgewählten Kalendern, was es mittags und abends gibt, und die Einkaufsliste. Ein Tipp auf eine Aufgabe hakt sie ab, ein zweiter nimmt das zurück.

![Wandmodus mit Beispieldaten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall.png)

**Starten:** Auf einem Tablet auf der Startseite **Wandmodus** antippen oder in den Einstellungen beim Display auf **Hier starten**. Der Browser wechselt in den Vollbildmodus und hält den Bildschirm an, wo er das unterstützt. Für ein festes Wandtablet zeigt **Auf dem Tablet öffnen** einen QR-Code. Mit dieser Adresse startet das Display nach jedem Neuladen von selbst.

**Der ganze Haushalt auf einer Seite:** So stellst du die Ansicht ein:

1. Öffne **Einstellungen → Allgemein → Zugriff & Wandansicht → Wanddisplay** und tippe auf dein Display.
2. Wähle unter **Das zeigt der Bildschirm** die Ansicht **Eine Seite**.
3. Fehlt noch etwas, steht es unter **Passt noch dazu**. **Alles einschalten** holt Wetter, Jahreszeiten, Einkaufsliste und den Rest dazu.
4. Tippe auf **Änderungen speichern**. Das Bild darüber zeigt die Seite schon vorher mit euren Daten.

![Eine Seite wählen, mit Vorschau](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-setup-page.png)

Ein neues Display mit der Vorlage **Familie** hat das alles von Anfang an. Mit **Karten** ordnest du alles selbst an und wählst einen Hintergrund, mit **Nur Kalender** füllt der Kalender den ganzen Bildschirm.

Oben stehen Uhrzeit, Datum und Wetter, darunter eine Zeile mit dem, was heute wichtig ist, etwa ein ganztägiger Termin oder ein Hund, der an der Leine bleiben soll. Dann kommen die Personen mit ihren offenen Aufgaben und Minuten und daneben die Woche. Was heute leer ist, zum Beispiel die Einkaufsliste, braucht unten nur ein paar Worte. Sobald etwas darin steht, ist die Karte wieder da. Die Minuten einer Person erscheinen nur, wenn jede offene Aufgabe eine Dauer hat. Die Seite passt sich der Größe an, vom Handy bis zum sehr breiten Bildschirm, und wird dunkel, wenn das Display nachts gedimmt wird. Das Wetter kommt aus einer Wetter-Entität in Home Assistant. Der Balken der Woche braucht das Modul **Missionen & Belohnungen**, die Zeile für den Hund einen Eintrag unter **Haustiere**.

![Der Haushalt auf einer Seite, mit Beispieldaten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-household.png)

Hast du Karten verschoben, ihre Größe oder die Aufteilung geändert, Karten für bestimmte Tageszeiten eingestellt oder einen Hintergrund gewählt, behält dein Display seine eigene Anordnung. **Eine Seite** holt die feste Ansicht jederzeit zurück und nimmt dafür Anordnung und Hintergrund heraus. Gespeichert wird erst, wenn du es bestätigst.

**Ein Bild zu jeder Jahreszeit:** Schalte unter **Inhalt → Oben am Rand** die **Jahreszeiten** ein. Dann steht oben ein Zuhause, und das Datum wählt eines von neun Bildern: Winter, Frühling, Ostern, Sommer, Herbst, Halloween, Advent, Weihnachten und Silvester. Im dunklen Design, nachts und nach Sonnenuntergang hat jedes davon eine eigene Fassung. Der Schalter ist am Anfang aus.

**Erledigtes macht Platz:** Abgehakte Aufgaben rücken bei jeder Person in eine Zeile, zum Beispiel **3 erledigt**. Ein Tipp darauf zeigt sie wieder. Passt eine Karte nicht ganz auf den Bildschirm, steht am Ende, wie viel noch kommt, und ein Tipp öffnet den Rest.

**Displays einrichten**

Öffne **Einstellungen → Allgemein → Zugriff & Wandansicht → Wanddisplay**. Dort steht für jedes Display eine Zeile mit einem kleinen Bild davon.

1. Tippe auf **Neues Display** und wähle, wofür es ist: **Familie**, **Küche**, **Kalender**, **Bilderrahmen**, **Kinder** oder **Am Bett**. Unter **So sieht es bei euch aus** siehst du die Vorlage mit euren eigenen Daten, bevor du sie anlegst. Danach ist es fertig eingerichtet, und du kannst alles ändern.
2. Speichere und öffne **Auf dem Tablet öffnen**. Melde dich am Tablet bei Home Assistant an und scanne den Code mit der Kamera.

![Vorlagen für ein neues Display](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-setup-new.png)

**Standard** ist das Display ohne eigenen Namen. Was du bei einem anderen Display nicht änderst, folgt dem Standard. Mit **Wie beim Standard** nimmst du eigene Werte zurück. Umbenennen, kopieren und entfernen stehen hinter den drei Punkten. Jedes Display hat fünf Bereiche:

![Ein Display mit seinen fünf Bereichen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-setup.png)

- **Inhalt:** welche Karten erscheinen, für welche Personen und welche Kalender. Neu sind **Stundenplan**, **Müllabfuhr**, **Notiz**, **Countdown**, **Geräte**, **Belegt oder frei**, **Abstimmungen** und **Pinnwand**. Bei den Geräten zeigst du zum Beispiel Licht und Temperatur und schaltest sie auf Wunsch mit einem Tipp. Es gelten die Rechte des Kontos auf dem Tablet. Unter **Morgens und abends** wechseln die Karten mit der Tageszeit, etwa Stundenplan und Aufgaben vor der Schule.
- **Aussehen:** Hintergrund, Größe der Uhr, Textgröße, Schrift, Aufteilung und Abstände. Dazu alles, was das Sehen und Tippen leichter macht.
- **Ruhe und Nacht:** wann der Bildschirmschoner kommt, was er zeigt und wann es dunkler wird.
- **Sperre:** wer Termine sieht und ob sich Personen mit ihrer PIN anmelden.
- **Auf dem Tablet öffnen:** QR-Code und Adresse für dieses Display. Lässt sich der Code gerade nicht laden, steht der Grund dabei, und die Adresse geht genauso.

Kindersperre, persönliche PINs und die Klingel für den Hilferuf gelten überall. Sie stehen unter **Für alle Displays**.

![Display für die Küche](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-editor.png)

**Bilderrahmen:** Unter **Ruhe und Nacht** legst du fest, nach wie vielen Minuten ohne Berührung der Bildschirmschoner startet. Den Fotoordner wählst du aus den **Medien** in Home Assistant, ohne eine Adresse einzutippen. Du bestimmst, wie lange ein Foto bleibt, was dabeisteht und wo. Mit **Gleich als Bilderrahmen starten** zeigt das Display zuerst Fotos. Eine Berührung führt zur Tagesansicht. Ohne Ordner erscheint die Uhr.

![Fotorahmen mit Beispielbild](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-photo.png)

**Nachts** wird die Anzeige dunkler, von Anfang an zwischen 22 und 6 Uhr. Uhrzeiten und Helligkeit änderst du unter **Ruhe und Nacht**.
**Bewegung:** Wähle unter **Ruhe und Nacht** bis zu vier Bewegungsmelder aus Home Assistant. Das Display geht an, sobald jemand davor steht, und auf Wunsch wird es ganz schwarz, wenn sich nichts mehr bewegt. Meldet sich kein Sensor, bleibt es an. Eine Anmeldung mit PIN verlängert Bewegung nicht. Alltagshub zeichnet ein schwarzes Bild. Die Beleuchtung des Tablets schaltet nur das Tablet selbst.

**Vor Einbrennen schützen** verschiebt alles alle zwei Minuten um ein winziges Stück und lässt die Uhr auf dem Bildschirmschoner wandern.

![Bewegungsmelder für das Wanddisplay](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-motion.png)

**Wer zu Hause ist:** Unter **Inhalt** zeigst du auf Wunsch nur die Aufgaben von allen, die da sind, und einzelne Karten nur, wenn bestimmte Personen zu Hause sind. Dafür muss die Person unter **Haushaltsmitglieder** mit Home Assistant verknüpft sein. Weiß Home Assistant nicht, wo jemand ist, wird nichts ausgeblendet. Das ist kein Schutz für Privates, dafür gibt es die **Sperre**.

![Karten, die nur erscheinen, wenn jemand da ist](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-home.png)

**Display live gestalten**

Tippe beim Display auf **Gestalten** oder auf das kleine Bild. Der Editor zeigt deine echten Inhalte als Karten, die du anfassen kannst. Änderst du nichts an Plätzen und Größen, bleibt es am Tablet bei der einen Seite. Aufgaben werden dabei nicht abgehakt und nichts startet versehentlich.

- **Verschieben:** Ziehe eine Karte mit Finger oder Maus an ihren Platz. Das geht innerhalb der Seitenspalte und zwischen Seitenspalte und Hauptbereich. Ziehst du die Aufgaben auf die andere Seite, tauschen beide Bereiche.
- **Größe und Breite:** Tippe eine Karte an und wähle **Klein**, **Normal** oder **Groß**. Die Breite der Seitenspalte stellst du an der Trennlinie ein.
- **Inhalte:** Unter **Inhalte** schaltest du Karten ein und aus. Neben Terminen, Essen, Einkauf und Wetter gibt es Stundenplan, Müllabfuhr, Notiz, Countdown, Geräte, Hubits und Wochenziel, Missionen, überfällige Aufgaben, Aufgaben ohne Zuständigkeit, Vorräte, Hauswartung, Projekte, belegte Plätze und Geräte wie die Waschmaschine, Abstimmungen und die Pinnwand. Karten ausgeschalteter Module stehen darunter als Hinweis.
- **Ansicht:** Prüfe Quer- und Hochformat. Passt nicht alles auf einen Blick, sagt der Editor das.
- **Tastatur:** Wähle eine Karte mit Tab. Pfeiltasten verschieben, Plus und Minus ändern die Größe, Entf blendet aus.
- **Zurück:** **Rückgängig** nimmt den letzten Schritt zurück, **Anordnung zurücksetzen** stellt die Standardanordnung her und behält Inhalte und Personen.

![Wanddisplay live gestalten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-live-editor.png)

**Fertig** schließt den Editor. Gespeichert wird erst mit den Einstellungen. Der Fortschritt einzelner Personen erscheint nur in Prozent und nur, wenn die Person dem Teilen im eigenen Profil zugestimmt hat.

**Profilbilder der Mitglieder:** Unter **Einstellungen → Mitglieder** je Haushaltsperson eine JPEG-, PNG- oder WebP-Datei bis 10 MB auswählen oder ein vorhandenes Bild entfernen. Der Browser verkleinert das Foto auf 128×128 Pixel, der Server prüft es und speichert es ohne Metadaten neu. Wie gewohnt den Einstellungsentwurf speichern oder verwerfen. Die Bilder erscheinen als runde Avatare im Wandmodus und in der Mitgliederübersicht, sind für berechtigte Haushaltsansichten sichtbar und in der Haushaltssicherung enthalten. Verknüpfte lokale HA-Personenbilder oder Initialen dienen als Fallback. Eingeschränkte Konten können keine Haushaltsprofile bearbeiten.

**Nur Kalender**

Das Display kann auch nur einen Familienkalender zeigen, zum Beispiel im Flur. Wähle die Vorlage **Kalender** oder bei einem Display unter **Inhalt** den Punkt **Nur Kalender**. Zeitraum und Aufteilung stehen gleich darunter, die Zuordnung der Kalender unter **Gestalten**.

- **Zeitraum:** Tag, Woche oder Monat. Am Display wechselst du jederzeit. Nach drei Minuten ohne Berührung erscheint wieder die eingestellte Ansicht mit dem heutigen Tag.
- **Aufteilung:** **Nach Personen** gibt jeder Person eine eigene Spalte oder Zeile. **Gemeinsam** zeigt alles in einem Zeitplan.
- **Wem gehört welcher Kalender?** Ordne jeden Kalender einer Person zu, zeige ihn für alle oder lass ihn weg.
- **Aufgaben der laufenden Woche zeigen** blendet die geplanten Aufgaben mit ein.
- **Personen:** Am Display blendest du einzelne Personen mit einem Tipp auf ihren Namen aus und wieder ein.

![Wanddisplay nur mit Kalender](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-calendar.png)

![Ein Tag nach Personen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-calendar-day.png)

Jedes Display kann eine eigene Ansicht haben: in der Küche Karten, im Flur nur der Kalender.

**Hintergrund: Motiv oder eigenes Bild**

Beim Display gibt es unter **Aussehen → Hintergrund** mit **Motiv von Alltagshub** sechs fertige Landschaften: Hügel, Berge, Meer, Wald, Abendrot und Winter. Du musst nichts hochladen. Im dunklen Design zeigt das Display das Motiv bei Nacht.

![Motive für das Wanddisplay](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-scenes.png)

Für ein Foto wählst du **Eigenes Bild** und lädst es hoch. **Bild abschwächen** macht es ruhiger, damit die Karten gut lesbar bleiben. Jedes Display kann ein eigenes Bild haben oder dem Standard folgen.

![Eigenes Hintergrundbild](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-background.png)

- Erlaubt sind JPEG, PNG und WebP, bis zu 12 Bilder. Der Browser verkleinert große Fotos vor dem Hochladen.
- Die Bilder bleiben in deinem Home Assistant. Ort und andere Zusatzdaten werden entfernt.
- Bei hohem Kontrast und E-Ink erscheint kein Bild.
- Die Bilder sind nicht in der Alltagshub-Sicherung enthalten. Eine Sicherung von Home Assistant enthält sie.

**Am Display wechseln:** Gibt es mehrere Displays, steht oben rechts direkt neben dem Ausgang die Auswahl **Anzeige**. Sie legt fest, welchen Aufbau dieses Display zeigt. **Standard** ist der Aufbau ohne eigenen Namen. Mit der Person daneben hat die Auswahl nichts zu tun. Zeigt die neue Anzeige mehr als die aktuelle, etwa normal statt diskret, fragt das Display nach der Wand-PIN, sofern eine gesetzt ist. Unter **Für alle Displays → Zwischen den Displays wechseln** schaltest du die Auswahl aus.

**Bildschirmschoner:** Unter **Ruhe und Nacht** wählst du Fotos, ein Video aus HA-Medien, eine Kamera, eine sandbox-geschützte HTTPS-Webseite oder nur die Uhr. Die Kamera nutzt den nativen HA-Player, sofern geladen, oder einen lokalen MJPEG-Stream; bei reduzierter Bewegung oder einem Streamfehler bleiben Standbilder möglich. Bildgröße, Ausschnitt, eine von neun Positionen für die Angaben und was dabeisteht, legst du dort ebenfalls fest, für jedes Display einzeln. Externe Seiten müssen die Einbettung erlauben; eine leere Anzeige kann jederzeit durch Antippen verlassen werden. Die Einstellungen erscheinen nie auf dem Wanddisplay selbst.

**Eigene Knöpfe:** Unter **Inhalt → Eigene Knöpfe** bis zu acht benannte Buttons für öffentliche Haushaltsinformationen, Notfallkontakte, Babysitter-Hinweise, HTTPS-Links, eine vorhandene HA-Bildentität (`image.*`) mit Gäste-WLAN-QR-Code, selbst erzeugte QR-Codes oder geschützte Notizen hinzufügen. Bei aktiver Kindersperre sind externe Links nur zur Ansicht verfügbar.

**Geschützte Inhalte:** Zuerst eine Wand-PIN setzen, dann unter **Inhalt → Eigene Knöpfe** einen Button „Geschützte Notiz“ oder „Gäste-WLAN QR-Code erstellen“ hinzufügen und die allgemeinen Einstellungen speichern. Anschließend den Button in den regulären Einstellungen erneut öffnen und als HA-Administrator den geschützten Text bzw. den WLAN-Namen und das Passwort separat hinterlegen. Bestehende Geheimnisse werden nicht erneut in das Einstellungsformular geladen. Auf dem Wall Display ist zum Anzeigen die PIN erforderlich; geschützte Notizen erfordern zusätzlich ein HA-Administratorkonto. Nach 60 Sekunden, Schließen oder Verlassen des Modus wird der Inhalt ausgeblendet. QR-Codes entstehen lokal, ohne externen QR-Dienst. Zugangsdaten und private Texte werden in der lokalen HA-Speicherung hinterlegt, nicht in gewöhnliche Alltagshub-Datenansichten oder Haushaltsexporte übernommen; nach Wiederherstellung eines Haushaltsexports müssen sie erneut hinterlegt werden. Systembackups von Home Assistant können die lokale Speicherung enthalten. Die PIN ist kein Ersatz für die HA-Kontoberechtigungen. Öffentliche Buttons sowie Button-Titel bleiben sichtbar; keine Geheimnisse dort eintragen.

**Wer darf was sehen?** Unter **Sperre** wählst du **Alles sichtbar**, **Termine nur als Zeiten** oder **Erst nach der Wand-PIN**. Termine nur als Zeiten zeigt belegte Zeiten mit farbigen Markierungen; Titel werden für diesen Wand-Kalender serverseitig nicht ausgeliefert. Erst nach der Wand-PIN startet mit gesperrtem Display. Die Anzeige lässt sich manuell sperren und sperrt nach Ablauf der eingestellten Sitzungsdauer von 1–30 Minuten oder beim Wechsel in einen anderen Browser-Tab erneut. Die reguläre HA-Anmeldung und ihre Rechte bleiben unverändert. Die HA-Kontodaten selbst werden durch diesen Sichtschutz nicht zusätzlich verschlüsselt oder eingeschränkt.

**Persönliche Anmeldung:** Als Administrator unter **Für alle Displays → Persönliche PINs** je Haushaltsperson eine eigene PIN mit 4 bis 8 Ziffern speichern. Danach beim Display unter **Sperre** die **Persönliche Anmeldung** einschalten. Am Display eine Person auswählen und ihre PIN eingeben. Die Anmeldung ist zeitlich begrenzt; Abmelden beendet sie. Aufgabenaktionen werden mit Haushaltsperson, HA-Konto, Aufgabe und Zeitpunkt im lokalen Protokoll festgehalten. Administratoren sehen die letzten 100 Aktionen in den Einstellungen. PINs und Protokoll sind nicht Teil gewöhnlicher Alltagshub-Exporte. Keine HA-Berechtigungen werden durch eine Personen-PIN erweitert.

**Schneller Wechsel der Person:** Für ein gemeinsames Wandtablet mit einem Konto wie „Familie“ zusätzlich **Wechsel ohne PIN, wenn jemand keine hat** einschalten. Im Wandmodus steht der Wechsel direkt links neben dem Ausgang. Ein Tipp darauf öffnet die Auswahl, ein Tipp auf ein Profil wechselt sofort. Wer eine persönliche PIN hat, gibt sie weiter ein, zum Beispiel die Erwachsenen, damit Kinder sich nicht als jemand anderes ausgeben. Erledigt die aktive Person eine Aufgabe, die jemand anderem zugeteilt war, zählen Statistik, Hubits und Belohnungen für sie. Am Wandtablet und im Verlauf der Statistik steht dann „Erledigt von …“. Wer die Aufgabe ursprünglich hatte, bleibt unverändert sichtbar. Hakt jemand am eigenen Handy eine fremde Aufgabe ab, etwa ein Elternteil für sein Kind, bleibt die Gutschrift wie bisher bei der zugeteilten Person.

![Profilwechsel neben dem Ausgang](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-switch.png)

**Alte und langsame Tablets:** Alltagshub zeichnet auf dem Wanddisplay nur, was zu sehen ist, und misst, wie lange eine Seite braucht. Ist ein Gerät deutlich zu langsam, gehen dort Bewegungen und Unschärfe aus. Selbst wählen kannst du es unter **Geräteeinstellungen → Effekte**: Automatisch, Alle oder **Ruhig und schnell**. Auswahl und Messung bleiben in diesem Browser.

**E-Ink-Displays:** Schalte unter **Aussehen** den Punkt **Für E-Ink-Displays** ein. Alles erscheint rein schwarz auf weiß, ohne Schatten, Farben und Bewegung. So bleiben keine Schatten vom letzten Bild stehen.

**Aussehen:** Je Display sind hoher Kontrast, E-Ink, zusätzliche Muster und Formen, Schriftart, Textgröße bis 160 %, größere Touch-Ziele, reduzierte Bewegung, Hintergrund und Kartendeckkraft einstellbar. E-Ink und hoher Kontrast erzwingen undurchsichtige Karten. E-Ink/reduzierte Bewegung unterdrücken Videos und externe bewegte Inhalte sowie Animationen; Kameras zeigen Standbilder.

**Tippen ohne Tastatur:** Erscheint beim Antippen keine Tastatur, zum Beispiel auf einem Raspberry Pi, bringt Alltagshub eine mit. Öffne das Display, dann **Eingabe**, und wähle **Alltagshub-Tastatur**. Mit **Eingabe testen** siehst du sofort, ob sie passt. Am Display tippst du unten auf den Eintragen-Knopf und schreibst zum Beispiel "Milch und Brot" oder "morgen um 15 Uhr Zahnarzt". Danach wählst du Einkaufsliste, Termin oder Aufgabe. PIN und Zugangsdaten gibst du weiter über ihre eigenen Felder ein. Wechselt oder sperrt das Display, ist angefangener Text weg.

![Schreiben am Wanddisplay mit der Alltagshub-Tastatur](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-wall-typing.png)

**Kleine und hochkant montierte Displays:** Passt nicht alles auf den Bildschirm, steht oben, was heute zählt. Der Pfeil unten führt Stück für Stück bis zum Ende. Uhr und Datum richten sich nach der Zeitzone von Home Assistant, auch wenn das Tablet anders eingestellt ist.

**Kindersperre:** Unter **Für alle Displays → Kindersperre** eine PIN mit 4 bis 8 Ziffern setzen. Wer den Wandmodus verlassen will, muss sie dann eingeben. Home Assistant prüft die PIN, gespeichert wird nur ein gesalzener Hash, und nach fünf Fehlversuchen wartet das Tablet eine Minute. Die PIN hält Kinder in der Wandansicht. Sie ist keine Zugriffskontrolle: Was das Tablet-Konto ändern darf, entscheiden sein Home-Assistant-Konto und seine Alltagshub-Rolle. Beim Verlassen wird der Sperrstatus stets neu abgefragt. Ist Home Assistant nicht erreichbar, bleibt der Wandmodus aktiv; über **Erneut versuchen** kannst du den Status nach Wiederverbindung prüfen. Beim Wechsel des Kontos oder der Zugriffssitzung werden Wandmodus, PIN-Eingabe und zwischengespeicherte Kalender- und Fotodaten verworfen. Ein verzögertes Ergebnis aus einer früheren Sitzung oder Medienauswahl wird nicht mehr angezeigt. Die PIN lässt sich auch über die Tastatur eingeben; Rücktaste löscht eine Ziffer, Escape schließt den PIN-Dialog, ohne den Wandmodus zu verlassen. Im Browser-Vollbild kann Escape zuerst das Vollbild beenden; der Wandmodus bleibt dabei aktiv und die PIN-Sperre bleibt bestehen. Tab bleibt in der geöffneten Ansicht. Der Bildschirmschoner lässt sich auch per Tastatur beenden.

**Empfohlenes Konto:** Dem Tablet ein eigenes Home-Assistant-Konto ohne Administratorrechte geben. Unter **Benutzer & Zugriff** erlaubt die Rolle **Mitglied** mit „darf Aufgaben anderer ändern“, dass alle ihre Aufgaben an der Wand abhaken. Die Rollen **Kiosk** oder **Anzeige** zeigen die Ansicht ohne Abhaken.

### Anzeige im Zimmer

Ein kleines Tablet am Bett wird zur Anzeige für eine Person. Du richtest sie unter **Einstellungen → Wanddisplay → Neues Display → Am Bett** ein, für jede Person einzeln.

- **Für Kinder:** Eine ruhige Uhr mit Farben zeigt, wann noch Nacht ist, wann bald Morgen ist und wann sie aufstehen dürfen. Du legst die Zeiten für Schultage und für Wochenenden und Ferien fest, und die Schlafenszeit lässt sich vorher ankündigen. Abends steht dort, was vor dem Schlafen noch zu tun ist.
- **Für Großeltern:** Uhr, Datum, Termine von heute, Aufgaben und Medikamente in sehr großer Schrift, mit je einem großen Knopf.
- **Hilfe rufen:** Die Knöpfe **Kommst du bitte?** und **Ich brauche Hilfe** schicken eine Mitteilung an die Handys, die du auswählst. Auf der Anzeige steht, wer antwortet. Das ersetzt keinen Notruf und kein Hausnotrufgerät.
- **Echte Knöpfe:** Unter **Für alle Displays → Hilferuf: Klingel und Knöpfe** verbindest du für jede Person einen Knopf aus Home Assistant, zum Beispiel einen Funkknopf am Bett oder am Handgelenk. Er ruft sofort, ohne Rückfrage.
- **Hier klingelt etwas:** An derselben Stelle wählst du, was bei euch passieren soll, wenn jemand Hilfe ruft, auch aus einem verbundenen Haushalt: eine Türklingel, ein Licht, eine Szene oder ein Skript.
- **Nachrichten:** Auf Wunsch erscheinen neue Nachrichten in großer Schrift, mit Antwortknöpfen und zum Vorlesen. Wer im Raum ist, kann sie lesen.
- **E-Ink:** Die Anzeige gibt es auch schwarz auf weiß und ohne Bewegung, für E-Ink-Geräte.

Tippe danach auf **QR-Code zeigen** und scanne ihn mit dem Gerät, auf dem du dich bei Home Assistant angemeldet hast. **Hier starten** öffnet die Anzeige auf diesem Gerät.

![Anzeige für ein Kind: Aufstehen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-room-child.png)

![Anzeige für Großeltern mit Medikamenten und Hilfe-Knopf](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-room-care.png)

![Nachricht mit Antwortknöpfen im Zimmer](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-room-message.png)

## 12. Benutzer und Sicherheit

### Optionales Kinderdashboard

Die Kinderansichten sind bunt und verspielt, mit großen Karten, einem Emoji pro Aufgabe und einer kleinen Feier, wenn alles erledigt ist.

Ein Administrator kann unter **Verwaltung → Benutzer & Geräte** ein nicht-administratives HA-Konto mit der Rolle Kind versehen, es mit einer Haushaltsperson verknüpfen und die Darstellung auswählen: Standard (aus), Abenteuer (ca. 4–7 Jahre), Entdecker (ca. 8–12 Jahre) oder Teens (ab ca. 13 Jahren). Die Altersbereiche sind Orientierung; es wird kein Geburtsdatum benötigt. Das Kind meldet sich mit seinem eigenen HA-Konto an und sieht seine eigenen heutigen Aufgaben, Checklisten-Schritte und den persönlichen Wochenfortschritt. Sterne stehen nur für erledigte Aufgaben, nicht für ein Guthaben. Bei freigegebenem Einkaufsmodul bleibt die bestehende gemeinsame Einkaufsliste optional aufklappbar. Keine zusätzlichen Berechtigungen für private Profile, Finanzen, direkte Belohnungseinlösung oder HA-Geräte. Die Einschränkungen gelten in Alltagshub, nicht für die restliche Home-Assistant-Oberfläche.

Unter Aufgabenverwaltung → Aufgabenvorlagen → Kinder & Familienroutinen stehen acht bearbeitbare Routinen mit Checklisten bereit. Sie werden als unplanter Entwurf übernommen; eine erwachsene Person passt sie an, weist sie zu und speichert bewusst. Im persönlichen Belohnungswelt gibt es 22 bearbeitbare Ideen für unterschiedliche Altersgruppen und gemeinsame Aktivitäten. Grundbedürfnisse oder Zuwendung sind nicht an Punkte zu knüpfen.

**Kindershop mit Elternfreigabe:** Aktiviere Erfolgswelt und Belohnungswelt sowie das Kinderdashboard. Unter Benutzer & Geräte → Kinderkonto → Kinder-Belohnungswelt verwalten → Belohnungen laden kann ein entsperrter HA-Administrator Angebote anlegen, bearbeiten oder ausdrücklich löschen und Anfragen freigeben oder ablehnen. Altersgerechte Ideen sind auswählbar. Im Kinderkonto unter Meine Belohnungen → Belohnungen laden sind verfügbare Alltagspunkte, eigene Angebote und Anfragestatus sichtbar. Anfragen können zurückgezogen werden. Punkte werden ausschließlich bei ausdrücklicher Freigabe und ausreichendem aktuellem Guthaben einmalig in der vorhandenen Punktehistorie abgezogen. Nach Änderungen des Angebots muss eine offene Anfrage abgelehnt und neu gestellt werden. Es erfolgen keine realen Käufe, Zahlungen oder Geräteaktionen. Anfragen bleiben lokal im laufenden Haushalt; sie sind nicht Bestandteil des regulären Belohnungs-Backups und gehen bei einer vollständigen Wiederherstellung verloren. Die bereits verbuchten Einlösungen folgen weiterhin der vorhandenen Backup-Logik.

**Eigenes Design:** Über **🎨 Design** oben im Kinderdashboard sucht sich dein Kind selbst ein Design aus. Für Abenteuer und Entdecker gibt es Kunterbunt, Weltall, Unterwasser, Dinos & Dschungel, Zauberwald, Wolken & Regenbogen und Sportplatz. Teens wählen zwischen Klassisch, Retro, Nacht und Natur. In den jüngeren Designs begleitet eine kleine Figur den Tag, und ein Bild wächst mit jeder erledigten Aufgabe. Es wird nie kleiner, und es gibt keine Serien, die abreißen können. Die Auswahl gilt pro Kind auf diesem Gerät.

![Design aussuchen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-child-design-picker.png)

![Design Weltall](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-child-design-space.png)

![Design Dinos & Dschungel](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-child-design-jungle.png)

**Routinen mit Bildern:** Hat eine Kinderaufgabe eine Checkliste, zeigen die bunten Kinderdashboards den aktuellen Schritt mit einem großen Bild und darunter alle Schritte als kleine Bilder. Erledigte Schritte bekommen einen Haken. Die Bilder kommen aus dem Schrittnamen, zum Beispiel „Zähne putzen“ 🪥, „Schuhe anziehen“ 👟 oder „Schlafanzug“ 🌙.

**Große Bilder:** Für Kinder, die noch nicht lesen, zeigt das Kinderdashboard jede Aufgabe als großes Bild. Ein Tipp auf das Bild liest den Namen vor, wenn das Gerät eine lokale Stimme hat. In der Darstellung Abenteuer ist das von Anfang an eingeschaltet; der Knopf **Große Bilder** schaltet es pro Gerät um.

**Routine-Modus:** Aufgaben mit mindestens zwei Checklistenschritten haben den Knopf **Los geht’s** (Entdecker: **Routine starten**). Er öffnet eine Vollbildansicht mit genau einem Schritt, großem Bild und dem Knopf **Geschafft!**. Am Ende meldet das Kind die Aufgabe fertig. Mit Freigabe geht sie wie gewohnt an die Eltern.

**Sparglas:** Unter **Mein Taschengeld & Wünsche** zeigt jeder Wunsch ein Glas, das sich mit dem aktuellen Guthaben füllt. Erfüllte Wünsche bekommen ein 🎉.

### Taschengeld, Wünsche und gemeinsame Aktivitäten

Ein entsperrter HA-Administrator aktiviert pro Kinderkonto optional „Taschengeld & Wünsche freigeben“. Im Kinderdashboard erscheint der Bereich nach Verknüpfung mit einer Haushaltsperson. Unter Benutzer & Geräte → Kinderkonto → Taschengeld & Wünsche verwalten werden regelmäßige Wochen- oder Monatsbeträge, erhaltenes Bargeld und Ausgaben dokumentiert. Alle Beträge werden in Eurocent geführt, ohne Bankverbindung, Überweisung oder automatische Zahlung. Die aktuelle Periode kann einmalig nach ausdrücklicher Bestätigung verbucht werden; keine rückwirkende automatische Nachzahlung. Kinder dürfen Wünsche mit Sparziel anlegen und offene Wünsche entfernen, aber keine Geldbuchungen verändern. Eltern können Wünsche als erfüllt kennzeichnen, ohne automatisch Geld abzuziehen. Sparfortschritte beziehen sich jeweils auf dasselbe Guthaben und reservieren kein Geld. Die Daten bleiben lokal, konto- und personengebunden im separaten Zugriffsspeicher. Bei geänderter Personenverknüpfung wird das bisherige Guthaben nicht automatisch übernommen. Normale Alltagshub-Haushaltsbackups enthalten diesen Speicher nicht; verwende vollständige HA-Sicherungen. Ein Haushaltsreset setzt ihn nicht automatisch zurück.

Bei aktivem Familienmodul stehen auf Heute und Familie sowie in der aktivierten Kinderansicht bewusst gemeinsam freigegebene Ziele und Aktivitäten zur Verfügung. Administratoren legen Ziele mit einer Zielanzahl an, korrigieren den gemeinsamen Fortschritt und planen Aktivitäten mit Datum und Art. Nur Haushaltsteilnehmer erhalten diese gemeinsame Übersicht; private Profile werden nicht einbezogen. Für Wanderungen und Radtouren kann ein gespeicherter öffentlicher Komoot-Tourenlink hinterlegt werden. Nur Erwachsene können ihn ausdrücklich öffnen; keine automatische API-Synchronisierung, Live-Standortverfolgung, Zugangstoken oder externe Abfrage. Die gemeinsame Planung liegt ebenfalls im separaten Zugriffsspeicher und wird durch das normale Haushaltsbackup nicht erfasst. Keine automatische Kalenderbuchung.

HA-Administratoren öffnen Einstellungen → Allgemein → Zugriff & Wandansicht → Benutzer & Geräte. Bestehende aktive Konten ohne ausdrückliche Zuweisung behalten ihre bisherigen Rechte; HA-Administratoren bleiben Administratoren.

**Alte Geräte vergessen:** Unter **Geräte & Sitzungen** steht bei jedem Gerät, wann es zuletzt benutzt wurde. **Freigeben** und **Widerrufen** ändern den Zugriff, **Vergessen** nimmt ein Gerät ganz aus der Liste. Wer es noch benutzt, meldet es danach neu an. Mit **Widerrufene Geräte nach 90 Tagen von selbst vergessen** räumt sich die Liste allein auf. Freigegebene Geräte bleiben immer. Sind alle 2.000 Plätze belegt, sagt Alltagshub das und nennt den Weg hierher.

| Rolle | Zugriff |
| --- | --- |
| Mitglied | Gemeinsame Module; eigene und optional fremde Aufgaben bearbeiten. |
| Kind | Eigene heutige Aufgaben und gemeinsame Einkaufsliste. |
| Gast | Befristeter Zugang zur gemeinsamen Einkaufsliste. |
| Kiosk | Heutige Aufgaben lesen, gemeinsame Einkaufsliste bearbeiten. |
| Anzeige | Heutige Aufgaben ausschließlich lesen. |
| Gesperrt | Kein Haushaltszugriff. |

Für verwaltete Konten persönliches Passwort setzen, Rolle mit Gerätepflicht speichern, auf dem Gerät mit eigenem HA-Konto anmelden und Freigabe beantragen. Nach Freigabe mit persönlichem Passwort entsperren. Sitzungen enden nach 15 Minuten Inaktivität oder spätestens 12 Stunden. Sperren, Passwortänderung oder Gerätewiderruf beenden entsprechende Sitzungen. Gerätekennungen sind keine HA-Zugangstoken. Beim Benutzerwechsel das HA-Konto wechseln.

Der zusätzliche Schutz für Verwaltungseinstellungen ist unter Passwort & Sicherheit konfigurierbar; Passwort zweimal identisch eingeben. HA-Administratorrechte bleiben erforderlich. Alltagshub-Rollen schützen ausschließlich Alltagshub. Rollen und Geräte sind separat gespeichert und überstehen Haushalts-ZIP-Wiederherstellung und Haushaltsreset; sichere die HA-Installation zusätzlich nativ.

## 13. Home Assistant, Lovelace und Automatisierungen

In der Aufgabenplanung kann nach Auswahl einer HA-Entität der aktuelle Zustand mit **Vorherigen Zustand übernehmen** bzw. **Neuen Zustand übernehmen** in den Entwurf kopiert werden. Beobachte einen erfolgreichen Geräteablauf selbst, verwende zwei unterschiedliche gültige Zustände und speichere bewusst. Bestehende Werte werden nur nach Bestätigung ersetzt. Kein Gerät wird gesteuert und die Erfassung beweist keinen erfolgreichen Ablauf.

Unter Aufgaben → Bearbeiten → **Automatisch erledigen** gibt es aufklappbare Beispiele für sichere Geräteverknüpfungen. Ein Saugroboter sollte nur über eine eindeutig erfolgreiche Reinigung und eine Waschmaschine nur über ein bestätigtes Programmende verknüpft werden. Ein Docking-Zustand oder Stromabfall allein genügt nicht. Wähle die tatsächlich vorhandene Entität und Zustände manuell, teste die Zuordnung vor dem Speichern. Diese Verknüpfung selbst steuert keine Geräte.

Unter Geräte & Dienste → Alltagshub findest du native Sensoren für Aufgaben, Einkauf, Vorräte, Wartung und Essensplan. Der Sensor mit dem Rezeptnamen ist aus Datenschutzgründen zunächst deaktiviert. Diese Entitäten kannst du für eigene HA-Dashboards und Automatisierungen nutzen. Erinnerungen und automatische Aufgabenerledigung müssen ausdrücklich konfiguriert werden.

### Geräte legen Aufgaben an

Die Waschmaschine ist fertig, und „Wäsche aufhängen“ steht bei jemandem auf der Liste, der zu Hause ist. Dafür brauchst du keine Automation und kein YAML.

1. Öffne **Einstellungen → Allgemein → Haushalt → Geräte, Licht & Ansagen** und tippe auf **Gerät verbinden**.
2. Wähle Waschmaschine, Trockner, Spülmaschine oder ein anderes Gerät. Alltagshub schlägt einen passenden Sensor aus Home Assistant vor.
3. Lege fest, wann es fertig ist. Bei einem Status ist das ein Zustand wie „finished“. Bei einem Strommesser ist es ein Wert, zum Beispiel unter 5 Watt für 3 Minuten. Vorher muss der Wert darüber gelegen haben, so zählt nur ein echter Durchlauf.
4. Lege fest, was zu tun ist und wer es macht: wer gerade zu Hause ist, fair verteilt oder immer dieselbe Person.

![Waschmaschine verbinden](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-device-task.png)

- **Wer gerade zu Hause ist** nutzt die Personen aus Home Assistant, die ihr unter Mitglieder verknüpft habt. Ist niemand da, wartet die Aufgabe, und wer zuerst nach Hause kommt, bekommt sie.
- Es ist immer nur eine Aufgabe einer Art offen. Ohne **Auch mehrmals am Tag** entsteht höchstens eine pro Tag.
- Im Haushaltsurlaub entstehen keine Aufgaben. Das Gerät selbst wird nie geschaltet.
- Dieselben Optionen findest du im Aufgabeneditor unter **Intelligente Aufgabenverteilung**.

### Feiern mit Licht und Ansage

Schalte unter **Einstellungen → Allgemein → Haushalt → Geräte, Licht & Ansagen** die Option **Erfolge feiern** ein. Wähle Lampen, eine Farbe, eine Stimme und Lautsprecher, und wann gefeiert wird: wenn alle Aufgaben des Tages erledigt sind, wenn jemand mit allem fertig ist, wenn eine Belohnung eingelöst wird oder bei einer neuen Stufe. Der letzte Anlass erscheint, sobald Erfolgsereignisse für Home Assistant eingeschaltet sind. Nach wenigen Sekunden ist das Licht wieder genau wie vorher.

![Einstellungen zum Feiern](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-celebrations.png)

Das Feiern ist zunächst aus und läuft nur in der eingestellten Zeit, anfangs von 8 bis 20 Uhr. Namen werden nur genannt, wenn ihr es erlaubt. Manche Stimmen laufen über einen Dienst im Internet, der Satz geht dann dorthin. Mit einer lokalen Stimme wie Piper bleibt er zu Hause. **Jetzt ausprobieren** spielt einmal alles ab.

### Listen, Kalender, Aktionen und Ereignisse

Alltagshub stellt vier native Entitäten bereit. Abschalten kannst du sie unter **Einstellungen → Integrationen → Alltagshub in Home Assistant**.

| Entität | Was sie kann |
|---|---|
| `todo.alltagshub_einkaufsliste` | Die gemeinsame Einkaufsliste. Hinzufügen, abhaken, umbenennen und löschen wirkt direkt in Alltagshub. „Milch (2 Liter)“ wird zu Artikel und Menge. |
| `todo.alltagshub_aufgaben` | Alle Aufgaben dieser Woche mit Fälligkeit und Person. Du kannst neue anlegen, sie abhaken und auf einen anderen Tag dieser Woche legen. |
| `calendar.alltagshub_haushaltsplan` | Die geplanten Aufgaben als ganztägige Termine („Staubsaugen · Alex“). |
| `calendar.alltagshub_essensplan` | Die geplanten Mahlzeiten („Abendessen: Suppe“). |
| `calendar.alltagshub_reisen` | Eure Reisen mit Ziel. Erscheint mit der ersten Reise. |
| `todo.alltagshub_packliste` | Die Packliste der nächsten Reise, ohne private Einträge. Hinzufügen und abhaken geht auch hier. |
| `sensor.alltagshub_tage_bis_reise`, `sensor.alltagshub_packliste_offen` | Tage bis zur nächsten Reise und Zahl der offenen Dinge. |

**Dashboard:** Für Wandtablet und Dashboards nimmst du die eingebauten Karten von Home Assistant, etwa die To-do-Listen-Karte mit `todo.alltagshub_einkaufsliste` oder die Kalenderkarte mit beiden Kalendern. Sie sind schneller und schöner als jede eigene Karte.

**Sprache (Assist):** Gib der Einkaufsliste in den Entitätseinstellungen einen Alias wie „Einkaufsliste“ und stelle sie für Assist bereit. Dann funktionieren die eingebauten Sätze wie „Setze Milch auf die Einkaufsliste“ oder „Was steht auf der Einkaufsliste?“. Mit der Aufgabenliste geht es genauso: Mit dem Alias „Aufgaben“ sagst du „Setze Müll rausbringen auf die Aufgabenliste“. Fragen wie „Was gibt es heute zu essen?“ funktionieren ohne Einrichtung, siehe [Sprachfragen mit Assist](#sprachfragen-mit-assist).

**Aufgaben aus Home Assistant anlegen:** Was du zu `todo.alltagshub_aufgaben` hinzufügst, auf einem Dashboard, per Sprache oder über einen KI-Agenten, wird in Alltagshub eine einmalige Aufgabe.

- Ohne Datum ist sie heute fällig. Eine Aufgabe für eine spätere Woche steht in der Liste, sobald diese Woche beginnt, in Alltagshub sofort.
- Sie wird wie jede andere Aufgabe fair verteilt und zählt 15 Minuten. Für eine bestimmte Person, eine andere Dauer oder eine Wiederholung nimmst du die Aktion `add_task`.
- Dieselbe offene Aufgabe wird nicht doppelt angelegt.
- Umbenennen, Wiederholungen und Löschen bleiben in Alltagshub, damit nichts aus Versehen verloren geht.
- Eingeschränkte Konten, etwa von Kindern, können hier angemeldet keine Aufgaben anlegen oder verschieben. Bei Sprache erfährt Alltagshub nicht, wer spricht. Sollen nur manche per Sprache Aufgaben anlegen, gib die Liste nicht für Assist frei.

**Aktionen für Automationen:**

```yaml
action: haushalt_planer.complete_task
data:
  task: Müll rausbringen   # Name wie in Alltagshub
  person: Alex             # optional
```

`complete_task` erledigt die passende offene Aufgabe dieser Woche, zuerst die von heute, und gibt Aufgabe, Person und Datum zurück. `haushalt_planer.add_shopping_item` mit `name` und optional `quantity` setzt einen Artikel auf die Liste. Typische Einsätze: NFC-Tag an der Mülltonne, ein Taster an der Haustür oder „Saugroboter fertig“ als Auslöser.

`add_task` legt eine Aufgabe an, zum Beispiel wenn der Wassertank des Saugroboters leer ist:

```yaml
action: haushalt_planer.add_task
data:
  name: Wassertank auffüllen
  person: Alex               # optional, sonst fair verteilt
  minutes: 5                 # optional
  skip_if_open: true         # nichts passiert, solange sie noch offen ist
```

`add_recipe` speichert ein Rezept von einer öffentlichen Webseite (`url`) oder aus `title`, `ingredients` und `instructions`. Mit `url` ruft dein Home Assistant diese Seite einmal ab. Dieselbe Adresse wird nie doppelt gespeichert. `plan_meal` setzt ein Gericht in den Essensplan, mit `title` und optional `date`, `slot` und `servings`. Ein gleichnamiges Rezept wird verknüpft. Alle Felder sind in Home Assistant unter **Entwicklerwerkzeuge → Aktionen** beschrieben.

`log_pet` trägt bei einem Haustier etwas ein:

```yaml
action: haushalt_planer.log_pet
data:
  pet: Luna        # Name wie in Alltagshub
  kind: walk       # food, walk, medicine oder other
  person: Alex     # optional
```

Jedes Haustier hat außerdem eigene Entitäten, zum Beispiel `button.alltagshub_luna_fed`, `button.alltagshub_luna_walked`, `sensor.alltagshub_luna_last_fed`, `sensor.alltagshub_luna_last_walk` und `binary_sensor.alltagshub_luna_on_lead`. Damit baust du etwa eine Ansage „Luna war seit acht Stunden nicht draußen“.

`add_packing_item` setzt mit `name` etwas auf die Packliste der nächsten Reise, auf Wunsch mit `person` und `trip`. `log_reading` trägt einen Messwert in ein Tagebuch ein, statt Blutdruck auch `glucose` mit `unit`:

```yaml
action: haushalt_planer.log_reading
data:
  person: Alex
  systolic: 128
  diastolic: 82
  pulse: 66        # freiwillig
```

Angemeldete Personen können damit nur in Tagebücher schreiben, die sie sehen dürfen. Wenn du unter **Einrichten → Wenn ein Wert nicht passt** das Ereignis einschaltest, sendet Alltagshub `alltagshub_reading_warning` mit `person`, `kind` (glucose, blood_pressure, pulse) und `level`, nie mit dem Wert.

**Ereignisse als Auslöser:** `haushalt_planer_task_completed` (Daten: `task`, `person`, `date`, `source`: app, todo, action oder device) und `haushalt_planer_shopping_item_added` (`name`, `quantity`, `source`). Notizen und private Bereiche sind nie enthalten. `haushalt_planer_pet_logged` (`pet`, `kind`, `person`, `time`, `source`) kommt bei jedem Eintrag für ein Haustier. `alltagshub_help_requested` (`person`, bei einem Ruf aus einem verbundenen Haushalt auch `household` und `connected`) kommt, wenn jemand um Hilfe ruft. `alltagshub_reward_granted` (`person`, `reward`, `points`, `entity_id`, `minutes`, `until`) sagt deinen Automationen, wer was eingelöst hat. Es ist zunächst aus, weil jede Automation diese Namen lesen kann. Einschalten kannst du es unter **Einstellungen → Allgemein → Haushalt → Geräte, Licht & Ansagen → Für eigene Automationen**.

Native Entitäten nutzen weiterhin die Berechtigungen von Home Assistant. Direkte Benutzeraufrufe dieser Aktionen setzen zusätzlich ein aktives Alltagshub-Konto mit uneingeschränktem gemeinsamem Zugriff ohne persönliche Sitzungsanforderung voraus. Eingeschränkte Konten und passwortgeschützte Haushalte nutzen das autorisierte Panel. Home-Assistant-Automationen ohne Benutzerkontext funktionieren weiterhin.

### Sprachfragen mit Assist

Alltagshub bringt dem eingebauten Assist-Agenten einige Sätze bei, ohne Einrichtung und ohne Automation. Sie funktionieren auf Deutsch, Englisch, Französisch, Niederländisch, Polnisch, Dänisch, Spanisch, Italienisch und Schwedisch, auf Sprachsatelliten, in der Companion App und im Assist-Dialog.

| Frage | Antwort |
|---|---|
| „Was gibt es heute zu essen?“ · „Was essen wir heute?“ | Die heute geplanten Mahlzeiten |
| „Was steht heute an?“ · „Welche Aufgaben sind heute noch offen?“ | Offene Aufgaben von heute mit Person |
| „Was muss Mia heute machen?“ | Offene Aufgaben dieser Person |
| „Was steht auf der Einkaufsliste?“ | Bis zu zehn offene Artikel |
| „Müll rausbringen ist erledigt“ · „Hake Staubsaugen ab“ | Hakt die passende offene Aufgabe dieser Woche ab, heute zuerst |

Abhaken per Sprache löst `haushalt_planer_task_completed` mit `source: voice` aus. Mit einem KI-Gesprächsagenten (OpenAI, Anthropic, Google) die Alltagshub-To-do-Listen und Kalender für Assist freigeben, dann beantwortet der Agent auch freie Fragen.

### Diktieren

In der Einkaufsliste, bei Aufgaben, To-dos, Mahlzeiten und Terminen steht ein Mikrofon im Feld. Tippe darauf und sprich, zum Beispiel „Milch und Brot“. Du siehst den verstandenen Text zuerst und kannst ihn ändern. Mehrere Artikel werden einzeln erkannt, bei einem neuen Termin auch Tag und Uhrzeit wie in „Zahnarzt morgen um 15 Uhr“. Gespeichert wird erst, wenn du es bestätigst.

![Diktieren im Einkauf](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-dictation.png)

Auch das Wanddisplay hat ein Mikrofon, sofern dort Einträge erlaubt sind. Dort wählst du nach dem Sprechen, ob es ein Artikel, eine Aufgabe oder ein Termin wird.

![Diktieren am Wanddisplay](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-dictation-wall.png)

Damit das Mikrofon erscheint, braucht es zwei Dinge:

1. In Home Assistant ist unter **Einstellungen → Sprachassistenten** ein Assistent mit Spracherkennung eingerichtet.
2. Du öffnest Home Assistant über eine sichere Adresse, die mit `https://` beginnt. Nur dann gibt der Browser das Mikrofon frei.

Deine Aufnahme geht an die Spracherkennung, die du in Home Assistant gewählt hast. Läuft sie bei dir zu Hause, bleibt sie dort. Nutzt sie einen Dienst im Internet, geht die Aufnahme an diesen Dienst. Alltagshub speichert keine Aufnahmen.

### Automationsrezepte

**Vorlagen in der App:** Unter Einstellungen → Integrationen → Automations-Vorlagen wählst du eine Vorlage (NFC-Tag, Waschmaschine, Saugroboter, Taster), den Auslöser und die Aufgabe. Alltagshub zeigt Auslöser, Wirkung und wie du es rückgängig machst und erzeugt das passende YAML zum Kopieren. In Home Assistant fügst du es unter Einstellungen → Automationen → neu → In YAML bearbeiten ein. Alltagshub legt selbst nichts an.

Kopierfertige Beispiele für **Einstellungen → Automatisierungen → Neu → YAML bearbeiten**. Entitäten wie `vacuum.robby` oder `person.alex` durch deine eigenen ersetzen.

**NFC-Tag an der Mülltonne:** antippen, und „Müll rausbringen“ ist erledigt.

```yaml
triggers:
  - trigger: tag
    tag_id: muelltonne
actions:
  - action: haushalt_planer.complete_task
    data:
      task: Müll rausbringen
```

**Saugroboter fertig:** Nach einer erfolgreichen Reinigung wird „Staubsaugen“ abgehakt.

```yaml
triggers:
  - trigger: state
    entity_id: vacuum.robby
    from: returning
    to: docked
actions:
  - action: haushalt_planer.complete_task
    data:
      task: Staubsaugen
```

**Lob für die Kinder:** Ansage, wenn Mia eine Aufgabe erledigt hat.

```yaml
triggers:
  - trigger: event
    event_type: haushalt_planer_task_completed
    event_data:
      person: Mia
actions:
  - action: notify.mobile_app_mias_tablet
    data:
      message: "Super, {{ trigger.event.data.task }} ist erledigt!"
```

**Einkaufsliste auf dem Heimweg:** Wer die Arbeit verlässt, bekommt eine Erinnerung, wenn etwas auf der Liste steht. Der Zustand der Liste ist die Zahl offener Artikel.

```yaml
triggers:
  - trigger: zone
    entity_id: person.alex
    zone: zone.arbeit
    event: leave
conditions:
  - condition: numeric_state
    entity_id: todo.alltagshub_einkaufsliste
    above: 0
actions:
  - action: notify.mobile_app_alex
    data:
      message: "{{ states('todo.alltagshub_einkaufsliste') }} Artikel auf der Einkaufsliste"
```

### Eigene Dashboard-Karten

1. Füge unter **Einstellungen → Dashboards → Ressourcen** das JavaScript-Modul `/haushalt_planer_static/overview-card.js` einmal hinzu. Ist es bereits registriert, aktualisiere die vorhandene URL und lade die Seite neu.
2. Öffne dein Dashboard, z. B. Fluvy, gehe auf **Bearbeiten → Karte hinzufügen** und suche nach **Alltagshub**.
3. Wähle eine Karte. Stelle Titel, Zeilenanzahl, kompakte Darstellung und Link ein. Wähle bei Bedarf Kalenderquellen, eine bestimmte Einkaufsliste oder einen Zeitraum aus.

Die Karten zeigen den Stand beim Öffnen und aktualisieren sich minütlich. Bearbeite Einträge über den Link zur passenden Seite. Meine Aufgaben braucht eine eindeutige Personenzuordnung. Der Kalender verwendet deine Alltagshub-Auswahl oder bis zu 20 im Editor gewählte HA-Kalender. Der Familienfortschritt zählt gemeinsame Wochenaufgaben. Die Familienübersicht zeigt Abwesenheiten und offene Aufgaben, keine privaten Profildaten. Die Stundenplan-Karte zeigt einen Tag oder die ganze Woche, für eine Person oder für alle. Zu sehen sind nur Pläne, die das angemeldete Konto sehen darf, und nie Noten. Gesperrte und eingeschränkte Konten sowie Konten mit zusätzlicher persönlicher Anmeldung erhalten keine Kartendaten.

| Karte | Typ |
|---|---|
| Meine Aufgaben | `custom:alltagshub-tasks-card` |
| Familienkalender | `custom:alltagshub-calendar-card` |
| Essensplanung | `custom:alltagshub-meals-card` |
| Einkaufsliste | `custom:alltagshub-shopping-card` |
| Familienfortschritt | `custom:alltagshub-progress-card` |
| Vorräte | `custom:alltagshub-pantry-card` |
| Wartung | `custom:alltagshub-maintenance-card` |
| Familienübersicht | `custom:alltagshub-family-card` |
| Stundenplan | `custom:alltagshub-timetable-card` |

![Dashboard-Karten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-dashboard-cards.png)

Die bisherige Sensorkarte bleibt als manuelle Karte verfügbar.

```yaml
type: custom:alltagshub-overview-card
view: tasks
# Optional: entity: sensor.<deine_entitaet>
# Optional: title: Aufgaben
```

Alternativen: `shopping` oder `calendar` (Datum der nächsten geplanten Mahlzeit, keine externen Termine). Prüfe die tatsächliche Sensor-ID in HA. Die Karte ist lesend und nutzt die vorhandenen HA-Sensorberechtigungen.

Systemdiagnose & Verlauf unter Einstellungen → Integrationen → Hilfe: Verbindungsstatus, Backend-/Frontend-Version und bis zu 300 gemeinsame Schreibvorgänge aus maximal 30 Tagen. Nur unveränderte Einkaufslistenstatus sind rückgängig machbar. Nur die lokale Einkaufsliste puffert Änderungen.

## 14. Datensicherung und Fehlerbehebung

**Diagnose und Reparaturen:** Unter Einstellungen → Geräte & Dienste → Alltagshub → Diagnose herunterladen bekommst du Anzahlen, Version und Modulstatus ohne Namen, Notizen oder private Einträge. Zeigt eine Einstellung auf eine Entität, die HA nicht mehr kennt (KI-Anbieter, Müllkalender, Gerät einer Aufgabe), erscheint unter Einstellungen → Reparaturen ein Hinweis mit dem nächsten Schritt. Er verschwindet von selbst, sobald es wieder passt.

Wenn die Verbindung fehlt, weist die Oberfläche auf möglicherweise veraltete Daten hin. Nur Hinzufügen und Abhaken auf der lokalen Einkaufsliste werden zwischengespeichert. Nach Wiederverbindung wechselt die Statusanzeige zurück auf Live, wenn das bestehende Live-Abonnement wieder verbunden ist. Der gemeinsame Datenstand wird im Hintergrund aktualisiert, sobald kein offener Entwurf, Dialog oder geschützter Bereich die Aktualisierung blockiert. Der Tablet-/Kiosk-Modus ist eine Darstellungs- bzw. Rollenoption; für einen Benutzerwechsel wechsle weiterhin das HA-Konto. Die eingeschränkte Kiosk-Ansicht zeigt nur zulässige Aufgaben und Einkaufsartikel.

Einstellungen → Allgemein → Daten & Sicherheit → Datensicherung: passenden Sicherungsumfang wählen und ZIP exportieren. Die vollständige Haushaltssicherung umfasst auch gemeinsame Inventar- und Erinnerungsdaten. Private Bereiche getrennt sichern. Haushalt-ZIP, normales JSON und CSV sind unverschlüsselt. Wähle im eigenen Familien- oder Finanzprofil **Verschlüsselte Sicherung**, gib ein separates Passwort mit mindestens 12 Zeichen zweimal ein und speichere die Datei. Die Verschlüsselung erfolgt lokal im sicheren Browserkontext (HTTPS), mit AES-256-GCM und PBKDF2-SHA-256 (600.000 Iterationen); das Passwort wird nicht gespeichert und kann nicht wiederhergestellt werden. Beim Import dieselbe verschlüsselte JSON-Datei unter **Private Sicherung importieren** wählen, Passwort eingeben und anschließend den Import ausdrücklich bestätigen. Alte unverschlüsselte JSON-Dateien funktionieren weiterhin. Das Verfahren schützt die exportierte Datei, nicht die Home-Assistant-Datenbank oder den CSV-Export. Maximal 8 MiB entschlüsseltes JSON. Nutze zusätzlich native HA-Backups. Wiederherstellung kann Daten verändern, deshalb vorher einen aktuellen Export und ein natives HA-Backup anlegen. Nach der Wiederherstellung bleiben Erinnerungen und automatisches Auffüllen der Einkaufsliste aus. Ein Hinweis sagt dir das, und du schaltest sie wieder ein, wenn alles stimmt.

| Problem | Lösung |
| --- | --- |
| Nach Update alte Oberfläche | HA neu starten, Ansicht neu laden, Backend-/Frontend-Version in Diagnose vergleichen. |
| „Alltagshub startet noch“ | Home Assistant lädt noch. Die Seite öffnet sich nach einem Moment von allein. |
| „Alltagshub lässt sich gerade nicht öffnen“ | Eure Daten sind sicher gespeichert. Tippe auf **Erneut versuchen** oder starte Home Assistant neu. Administratoren finden den Grund unter **Protokolle öffnen**, und unter **Technischer Grund** steht der kurze Text für eine Fehlermeldung. |
| Modul fehlt | Aktivierung und Rollenfreigaben prüfen. |
| Kalender leer | Leseberechtigung, Verfügbarkeit, ausgewählte Woche und Kalenderquelle kontrollieren; Termine laden. |
| Tablet bleibt nicht wach | Tablet-/Kiosk-Modus aktivieren, Browserunterstützung und sichtbaren Tab prüfen. |
| Mela-Import unvollständig | Importbericht ansehen; Dateigröße, Rezeptanzahl und Bildergrenzen beachten. |
| Keine Erinnerung | Datum/Uhrzeit, HA-Zeitzone und optionale Tablet-Hinweise bzw. HA-Benachrichtigungen prüfen. |
| Kein Zugriff | HA-Konto, Rolle, Gerätefreigabe und Sitzung prüfen; Administrator kontaktieren. |

Fehler und Wünsche bitte im [GitHub-Issue-Bereich](https://github.com/checkner89/alltagshub/issues) mit Version, Gerät, Browser und anonymisierten Screenshots melden. Ohne GitHub-Konto geht es auch per E-Mail an [info@alltagshub.app](mailto:info@alltagshub.app). Keine Passwörter, Tokens, private Daten oder vollständigen Backups veröffentlichen.

### Einrichtungsschwerpunkte
Der Einrichtungsassistent schaltet nur die Module ein, die sich aus deinen Antworten ergeben. Vor dem Speichern siehst du sie alle in der Übersicht. KI, private Finanzen und Benachrichtigungen werden nie automatisch freigeschaltet.

**KI-Bedienung:** Im Assistenten wird die ausgewählte AI-Task-Entität als KI-Anbieter bezeichnet. Kontextbezogene Eingabehinweise sind nur Beispiele, werden nicht in die Eingabe übernommen und nie automatisch an einen Anbieter übermittelt.

**KI-Textvorlagen:** Zwei allgemeine Textvorlagen je unterstütztem KI-Bereich füllen ausschließlich ein leeres Eingabefeld. Sie enthalten keine Daten aus deinem Haushalt. Eigene Eingaben bleiben erhalten; jede Anfrage benötigt weiterhin deine ausdrückliche Bestätigung.

**Kurz keine Verbindung:** Wacht das Handy gerade auf oder wechselt es das Netz, versucht Alltagshub es von selbst noch einmal. Erst wenn die Verbindung länger fehlt, steht dort „Keine Verbindung zu Home Assistant. Du siehst den letzten Stand.“ Sobald sie wieder da ist, verschwindet der Hinweis und alles ist aktuell. Tippst du ohne Verbindung auf etwas, das gespeichert werden müsste, sagt dir Alltagshub, dass es nicht gesendet wurde.

**Kalender und Verbindungsunterbrechungen:** Wochen- und Familienkalender unterdrücken Abfragen bei erkannter Offline-Verbindung. Bereits geladene, weiterhin freigegebene Termine werden während der Aktualisierung als bisheriger Stand angezeigt. Ist die automatische Aktualisierung aktiv, wird nach Wiederverbindung beim nächsten geeigneten Aktualisierungszyklus erneut geladen; bei manueller Aktualisierung bleibt die Entscheidung bei dir. Bei Profil-, Konten-, Wochen-, Quellen- oder Berechtigungswechsel wird der betroffene Cache verworfen. Termine werden nicht dauerhaft gespeichert. In Familienprofilen filterst du die bereits geladenen anstehenden Kalendertermine nach Kalender und Titel. Die Suche wird nicht gespeichert und bei Profil- oder Kontowechsel verworfen. **Als Entwurf übernehmen** steht nur für aktuell freigegebene, frisch geladene Termine und bei vorhandener Bearbeitungsberechtigung zur Verfügung. Bei Offline-Verbindung oder laufender Aktualisierung bleibt die Schaltfläche deaktiviert.

**Geräteübergreifende Bedienung:** Das Mehr-Menü behält den Fokus auf einem weiterhin verfügbaren Eintrag, wenn die Ansicht neu aufgebaut wird. Die Bildschirm-Wachhaltung wird nach einer unterbrochenen Anforderung erneut versucht, wenn die Ansicht sichtbar und die Funktion aktiv ist. Browserunterstützung bleibt erforderlich. Die Küchen-Schnellzugriffe verbinden Einkauf, Vorräte, Essensplan und Rezepte, sofern die Bereiche aktiviert sind; bei offenem Entwurf erfolgt kein direkter Wechsel. Es werden keine Vorräte oder Listen automatisch verändert. Erkannte Offline-Verbindungen verhindern neue Anfragen; bestätige Änderungen nach Wiederverbindung erneut, wenn sie nicht gesendet wurden.

### Einstellungen

**Schneller finden:** Gib oben im Suchfeld ein Wort ein, zum Beispiel Ferien, PIN oder Hintergrund. Ein Tipp auf den Treffer öffnet die richtige Stelle und hebt sie kurz hervor. Unter jedem Bereich steht in einem Satz, was darin zu finden ist.

![Einstellungen durchsuchen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-search.png)

Selten Gebrauchtes ist eingeklappt: Unter **Fortschritt & Hubits** stehen zuerst der Modus und die Schalter, darunter Stufen, Zählweise und Bonus. Barcodes, Kassenbons, Rückrufe und Wetter findest du gemeinsam unter **Produktdaten & Warnungen**.

Unter Einstellungen → Allgemein → Haushalt → Module & Zeiterfassung stehen die Module in Gruppen, zum Beispiel **Küche & Einkauf** oder **Gesundheit**. Jede Zeile hat ein Symbol, einen Namen und einen Satz dazu, wofür der Bereich gut ist. Neben jeder Überschrift siehst du, wie viele Bereiche der Gruppe eingeschaltet sind. Den externen Essenskalender wählst du in der separaten Zeile darunter. Räume und Benachrichtigungen werden nebeneinander angeordnet, auf schmalen Geräten untereinander. Raumname, HA-Verknüpfung und Benachrichtigungseinstellungen bearbeitest du weiterhin direkt; Änderungen werden erst mit den Einstellungen gespeichert. Bei der Datensicherung nutzt die modern gestaltete Dateiauswahl den nativen Dateidialog. Der Passwortstatus zeigt An (grün) bzw. Aus (rot); Passwortänderungen bleiben separat und erfordern weiterhin zwei übereinstimmende Eingaben. Die Systemdiagnose findest du im entzerrten Integrationsbereich.

![Aktive Module](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-modules.png)

![Raumkarten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-rooms.png)

![Benachrichtigungskarten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-notifications.png)

![Passwortschutz](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-security.png)

![Dateiauswahl](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-backup.png)

**Integrationen:** Jede Verbindung hat eine eigene Zeile, sortiert nach Home Assistant, künstlicher Intelligenz, Fahrzeugen, Rezepten und Vorräten. Rechts oder darunter steht, ob sie eingerichtet ist. Tippe auf eine Zeile, um sie zu öffnen. Was auf einer anderen Seite eingerichtet wird, findest du unter **An anderer Stelle eingerichtet**.

![Alle Integrationen auf einen Blick](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-integrations.png)
![Integration](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-integration.png)

![Module mobil](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-modules-mobile.png)

### Heute-Übersicht auf Desktop und Tablet

Die persönliche Heute-Übersicht nutzt ab 680 CSS-Pixel verfügbarer Kartenbreite klar getrennte Inhaltskarten. Auf breiten Ansichten erhalten Aufgaben mehr Platz, während Termine, Einkäufe und bei vorhandenen Mahlzeiten der Speiseplan eigene Karten bilden. Hinweise stehen als „Gut zu wissen“-Leiste oberhalb der Karten. Die Breite des Inhalts statt der Fensterbreite entscheidet über das Raster; die HA-Seitenleiste wird dadurch berücksichtigt. Auf schmalen Ansichten bleibt die bisherige einspaltige Anordnung erhalten. Die Kalendervorschau bleibt freiwillig und Zugriffsrechte ändern sich nicht.

![Heute-Übersicht · desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-today-overview-desktop.png)

![Heute-Übersicht · tablet](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-today-overview-tablet.png)

![Heute-Übersicht · mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-today-overview-mobile.png)

### Einkauf und Vorräte

Wähle die Einkaufsliste und starte den Abhakmodus mit **Einkaufen**; **Planen** kehrt zur normalen Ansicht zurück. Erfasse einzelne Artikel direkt oder mehrere zeilenweise ohne KI. Der getrennte KI-Assistent erklärt seine Funktion und erzeugt nach ausdrücklicher Freigabe prüfbare Vorschläge aus deinem Text. Beim Einkauf werden Verwaltungs- und KI-Hilfen ausgeblendet. In Vorräte sind Artikel, Bestand, Einheit und Kategorie direkt sichtbar; unter **Erweiterte Optionen** findest du Bestandsregeln, Einkaufsliste, automatische Nachbestellung auf die Liste, Lagerung und Notizen. Einkaufsgrenze bestimmt das Nachkaufen, Warngrenze die Warnung und Zielbestand die gewünschte Menge. Bestandsverlauf ist aufklappbar. Auf breiten Ansichten stehen die Kernbereiche nebeneinander, auf schmalen untereinander. Nach dem Einkauf aktualisierst du Vorräte bei Bedarf manuell; nichts wird automatisch aus erledigten Artikeln übernommen.

![shopping-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping-desktop.png)

![shopping-mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-shopping-mobile.png)

![pantry-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-pantry-desktop.png)

![pantry-mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-pantry-mobile.png)

### Heute – kompakte Übersicht

Ab 680 CSS-Pixel Inhaltsbreite stehen Aufgaben und direkt sichtbare Schnellaktionen links, Termine, geplante Mahlzeiten und Einkauf rechts. Relevante Hinweise stehen darüber in der „Gut zu wissen“-Leiste; ein einzelner Hinweis nutzt die gesamte Breite. Die Spalten haben unabhängige Höhen. Auf schmalen Geräten bleibt die einspaltige Ansicht mit aufklappbarer Schnellerfassung erhalten; die Schnellerfassung folgt nun direkt auf die Aufgaben. Termine bleiben freiwillig, es werden keine neuen Daten automatisch abgefragt.

### Rezepte, Essensplan und KI-Einstellungen

Die Rezeptdetailseite richtet Zurück und das Aktionsmenü an der Rezeptbreite aus. Auf größeren Inhaltsflächen stehen Bild und Titel sowie Zutaten und Zubereitung nebeneinander. Der Kochmodus und die Portionsberechnung bleiben erhalten. Im Essensplan steht die Woche im Mittelpunkt; Zutatenabgleich, Wochenvorlagen und KI-Hilfe folgen auf schmalen Geräten darunter und stehen auf breiten Geräten daneben. KI-Hilfe erklärt ihren Zweck und bleibt freiwillig. Verwaltung → Integrationen öffnet eine eigene Ansicht mit KI-Konfiguration und HA-Integration. Verwaltung → Einstellungen öffnet die Haushalts- und Systemeinstellungen. Beide verwenden weiterhin den gemeinsamen Einstellungsentwurf und dieselben Zugriffs- und Passwortprüfungen.

![recipe-detail-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-recipe-detail-desktop.png)

![meal-plan-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-meal-plan-desktop.png)

![meal-plan-mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-meal-plan-mobile.png)

![settings-ai-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-ai-desktop.png)

### Personalisierte Essensplanung

Unter Einstellungen → Personen → Ernährung & Vorlieben kannst du mit Zustimmung der jeweiligen Person Zutaten-Ausschlüsse, Abneigungen, Lieblingszutaten und Ernährungsweise erfassen. Diese Angaben liegen lokal im Haushaltsspeicher (und in vollständigen Administratorsicherungen); nur entsperrte Admin-Ansichten erhalten sie. Der KI-Assistent lässt dich Personen auswählen und ausschließlich die zusammengefassten Zutatenregeln in einen bearbeitbaren Text kopieren. Erst nach ausdrücklicher Sendebestätigung erhält der gewählte KI-Anbieter den Text; auch solche Regeln können Gesundheitsinformationen offenbaren. Vor der KI-Generierung kannst du die lokale Bibliothek durchsuchen und ein vorhandenes Rezept auswählen. Neue KI-Vorschläge enthalten Originalportionen, Zutaten, Zubereitung, Beschreibung, geschätzte Zeiten und Kategorien. Übernimm einen Vorschlag als Mahlzeitenentwurf, prüfe die Zutaten und wähle Datum, Portionen und optional Mitessende. Mit „Rezept & Mahlzeit speichern“ und Bestätigung speichert Alltagshub beide Datensätze gemeinsam, nutzt ein identisches Rezept wieder und verlinkt es. KI-Rezepte sind generiert, keine recherchierten Quellen; sie garantieren keine Allergensicherheit. Die bestehende Wochenberechnung gleicht die verknüpften Rezeptmengen mit den Vorräten ab. Nicht eindeutig interpretierbare Zutaten werden zur manuellen Prüfung angezeigt. Fehlmengen kommen erst auf deinen Befehl auf die Einkaufsliste. Vorschläge werden einzeln übernommen; es gibt noch keine automatische vollständige Wochenübernahme.

![meal-editor-desktop](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-meal-editor-desktop.png)

![meal-editor-mobile](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-meal-editor-mobile.png)

![food-profiles](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-food-profiles.png)

### Visuelle Essensplanung

Heute zeigt lokale Rezeptbilder, Zeiten (falls im Rezept vorhanden) und geplante Portionen. Ein Gericht erhält eine große Vorschau, mehrere Gerichte kompakte Karten. Rezept und Kochmodus lassen sich direkt öffnen. Im Wochenplan erscheinen kleine lokale Vorschaubilder. Der Tagesabgleich meldet nur eindeutig berechenbare Zutaten; manuelle Mengen und Einheiten müssen geprüft werden. Der Wochenabgleich bleibt separat. Für ein optionales KI-Rezeptbild im Rezepteditor muss ein Administrator eine bildfähige AI Task in HA bereitstellen, den Anbieter wählen und den Versand des Gerichtstitels bestätigen. Anbietergebühren möglich; das Ergebnis ist eine Illustration, kein echtes Gerichtsfoto. Erst Übernahme und Speichern ändern das Rezept. HA kann zusätzlich eine Kopie im Medienverzeichnis ablegen. Keine automatischen externen Bildabrufe.

### Haushaltsmitglieder und Familienorganisation

**Haushaltsmitglieder** sind Personen für die gemeinsame Aufgabenplanung, Verfügbarkeit, Wochenbudgets, Abwesenheiten und Ernährungswünsche. Die Einstellungen zeigen jedes Mitglied in einer eigenen Karte. **Familienorganisation** enthält separate private oder ausdrücklich freigegebene Profile für Babys, Kinder und Schule, Erwachsene, Angehörige, gemeinsame Familienaufgaben oder persönliche Aufgaben. Ein Familienprofil wird nicht automatisch zu einem Haushaltsmitglied. **Inventar** verwaltet Geräte, Möbel, Garantien und Wartungen; die Suche kann bei fehlenden Treffern zurückgesetzt werden. Bestehende Daten und Berechtigungen bleiben unverändert.

**Familienpinnwand:** Unter Familie den gemeinsamen Familienplan öffnen. Ein entsperrter Administrator kann Hinweise erstellen, bearbeiten, anheften und entfernen, optional ein Ablaufdatum (einschließlich dieses Tages) setzen und die Sichtbarkeit im Kinderdashboard ausdrücklich aktivieren (standardmäßig aus). Keine privaten Profildaten eintragen. Kinder können nur für sie freigegebene Hinweise lesen. Bei einer offenen Routine setzt **Schritt rückgängig** den letzten abgehakten Schritt in Checklistenreihenfolge zurück; der Abschluss der gesamten Aufgabe bleibt eine separate Aktion.

**Gemeinsame Familienbelohnungen:** Im gemeinsamen Familienplan legt ein entsperrter Administrator ein Ziel mit Zielwert, Einheit (Anzahl, Minuten oder Zielpunkte) und optionaler gemeinsamer Belohnung an, z. B. einen Spieleabend. Fortschritt in Einzelschritten oder als exakten Gesamtwert erfassen. Nach Erreichen des Ziels ausdrücklich bestätigen, dass die Familie die Belohnung erhalten hat. Die Bestätigung ist einmalig und schließt die Fortschrittsbearbeitung ab. Zielpunkte sind manuell erfasster Fortschritt, kein einlösbares persönliches Punkteguthaben; persönliche Punkte bleiben unverändert. Kinder können gemeinsame Ziele sehen, aber nicht bearbeiten oder bestätigen.

**Individuelle Aufgabenpunkte:** Bei aktivierten Challenges im Aufgaben-Planungseditor als Administrator Punkte pro Aufgabe festlegen: -1 nutzt die bisherige Aufwandformel (ein Punkt je angefangene fünf Minuten), 0 vergibt keine Punkte, 1–1000 legt einen festen Wert fest. Erledigte Vorkommen behalten ihre Wertung; aktuelle und zukünftige offene Vorkommen folgen den normalen Planungsregeln. Reine Geräteaufgaben ohne menschlichen Aufwand werden nicht gewertet. Einlösen und Archivierung nutzen das bestehende Punktesystem.

**Schulkalender-Anbindung:** Bietet die Schule einen ICS-Feed oder CalDAV an, zunächst [Remote Calendar](https://www.home-assistant.io/integrations/remote_calendar/) oder [CalDAV](https://www.home-assistant.io/integrations/caldav/) in Home Assistant einrichten. Im Schulkindprofil Kalendertermine → Kalender verbinden öffnen, die berechtigte Entität auswählen und aktualisieren. Als Hausaufgabe übernehmen öffnet einen bearbeitbaren Entwurf mit dem Terminbeginn als vorgeschlagener Fälligkeit; prüfen und ausdrücklich speichern. Keine direkten Schulzugangsdaten, automatische Synchronisierung oder Umgehung von HA-Berechtigungen. Voraussetzung ist ein entsprechender Export oder eine unterstützte Integration.

**Smartwatch:** In der HA-Entitätsverwaltung die Alltagshub-Sensoren Aufgaben heute (offen) und Aufgaben heute erledigt suchen. In [Apple Watch-Komplikationen](https://companion.home-assistant.io/docs/apple-watch/complications/) kann ein HA-Administrator eine Vorlage mit der tatsächlichen Entitäts-ID verwenden, z. B. `{{ states('sensor.ENTITAETS_ID_ERSETZEN') }}`. Unter [Wear OS](https://companion.home-assistant.io/docs/wear-os/) den Sensor als Entitätsstatus-Komplikation auswählen. Aktualisierung hängt von Betriebssystem und Verbindung ab; angezeigt werden Haushaltszahlen, keine privaten Kinderprofile. Keine separate Watch-App und keine neuen Schreibrechte. Private Entitäten nicht auf einer gemeinsam genutzten Uhr anzeigen.

![Familienbelohnung – fiktive Testdaten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-family-goal-reward.png)

**Hausaufgaben und Verfügbarkeit:** Im Schulkindprofil Hausaufgaben & Lernplanung öffnen. Fälligkeit, optionalen Lerntag spätestens am Fälligkeitstag und geschätzte Lernzeit (0–480 Minuten) eingeben. Offene Hausaufgaben werden nach Lerntag bzw. Fälligkeit sortiert; direkt abhaken oder bearbeiten. Die heutige Lernzeit zählt nur offene, ausdrücklich für heute geplante Aufgaben. Die Einträge bleiben im privaten Profil und erscheinen nicht automatisch im Kinderdashboard. Unter Weitere freigegebene Familienprofile → Freigegebene Profile anzeigen werden sieben Tage mit erfassten Terminen und Abwesenheiten angezeigt. Persönliche Profile sind ausgeschlossen. Ohne Eintrag ist die Verfügbarkeit unbekannt; Ferienpausen sind in dieser Übersicht nicht abgeglichen.

**Vorlesen und Hilfe anfragen:** Im Kinderdashboard bei einer offenen Aufgabe Vorlesen wählen, um Titel und nächsten Routinen-Schritt anzuhören; **Vorlesen stoppen** erscheint nur, solange vorgelesen wird, und beendet die Wiedergabe. Es werden nur passende lokale Stimmen verwendet; ohne installierte Stimme bleibt der Text verfügbar. Unter Benutzer & Geräte kann ein Administrator Hilfe-Anfragen für ein verknüpftes Kinderkonto mit altersgerechtem Dashboard und aktiviertem Familienmodul erlauben. Das Kind prüft den Hilfe-Status und sendet oder widerruft eine Anfrage. Ein entsperrter Administrator lädt die Anfragen unter Benutzer & Geräte und bestätigt sie. Den Status per Aktualisieren prüfen. Keine Push-Benachrichtigung oder Notruffunktion; bei dringendem Bedarf direkt eine erwachsene Person ansprechen.

![Kinder-Hilfe – fiktive Testdaten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-child-help.png)

![Familienpinnwand – fiktive Testdaten](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-family-noticeboard.png)

Sicherungen mit ungültiger Versionskennung, doppelten JSON-Schlüsseln oder nicht unterstützten Zahlenwerten werden vor der Wiederherstellung abgewiesen. Verwende eine unveränderte Alltagshub-Sicherungsdatei; deine bestehenden Daten bleiben bei einer fehlgeschlagenen Vorschau unverändert.

Bei Nutzung einer Tastatur bleibt der Fokus der Smartphone-Schnellnavigation nach Aktualisierungen erhalten. Wenn ein Bereich deaktiviert wurde, wechselt er auf „Mehr“.

### Vorratsbasierte Rezeptvorschläge

Im Essensplan eine Mahlzeit öffnen, Portionen wählen und unter der Rezeptbibliothek **Rezepte aus Vorräten vorschlagen** auswählen. Die Zahlen beziehen sich auf abgeglichene Zutatenpositionen, nicht auf garantierte Verfügbarkeit. Unklare Zutaten und Allergene selbst prüfen. Die Auswahl übernimmt das Rezept in den Entwurf; gespeichert wird erst über Speichern.

### Woche vorschlagen aus eigenen Rezepten

Du findest die Vorschläge als Quelle **Meine Rezepte** in der Karte **Woche vorschlagen**. Im Essensplan unter **Woche vorschlagen** Mittag- oder Abendessen und die Portionszahl wählen. Die Vorschau lässt bereits belegte Plätze, vergangene Tage und geladene externe Kalendertage aus. Bekannter Bedarf zukünftiger Mahlzeiten wird vom Vorrat rechnerisch abgezogen. Vorschläge nutzen unterschiedliche Rezepte; bei unzureichender Abdeckung bleiben Tage frei. Einen Vorschlag öffnen, prüfen und einzeln speichern; nach jeder Speicherung neu berechnen. Es findet keine echte Vorratsreservierung statt. Bei nicht eindeutig erfassten Zutaten oder externen Mahlzeiten ist der Bedarf unvollständig; Allergene selbst prüfen.

### Intelligenter Haushalt

Wähle vorhandene Ernährungsprofile freiwillig im Essensplan (entsperrte Admin-Sitzung). Die lokale Suche filtert erkannte Ausschlussbegriffe und berücksichtigt Vorlieben; keine Garantie für Allergene oder Ernährungsweisen. Der Wochenentwurf zeigt voraussichtliche Fehlmengen. Übernimm Mahlzeiten einzeln und bestätige den Einkauf danach im Zutatenabgleich. KI-Rezepte können nach expliziter Einwilligung freien Mahlzeitenplätzen zugeordnet werden. Im Kalender unter **Aufgaben im Fokus** können Admins Aufgabenprioritäten, Auslastung und mögliche Neuzuweisungen prüfen. Jede Änderung muss einzeln bestätigt werden. Der optionale Gerätecheck liest ausschließlich erlaubte Zustände bereits verknüpfter Geräte; er steuert nichts und markiert keine Aufgabe als erledigt.

### Familienfortschritt und Smartphone-Drehung

Die Smartphone-Navigation bleibt im Hoch- und Querformat verfügbar. Beim Drehen sollen Rezeptfilter, Suchtext und Entwürfe erhalten bleiben. Auf Startseite und im Familienbereich zeigt **Meine Woche & gemeinsame Ziele** den Fortschritt der eigenen verknüpften Haushaltsaufgaben, gegebenenfalls eigene Belohnungspunkte und aggregierte gemeinsame Ziele. Die Kinderansicht enthält ausschließlich eigene Aufgabenfortschritte. Gemeinsame Termine werden auf Abruf über eine minimale serverseitige Agenda angezeigt; persönliche Profile, Notizen und Schulnoten sind ausgeschlossen. Bestehende Profilfreigaben bleiben maßgeblich. Physische Geräteabnahme steht noch aus.

### Android Connect (Testversion)

Die separate Android-Test-App öffnet dein vorhandenes Alltagshub in einem Browser-Tab. Du meldest dich dort an, nicht in der App. 19 Bereiche lassen sich direkt starten, deine Freigaben gelten wie gewohnt.

Über **Gerätefunktionen öffnen** liest die App Barcodes und QR-Codes, übernimmt geteilte Texte als Entwurf und stellt einfache Erinnerungen. Entwürfe bleiben auf dem Gerät und werden nicht automatisch übertragen. Zum verschlüsselten Speichern braucht das Gerät eine sichere Displaysperre. Installation und Datenschutz stehen in der [Anleitung zur Test-App](../android-connect/README.md) (englisch).

Auf der Startseite stehen die heutigen Aufgaben, Termine und der Einkauf zuerst. Tippe auf „Meine Woche & gemeinsame Ziele“ oder „Haushalt im Überblick“, um Details einzublenden. Bei Warnungen ist die Haushaltsübersicht anfangs geöffnet. Im Essensplan liest der Screenreader beim Plus den Tag vor.

## Intelligente Planung

- **Essensplan → Woche vorschlagen → Meine Rezepte:** Wähle Mittag-/Abendessen, Portionen, Tage und optional Ernährungsprofile. Aktiviere bei Bedarf Gerichte ohne vorhandene Zutaten. Vergangene Tage, vorhandene Mahlzeiten und geladene externe Kalendereinträge werden nicht überschrieben. Ernährungshinweise sind Textabgleiche, kein Allergennachweis.
- **Kalender:** Bei vollständig und aktuell geladenen ausgewählten Kalendern zeigt ein aufklappbarer Abschnitt mögliche Überschneidungen zeitgebundener Termine. Ganztägige und identische gespiegelte Termine werden nicht als Konflikte gezählt; keine Aussage darüber, welche Person betroffen ist.
- **Aufgaben im Fokus:** Administratoren mit entsperrten Einstellungen sehen die Auslastung vor/nach einer vorgeschlagenen Neuzuweisung. Erst ausdrücklich bestätigen.
- **Heute:** Hinweise auf offene Zuweisungen und den Tag mit der meisten bekannten offenen Planungszeit. Das optionale KI-Tagesbriefing nutzt den unter Einstellungen gespeicherten HA-AI-Task-Anbieter und sendet nur die vorab angezeigten Anzahlen nach Zustimmung. Keine Namen, Aufgaben-/Termintitel oder privaten Notizen. Anbietergebühren möglich; Vorschläge sind nicht verbindlich.
- **Essensplan:** Bei einem neuen verknüpften Rezept oder beim Bearbeiten eines Gerichts kann die Auswirkung auf Einkaufsfehlmengen vor dem Speichern geprüft werden. Der Einkauf bleibt unverändert, bis er separat abgeglichen wird.

## Intelligente Erinnerungen und Automationen

- **Benachrichtigungen → + Erinnerung:** einmalig, täglich, wöchentlich oder alle zwei Wochen. Beim Erledigen einer fälligen wiederkehrenden Erinnerung wird der nächste Termin im ursprünglichen Rhythmus geplant. Verpasste Wiederholungen erzeugen keinen Rückstau. „Auf morgen“ verschiebt die aktuelle Fälligkeit, nicht den ursprünglichen Rhythmus.
- **Benachrichtigungscenter:** nach Kategorie filtern, bei Bedarf weitere 30 Einträge laden. „Erinnerung planen“ übernimmt Titel und Datum aus einem sichtbaren Eintrag als bearbeitbaren Entwurf; erst Speichern legt eine eigenständige Erinnerung an. Änderungen am Ursprungseintrag aktualisieren diese Kopie nicht.
- **Einstellungen → Benachrichtigungen → Person → Intelligente Haushaltsregeln:** fünf optionale Regeln zur gewählten täglichen Versandzeit (fällige gemeinsame Erinnerungen, in 30 Tagen endende Garantien, fehlendes Mittag-/Abendessen, fällige nicht zugewiesene Aufgaben, offene Einkaufsartikel). Sie senden nur Anzahlen oder Hinweise, keine Titel oder privaten Notizen. Vorhandene separat aktivierte Regeln können weiterhin Titel senden. Ruhezeiten und Abwesenheiten werden beachtet, verpasste Versandzeiten nicht nachgeholt. Push setzt einen eingerichteten Companion-App-Benachrichtigungsdienst voraus.
- **HA-Automationen:** neue Entitäten (vorgeschlagene IDs, tatsächliche IDs in HA prüfen): `sensor.alltagshub_erinnerungen_bis_heute` (datumsbasierte offene Erinnerungen einschließlich später am heutigen Tag geplanter Uhrzeiten), `sensor.alltagshub_aufgaben_ohne_zuweisung`, `sensor.alltagshub_garantien_30_tage`, `binary_sensor.alltagshub_essensplan_lucke`. Sie stellen nur Zustände bereit; eine Automation und deren Aktionen musst du separat konfigurieren. HA-Entitätsberechtigungen gelten unabhängig von Alltagshub-Rollen.
- **Tablet-Hinweise:** weiterhin nur bei geöffnetem Alltagshub auf dem jeweiligen Gerät; keine zusätzliche Push-Infrastruktur. Android nutzt die verbundene HA-Weboberfläche.

## Ferienkalender und Haushaltsanalysen

- **Einstellungen → Allgemein → Termine & Erinnerungen → Kalender**: Region wählen (z. B. Nordrhein-Westfalen), Schulferien und/oder gesetzliche Feiertage einschalten. Die Einstellung gilt für den ganzen Haushalt auf allen Geräten. Der Kalender färbt Ferien- und Feiertage in der Datumsleiste, zeigt sie in den Tageskarten und nennt ohne Ferien in der Woche die nächsten Ferien und den nächsten Feiertag. Beide sind unabhängig von den bis zu 20 HA-Kalendern. Nur Region, Kalenderart, Jahr und feste Sprache werden an [OpenHolidays API](https://www.openholidaysapi.org/) (ODbL 1.0) gesendet. Keine persönlichen Termine, Standortkoordinaten oder Kontodaten. Home Assistant fragt pro Bundesland und Art einmal das laufende und das folgende Jahr ab und hält das Ergebnis bis zu 24 Stunden im Arbeitsspeicher. Bei Ausfall wird kein fehlender Eintrag als bestätigter ferienfreier Tag interpretiert. Schul- oder ortsspezifische bewegliche Ferientage können fehlen; offizielle lokale Angaben prüfen. Keine automatische Änderung von Aufgaben oder Kalendern. Deutschland ist die erste unterstützte Region.
- **Statistiken → Haushalt im Überblick:** laufender Monat bis heute plus drei vorherige Monate, basierend auf erhaltenen Aufgabeneinträgen. Persönliche Auswertung nur bei verknüpfter Person, gemeinsame Auswertung bei entsprechender Berechtigung. Plan-Ist-Differenz nur für erledigte Aufgaben mit erfasster Ist-Zeit. Keine Messung der tatsächlich durch die App eingesparten Zeit, keine Bewertung von Fairness oder unsichtbarer mentaler Arbeit.
- **Einkaufsübersicht:** aktuell gespeicherte offene und abgehakte Listenpositionen je Kategorie; keine vollständige Kaufhistorie oder Ausgabenstatistik.
- **Vorräte → Entsorgung:** tatsächlich entsorgte Menge ausdrücklich buchen, getrennt von Verbrauch und Korrekturen. Monatsanalyse summiert nur dokumentierte Buchungen, kg/g und l/ml werden vereinheitlicht, Stück und Packungen getrennt. Die letzten 1.000 Verlaufseinträge bleiben einzeln erhalten. Ältere Verbrauchs- und Entsorgungsmengen werden als Monatssummen (bis zu fünf Jahre) aufbewahrt und in der Monatsauswertung und im Backup berücksichtigt. Ein abgelaufenes MHD bedeutet nicht automatisch verdorbene Lebensmittel.
- **Analyseansicht anpassen:** Aufgaben, Küche, Optimierungshinweise ein-/ausblenden; optional eine Monatskarte auf der Startseite anzeigen. Einstellungen gelten pro Konto und Browser. Android verwendet dieselbe verbundene HA-Weboberfläche.

## Familienleben

- **Familie / Startseite → Gemeinsame Ziele & Aktivitäten → Familienplan laden:** Gemeinsame Familienwoche mit ausdrücklich geteilten Anlässen, Aktivitäten und Reisen. Die nächsten sieben Tage werden angezeigt (maximal 50 gemeinsame Einträge). Bei laufenden Reisen erscheint der Eintrag am aktuellen Tag.
- **Geburtstage & Jahrestage:** Eintrag mit Titel, Datum und Anlassart hinzufügen. Jährliche Wiederholung; ein 29. Februar wird in Nichtschaltjahren am 28. Februar angezeigt. Private Geburtsdaten werden nicht automatisch übernommen.
- **Urlaub & Packlisten:** Mehr kann die eigene Seite [Reisen & Packlisten](#reisen--packlisten), die einfache Liste hier bleibt erhalten. Reise mit Anfangs- und einschließlich Enddatum anlegen. Leere Liste oder Tagesausflug-, Wochenend- bzw. Urlaubsvorlage wählen, eigene Einträge ergänzen, abhaken und mit Bestätigung entfernen. Bearbeiten von Reisedaten erhält die Packliste. Der gemeinsame Familienplan ist für Haushaltsmitglieder sichtbar; Änderungen benötigen weiterhin einen entsperrten Administrator. Kinder mit ausdrücklich aktivierter Familienplan-Ansicht sehen gemeinsame Anlässe und Reisedaten, aber keine Packlistendetails, ursprünglichen Geburtsjahre oder Komoot-Links. Keine Buchungs- oder Standortfreigabe.
- **Geplante Familienaktivitäten:** bestehende Ausflüge, Spaziergänge und andere Aktivitäten können vor dem Termin bearbeitet werden. Komoot-Links bleiben auf öffentliche Touren-URLs begrenzt; keine automatische Tourensuche.
- **Familie → berechtigtes Profil → Stundenplan / Regelmäßige Aktivität / Ferienbetreuung:** Titel, Beginn, optionales Ende, ggf. Schulfach und einmalige, tägliche, wöchentliche oder zweiwöchentliche Wiederholung erfassen. Wiederholungen gelten in HA-Ortszeit und bis zur manuellen Änderung; Optionale Ferienkennzeichnung siehe unten; einzelne Ausnahmetage werden nicht automatisch ausgesetzt. Für längere Ferienbetreuung einen Zeitraum eintragen. Private Notizen bleiben im Profil.
- **Familienwoche:** eigener sieben Tage umfassender Profilkalender mit bis zu 100 Vorkommen; bestehende Vorschau der nächsten Termine bleibt auf zwölf begrenzt. Die profilübergreifende Übersicht zeigt auf Abruf maximal 40 berechtigte Termine aus bis zu acht nichtpersönlichen Profilen, ohne Notizen oder Gesundheitsdaten. Private Profil-Backups enthalten die neuen Termintypen über den vorhandenen validierten Export/Import; gemeinsame Plan-Daten liegen weiterhin im Zugriffsspeicher, nicht im normalen Haushaltsbackup.
- Android nutzt dieselbe verbundene HA-Weboberfläche; keine neue native Synchronisation oder Store-Veröffentlichung.

## Automatische Ferienkennzeichnung im Stundenplan

Dieser Abschnitt gilt für Unterricht, der in einem privaten Familienbereich steht. Für den Plan, den alle sehen, nimm die eigene Seite [Schule & Uni](#schule--uni). Sie übernimmt die vorhandenen Einträge auf Wunsch. Neuen Unterricht legst du im Familienbereich nur noch an, wenn dort schon Schuleinträge stehen und **Schule & Uni** ausgeschaltet ist.

1. **Einstellungen → Allgemein → Termine & Erinnerungen → Kalender:** Region wählen und **Schulferien** einschalten. Die Einstellung gilt für den ganzen Haushalt.
2. **Familie → berechtigtes Kinderprofil → Stundenplan:** Unterricht anlegen oder bearbeiten und im Feld „Ferienpause“ die Option „In Schulferien entfällt der Unterricht“ wählen. Vorhandene Unterrichtseinträge sind standardmäßig nicht aktiviert; Ferienbetreuung und andere Aktivitäten werden nicht verändert.
3. **Familienwoche:** Alltagshub gleicht die nächsten sieben Tage automatisch mit der freigegebenen regionalen Ferienquelle OpenHolidays API (ODbL 1.0) ab. Bestätigte Ferienvorkommen werden durchgestrichen und ausdrücklich als entfallend gekennzeichnet; die anstehenden Termine und berechtigte profilübergreifende Vorschau zeigen denselben Status. Am Ferienende wird Unterricht wieder normal angezeigt.
4. Bei fehlender Freigabe, Offlinebetrieb, Fehlern oder Terminen außerhalb des bestätigten Sieben-Tage-Zeitraums bleibt der Ferienstatus offen. Nur Region, Kalenderart und Zeitraum werden an den externen Dienst übermittelt; keine Profilnamen, Fächer oder privaten Termine. Die Antwort wird kurzzeitig zwischengespeichert und nicht dauerhaft gespeichert.

Die Kennzeichnung ist eine lokale, lesende Planungsansicht, keine automatische Absage in HA-Kalendern oder Änderung gespeicherter Wiederholungen. Unterricht mit „In Schulferien entfällt der Unterricht“ löst an bestätigten Schulferientagen keine private Erinnerung aus. Bestätigt heißt: Die Schulferien für das Bundesland wurden seit dem letzten Neustart einmal im Kalender geladen. Ohne diese Daten bleibt die Erinnerung bestehen. Ferienbetreuung und andere Termine sind davon nicht betroffen. Schulindividuelle bewegliche Ferientage und gesetzliche Feiertage ohne Schulferien-Eintrag werden nicht automatisch ermittelt. Die Ferienpause-Einstellung bleibt im privaten JSON-Backup erhalten.

## Smart Family & Home

- Stundenplan: „Alle zwei Wochen (ab Beginn)“ für A-/B-Wochen wählen. Im Feld Einzelausfälle konkrete Daten wie 12.06.2027, durch Kommas getrennt, erfassen (das ISO-Format 2027-06-12 funktioniert weiterhin, unmögliche Tage wie 31.02. werden abgelehnt); die Serie bleibt erhalten. Ersatztermine als einmalige Einträge anlegen.
- Berechtigtes Familienprofil: Urlaub/Abwesenheit mit Beginn und Ende erfassen. Diese private Terminart verändert nicht automatisch die Abwesenheiten der Haushalts-Aufgabenplanung. Beim Bearbeiten gibt es den Button **Für Aufgabenplanung als abwesend eintragen**: Nach Bestätigung wird nur der Zeitraum bei dem mit deinem Konto verknüpften Haushaltsmitglied eingetragen. Titel und Notiz bleiben privat.
- Einstellungen → Benachrichtigungen: Bei verknüpfter HA-Person optional nur bei bestätigtem Zuhause-Status senden. Unbekannte oder nicht verfügbare Zustände verhindern den Versand, kein Standortverlauf und keine nachträgliche Zustellung.
- Einstellungen → Module & Zeiterfassung: Urlaubsmodus für Haushalts-Push manuell aktivieren und nach Rückkehr deaktivieren. Aufgaben, Fristen, Kalender und private Erinnerungen bleiben unverändert. Der Modus wird auf der Heute-Ansicht angezeigt.
- Gemeinsamer Familienplan → Urlaub & Packlisten: Vorlage Abreise & Rückkehr oder eigene Einträge in den Bereichen Packliste, Abreise und Rückkehr. Keine automatische Geräteaktion.
- In Home Assistant kann der standardmäßig deaktivierte Binärsensor Urlaubsmodus in der Entitätenverwaltung aktiviert und in eigenen Automatisierungen verwendet werden. Keine automatische Erstellung von Automatisierungen.

### Einkauf – Mengensteuerung

Die Artikelsuche öffnet eine zusammenhängende, bei Bedarf scrollbare Vorschlagsliste. Name und Kategorie mit Mengenhinweis sind pro Treffer sichtbar. Artikelvorschlag antippen oder per Pfeiltasten und Enter auswählen; Escape schließt die Liste. Menge über −/+, direktes Zahlenfeld und Einheitenwahl anpassen. Menge, Kategorie und Einkaufsziel sind als Hauptangaben gruppiert. Unter „Weitere Angaben“ findest du die eigene Kategorie, Notiz und die Freitextmenge. Die Auswahl der Freitexteinheit öffnet diesen Bereich direkt. Artikel erst mit Hinzufügen speichern.

## Entwürfe, Kalender und Mengen

Speichere oder verwirf den offenen Startseitenentwurf, bevor du zu einem anderen Bereich wechselst. Nach einem Größenwechsel zeigt der Editor, welches Gerätelayout du weiterhin bearbeitest. Bei Kalenderfehlern kannst du mit Erneut versuchen neu laden. Neue Kalenderwidgets zeigen die Wochenleiste. Bereits gespeicherte Widgets behalten ihre Größe.

Im Projektstart kannst du eine neue Aufgabe wählen. Eine Aufgabe ohne Planung steht unter Alle Aufgaben. Die Einkaufsvorschau benennt unklare Zutaten einzeln. Prüfe diese vor der Übernahme. Einfache Zusatzmengen in Klammern werden mit den Portionen skaliert. Angaben wie „je 180 g“ bleiben Angaben pro Stück.

## Aufgaben für heute und Projekte

Wähle im Plus-Menü Aufgabe für heute oder in Meine Aufgaben die Schaltfläche + Für heute. Gib einen Titel ein und speichere mit Enter oder Für heute speichern. Die Aufgabe ist einmalig für heute geplant und dauert standardmäßig 15 Minuten. Deine verknüpfte Haushaltsperson ist voreingestellt. Ohne eindeutige Verknüpfung übernimmt die automatische Zuteilung.

Über Datum, Zuständigkeit und weitere Details gelangst du in den vollständigen Aufgabeneditor. Der Titel und die Planung bleiben erhalten. Du kannst dort auch eine andere Dauer wählen. Vorlagen legst du weiterhin über Aufgabe im Plus-Menü oder in der Aufgabenbibliothek an. Ohne aktive Planung erscheinen diese nicht im Tagesplan.

In Projekte durchsucht das Suchfeld Projekt- und Aufgabennamen. Die Filter Offene, Überfällig, Heute fällig, Ohne Termin und Erledigte helfen bei großen Listen. Fälligkeitskennzeichnungen und Zähler berücksichtigen nur offene eingeplante Aufgaben mit Datum, bezogen auf das Haushaltsdatum. Die Zähler beziehen sich auf das gesamte Projekt. Über Aufgaben sortieren wählst du Standard, Fälligkeit, Priorität oder Name. Bei Fälligkeit und Priorität stehen offene Aufgaben zuerst. Filter zurücksetzen stellt auch die Standardsortierung wieder her. Jede Karte zeigt den Fortschritt und zunächst fünf passende Aufgaben. Weitere anzeigen erweitert die Vorschau um je fünf Aufgaben, Weniger anzeigen klappt sie jederzeit wieder auf fünf Aufgaben ein, auch wenn noch weitere Aufgaben ausgeblendet sind. Suche und Statusfilter wirken gemeinsam; Umlaute und ß/ss werden bei der Suche berücksichtigt. Alle Aufgaben anzeigen öffnet die vollständige gefilterte Aufgabenbibliothek. Über + Aufgabe für heute oder + Aufgabe mit Details erhält ein neuer Entwurf automatisch dieses Projekt. Bearbeiten öffnet eine vorhandene Aufgabe. Die Bearbeitung setzt weiterhin die bestehenden Rechte voraus.

![Schnellaufgabe für heute](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tasks-quick-light.png)

![Projektübersicht mit Suche und Filtern](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tasks-projects-light.png)

### Schnellaufgaben für heute oder morgen

Öffne **Aufgabe für heute**, gib den Titel ein und wähle bei Bedarf **Morgen**. Das konkrete Fälligkeitsdatum wird angezeigt. Enter oder Speichern übernimmt die Aufgabe mit der ausgewählten Fälligkeit. Projekt, Zuständigkeit und Titel bleiben beim Wechsel erhalten. Weitere Details öffnet weiterhin die vollständige Eingabemaske. Ohne Auswahl bleibt heute voreingestellt.

### Saisonale Begrüßungen

An besonderen Tagen begrüßt dich die Startseite passend, zum Beispiel mit „Frohe Weihnachten, Alex“ oder „Frohes neues Jahr, Alex“. Das gilt an Neujahr, Valentinstag, Ostern, Pfingsten, Halloween, den Adventssonntagen, Nikolaus, Weihnachten (24. bis 26. Dezember) und Silvester, auch in den Kinderansichten. An allen anderen Tagen bleibt es bei „Guten Morgen“, „Hallo“ und „Guten Abend“.

Für den ganzen Haushalt ausschalten: **Einstellungen → Allgemein → Haushalt → Module & Zeiterfassung → Saisonale Begrüßungen**.

### Beim Abhaken

Wenn du etwas abhakst, kann ein kurzer Effekt erscheinen. Am Anfang ist er aus. Du stellst ihn unter **Einstellungen → Allgemein → Design & Farben auf diesem Gerät → Beim Abhaken** ein:

- **Aus:** nur der Haken.
- **Konfetti:** ein paar Papierschnipsel.
- **Passend zur Jahreszeit:** Schneekristalle im Winter, Blüten im Frühling, eine Sonne im Sommer, Blätter im Herbst. Mit **Feiertage einbeziehen** kommen ein Ei an Ostern, eine Fledermaus an Halloween, ein Papierstern im Advent, der Weihnachtsmann und eine Rakete an Silvester und Neujahr dazu.

![Effekt beim Abhaken einstellen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-tick-effects.png)

Unter **Vorschau** probierst du jedes Motiv aus, ohne etwas zu speichern. Der Effekt gilt für dieses Gerät. Ist in den Einstellungen deines Geräts Bewegung reduziert, bleibt es beim Haken. Kinder stellen ihn in ihrer Ansicht selbst ein, und jedes Wanddisplay hat unter **Aussehen** eine eigene Auswahl. Wartet eine Aufgabe noch auf Freigabe, wird nicht gefeiert.

### Jahresrückblick

Ab dem 30. Dezember wartet auf der Startseite die Karte **Euer Jahr**. Tippe auf **Ansehen** und blättere mit **Weiter**, einem Wisch oder den Pfeiltasten durch euer Jahr. Mit jedem Kapitel geht in eurem Zuhause ein Licht mehr an. Der Rückblick kommt jedes Jahr von selbst wieder.

![Karte zum Jahresrückblick auf der Startseite](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-year-review-card.png)

![Eine Seite aus dem Jahresrückblick](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-year-review-months.png)

- **Was ihr seht:** erledigte Aufgaben, alle zwölf Monate zum Antippen, was am häufigsten dran war, euer Lieblingsessen, Einkäufe, Fahrzeuge und was ihr gepflegt und repariert habt. Bereiche, die ihr nicht nutzt, fehlen einfach.
- **Mitraten:** Bei einigen Kapiteln schätzt ihr zuerst. Mit **Auflösen** überspringst du eine Frage, und beim nächsten Tipp geht es weiter.
- **Beträge** stehen erst da, wenn du **Betrag anzeigen** antippst.
- **Eure Reisen:** Wart ihr verreist, erzählt ein eigenes Kapitel, wie viele Reisen und Nächte es waren.
- **Lieber als Liste lesen:** zeigt das ganze Jahr ruhig untereinander, ohne Blättern. Tippe dort auf ein Herz, dann steht dieser Moment groß oben auf der Karte.
- **Als Erinnerung:** Auf der letzten Seite wählst du bis zu drei Zahlen aus und druckst sie als Karte. Namen und Beträge kommen darauf nicht vor.
- **Wann:** auf der Startseite vom 30. Dezember bis zum 6. Januar. Unter **Statistiken** steht er das ganze Jahr, dort wählst du auch ältere Jahre. Im Dezember ist es noch ein Zwischenstand.
- **Ausblenden:** über die drei Punkte an der Karte. Das gilt für dieses Jahr, dieses Konto und diesen Browser. In den Kinderansichten bleibt die Karte bis zum 6. Januar stehen.
- **Wer sieht was:** Niemand wird mit anderen verglichen. Du siehst den Haushalt zusammen und deinen eigenen Anteil. Kinder und Personen, die nur ihre eigenen Aufgaben sehen dürfen, bekommen nur ihre eigenen Aufgabenzahlen. Kinder sehen außerdem weder Einkäufe noch Kosten. Bei Gästen und auf dem Wanddisplay erscheint der Rückblick nicht.
- **Was nie vorkommt:** private Aufgaben, Medikamente, Zyklus, Nachrichten und Finanzen.
- **Ab wann es sich lohnt:** Sobald ein Bereich genug zu erzählen hat, zum Beispiel zehn erledigte Aufgaben, fünf Tage mit Essensplan oder drei Einkäufe. Vorher zeigt die Karte unter Statistiken einen ersten Blick.
- **Gezählt seit:** Namen erledigter Aufgaben zählt Alltagshub seit 0.90.1, abgehakte Artikel, nachgekaufte Vorräte und Reservierungen seit 0.92.0. Kommt die Zählung erst im Lauf des Jahres dazu, steht das Datum dabei. Alles bleibt drei Jahre lokal in Home Assistant und in eurer Sicherung.

### Ein Jahr vor der Haustür

![Bild auf der Startseite auswählen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-start-picture.png)

Oben auf der Startseite steht euer Zuhause, als Haus oder als Wohnung. Der Garten und der Himmel gehen mit dem Jahr:

- **Jahreszeiten:** Winter, Frühling, Sommer und Herbst, dazu eigene Szenen für Ostern, Halloween, Advent, Weihnachten und Silvester. Im Advent brennt an jedem Sonntag eine Kerze mehr. Südlich des Äquators sind die Jahreszeiten vertauscht. Die Szenen zu den Feiertagen folgen dem Schalter **Saisonale Begrüßungen**.
- **Licht:** Für jeden Teil eures Tages, den ihr geschafft habt, geht ein Fenster an. Nach der letzten Aufgabe leuchtet alles, und es gibt eine kleine Überraschung.
- **Tag und Nacht:** Das Bild folgt Hell und Dunkel. Mit **Tag und Nacht im Bild nach dem Sonnenstand** richtet es sich nach der Sonne in Home Assistant, mit warmem Licht am Morgen und am Abend.
- **Ruhe:** Das Bild bewegt sich beim Öffnen ein paar Sekunden und bleibt dann still. Den Schalter **Das Bild bewegt sich beim Öffnen kurz** kannst du ausschalten. Ist im System „Bewegung reduzieren“ aktiv, bleibt es immer still.
- **Auswahl:** Unter **Einstellungen → Allgemein → Design & Farben auf diesem Gerät → Bild auf der Startseite** wählst du **Mit Garten**, **Nur Zuhause** oder **Aus**. Das gilt nur für dieses Gerät.

### Saisonale Designs

Unter **Einstellungen → Allgemein → Design & Farben auf diesem Gerät** findest du **Saisonale Designs**: Weihnachten, Silvester, Winter, Ostern, Sommer, Herbst und Halloween. Sie färben die ganze App, und das Bild auf der Startseite zeigt dann diese Jahreszeit, egal welches Datum gerade ist. Jede Vorschau zeigt die echten Farben, das gewählte Design trägt „✓ Aktiv“. Alle lassen sich mit Hell, Dunkel oder System kombinieren.

**Kopfzeile passend zum saisonalen Design schmücken** hängt eine kleine Girlande unter die Kopfzeile. Auf der Startseite bleibt sie weg, dort gibt es schon das Bild. Beides gilt nur für dieses Gerät.

![Weihnachten, verspielt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-season-christmas-playful.png)

![Ostern, verspielt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-season-easter-playful.png)

![Sommer, verspielt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-season-summer-playful.png)

## Alltag: Aufgaben, Essensplan und Designs

Neue Aufgaben lassen sich direkt mit einem beliebigen Fälligkeitsdatum anlegen. Aufgabenmeldungen unterscheiden Anlegen, Löschen, Erledigen und Wiederöffnen; die Rückkehr zur Herkunftsseite bleibt erhalten. Seiteneinstellungen sind über ein Zahnrad am Seitentitel erreichbar. Auf schmalen Geräten werden Einstellungsbereiche und Kalenderfilter kompakt angeboten. Im Essensplan können leere vergangene Wochentage eingeblendet werden. Mehrdeutige Rezeptmengen müssen vor der Skalierung geklärt werden; Packungsgewichte bleiben erhalten.

Das KI-Tagesbriefing ist standardmäßig ausgeblendet. Bei aktivierter KI kann es über Startseite anpassen → Widget hinzugefügt werden. Es zeigt Planungsideen erst nach ausdrücklicher Zustimmung zur Datenübermittlung. Herbst und Halloween ergänzen die saisonalen Designs mit Laub, Kürbissen und Fledermäusen; die vorhandene Dekorations- und Bewegungssteuerung gilt auch hier. Der Einkaufsabgleich zeigt eine serverseitig berechnete Vorschau über neue, geänderte und wegfallende Positionen für die gewählte Liste (bis zu zwölf Beispiele je Änderungsart, weitere Anzahl). Manuelle und gekaufte Einträge bleiben unverändert. Ziele zeigen die aktuelle Woche und fehlende Punkte.

![Herbst, verspielt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-season-autumn-playful.png)

![Halloween, verspielt](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-season-halloween-playful.png)

![Einstellungsbereich mobil wählen](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-settings-section-mobile.png)

### Mobile Bedienung

- Mobiler Kopfbereich: Hell/Dunkel bleibt direkt erreichbar.
- Kalender: ein Aufklappindikator pro Filter, getrennte Aufgaben- und Terminfilter und eine ruhige Auswahl der Terminansicht.
- Kennzahlen und Punkte: gleich hohe Karten und ausgerichtete Werte, unabhängig vom Fortschrittsbalken.
- Essensplan: Vergangene Tage lassen sich über ⋯ einblenden, nur wenn vergangene Tage vorhanden sind.

![Kalender auf dem Handy](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-calendar-polish-mobile.png)

![Punkte und Ziele auf dem Handy](https://raw.githubusercontent.com/checkner89/alltagshub/documentation-assets/assets/screenshots/de-goals-polish-mobile.png)

**Sprachsteuerung im Kochmodus:** Öffne **Weitere Funktionen**, tippe auf Sprachbefehl und erlaube bei Bedarf das Mikrofon. Sage Weiter, Zurück, Timer starten, Timer 5 Minuten (1–60) oder Timer stoppen. Es wird nur nach Antippen zugehört; die Spracherkennung des Browsers kann externe Dienste nutzen. Wenn sie nicht verfügbar ist, bleiben Navigation und Timer per Taste bedienbar.

**Paprika- und Tandoor-Import:** Wähle im Rezeptimport die Exportdatei. Unterstützt werden einzelne JSON/GZIP-Rezepte, JSON-Rezeptlisten sowie ZIP-Sammlungen mit bis zu zwei verschachtelten Archiv-Ebenen. Explizit referenzierte Bilder aus dem Archiv werden optional übernommen; fremde Bildadressen werden nicht geladen. Größenlimits und Importbericht schützen vor fehlerhaften Archiven.

**Meine Kochnotizen:** Öffne ein Rezept und wähle Notizen anzeigen oder + Erfahrungsbericht. Mehrere persönliche Berichte können erstellt, bearbeitet und gelöscht werden. Sie sind an dein angemeldetes HA-Benutzerkonto gebunden, werden separat auf dem HA-Server gespeichert und sind nicht Bestandteil gemeinsamer Rezeptdateien oder Haushalts-Backups.

**Vorratsverbrauch beim Kochen:** Wähle im Kochmodus unter **Weitere Funktionen** Verbrauch prüfen. Alltagshub skaliert eindeutig zuordenbare Zutaten auf die gewählten Portionen und schlägt passende Chargen (frühestes MHD zuerst) vor. Prüfe Fehlmengen und unklare Zutaten, wähle tatsächlich verwendete Chargen und bestätige Kochen speichern & Auswahl abbuchen. Änderungen des Vorrats erfordern eine neue Vorschau. Die Einkaufsliste wird nicht verändert. Alternativ kannst du weiterhin nur die Kochhistorie erfassen.

**Vorkochen und Restemahlzeiten:** Plane ein Rezept mit zusätzlichen Portionen zum Vorkochen. Wähle bei einer späteren Mahlzeit die frühere Kochmahlzeit unter Resteverwertung / Vorkochen. Verfügbare Portionen werden geprüft; die Zutaten werden nur für das ursprüngliche Kochen berechnet. Die Ursprungseinträge können erst nach Entfernen bzw. Umplanen der verknüpften Restemahlzeiten gelöscht werden. Lagerung und Haltbarkeit selbst prüfen; der Plan ist keine Aussage zur sicheren Aufbewahrungsdauer. Kopien und Wochenvorlagen erzeugen unabhängige Mahlzeiten.

**Küchengeräte und Aktionen:** Administratoren verbinden Rezepte mit HA-Entitäten (nur Zustandsanzeige) und Skripten/Automationen. Aktionen werden nur nach expliziter Bestätigung ausgeführt.

**Rezept teilen und Kochvideos:** Android-Teilen-Menü → Rezept kopieren und öffnen → Geteiltes Rezept übernehmen. Die Zwischenablage wird nur auf Anforderung gelesen. Kochvideo-Import nutzt öffentliche strukturierte Metadaten oder eingefügten Rezepttext bzw. ein Transkript; keine automatische Audio-Transkription.

**Kalender verwalten:** Persönliche Home-Assistant-Kalender findest du direkt unter Einstellungen → Integrationen → Kalender aus Home Assistant. Ferien und Feiertage werden unter Einstellungen → Allgemein → Termine & Erinnerungen → Kalender verwaltet. Mitglieder ohne Adminrechte wählen ihre persönlichen Quellen in den Geräteeinstellungen. Die Kalenderansicht enthält weiterhin den direkten Einstellungszugang und die manuelle Aktualisierung.

**Mobile Ansichten:** Im Essensplan stehen Mahlzeiten und ihre Aktionen untereinander, wenn der Platz knapp ist. Persönliche Belohnungspunkte und gemeinsame Ziele werden getrennt dargestellt.

**Supermarktprofile:** Unter **Einstellungen → Allgemein → Haushalt → Einkauf** verwalten Administratoren die Profile. Die Einkaufsreihenfolge wird direkt auf der Einkaufsliste gewählt. Eigene Kategorienreihenfolge pro Geschäft, unabhängig von Listen. Optional kann ein Administrator eine HA-Zone und eine Person mit aktivierten mobilen Erinnerungen für die ausgewählte Liste konfigurieren. Nur beim Betreten mit offenen Artikeln, maximal einmal täglich; keine Standortchronik.

**Vorbereiten und Auftauen:** Über eine gespeicherte Mahlzeit eine gemeinsame Erinnerung mit Datum, Uhrzeit und Hinweis erstellen. Sie ist anschließend eigenständig im Benachrichtigungszentrum bearbeitbar. Mobile Zustellung folgt den vorhandenen Erinnerungseinstellungen.

**Wiederkehrender Mealie-Abgleich:** Administratoren können einen einseitigen Abgleich alle 6, 12 oder 24 Stunden aktivieren, manuell auslösen oder deaktivieren. Dafür wird der Token getrennt in HA gespeichert. Lokale Änderungen, Löschungen und Konflikte werden nicht überschrieben; fehlende Mealie-Rezepte werden nicht lokal gelöscht. Bilder bleiben beim vorhandenen manuellen Import.

### Intelligente Aufgabenverteilung

Im vollständigen Aufgabeneditor unter **Intelligente Aufgabenverteilung** zwischen fairer automatischer Verteilung, Rotation und freiwilligem Aufgabenpool wählen. Rotation berücksichtigt bis zu zwölf vorherige Wochen; Pool-Aufgaben bleiben frei, bis ein verfügbares, eindeutig verknüpftes Haushaltsmitglied sie übernimmt. Benötigte Fähigkeiten können als kommagetrennte Begriffe angegeben werden. Bei fest zugeteilten Aufgaben lassen sich Vertretungen hinterlegen. Unter **Einstellungen → Mitglieder → Aufgabenverteilung & Erinnerungen** Fähigkeiten, bevorzugte Fähigkeiten und die optionale Berücksichtigung der aktuellen HA-Anwesenheit festlegen. Diese Anwesenheit wird nur beim Abruf und Übernehmen heutiger Vorschläge geprüft, nicht dauerhaft gespeichert. In der Wochenansicht unter **Aufgabenverteilung optimieren** die Auslastung und Vorschläge prüfen; eine Übernahme benötigt Bestätigung. Erfasste Ist-Zeit wird von geplanter Arbeit getrennt angezeigt. Optional nur hochpriorisierte Aufgabenerinnerungen oder neutrale Push-Texte aktivieren. Ruhezeiten und die bestehende tägliche Deduplizierung bleiben erhalten.

**Abhängigkeiten und Geräteauslöser:** Welche Aufgabe vor einer anderen kommt, stellst du im Aufgabeneditor unter **Gehört zusammen mit** ein, siehe [Aufgaben planen](#aufgaben-planen). Es zählt die letzte Ausführung bis zu diesem Tag aus dieser oder der vorigen Woche. Gibt es keine oder wurde sie ausgelassen, ist die Aufgabe frei. Optional „Nur durch Geräteereignis erstellen“ aktivieren, Entität und vorherigen/neuen Zustand festlegen. Pro Vorlage gibt es maximal eine offene Aufgabe und eine Erstellung täglich; dies steuert keine Geräte. Im Urlaub erfolgt keine Erstellung. Nach Backup-Wiederherstellung Geräteauslöser erneut prüfen und aktivieren. Unter Mitglieder → Aufgabenverteilung & Erinnerungen zusätzliche Überfälligkeits-Erinnerung nach 1–30 Tagen samt Uhrzeit setzen (0 = aus). Sie enthält nur eine Anzahl, geht an das bestehende Benachrichtigungsgerät und respektiert Ruhezeiten.

### Kitchen Pro: Allergene, Nährwertquellen und Kochschritte

Im Rezepteditor unter **Allergenangaben** bekannte Allergene unter „Enthält“ oder „Kann enthalten“ auswählen und die Quelle notieren. Unter **Mitglieder → Ernährung & Vorlieben → Allergene ausschließen** individuelle Ausschlüsse festlegen. Bei Auswahl dieser Personen in der Wochenplanung werden deklarierte Konflikte einschließlich möglicher Spuren ausgeschlossen. Fehlende Angaben sind kein Nachweis der Verträglichkeit; Zutaten und Produktetiketten immer selbst prüfen. Nährwerte je Portion können mit Schätzung, Produktangabe, Rezeptquelle oder unbekannter Herkunft gekennzeichnet werden. Die App prüft die Werte nicht unabhängig. Der gemeinsame Rezeptkommentar ist für berechtigte Haushaltsnutzer sichtbar; persönliche Kochjournale bleiben getrennt. Im Kochmodus erscheinen bei eindeutigen Zeitangaben Vorschläge, die erst durch Antippen einen Timer starten. Zeitspannen werden nicht automatisch aufgelöst. Die Wochenplanung berücksichtigt keinen Vorrat mit einem Datum vor heute; ein Datum allein entscheidet nicht über die Genießbarkeit. Geteilte Rezepte können auf Android über die vorhandene Teilen-Funktion und anschließend im Rezeptbereich geprüft und importiert werden, auf anderen Geräten über kopierten Text/Link und die Funktion „Geteiltes Rezept“.

**Offline-Konflikte:** Abgelehnte Änderungen werden angezeigt; nach Aktualisierung prüfen und bei Bedarf erneut erfassen.

**Einkaufsliste für Gäste freigeben:** Unter Benutzer & Geräte ein bestehendes HA-Konto ohne Administratorrechte auswählen, Rolle Gast, Ablaufdatum und freigegebene Einkaufsliste festlegen und speichern. Der Gast darf nur Artikel dieser Liste sehen, hinzufügen und abhaken. Bestehende Gastkonten ohne Listenzuordnung sind auf die Standardliste begrenzt. Zum Widerruf die Rolle Gesperrt setzen oder den Ablauf abwarten. Löschen der freigegebenen Liste entzieht den Zugriff darauf. Eine HA-Anmeldung ist erforderlich; kein öffentlicher Link oder QR-Zugang. Die Rechte im übrigen Home Assistant bleiben unverändert.

### Vernetzte Haushaltsdienste 

`haushalt_planer.connected_overview` liefert lokale aggregierte Planungszahlen für sieben Tage aus vorhandenen Wochen, verfügbaren Haushaltsmitgliedern und aktivierten Küchenmodulen. Fehlende zukünftige Wochen sind keine Prognose. `connected_preview` nimmt die ID eines Aufgabenvorkommens entgegen und liefert Name, Datum und ein zwei Minuten gültiges Bestätigungstoken. Nach Prüfung rufst du `connected_confirm` mit Token und `confirmed: true` auf. Tokens sind einmalig verwendbar und an Konto und Datenrevision gebunden. Verwaltete oder eingeschränkte Konten sowie passwortgeschützte Haushalte verwenden das Panel. Private Daten werden nicht übermittelt und keine externe KI kontaktiert.

Im optionalen KI-Briefing-Widget der Startseite kannst du **Wochenplanung vorschlagen** wählen. Prüfe die aggregierten Aufgabenanzahlen, geplanten Minuten, verfügbaren Mitglieder (sofern bekannt) und Küchenanzahlen für sieben Tage. Vorschauwerte können sich ändern. Prüfe die Anzahlen, bevor du der Übermittlung an den ausgewählten KI-Anbieter zustimmst. Vorschläge ändern keine Aufgaben oder Mahlzeiten. Zugriff auf den gesamten Haushalt ist erforderlich.

**Vernetztes Assist:** Frage „Alltagshub Wochenüberblick“ nach den Aufgabenanzahlen aus gespeicherten Wochen. Sprachzugriffe benötigen ein authentifiziertes Konto mit Zugriff auf den gesamten Haushalt, ohne verwaltete Sitzung oder Haushaltspasswort. Sage den exakten Namen einer eindeutigen heute fälligen Aufgabe mit „ist erledigt“ für die Vorschau. Bestätige im selben Gespräch innerhalb von zwei Minuten mit „Alltagshub Aufgabe bestätigen“. Liefert Assist keine Benutzer- oder Gesprächs-ID, nutze das Panel. Private Informationen werden nicht ausgegeben. Die bisherige direkte Erledigung nach unscharfer Namenssuche entfällt.

#### Tandoor und Grocy verbinden

Öffne **Einstellungen → Integrationen → Rezepte & Vorräte** und dort **Tandoor** oder **Grocy**. Dafür brauchst du ein Konto mit Administratorrechten.

1. Lege den Schlüssel an. In Tandoor unter **Einstellungen → API** mit dem Umfang „read“, in Grocy über den Schraubenschlüssel unter **API-Schlüssel verwalten**.
2. Trage Adresse und Schlüssel ein und tippe auf **Verbindung prüfen**. Im Heimnetz geht `http://`, von außen nur `https://`. Nutzt du die Grocy-App in Home Assistant, gib ihr in den Netzwerk-Einstellungen einen Port, zum Beispiel 9192.
3. Sieh dir an, was dazukommt. Dann **Dauerhaft verbinden** oder **Nur einmal übernehmen**.

- **Tandoor:** Neue und geänderte Rezepte kommen mit Bild von selbst nach, alle 6, 12 oder 24 Stunden. Was du hier geändert oder gelöscht hast, bleibt so. In Tandoor ändert sich nichts.
- **Grocy:** Der Bestand kommt jede Stunde, alle 6 oder alle 24 Stunden. Gleiche Artikel werden verknüpft. Mit **Änderungen an Grocy zurückmelden** wird dort auch gebucht, was ihr hier verbraucht, wegwerft oder nachkauft. Artikel, die Grocy samt Behälter wiegt, buchst du bitte dort. Kennt Alltagshub eine Einheit nicht, zählt es Stück und schreibt die Einheit in die Notiz.
- **Wenn etwas nicht passt:** Unter **Nicht übernommen** steht jeder Artikel mit dem Grund. Meldet Grocy plötzlich gar keinen Bestand mehr, ändert Alltagshub zur Sicherheit nichts.
- **Trennen:** Adresse und Schlüssel werden gelöscht, Rezepte und Vorräte bleiben. Beide liegen nur in Home Assistant und sind nie Teil einer Alltagshub-Sicherung.

**Vernetzte HA-Listen und Kalender:** Nutze `connected_todo_preview` mit einer externen HA-To-do-Entität und optionaler Alltagshub-Listen-ID. Prüfe die Anzahlen und rufe `connected_todo_apply` mit dem erhaltenen Ticket und `confirmed: true` auf. Stabile Quell-IDs verhindern doppelte Übernahmen und das erneute Anlegen lokal gelöschter Einträge. Das ist ein manueller Einweg-Import, keine bidirektionale Synchronisierung. `connected_calendar_overview` liest ein bis fünf freigegebene Kalender und liefert tägliche Terminanzahlen für sieben Tage. Fehlgeschlagene Quellen werden ausgewiesen. Beide Dienste schreiben nicht in die Quelle.

**Optionale lesende KI-Werkzeuge:** Aktiviere als Administrator den Dienst `connected_mcp_configure` mit `enabled: true`. Wähle den separaten lesenden Alltagshub-Werkzeugsatz im Gesprächsagenten oder in der offiziellen Home-Assistant-MCP-Server-Integration. Nutze dessen eigene URL (`/api/mcp/alltagshub_readonly`), statt alle HA-Werkzeuge freizugeben. Das einzige Werkzeug liefert aggregierte Anzahlen, keine privaten Daten und keine Schreibaktionen. Deaktiviere es mit `enabled: false`. Bei passwortgeschütztem Haushalt steht es nicht zur Verfügung. Externe KI-Clients erhalten bei Nutzung die zurückgegebenen Anzahlen. Der Admin-Dienst `connected_audit` zeigt bis zu 200 erfolgreiche bestätigte Änderungen ohne Zugangsdaten oder private Inhalte.

### Automatische Einstellungssicherung 

Alltagshub erstellt beim Einrichten eine lokale Einstellungssicherung und prüft stündlich, ob zwölf Stunden vergangen sind. Standardmäßig bleiben 14 Sicherungen erhalten. Administratoren können 2–60 festlegen. Der Endpunkt `haushalt_planer/backup` unterstützt `settings_history`, `settings_capture` (Bestätigung `BACKUP`), `settings_retention` (Bestätigung `RETENTION`), `settings_download`, `settings_preview` und `settings_restore` (Bestätigung `RESTORE`, Sicherungs-`id` und Vorschau-`ticket`). Die bestehende Admin- und Einstellungsfreigabe gilt weiterhin. Vor der Wiederherstellung ist eine aktuelle Vorschau nötig und es wird zuerst ein Sicherungspunkt erstellt. Passwörter, PINs, KI- und Bankzugangsdaten, private Einträge, persönliche Layouts und Wandprofil-Details sind ausgeschlossen. Dies ist keine vollständige Haushaltssicherung. Eine eigene Oberfläche steht aus.

Unter **Einstellungen → Datensicherung & Wiederherstellung** lädst du den automatischen Sicherungsverlauf, änderst die Aufbewahrung, erstellst Sicherungen, lädst JSON herunter oder prüfst Änderungen vor der Wiederherstellung. Unter **Einstellungen → Datensicherung → Persönliche Ansicht sichern** (ohne Administratorrechte in den Geräteeinstellungen) kannst du eine JSON-Datei für dasselbe HA-Konto herunterladen und prüfen. Sie kann private Widget-Notizen enthalten. Bewahre sie sicher auf. Die Wiederherstellung ersetzt nur dein eigenes Layout nach aktueller Vorschau. Bereits gespeicherte persönliche Layouts werden ebenfalls alle zwölf Stunden lokal gesichert, mit 14 Sicherungen pro Konto. Lade den automatischen Verlauf, um eine frühere Ansicht zu prüfen. Heruntergeladene Einstellungs-JSONs lassen sich im Sicherungsbereich prüfen und wiederherstellen. Wandprofile enthalten Anzeigeeinstellungen, aber keine Medienquellen oder Schnellaktionsinhalte. Bestehende Verknüpfungen passender Profile bleiben erhalten.

**Profilbilder:** Wähle im ZIP-Sicherungsumfang **Profilbilder**, um nur die gespeicherten Bilder der Haushaltsmitglieder zu sichern. Die Wiederherstellung ändert ausschließlich enthaltene Bilder bereits vorhandener Mitglieder mit passender ID. Die vollständige Haushaltssicherung enthält auch Profilbilder und lokale Rezeptbilder; die Küchensicherung enthält Rezeptbilder. Bewahre diese unverschlüsselten Dateien sicher auf. Automatische Einstellungs- und Layoutverläufe enthalten keine Bilddateien oder externen Wanddisplay-Medienquellen.

### Untere Navigation auf kleinen Geräten
Auf Smartphones und Touch-Tablets können lange Beschriftungen der Schnellzugriffe umbrechen, statt abgeschnitten zu werden. Die Inhalte lassen Platz für die Navigationsleiste. Im niedrigen Querformat bleibt die kompakte horizontale Leiste erhalten.

### Tagesfortschritt und Vorräte
Die Heute-Karte zeigt den Fortschritt als Balken. Offene Aufgaben werden einmal gezählt. Erfasse bei Vorräten zuerst Artikel, Bestand, Einheit und Kategorie. Lagerart und optionales Einfrierdatum findest du unter Bestandsregeln & weitere Details.

Bei der schnellen Aufgabenanlage kannst du die Zuständigkeit direkt nach der Fälligkeit wählen, ohne Weitere Details zu öffnen.

Der vollständige Aufgabeneditor zeigt Fälligkeit bzw. Startdatum, Zuständigkeit und Aufwand direkt. Wiederholung, Beschreibung und Checkliste, Raum/Projekt/Priorität sowie automatische Erledigung sind aufklappbar.

Kalenderansichten und Filter stehen in einer kompakten Leiste. Öffne Filter, um Termine zu suchen oder einen Kalender auszuwählen. Die Zahl zeigt aktive Filterkriterien.

Rezeptsuche und Filter führen direkt zur Ergebnisliste. Kochstatistik, Kochbuchverwaltung und Lebensmittelsynonyme stehen darunter; aktive Mehrfachbearbeitung bleibt bei den Ergebnissen.

Das optionale KI-Tagesbriefing zeigt auf Anfrage kurze Planungsideen. Die Wochenplanung ist separat aufklappbar. Die exakten aggregierten Anzahlen bleiben vor der Einwilligung einsehbar; Haushaltsdaten werden nicht automatisch geändert.

Die allgemeinen Einstellungen sind nach Alltag, Haushalt einrichten, Daten und Sicherheit, Hilfe und Daten zurücksetzen gegliedert. Benachrichtigungen und Urlaube stehen weiter oben; Löschfunktionen bleiben am Ende.

Durchsuche die lokale FAQ unter Hilfe & Tutorials. Ausgewählte Antworten enthalten konkrete Schritt-für-Schritt-Anleitungen und, sofern verfügbar, ein passendes Tutorial.

Die Finanzübersicht unterscheidet gebuchten und geplanten Saldo visuell. Unter Buchungen filtern kannst du nach Text, Art und Status eingrenzen; aktive Kriterien werden gezählt. Buchung hinzufügen bleibt die primäre Aktion.

Im Demo-Modus kannst du Beispielaufgaben Alex, Sam oder Mia zuweisen und die Aufgaben auf der Startseite sowie den Aufgabenseiten nach Personen filtern. Änderungen bleiben in der Demo und werden beim Zurücksetzen verworfen.
