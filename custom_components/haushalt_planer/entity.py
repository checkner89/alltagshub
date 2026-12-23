"""Common push-only entity for the single Alltagshub config entry."""
from homeassistant.core import callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity import Entity

SIGNAL='haushalt_planer_metrics_updated'
CARE_SIGNAL='haushalt_planer_care_updated'

class HouseholdMetric(Entity):
    _attr_should_poll=False
    _attr_has_entity_name=True
    def __init__(self,rt,entry,key,slug,icon,domain):
        self._rt=rt
        self._key=key
        self._attr_unique_id=f'{entry.entry_id}_{key}'
        self._attr_translation_key=key
        self._attr_icon=icon
        self.entity_id=f'{domain}.alltagshub_{slug}'
    @property
    def available(self):
        return self._key in self._rt.get('metrics',{})
    @property
    def metric_value(self):
        return self._rt.get('metrics',{}).get(self._key)
    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self._last=(self.available,self.metric_value,self._rt.get('metrics',{}).get('progress_attributes') if self._key=='weekly_xp' else None)
        self.async_on_remove(async_dispatcher_connect(self.hass,SIGNAL,self._updated))
    @callback
    def _updated(self):
        value=(self.available,self.metric_value,self._rt.get('metrics',{}).get('progress_attributes') if self._key=='weekly_xp' else None)
        if value!=self._last:
            self._last=value
            self.async_write_ha_state()
