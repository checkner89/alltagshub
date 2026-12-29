import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
from homeassistant.core import SupportsResponse
from homeassistant.setup import async_setup_component


async def test_the_photo_is_readable_for_the_ai_but_hidden_from_the_media_browser(hass,tmp_path):
    """While the AI reads a receipt, nobody finds the photo by looking around. Afterwards it is gone."""
    from custom_components.haushalt_planer.household_sources import ai_receipt
    from homeassistant.components.media_source import async_browse_media,async_resolve_media
    hass.config.media_dirs={'local':str(tmp_path)}; (tmp_path/'holiday.jpg').write_bytes(b'\xff\xd8\xff'); seen={}
    assert await async_setup_component(hass,'media_source',{})
    async def generate(call):
        media=await async_resolve_media(hass,call.data['attachments'][0]['media_content_id'],None)
        seen['raw']=media.path.read_bytes(); seen['type']=media.mime_type
        seen['shown']=[x.title for x in (await async_browse_media(hass,'media-source://media_source/local/.')).children]
        return {'data':{'store':'Market','date':'2026-12-29','total':'129','lines':[{'name':'Milk','quantity':'1','unit':'piece','cents':'129'}]}}
    hass.services.async_register('ai_task','generate_data',generate,supports_response=SupportsResponse.ONLY)
    found=await ai_receipt(hass,'ai_task.test',b'\xff\xd8\xffphoto',None)
    assert found['total']==129 and seen=={'raw':b'\xff\xd8\xffphoto','type':'image/jpeg','shown':['holiday.jpg']}
    assert [x.name for x in tmp_path.iterdir()]==['holiday.jpg']
