# Änderungen

English version: [CHANGELOG.md](CHANGELOG.md)

## 0.93.0-beta.7

Die Einkaufsliste bekommt eine zweite, kompakte Ansicht: viele Artikel auf einen Blick, mehrere auf einmal hinzufügen und ein Fenster, in dem du alles zu einem Artikel änderst. Die gewohnte Seite bleibt, bis du umschaltest.

### Neu

- **Einkaufsliste:** Die kompakte Ansicht zeigt je Artikel eine kleine Zeile, sortiert nach Supermarkt, mit Auswahlfeld für die Liste und Fenstern statt langer Abschnitte. Du schaltest sie auf der Einkaufsseite unter ⋯ oder in den Einstellungen ein, nur für dein Gerät (#241).
- **Einkaufsliste:** Mit „Mehrere“ schreibst oder fügst du einen Artikel je Zeile ein. Alltagshub liest die Menge und übernimmt Kategorie und Supermarkt aus euren Produkten (#241).
- **Einkaufsliste:** Filtere in der kompakten Ansicht nach Text, Kategorie und Laden (#241).
- **Einkaufsliste:** Ein Fenster „Bearbeiten“ für Artikel und Produkte enthält Name, Bild, Notiz, Menge, Kategorie, Supermarkt, Preis, Barcode und Favorit (#241).
- **Einkaufsliste:** Gib einem Artikel ein Bild, zum Beispiel damit der richtige im Wagen landet. Ein kleines Symbol in der Zeile öffnet es (#241).
- **Einkaufsliste:** Wähle, wie oft ihr etwas braucht. Einmaliges verschwindet nach dem Einkauf, was immer im Haus sein soll, steht gleich wieder offen, Regelmäßiges kommt nach den eingestellten Tagen zurück (#241).

### Behoben

- **Haushaltskonto:** Auf dem Handy bricht die Überschrift nicht mehr mitten im Wort um, und die Beträge unter „Rücklagen nach Kategorie“ stehen rechts bündig.

### Technisches

- **Daten:** Bilder und die neue Einstellung zur Wiederkehr sind Teil von Sicherung und Umzug. Ältere Versionen übergehen sie, der Weg zurück bleibt möglich.
- **Tests:** Neue Prüfungen für die kompakte Ansicht in beiden Sprachen, auf Handy und Computer, und für wiederkehrende Artikel.

## 0.93.0-beta.6

Am Abreisetag öffnest du die Reise mit einem Tipp auf ihren Namen. Im Finanzbuch findest du einen Vertrag jetzt auch über den Anbieter.

### Neu

- **Verträge:** Suche nach Name oder Anbieter und plane Zahlungen alle sechs Monate.

### Verbessert

- **Heute:** Eine schlichte Zeile mit Koffer zeigt Abreisen unter der Begrüßung. Deine eigenen Reisen stehen zuerst.
- **Finanzen:** Kontostand, Stichtag und Beitragsmonat lassen sich leichter unterscheiden.

### Behoben

- **Reisen:** Wechselst du das Fenster, bleibt ein gerade angefragter Zugangscode verdeckt.
- **Sprachen:** Fehlende Übersetzungen der neuen Ansichten sind ergänzt.

### Technisches

- **Daten:** Der Start bricht vor dem Speichern ab, wenn Haushalt, private Bücher und Profile, Bankdaten oder Kalenderregeln beschädigt sind. Lege vor dem Update eine Sicherung an.
- **Einkaufsliste:** Die externe Produktsuche ist bei neuen Installationen zuerst ausgeschaltet. Bestehende Einstellungen bleiben.

## 0.93.0-beta.4

Das Haushaltskonto bekommt eine ruhigere Monatsübersicht, mehrere Einzahlungen lassen sich zusammen bestätigen und Rücklagen stehen nach Kategorie zusammen. Verträge und Abos haben im Finanzbuch eine eigene Ansicht.

### Neu

- **Haushaltskonto:** Sieh die echten Rücklagen je Kategorie, zum Beispiel alle Töpfe fürs Auto, und öffne die einzelnen Töpfe.
- **Haushaltskonto:** Mit „Jetzt einzahlen“ prüfst und erfasst du mehrere Beiträge, die schon auf dem Konto sind. Es wird kein Geld überwiesen.
- **Verträge & Abos:** Behalte Verträge in einer eigenen Ansicht im Blick, mit Ende der Testphase, Stand der Kündigung und bestätigtem Ende.
- **Einstellungen:** Datenschutz & Sicherheit bündelt die Einstellungen zu Datenquellen und die Wege zu Zugriff, Integrationen und Sicherungen.

### Verbessert

- **Haushaltskonto:** Wechsle zwischen errechnetem Kontostand und gebuchter Monatsbilanz. Offene Beiträge und geplante Ausgaben stehen getrennt.
- **Heute:** Im ruhigen Aufbau stehen Termine vor dem Essen. Überflüssige Seitenkennzeichnungen sind weg.

### Behoben

- **Haushaltskonto:** Künftige Eingänge lassen sich nicht gesammelt als erhalten bestätigen. Fällige Kosten zeigen nur ausdrücklich zugeordnete Beträge.
- **Verträge & Abos:** Nach dem bestätigten Ende gibt es keine Zahlungen und Erinnerungen mehr. Die Vertragsansicht zeigt keine fremden Auswertungen.
- **Finanzen:** Ein passender Eingang vom Konto lässt sich zuordnen, statt ihn doppelt zu buchen. Bankstatus und Vorschau eines Auszugs bleiben beim gewählten Konto.
- **Haushaltskonto:** Vorauszahlungen zählen im gemeinten Monat, und Summen je Kategorie zählen jeden Topf nur einmal.

### Technisches

- **Tests:** Prüfungen für Beiträge, Rücklagen je Kategorie, den Verlauf von Verträgen und die Bankansicht ergänzt.

## 0.93.0-beta.3

Du siehst auf einen Blick, was auf dem Konto ist und wie der Monat gelaufen ist.

### Verbessert

- **Finanzen:** Wechsle zwischen Kontostand und Monatssaldo. Der Kostenplan schlägt für jede Person den offenen Beitrag vor.

### Behoben

- **Finanzen:** Vorauszahlungen und zugeordnete Rechnungen stehen in ihrem Zielmonat. Lange Namen von Büchern brechen auf dem Handy um.

## 0.93.0-beta.2

Euer gemeinsames Konto bekommt einen eigenen Plan, der über die Jahre weiterläuft, und im Notfall findest du mit einem Tipp einen offenen Tierarzt.

### Neu

- **Finanzen:** Das Haushaltskonto zeigt, wer wie viel einzahlt, wofür das Geld gedacht ist und ob es bis zur nächsten Zahlung reicht. Rücklagen laufen von Jahr zu Jahr weiter, und der Abgleich mit eurem Kontostand sagt, wenn etwas nicht aufgeht.
- **Finanzen:** Ändere Kosten ab einem Monat deiner Wahl. Vor dem Speichern siehst du, was sich für wen ändert, und frühere Monate bleiben, wie sie waren.
- **Haustiere:** Tierarzt in der Nähe zeigt Praxen, die laut ihren Öffnungszeiten offen sind, mit Anruf und Route. Suche dort, wo du gerade bist, zu Hause oder an einem anderen Ort. Vorher wählt ein Admin OpenStreetMap oder Google Places, bis dahin wird nichts abgefragt.
- **Reisen & Packlisten:** Ist ein Tier dabei, findest du den Tierarzt auch in der Nähe eurer Stationen.

### Technisches

- Die Tierarztsuche schickt nur den gerundeten Suchpunkt und den Umkreis und speichert keine Treffer.
- Öffnungszeiten und Feiertage rechnet Home Assistant selbst aus. Ist etwas unklar, steht dort unbekannt statt geöffnet.
- Du kannst jederzeit zu 0.92.1 zurück. Das Haushaltskonto bleibt dort gespeichert, wird aber nicht angezeigt.

## 0.93.0-beta.1

Abhaken geht schneller und darf ein bisschen Freude machen, Rezepte kennen ihre Jahreszeit, und in der Demo probierst du gleich drei Haushalte aus. Das Wanddisplay bringt eine eigene Tastatur mit, und euer Jahresrückblick erzählt mehr.

### Neu

- **Aufgaben:** Wähle, was beim Abhaken passiert: nichts, Konfetti oder ein Bild passend zur Jahreszeit, vom Schneekristall bis zur Rakete an Silvester. Am Anfang ist es aus, und jedes Gerät und jedes Wanddisplay hat seine eigene Auswahl.
- **Rezepte und Essensplan:** Sag, in welchen Monaten ein Rezept Saison hat. Beim Planen und bei Vorschlägen stehen Gerichte vorn, die an diesem Tag Saison haben.
- **Demo:** Schau dich in drei Beispielhaushalten um, mit Kind und Hund, in einer WG oder allein, und hake gleich auf der ersten Seite Aufgaben ab. Nichts davon landet in deinem Haushalt.
- **Wanddisplay:** Erscheint auf deinem Display keine Tastatur, zum Beispiel auf einem Raspberry Pi, wähle unter Eingabe die Alltagshub-Tastatur.
- **Benutzer & Geräte:** Bei jedem Gerät steht, wann es zuletzt benutzt wurde. Alte vergisst du von Hand, oder sie verschwinden 90 Tage nach dem Widerrufen von selbst.
- **Reisen & Packlisten:** Fahren Hund oder Katze mit, stehen sie mit Bild und eigenen Sachen bei euch.
- **Suche:** Sie findet jetzt auch Reisen, Fahrzeuge, Haustiere und Zettel an der Pinnwand.
- **Jahresrückblick:** Neu sind eure Reisen, eure vollste Woche und die Gerichte, die ihr zur Saison gekocht habt. Lies das ganze Jahr als ruhige Liste und setz deinen Lieblingsmoment auf die Karte.

### Verbessert

- **Aufgaben:** Haken in langen Listen erscheinen schneller, und keine Zeile springt, während du tippst. Solange noch etwas gespeichert wird, sagt es ein kurzer Hinweis.
- **Aufgaben:** Auf dem Handy braucht eine überfällige Aufgabe nur noch eine kurze Zeile. Alles andere steht im Drei-Punkte-Menü.
- **Kalender:** Du kannst ihn sofort benutzen, auch wenn die Schulferien noch laden.
- **Einrichtung:** Wohnraum und Haushalt stehen auf einer Seite, und es geht von selbst weiter. Am Ende wählst du, ob du mit Vorschlägen oder ohne Aufgaben startest.
- **Wanddisplay:** Auf hochkant montierten und kleinen Bildschirmen erreichst du alles, und was heute zählt, steht vorn.
- **Kassenbon:** Passen die Preise nicht zusammen, siehst du, welche Zeilen fraglich sind, und übernimmst einen Vorschlag mit einem Tipp. Mit Nur Gesamtbetrag kommt kein falscher Artikel in Vorräte und Preise.
- **Kassenbon:** Bevor ein Foto an die KI geht, steht in der Zustimmung klar, wer es in der Zwischenzeit sehen kann.
- **Reisen & Packlisten:** Bei Zahlungen siehst du deutlicher, was bezahlt, fällig und noch offen ist.
- **Einstellungen:** Ändern zwei von euch gleichzeitig verschiedene Einstellungen, bleiben beide Änderungen erhalten.
- **Alle Seiten:** Nach dem Neuladen bist du wieder auf derselben Seite und in derselben Woche. Viele Knöpfe sagen jetzt genau, was sie tun.
- **Benutzer & Geräte:** Die Geräteliste sagt, ob sie noch lädt, wirklich leer ist oder die Verbindung fehlt.

### Behoben

- **Wanddisplay:** Uhr, Datum und Nachtansicht richten sich nach der Zeitzone eures Zuhauses, auch wenn das Tablet anders eingestellt ist.
- **Startseite:** Auf Geräten in einer Zeitzone weit im Osten zeigte die Woche den falschen Tag.
- **Essensplan:** Abgelaufene Vorräte zählen bei Vorschlägen nicht mehr als vorhanden.
- **Punkte & Stufen:** Änderungen verwerfen bringt deine gespeicherten Ruhezeiten zurück, und bei einer leeren Uhrzeit steht dabei, welches Feld fehlt.
- **Datensicherung:** Nach der Wiederherstellung sagt ein Hinweis, dass Erinnerungen und automatisches Auffüllen aus bleiben, bis du sie wieder einschaltest.
- **Kinder- und Gastkonten:** Auch sie laden eine neue Version jetzt von selbst.
- **Sprachen:** Der Knopf zum Speichern der Einstellungen zeigt auf Französisch den ganzen Text, und kleine Lücken in anderen Sprachen sind geschlossen.

### Technisches

- Vier Beispielhaushalte sind im Test durch ein ganzes Jahr gelaufen, mit Neustarts, Sicherungen, Schalttag und Zeitumstellung. Jeder Tag wurde geprüft.
- Der fertige Download wird vor jeder Veröffentlichung auf Vollständigkeit geprüft.
- Alltagshub nutzt andere Integrationen weiter nur über öffentliche Schnittstellen, und mehr Tests achten darauf.
- Du kannst jederzeit zu 0.92.1 zurück. Neue Angaben, die es nicht kennt, bleiben dort ausgeblendet.

## 0.92.1

Scanne deine Einkäufe, sieh euren ganzen Haushalt auf einem ruhigen Wanddisplay und plane eine Reise, die von selbst zeigt, was als Nächstes dran ist. Für Kalender und andere Apps nutzt Alltagshub jetzt nur noch die offiziellen Wege von Home Assistant.

### Handlungsbedarf

- **Kalender:** Termine in Apple und anderen CalDAV-Kalendern lassen sich in Alltagshub nicht mehr ändern oder löschen, weil Home Assistant das für CalDAV noch nicht anbietet. Nimm dafür deine Kalender-App. Neue Termine eintragen geht weiter, ebenso alles mit Google und lokalen Kalendern.

### Neu

- **Vorräte und Einkaufsliste:** Halte einen Strichcode vor die Kamera, und Name, Menge und Kategorie stehen da. Ein Foto oder die Nummer geht auch. Was du einmal gescannt hast, erkennt Alltagshub beim nächsten Mal ohne Internet. Neue Produkte schlägt es erst nach, wenn du zustimmst, und nur die Nummer geht raus.
- **Wanddisplay:** Uhrzeit, Wetter, was heute wichtig ist, die Aufgaben aller Personen und eure Woche stehen auf einer Seite, vom Handy bis zum sehr breiten Bildschirm. Oben wählst du für jedes Display zwischen Eine Seite, Karten und Nur Kalender. Ein Display, das du selbst angeordnet hast, bleibt so.
- **Wanddisplay:** Neun neue Bilder begleiten das Jahr, jedes auch als Nachtfassung. Schalte dafür unter Inhalt die Jahreszeiten ein.
- **Reisen & Packlisten:** Als Nächstes zeigt ganz oben höchstens drei Dinge, vom ersten Bezahlen über das Packen und den nächsten Halt bis zur Kaution nach der Reise.
- **Reisen & Packlisten:** Lade die Rechnung zu einer Zahlung als PDF oder Foto hoch. Alltagshub liest Betrag, Termin, IBAN und Verwendungszweck auf deinem Gerät und in deinem Home Assistant.
- **Reisen & Packlisten:** Sag, wie ihr zahlt, und die Erinnerungen passen dazu. Für eine Überweisung gibt es alle Angaben zum Kopieren und einen QR-Code für deine Banking-App. Nach der Reise trägst du ein, wie viel von der Kaution zurückkam.
- **Reisen & Packlisten:** Zu jeder Unterkunft passt jetzt, wo der Schlüssel ist und welchen Code die Schlüsselbox hat. Der Code ist verdeckt und zeigt sich nach einem Tipp für 15 Sekunden. Ihn sehen nur Erwachsene, die mitfahren, und Admins.
- **Aufgaben und Startseite:** Ist eine Zahlung für eine Reise heute fällig oder überfällig, steht sie bei deinen Aufgaben. Du hakst sie direkt dort ab. Fahren nur Kinder, sehen sie alle Erwachsenen.
- **Packliste:** Du wechselst zwischen Nur ich, Gemeinsam und Alle. Bei gemeinsamen Sachen steht mit Ich übernehme dabei, wer sich kümmert.
- **Reisen & Packlisten:** Ist niemand zu Hause, zeigt die Reise, welche Tonnen in der Zeit geleert werden.
- **Kontakt:** Du kannst jetzt an info@alltagshub.app schreiben. Die Adresse steht im Drei-Punkte-Menü oben und in den Einstellungen unter Kontakt & Unterstützung.

### Verbessert

- **Daten übernehmen:** Für den Umzug aus KidsChores, ChoreOps oder Family Hub wählst du jetzt selbst eine Kopie der Daten aus. Kurze Schritte zeigen für jede App, wie du an die Datei kommst. Alltagshub schaut nicht mehr in den Speicher anderer Apps, Verlauf und Statistik bleiben in der Datei.
- **Kalender:** Nimmt ein Kalender nur neue Termine an, steht das am Termin, und es erscheinen keine Knöpfe, die nicht funktionieren können.
- **Kassenbon:** Bevor du ein Foto an die KI schickst, liest du jetzt, dass es kurz im gemeinsamen Medienordner von Home Assistant liegt. Der Medienbrowser zeigt es dort nicht an, und danach wird es gelöscht.
- **Reise anlegen:** Name oder Ort, Zeitraum und Mitreisende genügen. Alles andere ergänzt du, wann du willst.
- **Reiseverlauf:** Beim nächsten Halt steht ein Knopf für deine Karten-App, und Alltagshub merkt sich deine Wahl auf diesem Gerät.
- **Vorräte und Reisen:** Vorher aufbrauchen nennt nur noch, was während der Reise oder in den drei Tagen davor abläuft.
- **Startseite:** Das Bild ist auf dem Handy niedriger. Steht nichts an, rückt eine offene Einkaufsliste nach oben. Wer allein wohnt, sieht die Karte Familie nicht mehr.
- **Rezepte, Essensplan und Einkaufsliste:** Seiten mit wenig Inhalt sind kürzer und zeigen den nächsten Schritt.
- **Meine Aufgaben:** Gehört zu deinem Konto noch keine Person, fragt die Seite nach dem Profil und zeigt den Weg dorthin.
- **Familie:** Ein Haustier trägt sein Foto von der Seite Haustiere jetzt auch auf der Seite Familie, wenn es dort genauso heißt.

### Behoben

- **Kalender und Aufgaben:** Hat jede Person ihren Urlaub einzeln eingetragen, blieben wiederkehrende Aufgaben ohne Person im Kalender stehen. Jetzt fallen sie weg, solange niemand da ist. Einmalige Aufgaben und solche, die ihr für den Urlaub markiert habt, bleiben.
- **Einrichtung:** Ohne einen Namen passierte beim Tippen auf „Zur Zusammenfassung“ nichts. Jetzt sagt das Feld, was fehlt.
- **Vorräte:** Produkte lassen sich auch nachschlagen, wenn die Einkaufsliste ausgeschaltet ist.
- **Menü:** E-Mail schreiben hat jetzt ein Symbol wie alle anderen Einträge.

### Technisches

- **Rückweg:** 0.92.0 kann deine Daten weiterhin lesen. Die neuen Angaben fehlen dort einfach.
- **Öffentliche Schnittstellen:** Alltagshub nutzt keine Interna und keinen Speicher anderer Integrationen mehr. Ein neuer Test schlägt an, sobald Code das wieder tut, und die Regel steht in AGENTS.md.
- **Sprache:** Die Sätze für Assist nutzen jetzt denselben Auslöser wie Automationen.
- **Tests:** Neue Prüfungen gibt es für Strichcodes, Rechnungen in neun Sprachen, das Wanddisplay in sechs Größen, den Code der Schlüsselbox, die Kaution und jeden Abschnitt einer Reise.
- Die Bilder in der README und in den Anleitungen zeigen die aktuelle Oberfläche.
- Die Schritte von 0.92.1-beta.1 bis beta.5 stehen darunter.

## 0.92.1-beta.5

Diese Version setzt die Prüfung für den Marketplace um: Alltagshub nutzt für Kalender und andere Apps jetzt nur noch die offiziellen Wege von Home Assistant. Zahlungen einer Reise stehen jetzt auch bei den Aufgaben des Tages.

### Handlungsbedarf

- **Kalender:** Termine in Apple und anderen CalDAV-Kalendern lassen sich in Alltagshub nicht mehr ändern oder löschen, weil Home Assistant das für CalDAV noch nicht anbietet. Nimm dafür deine Kalender-App. Neue Termine eintragen geht weiter, ebenso alles mit Google und lokalen Kalendern.

### Neu

- **Aufgaben und Startseite:** Ist eine Zahlung für eine Reise heute fällig oder überfällig, steht sie jetzt bei deinen Aufgaben, mit Betrag, Reise und Termin. Du hakst sie direkt dort ab. Fahren nur Kinder, sehen sie alle Erwachsenen.

### Verbessert

- **Daten übernehmen:** Für den Umzug aus KidsChores, ChoreOps oder Family Hub wählst du jetzt selbst eine Kopie der Daten aus. Kurze Schritte zeigen für jede App, wie du an die Datei kommst. Alltagshub schaut nicht mehr in den Speicher anderer Apps, Verlauf und Statistik bleiben in der Datei.
- **Einrichtungsassistent:** Aus einer anderen App umziehen steht Administratoren jetzt immer zur Wahl.
- **Kalender:** Nimmt ein Kalender nur neue Termine an, steht das am Termin, und es erscheinen keine Knöpfe, die nicht funktionieren können.
- **Kassenbon:** Bevor du ein Foto an die KI schickst, liest du jetzt, dass es kurz im gemeinsamen Medienordner von Home Assistant liegt. Der Medienbrowser zeigt es dort nicht an, und danach wird es gelöscht.

### Technisches

- **Sprache:** Die Sätze für Assist nutzen jetzt denselben Auslöser wie Automationen.
- **To-do-Listen und Haustiere:** Wer getippt hat, merkt sich Alltagshub jetzt ohne private Felder von Home Assistant.
- **Tests:** Eine neue Prüfung schlägt an, sobald Code in eine andere Integration oder deren Speicher greift. Die Regel steht in AGENTS.md.
- **Anleitung:** Neue Schritte und ein Bild für den Umzug aus einer anderen App.

## 0.92.1-beta.4

Reisen legst du jetzt in einer Minute an, und die Seite zeigt immer zuerst, was als Nächstes dran ist.

### Neu

- **Reisen & Packlisten:** Als Nächstes zeigt ganz oben höchstens drei Dinge, vom ersten Bezahlen über das Packen und den nächsten Halt bis zur Kaution nach der Reise.
- **Reisen & Packlisten:** Zu jeder Unterkunft passt jetzt, wo der Schlüssel ist und welchen Code die Schlüsselbox hat. Der Code ist verdeckt und zeigt sich erst nach einem Tipp für 15 Sekunden. Ihn sehen nur Erwachsene, die mitfahren, und Admins.
- **Packliste:** Du wechselst zwischen Nur ich, Gemeinsam und Alle. Bei gemeinsamen Sachen steht mit Ich übernehme dabei, wer sich kümmert. Eingepackt ist etwas erst mit dem Haken.
- **Zahlungen:** Nach der Reise trägst du ein, wie viel von der Kaution zurückkam. Fehlt noch etwas, bleibt der Rest offen. Nur was wirklich einbehalten wurde, zählt als Ausgabe.

### Verbessert

- **Reise anlegen:** Name oder Ort, Zeitraum und Mitreisende genügen. Unterkunft, Reiseart, Wetter und Packliste ergänzt du, wann du willst. Vor dem Speichern siehst du, was sich zu Hause ändert.
- **Reisen & Packlisten:** Ein Tipp auf den Namen der Reise öffnet alle Reisen. Urlaub ohne Packliste steht jetzt dort und nicht mehr auf der Seite.
- **Packliste:** Vorbereitung und Abfahrt werden getrennt vom Packen gezählt.
- **Reiseverlauf:** Beim nächsten Halt steht ein Knopf für deine Karten-App, die anderen findest du unter Andere Karten-App. Alltagshub merkt sich deine Wahl auf diesem Gerät.
- **Zahlungen:** Noch offen, Bezahlt und Gesamt stehen oben nebeneinander. Als bezahlt markieren fragt nach Person und Tag, bei einer Abbuchung heißt der Knopf Abbuchung bestätigen. Rechnungen haben überall dasselbe Symbol.
- **Vorräte und Reisen:** Vorher aufbrauchen nennt nur noch, was während der Reise oder in den drei Tagen davor abläuft.
- **Packliste:** Mückenschutz schlägt Alltagshub nur noch in der warmen Zeit am Reiseziel vor.

### Technisches

- **Tests:** Neue Prüfungen für den Zugangscode, die Kaution, das Übernehmen gemeinsamer Sachen und jeden Abschnitt einer Reise, auch in allen neun Sprachen.
- **README:** Das Bild zu den Reisen zeigt die neue Ansicht.
- **Anleitung:** Neue Bilder für Als Nächstes, Schlüssel und Zugang, gemeinsame Sachen und die Kaution.

## 0.92.1-beta.3

Die neue Wandansicht stellst du jetzt mit einem Tipp ein, und Seiten mit wenig Inhalt zeigen sofort, was als Nächstes kommt.

### Neu

- **Wanddisplay:** Jedes Display hat oben die Wahl zwischen Eine Seite, Karten und Nur Kalender, mit Vorschau. Fehlt auf der Seite noch etwas, holt Alles einschalten es dazu. Die Vorlage Familie zeigt die ganze Seite von Anfang an.
- **Rezepte:** Ohne Rezepte zeigt die Seite nur noch drei Wege zum Anfangen: anlegen, importieren oder mit einer Vorlage starten.

### Verbessert

- **Wanddisplay:** Der Mond kommt auch nach Sonnenuntergang, nicht nur mit dunklem Design oder Nachtdimmung.
- **Startseite:** Das Bild ist auf dem Handy niedriger. Steht nichts an, rückt eine offene Einkaufsliste nach oben. Wer allein wohnt, sieht die Karte Familie nicht mehr. Hast du die Startseite selbst angeordnet, bleibt sie so.
- **Essensplan:** Leere Tage brauchen nur noch eine Zeile.
- **Einkaufsliste:** Nach dem Einkauf erscheint erst, wenn etwas im Wagen liegt. Vorher steht alles davon im Menü mit den drei Punkten. Liste nach Kategorie heißt jetzt Zahlen zu dieser Liste.
- **Vorräte:** Ist nur ein Artikel knapp, steht der Hinweis direkt bei ihm.
- **Meine Aufgaben:** Gehört zu deinem Konto noch keine Person, fragt die Seite nach dem Profil und zeigt den Weg dorthin.
- **Familie, Finanzen und Hauswartung:** Die Texte auf leeren Seiten sind kürzer und sagen, was du tun kannst.
- **Jahresrückblick:** Schon vor dem Jahresende steht auf der Karte, wie viele Aufgaben ihr bisher geschafft habt.

### Behoben

- **Einrichtung:** Ohne einen Namen passierte beim Tippen auf „Zur Zusammenfassung“ nichts. Jetzt sagt das Feld, was fehlt, und Weiter führt dich hin.
- **Wanddisplay:** Eine Karte im Editor an- oder auszuschalten beendet die Ansicht Eine Seite nicht mehr.
- **Wanddisplay:** Temperatur und Einheit stehen wieder in einer Größe zusammen, und auch bei strengem Frost bleiben die drei Tage der Vorschau nebeneinander.

### Technisches

- **README:** Das Bild zum Wanddisplay zeigt die neue Ansicht.
- **Tests:** Neue Prüfungen für die Einrichtung ohne Namen, die Wahl der Wandansicht und Seiten mit wenig Inhalt.

## 0.92.1-beta.2

Das Wanddisplay zeigt euren ganzen Haushalt auf einer ruhigen Seite, mit einem eigenen Bild zu jeder Jahreszeit.

### Neu

- **Wanddisplay:** Uhrzeit, Wetter, was heute wichtig ist, die Aufgaben aller Personen und eure Woche stehen jetzt auf einer Seite, vom Handy bis zum sehr breiten Bildschirm. Was leer ist, braucht unten nur ein paar Worte. Hast du dein Display selbst angeordnet oder einen Hintergrund gewählt, bleibt es genau so.
- **Wanddisplay:** Neun neue Bilder begleiten das Jahr, vom Frühling bis Silvester, jedes auch als Nachtfassung. Schalte dafür unter Inhalt die Jahreszeiten ein. Sie ersetzen die kleinen schwebenden Symbole.

### Verbessert

- **Wanddisplay:** Die Seite wird zusammen mit der Nachtdimmung dunkel, und eine Liste, in der du geblättert hast, bleibt an ihrer Stelle, wenn sich etwas ändert.

### Behoben

- **Menü:** E-Mail schreiben hat jetzt ein Symbol wie alle anderen Einträge, und im Betreff steht die Version, die du installiert hast.

### Technisches

- **Tests:** Die neue Seite wird in sechs Größen geprüft, mit null bis sechs Personen, langen Namen, Warnungen und hinter der Sperre. Alle neun Bilder werden bei Tag und bei Nacht geprüft.

## 0.92.1-beta.1

Scanne deine Einkäufe, sammle die Rechnungen einer Reise an einem Ort, und der Kalender bleibt leer, solange alle weg sind.

### Neu

- **Vorräte und Einkaufsliste:** Halte einen Strichcode vor die Kamera. Alltagshub erkennt das Produkt, trägt Name, Menge und Kategorie ein und macht gleich mit dem nächsten weiter. Ein Foto oder die Nummer geht auch. Was du einmal gescannt hast, erkennt Alltagshub beim nächsten Mal ohne Internet. Neue Produkte schlägt es erst nach, wenn du zustimmst, und nur die Nummer geht raus.
- **Reisen & Packlisten:** Lade die Rechnung zu einer Zahlung als PDF oder Foto hoch. Alltagshub liest Betrag, Termin, IBAN und Verwendungszweck und übernimmt Anzahlung und Restzahlung zusammen. Das passiert auf deinem Gerät und in deinem Home Assistant.
- **Reisen & Packlisten:** Sag, wie ihr zahlt: auf Rechnung, per automatischer Abbuchung, mit Karte, PayPal oder bar. Die Erinnerungen passen dazu. Für eine Überweisung gibt es alle Angaben zum Kopieren und einen QR-Code für deine Banking-App.
- **Reisen & Packlisten:** Ist niemand zu Hause, zeigt die Reise, welche Tonnen in der Zeit geleert werden.
- **Kontakt:** Du kannst jetzt an info@alltagshub.app schreiben. Die Adresse steht im Drei-Punkte-Menü oben und in den Einstellungen unter Kontakt & Unterstützung.

### Verbessert

- **Familie:** Ein Haustier trägt sein Foto von der Seite Haustiere jetzt auch auf der Seite Familie, wenn es dort genauso heißt.

### Behoben

- **Kalender und Aufgaben:** Hat jede Person ihren Urlaub einzeln eingetragen, blieben wiederkehrende Aufgaben ohne Person im Kalender stehen. Jetzt fallen sie weg, solange niemand da ist, auch in schon geplanten Wochen. Einmalige Aufgaben und solche, die ihr für den Urlaub markiert habt, bleiben.
- **Vorräte:** Produkte lassen sich auch nachschlagen, wenn die Einkaufsliste ausgeschaltet ist, und der Name kommt in deiner Sprache, wenn die Datenbank ihn hat.

### Technisches

- **Tests:** Das Lesen von Strichcodes wird mit gezeichneten Codes vor einer Kamera geprüft, schräg, hochkant und bei ungleichem Licht. Rechnungen werden in neun Sprachen und mit einem echten Home Assistant geprüft.

## 0.92.0

Alltagshub passt jetzt auch, wenn du allein, zu zweit oder in einer WG wohnst. Neu sind Reisen mit Packlisten, ein Tagebuch für Gesundheitswerte, ein Zuhause, das das Jahr mit euch erlebt, und eine Einrichtung aus ein paar kurzen Fragen. Alles Neue ist freiwillig.

### Neu

- **Einrichtung:** Sag, wie du wohnst: allein, zu zweit, mit Familie oder in einer WG, im Haus oder in einer Wohnung. Tippe an, was zu deinem Alltag gehört, und Alltagshub schaltet ein, was passt. Fahrzeuge, Haustiere und Stundenpläne entstehen gleich mit, und eine Übersicht zeigt alles, bevor gespeichert wird.
- **Kasse:** In einer Zeile steht, wer wem wie viel schuldet. Ausgaben trägst du mit wenigen Tippern oder direkt vom Kassenbon ein, Miete und Strom tragen sich selbst ein, und mit so wenigen Zahlungen wie möglich seid ihr quitt.
- **Reservieren, Abstimmen und Pinnwand:** Reserviert die Waschmaschine oder den Parkplatz, stimmt zusammen ab und haltet Hausregeln, WLAN und Zählerstände an einem Ort fest. Alles drei gibt es auch auf dem Wanddisplay.
- **Einzug & Auszug:** Aufgaben, Kasse, eigene Vorräte, Kaution und Zugang in einem Ablauf.
- **Reisen & Packlisten:** Eine Packliste für jede Person, passend zu Reise, Nächten und Wetter. Vor der Abfahrt siehst du, was zu Hause noch offen oder an ist.
- **Reisen & Packlisten:** Der ganze Weg in der richtigen Reihenfolge, mit Adresse, Karte, Zwischenstopps, Mietwagen und der Route für Google Maps, Apple Karten und Waze. Alltagshub schlägt vor, wann ihr losfahren solltet, mit dem Verkehr zu dieser Stunde. Dafür braucht es die kostenlose Integration Waze Travel Time.
- **Reisen & Packlisten:** Anzahlung und Restzahlung mit Erinnerung und eine Reisekasse, bei der auch Freunde ohne Konto mitmachen.
- **Gesundheitswerte:** Ein privates Tagebuch für Blutzucker, Blutdruck und Puls, mit Plan, Erinnerungen, Diagrammen und einem Bericht für die Praxis. Es ist ein Tagebuch, kein Medizinprodukt und keine Überwachung. Lass die Alarme deines Messgeräts eingeschaltet.
- **Ein Jahr vor der Haustür:** Das Zuhause auf der Startseite hat neun eigene Szenen, von Frühlingsblumen bis zu Adventskerzen. Jeder geschaffte Teil des Tages macht ein Fenster hell. Das Bild lässt sich abschalten.
- **Jahresrückblick:** Eine Geschichte zum Blättern und Mitraten, mit allen zwölf Monaten und einer Karte zum Drucken. Er steht vom 30. Dezember bis zum 6. Januar auf der Startseite und das ganze Jahr unter Statistiken.
- **Aufgaben:** Zwei Aufgaben können zusammengehören: Eine ist vorher dran, beide fallen auf denselben Tag oder beides.
- **Aufgaben:** Du siehst, was morgen dran ist, und kannst es heute schon abhaken.
- **Einkaufsliste:** Gib jedem Laden ein eigenes Bild statt des Schilds mit dem Namen. Es bleibt in eurem Home Assistant. Alltagshub bringt keine Markenlogos mit, denn sie gehören den Unternehmen.
- **Vorräte und Einkaufsliste:** Sag dazu, wem etwas gehört. Eigene Lebensmittel zählen bei Rezepten und Warnungen nicht mit.
- **Seitenaufbau:** In den Geräteeinstellungen wählst du zwischen Listen auf hellen Flächen und einem Blatt, das nur Linien hat.

### Verbessert

- **Alle Seiten:** Weniger Kacheln und Kästen. Zahlen stehen im Satz, jede Seite hat einen gefüllten Knopf, und Seltenes liegt hinter den drei Punkten.
- **Module und Menüs:** In Gruppen sortiert, mit Symbol und einem Satz, wofür das Modul gut ist. Eingeklappt zeigt die Seitenleiste nur noch Symbole.
- **Erste Schritte:** Immer ein Schritt, und er führt genau zu dem Knopf, um den es geht. Alle anderen im Haushalt bekommen auf ihrem Gerät eine kurze Begrüßung.
- **Aufgaben:** Erledigtes ist eingeklappt, die Checkliste gehört sichtbar zu ihrer Aufgabe, und nach dem Anlegen siehst du sofort, wer die Aufgabe hat und wann sie dran ist.
- **Einkaufsmodus:** Es bleiben nur die offenen Artikel und euer Einkaufswagen.
- **Kassenbon:** Passen Artikel und Summe nicht zusammen, siehst du die Differenz und entscheidest selbst. Erklärt sie sich durch eine falsch gelesene Ziffer, ist der Artikel markiert.
- **Familie:** Alle Haushaltsmitglieder stehen oben. Ein Tipp auf eine Person zeigt ihren Tag.
- **Zyklustagebuch:** Beginn und Ende der letzten Periode stehen in einer Zeile, und du änderst sie genau dort.
- **Benachrichtigungen:** Eine Liste zeigt für jeden Bereich, ob ein Hinweis aufs Handy kommt oder nur in der App steht.
- **Fahrzeuge:** Ein geleastes oder finanziertes Auto geht auch ohne Vertragsdaten. Du trägst sie später nach.
- **Englisch:** Überschriften, Knöpfe und Menüs sind überall gleich groß geschrieben (Title Case).

### Behoben

- **Erinnerungen:** Bei der Zeitumstellung kommen sie einmal und zur richtigen Uhrzeit, und sie gehen nicht mehr verloren, wenn Home Assistant genau dann neu startet.
- **Medikamente:** Eine Erinnerung gilt nur als gesendet, wenn ein Handy verbunden war. Sonst versucht Alltagshub es erneut, und die Seite sagt es dir.
- **Fahrzeuge:** Eine Wartung, die bald ansteht, erscheint nicht mehr als heute fällig.
- **Aufgaben:** Eine wöchentliche Aufgabe ohne festen Tag steht nicht mehr am Sonntag und gleich am Dienstag wieder an.
- **Zyklustagebuch:** Du kannst den letzten Tag deiner Periode eintragen und später ändern.
- **Sicherung:** Nach dem Einspielen kommen alte Erinnerungen nicht noch einmal, und Checklisten schließen ihre Aufgabe weiterhin ab.
- **Handy:** Auf dem iPhone bleiben Datumsfelder in ihrem Fenster, und das Feld, in das du tippst, bleibt über der Tastatur sichtbar.
- **Demo:** Abzeichen, Seitenköpfe und Knöpfe sehen wieder so aus wie in der App.
- **Seitenleiste:** Die Kopfzeile verdeckt die obere Ecke der offenen Seitenleiste nicht mehr.
- **Sprachen:** Der Knopf „Öffnen“ heißt jetzt in allen Sprachen richtig und nicht mehr wie eine offene Aufgabe.

### Technisches

- **Rückweg:** 0.91.0 kann eure Daten weiterhin lesen. Die neuen Bereiche fehlen dort einfach.
- **Datenschutz:** Eine Adresse geht nur an OpenStreetMap, wenn du auf Suchen tippst. Kartenbilder gibt es ab Home Assistant 2026.12.
- **Home Assistant:** Reisen und alles zum Reservieren haben einen Kalender, die nächste Reise hat eine Packliste, und es gibt die neuen Aktionen `add_packing_item` und `log_reading`.
- Alle neuen Texte gibt es in neun Sprachen. Neue Tests decken Einrichtung, Kasse, Reservieren, Reisen, Gesundheitswerte, Erinnerungen, verknüpfte Aufgaben und beide Seitenaufbauten ab.
- Die Bilder in README und Anleitungen zeigen das aktuelle Design.
- Die Schritte von 0.92.0-beta.1 bis beta.12 stehen weiter unten.

## 0.92.0-beta.12

Eure Supermärkte können jetzt ein eigenes Bild tragen.

### Neu

- **Einkaufsliste:** Gib jedem Laden ein eigenes Bild statt des Schilds mit dem Namen. Tippe dafür auf die drei Punkte neben dem Laden oder geh in den Einstellungen auf Einkauf. Das klappt für bekannte Märkte genauso wie für euren Bäcker oder Hofladen. Leere Ränder schneidet Alltagshub weg, und das Bild bleibt in eurem Home Assistant. Alltagshub selbst bringt keine Markenlogos mit, denn sie gehören den Unternehmen.

### Verbessert

- **Einkaufsliste:** Die drei Punkte neben einem Laden führen auch direkt zur Reihenfolge seiner Kategorien.

### Technisches

- **Tempo:** Die Bilder werden einmal und für sich geladen. Der Start der App bleibt so schnell wie bisher.
- **Datensicherung:** Die Bilder der Läden gehören zur vollständigen Sicherung und zur Sicherung des Einkaufs.

## 0.92.0-beta.11

Euer Zuhause auf der Startseite erlebt jetzt das Jahr mit euch, und der Jahresrückblick wird eine Geschichte zum Blättern und Mitraten. Aufgaben können zusammengehören, und der Einkaufsmodus ist nur noch zum Einkaufen da.

### Neu

- **Ein Jahr vor der Haustür:** Das Zuhause auf der Startseite hat neun eigene Szenen, von Frühlingsblumen bis zu Adventskerzen. Licht und Himmel folgen auf Wunsch der Tageszeit, jeder geschaffte Teil des Tages macht ein Fenster hell, und nach der letzten Aufgabe gibt es eine kleine Überraschung. Das Bild bewegt sich kurz und ruht dann. In den Geräteeinstellungen wählst du mit Garten, nur Zuhause oder aus.
- **Jahresrückblick:** Eine Geschichte in eurem eigenen Zuhause, mit allen zwölf Monaten zum Antippen, ein paar Schätzfragen, Fahrzeugen, Reparaturen und einer Karte zum Drucken. Er steht vom 30. Dezember bis zum 6. Januar auf der Startseite und das ganze Jahr unter Statistiken, auch für ältere Jahre.
- **Aufgaben:** Zwei Aufgaben können zusammengehören. Du legst fest, dass eine vorher dran ist, dass beide auf denselben Tag fallen oder beides. Die häufigere Aufgabe gibt die Tage vor.
- **Haus oder Wohnung:** Sag bei der Einrichtung oder unter Module, wo ihr wohnt. Texte und Vorschläge passen dann, und in einer Wohnung geht es nicht mehr um Dachrinne und Rasen.

### Verbessert

- **Familie:** Alle Haushaltsmitglieder stehen jetzt oben auf der Seite. Ein Tipp auf eine Person zeigt ihren Tag mit Abwesenheit, Schule und Aufgaben. Private Profile mit demselben Namen gehören gleich dazu und bleiben privat.
- **Seitenaufbau:** Der gewählte Seitenaufbau ist mit Rahmen und Haken klar zu erkennen.
- **Einkaufsmodus:** Es bleiben nur die offenen Artikel und euer Einkaufswagen. Etwas ergänzen geht mit einem Tipp, Budget, Listen und Bons warten, bis du fertig bist.
- **Zyklustagebuch:** Die letzte Periode steht in einer Zeile mit Beginn und Ende, und das Ende änderst du genau dort.
- **Einrichtung:** Eine pausierte Einrichtung bleibt 60 Tage auf deinem Gerät gespeichert. Vor dem Abschluss siehst du, wer welche erste Aufgabe bekommt und wann jede Wartung fällig ist, und kannst diese Tage ändern.
- **Erste Schritte:** Was noch offen ist, steht oben und ist nach Themen sortiert.
- **Kassenbon:** Erklärt eine falsch gelesene Ziffer die Differenz, ist der Artikel mit dem passenden Preis markiert. Wurde viel falsch gelesen, steht Nur Gesamtbetrag vorn und landet nicht mehr in den Vorräten.
- **Benachrichtigungen:** Eine neue Liste zeigt für jeden Bereich, ob ein Hinweis aufs Handy kommt oder nur in der App steht.
- **Startseite:** Alle anzeigen führt zu jeder offenen Aufgabe. Admins sehen Aufgaben ohne Zuständigkeit und können sie von dort verteilen.
- **Reisen:** Der Fortschritt beim Packen zeigt alle zusammen und deinen eigenen Anteil.
- **Kalender:** Die Zeichen unter einem Tag sind erklärt, und Wochentage ohne die Aufgabe sind besser lesbar.

### Behoben

- **Sprachen:** Der Knopf „Öffnen“ heißt jetzt in allen Sprachen richtig und nicht mehr wie eine offene Aufgabe.
- **Erinnerungen:** Startet Home Assistant neu, während eine Erinnerung verschickt wird, geht sie noch einmal raus und erscheint auf dem Handy nur einmal.
- **Aufgaben:** Eine Aufgabe bleibt nicht mehr gesperrt, nur weil die Aufgabe davor in dieser Woche nicht geplant oder ausgelassen war.
- **Diagramme:** Beim Drehen des Handys bleiben der gewählte Wert und der Tastaturfokus im Diagramm.
- **Jahresrückblick:** Es zählen nur Kilometer aus diesem Jahr, für jedes Fahrzeug einzeln, und wenig in einem Bereich versteckt nicht mehr den ganzen Rückblick.

### Technisches

- Neue Zählungen für den Jahresrückblick bleiben drei Jahre, nur in eurem Home Assistant.
- Alle neuen Texte gibt es in neun Sprachen. Neue Tests decken pausierte Einrichtung, verknüpfte Aufgaben, Diagramme, Bons, die Szenen und den Jahresrückblick mit langen Namen auf kleinen Handys ab.

## 0.92.0-beta.10

Alle Seiten wirken ruhiger und eigener, und du wählst zwischen zwei Seitenaufbauten. Einrichtung und erste Schritte sind kürzer, und Erinnerungen gelten nur noch als gesendet, wenn wirklich ein Handy da war.

### Neu

- **Seitenaufbau:** In den Geräteeinstellungen wählst du, wie die Seiten aufgebaut sind. „Flächen“ legt Listen auf helle Flächen und ist der Standard, „Ein Blatt“ ist wie Papier, nur mit Linien. Beides gilt auf allen Seiten, in jeder Farbwelt, hell und dunkel.
- **Kassenbon:** Passen Artikel und Bonbetrag nicht zusammen, siehst du beide Summen und die Differenz. Du korrigierst die Preise, übernimmst nur den Gesamtbetrag oder den Rest als Korrektur.

### Verbessert

- **Alle Seiten:** Zahlen stehen im Satz statt in Kacheln, Filter sind Wörter mit kleinem Pfeil, und jede Seite hat einen gefüllten Knopf. Zeilen zeigen eine Sache zum Tun, alles andere liegt hinter den drei Punkten.
- **Startseite:** Die Begrüßung ist ein ruhiges Band mit eurem Haus, und der Tag darunter beginnt weiter oben.
- **Fenster:** Bon und Preise, Rezeptimport, Wochenmenü, Inventur, Gerätekosten und die Tutorials sehen aus wie die Seiten: Linien zwischen den Teilen und dieselben Knöpfe.
- **Einkaufsliste:** Name der Liste, was offen ist und was im Wagen liegt, stehen oben zusammen. Jeder Artikel hat die gewohnten drei Punkte.
- **Einrichtung:** Kürzere Fragen mit klaren Antworten. Gibt es einen Namen zweimal, fragt der Assistent, wie ihr die Person nennen wollt. Pause und Verbindungsabbruch behalten deine Antworten, und das Speichern macht dort weiter, wo es aufgehört hat.
- **Erste Schritte:** Immer ein Schritt, und er führt genau zu dem Knopf oder Feld, um das es geht. Alles andere wartet unter „Weitere Möglichkeiten“.
- **Hauswartung:** Nach dem Abhaken siehst du, wann es das nächste Mal ansteht.
- **Rezepte:** Kochbücher verwalten und mehrere Rezepte bearbeiten sind jetzt zwei eigene Bereiche.
- **Integrationen:** Die Seite beginnt direkt mit euren Verbindungen.

### Behoben

- **Medikamente und Gesundheitswerte:** Eine Erinnerung gilt nur als gesendet, wenn ein Handy verbunden war. Sonst versucht Alltagshub es erneut, und die Seite sagt, dass sie nicht gesendet wurde.
- **Erinnerungen:** Bei der Zeitumstellung kommen Erinnerungen einmal und zur richtigen Uhrzeit.
- **Fahrzeuge:** Eine Wartung, die bald ansteht, erscheint nicht mehr als heute fällig. Du siehst den Tag oder die Kilometer, auf die sie wartet, und die Erinnerung kommt, wenn eins davon erreicht ist.
- **Einrichtung:** Wer nach einem Verbindungsabbruch noch einmal speichert, legt nichts doppelt an.
- **Einkaufsliste:** Ohne Internet steht jetzt da, dass die Änderung auf diesem Gerät gespeichert ist und noch abgeglichen wird.
- **Benachrichtigungen:** Rot ist nur noch ein Datum, das vorbei ist.
- **Reservieren:** Die Namen der Tage passen auf kleine Handys.

### Technisches

- Neue Gestaltungsschicht mit beiden Seitenaufbauten, beschrieben in den Designregeln, und Browsertests für beide auf allen Seiten.
- Tests für Erinnerungen ohne Handy, Zeitumstellung, wiederholte Einrichtungsaufrufe, Autowartung und die Ziele aller ersten Schritte.
- Vorleseprogramme lesen das Häkchen in Filtermenüs nicht mehr als Teil des Namens.

## 0.92.0-beta.9

Fenster und Knöpfe bei den Reisen passen jetzt aufs iPhone, und jeder Abschnitt der Reise hat dieselben Knöpfe für eure Karten-App.

### Verbessert

- **Reisen & Packlisten:** Apple Karten, Google Maps und Waze sind auf jedem Abschnitt der Reise richtige Knöpfe, nebeneinander in einer Reihe.
- **Reisen & Packlisten:** Wer mitfährt, steht links, und worum es bei der Reise geht, steht als kurzer Text daneben.
- **Reisen & Packlisten:** Hinweg, Unterwegs und Rückweg passen im Fenster für den Zwischenstopp in eine Reihe.

### Behoben

- **Alle Fenster:** Auf dem iPhone laufen Felder für Datum und Uhrzeit nicht mehr über den Rand oder übereinander, und das Datum sitzt mittig im Feld.
- **Alle Fenster:** Aufklappbare Bereiche wie „Kontakt und Buchung“ halten Abstand zum ersten Feld.
- **Reisen & Packlisten:** Der Hinweis unter „Auf der Karte finden“ klebt nicht mehr am Knopf.
- **Reiter:** Nach dem Antippen bleibt auf dem Handy kein zweiter Reiter hinterlegt.

### Technisches

- Neue Browsertests für die Reisefenster und die Routenknöpfe auf Handys mit 360 und 390 px, auf Deutsch und Englisch.

## 0.92.0-beta.8

Die Reiseseite ist neu geordnet: Euer Weg liest sich jetzt wie ein Fahrplan, mit Zwischenstopps, Mietwagen, Zahlungen und einer Reisekasse, die ihr mit Freunden teilen könnt.

### Neu

- **Reisen & Packlisten:** Zwischenstopps und Rundreisen. Übernachtet auf dem Hinweg, unterwegs oder auf dem Rückweg. Jeder Halt hat eine eigene Adresse, Karte, Uhrzeiten, Kontakt und Route, und Alltagshub rechnet jeden Abschnitt einzeln.
- **Reisen & Packlisten:** Mietwagen, Räder und mehr, mit Anbieter, Kontakt, Buchung und wo und wann ihr abholt und zurückgebt. Am Abend davor kommt eine Erinnerung.
- **Reisen & Packlisten:** Zahlungen wie Anzahlung, Restzahlung und Kaution. Du siehst, was noch offen ist, und die Erwachsenen, die mitfahren, werden drei Tage und am Abend vorher erinnert.
- **Reisen & Packlisten:** Eine Reisekasse zum Einschalten. Teilt die Ausgaben unterwegs durch alle, auch mit Freunden ohne Konto in Home Assistant. Am Ende seht ihr, wer wem noch etwas gibt, und könnt es als Text teilen.

### Verbessert

- **Reisen & Packlisten:** Abfahrt, Zwischenstopps, Unterkunft und Rückfahrt stehen untereinander in der Reihenfolge der Reise, jeweils mit Uhrzeit, Route und Knopf. Auf breiten Bildschirmen steht die Packliste daneben, auf dem Handy wechselst du zwischen Packliste, Verlauf und Kosten.
- **Reisen & Packlisten:** Der Fortschritt ist getrennt nach Vorher, Packen und Abfahrt, so siehst du sofort, wo noch etwas offen ist.
- **Reisen & Packlisten:** Wer eine frühere Reise wieder verwendet, kann Zwischenstopps, Verleih und Mitreisende übernehmen.
- **Startseite:** Das Reise-Widget zeigt die nächste fällige Zahlung und an jedem Reisetag die Route des Tages.

### Technisches

- Neue Tests für Zwischenstopps, Verleih, Zahlungen und Reisekasse, auf dem Server und im Browser.

## 0.92.0-beta.7

Reisen wissen jetzt, wann ihr losfahren solltet, und denken bei Urlaub, Essensplan und Vorräten mit. Die englische App hat eine einheitliche Großschreibung bekommen.

### Neu

- **Reisen & Packlisten:** Check-in, Check-out und der Kontakt des Anbieters (Name, Telefon, E-Mail, Adresse, Buchung) stehen direkt auf der Reiseseite.
- **Reisen & Packlisten:** Alltagshub rechnet aus, wann ihr losfahren solltet. Er zählt von eurer Ankunft zurück, mit dem Verkehr zu dieser Stunde, Pausen und mehr Puffer rund um Ferien und Feiertage. Für die Rückfahrt sagt er, wann ihr zu Hause seid. Dafür braucht es die kostenlose Integration Waze Travel Time in Home Assistant. Ein Admin richtet sie von der Reiseseite aus ein.
- **Reisen & Packlisten:** Wer auf Reisen ist, gilt für die Zeit als verreist: keine Aufgaben, kein Essen, kein Homeoffice. Ändert sich die Reise, ändert sich das mit.
- **Reisen & Packlisten:** Die Reiseseite zeigt Essen, das für Tage ohne euch geplant ist, und Vorräte, die vor eurer Rückkehr ablaufen. Ein Tipp streicht das Essen oder setzt den Vorrat auf eure Liste.
- **Reisen & Packlisten:** Ist jemand als verreist eingetragen, aber es gibt keine Reise? Alltagshub schlägt eine mit diesen Tagen und Personen vor. **Reise planen** steht auch direkt neben dem Eintrag unter Homeoffice & Urlaub.

### Verbessert

- **Reisen & Packlisten:** Etwas zur Liste hinzufügen öffnet jetzt ein Fenster, das fragt: Was, für wen und wie viele? Mehrere Dinge gehen direkt nacheinander.
- **Reisen & Packlisten:** Waze steht jetzt neben Google Maps und Apple Karten.
- **Englisch:** Überschriften, Knöpfe und Menüs sind überall gleich groß geschrieben (Title Case), Erklärungen und Fragen sind normale Sätze. README und Anleitung folgen derselben Regel.

### Behoben

- **Reisen & Packlisten:** Der Hinweis auf fehlende Kartenbilder geht nicht mehr verloren, wenn sich die Seite in dem Moment aktualisiert.
- **Schule & Uni:** Pausen zwischen den Stunden heißen in den anderen Sprachen nicht mehr Ferien.

### Technisches

- Eine neue Regel zur Groß- und Kleinschreibung in den Designregeln, mit einem Test für Code, README und Anleitung.
- Neue Tests für die Abfahrtszeit, die Abwesenheiten und die Vorschläge, auch in Home Assistant.

## 0.92.0-beta.6

Reisen zeigen jetzt, wo es genau hingeht: mit Adresse, Karte und Route in deiner Karten-App.

### Neu

- **Reisen & Packlisten:** Trag Unterkunft und genaue Adresse ein und lass sie dir auf der Karte zeigen. Die Adresse geht nur an OpenStreetMap, wenn du auf Suchen tippst. Kartenbilder gibt es ab Home Assistant 2026.12.
- **Reisen & Packlisten:** Google Maps und Apple Karten öffnen die Route mit einem Tipp. Waze und die Route nach Hause stehen unter den drei Punkten.
- **Reisen & Packlisten:** Platz für Abfahrtszeit, Einzug und Auszug, Telefon, Buchungsnummer und Link. Adresse, Telefon und Buchungsnummer stehen auch auf der gedruckten Liste.
- **Startseite:** Am Tag der Abfahrt stehen die Knöpfe für die Route im Reise-Widget.

### Verbessert

- **Reisen & Packlisten:** Die Seite ist neu geordnet, mit Tagen bis zur Abfahrt, Fortschritt und Karte auf einen Blick. Am PC stehen die Punkte jetzt in zwei gleichmäßigen Spalten.
- **Kalender:** Reisen zeigen die Unterkunft und die Adresse als Ort.
- **Wanddisplay:** Eine Unwetterwarnung sagt, was die Zahl bedeutet, zum Beispiel „Warnung Stufe 2: Sturm“ statt „2 · Sturm“.

### Behoben

- **Seitenleiste:** Auf breiten Bildschirmen verdeckt die Kopfzeile die obere Ecke der offenen Seitenleiste nicht mehr.

### Technisches

- Neue Tests für Adresssuche, Karte, Routen und die Ansicht ohne Kartenbilder.

## 0.92.0-beta.5

Der erste Start besteht jetzt aus ein paar kurzen Fragen. Alltagshub schaltet ein, was zu deinen Antworten passt, und du kannst gleich loslegen.

### Neu

- **Einrichtung:** Du sagst, wie du wohnst: allein, zu zweit, mit Familie oder in einer WG. Daraus ergeben sich die Vorschläge. Wohnst du allein, bekommst du keine Kasse und keine Abstimmungen.
- **Einrichtung:** Tippe an, was zu deinem Alltag gehört, etwa Auto, Haustier, Schule, Homeoffice, Medikamente oder Reisen. Erst dann kommen die Fragen, die dazugehören.
- **Einrichtung:** Fahrzeuge, Haustiere, Stundenpläne, Homeoffice-Tage, Hauswartung und was ihr euch teilt, werden dabei gleich angelegt. Details zu Leasing oder Finanzierung haben Zeit.
- **Einrichtung:** Eine Übersicht zeigt vor dem Speichern, was eingeschaltet wird. **Rest überspringen** bringt dich jederzeit dorthin.
- **Startseite:** Alle anderen im Haushalt bekommen auf ihrem Gerät eine kurze Begrüßung mit den drei Zielen, die zuerst wichtig sind.

### Verbessert

- **Einrichtung:** Der erste Tag beginnt mit zwei kleinen Aufgaben statt einer vollen Liste. Kinder, die schon mithelfen, bekommen nur Aufgaben, die zu ihnen passen.
- **Erste Schritte:** Es zählen höchstens fünf Schritte, und was du schon angegeben hast, ist abgehakt. Jedes Modul hat jetzt einen ersten Schritt.
- **Fahrzeuge:** Ein geleastes oder finanziertes Auto geht auch ohne Vertragsdaten. Über **Eintragen** holst du sie nach.
- **Einstellungen:** **So wohnt ihr** kennt jetzt auch „Allein“.

### Behoben

- **Einrichtung:** Nach einer unterbrochenen Verbindung fängt der zweite Versuch nicht von vorn an. Deine Antworten bleiben, und nichts wird doppelt angelegt.
- **Einrichtung:** Die ersten Aufgaben werden jetzt in deiner Sprache gespeichert, nicht nur auf Deutsch oder Englisch.

### Technisches

- **Tests:** Die Einrichtung wird für alle vier Wohnformen geprüft. Ein Test stellt außerdem sicher, dass jedes Modul erreichbar ist.
- **Rückweg:** Version 0.91.0 startet weiterhin mit den Daten dieser Version.
- **Sprachen:** Alle neuen Texte gibt es in allen neun Sprachen.

## 0.92.0-beta.4

Deine Aufgabenliste ist aufgeräumter, und was morgen dran ist, geht auch schon heute. Außerdem sind die Punkte aus einer externen Prüfung erledigt.

### Neu

- **Aufgaben:** Du siehst, was morgen dran ist, und kannst es heute schon abhaken. Hast du nur noch wenig vor, bietet es dir auch die Startseite an.
- **Aufgaben:** Was heute bei den anderen liegt, steht eingeklappt unter deiner Liste.

### Verbessert

- **Aufgaben:** Erledigtes ist eingeklappt. Ein Tipp zeigt die letzten 10 und auf Wunsch weitere.
- **Aufgaben:** Die Checkliste gehört jetzt sichtbar zu ihrer Aufgabe und steht nicht mehr in einem eigenen Kasten.
- **Aufgaben:** Nach dem Anlegen siehst du sofort, wer die Aufgabe hat und wann sie dran ist.
- **Kassenbon:** Passen Artikel und Summe nicht zusammen, siehst du die Differenz und entscheidest selbst. Bisher trug Alltagshub sie als Korrektur ein, und ein falsch gelesener Preis konnte untergehen.
- **Kassenbon:** Fehlt Datum, Summe oder Artikel, steht das sofort da.
- **Einkaufsliste:** Ohne Verbindung können 100 Änderungen warten. Ist das erreicht, sagt dir das eine klare Meldung, und dein Text bleibt stehen.
- **Seitenleiste:** Die geöffnete Seite bleibt sichtbar, wenn das Fenster niedriger wird, und lange Kontonamen passen hinein.

### Behoben

- **Aufgaben:** Eine wöchentliche Aufgabe ohne festen Tag konnte am Sonntag und gleich am Dienstag wieder anstehen. Jetzt beginnt sie am gewählten Tag, mit mindestens fünf Tagen Abstand.
- **Sicherung:** Nach dem Einspielen einer Sicherung kommen alte Erinnerungen nicht noch einmal.
- **Sicherung:** Checklisten, die ihre Aufgabe abschließen, tun das auch nach dem Einspielen.
- **Handy:** Das Feld, in das du tippst, bleibt sichtbar, wenn auf kleinen Bildschirmen oder im Querformat die Tastatur aufgeht.
- **Handy:** Die Tage unter Reservieren und die Woche im Essensplan haben auf sehr schmalen Bildschirmen genug Platz.

### Technisches

- **Kinder:** Die Kinderansicht fragt nicht mehr nach einer Startseite, die sie gar nicht haben darf.
- **Paket:** Das Release-Paket lässt sich auch unter Windows bauen. Auf Systemen ohne Speichergrenzen sagt das Lesen von Fotos und PDFs klar, dass es dort nicht geht.
- **Rückweg:** Version 0.91.0 startet weiter mit den Daten dieser Version. Eine einen Tag früher erledigte Aufgabe kann dort an ihrem eigentlichen Tag noch einmal erscheinen.
- **Sprachen:** Alle neuen Texte gibt es in allen neun Sprachen.

## 0.92.0-beta.3

In Menüs und Einstellungen findest du dich leichter zurecht, vor allem am PC. Jedes Modul sagt jetzt in einem Satz, wofür es gut ist.

### Verbessert

- **Einstellungen:** Die Module stehen in Gruppen wie Küche & Einkauf, Zusammen wohnen und Gesundheit. Jedes hat ein Symbol, einen klaren Namen und einen Satz, der es erklärt.
- **Menüs:** Seitenleiste, Menü am Handy und Einrichtung folgen denselben Gruppen. Reisen, Homeoffice und Schule haben eine eigene Gruppe, ebenso Gesundheit und Zusammen wohnen.
- **Seitenleiste:** Eingeklappt zeigt sie nur Symbole in Gruppen, ohne Scrollbalken daneben. Der Name erscheint, sobald du auf ein Symbol zeigst. Einstellungen und dein Name bleiben unten immer sichtbar.
- **Seitenleiste:** Sie bleibt beim Seitenwechsel an ihrer Stelle und zeigt immer den Bereich, in dem du bist.
- **Reservieren:** So heißt jetzt der Bereich, der vorher Belegen hieß. Damit reservierst du Waschmaschine, Bad oder Parkplatz.

### Behoben

- **Startseite:** Am PC fehlte der Abstand zwischen den Hinweisen und Fortschritt & Ziele.
- **Einrichtung:** Am PC bleibt links keine leere Spalte mehr, und die Schritte sind besser zu lesen.

### Technisches

- **Sprachen:** Alle neuen Texte gibt es in allen neun Sprachen.

## 0.92.0-beta.2

Eine Packliste, die weiß, wohin es geht, und ein privates Tagebuch für Blutzucker, Blutdruck und Puls. Beides ist freiwillig und startet ausgeschaltet.

### Neu

- **Reisen & Packlisten:** Sag, wann es losgeht, wer mitkommt und was ihr vorhabt. Alltagshub schlägt vor, was jede Person mitnehmen muss, in der passenden Menge für die Nächte und mit Blick aufs Wetter.
- **Reisen & Packlisten:** Als Anfang geht auch eine Reise aus dem Kalender, eine To-do-Liste aus Home Assistant, eine frühere Reise oder eine eigene Vorlage.
- **Reisen & Packlisten:** Alles, was vor der Abfahrt und nach der Rückkehr zu tun ist, mit der Prüfung, welche Fenster, Türen, Schlösser und Lichter zu Hause noch offen oder an sind.
- **Reisen & Packlisten:** Ein Geschenk versteckst du so, dass nur du es siehst. Kinder haken ihren eigenen Koffer in der Kinderansicht ab.
- **Gesundheitswerte:** Ein Tagebuch für Blutzucker, Blutdruck und Puls. Der Plan sagt, wann du misst, isst oder Insulin nimmst, erinnert dich und hakt sich beim Messen selbst ab.
- **Gesundheitswerte:** Ist ein Wert zu niedrig oder zu hoch, siehst du sofort, was zu tun ist, wann du noch einmal misst und wann du ärztliche Hilfe oder den Notruf brauchst. Euer eigener Notfallplan steht ganz oben.
- **Gesundheitswerte:** Werte kommen auf Wunsch aus Sensoren in Home Assistant, aus dessen Verlauf oder aus einer CSV-Datei. Verlauf, Diagramme und ein Bericht für die Praxis sind dabei.
- **Gesundheitswerte:** Das Tagebuch sehen nur die Person selbst und wen sie auswählt. Es ist ein Tagebuch, kein Medizinprodukt und keine Überwachung. Lass die Alarme deines Messgeräts eingeschaltet.
- **Startseite und Wanddisplay:** Widgets für beides und eine Karte für die nächste Reise auf dem Wanddisplay.
- **Home Assistant:** Reisekalender und Packliste der nächsten Reise als Entitäten, dazu die Aktionen `add_packing_item` und `log_reading`.

### Behoben

- **Zyklus:** Du kannst den letzten Tag deiner Periode eintragen, für heute, gestern oder einen anderen Tag, und ihn später ändern.

### Technisches

- **Sprachen:** Alle neuen Texte gibt es in allen neun Sprachen.
- **Tests:** Neue Tests für Reisen, Gesundheitswerte und das Lesen von CSV-Dateien sowie für die neuen Seiten in allen neun Sprachen.
- **Rückweg:** Version 0.91.0 startet mit den Daten dieser Version weiterhin. Die neuen Bereiche fehlen dort einfach.

## 0.92.0-beta.1

Alltagshub passt jetzt auch zu WGs und Paaren, nicht nur zu Familien. Teilt eure Ausgaben, belegt die Waschmaschine, stimmt ab und haltet Hausregeln an einem Ort fest. Alles ist freiwillig.

### Neu

- **Einrichtung:** Wählt, wie ihr wohnt: Familie, Paar oder WG. Passende Bereiche werden vorgeschlagen, und in einer WG kommen keine Familienwörter vor. Später änderst du das unter Einstellungen, Module.
- **Kasse:** In einer Zeile steht, wer wem wie viel schuldet. Ausgaben trägst du mit wenigen Tippern ein und teilst sie, wie ihr mögt. Miete oder Strom tragen sich von allein ein. So wenige Zahlungen wie möglich gleichen alles aus.
- **Kassenbon:** Ein Schalter bringt den Einkauf in die Kasse. Einzelne Artikel markierst du als nur für eine Person.
- **Vorräte und Einkaufsliste:** Sag dazu, wem etwas gehört. Eigene Lebensmittel zählen bei Rezepten und Warnungen nicht mit, und was nur für dich ist, zahlst du allein.
- **Belegen:** Waschmaschine, Bad, Parkplatz oder Wohnzimmer. Du siehst, was frei ist, belegst mit einem Tipp sofort oder wählst eine Zeit, auf Wunsch jede Woche. Alles, was ihr anlegt, bekommt einen eigenen Kalender in Home Assistant.
- **Abstimmen:** Stellt eine Frage, und alle stimmen ab, am Handy oder am Wanddisplay. Auf Wunsch mit Ende, mehreren Antworten oder geheim.
- **Pinnwand:** Hausregeln, Kontakte, WLAN mit QR-Code und Zählerstände mit eurem Verbrauch pro Tag.
- **Einzug & Auszug:** Aufgaben, Kasse, eigene Vorräte, Kaution und Zugang in einem Ablauf.
- **Wanddisplay:** Neue Karten für Belegen, Abstimmungen und die Pinnwand.
- **Startseite:** Widgets für Kasse, Belegen, Abstimmungen und die Pinnwand.

### Verbessert

- **Wer darf was:** App und Anleitung sagen offen, was Admins von Home Assistant sehen und ändern.

### Technisches

- **Sprachen:** Alle neuen Texte gibt es in allen neun Sprachen.
- **Tests:** Neue Tests für die Regeln von Kasse, Belegen, Abstimmungen, Pinnwand und Umzug sowie für alle neuen Seiten auf Deutsch und Englisch.
- **Zurückgehen:** Version 0.91.0 startet weiterhin mit den Daten dieser Version. Die neuen Bereiche fehlen dort einfach.

## 0.91.0

Alltagshub bekommt ein neues, ruhigeres Design, eine Seite für Schule und Uni, Homeoffice-Tage, die beim Verteilen der Aufgaben zählen, und ein Wanddisplay, das in wenigen Schritten steht. Es öffnet schneller und hält euren Kalender, Tandoor und Grocy aktuell.

### Neu

- **Neues Design:** Weniger Rahmen, größere Überschriften und dieselbe Ordnung auf jeder Seite, in allen Farben, hell und dunkel. Auf der Startseite begrüßt dich ein Haus, und mit jeder erledigten Aufgabe geht ein weiteres Licht an.
- **Schule & Uni:** Stundenplan mit wechselnden Wochen, Ausfällen und dem, was mitkommt, dazu Hausaufgaben, Klassenarbeiten und Klausuren mit Lernplan, Noten, Elternabende und freie Tage. Auch als Widget, auf dem Wanddisplay, im Kalender und auf eurem Dashboard in Home Assistant (#234).
- **Kalender:** Termine kannst du direkt hier anlegen, ändern und löschen. Änderungen gehen zurück an Apple Kalender (iCloud), andere CalDAV-Kalender und lokale Kalender.
- **Kalender:** Ein Termin über mehrere Tage ist ein durchgehender Balken. Zieh am Ende, um ihn zu verlängern.
- **Homeoffice & Urlaub:** Trag feste Tage ein oder stell sie jede Woche neu ein. Du wählst, welche Aufgaben zuerst an die Person im Homeoffice gehen. Frei zu Hause und verreist sind jetzt zwei verschiedene Dinge.
- **Krank melden:** Zweimal tippen, und deine Aufgaben gehen an die anderen.
- **Aufgaben tauschen:** Frag jemanden, ob ihr tauscht oder ob die Person übernimmt. Der Plan ändert sich erst nach der Zusage.
- **Kurz Zeit?** Tippe auf 15, 30 oder 60 Minuten und sieh, welche Aufgaben passen.
- **Volle Woche:** Du erfährst früh, wenn diese oder die nächste Woche zu voll wird. Jede offene Aufgabe verrät dir, warum sie bei dir gelandet ist.
- **Rückgängig:** Geht bei Einkaufsliste, Vorräten, Mahlzeiten und Erinnerungen und wenn du eine Aufgabe aussetzt, verschiebst oder abgibst.
- **Abzeichen:** 18 Abzeichen mit eigenen Bildern für dich und deine Kinder.
- **Einkaufsliste:** Sieh, was der Einkauf ungefähr kostet und wo es günstiger ist, mit den Preisen von deinen eigenen Bons.
- **Vorräte:** Alltagshub errechnet aus deinen eigenen Einträgen, wie lange etwas reicht, und schlägt vor, wie viel du kaufst.
- **Essensplan:** Plane auf Wunsch auch das Frühstück. Ein Kochplan sorgt dafür, dass alle Gerichte gleichzeitig fertig sind.
- **Rezepte:** Jede Person vergibt ihre eigenen Sterne.
- **Tandoor und Grocy:** Einmal verbinden. Neue Rezepte kommen von selbst dazu, und euer Bestand bleibt an beiden Orten aktuell.
- **Fahrzeuge:** Finanziert, geleast oder bezahlt: Laufzeit, Rate und Kilometer an einem Ort, mit Hochrechnung und einer Liste für die Rückgabe.
- **Haustiere:** Eure Tierarztpraxis mit Telefon, Adresse, Sprechzeiten und Notfallnummer, auch auf der Karte für die Betreuung.
- **Diktieren:** Sprich statt zu tippen, für Einkaufsliste, Aufgaben, Mahlzeiten und Termine. Das nutzt die Spracherkennung aus Home Assistant und braucht eine sichere Adresse (https).
- **Wanddisplay:** Wähle, wofür es da ist, und es steht. Das Tablet öffnet es mit einem QR-Code.
- **Wanddisplay:** Neue Karten für Stundenplan, Müllabfuhr, Notiz, Countdown und Geräte. Morgens und abends andere Karten, ein dunkler Bildschirm, wenn niemand da ist, und Schutz vor dem Einbrennen.

### Verbessert

- **Start:** Beim ersten Start werden viel weniger und kleinere Dateien geladen, und sofort erscheint ein erstes Bild. Klappt etwas nicht, siehst du warum und kannst es erneut versuchen.
- **Aufgaben:** Ein Haken ist sofort zu sehen, auch ohne Verbindung. Er wird später mit der Uhrzeit gesendet, zu der du getippt hast.
- **Aufgaben:** Wiederholen geht mit einem Tipp: einmalig, täglich, wöchentlich, monatlich, jährlich oder nach dem Erledigen. Ein Satz nennt dir die nächsten Termine.
- **Aufgaben und Kalender:** In überfälligen Zeilen hat der Name die ganze Breite. Die Knöpfe stehen geordnet daneben oder darunter, auf jeder Bildschirmgröße.
- **Weniger Nachfragen:** Löschst du etwas aus Einkaufsliste, Vorräten oder Essensplan, wird nicht mehr nachgefragt. Dafür kannst du es zurückholen.
- **Vorräte, Inventar und Hauswartung:** Ruhige Zeilen mit Suche und Filtern. Seltene Aktionen warten hinter ⋯.
- **Integrationen:** Jede Verbindung hat ihre eigene Zeile mit ihrem Zustand, nach Themen sortiert.
- **Startseite anpassen:** Alle Werkzeuge in einer Reihe, Vorlagen mit klarer Vorschau.
- **Wetter:** Klappt auch mit Diensten, die nur stündliche Werte oder Werte für Tag und Nacht liefern.
- **Dieses Gerät:** Vergisst der Browser deine Einstellungen für dieses Gerät, kommen sie aus deinem Konto in Home Assistant zurück.
- **Kleine Handys:** Knöpfe und Filter brechen nicht mehr mitten im Wort um und teilen sich die Breite gleichmäßig.

### Behoben

- **Alle Seiten:** Nach dem Antippen erscheint kein dicker Rahmen mehr um einen Knopf. Wer mit der Tastatur bedient, sieht ihn weiterhin.
- **Alle Seiten:** Eine Seite bleibt stehen, während du tippst und wenn sie sich aktualisiert. Ein Tipp geht in diesem Moment nicht mehr verloren.
- **Fahrzeuge und Einkaufsliste:** Ein Bon über 100 verliert seine erste Ziffer nicht mehr.
- **Vorräte:** „Nachkaufbedarf prüfen“ zählt Abgelaufenes nicht mehr als Bestand.
- **Start:** Sehr alte Einträge ohne Namen verhindern das Öffnen nicht mehr.
- **Kopfzeile und Leiste unten:** Sie rutschen nicht mehr unter die Uhr des Handys und verdecken keine Knöpfe.
- **Tandoor und Grocy:** Eine Verbindung bleibt bestehen, wenn Home Assistant Alltagshub mitten im Abgleich neu lädt.

### Technisches

- **Rückweg:** 0.90.5 kann eure Daten weiterhin lesen. Speicherst du dort die allgemeinen Einstellungen, gehen freie Tage zu Hause, Krankmeldungen und die Auswahl fürs Frühstück verloren.
- **Bisheriges Design:** Es bleibt für den Notfall im Code und wird weiter getestet.
- **Website:** Aus dem Repository lässt sich eine Website mit einer Demo zum Durchklicken bauen.
- Neue Tests prüfen Seiten auf Handy, Tablet und Computer, Einträge aus frühen Versionen, den Start sowie Tandoor, Grocy und CalDAV mit laufendem Home Assistant.
- Alle neuen Texte gibt es in neun Sprachen.
- Die einzelnen Schritte von 0.91.0-beta.1 bis beta.15 stehen darunter.

## 0.91.0-beta.15

Die fünfzehnte Vorabversion räumt das Anpassen der Startseite auf dem Handy auf und bessert nach der Beschleunigung in beta.14 Kleinigkeiten nach.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant eine Sicherung an. Du kannst auf 0.90.5 zurück. Speicherst du dort aber die allgemeinen Einstellungen, gehen freie Tage zu Hause, Krankmeldungen und die Frühstückswahl verloren.

### Verbessert

- **Startseite anpassen:** Auf dem Handy stehen alle vier Werkzeuge in einer Reihe, und die Leiste reicht von Rand zu Rand. Beim Scrollen bleibt sie unter dem Kopf stehen. Vorlagen zeigen sich zu zweit nebeneinander mit klarer Vorschau. Auf größeren Bildschirmen siehst du sofort, welche Größe ein Widget hat.
- **Aufgaben:** Offen, erledigt und Aufwand stehen in einer ruhigen Karte unter dem Titel. Ein Balken zeigt, wie weit du bist.
- **Kalender:** Der Knopf oben heißt jetzt auch auf dem Handy **+ Termin** und ist nicht mehr nur ein Pluszeichen.

### Behoben

- **Startseite:** Der Abstand über „Fortschritt & Ziele“ ist jetzt so groß wie alle anderen.
- **Aufgaben:** „Rückgängig“ ist wieder sofort zu sehen. In beta.14 folgte die Seite einen Moment später.
- **Antippen:** Ein Tipp geht nicht mehr verloren, wenn sich die Seite genau in diesem Moment neu aufbaut, zum Beispiel direkt nach dem Öffnen.

### Technisches

- **Website:** Die Website bekommt eine Datenschutzseite und ein Impressum. Name und Anschrift kommen aus den Einstellungen des Repositorys und stehen nicht im Code.

## 0.91.0-beta.14

Die vierzehnte Vorabversion öffnet schneller und reagiert schneller, wenn du Aufgaben abhakst.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant eine Sicherung an. Du kannst auf 0.90.5 zurück. Speicherst du dort aber die allgemeinen Einstellungen, gehen freie Tage zu Hause, Krankmeldungen und die Frühstückswahl verloren.

### Verbessert

- **Start:** Die Startseite ist früher vollständig. Kalender, Ferien, Medikamente und Nachrichten erscheinen jetzt gemeinsam statt nacheinander.
- **Aufgaben:** Das Häkchen erscheint sofort. Der Rest der Seite folgt einen Moment später, das hilft auf älteren Handys und Tablets.

### Technisches

- **Website:** Die Demo läuft auch in einem Ordner mit beliebigem Namen.

## 0.91.0-beta.13

Mit der dreizehnten Vorabversion legst du Termine direkt in Alltagshub an, und sie gehen zurück an euren Kalender, zum Beispiel an Apple. Außerdem bleiben Tandoor und Grocy dauerhaft verbunden.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant eine Sicherung an. Du kannst auf 0.90.5 zurück. Speicherst du dort aber die allgemeinen Einstellungen, gehen freie Tage zu Hause, Krankmeldungen und die Frühstückswahl verloren.

### Neu

- **Kalender:** „+ Termin“ steht oben in jeder Ansicht und im Schnellmenü. Ein Titel reicht.
- **Kalender:** Tippe auf einen Termin, um ihn zu öffnen. Ändern und Löschen geht jetzt auch zurück an Apple Kalender (iCloud) und andere CalDAV-Kalender. Serien und Termine mit eingeladenen Personen siehst du hier, geändert werden sie in der Kalender-App.
- **Kalender:** Alltagshub erklärt Schritt für Schritt, wie du Apple, Google oder einen lokalen Kalender verbindest.
- **Tandoor:** Einmal verbinden, danach kommen neue und geänderte Rezepte von selbst.
- **Grocy:** Einmal verbinden, danach bleibt euer Bestand aktuell. Auf Wunsch wird in Grocy auch gebucht, was ihr hier verbraucht oder nachkauft.

### Verbessert

- **Tandoor und Grocy:** Beide gehen im Heimnetz auch ohne https. Du siehst vorher, was dazukommt.
- **Fahrzeuge:** Vor dem Speichern fragt Alltagshub nach, wenn der Literpreis stark von euren letzten Tankungen abweicht.

### Behoben

- **Fahrzeuge:** Ein Tankbeleg über 100 Euro verliert seine erste Ziffer nicht mehr. Aus 100,42 wird nicht mehr 00,42. Der Betrag wird mit Menge und Literpreis geprüft.
- **Einkaufsliste:** Dieselbe Korrektur gilt für Kassenbons aus dem Supermarkt.

### Technisches

- **Website:** Die Website bekommt eine Demo zum Durchklicken: die echte App mit einer erfundenen Familie, nur im Browser der Besucher. Ein neuer Test achtet darauf, dass sie weiter funktioniert.
- Neue Tests mit laufendem Home Assistant decken Tandoor, Grocy und CalDAV ab. Beide Verbindungen liefen außerdem mit echten Servern von Tandoor und Grocy und einem echten CalDAV-Server.

## 0.91.0-beta.12

Die zwölfte Vorabversion öffnet schneller, räumt Vorräte und Inventar auf und gibt Schule und Uni einen eigenen Platz.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant eine Sicherung an. Du kannst auf 0.90.5 zurück. Speicherst du dort aber die allgemeinen Einstellungen, gehen freie Tage zu Hause, Krankmeldungen und die Frühstückswahl verloren.

### Neu

- **Schule & Uni:** Stundenplan, Hausaufgaben, Klassenarbeiten, Lernplan, Noten und Elternabende stehen jetzt auf einer Seite mit einem Schalter.
- **Schule & Uni:** Nimm mit, was du im Familienbereich eingetragen hast. Mit dem Unterricht kommen auch anstehende Klassenarbeiten, Hausaufgaben, Elternabende und Schultermine. Noten und Notizen bleiben privat.
- **Vorräte:** „+ Vorrat“ steht oben wie auf jeder anderen Seite. Ein Tipp zeigt, was knapp ist, bald ausgeht, abläuft oder gefroren ist.

### Verbessert

- **Start:** Alltagshub lädt viel weniger und kleinere Dateien. Der erste Start am Handy ist mit mobilen Daten rund ein Viertel schneller, und ein erstes Bild erscheint sofort.
- **Start:** Klappt das Laden nicht, siehst du warum und kannst es noch einmal versuchen.
- **Vorräte:** Jeder Artikel ist eine Zeile mit Name, Ort, Haltbarkeit und Menge. Seltenes wartet hinter ⋯.
- **Inventar:** Die Liste ist ruhiger, mit Suche und Kategorien darüber und „+ Gegenstand“ immer oben.
- **Hauswartung:** Die Einträge stehen dicht beieinander, die Fälligkeit zuerst. Große Lücken am Handy sind weg.
- **Projekte:** Erledigte Schritte sind durchgestrichen, und ein kleiner Stift ersetzt den breiten Knopf „Bearbeiten“ in jeder Zeile.
- **Kalender:** Eine Aufgabe wieder freigeben wartet jetzt hinter ⋯, statt neben jeder Aufgabe zu stehen.
- **Startseite:** Sind die Termine von heute vorbei, steht das auch so da, statt „Heute keine Termine“.
- **Einstellungen:** Das Frühstück steht nicht mehr bei den Modulen. Du findest es im Essensplan unter ⋯.
- **Familie:** Ein Kinderprofil hat keine eigenen Knöpfe für die Schule mehr, sondern führt zu Schule & Uni. Was du schon eingetragen hast, bleibt dort.

### Behoben

- **Vorräte:** „Nachkaufbedarf prüfen“ zählt abgelaufene Lebensmittel nicht mehr als Vorrat. Abgelaufene Milch steht jetzt auch dort.

### Technisches

- Das Paket enthält die Oberfläche als wenige gepackte Dateien. Die lesbaren Dateien bleiben als Rückfall dabei.
- README und Anleitungen beschreiben die neue Optik, mit frischen Bildern und klaren Überschriften.
- Aus dem Repository lässt sich eine Produkt-Website auf Deutsch und Englisch bauen (`tools/build-site.mjs`).
- Alle neuen Texte gibt es in neun Sprachen.

## 0.91.0-beta.11

Die elfte Vorabversion bringt das neue Design für alle. Wiederholungen und Integrationen sind viel leichter zu verstehen, und das Frühstück bekommt einen eigenen Platz im Essensplan.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant eine Sicherung an. Du kannst zu 0.90.5 zurück. Speicherst du dort aber die allgemeinen Einstellungen, gehen Urlaub zu Hause, Krankheitstage und die Wahl fürs Frühstück verloren.

### Neu

- **Essensplan:** Unter ⋯ kannst du das Frühstück jetzt fest einplanen. Es ist aus, bis du es möchtest.

### Verbessert

- **Design:** Alle sehen jetzt das neue Design, umschalten musst du nichts. Eure Farben und Daten bleiben, wie sie sind.
- **Aufgaben:** Wiederholen geht jetzt mit einem Tipp: einmalig, täglich, wöchentlich, monatlich, jährlich oder nach Erledigung. Ein Satz nennt dir die nächsten Termine.
- **Aufgaben:** Seltene Regeln liegen unter „Weitere Planungsregeln“. Eure vorhandenen Aufgaben behalten ihren Rhythmus.
- **Integrationen:** Jede Verbindung hat eine eigene Zeile mit ihrem Zustand, sortiert nach Home Assistant, künstlicher Intelligenz, Fahrzeugen, Rezepten und Vorräten.
- **Alle Seiten:** Der farbige Plus-Knopf und die Abstände unter dem Titel sind überall gleich.
- **Kalender:** Raum und Person kleben unter einem Eintrag nicht mehr aneinander.
- **Einkaufsliste:** Die Zeilen haben auf dem Handy mehr Luft.

### Behoben

- **Aufgaben:** Der Knopf zum Verwerfen eines Entwurfs ist wieder lesbar.
- **Aufgaben:** „Weitere Details“ öffnet sich ganz oben. Der Weg zurück steckt nicht mehr hinter dem Kopf.
- **Einkaufsmodus:** Die Leiste rutscht nicht mehr über den Kopf und die Uhr des Handys.
- **Rezepte:** Die Sterne zum Bewerten stehen nicht mehr in grauen Kästen.
- **Nachrichten:** Die Leiste unten verdeckt nicht mehr den Rand des Textfelds.
- **Essensplan:** Vorlesehilfen melden „KI einrichten“ nicht mehr als gesperrt.

### Technisches

- Das bisherige Design bleibt für den Notfall im Code und wird weiter getestet.
- Die Browser-Tests prüfen jetzt zuerst das neue Design.
- Alle neuen Texte gibt es in neun Sprachen.

## 0.91.0-beta.10

Die zehnte Vorabversion repariert den Start. In 0.91.0-beta.9 blieb Alltagshub zu, wenn ihr die Vorräte schon lange nutzt.

### Handlungsbedarf

- **Wenn bei dir „Unknown error“ steht:** Installiere diese Version und starte Home Assistant neu. Es ist nichts verloren, eure Daten wurden nur nicht angezeigt.
- **Vor dem Testen:** Lege in Home Assistant eine Sicherung an. Du kannst zu 0.90.5 zurück. Speicherst du dort aber die allgemeinen Einstellungen, gehen Urlaub zu Hause und Krankheitstage verloren, wie bei den letzten Vorabversionen.

### Verbessert

- **Start:** Lässt sich Alltagshub nicht öffnen, steht das in klaren Worten da, mit einem Knopf. Die Seite versucht es auch von allein wieder.
- **Start:** Klappt ein einzelner Teil nicht, zum Beispiel ein Preis oder ein Vorschlag, öffnet sich alles andere trotzdem.
- **Erinnerungen:** Klappt eine Art von Erinnerung nicht, kommen alle anderen trotzdem an.
- **Fahrzeuge:** Vier und mehr Fahrzeuge bleiben auf dem Handy in einer Reihe, die du wischen kannst.

### Behoben

- **Start:** Alte Einträge im Vorrat ohne Namen halten nicht mehr die ganze App geschlossen.
- **Alte Einträge:** Bons, Fahrzeuge und Aufgaben aus frühen Versionen führen nicht mehr zu Fehlern, wenn eine Angabe fehlt.
- **Menü:** Der Schalter für das neue Design zeigt kein riesiges Symbol mehr, solange nichts geladen ist.
- **Homeoffice:** Die Zeile einer Person bricht auf breiten Bildschirmen nicht mehr auseinander.

### Technisches

- Neue Tests öffnen die App mit Einträgen aus früheren Versionen, damit so etwas nicht noch einmal unbemerkt passiert.
- In einem Testlauf fehlte jedes Feld der gespeicherten Daten einmal, verglichen mit 0.90.5.
- Alle neuen Texte gibt es in neun Sprachen.

## 0.91.0-beta.9

Die neunte Vorabversion hilft beim Aufteilen: Aufgaben tauschen, volle Wochen früh sehen, Läden vergleichen und alle Gerichte gleichzeitig fertig haben.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant eine Sicherung an. Du kannst zu 0.90.5 zurück. Speicherst du dort aber die allgemeinen Einstellungen, gehen Urlaub zu Hause und Krankheitstage verloren, wie bei den letzten Vorabversionen.

### Neu

- **Aufgaben tauschen:** Frag, ob jemand eine Aufgabe mit dir tauscht oder sie übernimmt. Erst mit der Zusage ändert sich der Plan.
- **Volle Woche:** Alltagshub sagt früh, wenn diese oder die nächste Woche zu voll wird, sonntags auch in deiner Tagesnachricht.
- **Einkaufsliste:** Sieh, was der Einkauf ungefähr kostet und was schon im Wagen liegt, mit Preisen aus euren eigenen Bons.
- **Wo ist es günstiger?** Vergleicht eure Läden und sagt, ob einer reicht oder ob sich zwei lohnen.
- **Alles gleichzeitig fertig:** Sag, wann ihr essen wollt. Alltagshub rechnet aus, womit du wann anfängst, und meldet sich rechtzeitig.
- **Rezepte:** Jede Person gibt ihre eigenen Sterne. In der Bibliothek steht der Schnitt.
- **Wanddisplay:** Geht an, sobald jemand davor steht, und wird auf Wunsch schwarz, wenn sich nichts bewegt.
- **Wanddisplay:** Zeigt auf Wunsch nur Aufgaben von allen, die da sind, und einzelne Karten nur, wenn bestimmte Personen zu Hause sind.
- **Wanddisplay:** Schützt den Bildschirm vor Einbrennen.

### Verbessert

- **Aufgaben:** Ein Haken ist sofort da, auch ohne Verbindung. Er wird später mit der Zeit nachgeschickt, zu der du getippt hast.

### Technisches

- Neue Tests für Tauschen, volle Wochen, Preise, Kochplan, Bewertungen, Haken ohne Verbindung und das Wanddisplay.
- Alle neuen Texte gibt es in neun Sprachen.

## 0.91.0-beta.8

Die achte Vorabversion hilft, wenn jemand krank ist, wenn du nur ein paar Minuten hast und wenn du dich vertippt hast.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant eine Sicherung an. Du kannst zu 0.90.5 zurück. Speicherst du dort aber die allgemeinen Einstellungen, gehen Urlaub zu Hause und Krankheitstage verloren, wie bei den letzten Vorabversionen.

### Neu

- **Krank melden:** Zwei Tipper, und deine Aufgaben gehen an die anderen. Was fest zu dir gehört, steht bei ihnen unter Hilfe gesucht. Serien laufen danach weiter.
- **Kurz Zeit?** Tippe unter Aufgaben auf 15, 30 oder 60 Minuten und sieh, was da hineinpasst.
- **Warum ich?** Jede offene Aufgabe sagt dir, warum sie bei dir gelandet ist, mit den Minuten dahinter.
- **Echte Dauer:** Dauert eine Aufgabe meistens länger oder kürzer als eingetragen, bekommen Administratoren einen Vorschlag. Von selbst ändert sich nichts.
- **Vorräte:** Alltagshub rechnet aus euren eigenen Einträgen aus, wie lange etwas reicht, zeigt, was bald ausgeht, und schlägt vor, wie viel ihr nachkauft.
- **Rückgängig:** Geht jetzt bei Einkaufsliste, Vorräten, Essen und Erinnerungen und wenn du eine Aufgabe auslässt, verschiebst oder umverteilst.

### Verbessert

- **Weniger Rückfragen:** Löschst du etwas aus Einkaufsliste, Vorräten oder Essensplan, fragt Alltagshub nicht mehr vorher. Dafür kannst du es zurückholen.
- **Tempo:** Der Browser braucht deutlich weniger Zeit, um das Aussehen einer Seite zu berechnen, vor allem auf älteren Handys.
- **Meldungen:** Ein Hinweis am unteren Rand verschwindet, wenn du die Seite wechselst, und verdeckt dort nichts mehr.

### Behoben

- **Antippen:** Hat die App gerade im Hintergrund aktualisiert, ging ein Tipper verloren. Jetzt zählt er.
- **Kassenbons und Rezeptfotos:** In Safari konnte das Lesen eines Fotos hängen bleiben. Alltagshub merkt das und fängt von selbst neu an.
- **Homeoffice:** Tage, an denen jemand verreist oder krank ist, sind in der Woche in beiden Designs gekennzeichnet.

### Technisches

- Neue Tests messen, wie schnell die App öffnet und dass sich dabei nichts verschiebt.
- Neue Tests für Rückgängig, Krankheitstage, Dauer und Vorratsprognose.
- Alle neuen Texte gibt es in neun Sprachen.

## 0.91.0-beta.7

Die siebte Vorabversion weiß, ob euer Auto bezahlt, finanziert oder geleast ist, und sagt früh, ob die Kilometer reichen.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant eine Sicherung an. Du kannst zu 0.90.5 zurück, eure Verträge bleiben. Speicherst du dort aber die allgemeinen Einstellungen, geht Urlaub zu Hause verloren, wie bei den letzten Vorabversionen.

### Neu

- **Fahrzeuge, Leasing:** Trage Leasingbeginn, Laufzeit und vereinbarte Kilometer ein. Du siehst, wie viel verbraucht ist, wie viel pro Monat übrig bleibt und wo ihr am Ende landet, mit geschätzter Nachzahlung.
- **Fahrzeuge, Finanzierung:** Monatsrate, offener Betrag, Schlussrate und Vertragsende an einer Stelle.
- **Rückgabe eines Leasingautos:** Eine rechtzeitige Erinnerung und eine Liste zum Abhaken, vom Termin bis zum zweiten Radsatz.
- **Kilometerstand:** Trage ihn auch ohne Tankung ein. Passt die Zahl nicht zu den anderen Einträgen, erfährst du es sofort.

### Verbessert

- **Datenschutz:** Was das Auto kostet, sehen nur Admins, außer sie geben die Beträge für alle Erwachsenen frei.
- **Startseite:** Das Widget Fahrzeuge sagt dir, wenn ihr voraussichtlich zu viel fahrt.

### Technisches

- Neue Tests für Hochrechnung, Vertrag, Rechte und Sicherung.
- Ein Browsertest scheitert in Safari nicht mehr an einem unsichtbaren Zeilenumbruch.
- Alle neuen Texte gibt es in neun Sprachen.

## 0.91.0-beta.6

Die sechste Vorabversion bringt Abzeichen mit eigenen Bildern und einen Stundenplan, der Elternabende, Schließtage und Vertretungen kennt.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant ein Backup an. Du kannst zurück zu 0.90.5, und deine Stundenpläne bleiben, wie sie sind. Speicherst du dort aber die allgemeinen Einstellungen, geht wie bei der letzten Vorabversion der Urlaub zu Hause verloren.

### Neu

- **Abzeichen:** Jedes Abzeichen hat jetzt ein eigenes Bild. Die Form zeigt, worum es geht, die Farbe, wie selten es ist. Du siehst die neuesten und die, bei denen nicht mehr viel fehlt. Kinder sehen ihre in ihrer Ansicht.
- **Stundenplan:** Trage Elternabend, Ausflug und Projekt mit Uhrzeit, Raum, Notiz und Erinnerung ein, auch über mehrere Tage. Der Unterricht an dem Tag bleibt stehen.
- **Freie Tage für mehrere Kinder:** Trage einen Schließtag einmal ein und tippe alle an, für die er gilt. Es kommt eine Nachricht für alle zusammen.
- **Kalender:** Freie Tage, Arbeiten und Schultermine aus dem Stundenplan stehen im Familienkalender. Das kannst du für jeden Plan abschalten.
- **Dashboard-Karte:** Zeig den Stundenplan auf deinem eigenen Dashboard in Home Assistant, für einen Tag oder die Woche, für eine Person oder für alle.

### Verbessert

- **Vertretung:** Eine geänderte Stunde sagt, wer wen vertritt, im Plan, in der Nachricht und am Wanddisplay.
- **Lehrkräfte:** Neue Pläne zeigen die Lehrkräfte sofort. Ein bestehender Plan behält seine Einstellung, du findest sie unter Angaben, Sichtbarkeit und Erinnerungen.
- **Mehrere freie Tage:** Sie sind ein Eintrag in dem Kalender, den Home Assistant aus dem Stundenplan bekommt.

### Technisches

- Neue Tests für Abzeichen, Schultermine, freie Tage für mehrere Kinder, den Familienkalender und die neue Karte.
- Alle neuen Texte gibt es in neun Sprachen.

## 0.91.0-beta.5

Die fünfte Vorabversion ist auf dem Handy schneller, schreibt mit, was du ins Mikrofon sprichst, und weiß, ob ihr zu Hause frei habt oder verreist seid.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant ein Backup an. Du kannst zu 0.90.5 zurück. Speicherst du dort aber die Einstellungen, gehen freie Tage zu Hause verloren und müssen neu eingetragen werden. Reisen und die Angaben zur Tierarztpraxis bleiben.

### Neu

- **Diktieren:** Sprechen statt tippen bei Einkaufsliste, Aufgaben, Mahlzeiten und Terminen, am Handy und am Wanddisplay. Du siehst den Text, bevor etwas gespeichert wird. Genutzt wird die Spracherkennung, die in Home Assistant eingerichtet ist. Dafür braucht es eine sichere Adresse (https).
- **Urlaub:** Du trägst ihn auf der Seite Homeoffice & Urlaub ein. Frei und zu Hause heißt: kein Homeoffice, aber Aufgaben und Essen wie sonst. Verreist heißt: auch keine Aufgaben.
- **Haustiere:** Trage eure Tierarztpraxis mit Telefon, Adresse, Öffnungszeiten und Notdienst ein. Sie steht auch auf der Karte für die Betreuung.
- **Kalender:** Ein Termin über mehrere Tage ist ein durchgehender Balken. Zieh an seinem Ende, um ihn zu verlängern.
- **Stundenplan:** Das Plus bei Noten nimmt eine Note direkt an, ohne dass du vorher eine Arbeit einträgst.
- **Wanddisplay:** Du siehst eine Vorlage mit euren eigenen Daten, bevor du das Display anlegst.

### Verbessert

- **Einkaufsliste am Handy:** Die Werkzeuge stehen in einer Zeile, deine Artikel kommen früher. Der Anfang jeder Zeile hakt den Artikel ab, und alle Knöpfe sind groß genug für den Daumen.
- **Lange Einkaufslisten:** Auch mit 500 Artikeln gehen Abhaken und Scrollen flott, und die Seite bleibt an ihrer Stelle.
- **Essensplan am Handy:** Rezept und Personen teilen sich eine Zeile, so passen mehr Tage auf den Bildschirm.
- **Schneller Start:** Stundenplan, Haustiere, Urlaub und der große Artikelkatalog laden erst nach der Startseite. Auch der Wechsel zwischen Seiten braucht weniger Rechenarbeit.
- **Stundenplan:** Beim Wechsel der Person bleiben Tag und Bereich stehen. Heute bleibt beim Scrollen erreichbar.
- **Knöpfe:** Auf mehr Seiten führt genau ein Knopf. Das Plus sagt, was es hinzufügt, wenn Platz ist.
- **Breite Bereiche:** Ein weicher Rand zeigt, dass es seitlich weitergeht.
- **Wetter:** Geht auch mit Diensten, die nur Stundenwerte oder Werte für Tag und Nacht liefern.
- **Dieses Gerät:** Vergisst der Browser deine Einstellungen für dieses Gerät, kommen sie aus deinem Konto in Home Assistant zurück.

### Behoben

- **Aufgaben:** Die Seite springt beim Eintippen nicht mehr nach oben.
- **Alle Seiten:** Auf iPhone und iPad bleibt eine Seite stehen, wenn sie sich aktualisiert. Safari ging bisher zurück nach oben.
- **Untere Leiste:** Auf kleinen Handys verdeckt sie keine Knöpfe am Seitenende mehr.
- **Tastatur:** Der Fokus bleibt nach einer Änderung auf demselben Element.
- **Wanddisplay:** Beim QR-Code steht, ob er gerade lädt oder nicht geladen werden kann. Die Adresse bleibt nutzbar.
- **Startseite im neuen Design:** Die Lichterkette verdeckt den Titel nicht mehr, und es gibt nur noch ein Menü mit drei Punkten.
- **Kleine Handys:** Titel und Filter werden nicht mehr abgeschnitten oder mitten im Wort getrennt.
- **Mitglieder in den Einstellungen:** Die Datumsfelder stehen auf einer Linie.

### Technisches

- Neue Tests für verdeckte Knöpfe, die Größe von Tippflächen, eine Liste mit 500 Artikeln, Seitenwechsel mit nur einem Layout und Seiten, die später laden.
- Der Rückweg zu 0.90.5 wurde mit einer Kopie der Testdaten geprüft.
- Der erste Bildschirm lädt 98 statt 101 Dateien und etwa ein Zehntel weniger Daten.

## 0.91.0-beta.4

Die vierte Vorabversion bringt einen Stundenplan für Schule und Studium, Homeoffice-Tage, die beim Verteilen der Aufgaben mitzählen, und ein Wanddisplay, das du in wenigen Schritten einrichtest.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant ein Backup an. Du kannst zu 0.90.5 zurück, eure Stundenpläne bleiben dabei erhalten. Speicherst du in 0.90.5 aber die Einstellungen, gehen wochenweise Homeoffice-Tage und die Auswahl der Aufgaben fürs Homeoffice verloren.

### Neu

- **Stundenplan:** Eigene Seite für Schule, Ausbildung und Studium. Wechselnde Wochen, Ausfall und Vertretung, freie Tage und was mitkommt. Eine Tabelle oder Kalenderdatei lässt sich übernehmen (#234).
- **Klassenarbeiten und Klausuren:** Eintragen, was ansteht. Der Lernplan verteilt den Stoff auf die Tage davor, und Noten ergeben einen Schnitt je Fach, im Studium nach ECTS.
- **Stundenplan überall dabei:** Widget für die Startseite, eigene Ansicht für Kinder, Karte am Wanddisplay, Kalender in Home Assistant und Erinnerungen aufs Handy. Du legst fest, wer was sieht.
- **Homeoffice:** Jede Person hat feste Tage oder stellt sie jede Woche neu ein. Einzelne Tage änderst du mit einem Tipp. Du wählst, welche Aufgaben zuerst an die Person gehen, die zu Hause arbeitet.
- **Wanddisplay einrichten:** Wähle, wofür das Display ist, und es ist fertig. Danach gibt es fünf klare Bereiche mit einem Bild deines Displays, und das Tablet öffnet es per QR-Code.
- **Neue Karten am Wanddisplay:** Stundenplan, Müllabfuhr, Notiz, Countdown und Geräte, die du auf Wunsch mit einem Tipp schaltest.
- **Morgens und abends:** Das Wanddisplay zeigt zu bestimmten Zeiten andere Karten.

### Verbessert

- **Wanddisplay:** Ruhige Flächen, erledigte Aufgaben in einer Zeile, und volle Karten sagen, wie viel noch kommt.
- **Bilderrahmen:** Den Fotoordner wählst du aus, statt eine Adresse einzutippen. Du bestimmst, wie lange ein Foto bleibt, und kannst gleich mit Fotos starten.
- **Nachts dunkler:** Beginn, Ende und Helligkeit sind frei wählbar.
- **Spritmonitor:** Die Verbindung liegt jetzt unter Einstellungen, Integrationen. Die Fahrzeugseite führt dich dorthin, solange nichts verbunden ist.

### Behoben

- **Wanddisplay:** Die gewählte Position für Uhr und Angaben ist auch im bisherigen Design zu erkennen.
- **Einstellungen:** Die Suche springt an den Anfang einer langen Seite statt in die Mitte.

### Technisches

- Neue Tests für Stundenplan, Homeoffice und Wanddisplay, auch gegen ein echtes Home Assistant. Jeder Seitentest prüft jetzt, dass keine Reste aus dem Code im Text stehen.
- Der Rückweg zu 0.90.5 wurde mit einer Kopie der Testdaten geprüft.

## 0.91.0-beta.3

Die dritte Vorabversion bringt die Seiten des neuen Designs auf einen Nenner: überall derselbe Seitenkopf, kurze Zahlenzeilen und Zeilen statt verstreuter Knöpfe.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant ein Backup an. Diese Version ändert nicht, wie eure Daten gespeichert sind. Du kannst also zu 0.90.5 zurück.

### Verbessert

- **Alle Seiten im neuen Design:** Die drei Punkte stehen neben jedem Titel an derselben Stelle. Auch das Anpassen der Seite liegt dort. Es gibt also nicht mehr mal ein Zahnrad und mal drei Punkte.
- **Zahlen:** Aufgaben, Einkaufsliste, Vorräte und Hauswartung zeigen ihre Zahlen als kurze Zeile. Steht alles auf null, verschwindet sie.
- **Essensplan, Startseite, Haustiere und mehr:** Weitere Aktionen sind Zeilen mit Pfeil statt grauer Knöpfe neben- und untereinander.
- **Benachrichtigungen:** Jeder Eintrag ist eine Zeile. Erinnerung planen und weitere Aktionen stehen hinter den drei Punkten.
- **Wandmodus:** Du startest ihn über einen beschrifteten Link in der Begrüßung. Auf einem Handy im Hochformat steht er hinter den drei Punkten.
- **Einstellungen:** Erklärungen stehen als Text unter der Überschrift. Die Farbthemen sind kompakte Kacheln mit einem Haken am aktiven Thema.

### Behoben

- **Kopfzeile:** Auf dem iPhone rutscht sie beim Scrollen nicht mehr unter Uhrzeit und Akku.
- **Einstellungen:** Der Info-Knopf verdeckt nicht mehr den Text einer Überschrift.
- **Aufgaben und Kalender:** Die drei Punkte und die Uhr stehen auf Höhe des Titels.
- **Statistiken, Erfolgswelt, Inventar:** Lose Zahlen und zentrierte Texte folgen denselben Kanten wie alles andere.
- **Leiste unten:** Ein Eintrag bleibt nach dem Antippen nicht mehr grau.

### Technisches

- Das Stylesheet des neuen Designs wird einmal eingebunden statt nach jeder Änderung, Seiten werden dadurch schneller gezeichnet.
- Neue Browsertests prüfen den Kopf jeder Seite, die Zeilen für weitere Aktionen, die Kopfzeile unter der Statusleiste und den Weg in den Wandmodus.

## 0.91.0-beta.2

Die zweite Vorabversion baut die Grundlage des neuen Designs neu auf. Alles auf einer Seite hat jetzt dieselben Kanten und Abstände.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant ein Backup an. Diese Version ändert nicht, wie eure Daten gespeichert sind. Du kannst also zu 0.90.5 zurück.

### Neu

- **Kopfzeile:** Das Logo mit dem Namen und der Knopf für Hell und Dunkel sind auf dem Handy wieder oben, und die Kopfzeile bleibt beim Scrollen stehen.

### Verbessert

- **Alle Seiten im neuen Design:** Texte, Felder, Linien und Pfeile beginnen und enden an denselben Kanten. Ruhige Flächen mit gleichen Abständen ersetzen die losen Linien.
- **Zeilen zum Aufklappen:** Sie sehen überall gleich aus, mit dem Namen links und dem Pfeil rechts.
- **Heute:** Eine selbst angeordnete Startseite nutzt dieselben Flächen wie alle anderen Seiten, und auch dort gehen im Haus die Lichter an.
- **Dunkles Design:** Du siehst auf einen Blick, welcher Reiter gewählt ist.

### Behoben

- **Heute:** Die Begrüßung wird nicht mehr zusammengedrückt, wenn ein saisonales Design wie Neujahr aktiv ist. Die Figuren stehen neben dem Haus statt über dem Text.
- **Wanddisplay:** Auf einem quer gehaltenen Handy teilen sich Uhrzeit, Datum, Anzeige und Person eine Zeile. Der Platz gehört den Aufgaben und Terminen.
- **Wandkalender:** Auf dem Handy stehen die Personen in einer Zeile, die du wischen kannst.
- **Finanzen, Familie, Rezepte und Kinderansicht im neuen Design:** Knöpfe, Überschriften und Bilder stehen nicht mehr über oder neben der Kante.
- **Menüs im neuen Design:** Ein offenes Menü liegt über der Begrüßung, und lange Seitentitel bleiben auf kleinen Handys in einer Zeile.

### Technisches

- Neue Browsertests prüfen Kanten und Abstände der Seiten, die Begrüßung mit jedem saisonalen Design und das Wanddisplay auf einem quer gehaltenen Handy.

## 0.91.0-beta.1

Eine Vorabversion für Tester mit einem neuen, ruhigeren Design für alle Seiten. Es ist zu Beginn ausgeschaltet, und du kannst jederzeit zwischen dem neuen und dem bisherigen Design wechseln.

### Handlungsbedarf

- **Vor dem Testen:** Lege in Home Assistant ein Backup an. Diese Version ändert nicht, wie eure Daten gespeichert sind. Du kannst also zu 0.90.5 zurück.

### Neu

- **Neues Design:** Wähle im Menü oben rechts Neues Design testen. Es gilt nur für diesen Browser, alle anderen behalten das bisherige Design. Alle Farben, Hell und Dunkel und die saisonalen Designs funktionieren damit.
- **Heute:** Oben steht ein Haus. Mit jeder erledigten Aufgabe geht ein weiteres Licht an.
- **Familie:** Oben stehen die Personen, darunter ihre Woche. Alles Neue trägst du über einen Knopf ein.
- **Finanzen:** Die Seite beginnt mit dem, was bis Monatsende bleibt. Selten genutzte Bereiche liegen in Zeilen zum Aufklappen.
- **Kinderansicht:** Ein Baumhaus in den Farben des gewählten Designs und die nächste Aufgabe groß darunter.

### Verbessert

- **Alle Seiten im neuen Design:** Weniger Rahmen, größere Überschriften und mehr Platz für den Inhalt. Jede Funktion ist noch da, manche ist hinter die drei Punkte gewandert.

### Technisches

- Das Versionswerkzeug, die Tests und die Anleitung zur Versionierung kennen Vorabversionen.
- Ein Browsertest vergleicht die Funktionen jeder Seite in beiden Designs und prüft den Kontrast in Hell und Dunkel.

## 0.90.5

Die Seite Haustiere ist aufgeräumter, und ein Foto ist mit einem Tipp hinzugefügt. Bei einer Prüfung der ganzen App sind außerdem kleine Fehler in Anordnung und Übersetzungen verschwunden.

### Verbessert

- **Haustiere:** Tippe im Profil auf das Bild, um ein Foto hinzuzufügen oder zu ändern. Es wird sofort gespeichert. Vorher war das im Menü unter Profil bearbeiten versteckt.
- **Haustiere:** Die Knöpfe für die erste Impfung, Wurmkur und andere Termine sind gleich breit. Die Antworten zur Blutung füllen ganze Reihen, und die Liste darunter heißt jetzt Anzeichen.
- **Zyklus, Haustiere, Medikamente, To-dos und verbundene Haushalte:** Die Abstände zwischen den Karten sind so groß wie auf allen anderen Seiten.
- **Einkaufsliste:** Die Übersicht der offenen und abgehakten Artikel heißt jetzt Liste nach Kategorie. Vorher gab es zwei Bereiche mit dem Namen Einkaufsstatistik.

### Behoben

- **Haustiere:** Die Erklärung, wie Alltagshub rechnet, steht in einer Karte. Der Pfeil ragt nicht mehr heraus, und Links haben die richtige Farbe.
- **Sprachen:** Wörter mit zwei Bedeutungen sind richtig übersetzt. Auf Französisch, Spanisch und in weiteren Sprachen war Benzin eine Farbe und eine leichte Blutung hieß hell.
- **Erfolgswelt:** Das Level zieht sich auf breiten Bildschirmen nicht mehr über die Karte, und eine Aufgabe heißt auch eine Aufgabe.
- **Drei-Punkte-Menüs:** Das Menü schließt sich, sobald du etwas auswählst. Vorher konnte es verdecken, was gerade aufging, zum Beispiel die Suche in den Nachrichten.
- **Suche:** Die beiden Felder stehen auf breiten Bildschirmen auf gleicher Höhe.
- **Einkaufsliste:** Auf breiten Bildschirmen bleibt die Menge rechts stehen, wenn ein Artikel aus einem Rezept kommt.

### Technisches

- Kontoauszüge mit einer Dokumenttyp-Angabe werden abgelehnt, egal wo sie in der Datei steht.
- Eine kaputte Anfrage nach einem Bild fürs Wanddisplay bekommt eine klare Antwort und hinterlässt keinen Fehler mehr im Protokoll.
- Die Auswahl eines Fotos ist im Browser und mit Home Assistant getestet, auch wenn die Seite zwischendurch neu gezeichnet wird.

## 0.90.4

Die Seite Haustiere lässt sich jetzt in den Einstellungen einschalten. In 0.90.3 fehlte der Schalter.

### Verbessert

- **Einstellungen:** Die Suche findet auch ausgeschaltete Bereiche, zum Beispiel mit „Hund“, „Tabletten“ oder „Chat“, und bringt dich direkt zum Schalter.

### Behoben

- **Haustiere:** Der Schalter fehlte unter Einstellungen, Module & Zeiterfassung. Jetzt ist er da.

### Technisches

- Ein neuer Test geht den ganzen Weg durch die Einstellungen und prüft, dass jeder Bereich seinen Schalter hat.

## 0.90.3

Haustiere bekommen eine eigene Seite. Alle sehen, ob Futter und Gassi erledigt sind, was beim Tierarzt ansteht, wie lange das Futter reicht und wann die Hündin läufig ist.

### Neu

- **Haustiere:** Ein Profil je Tier mit Foto, festen Zeiten für Futter, Gassi und Tabletten und einem Tipp zum Abhaken. Alle sehen, wer es war. Gab es in den letzten drei Stunden schon Futter, fragt Alltagshub nach. Einschalten unter Einstellungen, Module.
- **Haustiere:** Ein kleiner Tracker für die Läufigkeit einer Hündin. Er zeigt den Tag und die ungefähren Stehtage, schätzt die nächste und erinnert in den Wochen danach an Warnzeichen. Startseite, Wanddisplay und Kinderansicht sagen, dass sie an der Leine bleiben soll. Das ist eine Schätzung und taugt nicht dazu, eine Trächtigkeit zu verhindern.
- **Haustiere:** Impfung, Wurmkur, Zeckenschutz und Tierarzt mit Erinnerung, dazu das Gewicht als Verlauf.
- **Haustiere:** Der Futtervorrat zeigt, wie viele Tage er reicht, und setzt neues Futter auf Wunsch von selbst auf die Einkaufsliste.
- **Haustiere:** Eine Karte für die Betreuung mit Futter, Eigenheiten, Tierarztpraxis und eurer Nummer, zum Teilen, Kopieren oder Drucken. Du wählst, was drauf soll.
- **Haustiere:** Kosten im Jahr für Futter, Tierarzt, Versicherung und Zubehör.
- **Haustiere:** Tiere aus dem Inventar oder aus deinem privaten Familienbereich übernehmen. Das Original bleibt, wie es ist.
- **Startseite, Wanddisplay und Kinderansicht:** Eine neue Karte Haustiere mit dem, was heute zu tun ist.
- **Home Assistant:** Knöpfe, Sensoren, die Aktion `log_pet` und ein Ereignis für jedes Tier. Ein Knopf an der Tür trägt Gassi ein, ein Sensor am Schrank das Füttern.

### Technisches

- Neue Tests für die Regeln, die Entitäten und die Seite. Neue Texte in allen neun Sprachen. Die Bilder in den Anleitungen zeigen die neue Seite.

## 0.90.2

Das Zyklustagebuch ist verständlicher, bleibt beim Antippen an seinem Platz und kommt besser mit verschieden langen Zyklen zurecht. Du kannst Daten aus anderen Apps übernehmen und Teile davon löschen.

### Neu

- **Zyklus:** Übernimm deine Daten aus einer anderen App. Alltagshub liest Exporte von Apple Health, Clue, Flo und drip., andere CSV-Tabellen und eingefügte Tage. Die Datei wird auf deinem Gerät gelesen, und du siehst vor dem Speichern, was gefunden wurde. Mit echten Exporten von Apple Health, Clue und Flo ist das noch nicht geprüft.
- **Zyklus:** Lösche nur, was du auswählst, zum Beispiel Beschwerden oder Notizen, alles oder nur ältere Einträge. Ein einzelner Tag hat einen eigenen Löschknopf.
- **Zyklus:** Gib an, dass dein Zyklus unregelmäßig ist, dann zeigt die Schätzung von Anfang an eine größere Spanne.

### Verbessert

- **Zyklus:** Ein Ring zeigt, wo du im Zyklus stehst, mit einem Satz zur Erklärung. Wird deine Periode erwartet, ersetzt eine klare Frage mit Heute, Gestern und Anderer Tag die zwei Knöpfe, die immer da waren.
- **Zyklus:** Der Tageseintrag hat Bildkacheln für Befinden, Blutung, Energie und Schlaf, aufgeräumte Kacheln für Stimmung und Beschwerden und erklärt, was jede Stärke der Blutung bedeutet. Was du nicht brauchst, bleibt zugeklappt.
- **Zyklus:** Die Schätzung nimmt die mittlere Länge deiner letzten sechs Zyklen. Dein kürzester und dein längster Zyklus bestimmen die Spanne. Sind deine Zyklen verschieden lang, siehst du einen Zeitraum statt eines Datums. Ein Zyklus, der ungefähr doppelt so lang ist wie sonst, zählt nicht mehr mit, weil vermutlich eine Periode fehlt.
- **Zyklus:** Den ersten Tag deiner letzten Periode wählst du in einem Kalender, auch Wochen zurück.

### Behoben

- **Zyklus, To-dos, Medikamente, Nachrichten und Verbundene Haushalte:** Die Seite springt beim Antippen nicht mehr nach oben.

### Technisches

- Neue Tests für das Übernehmen, die Schätzung und die Scrollposition. Neue Texte in allen neun Sprachen. Die Bilder in README und Anleitungen zeigen die neue Optik.

## 0.90.1

Ein Rückblick auf euer Jahr zu Silvester. Zwei Zuhause verbinden geht klarer und schneller, und eine kurze Verbindungslücke sieht nicht mehr wie ein Fehler aus.

### Neu

- **Jahresrückblick:** Vom 31. Dezember bis zum 6. Januar erzählt die Startseite euer Jahr: erledigte Aufgaben, der fleißigste Monat, euer Lieblingsessen, Einkäufe und gefahrene Strecke. Er kommt jedes Jahr von selbst wieder. Kinder bekommen ihren eigenen. Private Aufgaben, Medikamente, Zyklus, Nachrichten und Finanzen kommen nie vor, und niemand wird mit anderen verglichen. Unter **Statistiken** seht ihr im Dezember schon den Zwischenstand.
- **Verbundene Haushalte:** Scannt die Einladung beim Annehmen als QR-Code, in der Home-Assistant-App oder in einem Browser, der QR-Codes lesen kann. Die Kamera startet erst, wenn ihr auf den Knopf tippt. Den Text einfügen geht weiterhin.
- **Aufgaben in Home Assistant:** Legt Aufgaben direkt über die To-do-Liste von Alltagshub in Home Assistant an, auf einem Dashboard, per Sprache oder über einen KI-Agenten, auf Wunsch mit Fälligkeit. Sie werden fair verteilt, und dieselbe offene Aufgabe kommt nicht doppelt. Auch auf einen anderen Tag dieser Woche könnt ihr sie dort legen.

### Verbessert

- **Verbundene Haushalte:** „Einladen“ und „Einladung annehmen“ stehen nebeneinander, und „Zurückziehen“ steht oben an der Einladung, getrennt von Kopieren und Teilen.
- **Verbundene Haushalte:** Die Seite sagt jetzt klar, dass nur der Haushalt von außen erreichbar sein muss, der einlädt, und dass es egal ist, wer von euch das ist. Hat euer Zuhause keine Adresse von außen, wird „Einladung annehmen“ zuerst vorgeschlagen.
- **Knöpfe auf dem Handy:** Knöpfe, die zusammengehören, teilen sich eine volle Zeile, bei Medikamenten, Listen, Nachrichten und verbundenen Haushalten.
- **Keine Verbindung:** Nach dem Aufwecken des Handys versucht Alltagshub es von selbst noch einmal. Fehlt die Verbindung länger, sagt ein ruhiger Hinweis, dass ihr den letzten Stand seht.
- **Aufgaben auf dem Handy:** Der Text einer überfälligen Aufgabe nutzt die volle Breite, „Nachholen“ steht darunter.
- **Nachrichten:** Die Knöpfe im Seitentitel sehen aus und funktionieren wie auf allen anderen Seiten.

### Behoben

- **Keine Verbindung:** Die rote Meldung „Keine Verbindung. Anfrage nicht gesendet.“ bleibt nicht mehr stehen, obwohl ihr nichts angetippt habt.
- **Hilferuf:** Die Karte zeigt nicht mehr zwei Rahmen ineinander.
- **Assist:** Fragen wie „Was gibt es heute zu essen?“ und „Was steht auf der Einkaufsliste?“ werden wieder beantwortet. Home Assistant 2026.11 hat geändert, wie Integrationen solche Sätze anmelden.
- **Sprachen:** Rund 100 Texte, die noch auf Englisch waren, sind jetzt auf Französisch, Niederländisch, Polnisch, Dänisch, Spanisch, Italienisch und Schwedisch übersetzt, zum Beispiel in der Einrichtung, bei Widget-Optionen und bei verbundenen Haushalten.
- **Aufgaben:** „Freigeben“ steht bei überfälligen Aufgaben wieder im Drei-Punkte-Menü und nicht unter „Nachholen“. Auf dem Handy gibt es keinen Ziehgriff mehr, der sich mit dem Finger nicht nutzen lässt.
- **Handyansicht:** Lange Seitentitel wie „Haushaltsmitglieder“ und Namen in den Statistiken brechen nicht mehr mitten im Wort um.

### Technisches

- Werden alte Wochen aufgeräumt, bleibt für den Jahresrückblick eine kleine Zählung pro Jahr. Sie wird drei Jahre aufbewahrt und ist Teil der Sicherung.
- Der Diagnosebericht nennt wieder die installierte Version.
- Eine neue Prüfung findet Texte, die in einer der anderen Sprachen fehlen.
- Räume lesen die Geräteliste so, wie Home Assistant es ab 2027.9 verlangt. Die Warnung im Protokoll ist damit weg.
- Unvollständige oder fehlerhafte Anfragen bekommen eine klare Antwort statt eines unbekannten Fehlers.

## 0.90.0

Nah beieinander, auch wenn die Familie in zwei Zuhause lebt: Verbindet zwei Alltagshubs, schreibt euch und seht, ob Opa seine Medikamente genommen hat.

### Neu

- **Verbundene Haushalte:** Verbindet zwei Alltagshubs an zwei Orten per Einladung, verschlüsselt und ohne Server dazwischen. Jede Person entscheidet, was das andere Zuhause sieht, und ihr könnt jederzeit aussteigen oder trennen. Eure Freigaben enden dann sofort. Einschalten unter Einstellungen → Module.
- **Medikamente:** Seht vom anderen Zuhause aus, ob eine Dosis genommen wurde, noch offen ist oder gerade nicht bekannt ist, weil die Verbindung fehlt. Der letzte Abgleich steht immer dabei. Ihr entscheidet, ob der Name des Medikaments zu sehen ist, und könnt freundlich erinnern.
- **Betreuungsplan:** Zeigt, bei wem die Kinder wann sind, mit Übergabe, Packliste und Tauschvorschlägen. Angenommene Änderungen stehen in beiden Haushalten. Überschneiden sich eure Antworten, gilt der bisherige Plan, bis ihr euch neu einigt.
- **Gemeinsame Listen:** Führt eine Einkaufs- oder Aufgabenliste zusammen mit dem anderen Zuhause.
- **Nachrichten:** Ein Chat für euren Haushalt und für verbundene Haushalte, mit Fotos, Sprachnachrichten, Gruppen, schnellen Antworten und Suche. Nachrichten werden nach 90 Tagen gelöscht, auf Wunsch früher.
- **Anzeige im Zimmer:** Zeigt neue Nachrichten groß und mit Knöpfen zum Antworten.
- **Hilferuf:** Jeder Knopf, den Home Assistant kennt, kann um Hilfe rufen. Bei euch kann dazu etwas klingeln oder leuchten, zum Beispiel die Türklingel, auch wenn der Ruf aus einem verbundenen Haushalt kommt.
- **Fortschritt & Hubits:** Setzt nur die gesammelten Hubits und Belohnungspunkte auf null, für eine Person oder für alle. Aufgaben, Statistik und Belohnungen bleiben, und ihr könnt die Punkte zurückholen.

### Behoben

- **Rezepte:** Das Suchfeld zeigt nicht mehr zwei Rahmen ineinander.
- **Medikamente:** Medikamente in der Kinderansicht sind wieder richtig gestaltet.
- **Sprachen:** Zeiträume wie 24. Dez. bis 25. Dez. sind jetzt in allen neun Sprachen vollständig übersetzt.

## 0.89.5

Alltagshub zeigt eure eigene Währung, und beim Auto gehen auch Meilen und Gallonen.

### Handlungsbedarf

- **Fahrzeuge:** Nur wenn euer Home Assistant Meilen nutzt: Die Fahrzeuge zeigen jetzt ebenfalls Meilen. Ältere Einträge gelten wie bisher beschriftet als Kilometer und Liter und werden umgerechnet. Habt ihr dort trotzdem Meilen oder Gallonen eingetragen, wählt unter Einheiten für Fahrzeuge Kilometer, dann seht ihr eure alten Zahlen wieder.

### Neu

- **Währung:** Beträge erscheinen in der Währung eures Home Assistant, zum Beispiel in australischen Dollar oder schwedischen Kronen. Unter Einstellungen → Allgemein → Haushalt → Module & Zeiterfassung könnt ihr auch selbst eine von 68 Währungen wählen. Vorhandene Beträge bleiben gleich und werden nicht umgerechnet.
- **Fahrzeuge:** Wählt Kilometer und Liter, Meilen und US-Gallonen mit mpg oder Meilen und Liter mit britischen mpg. Elektroautos zeigen mi/kWh. Vorhandene Einträge werden passend angezeigt, und ihr könnt jederzeit wechseln.

### Verbessert

- **Belege:** Zeichen für Dollar, Pfund, Kronen und weitere Währungen werden erkannt, ebenso Gallonen auf Tankbelegen. Mit US-Einheiten steht der Monat im Datum vorn.

### Behoben

- **Fahrzeuge:** Ein Kilometerstand-Sensor, der in Meilen zählt, wird jetzt richtig umgerechnet. Bisher galt seine Zahl als Kilometer.

## 0.89.4

Medikamente, ein Zyklustagebuch, eigene To-do-Listen und eine Anzeige am Bett. Kassenbons werden auch aus größerer Entfernung gelesen und zeigen, wie sich Preise ändern.

### Neu

- **Zyklus:** Ein privates Tagebuch für Periode, Befinden an einzelnen Tagen, Beschwerden und mehr. Es schätzt die nächste Periode, zeigt deine Muster und lässt sich mit einer PIN schützen. Du entscheidest für jede Person, was sie sehen darf. Einschalten unter Einstellungen → Module.
- **To-dos:** Eigene Listen, zum Beispiel für die Arbeit. Nur du siehst sie, bis du eine Liste teilst. „Heute“ sammelt, was fällig oder wichtig ist.
- **Medikamente:** Erinnerungen mit Vorrat und Verlauf. Du siehst, wer was wann gegeben hat, und Alltagshub fragt nach, bevor etwas zu früh eingetragen wird.
- **Anzeige im Zimmer:** Ein kleines Tablet am Bett zeigt Kindern, wann sie aufstehen dürfen. Großeltern sehen Uhr, Termine und Medikamente groß und haben einen Knopf, der die Familie ruft.
- **Startseite:** Neue Widgets für Erinnerungen, Kontrolle, Aufgabenverteilung, Essen diese Woche, Rezept-Idee, Räume, Geräte, Fahrzeuge, Medikamente, To-dos und Zyklus.
- **Einkaufsliste:** Den Einkaufsmodus startest du direkt von der Startseite.
- **Einkaufsstatistik:** Du siehst, welche Preise sich in zwölf Monaten am stärksten geändert haben. Tippe auf einen Artikel für seinen Preisverlauf und den letzten Preis in jedem Markt.
- **Daten übernehmen:** Ihr zieht von KidsChores, ChoreOps oder Family Hub um? Nimm Personen, Aufgaben, Punkte und Belohnungen mit. Du siehst zuerst eine Vorschau und wählst, was mitkommt. Die andere App bleibt, wie sie ist.
- **Einrichtung:** Der Assistent fragt, wem welcher Kalender gehört, und bietet die neuen Bereiche an.
- **Aufgaben:** Machst du eine Aufgabe über mehrere Tage, zählt der nächste Termin ab dem Tag, an dem du den ersten Punkt der Checkliste abgehakt hast. Putzt du am Montag das Bad und am Freitag den Spiegel, ist es am nächsten Montag wieder fällig. Das gilt für „Nach Erledigung“ und für den Mindestabstand. Unter „Nächsten Termin zählen ab“ wählst du stattdessen den Abschluss.
- **Aufgaben:** Offene Punkte der Checkliste zeigen, wann sie zuletzt dran waren, wenn das nach dem Beginn der letzten Runde war, zum Beispiel „Zuletzt vor 3 Tagen“.

### Verbessert

- **Kassenbon:** Alltagshub sucht den Bon im Foto, zieht ihn gerade und gleicht Schatten aus. Er darf schief liegen oder weiter weg sein. Das hilft auch bei Tankbelegen.
- **Kassenbon:** Artikelnummern werden erkannt und gemerkt. Ein Name, den du einmal korrigiert hast, steht beim nächsten Mal schon da, und mehrfach gescannte Artikel werden zu einer Zeile.
- **Wanddisplay:** E-Ink-Displays zeigen reines Schwarz auf Weiß ohne Schatten und Bewegung.
- **Kopfzeile:** Menü, Hell/Dunkel und „…“ sehen hell und dunkel gleich aus. Nur der Plus-Knopf ist gefüllt.
- **Kassenbon:** Auch lange Bons bleiben übersichtlich. Jeder Artikel ist eine kurze Zeile, ein Tipp klappt die Details mit Menge, Preis und Artikelnummer zum Ändern auf. Die Meldung darüber zählt auch Artikel mit, die du als Text eingibst.
- **Einkaufsliste:** Das Einkaufsbudget ist übersichtlicher. Summe und Rest stehen oben, Betrag und Knopf in einer Zeile, und das Monatsbudget ist eingeklappt.

### Behoben

- **Kassenbon:** Stornierte Artikel zählen nicht mehr als gekauft. Artikel und Storno fallen beide weg.
- **Einkaufsmodus:** Die leere, abgeschnittene Karte unter dem Eingabefeld ist weg, und die Seite lässt sich nicht mehr seitlich verschieben.
- **Einstellungen:** In der Bereichsauswahl steht „Planung“ wieder in einer Linie mit den anderen Einträgen. In manchen Browsern erschien dort eine riesige Uhr.
- **iPhone-App:** Die hellen Streifen am oberen und unteren Bildschirmrand haben jetzt die Farbe der Seite.

### Technisches

- Medikamente, Zyklustagebuch, To-do-Listen, Anzeige im Zimmer, Bon-Fotos und Preisverlauf haben eigene automatische Tests.
- Der Umzug aus einer anderen App ist mit erfundenen Daten und gegen ein echtes Home Assistant getestet.
- Das Zyklustagebuch liegt in einer eigenen Datei und ist nicht in der Haushalts-Sicherung.

## 0.89.3

Eine Statistik für eure Einkäufe, ein ruhigerer Kochmodus und einfachere Seiten auf dem Handy. An Feiertagen begrüßt euch Alltagshub passend.

### Neu

- **Startseite:** An besonderen Tagen begrüßt dich Alltagshub passend, zum Beispiel mit „Frohe Weihnachten, Alex“ oder „Frohes neues Jahr, Alex“. Ostern, Advent und weitere Anlässe sind dabei. Ausschalten kannst du das unter Einstellungen → Allgemein → Haushalt → Module & Zeiterfassung.
- **Einkaufsliste:** Die neue Einkaufsstatistik zeigt, wo ihr was gekauft habt, was ein Einkauf im Schnitt kostet und was Artikel je Stück, Kilo oder Liter kosten. Sie nutzt alle bestätigten Bons, auch ältere.
- **Fahrzeuge:** Ein Diagramm zeigt Verbrauch, Preis und Kosten der letzten zwölf Monate. Für die Startseite gibt es das Widget „Tankverlauf“.

### Verbessert

- **Aufgaben:** „Meine Aufgaben“ und „Alle Aufgaben“ sind jetzt eine Seite mit Umschalter. Aufgaben planen und Planungsregeln stehen im Drei-Punkte-Menü.
- **Einstellungen:** „Allgemein“ beginnt mit sechs Zeilen statt 18. Ein Tipp öffnet den Bereich, die Suche findet weiterhin alles.
- **Planung:** In den Einstellungen steht jede Aufgabe in einer Zeile mit Rhythmus, Dauer und Person. Die Regeln öffnen sich beim Antippen.
- **Essensplan:** Frühstück & Snacks und vergangene Tage blendest du über das Drei-Punkte-Menü ein.
- **Aufgaben:** Ist eine wiederkehrende Aufgabe erneut fällig, ersetzt sie die ältere offene, statt doppelt in der Liste zu stehen. Die ältere bleibt im Verlauf als übersprungen und lässt sich wieder aktivieren.
- **Tempo:** Alltagshub lädt gleichzeitig mit Home Assistant statt danach und fragt euren Haushalt sofort ab. Geräte, die Alltagshub nutzen, holen eine neue Version im Hintergrund. Der erste Start nach einem Update dauert dadurch etwa halb so lang.
- **Belohnungen:** Nach dem Anzeigen des WLAN-Zugangs bleiben Tastatur und Screenreader an der richtigen Stelle.
- **Handy:** Auf sehr schmalen Handys brechen die Beschriftungen der unteren Leiste nicht mehr mitten im Wort um.
- **Kochmodus:** Im Mittelpunkt stehen der aktuelle Schritt und die Zutaten. Zeiten aus dem Schritt startest du direkt dort, alles andere ist eingeklappt.
- **Rezepte:** Der Import aus Mela, Paprika und Tandoor gleicht mit euren Rezepten ab und nimmt nur neue auf, auch wenn ein Rezept vorher auf anderem Weg dazukam.
- **Rezepte:** Alltagshub erkennt die Originalmenge auch aus Angaben wie „für 4 Personen“ im Rezept. Der Importdialog ist auf dem Handy übersichtlicher.
- **Aufgaben:** Hakst du den letzten Punkt einer Checkliste ab, ist die Aufgabe erledigt.
- **Kalender:** Der Filter sitzt als viertes Feld neben Woche, Monat und Liste.
- **Alle Seiten:** Auf dem Handy sitzen einzelne Knöpfe als rundes Symbol neben dem Titel, Seltenes steckt im Drei-Punkte-Menü.
- **Einstellungen:** Die Bereichsauswahl auf dem Handy ist jetzt eine richtige Auswahlliste.
- **Vorräte:** Der Block „Weiter in der Küche“ ist weg.

### Behoben

- **Kassenbon:** Antwortet die optionale KI mit Preisen in Euro statt in Cent, bleiben alle Artikel erhalten.
- **Sprachen:** Texte mit einem Namen oder Datum, zum Beispiel wer eine Aufgabe erledigt hat oder wann sie wieder fällig ist, sind jetzt auch auf Französisch, Niederländisch, Polnisch, Dänisch, Spanisch, Italienisch und Schwedisch übersetzt.
- **Level:** Der Text zu einem neuen Haushaltslevel ist sprachlich korrigiert.
- **Startseite:** Termine sind in der farbigen Heute-Karte wieder gut lesbar.
- **Fahrzeuge:** Die Knöpfe bei Wartungen stehen auf dem Handy rechts und quetschen den Text nicht mehr.
- **Aufgaben:** Bei überfälligen Aufgaben bricht der Text auf dem Handy nicht mehr mitten im Wort um.
- **Statistiken:** Aufklappbare Zeilen haben überall die gleiche Schrift.

### Technisches

- Einkaufsstatistik, Tankverlauf, Rezeptabgleich, Kochmodus und Seitenköpfe haben eigene automatische Tests.

## 0.89.2

Alltagshub öffnet schneller und wechselt schneller zwischen Seiten. Bonfotos liest jetzt dein Gerät, und das Abhaken auf der Einkaufsliste klappt auch bei schlechtem Empfang sofort.

### Handlungsbedarf

- **Startseite:** Die Abendkarte „Morgen im Blick“ ist jetzt aus, bis du sie unter **Startseite anpassen → Mehr** einschaltest. Widget, Wanddisplay und Erinnerung bleiben, wie du sie eingestellt hast.

### Neu

- **Belohnungen:** Eine Belohnung kann euer Gäste-WLAN freischalten. Solange sie läuft, sieht die Person einen QR-Code und das Passwort, danach geht das WLAN wieder aus.

### Verbessert

- **Tempo:** Der erste Start überträgt weniger als ein Drittel der Daten, und der Seitenwechsel dauert auf dem Handy etwa halb so lang.
- **Startseite:** „Morgen im Blick“ ist viel kompakter und lässt sich über die drei Punkte an der Karte ausblenden.
- **Essensplan:** Leitungswasser zählt nicht mehr als fehlende Zutat. Mineralwasser schon.
- **Einkaufsliste:** Haken sitzen sofort und werden im Hintergrund gesendet. Du kannst ohne Warten weitertippen, und es werden viel weniger Daten übertragen.
- **Einkaufsliste:** Der Hinweis auf wartende Änderungen erscheint nur noch, wenn das Senden wirklich länger dauert.
- **Kassenbon:** Foto auswählen genügt, dann wird gelesen. Du landest direkt bei den erkannten Artikeln und bekommst eine klare Meldung, wenn nichts erkannt wurde oder die Preise nicht zum Bonbetrag passen.

### Behoben

- **iPhone und iPad:** Nach dem Drehen ins Querformat und zurück bleiben Aufgaben und andere Listen nicht mehr auseinandergezogen.
- **Startseite:** Mit Saison-Dekoration stehen die Buttons wieder in einer Reihe unter der Begrüßung.
- **Kassenbon:** Der Scan erkannte auf den meisten Systemen nichts, weil er ein Programm brauchte, das in Home Assistant OS fehlt. Jetzt liest dein Gerät das Foto selbst, und das Bild verlässt es nicht.
- **Kassenbon:** Mengenzeilen, Pfand, Artikelnummern und Zwischensummen gängiger Märkte werden richtig verstanden.
- **Kassenbon:** Antwortet die optionale KI in einem ungewohnten Format, bleiben die brauchbaren Artikel erhalten. Fällt sie aus, liest dein Gerät das Foto und sagt dir das.
- **Fahrzeuge, Rezepte und Kalender:** Auch Fotos von Tankbelegen, Rezepten und Einladungen liest jetzt dein Gerät.

### Technisches

- Zugangsdaten für das Gäste-WLAN liegen beim Schalter, fehlen in Exporten und gehen nur an die Person, deren Belohnung gerade läuft.
- Die Dateien der Oberfläche werden komprimiert gesendet, und Browser behalten sie bis zur nächsten Version.
- Beim Seitenwechsel misst der Browser die halbfertige Seite nicht mehr aus, die Gestaltung wird nicht jedes Mal neu gelesen, und der Lebensmittelkatalog wird erst bei der ersten Suche vorbereitet.
- Tesseract.js und die deutschen Sprachdaten sind enthalten (Apache License 2.0) und werden nur geladen, wenn du ein Foto liest.
- Das Senden gibt nach 20 Sekunden ohne Antwort auf und versucht es erneut, ohne eine Änderung doppelt zu zählen.
- Neue Tests decken langsame und tote Verbindungen ab und lesen ein echtes Bonbild im Browser.

## 0.89.1

Das Wanddisplay öffnet sich in Safari sofort, und Home Assistant reagiert weiter flüssig, während du ein Fahrzeug mit Foto speicherst.

### Behoben

- **Wanddisplay:** Nach dem Tippen auf „Wandmodus“ öffnet es sich jetzt sofort, auch wenn der Browser die Anfrage nach Vollbild nicht beantwortet. Das konnte in Safari passieren.
- **Fahrzeuge:** Fahrzeugfotos werden jetzt im Hintergrund verarbeitet und halten Home Assistant beim Speichern nicht mehr auf.

### Technisches

- Regressionstests decken jetzt das Wanddisplay ohne Vollbild-Antwort und die Verarbeitung von Fahrzeugen im Hintergrund ab.

## 0.89.0

Morgen im Blick, Geräte legen Aufgaben an, und aus einer Belohnung wird echte Fernsehzeit. Langsame Wandtablets laufen flüssiger.

### Neu

- **Startseite:** Ab 17 Uhr zeigt „Morgen im Blick“ Termine, Abendessen, fehlende Zutaten, Vorräte, die bald weg müssen, und Aufgaben. Ist noch kein Abendessen geplant, kommt ein Vorschlag aus euren eigenen Rezepten. Ein Tipp plant alles und füllt die Einkaufsliste. Berechnet wird das in eurem Home Assistant, ohne KI.
- **Wanddisplay:** Dieselbe Übersicht gibt es als Widget. In der diskreten Ansicht fehlen die Titel.
- **Erinnerungen:** Abends kommt die Vorschau auf morgen auf Wunsch aufs Handy.
- **Geräte, Licht & Ansagen:** Die Waschmaschine ist fertig, und „Wäsche aufhängen“ steht bei jemandem auf der Liste, der zu Hause ist. Einrichten kannst du das in den Einstellungen, ohne YAML. Es klappt auch mit einem Strommesser.
- **Geräte, Licht & Ansagen:** Feiert geschaffte Tage und eingelöste Belohnungen mit Lampen und einer Ansage. Danach ist das Licht wie vorher. Zunächst ausgeschaltet.
- **Belohnungen:** Verbinde eine Belohnung mit einem Gerät, zum Beispiel 30 Minuten Fernsehen. Nach deiner Freigabe geht es an und nach der Zeit von selbst wieder aus.
- **Aufgaben:** Lege fest, wie viele Tage nach dem Erledigen frei bleiben, bevor eine Aufgabe wiederkommt.
- **Aufgaben:** Neu bei der Verteilung ist „Wer gerade zu Hause ist“.
- **Home Assistant:** Die Aktionen `add_task`, `add_recipe` und `plan_meal` legen aus euren Automationen Aufgaben, Rezepte und Mahlzeiten an. Das neue Ereignis `alltagshub_reward_granted` sagt, wer was eingelöst hat. Es ist zunächst aus, weil jede Automation diese Namen lesen kann.

### Verbessert

- **Wanddisplay:** Seiten werden in einem Zug gezeichnet und nur dort, wo etwas zu sehen ist. Langsame Tablets reagieren dadurch schneller.
- **Geräteeinstellungen:** Neu ist die Auswahl Effekte mit Automatisch, Alle und Ruhig und schnell. Automatisch schaltet Bewegung und Unschärfe ab, wenn ein Gerät deutlich zu langsam ist.
- **Sprachen:** Ältere Texte, die noch englisch waren, erscheinen jetzt auf Französisch, Niederländisch, Polnisch, Dänisch, Spanisch, Italienisch und Schwedisch.

### Technisches

- Gemessen mit sechsfach gebremstem Prozessor: Das Wanddisplay ist in rund 80 statt 355 Millisekunden neu gezeichnet, Startseite, Kalender und Einkaufsliste in etwa 170 bis 230 statt 290 bis 430.
- Eine laufende Belohnung übersteht einen Neustart, und das Gerät geht trotzdem pünktlich aus.
- Backups behalten laufende Belohnungen, stellen aber nie die Verknüpfung zu einem Gerät wieder her.
- Neue Tests prüfen Geräteaufgaben, Belohnungen, das Feiern, Morgen im Blick und die ruhige Anzeige.

## 0.88.1

Fertige Landschaften für das Wanddisplay, Profilbilder beim Essen und saubere Abstände auf mehreren Seiten.

### Neu

- **Wanddisplay:** Wähle eine von sechs gezeichneten Landschaften als Hintergrund: Hügel, Berge, Meer, Wald, Abendrot oder Winter. Du musst nichts hochladen, und im dunklen Design wird es Nacht. Du findest sie unter Einstellungen, Wanddisplay, Hintergrund.

### Verbessert

- **Wanddisplay:** Beim Essen zeigen Profilbilder statt langer Namen, wer mitisst. Wer kein Bild hat, bekommt den Anfangsbuchstaben.
- **Wanddisplay:** Die Auswahl neben dem Ausgang hat jetzt ein Bildschirm-Symbol und die Beschriftung Anzeige. Sie legt fest, was dieses Display zeigt.
- **Essensplan:** Kleine Bilder zeigen, wer kocht und wer mitisst, auch auf der Startseite.
- **Startseite:** Karte und Widget Familie zeigen Profilbilder.

### Behoben

- **Essensplan:** Die Woche und die Karten daneben beginnen auf derselben Höhe.
- **Alle Seiten:** Karten auf einer Seite haben dieselben Ecken und gleiche Abstände, zum Beispiel bei Projekten, Inventar, Fahrzeugen, Statistiken und Belohnungen.
- **Einkaufsliste:** Das Budget hält im Einkaufsmodus Abstand zum Einkaufswagen. Der Name der Liste wird am Smartphone nicht mehr abgeschnitten.
- **Kalender:** Griff, Menü und Schaltfläche einer Aufgabe stehen auf einer Linie.
- **Startseite:** Raum und Person einer Aufgabe nutzen die volle Breite.
- **Missionen und Statistiken:** Zahlen unter einem Balken kleben nicht mehr daran.
- **Einstellungen:** Die aufklappbaren Bereiche des Wanddisplays haben gleiche Abstände.
- **Wanddisplay:** Beim Start ist keine Schaltfläche umrandet, und eine lange Spalte lässt sich mit der Tastatur scrollen.

### Technisches

- Zurück auf 0.88.0 geht nur, wenn du vorher einen anderen Hintergrund wählst, denn die ältere Version kennt die Landschaften nicht.
- Neue Browsertests messen die Abstände und prüfen die Namen hinter den Bildern.

## 0.88.0

Gestalte dein Wanddisplay live, lass die Kinder ihr eigenes Design aussuchen und starte Schritt für Schritt. Einstellungen lassen sich durchsuchen, Termine vor anderen verbergen, und alle Seiten haben dieselben Kopfzeilen und Menüs.

### Neu

- **Wanddisplay:** Gestalte das echte Display in den Einstellungen. Ziehe Karten mit Finger oder Maus, ändere Größen und Spaltenbreite und prüfe Quer- und Hochformat vor dem Speichern.
- **Wanddisplay:** Zeige Hubits und Wochenziel, Missionen, überfällige Aufgaben, freie Aufgaben, niedrige Vorräte, Hauswartung und Projekte.
- **Wanddisplay:** Zeige auf Wunsch nur einen Kalender, als Tag, Woche oder Monat und nach Personen oder gemeinsam. Du legst fest, wem welcher Kalender gehört.
- **Wanddisplay:** Lade eigene Hintergrundbilder hoch. Sie bleiben in deinem Home Assistant, ohne Ortsangaben.
- **Wanddisplay:** Wechsle das Display-Profil direkt neben dem Ausgang. Zeigt ein Profil mehr, fragt das Display nach der PIN.
- **Kalender:** Verbirg einzelne Termine oder ganze Kalender vor Personen im Haushalt. Der Server schickt sie gar nicht erst, auch das Wanddisplay lässt sie weg. In Home Assistant und anderen Kalender-Apps bleibt der Termin sichtbar.
- **Einstellungen:** Suche nach einem Wort wie Ferien, PIN oder Hintergrund und springe direkt an die richtige Stelle.
- **Einkaufsliste:** Tippe auf den Griff eines Artikels und wähle einen anderen Markt. Beim Ziehen erscheinen alle deine Märkte als Ziel. Das klappt auch am Smartphone.
- **Einkaufsliste:** Jeder Supermarkt hat ein eigenes farbiges Kürzel.
- **Kinderdashboard:** Kinder suchen sich ihr Design selbst aus. Für Jüngere gibt es sieben, etwa Weltall, Unterwasser und Dinos & Dschungel, für Teens vier ruhigere. Ein Bild wächst mit jeder erledigten Aufgabe.
- **Erste Schritte:** Nach der Einrichtung führt dich eine Karte auf der Startseite durch das, was für eure Bereiche wichtig ist. Erledigtes wird automatisch abgehakt.
- **Hilfe:** Diese Seite erklären zeigt auf jeder Seite eine kurze Erklärung.

### Verbessert

- **Einkaufsmodus:** Ein farbiges Band zeigt, dass der Modus läuft und wie viele Artikel im Einkaufswagen sind.
- **Einkaufsliste:** Bon scannen, Barcode scannen und Preise sind oben drei gleich große Kacheln.
- **Essensplan:** Schaltflächen haben dieselbe Höhe, seltene Aktionen stehen in einem Menü.
- **Erfolgswelt:** Stufe, Wochenziele, Meilensteine und Missionen haben eine klare Reihenfolge. Die Profiloptionen sind gruppiert.
- **Einstellungen:** Dein Punkteguthaben korrigierst du unter Fortschritt & Hubits statt in der Belohnungswelt.
- **Einstellungen:** Hilfe-Schaltflächen sind kleiner und ruhiger, Schalter stehen auf einer Höhe mit ihrem Text.
- **Einstellungen:** Ein Satz unter jedem Bereich erklärt, was darin steht. Selten Gebrauchtes ist eingeklappt, und Barcodes, Kassenbons, Rückrufe und Wetter haben einen eigenen Bereich.
- **Fahrzeuge:** Eine Anleitung zeigt Schritt für Schritt, wo du den Token von Spritmonitor findest. Danach erscheinen deine Autos von selbst, ohne Suche nach einer Fahrzeug-ID.
- **Statistiken:** Alle Balken einer Karte beginnen und enden an derselben Stelle.
- **Kalender:** Woche, Monat, Liste und Personen haben dieselbe Kopfzeile und dieselben Zeilen für Termine und Aufgaben. Erledigte Aufgaben sind durchgestrichen.
- **Kalender:** Der Monat zeigt schlichte Tageszahlen. Heute ist gefüllt, der gewählte Tag hat einen Ring.
- **Kalender:** Aktualisieren und Importieren sind im Menü neben dem Titel. Die Familienansichten haben eine eigene Reihe.
- **Alle Seiten:** Titel, Einstellungen und die wichtigste Aktion stehen überall an derselben Stelle.
- **Menüs:** Alle Drei-Punkte-Menüs sehen gleich aus und haben ein Symbol je Aktion. In Vorräten, Wartung und Projekten bleibt nur die häufigste Aktion als Knopf sichtbar.
- **Rundgang:** Der Rundgang ist kürzer und zeigt, bei welchem Schritt du bist. Einzelne Themen haben einen eigenen Bereich.
- **Einrichtung:** Der Assistent erklärt, was als Nächstes kommt, und führt direkt zu deinen ersten Schritten.
- **Sprachen:** Rund 95 ältere Texte, die noch auf Englisch erschienen, sind jetzt in alle sieben weiteren Sprachen übersetzt.
- **Lesbarkeit:** Kleine Texte sind am Smartphone größer, Nebentexte im dunklen Leinen-Design heller.
- **Abstände:** Beschriftungen, Felder, Auswahllisten und Knöpfe haben überall denselben Abstand.

### Behoben

- **Aufgaben:** Auf dem Handy bleibt das Drei-Punkte-Menü neben Freigeben und Übernehmen vollständig im Bild.
- **Einkaufsliste:** Die geöffnete Listenauswahl nutzt auf dem Handy die ganze Breite.
- **Kleine Handys:** Namen in der Statistik, Raumnamen und die Schnellknöpfe der Familienprofile brechen nicht mehr mitten im Wort um.
- **Englisch und weitere Sprachen:** Statistik, Aufgabenformular und Aufgaben ohne Person zeigen keinen deutschen Text mehr.
- **Kalender:** Aktualisieren steht nicht mehr doppelt im Menü.
- **Einkaufsmodus:** Das Eingabefeld am unteren Rand wird am Smartphone nicht mehr abgeschnitten.
- **Meldungen:** Kurze Meldungen werden am Smartphone links nicht mehr abgeschnitten.
- **Kinderdashboard:** Knöpfe und Texte haben jetzt genug Kontrast.
- **Aufgaben:** Die Angabe für hohe Priorität ist im Dunkelmodus lesbar.
- **Finanzen:** Filter und Buchung-Schaltfläche passen zum Rest der Seite.
- **Wanddisplay:** Termine richten sich nach der Zeitzone von Home Assistant, auch wenn das Tablet anders eingestellt ist.
- **Einstellungssicherung:** Der automatische Verlauf lädt wieder, wenn ein Update das gespeicherte Format geändert hat. Beschädigte Sicherungen werden weiterhin abgelehnt.

### Technisches

- Neue Module für Wandeditor, Wandinhalte, Markt-Kürzel, Erfolgswelt, Menüs, Kopfzeilen, Kinder-Designs, erste Schritte, Suche in den Einstellungen, Wandkalender, Hintergrundbilder und verborgene Termine.
- Veraltete Planungsdokumente, eine ungenutzte Testseite und eine ungenutzte Datumsauswahl sind entfernt. Die Android-Notizen sind jetzt eine Seite.
- Neue Tests für den Live-Editor mit Maus, Touch und Tastatur, die Guthabenkorrektur, den Kontrast von Kürzeln und Kinder-Designs, die Seitenhilfe, die ersten Schritte, die Übernahme alter Sicherungen, verborgene Termine in allen Rollen, den Wandkalender, Hintergrundbilder und Abstände.
- Neue Texte gibt es in allen neun Sprachen.

## 0.87.2

Plane Aufgaben mit Wetterdaten und prüfe beim Einkauf Bonpositionen und mögliche Rückrufe.

### Neu

- **Einkaufsliste:** Wähle bekannte Supermärkte, ergänze eigene in den Einstellungen und ziehe Artikel zwischen den nach Kategorien sortierten Märkten.
- **Aufgaben:** Prüfe Wetter und Sensorwerte, bestätige einen besseren Termin oder lege Auslöser für Frost, Sturm, Hitze und Starkregen an.
- **Wanddisplay:** Zeige aktive Warnungen aus Home Assistant an.
- **Einkauf:** Nutze auf Wunsch KI für Bonfotos und bestätige Produktzuordnungen je Markt.
- **Vorrat:** Aktiviere Hinweise von lebensmittelwarnung.de für dein Bundesland.

### Verbessert

- **Barcode:** Suche auch nach Kosmetik, Tierfutter und Haushaltsartikeln. Die Quelle bleibt beim Produkt gespeichert.

## 0.87.1

Plane den Einkauf nach Supermarkt und übernimm die Angaben vom Tankbeleg.

### Neu

- **Fahrzeuge:** Füge ein Profilbild und Sensoren aus Home Assistant hinzu.
- **Tankbuch:** Prüfe erkannte Belegdaten und ergänze Reifen, Fahrstil und Ladedaten für Spritmonitor.
- **Einkaufsliste:** Weise jedem Artikel einen Supermarkt zu.

### Verbessert

- **Scanner:** Öffne Kassenbons und Barcodes direkt und lies EAN-Codes auch ohne BarcodeDetector.

### Behoben

- **Aufgaben:** Verschiebe einen Termin unabhängig vom regulären Wochentag innerhalb dieser Woche.
- **Einkaufsmodus:** Die Schaltfläche bleibt oben und die Karten haben mehr Abstand.

## 0.87.0

Plant getrennte Gerichte und verteilt die Vorbereitung auf mehrere Tage.

### Neu

- **Essensplan:** Meal Prep, Auftauen und Beilagen lassen sich als Aufgaben einplanen.
- **Assist:** „Wer isst heute was?“ nennt die zugeordneten Personen.
- **Wanddisplay:** Profile steuern Uhr, Datum und saisonale Effekte.
- **Kalender:** 16 weitere Länder stehen zur Auswahl.

### Verbessert

- **Aufgaben:** Eine Erledigung lässt sich direkt rückgängig machen.
- **Spritmonitor:** Die App-ID ist hinterlegt.

### Behoben

- **Fahrzeuge:** Der Token bleibt beim erneuten Zeichnen des Formulars erhalten.
- **Einkaufsliste:** Mengenfeld und Artikelaktionen sind besser ausgerichtet.
- **Essensplan:** Aktionen lassen Platz für den Gerichtsnamen.

## 0.86.1

Aufgaben können jeden zweiten Tag oder in anderen festen Abständen wiederkehren. Die Vorschau zeigt, wie sich die Auswahl auswirkt.

### Verbessert

- **Wiederholung:** Startdatum, Abstand und Anzahl pro aktiver Woche sind klarer beschriftet. Die Vorschau reagiert auf Änderungen.
- **Aufgaben planen:** Zuteilung und Paketvorlage haben eigene Zeilen mit passenden Schaltflächen.

### Behoben

- **Tagesabstand:** Die Planung behält den gewählten Abstand auch beim Wochenwechsel bei.
- **Meine Aufgaben:** Zwischen Checkliste und nächster Aufgabe bleibt Platz.

## 0.86.0

Jedes Wanddisplay bekommt eine übersichtliche Profilansicht. Die Fahrzeugseite könnt ihr jetzt selbst anordnen.

### Neu

- **Fahrzeuge:** Über das Zahnrad könnt ihr Bereiche verschieben, ausblenden und Widgets ergänzen.

### Verbessert

- **Wandtablet:** Wählt ein Profil aus und bearbeitet Inhalte, Layout, Bildschirmschoner oder Datenschutz direkt. Der Profilwechsel im Wandmodus steht neben dem Ausgang.
- **Erfolgswelt:** Meilensteine zeigen Fortschritt und erreichte Ziele in Karten pro Kategorie.

### Behoben

- **Wanddisplay:** Das Zurücksetzen des Layouts erhält die Inhaltseinstellungen und Filter. PIN-Feld und Aktionen stehen auf einer Linie.
- **Einkauf und Vorräte:** Die Liste nutzt die verfügbare Breite. Bei leeren Vorräten entfällt die freie Spalte.
- **Seiteneditor:** Die runden Symboltasten behalten ihre Form.
- **Formulare:** Mehr Platz zwischen Kalender, Sicherungsaktionen, Rezeptfeldern und Essensplan. Die Aufgabenhistorie lässt Platz für die Ist-Zeit. Gemeinsame Timer haben nur eine Überschrift.

## 0.85.0

Ihr findet gemeinsame Einstellungen und die Anzeige auf diesem Gerät jetzt leichter.

### Neu

- **Einstellungen:** Tippt auf das kleine i für eine Erklärung direkt neben der Option.

### Verbessert

- **Allgemein:** Räume und Module, Termine und Erinnerungen sowie Zugriffsrechte haben eigene Gruppen.
- **Integrationen:** Home Assistant und externe Dienste sind getrennt gruppiert.
- **Geräteeinstellungen:** Anzeige und Navigation haben eigene Überschriften. Die Designauswahl unter Allgemein lässt sich aufklappen.
- **Planung:** Jede Regelkarte nennt die zugehörige Aufgabe.

### Behoben

- **Urlaub & Abwesenheit:** Datumsfelder und Aktionen stehen in gleich breiten Spalten. Nach manueller Eingabe verwendet die Simulation den geänderten Zeitraum.
- **Wandtablet:** Auch in der diskreten Ansicht lassen sich die Navigationseinstellungen aufklappen.

## 0.84.0

Mehr für Kinder, ein Tankbuch fürs Auto und ruhigere Einstellungen: große Bilder für Kinder, die noch nicht lesen, ein geführter Routine-Modus, Foto als Nachweis bei Freigaben, ein Sparglas für Wünsche sowie Fahrzeuge mit Tankbuch und Autowartung.

### Neu

- **Kinderdashboard:** Große Bilder für jede Aufgabe. Ein Tipp auf das Bild liest die Aufgabe vor. In der Darstellung Abenteuer von Anfang an an, pro Gerät umschaltbar mit „Große Bilder“.
- **Routine-Modus:** Aufgaben mit Checklistenschritten öffnen Schritt für Schritt im Vollbild mit großem Bild und dem Knopf „Geschafft!“.
- **Foto als Nachweis:** Aufgaben mit Freigabe können ein Foto verlangen. Es wird im Browser verkleinert, ohne Kameradaten gespeichert, nur der freigebenden Person gezeigt und nach der Freigabe gelöscht.
- **Sparglas:** Jeder Wunsch unter „Mein Taschengeld & Wünsche“ füllt ein Glas mit dem aktuellen Guthaben.
- **Fahrzeuge:** Neues optionales Modul mit Tankbuch pro Auto. Verbrauch von Volltank zu Volltank, Kosten der letzten zwölf Monate, Durchschnittspreis und der Kilometerstand live aus einem Home-Assistant-Sensor.
- **Autowartung:** Ölwechsel, Inspektion, Hauptuntersuchung, Reifen und Bremsflüssigkeit, fällig nach Datum, Kilometern oder beidem. Fällige Punkte erscheinen unter Benachrichtigungen.
- **Spritmonitor:** Optionale Verbindung, die Tankungen von Spritmonitor holt und neue aus Alltagshub dorthin schickt, ohne doppelte Einträge. Der Token bleibt in Home Assistant.
- **Finanzen:** Tankungen lassen sich pro Fahrzeug zusätzlich als Ausgabe in einem deiner Finanzbücher buchen.
- **Schneller Profilwechsel am Wandtablet:** Oben auf deinen Avatar tippen und dein Profil wählen. Wer keine persönliche PIN hat, wechselt mit einem Tipp, alle anderen geben ihre PIN ein. Einschalten unter Einstellungen → Wandtablet → Datenschutz & Bedienhilfen.
- **Gutschrift für die, die es erledigt:** Erledigt das aktive Profil eine Aufgabe, die jemand anderem zugeteilt war, zählen Statistik, Hubits und Belohnungen für die aktive Person. An der Aufgabe steht dann „Erledigt von …“.

### Verbessert

- **Einrichtungsassistent:** Projekte, Finanzen und Fahrzeuge stehen im Modulschritt und starten ausgeschaltet.
- **Einstellungen:** „Fortschritt & Hubits“ erscheint nur, wenn das Fortschrittsmodul an ist. Die An- und Aus-Optionen in den Einstellungen sind jetzt Schalter, auch die Inhalte des Wandtablets.
- **Einstellungen:** Die Mealie-Knöpfe stehen in einer Reihe, „Deaktivieren & Token löschen“ ist als Gefahr markiert, der Essenskalender nutzt die volle Breite und die PIN-Zeile des Wandtablets ist ausgerichtet.
- **Kinder-Rundgang:** Die Übungsmission spricht Kinder an statt den Willkommenstext für Erwachsene zu zeigen.

### Technisches

- Neue Browsertests für Kinderdashboards und Fahrzeuge; Backend-Tests für Foto als Nachweis, Tankbuch, Autowartung und den Spritmonitor-Abgleich. Fahrzeuge sind Teil der Haushaltssicherung.

## 0.83.0

Aufgeräumter Alltag nach einem vollständigen Live-Audit: ruhigere Menüs, ausgerichtete Knöpfe und Fortschritt mit eigenem Bereich.

### Verbessert

- **Müllabfuhr:** Erledigte Abholaufgaben werden 30 Tage nach ihrem Termin automatisch gelöscht, damit die Grenze von 500 Aufgaben nicht volläuft. Wochenverlauf und Statistiken behalten sie.
- **Einstellungen:** Fortschritt hat einen eigenen Bereich „Fortschritt & Hubits“ als übersichtliche Liste statt eines engen Rasters unter Module.
- **Aufgabenmenüs:** „Nachholen“ und „⋯“ öffnen ein kleines Menü neben der Aufgabe. Die Zeile bleibt stehen, ein Klick daneben schließt es, und Überspringen steht bei überfälligen Aufgaben nur noch einmal da.
- **Aufgabenzeilen:** „Nachholen“, der Ziehgriff und „⋯“ haben dieselbe Höhe und stehen auf einer Linie.
- **Hauptnavigation:** Die Menüeinträge sind eine ruhige Liste ohne graue Fläche hinter jedem Eintrag. Lange Namen wie „Küche & Einkauf“ bleiben mit ihrem Pfeil in einer Zeile.
- **Meine Aufgaben und Alle Aufgaben:** Das Zahnrad „Seite anpassen“ steht in der Titelzeile statt allein unter den Knöpfen.
- **Alle Aufgaben:** Erledigte, vergangene Abholaufgaben verschwinden aus der Liste. Einmalige Aufgaben zeigen keine Wochentage mehr, monatliche Wiederholungen heißen „Jeden Monat“ statt „Alle 1 Monate“ und „Nach Erledigung · 1 Woche“ statt „1 Wochen“.
- **Müllabfuhr:** Neue Abholaufgaben übernehmen das Datum am Ende des Kalendertitels nicht mehr, die Aufgabe heißt dann „Müll bereitstellen: Biotonne“.
- **Startseite:** Die Öffnen-Knöpfe der Karten sind 44 px groß und haben die feine Kontur. „Essen planen“ hat keine graue Fläche mehr.
- **Einkaufsliste:** Liegt alles im Einkaufswagen, entfällt der große Block „Alles erledigt“. Die Zähler zeigen es bereits.
- **Leere Seiten:** Projekte, Hauswartung und Inventar blenden Suche und Filter aus, solange es nichts zu finden gibt.
- **Schnelle Aufgabe:** Fälligkeit und Räume sehen aus wie die anderen Felder.
- **Haushaltsmitglieder:** Profilbild, „Profilbild entfernen“, das Namensfeld und sein Löschknopf stehen auf einer Linie, die Felder haben wieder Abstand.
- **Startseite anpassen:** Zahnrad und Entfernen-Knopf sind wieder rund, das × steht mittig.
- **Finanzen:** Der zweite Knopf „Buchung“ hat die feine Kontur wie andere Nebenschaltflächen.
- **Inventar:** „Gerätekosten und Dokumente“ steht unter dem Seitentitel.

### Behoben

- **Startseite:** Die Begrüßung sagt nicht mehr „Keine offenen Aufgaben“, wenn eine Aufgabe überfällig ist.
- **Erfolgswelt:** „1 Hubit“ statt „1 Hubits“, und die Regel der gemeinsamen Missionen ist eine kurze Zeile.
- **Familienkarte:** „1 offene Aufgabe heute“ statt „1 offene Aufgaben heute“.

### Technisches

- Screenreader-Beschriftungen nennen die Aufgabe bei „Nachholen“, „Weitere Aktionen“ und „Ist-Zeit erfassen“.
- Neuer Browsertest für Aufgabenmenüs, Begrüßung, Aufgabenliste und Seitenköpfe; Übersetzungen der neuen Texte in allen neun Sprachen.

## 0.82.1

Ruhigere Seiten: leichtere Schaltflächen, ein aufgeräumter Kalender und klarere Aufgaben- und Fortschrittsseiten.

### Verbessert

- **Schaltflächen:** Nebenaktionen haben jetzt eine feine Kontur statt einer grauen Fläche. Die gefüllte Schaltfläche bleibt die Hauptaktion.
- **Kalender:** Im Umschalter bleiben nur Woche, Monat und Liste. Nach Quelle, Personen, Freie Zeit, Fahrdienste und Aufgaben planen liegen unter Filter → Weitere Ansichten. Aktualisieren und Kalender verwalten stecken in einem Drei-Punkte-Menü, nächste Ferien und Feiertage stehen in einer ruhigen Zeile.
- **Meine Aufgaben und Alle Aufgaben:** Alle Aktionen stehen in einer Zeile, + Aufgabe zuletzt. Der Knopf zu Alle Aufgaben heißt wieder Alle Aufgaben, der Knopf zu den Planungseinstellungen heißt Planungsregeln.
- **Überfällige Aufgaben:** Ein kleiner Knopf Nachholen ersetzt das große Rückstand.
- **Aufgaben planen:** Die Reiter laufen in einer Zeile, das Fenster schließt mit einem ×, die Hauptaktion ist gefüllt.
- **Hilfe & Tutorials:** Der veraltete Rundgang Neu in 0.79.1 ist weg. Was sich je Version ändert, steht weiter im Changelog.
- **Meilensteine & Verlauf:** Nächster Erfolg und Erfolgsserie stehen als zwei Kacheln, Meilensteine, Gutschriften und Verlauf öffnen sich als aufgeräumte Liste.

### Behoben

- **Einstellungen:** Der Block Fortschritt unter Module zeigt keinen störenden Rahmen mehr um seine Felder.

### Technisches

- Übersetzungen der neuen Texte in allen neun Sprachen.

## 0.82.0

Eine kleine Möglichkeit, Alltagshub bekannter zu machen: ein Stern auf GitHub, direkt aus den Einstellungen.

### Neu

- **Alltagshub unterstützen:** Unter Einstellungen → Allgemein kannst du Alltagshub jetzt einen Stern auf GitHub geben. Darunter führen Weitere Möglichkeiten zu Feedback, Fehlermeldungen, Buy Me a Coffee und GitHub Sponsors.
- **Startseite:** Nach einigen Wochen aktiver Nutzung bittet ein einmaliger Hinweis um einen Stern. Nein, danke blendet ihn dauerhaft aus. Er wiederholt sich nicht, bringt keine Hubits und erscheint weder in Kinderansichten noch auf dem Wandtablet.

### Verbessert

- **README:** Kurze Antworten auf häufige Fragen, ein Sterne-Badge und Schnelllinks zur Installation.

## 0.81.9

Ein gründlicher Durchgang durch alle Seiten auf Handy, Tablet und Desktop: ruhigere Layouts, klarere Beschriftungen und Schaltflächen, die einzeilig bleiben.

### Verbessert

- **Kalender:** Die Familienplanung öffnet sich als eigene Zeile mit einzeiligen Auswahlknöpfen, der Filter bleibt oben.
- **Kalender:** Der Filter beginnt mit der Suche, nutzt kurze Bezeichnungen mit „Alle“ als erster Auswahl, hebt Anwenden hervor und zeigt keinen Erklärtext mehr.
- **Kalender:** Tage ohne Einträge sehen aus wie die übrigen Tage statt wie eine lose Überschrift.
- **Wanddisplay:** Bildschirmschoner, Datenschutz und Kiosk-PINs stehen zuerst, danach die Profile mit einem kompakten Knopf „+ Profil“. Eingeklappte Bereiche sind schlanker.
- **Einstellungen:** Die Speicherleiste zeigt „Änderungen speichern“ einzeilig und verdeckt den letzten Bereich nicht mehr.
- **Seiten:** Zusatzwerkzeuge wie „Aufgaben planen“ oder „Bon, Scanner und Preise“ stehen unter dem Seitentitel statt darüber.
- **Willkommen:** „Tour starten“ nutzt auf dem Handy die volle Breite, die anderen Knöpfe teilen sich die nächste Zeile.
- **Fortschritt:** Der Hubits-Verlauf beginnt mit der ersten aufgezeichneten Woche statt leere Wochen und Jahre aufzulisten.
- **Haushaltsmitglieder:** Abwesenheiten heißen „1 Abwesenheit“ oder „Keine Abwesenheiten“.
- **Schaltflächen:** Essensplan, KI-Vorschläge, Statistiken und saisonale Dekoration zeigen ihre Beschriftung einzeilig.
- **Sprachen:** Rund 1.500 Texte, die noch auf Englisch erschienen, sind jetzt auf Französisch, Niederländisch, Polnisch, Dänisch, Spanisch, Italienisch und Schwedisch übersetzt.
- **Projekte:** Die Seite heißt wie in der Navigation Projekte, der Hinweis in Alle Aufgaben ist kürzer.

### Behoben

- **Meine Aufgaben:** Erledigte Aufgaben stehen nicht mehr über den heutigen, wenn das Seitenlayout früher gespeichert wurde. Neue Seitenbereiche behalten in einem gespeicherten Layout ihren natürlichen Platz.
- **Einstellungen:** Pfeile zum Aufklappen sind Symbole statt eines „v“.
- **Englisch:** Die Beispiele für Geräteverknüpfungen und die Homeoffice-Tage im Aufgabeneditor erschienen auf Deutsch.
- **Sprachen:** Nach einem Update lädt der Browser die neuen Übersetzungen statt eines älteren, zwischengespeicherten Wörterbuchs.

### Technisches

- Neu: docs/VERSIONING.md und tools/bump-version.py, das die Version in allen ausgelieferten Dateien setzt und prüft, ob sie übereinstimmt.
- Neues Werbebild für die Fortschrittsfunktionen in README und Marketplace.
- Veraltete Roadmaps, Audits und Checklisten, ein ungenutztes Übersetzungsskript und alte Screenshot-Kopien aus dem Repository entfernt.

## 0.81.8

Plane wiederkehrende Haushaltsaufgaben in flexiblen Kalenderintervallen.

### Neu

- **Aufgaben:** Wiederhole Aufgaben alle X Monate, Quartale oder Jahre, nach festem Rhythmus oder nach Erledigung.

### Verbessert

- **Demo:** Probiere flexible Kalenderintervalle mit lokalen Beispielaufgaben aus.

### Technisches

- Regressionstests für Kalenderintervalle, Monatsenden und Schaltjahre ergänzt.

## 0.81.7

Wechsle im Kalender direkt zwischen vier Ansichten und grenze Aufgaben und Termine gemeinsam ein. Mit optionalen Missionen könnt ihr euch Ziele setzen und eure Fortschritte verfolgen.

### Neu

- **Fortschritt:** Wähle Minimal, Motivation oder Family Game oder schalte den Bereich aus. Erfolge, Missionen, saisonale Vorschläge, Wochenserien und freiwillige Vergleiche kannst du auch separat abschalten.
- **Profil:** Verfolge deine Hubits, dein Alltagslevel und deine Meilensteine.
- **Haushalt:** Sieh in Family Game eure gemeinsame Stufe und dokumentierte Erfolge.
- **Erfolgsserie:** Wähle tägliche, wöchentliche oder monatliche Ziele, pausiere bei Bedarf und nutze optional eine Kulanzregel.
- **Routinenserien:** Verfolge Erfolge wiederkehrender Aufgaben anhand der gespeicherten, eingeplanten Wochen.
- **Missionen:** Vereinbare ein persönliches oder gemeinsames Aufgabenziel mit einem Zeitraum und optionalem Raum.
- **Saison:** Aktiviere lokale Missionsvorschläge und wähle separat, ob Feiertage dazugehören.
- **Startseite:** Wähle aus neun zusätzlichen Widgets für Fortschritt und Belohnungen.
- **Kinderdashboard:** Zeige in Family Game den eigenen Fortschritt und gemeinsame Einladungen.
- **Home Assistant:** Gib Haushaltsstufe, Erfolgsserie und Anzahl freigegebener gemeinsamer Missionen auf Wunsch über den vorhandenen Wochen-Hubits-Sensor und Ereignisse frei.
- **Hubits:** Wähle einen festen Hubits-Wert pro Aufgabe oder behalte die zeitbasierte Wertung.
- **Hubits:** Bündelt die Zeit kurzer Aufgaben je Person und Tag vor dem Runden.
- **Hubits:** Rechnet auf Wunsch je 25 % zusätzliche Zeit für hohe Priorität und Vertretung an.
- **Hubits:** Erhöhe auf Wunsch den Hubits-Bedarf je weiterer Stufe und berücksichtige vereinbarte Schwierigkeit und Verantwortung bei der Wertung.
- **Meilensteine:** Sieh im Profil, was du erreicht hast, und wähle ein Abzeichen zum Hervorheben.
- **Profilbilder:** Wähle ein freigeschaltetes lokales Symbol oder dein bisheriges Foto.
- **Verlauf:** Prüfe Hubits und Punkte für bis zu 100 eigene erledigte Aufgaben.
- **Zielvorschläge:** Erhalte passende Wochenzielvorschläge aus offenen Aufgaben, Routinen und aktiven gemeinsamen Haushaltsmodulen, ohne KI.
- **Missionen:** Ersetze eine laufende persönliche Mission und behalte die alte im Verlauf.
- **Missionen:** Nutze auch erfasste Koch-, Planungs-, Vorrats- und Wartungsaktivitäten als Ziel.
- **Belohnungen:** Lege Art und Gültigkeitszeitraum einer Belohnung fest.
- **Vereinbarte Belohnungen:** Weise verknüpften Erwachsenenkonten Angebote zu, fordere optional eine Freigabe und ziehe Anfragen vor der Punktebuchung zurück.
- **Einkaufserfolge:** Eine abgeschlossene Einkaufsliste erfasst einen gemeinsamen Erfolgstag, ohne Artikel oder Mengen zu speichern.
- **Rückmeldungen:** Aktiviere auf Wunsch dezente Hinweise in der App und konfiguriere Ruhezeiten.
- **Home Assistant:** Gib persönliche Erfolgsmeldungen separat für Automationen frei.
- **Automationen:** Erstelle YAML-Vorlagen für optionale Companion-App-Meldungen und Lichtszenen bei Haushaltsmeilensteinen, ohne automatisch Automationen anzulegen.

- **Erfolgswelt:** Hubits ersetzen den bisherigen Begriff XP. Ihr vorhandener Wert bleibt erhalten und ist von einlösbaren Belohnungspunkten getrennt.
- **Hubits-Boni:** Vereinbart optional einen Bonus für Wochenziele und Erfolgsserien. Gutschriften sind nachvollziehbar und unabhängig von Belohnungspunkten.
- **Alltagslevel:** Legt Titel und Schwellen zentral in Deutsch und Englisch fest.
- **Missionen:** Wähle Tag, Woche, Monat, Saison oder einen Zeitraum bis 366 Tage. Adminpersonen können einen gemeinsamen Bonus und individuelle, wiederholbare Meilensteinabzeichen festlegen.
- **Vorräte:** Bestätige eine Inventur nach Prüfung aller Bestände des gewählten Lagerorts.
- **Essensplan:** Erfasse vollständig geplante Wochenmenüs und bestätige tatsächlich verwendete Reste.
- **Meilensteine:** Erfasse Morgen- und Abendroutinen, Kochaktivitäten, Inventuren und belegte Projekte sowie vollständig erledigte Raumwochen und erreichte Wochenziele, auch nach Archivierung. Private Finanzmeilensteine bleiben im eigenen Haushaltsbuch.
- **Belohnungswelt:** Verteile ein gemeinsames Katalogangebot an ausgewählte Mitglieder mit getrennten Guthaben und Freigaben.
- **Profile:** Löse kosmetische Avatar-Elemente oder einen Profilrahmen ein. Kinder sehen ihre eigenen Einladungen und können freigeschaltete Avatare wählen. Die Demo zeigt das produktive Kinderdashboard mit fiktiven Daten.
- **Saison:** Wähle die erlaubten saisonalen Missionsvorschläge einzeln.
- **Benachrichtigungen:** Aktiviere neutrale Erfolgsmeldungen über deinen vorhandenen Companion-App-Erinnerungsdienst.

### Verbessert

- **Kalender:** Wechsle zwischen Woche, Monat, Liste und Nach Quelle.
- **Familienplanung:** Öffne Personen, gemeinsame Aufgabenplanung, freie Zeit und Fahrdienste in einem Menü.
- **Filter:** Prüfe die Auswahl für Aufgaben und Termine vor dem Anwenden oder verwirf sie.
- **Kalender:** Ansichten und Filter stehen immer über der Datumsnavigation. Verwaltung und Aktualisierung liegen in allen Ansichten im Seitenkopf; Import und neuer Termin ergänzen Monats- und Familienansichten.
- **Kalender:** Leere Tage belegen auf Smartphones nur eine kompakte Zeile, damit geplante Einträge stärker auffallen.
- **Feiertage:** Regionale Hinweise benötigen weniger Platz.
- **Belohnungen:** Archiviere Angebote und stelle sie wieder her.
- **Guthaben:** Korrigiere als berechtigte Adminperson Guthaben mit Begründung, auch für verknüpfte Mitglieder in der Benutzerverwaltung.
- **Statistik:** Vergleiche zusätzlich die letzten drei Kalenderjahre nach Wochenbeginn.
- **Hilfe:** Tour und FAQ erklären Filter, Hubits und Missionen.
- **Monat:** Wähle im Sieben-Tage-Raster ein Datum, um Termine und gespeicherte Aufgaben darunter zu sehen, auch ohne Kalenderintegration.
- **Listenansichten:** Sieh berechtigte Aufgaben neben Terminen, auch in der Gruppierung nach Kalenderquelle.
- **Missionen:** Neu erledigte Aufgaben zählen anhand des tatsächlichen Abschlusstages, auch nachgeholte Aufgaben.

### Behoben

- **Kalender:** Die Familienplanung behält ihren Menüzustand beim Neuzeichnen.
- **Tastatur:** Nach dem Ansichtswechsel bleibt der Fokus auf der gewählten Ansicht.

### Technisches

- **Sicherung:** Erhält Belohnungsanfragen und zieht beim Wiederherstellen offene Anfragen zurück, um doppelte Freigaben zu vermeiden.
- **Migration:** Neue Ausführungen trennen Hubits von einlösbaren Punkten. Bisherige Bruttowerte bleiben erhalten.
- **Sicherung:** Die vollständige Sicherung enthält Missionsdaten und Fortschrittsoptionen.
- **Archiv:** Erhält Routineidentitäten und erfasste Abschlusstage; ältere Einstellungssicherungen bleiben wiederherstellbar.
- **Prüfungen:** Parallele Einlösungen und wiederholte Aufgabenabschlüsse werden zusätzlich getestet.

## 0.81.6

Plant Termine, Aufgaben und Mahlzeiten gemeinsam. Übernehmt Einkäufe nach der Prüfung und behaltet die Kosten eurer Geräte und Projekte im Blick.

### Neu

- **Familienkalender:** Monat und Personenspalten zeigen gemeinsame Termine, freie Zeiten und Fahrdienste.
- **Familienkalender:** Erstellt, ändert und löscht Termine in unterstützten HA-Kalendern. Verschiebt Termine per Drag-and-drop und bearbeitet einzelne Wiederholungen.
- **Terminimport:** Prüft Entwürfe aus Einladungen, Nachrichten, Bildern und PDFs vor dem Speichern.
- **Dashboard:** Acht native, lesende Karten mit visuellem Editor ergänzen bestehende Home-Assistant-Dashboards.
- **Aufgaben:** Wählt Zeitfenster und auf Wunsch eine zweite Person zur Freigabe.
- **Aufgaben:** Nutzt einen gemeinsamen Eingang, Pakete, Mehrfachaktionen und Dateianhänge.
- **Aufgaben:** Verknüpft externe HA-Aufgabenlisten und gleicht den Erledigungsstatus in beide Richtungen ab.
- **Familienkreise:** Teilt Kontakte, Nachrichten mit Lesebestätigung und Countdowns mit ausgewählten Personen. Verschlüsselt Dokumente und begrenzt Gastzugriffe zeitlich.
- **Kinderdisplay:** Zeigt Aufstehzeit, Morgenroutine und Abendroutine für ein Kind.
- **Einkauf:** Prüft erkannte Bonpositionen und übernehmt Mengen und Preise. Die lokale Fotoerkennung benötigt Tesseract.
- **Einkauf:** Erfasst mehrere Katalogprodukte hintereinander und vergleicht geschätzte Einkaufssummen nach Supermarktprofil.
- **Vorräte:** Zählt Chargen je Lagerort, bucht Teilmengen um und prüft Bewegungen und entsorgte Mengen.
- **Essensplan:** Stimmt über Gerichte ab und plant mit Restportionen, Packungsgrößen, Kochzeit und Einkaufsbudget.
- **Rezepte:** Lest mehrere Links ein, exportiert einzelne Rezepte als Schema.org JSON-LD und druckt Rezepte und Wochenpläne.
- **Inventar:** Hinterlegt Geräteunterlagen, Kaufpreise, Wartungskosten und Dienstleister. Setzt passende Ersatzteile auf die Einkaufsliste.
- **Finanzen:** Verfolgt gemeinsame Projektbudgets und vergleicht Einnahmen, Ausgaben und Monatsstände mit dem Vorjahr.
- **Finanzen:** Übertragt bestätigte Einkäufe optional ins Haushaltsbuch oder ordnet ihnen nach Prüfung einen Bankumsatz zu.

### Verbessert

- **Einkaufsmodus:** Offene lokale Ergänzungen und Häkchen bleiben im selben Browserprofil nach dem Schließen erhalten. Konflikte werden angezeigt.
- **Aufgabenplanung:** Kalenderbelegungen fließen in die Verteilung ein. Begründungen und Abhängigkeiten über mehrere Wochen sind einsehbar.
- **Vorräte:** Der automatische Nachkauf berücksichtigt überschrittene Mindesthaltbarkeitsdaten, ohne Lebensmittel zu entsorgen.
- **Wochenvorlagen:** Geplante Restportionen bleiben mit dem zugehörigen Gericht der neuen Woche verbunden.

### Technisches

- **Sicherung:** Vollständige Sicherungen enthalten auch Aufgabenanhänge, Geräteunterlagen und Bewegungen. Private Haushaltsbücher behalten ihren eigenen Export.

## 0.81.5

Plane persönliche und gemeinsame Abwesenheiten und lege fest, wie überfällige wiederkehrende Aufgaben behandelt werden.

### Neu
- **Abwesenheiten:** Zeitraum für einzelne Personen oder den gesamten Haushalt in einem Kalender auswählen.
- **Abwesenheiten:** Änderungen an Wochenplänen vor dem Speichern simulieren.
- **Aufgaben:** Überfällige wiederkehrende Aufgaben offen lassen, verschieben, neu verteilen oder überspringen.

### Verbessert
- **Demo:** Abwesenheiten und Rückstandsregeln mit lokalen Beispieldaten ausprobieren.
- **Rundgang:** Abwesenheitsplanung und überfällige Aufgaben kennenlernen.

### Technisches
- Automatische Planung außerhalb des Home-Assistant-Event-Loops ausführen.
- Identität verschobener Aufgaben bei der Neuplanung erhalten.
- Regressionstests für Rückstandsverarbeitung und schreibgeschützte Abwesenheitssimulation ergänzen.
- Kalenderauswahl und Demo-Bedienung in beiden Sprachen und Browsern testen.

## 0.81.4

Aufgaben können mehreren Räumen zugeordnet werden. Die Bedienung auf kleinen Bildschirmen wird übersichtlicher, Kalender aus Home Assistant lassen sich direkt in den Integrationen auswählen.

### Neu
- **Aufgaben:** Mehrere Räume pro Aufgabe auswählen, anzeigen und filtern, ohne die Aufgabe mehrfach zu planen.

### Verbessert
- **Aufgaben:** Deutlichere Schaltfläche für die Bibliothek, kompakte Checklisten mit Fortschrittsanzeige und einheitliche Abstände bei der Planung.
- **Integrationen:** Home-Assistant-Kalender direkt auswählen und kategorisieren, ohne einen anderen Einstellungsbereich zu öffnen.

### Behoben
- **Einstellungen:** Die mobile Bereichsauswahl zeigt nur noch einen Richtungspfeil.

### Technisches
- Bestehende Einzelraum-Zuordnungen und Sicherungen bleiben kompatibel.

## 0.81.3

Die Einstellungen behalten beim Bearbeiten die aktuelle Position. Einkauf und Kalender benötigen auf dem Smartphone weniger Platz, unveränderte Profilbilder werden wiederverwendet.

### Verbessert
- **Einstellungen:** Ungespeicherte Änderungen verwerfen, ohne den gewählten Einstellungsbereich zu verlassen.
- **Einkaufsliste:** Einkaufsreihenfolge und Listenverwaltung in der Listenauswahl; optionale KI-Übernahme bei der Listeneingabe, Statistik bei den Produkten.
- **Kalender:** Kalenderverwaltung und Aktualisierung in einer kompakten Zeile.

### Behoben
- **Einstellungen:** Änderungen an Feldern setzen die Scrollposition im selben Einstellungsbereich nicht mehr zurück.
- **Rundgang:** Überschriften behalten den barrierefreien Fokus ohne unerwünschten grünen Rahmen.

### Technisches
- Unveränderte gespeicherte Profilbilder bei Planungsänderungen wiederverwenden; neue und geänderte Bilder weiterhin prüfen.
- Regressionstests für Verwerfen, Scrollposition, kompakte Einkaufsbedienung und Rundgangfokus.
- Parsing und Abgleich externer Rezept- und Vorratsimporte in Hintergrund-Threads verlagert; Mealie-Antworten begrenzt.

## 0.81.2

Home Assistant bleibt während der Verarbeitung von Kontoauszügen und Änderungen an der Haushaltsplanung ansprechbar. Direkte Dienstaufrufe berücksichtigen jetzt die Zugriffsbeschränkungen des Haushalts.

### Behoben
- **Kalender:** Die Verfügbarkeit nutzt die bereits aufgelöste Zeitzone von Home Assistant, ohne Zeitzonendateien im Event Loop zu laden.
- **Finanzen:** Vorschau und bestätigter Import von Kontoauszügen laufen im Hintergrund, ohne den Event Loop von Home Assistant zu blockieren.
- **Aufgaben:** Beim Anlegen von Aufgaben und Abwesenheiten sowie bei Abholaufgaben werden Profilbilder nicht mehr im Event Loop verarbeitet.
- **Home-Assistant-Aktionen:** Eingeschränkte Konten können die Zugriffsbeschränkungen nicht mehr über direkte Aufgaben- oder Einkaufsaktionen umgehen.

### Technisches
- Regressionstests für die Executor-Aufrufe, Zeitzonen und Aktionsberechtigungen.

## 0.81.1

Die Haushaltsverwaltung liegt jetzt in eigenen Einstellungsbereichen statt in den täglichen Ansichten. Einkauf, Kalender, Essensplan und Ziele sind auf kleinen Bildschirmen übersichtlicher.

### Verbessert
- **Einstellungen:** Externe Verbindungen, KI und einmalige Tandoor- und Grocy-Importe zentral unter Integrationen verwalten.
- **Datensicherung:** Die persönliche Ansicht in den Einstellungen sichern; ohne Adminrechte in den Geräteeinstellungen.
- **Einkaufsliste:** Supermarktprofile in den allgemeinen Einstellungen verwalten und die Einkaufsreihenfolge direkt in der Liste auswählen.
- **Kalender:** Kalenderquellen in den Einstellungen verwalten; Aktualisierung und Einstellungszugang bleiben im Kalender.
- **Essensplan:** Mahlzeitentitel bleiben lesbar, Aktionen passen sich auf Smartphones der verfügbaren Breite an.
- **Punkte und Ziele:** Gemeinsame Ziele, Beteiligung und persönliche Belohnungspunkte klarer unterscheiden.

### Behoben
- **Mobil:** Aufgabenfilter, Formularbeschriftungen und Touch-Bedienflächen verbessern.
- **Einstellungen:** Supermarktverwaltung im Haushaltsbereich einsortieren und die Kalendergruppe direkt öffnen.

### Technisches
- **Tests:** Browser-Testabdeckung für die Einstellungsstruktur und verschobene Bedienelemente aktualisieren.
- **Dokumentation:** Beide Anleitungen und die Versionsstände von Integration und Android-Kandidat abgleichen.

## 0.81.0

Organisiere euren Haushalt mit flexibler Aufgabenverteilung, erweiterten Wanddisplays und besser vernetzten Küchen-, Familien- und Finanzfunktionen. Die Bedienung wird auf kleinen und großen Geräten übersichtlicher.

### Handlungsbedarf
- **Assist:** Nutze ein authentifiziertes Konto und bestätige Aufgabenerledigungen im selben Gespräch. Anonyme Sprachzugriffe entfallen.

### Neu
- **Wanddisplay:** Konfiguriere individuelle Tablet-Profile, Sichtbarkeit, Reihenfolge und Größen der Widgets sowie Wetterquellen.
- **Wanddisplay:** Nutze Bild-, Video-, Kamera- oder unterstützte Website-Bildschirmschoner mit Uhr, Terminen und konfigurierbaren Schnellaktionen.
- **Personen:** Ergänze lokale Profilbilder für Haushaltsmitglieder mit Initialen als Rückfalloption.
- **Datenschutz:** Sperre die Wandansicht per PIN, blende Termindetails aus und melde dich als Haushaltsperson an, ohne Home-Assistant-Berechtigungen zu erweitern.
- **Barrierefreiheit:** Passe Textgröße, Kontrast, Hintergrund, Transparenz und Animationen an, einschließlich E-Ink-Modus.
- **Aufgaben:** Verteile Aufgaben anhand von Rotation, freiwilligem Aufgabenpool, Fähigkeiten, Vertretungen und Verfügbarkeit. Prüfe Umverteilungsvorschläge vor der Übernahme.
- **Aufgaben:** Lege Abhängigkeiten innerhalb einer Woche, Geräteauslöser und Erinnerungen bei Überfälligkeit fest.
- **Rezepte:** Verwalte strukturierte Zutaten, Tags, Kochbücher, Bewertungen, Kommentare, Nährwertquellen, Allergenangaben und persönliche Kochnotizen.
- **Kochmodus:** Nutze parallele Timer, schrittbezogene Timervorschläge, optionale Sprachbefehle und bestätigte Vorratsabbuchungen samt Kochhistorie.
- **Essensplan:** Plane Vorkochen und Restemahlzeiten, fixiere Gerichte, berechne übrige Vorschläge neu und nutze die Monatsübersicht.
- **Einkaufsliste:** Verfolge erfasste Katalogpreise und beschränke authentifizierte Gastzugänge auf eine Einkaufsliste.
- **Vorräte:** Prüfe zusammengefasste Bestände, Gefrierchargen, Einfrierdaten und gezielt angelegte Auftauerinnerungen.
- **Familie:** Nutze gemeinsame Pinnwände, geplante Lerntage, Verfügbarkeitsübersichten, optionale Hilfeanfragen für Kinder und lokale Vorlesefunktionen.
- **Familie:** Lege gemeinsame Ziele und Belohnungen sowie optionale individuelle Aufgabenpunkte fest und verknüpfe unterstützte Schulkalender über Home Assistant.
- **Finanzen:** Teile gebuchte Ausgaben auf, erfasse Ausgleichszahlungen und prüfe mögliche Fixkosten sowie sechs Monate geplanter Geldflüsse.
- **Inventar:** Erfasse Ersatzteile, Verbrauchsmaterial, Haustierprotokolle und Erinnerungen und finde Kennungen über unterstützte QR- oder NFC-Leser.
- **Hauswartung:** Konfiguriere Sensorschwellen mit passenden Einheiten und prüfe vorgeschlagene Wartungsintervalle.
- **Home Assistant:** Prüfe externe To-do-Importe, Kalenderanzahlen und optionale lesende MCP-Werkzeuge; nutze Assist für lokale Wochenübersichten und bestätigte Aufgabenerledigungen.
- **Import:** Importiere Paprika- und Tandoor-Rezeptarchive, übernimm optional Mealie-Bilder und prüfe lesende Tandoor- und Grocy-Importe.
- **Datensicherung:** Stelle Einstellungen aus dem lokalen Verlauf, persönliche Startseitenlayouts, sichere Wanddisplay-Einstellungen und separat gesicherte Profilbilder wieder her.
- **Hilfe:** Durchsuche lokale FAQ und nutze Schritt-für-Schritt-Antworten mit passenden Tutorials.

### Verbessert
- **Navigation:** Lies lange Menübeschriftungen leichter und erkenne den Tastaturfokus deutlicher.
- **Startseite:** Sieh den Tagesfortschritt kompakt ohne doppelte Anzeige offener Aufgaben.
- **Aufgaben:** Wähle die Zuständigkeit direkt bei der Schnellanlage; Datum, Zuständigkeit und Aufwand bleiben im Detailformular sichtbar.
- **Kalender:** Nutze eine kompakte Leiste mit Terminansichten und Anzahl aktiver Filter.
- **Rezepte:** Finde Ergebnisse vor Verwaltungsfunktionen und skaliere unterstützte US- und UK-Einheiten, ohne mehrdeutige Mengen zu verändern.
- **Essensplan:** Berücksichtige Ausschlüsse der Mitessenden, Vorratsdaten, fixierte Gerichte, Zeit und Budget bei Planungsvorschlägen.
- **Vorräte:** Berechne Nachfüllbedarf über kompatible Chargen hinweg und bündle zusätzliche Lagerfelder.
- **Einkaufsliste:** Verwirf widersprüchliche Offline-Änderungen, ohne neuere Bearbeitungen zu überschreiben.
- **KI-Assistent:** Prüfe kompakte Tages- und Siebentagesvorschläge nach ausdrücklicher Zustimmung.
- **Einstellungen:** Finde Alltagseinstellungen zuerst und Löschfunktionen am Ende.
- **Finanzen:** Unterscheide gebuchten und geplanten Saldo, vergleiche Kategorien mit dem Vormonat und filtere Buchungen einfacher.
- **Demo:** Weise Beispielaufgaben Alex, Sam oder Mia zu und nutze einen gemeinsamen Personenfilter auf Startseite und Aufgabenseiten.

### Behoben
- **Hauswartung:** Setze veraltete Zählerbasen bei geänderten Schwellen oder fehlenden Messwerten zurück.
- **Datensicherung:** Erhalte bestehende Daten und Medienverweise bei fehlgeschlagener Wiederherstellung und unterscheide erfolgreiche Wiederherstellung von späteren Aufräumfehlern.

### Technisches
- **Qualität:** Ergänzte Regressionstests für Berechtigungen, Aufgabenverteilung, Datenwiederherstellung und mobile Bedienung.
- **Finanzen:** Centgenaue Berechnungen und zusätzliche Zugriffsprüfungen.

## 0.80.0

Aufgaben können sich nach der Erledigung wiederholen, eine neue Kachel führt zurück zu Home Assistant, und Mahlzeiten aus einem externen Kalender erscheinen jetzt überall.

- **Wiederholung nach Erledigung:** Eine Aufgabe kann eine feste Anzahl Tage, Wochen oder Monate nach der letzten Erledigung wieder fällig werden, zum Beispiel Filter wechseln. Wird sie später erledigt, verschiebt sich die nächste Fälligkeit mit.
- **Home-Assistant-Kachel:** Ein neues Widget öffnet ein gewähltes Home-Assistant-Dashboard, praktisch für Wandtablets im Kiosk-Modus. Mehrere Kacheln für mehrere Dashboards sind möglich.
- **Externer Essenskalender:** Mahlzeiten aus einem verknüpften Kalender wie Mela erscheinen jetzt auch im Widget Essensplan und im Wandmodus, und das Widget Hinweise meldet keine fehlende Mahlzeit mehr, wenn der Kalender eine enthält.
- **Behoben:** Konten, die als Wandanzeige eingerichtet sind, sehen wieder die aktuelle Versionsnummer.
- **Anleitung:** Beide Anleitungen beschreiben jetzt Geräte als Zuständige, die Wiederholung nach Erledigung und die Home-Assistant-Kachel.

## 0.79.3

- Das Integrationsmanifest nennt jetzt die Home-Assistant-Kategorie „Produktivität & Information“, damit der Marketplace Alltagshub richtig einordnet.

## 0.79.2

- Das globale Plus-Menü öffnet dieselbe Aufgabenerfassung wie der Aufgabenbereich, einschließlich Wiederholung und Details.
- Der Kalenderfilter unterscheidet wieder korrekt zwischen Personen und Räumen.

## 0.79.1

- Audit R3: sichere Automationsabschlüsse, klarere Tagesübersicht und Kontexthilfe, mobile Formulare und Tablet-Navigation.
- Aufgaben mit Startdatum, mehreren Terminen pro Woche, flexibler Monatsverteilung und Haushaltsurlaub.
- Geräte als Zuständige mit getrenntem menschlichem Aufwand und Maschinenlaufzeit; wiederherstellbares Rückstandsarchiv.
- Demo-Navigation, Schnellanlage und Designvorschau verbessert; Kalenderabstände, Vorräte, Eingabeprüfung und Rezeptsuche überarbeitet.

## 0.79.0

- Geführte Rundgänge direkt auf der bestehenden Oberfläche: Spotlight, Fortschritt, Zurück, Überspringen und Fortsetzen.
- Tutorial-Zentrale auf der Startseite, unter Einstellungen und im Drei-Punkte-Menü; kontextbezogene Hilfe und Rundgang für neue Funktionen.
- Sichere Übungen mit lokalen Beispieldaten, ohne Änderungen an Aufgaben, Einkauf, Finanzen, KI oder Punkten. Fortschritt und Abschlussabzeichen werden pro Konto und Rolle im Browser gespeichert.
- Modultouren berücksichtigen aktivierte Funktionen und Berechtigungen; eigene Kinder-Mission, angepasste Teen-Darstellung und Texte in neun Sprachen.

## 0.78.1

- Mobiler Kopfbereich: Hell/Dunkel bleibt direkt erreichbar.
- Kalender: ein Aufklappindikator pro Filter, getrennte Aufgaben- und Terminfilter und eine ruhige Auswahl der Terminansicht.
- Kennzahlen und Punkte: gleich hohe Karten und ausgerichtete Werte, unabhängig vom Fortschrittsbalken.
- Essensplan: dezenter Schalter für vergangene Tage, nur wenn vergangene Tage vorhanden sind.

## 0.78.0

Neue Aufgaben lassen sich direkt mit einem beliebigen Fälligkeitsdatum anlegen. Aufgabenmeldungen unterscheiden Anlegen, Löschen, Erledigen und Wiederöffnen; die Rückkehr zur Herkunftsseite bleibt erhalten. Seiteneinstellungen sind über ein Zahnrad am Seitentitel erreichbar. Auf schmalen Geräten werden Einstellungsbereiche und Kalenderfilter kompakt angeboten. Im Essensplan können leere vergangene Wochentage eingeblendet werden. Mehrdeutige Rezeptmengen müssen vor der Skalierung geklärt werden; Packungsgewichte bleiben erhalten.

Das KI-Tagesbriefing ist standardmäßig ausgeblendet. Bei aktivierter KI kann es über Startseite anpassen → Widget hinzugefügt werden. Es zeigt Planungsideen erst nach ausdrücklicher Zustimmung zur Datenübermittlung. Herbst und Halloween ergänzen die saisonalen Designs mit Laub, Kürbissen und Fledermäusen; die vorhandene Dekorations- und Bewegungssteuerung gilt auch hier. Der Einkaufsabgleich zeigt eine serverseitig berechnete Vorschau über neue, geänderte und wegfallende Positionen für die gewählte Liste (bis zu zwölf Beispiele je Änderungsart, weitere Anzahl). Manuelle und gekaufte Einträge bleiben unverändert. Ziele zeigen die aktuelle Woche und fehlende Punkte.

## 0.77.1

Korrekturen am Layout der saisonalen Designs und der Navigation.

- **Saisonale Begrüßung:** Das Motiv hat jetzt rechts einen eigenen Platz. Begrüßung, „Startseite anpassen“ und „Wandmodus“ stehen gemeinsam unter der Begrüßung und laufen nie unter Weihnachtsmann, Tannen oder Feuerwerk. Ist die Begrüßung schmal, etwa neben der Seitenleiste, rückt ein kleineres Motiv nach rechts oben.
- **Leiste unter der Kopfzeile:** Die farbige Leiste erscheint nur noch bei Verspielt und ist schmaler.
- **Navigation:** „Neue Seite“ steht jetzt unter Verwaltung. Die Gruppe „Meine Seiten“ erscheint erst, wenn es eigene Seiten gibt. Die obere Navigation bekommt dadurch keinen zusätzlichen Eintrag mehr.

## 0.77.0

Jede Seite lässt sich wie die Startseite anordnen, eigene Seiten, verspielte saisonale Designs und die Korrekturen aus der Prüfung vom 15. Dezember.

- **Seite anpassen auf allen Seiten:** Einkauf, Kalender, Rezepte, Vorräte, Finanzen, Familie und alle anderen Bereiche haben „Seite anpassen“. Bereiche der Seite verschieben oder ausblenden und Widgets dazwischen einfügen, mit derselben Bearbeitungsleiste wie auf der Startseite: Widget, Rückgängig, Mehr, Abbrechen und Fertig. Die Anordnung wird je Geräteart in deinem HA-Konto gespeichert.
- **Eigene Seiten:** „Neue Seite“ unter „Meine Seiten“ legt eine Seite mit eigenem Namen und Symbol an. Du füllst sie mit Widgets wie die Startseite. Eigene Seiten stehen in der Seitenleiste und auf dem Handy unter Mehr. Umbenennen, Symbol ändern und Löschen findest du in der Bearbeitungsleiste unter Mehr.
- **Startseite:** ein Einstieg „Startseite anpassen“. Die Startansicht (wessen Aufgaben, was beim Öffnen erscheint) steht jetzt dort unter Mehr.
- **Saisonale Designs, jetzt verspielt:** Weihnachten mit winkendem Weihnachtsmann, Lichterkette und Schneeflocken. Silvester mit Feuerwerk und goldenen Funken. Winter mit verschneiten Tannen, Schneekante und ruhigen Flocken. Neu sind Ostern mit Hase, bemalten Eiern und Wiese sowie Sommer mit Sonne, Meer, Segelboot und Möwen. Wähle Dezent, Festlich oder Verspielt und schalte Animationen getrennt ab. Bei reduzierter Bewegung bleibt alles ruhig. Die Vorschauen zeigen das eigene Motiv jedes Designs und markieren das aktive mit „✓ Aktiv“.
- **Finanzen:** Buchung, Budget, Vertrag und regelmäßige Buchung öffnen sich allein, ohne Sicherung, Export und Zugriffsverwaltung. Jedes Formular hat einen eigenen Titel. Fehler beim Betrag stehen direkt am Feld, der Cursor springt dorthin und alle anderen Angaben bleiben erhalten. Ein unberührtes Formular schließt ohne Rückfrage. „Buchung hinzufügen“ steht auf dem Handy direkt bei der Buchauswahl, ein neues Buch legst du über die Buchauswahl an. Ein leeres Buch zeigt einen Starthinweis statt fünf leerer Auswertungen. Das Vertragsfeld heißt jetzt „Spätestens kündigen am“. Sparziele zeigen den Prozentwert und „Ziel erreicht“, auch über 100 %.
- **Einkauf:** Wird der Artikelname gelöscht, verschwinden auch Kategorie und Menge, die die Suche eingetragen hat. Du kannst die Liste sofort verlassen. Eine selbst geänderte Menge schützt den Entwurf weiter. „Frucht- und Milchsäfte“ heißt jetzt „Milchmischgetränke mit Frucht“, Fruchtsäfte stehen weiter bei Getränken.
- **Navigation:** Ein neuer Bereich öffnet immer an seiner Überschrift. Inventar und Finanzen stehen überall in derselben Reihenfolge. Finanzen lässt sich als einer der vier Handy-Schnellzugriffe wählen.
- **GitHub Sponsors:** Alltagshub lässt sich jetzt monatlich oder einmalig über GitHub Sponsors unterstützen. Links stehen in der README und unter Einstellungen → Allgemein → Alltagshub unterstützen. Es wird nichts freigeschaltet, alle Funktionen bleiben frei.
- **Kleinere Korrekturen:** Fehlendes Essen und eine leere Aufgabenliste erscheinen auf Heute nicht mehr doppelt. Beim Anlegen einer Wartung verschwinden die übrigen Anlegen-Aktionen. Leere Inventar- und Profilformulare schließen ohne Warnung. Aus der vollständigen Aufgabenmaske geht es zurück zur schnellen Aufgabe. Der Standalone-Test schließt seine Datenbank vor dem Aufräumen.

## 0.76.0

- Drei optionale saisonale Designs: Weihnachten (Tannengrün, Cranberry, Elfenbein), Silvester (Mitternacht, Champagner, Gold) und Winter (Eisblau, Schnee, Schiefer). Alle unterstützen Hell, Dunkel und System.
- Eigener saisonaler Auswahlbereich, dezente Akzente im Begrüßungsbereich und lokal gespeicherte Geräteeinstellungen. Keine Animationen, externen Bilder oder automatischen Designwechsel.
- Kontrast-, Wechsel- und responsive Screenshot-Tests.

## 0.75.0

- Schnelle Aufgaben direkt für heute oder morgen erfassen, ohne die vollständige Eingabemaske zu öffnen. Datum und Speichern-Aktion folgen der Auswahl; Titel, Projekt und Zuständigkeit bleiben erhalten.
- Datumswechsel berücksichtigen den Haushaltskalender und bestehende Berechtigungen, Abbruch- und Validierungsregeln.

## 0.74.0

- Projektfilter für überfällige und heute fällige Aufgaben, kombinierbar mit Suche und Sortierung.
- Projektkarten zeigen Fälligkeitszähler und Kennzeichnungen für offene eingeplante Aufgaben. Grundlage ist das Haushaltsdatum; erledigte oder nicht eingeplante Aufgaben zählen nicht.

## 0.73.0

- Projektaufgaben nach Fälligkeit, Priorität oder Name sortieren, ohne gespeicherte Aufgaben zu verändern. Bei Dringlichkeitssortierung stehen offene Aufgaben vor erledigten; bei Datumssortierung stehen undatierte Aufgaben hinter datierten.
- Filter zurücksetzen stellt die ursprüngliche Reihenfolge wieder her. Leere Vorschauen erklären die Auswahl.
- Lange Projektvorschauen jederzeit wieder einklappen. Der Tastaturfokus bleibt auf dem verfügbaren Vorschau-Button oder ausgewählten Statusfilter.

## 0.72.0

Projektübersicht verbessert.

- Suche und Statusfilter schließen Projekte aus, deren gefundene Aufgaben nicht zum gewählten Status passen.
- Suche berücksichtigt Umlaute und ß/ss unabhängig von der Schreibweise.
- Weitere passende Aufgaben in Fünferschritten direkt in der Projektkarte anzeigen und anschließend wieder einklappen. Der Tastaturfokus bleibt erhalten.

## 0.71.0

Aufgaben schneller anlegen und Projekte besser überblicken.

- Über Neu erstellen oder Meine Aufgaben lässt sich eine einmalige Aufgabe für heute mit einem Titelfeld anlegen. Die Aufgabe wird der verknüpften Haushaltsperson zugeteilt, soweit eine eindeutige Verknüpfung besteht. Die Standarddauer beträgt 15 Minuten.
- Enter speichert die Schnellaufgabe. Über die Details lassen sich Datum, Zuständigkeit, Dauer und weitere Angaben im bestehenden Editor ändern. Eingaben bleiben beim Wechsel erhalten.
- Projekte bieten Suche nach Projekt- und Aufgabennamen sowie Filter für offene, abgeschlossene und noch nicht eingeplante Arbeit. Pro Karte werden höchstens fünf Aufgaben angezeigt.
- Neue Aufgaben für heute und ausführliche Aufgabenentwürfe können direkt im Projekt angelegt werden. Das Projekt bleibt auch beim Entsperren geschützter Einstellungen erhalten.
- Die Aufgabenbibliothek erklärt, weshalb Vorlagen ohne aktive Planung nicht im Tagesplan erscheinen.
- Rechte, Konfliktprüfung und der bestehende Speicherweg gelten auch für die Schnellanlage.

## 0.70.0

Korrekturen aus dem Live-Audit.

- Der Startseiteneditor schützt offene Entwürfe beim Navigieren. Beim Größenwechsel wird die weiterhin bearbeitete Geräteart genannt.
- Kalenderfehler zeigen einen Wiederholen-Button. Neue Kalenderwidgets beginnen mit einer Wochenleiste.
- Rezeptmengen in einfachen Klammerangaben werden mitgerechnet. Größere Mengen werden in der Anzeige auf ganze Zahlen gerundet.
- Die Einkaufsvorschau nennt manuell zu prüfende Zutaten und fehlende Rezepte einzeln.
- Beim Einheitenwechsel bleibt eine bereits eingegebene Einkaufsmenge erhalten.
- Projekte können unmittelbar mit einer neuen Aufgabe beginnen. Speicherhinweise erklären die Aufgabenbibliothek.
- Löschdialoge nennen Aufgabe, Artikel, Mahlzeit oder Inventargegenstand. Kauf- und Garantiedaten bleiben vollständig sichtbar.

## 0.69.0

Qualität vor dem Release.

- **Barrierefreiheits-Prüfung:** Jeder Build prüft jetzt die wichtigsten Seiten und den Startseiten-Editor auf Desktop und Smartphone, hell und dunkel, mit axe-core gegen WCAG 2 A und AA. Es wurden keine Verstöße gefunden.
- **Startseiten-Editor:** Ist Bibliothek, Vorlagen oder Übertragen geöffnet, bleibt die Bearbeitungsleiste nicht mehr oben kleben. So bleiben die Widgets darunter auf dem Smartphone erreichbar.
- **Ladezeit:** Gemessen braucht jede Seite mit Testdaten 10 bis 30 ms zum Aufbauen, hier war nichts zu ändern.
- Kompletter Produkttest von 0.63.0 bis 0.70.0 mit allen automatischen Tests und Screenshots auf Deutsch und Englisch, hell und dunkel.

## 0.68.0

Korrekturen aus dem dritten Audit.

- **Startseite:** Der ältere Optionen-Button und sein Bereich heißen jetzt beide „Startoptionen“ und werden nicht mehr mit „Startseite anpassen“ verwechselt.
- **Rezepte:** „+ ⅓ Portion“ und „+ ½ Portion“ bleiben auf dem Smartphone in einer Zeile.
- **KI-Einstellungen:** „Verbindung testen“ und „KI-Einstellungen speichern“ kleben nicht mehr aneinander.

## 0.67.0

Finanzen: Kategorieregeln.

- **Kategorieregeln:** Du legst fest, welche Kategorie eine importierte Buchung bekommt, zum Beispiel „REWE“ → Lebensmittel, wahlweise nur für Ausgaben oder Einnahmen. Neue Kontoauszüge und der Bankabruf nutzen sie sofort, die Importvorschau zeigt die Kategorie schon an.
- **Auf bisherige Buchungen anwenden:** Importierte Buchungen, die noch die Kategorie „Bank“ haben, bekommen ihre Kategorie nachträglich. Selbst geänderte Kategorien bleiben unberührt.
- **Monatsübersicht:** zeigt, wie sich die Ausgaben gegenüber dem Vormonat verändert haben.
- Regeln sind Teil der Sicherung und Wiederherstellung eines Finanzbuchs.

## 0.66.0

Vier neue Widgets für die Startseite mit echten Daten.

- **Wetter:** Zustand und Temperatur aus einer Wetter-Entität in Home Assistant, ab Größe M mit Luftfeuchte und Wind. Standard ist die Entität des Wandmodus oder die erste vorhandene, eine andere wählst du über das Zahnrad.
- **Abfuhr:** die nächste Abholung aus einem Kalender, zum Beispiel „Morgen · Papiertonne“, am Vortag mit Hinweis zum Rausstellen. Standard ist der Kalender aus der Müllabfuhr-Einstellung.
- **Einkaufsbudget:** was im Monat übrig ist, ab Größe M mit Ausgaben und Budget.
- **Notiz:** dein eigener Text mit bis zu 500 Zeichen, auch mehrere Notizen. Notiztexte landen nicht in exportierten Layout-Dateien.

## 0.65.0

Kalender und Familie.

- **Termine filtern:** Über der Tagesagenda grenzt „Termine filtern“ die geladenen Termine nach Kalender und Titel ein. Anwenden übernimmt die Auswahl, Zurücksetzen zeigt wieder alles. Aufgaben, Essen, Ferien und deine gespeicherten Kalenderverbindungen bleiben unverändert, es gibt keine zusätzlichen Kalenderabfragen.
- **Drei Ansichten:** Woche, Liste nach Datum oder Je Kalender. Mehrtägige Termine stehen in der Liste an jedem Tag und je Kalender einmal.
- **Familienprofile:** Auch dort lassen sich Termine filtern. Eine veraltete Vorschau kann nicht mehr als Entwurf übernommen werden.

## 0.64.0

Wandmodus robuster.

- **Kindersperre:** Beim Verlassen fragt das Tablet jedes Mal bei Home Assistant nach, ob eine PIN gesetzt ist. Ein Verbindungsfehler oder eine unklare Antwort hebt die Sperre nie auf, stattdessen gibt es „Erneut versuchen“. Auch das Beenden des Browser-Vollbilds entsperrt nicht.
- **PIN-Dialog:** funktioniert mit der Tastatur, hält den Fokus im Dialog, stellt ihn beim Abbrechen wieder her und scrollt auf kleinen Querformat-Bildschirmen. Tasten sind mindestens 44 px groß.
- **Getrennte Sitzungen:** Termine, Fotos und Sperrstatus gehören zum angemeldeten Konto. Wechselt das Konto oder die Freigabe, leert der Wandmodus sie und lädt neu.
- **Keine veralteten Daten:** Späte Antworten für Kalender oder Fotos zu einem anderen Tag, Ordner oder einer anderen Kalenderauswahl werden verworfen.

## 0.63.0

Anpassbare Startseite. Die Roadmap-Schritte 0.63.0 bis 0.63.9 erscheinen gemeinsam in dieser Version.

- **Bearbeitungsmodus:** „Startseite anpassen“ öffnet eine Leiste mit Widget, Vorlagen, Rückgängig und Mehr. Gespeichert wird erst mit Fertig, Abbrechen verwirft den Entwurf. Im normalen Alltag sind keine Bearbeitungselemente zu sehen.
- **Zwölf Widgets:** Aufgaben, Kalender, Familie, Überfällig, Projekte, Essensplan, Einkaufsliste, Vorräte, Hauswartung, Hinweise, Wochenziele und Schnellaktionen in einer durchsuchbaren Bibliothek mit Gruppen. Angeboten wird nur, was eingeschaltet und für dich freigegeben ist.
- **Vier Größen mit eigenem Inhalt:** S zeigt eine Kennzahl, M die Kennzahl mit dem Nächsten, L eine Liste zum Abhaken, XL die Liste über die volle Breite. Die Größe änderst du über S M L XL, am Desktop durch Ziehen an der Ecke, auf dem Smartphone über die Auswahl.
- **Optionen je Widget:** wessen Aufgaben, heute oder diese Woche und wie viele Einträge. Das Aufgaben-Widget kannst du mehrfach hinzufügen.
- **Verschieben:** am Griff mit Maus, Finger oder Stift, durch langes Drücken auf Touchgeräten oder mit den Pfeiltasten. Die anderen Karten rücken nach, nichts überlappt. Rückgängig geht auch mit Strg+Z.
- **Layouts je Gerät:** Desktop, Tablet, Smartphone und Wandtablet haben jeweils ein eigenes Layout im HA-Konto. Eine neue Geräteart bekommt automatisch ein passendes Layout aus einem vorhandenen.
- **Vorlagen:** Alltag, Mein Tag, Familienzentrale, Küche & Einkauf, Minimalistisch und Wandtablet. Das Wandtablet behält Uhr, Wetter und die diskrete Ansicht über den Widgets.
- **Import und Export:** Layout von einem anderen Gerät übernehmen oder als Datei übertragen. Die Datei enthält nur Widgets, Größen und Optionen, keine Personen und keine Haushaltsdaten.
- **Barrierefreiheit:** Verschieben per Tastatur mit Ansage, der Fokus bleibt am bearbeiteten Element, 44 px Bedienflächen (52 px am Wandtablet), reduzierte Bewegung wird beachtet.

## 0.62.1

- **Marke und Seitenleiste:** Am Desktop steht das Logo jetzt oben in der Seitenleiste, Logo und Seitenleiste bilden eine Spalte statt zwei getrennter Flächen. Eingeklappt bleibt das Logo sichtbar. „Seitenleiste einklappen“ steht jetzt ganz unten in der Seitenleiste. Ist die Home-Assistant-Seitenleiste angedockt, fällt der zusätzliche Menübutton weg.
- **Belohnungen:** Eine neue Belohnung heißt „Belohnung anlegen“ statt „Belohnung bearbeiten“.

## 0.62.0

Zweites Live-Audit auf einer echten Installation, neuer Essensplan und Kontoauszüge für Finanzen.

- **Heute:** begrüßt dich je nach Tageszeit mit Namen („Guten Abend, Christoph“) und fasst den Tag in einer Zeile zusammen: Datum, offene Aufgaben und Abendessen. Hinweise stehen in einer kompakten Karte. Gemeinsame Ziele zeigen „Ziel erreicht“ statt „5 / 4“. Die Kachel mit den Belohnungspunkten sieht aus wie die anderen.
- **Ein Datumsformat:** im laufenden Jahr „Fr., 18. Dez.“, sonst „18. Dez. 2027“, Monate „Dez. 2026“ (auch in Challenges und Finanzen), Wochen „KW 50“, Dauern „1 Std. 30 Min.“. Keine Dopplungen wie „Sonntag · So., 13. Dez.“ mehr.
- **Essensplan:** eine Zeile pro Tag mit festen Plätzen für Mittag- und Abendessen. Leere Plätze heißen „+ Mittagessen“, geplante Essen haben „Rezept“ und einen Papierkorb mit Beschriftung statt ↗, Stift und ×. Ab Samstag öffnet die nächste Woche, vergangene leere Tage sind ausgeblendet. Die KI-Karte öffnet direkt unter dem Umschalter. Klare Pfeil-Icons.
- **Rezept zur Einkaufsliste:** „1 Zucchini“ wird Artikel „Zucchini“ mit Menge 1, Zutaten bekommen ihre Katalog-Kategorie, und was ausreichend im Vorrat ist, bleibt weg.
- **Finanzen:** Kontoauszüge als CSV oder CAMT (XML) mit Vorschau importieren, wiederholte Importe legen nichts doppelt an. Optionaler Abruf nur lesend über Enable Banking mit eigenem kostenlosem Konto: Anmeldung und TAN bei deiner Bank, keine Zahlungen, keine Bankzugangsdaten in Alltagshub. Monate ohne Buchungen sind in den Diagrammen ausgeblendet, „Saldo mit Geplantem“ rechnet gebucht und geplant zusammen, weniger Hauptbuttons, kein Erklärtext.
- **README:** vier neue Bilder (Einkauf, Haus, Geld, Design), ein kurzer Text unter jedem Bild, und die animierte Demo oben ist raus.
- **Korrekturen:** Gelöschte Aufgaben erscheinen nicht mehr im Kalender und auf Heute (Verlauf und Punkte bleiben). Abgelaufene Vorräte sind als „abgelaufen“ markiert, die Kachel heißt „Ablauf prüfen“. Speichern in den Einstellungen bleibt in den Einstellungen. Wartung löschen meldet „Wartung gelöscht.“, Bestätigungsbuttons heißen „Löschen“.
- **Anzeige:** keine doppelten Linien mehr in der Familienkarte, der Einkaufsliste und den Challenges. Aufklapper sehen überall gleich aus. Vorratsformular ohne sinnloses Abbrechen und mit voller Kategoriebreite, Wartungsbuttons in einer Zeile, Familien-Schnellaktionen mit Plus in der Zeile, neues Profilformular heißt „Profil anlegen“, Timer ohne Erklärtext, Erinnerung löschen in Rot, „+ ⅓ Portion“ statt „+ ⅓“.

## 0.61.0

Korrekturen aus einem Live-Audit von 0.60.0 im Browser auf einer echten Installation.

- **Einkauf:** Enter im Artikelfeld legt den Artikel an. Die Menge bleibt leer, bis du sie setzt, statt 1 Stück anzuzeigen und nichts zu speichern. Ein vollständiger Katalogname bekommt seine Kategorie. Im Einkaufsmodus ist „Erledigte entfernen“ ausgeblendet, damit ein Tipp nach dem Abhaken nicht die Liste leert. Der erledigte Bereich heißt wie der Zähler „Im Einkaufswagen“.
- **Dialoge:** Dialoge mit Eingabefeld setzen den Cursor ins Feld statt auf Abbrechen. „Termin aus Text“ liest den Text mit „Erkennen“.
- **Aufgaben:** Nach dem Speichern geht es dorthin zurück, wo du angefangen hast (Meine Aufgaben, Kalender, Heute, Projekte), statt zu Alle Aufgaben. Eine Bestätigung statt Dialog plus Hinweis. Der Planungsbereich im Editor zeigt nach der Namenseingabe nicht mehr „Neue Aufgabe“.
- **Hauswartung:** Der Startwert des Zählers wird beim Speichern übernommen, wenn die Entität eine Zahl liefert. Ein Wechsel der Entität startet die Zählung neu. Die Entität wählst du über ein Suchfeld statt aus einer Liste mit über tausend Einträgen. Das Zählerfeld erscheint nur mit Entität und hat ein kurzes Label. „Jeden Monat“ statt „1 Monate“, „Heute fällig“ für heute fällige Wartungen. Archivierte Wartungen lassen sich endgültig löschen.
- **Inventar:** Ein abgelehnter Dokumentlink sagt, warum (Zugangsschlüssel oder Token im Link). Fehler erscheinen als rote Meldung.
- **Suche:** Findet auch Inventar, zeigt Daten im deutschen Format und hebt den geöffneten Treffer kurz hervor.
- **Essensplan:** Die KI-Vorschlagskarte bleibt an der Stelle der Karte „Meine Rezepte“. Ist kein Vorschlag möglich, sagt die Karte warum. „Originalportionen des Rezepts“ erscheint nur, wenn das Rezept keine hat.
- **Vorräte:** „Haltbar bis“ statt „Datum“, kein „Warnung: 0 · Ziel: 0“ bei nicht gesetzten Regeln, der Verbrauchsdialog fragt nach „Menge (g)“.
- **Statistiken:** Monate als „Dez. 2026“ statt „2026-12“, Zeiten in Minuten oder Stunden, Verbrauchszeilen nennen die Menge statt nur die Einheit.
- **Familie:** Ein Name überall („Familie“). Haustierprofile bieten keine Packliste und keinen Urlaub mehr an, nur „Gefüttert“ ist Hauptbutton.
- **Rezepte:** „Bild generieren“ sagt, dass zuerst ein Rezeptname nötig ist.
- **Design:** Ältere Buttons (Kalenderauswahl, Übernehmen und Freigeben, Zutaten zur Einkaufsliste, Ist-Zeit, Zeilenmenüs) folgen den Pill-Buttons. Löschen-Buttons sehen überall gleich aus, die Löschbestätigung ist im Dunkelmodus lesbar. Das gewählte Erscheinungsbild (System, Hell, Dunkel) ist sichtbar. „Diese Woche speichern“ ist kein zweiter Hauptbutton mehr. Inventarlinks sind nicht mehr browserblau. Der Wandmodus zeigt ohne PIN ein Verlassen-Symbol statt eines Schlosses. Timerfelder haben sichtbare Labels.
- **Logo-Doku:** docs/BRANDS.md erklärt, dass seit HA 2026.3 kein PR im brands-Repo nötig ist.

## 0.60.0

Rest der Roadmap 0.58 bis 0.61 und die Ideen AH-025 bis AH-036 aus dem Produkt-Audit.

- **Einkaufen ohne Verbindung:** Artikel hinzufügen und abhaken geht auch offline. Die Änderungen warten sichtbar und werden genau einmal gesendet, sobald die Verbindung zurück ist.
- **Einkaufsbudget:** Beträge nach dem Einkauf eintragen, Rückerstattungen inklusive, mit Monatssumme und optionalem Budget. Keine Bankanbindung, Kinder und Gäste sehen es nicht.
- **Haustiere:** Familienbereich vom Typ Haustier mit Gefüttert, Gassi, Tierarzt und Übergabe. Doppeltes Füttern innerhalb von drei Stunden wird nachgefragt.
- **Termin aus Text:** Nachricht einfügen, Alltagshub erkennt Titel, Datum und Uhrzeit im Browser und öffnet einen Entwurf zum Prüfen.
- **Vorbereitung als Aufgabe:** Aus einem Termin wird nach Bestätigung eine gemeinsame Aufgabe für den Vortag.
- **Routinen mit Bildern:** Kinderdashboards zeigen den aktuellen Schritt groß als Bild und alle Schritte als Bildleiste.
- **Wartung nach Zählerstand:** Betriebsstunden oder Spülgänge machen eine Wartung einmal pro Schwelle fällig.
- **Bald Ablaufendes zuerst:** „Meine Rezepte“ bevorzugt Rezepte, die bald ablaufende Vorräte verbrauchen, und nennt sie.
- **Automatisch erledigt durch …:** Aufgaben zeigen, welches Gerät sie erledigt hat.
- **Planung & Organisation:** Freiwillig angegebene Organisationszeit pro Person erscheint in der Statistik, ohne Rangliste.
- **Automations-Vorlagen:** Fertiges YAML für NFC-Tag, Waschmaschine, Saugroboter und Taster zum Kopieren, mit Auslöser, Wirkung und Rückgängig.
- **Diagnose und Reparaturen in HA:** Diagnose-Download ohne persönliche Inhalte, Reparaturhinweise bei fehlendem KI-Anbieter, Müllkalender oder Gerät.
- **Barrierefreiheit:** deutlicher Tastaturfokus, höhere Akzentkontraste (Linen, Mist), reduzierte Bewegung wird beachtet.
- **Logo:** Logos für hellen und dunklen Hintergrund, direkt in der Integration, damit Home Assistant sie anzeigt.
- **Qualität:** Test für Sicherung und Wiederherstellung eines kompletten Haushalts, Migration älterer Backups, Lasttest mit 500 Aufgaben und 2.000 Rezepten. Dabei gefunden und behoben: Die Wiederherstellung von Einkaufsbuchungen scheiterte.
- **Englisches Änderungsprotokoll:** Die Release-Notizen auf GitHub sind jetzt englisch (CHANGELOG.md), das deutsche Protokoll steht in CHANGELOG.de.md.

## 0.59.0

Aus dem Produkt-Audit zu 0.58.0 (AH-001 bis AH-024). / From the 0.58.0 product audit.

- **Woche vorschlagen ohne KI:** Der Essensplan hat wieder einen Wochenvorschlag aus deinen eigenen Rezepten, der ohne KI und ohne Internet funktioniert. Mit eingerichteter KI startet die Karte mit KI, „Meine Rezepte“ ist einen Tipp entfernt; ohne KI ist der KI-Knopf ausgegraut. / Suggest week from your own recipes again, in one card with AI.
- **Datenschutz bei KI:** „Eigene Rezepte einbeziehen“ ist jetzt standardmäßig aus. Der Code beschreibt genau, was an den KI-Anbieter geht. / Own recipe titles are no longer sent to AI unless you switch it on.
- **Mitglieder legen Aufgaben an:** Haushaltsmitglieder ohne HA-Adminrechte können neue Aufgaben anlegen. Geräteverknüpfungen und Einstellungen bleiben Admins vorbehalten, Kinder, Gäste und Anzeigen können keine Aufgaben anlegen. / Household members can create tasks without HA admin rights.
- **Mehr Platz:** Bis zu 500 statt 100 Aufgaben. Abholtermine aus dem Müllkalender konkurrieren dadurch kaum noch mit eigenen Aufgaben. / Up to 500 tasks.
- **Müllkalender:** Antwortet der Kalender nicht, steht da warum, wann der letzte erfolgreiche Abruf war und dass es in 30 Minuten erneut versucht wird. Abholtermine in Aufgaben stehen als 12.06.2027. / Clear collection calendar status and local date format.
- **Abwesenheit übernehmen:** Ein privater Urlaub lässt sich nach Bestätigung als Abwesenheit in die Aufgabenplanung übernehmen. Nur die Daten wandern, Titel und Notiz bleiben privat. / Copy a private absence into task planning, dates only.
- **Ferien:** Unterricht mit „In Schulferien entfällt der Unterricht“ löst an bestätigten Ferientagen keine private Erinnerung mehr aus. / No lesson reminders on confirmed school-holiday days.
- **Einzelausfälle:** Datumsangaben wie 12.06.2027 statt 2027-06-12, unmögliche Tage werden abgelehnt. / Local date input for lesson cancellations.
- **Rezeptimport:** Kurzlinks und Weiterleitungen funktionieren, jede Zwischenadresse wird erneut geprüft. / Recipe import follows safe redirects.
- **Vorratsverlauf:** Ältere Buchungen gehen nicht mehr verloren, sondern bleiben als Monatssummen in Auswertung und Backup. / Older pantry bookings kept as monthly totals.
- **Inventar:** Dokumentenlinks (https, /media, /local) sind direkt klickbar, Links mit Zugangstoken werden abgelehnt. / Clickable document links, token links refused.
- **Kleinigkeiten:** Heute nennt „Alltagshub-Liste“, wenn auf der Einkaufsseite eine andere Liste gewählt ist. Sprachwechsel wartet bei allen Sprachen, bis offene Entwürfe gespeichert sind. Löschknöpfe in der Demo und bei Rezeptfotos haben verständliche Namen für Screenreader. „Konfigurieren“ bei der Integration in HA verlinkt ins Panel. / Today list label, safer language switch, accessible names, HA Configure link.

## 0.58.1

- **Menü:** Die Seitenleiste ist ruhiger, nur der aktive Bereich ist hinterlegt. „Seitenleiste einklappen“ hat ein klares Symbol und keinen irreführenden Pfeil mehr. / Calmer sidebar, clear collapse control.
- **Lesbarkeit:** Der aktive Reiter in den Einstellungen ist wieder lesbar, Umschalter wie „Alle / Überfällig / Heute / Woche / Erledigt“ passen auf das Handy. / Readable active settings tab, filters fit on phones.
- **Aufgaben:** „Bearbeiten“ nach einer Suche reagiert beim ersten Tippen. Ein unberührter neuer Entwurf schließt ohne Rückfrage. „Löschen“ bleibt einzeilig und ist rot abgesetzt. Wer eine Aufgabe mit offenen Checklistenpunkten erledigt, wird gefragt; die Punkte werden mit abgehakt und beim Zurücknehmen wiederhergestellt. / One-tap edit after search, no false discard prompt, clear delete button, checklist handling on completion.
- **Kleinigkeiten:** Neues Rezept heißt jetzt „Neues Rezept“, geöffnete Rezepte springen in den sichtbaren Bereich, Filter in „Alle Aufgaben“ zeigen kurze Standardwerte, die Planung nutzt auf dem Tablet die volle Breite, „Einkaufen“ ist als Hauptaktion erkennbar. / New recipe title, recipe scrolls into view, shorter filter defaults, tablet planning layout, clearer shopping mode button.

## 0.58.0

- **Klare Designregeln:** Eine feste Schriftskala, einheitliche Abstände, Knöpfe als ruhige Pillen (Hauptaktion farbig, sonst dezent getönt, Löschen rot getönt), Felder mit gleicher Höhe, gleichem Rahmen und eigenem Auswahlpfeil, schlanke Fortschrittsbalken. Festgehalten in docs/DESIGN-RULES.md. / Clear design rules for type, spacing, buttons, fields and progress (docs/DESIGN-RULES.md).
- **Formulare aufgeräumt:** Feldbeschriftungen stehen überall gleich weit über dem Feld, zwischen Feldern und vor leeren Zuständen ist wieder Abstand, Knopftexte werden nicht mehr getrennt („spei-chern“), Aktionsleisten umbrechen sauber. / Consistent field spacing, no hyphenated button labels.
- **Kinderdashboards:** Bunter Kopfbereich je Stufe, große runde Karten, passende Emojis pro Aufgabe, große Pillenknöpfe, goldene Sterne und eine kleine Feier, wenn alles erledigt ist. Teens bleiben ruhiger. / Much more colourful child dashboards.

## 0.57.0

- **Essensideen mit deinen Rezepten:** Die KI-Karte im Essensplan bekommt die Titel deiner gespeicherten und importierten Rezepte mit (abschaltbar). Passende Ideen sind als „Aus deinen Rezepten“ markiert und verknüpfen beim Übernehmen dein vorhandenes Rezept. / AI meal ideas can include your own recipes and link them.
- **Jahreszeit:** Die Anfrage nennt die aktuelle Jahreszeit, die Ideen nutzen saisonale Zutaten. Die KI antwortet in der Oberflächensprache. / Season-aware ideas, answers in the interface language.
- **Bilder:** Neue KI-Gerichte können ein Bild erzeugen, das beim Speichern mit dem Rezept abgelegt wird. Beim Rezeptimport per Website-Adresse wird das Rezeptbild der Seite mitgeladen. / Images for AI dishes and for recipes imported from a URL.
- **Ohne KI ausgegraut:** Ist keine KI eingerichtet, zeigt der Essensplan die Karte ausgegraut mit Hinweis und „KI einrichten“. Der regelbasierte Bereich „Woche automatisch vorschlagen“ entfällt, weil er sich mit der KI-Karte doppelte. / Greyed-out AI card until AI is set up; duplicate rule-based week generator removed.

## 0.56.1

- **Polnisch:** Mengenangaben richten sich jetzt nach der Zahl (1 pozycja, 3 pozycje, 5 pozycji). / Polish count words follow the number.
- **Handy-Ansicht:** In „Alle Aufgaben“ steht „Bearbeiten“ unter der Aufgabe, dadurch haben Titel und Wochentage die volle Breite. Kennzahl-Kacheln (Meine Aufgaben, Vorräte, Wartung, Statistik) sehen einheitlich aus. Umschalter mit bis zu drei Optionen passen in die Breite. Der Raumfilter im Kalender heißt kurz „Räume“ und wird nicht mehr abgeschnitten. / Mobile layout fixes for the task library, metric tiles, segmented controls and the calendar room filter.
- **Fehler behoben:** Nach einer Aktualisierung im Hintergrund konnten Knöpfe wie „+“ oder „+ Belohnung“ ausgegraut bleiben, bis man die Seite wechselte. / Buttons no longer stay disabled after a background refresh.

## 0.56.0

- **Fünf neue Sprachen:** Polnisch, Dänisch, Spanisch, Italienisch und Schwedisch, jeweils mit der kompletten Oberfläche (über 2.300 Texte), Datumsangaben und Home-Assistant-Texten. Alltagshub spricht damit neun Sprachen. / Polish, Danish, Spanish, Italian and Swedish interface and HA translations; nine languages in total.
- **Assist in allen Sprachen:** Fragen nach Essen, Aufgaben und Einkaufsliste sowie Abhaken per Stimme funktionieren jetzt in allen neun Sprachen, die Antwort kommt in der Sprache der Frage. / Assist sentences and answers in all nine languages.
- **Push-Erinnerungen in allen Sprachen:** automatisch passend zur HA-Sprache oder pro Mitglied fest eingestellt. / Push reminders in all nine languages, automatic or fixed per member.
- **Alltagshub unterstützen:** ruhiger Bereich in den Einstellungen mit Buy Me a Coffee und GitHub Sponsors. Es wird nichts freigeschaltet, alle Funktionen bleiben frei. / Optional support section with Buy Me a Coffee and GitHub Sponsors; nothing is locked.

## 0.55.0

- **Französisch und Niederländisch:** Die komplette Oberfläche gibt es jetzt auch auf Französisch und Niederländisch, mit über 2.300 übersetzten Texten bis hin zu Aufgabenvorlagen, Fehlermeldungen und Datumsangaben. Alltagshub folgt der Sprache im Home-Assistant-Profil. / Full French and Dutch interface, following the Home Assistant profile language.
- **Neues Menü unten auf dem Handy:** schwebende Leiste mit Abstand zum Rand, ruhigerer Hintergrund und aktive Seite als farbiges Symbol statt großer Fläche. / New floating phone tab bar.
- **Meine Aufgaben:** Filter als eine Leiste statt zwei Zeilen Knöpfe, leere Gruppen werden ausgeblendet, kompaktere Zeilen ohne Ziehgriff auf dem Handy. / One-line segmented task filters, empty groups hidden, compact rows.
- **Familie:** „Punkte & Ziele“ steht als Karte wie die anderen Bereiche statt lose auf der Seite. / Points & goals shown as a card on the family page.
- Kleinere Texte: Vorräte zeigen „Bald ablaufend“, der Rezeptimport-Knopf bricht nicht mehr um. / Shorter pantry label, recipe import button no longer wraps.

## 0.54.0

- **Wandmodus:** Vollbild für ein Wandtablet mit großer Uhr, heutigen Aufgaben in einer Spalte pro Person zum Abhaken, Terminen, Essen und Einkaufsliste. Start über „Wandmodus“ auf der Startseite, unter Einstellungen → Wandtablet oder automatisch mit `?wall=1` in der Adresse. Bildschirm bleibt an, nachts wird die Anzeige dunkler. / Wall display for tablets with chores per person, appointments, meals and shopping list.
- **Fotorahmen:** Nach einstellbarer Zeit ohne Berührung zeigt der Wandmodus Fotos aus einem Medienordner in Home Assistant, mit Uhr und offenen Aufgaben. / Photo frame from a Home Assistant media folder.
- **Kindersperre:** Optionale PIN (4 bis 8 Ziffern) zum Verlassen des Wandmodus. Home Assistant prüft sie, gespeichert wird nur ein gesalzener Hash, nach fünf Fehlversuchen eine Minute Pause. / Optional child lock PIN, checked by Home Assistant.
- **Sprachfragen mit Assist:** „Was gibt es heute zu essen?“, „Was muss Mia heute machen?“, „Was steht auf der Einkaufsliste?“ und „Müll rausbringen ist erledigt“ funktionieren ohne Einrichtung, auf Deutsch und Englisch. / Assist answers meal, chore and shopping questions and ticks off chores by voice.
- **Daten übernehmen:** Einkaufslisten aus jeder HA-To-do-Liste (Bring!, Mealie, Grocy, Google Tasks, Microsoft To Do), eingefügte Listen zum Beispiel aus Cozi und Rezepte aus Mealie. / Import from HA to-do lists, pasted lists and Mealie recipes.
- Home-Assistant-Texte (Einrichtung, Entitäten, Aktionen) jetzt auch auf Französisch und Niederländisch. / French and Dutch Home Assistant translations.
- Lizenz ab dieser Version: Apache License 2.0 statt MIT. Der Name „Alltagshub“ und das Logo sind davon ausgenommen. Bis 0.53.2 gilt weiter MIT. / License changes to Apache 2.0 from this version on.
- README auf Englisch als Hauptseite im Marketplace, deutsche Fassung als README.de.md, neue Produktbilder im Stil des Banners. / English README is now the Marketplace page, with new showcase images.

## 0.53.2

- Der Marketplace installiert Alltagshub jetzt aus der Release-Datei `haushalt_planer.zip`. Inhalt und Funktion sind unverändert; Installationen und Updates werden dadurch als Downloads gezählt. / The Marketplace now installs from the release zip, so downloads are counted.
- Marketplace- und GitHub-Seite beginnen mit einem Banner, das zeigt, was Alltagshub ist. / README and Marketplace page open with a banner.

## 0.53.1

- README neu: kurzer Einstieg mit Nutzen, Ein-Klick-Buttons „Im Marketplace öffnen“ und „Integration hinzufügen“, animierte Vorschau, Abschnitt zur Home-Assistant-Anbindung. Die Versionsgeschichte steht nur noch im CHANGELOG. / New README with one-click buttons, demo animation and HA section.
- Anleitung: Automationsrezepte zum Kopieren (NFC-Tag, Saugroboter, Lob für Kinder, Einkaufsliste auf dem Heimweg). / Copy-ready automation recipes.
- GitHub: Vorlagen für Fehlermeldungen und Ideen mit Link zum Forum-Thema. Releases enthalten zusätzlich `haushalt_planer.zip` für künftige Downloadzahlen. / Issue forms; releases ship a zip asset.

## 0.53.0

- Home Assistant spricht jetzt direkt mit Alltagshub: `todo.alltagshub_einkaufsliste` (hinzufügen, abhaken, umbenennen, löschen), `todo.alltagshub_aufgaben` (Aufgaben dieser Woche abhaken), `calendar.alltagshub_haushaltsplan` und `calendar.alltagshub_essensplan`. Damit funktionieren die eingebauten To-do- und Kalenderkarten und Assist-Sätze wie „Setze Milch auf die Einkaufsliste“. Abschaltbar unter KI & Integrationen. / Native HA to-do lists and calendars for shopping, tasks, household plan and meal plan.
- Neue Aktionen `haushalt_planer.complete_task` (mit Rückgabe) und `haushalt_planer.add_shopping_item` sowie die Ereignisse `haushalt_planer_task_completed` und `haushalt_planer_shopping_item_added` für Automationen, NFC-Tags und Taster. / New actions and events for automations.
- Erledigte Aufgaben zeigen statt des Textbuttons „Ist-Zeit erfassen“ ein kleines Uhr-Symbol. / Compact clock icon for actual time.
- „Später“ im Einrichtungsassistenten merkt sich die Entscheidung; Heute zeigt dann eine kleine Karte „Haushalt fertig einrichten“ statt den Assistenten bei jedem Öffnen. / "Later" is remembered; Today shows a resume card.
- Neuer Einrichtungsassistent beim ersten Öffnen: vier kurze Schritte statt der kompletten Einstellungsseiten. Personen aus Home Assistant sind vorausgewählt und werden verknüpft, Module per Schalter, zwölf übliche Aufgaben mit Rhythmus und Dauer zum Antippen (automatisch geplant und verteilt), Bundesland für Ferien und Feiertage und bis zu fünf HA-Kalender. Gespeichert wird erst mit „Fertig“, in einem Schritt. „Erst die Demo ansehen“ und „Später“ bleiben möglich; neu starten unter Einstellungen → Einrichtung & Demo. / New four-step setup assistant on first open: HA persons, modules, starter chores, state holidays and calendars, saved at once.
- Integration hinzufügen fragt kein Passwort mehr ab, sondern nur noch eine Bestätigung. Das optionale Einstellungspasswort setzt du bei Bedarf später unter Passwort & Sicherheit. / Adding the integration no longer asks for a password.
- Kalenderfilter heißen kurz „Personen“, „Räume“, „Fokus“ und passen auf dem Handy nebeneinander, ohne abgeschnitten zu werden. / Short calendar filter labels that fit on phones.

## 0.52.0

- Kalenderauswahl pro Konto: Ausgewählte Kalender, Kalenderart und „Auf der Startseite zeigen“ gelten jetzt für dein HA-Konto auf allen Geräten statt nur im jeweiligen Browser. Eine bestehende Auswahl wird beim ersten Öffnen übernommen. / Calendar selection is saved per account across devices; existing browser selections migrate automatically.
- Heute: Die Terminkarte zeigt nur noch die heutigen Termine mit Uhrzeit links und Titel rechts, ohne zweite Wochenleiste. Ohne verbundene Kalender steht dort nur „Kalender einrichten“. / Today appointments: today's events only, no week strip.
- Essensplan wie der Kalender: kompakter Wochenkopf („7.–13. Dez.“, KW), Tage mit Wochentag und Datum, leere Tage als schmale Zeile ohne „Noch nichts geplant“. Seitentitel heißen wie in der Navigation (Essensplan, Rezepte, Vorräte, Einkaufsliste, Hauswartung). / Meal plan uses the calendar layout; page titles match navigation.
- Zweite Runde weniger Text: weitere rund 35 Erklärtexte entfernt, unter anderem auf Heute, im Einkauf, bei Rezept-Importen, Vorräten, Familie, Finanzen und in den Einstellungen. Warnungen vor dem Löschen und zu KI-Kosten bleiben. / Removed about 35 more helper texts; deletion and AI cost warnings stay.

## 0.51.1

- Kalender: „Kalender verbinden“ steht nur noch einmal am Seitenende; der zweite Button oben in der Kalenderkarte drückte die Wochennavigation zusammen. Die drei Filter teilen sich auf dem Handy eine Zeile, ohne abgeschnitten zu werden. / One Connect calendars entry; filters share one row without clipping.
- Müllabfuhr & Abholtermine sind von der Kalenderseite nach Einstellungen → Allgemein → Kalender umgezogen, zu Bundesland, Ferien, Feiertagen und Essenskalender. / Waste collection settings moved to Settings → Calendar.
- Heute: Die Karte „Meine Woche & gemeinsame Ziele“ heißt jetzt „Punkte & Ziele“ und zeigt keine zweite Aufgabenzahl mehr neben „Aufgaben heute“. Belohnungspunkte erscheinen nur bei eingeschaltetem Belohnungsshop. Die Kacheln sind selbst antippbar statt großer Buttons; ohne Inhalt entfällt die Karte. / Today: Points & goals card without duplicate task count, tappable tiles, hidden when empty.

## 0.51.0

- Kalender neu: Wochenbereich als ruhige Datumsleiste mit Punkten statt Zahlen und Strichen, kompakter Kopf („7.–13. Dez.“, KW), Tageskarten mit Uhrzeit links und Titel rechts, ohne farbige Seitenkanten und ohne Zwischenüberschriften „Termine“ und „Mahlzeiten“. Die Karte „Kalendertermine“ mit Aktualisieren, „Automatische Aktualisierung aktiv“, „Letzte Abfrage“ und dem Umschalter Woche/Agenda/Nach Kalender entfällt. Kalenderauswahl, Kalenderart je Kalender, Startseiten-Schalter und „Jetzt aktualisieren“ stehen gesammelt in „Kalender verwalten“ am Seitenende. Hinweise erscheinen nur noch bei Problemen. Wochenbilanz steht unter den Tagen. / Redesigned calendar: date strip with dots, time-left day rows, no source colour bars, one Manage calendars disclosure, status only on problems.
- Ferien & Feiertage je Bundesland als Haushaltseinstellung unter Einstellungen → Allgemein → Kalender (gilt auf allen Geräten statt pro Browser). Ferien- und Feiertage sind in der Datumsleiste eingefärbt, stehen in den Tageskarten und als Zeile unter der Woche; ohne Ferien in der Woche nennt der Kalender die nächsten Ferien und den nächsten Feiertag. Home Assistant lädt pro Bundesland und Art einmal laufendes und folgendes Jahr von OpenHolidays (ODbL) und cached 24 Stunden. / Household-wide school breaks and public holidays per German state, shown in the strip, day cards and as next-up line; one provider request per year.
- Weniger Text: über 100 Erklär- und Absicherungstexte entfernt (z. B. „Planung kann sich noch ändern“, Untertitel unter Seitentiteln, Hinweise unter Schaltern). / Removed over 100 explanatory helper texts across the app.
- Einstellungen: Tabs als Pillen, Module als schlichte Schalterliste ohne Beschreibungen, neuer Abschnitt Kalender mit Bundesland, Schulferien, Feiertagen und Essenskalender, kompaktere Farbthemen. / Settings: pill tabs, plain module switch list, new Calendar section, compact themes.

## 0.50.0

- Startseite anpassen: **Aufgaben anzeigen für** und **Beim Öffnen zeigen** stehen direkt in „Startseite anpassen“ und speichern sofort. Der alte Editor „Meine Startseite“ und die alten Startseiten-Karten sind nirgends mehr erreichbar. / Person filter and start area live in Customize Today; the legacy dashboard editor is gone.
- Einkauf auf Heute: Artikel lassen sich abhaken, auch wenn auf der Einkaufsseite eine HA-Liste ausgewählt ist. / Today shopping items can be ticked regardless of the selected list on the shopping page.
- Demo ausführlicher: drei Personen (neu: Kind Mia), 18 Aufgaben, acht Einkaufsartikel, neun Vorräte, fünf Rezepte, sechs Mahlzeiten, vier Wartungen, vier Belohnungen, fünf Räume und ein Seitenhinweis unter dem Demo-Banner. / Richer demo household with page hints.
- Vorräte: Löschen ist als Text beschriftet statt nur „×“. Kalender: leere Tage strecken sich am Desktop nicht mehr auf die Höhe des Nachbartags. / Labelled pantry delete; empty calendar days keep their compact height.
- Qualität: Neuer Test öffnet jeden Bereich auf Handy und Desktop in beiden Sprachen und prüft Skriptfehler, seitlichen Überlauf und Bedienflächen unter 40 px; läuft auch in WebKit. / New all-areas sweep test in Chromium and WebKit.

## 0.49.1

- Heute ohne Dopplungen: Die Karte „Schnell erfassen“ entfällt, weil das **+** in der Kopfzeile dieselben fünf Einträge bietet und jede Karte ihren eigenen Hinzufügen-Button hat. Die alten Startseiten-Karten unter „Wochenfortschritt & Haushaltsstatus“ entfallen auf Heute; der Familienfortschritt (Sterne, Ziele) erscheint als normale Karte. / Today without duplicates: no Quick add card and no legacy status cards; family progress shows as a regular card.
- Ein Einstieg zum Anpassen: „Ansicht anpassen“ öffnet und schließt „Startseite anpassen“ direkt unter dem Titel; der zusätzliche Kasten am Seitenende entfällt. / One customization entry point below the title.
- Abstände: Checkboxen in Aufgaben- und Einkaufszeilen stehen mit 12 px Abstand zum Text. / Tighter checkbox spacing.
- Smartphone: Die untere Leiste liegt wieder bündig am unteren Rand, damit unter ihr kein heller Streifen bleibt. / Bottom bar flush with the screen edge again.

## 0.49.0

- Navigation vereinheitlicht: Seitenleiste und Mehr-Menü nutzen dieselben Gruppen (Alltag, Küche & Einkauf, Zuhause, Familie, Verwaltung) und dieselben Namen wie die Seitentitel („Meine Aufgaben“, „Alle Aufgaben“, „Einkaufsliste“, „Essensplan“). Projekte, Statistiken, Benachrichtigungen und KI & Integrationen sind nicht mehr unter „Weitere Bereiche“ versteckt; „Alle Aufgaben“ steht direkt unter Alltag. / Unified navigation: same groups and names in sidebar, More sheet and page titles; nothing hidden under "More areas".
- Inhalt vor Werkzeugen: Heute (Smartphone) zeigt Termine, Aufgaben, Speiseplan, Einkauf, Familie, dann Schnell erfassen; auf dem Desktop sind beide Spalten ausgeglichen. Kalender zeigt Wochenbilanz und Tage vor Kalenderverbindung und Ferien; leere Tage sind kompakt; die verwaiste Überschrift „Wochenübersicht“ steht wieder über den Tagen. Essensplan zeigt die Woche vor dem eingeklappten Wochenvorschlag. Vorräte zeigen die Liste vor dem Formular. / Content before tools on Today, Calendar, Meal plan and Pantry.
- Fehlerbehebung: „Ansicht anpassen“ ersetzte die Startseite durch einen alten Editor mit leerem Kasten „Keine sichtbaren Bereiche“. Jetzt öffnet der Button die Heute-Karten; Person und Startbereich sind darin erreichbar. / Fix: Customize view opened a legacy editor with an empty box.
- Abstände: Checkboxen in Heute-Listen sitzen am Kartenrand statt mit großem Abstand zum Text; Filterfelder in „Alle Aufgaben“ sind auf dem Hintergrund wieder sichtbar; Fortschrittsring auf dem Smartphone entfernt, die drei Kennzahlen bleiben. / Spacing and visibility fixes.
- Texte: „1 Zutat fehlt“, „1 Aufgabe in der Bibliothek“, „1 von 1 Aufgabe“. / Singular forms.

## 0.48.1

- Kachel-Design auf allen Seiten: große Seitentitel ohne Kopf-Kasten, Aktionen als Pillen (sekundär dezent, primär in Akzentfarbe), runde Eingabefelder, Filter als Pillen, die auf dem Handy eine Zeile teilen, Segment-Auswahl als Pillen, leere Zustände als gestrichelte Kacheln, schwebende untere Navigationsleiste. / Tile design on every page: large titles, pill actions, rounded fields and filters, pill segments, dashed empty states and a floating phone tab bar.
- Fehlerbehebung: Eingeschaltete Modul-Schalter in den Einstellungen zeigten ihre Akzentfarbe nicht, weil eine spezifischere Regel sie überschrieb. / Fix: enabled module switches did not show the accent track.
- Fehlerbehebung: Wörter auf Buttons brachen mitten im Wort um (z. B. „Importiere|n“); jetzt sprachabhängige Silbentrennung. / Fix: button labels broke mid-word; now language-aware hyphenation.
- Vorräte und Benachrichtigungen: Zeilenaktionen stehen nebeneinander statt als hohe Button-Stapel. / Row actions sit side by side instead of stacking.
- Geprüft: alle 18 Bereiche auf Desktop und Handy, hell und dunkel, ohne Skriptfehler, Überlauf oder zu kleine Bedienflächen; alle Oberflächenaktionen gegen die Backend-Aktionen abgeglichen. Seitenkopf-Test auf das neue Titel-Layout umgestellt. / Audited all 18 areas on desktop and phone in light and dark; all UI actions cross-checked against the backend.

## 0.48.0

- Kachel-Design nach dem Vorbild moderner Home-Assistant-Themes: Hinweise stehen als „Gut zu wissen“-Leiste oben auf Heute und verschwinden, wenn nichts ansteht. Kartenüberschriften, Schnellerfassung und Mahlzeiten nutzen runde, farbig hinterlegte Symbole; Statuszahlen und Schnellaktionen sind Kacheln, Karten erhalten feine Haarlinien statt Schatten, Aktionen Pillenform. Alle acht Farbwelten, Hell/Dunkel und 44-px-Bedienflächen bleiben erhalten. / Tile design: attention strip at the top of Today (hidden when clear), round tinted icons, tile metrics and quick actions, hairlines instead of shadows and pill actions; palettes, light/dark and 44 px targets retained.
- Fehlerbehebung #141: Mahlzeiten, Rezepte und das Archivieren von Wartungen schlugen mit „Zugriff verweigert“ fehl, weil die Oberfläche den internen Schaltflächennamen statt der Backend-Aktion sendete. / Fix #141: meal and recipe deletion and maintenance archiving sent the UI action name instead of the backend action and were rejected as unauthorized.
- Fehlerbehebung #142: Einträge aus dem verknüpften externen Essenskalender (z. B. Mela) erscheinen jetzt auch auf Heute unter „Heute auf dem Speiseplan“; der Hinweis „Heute ist noch keine Mahlzeit geplant“ entfällt dann. Nur Lesen, Abfrage höchstens alle zehn Minuten. / Fix #142: external meal calendar entries now appear on Today and suppress the empty-meal hint; read-only, refreshed at most every ten minutes.
- Regressionstests für die gesendeten Aktionsnamen, externe Mahlzeiten auf Heute und die Hinweisunterdrückung. / Regression coverage for action names, external meals on Today and hint suppression.

## 0.47.20

- Neue Aufgaben werden im Aufgabenbereich in einem eigenständigen Formular erstellt, auch aus der globalen Schnellerfassung. Die bestehende Aufgabenbibliothek wird während der Eingabe nicht angezeigt. / Create tasks in a dedicated Tasks form from global quick add or the Tasks area, without showing other tasks.
- Aufgabenbibliothek: kompakte, durchsuchbare Liste mit 25 Einträgen pro Seite, direkten Einzelaktionen und bestehenden Filtern. Bearbeitung und Löschen erfolgen einzeln; bestehende Aufgaben werden über die unveränderte revisionsgesicherte Konfiguration erhalten. / Compact searchable task library with 25 entries per page, direct single-task actions and existing filters, preserving revision-protected configuration.
- Datumsdarstellung: gemeinsame Umwandlung sichtbarer ISO-Datumsangaben in TT.MM.JJJJ, inklusive Abholterminen und ganztägigen Kalenderterminen. Interne Werte und native Datumsfelder bleiben ISO-kompatibel; die Darstellung nativer Felder richtet sich nach Browser und Betriebssystem. / Format visible ISO dates as DD.MM.YYYY, including collection and all-day dates; preserve internal values and native date fields.
- Regressionstests für Schnellerfassung, große Aufgabenbibliotheken, Datumsdarstellung und revisionsgesicherte Speicherung. / Regression coverage for quick add, large catalogs, date presentation and revision-protected saves.

## 0.47.19

- Zusammengefasster Entwicklungskandidat 0.47.12–0.47.19 auf Basis von 0.47.11. / Consolidated product-quality candidate covering 0.47.12–0.47.19.
- Heute-Karten: Einkauf, Speiseplan, Familienübersicht, Schnellerfassung und Hinweise einzeln ein- oder ausblenden; sofortige lokale Speicherung pro Konto und Browser, mit Zurücksetzen. Aufgaben und freigegebene Termine bleiben erhalten. / Toggle optional Today cards individually, persist account-scoped browser preferences and restore defaults. Tasks and authorized appointments remain available.
- Terminvorschau: bis zu drei laufende, bevorstehende oder ganztägige Termine mit Zeitspanne; weitere Termine im Kalender. Bei veralteten Daten kein aktueller Laufend-Status. / Up to three ongoing, upcoming or all-day events with time ranges; more in Calendar, no live status on stale data.
- Bedienelemente und Layout: einheitliche 44-px-Kartenaktionen, flexible Beschriftungen, dynamisch weniger Spalten bei ausgeblendeten Karten und korrigierte kompakte Desktop-Navigation. / Consistent card actions, responsive labels and adaptive columns with compact desktop sidebar.
- Rendering: Tagesaufgaben einmal pro Ansicht auswerten, Familienaufgaben in einem Durchlauf zählen und ausgeblendete Mahlzeiten-/Hinweiskarten nicht erzeugen. / Evaluate Today tasks once per render, count family tasks in one pass and avoid creating hidden meal/reminder cards.
- Regressionstests, zweisprachige Anleitung, Versionsabgleich und Screenshot-Route für die Karteneinstellungen ergänzt. / Add regression tests, bilingual guide, version alignment and capture route for card settings.

## 0.47.11

- Heute: Aufgaben, Termine und Einkauf zuerst; keine doppelte Tagesüberschrift, Familienplan bei der Familie, zusätzliche Wochen- und Haushaltsdetails gebündelt. / Today prioritizes tasks, appointments and groceries, removes the duplicate heading, groups family and supplementary details.
- Desktop-Menü: einklappbare Symbolleiste mit Beschriftungen für assistive Technologien und lokal gespeicherter Auswahl. / Collapsible desktop icon rail with accessible labels and locally persisted choice.
- Kalendervorschau: Kalender direkt auf Heute auswählen und ausdrücklich aktivieren oder deaktivieren. / Select and explicitly enable or disable calendars directly on Today.
- Ferien und Feiertage: keine leere Quellenkarte auf Heute; relevante regionale Termine erscheinen in der Terminkarte. Einstellungen und Quellenangaben bleiben im Kalender. / Hide empty regional cards on Today; relevant regional dates appear with appointments. Settings and attribution remain in Calendar.
- Tagesaufgaben berücksichtigen den ausgewählten Personenfilter bei unveränderter serverseitiger Berechtigungsprojektion. / Today totals respect the selected household scope without expanding server-side permissions.

## 0.47.10

- Aufgabenbibliothek: Aufgabenname über die volle Breite, Löschaktion in der Kopfzeile und responsive Gruppierung von Raum, Projekt und Priorität. / Full-width task name, delete action in the heading, responsive room/project/priority fields.
- Familienplan: kompakter Einstieg auf Heute, eindeutige Schließen- und Zurück-Aktionen, aufklappbare Eingabeformulare und kein erneutes Öffnen durch verspätete Antworten. / Compact Today entry, explicit close and back actions, collapsible creation forms and no reopening on late responses.
- Einkaufsliste: Scrollposition beim Abhaken in lokalen und HA-Listen wiederherstellen, sofern der Listen- und Kontokontext unverändert ist. / Preserve scroll position on item toggles in local and HA lists within the same list and account context.

## 0.47.9

- Zusammengefasster Designkandidat der Entwicklungsstufen 0.47.0–0.47.9: gemeinsame Abstände, ruhigere Typografie, reduzierte Schatten und konsistente Steuerelemente für alle Module. Acht Farbpaletten und bestehende Hell-/Dunkel-/Systemwahl bleiben erhalten. / Consolidated design candidate across stages 0.47.0–0.47.9 with calmer visual hierarchy, consistent spacing and controls; all eight palettes retained.
- Heute: Haushaltsfortschritt als Schwerpunkt, zurückhaltende Statuszahlen, kompaktere Schnellaktionen und konkretere Texte. / Household progress as the focal point, calmer metrics and compact quick actions.
- Aufgaben, Einkauf, Vorräte, Rezepte, Speiseplan, Kalender, Familie, Kinderdashboard, Belohnungen, Finanzen, Wartung, Projekte, Statistiken, KI, Integrationen und Einstellungen: abgestimmte modulspezifische Abstände, Oberflächen und Zustände. / Scoped presentation refinements across the listed modules, preserving existing behavior.
- Navigation: konsistente Symbolgröße, lesbare Gruppenbeschriftung, sichtbarer Tastaturfokus und weiterhin mindestens 44px Bedienflächen. / Consistent navigation icons, readable groups, keyboard focus and retained touch targets.
- Designmethodik inspiriert von Unslop, Damir Sokolovsky (@heydamir), CC BY 4.0, https://heydamir.design/unslop. / Design methodology credit.

## 0.46.11

- Einkaufsliste: kompakte gemeinsame Statusleiste, zusammenhängende offene Artikel mit Kategorieüberschriften, separate erledigte Artikel, klar sichtbare Mengen und Notizen sowie dezente Outline-Aktionen mit 44px Bedienflächen. / Compact status strip, unified category-grouped shopping list, separate completed items, visible quantities and notes, unobtrusive outline actions with 44px targets.

- Header, Schnellaktionen und mobile Navigation: keine dekorativen Eckpfeile mehr an Symbolmenüs; echte beschriftete Aufklappbereiche behalten einen integrierten Chevron. Mobile Direktziele ohne Zusatzpfeil, aktive Seite bleibt markiert. / Remove decorative corner arrows from icon menus and mobile navigation, retain inline indicators for actual labeled disclosures and current-page state.

- Einkaufsformular: Menge, Kategorie und Einkaufsziel als primäre Angaben; optionaler Freitext, eigene Kategorie und Notiz separat aufklappbar, ohne doppelte Mengensteuerung. Responsives Raster und klarer Leeren-/Abbrechen-Button. / Shopping form: primary quantity, category and destination; custom amount, custom category and note in a separate disclosure, no duplicated quantity controls, responsive layout and clear/reset action.

- Artikelsuche: zusammenhängendes, themegerechtes Dropdown mit dezenten Trennlinien statt einzelner Button-Rahmen; ruhigere Typografie, kompakte scrollbare Trefferliste, unveränderte Touch- und Tastaturauswahl. / Grocery search: unified themed dropdown with subtle separators instead of individual button borders, compact scrollable results and preserved touch/keyboard selection.
- Zusätzliche Browserprüfungen für Darstellung, Tastaturauswahl, Hell/Dunkel und schmale Ansichten. / Browser regression checks for dropdown appearance, keyboard selection, light/dark and narrow viewports.

## 0.46.10

- Einheitliche lokale Outline-Icons für alle Navigationsbereiche, Desktop, mobile Navigation und Schnellzugriffe; eindeutige Symbole für Haushalt, Personen, Inventar, Projekte, Statistik, Benachrichtigungen, Integrationen und Einstellungen / shared semantic outline icon registry across navigation surfaces, without external assets.

- Seitliche dekorative Akzentstreifen aus Navigation, Kalender, Hinweisen und Karten entfernt; aktive Auswahl bleibt über Hintergrundfarbe und Text erkennbar / remove decorative side accent stripes while retaining selection fills, labels and neutral dividers.

- Müllabfuhr: Abholtermine ohne Dauer (z. B. abfallApp) werden verarbeitet; manuelle Prüfung mit Ergebnis, Zeitstempel, Vorschau und Hinweisen auf Aufgabenlimit oder Kalenderfehler / zero-duration collection events accepted; manual check with results, timestamp, preview and actionable errors.
- Einheitliche Chevron-Indikatoren an aufklappbaren Bereichen und entsprechenden Steuerelementen / consistent disclosure chevrons across the interface.

- Aufgabenverteilung: optionaler, standardmäßig geschlossener Bereich unter dem Kalender statt dauerhaftem Infoblock; Geräteprüfung separat und Schließen jederzeit nach Berechnung möglich / optional collapsed task assignment assistant below the calendar; separate device opt-in and close action.

- Belohnungseditor: 16 px Abstand zum Aktionsbereich, gleich hohe Buttons und gleich breite mobile Button-Spalten; responsive Abstandstests / reward editor: separate form footer, aligned buttons and responsive spacing tests.

- Touch-feste Artikelauswahl mit direkter Übernahme in den Entwurf / touch-safe grocery suggestion selection with explicit draft update.
- Mengen-Stepper mit Zahleneingabe, Einheitenumrechnung und Freitext / quantity stepper with direct numeric entry, unit conversion and custom text.
- Kompakte Einkaufsseite und einheitliche Abstände, DE/EN; zusätzliche mobile Browserregressionen / compact shopping layout and additional mobile browser regression tests.

## 0.46.9

- 0.46.1: zweiwöchentliche Wiederholung ab Startdatum / fortnightly recurrence anchored to start date.
- 0.46.2: manuelle Unterrichtsausfälle pro Datum und einmalige Ersatztermine / manual per-date lesson cancellations and one-off replacements.
- 0.46.3: berechtigungsgeschützte personenbezogene Abwesenheiten / access-scoped personal absences.
- 0.46.4–5: optionale Anwesenheitsprüfung verknüpfter HA-Personen für Erinnerungen; unbekannter Zustand verhindert Versand; Aufgaben bleiben unverändert / opt-in linked HA presence gate for reminders, unknown status blocks delivery, tasks unchanged.
- 0.46.6: manueller Urlaubsmodus pausiert normale Haushalts-Push-Nachrichten / manual vacation mode pauses regular household push.
- 0.46.7: Abreise-/Rückkehrvorlage und eigene Checklistenphasen / departure-return template and custom checklist phases.
- 0.46.8: optionaler, standardmäßig deaktivierter HA-Binärsensor zum Urlaubsmodus / optional HA vacation mode binary sensor, disabled by default.
- 0.46.9: synchronisierte HA-/Android-Beta-Kennungen, DE/EN-Dokumentation und zusätzliche Regressionstests. Vollständige CI und Geräteabnahme ausstehend; keine Veröffentlichung. / Aligned HA/Android beta versions, bilingual docs and additional regression tests. Full CI and device acceptance pending; no release.

## 0.46.0

- Smart Family & Home: Unterrichtseinträge mit optionaler Ferienpause, Abgleich mit dem bestehenden regionalen Ferienkalender für die nächsten sieben Tage, sichtbare Kennzeichnung bestätigter Ausfälle und sicherer unbekannter Status bei fehlenden Daten. / Opt-in school holiday pause for lessons, rolling seven-day regional holiday comparison, visible confirmed cancellation status and fail-open unknown status.
- Keine Änderungen gespeicherter Termine oder Hintergrund-Erinnerungen. / No mutation of stored occurrences or background reminders.
- DE/EN, HA- und Android-Beta-Versionsgleichheit, Regressionstests für Einwilligung, Berechtigungen, Backup, Offlinebetrieb und Datumsgrenzen. / Bilingual, aligned HA/connected Android beta, consent, permissions, backup, offline and date boundary regression tests.

## 0.45.9

- 0.45.0–2: jährliche Anlässe, Urlaubsplanung, Packlistenvorlagen und bearbeitbare Ausflüge im bestehenden gemeinsamen Familienplan. / Annual occasions, trip planning, packing templates and editable outings in the existing shared plan.
- 0.45.3–5: private Stundenpläne, regelmäßige Aktivitäten, Ferienbetreuung und lokale Wiederholungen; Berechtigungen bleiben erhalten. / Private timetables, recurring activities, holiday childcare and local recurrence with existing permissions.
- 0.45.6–8: gemeinsame Familienwoche, separate Profilwoche, Packlistenfortschritt, responsive Eingaben und beschränkte Kinderansicht. / Shared family week, dedicated profile week, packing progress, responsive controls and restricted child view.
- 0.45.9: synchronisierte HA-/Android-Beta-Version, DE/EN-Anleitung und Regressionstests. Vollständige CI- und Geräteabnahme ausstehend. / Aligned HA/Android beta, bilingual guide and regression tests; full CI and device acceptance pending.

## 0.44.9

- 0.44.0–2: regionale Ferien- und Feiertagskalender für 16 deutsche Bundesländer via explizitem Opt-in, validierter öffentlicher OpenHolidays-API, Cache und unabhängiger Kalenderansicht. / Opt-in German regional school/public holidays with validated OpenHolidays requests, caching and independent calendar display.
- 0.44.3: Entsorgung getrennt vom Verbrauch erfassen, validierte Mengen und Backup-Felder. / Separate explicit disposal logging and validated backup fields.
- 0.44.4–6: Monatsrückblicke, Aufgabenverteilung, erfasste Plan-Ist-Differenz, Einkaufsbestand, Verbrauchs-/Entsorgungsstatistik und Datumsprüfung. / Monthly workload, matched plan/actual difference, shopping snapshot, consumption/disposal statistics and date review.
- 0.44.7–8: konfigurierbare Analysen, persönliche/gemeinsame Ansichten nach Berechtigung, optionale Monatskarte und responsive Hinweise. / Configurable insights, authorized personal/household views, optional monthly dashboard card and responsive advice.
- 0.44.9: synchronisierte HA-/Android-Beta-Version, DE/EN-Anleitung und Regressionstests. Live-Datenquelle, CI und Geräteabnahme noch zu verifizieren. / Aligned HA/Android beta, bilingual guide and regression tests; live provider, CI and physical-device acceptance pending.

## 0.43.9

- 0.43.0–1: wiederkehrende Erinnerungen und Verschieben auf morgen mit unverändertem Rhythmus; Versionsprüfung und Backup-kompatible Felder. / Recurring reminders and postponement without shifting cadence; version checks and backup-compatible fields.
- 0.43.2–4: fünf optionale tägliche Push-Regeln, zusammengefasste Anzahlen und erneute Empfängerprüfung vor Versand. / Five opt-in daily push rules, aggregate counts and recipient configuration recheck before delivery.
- 0.43.5: drei neue numerische Sensoren und ein Binärsensor für selbst eingerichtete HA-Automationen; keine automatische Gerätesteuerung. / Three numeric sensors and one binary sensor for user-configured HA automations; no automatic device control.
- 0.43.6–8: Filter, begrenzte Anzeigemengen, kontextuelle Erinnerungsentwürfe, mobile Bedienflächen und zusätzliche Regressionstests. / Filters, paginated lists, contextual reminder drafts, mobile controls and additional regression tests.
- 0.43.9: synchronisierte HA-/Android-Beta-Version, DE/EN-Anleitung und Release-Kandidat. Vollständige CI- und Geräteabnahme ausstehend. / Aligned HA/Android beta version, bilingual guide and release candidate. Full CI and device acceptance pending.

## 0.42.9

- 0.42.0–2: Wochenvorschläge mit optionalem Einkauf auch ohne vorhandene Zutaten, erweiterten lokalen Ernährungsprofil-Textabgleichen, erklärten Vorlieben und wählbaren Tagen. / Weekly meal suggestions can include grocery-only meals, extended local dietary text matching, preference explanations and selectable days.
- 0.42.3–5: mögliche Zeitüberschneidungen aktueller Kalender, ausgeglichenere Aufgabenempfehlungen mit Vorher-/Nachher-Auslastung und Hinweise auf nicht zugeordnete Aufgaben und arbeitsreiche Tage. / Possible timed calendar overlaps, fairer assignment advice with before/after loads, unassigned work and workload peak guidance.
- 0.42.6–7: optionales KI-Tagesbriefing mit expliziter Zustimmung und ausschließlich zusammengefassten Anzahlen; Einkaufsbedarf-Vorschau auch vor dem Anlegen neuer verknüpfter Mahlzeiten. / Optional consented AI daily briefing using aggregate counts only; shopping impact preview for new linked meals.
- 0.42.8–9: responsive Tagesauswahl, zugängliche Bedienelemente, DE/EN-Anleitung, synchronisierte HA-/Android-Beta-Version und zusätzliche Regressionstests. / Responsive day selection, accessible controls, bilingual documentation, aligned HA/Android beta version and regression tests. No native sign-in or Play release. Full CI and physical-device acceptance pending.

## 0.41.9

- Zusammengeführter Entwicklungsstand 0.39–0.41: einheitliche Abstände, responsive Karten, Desktop-Navigation, Einstellungen und Setup-Darstellung; Wochen- und Vorratsvorschau mit bestätigungsgebundenem Einkaufsabgleich. / Consolidated 0.39–0.41 development: consistent spacing, responsive cards, desktop navigation, settings and setup presentation; weekly and stock preview with confirmation-bound shopping reconciliation.
- Lokaler Katalog mit 5.000 zweisprachigen Bezeichnungen (819 eigene, 4.181 aus Open Food Facts abgeleitete Daten, ODbL 1.0); automatische Kategorien, Suchvorschläge, 12 Einheiten, Mengenregler und kompatible Umrechnung. Kategorien und Einheiten sind Vorschläge. / Offline catalog with 5,000 bilingual terms (819 original, 4,181 derived from Open Food Facts, ODbL 1.0); categories, autocomplete, 12 units, quantity slider and compatible conversion. Categories and units are suggestions.
- Optionales Kinderdashboard: Abenteuer, Entdecker oder Teens; eigene Aufgaben und Checklisten, acht Routinen und 22 Belohnungsideen, Kindershop mit ausdrücklicher Elternfreigabe. / Optional age-adaptive child dashboard, own tasks and checklists, eight routine and 22 reward ideas, child reward requests with explicit parent approval.
- Separat aktivierbares Taschengeld in Eurocent, bestätigte regelmäßige Buchungen, Wunschlisten und Sparziele, gemeinsame Familienziele und Aktivitäten mit optionalem Komoot-Tourenlink. Keine echten Zahlungen, Standortverfolgung oder automatische externe Synchronisierung; getrennte lokale Zugriffsdaten, vollständige HA-Sicherung erforderlich. / Optional euro-cent pocket money, confirmed periodic records, wishes and savings goals, shared family goals and activities with optional Komoot tour links. No payments, tracking or automatic external sync; separate local access data requires a full HA backup.
- Backend-, UI- und Browser-Regressionsprüfungen in DE/EN, zusätzliche WebKit-Familienprüfungen und synchronisierte HA-/Android-Beta-Versionsnummer. Android nutzt weiterhin die bestehende verbundene Weboberfläche; keine neue native Anmeldung oder Play-Veröffentlichung. / Backend, UI and browser regression coverage in DE/EN, additional WebKit family checks and aligned HA/Android beta version. Existing connected web interface; no new native login or Play release.

## 0.38.10

- Kompakte Einkaufsliste auf Smartphones: kürzere Überschrift, reduzierte Abstände, einheitliche Erfassungskarte, Details und Listenimport nebeneinander, offene Artikel und Einkaufswagen als kompakte Kennzahlen, kleinere Leerzustände. Desktop und vorhandene Funktionen bleiben erhalten. / Compact phone shopping list: shorter heading, tighter spacing, matching entry card, side-by-side details and paste actions, inline open/cart counts and smaller empty states. Desktop and existing functionality retained.
- Neue zweisprachige Browserprüfungen für kleine Displaybreiten, Hell/Dunkel und Rotation mit Entwurf. Android-Beta-Versionskennung synchronisiert, keine neue native Funktion. / Bilingual browser checks for small widths, light/dark and rotation with draft preservation. Android beta version aligned; no new native features.

## 0.38.9

- Desktop-Navigation und Heute-Übersicht überarbeitet, Kalenderauswahl vereinfacht; Wochen-, Agenda- und Quellenansicht, laufende Termine sowie explizite Feiertags- und Ferienkalender. / Revised desktop navigation and Today overview; calendar week, agenda and source views, ongoing events and explicit holiday categories.
- Einkaufsabgleich für Rezeptpositionen, Vorschau von Mengenänderungen, Übernahme freier Mahlzeitenplätze aus der Vorwoche und bestätigtes Kopieren offener HA-To-do-Namen. / Recipe shopping reconciliation, quantity change preview, copy free meal slots from previous week and explicit copy of open HA todo names.
- Berechtigungsgeschützte Kinderroutinen, gemeinsame Timer mit HA-Ereignis, Wandansicht mit Uhr und optionalem Wetter. / Permission-scoped child routines, shared timers with HA event, wall view with clock and optional weather.
- Android-Beta-Versionskennung synchronisiert; keine neue native Anmeldung oder Play-Veröffentlichung. Diskrete Ansicht ersetzt keinen Zugriffsschutz; Timer senden ohne Automation keine Push-Nachrichten. / Android beta version aligned; no new native login or Play release. Discreet view is not access control; timers do not send push notifications without automation.

## 0.36.15

- Freigegebener Designstudio-Entwurf: Linen-Farbwelt mit warmem Canvas, flachen Karten, Desktop-Seitenleiste und kompaktem Heute-Dashboard mit bis zu drei Spalten. Begrüßung, Schnellerfassung, Haushaltsmitglieder, Aufgaben-Fortschrittsring, Kalenderwochenleiste, Speiseplan und Einkauf aus den bereits freigegebenen echten Daten. / Approved Designstudio concept: warm Linen canvas, flat cards, desktop sidebar, Today dashboard with up to three columns and greeting, quick add, household members, task completion dial, calendar week strip, meal plan and shopping based on already authorized data.
- Acht Farbwelten (Linen, Salbei, Mist, Ozean, Lavendel, Sand, Terrakotta, Graphit), Hell/Dunkel/System und Schnellumschaltung; bestehende Farbauswahl wird beibehalten, Linen für neue Gerätepräferenzen. / Eight color palettes, light/dark/system and quick switch; existing color selection retained, Linen for new device preferences.
- Bestehende Navigation, Schreiboperationen und Zugriffskontrolle weiterverwendet. Browserprüfungen für den echten Host, Mobilrotation, berechnete Stile und Farbauswahl; Android-Beta-Versionsnummer synchronisiert, native Android-Ansichten bleiben unverändert. / Existing routing, write operations and permissions retained. Browser checks for production host, rotation, computed styles and color selection; Android beta version aligned, native Android screens unchanged.

## 0.36.14

- Sichtbare Design-Überarbeitung: neutraler Hintergrund im Salbei-Theme, markantere Navigation und Seitenüberschriften, eigenständige Heute-Karten mit Status-Icons und echtem Aufgabenfortschritt. Die visuellen Regeln greifen auch nach den modulbezogenen UI-Erweiterungen. / Visible redesign: neutral Sage canvas, stronger navigation and page headings, independent Today cards with status icons and actual task completion progress. Visual rules also apply after module-level UI extensions.
- Browser-Regression prüft zusätzlich berechnete Karten- und Kennzahlenstile. Android-Beta-Versionsnummer synchronisiert, keine neue native Funktion. / Browser regression additionally checks computed card and metric styling. Android beta version aligned; no new native features.

## 0.36.13

- Design-Evolution 0.36.0–0.36.12: eigenständige zentrale Design-Tokens, einheitliche Karten und Bedienelemente, ruhigere Darstellung für Heute, Aufgaben, Kalender, Küche, Familie, Finanzen und Einstellungen; bestehende Funktionen und Berechtigungen bleiben erhalten. / Original shared premium tokens, consistent cards and controls, calmer visual treatments across all household areas; existing functionality and permissions remain intact.
- Android: Entwicklungsstand 0.35 integriert, Material-3-Farben mit der Salbei-Palette abgestimmt, SDK 36 und native lokale Werkzeuge beibehalten; gemeinsame Versionsnummer 0.36.13. Keine produktive native HA-Anmeldung, kein Remote-Push, keine Play-Veröffentlichung. / Android 0.35 development integrated, Material 3 sage colors, SDK 36 and local tools retained; no production native login, remote push or store distribution.
- Zusätzliche automatisierte Viewport-, Design- und Kontrastprüfungen. Physische Geräte, VoiceOver/TalkBack und vollständige visuelle Abnahme bleiben erforderlich. / Additional viewport, visual-contract and contrast tests; physical-device, screen reader and full visual acceptance remain required.

## 0.27.10

Auf der Startseite stehen die heutigen Aufgaben, Termine und der Einkauf zuerst. Tippe auf „Meine Woche & gemeinsame Ziele“ oder „Haushalt im Überblick“, um Details einzublenden. Bei Warnungen ist die Haushaltsübersicht anfangs geöffnet. Im Essensplan liest der Screenreader beim Plus den Tag vor.

Today’s tasks, events and shopping come first on the home screen. Expand “My week & shared goals” or “Household overview” for details. Warnings expand the overview by default. Screen readers announce the date on meal plan add buttons.

- DE/EN · Sichtbarer Tastaturfokus und reduzierte Bewegung / Visible keyboard focus and reduced motion. Safari and VoiceOver on physical iPhones pending.

## 0.27.9

**Verbindungs- und Release-Stabilität / Connection and release reliability – candidate**

- iPhone recipe list: replace nested grids and percentage-height thumbnails with intrinsic flex rows and explicitly bounded image frames; regression coverage includes 24 entries, long titles, missing/loading images and repeated rotation.
- iPhone/HA panel: recompute navigation from measured container and visual viewport on rotation, resize and resume; retain the current view and unsaved input, keep one bottom dock, restore portrait recipe controls, and add production-host rotation regression tests. Physical iPhone verification is still required.

- Harden cancellable single-use OAuth attempts and isolate stale responses across reconnects; native HA OAuth remains disabled.
- Standalone prototype: one in-memory shopping addition, explicit revision review, conflict confirmation and no automatic replay after uncertain acknowledgements.
- Android: preserve the old local reminder until replacement is registered; retain valid address drafts across rotation without enabling unconfirmed connections; bind launch to the confirmed module.
- Retry only transient dependency/SDK downloads; mandatory unit, browser and emulator tests remain enabled.
- DE: Absicherung der Anmeldungsvorstufe, Sitzungstrennung, Einkaufsentwurf mit Konfliktprüfung, lokale Erinnerungen und Drehungswechsel. Keine produktive native Anmeldung, dauerhafte Offline-Synchronisation oder Remote-Push. Neue vollständige Abnahme und physische Endgeräteprüfung stehen aus.

## 0.26.9

**Native Android-Gerätefunktionen / Native Android device tools — consolidated candidate**

- 0.26.1: Six public widget shortcuts (tasks, shopping, recipes, calendar, meals, family); no household records.
- 0.26.2: Still-image QR and barcode scanning via delegated camera and image picker; local ZXing decoding and bounded temporary captures.
- 0.26.3: Native document picker for UTF-8 text, Markdown and JSON drafts, explicit plaintext text export, no automatic HA import.
- 0.26.4: Android text sharing in/out, preview before acceptance, manual clipboard transfer only.
- 0.26.5–0.26.6: Device screen-lock confirmation for encrypted local draft save/load; Android Keystore AES-GCM, atomic no-backup file, explicit deletion. Native HA OAuth still disabled: verified callback and production signing are unresolved.
- 0.26.7: Explicit local draft reminder, approximately 15 minutes, with no draft content in notification. Authenticated HA background sync and remote push are not implemented.
- 0.26.8–0.26.9: DE/EN native workspace, bounded I/O, preview and exit confirmation, stale-operation UI guard, JVM/Android/contract tests, synchronized build version and acceptance guide. Full new CI and real-device validation pending.

- Deutsch: Sechs Widget-Schnellzugriffe, lokale Barcode-/QR-Erfassung aus Bild oder Kamera, nativer Text-/Markdown-/JSON-Import als Entwurf, unverschlüsselter Textexport nach Bestätigung, Android-Teilen und Kopieren, per Gerätesperre geschützter AES-GCM-Entwurf sowie lokale Erinnerung. Keine direkte HA-Übernahme, native HA-Anmeldung, Hintergrundsynchronisation oder Remote-Push. Neue Abnahme steht aus.
- Prior 0.26.0 passed Quality (47502638732), Marketplace (47502638755), Android build and emulator (47502638704).

## 0.26.0

- Native local reminder with opt-in Android notifications, cancellation and approximate delivery; public home screen shortcuts for tasks, shopping and recipes.
- Native lokale Erinnerung mit optionaler Android-Benachrichtigung, Abbrechen und ungenauer Zustellzeit; öffentliche Startbildschirm-Schnellzugriffe auf Aufgaben, Einkauf und Rezepte.
- Fix inherited JavaScript test injection and explicit emulator AVD directory. CI and real device acceptance pending.

## 0.25.10

**Android – vollständige HA-Oberfläche / Full HA panel**

- Browsergestützte Android-App-Ansicht (Custom Tabs) mit 19 Startbereichen aus der bestehenden Alltagshub-Navigation. / Browser-owned Android app view (Custom Tabs) with 19 launch areas matching the existing Alltagshub navigation.
- Dieselbe serverseitige Fachlogik, dieselben Daten und Berechtigungen wie in HA; keine zweite Haushaltsdatenbank oder nachgebauten Module. / Same HA-backed domain logic, data and permissions; no second household store or simulated modules.
- Einmalige, erlaubnisgeprüfte Modulnavigation nach erfolgreichem Snapshot-Laden; deaktivierte Module, eingeschränkte Konten und unberechtigte Einstellungen bleiben gesperrt. / One-shot authorized navigation after snapshot loading; disabled modules, restricted accounts and unauthorized settings remain blocked.
- HTTPS-Adressprüfung, Zielbestätigung, sichtbare Browseradresse, keine nativen Zugangsdaten, kein eingebetteter WebView. Externe Browseralternative nur nach Bestätigung. / HTTPS validation, destination confirmation, visible browser address, no native credentials or embedded WebView; separately confirmed fallback.
- Java-/Python-Vertragstests für die 19 Routen, zweisprachige Browsertests und verbesserte Emulator-Startdiagnose. / Java/Python route contracts, bilingual browser tests and improved emulator boot diagnostics.
- 0.25.9 HA-Qualität, Marketplace und signierter Debug-Build erfolgreich; Emulator startete nicht. Neue vollständige CI und reale Android-Endgeräteprüfung offen. / Prior HA quality, Marketplace and signed debug build passed; emulator did not boot. New CI and real-device acceptance pending.
- Keine native Standalone-Oberfläche, keine native OAuth-Sitzung, keine garantierte Android-spezifische Geräteintegration oder Offline-Synchronisation. / No native standalone UI, native OAuth session, guaranteed Android-specific device integration or offline sync.

## 0.25.9

**Android Connect – HA-verbundener Testkandidat / HA-connected beta candidate**

- Deutsch/Englisch: geführte HTTPS-Adressprüfung, ausdrückliche Bestätigung und Öffnen des bestehenden HA-Panels in einer externen App. / Guided HTTPS address validation, explicit confirmation and opening the existing HA panel in an external application.
- Native helle/dunkle Darstellung, App-Icon, zugängliche Bedienelemente; geprüfte Adresse ausschließlich im Arbeitsspeicher bei Konfigurationswechsel. / Native light/dark theme, app icon, accessible controls; validated origin retained only in memory across configuration changes.
- Datensparsame Diagnose und freiwilliges GitHub-Feedback. Keine Serveradresse, Zugangsdaten oder privaten Inhalte im Diagnosebericht. / Redacted diagnostics and opt-in GitHub feedback; no server address, credentials or private content in the report.
- Versionierter Debug-APK-Build, Signaturprüfung und SHA-256-Prüfsumme, neue Emulator-Instrumentation und JVM-Tests. / Versioned debug APK build, signature verification, SHA-256 checksum, emulator instrumentation and JVM tests.
- Keine native Anmeldung, keine direkte Netzwerkerreichbarkeitsprüfung, keine Standalone-Haushaltsoberfläche. Browser/HA-App verwaltet die Anmeldung. / No native sign-in, direct network reachability probe or standalone household UI. Browser/HA app handles sign-in.
- 0.24.9 CI vollständig bestanden (47495989544, 47495989432, 47495989491). Finale 0.25.9 CI, Emulator- und reale Endgeräteabnahme offen. Keine Veröffentlichung vor vollständiger Freigabe. / Prior candidate CI passed. Final CI, emulator and physical-device acceptance pending; no publication before acceptance.

## 0.24.9

**Plattformkern und Standalone-Machbarkeit / Platform core and standalone feasibility**

- Entwicklungsprototyp ohne HA-Laufzeit: lokal persistente SQLite-Einkaufsliste, pro Konto isoliert, gemeinsame validierte Einkaufslogik. / Development prototype independent of HA runtime: persistent SQLite shopping list, account-isolated, shared validated shopping logic.
- Explizite Sitzungsvergabe durch vertrauenswürdigen Host, Ablauf und Widerruf, keine dauerhafte Tokenablage. / Trusted-host session issuance, expiry and revocation, no persistent token storage.
- Transaktionale Revisionskontrolle, begrenzte idempotente Wiederholungen und keine automatische Offline-Synchronisation. / Transactional revision checks, bounded idempotent retry and no automatic offline synchronization.
- Separater Bridge-Client mit expliziter Capability-Grenze; kein HA-Emulator. / Separate bridge client with explicit capability boundary; no HA emulator.
- Korrektur der beiden 0.23.9-Familienagenda-Test-Fixtures für den neuen serverseitigen Endpunkt; Endgerätetests und erneute CI-Abnahme offen. / Updated two 0.23.9 family agenda test fixtures for the new server endpoint; physical device and renewed CI acceptance pending.
- Automatisierte Vertrags-, Persistenz- und Smoke-Tests ergänzt. Standalone-Produktionslogin, verschlüsselte Speicherung, Netzwerktransport, geräteübergreifende Synchronisation und vollständige App-Oberfläche sind nicht implementiert. / Contract, persistence and smoke tests added. Production standalone login, encrypted storage, network transport, cross-device synchronization and full app UI are not implemented.

## 0.23.9

**Familienerlebnis und iPhone-Layout – konsolidierter Entwicklungskandidat / Family experience and iPhone layout – consolidated development candidate**

- Smartphone-Navigation bleibt auch auf kurzen Touch-Viewports im Querformat erhalten. Kompakte Leiste, Safe-Area-Abstände, keine Umstellung auf Desktop-Navigation. / Phone dock remains available in short touch viewports, with compact controls and safe-area spacing.
- Geschlossene Rezeptimporte und Vorlagen reservieren keinen unsichtbaren Platz. Wiederholte Drehungswechsel mit Suchtext, Kategorie, Favoriten und Ergebnisliste als Browser-Regression abgedeckt. / Closed recipe disclosures do not reserve hidden space; repeated rotation with active filters and list is covered by browser regression tests.
- Persönlicher Wochenfortschritt anhand der authentifizierten Kontoverknüpfung, eigene Belohnungspunkte, gemeinsame aggregierte Ziele. / Account-linked weekly progress, own reward points and aggregated shared goals.
- Kinderansicht erhält ausschließlich eigenen Aufgabenfortschritt; keine neuen privaten Profil- oder Belohnungsrechte. / Child view receives own task progress only; no new private-profile or reward permissions.
- Gemeinsame Familienagenda wird serverseitig auf freigegebene Profile und minimale Terminfelder begrenzt; private Notizen, Noten und persönliche Profile werden nicht übertragen. / Shared agenda is authorized and minimized server-side, excluding private notes, grades and personal profiles.
- Familienabfragen an exakte Sitzung gebunden; Mitgliedschaft nach Agendaabfrage erneut geprüft. / Family requests scoped to the exact session with membership rechecked after agenda fetch.
- Python-, Chromium- und WebKit-Regressionen ergänzt; CI und physische iPhone-/Android-Abnahme noch offen. / Regression tests added; final CI and physical-device acceptance pending.

## 0.22.9

**Konsolidierter Entwicklungskandidat / Consolidated development candidate**

- Zusammenführung der Meilensteine 0.22.2–0.22.8 mit Versionsabgleich, Regressionstests und DE/EN-Dokumentation. / Consolidated milestones 0.22.2–0.22.8, version alignment, regression tests and bilingual documentation.
- CI, reale Endgeräte, HA-Entitätsberechtigungen und realer AI Task Anbieter müssen abschließend verifiziert werden. / Final CI, physical devices, real HA permissions and live AI Task provider acceptance remain open.

## 0.22.8

- Responsive Vorschau- und Empfehlungsbereiche, Sitzungs-/Entsperrungsgrenzen, automatisierte Python- und Browser-Regressionen für DE/EN und WebKit.
- Responsive review panels, session/unlock scoping and Python and bilingual browser regressions including WebKit.

## 0.22.7

- Optionaler, einmaliger Statuscheck vorhandener Geräteverknüpfungen mit HA-Leseberechtigung. Keine neuen automatischen Auslöser, keine Gerätesteuerung oder automatische Erledigung durch diesen Check.
- Opt-in snapshot of existing linked devices with HA read permission. No new automatic trigger, device control or automatic completion from this check.

## 0.22.6

- Aufgabenfokus: überfällige, heutige und kommende Aufgaben nach konfigurierter Priorität. / Task focus: overdue, today and upcoming tasks ordered by configured priority.

## 0.22.5

- Erklärbare Zuweisungsvorschläge nach Verfügbarkeit, Wochenbudget und Arbeitslast; feste und manuelle Zuweisungen bleiben unverändert. Einzelbestätigung mit Revisionsprüfung.
- Explainable assignment suggestions based on availability, capacity and workload, preserving fixed and manual assignments. Individual confirmation with revision check.

## 0.22.4

- Voraussichtliche Fehlmengen aus vorhandenen und vorgeschlagenen Mahlzeiten; bestehende Einkaufsartikel markiert. Erst Mahlzeiten speichern, dann im Zutatenabgleich Einkauf bestätigen.
- Estimated shortfalls from current and proposed meals, marking existing shopping items. Save meals first, then confirm shopping in the ingredient check.

## 0.22.3

- KI-Rezeptentwürfe gezielt auf freie Mittag- oder Abendessensplätze übernehmen, vollständige Rezepte prüfen und einzeln speichern. Explizite Anfragevorschau und Einwilligung bleiben erforderlich.
- Copy full AI recipe drafts into selected free lunch or dinner slots; review and save individually. Explicit request preview and consent remain required.

## 0.22.2

- Vorhandene individuelle Ernährungsprofile optional für lokale Wochenvorschläge auswählen. Erkannte Ausschlussbegriffe filtern, Abneigungen und Vorlieben beeinflussen die Reihenfolge. Ernährungsweise und Allergene manuell prüfen.
- Explicit selection of existing food profiles for local weekly suggestions. Detected exclusions are filtered, dislikes/preferences influence ranking. Dietary style and allergens require manual review.

## 0.22.1

**Intelligente Wochenplanung / Intelligent weekly planning**

- Lokale Wochenvorschläge für freie Mittags- oder Abendessensplätze. Zutatenbedarf bestehender zukünftiger Mahlzeiten wird rechnerisch abgezogen und Vorräte nur einmal zugeteilt.
- Local weekly suggestions for open lunch or dinner slots, with known stock allocated once after accounting for existing upcoming meals.
- Bestehende Mahlzeiten und geladene externe Kalendertage bleiben unberührt. Jeder Vorschlag wird einzeln geprüft und gespeichert; veraltete Entwürfe werden beim Speichern abgewiesen.
- Existing meals and loaded external calendar dates are preserved; individual review and save are required. Stale drafts are rejected on save.
- Keine Allergen-Garantie, keine tatsächliche Vorratsreservierung, keine KI-Anfrage. / No allergy guarantee, actual stock reservation or AI request.
- Backend and bilingual browser regression tests added; candidate CI and physical-device acceptance pending.

## 0.22.0

**Intelligenter Haushalt – Entwicklungskandidat / Intelligent household – development candidate**

- Rezeptvorschläge im Mahlzeiteneditor anhand lokaler Vorräte und gewählter Portionen; nachvollziehbare Abdeckung, Fehlmengen und unklare Zutaten.
- Pantry-based recipe suggestions in the meal editor, scaled to selected servings, with separate covered, missing and unknown ingredient counts.
- Keine automatische Speicherung, keine externe KI-Anfrage und keine Allergen-Garantie. / No automatic writes, external AI request or allergy guarantee.
- Unit regression tests added; full candidate and physical-device acceptance pending.

## 0.21.9

**Konsolidierter Qualitätskandidat / Consolidated quality candidate**

- Vollständige Versionsprüfung aller lokalen Frontend-Importe einschließlich dynamischer Importe; Abnahmecheckliste für echte Endgeräte. / Validate all local frontend imports including dynamic imports; physical-device acceptance checklist.
- 0.21.x bleibt interner Entwicklungskandidat, keine separate stabile Veröffentlichung. / Internal milestone only, not a separate stable release.

## 0.21.8

- Smartphone-Navigation behält den Tastaturfokus bei Aktualisierungen; Entwurfswechsel werden nach Bestätigung erneut geprüft. / Preserve mobile shortcut focus on refresh; revalidate draft navigation after confirmation.

## 0.21.7

- Alte Sitzungs-, Status- und Sperrantworten können keine neuere Sitzung überschreiben. / Old session status and lock responses cannot overwrite a newer session.

## 0.21.6

- Mehrdeutige JSON-Sicherungen und ungültige Versionskennungen werden vor der Wiederherstellung abgewiesen. / Reject ambiguous JSON backups and invalid schema identifiers before restore.

## 0.21.5

- Rezeptvorschauen pro Anfrage wiederverwenden; fehlende Bilder und seltene Kategorien robust behandeln. / Reuse thumbnails within a request; handle missing previews and rare categories reliably.

## 0.21.4

- Einheitlicher berechtigungsgeprüfter Kalender-Lesezugriff für den Essensplan. / Consistent permission-checked calendar reads for meal planning.

## 0.21.3

**Suchperformance / Search performance**

- Titel-Treffer überspringen unnötige Normalisierung langer Rezepttexte; Rangfolge und Gesamtzahl bleiben erhalten. / Title matches skip unnecessary long-text normalization while preserving rankings and totals.
- Hotfix 0.20.26 vollständig übernommen; beide Sprachvarianten und Testabdeckung bleiben erhalten. / Integrate hotfix 0.20.26, retaining both languages and test coverage.

## 0.21.2

**Zuverlässige Wiederholungen / Reliable retries**

- Schreibwiederholungen bleiben auf Konto, Berechtigung und Sitzung begrenzt. Verspätete Antworten können keine neueren Wiederholungen löschen. / Mutation retries are scoped to account, privilege and session; late responses cannot delete newer retry entries.
- Antworten nach einer Einstellungssperre werden verworfen. / Responses after settings lock are rejected.
- Interner Entwicklungskandidat, keine separate Veröffentlichung. / Internal development candidate, no separate release.

## 0.21.1

**Tastaturnavigation / Keyboard navigation**

- Fokus bleibt bei einer erneuten Darstellung erhalten; beim Schließen eines Menüs kehrt er zum Menükopf zurück. / Preserve focus across rerenders; return focus to the menu summary when closed.
- DE/EN-Browsertests und Anleitungen aktualisiert. / Updated bilingual browser tests and guides.

## 0.21.0

**Sitzungs- und Cache-Isolation / Session and cache isolation**

- Veraltete Ansichten werden bei Daten- und Datumswechsel frühzeitig verworfen; explizite Sperren und Berechtigungsänderungen leeren die betroffenen Projektionen. / Evict stale projections on data/date changes and explicit account or device access changes.
- Erneuerte Sitzungen erhalten ein neues Live-Abonnement; verspätete Antworten älterer Sitzungen werden ignoriert. / Renewed sessions use a fresh live subscription and ignore stale responses.
- Einheitliche Cache-Versionierung auch für verschachtelte Frontend-Module; zusätzliche Regressionsprüfungen. / Consistent cache-busting for nested frontend modules; added regression checks.

Interner Entwicklungsschritt, kein separater stabiler Release. / Internal development milestone, not a separate stable release.

## 0.20.26

**Mobiler Hotfix / Mobile hotfix**

- Smartphone-Navigation bleibt in regulären Einstellungen erhalten; ungespeicherte Änderungen werden vor dem Verlassen abgefragt. Kompakte Fertig-/Abbrechen-Aktion. / Retain phone navigation in regular settings, confirm unsaved changes, compact Done/Cancel control.
- Lokalisierte schließbare Fehlermeldungen; veraltete Modulfehler werden beim Wechsel in Essensplan oder Einstellungen zurückgesetzt. Zugriffsprüfungen bleiben unverändert. / Localized dismissible errors; clear stale module errors on entering meals or settings without weakening access checks.
- Home Assistant AI Task erhält ein Ausgabeschema; validierte strukturierte Antworten und begrenzte alternative Rezeptformate werden unterstützt. / Request structured AI Task output and validate bounded alternate recipe formats.

Kein automatischer HA-Neustart. / No automatic HA restart.

## 0.20.25

**Konsolidierter UX- und KI-Release-Kandidat / Consolidated UX and AI release candidate**

- 0.20.11–0.20.13: gemeinsame Layoutregeln, fokussierbare Navigation, eindeutige Modulrouten / shared layout rules, focus-safe navigation and unique module routes.
- 0.20.14–0.20.15: automatische Kalenderaktualisierung, kompakter Familienüberblick / automatic calendar refresh and compact family overview.
- 0.20.16–0.20.17: getrennte Aufgabenkarten, direkte Planung und Projektzuordnung im Entwurf / distinct task cards, inline scheduling and draft project assignment.
- 0.20.18–0.20.19: fokussierte Küchenaktionen, verständlichere Finanz- und Organisationsansichten / focused kitchen actions, clearer finance and organization views.
- 0.20.20–0.20.22: haushaltsweit gespeicherte Text-/Bildanbieter, eindeutige KI-Aktionen, Verbindungstest / household-wide text/image provider defaults, contextual AI actions and connectivity test.
- 0.20.23–0.20.24: strukturierte Essenspräferenzen, exakte Anfragevorschau, Backup-Isolation und Regressionstests / structured meal preferences, exact request preview, backup isolation and regression tests.
- 0.20.25: konsistente Versionsangaben, aktualisierte DE/EN-Anleitungen und Abnahme vor Veröffentlichung / consistent versions, updated bilingual guides and acceptance before publication.

Kein automatischer HA-Neustart. / No automatic HA restart.

## 0.20.10

**Haushaltsmitglieder und Inventar / Household members and inventory**

- Eigene gerahmte Karte pro Haushaltsmitglied mit eindeutigem Kopf, aktualisiertem Namen, Verfügbarkeit und Ernährungsprofil. / Separate framed editor for each household member with a clear heading, live name, availability and food profile.
- Ernährungsfelder auf kleinen Ansichten einspaltig und auf großen Ansichten bündig ausgerichtet. / Single-column food fields in narrow layouts, aligned on wide layouts.
- Klare Unterscheidung zwischen Haushaltsmitgliedern für Aufgaben und Familienorganisation für private/freigegebene Profile. / Explicit distinction between chore scheduling members and private/shared family profiles.
- Inventar: vollbreite Suche im eigenen Bereich, konsistente Abstände und Leerzustände mit passenden Aktionen. / Full-width inventory search, consistent spacing and actionable empty states.

- Familienkalender automatisch aktualisieren, kompakte Kalenderwahl, gleich hohe Schnellaktionen, iOS-Datumsfelder und generische Familien-KI aus der Ansicht entfernt. / Automatic family calendar refresh, compact calendar selection, equal quick actions, bounded iOS date fields and removal of generic family AI from the view.

Keine Datenmigration oder Berechtigungsänderung. Kein automatischer HA-Neustart. / No data migration or permission changes. No automatic HA restart.

## 0.20.9

**Visuelle Essensplanung / Visual meal planning**

- 0.20.5: Lokale Rezeptvorschaubilder, kompakte Mehrfachkarten und Platzhalter / Local recipe thumbnails, compact multi-meal cards and placeholders.
- 0.20.6: Rezept und Kochmodus direkt von Heute öffnen, geplante Portionen übernehmen / Open recipe and cooking mode from Today with planned servings.
- 0.20.7: Tagesbezogener konservativer Zutatenabgleich und Zugang zum Wochenabgleich / Conservative daily ingredient summary and weekly check entry point.
- 0.20.8: Optionale KI-Illustration mit bildfähiger HA AI Task, expliziter Zustimmung und manueller Übernahme in den Rezeptentwurf / Optional AI illustration with image-capable HA AI Task, explicit consent and manual adoption into recipe draft.
- 0.20.9: Wochenplan-Vorschaubilder, DE/EN-Dokumentation und Regressionstests / Weekly meal thumbnails, bilingual documentation and regression coverage.
- Einheitliche gerahmte Seitenköpfe in allen Modulen, Einstellungen, Inventar und Benachrichtigungen; responsive Theme-Tokens / Unified framed module headings including settings, inventory and notifications, with responsive theme tokens.

Enthält alle bisher nicht separat veröffentlichten Änderungen seit 0.19.6. Kein automatischer HA-Neustart. / Includes all previously unreleased changes since 0.19.6. No automatic HA restart.

## 0.20.4

**Personalisierte Essensplanung / Personalized meal planning**

- 0.19.8: übersichtliches Mahlzeitenformular, separate Portionsanzeige und verständliche Rezeptsuche / Structured meal editor and empty recipe search.
- 0.19.9: lokale Ernährungsprofile in entsperrten Admin-Einstellungen / Local food profiles in unlocked admin settings.
- 0.20.0: vollständige KI-Rezeptvorschläge, explizite Übernahme ausgewählter Zutatenregeln in den sendbaren Text / Complete AI recipes and explicit copying of selected food rules to editable text.
- 0.20.1–0.20.2: lokale Rezeptbibliothek zuerst, identische Rezepte wiederverwenden, atomare Rezept- und Mahlzeitenspeicherung / Local recipe search, exact duplicate reuse and atomic recipe/meal save.
- 0.20.3: optionale Mitessende, bestehender Vorrats- und Einkaufsabgleich für verknüpfte Rezepte / Optional diners and existing stock/shopping comparison for linked recipes.
- 0.20.4: Regressionen, Datenschutzgrenzen, DE/EN-Anleitung und Screenshot-Aufnahmen / Regression coverage, privacy boundaries, bilingual guides and screenshots.

Enthält die bisher nicht separat veröffentlichte Version 0.19.7. Kein automatischer KI-Datentransfer, keine automatische Wochenübernahme und kein automatischer HA-Neustart. / Includes previously unreleased 0.19.7. No automatic AI data transfer, full-week adoption or HA restart.


## 0.19.7

**Rezepte, Essensplan und Einstellungsnavigation / Recipes, meal plan and settings navigation**

- Rezeptdetail: ausgerichtete Werkzeugleiste, Bild und Beschreibung sowie Zutaten und Zubereitung nebeneinander auf großen Ansichten / Aligned recipe toolbar and side-by-side recipe content on wide views.
- Essensplan: Woche als Hauptbereich, Zutatenabgleich, Vorlagen und verständliche KI-Hilfe als Nebenbereich / Week-first planning workspace with ingredient, template and AI tools.
- KI & Integrationen mit eigener Einstellungsansicht, aktiver Navigation und gemeinsamem Entwurf / Dedicated AI and integrations settings view and active navigation, with a shared draft.
- Responsive DE/EN-Regressionstests und neue Dokumentationsaufnahmen / Responsive bilingual regressions and documentation captures.

Keine Änderung am Datenmodell, KI-Freigaben, Passwort- oder Speicherlogik. Kein automatischer HA-Neustart. / No schema, consent, password or save changes. No automatic HA restart.


## 0.19.6

**Heute-Übersicht und abschließende Küchen-Regression / Compact Today overview and kitchen regression**

- Aufgaben und sichtbare Schnellaktionen in der Hauptspalte, Termine, Essen, Einkauf und Hinweise in unabhängiger Nebenspalte / Independent task and quick-action column alongside appointments, meals, shopping and suggestions.
- Einzelne Hinweise nutzen die Kartenbreite; kompakte Kennzahlen und einheitliche Aktionen / Full-width single suggestion, compact metrics and consistent actions.
- Schmale Ansicht bleibt einspaltig mit aufklappbarer Schnellerfassung; diese folgt direkt auf Aufgaben / Narrow view remains single-column, with disclosure directly after tasks.
- Küchen-Browsertest bestätigt das beabsichtigte Verwerfen des Entwurfs vor Navigation; Schutzdialog bleibt unverändert / Kitchen browser test explicitly confirms draft discard before navigation; protection unchanged.
- Enthält das noch nicht separat veröffentlichte Redesign 0.19.5 / Includes the previously unreleased 0.19.5 redesign.


## 0.19.5

**Einkauf & Vorräte – UX Redesign / Shopping & pantry UX redesign**

- 0.19.0–0.19.1: Listenwahl und Einkaufsmodus in einer Toolbar, Kennzahlen vor Artikeln, klare Mehrfacherfassung ohne KI, erklärter KI-Assistent, Leerzustandsaktionen und sekundäre Verwaltung / List and mode toolbar, metrics above list, explicit non-AI batch input, explained AI assistant, empty-state actions and secondary management.
- 0.19.2–0.19.3: Vorratsformular mit Kernfeldern und einklappbaren Bestandsregeln; Bestandsübersicht und aufklappbarer Verlauf / Compact pantry editor, grouped advanced rules, inventory toolbar and expandable history.
- 0.19.4–0.19.5: responsive Inhaltsraster, Entwurfserhalt, DE/EN-Regressionen, Dokumentation und Screenshot-Aufnahmen / Responsive content grids, draft preservation, bilingual regression tests, guides and screenshot capture.

Keine Änderung am Datenmodell, an Schreibvorgängen, KI-Freigaben oder Bestandsautomatik. Kein automatischer HA-Neustart. / No schema, write, AI consent or stock automation changes. No automatic HA restart.


## 0.18.0

**Heute-Übersicht für große Ansichten / Today overview wide layout**

- Desktop/Tablet: eigenständige Karten für Aufgaben, Termine, Einkauf und geplante Mahlzeiten; priorisierte Aufgabenbreite und kompakte Hinweis-Karten / Separate cards with priority for tasks and compact suggestions.
- Inhaltsbreitenabhängige Raster statt reinem Viewport-Breakpoint; schmale Ansichten behalten einspaltige Darstellung / Content-width breakpoints account for sidebar and narrow hosts.
- Verständlicher Hinweis auf freiwillige Kalendervorschau in breiten Ansichten; keine neue Kalenderabfrage / Opt-in calendar preview explanation; no new calendar reads.
- DE/EN-Regressionstests und Desktop-/Tablet-/Mobil-Screenshot-Aufnahmen / Bilingual regressions and screenshot capture.

Keine Änderung am Datenmodell, an Berechtigungen oder am Speichern; kein automatischer HA-Neustart. / No schema, permission or saving changes; no automatic HA restart.


## 0.17.9

**Einstellungen und Designqualität / Settings and visual consistency**

- 0.17.0: Gleich große Modul-Kacheln mit Schaltern; Essenskalender in separater Zeile / Equal module tiles with switches; meal calendar in separate row.
- 0.17.1: Kompakte responsive Raumkarten mit Herkunft und bestehenden Bearbeitungsaktionen / Responsive room cards with source and existing actions.
- 0.17.2: Benachrichtigungskarten pro Person, Status und Schalter / Notification cards per person, status and switch.
- 0.17.3: Modern gestaltete native Dateiauswahl / Styled native file picker.
- 0.17.4: Passwortstatus rot/grün, Abstände und Felder / Red/green password status, spacing and fields.
- 0.17.5: Entzerrter Integrationsbereich / Reorganized integration section.
- 0.17.6–0.17.7: Einstellungen-Abstände, mobile Layouts, Entfernen redundanter Planungsinformation und Regressionstests / Settings spacing, mobile layouts, redundant planning text removed and regression tests.
- 0.17.8–0.17.9: Zweisprachige Anleitung, neue Screenshot-Aufnahmen und konsistenter Sammelrelease / Bilingual guides, new screenshot captures and consolidated release.

Keine Änderung an Speicherlogik, Datenmodell oder Zugriffsrechten. Kein automatischer HA-Neustart. / No change to storage logic, data model or access policy. No automatic HA restart.


## 0.16.9

**Android Connect und Plattformvorbereitung / Android Connect and platform readiness**

- 0.16.0: unabhängiger Protokollvertrag und explizite Kompatibilitätsprüfung / Independent protocol range and compatibility probe.
- 0.16.1: rollen- und einstellungsabhängige Modulhinweise / Scoped module capability hints.
- 0.16.2: separater Connect-Sitzungsbaustein, kein automatisches Wiederholen von Schreibvorgängen / Scoped session facade with no write replay.
- 0.16.3: OAuth-Vertragsprototyp und Sicherheitsmodell, keine aktive Anmeldung / OAuth attempt prototype and threat model, no enabled login.
- 0.16.4: Keystore-Experiment mit konten- und instanzgebundener Verschlüsselung / Scoped Keystore encryption experiment.
- 0.16.5: versionierte gemeinsame Web-Assets im Debug-Build, keine native Ausführung / Bundled shared assets, no native rendering.
- 0.16.6: Hardware-Erkennung und Dokumentauswahl-Vertrag ohne Berechtigungsabfrage / Device discovery and picker contract without permission requests.
- 0.16.7–0.16.8: zusätzliche JVM-/JS-/Python-Regressionen, Android-Gerätetest-APK, Launcher-UX und Produktreview / Extra regression tests, instrumentation APK, launcher accessibility and product review.
- 0.16.9: DE/EN-Dokumentation und konsistente Release-Version / Bilingual documentation and consistent release version.

Keine native App-Freigabe, keine Datenmigration, keine Offline-Schreibwarteschlange, kein automatischer HA-Neustart. / No native app launch, migration, offline write queue or automatic HA restart.


## 0.16.0

**Plattformvertrag / Platform contract**

- Berechtigter Plattformstatus meldet unabhängigen Protokollbereich; bisherige Felder bleiben erhalten / Authorized status reports independent protocol range and preserves existing fields.
- Explizite schreibfreie Kompatibilitätsprüfung für künftige Connect-Clients; alte oder inkompatible Antworten werden abgelehnt / Explicit read-only compatibility probe for future Connect clients; reject legacy or incompatible responses.
- Keine Änderung am HA-Login, keine Datenmigration oder native Anmeldung / No changes to HA login, migration or native sign-in.


## 0.15.9

**Stabilität, Produktqualität und Android-Vorbereitung / Reliability, product quality and Android groundwork**

- 0.15.1: Kalender nach Wiederverbindung aktualisieren, freigegebene Termine während der Abfrage erhalten, manuelle Aktualisierung respektieren / Calendar recovery and retained authorized events, respect manual mode.
- 0.15.2: Kalender-Zeitzonenformatierung und Tagesprojektionen wiederverwenden / Reuse calendar timezone formatters and day projections.
- 0.15.3: Bildschirm-Wachhaltung nach unterbrochener Anfrage und Fokus im mobilen Mehr-Menü verbessern / Wake-lock recovery and mobile More focus restoration.
- 0.15.4: Größere mobile Bedienelemente, Textumbruch und Fokusmarkierung bei erzwungenen Farben / Larger mobile controls, wrapping and forced-color focus.
- 0.15.5: Gemeinsamer HTTPS/WSS-Endpunktvertrag für den Android-Prototyp; keine native Anmeldung / Android prototype HTTPS/WSS endpoint contract; no native sign-in.
- 0.15.6: Neue Transportanfragen bei erkannter Offline-Verbindung vor dem Senden ablehnen / Refuse new known-offline transport requests before submission.
- 0.15.7: Sichere Schnellzugriffe zwischen Einkauf, Vorräten, Essensplan und Rezepten / Guarded kitchen navigation across shopping, pantry, meal plan and recipes.
- 0.15.8: HIG-basierter Code- und Produktreview; offene Nutzungs- und Geräteabnahmen dokumentiert / HIG-based code and product review; outstanding device and market acceptance documented.
- 0.15.9: Erweiterte Regressionstests, zweisprachige Dokumentation und konsistente Release-Version / Extended regressions, bilingual documentation and consistent release version.

Keine Datenmigration, keine Offline-Schreibwarteschlange, keine native App-Freigabe, kein automatischer HA-Neustart. / No migration, offline write queue, native app release or automatic HA restart.


## 0.15.1

**Kalenderaktualisierung und Wiederverbindung / Calendar refresh and reconnection**

- Wochen- und Familienkalender erneuern bei aktivierter Automatik nach erkannter Wiederverbindung ihre Abfrage; erkannte Offline-Verbindungen unterdrücken Kalenderanfragen / Weekly and family calendars refresh after detected reconnection when auto-refresh is enabled; suppress calendar reads while offline.
- Bereits geladene Termine bleiben während einer Abfrage im gleichen autorisierten Kontext sichtbar; Profil-, Quellen-, Wochen- und Berechtigungswechsel verwerfen betroffene Daten / Retain events during refresh in the same authorized scope; invalidate on profile, source, week or permission changes.
- Manuelle Aktualisierung bleibt manuell. DE/EN-Regressionstests und Anleitungen erweitert; keine Datenmigration oder Offline-Schreibwarteschlange / Manual mode stays manual; bilingual regression tests and guides updated; no migration or offline write queue.


## 0.15.0

**Verbindungsstabilität / Connection reliability**

- Live-Status nach Wiederverbindung eines bestehenden Abonnements korrigiert; während einer Unterbrechung keine Refresh-Events übernehmen / Restore live status on reconnect; ignore refresh events while disconnected.
- Verspätete Fehler alter Berechtigungssitzungen beeinflussen keine neuen Wiederholungsversuche oder Zugriffsdaten / Isolate stale failures from new permission sessions and retries.
- Gemeinsame Hintergrundaktualisierung respektiert weiterhin Entwürfe und geschützte Bereiche; keine Offline-Warteschlange / Preserve active drafts and protected views; no offline write queue.
- Regressionstests und aktualisierte DE/EN-Dokumentation. Keine Datenmigration, keine native Android-App, kein HA-Neustart / Regression tests and bilingual documentation; no migration, native app or HA restart.


## 0.14.9

**Platform Architecture & Connected Product Experience**

- 0.14.0–0.14.3: Transportadapter mit injizierbarer Schnittstelle und Capability-Erkennung, KI- und Kalender-Entitätszugriff über Adapter / Injected transport adapter, capability detection, AI/calendar entity access via adapter.
- 0.14.4–0.14.5: Konsistentere Navigation, Abstände und Fokusmarkierung, priorisierte Startseite ohne doppelte Handlungshinweise, kompaktere Profile, Rezept- und Einkaufsdesign / Navigation, spacing and focus refinement; prioritized dashboard, compact profiles, recipe and shopping design.
- 0.14.6–0.14.7: Gemeinsame Tagesagenda mit ganztägigen und mehrtägigen HA-Terminen, lokalen Mahlzeiten und Haushaltsaufgaben; Quellenfarben, letzte Abfrage und freiwillige Kalender-Vorschau auf der Startseite; explizite KI-Rezeptalternative und Geräte-Zustandsübernahme im Entwurf / Unified agenda, opt-in dashboard preview, explicit AI alternative and draft-only device capture.
- 0.14.8: Separates natives Android-Verbindungsprototyp-Projekt mit HTTPS-Validierung, externem Browser-/HA-App-Login und eigener Debug-Build-Pipeline; keine eigene native API-Sitzung / Separate Android connection prototype with HTTPS validation, external sign-in and independent debug build; no native API session.
- 0.14.9: Erweiterte Unit-/Browserregression, DE/EN-Anleitung, Screenshots und Versionskonsistenz / Expanded regression coverage, bilingual guides, screenshots and version consistency.

Keine Datenmigration, keine automatisch erstellten Geräteverknüpfungen, keine implizite KI-Übertragung, kein HA-Neustart. Die native Connect Alpha, Standalone, vollständige Barrierefreiheits-, Sicherheits- und physische Geräteabnahme bleiben offen. / No schema migration, automatically created links, implicit AI transmission or HA restart. Native Connect alpha, Standalone, full accessibility, security and physical-device acceptance remain open.


## 0.13.10

**Calendar UX & refresh hotfix / Kalenderkorrektur**

- Kalenderverwaltung standardmäßig eingeklappt; Wochenübersicht zuerst, kompakte Terminkarte darunter / Calendar management collapsed by default; week header first, compact event card below.
- Konsistente Abstände zur Müllabfuhr und zwischen Wochenkarten / Consistent spacing around weekly cards and collection settings.
- Automatisches Laden standardmäßig aktiv, einschließlich vorhandener Kalender-Auswahlen; weiterhin abschaltbar. Aktualisierung alle fünf Minuten bei geöffneter Kalenderansicht / Automatic loading enabled by default, including existing selections; opt-out retained. Refresh after five minutes while the calendar is visible.
- Termine bleiben bei normaler Navigation und während laufender Aktualisierung sichtbar; Datenschutz-Caches werden bei Sichtbarkeits-/Berechtigungswechsel verworfen. Keine dauerhafte Speicherung von Termintexten / Keep events visible during normal navigation and refresh; clear cache on visibility or permission changes. No persistent event text.
- Zusätzliche DE/EN-Browserregressionen und aktualisierte Screenshots / Bilingual browser regressions and refreshed screenshots.


## 0.13.9

**Intelligent Household – konsolidierter Entwicklungsstand**

- 0.13.0–0.13.1: Lokale regelbasierte Hinweise zu Aufgaben, Wartung, Vorräten, Datumsangaben, Essensplanung und Einkauf; rollen- und modulabhängig / Local rule-based suggestions, scoped by role and module.
- 0.13.2–0.13.3: Direkte Navigation und Vorratsfilter; Rückwege zwischen Rezepten, Essensplan, Vorräten und Einkauf / Direct navigation, filtered pantry and cross-module shortcuts.
- 0.13.4–0.13.5: Acht zweisprachige allgemeine KI-Textvorlagen; keine Übertragung ohne ausdrückliche Bestätigung, kein Überschreiben eigener Eingaben / Eight bilingual generic prompt templates; no automatic sending or overwriting input.
- 0.13.6–0.13.7: Smart-Home-Einrichtungsschwerpunkt im Entwurf und konkrete Hinweise zu sicheren Geräteverknüpfungen / Draft-only smart-home onboarding focus and safe device-link guidance.
- 0.13.8: Zusätzliche Unit- und Browserregressionen für lokale Regeln, KI-Einwilligung und Setup / Additional unit and browser regression coverage.
- 0.13.9: Release-Dokumentation DE/EN, neue Screenshots und Versionskonsistenz / Bilingual documentation, new screenshots and version consistency.

Keine neue Datenmigration, keine automatisch erzeugten HA-Automatisierungen, keine private Profilaggregation und keine automatische KI-Übermittlung. Vollständige gerätespezifische Automatisierungs-Assistenten bleiben ein späterer Entwicklungsschritt. / No schema migration, automatically created HA automations, private profile aggregation or automatic AI transmission. Full device-specific automation wizards remain future work.


## 0.12.9

**Product Experience (0.12.0–0.12.9)**

- 0.12.0: Visuell reduzierte Seitenköpfe und Karten, konsistente Abstände / Calmer headings and surfaces.
- 0.12.1: Schnellaktionen vor der persönlichen Heute-Übersicht, reduzierte Kennzahlen / Quick actions and quieter dashboard metrics.
- 0.12.2: Konsistente aktive Smartphone-Navigation, verbesserte Aktionsrückmeldung / Consistent active mobile navigation.
- 0.12.3: Optionaler lokaler Einkaufsmodus mit größeren Artikelzeilen, ohne Datenänderung / Focused local shopping mode with larger rows and no data mutation.
- 0.12.4: Großflächigere Rezeptbilder und klarere Rezeptaktionen / More prominent recipe images and actions.
- 0.12.5: Kompaktere Familienwoche und verständlicher Hinweis auf freigegebene Profile / Compact family agenda with clear privacy boundaries.
- 0.12.6: Verständlicher KI-Anbieter und kontextbezogene, rein visuelle Eingabehinweise / AI provider wording and non-submitting input hints.
- 0.12.7: Größere Touch-Flächen, Fokusmarkierung, mobile Eingabegrößen, reduzierte Bewegung / Touch, keyboard focus, mobile field sizing and reduced motion.
- 0.12.8: DE/EN Browser-Regression für Einkaufsmodus, Scope, ungespeicherte Eingabe und KI-Hinweise / Regression coverage.
- 0.12.9: Konsolidierter Release, DE/EN-Anleitungen und automatisch generierte Screenshots / Consolidated release and documentation.

Keine neue Datenmigration, keine automatischen KI-Anfragen, kein HA-Neustart durch das Release. Physische Geräteabnahme bleibt offen. / No schema migration, automatic AI requests or HA restart; physical-device acceptance remains open.


## 0.11.40

- Mobiler Header: doppelten oberen iOS-Sicherheitsabstand im eingebetteten HA-Panel entfernen; 44 px Touch-Ziele erhalten. / Remove duplicate top safe-area padding inside the HA panel.
- Beta-Feedback direkt aus dem Drei-Punkte-Menü über ein strukturiertes öffentliches GitHub-Formular; nur die Frontend-Version wird vorausgefüllt. / Structured public GitHub feedback from the three-dot menu; only the frontend version is prefilled.

Sammelstand 0.11.28–0.11.40 / Consolidated product experience candidate.

- 0.11.28: Semantische Ein-/Aus-Schalter für sofort wirksame Geräteeinstellungen; gewöhnliche Checkboxen für Erledigung und Auswahl. / Semantic switches for immediate device preferences; checkboxes retained for completion and selection.
- 0.11.29: Lokalisierte Dateiauswahl im Rezeptimport, native Dateiinteraktion bleibt erhalten. / Localized recipe file picker with native file interaction retained.
- 0.11.30: Adaptives Heute-Dashboard und Demo mit Aufgaben, Mahlzeiten und Einkauf. / Adaptive Today dashboard and demo.
- 0.11.31: Kompaktere Einkaufs-Erfassung und kontextabhängige Leeren-Aktion. / Compact grocery capture and contextual clear action.
- 0.11.32: Kompakter Profilwechsel, Zeitzonen-korrekte Familienwoche, Notiz/Packliste/Übergabe als Entwürfe; auf Abruf berechtigungsgeprüfte Vorschau über bis zu acht nichtpersönliche Familienprofile und 40 Termine, ohne Notizen oder Gesundheitsprotokolle. / Compact profile switching, timezone-aware week, quick drafts and bounded opt-in authorized multi-profile appointment preview.
- 0.11.33: Separate Wandtablet-Kacheln für Aufgaben, Mahlzeiten und Einkauf. / Separate wall-tablet tiles for tasks, meals and shopping.
- 0.11.34: KI-Einrichtungsassistent mit Aktivierung speichern und Rückkehr zur Einrichtung, Filterung der AI-Task-Fähigkeiten, verständliche Fehlerkategorien und strukturierte Vorschlagskarten; weiterhin explizite Zustimmung. / Guided AI setup, capability filtering, actionable errors and structured suggestions with explicit consent.
- 0.11.35: Gemeinsame WebSocket-Anfrage-, Berechtigungs- und Mutationslogik für DE/EN als erste Android-Architekturvorbereitung. / Shared request, permission and mutation transport; first step toward Android architecture.
- 0.11.36: Geometrische Browser-Regressionsprüfungen für Schalter, Import, Profilwechsel, KI und adaptives Dashboard. / Geometry and interaction regression checks.
- 0.11.37: Private Sicherungsimporte vor asynchronem Lesen serialisieren; Profil nach Verschlüsselung erneut prüfen. / Serialize private backup imports before asynchronous reads; recheck selected profile after encryption.
- 0.11.38: Verständlichere Einrichtungsschwerpunkte und freiwilliges Beta-Abnahmeprotokoll. / Clearer onboarding presets and voluntary beta acceptance protocol.
- 0.11.39: DE/EN-Produktpositionierung, FamilyHub-Benchmark, USP, Android-Architektur und Marketplace-Katalogprozess dokumentiert. / Product strategy, benchmark, USP, planned Android architecture and catalog process.
- 0.11.40: Unit- und Browserregressionen für neue Abläufe, Versionskonsistenz, Dokumentation und Abnahmekriterien. / Unit and browser regressions, synchronized version, documentation and acceptance criteria.

Manuelle Geräteabnahme, echte Migration/Wiederherstellung und Beta-Nutzerfeedback bleiben offen; 1.0.0 und eine native Android-App werden nicht mit diesem Sammelstand veröffentlicht. / Manual device, data migration, restore and beta acceptance remain open; no native Android app or 1.0.0 release yet.

## 0.11.27

- Einheitliches Abstandsraster für Formulare, Checkboxen, Einstellungen, Überschriften und Dialogaktionen. / Consistent spacing scale for forms, checkboxes, settings, headings and dialog actions.
- Smartphone- und Wandtablet-Einstellungen: 12 px Abstand zwischen Checkbox und Beschriftung, lesbare Umbrüche, einheitliche Hilfetexte und klare Gruppierung. / Phone and wall tablet settings: 12 px checkbox-label gap, wrapping, aligned help text and clear grouping.
- Geometrische Browser-Prüfung der Checkbox-Abstände in DE/EN, hell/dunkel, 320–1280 px in Geräteeinstellungen und repräsentativen Live-/Demo-Ansichten. / Browser geometry checks for checkbox spacing across both languages, themes and representative views.
- Automatische Neugenerierung der zweisprachigen Screenshots. / Regenerate bilingual screenshots.

## 0.11.26

Sammelstand 0.11.12–0.11.26 / Consolidated product experience release.

- 0.11.12: Smartphone-Leiste als primäre Navigation bei aktivierter Leiste; Mehr-Menü für übrige Bereiche. / Single primary phone dock when enabled; More for other areas.
- 0.11.13: Aufgaben und Mahlzeiten in der Heute-Ansicht vor Kennzahlen. / Tasks and meals prioritized in Today view.
- 0.11.14: Einkauflistenauswahl einklappbar, Kennzahlen hinter der Liste; bestehende Entwürfe und Listen bleiben erhalten. / Collapsible list selector and counters after the list.
- 0.11.15: Exakte Küchenbrüche nur für die Zutatenanzeige; separater, begrenzter Importdialog mit Tastaturbedienung. / Exact kitchen fractions for display and a bounded keyboard-accessible import dialog.
- 0.11.16: Profilverwaltung und Datenschutz getrennt von Familieninhalten. / Family profile administration and privacy separated from everyday content.
- 0.11.17: Geräteeinstellungen, Schnellnavigation und Smartphone-/Wandtablet-Optionen getrennt. / Grouped device, shortcut and phone/tablet settings.
- 0.11.18: Kontextbezogene KI-Aktionen; Assistent hinter den Hauptinhalten, unveränderte Zustimmung und Entwurfsprüfung. / Contextual AI entry actions with existing consent and draft review.
- 0.11.19: Direkter Wechsel vom Zutatenabgleich zur ausgewählten Liste und von Einkauf zu Vorräten, ohne automatische Bestandsbuchung. / Guided kitchen workflow without automatic stock writes.
- 0.11.20: Größere Tablet-Übersicht und rollengerechte Darstellung offener Einkäufe. / Wall-tablet shopping glance and larger restricted-role presentation.
- 0.11.21: Größere Touch-Flächen und reduzierte Bewegung. / Larger touch targets and reduced motion.
- 0.11.22: Parallele identische Medienlesezugriffe pro Panel und Sitzung zusammenführen. / Coalesce identical concurrent recipe media reads per panel and session.
- 0.11.23: Optionale verschlüsselte private JSON-Sicherungen im sicheren Browserkontext (AES-256-GCM, PBKDF2-SHA-256, 600.000 Iterationen), doppelte Passworteingabe und Altformat weiterhin unterstützt. Haushalts-ZIP, normale JSON- und CSV-Exporte bleiben unverschlüsselt. / Optional encrypted private JSON backups in secure contexts; legacy imports retained. Household ZIP and ordinary exports remain unencrypted.
- 0.11.24: Handlungsorientierte isolierte Demo mit Aufgaben, Essen und Einkauf; klarere Einrichtungsschwerpunkte. / Action-oriented isolated demo and clearer onboarding presets.
- 0.11.25: DE/EN-Anleitung und viewportbasierte Screenshot-Aufnahmen einschließlich Zubereitungsschritte. / Bilingual guides and viewport-focused screenshots including recipe steps.
- 0.11.26: Zusätzliche Unit- und Browserregressionen für neue Bedienabläufe, Medienlesezugriffe und verschlüsselte Sicherungen. / Additional unit and browser regression coverage.

## 0.11.11

- Neue gruppierte Smartphone-Navigation mit Safe Areas, eigener Scrollfläche, Schließen per Hintergrund, Escape und Tastatur; DE/EN-Screenshot und Layouttests. / Grouped phone navigation with safe areas, separate scrolling, backdrop/Escape dismissal and keyboard support; bilingual screenshot and layout tests.
- Direkter Einstieg KI & Integrationen, standardmäßig deaktivierter Assistent, konto-/browserbezogene Standardentität, bestätigter Verbindungstest ohne Haushaltsdaten. / Direct AI & integrations entry, opt-in assistant, account/browser-scoped default entity, confirmed connectivity test without household data.
- Gemeinsame typografische Hierarchie, Fokusmarkierung, responsive Formulare und größere Touch-Flächen. / Shared typography hierarchy, focus indicators, adaptive forms and larger touch areas.
- Persönliche Heute-Übersicht und direkte Schnellaktionen; Einkauf mit geprüfter Mehrfacheingabe. / Personal Today summary and direct quick actions; reviewed batch shopping entry.
- Rezeptkategorien über die gesamte Bibliothek, lokaler Küchentimer; lesende Medienabfragen außerhalb der Haushaltsschreibsperre mit erneuter Berechtigungsprüfung. / Whole-library recipe categories, local cooking timer; media reads outside the household write lock with access recheck.
- Familienprofil-Auswahl als Karten, größere Tablet-/Kioskansicht mit rollengerechten offenen Aufgaben und Einkaufsartikeln. / Family profile cards and larger tablet/kiosk overview with role-safe open tasks and shopping items.
- Offline-Hinweise ohne persistente Schreibwarteschlange; zusätzliche Regressions-, Sicherheits-, Altbackup- und WebKit-Tests. / Offline notices without a persistent write queue; additional regression, security, legacy backup and WebKit tests.
- Aktualisierte Anleitungen, Screenshot-Erstellung und Release-Prüfliste. / Updated guides, screenshot generation and release checklist.

## 0.11.0

- Interaktive KI-Demo mit festen, fiktiven Antworten ohne Anbieteraufruf. / Interactive AI demo with fixed fictional responses and no provider calls.

- Optionaler KI-Assistent (Beta) über bestehende HA-AI-Task-Entitäten; standardmäßig deaktiviert, ausdrückliche Bestätigung pro Anfrage. / Optional AI assistant (beta) via existing HA AI Task entities; disabled by default, explicit confirmation per request.
- Rezeptaufbereitung, bis zu sieben Essensideen, bis zu 20 Einkaufsartikel oder Aufgabenentwürfe; Übernahme nur in vorhandene Editoren und manuelles Speichern. / Recipe preparation, up to seven meal ideas, up to 20 shopping items or task drafts; copy only into existing editors and save manually.
- Strenge Antwortvalidierung, HA-Entitätsberechtigungen, Begrenzung und keine automatischen privaten Datenübertragungen oder Geräteaktionen. / Strict response validation, HA entity permissions, request limits and no automatic private data transfers or device actions.
- DE/EN-Beschreibungen, Anleitungen, Screenshot- und Regressionstests ergänzt. / Updated bilingual descriptions, guides, screenshot and regression tests.

## 0.10.1

- Familie: Pro HA-Konto und Familienprofil bis zu fünf Kalender automatisch in einer privaten Vorschau laden und aktualisieren; keine persistente Speicherung der Kalenderinhalte. / Family: Automatically load and refresh up to five HA calendars in a private preview per account and family profile; calendar contents are not persisted.
- Einzelne Kalendertermine lassen sich nach ausdrücklicher Bestätigung als bearbeitbarer Profilentwurf übernehmen. / Individual calendar events can be copied into an editable profile draft after explicit confirmation.

## 0.10.0

- Familie: Zusätzliche geschützte Profiltypen für Schulkinder, Erwachsene, Angehörige, gemeinsame Familie und persönliche Bereiche; persönliche Profile sind nicht freigebbar. / Family: Additional protected profile types for schoolchildren, adults, relatives, shared family and personal spaces; personal profiles cannot be shared.
- Organisation: Noten und Fächer, Prüfungen, Hausaufgaben, Elternabende, Schul-, Familien- und Betreuungstermine sowie To-dos mit Fälligkeit und Status. / Organization: Grades and subjects, exams, homework, parent meetings, school, family and care appointments, and to-dos with due dates and status.
- Familien-Demo, DE/EN-Anleitung, Screenshot- und Regressionstests erweitert. / Expanded family demo, bilingual guides, screenshots and regression tests.

## 0.9.4

- Rezepte: Kompakte gemeinsame Importauswahl, damit die Rezeptbibliothek auf kleinen Displays sichtbar bleibt; zweisprachige Screenshot-Abdeckung. / Recipes: Compact shared import panel keeps the library prominent on small screens; bilingual screenshot coverage.

- Rezepte: Lokale PDF-Textextraktion (bis 10 Seiten) und optionale JPEG-/PNG-Texterkennung mit installiertem Tesseract; begrenzte isolierte Verarbeitung und bearbeitbarer Entwurf. / Recipes: Local PDF text extraction (up to 10 pages) and optional JPEG/PNG OCR with installed Tesseract; bounded isolated processing and editable draft.

- Rezepte: Abruf strukturierter Rezeptdaten von öffentlichen HTTPS-Adressen nach ausdrücklicher Bestätigung, mit Größenlimit, öffentlichen DNS-Zielen und ohne Weiterleitungen. / Recipes: Explicitly confirmed retrieval of structured recipes from public HTTPS URLs, with bounded responses, public DNS targets and no redirects.

- Rezepte: Lokaler Import von HTML- und JSON-LD-Dateien mit genau einem Schema.org-Rezept; überprüfbarer Entwurf statt automatischer Speicherung. / Recipes: Local HTML and JSON-LD import containing exactly one Schema.org recipe; reviewable draft instead of automatic saving.

- Rezepte: Nummerierte Zubereitungsschritte in der Detailansicht; die Reihenfolge entspricht dem Kochmodus. / Recipes: Numbered instructions in the detail view, in the same order as cooking mode.
- Deutsche und englische Beschreibung und Bedienungsanleitung ergänzt; Browser-Test für die nummerierte Liste erweitert. / Updated German and English descriptions and user guides; extended the browser test for numbered steps.

## 0.9.3

- Shopping: list and compact entry first; optional item details and store/product management collapsed. Existing list sources, categories, favourites and editing preserved.
- Phone navigation: four explicit shortcut slots, direct replacement or swapping, live preview, theme-coloured checkboxes.
- Task badges on a separate wrapping row; phone navigation dropdowns aligned to the full group bar, including demo mode.
- Recipe templates moved below primary actions and labelled optional. Updated DE/EN guides and screenshot coverage.

## 0.9.2

- Reorganized bilingual Marketplace description, comprehensive German and English user guides with installation, module instructions, privacy and troubleshooting.
- Fresh fictional-data screenshots automatically captured and published for stable releases; documentation and screenshot references validated in CI. No application behavior changes.

## 0.9.1

- Compact recipe library: horizontally aligned search icon, input and favourites filter; icon-only filter on phones with an accessible label.
- Clickable recipe rows with separate favourite action, consistent thumbnails and fallback icon, no extra Open button; responsive spacing and keyboard access.
- DE/EN browser geometry and independent-action regressions.

## 0.9.0

- Theme-aware header logo and logo previews for all six palettes in light and dark mode; unchanged Marketplace icon.
- Optional mobile bottom navigation with up to four account/browser-local customizable shortcuts, a More menu, active-page indicators and safe-area spacing.
- Optional screen wake lock in tablet/kiosk mode, limited to supported browsers and visible authorized views; release on hiding or disconnecting. No system-level screen control.
- Retain the existing main navigation and all six themes; additional browser and unit tests.

## 0.8.29

- Phase 6 stabilization: calendar results shown in batches of 30, reused date formatters and five-minute in-memory result lifetime; automatic refresh only when enabled, unavailable sources retained in local preferences, stale event content cleared.
- Native calendar requests limited to one concurrent request per account and four across the integration; permissions still checked before and after I/O.
- Notification list cached per immutable snapshot and minute, next-week tasks included, empty pantry items excluded, completed/edited reminder popups invalidated. Organization navigation respects the locked settings view.
- Inventory, maintenance and notifications available as optional tablet/kiosk shortcuts. Extended regression tests and consistent release versions.

## 0.8.26

- Phase 5 consolidated: native calendars, explicit waste calendar task generation and deduplication, inventory and warranty dates, document-reference metadata, reusable maintenance templates, central due and upcoming notifications and exact local reminder times.
- Optional in-panel tablet reminders (while the panel is open); no system push notifications. Shared inventory and reminders use the existing authorization, revision checks and all-household ZIP backup.
- Private finance templates, opt-in automatic planned recurring bookings, annual reports, contract provider/reference/cancellation date and due-date advancement. No bank connection; imported finance templates have automation disabled.
- Six muted click-to-switch themes in General settings and device settings; account/browser-local appearance with light, dark and system modes.
- Documents are reference metadata, not binary attachments. Waste task generation respects the existing 100-task catalog limit. Calendar event titles are shared only after administrator opt-in.

## 0.8.23

- Opt-in waste collection calendar: explicitly selected HA calendar, configurable lead time and planned duration, shared one-time preparation tasks for the next 14 days.
- Duplicate protection and permission revalidation; existing tasks are not removed automatically. Calendar titles become shared task names only after administrator consent. Automatic collection configuration is not restored from household backups.

## 0.8.22

- Consolidated weekly native HA calendar view with up to five selected calendars, optional automatic loading, per-calendar failures and date/time rendering in HA timezone.
- Native read permission and Alltagshub role/session checks before and after bounded calendar I/O; no external calendar writes, no cached event content in local storage, no private descriptions or locations returned.
- Phase 5 first increment. Waste collection, inventory, reminders, recurring finances and contract management are not included.

## 0.8.21

- Device-local standard, tablet and kiosk presentation; optional browser fullscreen, startup page, theme, accent, text size and reorderable shortcuts with keyboard alternatives. No change to account permissions.
- Read-only Lovelace sensor overview card for tasks, shopping and meal-calendar date, manual resource registration.
- Actual task drag-and-drop and touch reordering of shared household records remain outstanding.

## 0.8.20

- Named local shopping lists/stores, category ordering, custom item categories and safe reassignment to the default list when deleting a list.
- Local product records and favourites with GTIN validation, integer-cent reference prices and explicit addition to the preferred list.
- Optional Open Food Facts barcode lookup (explicit consent, fixed host, bounded responses, no automatic requests); local photo recognition where the browser supports BarcodeDetector, manual or keyboard scanner fallback.
- Separate warning, reorder and target levels; opt-in automatic replenishment to the preferred list with duplicate avoidance, explicit consumption and quantity history.
- Reusable meal-week templates, cook assignment, three editable original starter recipes, ingredient shortfalls routed to a selected shopping list.
- Backward-compatible scoped ZIP backups, new validation and role checks. Imported pantry automation is disabled until explicitly re-enabled.
- Native Kiosk UX and Lovelace cards from Phase 2 remain outstanding.

## 0.8.15

- Shared household WebSocket invalidation, coalesced refresh and polling fallback. No private records in events.
- Explicit retry IDs for selected household actions, bounded persistent receipts, revision conflicts for task and shopping status changes. No offline write queue.
- Administrator-only bounded shared mutation history and conflict-checked undo for shopping status changes. No private payloads or credentials in history.
- Shared transport module for DE/EN, system status and cache/subscription diagnostics.
- Phase 3 technical increment based on 0.8.5. Phase 2 native kiosk, Lovelace cards, device appearance and expanded touch navigation are not included.

## 0.8.5

- 0.8.0: Central server-side role policy across household endpoints; preserve existing rights for unconfigured active HA users.
- 0.8.1: HA-linked account profiles, avatar colors, own-task permissions and explicit guest expiration.
- 0.8.2: Optional personal password with double-entry confirmation, 15-minute inactivity and 12-hour maximum session lifetime; personal session lock and password rotation.
- 0.8.3: Per-device approval, credential revocation and active-session visibility. Independent administrator settings unlocks.
- 0.8.4: Minimal server-side data projections for child, guest, kiosk and display roles. Private family and finance ACLs remain required even for HA administrators.
- 0.8.5: Direct endpoint denial tests, session replay and stale-identity tests, bilingual responsive access screens, and no policy reset via household ZIP.
- Home Assistant remains the authentication authority. These policies restrict Alltagshub, not other HA pages, APIs or entities. No standalone HA bearer tokens and no cross-account impersonation.
- Existing integrations and household data remain intact. Full tablet navigation, Lovelace cards and live sync are subsequent phases.

## 0.7.10

- Double-entry confirmation for optional setup passwords and password changes; server rejects missing or mismatched confirmation.
- Existing password hashes remain unchanged. Single password entry is still sufficient when unlocking settings.
- German/English labels and regression tests.

## 0.7.9

- Optional family and finance modules, off by default, with separate local private storage and explicit per-record access grants.
- Baby care and feeding logs, persistent sleep and nursing timers, growth records, routines, appointments, handover, packing and supplies.
- EUR household ledger with integer cents, planned/booked totals, monthly category budgets, recurring contracts and savings goals.
- Private weekly care and six-month finance analytics, responsive DE/EN panels and isolated fictional demos.
- Owner-controlled private JSON backups and CSV export, generic opt-in reminders and authenticated HA care action.
- Shared household ZIPs exclude private records; existing module data and settings are retained.

## 0.6.12

- Compact auto-dismissing notices and recipe search with favourites filter.
- Refresh favourite state after successful writes; improve action targeting.
- Refine navigation and collapse explanatory points/report text.
- Localize household points and progress labels without changing stored scores.

## 0.6.11
- Originalportionen werden nach Auswahl automatisch gespeichert, ohne andere Rezeptfelder zu überschreiben.
- Kompakte chronologische Wochenansicht mit aufklappbaren Checklisten auch in der Demo.
- Regressionstests für Speicherung, unveränderte Zutaten und responsive Kalenderansicht.

Ältere Änderungen: [GitHub Releases](https://github.com/checkner89/haushalt-planer/releases).


**Küchengeräte und Aktionen:** Administratoren verbinden Rezepte mit HA-Entitäten (nur Zustandsanzeige) und Skripten/Automationen. Aktionen werden nur nach expliziter Bestätigung ausgeführt.


**Rezept teilen und Kochvideos:** Android-Teilen-Menü → Rezept kopieren und öffnen → Geteiltes Rezept übernehmen. Die Zwischenablage wird nur auf Anforderung gelesen. Kochvideo-Import nutzt öffentliche strukturierte Metadaten oder eingefügten Rezepttext bzw. ein Transkript; keine automatische Audio-Transkription.


**Supermarktprofile:** Eigene Kategorienreihenfolge pro Geschäft, unabhängig von Listen. Optional kann ein Administrator eine HA-Zone und eine Person mit aktivierten mobilen Erinnerungen für die ausgewählte Liste konfigurieren. Nur beim Betreten mit offenen Artikeln, maximal einmal täglich; keine Standortchronik.


**Vorbereiten und Auftauen:** Über eine gespeicherte Mahlzeit eine gemeinsame Erinnerung mit Datum, Uhrzeit und Hinweis erstellen. Sie ist anschließend eigenständig im Benachrichtigungszentrum bearbeitbar. Mobile Zustellung folgt den vorhandenen Erinnerungseinstellungen.


**Wiederkehrender Mealie-Abgleich:** Administratoren können einen einseitigen Abgleich alle 6, 12 oder 24 Stunden aktivieren, manuell auslösen oder deaktivieren. Dafür wird der Token getrennt in HA gespeichert. Lokale Änderungen, Löschungen und Konflikte werden nicht überschrieben; fehlende Mealie-Rezepte werden nicht lokal gelöscht. Bilder bleiben beim vorhandenen manuellen Import.
