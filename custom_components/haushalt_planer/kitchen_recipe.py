"""Validated optional kitchen metadata. Legacy text remains a portable projection."""
from datetime import date
from decimal import Decimal, InvalidOperation
import re

NUTRIENTS = ('calories_kcal', 'protein_g', 'carbohydrate_g', 'fat_g', 'fiber_g', 'sugar_g', 'salt_g')
MAX_ROWS = 200
ALLERGENS = ('gluten','crustaceans','eggs','fish','peanuts','soy','milk','nuts','celery','mustard','sesame','sulphites','lupin','molluscs')

def clean_allergen_codes(value):
    if not isinstance(value,list) or len(value)>len(ALLERGENS) or any(not isinstance(x,str) or x not in ALLERGENS for x in value):
        raise ValueError('Invalid allergen codes')
    return [x for x in ALLERGENS if x in value]


def _text(value, limit, required=False):
    if not isinstance(value, str) or len(value) > limit or any(c in value for c in '\r\n\0'):
        raise ValueError('Invalid kitchen field')
    value = value.strip()
    if required and not value:
        raise ValueError('Ingredient name required')
    return value

def _labels(value):
    if not isinstance(value, list) or len(value) > 30:
        raise ValueError('Invalid kitchen labels')
    return list(dict.fromkeys(x for raw in value if (x := _text(raw, 100))))

def quantity(value, allow_zero=False):
    """Explicit decimal field, not a heuristic interpretation of free text."""
    if not isinstance(value, str) or len(value) > 20:
        raise ValueError('Invalid ingredient quantity')
    value = value.strip().replace(',', '.')
    if not value:
        return ''
    if not re.fullmatch(r'\d{1,7}(?:\.\d{1,6})?', value):
        raise ValueError('Use a decimal quantity without grouping')
    try:
        n = Decimal(value)
    except InvalidOperation as err:
        raise ValueError('Invalid ingredient quantity') from err
    if not (0 <= n <= 1000000 if allow_zero else 0 < n <= 1000000):
        raise ValueError('Ingredient quantity out of range')
    return format(n.normalize(), 'f')

def clean_rows(value, step_count):
    if not isinstance(value, list) or len(value) > MAX_ROWS:
        raise ValueError('Too many structured ingredients')
    rows = []
    for row in value:
        if not isinstance(row, dict):
            raise ValueError('Invalid ingredient row')
        name = _text(row.get('name', ''), 120, True)
        qty = quantity(row.get('quantity', ''))
        unit = _text(row.get('unit', ''), 30)
        steps = row.get('steps', [])
        if not isinstance(steps, list) or len(steps) > 30 or any(type(x) is not int or not 1 <= x <= step_count for x in steps):
            raise ValueError('Ingredient refers to a missing cooking step')
        out = {'name': name, 'quantity': qty, 'unit': unit,
               'group': _text(row.get('group', ''), 100),
               'note': _text(row.get('note', ''), 300),
               'alternative': _text(row.get('alternative', ''), 120),
               'steps': sorted(set(steps))}
        if row.get('food_id'):
            out['food_id']=_text(row['food_id'],100,True)
        for flag in ('optional', 'pantry_staple'):
            v = row.get(flag, False)
            if type(v) is not bool:
                raise ValueError('Invalid ingredient flag')
            out[flag] = v
        rows.append(out)
    return rows

def project_ingredients(rows):
    """Keep human-readable text for old clients and recipe exchange formats."""
    result = []
    for row in rows:
        line = ' '.join(x for x in (row['quantity'], row['unit'], row['name']) if x)
        extras = [x for x in (row['group'], row['note'], ('Alternative: ' + row['alternative']) if row['alternative'] else '', 'optional' if row['optional'] else '', 'Grundvorrat / staple' if row['pantry_staple'] else '') if x]
        result.append(line + (' (' + '; '.join(extras) + ')' if extras else ''))
    text = '\n'.join(result)
    if len(text) > 16000:
        raise ValueError('Ingredient text is too long')
    return text

HA_LINK_FIELDS = {'ha_device_links': frozenset(('sensor','binary_sensor','switch','climate','number','select','fan','light','water_heater','button')), 'ha_recipe_actions': frozenset(('script','automation'))}

def clean_ha_links(value, field):
    if not isinstance(value,list) or len(value)>10: raise ValueError('Invalid HA links')
    rows=[]; seen=set()
    for row in value:
        if not isinstance(row,dict): raise ValueError('Invalid HA link')
        entity=_text(row.get('entity_id',''),200,True)
        if not re.fullmatch(r'[a-z0-9_]+\.[a-z0-9_]+',entity) or entity.split('.')[0] not in HA_LINK_FIELDS[field] or entity in seen: raise ValueError('Invalid or duplicate HA entity')
        rows.append({'entity_id':entity,'label':_text(row.get('label',''),120,True)})
        seen.add(entity)
    return rows

def recipe_ha_action(recipe, entity, confirmed):
    if confirmed is not True or not any(r['entity_id']==entity for r in clean_ha_links(recipe.get('ha_recipe_actions',[]),'ha_recipe_actions')): raise ValueError('Configured action and confirmation required')
    domain=entity.split('.')[0]
    return domain, 'turn_on' if domain=='script' else 'trigger', {'entity_id':entity, **({'skip_condition':False} if domain=='automation' else {})}

