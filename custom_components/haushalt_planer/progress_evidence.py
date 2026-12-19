"""Compact, local evidence for shared activity goals.

Only the activity type, a deterministic digest of the source and its recorded
date survive domain retention. No titles, quantities, finance or account data
are copied. Private data is never accepted by this module.
"""
from datetime import date
from hashlib import sha256
import re

MODULES = {
    'shopping': 'shopping_enabled', 'recipes': 'recipes_enabled',
    'cooking': 'recipes_enabled', 'menu': 'meals_enabled',
    'leftovers': 'meals_enabled', 'stock': 'pantry_enabled',
    'inventory': 'pantry_enabled', 'maintenance': 'maintenance_enabled',
    'projects': 'projects_enabled',
}
LIMIT = 15000


def shared(row):
    return not row.get('private') and row.get('visibility') not in ('private', 'confidential')


def identity(metric, source):
    return sha256((metric + '\0' + source).encode()).hexdigest()


def clean_activity(value):
    if not isinstance(value, dict) or set(value) - MODULES.keys():
        raise ValueError('Invalid progress evidence')
    result = {}
    for metric, entries in value.items():
        if not isinstance(entries, dict) or len(entries) > LIMIT:
            raise ValueError('Invalid progress evidence')
        clean = {}
        for key, stamp in entries.items():
            if (not isinstance(key, str) or not re.fullmatch(r'[0-9a-f]{64}', key)
                or not isinstance(stamp, str) or date.fromisoformat(stamp).isoformat() != stamp):
                raise ValueError('Invalid progress receipt')
            clean[key] = stamp
        result[metric] = clean
    return result


def record_activity(data, metric, source, stamp, *, row=None):
    """Call only from a successfully validated domain mutation."""
    from .planner import preferences
    cfg = preferences(data)
    if not cfg['challenges_enabled'] or not cfg[MODULES[metric]] or row is not None and not shared(row):
        return
    if isinstance(stamp, date):
        stamp = stamp.isoformat()
    if not isinstance(stamp, str) or date.fromisoformat(stamp).isoformat() != stamp:
        raise ValueError('Invalid progress date')
    key = identity(metric, source)
    entries = data.setdefault('progress_activity', {}).setdefault(metric, {})
    if key in entries:
        # A back-dated first cooking receipt may establish an earlier first date.
        entries[key] = min(entries[key], stamp)
    elif len(entries) < LIMIT:
        entries[key] = stamp


def recorded(data, metric, today):
    return {k: v for k, v in data.get('progress_activity', {}).get(metric, {}).items()
            if v <= today.isoformat()}


def inventory_confirm(data, payload, today):
    """An explicit physical-stock review after the user checks all lots.

    No phantom inventory based on simply opening the pantry. A fresh revision
    and exact selected location lot list guard stale or partial confirmations.
    All quantities stay in the existing inventory model.
    """
    if type(payload.get('revision')) is not int or payload['revision'] != data['revision']:
        raise ValueError('Stock changed; review again')
    if payload.get('confirmation') != 'INVENTORY_CHECKED':
        raise ValueError('Inventory confirmation required')
    location = payload.get('location', '')
    if not isinstance(location, str) or len(location) > 100:
        raise ValueError('Invalid stock location')
    lots = [r for r in data.get('pantry', []) if shared(r) and (not location or r.get('location', '') == location)]
    ids = payload.get('stock_ids')
    if not lots or not isinstance(ids, list) or not all(isinstance(x, str) for x in ids) or len(ids) != len(lots) or set(ids) != {r['id'] for r in lots}:
        raise ValueError('Review every stock lot in the selected location')
    # One verified review day; splitting locations cannot inflate goal counts.
    record_activity(data, 'inventory', today.isoformat(), today)
