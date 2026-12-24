"""Health checks shared by HA diagnostics and HA repair issues.

Only counts, versions and entity ids that the household configured. No titles, names, notes,
amounts or private records leave this module.
"""

import json
from pathlib import Path

# The manifest is the only place that holds the version.
VERSION = json.loads(Path(__file__).with_name("manifest.json").read_text(encoding="utf-8"))["version"]


def _missing(states, entity):
    return bool(entity) and states(entity) is None


def problems(states, data):
    """Return {issue_id: placeholders} for settings that point to entities HA no longer has."""
    settings = data.get("settings", {})
    found = {}
    for key in ("ai_text_entity", "ai_image_entity"):
        entity = settings.get(key, "")
        if settings.get("ai_enabled") and _missing(states, entity):
            found["ai_entity_missing_" + key.split("_")[1]] = {"entity": entity}
    collection = settings.get("collection", {})
    if collection.get("enabled") and _missing(states, collection.get("calendar", "")):
        found["collection_calendar_missing"] = {"entity": collection["calendar"]}
    devices = sorted({t.get(key, {}).get("entity", "") for t in data.get("tasks", []) for key in ("device","create_trigger")} - {""})
    gone = [e for e in devices if _missing(states, e)]
    if gone:
        found["device_link_missing"] = {"entity": ", ".join(gone[:5]), "count": str(len(gone))}
    return found


def health_report(hass, data, private=None):
    states = hass.states.get
    weeks = data.get("weeks", {})
    return {
        "version": VERSION,
        "storage_revision": data.get("revision"),
        "counts": {
            "people": len(data.get("people", [])), "tasks": len(data.get("tasks", [])),
            "weeks": len(weeks), "week_rows": sum(len(v) for v in weeks.values()),
            "recipes": len(data.get("recipes", [])), "meals": len(data.get("meals", [])),
            "shopping": len(data.get("shopping", [])), "pantry": len(data.get("pantry", [])),
            "pantry_history": len(data.get("pantry_history", [])), "maintenance": len(data.get("maintenance", [])),
            "inventory": len(data.get("inventory", [])),
            "private_profiles": len((private or {}).get("profiles", {})), "private_books": len((private or {}).get("books", {})),
        },
        "modules": {k: v for k, v in data.get("settings", {}).items() if k.endswith("_enabled") and isinstance(v, bool)},
        "problems": sorted(problems(states, data)),
    }
