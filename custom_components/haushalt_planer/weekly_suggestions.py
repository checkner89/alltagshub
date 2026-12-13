"""Read-only weekly meal drafts; allocate each known stock quantity only once."""
from collections import defaultdict
from datetime import timedelta
from fractions import Fraction
from .ingredients import UNITS, YIELD, parse_line
from .meals import meal_week, clean_servings
from .pantry import ingredient_key

def _requirements(recipe, servings, base_override=0):
    base = YIELD.fullmatch(recipe.get("yield", ""))
    original = int(base[1]) if base and 1 <= int(base[1]) <= 100 else base_override
    if type(original) is not int or not 1 <= original <= 100:
        return {}, 1
    scale = Fraction(round(servings * 6), original * 6)
    required = defaultdict(Fraction)
    unknown = 0
    for line in recipe.get("ingredients", "").splitlines():
        if not line.strip():
            continue
        parsed = parse_line(line)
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

def suggest_week(data, start, today, servings, slot="dinner", excluded_dates=None, reviews=None, allow_shopping=False):
    """Preserve existing meals, skip past/external dates, prefer distinct recipes."""
    if type(allow_shopping) is not bool:
        raise ValueError("Invalid shopping planning option")
    servings = clean_servings(servings)
    if slot not in ("lunch", "dinner"):
        raise ValueError("Invalid weekly meal slot")
    days = [(start + timedelta(days=n)).isoformat() for n in range(7)]
    if excluded_dates is None:
        excluded_dates = []
    if not isinstance(excluded_dates, list) or len(excluded_dates) > 7 or any(
        not isinstance(d, str) or d not in days for d in excluded_dates
    ):
        raise ValueError("Invalid excluded dates")
    stock = defaultdict(Fraction)
    stock_units = defaultdict(set)
    for item in data.get("pantry", []):
        name, unit = ingredient_key(item["name"]), item["unit"]
        canonical, factor = UNITS.get(unit, (unit, 1))
        stock_units[name].add(canonical)
        if unit in UNITS:
            stock[name, canonical] += Fraction(str(item["quantity"])) * factor
    # Stock with a date label within five days is used first (AH-028). Only the label date counts, no spoilage claims.
    soon = (today + timedelta(days=5)).isoformat()
    expiring = {}
    for item in data.get("pantry", []):
        expiry = item.get("expiry") or ""
        if isinstance(expiry, str) and expiry and expiry <= soon and Fraction(str(item.get("quantity", 0))) > 0:
            expiring.setdefault(ingredient_key(item["name"]), item["name"])
    recipes = {r["id"]: r for r in data.get("recipes", [])}
    rows = meal_week(data, start)
    occupied = {r["date"] for r in rows if r["slot"] == slot}
    used = {r["recipe_id"] for r in rows if r["recipe_id"]}
    planned = defaultdict(Fraction)
    unresolved = 0
    for row in rows:
        # Past meals are presumed already reflected in today's recorded stock.
        if row["date"] < today.isoformat():
            continue
        recipe = recipes.get(row["recipe_id"])
        if recipe is None:
            unresolved += 1
            continue
        requirements, unknown = _requirements(recipe, row["servings"], row.get("base_servings", 0))
        unresolved += int(bool(unknown))
        for key, quantity in requirements.items():
            planned[key] += quantity
    planned_units = _units(planned)
    for key, quantity in planned.items():
        stock[key] = max(Fraction(0), stock[key] - quantity)
    unresolved += sum(len(units) > 1 or bool(stock_units[name] - units)
                      for name, units in planned_units.items())
    reviews = reviews or {}
    candidates = []
    for rid, recipe in recipes.items():
        if rid in used or reviews.get(rid,{}).get("excluded"):
            continue
        req, unknown = _requirements(recipe, servings)
        if req:
            candidates.append((rid, recipe, req, int(unknown), _units(req)))
    suggestions = []
    unfilled = []
    for day in days:
        if day < today.isoformat() or day in occupied or day in excluded_dates:
            continue
        best = None
        for rid, recipe, req, unknown, units in candidates:
            if rid in used:
                continue
            covered = missing = 0
            uncertain = unknown
            for key, quantity in req.items():
                name, unit = key
                if len(units[name]) > 1 or (stock_units[name] | planned_units[name]) - {unit}:
                    uncertain += 1
                elif stock[key] >= quantity:
                    covered += 1
                else:
                    missing += 1
            if not covered and (not allow_shopping or not missing):
                continue
            review = reviews.get(rid,{})
            uses = sorted({expiring[name] for name, _ in req if name in expiring and stock[name, _] > 0})
            score = (bool(review.get("disliked")), -len(uses), -Fraction(covered, covered + missing + uncertain), uncertain, -review.get("preferred",0),
                     missing, -covered, recipe["title"].casefold(), rid)
            if best is None or score < best[0]:
                best = (score, rid, recipe, req, units, covered, missing, uncertain, uses)
        if best is None:
            unfilled.append(day)
            continue
        _, rid, recipe, req, units, covered, missing, uncertain, uses = best
        used.add(rid)
        for key, quantity in req.items():
            stock[key] = max(Fraction(0), stock[key] - quantity)
        for name, unit_set in units.items():
            planned_units[name].update(unit_set)
        suggestions.append({"date": day, "slot": slot, "servings": servings,
                            "recipe_id": rid, "title": recipe["title"],
                            "covered": covered, "missing": missing, "unknown": uncertain,
                            "diet_review": bool(reviews.get(rid,{}).get("review")),
                            "disliked": bool(reviews.get(rid,{}).get("disliked")),
                            "shopping_only": covered == 0,
                            "preference_matches": reviews.get(rid,{}).get("preferred",0),
                            "uses_expiring": uses[:5]})
    return {"items": suggestions, "unfilled": unfilled, "unresolved_meals": unresolved,
            "week": start.isoformat()}
