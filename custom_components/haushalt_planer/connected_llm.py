"""Separate read-only Home Assistant LLM API; no autonomous writes or private records."""
from homeassistant.helpers import llm
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util
from . import access_policy as policy
from .connected_household import week_overview

DOMAIN="haushalt_planer"
API_ID="alltagshub_readonly"

class WeeklyOverview(llm.Tool):
    name="AlltagshubWeeklyOverview"
    title="Alltagshub weekly overview"
    integration=DOMAIN
    description="Read aggregate household task, availability and kitchen counts for seven days. Recorded weeks only, no private data, no changes."
    if hasattr(llm,"ToolAnnotations"):
        annotations=llm.ToolAnnotations(read_only=True,destructive=False,idempotent=True,open_world=False)

    async def async_call(self,hass,tool_input,llm_context):
        if tool_input.tool_args: raise HomeAssistantError("No tool arguments accepted")
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError("Alltagshub unavailable")
        async with rt["lock"]:
            uid=llm_context.context.user_id
            user=await hass.auth.async_get_user(uid) if uid else None
            if not policy.valid_user(user) or not user.is_admin: raise HomeAssistantError("Administrator required")
            role=policy.profile_for(rt["policy"],user)
            if role["role"]!="admin" or role["managed"] or rt["data"].get("settings",{}).get("password_hash") or rt["data"].get("connected_mcp_enabled") is not True:
                raise HomeAssistantError("Alltagshub read-only tools are disabled or access is protected")
            result=week_overview(rt["data"],dt_util.now().date())
            result.pop("revision",None)
            result.pop("recorded_weeks",None)
        return llm.ToolResult(data=result) if hasattr(llm,"ToolResult") else result

class HouseholdAPI(llm.API):
    async def async_get_api_instance(self,llm_context):
        return llm.APIInstance(api=self,api_prompt="Alltagshub is read-only. Report aggregate counts only. Unrecorded future weeks may be incomplete. Never infer names, appointments or private records. Use the Alltagshub panel for changes.",llm_context=llm_context,tools=[WeeklyOverview()])

def register_api(hass):
    return llm.async_register_api(hass,HouseholdAPI(hass=hass,id=API_ID,name="Alltagshub (read only)",requires_admin=True))
