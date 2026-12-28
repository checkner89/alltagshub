"""Messages on their way to a phone.

What is due and what was handed over are two different things. A message is written down together
with the note that it is due, and only crossed out once the phone's service has answered. When Home
Assistant stops in between, nobody knows whether it arrived. It is then handed over again under the
same tag, so a phone that already shows it replaces the message instead of showing a second one.
"""
from uuid import uuid4
from .notice_time import mark, minutes_since

TRIES=3
KEEP=240             # minutes; an older message is of no use to anybody


def put(store,jobs,now):
    """Write down what is about to be sent. Has to be saved before the first message leaves."""
    rows=[{'id':uuid4().hex,'at':mark(now),'n':1,'job':dict(job)} for job in jobs]
    if rows: store['outbox']=[*store.get('outbox',[]),*rows]
    return rows


def left(store,now,sending,wanted,reach):
    """Messages without an answer: from before a restart, or refused by the phone's service.

    sending: ids that are being handed over right now. wanted: whether the message still makes sense.
    reach: whether there is a phone for it. Without one it waits and this does not count as a try.
    """
    again,stay=[],[]
    for row in store.get('outbox',[]):
        if row['id'] in sending: stay.append(row); continue
        if row['n']>=TRIES or minutes_since(row['at'],now)>KEEP or not wanted(row['job']): continue
        if reach(row['job']): row={**row,'n':row['n']+1}; again.append(row)
        stay.append(row)
    _keep(store,stay); return again


def done(store,ids):
    """The phone's service has answered, these messages are off the list."""
    _keep(store,[x for x in store.get('outbox',[]) if x['id'] not in ids])


def _keep(store,rows):
    if rows: store['outbox']=rows
    else: store.pop('outbox',None)
