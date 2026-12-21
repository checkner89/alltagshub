"""Assist voice questions: sentences and plain-text answers.

The sentences are registered as conversation triggers so the built-in Assist
agent answers them without extra automations. Answers are pure functions of the
stored household data so they stay testable without Home Assistant.

Languages: German, English, French, Dutch, Polish, Danish, Spanish, Italian and
Swedish. The answer follows the language of the Assist request.
"""
from .ha_bridge import SLOT_ORDER, norm, week_rows

LANGUAGES=('de','en','fr','nl','pl','da','es','it','sv')

SENTENCES={
 'overview':[
  'wie sieht die nächste woche im haushalt aus','alltagshub wochenüberblick',
  'alltagshub weekly overview','how does our household week look',
  'alltagshub aperçu de la semaine','alltagshub weekoverzicht',
  'alltagshub plan tygodnia','alltagshub ugeoversigt',
  'alltagshub resumen semanal','alltagshub riepilogo settimanale','alltagshub veckoöversikt',
 ],
 'confirm':[
  'alltagshub aufgabe bestätigen','alltagshub confirm task',
  'alltagshub confirmer la tâche','alltagshub taak bevestigen',
  'alltagshub potwierdź zadanie','alltagshub bekræft opgave',
  'alltagshub confirmar tarea','alltagshub conferma attività','alltagshub bekräfta uppgift',
 ],
 'meals':[
  # de
  'was (gibt es|essen wir|gibts) heute [zu essen|zum essen]',
  'was steht heute auf dem essensplan','wer isst heute was','who is eating what today',
  'was gibt es heute (mittag|abend|zum mittagessen|zum abendessen|zum frühstück)',
  # en
  'what is for (dinner|lunch|breakfast) [today]',
  'whats for (dinner|lunch|breakfast) [today]',
  "what's for (dinner|lunch|breakfast) [today]",
  'what are we (eating|having) today',
  'what is on the meal plan [today]',
  # fr
  "qu'est-ce qu'on mange [aujourd'hui|ce midi|ce soir]",
  "qu est ce qu on mange [aujourd hui|ce midi|ce soir]",
  "on mange quoi [aujourd'hui|aujourd hui|ce midi|ce soir]",
  "quel est le menu [du jour|d'aujourd'hui|d aujourd hui]",
  # nl
  'wat eten we [vandaag|vanavond]',
  'wat staat er [vandaag] op het menu',
  'wat staat er vandaag op het weekmenu',
  # pl
  'co [dziś|dzisiaj] (jemy|jest do jedzenia|na obiad|na kolację|na śniadanie)',
  'co jest [dziś|dzisiaj] w planie posiłków',
  # da
  'hvad skal vi have at spise [i dag|i aften]',
  'hvad skal vi have til (aftensmad|frokost|morgenmad) [i dag]',
  'hvad står der på madplanen [i dag]',
  # es
  'qué (comemos|cenamos|desayunamos) hoy',
  'que (comemos|cenamos|desayunamos) hoy',
  '(qué|que) hay (de comer|para comer|para cenar) [hoy]',
  '(qué|que) hay en el plan de comidas [hoy]',
  # it
  'cosa (mangiamo|si mangia) [oggi|stasera]',
  "(cosa c'è|cosa ce|che c'è|che ce) (per pranzo|per cena|da mangiare) [oggi|stasera]",
  "cosa c'è nel piano pasti [oggi]",
  # sv
  'vad blir det till (middag|lunch|frukost) [i dag|idag]',
  'vad äter vi [i dag|idag|i kväll|ikväll]',
  'vad står på matsedeln [i dag|idag]',
 ],
 'tasks':[
  'was (steht|ist) heute (an|zu tun|im haushalt an)',
  'welche aufgaben (sind|stehen) heute [noch] [an|offen]',
  'was ist heute [noch] im haushalt zu tun',
  'what (chores|tasks) are (due|left|open) today',
  'what (chores|tasks) do we have today',
  "qu'est-ce qu'il (y a|reste) à faire aujourd'hui",
  'qu est ce qu il (y a|reste) à faire aujourd hui',
  "quelles (tâches|corvées) (reste-t-il|sont prévues|avons-nous) aujourd'hui",
  'wat (moet er|moeten we) vandaag [nog] (gebeuren|doen)',
  'welke taken staan er vandaag [nog] open',
  'co [jest|mamy] [dziś|dzisiaj] do zrobienia',
  'jakie (zadania|obowiązki) (są|mamy) [dziś|dzisiaj]',
  'hvad skal (der|vi) laves i dag',
  'hvilke opgaver (er der|har vi) i dag',
  '(qué|que) (tareas|hay que hacer|tenemos que hacer) hoy',
  '(qué|que) tareas (quedan|hay) [para] hoy',
  'cosa (c è|c\'è|resta) da fare oggi',
  'quali (faccende|attività) (ci sono|restano) oggi',
  'vad (ska|behöver) (vi göra|göras) [i dag|idag]',
  'vilka uppgifter (har vi|finns det) [i dag|idag]',
 ],
 'person':[
  'was muss {name} heute [noch] (machen|erledigen|tun)',
  'welche aufgaben hat {name} heute',
  'what does {name} have to do today',
  'what are {name} chores today',
  "qu'est-ce que {name} doit faire aujourd'hui",
  'que doit faire {name} aujourd hui',
  'wat moet {name} vandaag [nog] doen',
  'co {name} ma [dziś|dzisiaj] do zrobienia',
  'hvad skal {name} lave i dag',
  '(qué|que) tiene que hacer {name} hoy',
  'cosa deve fare {name} oggi',
  'vad ska {name} göra [i dag|idag]',
 ],
 'shopping':[
  'was steht auf der einkaufsliste',
  'was (muss ich|müssen wir) einkaufen',
  'whats on the shopping list',
  "what's on the shopping list",
  'what is on the shopping list',
  'what do (i|we) need to buy',
  "qu'est-ce qu'il y a sur la liste de courses",
  'qu est ce qu il y a sur la liste de courses',
  "qu'est-ce qu'il faut acheter",
  'wat staat er op de boodschappenlijst',
  'wat moeten we kopen',
  'co jest na liście zakupów',
  'co (trzeba|muszę|musimy) kupić',
  'hvad står der på indkøbslisten',
  'hvad skal vi købe',
  '(qué|que) hay en la lista de la compra',
  '(qué|que) (tengo|tenemos|hay) que comprar',
  "cosa c'è nella lista della spesa",
  'cosa ce nella lista della spesa',
  'cosa (devo|dobbiamo) comprare',
  'vad står på inköpslistan',
  'vad (behöver|ska) vi köpa',
 ],
 'complete':[
  '{task} ist erledigt',
  'ich habe {task} erledigt',
  'hake {task} ab',
  '{task} is done',
  'i (did|finished) [the] {task}',
  'mark {task} [as] done',
  "j'ai fini {task}",
  "j'ai fait {task}",
  '{task} est (fait|faite|terminé|terminée)',
  'ik heb {task} gedaan',
  '{task} is klaar',
  '{task} (zrobione|zrobiony|zrobiona|gotowe)',
  'zrobiłem {task}',
  'zrobiłam {task}',
  'jeg har lavet {task}',
  '{task} er (færdig|klaret|lavet)',
  'he (terminado|hecho) {task}',
  '{task} está (hecho|hecha|terminado|terminada)',
  'ho fatto {task}',
  'ho finito {task}',
  '{task} è (fatto|fatta|finito|finita)',
  'jag har gjort {task}',
  '{task} är (klar|klart|gjort)',
 ],
}

