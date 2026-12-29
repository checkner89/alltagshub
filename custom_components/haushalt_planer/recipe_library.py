"""Paged recipe reads and media-backed Mela import."""
import json, zipfile, unicodedata, re, io, base64, posixpath
from uuid import uuid4
from collections import Counter
from datetime import date
from .ingredients import recipe_base
from .recipes import clean_recipe,MAX_ENTRY,MAX_EXPANDED,MAX_LIBRARY
from .recipe_media import REF
from .recipe_import_formats import decode_document,document_recipes,map_recipe
from .recipe_source import normalize_image
from .kitchen_recipe import preserve_or_clear_rows, _labels, season_day, season_rank
PAGE=24

def key(s): return ''.join(c for c in unicodedata.normalize('NFKD',s.casefold()) if not unicodedata.combining(c))

def _thumbnail(recipe,media,cache):
    """Request-local thumbnail reuse, with a safe empty preview for missing media."""
    images=recipe.get('images') or []
    if not images or not isinstance(images[0],str) or not REF.fullmatch(images[0]): return ''
    ref=images[0]
    if ref not in cache:
        try: cache[ref]=media.read(ref,True) if media is not None else ''
        except (ValueError,OSError): cache[ref]=''
    return cache[ref]

def recipe_minutes(recipe):
    """Only parse an explicit duration, never guess from an unknown string."""
    def minutes(value):
        s = str(value or '').strip().casefold()
        iso = re.fullmatch(r'pt(?:(\d{1,3})h)?(?:(\d{1,4})m)?', s)
        if iso and any(iso.groups()):
            return int(iso[1] or 0)*60 + int(iso[2] or 0)
        simple = re.fullmatch(r'(?:(\d{1,3})\s*(?:h|std\.?|stunden?|hours?)(?:\s*(\d{1,2})\s*(?:m|min\.?|minuten?|minutes?))?|(\d{1,4})\s*(?:m|min\.?|minuten?|minutes?))', s)
        if simple:
            return int(simple[1] or 0)*60 + int(simple[2] or simple[3] or 0)
        return None
    total=minutes(recipe.get('totalTime'))
    if total is not None: return total
    prep,cook=minutes(recipe.get('prepTime')),minutes(recipe.get('cookTime'))
    return prep+cook if prep is not None and cook is not None else None

def clean_ratings(value):
    """Stars by person. Nobody is counted twice, and nothing outside 1 to 5 gets in."""
    if not isinstance(value,dict) or len(value)>30: raise ValueError('Invalid ratings')
    for k,v in value.items():
        if not isinstance(k,str) or not 1<=len(k)<=100 or type(v) is not int or not 1<=v<=5: raise ValueError('Invalid ratings')
    return dict(value)

def recipe_stars(recipe):
    """What the household thinks: the average of everybody, or the one shared rating while nobody has voted."""
    votes=recipe.get('ratings') or {}
    return round(sum(votes.values())/len(votes),1) if votes else recipe.get('rating',0)

def rate_recipe(data,payload,own,busy):
    """Everybody rates for themselves. For somebody without an own account, such as a small child, another person may tap."""
    recipe=recipe_detail(data.get('recipes',[]),payload.get('id')); person=payload.get('person') or own; stars=payload.get('stars')
    people={x['id'] for x in data['people']}
    if person not in people or person!=own and person in busy: raise ValueError('Rating belongs to somebody else')
    if type(stars) is not int or not 0<=stars<=5: raise ValueError('Invalid rating')
    votes={k:v for k,v in recipe.get('ratings',{}).items() if k in people and k!=person}
    if stars: votes[person]=stars
    if votes: recipe['ratings']=votes
    else: recipe.pop('ratings',None)

def forget_ratings(data):
    """Ratings go together with the person."""
    people={x['id'] for x in data['people']}
    for r in data.get('recipes',[]):
        if r.get('ratings') and not r['ratings'].keys()<=people:
            votes={k:v for k,v in r['ratings'].items() if k in people}
            if votes: r['ratings']=votes
            else: r.pop('ratings')

def duplicate_recipe_ids(items):
    """Flag plausible duplicate titles or identical content; never delete or merge automatically."""
    titles={}
    signatures={}
    for r in items:
        title=key(' '.join(r['title'].split()))
        titles.setdefault(title,[]).append(r['id'])
        ingredients=key(' '.join(r.get('ingredients','').split()))
        steps=key(' '.join(r.get('instructions','').split()))
        if ingredients and steps:
            signatures.setdefault((ingredients,steps),[]).append(r['id'])
    return {rid for group in [*titles.values(),*signatures.values()] if len(group)>1 for rid in group}

