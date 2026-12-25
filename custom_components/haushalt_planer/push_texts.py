"""Push reminder texts in all interface languages.

German and English stay inline at the call site (tx(lang, de, en)); the other
languages are looked up by the English text. Unknown text falls back to English.
"""

PUSH_LANGUAGES=('de','en','fr','nl','pl','da','es','it','sv')

#        English key: (fr, nl, pl, da, es, it, sv)
_TEXTS={
 'Feeding':('Repas', 'Voeren', 'Karmienie', 'Fodring', 'Comida', 'Pappa', 'Matning'),
 'Walk':('Promenade', 'Uitlaten', 'Spacer', 'Gåtur', 'Paseo', 'Passeggiata', 'Promenad'),
 'Pill':('Comprimé', 'Tablet', 'Tabletka', 'Tablet', 'Pastilla', 'Compressa', 'Tablett'),
 'Duty':('Tâche', 'Taak', 'Zadanie', 'Opgave', 'Tarea', 'Compito', 'Uppgift'),
 'School tomorrow':('École demain', 'Morgen school', 'Jutro szkoła', 'Skole i morgen', 'Mañana hay clase', 'Scuola domani', 'Skola i morgon'),
 'University tomorrow':('Université demain', 'Morgen universiteit', 'Jutro uczelnia', 'Universitet i morgen', 'Mañana hay universidad', 'Università domani', 'Universitet i morgon'),
 'No classes':('Pas de cours', 'Geen colleges', 'Brak zajęć', 'Ingen undervisning', 'No hay clases', 'Nessuna lezione', 'Ingen undervisning'),
 'To study today':('À réviser aujourd’hui', 'Vandaag leren', 'Do nauki dzisiaj', 'Skal læses i dag', 'Para estudiar hoy', 'Da studiare oggi', 'Att plugga i dag'),
 'In {n} days':('Dans {n} jours', 'Over {n} dagen', 'Za {n} dni', 'Om {n} dage', 'En {n} días', 'Tra {n} giorni', 'Om {n} dagar'),
 'Exam':('Examen', 'Toets', 'Egzamin', 'Eksamen', 'Examen', 'Esame', 'Prov'),
 'Test':('Test', 'Overhoring', 'Kartkówka', 'Test', 'Control', 'Test', 'Förhör'),
 'Oral exam':('Examen oral', 'Mondeling', 'Egzamin ustny', 'Mundtlig eksamen', 'Examen oral', 'Esame orale', 'Muntligt prov'),
 'Presentation':('Exposé', 'Presentatie', 'Prezentacja', 'Fremlæggelse', 'Presentación', 'Presentazione', 'Redovisning'),
 'Homework':('Devoirs', 'Huiswerk', 'Praca domowa', 'Lektier', 'Deberes', 'Compiti', 'Läxa'),
 'Deadline':('À rendre', 'Inleveren', 'Termin oddania', 'Aflevering', 'Entrega', 'Consegna', 'Inlämning'),
 'Date':('Rendez-vous', 'Afspraak', 'Termin', 'Aftale', 'Cita', 'Appuntamento', 'Tid'),
 'Parents’ evening':('Réunion de parents', 'Ouderavond', 'Zebranie rodziców', 'Forældremøde', 'Reunión de padres', 'Riunione dei genitori', 'Föräldramöte'),
 'School trip':('Sortie scolaire', 'Schoolreis', 'Wycieczka szkolna', 'Skoleudflugt', 'Excursión escolar', 'Gita scolastica', 'Skolutflykt'),
 'Project':('Projet', 'Project', 'Projekt', 'Projekt', 'Proyecto', 'Progetto', 'Projekt'),
 'Substitute: {name} for {usual}':('Remplacement : {name} pour {usual}', 'Vervanging: {name} voor {usual}', 'Zastępstwo: {name} za {usual}', 'Vikar: {name} for {usual}', 'Sustitución: {name} por {usual}', 'Supplenza: {name} al posto di {usual}', 'Vikarie: {name} för {usual}'),
 'Substitute: {name}':('Remplacement : {name}', 'Vervanging: {name}', 'Zastępstwo: {name}', 'Vikar: {name}', 'Sustitución: {name}', 'Supplenza: {name}', 'Vikarie: {name}'),
 'No school':('Pas d’école', 'Geen school', 'Brak lekcji', 'Ingen skole', 'No hay clase', 'Niente scuola', 'Ingen skola'),
 'Take along: ':('À emporter : ', 'Meenemen: ', 'Zabrać: ', 'Tag med: ', 'Para llevar: ', 'Da portare: ', 'Ta med: '),
 'Cancelled: ':('Annulé : ', 'Valt uit: ', 'Odwołane: ', 'Aflyst: ', 'Cancelado: ', 'Annullato: ', 'Inställt: '),
 'Changed: ':('Modifié : ', 'Gewijzigd: ', 'Zmiana: ', 'Ændret: ', 'Cambio: ', 'Modificato: ', 'Ändrat: '),
 'Timetable changed':('Emploi du temps modifié', 'Lesrooster gewijzigd', 'Zmiana planu lekcji', 'Skoleskemaet er ændret', 'Cambio en el horario', 'Orario modificato', 'Schemat har ändrats'),
 'Vaccination':('Vaccin', 'Vaccinatie', 'Szczepienie', 'Vaccination', 'Vacuna', 'Vaccino', 'Vaccination'),
 'Worming':('Vermifuge', 'Ontworming', 'Odrobaczanie', 'Ormekur', 'Desparasitación', 'Sverminazione', 'Avmaskning'),
 'Tick protection':('Protection contre les tiques', 'Tekenbescherming', 'Ochrona przed kleszczami', 'Flåtbeskyttelse', 'Protección contra garrapatas', 'Protezione dalle zecche', 'Fästingskydd'),
 'Medicine':('Médicament', 'Medicijn', 'Lek', 'Medicin', 'Medicamento', 'Medicina', 'Medicin'),
 'Vet':('Vétérinaire', 'Dierenarts', 'Weterynarz', 'Dyrlæge', 'Veterinario', 'Veterinario', 'Veterinär'),
 'Grooming':('Toilettage', 'Vachtverzorging', 'Pielęgnacja sierści', 'Pelspleje', 'Peluquería', 'Toelettatura', 'Pälsvård'),
 'Appointment':('Rendez-vous', 'Afspraak', 'Termin', 'Aftale', 'Cita', 'Appuntamento', 'Tid'),
 'Still open for ':('À faire pour ', 'Nog te doen voor ', 'Do zrobienia dla: ', 'Mangler for ', 'Pendiente para ', 'Da fare per ', 'Kvar att göra för '),
 'Due today':('À faire aujourd’hui', 'Vandaag', 'Na dziś', 'I dag', 'Toca hoy', 'Previsto oggi', 'Dags i dag'),
 'Was due on ':('Prévu le ', 'Was gepland op ', 'Termin minął ', 'Skulle være gjort ', 'Tocaba el ', 'Era previsto il ', 'Skulle ha gjorts '),
 'Due on ':('Prévu pour le ', 'Gepland op ', 'Termin: ', 'Skal gøres ', 'Toca el ', 'Previsto il ', 'Dags '),
 'Heat cycle':('Chaleurs', 'Loopsheid', 'Cieczka', 'Løbetid', 'Celo', 'Calore', 'Löp'),
 'Is it over? Please enter the last day.':('Est-ce fini ? Note le dernier jour.', 'Is het voorbij? Vul de laatste dag in.', 'Czy już po wszystkim? Wpisz ostatni dzień.', 'Er den forbi? Notér den sidste dag.', '¿Ha terminado? Anota el último día.', 'È finito? Segna l’ultimo giorno.', 'Är det över? Fyll i sista dagen.'),
 'please keep an eye on her':('à surveiller de près', 'graag goed in de gaten houden', 'proszę ją obserwować', 'hold godt øje med hende', 'obsérvala bien, por favor', 'da tenere d’occhio', 'håll koll på henne'),
 'Some weeks after the heat the womb can get infected. If she drinks a lot, eats badly or has discharge, take her to the vet right away.':('Quelques semaines après les chaleurs, l’utérus peut s’infecter. Si elle boit beaucoup, mange mal ou a des écoulements, va tout de suite chez le vétérinaire.', 'Een paar weken na de loopsheid kan de baarmoeder ontsteken. Drinkt ze veel, eet ze slecht of heeft ze afscheiding, ga dan meteen naar de dierenarts.', 'Kilka tygodni po cieczce może dojść do zapalenia macicy. Jeśli dużo pije, źle je lub ma upławy, od razu jedź do weterynarza.', 'Nogle uger efter løbetiden kan livmoderen blive betændt. Drikker hun meget, spiser dårligt eller har udflåd, så tag straks til dyrlægen.', 'Unas semanas después del celo el útero puede infectarse. Si bebe mucho, come mal o tiene flujo, llévala enseguida al veterinario.', 'Qualche settimana dopo il calore l’utero può infettarsi. Se beve molto, mangia male o ha perdite, portala subito dal veterinario.', 'Några veckor efter löpet kan livmodern bli inflammerad. Om hon dricker mycket, äter dåligt eller har flytningar, åk direkt till veterinären.'),
 'It may start soon, estimated around ':('Elles pourraient bientôt commencer, vers le ', 'Ze kan binnenkort beginnen, naar schatting rond ', 'Może wkrótce się zacząć, orientacyjnie około ', 'Den kan snart begynde, anslået omkring ', 'Podría empezar pronto, hacia el ', 'Potrebbe iniziare presto, intorno al ', 'Det kan börja snart, ungefär '),
 'Days left: ':('Jours restants : ', 'Resterende dagen: ', 'Pozostało dni: ', 'Dage tilbage: ', 'Días restantes: ', 'Giorni rimasti: ', 'Dagar kvar: '),
 'It is on the shopping list.':('C’est sur la liste de courses.', 'Het staat op de boodschappenlijst.', 'Jest na liście zakupów.', 'Det står på indkøbslisten.', 'Está en la lista de la compra.', 'È nella lista della spesa.', 'Det står på inköpslistan.'),
 'Dose still open, planned for ':('Prise encore en attente, prévue à ', 'Inname nog open, gepland om ', 'Dawka jeszcze nieodhaczona, zaplanowana na ', 'Dosis mangler stadig, planlagt kl. ', 'Toma pendiente, prevista a las ', 'Dose ancora da prendere, prevista alle ', 'Dos återstår, planerad kl. '),
 'Dose skipped, planned for ':('Prise sautée, prévue à ', 'Inname overgeslagen, gepland om ', 'Dawka pominięta, zaplanowana na ', 'Dosis sprunget over, planlagt kl. ', 'Toma omitida, prevista a las ', 'Dose saltata, prevista alle ', 'Dos överhoppad, planerad kl. '),
 'Everything has been taken today.':('Tout est pris pour aujourd’hui.', 'Voor vandaag is alles ingenomen.', 'Na dziś wszystko wzięto.', 'Alt er taget i dag.', 'Hoy ya se ha tomado todo.', 'Per oggi è stato preso tutto.', 'Allt är taget för idag.'),
 'A medicine is running low.':('Un médicament s’épuise.', 'Een medicijn raakt op.', 'Kończy się jeden z leków.', 'En medicin er ved at slippe op.', 'Un medicamento se está acabando.', 'Una medicina sta finendo.', 'En medicin börjar ta slut.'),
 'No connection. Whether everything was taken is currently unknown.':('Pas de connexion. On ne sait pas pour le moment si tout a été pris.', 'Geen verbinding. Of alles is ingenomen, is nu niet bekend.', 'Brak połączenia. Nie wiadomo teraz, czy wszystko wzięto.', 'Ingen forbindelse. Det vides ikke lige nu, om alt er taget.', 'Sin conexión. Ahora no se sabe si se ha tomado todo.', 'Nessun collegamento. Al momento non si sa se è stato preso tutto.', 'Ingen anslutning. Just nu är det okänt om allt har tagits.'),
 'New shared list':('Nouvelle liste partagée', 'Nieuwe gedeelde lijst', 'Nowa wspólna lista', 'Ny fælles liste', 'Nueva lista compartida', 'Nuova lista condivisa', 'Ny delad lista'),
 'New entry for you':('Nouvelle entrée pour toi', 'Nieuw item voor jullie', 'Nowy wpis dla was', 'Nyt punkt til jer', 'Nueva entrada para ti', 'Nuova voce per voi', 'Ny post till er'),
 'A shared list was ended':('Une liste partagée a pris fin', 'Een gedeelde lijst is beëindigd', 'Zakończono wspólną listę', 'En fælles liste blev afsluttet', 'Se ha finalizado una lista compartida', 'Una lista condivisa è stata chiusa', 'En delad lista avslutades'),
 'Handover tomorrow':('Passage de relais demain', 'Morgen overdracht', 'Jutro przekazanie', 'Aflevering i morgen', 'Entrega mañana', 'Passaggio domani', 'Överlämning imorgon'),
 'comes to you':('vient chez toi', 'komt naar jullie', 'przychodzi do was', 'kommer til jer', 'viene con vosotros', 'viene da voi', 'kommer till er'),
 'goes to ':('va chez ', 'gaat naar ', 'jedzie do ', 'tager til ', 'va con ', 'va da ', 'åker till '),
 'I am calling':('J’appelle', 'Ik bel', 'Dzwonię', 'Jeg ringer', 'Yo llamo', 'Chiamo io', 'Jag ringer'),
 'The call arrived late, minutes: ':('L’appel est arrivé en retard, minutes : ', 'De oproep kwam te laat aan, minuten: ', 'Wezwanie dotarło z opóźnieniem, minuty: ', 'Kaldet kom forsinket frem, minutter: ', 'La llamada llegó con retraso, minutos: ', 'La richiesta è arrivata in ritardo, minuti: ', 'Larmet kom fram sent, minuter: '),
 'A small reminder':('Petit rappel', 'Kleine herinnering', 'Małe przypomnienie', 'En lille påmindelse', 'Un pequeño recordatorio', 'Un piccolo promemoria', 'En liten påminnelse'),
 ' reminds you of your medicine.':(' te rappelle ton médicament.', ' herinnert je aan je medicijn.', ' przypomina o twoim leku.', ' minder dig om din medicin.', ' te recuerda tu medicamento.', ' ti ricorda la tua medicina.', ' påminner dig om din medicin.'),
 'New photo':('Nouvelle photo', 'Nieuwe foto', 'Nowe zdjęcie', 'Nyt foto', 'Foto nueva', 'Nuova foto', 'Nytt foto'),
 'New voice message':('Nouveau message vocal', 'Nieuw spraakbericht', 'Nowa wiadomość głosowa', 'Ny talebesked', 'Nuevo mensaje de voz', 'Nuovo messaggio vocale', 'Nytt röstmeddelande'),
 'New message':('Nouveau message', 'Nieuw bericht', 'Nowa wiadomość', 'Ny besked', 'Mensaje nuevo', 'Nuovo messaggio', 'Nytt meddelande'),
 'New proposal for the care plan':('Nouvelle proposition pour le planning de garde', 'Nieuw voorstel voor het omgangsplan', 'Nowa propozycja planu opieki', 'Nyt forslag til samværsplanen', 'Nueva propuesta para el plan de custodia', 'Nuova proposta per il piano di affido', 'Nytt förslag till boendeschemat'),
 'The care plan is confirmed':('Le planning de garde est confirmé', 'Het omgangsplan is bevestigd', 'Plan opieki jest potwierdzony', 'Samværsplanen er bekræftet', 'El plan de custodia está confirmado', 'Il piano di affido è confermato', 'Boendeschemat är bekräftad'),
 'The proposal for the care plan was declined':('La proposition pour le planning de garde a été refusée', 'Het voorstel voor het omgangsplan is afgewezen', 'Propozycja planu opieki została odrzucona', 'Forslaget til samværsplanen blev afvist', 'La propuesta para el plan de custodia ha sido rechazada', 'La proposta per il piano di affido è stata rifiutata', 'Förslaget till boendeschemat avböjdes'),
 'Start now':('Commence maintenant', 'Nu beginnen', 'Zacznij teraz', 'Begynd nu', 'Empieza ahora', 'Inizia ora', 'Börja nu'),
 'Could you take this over?':('Peux-tu t’en charger ?', 'Kun jij dit overnemen?', 'Możesz to przejąć?', 'Kan du overtage det?', '¿Puedes encargarte de esto?', 'Puoi occupartene tu?', 'Kan du ta över det här?'),
 'Next week is getting full for you: {n} min of tasks':('La semaine prochaine sera chargée pour toi : {n} min de tâches', 'Volgende week wordt vol voor jou: {n} min taken', 'Przyszły tydzień będzie dla ciebie pełny: {n} min zadań', 'Næste uge bliver fyldt for dig: {n} min. opgaver', 'La próxima semana será intensa para ti: {n} min de tareas', 'La prossima settimana sarà piena per te: {n} min di attività', 'Nästa vecka blir full för dig: {n} min uppgifter'),
 'Agreed':('Accepté', 'Akkoord', 'Zgoda', 'Accepteret', 'Aceptado', 'Accettato', 'Accepterat'),
 'Declined':('Refusé', 'Afgewezen', 'Odmowa', 'Afvist', 'Rechazado', 'Rifiutato', 'Avböjt'),
 'Request for a swap':('Demande d’échange', 'Verzoek om te ruilen', 'Prośba o zamianę', 'Ønske om et bytte', 'Solicitud de cambio', 'Richiesta di scambio', 'Önskemål om byte'),
 'The swap is confirmed':('L’échange est confirmé', 'De ruil is bevestigd', 'Zamiana jest potwierdzona', 'Byttet er bekræftet', 'El cambio está confirmado', 'Lo scambio è confermato', 'Bytet är bekräftat'),
 'Your answers crossed. The previous plan still counts, please agree again':('Vos réponses se sont croisées. Le plan précédent reste valable, merci de vous accorder à nouveau', 'Jullie antwoorden hebben elkaar gekruist. Het vorige plan blijft gelden, spreek het opnieuw af', 'Wasze odpowiedzi się minęły. Nadal obowiązuje poprzedni plan, uzgodnijcie to ponownie', 'Jeres svar krydsede hinanden. Den tidligere plan gælder stadig, aftal det igen', 'Vuestras respuestas se han cruzado. Sigue valiendo el plan anterior, acordadlo de nuevo', 'Le vostre risposte si sono incrociate. Vale ancora il piano precedente, accordatevi di nuovo', 'Era svar korsade varandra. Den tidigare planen gäller fortfarande, kom överens igen'),
 'No connection. The dose was last seen open, planned for ':('Pas de connexion. La prise était encore à faire au dernier contact, prévue à ', 'Geen verbinding. De inname stond bij het laatste contact nog open, gepland om ', 'Brak połączenia. Dawka była ostatnio jeszcze nieprzyjęta, zaplanowana na ', 'Ingen forbindelse. Dosis manglede stadig sidst, planlagt kl. ', 'Sin conexión. La toma estaba pendiente en el último contacto, prevista a las ', 'Nessun collegamento. La dose risultava ancora da prendere, prevista alle ', 'Ingen anslutning. Dosen återstod senast, planerad kl. '),
 'The swap was declined':('L’échange a été refusé', 'De ruil is afgewezen', 'Zamiana została odrzucona', 'Byttet blev afvist', 'El cambio ha sido rechazado', 'Lo scambio è stato rifiutato', 'Bytet avböjdes'),
 'The care plan was ended':('Le planning de garde a pris fin', 'Het omgangsplan is beëindigd', 'Plan opieki został zakończony', 'Samværsplanen blev afsluttet', 'El plan de custodia ha finalizado', 'Il piano di affido è stato chiuso', 'Boendeschemat avslutades'),
 'Invitation to the group ':('Invitation au groupe ', 'Uitnodiging voor de groep ', 'Zaproszenie do grupy ', 'Invitation til gruppen ', 'Invitación al grupo ', 'Invito al gruppo ', 'Inbjudan till gruppen '),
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
 'Working from home':('Télétravail','Thuiswerken','Praca zdalna','Hjemmearbejde','Teletrabajo','Smart working','Hemarbete'),
 'On which days do you work from home next week? Enter it in Alltagshub.':('Quels jours travailles-tu à la maison la semaine prochaine ? Note-le dans Alltagshub.','Op welke dagen werk je volgende week thuis? Vul het in in Alltagshub.','W które dni pracujesz w domu w przyszłym tygodniu? Wpisz je w Alltagshub.','Hvilke dage arbejder du hjemme i næste uge? Skriv det i Alltagshub.','¿Qué días trabajas en casa la próxima semana? Apúntalo en Alltagshub.','In quali giorni lavori da casa la prossima settimana? Inseriscilo in Alltagshub.','Vilka dagar arbetar du hemma nästa vecka? Skriv in det i Alltagshub.'),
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


def push_date(lang,value):
    """Day and month the way the language writes them. The year is not needed in a message."""
    year,month,day=value.split('-')
    return {'de':f'{int(day)}.{int(month)}.','da':f'{int(day)}.{int(month)}.','pl':f'{int(day)}.{month}','nl':f'{int(day)}-{int(month)}','sv':f'{int(day)}/{int(month)}'}.get(lang,f'{int(day)}/{int(month)}' if lang!='en' else f'{int(day)} '+('January','February','March','April','May','June','July','August','September','October','November','December')[int(month)-1])


def tx(lang,de,en):
    if lang=='de': return de
    if lang in _ORDER and en in _TEXTS: return _TEXTS[en][_ORDER.index(lang)]
    return en
