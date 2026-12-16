"""Bounded local recipes and Mela JSON/ZIP exchange."""
import base64
import binascii
import io
import json
import zipfile
from uuid import uuid4
from .kitchen_recipe import clean_kitchen_fields, preserve_or_clear_rows

MAX_FILE=8*1024*1024
MAX_IMAGES=6*1024*1024
MAX_LIBRARY=2000
MAX_ARCHIVE=500*1024*1024
MAX_EXPANDED=1024*1024*1024
MAX_ENTRY=64*1024*1024
FIELDS={'title':160,'text':4000,'yield':120,'prepTime':100,'cookTime':100,'totalTime':100,
        'ingredients':16000,'instructions':32000,'notes':8000,'nutrition':8000,'link':2000}

def clean_recipe(value):
    if not isinstance(value,dict): raise ValueError('Ungültiges Rezept.')
    out={}
    for key,limit in FIELDS.items():
        v=value.get(key,'')
        if not isinstance(v,str) or len(v)>limit: raise ValueError('Ungültiges Rezeptfeld: '+key)
        out[key]=v.strip()
    if not out['title']: raise ValueError('Rezeptname fehlt.')
    cats=value.get('categories',[])
    if not isinstance(cats,list) or len(cats)>30 or any(not isinstance(x,str) or len(x)>100 for x in cats): raise ValueError('Ungültige Rezeptkategorien.')
    out['categories']=list(dict.fromkeys(x.strip() for x in cats if x.strip()))
    for key in ('favorite','wantToCook'):
        v=value.get(key,False)
        if type(v) is not bool: raise ValueError('Ungültiger Rezeptstatus.')
        out[key]=v
    images=value.get('images',[])
    if not isinstance(images,list) or len(images)>10: raise ValueError('Maximal 10 Bilder pro Rezept.')
    for img in images:
        if not isinstance(img,str) or len(img)>2*1024*1024: raise ValueError('Rezeptbild zu groß.')
        try: raw=base64.b64decode(img,validate=True)
        except (ValueError,binascii.Error): raise ValueError('Ungültiges Rezeptbild.')
        if not (raw.startswith(b'\xff\xd8\xff') or raw.startswith(b'\x89PNG\r\n\x1a\n')): raise ValueError('Nur JPEG- und PNG-Rezeptbilder werden unterstützt.')
    out['images']=images
    clean_kitchen_fields(value, out)
    return out

def parse_mela(encoded):
    if not isinstance(encoded,str) or len(encoded)>MAX_FILE*4//3+8: raise ValueError('Mela-Datei zu groß (max. 8 MB).')
    try:
        raw=base64.b64decode(encoded,validate=True)
        if len(raw)>MAX_FILE: raise ValueError('Mela-Datei zu groß (max. 8 MB).')
        if raw.startswith(b'PK'):
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                entries=[x for x in z.infolist() if not x.is_dir() and x.filename.lower().endswith('.melarecipe') and not x.filename.startswith('__MACOSX/')]
                if not entries or len(entries)>300 or sum(x.file_size for x in entries)>MAX_FILE: raise ValueError('Mela-Archiv leer oder zu groß.')
                values=[json.loads(z.read(x).decode('utf-8-sig')) for x in entries]
        else: values=[json.loads(raw.decode('utf-8-sig'))]
    except (zipfile.BadZipFile,RuntimeError,UnicodeError,TypeError,binascii.Error,json.JSONDecodeError,NotImplementedError) as err:
        raise ValueError('Mela-Datei konnte nicht gelesen werden.') from err
    result=[]
    for value in values:
        item=clean_recipe(value)
        source=value.get('id')
        if not isinstance(source,str) or not source.strip() or len(source)>2000: raise ValueError('Mela-Rezept-ID fehlt oder ist ungültig.')
        result.append({'id':uuid4().hex,'mela_id':source,**item})
    return result

def validate_library(items):
    if len(items)>MAX_LIBRARY: raise ValueError('Maximal 2000 Rezepte möglich.')
    if sum(len(img) for r in items for img in r['images'])>MAX_IMAGES: raise ValueError('Bildspeicher voll (max. 6 MB Base64). Bitte kleinere Bilder verwenden.')

