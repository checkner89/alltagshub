"""Home Assistant diagnostics download: counts and settings only, never names, notes or private records."""
from homeassistant.core import HomeAssistant

DOMAIN = "haushalt_planer"
from .health import health_report


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry):
    rt = hass.data.get(DOMAIN)
    if not rt:
        return {"loaded": False}
    return {"loaded": True, **health_report(hass, rt["data"], rt.get("private_data", {}))}
