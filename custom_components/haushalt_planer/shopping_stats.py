"""Shopping statistics from confirmed purchases and receipts. Read only, nothing extra is stored.

Everything comes from the bookings of the shopping budget. Items exist only for purchases that were
confirmed from a receipt, so the view also says how many purchases have one.
"""
from datetime import date

from .pantry import ARCHIVE_UNITS

RANGES=(1,3,12)
LIMIT=50
POINTS=40

def plain(value): return ' '.join(str(value or '').casefold().split())

def first_month(today,months):
    number=today.year*12+today.month-months
    return date(number//12,number%12+1,1)

def article_keys(rows,place):
    """One key per article: the linked product, else the article number of the shop, else the name.

    The number joins purchases whose name was read differently, the name joins the same article across shops."""
    parent={}
    def root(x):
        parent.setdefault(x,x)
        while parent[x]!=x: x=parent[x]
        return x
    def marks(row,line):
        found=[('product',line['product_id'])] if line.get('product_id') else []
        if line.get('code'): found.append(('code',plain(place(row)),line['code']))
        return [*found,('name',plain(line['name']))]
    for row in rows:
        for line in row.get('lines',[]):
            first,*others=marks(row,line)
            for other in others:
                a,b=root(first),root(other)
                # Two different products never become one because of a name they share.
                if a==b or a[0]==b[0]=='product': continue
                if a[0]=='product': parent[b]=a
                else: parent[a]=b
    return lambda row,line: root(marks(row,line)[0])

def unit_price(line):
    unit,factor=ARCHIVE_UNITS[line['unit']]; amount=float(line['quantity'])*factor
    return unit,(line['cents']/amount*(1000 if unit in ('g','ml') else 1) if amount else 0)

def price_course(entries,unit):
    """Price per unit and shop over time, the shop of the latest purchase first. Several lines of a day become one."""
    shops={}
    for row_date,shop,line in entries:
        kind,price=unit_price(line)
        if kind!=unit or not price: continue
        days=shops.setdefault(plain(shop),dict(store=shop,days={}))['days']
        amount=float(line['quantity'])*ARCHIVE_UNITS[line['unit']][1]
        day=days.setdefault(row_date,[0,0]); day[0]+=line['cents']; day[1]+=amount
    scale=1000 if unit in ('g','ml') else 1
    result=[dict(store=x['store'],points=[dict(date=d,cents=round(v[0]/v[1]*scale)) for d,v in sorted(x['days'].items())][-POINTS:]) for x in shops.values()]
    return sorted(result,key=lambda x:x['points'][-1]['date'],reverse=True)[:4]

def shopping_stats(data,today,months=3):
    if type(months) is not int or months not in RANGES: raise ValueError('Unknown range')
    start=first_month(today,months).isoformat(); end=today.isoformat()
    rows=sorted((x for x in data.get('shopping_spend',[]) if start<=x['date']<=end),key=lambda x:x['date'])
    names={x['id']:x.get('name','') for x in data.get('shopping_stores',[])}
    def place(row): return names.get(row.get('store','')) or row.get('note','')
    bought=[x for x in rows if x['cents']>0]; spent=sum(x['cents'] for x in bought); refunds=-sum(x['cents'] for x in rows if x['cents']<0)
    number=today.year*12+today.month-1; monthly={f'{n//12}-{n%12+1:02d}':0 for n in range(number-months+1,number+1)}
    for x in rows: monthly[x['date'][:7]]+=x['cents']
    # Prices look back a whole year, however short the chosen range is.
    past=sorted((x for x in data.get('shopping_spend',[]) if first_month(today,12).isoformat()<=x['date']<=end and x['cents']>0),key=lambda x:x['date'])
    key_of=article_keys(past,place); course={}
    for x in past:
        for line in x.get('lines',[]): course.setdefault(key_of(x,line),[]).append((x['date'],place(x),line))
    stores,items={},{}
    for x in bought:
        store=stores.setdefault(plain(place(x)),dict(name=place(x),count=0,cents=0))
        store['name']=place(x); store['count']+=1; store['cents']+=x['cents']
        seen=set()
        for line in x.get('lines',[]):
            unit,factor=ARCHIVE_UNITS[line['unit']]; key=key_of(x,line)
            item=items.setdefault(key,dict(name=line['name'],count=0,cents=0,units={},stores={},last=''))
            item['name']=line['name']; item['last']=x['date']; item['cents']+=line['cents']; item['count']+=key not in seen; seen.add(key)
            amount=item['units'].setdefault(unit,[0,0]); amount[0]+=float(line['quantity'])*factor; amount[1]+=line['cents']
            item['stores'][plain(place(x))]=place(x)
    result=[]
    for key,item in items.items():
        latest=unit_price(course[key][-1][2])[0]; prices=price_course(course[key],latest)
        # A price per unit only makes sense while every purchase used the same kind of unit.
        same=next(iter(item['units'].items())) if len(item['units'])==1 else None
        result.append(dict(name=item['name'],count=item['count'],cents=item['cents'],last=item['last'],stores=[x for x in item['stores'].values() if x][:5],price_unit=latest,prices=prices,
            **(dict(unit=same[0],quantity=round(same[1][0],3),per_unit=round(same[1][1]/same[1][0]*(1000 if same[0] in ('g','ml') else 1))) if same and same[1][0] else {})))
    by=lambda key: sorted(result,key=lambda x:(-x[key],plain(x['name'])))
    chosen={id(x):x for x in by('cents')[:LIMIT]+by('count')[:LIMIT]}
    return dict(months=months,spent_cents=spent-refunds,refund_cents=refunds,count=len(bought),average_cents=round(spent/len(bought)) if bought else 0,
        receipts=sum(1 for x in bought if x.get('lines')),monthly=[dict(month=k,cents=v) for k,v in monthly.items()],
        stores=[dict(**x,average_cents=round(x['cents']/x['count'])) for x in sorted(stores.values(),key=lambda x:(-x['cents'],x['name']))][:20],
        items=list(chosen.values()),item_count=len(result),
        purchases=[dict(id=x['id'],date=x['date'],store=place(x),cents=x['cents'],adjustment=x.get('adjustment',0),
            lines=[dict(name=l['name'],quantity=l['quantity'],unit=l['unit'],cents=l['cents']) for l in x.get('lines',[])]) for x in reversed(rows[-LIMIT:])])
