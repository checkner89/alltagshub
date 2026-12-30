"""Build static/i18n-<lang>.js from tools/i18n/ui.tsv and tools/i18n/ui2.tsv.

ui.tsv: one interface phrase per line, tab separated: English, French, Dutch.
ui2.tsv: same English keys, tab separated: English, Polish, Danish, Spanish, Italian, Swedish.
Run from the repository root: python tools/build-i18n.py
"""
import json
from pathlib import Path

root=Path(__file__).resolve().parents[1]
WORDS={
 'fr':{'Monday':'lundi','Tuesday':'mardi','Wednesday':'mercredi','Thursday':'jeudi','Friday':'vendredi','Saturday':'samedi','Sunday':'dimanche',
       'January':'janvier','February':'février','March':'mars','April':'avril','May':'mai','June':'juin','July':'juillet','August':'août','September':'septembre','October':'octobre','November':'novembre','December':'décembre',
       'Jan':'janv.','Feb':'févr.','Mar':'mars','Apr':'avr.','Jun':'juin','Jul':'juil.','Aug':'août','Sept':'sept.','Sep':'sept.','Oct':'oct.','Nov':'nov.','Dec':'déc.',
       'Mon':'lun.','Tue':'mar.','Wed':'mer.','Thu':'jeu.','Fri':'ven.','Sat':'sam.','Sun':'dim.','Today':"aujourd'hui",'Week':'Sem.'},
 'nl':{'Monday':'maandag','Tuesday':'dinsdag','Wednesday':'woensdag','Thursday':'donderdag','Friday':'vrijdag','Saturday':'zaterdag','Sunday':'zondag',
       'January':'januari','February':'februari','March':'maart','April':'april','May':'mei','June':'juni','July':'juli','August':'augustus','September':'september','October':'oktober','November':'november','December':'december',
       'Jan':'jan','Feb':'feb','Mar':'mrt','Apr':'apr','Jun':'jun','Jul':'jul','Aug':'aug','Sept':'sep','Sep':'sep','Oct':'okt','Nov':'nov','Dec':'dec',
       'Mon':'ma','Tue':'di','Wed':'wo','Thu':'do','Fri':'vr','Sat':'za','Sun':'zo','Today':'vandaag','Week':'Week'},

 'pl':{'Monday':'poniedziałek','Tuesday':'wtorek','Wednesday':'środa','Thursday':'czwartek','Friday':'piątek','Saturday':'sobota','Sunday':'niedziela',
       'January':'stycznia','February':'lutego','March':'marca','April':'kwietnia','May':'maja','June':'czerwca','July':'lipca','August':'sierpnia','September':'września','October':'października','November':'listopada','December':'grudnia',
       'Jan':'sty','Feb':'lut','Mar':'mar','Apr':'kwi','Jun':'cze','Jul':'lip','Aug':'sie','Sept':'wrz','Sep':'wrz','Oct':'paź','Nov':'lis','Dec':'gru',
       'Mon':'pon.','Tue':'wt.','Wed':'śr.','Thu':'czw.','Fri':'pt.','Sat':'sob.','Sun':'niedz.','Today':'dziś','Week':'Tydz.'},
 'da':{'Monday':'mandag','Tuesday':'tirsdag','Wednesday':'onsdag','Thursday':'torsdag','Friday':'fredag','Saturday':'lørdag','Sunday':'søndag',
       'January':'januar','February':'februar','March':'marts','April':'april','May':'maj','June':'juni','July':'juli','August':'august','September':'september','October':'oktober','November':'november','December':'december',
       'Jan':'jan.','Feb':'feb.','Mar':'mar.','Apr':'apr.','Jun':'jun.','Jul':'jul.','Aug':'aug.','Sept':'sep.','Sep':'sep.','Oct':'okt.','Nov':'nov.','Dec':'dec.',
       'Mon':'man.','Tue':'tir.','Wed':'ons.','Thu':'tor.','Fri':'fre.','Sat':'lør.','Sun':'søn.','Today':'i dag','Week':'Uge'},
 'es':{'Monday':'lunes','Tuesday':'martes','Wednesday':'miércoles','Thursday':'jueves','Friday':'viernes','Saturday':'sábado','Sunday':'domingo',
       'January':'enero','February':'febrero','March':'marzo','April':'abril','May':'mayo','June':'junio','July':'julio','August':'agosto','September':'septiembre','October':'octubre','November':'noviembre','December':'diciembre',
       'Jan':'ene.','Feb':'feb.','Mar':'mar.','Apr':'abr.','Jun':'jun.','Jul':'jul.','Aug':'ago.','Sept':'sept.','Sep':'sept.','Oct':'oct.','Nov':'nov.','Dec':'dic.',
       'Mon':'lun.','Tue':'mar.','Wed':'mié.','Thu':'jue.','Fri':'vie.','Sat':'sáb.','Sun':'dom.','Today':'hoy','Week':'Sem.'},
 'it':{'Monday':'lunedì','Tuesday':'martedì','Wednesday':'mercoledì','Thursday':'giovedì','Friday':'venerdì','Saturday':'sabato','Sunday':'domenica',
       'January':'gennaio','February':'febbraio','March':'marzo','April':'aprile','May':'maggio','June':'giugno','July':'luglio','August':'agosto','September':'settembre','October':'ottobre','November':'novembre','December':'dicembre',
       'Jan':'gen','Feb':'feb','Mar':'mar','Apr':'apr','Jun':'giu','Jul':'lug','Aug':'ago','Sept':'set','Sep':'set','Oct':'ott','Nov':'nov','Dec':'dic',
       'Mon':'lun','Tue':'mar','Wed':'mer','Thu':'gio','Fri':'ven','Sat':'sab','Sun':'dom','Today':'oggi','Week':'Sett.'},
 'sv':{'Monday':'måndag','Tuesday':'tisdag','Wednesday':'onsdag','Thursday':'torsdag','Friday':'fredag','Saturday':'lördag','Sunday':'söndag',
       'January':'januari','February':'februari','March':'mars','April':'april','May':'maj','June':'juni','July':'juli','August':'augusti','September':'september','October':'oktober','November':'november','December':'december',
       'Jan':'jan.','Feb':'feb.','Mar':'mars','Apr':'apr.','Jun':'juni','Jul':'juli','Aug':'aug.','Sept':'sep.','Sep':'sep.','Oct':'okt.','Nov':'nov.','Dec':'dec.',
       'Mon':'mån','Tue':'tis','Wed':'ons','Thu':'tor','Fri':'fre','Sat':'lör','Sun':'sön','Today':'i dag','Week':'Vecka'},
}
# Polish needs three count forms (1 / 2-4 / 5+). Used when a number directly precedes the phrase.
PLURALS={'pl':{
 'items added.':['produkt dodany.','produkty dodane.','produktów dodanych.'],
 'open items':['pozycja do kupienia','pozycje do kupienia','pozycji do kupienia'],
 'shopping items':['pozycja zakupów','pozycje zakupów','pozycji zakupów'],
 'checklist items':['punkt listy','punkty listy','punktów listy'],
 'items to review manually':['pozycja do ręcznego sprawdzenia','pozycje do ręcznego sprawdzenia','pozycji do ręcznego sprawdzenia'],
 'task':['zadanie','zadania','zadań'],'tasks':['zadanie','zadania','zadań'],
 'week':['tydzień','tygodnie','tygodni'],'weeks':['tydzień','tygodnie','tygodni'],
 'events':['wydarzenie','wydarzenia','wydarzeń'],
 'minute':['minuta','minuty','minut'],'minutes':['minuta','minuty','minut'],
 'points':['punkt','punkty','punktów'],'points?':['punkt?','punkty?','punktów?'],
 'household points available':['punkt domowy dostępny','punkty domowe dostępne','punktów domowych dostępnych'],
 'servings':['porcja','porcje','porcji'],
 'matches':['wynik','wyniki','wyników'],
 'completions':['ukończenie','ukończenia','ukończeń'],
 'redemptions':['wymiana','wymiany','wymian'],
 'suggestions':['propozycja','propozycje','propozycji'],
 'tasks completed':['zadanie ukończone','zadania ukończone','zadań ukończonych'],
 'open tasks today':['otwarte zadanie dziś','otwarte zadania dziś','otwartych zadań dziś'],
 'recipes processed':['przepis przetworzony','przepisy przetworzone','przepisów przetworzono'],
 'recorded absences':['zapisana nieobecność','zapisane nieobecności','zapisanych nieobecności'],
 'ingredients missing':['brakujący składnik','brakujące składniki','brakujących składników'],
 'recipes skipped':['przepis pominięty','przepisy pominięte','przepisów pominiętych'],
}}
def load(name,cols):
    rows=[l.split('\t') for l in (root/'tools/i18n'/name).read_text(encoding='utf-8').splitlines() if l.strip()]
    bad=[r[0] for r in rows if len(r)!=cols+1]
    if bad: raise SystemExit(f'{name}: wrong column count for {bad[:3]}')
    return rows
