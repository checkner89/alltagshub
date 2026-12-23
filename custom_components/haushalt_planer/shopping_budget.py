"""Optional monthly shopping budget from amounts people confirm themselves (AH-036).

No bank connection, no estimates from item prices. Each booking is one total someone typed in
after shopping; a negative amount records a refund. The household sees month totals against an
optional budget. Restricted roles (children, guests, displays) never receive this data.
"""
from datetime import date
from uuid import uuid4

MAX_ENTRIES=2000
ACTIONS=('shopping_budget_set','shopping_spend_add','shopping_spend_delete')

def cents(value,low,high):
    if type(value) is not int or not low<=value<=high: raise ValueError('Ungültiger Betrag.')
    return value

def change_budget(data,payload,today,actor=''):
    action=payload.get('action')
    if action=='shopping_budget_set':
        data['shopping_budget']={'monthly_cents':cents(payload.get('monthly_cents'),0,1000000000)}
        return
    entries=data.setdefault('shopping_spend',[])
    if action=='shopping_spend_add':
        amount=cents(payload.get('cents'),-1000000000,1000000000)
        if amount==0: raise ValueError('Ungültiger Betrag.')
        day=payload.get('date',today.isoformat())
        try: parsed=date.fromisoformat(day)
        except (TypeError,ValueError): raise ValueError('Ungültiges Datum.')
        if parsed>today or parsed.year<2000: raise ValueError('Ungültiges Datum.')
        note=payload.get('note','')
        if not isinstance(note,str) or len(note)>120: raise ValueError('Ungültige Notiz.')
        entries.append({'id':uuid4().hex,'date':parsed.isoformat(),'cents':amount,'note':note.strip(),'actor':str(actor or '')[:100]})
        del entries[:-MAX_ENTRIES]
        return
    if action=='shopping_spend_delete':
        rid=payload.get('id')
        if not any(e['id']==rid for e in entries): raise ValueError('Buchung nicht gefunden.')
        data['shopping_spend']=[e for e in entries if e['id']!=rid]
        return
    raise ValueError('Ungültige Aktion.')

def budget_view(data,today):
    month=today.strftime('%Y-%m')
    rows=[e for e in data.get('shopping_spend',[]) if e['date'].startswith(month)]
    spent=sum(e['cents'] for e in rows)
    budget=data.get('shopping_budget',{}).get('monthly_cents',0)
    return {'month':month,'spent_cents':spent,'budget_cents':budget,'remaining_cents':budget-spent if budget else None,
            'entries':sorted(rows,key=lambda e:(e['date'],e['id']),reverse=True)[:20],'count':len(rows)}
