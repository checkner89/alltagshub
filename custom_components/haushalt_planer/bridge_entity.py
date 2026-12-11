"""Shared base for Alltagshub to-do and calendar entities: push updates on every data change."""
from homeassistant.core import callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity import Entity
from homeassistant.exceptions import HomeAssistantError
from .planner import preferences

DATA_SIGNAL='haushalt_planer_data_updated'


class BridgeEntity(Entity):
    _attr_should_poll=False
    _attr_has_entity_name=True
    module=None

    def __init__(self,rt,entry,key,domain):
        self._rt=rt
        self._attr_unique_id=f'{entry.entry_id}_{key}'
        self._attr_translation_key=key
        self.entity_id=f'{domain}.alltagshub_{key}'

    @property
    def data(self):
        return self._rt.get('data',{})

    @property
    def available(self):
        prefs=preferences(self.data)
        return prefs.get('ha_lists',True) is not False and (self.module is None or prefs.get(self.module,True) is not False)

    async def apply(self,mutate,source):
        if not self.available: raise HomeAssistantError('Alltagshub: this list is switched off in the Alltagshub settings.')
        try: return await self._rt['apply'](mutate,source)
        except ValueError as err: raise HomeAssistantError(str(err)) from err

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(self.hass,DATA_SIGNAL,self._updated))

    @callback
    def _updated(self):
        self.async_write_ha_state()
