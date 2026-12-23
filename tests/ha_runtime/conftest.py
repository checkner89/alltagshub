import pytest
pytest_plugins="pytest_homeassistant_custom_component"
@pytest.fixture(autouse=True)
def auto_enable(enable_custom_integrations):
    yield


@pytest.fixture(autouse=True)
async def web_interface(hass):
    """No web interface runs here. Setting up the integration only needs its list of extra modules."""
    hass.data.setdefault('frontend_extra_module_url',set())
    yield
    # Some tests set the entry up by hand, so Home Assistant does not unload it. Its timers end here.
    for entry in hass.config_entries.async_entries('haushalt_planer'):
        if entry.state.name=='NOT_LOADED': await entry._async_process_on_unload(hass)
