"""Native on/off indicators for simple automations."""
from homeassistant.components.binary_sensor import BinarySensorEntity
from .entity import HouseholdMetric
from .metrics import BINARY_DEFS

async def async_setup_entry(hass,entry,async_add_entities):
    rt=hass.data['haushalt_planer']
    async_add_entities([HouseholdBinarySensor(rt,entry,*definition) for definition in BINARY_DEFS])

class HouseholdBinarySensor(HouseholdMetric,BinarySensorEntity):
    def __init__(self,rt,entry,key,slug,icon):
        super().__init__(rt,entry,key,slug,icon,'binary_sensor')
        if key=='vacation_mode': self._attr_entity_registry_enabled_default=False
    @property
    def is_on(self):
        return self.metric_value
