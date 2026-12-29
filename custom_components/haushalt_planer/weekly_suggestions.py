"""Read-only weekly meal drafts; allocate each known stock quantity only once."""
from collections import defaultdict, Counter
from datetime import date,timedelta
from fractions import Fraction
from math import ceil
from .ingredients import UNITS, recipe_base, recipe_ingredients
from .meals import meal_week, clean_servings, SLOTS, cooking_servings
from .planner import on_vacation
from .kitchen_foods import food_resolver
from .kitchen_recipe import season_rank
from .recipe_library import recipe_minutes, key as label_key
from .pantry import ingredient_key

def _requirements(recipe, servings, base_override=0,resolve=lambda name,food_id='':name):
    original = recipe_base(recipe) or base_override
    if type(original) is not int or not 1 <= original <= 100:
        return {}, 1
    scale = Fraction(round(servings * 6), original * 6)
    required = defaultdict(Fraction)
    unknown = 0
    for line, parsed in recipe_ingredients(recipe,resolve):
        if parsed is None:
            unknown += 1
            continue
        name, unit, quantity = parsed
        required[ingredient_key(name), unit] += Fraction(quantity) * scale
    return required, unknown or (not required)

def _units(required):
    result = defaultdict(set)
    for name, unit in required:
        result[name].add(unit)
    return result

def clean_rules(value):
    if value is None: return {}
    if not isinstance(value,dict) or set(value)-{'max_minutes','max_repeats','avoid_recent_days','weekdays','budget_cents','diner_ids','fixed_drafts','avoid_drafts'}:
        raise ValueError('Invalid planning rules')
    for k,low,high in (('max_minutes',0,1440),('max_repeats',1,7),('avoid_recent_days',0,30),('budget_cents',0,100000000)):
        if k in value and (type(value[k]) is not int or not low<=value[k]<=high):
            raise ValueError('Invalid planning rule')
    diners=value.get('diner_ids',[])
    if not isinstance(diners,list) or len(diners)>30 or any(not isinstance(x,str) or not x or len(x)>100 for x in diners): raise ValueError('Invalid diner selection')
    days=value.get('weekdays',{})
    if not isinstance(days,dict) or set(days)-{str(i) for i in range(7)}:
        raise ValueError('Invalid weekday rules')
    for row in days.values():
        if not isinstance(row,dict) or set(row)-{'max_minutes','tag'}:
            raise ValueError('Invalid weekday rule')
        if 'max_minutes' in row and (type(row['max_minutes']) is not int or not 0<=row['max_minutes']<=1440):
            raise ValueError('Invalid weekday duration')
        if 'tag' in row and (not isinstance(row['tag'],str) or len(row['tag'])>100):
            raise ValueError('Invalid weekday tag')
    for field in ('fixed_drafts','avoid_drafts'):
        rows=value.get(field,{})
        if not isinstance(rows,dict) or len(rows)>7 or any(not isinstance(day,str) or len(day)!=10 or not isinstance(rid,str) or not rid or len(rid)>100 for day,rid in rows.items()):
            raise ValueError('Invalid draft preferences')
    return value

def recipe_cost(recipe, servings, base_override=0):
    cents=recipe.get('estimated_cost_cents')
    if type(cents) is not int or cents<=0: return None
    original=recipe_base(recipe) or base_override
    if type(original) is not int or not 1<=original<=100: return None
    return ceil(Fraction(cents*round(servings*6),original*6))

