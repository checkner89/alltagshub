"""Validate storage before startup writes. None is HA's missing-store signal."""


def checked(value, factory, valid, name):
    if value is None:
        return factory()
    if not isinstance(value, dict) or not valid(value):
        raise ValueError(f"Invalid Alltagshub {name} store. Preserve the file and restore a verified backup before retrying.")
    return value


def household(data):
    return (isinstance(data.get("people"), list) and isinstance(data.get("tasks"), list)
            and isinstance(data.get("weeks"), dict) and isinstance(data.get("settings", {}), dict)
            and type(data.get("revision", 0)) is int)


def private(data):
    for group in ("books", "profiles"):
        records = data.get(group, {})
        if not isinstance(records, dict):
            return False
        for key, row in records.items():
            if not isinstance(row, dict) or row.get("id") != key or not isinstance(row.get("owner"), str) or not row["owner"]:
                return False
            if not isinstance(row.get("members", []), list):
                return False
            if not isinstance(row.get("entries" if group=="books" else "events", {}), dict):
                return False
    return True


def calendars(data):
    if type(data.get("schema")) is not int or data["schema"] != 1 or not isinstance(data.get("rules"), list):
        return False
    for rule in data["rules"]:
        if not isinstance(rule, dict) or rule.get("scope") not in ("calendar", "event"):
            return False
        if not all(isinstance(rule.get(k), str) and rule[k] for k in ("owner", "calendar", "id")):
            return False
        if not isinstance(rule.get("hide"), list) or not rule["hide"] or not all(isinstance(x, str) and x for x in rule["hide"]):
            return False
        if not all(isinstance(rule.get(k), str) for k in ("title", "uid")):
            return False
        if rule["scope"] == "event" and not (rule["uid"] or rule["title"].strip()):
            return False
    return True
