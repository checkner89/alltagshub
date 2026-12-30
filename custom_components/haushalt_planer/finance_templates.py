"""Private finance templates and idempotent local planned bookings."""
from calendar import monthrange
from datetime import date
from uuid import UUID,uuid5
from .private_records import identifier,integer,text,day,require,expected_revision

FREQUENCIES={'once':0,'monthly':1,'quarterly':3,'halfyearly':6,'yearly':12}
MAX_TEMPLATES=200
MAX_ENTRIES=10000

def advance(value,months,anchor):
    d=date.fromisoformat(value); y,m=divmod(d.year*12+d.month-1+months,12)
    return day(date(y,m+1,min(anchor,monthrange(y,m+1)[1])).isoformat())

def clean_template(p,old=None,owner=False):
    freq=p.get('frequency','once')
    if freq not in FREQUENCIES or p.get('direction') not in ('income','expense'): raise ValueError('Invalid template')
    auto=p.get('automatic',False)
    if type(auto) is not bool or auto and freq=='once': raise ValueError('Invalid automatic booking setting')
    if not owner and auto!=bool((old or {}).get('automatic',False)): raise PermissionError('Owner required for automation')
    next_date=day(p.get('next_date'))
    anchor=integer(p.get('anchor_day',date.fromisoformat(next_date).day),1,31)
    return {'title':text(p.get('title'),100,True),'amount':integer(p.get('amount'),1,10**11),'direction':p['direction'],'category':text(p.get('category'),80,True),'note':text(p.get('note',''),1000),'frequency':freq,'next_date':next_date,'anchor_day':anchor,'automatic':auto}

def planned_entry(book,row,when,actor):
    # Stable ID scoped to template and date. No bank action, ever.
    rid=uuid5(UUID(hex=row['id']),when).hex
    if rid in book['entries']: return False
    if len(book['entries'])>=MAX_ENTRIES: raise ValueError('Entry limit')
    book['entries'][rid]={'id':rid,'amount':row['amount'],'direction':row['direction'],'status':'planned','date':when,'category':row['category'],'note':row['note'] or row['title'],'author':actor}
    return True

def generate_due(book,until,actor,automatic_only=False):
    until=day(until); changed=False
    for row in book.get('templates',{}).values():
        months=FREQUENCIES[row['frequency']]
        if not months or automatic_only and not row['automatic']: continue
        count=0
        while row['next_date']<=until and count<120 and len(book['entries'])<MAX_ENTRIES:
            when=row['next_date']
            following=advance(when,months,row['anchor_day'])
            planned_entry(book,row,when,actor)
            row['next_date']=following
            count+=1;changed=True
    if changed: book['revision']+=1
    return changed

def change_templates(data,p,user,today):
    book=require(data.get('books',{}),p.get('book_id'),user)
    expected_revision(book,p)
    rows=book.setdefault('templates',{}); action=p.get('action'); owner=book['owner']==user
    if action=='generate':
        return generate_due(book,today.isoformat(),user)
    rid=identifier(p.get('id')); old=rows.get(rid)
    if action=='delete':
        if not old or p.get('confirmation')!='DELETE': raise ValueError('Confirmation required')
        if old.get('automatic') and not owner: raise PermissionError('Owner required')
        del rows[rid]
    elif action in ('add','edit'):
        if (action=='edit')!=bool(old) or not old and len(rows)>=MAX_TEMPLATES: raise ValueError('Invalid template ID')
        if old and old.get('automatic') and not owner: raise PermissionError('Owner required')
        values=clean_template(p,old,owner)
        if old and old=={'id':rid,**values}: return False
        rows[rid]={'id':rid,**values}
    elif action=='apply':
        if not old: raise ValueError('Unknown template')
        when=day(p.get('date'))
        if not planned_entry(book,old,when,user): return False
    else: raise ValueError('Unknown template action')
    book['revision']+=1
    return True

def annual_report(book,year):
    if type(year) is not int or not 1900<=year<=2200: raise ValueError('Invalid year')
    rows=[{'month':f'{year:04d}-{m:02d}','booked_income':0,'booked_expense':0,'planned_income':0,'planned_expense':0} for m in range(1,13)]
    for row in book['entries'].values():
        if row['date'][:4]==str(year): rows[int(row['date'][5:7])-1][row['status']+'_'+row['direction']]+=row['amount']
    totals={k:sum(r[k] for r in rows) for k in ('booked_income','booked_expense','planned_income','planned_expense')}
    return {'year':year,'months':rows,**totals}

def contract_active(row,today):
    """The confirmed end date is the last day of the contract."""
    return row.get('contract_status','active')!='ended' and not (
        row.get('contract_status')=='confirmed' and row.get('end_date') and row['end_date']<today)

def contract_payment_date(row):
    """Do not show (or remind about) a payment beyond a confirmed end."""
    due=row.get('next_date','')
    if row.get('contract_status')=='confirmed' and row.get('end_date') and due>row['end_date']:
        return ''
    return due if row.get('contract_status')!='ended' else ''

def contract_reminder_due(row,today):
    if not contract_active(row,today):
        return False
    due=contract_payment_date(row)
    if due and due<=today:
        return True
    if row.get('contract_status','active')!='active':
        # A given or confirmed notice is not an invitation to cancel again.
        return False
    return any(row.get(key) and row[key]<=today for key in ('cancellation_date','trial_until'))

def advance_contract(data,p,user):
    book=require(data.get('books',{}),p.get('book_id'),user)
    expected_revision(book,p); rid=identifier(p.get('id'))
    row=book['contracts'].get(rid)
    if not row: raise ValueError('Unknown contract')
    following=advance(row['next_date'],FREQUENCIES[row['interval']],row.get('anchor_day',date.fromisoformat(row['next_date']).day))
    status=row.get('contract_status','active')
    if status=='ended' or status=='confirmed' and row.get('end_date') and following>row['end_date']:
        raise ValueError('Contract ends before the next due date')
    row['next_date']=following
    book['revision']+=1
    return True
