"""Shared base for Alltagshub to-do and calendar entities: push updates on every data change."""
import time
from homeassistant.core import callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity import Entity
from homeassistant.exceptions import HomeAssistantError
from . import access_policy as policy
from .planner import preferences

DATA_SIGNAL='haushalt_planer_data_updated'


async def shared_identity(hass,rt,user_id):
    """The HA user behind a direct call, only with full access to the shared household."""
    user=await hass.auth.async_get_user(user_id) if user_id else None
    if not policy.valid_user(user): raise HomeAssistantError('Authenticated account required')
    role=policy.profile_for(rt['policy'],user)
    if role['role'] in policy.RESTRICTED or role['managed'] or not role['others']:
        raise HomeAssistantError('Use authorized personal session in Alltagshub')
    if rt['data'].get('settings',{}).get('password_hash'):
        raise HomeAssistantError('Protected household: use Alltagshub panel')
    return user,role


class BridgeEntity(Entity):
    _attr_should_poll=False
    _attr_has_entity_name=True
    module=None
    _caller=(None,0.0)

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

    @callback
    def async_set_context(self,context):
        super().async_set_context(context)
        self._caller=(context.user_id,time.monotonic())

    def caller_id(self):
        user_id,since=self._caller
        return user_id if time.monotonic()-since<1 else None

    def caller_guard(self):
        """Same rule as the actions: automations and Assist are trusted, a signed-in person needs shared access.

        Home Assistant sets the context right before it calls the entity. Assist calls it without one, so an
        older context must not count for it."""
        user_id=self.caller_id()
        async def guard():
            if user_id: await shared_identity(self.hass,self._rt,user_id)
        return guard

    async def apply(self,mutate,source,**options):
        if not self.available: raise HomeAssistantError('Alltagshub: this list is switched off in the Alltagshub settings.')
        try: return await self._rt['apply'](mutate,source,**options)
        except ValueError as err: raise HomeAssistantError(str(err)) from err

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(self.hass,DATA_SIGNAL,self._updated))

    @callback
    def _updated(self):
        self.async_write_ha_state()
