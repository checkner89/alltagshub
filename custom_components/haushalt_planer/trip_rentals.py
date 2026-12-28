"""What the household rents on the way: a car, bicycles, a boat. Where and when they collect it and bring it back."""
from datetime import date,datetime,time,timedelta
from uuid import uuid4
from .kitty import text

ACTIONS=('trip_rental_save','trip_rental_delete')
KINDS=('car','bike','boat','ski','other')
WORDS={'car':('Mietwagen','Rental car'),'bike':('Leihräder','Rental bikes'),'boat':('Boot','Boat'),'ski':('Skiverleih','Ski rental'),'other':('Verleih','Rental')}
MAX_RENTALS=20

def change(trip,payload,clean):
    """clean(row): the checked fields. A rental that was changed is announced again."""
    rows=trip.setdefault('rentals',[]); row=next((x for x in rows if x['id']==payload.get('rental')),None)
    if row is None and (payload.get('rental') or payload['action']!='trip_rental_save'): raise ValueError('Eintrag nicht gefunden.')
    if payload['action']=='trip_rental_delete':
        rows.remove(row)
        for x in trip.get('pays',[]): x['place']='' if x['place']==row['id'] else x['place']
        return
    value=clean({**(row or {}),**{k:v for k,v in payload.items() if k!='id'}})
    if row:
        if 'geo' not in payload and value['address']!=row['address']: value['geo']=None
        if any(value[k]!=row[k] for k in ('start','end','start_at','end_at')): row['told']=[]
        row.update(value)
    else:
        if len(rows)>=MAX_RENTALS: raise ValueError('Mehr Einträge sind nicht möglich.')
        rows.append({'id':uuid4().hex[:12],**value,'told':[]})
    rows.sort(key=lambda x:(x['start'],x['start_at'],x['id']))

def view(trip): return [{k:v for k,v in x.items() if k!='told'} for x in trip.get('rentals',[])]
def carried(rows,days):
    """The same shops for the next trip, without the old booking."""
    move=lambda day:(date.fromisoformat(day)+timedelta(days=days)).isoformat()
    return [{**x,'id':uuid4().hex[:12],'start':move(x['start']),'end':move(x['end']),'booking':'','told':[]} for x in rows]

def name(row,lang,tx): return row['name'] or tx(lang,*WORDS[row['kind']])
def events(trip,lang,tx,zone):
    """Collecting and bringing back, each at its hour. Without an hour it is an entry for the whole day."""
    out=[]
    for x in trip.get('rentals',[]):
        for side,words,place in (('start',('Abholen','Collect'),x['address']),('end',('Zurückgeben','Bring back'),x['back_address'] or x['address'])):
            day=date.fromisoformat(x[side]); clock=x[side+'_at']; first=datetime.combine(day,time.fromisoformat(clock),zone) if clock else day
            out.append({'uid':'trip-'+trip['id']+'-'+x['id']+'-'+side,'start':first,'end':first+(timedelta(minutes=30) if clock else timedelta(days=1)),'summary':tx(lang,*words)+': '+name(x,lang,tx),'location':', '.join(filter(None,(x['host'],place))) or None,'description':trip['title']})
    return out

def notices(rows,now,services):
    """The evening before."""
    jobs=[]
    if not 18<=now.hour<22 or not services: return jobs
    tomorrow=(now.date()+timedelta(days=1)).isoformat()
    for trip in rows:
        for x in trip.get('rentals',[]):
            for side in ('start','end'):
                if x[side]!=tomorrow or side in x['told']: continue
                x['told'].append(side); phones={}
                for who in [y for y in trip['people'] if y in services] or services:
                    if services.get(who): phones.setdefault(services[who],who)
                jobs+=[{'service':k,'to':who,'title':trip['title'],'row':dict(x),'side':side} for k,who in phones.items()]
    return jobs
def message(job,lang,tx):
    x,side=job['row'],job['side']; clock=x[side+'_at']; where=x['host'] or (side=='end' and x['back_address']) or x['address']
    what=tx(lang,'Morgen abholen: {what}','Collect tomorrow: {what}') if side=='start' else tx(lang,'Morgen zurückgeben: {what}','Bring back tomorrow: {what}')
    return job['title'],', '.join(filter(None,(what.format(what=name(x,lang,tx)),clock,where)))+'.'
