from homeassistant import config_entries
import voluptuous as vol


class HaushaltConfigFlow(config_entries.ConfigFlow, domain="haushalt_planer"):
    """One confirmation step. Household setup happens in the panel's setup assistant;
    an optional settings password can be set later under Settings."""

    VERSION=1

    async def async_step_user(self,user_input=None):
        if self._async_current_entries(): return self.async_abort(reason="single_instance_allowed")
        if user_input is not None: return self.async_create_entry(title="Alltagshub",data={})
        return self.async_show_form(step_id="user",data_schema=vol.Schema({}))
