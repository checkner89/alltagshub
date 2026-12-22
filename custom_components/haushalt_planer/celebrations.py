"""Lights and a spoken line when the household achieved something. Pure rules; I/O lives in __init__."""
import re

OCCASIONS=('day','person','reward','progress')
DEFAULTS={'enabled':False,'lights':[],'color':'gold','tts':'','speakers':[],'names':False,'occasions':['day','reward'],'start':'08:00','end':'20:00'}
COLORS={'gold':[255,176,32],'green':[60,200,110],'blue':[70,140,255],'pink':[255,90,160]}
#        occasion: with a name, without a name
TEXTS={
 'de':{'day':'Geschafft! Für heute ist alles erledigt.','person':'{name} hat für heute alles geschafft!','someone':'Super, wieder jemand mit allem fertig!','reward':'{name} hat sich eine Belohnung verdient!','reward_any':'Eine Belohnung ist verdient!','progress':'Ihr habt etwas Neues erreicht!'},
 'en':{'day':'Well done! Everything is finished for today.','person':'{name} has finished everything for today!','someone':'Great, someone else is all done!','reward':'{name} has earned a reward!','reward_any':'A reward has been earned!','progress':'You have reached something new!'},
 'fr':{'day':"Bravo ! Tout est fait pour aujourd'hui.",'person':"{name} a tout terminé pour aujourd'hui !",'someone':"Super, quelqu'un a tout terminé !",'reward':'{name} a gagné une récompense !','reward_any':'Une récompense est gagnée !','progress':'Vous avez franchi une nouvelle étape !'},
 'nl':{'day':'Gelukt! Voor vandaag is alles klaar.','person':'{name} is klaar met alles voor vandaag!','someone':'Super, weer iemand helemaal klaar!','reward':'{name} heeft een beloning verdiend!','reward_any':'Er is een beloning verdiend!','progress':'Jullie hebben iets nieuws bereikt!'},
 'pl':{'day':'Udało się! Na dziś wszystko zrobione.','person':'{name} ma na dziś wszystko zrobione!','someone':'Super, ktoś już wszystko zrobił!','reward':'{name} zdobywa nagrodę!','reward_any':'Nagroda zdobyta!','progress':'Osiągnęliście coś nowego!'},
 'da':{'day':'Flot! Alt er klaret for i dag.','person':'{name} er færdig med alt for i dag!','someone':'Super, endnu en er helt færdig!','reward':'{name} har optjent en belønning!','reward_any':'En belønning er optjent!','progress':'I har nået noget nyt!'},
 'es':{'day':'¡Conseguido! Todo listo por hoy.','person':'¡{name} ha terminado todo por hoy!','someone':'¡Genial, alguien más ha terminado todo!','reward':'¡{name} se ha ganado una recompensa!','reward_any':'¡Recompensa conseguida!','progress':'¡Habéis logrado algo nuevo!'},
 'it':{'day':'Fatto! Per oggi è tutto finito.','person':'{name} ha finito tutto per oggi!','someone':'Ottimo, qualcun altro ha finito tutto!','reward':'{name} ha guadagnato un premio!','reward_any':'Un premio è stato guadagnato!','progress':'Avete raggiunto qualcosa di nuovo!'},
 'sv':{'day':'Snyggt! Allt är klart för i dag.','person':'{name} är klar med allt för i dag!','someone':'Toppen, en till är helt klar!','reward':'{name} har förtjänat en belöning!','reward_any':'En belöning är intjänad!','progress':'Ni har nått något nytt!'},
}

def clean_celebrations(value):
    if value in (None,{}): return dict(DEFAULTS)
    if not isinstance(value,dict) or set(value)-set(DEFAULTS): raise ValueError('Invalid celebration')
    out={**DEFAULTS,**value}
    if type(out['enabled']) is not bool or type(out['names']) is not bool or out['color'] not in COLORS: raise ValueError('Invalid celebration')
    for key,domain in (('lights','light'),('speakers','media_player')):
        rows=out[key]
        if not isinstance(rows,list) or len(rows)>10 or any(not isinstance(x,str) or len(x)>150 or not re.fullmatch(domain+r'\.[a-z0-9_]+',x) for x in rows): raise ValueError('Invalid celebration')
        out[key]=list(dict.fromkeys(rows))
    if not isinstance(out['tts'],str) or out['tts'] and not re.fullmatch(r'tts\.[a-z0-9_]{1,150}',out['tts']): raise ValueError('Invalid celebration')
    if not isinstance(out['occasions'],list) or any(x not in OCCASIONS for x in out['occasions']): raise ValueError('Invalid celebration')
    out['occasions']=[x for x in OCCASIONS if x in out['occasions']]
    if any(not isinstance(out[k],str) or not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',out[k]) for k in ('start','end')) or out['start']>=out['end']: raise ValueError('Invalid celebration')
    return out

def allowed(cfg,occasion,clock): return cfg['enabled'] and occasion in cfg['occasions'] and cfg['start']<=clock<cfg['end'] and bool(cfg['lights'] or cfg['tts'] and cfg['speakers'])

def finished(before,after,stamp):
    """What the last change completed: the whole day, or one person's day. One occasion at most, the bigger one wins."""
    def state(data):
        rows=[r for items in data.get('weeks',{}).values() for r in items if r['date']==stamp and not r.get('skipped') and not r.get('backlog_archived')]
        people={}
        for r in rows:
            who=r.get('person') or ''
            people.setdefault(who,[]).append(r['done'] is True)
        return people
    old,new=state(before),state(after)
    if sum(sum(x) for x in new.values())<=sum(sum(x) for x in old.values()): return None
    if all(all(x) for x in new.values()): return ('day','')
    for who,rows in new.items():
        if who and all(rows) and not all(old.get(who,[False])): return ('person',who)
    return None

def line(lang,occasion,name=''):
    texts=TEXTS.get(lang,TEXTS['en'])
    if occasion in ('person','reward') and not name: return texts['someone' if occasion=='person' else 'reward_any']
    return texts[occasion].replace('{name}',name)
