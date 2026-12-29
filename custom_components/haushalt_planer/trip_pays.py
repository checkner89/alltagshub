"""What still has to be paid for a trip, and until when. Children, displays and calendars never see any of this."""
from datetime import date
from uuid import uuid4
from .kitty import MAX_CENTS,cents,text
from .trip_invoice import MAX_FILES,clean_iban,described

ACTIONS=('trip_pay_save','trip_pay_delete','trip_pay_done','trip_pay_back','trip_file_add','trip_file_delete')
KINDS=('deposit','rest','security','site','other')
# On the bill, taken from the account by itself, by card, with PayPal or in cash.
METHODS=('','transfer','debit','card','paypal','cash')
MARKS=('early','due','late','back')
# A security deposit comes back. Only what the host keeps was really spent.
BACK=('back_cents','kept_cents','kept_why','back_on')
def _open(row):
    for k in BACK: row.pop(k,None)
MAX_PAYS=40

def _day(value,needed=False):
    if value in (None,'') and not needed: return ''
    try: found=date.fromisoformat(value) if isinstance(value,str) and len(value)==10 else None
    except ValueError: found=None
    if not found or not 2000<=found.year<=2200: raise ValueError('Ungültiges Datum.')
    return found.isoformat()
def clean(x,places):
    kind=x.get('kind','deposit'); name=text(x.get('name') or '',60); place=x.get('place') or ''
    if kind not in KINDS or type(x.get('remind',True)) is not bool: raise ValueError('Ungültige Eingabe.')
    method=x.get('method') or ''; to,ref=(text(x.get(k) or '',80) for k in ('to','ref'))
    if method not in METHODS: raise ValueError('Ungültige Eingabe.')
    if kind=='other' and not name: raise ValueError('Bitte einen Namen eintragen.')
    # The stopover it belonged to may be gone.
    return {'kind':kind,'name':name,'cents':cents(x.get('cents'),1,MAX_CENTS),'due':_day(x.get('due')),'place':place if place in places else '','remind':x.get('remind',True),'method':method,'to':to if method=='transfer' else '','iban':clean_iban(x.get('iban')) if method=='transfer' else '','ref':ref if method=='transfer' else ''}

def held(x):
    """What is still out of a deposit that was paid."""
    return x['cents']-x.get('back_cents',0)-x.get('kept_cents',0) if x['kind']=='security' and x['paid'] else 0
def _paid_on(payload,now):
    day=_day(payload.get('when')) or now.date().isoformat()
    if day>now.date().isoformat(): raise ValueError('Dieser Tag kommt erst noch.')
    return day
def _back(row,payload,now,book):
    if payload.get('done') is False: return _open(row)
    if row['kind']!='security' or not row['paid']: raise ValueError('Ungültige Eingabe.')
    came=cents(payload.get('cents',0),0,MAX_CENTS); keep=payload.get('keep') is True; left=held(row)-came
    if left<0: raise ValueError('Das ist mehr als die Kaution.')
    if not came and not (keep and left): raise ValueError('Bitte einen Betrag eintragen.')
    if keep and left and payload.get('kitty') is True:
        if book is None: raise ValueError('Die gemeinsame Kasse ist ausgeschaltet.')
        book({**row,'cents':left},payload)
    row.update(back_cents=row.get('back_cents',0)+came,kept_cents=left if keep else row.get('kept_cents',0),kept_why=text(payload.get('why') or '',80) if keep and left else row.get('kept_why',''),back_on=_paid_on(payload,now))

def change(trip,payload,now,actor,places,book=None,names=None):
    """book(payment, payload): also puts it into the shared kitty. names: who may have paid."""
    rows=trip.setdefault('pays',[]); action=payload['action']; row=next((x for x in rows if x['id']==payload.get('pay')),None)
    if row is None and (payload.get('pay') or action!='trip_pay_save'): raise ValueError('Eintrag nicht gefunden.')
    if action=='trip_pay_delete': rows.remove(row)
    elif action=='trip_file_add':
        # The server puts the description here once the file is stored.
        files=row.setdefault('files',[])
        if len(files)>=MAX_FILES: raise ValueError('Mehr Dateien sind hier nicht möglich.')
        files+=described([payload['stored']])
    elif action=='trip_file_delete':
        if not any(x['id']==payload.get('file') for x in row.get('files',[])): raise ValueError('Diese Datei gibt es nicht mehr.')
        row['files']=[x for x in row['files'] if x['id']!=payload['file']]
    elif action=='trip_pay_done':
        if type(payload.get('done')) is not bool: raise ValueError('Ungültige Eingabe.')
        when=_paid_on(payload,now) if payload['done'] else ''; payer=payload.get('payer')
        if payer and payer not in (names or {}): raise ValueError('Person nicht gefunden.')
        # A deposit is not spent, so it does not go into the kitty.
        if payload['done'] and not row['paid'] and payload.get('kitty') is True and row['kind']!='security':
            if book is None: raise ValueError('Die gemeinsame Kasse ist ausgeschaltet.')
            book(row,payload); row['kitty']=True
        elif not payload['done']: _open(row); row['kitty']=False
        row.update(paid=when,paid_by=str((names or {})[payer] if payer else actor)[:60] if payload['done'] else '')
    elif action=='trip_pay_back': _back(row,payload,now,book)
    else:
        value=clean({**(row or {}),**payload},places)
        if row:
            if value['kind']!='security': _open(row)
            elif value['cents']<row.get('back_cents',0)+row.get('kept_cents',0): raise ValueError('Das ist mehr als die Kaution.')
            if payload.get('stored'):
                if len(row.get('files',[]))>=MAX_FILES: raise ValueError('Mehr Dateien sind hier nicht möglich.')
                row['files']=[*row.get('files',[]),*described([payload['stored']])]
            if (value['due'],value['method'])!=(row['due'],row.get('method','')): row['told']=[]
            row.update(value)
        else:
            if len(rows)>=MAX_PAYS: raise ValueError('Mehr Einträge sind nicht möglich.')
            rows.append({'id':uuid4().hex[:12],**value,'paid':'','paid_by':'','kitty':False,'told':[],'files':described([payload['stored']]) if payload.get('stored') else []})
    rows.sort(key=lambda x:(x['due'] or '9999',KINDS.index(x['kind']),x['id']))

