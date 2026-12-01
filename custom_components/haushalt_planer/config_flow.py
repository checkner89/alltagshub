from homeassistant import config_entries
import voluptuous as vol
from homeassistant.helpers import selector
from .security import confirmed_password
class HaushaltConfigFlow(config_entries.ConfigFlow, domain="haushalt_planer"):
    VERSION=1
    async def async_step_user(self,user_input=None):
        if self._async_current_entries(): return self.async_abort(reason="single_instance_allowed")
        errors={}
        if user_input is not None:
            password=user_input.get('password','')
            confirmation=user_input.get('password_confirmation','')
            try:
                if password!=confirmation:
                    errors['password_confirmation']='password_mismatch'
                    raise ValueError('Password mismatch')
                encoded=await self.hass.async_add_executor_job(confirmed_password,password,confirmation,True)
                return self.async_create_entry(title="Alltagshub",data={'password_hash':encoded})
            except ValueError:
                if not errors: errors['password']='invalid_password'
        return self.async_show_form(step_id="user",data_schema=vol.Schema({vol.Optional('password'):selector.TextSelector(selector.TextSelectorConfig(type=selector.TextSelectorType.PASSWORD)),vol.Optional('password_confirmation'):selector.TextSelector(selector.TextSelectorConfig(type=selector.TextSelectorType.PASSWORD))}),errors=errors)