SLOTS={
 'breakfast':{'de':'Frühstück','en':'Breakfast','fr':'Petit-déjeuner','nl':'Ontbijt','pl':'Śniadanie','da':'Morgenmad','es':'Desayuno','it':'Colazione','sv':'Frukost'},
 'lunch':{'de':'Mittagessen','en':'Lunch','fr':'Déjeuner','nl':'Lunch','pl':'Obiad','da':'Frokost','es':'Comida','it':'Pranzo','sv':'Lunch'},
 'dinner':{'de':'Abendessen','en':'Dinner','fr':'Dîner','nl':'Avondeten','pl':'Kolacja','da':'Aftensmad','es':'Cena','it':'Cena','sv':'Middag'},
 'snack':{'de':'Snack','en':'Snack','fr':'Collation','nl':'Snack','pl':'Przekąska','da':'Snack','es':'Merienda','it':'Spuntino','sv':'Mellanmål'},
}

TEXT={
 'de':{'and':' und ','no_meal':'Für heute ist noch kein Essen geplant.','meals':'Heute gibt es {list}.',
       'no_tasks':'Heute ist im Haushalt nichts mehr offen.','tasks':'Heute offen: {list}','more':' und {n} weitere',
       'unknown':'Ich kenne niemanden namens {name}.','person_none':'{name} hat heute nichts mehr offen.','person':'{name} hat heute noch: {list}.',
       'shop_empty':'Die Einkaufsliste ist leer.','shop_one':'Auf der Einkaufsliste steht 1 Sache: ','shop_many':'Auf der Einkaufsliste stehen {n} Sachen: ','shop_more':' und mehr',
       'not_found':'Ich habe keine offene Aufgabe „{task}“ gefunden.','done':'Erledigt: {task}.','done_by':'Erledigt: {task} von {who}.'},
 'en':{'and':' and ','no_meal':'Nothing is planned to eat today yet.','meals':'Today: {list}.',
       'no_tasks':'Nothing is left to do today.','tasks':'Still to do today: {list}','more':' and {n} more',
       'unknown':'I do not know anyone called {name}.','person_none':'{name} has nothing left today.','person':'{name} still has: {list}.',
       'shop_empty':'The shopping list is empty.','shop_one':'There is 1 item on the shopping list: ','shop_many':'There are {n} items on the shopping list: ','shop_more':' and more',
       'not_found':'I could not find an open task called "{task}".','done':'Done: {task}.','done_by':'Done: {task} for {who}.'},
 'fr':{'and':' et ','no_meal':"Aucun repas n'est encore prévu aujourd'hui.",'meals':"Aujourd'hui : {list}.",
       'no_tasks':"Il ne reste rien à faire aujourd'hui.",'tasks':"Encore à faire aujourd'hui : {list}",'more':' et {n} autres',
       'unknown':'Je ne connais personne du nom de {name}.','person_none':"{name} n'a plus rien à faire aujourd'hui.",'person':'Il reste à {name} : {list}.',
       'shop_empty':'La liste de courses est vide.','shop_one':'Il y a 1 article sur la liste de courses : ','shop_many':'Il y a {n} articles sur la liste de courses : ','shop_more':' et plus',
       'not_found':'Je n\'ai trouvé aucune tâche ouverte « {task} ».','done':'Fait : {task}.','done_by':'Fait : {task} pour {who}.'},
 'nl':{'and':' en ','no_meal':'Er is vandaag nog geen eten gepland.','meals':'Vandaag: {list}.',
       'no_tasks':'Er staat vandaag niets meer open.','tasks':'Vandaag nog te doen: {list}','more':' en {n} meer',
       'unknown':'Ik ken niemand die {name} heet.','person_none':'{name} heeft vandaag niets meer open.','person':'{name} moet nog: {list}.',
       'shop_empty':'De boodschappenlijst is leeg.','shop_one':'Er staat 1 item op de boodschappenlijst: ','shop_many':'Er staan {n} items op de boodschappenlijst: ','shop_more':' en meer',
       'not_found':'Ik heb geen open taak "{task}" gevonden.','done':'Gedaan: {task}.','done_by':'Gedaan: {task} door {who}.'},
 'pl':{'and':' i ','no_meal':'Na dziś nie zaplanowano jeszcze posiłku.','meals':'Dziś: {list}.',
       'no_tasks':'Na dziś nic już nie zostało.','tasks':'Dziś jeszcze do zrobienia: {list}','more':' i {n} więcej',
       'unknown':'Nie znam nikogo o imieniu {name}.','person_none':'{name} nie ma dziś już nic do zrobienia.','person':'{name} ma jeszcze: {list}.',
       'shop_empty':'Lista zakupów jest pusta.','shop_one':'Na liście zakupów jest 1 pozycja: ','shop_many':'Na liście zakupów (pozycje: {n}): ','shop_more':' i więcej',
       'not_found':'Nie znalazłem otwartego zadania „{task}”.','done':'Zrobione: {task}.','done_by':'Zrobione: {task}, {who}.'},
 'da':{'and':' og ','no_meal':'Der er endnu ikke planlagt mad i dag.','meals':'I dag: {list}.',
       'no_tasks':'Der er ikke mere at lave i dag.','tasks':'Mangler i dag: {list}','more':' og {n} mere',
       'unknown':'Jeg kender ingen ved navn {name}.','person_none':'{name} har ikke mere i dag.','person':'{name} mangler: {list}.',
       'shop_empty':'Indkøbslisten er tom.','shop_one':'Der er 1 vare på indkøbslisten: ','shop_many':'Der er {n} varer på indkøbslisten: ','shop_more':' og flere',
       'not_found':'Jeg fandt ingen åben opgave "{task}".','done':'Udført: {task}.','done_by':'Udført: {task} af {who}.'},
 'es':{'and':' y ','no_meal':'Todavía no hay comida planificada para hoy.','meals':'Hoy: {list}.',
       'no_tasks':'Hoy no queda nada por hacer.','tasks':'Pendiente hoy: {list}','more':' y {n} más',
       'unknown':'No conozco a nadie llamado {name}.','person_none':'{name} no tiene nada pendiente hoy.','person':'A {name} le queda: {list}.',
       'shop_empty':'La lista de la compra está vacía.','shop_one':'Hay 1 artículo en la lista de la compra: ','shop_many':'Hay {n} artículos en la lista de la compra: ','shop_more':' y más',
       'not_found':'No encontré ninguna tarea pendiente «{task}».','done':'Hecho: {task}.','done_by':'Hecho: {task} de {who}.'},
 'it':{'and':' e ','no_meal':'Per oggi non è ancora previsto nessun pasto.','meals':'Oggi: {list}.',
       'no_tasks':'Oggi non resta niente da fare.','tasks':'Ancora da fare oggi: {list}','more':' e altre {n}',
       'unknown':'Non conosco nessuno di nome {name}.','person_none':'{name} non ha più niente da fare oggi.','person':'A {name} resta: {list}.',
       'shop_empty':'La lista della spesa è vuota.','shop_one':"C'è 1 articolo nella lista della spesa: ",'shop_many':'Ci sono {n} articoli nella lista della spesa: ','shop_more':' e altro',
       'not_found':'Non ho trovato nessuna attività aperta «{task}».','done':'Fatto: {task}.','done_by':'Fatto: {task} di {who}.'},
 'sv':{'and':' och ','no_meal':'Det finns ingen mat planerad i dag än.','meals':'I dag: {list}.',
       'no_tasks':'Det finns inget kvar att göra i dag.','tasks':'Kvar i dag: {list}','more':' och {n} till',
       'unknown':'Jag känner ingen som heter {name}.','person_none':'{name} har inget kvar i dag.','person':'{name} har kvar: {list}.',
       'shop_empty':'Inköpslistan är tom.','shop_one':'Det finns 1 vara på inköpslistan: ','shop_many':'Det finns {n} varor på inköpslistan: ','shop_more':' och mer',
       'not_found':'Jag hittade ingen öppen uppgift "{task}".','done':'Klart: {task}.','done_by':'Klart: {task} av {who}.'},
}

