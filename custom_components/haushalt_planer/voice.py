"""Assist voice questions: sentences and plain-text answers.

The sentences are registered as conversation triggers so the built-in Assist
agent answers them without extra automations. Answers are pure functions of the
stored household data so they stay testable without Home Assistant.
"""
from .ha_bridge import SLOT_NAMES, SLOT_ORDER, norm, week_rows

SENTENCES={
 'meals':[
  'was (gibt es|essen wir|gibts) heute [zu essen|zum essen]',
  'was steht heute auf dem essensplan',
  'was gibt es heute (mittag|abend|zum mittagessen|zum abendessen|zum frühstück)',
  'what is for (dinner|lunch|breakfast) [today]',
  'whats for (dinner|lunch|breakfast) [today]',
  "what's for (dinner|lunch|breakfast) [today]",
  'what are we (eating|having) today',
  'what is on the meal plan [today]',
 ],
 'tasks':[
  'was (steht|ist) heute (an|zu tun|im haushalt an)',
  'welche aufgaben (sind|stehen) heute [noch] [an|offen]',
  'was ist heute [noch] im haushalt zu tun',
  'what (chores|tasks) are (due|left|open) today',
  'what (chores|tasks) do we have today',
 ],
 'person':[
  'was muss {name} heute [noch] (machen|erledigen|tun)',
  'welche aufgaben hat {name} heute',
  'what does {name} have to do today',
  'what are {name} chores today',
 ],
 'shopping':[
  'was steht auf der einkaufsliste',
  'was (muss ich|müssen wir) einkaufen',
  'whats on the shopping list',
  "what's on the shopping list",
  'what is on the shopping list',
  'what do (i|we) need to buy',
 ],
 'complete':[
  '{task} ist erledigt',
  'ich habe {task} erledigt',
  'hake {task} ab',
  '{task} is done',
  'i (did|finished) [the] {task}',
  'mark {task} [as] done',
 ],
}


def _join(items,german):
    items=[x for x in items if x]
    if len(items)<=1: return ''.join(items)
    return ', '.join(items[:-1])+(' und ' if german else ' and ')+items[-1]


def meals_answer(data,today,german=True):
    iso=today.isoformat()
    meals=[m for m in data.get('meals',[]) if isinstance(m,dict) and m.get('date')==iso and (m.get('title') or m.get('recipe_title'))]
    meals.sort(key=lambda m:SLOT_ORDER.index(m.get('slot')) if m.get('slot') in SLOT_ORDER else 9)
    if not meals: return 'Für heute ist noch kein Essen geplant.' if german else 'Nothing is planned to eat today yet.'
    parts=[]
    for m in meals:
        slot=SLOT_NAMES.get(m.get('slot'),('',''))[0 if german else 1]
        title=m.get('title') or m.get('recipe_title')
        parts.append(f'{slot}: {title}' if slot and len(meals)>1 else title)
    return ('Heute gibt es ' if german else 'Today: ')+_join(parts,german)+'.'


def _open_today(data,today):
    iso=today.isoformat()
    return [r for r in week_rows(data,today) if r.get('date')==iso and not r.get('done')]


def tasks_answer(data,today,german=True):
    rows=_open_today(data,today)
    if not rows: return 'Heute ist im Haushalt nichts mehr offen.' if german else 'Nothing is left to do today.'
    parts=[r.get('name','')+(f" ({r['person_name']})" if r.get('person_name') else '') for r in rows[:8]]
    more=len(rows)-len(parts)
    text=('Heute offen: ' if german else 'Still to do today: ')+_join(parts,german)
    if more>0: text+=(f' und {more} weitere' if german else f' and {more} more')
    return text+'.'


def person_answer(data,today,name,german=True):
    wanted=norm(name)
    person=next((p for p in data.get('people',[]) if norm(p.get('name'))==wanted),None)
    if not person: return (f'Ich kenne niemanden namens {name}.' if german else f'I do not know anyone called {name}.')
    rows=[r for r in _open_today(data,today) if r.get('person')==person.get('id')]
    if not rows: return (f'{person["name"]} hat heute nichts mehr offen.' if german else f'{person["name"]} has nothing left today.')
    return (f'{person["name"]} hat heute noch: ' if german else f'{person["name"]} still has: ')+_join([r.get('name','') for r in rows[:8]],german)+'.'


def shopping_answer(data,german=True):
    items=[x for x in data.get('shopping',[]) if isinstance(x,dict) and not x.get('done') and x.get('name')]
    if not items: return 'Die Einkaufsliste ist leer.' if german else 'The shopping list is empty.'
    names=[x['name']+(f" ({x['quantity']})" if x.get('quantity') else '') for x in items[:10]]
    n=len(items)
    if german: text=(f'Auf der Einkaufsliste steht 1 Sache: ' if n==1 else f'Auf der Einkaufsliste stehen {n} Sachen: ')
    else: text=('There is 1 item on the shopping list: ' if n==1 else f'There are {n} items on the shopping list: ')
    text+=_join(names,german)
    if len(items)>10: text+=(' und mehr' if german else ' and more')
    return text+'.'


def find_task(data,today,spoken):
    """Fuzzy enough for speech: exact name first, then a name containing the spoken words."""
    wanted=norm(spoken)
    for prefix in ('das ','die ','der ','den ','the '):
        if wanted.startswith(prefix): wanted=wanted[len(prefix):]
    if not wanted: return None
    rows=[r for r in week_rows(data,today) if not r.get('done')]
    iso=today.isoformat()
    rank=lambda r:(0 if r.get('date')==iso else 1 if r.get('date','')<iso else 2,r.get('date',''))
    exact=[r for r in rows if norm(r.get('name'))==wanted]
    if exact: return min(exact,key=rank)
    partial=[r for r in rows if wanted in norm(r.get('name')) or norm(r.get('name')) in wanted]
    return min(partial,key=rank) if partial else None


def completed_answer(row,spoken,german=True):
    if row is None: return (f'Ich habe keine offene Aufgabe „{spoken}“ gefunden.' if german else f'I could not find an open task called "{spoken}".')
    who=row.get('person_name') or ''
    if german: return f'Erledigt: {row.get("name","")}'+(f' von {who}' if who else '')+'.'
    return f'Done: {row.get("name","")}'+(f' for {who}' if who else '')+'.'
