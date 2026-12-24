"""Read the native registries without creating, renaming or deleting HA areas."""
from homeassistant.helpers import area_registry as ar, floor_registry as fr, entity_registry as er, device_registry as dr
from homeassistant.auth.permissions.const import POLICY_READ
from .rooms import grouped_entity_ids

def area_catalog(hass):
    floors={f.floor_id:f.name for f in fr.async_get(hass).async_list_floors()}
    return {a.id:{'id':a.id,'name':a.name,'ha_floor_id':a.floor_id or '',
                   'ha_floor_name':floors.get(a.floor_id,'')}
            for a in ar.async_get(hass).async_list_areas()}

def area_entities(hass,user,ids):
    # Look devices up one by one. Home Assistant 2026.12 warns when `devices` is read like a mapping.
    entries=list(er.async_get(hass).entities.values()); registry=dr.async_get(hass)
    found=((i,registry.async_get(i)) for i in {e.device_id for e in entries if e.device_id})
    devices={i:d.area_id for i,d in found if d is not None}
    return grouped_entity_ids(entries,devices,
        lambda eid: hass.states.get(eid) is not None and user.permissions.check_entity(eid,POLICY_READ),ids)
