"""What the shopping list roughly costs, and where. Only prices from own receipts and own products."""
from collections import defaultdict
from decimal import Decimal
from math import ceil

from .pantry import ARCHIVE_UNITS, ingredient_key


def offers(data, measure):
    """Known prices by article and kind of unit: {key: {store id: (date, size, cents, exact)}}. Receipts count more than the catalogue."""
    found = defaultdict(dict); lists = {}
    for store in data.get('shopping_stores', []): lists.setdefault(store.get('list_id', ''), []).append(store['id'])
    for prod in data.get('shopping_products', []):
        size = measure(prod.get('quantity')); price = prod.get('price_cents')
        if not price or not size or not prod.get('name'): continue
        known = found[ingredient_key(prod['name']), size[0]]
        for store in ['', *(lists.get(prod['list_id'], []) if prod.get('list_id') else [])]:
            old = known.get(store)
            if not old or old[3] and price / size[1] < old[2] / old[1]: known[store] = ('', size[1], price, True)
    names = {x['id'] for x in data.get('shopping_stores', [])}
    for spend in data.get('shopping_spend', []):
        for line in spend.get('lines', []):
            # Receipts of earlier versions may lack a part. Then they simply do not count.
            if not line.get('name') or not (line.get('cents') or 0) > 0 or not (line.get('quantity') or 0) > 0 or line.get('unit') not in ARCHIVE_UNITS: continue
            unit, factor = ARCHIVE_UNITS[line['unit']]
            for store in {'', spend.get('store') if spend.get('store') in names else ''}:
                known = found[ingredient_key(line['name']), unit]; old = known.get(store)
                if not old or old[0] <= spend['date']: known[store] = (spend['date'], Decimal(str(line['quantity'])) * factor, line['cents'], False)
    return found


def cost(need, offer):
    _, size, cents, packs = offer
    return ceil(need / size) * cents if packs else round(need * cents / size)


def pack_sizes(data, measure):
    """How much is in one pack, from the own products."""
    out = {}
    for prod in data.get('shopping_products', []):
        size = measure(prod.get('quantity')) if prod.get('quantity') else None
        if size and size[0] in ('g', 'ml') and prod.get('name'): out.setdefault((ingredient_key(prod['name']), size[0]), size[1])
    return out


def costs(known, packs, item, measure):
    """What this item costs at every place that is known. '' stands for the latest price anywhere."""
    need = measure(item.get('quantity'))
    if not need: return {}
    name = ingredient_key(item['name']); out = {}
    # A receipt says "1 piece", the list says "500 g". Then a pack counts, with its size when the own products know it.
    if need[0] in ('g', 'ml'):
        count = ceil(need[1] / packs[name, need[0]]) if (name, need[0]) in packs else 1
        for unit in ('pack', 'piece'):
            for store, offer in known.get((name, unit), {}).items(): out[store] = cost(Decimal(count), offer)
    out.update({store: cost(need[1], offer) for store, offer in known.get((name, need[0]), {}).items()})
    return out


def item_prices(data, measure):
    """The latest known price of everything on the shopping lists, by item."""
    known = offers(data, measure) if data.get('shopping') else {}; out = {}
    if known:
        packs = pack_sizes(data, measure)
        for x in data['shopping']:
            found = costs(known, packs, x, measure)
            if '' in found: out[x['id']] = found['']
    return out


def basket(data, list_id, measure):
    """Everything in one shop, and what a second shop would save. Never more than two, nobody drives to five."""
    known = offers(data, measure); packs = pack_sizes(data, measure); names = {x['id']: x['name'] for x in data.get('shopping_stores', [])}
    items = []
    for x in data.get('shopping', []):
        if x.get('list_id', '') != list_id or x['done']: continue
        items.append({'name': x['name'], 'quantity': x.get('quantity', ''), 'at': {k: v for k, v in costs(known, packs, x, measure).items() if k in names}})
    shops = {k for x in items for k in x['at']}
    if not shops: return None
    def one(k): return {'items': sum(k in x['at'] for x in items), 'total': sum(x['at'].get(k, 0) for x in items)}
    # The home shop is the one that knows most of the list. With the same number the cheaper one wins.
    home = min(shops, key=lambda k: (-one(k)['items'], one(k)['total'], names[k]))
    def saved(k): return sum(max(0, x['at'][home] - x['at'][k]) for x in items if home in x['at'] and k in x['at'])
    second = max(sorted(shops - {home}, key=names.get), key=saved, default=None)
    if second is not None and not saved(second): second = None
    def part(k, rows): return {'store': names[k], 'total': sum(x['at'][k] for x in rows), 'items': [{'name': x['name'], 'quantity': x['quantity'], 'cents': x['at'][k]} for x in rows]}
    result = {'home': part(home, [x for x in items if home in x['at']]), 'count': len(items), 'split': None}
    if second is not None:
        there = [x for x in items if second in x['at'] and home in x['at'] and x['at'][second] < x['at'][home]]
        result['split'] = {'saving': saved(second), 'parts': [part(home, [x for x in items if home in x['at'] and x not in there]), part(second, there)]}
    return result
