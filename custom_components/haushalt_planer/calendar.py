"""Native HA calendars for the household plan and the meal plan, read-only."""
from datetime import datetime,timedelta
from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.util import dt as dt_util, slugify
from .bridge_entity import BridgeEntity
from .ha_bridge import meal_events, plan_events
from .pet_entities import follow
from .planner import preferences
from .trip_entities import TripCalendar,used
from . import living,timetable


async def async_setup_entry(hass,entry,async_add_entities):
    rt=hass.data['haushalt_planer']
    async_add_entities([PlanCalendar(rt,entry),MealCalendar(rt,entry)])
    follow(hass,entry,rt,'calendar',async_add_entities,lambda plan:[SchoolCalendar] if plan['calendar'] else [],'timetables')
    follow(hass,entry,rt,'calendar',async_add_entities,lambda place:[PlaceCalendar],lambda data:(data.get('bookings') or {}).get('places',[]))
    follow(hass,entry,rt,'calendar',async_add_entities,lambda row:[TripCalendar],used)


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


class SchoolCalendar(BridgeEntity,CalendarEntity):
    """One calendar per timetable, only when somebody switched it on for this plan."""
    _attr_icon='mdi:school'
    key='stundenplan'

    def __init__(self,rt,entry,plan):
        super().__init__(rt,entry,self.key,'calendar')
        self._plan=plan['id']; self._attr_unique_id=f"{entry.entry_id}_{self.key}_{plan['id']}"
        name=self.title(plan); self._attr_translation_placeholders={'plan':name}; self.entity_id=f'calendar.alltagshub_{slugify(name)}_{self.key}'

    def title(self,plan): return plan['name'] or next((x['name'] for x in self.data.get('people',[]) if x['id']==plan['person']),'') or 'Alltagshub'

    @property
    def plan(self): return next((x for x in self.data.get('timetables',[]) if x['id']==self._plan and x['calendar']),None)

    @property
    def available(self): return super().available and preferences(self.data)['timetable_enabled'] and self.plan is not None

    def _events(self,start,end):
        plan=self.plan; zone=dt_util.get_default_time_zone(); out=[]
        german=str(getattr(self.hass.config,'language','de') or 'de').startswith('de') if self.hass else True
        for x in timetable.events(plan,start,end,timetable.free_of(self.data)) if plan else []:
            at=lambda clock: datetime.combine(x['date'],datetime.strptime(clock,'%H:%M').time(),zone)
            timed=bool(x['start']); word=timetable.WORK_NAMES[x['work']][0 if german else 1] if x.get('work') else ''; name=x['summary'] or ('' if not x.get('off') else 'Kein Unterricht' if german else 'No school')
            stop=at(x['end']) if x['end'] else at(x['start'])+timedelta(hours=1) if timed else None
            out.append(CalendarEvent(start=at(x['start']) if timed else x['date'],end=stop if timed else x.get('until',x['date'])+timedelta(days=1),summary=': '.join(y for y in (word,name) if y),description=x['description'] or None,location=x['location'] or None,uid=f"{plan['id']}-{x['date'].isoformat()}-{x['key']}"))
        return out

    @property
    def event(self):
        if not self.available: return None
        now=dt_util.now()
        return next((e for e in self._events(now.date(),now.date()+timedelta(days=60)) if e.end_datetime_local>now),None)

    async def async_get_events(self,hass,start_date,end_date):
        if not self.available: return []
        start,end=dt_util.as_local(start_date).date(),dt_util.as_local(end_date).date()+timedelta(days=1)
        if (end-start).days>400: end=start+timedelta(days=400)
        return [e for e in self._events(start,end) if e.start_datetime_local<end_date and e.end_datetime_local>start_date]


class PlaceCalendar(SchoolCalendar):
    """One calendar per shared thing, for example the washing machine. Automations see when it is taken."""
    _attr_icon='mdi:calendar-lock'
    key='belegung'

    def title(self,plan): return plan['name']

    @property
    def plan(self): return next((x for x in (self.data.get('bookings') or {}).get('places',[]) if x['id']==self._plan),None)

    @property
    def available(self): return BridgeEntity.available.fget(self) and preferences(self.data)['booking_enabled'] and self.plan is not None

    def _events(self,start,end):
        zone=dt_util.get_default_time_zone()
        return [CalendarEvent(start=x['start'].replace(tzinfo=zone),end=x['end'].replace(tzinfo=zone),summary=x['summary'],description=x['description'],uid=x['uid']) for x in living.booking_events(self.data,start,end) if x['place']==self._plan]
