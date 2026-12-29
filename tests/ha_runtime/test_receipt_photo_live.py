import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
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


async def test_the_photo_goes_away_however_it_ends(hass,tmp_path):
    """An error, a service that takes too long, and a request that is given up: nothing stays in the shared folder."""
    import asyncio
    import pytest
    from unittest.mock import patch
    from custom_components.haushalt_planer import household_sources
    hass.config.media_dirs={'local':str(tmp_path)}; seen=[]; started=asyncio.Event(); how='error'
    async def generate(call):
        seen.append(len(list(tmp_path.iterdir()))); started.set()
        if how=='error': raise ValueError('no answer')
        if how=='nonsense': return {'data':{'lines':'?'}}
        await asyncio.sleep(3600)
    hass.services.async_register('ai_task','generate_data',generate,supports_response=SupportsResponse.ONLY)
    def read(): return household_sources.ai_receipt(hass,'ai_task.test',b'\xff\xd8\xffphoto',None)
    with pytest.raises(ValueError): await read()
    how='nonsense'
    with pytest.raises(Exception): await read()
    how='slow'; short=asyncio.timeout
    with patch.object(household_sources.asyncio,'timeout',lambda s:short(.05)),pytest.raises(TimeoutError): await read()
    started.clear(); job=hass.async_create_task(read()); await started.wait(); job.cancel()
    with pytest.raises(asyncio.CancelledError): await job
    assert seen==[1,1,1,1] and list(tmp_path.iterdir())==[]
    # Something that is no photo never gets there.
    with pytest.raises(ValueError): await household_sources.ai_receipt(hass,'ai_task.test',b'text',None)
    assert len(seen)==4 and list(tmp_path.iterdir())==[]


async def test_without_consent_nothing_is_stored(hass,hass_ws_client,hass_admin_user,tmp_path):
    from base64 import b64encode
    from io import BytesIO
    from unittest.mock import patch
    from PIL import Image
    from test_personal_live import household
    rt,entry,erna,admin,member,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None); asked=[]
    hass.config.media_dirs={'local':str(tmp_path)}; hass.states.async_set('ai_task.test','x',{'supported_features':3})
    async def generate(call): asked.append(1); return {'data':{'store':'Market','date':'2026-12-29','total':'129','lines':[{'name':'Milk','quantity':'1','unit':'piece','cents':'129'}]}}
    hass.services.async_register('ai_task','generate_data',generate,supports_response=SupportsResponse.ONLY)
    rt['data']['settings'].update(ai_enabled=True,ai_text_entity='ai_task.test',receipt_ai=True,shopping_enabled=True)
    out=BytesIO(); Image.new('RGB',(40,40),'white').save(out,'JPEG'); photo=dict(kind='image',file=b64encode(out.getvalue()).decode(),receipt=True,language='de',entity='ai_task.test')
    async def text(*a): return 'Milch 1,29'
    with patch('custom_components.haushalt_planer.extract_document',text):
        for more in ({'consent':True},{'consent':True,'ai_consent':False},{'consent':True,'ai_consent':True,'entity':'ai_task.other'}):
            rt['recipe_document_at']=-100; got=await admin('recipe_document',**{**photo,**more}); assert got['result']=={'text':'Milch 1,29'},got
        assert asked==[] and list(tmp_path.iterdir())==[]
        rt['recipe_document_at']=-100; got=await admin('recipe_document',**photo,consent=True,ai_consent=True)
    assert got['result']['receipt']['total']==129 and asked==[1] and list(tmp_path.iterdir())==[]