ARTICLES=('das ','die ','der ','den ','the ','le ','la ','les ',"l'",'de ','het ','el ','los ','las ','il ','lo ','gli ','i ')


def language(value):
    """Accept a language code ('fr-CA') or the old german flag (True/False)."""
    if value is True: return 'de'
    if value is False or value is None: return 'en'
    code=str(value).lower()[:2]
    return code if code in TEXT else 'en'


def _join(items,lang):
    items=[x for x in items if x]
    if len(items)<=1: return ''.join(items)
    return ', '.join(items[:-1])+TEXT[lang]['and']+items[-1]


def meals_answer(data,today,german=True):
    lang=language(german);t=TEXT[lang]
    iso=today.isoformat()
    meals=[m for m in data.get('meals',[]) if isinstance(m,dict) and m.get('date')==iso and (m.get('title') or m.get('recipe_title'))]
    meals.sort(key=lambda m:SLOT_ORDER.index(m.get('slot')) if m.get('slot') in SLOT_ORDER else 9)
    if not meals: return t['no_meal']
    parts=[]
    for m in meals:
        slot=SLOTS.get(m.get('slot'),{}).get(lang,'')
        title=m.get('title') or m.get('recipe_title')
        names=[p['name'] for p in data.get('people',[]) if p.get('id') in (m.get('diners') or []) and p.get('name')]
        if names: title=_join(names,lang)+': '+title
        parts.append(f'{slot}: {title}' if slot and len(meals)>1 else title)
    if lang=='de': return 'Heute gibt es '+_join(parts,lang)+'.'
    return t['meals'].format(list=_join(parts,lang))


