"""Lists that two connected households keep together: for shopping or for things to do.

A list of its own, never the household list. Both homes hold a full copy and may add, tick and
remove. The newest change of an entry wins. "h" is the home that waits for the connection, "g"
the one that dials. Pure rules, no storage.
"""
from datetime import date,timedelta
import re
import secrets
from .stays import SIDES,_count,_id,_text,_tick,other

KINDS=('shopping','tasks')
MAX_LISTS=20
MAX_ITEMS=200
MAX_KEPT=600
ACTIONS=('list_save','list_item','list_done','list_remove','list_clear','list_people','list_delete')


def find(lists,rid,person):
    row=lists.get(rid) if isinstance(rid,str) else None
    if row is None or not may_see(row,person): raise ValueError('Liste nicht gefunden.')
    return row


def may_see(row,person): return bool(person) and person in row['mine'] and not row['gone']


def _due(value,kind):
    if value in ('',None) or kind!='tasks': return ''
    try: return date.fromisoformat(value).isoformat()
    except (TypeError,ValueError): raise ValueError('Ungültiges Datum.') from None


def change(lists,action,payload,role,person,name,people,peers,now):
    """One change made in this home. Returns the list to send, and what the other side is told."""
    side=SIDES[role]
    if action=='list_save':
        title=_text(payload.get('name',''),60,True)
        if payload.get('id'): row=find(lists,payload['id'],person); row.update(name=title,v=_tick(now,row['v'])); return row,''
        to=payload.get('to')
        if payload.get('kind') not in KINDS: raise ValueError('Ungültige Liste.')
        if not isinstance(to,list) or not to or any(x not in peers for x in to): raise ValueError('Bitte mindestens eine Person auswählen.')
        if sum(not x['gone'] for x in lists.values())>=MAX_LISTS: raise ValueError('Zu viele Listen.')
        row={'id':secrets.token_hex(12),'kind':payload['kind'],'name':title,'v':_tick(now),'items':{},'gone':False,'mine':[person],'to':list(dict.fromkeys(to))}
        lists[row['id']]=row; return row,'list'
    row=find(lists,payload.get('id'),person)
    if action=='list_item':
        raw=payload.get('item')
        if not isinstance(raw,dict) or raw.get('who','') not in ('','us','them'): raise ValueError('Ungültiger Eintrag.')
        key=payload.get('item_id'); old=row['items'].get(key) if isinstance(key,str) else None
        if key and (old is None or old['gone']): raise ValueError('Eintrag nicht gefunden.')
        if not key and sum(not x['gone'] for x in row['items'].values())>=MAX_ITEMS: raise ValueError('Zu viele Einträge.')
        who={'':'','us':side,'them':other(side)}[raw.get('who','')]
        new={'text':_text(raw.get('text',''),120,True),'who':who,'due':_due(raw.get('due',''),row['kind']),'done':old['done'] if old else 0,'by':old['by'] if old else name[:60],'at':old['at'] if old else _tick(now),'gone':False,'v':_tick(now,old['v'] if old else 0)}
        row['items'][key or secrets.token_hex(8)]=new
        return row,'list_for' if who==other(side) and (old is None or old['who']!=who) else ''
    if action in ('list_done','list_remove'):
        item=row['items'].get(payload.get('item')) if isinstance(payload.get('item'),str) else None
        if item is None or item['gone']: raise ValueError('Eintrag nicht gefunden.')
        item['v']=_tick(now,item['v'])
        if action=='list_remove': item.update(gone=True,text='',by='')
        else:
            if type(payload.get('on')) is not bool: raise ValueError('Ungültige Einstellung.')
            item['done']=item['v'] if payload['on'] else 0
        return row,''
    if action=='list_clear':
        for item in row['items'].values():
            if item['done'] and not item['gone']: item.update(gone=True,text='',by='',v=_tick(now,item['v']))
        return row,''
    if action=='list_people':
        rows=payload.get('people')
        if not isinstance(rows,list) or person not in rows or any(x not in people for x in rows): raise ValueError('Person nicht gefunden.')
        row['mine']=list(dict.fromkeys(rows)); return row,''
    if action=='list_delete':
        if payload.get('confirmation')!='DELETE_LIST': raise ValueError('Bestätigung fehlt.')
        row['gone']=True; row['items']={}; return row,'list_gone'
    raise ValueError('Ungültige Aktion.')


def outgoing(row): return {'id':row['id'],'gone':row['gone'],**({} if row['gone'] else {k:row[k] for k in ('kind','name','v','items')})}


def merge(lists,raw,role,people,peers,now):
    """Takes over what the other home sent. Everything is checked like something a person typed."""
    if not isinstance(raw,dict): raise ValueError('invalid')
    rid=_id(raw.get('id')); row=lists.get(rid); mine=SIDES[role]; news=''
    if raw.get('gone') is True:
        if row is None or row['gone']: return None,''
        row['gone']=True; row['items']={}; return row,'list_gone'
    items=raw.get('items')
    if raw.get('kind') not in KINDS or not isinstance(items,dict) or len(items)>MAX_KEPT: raise ValueError('invalid')
    name,v=_text(raw.get('name',''),60,True),_count(raw.get('v')); new={}
    for key,x in items.items():
        gone=x.get('gone') is True; done=x.get('done')
        if x.get('who') not in ('','h','g') or type(done) is not int or not 0<=done<2**53: raise ValueError('invalid')
        new[_id(key)]={'text':'' if gone else _text(x.get('text',''),120,True),'who':x['who'],'due':_due(x.get('due',''),raw['kind']),'done':done,'by':_text(x.get('by',''),60),'at':_count(x.get('at')),'gone':gone,'v':_count(x.get('v'))}
    if row is None:
        if not people or sum(not x['gone'] for x in lists.values())>=MAX_LISTS*2: return None,''
        row=lists[rid]={'id':rid,'kind':raw['kind'],'name':name,'v':v,'items':{},'gone':False,'mine':people,'to':peers}; news='list'
    if row['gone']: return row,'send'
    if v>row['v']: row.update(name=name,v=v)
    for key,x in new.items():
        old=row['items'].get(key)
        if old is None and len(row['items'])<MAX_KEPT or old is not None and x['v']>old['v']:
            if x['who']==mine and not x['done'] and not x['gone'] and (old is None or old['who']!=mine): news=news or 'list_for'
            row['items'][key]=x
    prune(row,now); return row,news


def prune(row,now):
    old=int((now-timedelta(days=30)).timestamp()*1000); row['items']={k:x for k,x in row['items'].items() if not x['gone'] or x['v']>=old}


def view(row,role):
    side=SIDES[role]
    return {'id':row['id'],'kind':row['kind'],'name':row['name'],'people':list(row['mine']),'to':list(row['to']),
        'items':[{'id':k,'text':x['text'],'who':'' if not x['who'] else 'us' if x['who']==side else 'them','due':x['due'],'done':bool(x['done']),'by':x['by']} for k,x in sorted(row['items'].items(),key=lambda x:(bool(x[1]['done']),x[1]['due'] or '9',x[1]['at'],x[0])) if not x['gone']]}
