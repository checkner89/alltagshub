"""Small, read-only Lovelace projections. Never return raw household records."""
from copy import deepcopy

from .maintenance import maintenance_summary
from .meals import meal_week
from .pantry import pantry_view
from .planner import ensure, monday, on_vacation, overdue_tasks, preferences, visible_rows

VIEWS = frozenset(("tasks", "calendar", "meals", "shopping", "progress", "pantry", "maintenance", "family"))


def fields(row, *names):
    return {key: row.get(key, "") for key in names}


def card_data(data, today, person, views, calendars):
    """Run on a worker against the published copy-on-write data."""
    if (not isinstance(views, list) or not 1 <= len(views) <= len(VIEWS)
            or any(not isinstance(view, str) or view not in VIEWS for view in views)):
        raise ValueError("Invalid card selection")
    stamp = today.isoformat()
    result = {"today": stamp}
    prefs = preferences(data)
    if "calendar" in views:
        result["calendar"] = list(calendars)
    if {"tasks", "progress", "family"}.intersection(views):
        week = monday(today).isoformat()
        if week not in data["weeks"]:
            data = deepcopy(data)
            ensure(data, today)
        rows = [r for r in visible_rows(data, data["weeks"][week]) if not r.get("skipped")]
        if "tasks" in views:
            result["linked"] = bool(person)
            overdue = [r for r in overdue_tasks(data, today) if r["date"] < week] if person else []
            mine = [fields(r, "name", "date", "done") for r in overdue + rows
                    if person and r.get("person") == person]
            result["tasks"] = sorted(mine, key=lambda x: (x["done"], x["date"], x["name"]))
        if "progress" in views:
            result["progress"] = {"done": sum(bool(r["done"]) for r in rows), "total": len(rows)}
        if "family" in views or "progress" in views:
            away = on_vacation(data, today)
            members = []
            for member in data["people"]:
                assigned = [r for r in rows if r.get("person") == member["id"]]
                item = {"name": member["name"], "done": sum(bool(r["done"]) for r in assigned),
                        "total": len(assigned)}
                if "family" in views:
                    item["open_today"] = sum(not r["done"] and r["date"] == stamp for r in assigned)
                    item["away"] = away or any(a["start"] <= stamp <= a["end"] for a in member.get("absences", []))
                members.append(item)
            result["members"] = members
    if "meals" in views and prefs["meals_enabled"]:
        result["meals"] = [fields(r, "date", "title", "slot") for r in meal_week(data, today)]
    if "shopping" in views and prefs["shopping_enabled"]:
        result["shopping"] = [fields(r, "name", "quantity", "done", "list_id") for r in data.get("shopping", [])]
        result["lists"] = [fields(r, "id", "name") for r in data.get("shopping_lists", [])]
    if "pantry" in views and prefs["pantry_enabled"]:
        result["pantry"] = [
            {**fields(r, "name", "quantity", "unit", "expiry"), "low": r["stock_quantity"] < r.get("minimum", 0)}
            for r in pantry_view(data, today)
        ]
    if "maintenance" in views and prefs["maintenance_enabled"]:
        result["maintenance"] = [fields(r, "name", "room_name", "due", "status")
                                 for r in maintenance_summary(data, today)
                                 if r["status"] not in ("archived", "completed")]
    return result