def _open_today(data,today):
    iso=today.isoformat()
    return [r for r in week_rows(data,today) if r.get('date')==iso and not r.get('done')]


def tasks_answer(data,today,german=True):
    lang=language(german);t=TEXT[lang]
    rows=_open_today(data,today)
    if not rows: return t['no_tasks']
    parts=[r.get('name','')+(f" ({r['person_name']})" if r.get('person_name') else '') for r in rows[:8]]
    more=len(rows)-len(parts)
    text=t['tasks'].format(list=_join(parts,lang))
    if more>0: text+=t['more'].format(n=more)
    return text+'.'


def person_answer(data,today,name,german=True):
    lang=language(german);t=TEXT[lang]
    wanted=norm(name)
    person=next((p for p in data.get('people',[]) if norm(p.get('name'))==wanted),None)
    if not person: return t['unknown'].format(name=name)
    rows=[r for r in _open_today(data,today) if r.get('person')==person.get('id')]
    if not rows: return t['person_none'].format(name=person['name'])
    return t['person'].format(name=person['name'],list=_join([r.get('name','') for r in rows[:8]],lang))


def shopping_answer(data,german=True):
    lang=language(german);t=TEXT[lang]
    items=[x for x in data.get('shopping',[]) if isinstance(x,dict) and not x.get('done') and x.get('name')]
    if not items: return t['shop_empty']
    names=[x['name']+(f" ({x['quantity']})" if x.get('quantity') else '') for x in items[:10]]
    n=len(items)
    text=t['shop_one'] if n==1 else t['shop_many'].format(n=n)
    text+=_join(names,lang)
    if len(items)>10: text+=t['shop_more']
    return text+'.'