def suggest_week(data, start, today, servings, slot="dinner", excluded_dates=None, reviews=None, allow_shopping=False, rules=None):
    """Preserve existing meals, skip past/external dates, prefer distinct recipes."""
    if type(allow_shopping) is not bool:
        raise ValueError("Invalid shopping planning option")
    servings = clean_servings(servings)
    rules=clean_rules(rules)
    if slot not in SLOTS:
        raise ValueError("Invalid weekly meal slot")
    days = [(start + timedelta(days=n)).isoformat() for n in range(7)]
    if excluded_dates is None:
        excluded_dates = []
    if not isinstance(excluded_dates, list) or len(excluded_dates) > 7 or any(
        not isinstance(d, str) or d not in days for d in excluded_dates
    ):
        raise ValueError("Invalid excluded dates")
    fixed=rules.get('fixed_drafts',{})
    avoid=rules.get('avoid_drafts',{})
    if not set(fixed)<=set(days) or not set(avoid)<=set(days) or set(fixed)&set(avoid):
        raise ValueError('Invalid draft dates')
    resolve=food_resolver(data)
    stock = defaultdict(list)
    stock_units = defaultdict(set)
    for item in data.get("pantry", []):
        name, unit = ingredient_key(resolve(item["name"])), item["unit"]
        canonical, factor = UNITS.get(unit, (unit, 1))
        expiry = item.get("expiry") or "9999-12-31"
        quantity = Fraction(str(item["quantity"])) * factor
        if expiry < today.isoformat() or quantity <= 0: continue
        stock_units[name].add(canonical)
        if unit in UNITS:
            stock[name, canonical].append([expiry, quantity])
    for lots in stock.values():
        lots.sort(key=lambda lot: lot[0])

    def available(key, day):
        return sum((qty for expiry, qty in stock[key] if expiry >= day), Fraction(0))

    def reserve(key, quantity, day):
        # FEFO among lots whose recorded date has not passed on the meal day.
        for lot in stock[key]:
            if lot[0] < day or quantity <= 0: continue
            take = min(lot[1], quantity)
            lot[1] -= take
            quantity -= take
    # Stock with a date label within five days is used first (AH-028). Only the label date counts, no spoilage claims.
    soon = (today + timedelta(days=5)).isoformat()
    expiring = {}
    for item in data.get("pantry", []):
        expiry = item.get("expiry") or ""
        if isinstance(expiry, str) and expiry and today.isoformat() <= expiry <= soon and Fraction(str(item.get("quantity", 0))) > 0:
            expiring.setdefault(ingredient_key(resolve(item["name"])), item["name"])
    recipes = {r["id"]: r for r in data.get("recipes", [])}
    rows = meal_week(data, start)
    people={x['id']:x for x in data.get('people',[])}
    diner_ids=list(dict.fromkeys(rules.get('diner_ids',[])))
    if not set(diner_ids)<=people.keys(): raise ValueError('Unknown diner')
    budget=rules.get('budget_cents',0)
    existing_cost=0; unknown_cost=0; proposed_cost=0
    if budget:
        for row in rows:
            if row.get('leftover_source_id'): continue
            cost=recipe_cost(recipes.get(row['recipe_id'],{}),cooking_servings(row),row.get('base_servings',0))
            if cost is None: unknown_cost+=1
            else: existing_cost+=cost
    occupied = {r["date"] for r in rows if r["slot"] == slot}
    # Reserve locked meals before all replaceable days, without writing records.
    for day,rid in fixed.items():
        if rid not in recipes or day<today.isoformat() or day in occupied or day in excluded_dates or on_vacation(data,date.fromisoformat(day)) or any(any(a['start']<=day<=a['end'] for a in people[x].get('absences',[])) for x in diner_ids):
            raise ValueError('A locked meal is no longer available')
    used = Counter(r["recipe_id"] for r in rows if r["recipe_id"])
    repeat_limit=rules.get('max_repeats',1)
    recent_cutoff=(today-timedelta(days=rules.get('avoid_recent_days',0))).isoformat()
    recent={r.get('recipe_id') for r in data.get('meals',[]) if recent_cutoff<=r['date']<today.isoformat()}
    if rules.get('avoid_recent_days'):
        recent.update(rid for rid,r in recipes.items() if any(recent_cutoff<=d<=today.isoformat() for d in r.get('cooked_dates',[])))
    planned = defaultdict(Fraction)
    unresolved = 0
    for row in sorted(rows, key=lambda row: row["date"]):
        # Past meals are presumed already reflected in today's recorded stock.
        if row["date"] < today.isoformat() or row.get("leftover_source_id"):
            continue
        recipe = recipes.get(row["recipe_id"])
        if recipe is None:
            unresolved += 1
            continue
        requirements, unknown = _requirements(recipe, cooking_servings(row), row.get("base_servings", 0),resolve)
        unresolved += int(bool(unknown))
        for key, quantity in requirements.items():
            planned[key] += quantity
            reserve(key, quantity, row["date"])
    planned_units = _units(planned)
    unresolved += sum(len(units) > 1 or bool(stock_units[name] - units)
                      for name, units in planned_units.items())
    reviews = reviews or {}
    candidates = []
    for rid, recipe in recipes.items():
        if used[rid]>=repeat_limit or (rules.get("avoid_recent_days") and rid in recent) or reviews.get(rid,{}).get("excluded"):
            continue
        req, unknown = _requirements(recipe, servings,resolve=resolve)
        if req:
            candidates.append((rid, recipe, req, int(unknown), _units(req)))
    votes = Counter(data.get('menu_votes',{}).get(start.isoformat(),{}).values())
    suggestions = []
    unfilled = []
    vacation_days=[]; absence_days=[]
    for day in sorted(days,key=lambda d:(d not in fixed,d)):
        if day < today.isoformat() or day in occupied or day in excluded_dates:
            continue
        when=date.fromisoformat(day)
        if any(any(a['start']<=day<=a['end'] for a in people[x].get('absences',[])) for x in diner_ids):
            absence_days.append(day); continue
        if on_vacation(data,when):
            vacation_days.append(day); continue
        rule=rules.get('weekdays',{}).get(str(when.weekday()),{})
        max_minutes=rule.get('max_minutes') or rules.get('max_minutes',0)
        best = None
        for rid, recipe, req, unknown, units in candidates:
            if day in fixed and rid!=fixed[day]: continue
            if used[rid]>=repeat_limit:
                continue
            if max_minutes and ((duration:=recipe_minutes(recipe)) is None or duration>max_minutes): continue
            if rule.get('tag') and not any(label_key(x)==label_key(rule['tag']) for x in recipe.get('tags',[])): continue
            cost=recipe_cost(recipe,servings)
            if budget and (cost is None or unknown_cost or existing_cost+proposed_cost+cost>budget): continue
            covered = missing = 0
            uncertain = unknown
            for key, quantity in req.items():
                name, unit = key
                if len(units[name]) > 1 or (stock_units[name] | planned_units[name]) - {unit}:
                    uncertain += 1
                elif available(key, day) >= quantity:
                    covered += 1
                else:
                    missing += 1
            if not covered and (not allow_shopping or not missing):
                continue
            review = reviews.get(rid,{})
            uses = sorted({expiring[name] for name, unit in req if name in expiring and len(units[name]) == 1 and not (stock_units[name] | planned_units[name]) - {unit} and any(day <= expiry <= soon and qty > 0 for expiry, qty in stock[name, unit])})
            share = Fraction(covered, covered + missing + uncertain)
            # Every day counts for itself, also in a week over the end of a month. Quarters of coverage count as equal, then the season decides.
            score = (bool(review.get("disliked")), rid==avoid.get(day), -len(uses), -votes[rid], -int(share*4), season_rank(recipe, when), -share, uncertain, -review.get("preferred",0),
                     missing, -covered, recipe["title"].casefold(), rid)
            if best is None or score < best[0]:
                best = (score, rid, recipe, req, units, covered, missing, uncertain, uses)
        if best is None:
            if day in fixed: raise ValueError('A locked meal no longer fits the planning rules or stock')
            unfilled.append(day)
            continue
        _, rid, recipe, req, units, covered, missing, uncertain, uses = best
        used[rid]+=1
        cost=recipe_cost(recipe,servings)
        if cost is not None: proposed_cost+=cost
        for key, quantity in req.items():
            if len(units[key[0]]) == 1 and not (stock_units[key[0]] | planned_units[key[0]]) - {key[1]}:
                reserve(key, quantity, day)
        for name, unit_set in units.items():
            planned_units[name].update(unit_set)
        suggestions.append({"date": day, "slot": slot, "servings": servings,
                            "recipe_id": rid, "title": recipe["title"], "estimated_cost_cents":cost, "diners":diner_ids,
                            "covered": covered, "missing": missing, "unknown": uncertain,
                            "diet_review": bool(reviews.get(rid,{}).get("review")),
                            "allergen_review":bool(reviews.get(rid,{}).get("allergen_review")),
                            "disliked": bool(reviews.get(rid,{}).get("disliked")),
                            "shopping_only": covered == 0,
                            "preference_matches": reviews.get(rid,{}).get("preferred",0),
                            **({"season_months": recipe["season_months"], "in_season": season_rank(recipe, date.fromisoformat(day)) == 0} if recipe.get("season_months") else {}),
                            "uses_expiring": uses[:5]})
    suggestions.sort(key=lambda r:r["date"])
    return {"items": suggestions, "fixed_dates": sorted(fixed), "unfilled": unfilled, "unresolved_meals": unresolved,
            "week": start.isoformat(), "vacation_days":vacation_days, "absence_days":absence_days, "budget_cents":budget, "existing_cost_cents":existing_cost, "proposed_cost_cents":proposed_cost, "unknown_cost_meals":unknown_cost}
