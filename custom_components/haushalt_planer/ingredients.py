"""Conservative ingredient matching. No inferred densities or package sizes."""
from decimal import Decimal, ROUND_CEILING
import re
from .pantry import ingredient_key
from .meals import meal_week
from .shopping import change_shopping

UNITS={'g':('g',1),'kg':('g',1000),'ml':('ml',1),'l':('ml',1000),'stück':('piece',1),'stk':('piece',1),'piece':('piece',1),'pieces':('piece',1)}
PATTERN=re.compile(r'^\s*(\d{1,7}(?:[.,]\d{1,6})?)\s+(kg|g|ml|l|stück|stk\.?|pieces?)\s+(.+?)\s*$',re.I)
YIELD=re.compile(r'^\s*(?:(?:für|for|serves)\s+)?(\d{1,3})\s*(?:portion(?:en)?|servings?|person(?:en)?|people|persons?)?\s*$',re.I)

def parse_line(line):
    m=PATTERN.fullmatch(line)
    if not m: return None
    qty=Decimal(m[1].replace(',','.'))
    unit,factor=UNITS[m[2].casefold().rstrip('.')]
    name=m[3].strip()
    if not 0<qty<=1000000 or not name or len(name)>120 or re.search(r'[/;()\[\]]|\b(?:oder|or|optional)\b',name,re.I): return None
    return name,unit,qty*factor

def ingredient_report(data,start,day=None):
    recipes={r['id']:r for r in data.get('recipes',[])}
    totals={}; manual=[]; missing_recipes=[]; line_count=0
    for meal in meal_week(data,start):
        if day is not None and meal['date']!=day.isoformat(): continue
        r=recipes.get(meal['recipe_id'])
        if not r:
            missing_recipes.append(meal['title']); continue
        base=YIELD.fullmatch(r.get('yield',''))
        original=int(base[1]) if base and 1<=int(base[1])<=100 else meal.get('base_servings',0)
        if type(original) is not int or not 1<=original<=100:
            manual.append({'recipe':r['title'],'line':'Portionsangabe / servings: '+r.get('yield','')}); continue
        scale=Decimal(round(meal['servings']*6))/Decimal(original*6)
        for line in r.get('ingredients','').splitlines():
            if not line.strip(): continue
            line_count+=1
            if line_count>10000: raise ValueError('Zu viele Zutaten für eine Wochenberechnung.')
            parsed=parse_line(line)
            if not parsed:
                manual.append({'recipe':r['title'],'line':line[:500]}); continue
            name,unit,qty=parsed; key=(ingredient_key(name),unit)
            if key not in totals and len(totals)>=1000: raise ValueError('Zu viele unterschiedliche Zutaten.')
            row=totals.setdefault(key,{'name':name,'unit':unit,'needed':Decimal(0),'stock':Decimal(0),'category':'other'})
            row['needed']+=qty*scale
    stock_units={}
    for stock in data.get('pantry',[]):
        unit=stock['unit']
        stock_units.setdefault(ingredient_key(stock['name']),set()).add(UNITS.get(unit,(unit,1))[0])
        if unit not in UNITS: continue
        canonical,factor=UNITS[unit]; key=(ingredient_key(stock['name']),canonical)
        if key in totals:
            row=totals[key]; row['stock']+=Decimal(str(stock['quantity']))*factor; row['category']=stock['category']
    open_names={ingredient_key(x['name']) for x in data.get('shopping',[]) if not x['done']}
    def number(v): return float(v.quantize(Decimal('.001'),rounding=ROUND_CEILING))
    result=[]
    name_units={}
    for name,unit in totals: name_units.setdefault(name,set()).add(unit)
    for key,row in sorted(totals.items()):
        deficit=max(Decimal(0),row['needed']-row['stock'])
        conflict=len(name_units[key[0]])>1 or bool(stock_units.get(key[0],set())-{key[1]})
        if conflict: manual.append({'recipe':row['name'],'line':'Unterschiedliche Einheiten / incompatible units'})
        result.append({**row,'unit_conflict':conflict,'needed':number(row['needed']),'stock':number(row['stock']),'missing':number(deficit),'on_list':key[0] in open_names})
    return {'items':result,'manual':manual[:1000],'manual_count':len(manual),'missing_recipes':missing_recipes[:3000]}

def add_missing(data,start,list_id=''):
    if not isinstance(list_id,str) or list_id and not any(x['id']==list_id for x in data.get('shopping_lists',[])): raise ValueError('Unknown shopping list')
    report=ingredient_report(data,start); added=0
    open_names={ingredient_key(x['name']) for x in data.get('shopping',[]) if not x['done']}
    for r in report['items']:
        key=ingredient_key(r['name'])
        if r['missing']<=0 or key in open_names or r['unit_conflict']: continue
        qty=format(Decimal(str(r['missing'])).normalize(),'f')+' '+r['unit']
        change_shopping(data,{'action':'shopping_add','name':r['name'],'quantity':qty,'category':r['category'],'list_id':list_id})
        added+=1; open_names.add(key)
    return added