def find_task(data,today,spoken):
    """Fuzzy enough for speech: exact name first, then a name containing the spoken words."""
    wanted=norm(spoken)
    for prefix in ARTICLES:
        if wanted.startswith(prefix): wanted=wanted[len(prefix):]; break
    if not wanted: return None
    rows=[r for r in week_rows(data,today) if not r.get('done')]
    iso=today.isoformat()
    rank=lambda r:(0 if r.get('date')==iso else 1 if r.get('date','')<iso else 2,r.get('date',''))
    exact=[r for r in rows if norm(r.get('name'))==wanted]
    if exact: return min(exact,key=rank)
    partial=[r for r in rows if wanted in norm(r.get('name')) or norm(r.get('name')) in wanted]
    return min(partial,key=rank) if partial else None


def completed_answer(row,spoken,german=True):
    t=TEXT[language(german)]
    if row is None: return t['not_found'].format(task=spoken)
    who=row.get('person_name') or ''
    return (t['done_by'] if who else t['done']).format(task=row.get('name',''),who=who)

# Spoken completion is deliberately exact and unique, never fuzzy.
def unique_today_task(data,today,spoken):
    from .planner import visible_rows
    wanted=norm(spoken)
    if not wanted: return None
    rows=[r for r in visible_rows(data,week_rows(data,today)) if r.get("date")==today.isoformat() and not r.get("done") and norm(r.get("name"))==wanted]
    return rows[0] if len(rows)==1 else None