def clean_season(value):
    """The months a recipe has its season in, as whole numbers in order. Nothing chosen means all year."""
    if not isinstance(value,list) or len(value)>24 or any(type(x) is not int or not 1<=x<=12 for x in value):
        raise ValueError('Invalid recipe season')
    return sorted(set(value))

def season_day(value):
    """The day a meal is planned for, or None when nobody named one."""
    if value in (None,''): return None
    if not isinstance(value,str) or len(value)!=10: raise ValueError('Invalid meal date')
    day=date.fromisoformat(value)
    if day.isoformat()!=value: raise ValueError('Invalid meal date')
    return day

def season_rank(recipe,day):
    """0 in season on this day, 1 all year or unknown, 2 outside its season."""
    months=recipe.get('season_months') or ()
    return 1 if day is None or not months or len(months)==12 else 0 if day.month in months else 2

def clean_kitchen_fields(value, out):
    """Only add present optional fields, so older backups/imports remain readable."""
    for field in HA_LINK_FIELDS:
        if field in value: out[field]=clean_ha_links(value[field],field)
    for name in ('tags', 'cookbooks', 'tools'):
        if name in value:
            out[name] = _labels(value[name])
    if 'season_months' in value: out['season_months']=clean_season(value['season_months'])
    if 'estimated_cost_cents' in value:
        cents=value['estimated_cost_cents']
        if type(cents) is not int or not 0<=cents<=100000000: raise ValueError('Invalid estimated recipe cost')
        out['estimated_cost_cents']=cents
    if 'rating' in value:
        rating = value['rating']
        if type(rating) is not int or not 0 <= rating <= 5:
            raise ValueError('Rating must be 0–5')
        out['rating'] = rating
    if 'ingredient_rows' in value:
        steps = sum(bool(x.strip()) for x in out.get('instructions', '').splitlines())
        rows = clean_rows(value['ingredient_rows'], steps)
        out['ingredient_rows'] = rows
        if rows:
            out['ingredients'] = project_ingredients(rows)
    if 'household_comment' in value:
        out['household_comment']=_text(value['household_comment'],1000)
    if 'allergens' in value:
        raw=value['allergens']
        if not isinstance(raw,dict) or set(raw)-{'contains','may_contain','source'}: raise ValueError('Invalid allergen declaration')
        contains=clean_allergen_codes(raw.get('contains',[])); traces=clean_allergen_codes(raw.get('may_contain',[]))
        source=_text(raw.get('source',''),300)
        out['allergens']={'contains':contains,'may_contain':[x for x in traces if x not in contains],'source':source}
    if 'nutrition_source' in value:
        source=value['nutrition_source']
        if not isinstance(source,dict) or set(source)-{'kind','reference'} or source.get('kind') not in ('unknown','estimate','label','recipe_source'):
            raise ValueError('Invalid nutrition source')
        out['nutrition_source']={'kind':source['kind'],'reference':_text(source.get('reference',''),300)}
    if 'nutrition_values' in value:
        raw = value['nutrition_values']
        if not isinstance(raw, dict) or set(raw) - set(NUTRIENTS):
            raise ValueError('Invalid nutrition fields')
        out['nutrition_values'] = {k: quantity(v, allow_zero=True) for k, v in raw.items() if v != ''}
    if 'step_details' in value:
        raw=value['step_details']
        steps=sum(bool(x.strip()) for x in out.get('instructions','').splitlines())
        if not isinstance(raw,list) or len(raw)>200: raise ValueError('Invalid cooking step details')
        details=[]; seen=set()
        for row in raw:
            if not isinstance(row,dict): raise ValueError('Invalid step detail')
            step=row.get('step')
            if type(step) is not int or not 1<=step<=steps or step in seen: raise ValueError('Invalid step number')
            image=row.get('image',-1)
            if type(image) is not int or not -1<=image<=9: raise ValueError('Invalid step image')
            note=_text(row.get('note',''),500)
            if note or image>=0: details.append({'step':step,'note':note,'image':image})
            seen.add(step)
        out['step_details']=details
    if 'cooked_dates' in value:
        raw = value['cooked_dates']
        if not isinstance(raw, list) or len(raw) > 365:
            raise ValueError('Invalid cooking history')
        for d in raw:
            if not isinstance(d, str) or len(d) != 10 or date.fromisoformat(d).isoformat() != d:
                raise ValueError('Invalid cooking date')
        out['cooked_dates'] = sorted(set(raw), reverse=True)

def preserve_or_clear_rows(current, out):
    """A legacy text-only edit must not leave a stale structured ingredient source."""
    if current and current.get('ingredient_rows') and 'ingredient_rows' not in out:
        if out.get('ingredients') != current.get('ingredients'):
            out['ingredient_rows'] = []
        else:
            steps = sum(bool(x.strip()) for x in out.get('instructions', '').splitlines())
            out['ingredient_rows'] = clean_rows(current['ingredient_rows'], steps)
