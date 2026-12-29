"""Private project budgets and confirmed shopping links inside one accessible book."""
from collections import defaultdict
from datetime import date
from uuid import uuid4

from .finance import change_entry
from .finance_pots import hand_over
from .finance_templates import annual_report
from .private_records import expected_revision, identifier, integer, require, text


def project(row):
    return {'name':text(row['name'],100,True),'budget':integer(row['budget'],1,10**11)}


def restore(book, source):
    plans=source.get('projects',{})
    links=source.get('receipts',{})
    if not isinstance(plans,dict) or len(plans)>200 or not isinstance(links,dict) or len(links)>10000:
        raise ValueError('Invalid records')
    if plans:
        book['projects']={identifier(k):project(v) for k,v in plans.items()}
    for key,entry in links.items():
        rid=identifier(entry['entry'])
        if rid not in book['entries'] or book['entries'][rid]['direction']!='expense':
            raise ValueError('Invalid receipt reference')
        book.setdefault('receipts',{})[identifier(key)]={'entry':rid,'created':entry.get('created') is True}
    if len(set(x['entry'] for x in links.values()))!=len(links):
        raise ValueError('Duplicate receipt')
    for rid,row in source.get('entries',{}).items():
        if row.get('project'):
            key=identifier(row['project'])
            if key not in plans:
                raise ValueError('Invalid project')
            book['entries'][rid]['project']=key


def candidates(book, spend):
    when=date.fromisoformat(spend['date'])
    linked={x['entry'] for x in book.get('receipts',{}).values()}
    return [dict(id=x['id'],date=x['date'],note=x['note']) for x in book['entries'].values()
            if x['id'] not in linked and x.get('source') in ('bank','file') and x.get('import_key')
            and x['status']=='booked' and x['direction']=='expense' and x['amount']==spend['cents']
            and abs((date.fromisoformat(x['date'])-when).days)<=3]


def report(book, year, spending):
    now=annual_report(book,year)
    last=annual_report(book,year-1)
    groups=defaultdict(lambda:[0,0])
    projects={k:dict(**plan,id=k,booked=0,planned=0) for k,plan in book.get('projects',{}).items()}
    expenses=[]
    for row in book['entries'].values():
        if row['direction']!='expense':
            continue
        if row.get('project') in projects:
            projects[row['project']][row['status']]+=row['amount']
        offset=year-int(row['date'][:4])
        if offset==0:
            expenses.append({k:row.get(k,'') for k in ('id','date','category','note','amount','project','status')})
        if offset in (0,1) and row['status']=='booked':
            groups[row['category']][offset]+=row['amount']
    for index,month in enumerate(now['months']):
        prev=last['months'][index]
        month['prior_balance']=prev['booked_income']-prev['booked_expense']
    receipts=[]
    for row in sorted(spending,key=lambda x:x['date'],reverse=True):
        if row['cents']<=0 or int(row['date'][:4])!=year:
            continue
        link=book.get('receipts',{}).get(row['id'])
        receipts.append(dict(id=row['id'],date=row['date'],note=row['note'],cents=row['cents'],
                             linked=bool(link),created=bool(link and link['created']),
                             matches=candidates(book,row) if not link or link['created'] else []))
    return dict(annual=now,prior=last,groups=dict(groups),projects=list(projects.values()),
                expenses=sorted(expenses,key=lambda x:x['date'],reverse=True),
                receipts=receipts,revision=book['revision'])


def perform(store,p,user,spending):
    book=require(store.get('books',{}),p['book_id'],user)
    op=p['op']
    if op=='view':
        return report(book,integer(p['year'],1901,2200),spending)
    expected_revision(book,p)
    if op=='project':
        plans=book.setdefault('projects',{})
        key=identifier(p['id']) if p.get('id') else uuid4().hex
        if (p.get('id') and key not in plans) or (not p.get('id') and len(plans)>=200):
            raise ValueError('Invalid project')
        plans[key]=project(p)
    elif op=='assign':
        row=book['entries'][identifier(p['entry'])]
        if row['direction']!='expense':
            raise ValueError('Expenses only')
        if not p['project']:
            row.pop('project',None)
        elif p['project'] in book.get('projects',{}):
            row['project']=p['project']
        else:
            raise ValueError('Choose project')
    elif op in ('match','post','unlink'):
        key=identifier(p['spend_id'])
        links=book.setdefault('receipts',{})
        if op=='unlink':
            del links[key]
        else:
            spend=next((x for x in spending if x['id']==key),None)
            if not spend: raise ValueError('Unknown receipt')
            if spend['cents']<=0 or p.get('confirmed') is not True:
                raise ValueError('Confirm expense')
            options=candidates(book,spend)
            if op=='match':
                rid=identifier(p['entry'])
                if not any(x['id']==rid for x in options):
                    raise ValueError('No matching transaction')
                if key in links:
                    previous=links[key]
                    old=book['entries'][previous['entry']]
                    if (not previous['created'] or old['id'] in book.get('splits',{}) or
                        old['amount']!=spend['cents'] or old.get('import_key') or
                        old.get('project') and book['entries'][rid].get('project') not in (None,old['project'])):
                        raise ValueError('Resolve old entry first')
                    if old.get('project'):
                        book['entries'][rid]['project']=old['project']
                    hand_over(book,old['id'],rid)
                    del book['entries'][old['id']]
                links[key]=dict(entry=rid,created=False)
            else:
                if key in links or options:
                    raise ValueError('Already posted or bank review required')
                rid=uuid4().hex
                change_entry(store,dict(action='add',book_id=book['id'],id=rid,revision=book['revision'],
                    direction='expense',amount=spend['cents'],category=text(p['category'],80,True),
                    date=spend['date'],note=spend['note']),user)
                links[key]=dict(entry=rid,created=True)
                return {'saved':True}
    else:
        raise ValueError('Invalid action')
    book['revision']+=1
    return {'saved':True}
