"""Personal cooking journals, separate from shared recipes and household backups."""
from copy import deepcopy
from uuid import uuid4

MAX_PER_USER=1000
MAX_PER_RECIPE=100
MAX_USERS=1000

def personal_cooking_notes(data,user,recipe_id,payload,today):
    """Return only the authenticated user's notes. Each edit is version checked."""
    action=payload.get('action')
    notes=data.get(user,[])
    if not isinstance(notes,list): raise ValueError('Invalid personal journal')
    rows=[row for row in notes if row['recipe_id']==recipe_id]
    def result():
        return {'items':deepcopy(sorted((r for r in notes if r['recipe_id']==recipe_id),key=lambda r:(r['date'],r['id']),reverse=True))}
    if action=='personal_notes': return result()
    if action not in ('personal_note_save','personal_note_delete'): raise ValueError('Unknown journal action')
    rid=payload.get('note_id','')
    current=next((x for x in rows if x['id']==rid),None) if rid else None
    if rid and (not current or type(payload.get('version')) is not int or current['version']!=payload['version']):
        raise ValueError('Note changed or not found. Reload before editing.')
    if action=='personal_note_delete':
        if not current: raise ValueError('Note not found')
        notes.remove(current)
    else:
        text=payload.get('text','')
        if not isinstance(text,str) or not text.strip() or len(text)>4000: raise ValueError('Enter a note (1–4000 characters)')
        if current:
            current.update(text=text.strip(),version=current['version']+1)
        else:
            if len(notes)>=MAX_PER_USER or len(rows)>=MAX_PER_RECIPE or user not in data and len(data)>=MAX_USERS: raise ValueError('Cooking journal full')
            notes.append({'id':uuid4().hex,'recipe_id':recipe_id,'text':text.strip(),'date':today.isoformat(),'version':1})
    data[user]=notes
    return result()
