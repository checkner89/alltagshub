"""Explicit, bounded adapters for recipe export formats."""
import gzip
import hashlib
import io
import json
from .recipes import MAX_ENTRY, FIELDS

def decode_document(raw,budget=None):
    limit=MAX_ENTRY if budget is None else min(MAX_ENTRY,budget[0])
    if raw.startswith(b'\x1f\x8b'):
        with gzip.GzipFile(fileobj=io.BytesIO(raw)) as stream:
            raw=stream.read(limit+1)
    if len(raw)>limit: raise ValueError('Recipe export exceeds limit')
    if budget is not None: budget[0]-=len(raw)
    value=json.loads(raw.decode('utf-8-sig'))
    return value


def decode_recipe(raw,budget=None):
    return map_recipe(decode_document(raw,budget))


def map_recipe(value):
    if not isinstance(value,dict): raise ValueError('Invalid recipe export')
    if 'title' in value and 'id' in value: return value
    def txt(v,field):
        if not isinstance(v,str): v='' if v is None else str(v)
        return v[:FIELDS[field]]
    def labels(v):
        if not isinstance(v,list): return []
        return list(dict.fromkeys(str(x.get('name','') if isinstance(x,dict) else x).strip()[:100] for x in v if isinstance(x,(str,dict))))[:30]
    def name(v):
        return v.get('name','') if isinstance(v,dict) else str(v or '')
    if 'name' in value and 'directions' in value:
        kind='paprika'
        out={'title':txt(value['name'],'title'),'ingredients':txt(value.get('ingredients'),'ingredients'),'instructions':txt(value.get('directions'),'instructions'),'yield':txt(value.get('servings'),'yield'),'prepTime':txt(value.get('prep_time'),'prepTime'),'cookTime':txt(value.get('cook_time'),'cookTime'),'totalTime':txt(value.get('total_time'),'totalTime'),'notes':txt(value.get('notes'),'notes'),'nutrition':txt(value.get('nutritional_info'),'nutrition'),'link':txt(value.get('source_url'),'link'),'categories':labels(value.get('categories')),'images':[]}
        if isinstance(value.get('photo_data'),str) and value['photo_data']: out['images']=[value['photo_data']]
    elif 'name' in value and isinstance(value.get('steps'),list):
        kind='tandoor'
        ingredients=[]; instructions=[]
        for step in value['steps'][:200]:
            if not isinstance(step,dict): continue
            instructions.append(str(step.get('instruction') or step.get('text') or ''))
            for row in (step.get('ingredients') or step.get('ingredient_set') or [])[:300]:
                if not isinstance(row,dict): continue
                ingredients.append(' '.join(str(x) for x in (row.get('amount'),name(row.get('unit')),name(row.get('food')),row.get('note')) if x not in (None,'')))
        out={'title':txt(value['name'],'title'),'text':txt(value.get('description'),'text'),'yield':txt(value.get('servings'),'yield'),'ingredients':txt('\n'.join(ingredients),'ingredients'),'instructions':txt('\n'.join(instructions),'instructions'),'prepTime':txt(value.get('waiting_time'),'prepTime'),'cookTime':txt(value.get('working_time'),'cookTime'),'categories':labels(value.get('keywords')),'images':[]}
    else: raise ValueError('Unsupported recipe export')
    source=value.get('uid') or value.get('id')
    if not isinstance(source,(str,int)) or not str(source).strip(): source=hashlib.sha256(json.dumps(value,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
    out['id']=kind+':'+str(source)[:1900]
    return out


def document_recipes(value):
    """Accept individual recipes, arrays and explicit recipe collection envelopes."""
    if isinstance(value,dict) and isinstance(value.get('recipes'),list): value=value['recipes']
    if isinstance(value,list):
        if not value or len(value)>2000: raise ValueError('Invalid recipe collection')
        return value
    return [value]
