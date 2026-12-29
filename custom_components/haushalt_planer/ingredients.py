"""Conservative ingredient matching. No inferred densities or package sizes."""
from decimal import Decimal, ROUND_CEILING
from datetime import timedelta
import re
from .pantry import ingredient_key
from .meals import meal_week, change_meals, cooking_servings
from .shopping import change_shopping
from .kitchen_foods import food_resolver

UNITS={'g':('g',1),'kg':('g',1000),'ml':('ml',1),'l':('ml',1000),'stück':('piece',1),'stk':('piece',1),'piece':('piece',1),'pieces':('piece',1)}
# Only explicit structured imperial units; do not guess US/UK volume or food density.
UNITS.update({'oz':('g',Decimal('28.349523125')),'lb':('g',Decimal('453.59237')),
              'us fl oz':('ml',Decimal('29.5735295625')),'uk fl oz':('ml',Decimal('28.4130625')),
              'us cup':('ml',Decimal('236.5882365')),'us tbsp':('ml',Decimal('14.78676478125')),
              'us tsp':('ml',Decimal('4.92892159375'))})
PATTERN=re.compile(r'^\s*(\d{1,7}(?:[.,]\d{1,6})?)\s+(kg|g|ml|l|stück|stk\.?|pieces?)\s+(.+?)\s*$',re.I)
YIELD=re.compile(r'^\s*(?:(?:für|for|serves)\s+)?(\d{1,3})\s*(?:portion(?:en)?|servings?|person(?:en)?|people|persons?)?\s*$',re.I)
_RANGE=re.compile(r'\d+\s*(?:[-–—]|bis|to)\s*\d+',re.I)
_ABOUT=r'(?:(?:ca\.?|circa|etwa|about|approx\.?)\s+)?'
_PEOPLE=r'(?:portion(?:en)?|person(?:en)?|servings?|people|persons?)(?![a-zäöüß])'
_NAMED=re.compile(r'(?:(?<![a-zäöüß])(?:für|for|serves|ergibt|makes)\s+'+_ABOUT+r'([0-9]{1,3})\s+'+_PEOPLE+r'|(?<![a-zäöüß])serves\s+'+_ABOUT+r'([0-9]{1,3})(?![0-9])|(?<![a-zäöüß])(?:portionen|personen|servings|serves)\s*:\s*'+_ABOUT+r'([0-9]{1,3})(?![0-9]))',re.I)
_LOOSE=re.compile(r'(?<![0-9.,/])([0-9]{1,3})\s+'+_PEOPLE,re.I)

def recipe_base(recipe):
    """How many servings a recipe is written for, 0 when it does not say so clearly. Same rules as recipe-yield.js."""
    def single(text,*patterns):
        clean=_RANGE.sub(' ',text)
        found={int(next(g for g in m.groups() if g)) for p in patterns for m in p.finditer(clean)}
        number=found.pop() if len(found)==1 else 0
        return number if 1<=number<=100 else 0
    text=str(recipe.get('yield') or '').strip()
    exact=YIELD.fullmatch(text)
    if exact: return int(exact[1]) if 1<=int(exact[1])<=100 else 0
    if text: return single(text,_NAMED,_LOOSE)
    # Without a statement of its own, only one clear mention in the recipe counts. Two different numbers stay open.
    return single('\n'.join(str(recipe.get(k) or '') for k in ('title','text','ingredients','notes')),_NAMED)

def parse_line(line):
    m=PATTERN.fullmatch(line)
    if not m or re.fullmatch(r'\d{1,3}[.,]\d{3}',m[1]): return None
    qty=Decimal(m[1].replace(',','.'))
    unit,factor=UNITS[m[2].casefold().rstrip('.')]
    name=m[3].strip()
    if not 0<qty<=1000000 or not name or len(name)>120 or re.search(r'[/;()\[\]]|\b(?:oder|or|optional)\b',name,re.I): return None
    return name,unit,qty*factor

def recipe_ingredients(recipe,resolve=lambda name,food_id='':name):
    """Yield source labels and exact known quantities, never infer package sizes."""
    rows = recipe.get('ingredient_rows') or []
    if not rows:
        for line in recipe.get('ingredients', '').splitlines():
            if line.strip():
                parsed=parse_line(line)
                yield line, (resolve(parsed[0]),parsed[1],parsed[2]) if parsed else None
        return
    for row in rows:
        if row.get('optional') or row.get('pantry_staple'):
            continue
        name = resolve(row['name'],row.get('food_id',''))
        unit = UNITS.get(row.get('unit', '').casefold().rstrip('.'))
        qty = row.get('quantity')
        if qty and unit:
            canonical, factor = unit
            yield name, (name, canonical, Decimal(qty)*factor)
        else:
            yield ' '.join(x for x in (qty, row.get('unit'), name) if x), None

# Comes from the tap, so it is never missing. Mineral water keeps its own name and stays on the list.
TAP_WATER=re.compile(r'(?:(?:etwas|kaltes?|warmes?|heißes?|lauwarmes?|kochendes?|cold|warm|hot|lukewarm|boiling|tap)\s+)?(?:leitungs|koch|nudel)?(?:wasser|water)',re.I)

