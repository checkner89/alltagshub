import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from test_personal_live import household


async def test_breakfast_is_off_until_an_administrator_wants_it(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']
    assert now['preferences']['meal_breakfast'] is False
    # Only for the whole household, so only administrators decide, and only yes or no is accepted.
    assert not (await erna_calls('change',action='meal_breakfast',enabled=True))['success']
    assert not (await alex_calls('change',action='meal_breakfast',enabled='yes'))['success']
    assert 'meal_breakfast' not in rt['data'].get('settings',{}) or rt['data']['settings']['meal_breakfast'] is False
    on=await alex_calls('change',action='meal_breakfast',enabled=True); assert on['success'],on
    assert on['result']['preferences']['meal_breakfast'] is True
    # Saving the settings keeps the choice, and what is planned stays when it is switched off again.
    now=on['result']; kept=await alex_calls('change',action='configure',revision=now['revision'],people=now['people'],tasks=now['tasks'],preferences=now['preferences']); assert kept['success'],kept
    assert kept['result']['preferences']['meal_breakfast'] is True
    added=await alex_calls('change',action='meal_add',date=now['today'],slot='breakfast',title='Porridge',servings=2,recipe_id='',note=''); assert added['success'],added
    off=await alex_calls('change',action='meal_breakfast',enabled=False); assert off['success'] and off['result']['preferences']['meal_breakfast'] is False
    assert [x['title'] for x in rt['data'].get('meals',[]) if x['slot']=='breakfast']==['Porridge']
