"""Asking somebody to swap or take over a task. Nothing changes until that person agrees."""
from datetime import date, datetime, timedelta
from uuid import uuid4

from .planner import available_on, closed, effective_people, monday, reschedule_slot

ACTIONS = ('swap_ask', 'swap_answer', 'swap_cancel')
STATES = ('open', 'yes', 'no')
MAX_OPEN, KEEP = 20, 3


def _week(data, today):
    return data['weeks'].get(monday(today).isoformat(), [])


def _task(rows, key):
    return next((r for r in rows if r['id'] == key), None) if key else None


def _free(row, person):
    return bool(row) and row.get('person') == person and not closed(row) and not row.get('review_pending') and not row.get('backlog_archived') and row.get('assignment_kind') != 'device'


def _possible(data, swap, today):
    """The two tasks as they are now, or None when the request no longer fits the plan."""
    rows, people = _week(data, today), {p['id']: p for p in effective_people(data)}
    row, other = _task(rows, swap['row']), _task(rows, swap['other'])
    if swap['by'] not in people or swap['to'] not in people or not _free(row, swap['by']) or swap['other'] and not _free(other, swap['to']):
        return None
    if not available_on(people[swap['to']], max(today, date.fromisoformat(row['date']))):
        return None
    if other and not available_on(people[swap['by']], max(today, date.fromisoformat(other['date']))):
        return None
    return row, other


def _facts(row):
    return {'name': row['name'], 'date': row['date'], 'minutes': row['minutes']} if row else None


def prune(data, today):
    edge = (today - timedelta(days=KEEP)).isoformat()
    data['swaps'] = [x for x in data.get('swaps', []) if (_possible(data, x, today) if x['state'] == 'open' else x['at'][:10] >= edge)]


def change_swaps(data, payload, person, now, reachable):
    """Returns the messages to send as (person, kind, swap)."""
    if not person: raise ValueError('Keine eindeutige HA-Person verknüpft.')
    today = now.date(); prune(data, today); swaps = data['swaps']; action = payload.get('action')
    if action == 'swap_ask':
        to, key, other = payload.get('to'), payload.get('id'), payload.get('other', '')
        if not all(isinstance(x, str) and len(x) <= 200 for x in (to, key, other)): raise ValueError('Ungültige Anfrage.')
        if to == person or to not in reachable: raise ValueError('Diese Person hat kein eigenes Konto und kann nicht zusagen.')
        if sum(x['by'] == person and x['state'] == 'open' for x in swaps) >= MAX_OPEN: raise ValueError('Zu viele offene Anfragen.')
        if any(x['state'] == 'open' and {x['row'], x['other']} & {key, other or key} for x in swaps): raise ValueError('Für diese Aufgabe läuft schon eine Anfrage.')
        swap = {'id': uuid4().hex, 'row': key, 'other': other, 'by': person, 'to': to, 'state': 'open', 'at': now.isoformat()}
        found = _possible(data, swap, today)
        if not found: raise ValueError('Tausch nicht möglich: Aufgabe nicht offen oder Person an diesem Tag nicht verfügbar.')
        swap.update(give=_facts(found[0]), get=_facts(found[1])); swaps.append(swap)
        return [(to, 'ask', swap)]
    swap = next((x for x in swaps if x['id'] == payload.get('id')), None)
    if action == 'swap_cancel':
        if swap and swap['by'] == person: swaps.remove(swap)
        elif swap: raise ValueError('Anfrage nicht gefunden.')
        return []
    if action != 'swap_answer' or type(payload.get('yes')) is not bool: raise ValueError('Ungültige Anfrage.')
    if not swap or swap['to'] != person or swap['state'] != 'open': raise ValueError('Die Anfrage passt nicht mehr zum Plan.')
    swap.update(state='yes' if payload['yes'] else 'no', at=now.isoformat())
    if payload['yes']:
        row, other = _possible(data, {**swap}, today); people = {p['id']: p for p in effective_people(data)}
        for changed, who in ((row, swap['to']), (other, swap['by'])):
            if changed: changed.update(person=who, person_name=people[who]['name'], manual=True)
        for changed in (row, other):
            if changed: reschedule_slot(data, changed, _week(data, today))
        # Other requests about these two tasks have become pointless.
        prune(data, today)
    return [(swap['by'], swap['state'], swap)]


def swaps_view(data, person, today):
    """What this person asked for or is asked, seen from their side."""
    names, out = {p['id']: p['name'] for p in data['people']}, []
    for x in data.get('swaps', []):
        if person not in (x['by'], x['to']) or x['to'] == person and x['state'] != 'open' or x['state'] == 'open' and not _possible(data, x, today): continue
        mine = x['by'] == person; who = x['to'] if mine else x['by']
        out.append({'id': x['id'], 'row': x['row'], 'mine': mine, 'name': names.get(who, ''), 'state': x['state'],
                    'give': x['give'] if mine else x['get'], 'get': x['get'] if mine else x['give']})
    return out


def message(kind, swap, name, lang, tx, fmt):
    def line(x): return f"{x['name']} ({fmt(x['date'])})"
    head = {'ask': tx(lang, 'Anfrage für einen Tausch', 'Request for a swap') if swap['get'] else tx(lang, 'Kannst du das übernehmen?', 'Could you take this over?'),
            'yes': tx(lang, 'Zugesagt', 'Agreed'), 'no': tx(lang, 'Abgesagt', 'Declined')}[kind]
    return name + ': ' + head, line(swap['give']) + (' ⇄ ' + line(swap['get']) if swap['get'] else '')
