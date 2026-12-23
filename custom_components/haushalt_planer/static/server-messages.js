// Messages the server sends in German, for every other interface language. The translation layer
// takes the English text further. Unknown messages stay as they are.
const EN={
 'Bestätigung fehlt.':'Confirmation is missing.','Bitte Text prüfen.':'Please check the text.','Bitte den Zeitraum prüfen.':'Please check the period.','Bitte ein Startdatum angeben.':'Please enter a start date.',
 'Bitte eine Temperatur zwischen 34 und 42 Grad eintragen.':'Please enter a temperature between 34 and 42 degrees.','Bitte eine andere Person zum Benachrichtigen wählen.':'Please choose another person to notify.',
 'Bitte mindestens eine Person wählen, die benachrichtigt wird.':'Please choose at least one person to be notified.','Bitte mindestens eine Uhrzeit angeben.':'Please enter at least one time.','Bitte mindestens einen Wochentag wählen.':'Please choose at least one weekday.',
 'Bitte zuerst ein Datum wählen.':'Please choose a date first.','Das Ende liegt vor dem Beginn.':'The end is before the start.','Das Tagebuch gibt es schon.':'The diary already exists.','Es gibt noch kein Tagebuch.':'There is no diary yet.',
 'Der Tag liegt in der Zukunft.':'The day is in the future.','Der Tag liegt zu weit zurück.':'The day is too far back.','Die Liste hat sich geändert. Bitte erneut versuchen.':'The list has changed. Please try again.',
 'Die PIN braucht 4 bis 8 Ziffern.':'The PIN needs 4 to 8 digits.','Die PIN stimmt nicht.':'The PIN is not correct.','Einnahme nicht gefunden.':'Dose not found.','Eintrag nicht gefunden.':'Entry not found.',
 'Für diese Person ist keine Anzeige eingerichtet.':'No display is set up for this person.','Für eine Erinnerung fehlt die Uhrzeit.':'A reminder needs a time.','Hilfe-Knopf ist nicht eingerichtet.':'The help button is not set up.',
 'Liste nicht gefunden.':'List not found.','Medikament nicht gefunden.':'Medicine not found.','Person nicht gefunden.':'Person not found.','Schlafen und Aufstehen brauchen verschiedene Uhrzeiten.':'Sleeping and getting up need different times.',
 'Zu viele Anzeigen.':'Too many displays.','Zu viele Einträge.':'Too many entries.','Zu viele Listen.':'Too many lists.','Zu viele Medikamente.':'Too many medicines.','Zu viele Versuche. Bitte in fünf Minuten erneut versuchen.':'Too many attempts. Please try again in five minutes.',
 'Der Zykluskalender ist ausgeschaltet.':'The cycle diary is switched off.','To-do-Listen sind ausgeschaltet.':'To-do lists are switched off.',
 'Die Daten der anderen App sind zu groß.':'The other app has too much data.','Die Daten der anderen App lassen sich nicht lesen.':'The data of the other app cannot be read.','Die Daten der anderen App sind nicht mehr da.':'The data of the other app is no longer there.',
 'Die andere App hat ihre Daten geändert. Bitte noch einmal prüfen.':'The other app has changed its data. Please check again.','Bitte jede Person nur einmal zuordnen.':'Please assign each person only once.','Nur Administratoren dürfen Daten übernehmen.':'Only administrators can bring data over.',
 'Zu viele Personen.':'Too many people.','Zu viele Aufgaben.':'Too many tasks.','Einstellungen sind gesperrt.':'Settings are locked.','Maximal 100 Belohnungen möglich.':'At most 100 rewards are possible.','Maximal 2000 Rezepte möglich.':'At most 2000 recipes are possible.'
};
export const SERVER_MESSAGES=Object.freeze(EN);
export function serverMessage(p,error){
 const text=error?.message||String(error);if(String(p.hass?.locale?.language||p.hass?.language||'').toLowerCase().startsWith('de'))return text;
 return EN[text]||(/^Ungültige/.test(text)?'Please check your input.':text);
}
