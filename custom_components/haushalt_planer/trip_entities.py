"""What automations and Assist see of the next trip: a calendar, the packing list and two numbers.

They appear with the first trip, so that nobody who does not use them finds empty entities."""
from datetime import date
from homeassistant.components.calendar import CalendarEntity,CalendarEvent
from homeassistant.components.sensor import SensorEntity,SensorStateClass
from homeassistant.components.todo import TodoItem,TodoItemStatus,TodoListEntity,TodoListEntityFeature
from homeassistant.util import dt as dt_util
from datetime import timedelta
from . import trips
from .bridge_entity import BridgeEntity
from .planner import preferences
from .trip_words import label

def used(data): return [{'id':'trips'}] if 'trips' in data else []

class TripEntity(BridgeEntity):
    module='trips_enabled'
    key=domain=''

    def __init__(self,rt,entry,row): super().__init__(rt,entry,self.key,self.domain)
    @property
    def language(self): return str(getattr(self.hass.config,'language','de') or 'de').lower()[:2] if self.hass else 'de'
    @property
    def trip(self): return trips.upcoming(self.data,dt_util.now().date())

class TripCalendar(TripEntity,CalendarEntity):
    key='reisen'; domain='calendar'; _attr_icon='mdi:bag-suitcase'

    def _events(self,start,end): return [CalendarEvent(start=x['start'],end=x['end'],summary=x['summary'],description=x['description'],location=x['location'],uid=x['uid']) for x in trips.trip_events(self.data,start,end,self.language,dt_util.get_default_time_zone())]
    @property
    def event(self):
        today=dt_util.now().date(); rows=self._events(today,today+timedelta(days=400)) if self.available else []
        return rows[0] if rows else None
    async def async_get_events(self,hass,start_date,end_date):
        return self._events(dt_util.as_local(start_date).date(),(dt_util.as_local(end_date)-timedelta(seconds=1)).date()) if self.available else []

class PackTodo(TripEntity,TodoListEntity):
    """The packing list of the next trip. What somebody keeps to themselves is left out."""
    key='packliste'; domain='todo'; _attr_icon='mdi:bag-checked'
    _attr_supported_features=TodoListEntityFeature.CREATE_TODO_ITEM|TodoListEntityFeature.UPDATE_TODO_ITEM|TodoListEntityFeature.DELETE_TODO_ITEM

    @property
    def rows(self): trip=self.trip; return [x for x in trip['items'] if not x['private'] and x['phase']!='back'] if trip else []
    @property
    def todo_items(self):
        if not self.available: return None
        names={x['id']:x['name'] for x in self.data.get('people',[])}
        return [TodoItem(uid=x['id'],summary=label(x,self.language),status=TodoItemStatus.COMPLETED if x['done'] else TodoItemStatus.NEEDS_ACTION,description=names.get(x['person'])) for x in self.rows]
    async def _send(self,payload):
        def mutate(data,today):
            trip=trips.upcoming(data,today)
            if trip is None: raise ValueError('No trip is planned.')
            return trips.change_trips(data,{**payload,'id':trip['id']},dt_util.now(),'','Home Assistant','',{x['id']:x['name'] for x in data.get('people',[])}) and None
        await self.apply(mutate,'todo',guard=self.caller_guard())
    async def async_create_todo_item(self,item): await self._send({'action':'trip_item_add','words':[item.summary or '']})
    async def async_update_todo_item(self,item):
        row=next((x for x in self.rows if x['id']==item.uid),None)
        if row and item.summary and item.summary!=label(row,self.language): await self._send({'action':'trip_item_edit','item':row['id'],'text':item.summary,'qty':0})
        if row is None or (item.status==TodoItemStatus.COMPLETED)!=bool(row['done']): await self._send({'action':'trip_item_toggle','items':[item.uid],'done':item.status==TodoItemStatus.COMPLETED})
    async def async_delete_todo_items(self,uids): await self._send({'action':'trip_item_delete','items':list(uids)})

class TripSensor(TripEntity,SensorEntity):
    domain='sensor'; _attr_state_class=SensorStateClass.MEASUREMENT

    @property
    def available(self): return preferences(self.data)['trips_enabled']
class TripDays(TripSensor):
    """Days until the next trip starts, 0 while somebody is away."""
    key='tage_bis_reise'; _attr_icon='mdi:calendar-clock'; _attr_native_unit_of_measurement='d'

    @property
    def native_value(self): trip=self.trip; return max(0,(date.fromisoformat(trip['start'])-dt_util.now().date()).days) if trip else None
class PackingOpen(TripSensor):
    key='packliste_offen'; _attr_icon='mdi:bag-personal-outline'

    @property
    def native_value(self): trip=self.trip; return len(trips.open_items(trip)) if trip else 0
