"""Move data in from other household tools.

Pure mapping helpers without HA imports:
- Mealie recipes (REST API) become Alltagshub recipes.
- Items of any Home Assistant to-do list (Bring!, Mealie, Grocy, Google Tasks,
  Microsoft To Do, local lists) become shopping items.
- Pasted lines (for example a list copied out of Cozi) become shopping items.
"""
import re
from datetime import date
from urllib.parse import urlsplit

from .recipes import FIELDS, clean_recipe

MAX_MEALIE=500
MAX_ITEMS=200
MAX_MEALIE_IMAGE=8*1024*1024
MAX_MEALIE_PHOTOS=64*1024*1024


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


def mealie_image_path(raw):
    """Fixed same-instance endpoint; reject path traversal and arbitrary image URLs."""
    rid=raw.get('id') if isinstance(raw,dict) else None
    if not isinstance(rid,str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,100}',rid):
        return ''
    return '/api/media/recipes/'+rid+'/images/original.webp'


def mealie_recipe(raw):
    """One Mealie recipe detail -> clean Alltagshub recipe plus its source id."""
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
    nutrition=raw.get('nutrition')
    nutrition_text='\n'.join(f'{key}: {val}' for key,val in nutrition.items() if isinstance(key,str) and isinstance(val,(str,int,float)) and not isinstance(val,bool) and str(val).strip()) if isinstance(nutrition,dict) else ''
    metadata={}
    rating=raw.get('rating')
    if type(rating) in (int,float) and 0<=rating<=5:
        metadata['rating']=int(rating+0.5)
    last=raw.get('lastMade')
    if isinstance(last,str) and re.match(r'^\d{4}-\d{2}-\d{2}(?:$|T)',last):
        try: metadata['cooked_dates']=[date.fromisoformat(last[:10]).isoformat()]
        except ValueError: pass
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
        'nutrition':nutrition_text[:FIELDS['nutrition']],
        'link':_text(raw.get('orgURL'),FIELDS['link']),
        'categories':_names(raw.get('recipeCategory'))[:30],
        'tags':_names(raw.get('tags'))[:30],
        'tools':_names(raw.get('tools'))[:30],
        **metadata,
        'favorite':False,'wantToCook':False,'images':[],
    }
    return 'mealie:'+source.strip()[:200],clean_recipe(value)


def add_recipes(data,incoming,new_id,media=None,photos=None):
    """Append mapped recipes and optionally restore missing covers; never overwrite local edits."""
    items=data.setdefault('recipes',[])
    known={x.get('mela_id'):x for x in items}
    report={'added':0,'duplicates':0}
    if photos is not None:
        report.update(images_added=0,images_restored=0,images_skipped=0)
    # Check capacity before touching the media store.
    if len(items)+len({source for source,_ in incoming if source not in known})>2000:
        raise ValueError('Maximal 2000 Rezepte möglich.')
    for source,recipe in incoming:
        existing=known.get(source)
        if existing is not None:
            report['duplicates']+=1
            item=existing
        else:
            item={'id':new_id(),'mela_id':source,**recipe,'images':list(recipe.get('images',[]))}
            items.append(item); known[source]=item; report['added']+=1
        if photos is not None and not item.get('images') and source in photos:
            try:
                ref=media.save(photos[source])
                item['images']=[ref]
                report['images_restored' if existing is not None else 'images_added']+=1
            except (ValueError,OSError):
                report['images_skipped']+=1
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
