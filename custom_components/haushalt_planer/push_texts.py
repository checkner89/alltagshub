"""Push reminder texts in all interface languages.

German and English stay inline at the call site (tx(lang, de, en)); the other
languages are looked up by the English text. Unknown text falls back to English.
"""

PUSH_LANGUAGES=('de','en','fr','nl','pl','da','es','it','sv')

#        English key: (fr, nl, pl, da, es, it, sv)
_TEXTS={
 'Take a quick look at your diary.':('Jette un œil à ton journal.', 'Kijk even in je dagboek.', 'Zajrzyj na chwilę do dziennika.', 'Kig kort i din dagbog.', 'Echa un vistazo a tu diario.', 'Dai un’occhiata al tuo diario.', 'Titta snabbt i din dagbok.'),
 'There is a note for you.':('Il y a une information pour toi.', 'Er is een bericht voor je.', 'Jest dla ciebie informacja.', 'Der er en besked til dig.', 'Hay un aviso para ti.', 'C’è un avviso per te.', 'Det finns ett meddelande till dig.'),
 'How are you today?':('Comment vas-tu aujourd’hui ?', 'Hoe gaat het vandaag met je?', 'Jak się dziś czujesz?', 'Hvordan har du det i dag?', '¿Cómo estás hoy?', 'Come stai oggi?', 'Hur mår du idag?'),
 'Note it in your diary.':('Note-le dans ton journal.', 'Noteer het in je dagboek.', 'Zapisz to w dzienniku.', 'Skriv det i din dagbog.', 'Anótalo en tu diario.', 'Annotalo nel tuo diario.', 'Skriv det i din dagbok.'),
 'Your period is later than estimated.':('Tes règles arrivent plus tard que prévu.', 'Je menstruatie is later dan geschat.', 'Okres spóźnia się względem prognozy.', 'Din menstruation er senere end anslået.', 'Tu regla va más tarde de lo estimado.', 'Il ciclo è in ritardo rispetto alla stima.', 'Din mens är senare än beräknat.'),
 'Period expected today':('Règles prévues aujourd’hui', 'Menstruatie vandaag verwacht', 'Okres spodziewany dzisiaj', 'Menstruation ventes i dag', 'Regla prevista para hoy', 'Mestruazioni previste oggi', 'Mens väntas idag'),
 'Period expected tomorrow':('Règles prévues demain', 'Menstruatie morgen verwacht', 'Okres spodziewany jutro', 'Menstruation ventes i morgen', 'Regla prevista para mañana', 'Mestruazioni previste domani', 'Mens väntas i morgon'),
 'Days until the next period (estimate): ':('Jours avant les prochaines règles (estimation) : ', 'Dagen tot de volgende menstruatie (schatting): ', 'Dni do następnego okresu (szacunek): ', 'Dage til næste menstruation (anslået): ', 'Días hasta la próxima regla (estimación): ', 'Giorni alle prossime mestruazioni (stima): ', 'Dagar till nästa mens (beräknat): '),
 'Time for the medicine':('C’est l’heure du médicament','Tijd voor het medicijn','Pora na lek','Tid til medicinen','Hora del medicamento','È ora della medicina','Dags för medicinen'),
 'Medicine still open':('Médicament pas encore pris','Medicijn nog open','Lek jeszcze nieodhaczony','Medicin mangler stadig','Medicamento pendiente','Medicina ancora da prendere','Medicinen är inte avbockad'),
 'Refill medicine':('Renouveler le médicament','Medicijn bijbestellen','Uzupełnij lek','Køb ny medicin','Reponer el medicamento','Ricompra la medicina','Köp ny medicin'),
 'Days of stock left: ':('Jours de réserve : ','Dagen voorraad over: ','Zapas na dni: ','Dage tilbage på lager: ','Días de reserva: ','Giorni di scorta: ','Dagar kvar i lager: '),
 'Taken':('Pris','Ingenomen','Wzięto','Taget','Tomado','Preso','Tagen'),
 'Help needed':('Besoin d’aide','Hulp nodig','Potrzebna pomoc','Brug for hjælp','Se necesita ayuda','Serve aiuto','Hjälp behövs'),
 ' needs help.':(' a besoin d’aide.',' heeft hulp nodig.',' potrzebuje pomocy.',' har brug for hjælp.',' necesita ayuda.',' ha bisogno di aiuto.',' behöver hjälp.'),
 'I am coming':('J’arrive','Ik kom','Już idę','Jeg kommer','Ya voy','Arrivo','Jag kommer'),
 'New task for you':('Nouvelle tâche pour toi','Nieuwe taak voor jou','Nowe zadanie dla ciebie','Ny opgave til dig','Nueva tarea para ti','Nuova attività per te','Ny uppgift till dig'),
 'Tomorrow at a glance':("Demain en un coup d'œil",'Morgen in één oogopslag','Jutro w skrócie','I morgen på et øjeblik','Mañana de un vistazo','Domani in breve','I morgon i korthet'),
 'Meals':('Repas','Maaltijden','Posiłki','Måltider','Comidas','Pasti','Måltider'),
 'Dinner idea':('Idée pour le dîner','Idee voor het avondeten','Pomysł na kolację','Idé til aftensmad','Idea para la cena','Idea per la cena','Förslag till middag'),
 'Still missing':('Il manque encore','Ontbreekt nog','Jeszcze brakuje','Mangler stadig','Aún falta','Manca ancora','Saknas ännu'),
 'Use soon':('À utiliser bientôt','Binnenkort gebruiken','Zużyj wkrótce','Brug snart','Usar pronto','Da usare presto','Använd snart'),
 'Your tasks':('Tes tâches','Jouw taken','Twoje zadania','Dine opgaver','Tus tareas','Le tue attività','Dina uppgifter'),
 ' more':(' de plus',' meer',' więcej',' mere',' más',' in più',' till'),
 'Alltagshub – daily overview':('Alltagshub – aperçu du jour','Alltagshub – dagoverzicht','Alltagshub – przegląd dnia','Alltagshub – dagsoversigt','Alltagshub – resumen del día','Alltagshub – riepilogo del giorno','Alltagshub – dagsöversikt'),
 'Tasks today':('Tâches du jour','Taken vandaag','Zadania na dziś','Opgaver i dag','Tareas de hoy','Attività di oggi','Uppgifter i dag'),
 'Shopping items':('Articles de courses','Boodschappen','Pozycje zakupów','Indkøbsvarer','Artículos de compra','Articoli della spesa','Inköpsvaror'),
 'Due unassigned tasks':('Tâches dues non attribuées','Openstaande taken zonder toewijzing','Należne nieprzypisane zadania','Forfaldne ikke-tildelte opgaver','Tareas pendientes sin asignar','Attività in scadenza non assegnate','Förfallna otilldelade uppgifter'),
 'Due maintenance':('Entretiens dus','Onderhoud nodig','Należna konserwacja','Forfalden vedligeholdelse','Mantenimiento pendiente','Manutenzione in scadenza','Förfallet underhåll'),
 'Due shared reminders':('Rappels communs dus','Gedeelde herinneringen','Należne wspólne przypomnienia','Forfaldne fælles påmindelser','Recordatorios compartidos pendientes','Promemoria comuni in scadenza','Förfallna gemensamma påminnelser'),
 'Warranties expiring within 30 days':('Garanties expirant sous 30 jours','Garanties die binnen 30 dagen verlopen','Gwarancje wygasające w ciągu 30 dni','Garantier der udløber inden for 30 dage','Garantías que vencen en 30 días','Garanzie in scadenza entro 30 giorni','Garantier som går ut inom 30 dagar'),
 'Household – today':("Maison – aujourd'hui",'Huishouden – vandaag','Dom – dziś','Husstand – i dag','Hogar – hoy','Casa – oggi','Hushåll – i dag'),
 'Household – still open':('Maison – encore à faire','Huishouden – nog open','Dom – jeszcze otwarte','Husstand – stadig åbent','Hogar – pendiente','Casa – ancora da fare','Hushåll – fortfarande öppet'),
 'No lunch or dinner planned':('Aucun déjeuner ni dîner prévu','Geen lunch of avondeten gepland','Brak zaplanowanego obiadu lub kolacji','Ingen frokost eller aftensmad planlagt','Sin comida ni cena planificada','Nessun pranzo o cena pianificati','Ingen lunch eller middag planerad'),
 'Check best-before (within 3 days)':('Vérifier les dates (sous 3 jours)','Houdbaarheid controleren (binnen 3 dagen)','Sprawdź daty ważności (do 3 dni)','Tjek bedst før (inden for 3 dage)','Revisar consumo preferente (en 3 días)','Controlla le scadenze (entro 3 giorni)','Kontrollera bäst före (inom 3 dagar)'),
 'Meals today':('Repas du jour','Maaltijden vandaag','Posiłki na dziś','Måltider i dag','Comidas de hoy','Pasti di oggi','Måltider i dag'),
 'My weekly progress':('Ma progression de la semaine','Mijn weekvoortgang','Mój postęp tygodnia','Mine fremskridt i ugen','Mi progreso semanal','I miei progressi settimanali','Mina framsteg i veckan'),
 'Low stock':('Stock bas','Lage voorraad','Niski zapas','Lavt lager','Existencias bajas','Scorte basse','Lågt lager'),
 'Open shopping items':('Articles de courses ouverts','Open boodschappen','Otwarte pozycje zakupów','Åbne indkøbsvarer','Artículos de compra pendientes','Articoli della spesa aperti','Öppna inköpsvaror'),
 'Own open tasks':('Mes tâches ouvertes','Eigen open taken','Własne otwarte zadania','Egne åbne opgaver','Tareas propias pendientes','Attività personali aperte','Egna öppna uppgifter'),
 'Please check your private reminders.':('Vérifie tes rappels privés.','Bekijk je privéherinneringen.','Sprawdź swoje prywatne przypomnienia.','Tjek dine private påmindelser.','Revisa tus recordatorios privados.','Controlla i tuoi promemoria privati.','Kontrollera dina privata påminnelser.'),
}
_ORDER=('fr','nl','pl','da','es','it','sv')


def push_language(value):
    code=str(value or '').lower()[:2]
    return code if code in PUSH_LANGUAGES else 'en'


def tx(lang,de,en):
    if lang=='de': return de
    if lang in _ORDER and en in _TEXTS: return _TEXTS[en][_ORDER.index(lang)]
    return en
