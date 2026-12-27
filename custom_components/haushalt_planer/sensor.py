"""Native HA numeric, date and optional meal-title sensors."""
from homeassistant.components.sensor import SensorEntity,SensorDeviceClass,SensorStateClass
from .entity import HouseholdMetric
from .metrics import SENSOR_DEFS
from .pet_entities import PetTime,follow,walks
from .trip_entities import PackingOpen,TripDays,used

async def async_setup_entry(hass,entry,async_add_entities):
    rt=hass.data['haushalt_planer']
    async_add_entities([HouseholdSensor(rt,entry,*definition) for definition in SENSOR_DEFS])
    follow(hass,entry,rt,'sensor',async_add_entities,lambda pet:[LastFed,*([LastWalk] if walks(pet) else [])])
    follow(hass,entry,rt,'sensor',async_add_entities,lambda row:[TripDays,PackingOpen],used)

class LastFed(PetTime,SensorEntity):
    key='pet_last_fed'
    _attr_device_class=SensorDeviceClass.TIMESTAMP
    _attr_icon='mdi:food-drumstick'

class LastWalk(PetTime,SensorEntity):
    key='pet_last_walk'
    kind='walk'
    _attr_device_class=SensorDeviceClass.TIMESTAMP
    _attr_icon='mdi:dog-side'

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
