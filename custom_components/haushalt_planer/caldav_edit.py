"""Change and delete events in CalDAV calendars such as Apple iCloud.

Home Assistant's CalDAV calendars can only create events. The connection itself can do more, so an event is
fetched again, only the edited fields are replaced and it is sent back. Everything else in it stays as it was:
reminders, attachments, links. Series and events with invited people are left to the calendar app.
"""
from datetime import datetime, timedelta


class CannotEdit(Exception):
    """The event exists, but this must be done in the calendar app. `reason` is series, people or gone."""

    def __init__(self, reason):
        super().__init__(reason)
        self.reason = reason


def calendar_of(entity):
    """The CalDAV collection behind a calendar entity, or None for every other kind of calendar."""
    if getattr(getattr(entity, "platform", None), "platform_name", "") != "caldav":
        return None
    calendar = getattr(getattr(entity, "coordinator", None), "calendar", None)
    return calendar if callable(getattr(calendar, "search", None)) else None


def day_of(value):
    return value.date() if isinstance(value, datetime) else value


def plain_event(calendar_data):
    """The one event in this file, if it is neither a series nor an invitation."""
    events = list(calendar_data.walk("VEVENT"))
    if len(events) != 1 or any(key in events[0] for key in ("RRULE", "RDATE", "RECURRENCE-ID")):
        raise CannotEdit("series")
    if "ATTENDEE" in events[0]:
        raise CannotEdit("people")
    return events[0]


def describe_zone(calendar_data, part):
    """A time zone that is new in this file needs its rules in there as well."""
    from icalendar import Timezone

    name = part["DTSTART"].params.get("TZID")
    known = {str(zone.get("TZID", "")) for zone in calendar_data.walk("VTIMEZONE")}
    if name and name not in known and hasattr(Timezone, "from_tzid"):
        calendar_data.subcomponents.insert(0, Timezone.from_tzid(name))


def replace_fields(calendar_data, event, now):
    """Put the edited fields into the event. An unchanged field keeps its exact original form."""
    part = plain_event(calendar_data)
    for key in ("summary", "description", "location"):
        old = str(part.get(key, ""))
        new = event.get(key, "")
        if old.strip() == new.strip():
            continue
        part.pop(key, None)
        if new:
            part.add(key, new)
    start = part["DTSTART"].dt
    if "DTEND" in part:
        end = part["DTEND"].dt
    elif "DURATION" in part:
        end = start + part["DURATION"].dt
    else:
        end = start + timedelta(days=1) if not isinstance(start, datetime) else start
    if start != event["dtstart"] or end != event["dtend"] or type(start) is not type(event["dtstart"]):
        for key, value in (("DTSTART", event["dtstart"]), ("DTEND", event["dtend"])):
            old = part[key].dt if key in part else start
            # The time zone the event was written in stays, so its definition in the file still fits.
            if isinstance(value, datetime) and isinstance(old, datetime) and old.tzinfo:
                value = value.astimezone(old.tzinfo)
            part.pop(key, None)
            part.add(key, value)
        part.pop("DURATION", None)
        describe_zone(calendar_data, part)
    for key in ("DTSTAMP", "LAST-MODIFIED"):
        part.pop(key, None)
        part.add(key, now)


def _find(calendar, uid, start):
    """The stored event itself, not a computed occurrence of it."""
    day = day_of(start)
    begin = datetime.combine(day - timedelta(days=1), datetime.min.time()).astimezone()
    for item in calendar.search(start=begin, end=begin + timedelta(days=3), event=True, expand=False):
        if any(str(part.get("UID", "")) == uid for part in item.icalendar_instance.walk("VEVENT")):
            # Loaded on its own, it carries the version, and the server refuses to overwrite a newer one.
            item.load()
            return item
    raise CannotEdit("gone")


def _update(calendar, uid, start, event, now):
    item = _find(calendar, uid, start)
    replace_fields(item.icalendar_instance, event, now)
    item.save()


def _delete(calendar, uid, start):
    item = _find(calendar, uid, start)
    plain_event(item.icalendar_instance)
    try:
        item.delete(if_match=True)
    except (TypeError, ValueError):
        # An older library, or a server that gives no version.
        item.delete()


async def _run(hass, job, *args):
    from caldav.lib.error import DAVError
    from homeassistant.exceptions import HomeAssistantError

    try:
        await hass.async_add_executor_job(job, *args)
    except (DAVError, OSError) as err:
        # The message of the library can hold the address of the calendar.
        raise HomeAssistantError("The calendar did not accept the change") from err


async def async_update(hass, entity, uid, start, event, now):
    await _run(hass, _update, calendar_of(entity), uid, start, event, now)


async def async_delete(hass, entity, uid, start):
    await _run(hass, _delete, calendar_of(entity), uid, start)


async def async_refresh(entity):
    """Show the change in the entity right away instead of at the next quarter of an hour."""
    refresh = getattr(getattr(entity, "coordinator", None), "async_request_refresh", None)
    if refresh is not None and calendar_of(entity) is not None:
        await refresh()
