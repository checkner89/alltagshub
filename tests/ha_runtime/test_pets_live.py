import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
from uuid import uuid4
from homeassistant.util import dt as dt_util
from test_personal_live import household

AREA='0123456789abcdef0123456789abcdef'


async def test_pets_from_the_page_to_home_assistant(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    denied=await alex_calls('change',action='pet_add',name='Luna'); assert not denied['success']
    # Switched on the way the settings page does it, with everything it sends along.
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']; assert now['preferences']['pets_enabled'] is False
    saved=await alex_calls('change',action='configure',revision=now['revision'],people=now['people'],tasks=now['tasks'],preferences={**now['preferences'],'pets_enabled':True,'shopping_enabled':True,'family_enabled':True}); assert saved['success'],saved
    assert saved['result']['preferences']['pets_enabled'] is True and saved['result']['pets']==[]
    events=[]; hass.bus.async_listen('haushalt_planer_pet_logged',lambda e:events.append(dict(e.data)))
    made=await alex_calls('change',action='pet_add',name='Luna',species='dog',sex='female'); assert made['success'],made
    luna=made['result']['pets'][0]; assert luna['remind']['people']==['alex']
    await hass.async_block_till_done()
    assert hass.states.get('button.alltagshub_luna_fed') and hass.states.get('button.alltagshub_luna_walked')
    assert hass.states.get('sensor.alltagshub_luna_last_fed').state=='unknown' and hass.states.get('binary_sensor.alltagshub_luna_on_lead').state=='off'
    # Both people see who took care. The other adult may write as well.
    assert (await erna_calls('change',action='pet_log',id=luna['id'],kind='walk'))['success']
    seen=(await alex_calls('change',action='pet_heat_start',id=luna['id']))['result']['pets'][0]; assert seen['log'][0]['by']=='Erna' and seen['heat']['now']['day']==1
    await hass.async_block_till_done(); assert hass.states.get('binary_sensor.alltagshub_luna_on_lead').state=='on'
    # The dashboard button and the action write the same diary.
    await hass.services.async_call('button','press',{'entity_id':'button.alltagshub_luna_fed'},blocking=True)
    done=await hass.services.async_call('haushalt_planer','log_pet',{'pet':'Luna','kind':'food'},blocking=True,return_response=True); assert done=={'pet':'Luna','kind':'food','logged':False}
    await hass.async_block_till_done(); assert hass.states.get('sensor.alltagshub_luna_last_fed').state!='unknown'
    assert [(x['pet'],x['kind'],x['source']) for x in events]==[('Luna','walk','app'),('Luna','food','button')]
    # A sensor in the home. Only an administrator may choose it, and coming back online is no press.
    hass.states.async_set('binary_sensor.cupboard','off',{'friendly_name':'Cupboard'})
    assert not (await erna_calls('change',action='pet_triggers',id=luna['id'],triggers=[{'entity':'binary_sensor.cupboard','kind':'other'}]))['success']
    assert (await alex_calls('change',action='pet_triggers',id=luna['id'],triggers=[{'entity':'binary_sensor.cupboard','kind':'other'}]))['success']
    hass.states.async_set('binary_sensor.cupboard','unavailable'); await hass.async_block_till_done(); hass.states.async_set('binary_sensor.cupboard','on'); await hass.async_block_till_done(); assert len(rt['data']['pets'][0]['log'])==2
    hass.states.async_set('binary_sensor.cupboard','off',{'friendly_name':'Cupboard'}); hass.states.async_set('binary_sensor.cupboard','on',{'friendly_name':'Cupboard'}); await hass.async_block_till_done()
    assert rt['data']['pets'][0]['log'][-1]['by']=='Cupboard'
    # A photo added later. It is stored small, and everything else in the profile stays.
    import base64,io
    from PIL import Image
    shot=io.BytesIO(); Image.effect_noise((256,256),80).convert('RGB').save(shot,format='JPEG',quality=85); now=rt['data']['pets'][0]
    seen=await alex_calls('change',action='pet_edit',id=luna['id'],version=now['version'],photo=base64.b64encode(shot.getvalue()).decode(),**{k:now[k] for k in ('name','species','breed','sex','neutered','birthday','interval_months','archived','card')}); assert seen['success'],seen
    kept=seen['result']['pets'][0]; assert Image.open(io.BytesIO(base64.b64decode(kept['photo']))).size==(128,128) and len(kept['photo'])<=90000 and kept['heat']['now'] and kept['name']=='Luna'
    # Food runs low: it goes on the shopping list by itself, and the chosen person hears about it once.
    assert (await alex_calls('change',action='pet_remind',id=luna['id'],remind={'people':['erna']}))['success']
    assert (await alex_calls('change',action='pet_food_save',id=luna['id'],food={'name':'Dry food','per_day':300,'pack':12000,'auto':True},stock=600))['result']['shopping'][0]['name']=='Dry food'
    import custom_components.haushalt_planer as integration
    noon=dt_util.now().replace(hour=12,minute=0); real=integration.dt_util.now; integration.dt_util.now=lambda *a:noon
    try: await rt['personal_tick'](None); await rt['personal_tick'](None)
    finally: integration.dt_util.now=real
    await hass.async_block_till_done(); assert [x.data['title'] for x in pushes]==['Luna: Dry food']
    # Deleting the pet removes its entities.
    assert (await alex_calls('change',action='pet_delete',id=luna['id'],confirmation='DELETE_PET'))['success']; await hass.async_block_till_done()
    assert hass.states.get('button.alltagshub_luna_fed') is None and hass.states.get('binary_sensor.alltagshub_luna_on_lead') is None


async def test_only_the_owner_brings_a_family_area_to_the_household(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await rt['apply'](lambda d,t:d['settings'].update(pets_enabled=True,family_enabled=True),'test')
    made=await erna_calls('private',module='family',action='create',id=AREA,name='Bello',birth='',profile_type='pet'); assert made['success'],made
    assert (await erna_calls('private',module='family',area='event',action='add',id=uuid4().hex,profile_id=AREA,revision=0,kind='walk'))['success']
    assert not (await alex_calls('change',action='pet_import',source='family',ref=AREA,confirmation='SHARE_WITH_HOUSEHOLD'))['success']
    assert not (await erna_calls('change',action='pet_import',source='family',ref=AREA))['success']
    done=await erna_calls('change',action='pet_import',source='family',ref=AREA,confirmation='SHARE_WITH_HOUSEHOLD'); assert done['success'],done
    pet=done['result']['pets'][0]; assert pet['name']=='Bello' and [x['kind'] for x in pet['log']]==['walk']
    assert AREA in rt['private_data']['profiles']
