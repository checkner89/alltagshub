"""Local household expenses. Amounts are integer euro cents."""
from datetime import date
from uuid import uuid4
from .planner import preferences

LIMIT=2000
MAX_CENTS=100_000_000

def expense_text(value,maximum,required=False):
    if not isinstance(value,str) or len(value)>maximum or (required and not value.strip()):
        raise ValueError('Ungültige Ausgabe.')
    return value.strip()

def clean_expense(value):
    if not isinstance(value,dict): raise ValueError('Ungültige Ausgabe.')
    day=value.get('date')
    try:
        if not isinstance(day,str): raise ValueError()
        parsed=date.fromisoformat(day)
        if parsed.isoformat()!=day or not 1900<=parsed.year<=2200: raise ValueError()
    except (ValueError,TypeError):
        raise ValueError('Ungültiges Ausgabedatum.')
    cents=value.get('cents')
    if type(cents) is not int or not 1<=cents<=MAX_CENTS:
        raise ValueError('Ungültiger Betrag.')
    return {'date':day,'cents':cents,'name':expense_text(value.get('name'),120,True),'note':expense_text(value.get('note',''),500)}

def expense_month(value):
    try:
        if not isinstance(value,str): raise ValueError()
        day=date.fromisoformat(value+'-01')
        if day.isoformat()[:7]!=value or not 1900<=day.year<=2200: raise ValueError()
    except (ValueError,TypeError):
        raise ValueError('Ungültiger Monat.')
    return value

def finance_summary(data,month):
    if not preferences(data)['finances_enabled']: raise ValueError('Finanzen sind deaktiviert.')
    month=expense_month(month)
    items=sorted((dict(x) for x in data.get('expenses',[]) if x['date'][:7]==month),key=lambda x:(x['date'],x['id']),reverse=True)
    return {'month':month,'items':items,'total_cents':sum(x['cents'] for x in items),'revision':data['revision']}

def change_expense(data,payload):
    if not preferences(data)['finances_enabled']: raise ValueError('Finanzen sind deaktiviert.')
    if type(payload.get('revision')) is not int or payload['revision']!=data['revision']:
        raise ValueError('Plan wurde geändert. Bitte neu laden.')
    action=payload.get('action')
    items=data.get('expenses',[])
    if action=='add':
        value=clean_expense(payload)
        if len(items)>=LIMIT: raise ValueError('Maximal 2000 Ausgaben möglich.')
        data.setdefault('expenses',[]).append({'id':uuid4().hex,**value})
        return
    row=next((x for x in items if x['id']==payload.get('id')),None)
    if row is None: raise ValueError('Ausgabe nicht gefunden.')
    if action=='edit':
        row.update(clean_expense(payload))
    elif action=='delete':
        if payload.get('confirmation')!='DELETE_EXPENSE': raise ValueError('Löschen muss ausdrücklich bestätigt werden.')
        items.remove(row)
    else: raise ValueError('Unbekannte Aktion.')