def ingredient_report(data,start,day=None):
    resolve=food_resolver(data)
    recipes={r['id']:r for r in data.get('recipes',[])}
    totals={}; manual=[]; missing_recipes=[]; line_count=0
    for meal in meal_week(data,start):
        if day is not None and meal['date']!=day.isoformat(): continue
        if meal.get('leftover_source_id'): continue
        r=recipes.get(meal['recipe_id'])
        if not r:
            missing_recipes.append(meal['title']); continue
        original=recipe_base(r) or meal.get('base_servings',0)
        if type(original) is not int or not 1<=original<=100:
            manual.append({'recipe':r['title'],'line':'Portionsangabe / servings: '+r.get('yield','')}); continue
        scale=Decimal(round(cooking_servings(meal)*6))/Decimal(original*6)
        for line, parsed in recipe_ingredients(r,resolve):
            line_count+=1
            if line_count>10000: raise ValueError('Zu viele Zutaten für eine Wochenberechnung.')
            if not parsed:
                manual.append({'recipe':r['title'],'line':line[:500]}); continue
            name,unit,qty=parsed; key=(ingredient_key(name),unit)
            if TAP_WATER.fullmatch(name.strip()): continue
            if key not in totals and len(totals)>=1000: raise ValueError('Zu viele unterschiedliche Zutaten.')
            row=totals.setdefault(key,{'name':name,'unit':unit,'needed':Decimal(0),'stock':Decimal(0),'category':'other','sources':[],'recipe_sources':[]})
            row['needed']+=qty*scale
            if len(row['sources'])<100:
                row['sources'].append({'recipe':r['title'],'date':meal['date'],'meal_id':meal['id']})
                source={'recipe_id':r['id'],'title':r['title'],'meal_id':meal['id']}
                if source not in row['recipe_sources']: row['recipe_sources'].append(source)
    stock_units={}; expired=[]
    for stock in data.get('pantry',[]):
        if stock.get('owner'): continue
        unit=stock['unit']
        stock_units.setdefault(ingredient_key(resolve(stock['name'])),set()).add(UNITS.get(unit,(unit,1))[0])
        if unit not in UNITS: continue
        canonical,factor=UNITS[unit]; key=(ingredient_key(resolve(stock['name'])),canonical)
        # What is past its date before the week begins is not there to cook with. Suggestions see it the same way.
        if key in totals and stock.get('expiry') and stock['expiry']<start.isoformat():
            if stock['quantity']: expired.append({'recipe':stock['name'],'line':'Vorrat abgelaufen, nicht eingerechnet / Stock past its date, not counted'})
            continue
        if key in totals:
            row=totals[key]; row['stock']+=Decimal(str(stock['quantity']))*factor; row['category']=stock['category']
    unresolved_count=len(manual); manual+=expired[:50]
    shopping=[x for x in data.get('shopping',[]) if not x.get('for_person')]
    open_names={ingredient_key(resolve(x['name'])) for x in shopping if not x['done']}
    def number(v): return float(v.quantize(Decimal('.001'),rounding=ROUND_CEILING))
    result=[]
    name_units={}
    for name,unit in totals: name_units.setdefault(name,set()).add(unit)
    for key,row in sorted(totals.items()):
        deficit=max(Decimal(0),row['needed']-row['stock'])
        conflict=len(name_units[key[0]])>1 or bool(stock_units.get(key[0],set())-{key[1]})
        if conflict:
            unresolved_count+=1
            manual.append({'recipe':row['name'],'line':'Unterschiedliche Einheiten / incompatible units'})
        related=[x for x in shopping if ingredient_key(resolve(x['name']))==key[0]]
        owned=[x for x in related if x.get('ingredient_week')==start.isoformat() and x.get('ingredient_unit')==key[1]]
        purchased=any(x['done'] for x in owned)
        manual_rows=any(not x['done'] and x not in owned for x in related)
        if purchased: manual.append({'recipe':row['name'],'line':'Bereits gekauft: Menge und Vorrat prüfen / Purchased: check quantity and stock'})
        if manual_rows: manual.append({'recipe':row['name'],'line':'Separate manuelle oder andere Wochenpositionen bleiben erhalten / Separate manual or other-week items are preserved'})
        if len(owned)>1: manual.append({'recipe':row['name'],'line':'Mehrere Rezeptpositionen: manuell prüfen / Multiple recipe items: review manually'})
        result.append({**row,'unit_conflict':conflict,'needed':number(row['needed']),'stock':number(row['stock']),'missing':number(deficit),'on_list':key[0] in open_names,'managed_lists':list(dict.fromkeys(x.get('list_id','') for x in owned if not x['done'])),'purchased':purchased,'manual_rows':manual_rows,'managed_count':len(owned)})
    return {'items':result,'manual':manual[:1000],'manual_count':len(manual),'unresolved_count':unresolved_count,'missing_recipes':missing_recipes[:3000]}

