"""Native on/off indicators for simple automations."""
from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.core import callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util, slugify
from . import care,links,pets
from .entity import CARE_SIGNAL, HouseholdMetric
from .metrics import BINARY_DEFS
from .pet_entities import PetEntity,follow

async def async_setup_entry(hass,entry,async_add_entities):
    rt=hass.data['haushalt_planer']
    async_add_entities([HouseholdBinarySensor(rt,entry,*definition) for definition in BINARY_DEFS])
    follow(hass,entry,rt,'binary_sensor',async_add_entities,lambda pet:[OnLead] if pets.can_season(pet) else [])
    shown=set()
    @callback
    def rooms_changed():
        """One indicator per display beside a bed, added and removed together with it."""
        wanted={p['id']:p['name'] for p in rt['data']['people'] if p['id'] in rt['care']['rooms']}
        for person in shown-set(wanted):
            registry=er.async_get(hass); entity=registry.async_get_entity_id('binary_sensor','haushalt_planer',MayGetUp.uid(entry,person))
            if entity: registry.async_remove(entity)
            shown.discard(person)
        new=[person for person in wanted if person not in shown]; shown.update(new)
        if new: async_add_entities([MayGetUp(rt,entry,person,wanted[person]) for person in new])
    rooms_changed()
    entry.async_on_unload(async_dispatcher_connect(hass,CARE_SIGNAL,rooms_changed))
    calling=[]
    @callback
    def help_changed():
        """The call for help appears once somebody in this home can call or be called."""
        if calling or not (care.callers(rt['care']) or any(x['kind']=='help' for link in rt['links']['links'].values() for x in link['inbox'].values())): return
        calling.append(True); async_add_entities([HelpCall(rt,entry)])
    help_changed()
    entry.async_on_unload(async_dispatcher_connect(hass,CARE_SIGNAL,help_changed))

class HouseholdBinarySensor(HouseholdMetric,BinarySensorEntity):
    def __init__(self,rt,entry,key,slug,icon):
        super().__init__(rt,entry,key,slug,icon,'binary_sensor')
        if key=='vacation_mode': self._attr_entity_registry_enabled_default=False
    @property
    def is_on(self):
        return self.metric_value

class OnLead(PetEntity,BinarySensorEntity):
    """On while the dog is in heat and should stay on the lead."""
    domain='binary_sensor'; key='pet_on_lead'
    _attr_icon='mdi:dog-service'
    @property
    def is_on(self):
        pet=self.pet; heat=pets.heat_view(pet,dt_util.now().date()) if pet else None
        return bool(heat and heat['now'] and heat['now']['leash'])

class HelpCall(BinarySensorEntity):
    """On while somebody called for help and nobody answered yet, here or in a connected household."""
    _attr_should_poll=False
    _attr_has_entity_name=True
    _attr_translation_key='help_call'
    _attr_icon='mdi:hand-wave'
    def __init__(self,rt,entry):
        self._rt=rt; self._attr_unique_id=f'{entry.entry_id}_help_call'; self.entity_id='binary_sensor.alltagshub_help_call'
    @property
    def is_on(self):
        now=dt_util.now()
        return bool(care.ringing(self._rt['care'],now)) or any(links.call_active(x,now) and not x['coming'] for x in self._rt['links']['calls'].values())
    async def async_added_to_hass(self):
        self._last=self.is_on
        self.async_on_remove(async_track_time_change(self.hass,self._tick,second=5))
        self.async_on_remove(async_dispatcher_connect(self.hass,CARE_SIGNAL,self._tick))
    @callback
    def _tick(self,now=None):
        value=self.is_on
        if value!=self._last: self._last=value; self.async_write_ha_state()

class MayGetUp(BinarySensorEntity):
    """On while the person may be up. Made for a night light that follows the clock beside the bed."""
    _attr_should_poll=False
    _attr_has_entity_name=True
    _attr_translation_key='may_get_up'
    _attr_icon='mdi:weather-sunset-up'
    @staticmethod
    def uid(entry,person): return f'{entry.entry_id}_room_{person}'
    def __init__(self,rt,entry,person,name):
        self._rt=rt; self._person=person
        self._attr_unique_id=self.uid(entry,person)
        self._attr_translation_placeholders={'person':name}
        self.entity_id=f'binary_sensor.alltagshub_may_get_up_{slugify(name)}'
    @property
    def available(self): return self._person in self._rt['care']['rooms']
    @property
    def is_on(self):
        room=self._rt['care']['rooms'].get(self._person)
        return care.may_get_up(room,dt_util.now(),self._rt.get('school_breaks',())) if room else None
    async def async_added_to_hass(self):
        self._last=self.is_on
        self.async_on_remove(async_track_time_change(self.hass,self._tick,second=0))
        self.async_on_remove(async_dispatcher_connect(self.hass,CARE_SIGNAL,self._tick))
    @callback
    def _tick(self,now=None):
        value=self.is_on
        if value!=self._last: self._last=value; self.async_write_ha_state()
