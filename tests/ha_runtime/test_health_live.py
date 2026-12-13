import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'custom_components'))
from unittest.mock import patch
from pytest_homeassistant_custom_component.common import MockConfigEntry
from homeassistant.helpers import issue_registry as ir
from homeassistant.setup import async_setup_component

async def test_repair_issue_and_diagnostics(hass):
    import haushalt_planer as hp
    from haushalt_planer import diagnostics
    assert await async_setup_component(hass,'http',{})
    entry=MockConfigEntry(domain='haushalt_planer',data={},title='Alltagshub');entry.add_to_hass(hass)
    with patch('homeassistant.components.panel_custom.async_register_panel'), patch.object(hass.config_entries,'async_forward_entry_setups'):
        assert await hp.async_setup(hass,{})
        assert await hp.async_setup_entry(hass,entry) is not False
    rt=hass.data['haushalt_planer']
    rt['data']['settings'].update(ai_enabled=True,ai_text_entity='ai_task.gone')
    await rt['refresh_issues']()
    registry=ir.async_get(hass)
    issue=registry.async_get_issue('haushalt_planer','ai_entity_missing_text')
    assert issue is not None and issue.translation_placeholders=={'entity':'ai_task.gone'}
    hass.states.async_set('ai_task.gone','unknown')
    await rt['refresh_issues']()
    assert registry.async_get_issue('haushalt_planer','ai_entity_missing_text') is None
    report=await diagnostics.async_get_config_entry_diagnostics(hass,entry)
    assert report['loaded'] and report['counts']['tasks']==len(rt['data']['tasks']) and report['problems']==[]
    await hp.async_unload_entry(hass,entry)
