"""Entries that two connected homes keep together: a shared list, or the packing list of a care plan.

A home always sends its whole picture, numbered with "n". Every picture also says how far the
pictures of the other home were taken over ("seen"). That is what makes it safe to forget a deleted
entry: as soon as the other home confirmed it, and not after some number of days. An entry the
other home never got is simply removed.

Each entry carries a local "n" that is never sent: 0 the other home never had it, 1 it came from
there, more than 1 the picture that carried it, negative while a change still has to be sent.
"""
import json

MARKS={'n':0,'seen':0,'known':0,'stuck':False}


def tick(now,old=0): return max(int(now.timestamp()*1000),old+1)


def touch(item): item['n']=-abs(item['n'])


def remove(items,key,now):
    item=items[key]
    if not item['n']: del items[key]; return
    item.update(gone=True,text='',v=tick(now,item['v']))
    if 'by' in item: item['by']=''
    touch(item)


def picture(row,now,full=False):
    """Everything as it is right now. full: the other home takes it as the truth, without old deletions."""
    row['n']=tick(now,row['n'])
    if full: row['items']={k:x for k,x in row['items'].items() if not x['gone']}
    for item in row['items'].values():
        if item['n']<=0: item['n']=row['n']
    return {'n':row['n'],'seen':row['seen'],**({'full':True} if full else {}),'items':{k:{f:v for f,v in x.items() if f!='n'} for k,x in row['items'].items()}}


def _rank(item): return item['v'],item['gone'],json.dumps({k:v for k,v in item.items() if k!='n'},sort_keys=True)


def merge(row,new,seen,full,limit):
    """Takes over the entries of a picture. Returns True when the other home has to hear of this one."""
    items=row['items']; back=seen<row['known']; again=False
    for key,item in new.items():
        old=items.get(key)
        if old is None:
            if item['gone']: continue
            # The other home came back from an older backup and still has what was deleted since.
            if back and item['v']<=row['known']: items[key]={**item,'gone':True,'text':'','v':item['v']+1,'n':-1}; again=True; continue
            if len(items)>=limit: raise ValueError('invalid')
            items[key]={**item,'n':1}
        elif item['gone'] and (old['gone'] or _rank(item)>_rank(old)): del items[key]
        elif _rank(item)>_rank(old): items[key]={**item,'n':1}
    if full:
        for key in [k for k,x in items.items() if k not in new and (x['n']==1 or 1<x['n']<=seen)]: del items[key]
    confirm(row,seen); return again


def confirm(row,seen):
    """The other home has taken over everything up to this picture. Nobody needs those deletions any more."""
    row['known']=max(row['known'],seen)
    row['items']={k:x for k,x in row['items'].items() if not x['gone'] or not 0<x['n']<=seen}