def add_missing(data,start,list_id=''):
    """Reconcile open, explicitly recipe-managed rows. Never infer legacy provenance."""
    if not isinstance(list_id,str) or list_id and not any(x['id']==list_id for x in data.get('shopping_lists',[])): raise ValueError('Unknown shopping list')
    resolve=food_resolver(data)
    report=ingredient_report(data,start); added=0
    week=start.isoformat()
    # Stage all writes, so a failed capacity/validation check leaves the list untouched.
    rows=[dict(x) for x in data.get('shopping',[])]
    staged={**data,'shopping':rows}
    seen=set()
    for r in report['items']:
        key=(ingredient_key(r['name']),r['unit'])
        seen.add(key)
        owned=[x for x in rows if x.get('ingredient_week')==week and x.get('ingredient_unit')==key[1] and ingredient_key(resolve(x['name']))==key[0]]
        # Do not silently move to another list, merge ambiguous duplicates, or count checked items twice against pantry.
        if r['unit_conflict'] or r['purchased'] or len(owned)>1 or any(x.get('list_id','')!=list_id for x in owned): continue
        if r['missing']<=0:
            if owned: rows.remove(owned[0])
            continue
        qty=format(Decimal(str(r['missing'])).normalize(),'f')+' '+r['unit']
        if owned:
            owned[0]['quantity']=qty
            owned[0]['recipe_sources']=r['recipe_sources']
        else:
            change_shopping(staged,{'action':'shopping_add','name':r['name'],'quantity':qty,'category':r['category'],'list_id':list_id})
            rows[-1].update(ingredient_week=week,ingredient_unit=key[1],recipe_sources=r['recipe_sources'])
            added+=1
    # An unparseable ingredient or missing recipe makes removal unsafe.
    if not report['unresolved_count'] and not report['missing_recipes']:
        rows[:]=[x for x in rows if x['done'] or x.get('ingredient_week')!=week or x.get('list_id','')!=list_id or (ingredient_key(resolve(x['name'])),x.get('ingredient_unit')) in seen]
    data['shopping']=rows
    return added

def meal_change_preview(data,start,today,changes):
    """Simulate one existing meal edit/deletion; never mutate meals, pantry or shopping."""
    if not isinstance(changes,dict) or changes.get('action') not in ('meal_add','meal_edit','meal_delete'):
        raise ValueError('Invalid meal preview')
    adding=changes['action']=='meal_add'
    previous=None if adding else next((x for x in data.get('meals',[]) if x['id']==changes.get('id')),None)
    if not adding and previous is None: raise ValueError('Unknown meal')
    days=[(start+timedelta(days=n)).isoformat() for n in range(7)]
    if previous and previous['date'] not in days: raise ValueError('Meal is outside selected week')
    if changes['action']!='meal_delete' and changes.get('date') not in days:
        raise ValueError('Preview only supports the selected week')
    candidate={**data,'meals':[dict(x) for x in data.get('meals',[])]}
    change_meals(candidate,changes,today)
    before=ingredient_report(data,start)
    after=ingredient_report(candidate,start)
    resolve=food_resolver(data)
    def indexed(report):
        return {(ingredient_key(resolve(x['name'])),x['unit']):x for x in report['items']}
    a,b=indexed(before),indexed(after)
    deltas=[]
    for key in sorted(a.keys()|b.keys()):
        old,new=a.get(key,{}),b.get(key,{})
        old_qty,new_qty=old.get('missing',0),new.get('missing',0)
        if old_qty==new_qty: continue
        deltas.append({'name':(new or old)['name'],'unit':key[1],'before':old_qty,'after':new_qty,
                       'review':bool(old.get('unit_conflict') or new.get('unit_conflict') or old.get('purchased') or new.get('purchased') or old.get('manual_rows') or new.get('manual_rows'))})
    updated=candidate['meals'][-1] if adding else next((x for x in candidate['meals'] if x['id']==previous['id']),None)
    def summary(row):
        return {k:row.get(k) for k in ('date','slot','servings','title','cook_id')} if row else None
    return {'before':summary(previous),'after':summary(updated),'ingredients':deltas[:100],
            'ingredient_count':len(deltas),'manual':after['manual_count']+len(after['missing_recipes']),
            'manual_items':after['manual'][:100], 'missing_recipes':after['missing_recipes'][:100],
            'revision':data['revision']}

def shopping_sync_preview(data,start,list_id=''):
    """Reconcile a copy and return the exact shopping changes without saving."""
    before={x['id']:x for x in data.get('shopping',[])}
    candidate={**data,'shopping':[dict(x) for x in before.values()]}
    add_missing(candidate,start,list_id)
    after={x['id']:x for x in candidate['shopping']}
    removed=[{'name':x['name'],'quantity':x['quantity']} for k,x in before.items() if k not in after]
    added=[{'name':x['name'],'quantity':x['quantity']} for k,x in after.items() if k not in before]
    updated=[{'name':x['name'],'before':before[k]['quantity'],'after':x['quantity']} for k,x in after.items() if k in before and x['quantity']!=before[k]['quantity']]
    return {'removed':removed[:100], 'added':added[:100], 'updated':updated[:100],
            'removed_count':len(removed), 'added_count':len(added), 'updated_count':len(updated),
            'revision':data['revision'], 'week':start.isoformat(), 'list_id':list_id}
