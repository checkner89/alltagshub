from homeassistant import config_entries
import voluptuous as vol
from homeassistant.helpers import selector
from .security import hash_password
class HaushaltConfigFlow(config_entries.ConfigFlow, domain="haushalt_planer"):
    VERSION=1
    async def async_step_user(self,user_input=None):
        if self._async_current_entries(): return self.async_abort(reason="single_instance_allowed")
        errors={}
        if user_input is not None:
            password=user_input.get('password','')
            try:
                encoded=await self.hass.async_add_executor_job(hash_password,password) if password else ''
                return self.async_create_entry(title="Haushalt Planer",data={'password_hash':encoded})
            except ValueError: errors['password']='invalid_password'
        return self.async_show_form(step_id="user",data_schema=vol.Schema({vol.Optional('password'):selector.TextSelector(selector.TextSelectorConfig(type=selector.TextSelectorType.PASSWORD))}),errors=errors)
