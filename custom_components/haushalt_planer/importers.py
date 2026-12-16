"""Move data in from other household tools.

Pure mapping helpers without HA imports:
- Mealie recipes (REST API) become Alltagshub recipes.
- Items of any Home Assistant to-do list (Bring!, Mealie, Grocy, Google Tasks,
  Microsoft To Do, local lists) become shopping items.
- Pasted lines (for example a list copied out of Cozi) become shopping items.
"""
import re
from urllib.parse import urlsplit

from .recipes import FIELDS, clean_recipe

MAX_MEALIE=500
MAX_ITEMS=200


def clean_base_url(value):
    if not isinstance(value,str): raise ValueError('Ungültige Adresse.')
    value=value.strip().rstrip('/')
    parts=urlsplit(value)
    if parts.scheme not in ('http','https') or not parts.hostname or parts.username or parts.password or parts.query or parts.fragment or len(value)>300:
        raise ValueError('Bitte die Mealie-Adresse mit http:// oder https:// angeben.')
    return value


def clean_token(value):
    if not isinstance(value,str) or not 8<=len(value.strip())<=2000 or re.search(r'\s',value.strip()): raise ValueError('Ungültiger API-Token.')
    return value.strip()


def _text(value,limit):
    return str(value or '').strip()[:limit]


def _names(rows):
    out=[]
    for row in rows or []:
        name=row.get('name') if isinstance(row,dict) else row
        if isinstance(name,str) and name.strip(): out.append(name.strip()[:100])
    return out


def _ingredient(row):
    if isinstance(row,str): return row.strip()
    if not isinstance(row,dict): return ''
    for key in ('display','originalText','note'):
        if isinstance(row.get(key),str) and row[key].strip(): return row[key].strip()
    food=(row.get('food') or {}).get('name','') if isinstance(row.get('food'),dict) else ''
    unit=(row.get('unit') or {}).get('name','') if isinstance(row.get('unit'),dict) else ''
    qty=row.get('quantity')
    qty='' if qty in (None,0,'0') else (str(int(qty)) if isinstance(qty,float) and qty.is_integer() else str(qty))
    return ' '.join(x for x in (qty,unit,food) if x)


def mealie_recipe(raw):
    """One Mealie recipe detail -> clean Alltagshub recipe (without photos) plus its source id."""
    if not isinstance(raw,dict): raise ValueError('Ungültiges Mealie-Rezept.')
    source=raw.get('id') or raw.get('slug')
    if not isinstance(source,str) or not source.strip(): raise ValueError('Mealie-Rezept ohne ID.')
    steps=[]
    for step in raw.get('recipeInstructions') or []:
        if isinstance(step,dict):
            title=_text(step.get('title'),200); text=_text(step.get('text'),4000)
            steps.append(f'{title}\n{text}' if title and text else title or text)
        elif isinstance(step,str): steps.append(step.strip())
    notes=[]
    for note in raw.get('notes') or []:
        if isinstance(note,dict):
            title=_text(note.get('title'),200); text=_text(note.get('text'),2000)
            notes.append(f'{title}: {text}' if title and text else title or text)
    cook=raw.get('performTime') or raw.get('cookTime')
    value={
        'title':_text(raw.get('name'),FIELDS['title']),
        'text':_text(raw.get('description'),FIELDS['text']),
        'yield':_text(raw.get('recipeYield') or (str(raw['recipeServings']) if raw.get('recipeServings') else ''),FIELDS['yield']),
        'prepTime':_text(raw.get('prepTime'),FIELDS['prepTime']),
        'cookTime':_text(cook,FIELDS['cookTime']),
        'totalTime':_text(raw.get('totalTime'),FIELDS['totalTime']),
        'ingredients':'\n'.join(x for x in map(_ingredient,raw.get('recipeIngredient') or []) if x)[:FIELDS['ingredients']],
        'instructions':'\n\n'.join(x for x in steps if x)[:FIELDS['instructions']],
        'notes':'\n'.join(x for x in notes if x)[:FIELDS['notes']],
        'nutrition':'',
        'link':_text(raw.get('orgURL'),FIELDS['link']),
        'categories':_names(raw.get('recipeCategory'))[:30],
        'tags':_names(raw.get('tags'))[:30],
        'tools':_names(raw.get('tools'))[:30],
        **({'rating':raw['rating']} if type(raw.get('rating')) is int and 0<=raw['rating']<=5 else {}),
        'favorite':False,'wantToCook':False,'images':[],
    }
    return 'mealie:'+source.strip()[:200],clean_recipe(value)


def add_recipes(data,incoming,new_id):
    """Append mapped recipes; ones imported before (same source id) are skipped."""
    items=data.setdefault('recipes',[])
    known={x.get('mela_id') for x in items}
    report={'added':0,'duplicates':0}
    for source,recipe in incoming:
        if source in known: report['duplicates']+=1; continue
        if len(items)>=2000: raise ValueError('Maximal 2000 Rezepte möglich.')
        items.append({'id':new_id(),'mela_id':source,**recipe}); known.add(source); report['added']+=1
    return report


QUANTITY=re.compile(r'^(\d+(?:[.,]\d+)?\s*(?:x|×|stk\.?|stück|pcs|g|kg|ml|l|liter|pck\.?|packung|pack|dose|dosen|bund|flaschen?|bottles?|cans?|el|tl|tbsp|tsp|cups?)?)\s+(.+)$',re.I)


def parse_line(line):
    """'2 l Milch' -> ('Milch','2 l'); 'Milch (2 l)' -> ('Milch','2 l'); '- [ ] Brot' -> ('Brot','')."""
    text=re.sub(r'^\s*(?:[-*•·]|\d+[.)])?\s*(?:\[[ xX]?\]\s*)?','',str(line or '')).strip()
    if not text: return None
    if text.endswith(')') and ' (' in text:
        name,_,rest=text.rpartition(' (')
        if name.strip() and rest[:-1].strip(): return name.strip()[:120],rest[:-1].strip()[:60]
    match=QUANTITY.match(text)
    if match: return match.group(2).strip()[:120],match.group(1).strip()[:60]
    return text[:120],''


def shopping_rows(lines,list_id=''):
    """Lines of text or to-do summaries -> unique shopping items (max 200)."""
    out=[]; seen=set()
    for line in lines:
        parsed=parse_line(line)
        if not parsed: continue
        key=(parsed[0].casefold(),parsed[1].casefold())
        if key in seen: continue
        seen.add(key)
        row={'name':parsed[0],'quantity':parsed[1]}
        if list_id: row['list_id']=list_id
        out.append(row)
        if len(out)>=MAX_ITEMS: break
    if not out: raise ValueError('Keine Einträge zum Übernehmen gefunden.')
    return out
