"""Native HA calendars for the household plan and the meal plan, read-only."""
from datetime import timedelta
from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.util import dt as dt_util
from .bridge_entity import BridgeEntity
from .ha_bridge import meal_events, plan_events


async def async_setup_entry(hass,entry,async_add_entities):
    rt=hass.data['haushalt_planer']
    async_add_entities([PlanCalendar(rt,entry),MealCalendar(rt,entry)])


class _Calendar(BridgeEntity,CalendarEntity):
    def rows(self,start,end):
        raise NotImplementedError

    def _events(self,start,end):
        return [CalendarEvent(start=e['start'],end=e['end'],summary=e['summary'],description=e.get('description'),uid=e['uid']) for e in self.rows(start,end)]

    @property
    def event(self):
        if not self.available: return None
        today=dt_util.now().date()
        events=self._events(today,today+timedelta(days=60))
        return events[0] if events else None

    async def async_get_events(self,hass,start_date,end_date):
        if not self.available: return []
        start=dt_util.as_local(start_date).date(); end=dt_util.as_local(end_date).date()+timedelta(days=1)
        return [e for e in self._events(start,end) if dt_util.start_of_local_day(e.start)<end_date and dt_util.start_of_local_day(e.end)>start_date]


class PlanCalendar(_Calendar):
    _attr_icon='mdi:calendar-check'

    def __init__(self,rt,entry):
        super().__init__(rt,entry,'haushaltsplan','calendar')

    def rows(self,start,end):
        return plan_events(self.data,start,end)


class MealCalendar(_Calendar):
    _attr_icon='mdi:silverware-fork-knife'
    module='meals_enabled'

    def __init__(self,rt,entry):
        super().__init__(rt,entry,'essensplan','calendar')

    def rows(self,start,end):
        german=str(getattr(self.hass.config,'language','de') or 'de').startswith('de') if self.hass else True
        return meal_events(self.data,start,end,german)