def clean_cookbook(payload):
    name=payload.get('name')
    if not isinstance(name,str) or not name.strip() or len(name)>80:
        raise ValueError('Invalid cookbook name')
    filters=kitchen_filters(payload.get('filters'))
    query=payload.get('query','')
    category=payload.get('category','')
    favorites=payload.get('favorites',False)
    if not isinstance(query,str) or len(query)>200 or not isinstance(category,str) or len(category)>100 or type(favorites) is not bool:
        raise ValueError('Invalid cookbook query')
    return {'name':name.strip(),'filters':dict(filters),'query':query,'category':category,'favorites':favorites}

def change_recipe_collections(data,payload):
    action=payload['action']
    if action=='recipe_bulk_edit':
        ids=payload.get('ids')
        if not isinstance(ids,list) or not 1<=len(ids)<=100 or any(not isinstance(x,str) or not x or len(x)>100 for x in ids) or len(set(ids))!=len(ids):
            raise ValueError('Invalid recipe selection')
        items=data.get('recipes',[])
        selected=[r for r in items if r['id'] in ids]
        if len(selected)!=len(ids):
            raise ValueError('Recipe selection changed')
        patch=payload.get('patch')
        if not isinstance(patch,dict) or not patch or set(patch)-{'tags','categories','cookbooks','favorite','wantToCook','rating'}:
            raise ValueError('Invalid bulk recipe fields')
        changes=[]
        for r in selected:
            out=dict(r)
            for k,v in patch.items():
                if k in ('tags','categories','cookbooks'):
                    out[k]=_labels([*r.get(k,[]),*_labels(v)])
                elif k=='rating':
                    if type(v) is not int or not 0<=v<=5: raise ValueError('Invalid rating')
                    out[k]=v
                else:
                    if type(v) is not bool: raise ValueError('Invalid recipe flag')
                    out[k]=v
            changes.append(out)
        mapping={x['id']:x for x in changes}
        data['recipes']=[mapping.get(x['id'],x) for x in items]
        return
    books=data.setdefault('recipe_cookbooks',[])
    if action=='recipe_cookbook_add':
        value=clean_cookbook(payload)
        if len(books)>=50 or any(key(x['name'])==key(value['name']) for x in books):
            raise ValueError('Cookbook limit or duplicate name')
        books.append({'id':uuid4().hex,**value})
    elif action=='recipe_cookbook_delete':
        book=next((x for x in books if x['id']==payload.get('id')),None)
        if book is None: raise ValueError('Cookbook not found')
        books.remove(book)
    else:
        raise ValueError('Invalid collection action')

def kitchen_filters(value):
    if value is None: return {}
    if not isinstance(value,dict) or set(value)-{'tag','cookbook','min_rating','max_minutes','sort','want_to_cook','duplicates'}:
        raise ValueError('Invalid recipe filters')
    for k in ('tag','cookbook'):
        if k in value and (not isinstance(value[k],str) or len(value[k])>100):
            raise ValueError('Invalid recipe label filter')
    for k,maximum in (('min_rating',5),('max_minutes',1440)):
        if k in value and (type(value[k]) is not int or not 0<=value[k]<=maximum):
            raise ValueError('Invalid recipe number filter')
    if value.get('sort','title') not in ('title','rating','time','recent'):
        raise ValueError('Invalid recipe sort')
    if any(k in value and type(value[k]) is not bool for k in ('want_to_cook','duplicates')):
        raise ValueError('Invalid recipe status filter')
    return value

def cooking_statistics(items):
    """Aggregate only recorded cooking dates, independent of filters or pagination."""
    cooked=[(r['title'],len(set(r.get('cooked_dates',[])))) for r in items if r.get('cooked_dates')]
    cooked.sort(key=lambda x:(-x[1],x[0].casefold(),x[0]))
    return {'recipes':len(items),'cooked_recipes':len(cooked),'recipe_days':sum(n for _,n in cooked),
            'top':[{'title':title,'days':n} for title,n in cooked[:5]]}

