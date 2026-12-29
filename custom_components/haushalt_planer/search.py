"""Read-only cross-module search, with bounded result summaries."""
from datetime import timedelta
import unicodedata
from functools import lru_cache
from .planner import preferences,monday
from .rooms import task_room_ids

KINDS=('tasks','projects','shopping','pantry','recipes','meals','maintenance','inventory','board','trips','vehicles','pets')
LIMIT=12

def norm(value):
    return ''.join(c for c in unicodedata.normalize('NFKD',str(value or '').casefold()) if not unicodedata.combining(c))

@lru_cache(maxsize=2048)
def _normalized_recipe_text(value):
    return norm(value)

def search_household(data,query,today,kind='all'):
    if not isinstance(query,str) or len(query)>200 or kind not in ('all',*KINDS):
        raise ValueError('Ungültige Suche.')
    query=norm(query).strip()
    if len(query)<2: return {'groups':[]}
    terms=query.split()
    if len(terms)>20: raise ValueError('Zu viele Suchbegriffe.')
    p=preferences(data)
    rooms={r['id']:r['name'] for r in data.get('rooms',[])}
    groups=[]
    def group(key,source,fields):
        if kind not in ('all',key) or (key!='tasks' and not p[{'inventory':'maintenance'}.get(key,key)+'_enabled']): return
        total=0; best=[]
        for item in source:
            ident,title,detail,extra,date=fields(item)
            title_key=norm(title)
            title_match=all(t in title_key for t in terms)
            # If every term is already in the title, normalizing a potentially
            # long recipe body or description cannot change matching or ranking.
            if not title_match:
                raw=' '.join(str(v or '') for v in (title,detail,extra))
                hay=_normalized_recipe_text(raw) if key=='recipes' and len(raw)<=16384 else norm(raw)
                if not all(t in hay for t in terms): continue
            total+=1
            rank=(0 if title_key==query else 1 if title_key.startswith(query) else 2 if title_match else 3,title_key,ident)
            # Preserve stable ties and the full match count without constructing
            # a result or sorting the shortlist for rows outside the top LIMIT.
            if len(best)==LIMIT and rank>=best[-1][0]: continue
            result={'id':ident,'title':title,'detail':str(detail or '')[:180],'date':date}
            best.append((rank,result)); best.sort(key=lambda x:x[0]); del best[LIMIT:]
        if total: groups.append({'kind':key,'total':total,'items':[r for _,r in best]})
    tasks=data.get('tasks',[])
    projects={}
    for t in tasks:
        if t.get('project'): projects.setdefault(t['project'].casefold(),t['project'])
    def task_rooms(task):
        ids=task_room_ids(task)
        saved=task.get('room_names') or [task.get('room_name','')]
        return ', '.join(rooms.get(room,saved[i] if i<len(saved) else '') for i,room in enumerate(ids))
    group('tasks',tasks,lambda t:(t['id'],t['name'],task_rooms(t), ' '.join([t.get('description',''),t.get('project','') if p['projects_enabled'] else '',*t.get('checklist',[])]),''))
    group('projects',projects.values(),lambda n:(n,n,'','',''))
    group('shopping',data.get('shopping',[]),lambda t:(t['id'],t['name'],t.get('quantity',''),t.get('note',''),''))
    group('pantry',data.get('pantry',[]),lambda t:(t['id'],t['name'],t.get('location',''),t.get('note',''),''))
    group('recipes',data.get('recipes',[]),lambda t:(t['id'],t['title'],', '.join(t.get('categories',[])), ' '.join([t.get('text',''),t.get('ingredients','')]),''))
    low=monday(today-timedelta(days=365)).isoformat(); high=(monday(today+timedelta(days=365))+timedelta(days=6)).isoformat()
    group('meals',(m for m in data.get('meals',[]) if low<=m['date']<=high),lambda t:(t['id'],t['title'],t['date'],t.get('note',''),t['date']))
    group('maintenance',data.get('maintenance',[]),lambda t:(t['id'],t['name'],rooms.get(t.get('room_id'),''),t.get('note',''),t.get('due','')))
    group('inventory',data.get('inventory',[]),lambda t:(t['id'],t['name'],rooms.get(t.get('room_id'),''),' '.join(str(t.get(k) or '') for k in ('brand','model','serial','note')),''))
    # Never the password of a network, not even as a hit.
    group('board',(data.get('board') or {}).get('notes',[]),lambda t:(t['id'],t['title'],t['text'][:180],' '.join((t['phone'],t['mail'],t['ssid'])),''))
    # Names only: no plate, address, booking, price or health detail, not even as a silent hit.
    group('trips',(data.get('trips') or {}).get('rows',[]),lambda t:(t['id'],t['title'],'','',t.get('start','')))
    group('vehicles',data.get('vehicles',[]),lambda t:(t['id'],t['name'],'','',''))
    group('pets',data.get('pets',[]),lambda t:(t['id'],t['name'],'','',''))
    return {'groups':groups}