SOURCES=[('ui.tsv',('fr','nl')),('ui2.tsv',('pl','da','es','it','sv'))]
for name,langs in SOURCES:
  rows=load(name,len(langs))
  for i,lang in enumerate(langs,1):
    strings={r[0]:r[i] for r in rows}
    body=f'// Generated by tools/build-i18n.py from tools/i18n/{name}. Do not edit by hand.\nexport default '+json.dumps({'strings':strings,'words':WORDS[lang],**({'plurals':PLURALS[lang]} if lang in PLURALS else {})},ensure_ascii=False,separators=(',',':'))+';\n'
    (root/f'custom_components/haushalt_planer/static/i18n-{lang}.js').write_text(body,encoding='utf-8')
    print(lang,len(strings))
# Home Assistant shows the packing list as a to-do list. Its suggestions come from the server, so they need the words there, too.
import ast
source=(root/'custom_components/haushalt_planer/trip_words.py').read_text(encoding='utf-8')
items=next(ast.literal_eval(n.value) for n in ast.parse(source).body if isinstance(n,ast.Assign) and n.targets[0].id=='WORDS')
texts={}
for name,langs in SOURCES:
  known={r[0]:r for r in load(name,len(langs))}
  for i,lang in enumerate(langs,1): texts[lang]={key:known[en][i] for key,(_,en) in items.items()}
lines=['"""Generated by tools/build-i18n.py. Do not edit by hand."""','TEXTS={']+[f' {lang!r}:{words!r},' for lang,words in texts.items()]+['}']
(root/'custom_components/haushalt_planer/trip_texts.py').write_text('\n'.join(lines)+'\n',encoding='utf-8')
