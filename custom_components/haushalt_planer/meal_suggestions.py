"""Read-only, deterministic pantry recommendations for a single meal.

Quantities are compared only for the selected serving count, not reserved.
Unparsed ingredients and incompatible units are explicitly unknown.
"""
from collections import defaultdict
from decimal import Decimal
from .ingredients import UNITS, recipe_base, recipe_ingredients
from .pantry import ingredient_key
from .meals import clean_servings
from .kitchen_foods import food_resolver
from .kitchen_recipe import season_day, season_rank

def suggest_recipes(data, servings, limit=8, day=None):
    """With the day of the meal, recipes in season come first among those the pantry covers about equally well."""
    servings = clean_servings(servings)
    day = season_day(day)
    if type(limit) is not int or not 1 <= limit <= 20:
        raise ValueError("Invalid suggestion limit")
    resolve=food_resolver(data)
    stock = defaultdict(Decimal)
    stock_units = defaultdict(set)
    for item in data.get("pantry", []):
        if item.get("owner"): continue  # belongs to one person, not to the shared meal
        name = ingredient_key(resolve(item["name"]))
        unit = item["unit"]
        canonical, factor = UNITS.get(unit, (unit, 1))
        stock_units[name].add(canonical)
        if unit in UNITS:
            stock[name, canonical] += Decimal(str(item["quantity"])) * factor
    results = []
    for recipe in data.get("recipes", []):
        base = recipe_base(recipe)
        if not base:
            continue
        required = defaultdict(Decimal)
        unknown = 0
        scale = Decimal(round(servings * 6)) / Decimal(base * 6)
        for line, parsed in recipe_ingredients(recipe,resolve):
            if not parsed:
                unknown += 1
                continue
            name, unit, quantity = parsed
            required[ingredient_key(name), unit] += quantity * scale
        if not required:
            continue
        recipe_units = defaultdict(set)
        for name, unit in required:
            recipe_units[name].add(unit)
        covered = missing = 0
        for (name, unit), quantity in required.items():
            if len(recipe_units[name]) > 1 or stock_units[name] - {unit}:
                unknown += 1
            elif stock[name, unit] >= quantity:
                covered += 1
            else:
                missing += 1
        if not covered:
            continue
        row = {"id": recipe["id"], "title": recipe["title"],
               "yield": recipe["yield"], "covered": covered,
               "missing": missing, "unknown": unknown}
        if day and recipe.get("season_months"): row.update(season_months=recipe["season_months"], in_season=season_rank(recipe, day) == 0)
        results.append((season_rank(recipe, day), row))
    share = lambda r: Decimal(r["covered"]) / (r["covered"] + r["missing"] + r["unknown"])
    # Quarters of coverage count as equal, then the season decides. Without any season this is the plain order by coverage.
    results = [r for _, r in sorted(results, key=lambda x: (-int(share(x[1]) * 4), x[0], -share(x[1]),
                                x[1]["unknown"], x[1]["missing"], -x[1]["covered"], x[1]["title"].casefold(), x[1]["id"]))]
    return results[:limit]