def view(trip): return [{k:v for k,v in x.items() if k!='told'} for x in trip.get('pays',[])]

def mine(trip,person,adults=()):
    """Who has a due payment with the tasks of the day: adults who come along, or every adult when only children travel."""
    return bool(person) and (person in trip['people'] or not any(x in adults for x in trip['people']))
def notices(rows,now,services):
    """In the evening: three days before, the day before, and once when it was forgotten."""
    jobs=[]
    if not 18<=now.hour<22 or not services: return jobs
    for trip in rows:
        for x in trip.get('pays',[]):
            if held(x)>0 and x['remind'] and 'back' not in x['told'] and 7<=(since:=(now.date()-date.fromisoformat(trip['end'])).days)<=21:
                x['told'].append('back'); jobs+=_tell(trip,x,services,'back',since,held(x)); continue
            if x['paid'] or not x['due'] or not x['remind']: continue
            left=(date.fromisoformat(x['due'])-now.date()).days; mark='early' if 1<left<=3 else 'due' if 0<=left<=1 else 'late' if -14<=left<0 else ''
            if not mark or mark in x['told']: continue
            x['told'].append(mark); jobs+=_tell(trip,x,services,mark,left,x['cents'])
    return jobs
def _tell(trip,x,services,mark,left,amount):
    phones={}
    for who in [y for y in trip['people'] if y in services] or services:
        if services.get(who): phones.setdefault(services[who],who)
    return [{'service':k,'to':who,'title':trip['title'],'kind':x['kind'],'name':x['name'],'cents':amount,'left':left,'mark':mark,'method':x.get('method','')} for k,who in phones.items()]
def message(job,lang,tx,money):
    kind={'deposit':('Anzahlung','Down payment'),'rest':('Restzahlung','Remaining payment'),'security':('Kaution','Security deposit'),'site':('Zahlung vor Ort','Payment on site')}.get(job['kind'])
    what=job['name'] or tx(lang,*kind); left=job['left']; method=job.get('method','')
    if job.get('mark')=='back': return job['title'],what+', '+money(job['cents'])+'. '+tx(lang,'Schon zurück? Dann bestätige es auf der Reise.','Back already? Then confirm it on the trip.')
    if method=='debit':
        when=tx(lang,'Müsste abgebucht sein. Stimmt es? Dann hake es auf der Reise ab.','Should have been taken from your account. Is that right? Then tick it off on the trip.') if left<0 else tx(lang,'Wird heute abgebucht.','Is taken from your account today.') if left==0 else tx(lang,'Wird morgen abgebucht.','Is taken from your account tomorrow.') if left==1 else tx(lang,'Wird in {n} Tagen abgebucht.','Is taken from your account in {n} days.').format(n=left)
        return job['title'],what+', '+money(job['cents'])+'. '+when
    when=tx(lang,'Überfällig. Schon bezahlt? Dann hake es auf der Reise ab.','Overdue. Paid already? Then tick it off on the trip.') if left<0 else tx(lang,'Heute fällig.','Due today.') if left==0 else tx(lang,'Morgen fällig.','Due tomorrow.') if left==1 else tx(lang,'Fällig in {n} Tagen.','Due in {n} days.').format(n=left)
    how={'transfer':('Als Überweisung.','By bank transfer.'),'card':('Mit Karte.','By card.'),'paypal':('Mit PayPal.','With PayPal.'),'cash':('In bar, denkt an Bargeld.','In cash, so take some along.')}.get(method)
    return job['title'],what+', '+money(job['cents'])+'. '+when+(' '+tx(lang,*how) if how and left>=0 else '')

def restore(value,places):
    if not isinstance(value,list) or len(value)>MAX_PAYS: raise ValueError('Ungültige Eingabe.')
    out=[]
    for x in value:
        value=clean(x,places); back={'back_cents':cents(x.get('back_cents',0),0,MAX_CENTS),'kept_cents':cents(x.get('kept_cents',0),0,MAX_CENTS),'kept_why':text(x.get('kept_why') or '',80),'back_on':_day(x.get('back_on'))}
        if back['back_cents']+back['kept_cents']>value['cents']: raise ValueError('Ungültige Eingabe.')
        out.append({'id':text(x.get('id'),64,True),**value,**(back if value['kind']=='security' and x.get('paid') and back['back_on'] else {}),'paid':_day(x.get('paid')),'paid_by':text(x.get('paid_by') or '',60),'kitty':x.get('kitty') is True,'told':[],'files':described(x.get('files',[]))})
    if len({x['id'] for x in out})!=len(out): raise ValueError('Ungültige Eingabe.')
    return out
