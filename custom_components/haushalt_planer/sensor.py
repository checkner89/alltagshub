"""Native HA numeric, date and optional meal-title sensors."""
from homeassistant.components.sensor import SensorEntity,SensorDeviceClass,SensorStateClass
from .entity import HouseholdMetric
from .metrics import SENSOR_DEFS

async def async_setup_entry(hass,entry,async_add_entities):
    rt=hass.data['haushalt_planer']
    async_add_entities([HouseholdSensor(rt,entry,*definition) for definition in SENSOR_DEFS])

class HouseholdSensor(HouseholdMetric,SensorEntity):
    def __init__(self,rt,entry,key,slug,icon,state_class):
        super().__init__(rt,entry,key,slug,icon,'sensor')
        if state_class: self._attr_state_class=SensorStateClass.MEASUREMENT
        if key=='completion_rate': self._attr_native_unit_of_measurement='%'
        if key=='next_meal_date': self._attr_device_class=SensorDeviceClass.DATE
        # The title may reveal private meal choices in HA history; opt in via registry.
        if key=='next_meal': self._attr_entity_registry_enabled_default=False
    @property
    def extra_state_attributes(self):
        if self._key=='weekly_xp':
            return self._rt.get('metrics',{}).get('progress_attributes')
        return None

    @property
    def native_value(self):
        return self.metric_value