CONNECTED_TEXT={
 'de':('Bitte nutze ein berechtigtes Konto in Alltagshub.','Aufgabe {name} am {date} erledigen? Sage: Alltagshub Aufgabe bestätigen.','Keine gültige Vorschau. Bitte frage erneut.','Nächste sieben Tage: {n} offene Aufgaben in gespeicherten Wochen. Zukünftige Wochen können fehlen.'),
 'en':('Use an authorized account in Alltagshub.','Complete {name} on {date}? Say: Alltagshub confirm task.','No valid preview. Please ask again.','Next seven days: {n} open tasks in recorded weeks. Future weeks may be missing.'),
 'fr':('Utilisez un compte autorisé dans Alltagshub.','Terminer {name} le {date} ? Dites : Alltagshub confirmer la tâche.','Aucun aperçu valide. Réessayez.','Sept prochains jours : {n} tâches ouvertes dans les semaines enregistrées. Des semaines futures peuvent manquer.'),
 'nl':('Gebruik een bevoegd account in Alltagshub.','{name} op {date} voltooien? Zeg: Alltagshub taak bevestigen.','Geen geldig voorbeeld. Vraag opnieuw.','Komende zeven dagen: {n} open taken in opgeslagen weken. Toekomstige weken kunnen ontbreken.'),
 'pl':('Użyj uprawnionego konta w Alltagshub.','Ukończyć {name} dnia {date}? Powiedz: Alltagshub potwierdź zadanie.','Brak ważnego podglądu. Zapytaj ponownie.','Najbliższe siedem dni: {n} otwartych zadań w zapisanych tygodniach. Może brakować przyszłych tygodni.'),
 'da':('Brug en autoriseret konto i Alltagshub.','Udfør {name} den {date}? Sig: Alltagshub bekræft opgave.','Ingen gyldig forhåndsvisning. Spørg igen.','Næste syv dage: {n} åbne opgaver i gemte uger. Fremtidige uger kan mangle.'),
 'es':('Usa una cuenta autorizada en Alltagshub.','¿Completar {name} el {date}? Di: Alltagshub confirmar tarea.','No hay una vista previa válida. Pregunta de nuevo.','Próximos siete días: {n} tareas pendientes en semanas guardadas. Pueden faltar semanas futuras.'),
 'it':('Usa un account autorizzato in Alltagshub.','Completare {name} il {date}? Di: Alltagshub conferma attività.','Nessuna anteprima valida. Chiedi di nuovo.','Prossimi sette giorni: {n} attività aperte nelle settimane salvate. Potrebbero mancare settimane future.'),
 'sv':('Använd ett behörigt konto i Alltagshub.','Slutföra {name} den {date}? Säg: Alltagshub bekräfta uppgift.','Ingen giltig förhandsvisning. Fråga igen.','Kommande sju dagar: {n} öppna uppgifter i sparade veckor. Framtida veckor kan saknas.'),
}

def connected_answer(kind,lang,**values):
    return CONNECTED_TEXT[language(lang)][{"denied":0,"preview":1,"stale":2,"overview":3}[kind]].format(**values)