def change_recipes(data,payload):
    items=data.setdefault('recipes',[])
    action=payload.get('action')
    if action=='recipe_import':
        incoming=parse_mela(payload.get('file'))
        known={x['mela_id'] for x in items}
        for item in incoming:
            if item['mela_id'] not in known:
                items.append(item); known.add(item['mela_id'])
    elif action=='recipe_add':
        value=clean_recipe(payload)
        uid=uuid4().hex
        items.append({'id':uid,'mela_id':uid,**value})
    else:
        item=next((x for x in items if x['id']==payload.get('id')),None)
        if item is None: raise ValueError('Rezept nicht gefunden.')
        if action=='recipe_edit':
            value=clean_recipe(payload); preserve_or_clear_rows(item, value); item.update(value)
        elif action=='recipe_delete': items.remove(item)
        elif action=='recipe_favorite':
            if type(payload.get('favorite')) is not bool: raise ValueError('Ungültiger Rezeptstatus.')
            item['favorite']=payload['favorite']
        else: raise ValueError('Unbekannte Aktion.')
    validate_library(items)


def import_large_mela(data, file, keep_images=True):
    """Read an archive entry by entry; retain valid text if photos do not fit."""
    items=data.setdefault('recipes',[])
    known={x['mela_id'] for x in items}
    image_budget=MAX_IMAGES-sum(len(img) for r in items for img in r['images'])
    report={'added':0,'duplicates':0,'skipped_images':0}
    def add(value):
        nonlocal image_budget
        if not isinstance(value,dict): raise ValueError('Ungültiges Rezept.')
        source=value.get('id')
        if not isinstance(source,str) or not source.strip() or len(source)>2000: raise ValueError('Mela-Rezept-ID fehlt oder ist ungültig.')
        if source in known: report['duplicates']+=1; return
        photos=value.get('images',[])
        if not isinstance(photos,list): raise ValueError('Ungültige Rezeptbilder.')
        item=clean_recipe({**value,'images':[]})
        for img in photos:
            if not keep_images or len(item['images'])>=10 or not isinstance(img,str) or len(img)>min(image_budget,2*1024*1024):
                report['skipped_images']+=1; continue
            try: clean_recipe({'title':'image','images':[img]})
            except ValueError: report['skipped_images']+=1; continue
            item['images'].append(img); image_budget-=len(img)
        if len(items)>=MAX_LIBRARY: raise ValueError('Maximal 2000 Rezepte möglich.')
        items.append({'id':uuid4().hex,'mela_id':source,**item}); known.add(source); report['added']+=1
    try:
        file.seek(0)
        if file.read(2)==b'PK':
            file.seek(0)
            with zipfile.ZipFile(file) as z:
                entries=[x for x in z.infolist() if not x.is_dir() and x.filename.lower().endswith('.melarecipe') and not x.filename.startswith('__MACOSX/')]
                if not entries or len(entries)>MAX_LIBRARY or sum(x.file_size for x in entries)>MAX_EXPANDED or any(x.file_size>MAX_ENTRY for x in entries):
                    raise ValueError('Mela-Archiv leer oder zu groß.')
                for entry in entries:
                    with z.open(entry) as stream:
                        raw=stream.read(MAX_ENTRY+1)
                    if len(raw)>MAX_ENTRY: raise ValueError('Einzelrezept zu groß.')
                    add(json.loads(raw.decode('utf-8-sig')))
        else:
            file.seek(0); raw=file.read(MAX_ENTRY+1)
            if len(raw)>MAX_ENTRY: raise ValueError('Einzelrezept zu groß (max. 32 MiB).')
            add(json.loads(raw.decode('utf-8-sig')))
    except (zipfile.BadZipFile,RuntimeError,UnicodeError,TypeError,binascii.Error,json.JSONDecodeError,NotImplementedError,RecursionError,OSError) as err:
        raise ValueError('Mela-Datei konnte nicht gelesen werden.') from err
    validate_library(items)
    return report