def recipe_page(items,media,query='',favorites=False,page=0,thumbnails=True,category='',filters=None,day=None):
    day=season_day(day)
    if not isinstance(query,str) or len(query)>200 or type(favorites) is not bool or type(page) is not int or page<0 or type(thumbnails) is not bool or not isinstance(category,str) or len(category)>100: raise ValueError('Ungültige Rezeptsuchanfrage.')
    f=kitchen_filters(filters)
    q=key(query.strip()); cat=key(category.strip())
    counts=Counter(c for r in items for c in r['categories'])
    categories=sorted(counts,key=lambda c:(-counts[c],key(c),c))[:100]
    selected=next((c for c in counts if c==category),None)
    if cat and selected is None: selected=next((c for c in sorted(counts) if key(c)==cat),None)
    if selected and selected not in categories: categories[-1:]=[selected]
    matches=[r for r in items if (not favorites or r['favorite']) and (not cat or any(key(c)==cat for c in r['categories'])) and (not q or q in key(r['title']) or q in key(' '.join([r['title'],r['ingredients'],*r['categories'],*r.get('tags',[]),*r.get('cookbooks',[]),*r.get('tools',[])])) )]
    for field in ('tag','cookbook'):
        if f.get(field):
            matches=[r for r in matches if any(key(x)==key(f[field]) for x in r.get(field+'s',[]))]
    if f.get('duplicates'):
        duplicate_ids=duplicate_recipe_ids(items)
        matches=[r for r in matches if r['id'] in duplicate_ids]
    if f.get('min_rating'): matches=[r for r in matches if recipe_stars(r)>=f['min_rating']]
    if f.get('max_minutes'): matches=[r for r in matches if (m:=recipe_minutes(r)) is not None and m<=f['max_minutes']]
    if f.get('want_to_cook'): matches=[r for r in matches if r.get('wantToCook',False)]
    matches.sort(key=lambda r:r['title'].casefold())
    if f.get('sort')=='rating': matches.sort(key=recipe_stars,reverse=True)
    if f.get('sort')=='time': matches.sort(key=lambda r:recipe_minutes(r) if recipe_minutes(r) is not None else float('inf'))
    if f.get('sort')=='recent': matches.sort(key=lambda r:max(r.get('cooked_dates') or ['']),reverse=True)
    # Picking a dish for a day: in season first, out of season last, otherwise the chosen order. Nothing is hidden.
    if day: matches.sort(key=lambda r:season_rank(r,day))
    page=min(page,max(0,(len(matches)-1)//PAGE))
    result=[]; previews={}
    for r in matches[page*PAGE:(page+1)*PAGE]:
        row={k:r[k] for k in ('id','title','categories','yield','totalTime','favorite')}; row['images']=[]
        # The list knows the servings too when only the text of the recipe names them.
        if not row['yield'] and (servings:=recipe_base(r)): row['yield']=str(servings)
        for field in ('tags','cookbooks','tools','rating','cooked_dates'):
            if field in r: row[field]=r[field]
        if r.get('season_months'): row.update(season_months=r['season_months'],**({'in_season':season_rank(r,day)==0} if day else {}))
        if r.get('ratings'): row['rating']=recipe_stars(r)
        if thumbnails:
            image=_thumbnail(r,media,previews)
            if image: row['images']=[image]
        result.append(row)
    return {'items':result,'statistics':cooking_statistics(items),'total':len(matches),'page':page,'page_size':PAGE,'categories':categories, 'tags':sorted({x for r in items for x in r.get('tags',[])},key=key)[:100], 'cookbooks':sorted({x for r in items for x in r.get('cookbooks',[])},key=key)[:100]}

def recipe_card_previews(items,media,ids):
    """Bounded, authenticated local thumbnails; never load external images."""
    if not isinstance(ids,list) or len(ids)>16 or any(not isinstance(x,str) or not x or len(x)>100 for x in ids):
        raise ValueError('Invalid recipe preview request')
    wanted=set(ids)
    result=[]; previews={}
    for r in items:
        if r['id'] not in wanted: continue
        row={'id':r['id'],'time':r.get('totalTime','') or r.get('cookTime','') or r.get('prepTime',''),'minutes':recipe_minutes(r),'image':''}
        row['image']=_thumbnail(r,media,previews)
        result.append(row)
    return {'items':result}

def recipe_detail(items,rid):
    item=next((x for x in items if x['id']==rid),None)
    if item is None: raise ValueError('Rezept nicht gefunden.')
    return item

def recipe_image(items,media,rid,ref):
    item=recipe_detail(items,rid)
    if not isinstance(ref,str) or not REF.fullmatch(ref) or ref not in item['images']: raise ValueError('Rezeptbild nicht verfügbar.')
    return {'image':media.read(ref)}

def save_recipe(data,payload,media):
    items=data.setdefault('recipes',[]); action=payload.get('action')
    if action=='recipe_add':
        current=None
        if len(items)>=MAX_LIBRARY: raise ValueError('Maximal 2000 Rezepte möglich.')
    elif action in ('recipe_edit','recipe_delete','recipe_favorite','recipe_yield','recipe_cooked'): current=recipe_detail(items,payload.get('id'))
    else: raise ValueError('Unbekannte Rezeptaktion. Bitte Mela-Dateiimport verwenden.')
    if action=='recipe_delete': items.remove(current); return
    if action=='recipe_cooked':
        day=payload.get('date','')
        if not isinstance(day,str) or len(day)!=10 or date.fromisoformat(day).isoformat()!=day:
            raise ValueError('Invalid cooking date')
        current['cooked_dates']=sorted(set([day,*current.get('cooked_dates',[])]),reverse=True)[:365]
        from .progress_evidence import record_activity
        record_activity(data,'recipes',current['id'],min(current['cooked_dates']),row=current)
        record_activity(data,'cooking',current['id']+':'+day,day,row=current)
        return
    if action=='recipe_yield':
        value=payload.get('servings')
        if type(value) is not int or not 1<=value<=100: raise ValueError('Ungültige Originalportionen.')
        current['yield']=str(value); return
    if action=='recipe_favorite':
        if type(payload.get('favorite')) is not bool: raise ValueError('Ungültiger Rezeptstatus.')
        current['favorite']=payload['favorite']; return
    photos=payload.get('images',[])
    if not isinstance(photos,list) or len(photos)>10: raise ValueError('Maximal 10 Bilder pro Rezept.')
    out=clean_recipe({**payload,'images':[]})
    foods={x['id'] for x in data.get('kitchen_foods',[])}
    if any(x.get('food_id') and x['food_id'] not in foods for x in out.get('ingredient_rows',[])): raise ValueError('Unknown linked food')
    for img in photos:
        if not isinstance(img,str): raise ValueError('Ungültiges Rezeptbild.')
        if current and img in current['images']: ref=img
        elif REF.fullmatch(img): raise ValueError('Ungültiger Bildverweis.')
        else: ref=media.save(img)
        if ref not in out['images']: out['images'].append(ref)
    if any(x['image']>=len(out['images']) for x in out.get('step_details',[])): raise ValueError('Cooking step image no longer exists')
    if current:
        preserve_or_clear_rows(current, out)
        current.update(out)
    else:
        uid=uuid4().hex; items.append({'id':uid,'mela_id':uid,**out})

def recipe_marks(recipe):
    """Marks that tell whether two recipes are the same one, whatever way they came in.

    A title alone is never enough: two different pancake recipes both stay."""
    text=lambda field: key(' '.join(str(recipe.get(field) or '').split()))
    title,ingredients,steps,link=text('title'),text('ingredients'),text('instructions'),text('link').rstrip('/')
    marks=set()
    if title and ingredients: marks.add(('title',title,ingredients))
    if title and link: marks.add(('link',title,link))
    if title and steps and not ingredients: marks.add(('steps',title,steps))
    if ingredients and steps: marks.add(('content',ingredients,steps))
    return marks

def import_archive(data,file,media,keep_images,progress):
    items=data.setdefault('recipes',[]); known={r['mela_id']:r for r in items}
    marked={mark:r for r in reversed(items) for mark in recipe_marks(r)}
    report={'added':0,'duplicates':0,'skipped_images':0,'skipped_recipes':0,'restored_images':0,'errors':[]}
    def add(value):
        if not isinstance(value,dict): raise ValueError('Ungültiges Rezept.')
        source=value.get('id')
        if not isinstance(source,str) or not source.strip() or len(source)>2000: raise ValueError('Mela-Rezept-ID fehlt oder ist ungültig.')
        existing=known.get(source); item=existing if existing is not None else clean_recipe({**{k:v for k,v in value.items() if k not in ('ha_device_links','ha_recipe_actions')},'images':[]})
        marks=set() if existing else recipe_marks(item)
        twin=next((marked[mark] for mark in sorted(marks) if mark in marked),None)
        if twin is not None:
            # Already there through another way, such as a website, a text or another app.
            # A recipe without an outside origin takes this id, so later edits do not bring it in again.
            if twin['mela_id']==twin['id']: twin['mela_id']=source
            known[source]=existing=twin
            # Own photos stay as they are; only a recipe without any gets the ones from the file.
            if twin['images']: report['duplicates']+=1; return
            item=twin
        photos=value.get('images',[])
        if not isinstance(photos,list): raise ValueError('Ungültige Rezeptbilder.')
        if existing is None and len(items)>=MAX_LIBRARY: raise ValueError('Maximal 2000 Rezepte möglich.')
        if existing:
            report['duplicates']+=1
        for img in photos:
            if not keep_images or len(item['images'])>=10:
                report['skipped_images']+=1; continue
            try: ref=media.save(img)
            except (ValueError,OSError): report['skipped_images']+=1; continue
            if ref not in item['images']:
                item['images'].append(ref)
                if existing: report['restored_images']+=1
        if not existing:
            new={'id':uuid4().hex,'mela_id':source,**item}; items.append(new); known[source]=new; report['added']+=1
            for mark in marks: marked.setdefault(mark,new)
    def error(name,err):
        report['skipped_recipes']+=1
        if len(report['errors'])<20: report['errors'].append(str(name)[-120:]+': '+str(err)[:160])
    budget=[MAX_EXPANDED]; expanded=[MAX_EXPANDED]; processed=0; discovered=0
    def tick(n,total): progress({'processed':n,'total':total,**{k:v for k,v in report.items() if k!='errors'}})
    def read(z,entry,limit):
        if entry.file_size>limit or entry.file_size>expanded[0]: raise ValueError('Archive expansion limit')
        with z.open(entry) as stream: raw=stream.read(limit+1)
        if len(raw)>limit or len(raw)>expanded[0]: raise ValueError('Archive expansion limit')
        expanded[0]-=len(raw)
        return raw
    def safe_name(name):
        return not name.startswith(('/', '__MACOSX/')) and '\\\\' not in name and '..' not in name.split('/') and not name.startswith('.')
    def process(raw,name,z=None,files=None):
        nonlocal processed
        try: values=document_recipes(decode_document(raw,budget))
        except (ValueError,TypeError,UnicodeError,RecursionError,OSError,EOFError) as err:
            error(name,err); processed+=1; return
        for value in values:
            processed+=1
            if processed>MAX_LIBRARY: raise ValueError('Too many recipes in archive')
            try:
                mapped=map_recipe(value)
                if z is not None and keep_images and not mapped.get('images') and isinstance(value,dict):
                    # Only an explicitly named image in the same archive directory, never a remote URL or filesystem path.
                    photo=value.get('image') or value.get('photo') or value.get('photo_filename')
                    if isinstance(photo,dict): photo=photo.get('filename') or photo.get('name')
                    if isinstance(photo,str) and safe_name(photo) and photo.lower().endswith(('.jpg','.jpeg','.png','.webp')) and ':' not in photo:
                        candidates=[posixpath.join(posixpath.dirname(name),photo),photo]
                        entry=next((files[x] for x in candidates if x in files),None)
                        if entry:
                            try:
                                encoded=normalize_image(read(z,entry,8*1024*1024))
                                if encoded: mapped['images']=[encoded]
                                else: report['skipped_images']+=1
                            except (ValueError,OSError,RuntimeError,zipfile.BadZipFile): report['skipped_images']+=1
                add(mapped)
            except (ValueError,TypeError,UnicodeError,RecursionError,OSError,EOFError) as err: error(name,err)
    def walk(file,depth=0):
        nonlocal discovered,processed
        if depth>2: raise ValueError('Recipe archive nesting exceeds limit')
        with zipfile.ZipFile(file) as z:
            infos=z.infolist()
            if len(infos)>10000: raise ValueError('Too many archive entries')
            files={x.filename:x for x in infos if not x.is_dir() and safe_name(x.filename)}
            entries=[x for name,x in files.items() if name.lower().endswith(('.melarecipe','.paprikarecipe','.json','.zip','.paprikarecipes','.melarecipes'))]
            if depth==0 and not entries: raise ValueError('Rezeptarchiv leer.')
            discovered+=len(entries)
            if discovered>MAX_LIBRARY*2 or sum(x.file_size for x in entries)>expanded[0]: raise ValueError('Recipe archive exceeds expansion limit')
            tick(processed,max(processed,discovered))
            for entry in entries:
                try:
                    raw=read(z,entry,MAX_ENTRY)
                    if raw.startswith(b'PK') and entry.filename.lower().endswith(('.zip','.paprikarecipes','.melarecipes')):
                        walk(io.BytesIO(raw),depth+1)
                    else: process(raw,entry.filename,z,files)
                except (ValueError,RuntimeError,zipfile.BadZipFile,NotImplementedError,OSError) as err: error(entry.filename,err)
                tick(processed,max(processed,discovered))
    file.seek(0)
    if file.read(2)==b'PK':
        file.seek(0);walk(file)
    else:
        file.seek(0);tick(0,1);raw=file.read(MAX_ENTRY+1)
        if len(raw)>MAX_ENTRY: raise ValueError('Einzelrezept zu groß (max. 64 MiB).')
        process(raw,'Recipe');tick(processed,max(processed,1))
    return report
